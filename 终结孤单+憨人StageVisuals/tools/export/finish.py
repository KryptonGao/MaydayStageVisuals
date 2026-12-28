"""Typeset transparent lyrics, apply frame-exact cuts and mux the original audio."""
import base64
import json
import os
from pathlib import Path
import subprocess as sp
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
WORK = ROOT / '.analysis/render'
FONT = Path(os.getenv('HAN_BOLD', Path.home()/'Library/Fonts/SourceHanSansSC-Bold-2.otf'))
TITLE = '终结孤单＋憨人'
OUTPUT = ROOT / '导出' / f'五月天 - {TITLE} - 1080p60 双侧字幕.mp4'
FPS = 60
FRAMES = 10727
FILTER = ('[1:v]format=yuva420p,split=2[left][right];'
          '[0:v][left]overlay=x=0:y=0:format=yuv420:shortest=1[tmp];'
          '[tmp][right]overlay=x=main_w-overlay_w:y=0:format=yuv420:shortest=1[v]')


def timecodes(lines, frames=FRAMES):
    cuts = {0: ''}
    last = 0
    for start, stop, text in lines:
        a, b = (int(time * FPS + .5) for time in (start, stop))
        if not (last <= a < b <= frames and text and text.strip() == text):
            raise ValueError((start, stop, text))
        cuts[a] = text
        cuts[b] = ''
        last = b
    cuts[frames] = ''
    return cuts


def strips(cuts):
    WORK.mkdir(exist_ok=True, parents=True)
    texts = list(dict.fromkeys(cuts.values()))
    with sync_playwright() as p:
        browser = p.chromium.launch(channel='chrome', headless=True)
        page = browser.new_page()
        page.route('http://localhost/bold.otf', lambda r: r.fulfill(path=FONT, content_type='font/otf'))
        page.route('http://localhost/', lambda r: r.fulfill(body='<!doctype html>', content_type='text/html'))
        page.goto('http://localhost/')
        imgs = page.evaluate((HERE/'subtitle.js').read_text(), texts)
        browser.close()
    for i, data in enumerate(imgs):
        (WORK/f'line{i:02}.png').write_bytes(base64.b64decode(data))
    # Setting every source to a 1/60 time base avoids the 25 fps PNG default.
    spec = ['ffconcat version 1.0']
    times = list(cuts)
    for i, frame in enumerate(times):
        idx = texts.index(cuts[frame])
        spec.extend([f'file line{idx:02}.png', 'option framerate 60'])
        if i+1 < len(times):
            spec.append(f'duration {(times[i+1]-frame)/FPS:.9f}')
    path = WORK / 'lines.ffconcat'
    path.write_text('\n'.join(spec)+'\n')
    pts = sp.check_output(['ffprobe','-v','error','-f','concat','-safe','0','-i',path,
                           '-show_entries','packet=pts','-of','csv=p=0'],text=True)
    if list(map(int,pts.split())) != times:
        raise ValueError('Wrong caption time base')
    return path


def encode():
    video = WORK / 'stage.mp4'
    cues = json.loads((HERE/'lines.json').read_text())
    subtitle = strips(timecodes(cues))
    OUTPUT.parent.mkdir(exist_ok=True)
    temp = WORK / 'final.partial.mp4'
    print(f'{len(cues)} lines • {FRAMES} frames • {FONT}', flush=True)
    sp.run(['ffmpeg','-nostdin','-v','warning','-stats_period','5','-stats','-y',
            '-i',video, '-f','concat','-safe','0','-i',subtitle,'-i',ROOT/'live.m4a',
            '-filter_complex',FILTER,'-map','[v]','-map','2:a:0','-map_metadata','-1',
            '-metadata','artist=五月天','-metadata',f'title={TITLE}',
            '-c:v','libx264','-preset','fast','-crf','14','-profile:v','high','-level:v','4.2',
            '-pix_fmt','yuv420p','-g','120','-maxrate','50M','-bufsize','62M',
            '-x264-params','aq-mode=3:aq-strength=0.85:colorprim=bt709:transfer=bt709:colormatrix=bt709','-color_range','tv',
            '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
            '-fps_mode','passthrough','-video_track_timescale','60000','-movie_timescale','240000',
            '-c:a','copy','-movflags','+faststart',temp],check=True)
    streams = json.loads(sp.check_output(['ffprobe','-v','error','-show_streams','-of','json',temp]))['streams']
    v, a = streams
    assert (v['width'],v['height'],v['avg_frame_rate'],int(v['nb_frames'])) == (1920,1080,'60/1',FRAMES)
    assert a['codec_name']=='aac' and abs(float(a['duration']) - float(v['duration'])) < 1/FPS
    temp.replace(OUTPUT)
    print(OUTPUT)


if __name__ == '__main__':
    encode()
