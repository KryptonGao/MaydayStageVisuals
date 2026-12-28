"""Verify the finished MP4, stage, lyrics, soundtrack and applicable PNG covers."""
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
TITLE = '罗密欧与茱丽叶'
FONT = Path(os.getenv('HAN_BOLD', Path.home() / 'Library/Fonts/SourceHanSansSC-Bold-2.otf'))
FRAMES = 12046
FPS = 60


def timeline():
    script = "import {cues} from './tools/export/cues.mjs'; console.log(JSON.stringify(cues))"
    cues = json.loads(sp.check_output(['node', '--input-type=module', '-e', script], cwd=ROOT))
    rows = [(math.floor(t * FPS + .5), line) for t, line in cues]
    lrc = (ROOT / f'{TITLE}.lrc').read_text(encoding='utf-8-sig')
    source = re.findall(r'^\[\d+:\d+\.\d+\](.*)$', lrc, re.M)[4:]
    lyrics = [line for _, line in rows if line]
    assert len(rows) == 57 and len(lyrics) == 54 and not rows[-1][1], 'Expected 54 lines and 3 clears'
    assert lyrics == source, 'LRC mismatch'
    last, previous = 0, ''
    for frame, line in rows:
        assert last + 1 < frame < FRAMES - 1 and line != previous, (frame, line)
        last, previous = frame, line
    return rows


def glyphs(rows, wide):
    # Isolate the actual text layout. Keep both the white cores and dark outlines
    # so bright LED panels and white vines cannot be mistaken for a subtitle.
    height = 480 if wide else 1080
    function = '''async ([lyrics, wide])=>{
      const caption=await makeCaptions(wide);
      return lyrics.map(line=>{
        const small=caption(line);
        if(small.width!==(wide?192:132)) throw Error('Unexpected strip width');
        const rgba=small.getContext('2d').getImageData(small.width/2-32,0,64,small.height).data;
        const mask=new Uint8Array(64*small.height);
        for(let i=0;i<mask.length;i++){
          const r=rgba[4*i], alpha=rgba[4*i+3];
          if(r>248 && alpha>248) mask[i]=1;
          if(r<40 && alpha>155) mask[i]=2;
        }
        return btoa(String.fromCharCode(...mask));
      });
    }'''
    words = list(dict.fromkeys([''] + [line for _, line in rows]))
    with sync_playwright() as pw:
        options = {'executable_path': os.environ['CHROME']} if 'CHROME' in os.environ else {'channel': 'chrome'}
        browser = pw.chromium.launch(**options)
        page = browser.new_page()
        page.route('http://local.invalid/', lambda r: r.fulfill(content_type='text/html', body='<body></body>'))
        page.route('http://local.invalid/bold.otf', lambda r: r.fulfill(content_type='font/otf', path=FONT))
        page.goto('http://local.invalid/')
        page.add_script_tag(path=ROOT / 'tools/export/frames.js')
        encoded = page.evaluate(function, [words, wide])
        browser.close()
    masks = {}
    for line, data in zip(words, encoded):
        mask = np.frombuffer(base64.b64decode(data), np.uint8).reshape(height, 64)
        core, outline = mask == 1, mask == 2
        masks[line] = core, outline
        if not line:
            assert not mask.any()
            continue
        if line.isascii():
            yy, xx = np.nonzero(core)
            assert outline.any()
            if wide:
                assert abs((yy.min() + yy.max() + 1) / 2 - height / 2) < 3
                assert 115 <= np.ptp(yy) <= 180 and 24 <= np.ptp(xx) <= 38
            else:
                assert 44 <= yy.min() <= 49
                assert 135 <= np.ptp(yy) <= 205 and 29 <= np.ptp(xx) <= 44
            assert abs((xx.min() + xx.max() + 1) / 2 - 32) < 3
            continue
        pitch, center = (42, 21) if wide else (48, 21.5)
        span = sum(10 if char == ' ' else pitch for char in line)
        y = (height - span) // 2 if wide else 46
        assert y >= 0 and not core[:y].any(), line
        for char in line:
            if char == ' ':
                y += 10
                continue
            yy, xx = np.nonzero(core[y:y + pitch])
            assert len(xx) > 60 and abs((xx.min() + xx.max() + 1) / 2 - 32) < 6, (line, char, 'x')
            assert abs((yy.min() + yy.max() + 1) / 2 - center) < 4, (line, char, 'y')
            y += pitch
        assert outline.any() and not core[y:].any(), line
    print('Verified 54 LRC lines, 3 clears, glyph positions and outline masks', flush=True)
    return masks


def probe(path, *options):
    return sp.check_output(['ffprobe', '-v', 'error', *options, str(path)])


def streams(path):
    return json.loads(probe(path, '-of', 'json', '-show_streams'))['streams']


def decode(path, *options):
    return sp.check_output(['ffmpeg', '-nostdin', '-xerror', '-v', 'error', '-i', str(path), *options, '-'])


