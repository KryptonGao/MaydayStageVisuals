"""Regenerate the local playback track, captions and envelopes with Python, numpy and ffmpeg."""
from pathlib import Path
import subprocess as sp
import json, base64, re, os
import numpy as np

os.chdir(Path(__file__).resolve().parent.parent)
rate = 44100
src = sp.check_output(['ffmpeg', '-loglevel', 'error', '-i', '盛夏光年 live in the sky.mp3', '-f', 'f32le', '-ar', str(rate), '-ac', '2', '-'])
src = np.frombuffer(src, dtype='<f4').reshape(-1, 2)
skip = round(rate*16*60/91)
start = round(rate*10.225)
# Crossfade at the two correlated downbeats, leaving the attack of the solo intact.
n = round(.0325*rate)
blocks = []
pos = start
for at in (12.121, 133.705):
    i = round(at*rate)
    blocks.append(src[pos:i-n])
    w = (.5 - .5*np.cos(np.linspace(0, np.pi, 2*n)))[:,None]
    blocks.append(((src[i-n:i+n]*(1-w) + src[i+skip-n:i+skip+n]*w) /
                  np.sqrt(1-.65*w*(1-w))).astype('f'))
    pos = i+skip+n
blocks.append(src[pos:])
track = np.concatenate(blocks)
track[:8820] *= np.linspace(0, 1, 8820)[:,None]
track[-2205:] *= np.linspace(1, 0, 2205)[:,None]
track *= min(1,.991 / np.abs(track).max())
sp.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(rate),'-ac','2','-i','-',
        '-sample_fmt','s16','-c:a','flac','-compression_level','6','-metadata','artist=五月天',
        '-metadata','title=盛夏光年 · 绿版舞台剪辑','盛夏光年-舞台版.flac'], input=track.tobytes(), check=True)
print(len(track)/rate, 'seconds')
# Four envelopes, sampled against the edited audio, also available on a file: URL.
hop = rate // 50
mono = np.pad(track.mean(1), (1024, 1024))
window = np.hanning(2048)
frames = np.lib.stride_tricks.sliding_window_view(mono,2048)[::hop]
spectrum = np.concatenate([np.abs(np.fft.rfft(a*window, axis=1)).astype('f') for a in np.array_split(frames, 24)])
def scaled(x):
    return np.minimum(1, x/np.percentile(x, 98.5))
def energy(f,g):
    return np.linalg.norm(spectrum[:,f:g],axis=1)
def impulse(f,g):
    a = np.sqrt(spectrum[:,f:g])
    return np.maximum(0, a-np.roll(a,2,axis=0)).mean(1)
bands = [energy(1,6), impulse(2,10), impulse(90,530), energy(15,180)]
data = np.column_stack([scaled(x) for x in bands])
payload = base64.b64encode(np.round(255*data).astype(np.uint8).tobytes()).decode()
Path('envelopes.js').write_text('// 50 Hz, interleaved bass, attack, cymbals, midrange. See tools/prepare.py.\nwindow.SummerMusic=Uint8Array.from(atob("'+payload+'"),c=>c.charCodeAt(0));\n')
captions=[]
for match in re.finditer(r'\[(\d+):(\d+\.\d+)\](.*)',Path('盛夏光年.lrc').read_text()):
    t = int(match[1])*60+float(match[2])
    if t < 30 or 135 < t < 145: continue
    t -= (start + skip*(2 if t>145 else 1))/rate
    captions.append([round(t,3),match[3].strip().replace(' ', '　')])
for t in [38.32, 46.44, 93.74, 103.91, 120.69, 144.34, 155.29]:
    captions.append([t, ''])
captions.sort()
Path('lyrics.js').write_text('// 盛夏光年.lrc after concert edits, with instrumental gaps.\nwindow.SummerLyrics = [\n  '+',\n  '.join(json.dumps(s,ensure_ascii=False) for s in captions)+'\n];\n')
