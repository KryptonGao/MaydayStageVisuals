"""Export both native poster layouts with the project's scene and outlined title."""
from copy import deepcopy
from pathlib import Path
from xml.etree import ElementTree as ET
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / '导出'
SVG = 'http://www.w3.org/2000/svg'
XLINK = 'http://www.w3.org/1999/xlink'
ET.register_namespace('', SVG)
ET.register_namespace('xlink', XLINK)


def lettering(portrait):
    svg = ET.parse(ROOT / 'art/lettering.svg').getroot()
    defs, logo = svg
    # Finer steps keep the extruded edges smooth at full poster size.
    face = logo[-1]
    face.set('stroke', 'url(#milk)')
    layers = []
    for step in range(108, 0, -1):
        d = step / 2
        layer = deepcopy(logo[2])
        layer.set('transform', f'translate({d * .24} {d * .81}) scale({1 - d * .0015})')
        layers.append(layer)
    logo[2:] = [*layers, face]
    if portrait:
        svg.set('viewBox', '0 0 1080 1920')
        title = defs[0]
        glyphs = list(title)
        uses = list(logo)[2:]
        defs.remove(title)
        logo[:] = list(logo)[:2]  # Keep the MAYDAY lettering and its two rays.
        logo.set('transform', 'translate(555 814) rotate(-5) skewX(-10)')
        for name, letters, offset, y, scale in (
            ('first', glyphs[:4], 265, 0, 1),
            ('second', glyphs[4:], -428, 320, 1.19),
        ):
            parts = ET.SubElement(defs, f'{{{SVG}}}g', id=name)
            group = ET.SubElement(parts, f'{{{SVG}}}g', transform=f'translate({offset} 0)')
            group.extend(letters)
            line = ET.SubElement(logo, f'{{{SVG}}}g', transform=f'translate(0 {y}) scale({scale})')
            for layer in uses:
                copy = deepcopy(layer)
                copy.set(f'{{{XLINK}}}href', '#' + name)
                line.append(copy)
    return ET.tostring(svg, encoding='unicode')


def cover(browser, portrait):
    w, h = (1080, 1920) if portrait else (1920, 1080)
    page = browser.new_page(viewport={'width': w, 'height': h}, device_scale_factor=1)
    turn = -90 if portrait else 0
    page.set_content(f"""<!doctype html><meta charset="utf-8">
      <style>
        body {{ margin:0; overflow:hidden; background:#000 }}
        canvas {{ position:absolute; top:50%; left:50%; width:1920px; height:1080px;
                  transform:translate(-50%,-50%) rotate({turn}deg) }}
        div {{ position:absolute; inset:0; background:
             radial-gradient(ellipse at 50% 48%,#87031744 2%,transparent 70%),
             linear-gradient(transparent 75%,#40032058) }}
        svg {{ display:block; width:100%; height:100%; filter:drop-shadow(0 12px 18px #6e021f5c) }}
      </style>
      <canvas id="stage"></canvas><div>{lettering(portrait)}</div>""")
    page.evaluate('window.requestIdleCallback = () => 0')
    for script in ('vendor/three.min', 'dynamics', 'stage-type', 'stage-kit', 'tunnels',
                   'garage', 'room', 'cell', 'city'):
        page.add_script_tag(path=ROOT / (script + '.js'))
    if portrait:
        # Turn the camera and its full-size render surface in opposite directions.
        # The portrait lens then uses the entire sensor, without cropping the set.
        page.evaluate("""() => {
            const make=window.makeTunnels;
            window.makeTunnels=()=>{
                const set=make(), {camera,update}=set;
                set.update=(...args)=>{
                    update(...args);
                    camera.rotateZ(Math.PI/2);
                    camera.fov=2*Math.atan(Math.tan(100*Math.PI/360)/camera.aspect)*180/Math.PI;
                    camera.updateProjectionMatrix();
                };
                return set;
            };
        }""")
    page.add_script_tag(path=ROOT / 'renderer.js')
    page.evaluate("""() => {
        stageVisuals.render(-1);
        const gl=stage.getContext('webgl2');
        if (stage.width!==1920 || stage.height!==1080 || gl.getError()) throw Error('Render failed');
    }""")
    label = '竖' if portrait else '横'
    target = OUT / f'五月天 - 终结孤单＋憨人 - {label}版封面 {w}×{h}.png'
    page.screenshot(path=target)
    page.close()
    print(target)


if __name__ == '__main__':
    OUT.mkdir(exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(channel='chrome', headless=True, args=['--enable-gpu', '--mute-audio'])
        for portrait in (False, True):
            cover(browser, portrait)
        browser.close()
