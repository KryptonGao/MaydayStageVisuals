"""Bundle the browser player. Keep MP3 bytes intact and all effects live."""
import base64
import re
from pathlib import Path

root = Path(__file__).resolve().parents[1]
page = (root / 'index.html').read_text(encoding='utf-8')
css = (root.parent / 'player/controls.css').read_text(encoding='utf-8')
page = page.replace('<link rel="stylesheet" href="../player/controls.css">',
                    '<style>\n' + css + '\n#sv-player .sv-home { display:none }\n</style>')
licence = (root / 'vendor/three.LICENSE.txt').read_text(encoding='utf-8')
scripts = ['<!--\n' + licence + '\n-->']

def embed(match):
    path, attributes = match.groups()
    contents = (root / path).read_text(encoding='utf-8')
    if path == 'player.js':
        contents = contents.replace('无法播放，请确认「棠棣赋.mp3」与网页在同一目录。', '请使用支持 MP3 播放的浏览器。')
        contents = contents.replace('无法读取同目录的「棠棣赋.mp3」。','无法读取内嵌音轨。')
    contents = re.sub(r'</script', r'<\\/script', contents, flags=re.I)
    scripts.append(f'<script{attributes}>\n{contents}\n</script>')
    return ''

page = re.sub(r'  <script defer src="([^"]+)"([^>]*)></script>\n', embed, page)
page = page.replace('</body>', '\n'.join(scripts) + '\n</body>')
mp3 = (root / '棠棣赋.mp3').read_bytes()
page = page.replace('src="棠棣赋.mp3"', 'src="data:audio/mpeg;base64,' + base64.b64encode(mp3).decode() + '"')
(root / '棠棣赋.html').write_text(page, encoding='utf-8')
