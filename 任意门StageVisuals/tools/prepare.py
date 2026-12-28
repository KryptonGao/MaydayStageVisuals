"""Update file://-compatible assets and lyric cue points from the local sources."""
from pathlib import Path
import base64
import json
import re

root = Path(__file__).resolve().parents[1]
lyrics = []
for line in (root/'任意门.lrc').read_text().splitlines():
    m, s, words = re.match(r'\[(\d+):([.\d]+)\](.*)', line).groups()
    t = round(int(m)*60 + float(s), 2)
    if t >= 11:
        lyrics.append([t, words.strip()])
# Clear the screen for instrumental passages and sustained final chords.
for t in [84.3, 165.35, 196.72, 232.9, 259.3]:
    lyrics.append([t, ''])
(root/'lyrics.js').write_text('window.lines = [\n' + ',\n'.join(
    '  '+json.dumps(item,ensure_ascii=False) for item in sorted(lyrics))+'\n];\n')

# Browsers do not allow uploading a file:// neighbour directly to WebGL.
# Store the four compressed texture sheets as data URIs in one classic script.
if (root/'.work/plates').is_dir():
    plates = {}
    for key in ['studio', 'memories', 'facades', 'journeys']:
        data = (root/f'.work/plates/{key}.jpg').read_bytes()
        plates[key] = 'data:image/jpeg;base64,'+base64.b64encode(data).decode()
    (root/'art/plates.js').write_text('window.Plates = '+json.dumps(plates,indent=2)+';\n')
