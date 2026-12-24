"""Build a standalone local player with the unmodified recording in the page."""
from base64 import b64encode
from pathlib import Path
import re

src = Path(__file__).resolve().parent
root = src.parent
html = (src / 'index.html').read_text(encoding='utf-8')
ui = root.parent / 'player'
html = html.replace('<link rel="stylesheet" href="../../player/controls.css">',
                    '<style data-player="forget">\n' + (ui / 'controls.css').read_text(encoding='utf-8') + '</style>')
html = html.replace('<script src="../../player/controls.js" data-player="forget"></script>',
                    '<script data-player="forget">\n' + (ui / 'controls.js').read_text(encoding='utf-8') + '</script>')
css = (src / 'stage.css').read_text(encoding='utf-8')
html = html.replace('<link rel="stylesheet" href="./stage.css">', f'<style>\n{css}</style>')
def script(match):
    source = (src / match[1]).read_text(encoding='utf-8')
    return f'<script>\n{source}\n</script>'
html = re.sub(r'<script src="\./([a-z]+\.js)"></script>', script, html)
track = b64encode((root / '忘词.mp3').read_bytes()).decode('ascii')
html = html.replace('../忘词.mp3', 'data:audio/mpeg;base64,' + track)
assert all(url.startswith("data:") for url in re.findall(r'(?:href|src)="([^"]+)"', html)), "Unexpected external dependency"
(root / 'index.html').write_text(html, encoding='utf-8')
