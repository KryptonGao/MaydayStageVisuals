import numpy as np
from pathlib import Path
from scipy.io.wavfile import write
from scipy import signal as sg
import scipy.ndimage as ndi
import json
sr=44100
duration=171.70
n=round(duration*sr)
y=np.zeros((2,n),'f4')
A=130/125;B=130/136
loaded={}
def ix(t):return round(t*sr)
def mix(name, offset, t1,t2, fades=(.05,.05), gain=1, speed=None):
    if name not in loaded: loaded[name]=np.load(name+'.npy',mmap_mode='r')
    x=loaded[name]
    speed=speed or (A if name[0]=='有' else B)
    start=int(name[1:].split('_')[0]); i0=ix((offset-start)/speed)
    l=max(ix(t1),-i0,0);r=min(ix(t2),len(x[0])-i0,n)
    k=r-l; g=np.ones(k,'f4')
    li=ix(fades[0]);ro=ix(fades[1])
    if li:g[:li]=np.sin(np.linspace(0,np.pi/2,li))
    if ro:g[-ro:]=np.cos(np.linspace(0,np.pi/2,ro))
    if isinstance(gain,list):g*=np.interp(np.arange(l,r)/sr,*zip(*gain))
    else:g*=gain
    y[:,l:r]+=x[:,i0+l:i0+r]*g[None,:]
    print(name, '%.3f-%.3f → %.3f-%.3f'%(t1*speed+offset,t2*speed+offset,t1,t2))
aIntro='有55_68_-2'
aFinal='有175_216_-2'
aAlt='有124_147_-2'
bVerse='约55_96_2'
bMiddle='约87_206_0'
bBridge='约113_128_0'
bSolo='约132_148_0'
bFinal='约183_206_0'
a0=57.05;a1=193.37;a2=55.13
b=42.85; b1=b+32*60/136;b2=b+64*60/136;b3=b+96*60/136
b0=b+308*60/136
bout=b+4*60/136
# Vocal intro, then splice the last line of the final chorus
mix(aIntro+'v',a0,0,7.99,(.34,.105),1.01)
mix(aFinal+'inst',a1,7.885,14.73,(.105,.27),1.00)
mix(aFinal+'voc',a1,7.885,16.25,(.105,.94),1.04)
# Instrumental final refrain from Lennon, under the first held note
mix(bFinal+'inst',b0,14.46,22.41,(.27,.30),1.00)
mix(bVerse+'inst',b,22.11,51.67,(.30,.11),1.02)
mix(bVerse+'voc',b,22.11,51.64,(.30,.15),.965)
# Chorus pair
mix(bMiddle,b,51.56,63.66,(.11,.080),.96)
mix(bBridge+'inst',b1,63.58,68.29,(.08,.29),.98)
mix(bBridge+'voc',b1,63.58,70.05,(.08,.50),.98)
# Hey-hey intro to solo, with the live guitar playing through it
mix(bSolo+'inst',b2,68.00,75.84,(.29,.54),1.09)
mix(bMiddle,b2,75.30,89.442,(.54,.044),.96)
mix(bMiddle,b3,89.398,104.32,(.044,.17),.96)
# Cross-song bridge recorded voice over A instrumental, returning to A
mix(bFinal+'inst',b3,104.15,104.93,(.17,.31),.96)
mix(bFinal+'voc',b3,104.15,117.35,(.17,.85),1.01)
mix(aAlt+'inst',18.65,104.62,117.98,(.31,.26),.97)
mix(aFinal+'v',a2,117.72,146.16,(.26,.22),1.005)
mix(aFinal+'inst',a2,145.94,147.69,(.22,.30),1.015)
mix(aFinal+'voc',a2,145.94,149.19,(.22,.90),1.005)
# Final melody. Recreate four closing hits and a natural ring out.
mix(bFinal+'inst',bout,147.39,158.88,(.30,.33),1.025)
mix(bMiddle,bout,158.55,162.89,(.33,.24),.97)
mix(bMiddle,bout-60/136,162.636,163.327,(.05,.20),.84)
mix(bMiddle,bout+30/136,163.07,169.00,(.055,.48),1.06)
from intro import opening
opening(y)
write('demo.wav',sr,y.T)
for i in range(0,170,4):
    z=y[:,i*sr:i*sr+4*sr]
    print('%3d-%.0f: rms %.2f peak %.2f'%(i,i+4,z.std(),np.abs(z).max()))
