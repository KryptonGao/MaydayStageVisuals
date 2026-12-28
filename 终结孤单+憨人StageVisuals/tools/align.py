"""Check local audio fingerprints and estimate low-drum timing differences."""
import subprocess
import numpy as np
from edit import file
from scipy.signal import correlate,find_peaks, butter, sosfiltfilt
from scipy.ndimage import gaussian_filter1d,uniform_filter1d
from pathlib import Path
sr=24000
root=Path(__file__).resolve().parent
def read(src, *options):
    return np.frombuffer(subprocess.check_output([
        'ffmpeg','-v','error',*options,'-i',str(src),'-map','0:a:0','-ar',str(sr),'-ac','1',
        '-f','f32le','-']),dtype=np.float32)
def feat(y,rate=25):
    n=4096
    frame=np.lib.stride_tricks.sliding_window_view(np.pad(y,n//2),n)[::sr//rate]
    peaks=np.abs(np.fft.rfft(frame*np.hanning(n)))
    freq=np.fft.rfftfreq(n,1/sr)
    sel=(freq>=45)&(freq<=10500)
    hz=freq[sel]
    idx=np.round(np.log2(hz/40)*14).astype(int)
    proj=np.zeros((len(hz),idx[-1]+1))
    for i,k in enumerate(idx):proj[i,k]=1
    bands=np.log(np.maximum(peaks[:,sel]@proj,1e-5))
    sc=bands-np.median(bands,axis=0,keepdims=True)
    sc-=np.mean(sc,axis=1,keepdims=True)
    sc/=(sc.std(axis=0,keepdims=True)+.02)
    sc-=gaussian_filter1d(sc,rate*1.8,axis=0)
    sc/=np.maximum(np.linalg.norm(sc,axis=1,keepdims=True),1e-4)
    return sc
def match(a,b,rate=25,n=4):
    # whitened multi-feature similarity along diagonals
    v=np.zeros(len(b)-len(a)+1)
    for j in range(a.shape[1]):v+=correlate(b[:,j],a[:,j],mode='valid')
    v/=len(a)
    m=find_peaks(v,distance=rate*.3)[0]
    return [(k/rate,v[k]) for k in m[np.argsort(v[m])[::-1]][:n]]
if __name__=='__main__':
    source=next(p for p in (root.parent/file,Path.home()/'Downloads'/file) if p.is_file())
    ref=read(root.parent/'参考.MP4')
    orig=read(source,'-ss','2106','-t','219')
    print(len(ref)/sr,len(orig)/sr)
    rate=25
    a,b=feat(ref,rate),feat(orig,rate)

    for i in range(0,177,3):
        l=match(a[i*rate:(i+4)*rate],b,rate)
        print('%3d'%i, ' '.join(f'{t:6.2f} {d:3.2f} ({t-i:+6.2f})' for t,d in l[:3]))

    def kicks(y):
        bass=sosfiltfilt(butter(2,(35,70),fs=sr,btype='bandpass',output='sos'),y)
        return gaussian_filter1d(np.abs(bass[::24]),12)
    r=kicks(ref)
    e=kicks(read(root.parent/'live.m4a'))
    times=[1.475,6.285,11.07,15.88,19.47,25.475,31.48,37.475,41.07,49.475,
           56.09,68.68,71.08,74.68,82.61,87.88,90.27,95.67,99.45,101.24,
           106.27,108.89,111.55,115.17,116.67,119.47,126.58,135.21,138.21,
           141.21,144.21,147.21,150.21,153.21,156.21,159.21,162.21,165.21,170.06]
    def peak(x,t):
        i=round(t*1000)-62
        return np.argmax(x[i:i+124])+i
    shift=[peak(e,t)-peak(r,t) for t in times]
    print('Drum timings (ms)',shift)
    print('Median & P90 absolute error (ms)',np.percentile(np.abs(shift),[50,90]))
