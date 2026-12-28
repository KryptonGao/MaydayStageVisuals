"""Decode the finished MP4 and verify the stage track, cadence, captions and covers."""
import base64
import json
import math
import re
import os
from pathlib import Path
import subprocess as sp

import numpy as np
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / '导出'
VIDEO = OUT / '五月天 - 任意门 - 1080p60 双侧字幕.mp4'
TRACK = ROOT / '任意门.mp3'
FONT = Path(os.getenv('HAN_BOLD', Path.home() / 'Library/Fonts/SourceHanSansSC-Bold-2.otf'))
COUNT = 16010
FPS = 60


def probe(path, *options):
    return json.loads(sp.check_output(['ffprobe', '-v', 'error', '-of', 'json', *options, path]))


def media():
    v, a = probe(VIDEO, '-show_streams')['streams']
    assert (v['width'], v['height'], v['codec_name'], v['pix_fmt']) == (1920, 1080, 'h264', 'yuv420p')
    assert v['r_frame_rate'] == v['avg_frame_rate'] == '60/1'
    assert v['color_space'] == v['color_transfer'] == v['color_primaries'] == 'bt709'
    assert v['color_range'] == 'tv' and v['time_base'] == '1/60000'
    assert int(v['nb_frames']) == COUNT
    packets = probe(VIDEO, '-select_streams', 'v', '-show_entries', 'packet=pts,duration')['packets']
    assert sorted((p['pts'], p['duration']) for p in packets) == [(i*1000, 1000) for i in range(COUNT)]
    assert a['codec_name'] == 'aac' and a['channels'] == 2 and a['sample_rate'] == '44100'
    assert float(a['start_time']) == float(v['start_time']) == 0
    assert abs(float(a['duration']) - COUNT/FPS) < .025, a['duration']
    print(f'1080p60 BT.709, all {COUNT} video timestamps and stereo AAC duration verified', flush=True)


def audio():
    # Test both channels independently at zero lag throughout the song. AAC can
    # leave a final partly padded packet after gapless decoding of the MP3.
    def decode(path):
        raw = sp.check_output(['ffmpeg', '-nostdin', '-xerror', '-v', 'error', '-i', path,
                               '-map', '0:a:0', '-ac', '2', '-ar', '22050', '-f', 'f32le', '-'])
        return np.frombuffer(raw, '<f4').reshape(-1, 2)

    src, dst = decode(TRACK), decode(VIDEO)
    assert abs(len(src) - len(dst)) < 22050*.03, (len(src), len(dst))
    width = 3 * 22050
    end = min(len(src), len(dst)) - width
    offsets = list(range(0, end, width)) + [end]
    correlations = []
    for i in offsets:
        x, y = src[i:i+width], dst[i:i+width]
        # Diagonal across the source/output blocks = left-left and right-right.
        corr = np.corrcoef(x.T, y.T)[:2, 2:].diagonal()
        assert np.all(corr > .98), ('Audio mismatch', i/22050, corr)
        correlations.append(corr)
    print(f'{len(offsets)} stereo windows, minimum zero-lag correlation '
          f'{np.min(correlations):.5f}', flush=True)


def timeline():
    script = (ROOT / 'lyrics.js').read_text(encoding='utf-8')
    rows = json.loads(script.split('window.lines =', 1)[1].split(';', 1)[0])
    lrc = TRACK.with_suffix('.lrc').read_text(encoding='utf-8-sig')
    source = re.findall(r'^\[(\d+):(\d+)\.(\d{2})\](.*)$', lrc, re.M)
    sung = [[(int(m)*6000 + int(s)*100 + int(cs))/100, text.strip()] for m, s, cs, text in source]
    # Metadata ends before the first sung phrase at 11.96 s.
    sung = [r for r in sung if r[0] >= 11]
    assert len(sung) == 47 and sung == [row for row in rows if row[1]]
    # Test the exported cue sheet independently of the renderer.
    events = sung + [[t, ''] for t in [0, 84.3, 165.35, 197.35, 232.9, 259.3]]
    return [(math.floor(t * FPS + .5), ''.join(s.split())) for t, s in sorted(events)]


