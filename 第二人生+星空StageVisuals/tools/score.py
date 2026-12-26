"""Re-time the supplied LRCs and measure low-frequency accents from the final stereo edit."""
import json, re, subprocess
from pathlib import Path
import numpy as np

root = Path(__file__).resolve().parents[1]

def select(song, a, b, offset, stretch=1):
    for line in (root/song/(song + '.lrc')).read_text(encoding='utf-8-sig').splitlines():
        m = re.match(r'\[(\d+):([\d.]+)\](.*)', line)
        if not m: continue
        src = 60 * int(m[1]) + float(m[2])
        if a <= src < b:
            yield [round((src + offset)*stretch,3), m[3].strip()]

cues = [*select('第二人生', 193.62, 220.08, -193.62, 85/84), [28.49,''],
        *select('星空', 14.6, 58, 15.594), [71.81,''], *select('星空',104.1,260,-30.12), [225.97,'']]
# The two phrases continue after instrumental rests. Remove lingering captions during each rest.
cues.extend([[144.7,'']])
cues.sort()
env = []
file = root/'assets'/'medley.m4a'
if file.exists():
    raw = subprocess.check_output(['ffmpeg','-v','error','-i',str(file),'-ac','1','-ar','6000','-f','f32le','-'])
    x = np.frombuffer(raw,dtype='<f4')
    win = np.lib.stride_tricks.sliding_window_view(np.pad(x, (240,240)),480)[::200]
    bands = np.abs(np.fft.rfft(win*np.hanning(480),axis=1))[:,3:14]
    power = np.linalg.norm(bands,axis=1)
    hit = np.maximum(np.diff(bands,axis=0,prepend=bands[:1]),0).sum(axis=1)
    strength = .72*power/np.percentile(power,98)+.46*hit/np.percentile(hit,99)
    for i in range(1,len(strength)):
        strength[i] = max(strength[i],strength[i-1]*.795)
    env = (np.minimum(1,strength)*255).astype('uint8').tolist()
score = 'window.Cues = [\n  ' + ',\n  '.join(json.dumps(c,ensure_ascii=False) for c in cues) + '\n];\n'
score += 'window.Accents = '+json.dumps(env,separators=(',',':'))+';\n'
(root/'score.js').write_text(score)
