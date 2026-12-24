"""Measure the final vocal passage at 50 Hz for the 45,000 audience lights."""
import json, subprocess
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter
root=Path(__file__).resolve().parents[1]
def analyze():
    rate=12000
    pcm=subprocess.check_output(['ffmpeg','-v','error','-i',str(root/'assets/arena.m4a'),'-ac','1','-ar',str(rate),'-f','f32le','-'])
    mono=np.frombuffer(pcm,dtype='<f4')
    # Use centred frames, including the full release before the first syllable.
    centres=np.arange(109*rate,118*rate,rate//50)
    audio=mono[centres[:,None] + np.arange(-480,480)]
    mag=np.abs(np.fft.rfft(audio*np.hanning(960),n=2048))
    hz=np.fft.rfftfreq(2048,1/rate)
    bins=np.geomspace(80,5100,65)
    bands=np.stack([mag[:,(hz>=lo)&(hz<hi)].max(axis=1) for lo,hi in zip(bins,bins[1:])],axis=1)
    ref=np.percentile(bands,97,axis=0).clip(min=1.4)
    bands=gaussian_filter(np.log1p(3*bands/ref)/np.log(4),(.98,1.04))
    bands=np.clip((bands-.045)*1.15,0,1)
    data={'time':109,'rate':50,'width':64,'pixels':np.rint(bands*255).astype('uint8').ravel().tolist()}
    (root/'src/voices.json').write_text(json.dumps(data,separators=(',',':')))
if __name__=='__main__':
    analyze()