def templates(chars):
    # Compare white strokes against their immediate black outlines, even on lightning flashes.
    with sync_playwright() as pw:
        opts = {'executable_path': os.environ['CHROME']} if 'CHROME' in os.environ else {'channel': 'chrome'}
        browser = pw.chromium.launch(**opts)
        page = browser.new_page()
        page.route('http://local.invalid/', lambda r: r.fulfill(content_type='text/html', body='<body></body>'))
        page.route('http://local.invalid/font', lambda r: r.fulfill(content_type='font/otf', path=FONT))
        page.goto('http://local.invalid/')
        data = page.evaluate("""async chars=>{
          document.fonts.add(await new FontFace('Han','url("font")',{weight:'700'}).load());
          const large=document.createElement('canvas'), small=document.createElement('canvas');
          large.width=large.height=192; small.width=small.height=48;
          const ctx=large.getContext('2d'), out=small.getContext('2d');
          ctx.scale(4,4);ctx.font='700 46px Han';ctx.fillStyle='white';
          ctx.lineJoin='round';ctx.lineWidth=2.6;out.imageSmoothingQuality='high';
          return chars.map(ch=>{
            ctx.clearRect(0,0,48,48);out.clearRect(0,0,48,48);
            const m=ctx.measureText(ch), x=24-m.width/2;
            const y=23.5+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;
            ctx.strokeText(ch,x,y);ctx.fillText(ch,x,y);
            out.drawImage(large,0,0,48,48);
            const rgba=out.getImageData(0,0,48,48).data;
            return btoa(String.fromCharCode(...rgba));
          });
        }""", chars)
        browser.close()
    rgba = np.stack([np.frombuffer(base64.b64decode(s), np.uint8) for s in data]).reshape(len(chars), -1, 4)
    core = (rgba[..., 0] > 244) & (rgba[..., 3] > 244)
    outline = (rgba[..., 0] < 40) & (rgba[..., 3] > 165)
    assert core.sum(1).min() > 40 and outline.sum(1).min() > 20
    rim = outline/outline.sum(1, keepdims=True)
    return (core/core.sum(1, keepdims=True) - rim).T.astype('f'), rim.astype('f')


def captions(rows):
    chars = sorted(set(''.join(s for _, s in rows)))
    weights, outlines = templates(chars)
    slots = max(len(s) for _, s in rows) + 1
    h = slots*48
    expected = np.zeros((COUNT, slots), np.int16)
    for (start, line), (end, _) in zip(rows, rows[1:]+[(COUNT, '')]):
        assert start < end
        expected[start:end, :len(line)] = [chars.index(c)+1 for c in line]
    # Two columns centred on x=66 and x=1854, first baseline cell centred at y=68.
    # Decode just once. Pack a thumbnail of the unobstructed stage below the
    # two lyric strips so we can also check movement independently of the text.
    graph = (f'[0:v]split=3[l][r][bg];[l]crop=48:{h}:42:44[a];'
             f'[r]crop=48:{h}:1830:44[b];[a][b]hstack[lyrics];'
             '[bg]crop=1728:1080:96:0,scale=96:60:flags=neighbor[thumb];'
             '[lyrics][thumb]vstack,extractplanes=y[v]')
    cmd = ['ffmpeg', '-nostdin', '-v', 'error', '-xerror', '-i', VIDEO,
           '-filter_complex', graph, '-map', '[v]', '-fps_mode', 'passthrough', '-f', 'rawvideo', '-']
    i, low, high = 0, 1., 0.
    previous = None
    with sp.Popen(cmd, stdout=sp.PIPE) as proc:
        while raw := proc.stdout.read(64*(h+60)*96):
            block = np.frombuffer(raw, np.uint8).reshape(-1, h+60, 96)
            for j, stage in enumerate(block[:, h:]):
                assert stage.max() > 24, ('Black frame', i+j)
                assert not np.array_equal(stage, previous), ('Repeated frame', i+j)
                previous = stage
            cells = block[:, :h].reshape(-1, h, 2, 48).swapaxes(1, 2).reshape(-1, 2, slots, 48*48)
            n = len(cells)
            # Score white strokes against their narrow black outline to handle bright sets.
            visible = (cells.max(-1) > 215) & (cells.min(-1) < 150)
            score = np.zeros((*visible.shape, len(chars)), 'f')
            score[visible] = (cells[visible] > 210).astype('f') @ weights
            best = score.max(-1)
            index = score.argmax(-1)
            # A horizontal light trail can resemble 一 at a white-pixel
            # threshold. Actual glyphs have dark ink along both stroke edges.
            candidate = best > .80
            rim = np.einsum('ij,ij->i', cells[candidate], outlines[index[candidate]])
            result = np.zeros_like(index)
            result[candidate] = np.where(rim < 145, index[candidate]+1, 0)
            match = result == expected[i:i+n, None, :]
            if not match.all():
                f, side, cell = (m[0] for m in np.where(~match))
                labels = ['(blank)'] + chars
                raise AssertionError(('Caption mismatch', i+f, side, cell, best[f,side,cell],
                                      labels[result[f,side,cell]], labels[expected[i+f,cell]]))
            low = min(low, best.min(where=result!=0, initial=1.))
            high = max(high, best.max(where=~candidate, initial=0.))
            i += n
        assert proc.wait() == 0 and i == COUNT
    print(f'Stage motion checked. Both columns verified on all {i} frames, '
          f'{np.sum(expected[:,0]>0)} captioned. '
          f'Minimum text score {low:.3f}, maximum noncandidate score {high:.3f}', flush=True)


def covers():
    for name, w, h in [('横', 1920, 1080), ('竖', 1080, 1920)]:
        path = OUT/f'五月天 - 任意门 - {name}版封面 {w}×{h}.png'
        image, = probe(path, '-show_streams')['streams']
        assert (image['codec_name'], image['width'], image['height']) == ('png', w, h)
        rgb = sp.check_output(['ffmpeg', '-nostdin', '-xerror', '-v', 'error', '-i', path,
                               '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'])
        assert len(rgb) == w*h*3 and np.frombuffer(rgb, np.uint8).std() > 5
        print(path.name, w, h, flush=True)


if __name__ == '__main__':
    media()
    audio()
    captions(timeline())
    covers()
