"""Decode every frame, compare both sides of every cut with the typeset lyrics."""
import base64
import json
import math
import os
from pathlib import Path
import re
import subprocess as sp
import numpy as np
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT/'导出'
FONT = Path(os.getenv('HAN_BOLD',Path.home()/'Library/Fonts/SourceHanSansSC-Bold-2.otf'))
VIDEO = OUT/'五月天 - 诺亚方舟 - 1080p60 双侧字幕.mp4'
LRC = OUT/'诺亚方舟-分句歌词.lrc'

def parse(path):
    return [(math.floor((int(m)*60+float(s))*60+.5),line)
            for m,s,line in re.findall(r'^\[(\d+):(\d+\.\d+)\](.*)$',path.read_text(),re.M)]

def expected(rows):
    # Run the same type layout in isolation and retain only the solid white pixels.
    script=(ROOT/'tools/export/frames.js').read_text()
    a=script[script.index('const font='):script.index('const canvas=')]
    b=script[script.index('const captions='):script.index('gl.activeTexture(gl.TEXTURE7)')]
    function='async (lyrics)=>{'+a+b+'''
        const pixels=dest.getImageData(34,20,64,600).data;
        const white=new Uint8Array(64*600);
        for(let i=0;i<white.length;i++) white[i]=pixels[4*i]>248&&pixels[4*i+3]>248;
        return btoa(String.fromCharCode(...white));
      }
      return lyrics.map(caption);
    }'''
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome')
        page=browser.new_page()
        page.route('http://local.invalid/',lambda r:r.fulfill(content_type='text/html',body='<body></body>'))
        page.route('http://local.invalid/bold.otf',lambda r:r.fulfill(content_type='font/otf',path=FONT))
        page.goto('http://local.invalid/')
        words=list(dict.fromkeys(['']+[text for _,text in rows]))
        strs=page.evaluate(function,words)
        browser.close()
    masks={line:np.frombuffer(base64.b64decode(s),dtype=np.uint8).reshape(600,64)>0
           for line,s in zip(words,strs)}
    assert all(masks[key].sum()>300*len(key.replace(' ','')) for key in words if key)
    return masks

def probe(file,*args):
    return sp.check_output(['ffprobe','-v','error',*args,str(file)])

def media():
    v,a=json.loads(probe(VIDEO,'-of','json','-show_streams'))['streams']
    assert (v['width'],v['height'],v['r_frame_rate'],v['avg_frame_rate'],v['time_base'],v['color_space'])==(1920,1080,'60/1','60/1','1/60000','bt709')
    assert int(v['nb_frames'])==20673 and float(v['duration'])==344.55
    assert float(a['start_time'])==float(v['start_time'])==0 and abs(float(a['duration'])-344.55)<.025
    assert a['channels']==2 and a['codec_name']=='aac'
    pts=sorted(map(int,probe(VIDEO,'-select_streams','v','-show_entries','packet=pts','-of','csv=p=0').splitlines()))
    assert pts==list(range(0,20673000,1000))
    for w,h in [(1920,1080),(1080,1920)]:
        f=next(OUT.glob(f'*封面-{w}x{h}.jpg'))
        still=json.loads(probe(f,'-of','json','-show_streams'))['streams'][0]
        assert (still['width'],still['height'])==(w,h)
    print('Cover sizes, 20673 video timestamps, stream format, start and end times OK',flush=True)
    def sound(file):
        data=sp.check_output(['ffmpeg','-v','error','-i',str(file),'-vn','-ac','1','-ar','11025','-f','f32le','-'])
        return np.frombuffer(data,np.float32)
    src=sound(ROOT/'诺亚方舟.mp3')
    dst=sound(VIDEO)
    cc=[np.corrcoef(src[t*11025:(t+3)*11025],dst[t*11025:(t+3)*11025])[0,1] for t in range(1,342,4)]
    print('Minimum 3s audio correlation',round(min(cc),5),flush=True)
    assert min(cc)>.96

def check(rows,mask):
    frames=[]
    last=''
    for n,text in rows:
        frames.extend([(n-1,last,text),(n,text,last)])
        last=text
    opts=[f'between(n,{n-1},{n})' for n,_ in rows]
    while len(opts)>1:
        opts=['('+'+'.join(opts[i:i+6])+')' for i in range(0,len(opts),6)]
    graph=(f"[0:v]select='{opts[0]}',extractplanes=y,split=2[l][r];"
           "[l]crop=64:600:34:20[a];[r]crop=64:600:1822:20[b];[a][b]hstack[v]")
    buf=sp.check_output(['ffmpeg','-nostdin','-xerror','-v','error','-i',str(VIDEO),
        '-filter_complex',graph,'-map','[v]','-fps_mode','passthrough','-f','rawvideo','-pix_fmt','gray','-'])
    images=np.frombuffer(buf,np.uint8).reshape(len(frames),600,128)
    white=[]
    ghost=[]
    for (n,text,other),img in zip(frames,images):
        for side in np.hsplit(img,2):
            if text:
                value=side[mask[text]].mean()
                white.append(value)
                assert value>220,(n,text,value)
            if other:
                gone=mask[other]&~mask[text]
                if gone.any():
                    value=side[gone].mean()
                    ghost.append(value)
                    assert value<214,(n,'lingering',other,value)
    print('Checked both edges before and after',len(rows),'cuts. Minimum white luma',round(min(white),2),'max replaced luma',round(max(ghost),2))

if __name__=='__main__':
    rows=parse(LRC)
    clean=lambda lines:''.join(l for n,l in lines).replace(' ','')
    assert clean(rows)==clean(parse(ROOT/'诺亚方舟.lrc')[3:])
    assert len(rows)==62 and dict(rows)[10236]=='会比幻想更唯美'
    masks=expected(rows)
    print('Verified source text, 60 lyric cues, 2 clear cues and',len(masks)-1,'unique labels',flush=True)
    if VIDEO.exists():
        media()
        check(rows,masks)
