"""Build a portable HTML with the local controls, renderer and original MP3."""
from pathlib import Path
from base64 import b64encode
import re

root = Path(__file__).resolve().parents[1]
page = (root / 'index.html').read_text()
css = (root / '../player/controls.css').read_text()
page = page.replace('<link rel="stylesheet" href="../player/controls.css">',
    '<style>\n' + css + '\n#sv-player .sv-home { display:none }\n</style>')
title = b64encode((root / "title.svg").read_bytes()).decode()
page = page.replace('src="title.svg"', 'src="data:image/svg+xml;base64,' + title + '"')
audio = b64encode((root / '任意门.mp3').read_bytes()).decode()
page = page.replace('src="任意门.mp3"', 'src="data:audio/mpeg;base64,' + audio + '"')

# Inline scripts execute immediately, so put the ordered set after the controls.
scripts = []
def embed(match):
    file, attributes = match.groups()
    js = (root / file).read_text()
    if file == 'vendor/three.min.js':
        js = '/*\n' + (root/'vendor/three.LICENSE.txt').read_text() + '\n*/\n' + js
    if file == 'player.js':
        js = js.replace('无法播放，请确认「任意门.mp3」与网页在同一目录。','无法播放内嵌音轨，请用 Chrome 打开这个文件。')
        js = js.replace('无法读取同目录的「任意门.mp3」。','无法读取内嵌音轨。')
    scripts.append(f'<script{attributes}>\n{js}\n</script>')
    return ''

page = re.sub(r'  <script defer src="([^"]+)"([^>]*)></script>\n', embed, page)
page = page.replace('</body>', '\n'.join(scripts) + '\n</body>')
(root / '任意门.html').write_text(page)
