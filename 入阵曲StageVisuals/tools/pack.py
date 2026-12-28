"""Build a portable HTML with the local controls, renderer and original AAC."""
from pathlib import Path
from base64 import b64encode
import re

root = Path(__file__).resolve().parents[1]
page = (root / 'index.html').read_text()
css = (root / '../player/controls.css').read_text()
page = page.replace('<link rel="stylesheet" href="../player/controls.css">',
    '<style>\n' + css + '\n#sv-player .sv-home { display:none }\n</style>')
audio = b64encode((root / '入阵曲.m4a').read_bytes()).decode()
page = page.replace('src="入阵曲.m4a"', 'src="data:audio/mp4;base64,' + audio + '"')

# Inline scripts execute immediately, so put the ordered set after the controls.
scripts = []
def embed(match):
    file, attributes = match.groups()
    js = (root / file).read_text()
    if file == 'player.js':
        js = js.replace('无法播放，请确认「入阵曲.m4a」与网页在同一目录。','无法播放内嵌音轨，请用 Chrome 打开这个文件。')
        js = js.replace('无法读取同目录的「入阵曲.m4a」。','无法读取内嵌音轨。')
    scripts.append(f'<script{attributes}>\n{js}\n</script>')
    return ''

page = re.sub(r'  <script defer src="([^"]+)"([^>]*)></script>\n', embed, page)
page = page.replace('</body>', '\n'.join(scripts) + '\n</body>')
(root / '入阵曲.html').write_text(page)
