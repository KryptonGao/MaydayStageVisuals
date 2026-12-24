"""Short, separately voiced downstrokes from the local GarageBand guitar."""
from pathlib import Path
import subprocess as sp
import numpy as np
from scipy import signal as sg

SR = 44100
STRAT = Path('/Library/Application Support/Logic/EXS Factory Samples/07 Guitars/01 Electric Guitars/Vintage Strat_consolidated.caf')
# Two sets of picked notes in the stock Vintage Strat instrument. The offsets
# refer to the 44.1 kHz PCM stream on this machine, not the container bytes.
NOTES = [
    {40:561000,41:2054800,43:2377540,45:0,47:1209340,50:1487860,
     52:2699180,55:4718560,57:5963760,59:4193200,60:10397640,
     62:6504300,64:10657680,65:13478300,67:6224020},
    {40:883520,41:17242940,43:16391100,45:16068580,47:15811400,
     50:16985980,52:17566560,55:18437980,57:18705280,59:18211820,
     60:20634460,62:19194780,64:20409180,65:21452640,67:18938700}
]
CHORDS = {'F':[41,48,53,57,60,65], 'G':[43,50,55,59,62,67],
          'E5':[40,47,52,59,64], 'Em':[40,47,52,55,59,64], 'Am':[45,52,57,60,64], 'C':[48,55,60,64,67]}
# Start, time to mute, fingering, velocity. The last C is re-articulated twice.
STROKES = [(1.627,.545,'F',1.03), (2.330,.765,'G',1),
           (3.475,.535,'Em',.96), (4.178,.725,'Am',.97),
           (5.320,.553,'F',.98), (6.026,.762,'G',1),
           (7.165,.31,'C',1.04), (7.551,.27,'C',.83), (7.882,.338,'C',1.)]

# Follow the studio harmony for the next bar, under the original guitars.
RING_OUT=[(8.096,.45,'E5',.45), (8.55,.47,'E5',.35),
          (9.015,.70,'F',.26), (9.707,.56,'G',.13)]

def read_pickups():
    if STRAT.is_file():
        x = np.frombuffer(sp.check_output(['ffmpeg','-v','error','-i',str(STRAT),'-ac','1','-ar',str(SR),'-f','f32le','-']),dtype='<f4')
        if len(x) == 25567232:
            return x
    return None

def band(x,lo,hi):
    return sg.sosfilt(sg.butter(2,[lo,hi],fs=SR,btype='bandpass',output='sos'),x)

def amp(x):
    # High-gain rhythm amp. Tighten low strings before the first tube, then
    # drive a second stage with the pick attack and the first stage harmonics.
    x=band(x,114,10600)
    pre=sg.resample_poly(x+.76*band(x,840,5850),4,1)
    pre=np.tanh(5.65*pre+.135)-np.tanh(.135)
    pre=sg.sosfilt(sg.butter(1,[218,7500],fs=SR*4,btype='bandpass',output='sos'),pre)
    hot=np.tanh(pre*2.6-.06)+np.tanh(.06)
    y=sg.resample_poly(hot+.11*pre,1,4)
    # Speaker voicing with a low resonance and a broad upper-mid bite.
    return sg.lfilter(CAB,[1.],y)

CAB=sg.minimum_phase(sg.firwin2(513,
    [0,55,105,160,280,450,820,1150,1700,2600,3500,4250,4900,6200,7800,10000,12000,16200,22050],
    [0,.16,.93,1.06,.66,.55,.85,.73,.78,1.35,1.67,1.60,1.06,1.02,.68,.42,.18,.02,0],
    fs=SR),half=False)

def strums(n,studio):
    x = read_pickups()
    rng = np.random.default_rng(130)
    output = np.zeros((2,n))
    for j,(start,hold,chord,gain) in enumerate(STROKES+RING_OUT):
        a = round((start-.008)*SR)
        k = min(n-a,round((hold+.055)*SR))
        t = np.arange(k)/SR
        mute = np.cos(np.pi*.5*np.clip((t-hold+.065)/.096,0,1))**2
        for c in (0,1):
            if x is None:
                # A portable fallback uses the studio chord alone.
                w = studio[c,a:a+k]-.58*studio[1-c,a:a+k]
                w = w * (.42/max(w.std(),1e-5))
            else:
                w = np.zeros(k)
                spacing = rng.uniform(.004,.0068)
                if 6<=j<9:
                    spacing *= .68
                for i,midi in enumerate(CHORDS[chord]):
                    pool = NOTES[(c+j//4)%2]
                    note = min(pool,key=lambda v:abs(midi-v))
                    src = pool[note]
                    dt = .003 + spacing*i + c*.004 + rng.uniform(-.0015,.0015)
                    # Keep the two takes independent down to the picking time.
                    cents = (-4 if c==0 else 1)+rng.uniform(-2,2)
                    p = (t-dt)*SR*2**((midi-note+cents*.01)/12)
                    v = np.interp(p,np.arange(SR*2),x[src:src+SR*2],left=0)
                    v /= max(.05,v[round(.04*SR):round(.16*SR)].std())
                    w += v*[.31,.263,.21,.136,.11,.085][i]
            y = amp(w)
            shape = (.78+.47*np.exp(-t*8.7))*mute*np.clip(t/.004,0,1)
            output[c,a:a+k] += gain*shape*y*(.170/max(y[:round(SR*.2)].std(),.01))
    # Keep a solid center when the two performances are summed to mono.
    mid=output.mean(0)
    return 1.30*mid+.78*(output-mid)
