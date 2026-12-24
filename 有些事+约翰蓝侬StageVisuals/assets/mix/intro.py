"""Studio vocals, re-amped downstrokes, and their handoff to the full band."""
import numpy as np
from scipy.io.wavfile import write
from scipy import signal as sg
from strums import strums, STROKES

SR=44100
def frames(sec):return round(sec * SR)
def level(z,rms):
    return z*(rms/max(z.std(),1.e-7))
def filt(x,lo=0,hi=0,n=2):
    if lo and hi:s=sg.butter(n,[lo,hi],'bandpass',fs=SR,output='sos')
    else:s=sg.butter(n,lo or hi,'highpass' if lo else 'lowpass',fs=SR,output='sos')
    return sg.sosfilt(s,x,axis=-1)
def env(t,*points):
    return np.interp(t,*zip(*points))
def fade(t,a,b):
    return np.clip((t-a)/(b-a),0,1)
def atmosphere(v):
    t=np.arange(frames(1.6))/SR
    out=[]
    for c in (0,1):
        rng=np.random.default_rng(82+c)
        noise=rng.standard_normal(len(t))*np.exp(-t*4.6)*fade(t,.018,.04)
        impulse=filt(noise,390,5100)
        u=sg.oaconvolve(v[c],impulse/np.linalg.norm(impulse))
        out.append(u[:v.shape[1]])
    return np.array(out)

def overdrive(x):
    # Saturate the sung signal itself. There is no oscillator or extra melody.
    z=filt(x,302,6900)
    z+=.30*filt(z,950,4500)
    z=sg.resample_poly(z,4,1,axis=-1)
    z=np.tanh(z*14.0+.158)-np.tanh(.158)
    z=sg.resample_poly(z,1,4,axis=-1)
    return level(filt(z,395,5650),.155)


def smooth(t,start,end):
    a=fade(t,start,end)
    return a*a*(3-2*a)

def top(x,hz):
    # Zero phase for a clean sum with the rest of the signal.
    return sg.sosfiltfilt(sg.butter(2,hz,'highpass',fs=SR,output='sos'),x)

def width(x,amount):
    mid=x.mean(0)
    return mid+(x-mid)*amount

def band_entry(t,vocal,guitar,bass,inst,sweep,next_voc,next_inst):
    # Follow the final three strums into the stereo image of the incoming kit.
    # The upper wash comes from the first studio take. No kick or full chord
    # from the second take is audible before the first consonant at 8.005.
    close=smooth(t,7.070,7.935)
    air=top(inst,6500)*1.15*smooth(t,6.76,7.82)*(1-smooth(t,8.02,8.24))
    room=.285*atmosphere(guitar)
    band=smooth(t,8.005,8.090)
    phrase=smooth(t,8.13,10.06)
    lift=1-phrase
    guitar_tail=1-.42*smooth(t,7.990,8.115)*(1-smooth(t,8.115,8.285))
    stereo=1-.52*close+.25*smooth(t,8.16,8.83)
    first=width(room+guitar*guitar_tail+sweep+air,stereo)
    first+=bass*(1+.235*smooth(t,7.11,7.825))*np.cos(band*np.pi/2)

    # Keep the vocal on a separate path so a gain crossfade cannot double it.
    # Let both phrases share the same short room, with a touch of saturation
    # around the pickup. Ease the extra air in over the following bar.
    voice=next_voc*smooth(t,7.74,7.862)
    voice-=.41*top(voice,5650)*lift
    grain=overdrive(next_voc)*smooth(t,7.82,7.98)
    voice+=(.150*grain+.033*voice)*lift
    # Diffuse the next vocal's early reflections as in the pickup.
    early=np.zeros_like(voice)
    for c in (0,1):
        for delay,gain in [(.018+.005*c,.129),(.033-.005*c,-.095),(.061+.012*c,.093)]:
            d=frames(delay)
            early[c,d:]+=gain*voice[c,:-d]
    voice+=(.53*atmosphere(voice)+filt(early,250,5700))*lift

    # Keep the downbeat intact and let the muted last chord decay across it.
    kit=next_inst*np.sin(band*np.pi/2)
    # Settle the studio track's low mids into the tail of the last C.
    body=top(kit,105)-top(kit,400)
    kit-=(.22*top(kit,6400)+.21*body)*lift
    kit+=.13*atmosphere(kit)*lift
    return width(vocal,stereo)+voice, first+kit

