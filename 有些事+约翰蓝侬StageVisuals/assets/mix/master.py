import numpy as np
import scipy.signal as sg
from scipy.io.wavfile import read,write
import scipy.ndimage as ndi
import subprocess as sb
sr,w=read('demo.wav')
def ix(t):return round(sr*t)
x=w.T.copy()
def hall(n,rt60,seed,size=1.0):
    rng=np.random.default_rng(seed)
    t=np.arange(round(sr*n))/sr
    ns=(rng.standard_normal(t.size)*np.exp(-6.91*t/rt60)).astype('f4')
    ns*=(1-np.exp(-np.maximum(0,t-.028*size)*95/size))
    ns=sg.sosfilt(sg.butter(2,[145,6700],btype='bandpass',fs=sr,output='sos'),ns)
    ns=ns/np.linalg.norm(ns)
    return ns.astype('f4')
out=x.copy()
for k in range(2):
    # Coherent stereo transients and decorrelated room decays
    mono=(.73*x[k]+.27*x[1-k])
    out[k]+=sg.oaconvolve(mono,hall(1.45,1.42,27+k))[:len(w)]*.088
    # Extended reverberant decay for the final chord
    st=ix(163.47)
    tail=mono[st:].copy()
    tail*=np.clip((np.arange(len(tail))/sr)/.58,0,1)
    out[k,st:]+=sg.fftconvolve(tail,hall(7.7,7.5,72+k,1.5))[:len(tail)]*.30
    # Low level, multi-tap reflections
    for t,c in [(.042+.011*k,.031),(.105-.010*k,.025),(.234+.016*k,.015)]:
        out[k,ix(t):]+=x[1-k,:-ix(t)]*c
out=sg.sosfilt(sg.butter(2,24,btype='highpass',fs=sr,output='sos'),out,axis=1).astype('f4')
out[:,-ix(.95):]*=np.cos(np.linspace(0,np.pi*.5,ix(.95)))
out*=.663
# Envelope in 1 ms windows, linked across stereo
N=44;pad=(-len(w))%N
peak=np.max(np.abs(np.pad(out,((0,0),(0,pad))).reshape(2,-1,N)),axis=(0,2))
p=ndi.maximum_filter1d(peak,13)
p=np.maximum(p,.798)
for j in range(1,len(p)):
    p[j]=max(p[j],(p[j-1]-.798)*.979+.798)
p=ndi.uniform_filter1d(p,7)
g=np.interp(np.arange(out.shape[1])/N,np.arange(len(p))+.5,.798/p)
out*=g[None,:]
print('gain quantiles',np.percentile(g,[0,1,5,15,50,75,100]))
print(out.shape,out.std(),abs(out).max())
write('master.wav',sr,out.T)
sb.run(['ffmpeg','-v','error','-y','-i','master.wav','-map_metadata','-1','-metadata','title=有些事现在不做 一辈子都不会做了 ＋ 约翰蓝侬','-metadata','artist=五月天','-metadata','album=舞台视讯 · 录音室组曲重编','-codec:a','libmp3lame','-b:a','320k','-compression_level','0','-write_xing','1','candidate.mp3'],check=True)
