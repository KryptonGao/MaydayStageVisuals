"""Check the delivered video, both lyric columns, audio alignment and PNG covers."""
import base64
from fractions import Fraction
import json
import math
import os
from pathlib import Path
import re
import subprocess as sp

import numpy as np
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / '导出'
VIDEO = OUT / '棠棣赋 - 五月天 阿信 - 1080p60 - 双侧字幕.mp4'
FONT = Path(os.getenv('HAN_BOLD', Path.home() / 'Library/Fonts/SourceHanSansSC-Bold-2.otf'))
FPS, COUNT = 60, 13260


def probe(path, *options):
    return json.loads(sp.check_output(['ffprobe', '-v', 'error', '-of', 'json', *options, path]))


def decoder(path, *options):
    return ['ffmpeg', '-nostdin', '-v', 'error', '-xerror', '-i', path, *options, '-']


def media():
    v, a = probe(VIDEO, '-show_streams')['streams']
    assert (v['width'], v['height'], v['codec_name'], v['pix_fmt']) == (1920, 1080, 'h264', 'yuv420p')
    assert v['r_frame_rate'] == v['avg_frame_rate'] == '60/1' and v['color_range'] == 'tv'
    assert v['color_space'] == v['color_primaries'] == v['color_transfer'] == 'bt709'
    assert int(v['nb_frames']) == COUNT and float(v['duration']) == COUNT / FPS
    assert float(a['start_time']) == float(v['start_time']) == 0
    step = 1 / (FPS * Fraction(v['time_base']))
    packets = probe(VIDEO, '-select_streams', 'v', '-show_entries', 'packet=pts,duration')['packets']
    assert sorted((p['pts'], p['duration']) for p in packets) == [(i*step, step) for i in range(COUNT)]
    assert (a['codec_name'], a['channels'], a['sample_rate']) == ('aac', 2, '44100')
    assert abs(float(a['duration']) - COUNT / FPS) < 1024 / 44100
    print(f'1080p60 BT.709, {COUNT} consecutive timestamps, {COUNT/FPS:g} s, stereo AAC', flush=True)

    def waveform(path):
        pcm = sp.check_output(decoder(path, '-vn', '-ac', '1', '-ar', '11025', '-f', 'f32le'))
        return np.frombuffer(pcm, '<f4')

    src, dst = waveform(ROOT / '棠棣赋.mp3'), waveform(VIDEO)
    assert abs(len(src) - len(dst)) < 320
    size = 3 * 11025
    end = min(len(src), len(dst)) - size
    scores = [np.corrcoef(src[i:i+size], dst[i:i+size])[0, 1] for i in [*range(0, end, size), end]]
    assert np.all(np.asarray(scores) > .96), ('Audio sync', np.argmin(scores), min(scores))
    print(f'Minimum zero-lag audio correlation across {len(scores)} windows of 3 s: {min(scores):.5f}', flush=True)


def timeline():
    script = (ROOT / 'lyrics.js').read_text(encoding='utf-8')
    rows = json.loads(script.split('window.TANG_LYRICS =', 1)[1].split(';', 1)[0])
    lrc = (ROOT / '棠棣赋.lrc').read_text(encoding='utf-8-sig')
    source = re.findall(r'^\[(\d+):(\d+)\.(\d{2})\](.*)$', lrc, re.M)[5:]
    sung = [[(int(m)*6000 + int(s)*100 + int(cs))/100, text] for m, s, cs, text in source]
    assert len(sung) == 47 and sung == [row for row in rows if row[1]]
    assert len(rows) == 51 and not rows[-1][1]
    # Match player.js. Only sung lines use the 210 ms cue lead.
    return [(0, '')] + [(math.floor((t - (.21 if s else 0)) * FPS + .5), ''.join(s.split())) for t, s in rows]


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
    return (core/core.sum(1, keepdims=True) - outline/outline.sum(1, keepdims=True)).T.astype('f')


def frames(rows):
    chars = sorted(set(''.join(s for _, s in rows)))
    weights = templates(chars)
    slots = max(len(s) for _, s in rows) + 1
    h = slots * 48
    expected = np.zeros((COUNT, slots), np.int16)
    for (start, line), (end, _) in zip(rows, rows[1:] + [(COUNT, '')]):
        assert start < end
        expected[start:end, :len(line)] = [chars.index(c)+1 for c in line]
    # Two 48 px columns centred on x=66,1854 and a stage thumbnail in one decode.
    graph = (f'[0:v]extractplanes=y,split=3[l][r][stage];[l]crop=48:{h}:42:44[a];'
             f'[r]crop=48:{h}:1830:44[b];[a][b]hstack[subs];'
             '[stage]scale=96:54:flags=neighbor[small];[subs][small]vstack[v]')
    cmd = decoder(VIDEO, '-filter_complex', graph, '-map', '[v]', '-fps_mode', 'passthrough', '-f', 'rawvideo')
    i, low, high = 0, 1., 0.
    stage = np.empty((COUNT, 54, 96), dtype=np.uint8)
    with sp.Popen(cmd, stdout=sp.PIPE) as proc:
        while raw := proc.stdout.read(64*(h+54)*96):
            batch = np.frombuffer(raw, np.uint8).reshape(-1, h+54, 96)
            n = len(batch)
            stage[i:i+n] = batch[:, h:]
            cells = batch[:, :h].reshape(n, slots, 48, 2, 48).transpose(0, 3, 1, 2, 4).reshape(n, 2, slots, -1)
            visible = (cells.max(-1) > 215) & (cells.min(-1) < 150)
            score = np.zeros((*visible.shape, len(chars)), 'f')
            score[visible] = (cells[visible] > 210).astype('f') @ weights
            best = score.max(-1)
            result = np.where(best > .80, score.argmax(-1)+1, 0)
            match = result == expected[i:i+n, None, :]
            if not match.all():
                f, side, cell = (m[0] for m in np.where(~match))
                letters = [' '] + chars
                raise AssertionError(('Caption mismatch', i+f, side, cell, best[f, side, cell],
                                      letters[result[f, side, cell]], letters[expected[i+f, cell]]))
            low = min(low, best.min(where=result!=0, initial=1.))
            high = max(high, best.max(where=result==0, initial=0.))
            i += n
        assert proc.wait() == 0 and i == COUNT
    print(f'Both columns passed on {i} frames, {np.sum(expected[:, 0]>0)} captioned. '
          f'Minimum text score {low:.3f}, maximum blank score {high:.3f}', flush=True)
    assert stage[[0, -1]].max() <= 20
    # Skip the scored blackouts between gates and the intentional fade to black.
    for a, b in [(3, 10), (12, 80), (83, 152), (156, 179), (185, 216)]:
        active = stage[a*FPS:b*FPS, :, 7:-7]
        changed = np.any(active[1:] != active[:-1], axis=(1, 2))
        assert np.diff(np.flatnonzero(np.r_[True, changed, True])).max() < FPS//2, ('Frozen stage', a, b)


def covers():
    for name, w, h in [('横', 1920, 1080), ('竖', 1080, 1920)]:
        path = OUT / f'棠棣赋-{name}版封面.png'
        image, = probe(path, '-show_streams')['streams']
        assert (image['codec_name'], image['width'], image['height']) == ('png', w, h)
        rgb = sp.check_output(decoder(path, '-pix_fmt', 'rgb24', '-f', 'rawvideo'))
        assert len(rgb) == w*h*3 and np.frombuffer(rgb, np.uint8).std() > 5
        print(path.name, w, h, flush=True)


if __name__ == '__main__':
    media()
    frames(timeline())
    covers()
