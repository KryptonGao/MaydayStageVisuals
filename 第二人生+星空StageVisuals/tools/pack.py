"""Pack artwork, Three.js, controls, score and sound into one offline player."""
from base64 import b64encode
from pathlib import Path
import json
import re

root = Path(__file__).resolve().parents[1]
assets = root / 'assets'
page = (root / 'index.html').read_text()
out = root / '第二人生＋星空.html'

def inline(p):
    mime = {'.m4a':'audio/mp4','.jpg':'image/jpeg','.png':'image/png'}[p.suffix]
    return f'data:{mime};base64,' + b64encode(p.read_bytes()).decode('ascii')

css = (root / '../player/controls.css').read_text()
# Keep the offline-only rule outside the block refreshed by player/sync.mjs.
page = page.replace('<link rel="stylesheet" href="../player/controls.css">',
                    f'<style data-player="cangjie">\n{css}</style>\n'
                    '  <style>#sv-player .sv-home {display:none}</style>')
scripts = re.compile(r'<script defer src="([^"]+)"([^>]*)></script>\s*')
# Use the same scene list as the multi-file build.
scene_list = re.search(r'const paths=\[(.*?)\];', (root / 'renderer.js').read_text()).group(1)
art = {name:inline(assets / name) for name in re.findall(r"'([^']+)'", scene_list)}
blocks = ['<!--\n'+(root/'vendor/three.LICENSE.txt').read_text()+'-->',
          '<script>window.packedArt='+json.dumps(art,separators=(',',':'))+';</script>']
for file, attrs in scripts.findall(page):
    code = (root / file).read_text()
    assert '</script' not in code.lower()
    blocks.append(f'<script{attrs}>\n{code}</script>')
page = scripts.sub('',page).replace('src="assets/medley.m4a"','src="'+inline(assets/'medley.m4a')+'"')
page = page.replace('</body>', '\n'.join(blocks)+'\n</body>')
out.write_text(page)
print(out.name, round(out.stat().st_size/1048576,2), 'MiB')
