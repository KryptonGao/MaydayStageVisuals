"""Decode the finished MP4 and verify the stage track, cadence, captions and covers."""
import base64
import json
import math
import os
from pathlib import Path
import subprocess as sp

import numpy as np
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / '导出'
VIDEO = OUT / '盛夏光年（绿版）- 五月天 - 1080p60 - 双侧字幕.mp4'
TRACK = ROOT / '盛夏光年-舞台版.flac'
FONT = Path(os.getenv('HAN_BOLD', Path.home() / 'Library/Fonts/SourceHanSansSC-Bold-2.otf'))
COUNT = 9761
FPS = 60


def probe(path, *options):
    return json.loads(sp.check_output(['ffprobe', '-v', 'error', '-of', 'json', *options, path]))


def media():
    v, a = probe(VIDEO, '-show_streams')['streams']
    assert (v['width'], v['height'], v['codec_name'], v['pix_fmt']) == (1920, 1080, 'h264', 'yuv420p')
    assert v['r_frame_rate'] == v['avg_frame_rate'] == '60/1'
    assert v['color_space'] == 'bt709' and v['time_base'] == '1/60000'
    assert int(v['nb_frames']) == COUNT
    packets = probe(VIDEO, '-select_streams', 'v', '-show_entries', 'packet=pts,duration')['packets']
    assert sorted((p['pts'], p['duration']) for p in packets) == [(i*1000, 1000) for i in range(COUNT)]
    assert a['codec_name'] == 'aac' and a['channels'] == 2 and a['sample_rate'] == '44100'
    assert float(a['start_time']) == float(v['start_time']) == 0
    assert abs(float(a['duration']) - COUNT/FPS) < .025
    print('1080p60, all video timestamps and AAC stream verified', flush=True)

    def sound(path):
        raw = sp.check_output(['ffmpeg', '-nostdin', '-xerror', '-v', 'error', '-i', path,
                               '-vn', '-ac', '1', '-ar', '11025', '-f', 'f32le', '-'])
        return np.frombuffer(raw, '<f4')
    src, dst = sound(TRACK), sound(VIDEO)
    assert abs(len(src) - len(dst)) < 330
    width = 3 * 11025
    end = min(len(src), len(dst)) - width
    windows = list(range(0, end, width)) + [end]
    corr = [np.corrcoef(src[i:i+width], dst[i:i+width])[0, 1] for i in windows]
    assert min(corr) > .96, corr
    print(f'{len(windows)} audio windows, minimum zero-lag correlation {min(corr):.5f}', flush=True)


def timeline():
    js = "import {cues} from './tools/export/cues.mjs'; console.log(JSON.stringify(cues))"
    cues = json.loads(sp.check_output(['node', '--input-type=module', '-e', js], cwd=ROOT))
    source = (ROOT/'lyrics.js').read_text()
    rows = json.loads(source[source.index('['):source.rindex(']')+1])
    assert [s for _, s in cues] == [''.join(s.split()) for _, s in rows]
    assert len(cues) == 31 and sum(bool(s) for _, s in cues) == 24 and not cues[-1][1]
    return [(0, '')] + [(math.floor(t*FPS+.5), s) for t, s in cues]


def templates(chars):
    # Independent 48-pixel cells, downsampled from a four-times-larger white mask.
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
          ctx.scale(4,4);ctx.font='700 46px Han';ctx.textAlign='center';
          out.imageSmoothingQuality='high';
          return chars.map(ch=>{
            ctx.clearRect(0,0,48,48);out.clearRect(0,0,48,48);
            const m=ctx.measureText(ch);
            ctx.fillText(ch,24,23.5+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);
            out.drawImage(large,0,0,48,48);
            const alpha=out.getImageData(0,0,48,48).data.filter((v,i)=>i%4===3);
            return btoa(String.fromCharCode(...alpha));
          });
        }""", chars)
        browser.close()
    alpha = np.stack([np.frombuffer(base64.b64decode(s), np.uint8) for s in data])
    core, bg = alpha > 244, alpha < 18
    assert core.sum(1).min() > 50
    return (core/core.sum(1, keepdims=True) - bg/bg.sum(1, keepdims=True)).T.astype('f')


def captions(rows):
    chars = sorted(set(''.join(s for _, s in rows)))
    weights = templates(chars)
    slots = max(len(s) for _, s in rows) + 1
    h = slots*48
    expected = np.zeros((COUNT, slots), np.int16)
    for (start, line), (end, _) in zip(rows, rows[1:]+[(COUNT, '')]):
        assert start < end
        expected[start:end, :len(line)] = [chars.index(c)+1 for c in line]
    # Two cells centred on x=66 and x=1854, first baseline cell centred at y=68.
    graph = (f'[0:v]split=2[l][r];[l]crop=48:{h}:42:44[a];'
             f'[r]crop=48:{h}:1830:44[b];[a][b]vstack,extractplanes=y[v]')
    cmd = ['ffmpeg', '-nostdin', '-v', 'error', '-xerror', '-i', VIDEO,
           '-filter_complex', graph, '-map', '[v]', '-fps_mode', 'passthrough', '-f', 'rawvideo', '-']
    i, low, high = 0, 1., 0.
    with sp.Popen(cmd, stdout=sp.PIPE) as proc:
        while raw := proc.stdout.read(64*h*48*2):
            cells = np.frombuffer(raw, np.uint8).reshape(-1, 2, slots, 48*48)
            n = len(cells)
            visible = cells.max(-1) > 215
            score = np.zeros((*visible.shape, len(chars)), 'f')
            score[visible] = (cells[visible] > 215).astype('f') @ weights
            best = score.max(-1)
            result = np.where(best > .62, score.argmax(-1)+1, 0)
            match = result == expected[i:i+n, None, :]
            assert match.all(), ('Caption mismatch at frame', i+np.where(~match)[0][0])
            low = min(low, best.min(where=result!=0, initial=1.))
            high = max(high, best.max(where=result==0, initial=0.))
            i += n
        assert proc.wait() == 0 and i == COUNT
    print(f'Both columns verified on all {i} frames, {np.sum(expected[:,0]>0)} captioned. '
          f'Minimum text score {low:.3f}, maximum blank score {high:.3f}', flush=True)


def covers():
    for name, w, h in [('横', 1920, 1080), ('竖', 1080, 1920)]:
        path = OUT/f'盛夏光年-{name}版封面.png'
        image, = probe(path, '-show_streams')['streams']
        assert (image['codec_name'], image['width'], image['height']) == ('png', w, h)
        rgb = sp.check_output(['ffmpeg', '-nostdin', '-xerror', '-v', 'error', '-i', path,
                               '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'])
        assert len(rgb) == w*h*3 and np.frombuffer(rgb, np.uint8).std() > 5
        print(path.name, w, h, flush=True)


if __name__ == '__main__':
    covers()
    media()
    captions(timeline())
