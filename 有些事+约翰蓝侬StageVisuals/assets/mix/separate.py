from stretch import *
import onnxruntime as rt
from scipy.fft import irfft,rfft
from scipy.signal.windows import hann
import time
options=rt.SessionOptions()
options.intra_op_num_threads=4
session=rt.InferenceSession('inst.onnx',options)
nf=6144;h=1024;frames=256
span=(frames-1)*h
window=hann(nf,sym=False).astype('f4')
def batch(x):
    x=np.pad(x,[(0,0),(nf//2,nf//2)],mode='reflect')
    f=np.lib.stride_tricks.sliding_window_view(x,nf,axis=-1)[:,::h,:]
    z=rfft(f*window[None,None,:],axis=-1)
    z0=z[:,:,:3072]
    t=np.stack([z0.real,z0.imag],1).reshape(1,4,frames,3072).transpose(0,1,3,2)
    t[:,:,:3,:]=0
    y=session.run(None,{'input':t})[0].reshape(2,2,3072,frames).transpose(0,1,3,2)
    z[:,:,:3072]=y[:,0,:,:]+1j*y[:,1,:,:]
    out=irfft(z,axis=-1)*window[None,None,:]
    w=np.zeros(x.shape[1],'f4'); audio=np.zeros_like(x)
    for j in range(frames):
        audio[:,j*h:j*h+nf]+=out[:,j,:]
        w[j*h:j*h+nf]+=window*window
    return (audio/np.maximum(w,1e-5)[None,:])[:,nf//2:-nf//2]
def separate(i,a,b):
    name='%s%d_%d_inst.npy'%(i,a,b)
    if Path(name).exists():return
    start=time.time()
    x=audio(i)[:,a*sr:b*sr]
    n=x.shape[1]
    over=int(1.5*sr)
    pad=over
    xx=np.pad(x,[(0,0),(pad,span)])
    w=np.zeros(xx.shape[1],'f4'); y=np.zeros_like(xx)
    g=np.ones(span,'f4')
    g[:over]=np.sin(np.linspace(0,np.pi/2,over))**2
    g[-over:]=g[:over][::-1]
    for j in range(0,n,span-over):
        z=batch(xx[:,j:j+span])
        y[:,j:j+span]+=z*g
        w[j:j+span]+=g
    z=(y/np.maximum(w,1e-6))[:,pad:pad+n]
    np.save(name,z)
    print(name,'%.2fs rms=%.3f ins=%.3f voc=%.3f'%(time.time()-start,x.std(),z.std(),(x-z).std()),flush=True)
if __name__=='__main__':
    for i,a,b in [('约',183,206),('约',132,148),('有',55,68),('有',175,216),('约',55,96),('约',113,128)]:separate(i,a,b)
