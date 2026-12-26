"""Verify the finished MP4, its burnt-in lyrics, soundtrack and both PNG covers."""
import argparse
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
TITLE = '干杯'
VIDEO = OUT / f'五月天 - {TITLE} - 1080p60 双侧字幕.mp4'
FONT = Path(os.getenv('HAN_BOLD', Path.home() / 'Library/Fonts/SourceHanSansSC-Bold-2.otf'))
FRAMES = 17346
FPS = 60


def timeline():
    script = "import {cues} from './tools/export/cues.mjs'; console.log(JSON.stringify(cues))"
    cues = json.loads(sp.check_output(['node', '--input-type=module', '-e', script], cwd=ROOT))
    rows = [(math.floor(t * FPS + .5), ' '.join(line.split())) for t, line in cues]
    lrc = (ROOT / f'{TITLE}.lrc').read_text(encoding='utf-8-sig')
    source = re.findall(r'^\[(\d+):(\d+)\.(\d{2})\](.*)$', lrc, re.M)[4:]
    expected = [(((int(mm)*60 + int(ss))*100 + int(cs))*FPS, ' '.join(line.split()))
                for mm, ss, cs, line in source]
    sung = [(frame, line) for frame, line in rows if line]
    assert len(rows) == 67 and len(sung) == 63 and not rows[-1][1], 'Expected 63 lines and 4 clears'
    assert [line for _, line in sung] == [line for _, line in expected], 'LRC text mismatch'
    assert all(abs(n-(t+50)//100) <= 15 for (n, _), (t, _) in zip(sung, expected)), 'LRC timing mismatch'
    assert [n for n, line in rows if not line] == [1877, 6192, 10578, 16605], 'Unexpected clears'
    last, previous = 0, ''
    for frame, line in rows:
        assert last + 1 < frame < FRAMES - 1 and line != previous, (frame, line)
        last, previous = frame, line
    return rows


def glyphs(rows):
    # Isolate the actual text layout. Keep both the white cores and dark outlines
    # so bright sparks and light columns cannot be mistaken for a subtitle.
    script = (ROOT / 'tools/export/frames.js').read_text()
    font = script[script.index('const font='):script.index('const canvas=')]
    layout = script[script.index('const captions='):script.index('gl.activeTexture(gl.TEXTURE9)')]
    function = 'async (lyrics)=>{' + font + layout + '''
        const rgba=dest.getImageData(34,0,64,1080).data;
        const mask=new Uint8Array(64*1080);
        for(let i=0;i<mask.length;i++){
          const r=rgba[4*i], alpha=rgba[4*i+3];
          if(r>248 && alpha>248) mask[i]=1;
          if(r<40 && alpha>155) mask[i]=2;
        }
        return btoa(String.fromCharCode(...mask));
      }
      return lyrics.map(caption);
    }'''
    words = list(dict.fromkeys([''] + [line for _, line in rows]))
    with sync_playwright() as pw:
        options = {'executable_path': os.environ['CHROME']} if 'CHROME' in os.environ else {'channel': 'chrome'}
        browser = pw.chromium.launch(**options)
        page = browser.new_page()
        page.route('http://local.invalid/', lambda r: r.fulfill(content_type='text/html', body='<body></body>'))
        page.route('http://local.invalid/bold.otf', lambda r: r.fulfill(content_type='font/otf', path=FONT))
        page.goto('http://local.invalid/')
        encoded = page.evaluate(function, words)
        browser.close()
    masks = {}
    for line, data in zip(words, encoded):
        mask = np.frombuffer(base64.b64decode(data), np.uint8).reshape(1080, 64)
        core, outline = mask == 1, mask == 2
        masks[line] = core, outline
        if not line:
            assert not mask.any()
            continue
        if line.isascii():
            yy, xx = np.nonzero(core)
            assert outline.any() and 44 <= yy.min() <= 49
            assert 135 <= np.ptp(yy) <= 205 and 29 <= np.ptp(xx) <= 44
            assert abs((xx.min() + xx.max() + 1) / 2 - 32) < 3
            continue
        y = 46
        for char in line:
            if char == ' ':
                y += 10
                continue
            yy, xx = np.nonzero(core[y:y + 48])
            assert len(xx) > 60 and abs((xx.min() + xx.max() + 1) / 2 - 32) < 6, (line, char, 'x')
            assert abs((yy.min() + yy.max() + 1) / 2 - 21.5) < 4, (line, char, 'y')
            y += 48
        assert outline.any() and not core[y:].any(), line
    print('Verified 63 LRC lines, 4 clears, glyph positions and outline masks', flush=True)
    return masks


def probe(path, *options):
    return sp.check_output(['ffprobe', '-v', 'error', *options, str(path)])


def streams(path):
    return json.loads(probe(path, '-of', 'json', '-show_streams'))['streams']


def decode(path, *options):
    return sp.check_output(['ffmpeg', '-nostdin', '-xerror', '-v', 'error', '-i', str(path), *options, '-'])


def media():
    video, audio = streams(VIDEO)
    assert (video['codec_name'], video['width'], video['height'], video['pix_fmt']) == ('h264', 1920, 1080, 'yuv420p')
    assert video['r_frame_rate'] == video['avg_frame_rate'] == '60/1'
    assert video['color_space'] == 'bt709' and video['color_range'] == 'tv'
    assert int(video['nb_frames']) == FRAMES
    assert abs(float(video['duration']) - FRAMES / FPS) < .00001
    assert float(video['start_time']) == float(audio['start_time']) == 0
    assert abs(float(audio['duration']) - FRAMES / FPS) < .025
    assert audio['codec_name'] == 'aac' and audio['channels'] == 2
    step = 1 / (FPS * Fraction(video['time_base']))
    assert step.denominator == 1
    pts = probe(VIDEO, '-select_streams', 'v:0', '-show_entries', 'packet=pts', '-of', 'csv=p=0')
    assert sorted(map(int, pts.splitlines())) == list(range(0, FRAMES * int(step), int(step))), 'Frame PTS mismatch'
    print(f'1080p60 BT.709 H.264, all {FRAMES} timestamps and stereo AAC duration verified', flush=True)


def audio_sync():
    rate = 11025

    def sound(path):
        pcm = decode(path, '-vn', '-ac', '1', '-ar', str(rate), '-f', 'f32le')
        return np.frombuffer(pcm, '<f4')

    src, dst = sound(ROOT / f'{TITLE}.mp3'), sound(VIDEO)
    assert abs(len(src) - len(dst)) < rate * .03, 'Decoded audio length mismatch'
    width = 3 * rate
    end = min(len(src), len(dst)) - width
    windows = list(range(0, end, width)) + [end]
    cc = [np.corrcoef(src[i:i+width], dst[i:i+width])[0, 1] for i in windows]
    assert np.all(np.asarray(cc) > .96), ('Audio correlation', windows[np.argmin(cc)] / rate, min(cc))
    print(f'Minimum zero-lag audio correlation over {len(cc)} windows of 3 s each: {min(cc):.5f}', flush=True)


def edges(rows, masks):
    # Cover both caption strips, including the longest line (ending near y=796).
    height = 832
    assert all(not core[height:].any() for core, _ in masks.values())
    graph = (f'[0:v]extractplanes=y,split=2[l][r];[l]crop=64:{height}:34:0[a];'
             f'[r]crop=64:{height}:1822:0[b];[a][b]hstack[v]')
    command = ['ffmpeg', '-nostdin', '-xerror', '-v', 'error', '-i', str(VIDEO),
               '-filter_complex', graph, '-map', '[v]', '-fps_mode', 'passthrough',
               '-f', 'rawvideo', '-pix_fmt', 'gray', '-']
    white, contrasts = [], []
    timeline = [(0, '')] + rows + [(FRAMES, '')]
    with sp.Popen(command, stdout=sp.PIPE) as proc:
        for i, ((start, line), (end, upcoming)) in enumerate(zip(timeline, timeline[1:])):
            core, outline = (m[:height] for m in masks[line])
            for n in range(start, end):
                raw = proc.stdout.read(height * 128)
                assert len(raw) == height * 128, ('Truncated video', n)
                frame = np.frombuffer(raw, np.uint8).reshape(height, 128)
                if n in (0, FRAMES - 1):
                    assert frame.mean() < 24, 'Expected black at the beginning and end'
                other = timeline[i-1][1] if n == start else upcoming if n == end-1 else ''
                for name, side in (('left', frame[:, :64]), ('right', frame[:, 64:])):
                    if line:
                        luma = side[core].mean()
                        contrast = luma - side[outline].mean()
                        assert luma > 220 and contrast > 65, (n, name, line, luma, contrast)
                        white.append(luma)
                        contrasts.append(contrast)
                    if other:
                        # Check both sides of the cut, excluding any shared glyphs.
                        old_core, old_outline = (m[:height] for m in masks[other])
                        removed = side[old_core & ~core]
                        border = side[old_outline & ~(outline | core)]
                        if removed.size and removed.mean() >= 214:
                            assert border.size and removed.mean() - border.mean() < 65, (n, name, 'lingering', other)
        assert not proc.stdout.read(1) and proc.wait() == 0, 'Unexpected frames or decode failure'
    print(f'Both edges passed on {len(white)//2} captioned frames and all {len(rows)} cuts. '
          f'Minimum white luma {min(white):.2f}, minimum outline contrast {min(contrasts):.2f}', flush=True)


def covers():
    for name, w, h in [('横版封面', 1920, 1080), ('竖版封面', 1080, 1920)]:
        files = list(OUT.glob(f'*{name}*.png'))
        assert len(files) == 1, (name, files)
        image, = streams(files[0])
        width, height = image['width'], image['height']
        assert image['codec_name'] == 'png' and width >= w and height >= h and width * h == height * w, files[0]
        rgb = decode(files[0], '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24')
        assert len(rgb) == width * height * 3 and np.frombuffer(rgb, np.uint8).std() > 5, files[0]
        print(f'{files[0].name}: {width} × {height} PNG decoded', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--lyrics-only', action='store_true', help='Check layout and cue text before export')
    args = parser.parse_args()
    rows = timeline()
    masks = glyphs(rows)
    if not args.lyrics_only:
        media()
        audio_sync()
        edges(rows, masks)
        covers()
