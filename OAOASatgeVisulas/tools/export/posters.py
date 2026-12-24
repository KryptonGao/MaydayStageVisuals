"""Capture the two camera compositions with vector type at native output size."""
from pathlib import Path
import subprocess
from playwright.sync_api import sync_playwright
from captions import FONT, WORK, HERE, DEST

subprocess.run(['node',str(HERE/'posters.mjs')],check=True)
DEST.mkdir(exist_ok=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',args=['--enable-webgl','--enable-gpu'])
    for w,h,layout in [(1920,1080,'横'),(1080,1920,'竖')]:
        p=b.new_page(viewport={'width':w,'height':h},device_scale_factor=1)
        p.route('http://local.invalid/',lambda r:r.fulfill(content_type='text/html; charset=utf-8',path=WORK/f'{w}.html'))
        p.route('http://local.invalid/bold.otf',lambda r:r.fulfill(content_type='font/otf',path=FONT))
        p.on('pageerror',lambda error:print('Error',error))
        p.on('console',lambda m:print(m.text[:300]) if m.type=='error' else None)
        p.goto('http://local.invalid/')
        p.wait_for_function('window.ready')
        p.evaluate('document.fonts.ready')
        print(p.evaluate('[scene.width,scene.height,document.fonts.check("700 36px Han")]'))
        p.screenshot(path=DEST/f'OAOA-{layout}版封面-{w}x{h}.jpg',quality=97)
        p.close()
    b.close()
