"""Render the 16:9 player's music using the user's local Fly To 2025 recording only.

Run 'python3 tools/build.py' to regenerate the m4a and envelope data.
An alternative input file can be passed as argument 1. Requires ffmpeg, scipy and numpy.
"""
from pathlib import Path
import os, subprocess, sys
import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt
root=Path(__file__).resolve().parent.parent
file='【官方4K】五月天 2025 线上跨年演唱会 MAYDAY FLY TO 2025_音频.mp4'
sr=48000
def n(sec): return round(sec*sr)
def curve(length):
    return .5-.5*np.cos(np.linspace(0,np.pi,length))
def edit():
    src=Path(sys.argv[1]).expanduser() if len(sys.argv)>1 else next(
        p for p in (root/file,Path.home()/'Downloads'/file) if p.is_file())
    buf=subprocess.check_output(['ffmpeg','-v','error','-ss','2106','-t','219','-i',str(src),
             '-map','0:a:0','-ar',str(sr),'-ac','2','-f','f32le','-'])
    src=np.frombuffer(buf,dtype='<f4').reshape(-1,2)
    assert len(src)==n(219)
    # The reference and this recording share click tracks. Low drum peaks after
    # the first cut line up at +18.625s, then +42.625s following the second cut.
    # The small differences between performances are left untouched.
    duration=178.775625
    mix=np.zeros((n(duration),2),dtype=np.float32)
    end=0
    for start,stop,offset in [(0,59.205,9.025),(58.745,162.10,18.625),
                             (161.82,176.375,42.625)]:
        a,b=n(start),n(stop)
        part=src[a+n(offset):b+n(offset)]
        overlap=end-a
        if overlap>0:
            left,right=mix[a:end],part[:overlap]
            rho=np.clip(np.mean(left*right)/np.sqrt(np.mean(left**2)*np.mean(right**2)),0,.8)
            # Smooth equal-power overlap, compensated for the shared backing.
            theta=curve(overlap)[:,None]*np.pi/2
            f,g=np.cos(theta),np.sin(theta)
            mix[a:end]=(left*f+right*g)/np.sqrt(1+2*rho*f*g)
        mix[end:b]=part[overlap:]
        end=b
    # A short entrance ramp avoids starting on a discontinuous waveform.
    mix[:n(.080)]*=curve(n(.080))[:,None]
    mix[end-n(.420):end]*=curve(n(.420))[::-1,None]
    # 38:45 ends after the final held note. Extend only its room decay,
    # without repeating the vocal or using any audio outside the supplied range.
    beg=n(171.7)
    send=mix[beg:end].astype(np.float64)
    send[:n(.9)]*=curve(n(.9))[:,None]
    rng=np.random.default_rng(2025)
    imp=rng.standard_normal((n(4.4),2))
    imp=sosfilt(butter(2,(135,5600),btype='bandpass',fs=sr,output='sos'),imp,axis=0)
    imp*=np.exp(-6.908*np.arange(len(imp))/(sr*4.4))[:,None]
    imp[:n(.04)]*=curve(n(.04))[:,None]
    rev=fftconvolve(send,imp,axes=0)[:len(mix)-beg]
    rev*=10**(-22.5/20)/np.sqrt(np.mean(rev[n(3.26):n(3.7)]**2))
    rev[:n(3.35)]*=curve(n(3.35))[:,None]
    mix[beg:]+=rev
    mix[-n(.82):]*=curve(n(.82))[::-1,None]
    gain_db=-2.0
    mix*=10**(gain_db/20)
    print('duration',duration,'pre-encode peak dB',20*np.log10(np.abs(mix).max()))
    tmp=root/'tools'/'.edited.m4a'
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(sr),'-ac','2',
                    '-i','-','-c:a','aac','-b:a','288k','-movflags','+faststart','-movie_timescale','48000',
                    '-metadata','title=终结孤单 + 憨人','-metadata','artist=五月天',
                    '-metadata','comment=Fly To 2025 · 现场编排剪辑',str(tmp)],
                   check=True,input=mix.tobytes())
    return tmp