def media(path, wide):
    video, audio = streams(path)
    width, height = (3840, 480) if wide else (1920, 1080)
    assert (video['codec_name'], video['width'], video['height'], video['pix_fmt']) == ('h264', width, height, 'yuv420p')
    assert video['sample_aspect_ratio'] == '1:1'
    assert video['r_frame_rate'] == video['avg_frame_rate'] == '60/1'
    assert video['color_space'] == video['color_transfer'] == video['color_primaries'] == 'bt709'
    assert video['color_range'] == 'tv'
    assert int(video['nb_frames']) == FRAMES
    assert abs(float(video['duration']) - FRAMES / FPS) < .00001
    assert float(video['start_time']) == float(audio['start_time']) == 0
    assert abs(float(audio['duration']) - FRAMES / FPS) < .025
    assert audio['codec_name'] == 'aac' and audio['channels'] == 2
    step = 1 / (FPS * Fraction(video['time_base']))
    assert step.denominator == 1
    pts = probe(path, '-select_streams', 'v:0', '-show_entries', 'packet=pts', '-of', 'csv=p=0')
    assert sorted(map(int, pts.splitlines())) == list(range(0, FRAMES * int(step), int(step))), 'Frame PTS mismatch'
    print(f'{width}×{height} 60 fps BT.709 H.264, all {FRAMES} timestamps and stereo AAC duration verified', flush=True)


def audio_sync(path):
    rate = 11025

    def sound(path):
        pcm = decode(path, '-vn', '-ac', '1', '-ar', str(rate), '-f', 'f32le')
        return np.frombuffer(pcm, '<f4')

    src, dst = sound(ROOT / f'{TITLE}.mp3'), sound(path)
    assert abs(len(src) - len(dst)) < rate * .03, 'Decoded audio length mismatch'
    width = 3 * rate
    end = min(len(src), len(dst)) - width
    windows = list(range(0, end, width)) + [end]
    cc = [np.corrcoef(src[i:i+width], dst[i:i+width])[0, 1] for i in windows]
    assert np.all(np.asarray(cc) > .96), ('Audio correlation', windows[np.argmin(cc)] / rate, min(cc))
    print(f'Minimum zero-lag audio correlation over {len(cc)} windows of 3 s each: {min(cc):.5f}', flush=True)


def edges(path, rows, masks, wide, clean):
    # Decode both 64px lyric strips and a stage thumbnail in a single pass.
    width, height, inset, thumb = (3840, 480, 96, 16) if wide else (1920, 552, 66, 72)
    assert all(not core[height:].any() for core, _ in masks.values())
    graph = (f'[0:v]extractplanes=y,split=3[l][r][stage];[l]crop=64:{height}:{inset-32}:0[a];'
             f'[r]crop=64:{height}:{width-inset-32}:0[b];[a][b]hstack[edges];'
             f'[stage]scale=128:{thumb}:flags=neighbor[small];[edges][small]vstack[v]')
    command = ['ffmpeg', '-nostdin', '-xerror', '-v', 'error', '-i', str(path),
               '-filter_complex', graph, '-map', '[v]', '-fps_mode', 'passthrough',
               '-f', 'rawvideo', '-pix_fmt', 'gray', '-']
    white, contrasts = [], []
    peak = np.zeros((thumb, 128), np.uint8)
    frame_size = (height + thumb) * 128
    timeline = [(0, '')] + rows + [(FRAMES, '')]
    with sp.Popen(command, stdout=sp.PIPE) as proc:
        for i, ((start, line), (end, upcoming)) in enumerate(zip(timeline, timeline[1:])):
            core, outline = (m[:height] for m in masks[line])
            for n in range(start, end):
                raw = proc.stdout.read(frame_size)
                assert len(raw) == frame_size, ('Truncated video', n)
                frame = np.frombuffer(raw, np.uint8).reshape(-1, 128)
                np.maximum(peak, frame[height:], out=peak)
                if n in (0, FRAMES - 1):
                    assert frame.mean() < 24, 'Expected black at the beginning and end'
                frame = frame[:height]
                other = timeline[i-1][1] if n == start else upcoming if n == end-1 else ''
                for name, side in (('left', frame[:, :64]), ('right', frame[:, 64:])):
                    if line:
                        luma = side[core].mean()
                        contrast = luma - side[outline].mean()
                        if clean:
                            assert luma < 214 or contrast < 65, (n, name, 'unexpected lyrics', line)
                            continue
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
    assert peak.max(axis=0).min() > 48 and peak.max(axis=1).min() > 48, 'Check for black bars'
    if clean:
        print(f'All {FRAMES} frames decoded, no matching lyrics detected on either side', flush=True)
        return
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
    parser.add_argument('--wide', action='store_true', help='Check the 3840×480 export')
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--lyrics-only', action='store_true', help='Check layout and cue text before export')
    mode.add_argument('--clean', action='store_true', help='Check the version without burnt-in lyrics')
    args = parser.parse_args()
    spec = '3840×480 60fps' if args.wide else '1080p60'
    label = '纯画面' if args.clean else '双侧字幕'
    path = OUT / f'五月天 - {TITLE} - {spec} {label}.mp4'
    rows = timeline()
    masks = glyphs(rows, args.wide)
    if not args.lyrics_only:
        media(path, args.wide)
        audio_sync(path)
        edges(path, rows, masks, args.wide, args.clean)
        if not args.wide:
            covers()
