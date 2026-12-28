"""Edit supplied concert audio and compute normalized stage envelopes. Run from project directory."""
from pathlib import Path
import base64, subprocess, json
import numpy as np
from scipy.ndimage import gaussian_filter1d, uniform_filter1d, maximum_filter1d

root = Path(__file__).resolve().parent.parent
from edit import edit
tmp=edit()
def extract(*args):
    return subprocess.check_output(['ffmpeg', '-v', 'error', '-y', '-i', str(tmp),
                                    '-map','0:a:0', *args])

sr = 24000
mono = np.frombuffer(extract('-ac','1','-ar',str(sr),'-f','f32le','-'),dtype=np.float32)
assert len(mono)==round(178.775625*sr)
win, hop = 1024, 120
frames = np.lib.stride_tricks.sliding_window_view(np.pad(mono,(win//2,win//2)),win)[::hop]
bins = np.abs(np.fft.rfft(frames*np.hanning(win),axis=1))
freq = np.fft.rfftfreq(win,1/sr)
def band(lo,hi):
    return np.sqrt((bins[:,(freq>=lo)&(freq<hi)]**2).mean(axis=1))
def scale(y,lo=3,hi=98):
    a,b=np.percentile(y,(lo,hi))
    return np.clip((y-a)/(b-a),0,1)
def power(x,sigma):
    return scale(np.log(.08*np.median(x)+gaussian_filter1d(x,sigma)))
def transients(x):
    y = gaussian_filter1d(x,1.5)
    delta = np.maximum(0,y-np.roll(y,5))
    delta[:5] = 0
    return delta/np.maximum(uniform_filter1d(y,161),.35*np.median(y))
lo,mid,hi = band(32,145),band(190,1900),band(3000,10500)
attacks = 1.3*transients(band(38,90))+.85*transients(mid)+transients(hi)
trigger = scale(maximum_filter1d(gaussian_filter1d(attacks,1.4),5),73,99.5)
for i in range(1,len(trigger)): trigger[i]=max(trigger[i],trigger[i-1]*.929)
trigger = gaussian_filter1d(trigger,1.8)
allfreq = np.sqrt((bins**2).mean(axis=1))
env = np.stack([power(lo,4),power(mid,6),power(hi,4),trigger,power(allfreq,9)],axis=1)[::4]
raw = (env*255).round().astype('uint8').tobytes()
print('seconds:',len(mono)/sr,'frames:',len(env),'min/max/percentiles:')
print(np.percentile(env,[0,10,25,50,75,90,100],axis=0))
# Anchors follow low-drum transients; the short live transition is interpolated,
# not locked to the tempo of either main section.
anchors=[
    [-.925,0], [95.675,161], [97.63,164], [102.91,173],
    [106.265,178], [108.889,182], [111.549,186], [113.17,188.5],
    [115.166,191], [116.668,193], [117.347,194], [120.21,198],
    [168.21,262], [170.06,265], [170.66,266], [174.08,271], [178.78,277]
]
js='''// Fly To 2025 现场剪辑音频分析，50 Hz。运行 tools/build.py 可重建。
// 过门按实录重音分段插值。1.475s 和 120.210s 分别是两段的参考小节起点。
(() => {
  'use strict';
  const grid = @ANCHORS@;
  const data = Uint8Array.from(atob('@DATA@'), c => c.charCodeAt(0));
  function at(t) {
    let i = 0;
    while (i + 2 < grid.length && t >= grid[i + 1][0]) i++;
    const [t0,b0] = grid[i], [t1,b1] = grid[i+1];
    const rate = (b1-b0)/(t1-t0);
    const beat = b0+(t-t0)*rate;
    const f = Math.min(data.length/5-1,Math.max(0,t*50));
    const k = Math.floor(f), x = f-k, a = k*5, b = Math.min(a+5,data.length-5);
    const sample = j => (data[a+j]*(1-x)+data[b+j]*x)/255;
    return {beat, phase: beat-Math.floor(beat), bpm: rate*60,
      low:sample(0), mid:sample(1), high:sample(2), hit:sample(3), level:sample(4)};
  }
  function time(beat) {
    let i = 0;
    while (i + 2 < grid.length && beat >= grid[i+1][1]) i++;
    const [t0,b0] = grid[i], [t1,b1] = grid[i+1];
    return t0 + (beat-b0)*(t1-t0)/(b1-b0);
  }
  window.LiveDynamics = Object.freeze({at, time, duration:@DURATION@});
})();
'''.replace('@ANCHORS@',json.dumps(anchors,separators=(',',':'))).replace('@DURATION@',str(len(mono)/sr)).replace('@DATA@',base64.b64encode(raw).decode())
dtmp=tmp.with_name('dynamics.js')
dtmp.write_text(js,encoding='utf-8')
tmp.replace(root/'live.m4a')
dtmp.replace(root/'dynamics.js')
