"""Verify decoded caption visibility, frame timestamps, AAC data and both covers."""
import json
import subprocess as sp
import numpy as np
from PIL import Image
from finish import HERE, OUTPUT, ROOT, WORK, FPS, FRAMES, TITLE, timecodes, strips


def audio_packets(path):
    return sp.check_output(['ffmpeg','-v','error','-i',path,'-map','0:a:0',
                            '-c:a','copy','-f','adts','pipe:1'])


def metadata():
    probe = json.loads(sp.check_output(['ffprobe','-v','error','-show_streams','-of','json',OUTPUT]))
    v, a = probe['streams']
    assert (v['codec_name'],v['width'],v['height'],v['pix_fmt']) == ('h264',1920,1080,'yuv420p')
    assert v['color_space'] == v['color_transfer'] == v['color_primaries'] == 'bt709'
    assert v['avg_frame_rate'] == v['r_frame_rate'] == '60/1' and v['time_base'] == '1/60000'
    assert a['codec_name']=='aac' and a['sample_rate']=='48000' and a['channels']==2
    assert float(a['start_time'])==float(v['start_time'])==0
    assert abs(float(a['duration']) - float(v['duration'])) < 1/FPS
    packets = sp.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries',
        'packet=pts','-of','csv=p=0',OUTPUT],text=True)
    assert sorted(map(int,packets.split()))==list(range(0,1000*FRAMES,1000))
    assert audio_packets(OUTPUT) == audio_packets(ROOT/'live.m4a')
    print('Video',v['width'],v['height'],v['avg_frame_rate'],v['duration'],v['color_space'],
          'AAC unchanged',a['duration'])
    for label, size in [('横',(1920,1080)),('竖',(1080,1920))]:
        name=f'五月天 - {TITLE} - {label}版封面 {size[0]}×{size[1]}.png'
        with Image.open(OUTPUT.parent/name) as image:
            assert image.size==size and image.format=='PNG'
            image.verify()
            print('Verified',name)


def caption_checks():
    cues = json.loads((HERE/'lines.json').read_text())
    cuts = timecodes(cues)
    strips(cuts)
    # The bright letter interiors and their dark strokes must be present
    # independently of the underlying scene, on both sides of every frame.
    masks = {}
    for i,text in enumerate(dict.fromkeys(cuts.values())):
        if not text:
            continue
        with Image.open(WORK/f'line{i:02}.png') as image:
            rgba = np.array(image)
        y,x = np.where((rgba[:,:,0]>240) & (rgba[:,:,3]>240))
        assert abs((int(x.max())+int(x.min())+1)/2-66)<=1.5
        assert 44<=y.min()<= (66 if text.startswith('一') else 49) and y.max()<600
        chan = rgba[:608,34:98]
        white = np.flatnonzero((chan[:,:,0]>249) & (chan[:,:,3]>249))
        black = np.flatnonzero((chan[:,:,0]<20) & (chan[:,:,3]>175))
        assert len(white)>200 and len(black)>80
        masks[text] = white,black
    graph = ('[0:v]extractplanes=y,split[l][r];[l]crop=64:608:34:0[L];'
             '[r]crop=64:608:1822:0[R];[L][R]vstack[edges]')
    cmd = ['ffmpeg','-v','error','-xerror','-i',OUTPUT,'-filter_complex',graph,
           '-map','[edges]','-fps_mode','passthrough','-c:v','rawvideo','-pix_fmt','gray','-f','rawvideo','pipe:1']
    current = ''
    on = 0
    worst_contrast, worst_ink, peak_blank = 255,255,0
    with sp.Popen(cmd,stdout=sp.PIPE) as decoder:
        for i in range(FRAMES):
            if i in cuts:
                current = cuts[i]
            buf = decoder.stdout.read(64*608*2)
            assert len(buf)==64*608*2, ('Missing frame',i)
            samples = np.frombuffer(buf,dtype=np.uint8).reshape(2,-1)
            if current:
                on+=1
                white,black = masks[current]
                ink = samples[:,white].mean(axis=1)
                contrast = ink - samples[:,black].mean(axis=1)
                worst_contrast = min(worst_contrast,contrast.min())
                worst_ink = min(worst_ink,ink.min())
                assert ink.min()>218 and contrast.min()>120, (i,ink,contrast)
            elif i in cuts or i+1 in cuts:
                for white,black in masks.values():
                    contrast = samples[:,white].mean(axis=1)-samples[:,black].mean(axis=1)
                    peak_blank = max(peak_blank,contrast.max())
                    assert contrast.max()<95, ('Unexpected caption',i,contrast)
        assert decoder.stdout.read(1)==b''
        assert decoder.wait()==0
    print(f'{FRAMES} decoded frames, {len(cues)} lines, {on} captioned, {FRAMES-on} clear')
    print(f'Minimum text luma {worst_ink:.1f}, minimum contrast {worst_contrast:.1f}, clear peak {peak_blank:.1f}')


if __name__ == '__main__':
    metadata()
    caption_checks()
