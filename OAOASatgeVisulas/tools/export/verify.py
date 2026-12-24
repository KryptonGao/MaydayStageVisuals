"""Check the muxed stream, decode the video and test both sides of every caption cut."""
import json
import subprocess as sp
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from captions import DEST, ROOT, WORK, END, rows, render_strips

def ffprobe(path, flags):
    return sp.check_output(['ffprobe','-v','error',*flags,str(path)])

def audio_hash(path):
    return sp.check_output(['ffmpeg','-v','error','-i',str(path),'-map','0:a:0','-c','copy',
                            '-f','hash','-hash','sha256','-']).decode().strip()

def verify(path):
    info=json.loads(ffprobe(path,['-show_streams','-of','json']))['streams']
    v,a=info
    assert (v['width'],v['height'],v['avg_frame_rate'],v['r_frame_rate'],v['time_base']) == (1920,1080,'60/1','60/1','1/60000')
    assert int(v['nb_frames']) == END and float(v['duration']) == 396
    assert a['codec_name']=='aac' and a['channels']==2 and float(a['start_time'])==float(v['start_time'])==0
    pts=sorted(map(int,ffprobe(path,['-select_streams','v','-show_entries','packet=pts','-of','csv=p=0']).splitlines()))
    assert pts==list(range(0,END*1000,1000)), 'Unexpected timestamp gap or duplicate'
    digest=audio_hash(path)
    assert digest==audio_hash(ROOT/'media/live.m4a')
    print('Confirmed all',END,'video timestamps and original AAC',digest,flush=True)
    for w,h in [(1920,1080),(1080,1920)]:
        with Image.open(next(DEST.glob(f'*封面-{w}x{h}.jpg'))) as image:
            assert image.size==(w,h)
            image.verify()
    cues=list(rows())
    lines=list(dict.fromkeys(text for _,text in cues))
    render_strips(lines)
    masks={}
    for i,line in enumerate(lines):
        if not line: continue
        pixels=np.asarray(Image.open(WORK/f'strip-{i}.png'))[20:500,34:98]
        masks[line]=(pixels[...,0]>248)&(pixels[...,3]>248)
    # Each entry n-1 and n must show respectively the old and new line, with no dissolve.
    checks=[]
    for (_,old),(n,new) in zip(cues,cues[1:]):
        checks.extend([(n-1,old,new),(n,new,old)])
    cuts=[f'between(n,{n-1},{n})' for n,_ in cues[1:]]
    while len(cuts)>1:
        cuts=['('+ '+'.join(cuts[i:i+6]) +')' for i in range(0,len(cuts),6)]
    pick=cuts[0]
    graph=(f"[0:v]select='{pick}',extractplanes=y,split=2[l][r];"
       "[l]crop=64:480:34:20[left];[r]crop=64:480:1822:20[right];"
       "[left][right]hstack=inputs=2[v]")
    data=sp.check_output(['ffmpeg','-v','error','-xerror','-i',str(path),'-filter_complex',graph,
                          '-map','[v]','-fps_mode','passthrough','-f','rawvideo','-pix_fmt','gray','-'])
    decoded=np.frombuffer(data,np.uint8).reshape(len(checks),480,128)
    white=[]
    for (n,line,other),frame in zip(checks,decoded):
        for side in np.hsplit(frame,2):
            if line:
                value=side[masks[line]].mean()
                white.append(value)
                assert value > 222, (n,line,value)
            if other:
                mask=masks[other] & ~masks.get(line,np.zeros_like(masks[other]))
                if mask.any():
                    assert side[mask].mean()<219, ('Unexpected subtitle',n,other)
    print(len(checks)//2,'caption cuts checked at both edges, minimum text luma',round(min(white),1),'/235')

if __name__=='__main__':
    verify(Path(sys.argv[1]) if len(sys.argv)>1 else next(DEST.glob('*1080p60*.mp4')))