def opening(y):
    n=frames(10.31)
    t=np.arange(n)/SR
    def stem(name,offset):
        start=frames(offset/1.04)
        return np.load(name+'.npy',mmap_mode='r')[:,start:start+n].astype(float)
    lead=stem('有175_216_-2voc',3.01)
    other=stem('有55_68_-2voc',2.05)
    inst=stem('有55_68_-2inst',2.05)
    breath=filt(other,1200,12000)*env(t,(.15,0),(.25,1),(.48,1),(.56,0))*1.98
    # Keep the "mei ge" pickup solo. Cross to the wider, more open sound
    # on "ping". The two takes share the lyric and the same transposition.
    open_up=fade(t,1.51,1.628)
    drive=np.zeros_like(lead)
    drive[:,:frames(8.115)]=overdrive(lead[:,:frames(8.115)])
    pickup=.36*lead+.95*drive
    pair=.78*other+.54*lead+.071*drive
    vocal=pickup*(1-open_up)+pair*open_up
    vocal=vocal*fade(t,.485,.54)*(1-fade(t,7.685,7.875))+breath
    vocal*=env(t,(0,1.37),(.56,1.38),(1.42,1.38),(1.65,1.43),(2.85,1.47),
               (3.12,1.36),(3.55,1.44),(4.56,1.44),(5.50,1.48),(7.40,1.49))
    vocal+=.310*atmosphere(vocal)
    # Open the intro with a short reversed cymbal pickup, no sustained guitar.
    sweep=np.zeros_like(inst)
    start=frames(1.11); end=frames(1.633); k=end-start
    tail=inst[:,frames(1.63):frames(1.63)+k][:,::-1]
    sweep[:,start:end]=level(filt(tail,3100,11300),.062)*np.linspace(0,1,k)**1.9
    guitar=strums(n,inst)*1.15
    # Very short pieces of the real studio accents. Align the pick attack
    # independently from the sung words and omit the intervening lead line.
    bright=filt(inst*.3+.7*inst.mean(0),175,9400)
    accents=[1.646,2.355,3.512,4.201,5.358,6.041,7.204,7.648,7.872]
    bass=np.zeros(n)
    roots={'F':87.31,'G':98.,'Em':82.41,'Am':55.,'C':65.41}
    for (on,hold,chord,gain),source in zip(STROKES,accents):
        start=frames(on-.008)
        k=min(n-start,frames(hold+.018))
        attack=frames(source-.008)
        u=np.arange(k)/SR
        cut=fade(u,0,.007)*(1-fade(u,hold-.068,hold+.018))
        guitar[:,start:start+k]+=bright[:,attack:attack+k]*cut*(.28*np.exp(-u*12)+.052)
        u=t-on
        attack=fade(u,-.008,.009)
        accent=np.exp(-np.maximum(u,0)*10)
        phase=2*np.pi*roots[chord]*(u-.0021*np.exp(-np.maximum(u,0)*45))
        # Bring out the upper harmonics of the bass on the last three hits.
        h2,h3=(.525,.225) if chord=='C' else (.31,.105)
        pulse=np.sin(phase)+h2*np.sin(2*phase)+h3*np.sin(3*phase)
        release=np.exp(-np.maximum(u-min(hold,.34 if chord=='Am' else hold)+.078,0)*14.5)
        bass+=pulse*attack*release*(.209+.093*accent)*gain
    rise=fade(t,1.20,1.48)*(1-fade(t,1.54,1.65))
    subrise=.11*np.sin(2*np.pi*(67*t+12*(t-1.25)**2))*rise
    next_voc=stem('有175_216_-2voc',193.37-175)*1.04
    next_inst=stem('有175_216_-2inst',193.37-175)
    vocal,instrument=band_entry(t,vocal,guitar,bass+subrise,inst,sweep,next_voc,next_inst)
    settle=smooth(t,10.09,10.30)
    y[:,:n]=(vocal+instrument)*(1-settle)+y[:,:n]*settle
    write('intro_vocal.wav',SR,vocal.T.astype('f4'))
    write('intro_inst.wav',SR,instrument.T.astype('f4'))
    write('intro_guitar.wav',SR,guitar.T.astype('f4'))
