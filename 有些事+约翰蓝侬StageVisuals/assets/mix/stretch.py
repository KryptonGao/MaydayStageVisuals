import numpy as np
from pathlib import Path
import ctypes as c, subprocess as sb
r = c.CDLL('./rubber.dylib')
f=c.POINTER(c.c_float); ff=c.POINTER(f); s=c.c_void_p; i=c.c_int; u=c.c_uint; d=c.c_double
for name,args,ret in [('new',[u,u,i,d,d],s),('delete',[s],None),('set_expected_input_duration',[s,u],None),('set_max_process_size',[s,u],None),('set_key_frame_map',[s,u,c.POINTER(u),c.POINTER(u)],None),('study',[s,ff,u,i],None),('process',[s,ff,u,i],None),('available',[s],i),('retrieve',[s,ff,u],u)]:
    fun=getattr(r,'rubberband_'+name)
    fun.argtypes=args;fun.restype=ret
def ptr(x):
    return (f*len(x))(*(ch.ctypes.data_as(f) for ch in x))
sr=44100
def stretch(x,ratio,tone=0,formant=False):
    # x is channels x samples
    x=np.ascontiguousarray(x,dtype='f4')
    n=len(x[0]);ch=len(x)
    state=r.rubberband_new(sr,ch,0x32000000|(0x01000000 if formant else 0),ratio,2**(tone/12))
    r.rubberband_set_expected_input_duration(state,n)
    step=4096
    r.rubberband_set_max_process_size(state,step)
    pos=np.arange(sr,n-sr//2,sr,dtype='u4')
    tgt=np.round(pos*ratio).astype('u4')
    r.rubberband_set_key_frame_map(state,len(pos),pos.ctypes.data_as(c.POINTER(u)),tgt.ctypes.data_as(c.POINTER(u)))
    y=np.zeros((ch,round(n*ratio)+sr),'f4')
    out=0
    for proc in [r.rubberband_study,r.rubberband_process]:
        for j in range(0,n,step):
            block=x[:,j:j+step]
            proc(state,ptr(block),block.shape[1],j+step>=n)
            if proc==r.rubberband_process:
                while (avail:=r.rubberband_available(state))>0:
                    out+=r.rubberband_retrieve(state,ptr(y[:,out:]),avail)
    r.rubberband_delete(state)
    return y[:,:out]
def audio(i):
    f=next(Path('../..').glob(i+'*/*.mp3'))
    return np.frombuffer(sb.check_output(['ffmpeg','-loglevel','error','-i',str(f),'-f','f32le','-']),dtype='f4').reshape(-1,2).T.copy()
def prepare(i,a,b,p,v=False):
    name='%s%d_%d_%d%s.npy'%(i,a,b,p,'v' if v else '')
    if not Path(name).exists():
        raw=audio(i)[:,a*sr:b*sr]
        ratio=(125 if i=='有' else 136)/130
        if v:
            inst=np.load('%s%d_%d_inst.npy'%(i,a,b))
            vocal=raw-inst
            v0=stretch(vocal,ratio,p,formant=True)
            ins=stretch(inst,ratio,p)
            y=v0+ins
            np.save(name.replace('v.npy','inst.npy'),ins)
            np.save(name.replace('v.npy','voc.npy'),v0)
        else:
            y=stretch(raw,ratio,p)
        print(name,y.shape,len(y[0])/sr,flush=True)
        np.save(name,y)
    return np.load(name)
if __name__=='__main__':
    for i,a,b,p in [('有',55,68,-2),('有',175,216,-2),('约',55,96,2),('约',87,206,0)]:
        prepare(i,a,b,p)
