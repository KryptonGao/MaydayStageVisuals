"""Run python3 tools/check-cities.py [--overview cities.jpg] after building both pages."""
import argparse
import ast
import re
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageStat
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
START, END = 325.68, 393.39


def scenes():
    source = (ROOT / 'js/score.js').read_text()
    match = re.search(r'export\s+const\s+cities\s*=\s*(\[(?:[^\[\]]|\[[^\[\]]*\])*\])', source)
    assert match, 'Missing cities array in js/score.js'
    rows = ast.literal_eval(re.sub(r'//.*', '', match[1]))
    cuts = [(start, name) for start, name, *_ in rows if start < END]
    assert len(cuts) >= 15 and cuts[0][0] == START, 'Expected at least 15 cities from 05:25.68'
    assert len({name for _, name in cuts}) == len(cuts), 'Repeated scene ID'
    samples, images = [], set()
    for (start, name), (stop, _) in zip(cuts, cuts[1:] + [(END, None)]):
        assert start < stop, f'Invalid cut at {start}'
        with Image.open(ROOT / 'media/cities' / f'{name}.jpg') as photo:
            assert photo.width >= 1280 and photo.height >= 720, f'{name} is only {photo.size}'
            signature = photo.convert('RGB').resize((32, 18)).tobytes()
            assert signature not in images, f'Duplicate image at {name}'
            images.add(signature)
            print(f'{start:6.2f}  {photo.width}×{photo.height}  {name}')
        samples.append((round((start + stop) / 2, 2), name))
    return samples


def capture(browser, path, samples):
    page = browser.new_page(viewport={'width': 1280, 'height': 720}, offline=True)
    errors, frames = [], []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.on('console', lambda msg: errors.append(msg.text[:400]) if msg.type == 'error' else None)
    # Chrome cancels an outstanding media byte-range request on seek.
    def on_failure(req):
        if req.resource_type != 'media' or req.failure != 'net::ERR_ABORTED':
            errors.append((req.url[:120], req.failure))
    page.on('requestfailed', on_failure)
    page.goto(path.as_uri())
    page.wait_for_selector('#fromStart:enabled, #error:not([hidden])')
    assert page.is_hidden('#error') and not errors, (path.name, page.inner_text('#error'), errors)
    page.add_style_tag(content='#bottom,#feedback{display:none!important}')
    # Seek via the player while paused, so the two real WebGL frames use the same audio time.
    for t, name in samples:
        page.eval_on_selector('#scrub', '''(bar,t)=>{
            bar.value=t; bar.dispatchEvent(new Event("input"))
        }''', t)
        page.wait_for_function('''t=>live.paused && !live.seeking && Math.abs(live.currentTime-t)<.01
            && intro.style.visibility==="hidden" && !player.classList.contains("start")''', arg=t)
        frame = Image.open(BytesIO(page.screenshot())).convert('RGB')
        assert page.is_hidden('#error') and not errors, (path.name, name, errors)
        assert ImageStat.Stat(frame.convert('L')).stddev[0] > 10, f'{path.name}: blank at {t}'
        frames.append(frame)
    page.close()
    return frames


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--overview', type=Path, help='Optional contact sheet with sample times')
    args = parser.parse_args()
    samples = scenes()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome', args=['--enable-webgl', '--mute-audio'])
        frames = capture(browser, ROOT / 'index.html', samples)
        standalone = capture(browser, next(ROOT.glob('五月天*.html')), samples)
        browser.close()

    sheet = Image.new('RGB', (4*368, ((len(samples)+3)//4)*232), '#070b18')
    for i, ((t, name), a, b) in enumerate(zip(samples, frames, standalone)):
        delta = ImageStat.Stat(ImageChops.difference(a, b))
        assert max(delta.rms) < 1, f'{name} at {t}: HTML versions differ, RMS {delta.rms}'
        if i:
            diff = ImageStat.Stat(ImageChops.difference(a, frames[i-1]))
            assert max(diff.mean) > 3, f'{name} did not change after seeking'
        if args.overview:
            x, y = i%4*368, i//4*232
            sheet.paste(a.resize((368, 207), Image.Resampling.LANCZOS), (x, y))
            ImageDraw.Draw(sheet).text((x+7, y+212), f'{int(t//60):02}:{t%60:05.2f}   {name}', fill='white')
    if args.overview:
        sheet.save(args.overview, quality=94)
    print(f'{len(samples)} city samples matched in both offline HTML versions.')


if __name__ == '__main__':
    main()
