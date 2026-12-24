"""Prepare frame-exact transparent titles for FFmpeg and an editable LRC."""
import base64, os
from decimal import Decimal
from pathlib import Path
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
WORK = ROOT/'.export'
DEST = ROOT/'导出'
FONT = Path(os.environ.get('FONT',Path.home()/'Library/Fonts/SourceHanSansSC-Bold-2.otf'))
START, END = 5729, 23760
FPS = 60

def rows():
    yield START, ''
    for row in (HERE/'lyrics.tsv').read_text().splitlines():
        time, _, text = row.partition('\t')
        yield round(Decimal(time)*FPS), text

def lrc(frame):
    minutes, cs = divmod(round(frame*100/FPS),6000)
    return f'[{minutes:02}:{cs//100:02}.{cs%100:02}]'

def render_strips(lines):
    WORK.mkdir(exist_ok=True)
    with sync_playwright() as pw:
        b=pw.chromium.launch(channel='chrome')
        p=b.new_page()
        p.route('http://local.invalid/',lambda r:r.fulfill(content_type='text/html',body='<!doctype html>'))
        p.route('http://local.invalid/bold.otf',lambda r:r.fulfill(content_type='font/otf',path=FONT))
        p.goto('http://local.invalid/')
        pngs=p.evaluate((HERE/'captions.js').read_text(),dict(lines=lines))
        for i,data in enumerate(pngs):
            (WORK/f'strip-{i}.png').write_bytes(base64.b64decode(data))
        b.close()

def main():
    WORK.mkdir(exist_ok=True)
    DEST.mkdir(exist_ok=True)
    cues = list(rows())
    lines = list(dict.fromkeys(s for frame,s in cues))
    render_strips(lines)
    fflist=['ffconcat version 1.0']
    for (frame,s),(stop,_) in zip(cues,cues[1:]+[(END,'')]):
        assert stop>frame
        fflist.extend([f"file 'strip-{lines.index(s)}.png'",'option framerate 60',f'duration {(stop-frame)/FPS:.9f}'])
    (WORK/'strips.ffconcat').write_text('\n'.join(fflist)+'\n')
    (DEST/'OAOA-现场版歌词.lrc').write_text(''.join(lrc(frame)+s+'\n' for frame,s in cues[1:]))
    print(sum(bool(s) for frame,s in cues),'lines,',len(lines)-1,'unique strips')

if __name__=='__main__':
    main()
