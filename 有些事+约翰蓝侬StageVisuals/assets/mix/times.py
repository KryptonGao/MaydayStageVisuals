import json, re, math
from pathlib import Path
root=Path('../..')
lyrics=[]
def lines(letter):
    return [re.sub(r'^\[.*?\]','',line).strip() for line in next(root.glob(letter+'*/*.lrc')).read_text().splitlines()]
l0=lines('有');l1=lines('约')
def line(track,text,start,end,*parts):
    assert text in (l0 if track==0 else l1)
    phr=text.split(' ')
    assert len(phr)==len(parts)+1
    ts=[start,*parts,end]
    lyrics.append(dict(track=track,start=start,end=end,text=text,parts=[dict(start=ts[k],end=ts[k+1],text=v) for k,v in enumerate(phr)]))
line(0,l0[-4],.55,7.83,5.1)
line(0,l0[-1],7.94,16.05,12.42,13.78)
line(1,l1[13],23.05,26.90,24.45,25.31)
line(1,l1[14],26.9,30.75,28.12,29.03)
line(1,l1[15],30.75,36.50,31.67,32.73)
line(1,l1[16],37.83,41.75,39.21,40.12)
line(1,l1[17],41.75,45.55,42.91,43.85)
line(1,l1[18],45.55,51.47,46.57,47.49)
line(1,l1[19],52.49,56.14)
line(1,l1[20],56.14,59.41)
line(1,l1[21],59.41,63.88,61.47)
line(1,l1[26],63.88,69.91,66.23)
line(1,l1[23],89.45,93.08)
line(1,l1[24],93.08,96.34)
line(1,l1[25],96.34,100.8,98.39)
line(1,l1[26],100.8,107.14,103.16)
line(1,l1[-1],107.68,117.42,111.37)
line(0,l0[-4],118.68,125.96,123.18)
line(0,l0[-3],126.03,133.25,130.56,131.91)
line(0,l0[-2],133.49,140.69,138.02)
line(0,l0[-1],140.92,149.04,145.4,146.78)
A=130/125;B=130/136;b=42.85
d=171.70
sections=[]
def segment(start,end,track,offset,transpose,role='mix'):
    speed=[A,B][track]
    sections.append(dict(start=start,end=end,track=track,source=round(offset+start*speed,4),speed=round(speed,10),semitones=transpose,role=role))
segment(0,7.94,0,178.01,-2,'vocal')
segment(7.94,14.6,0,193.37,-2)
segment(14.6,22.26,1,b+308*60/136,0,'instrumental')
segment(22.26,51.615,1,b,2)
segment(51.615,63.62,1,b,0)
segment(63.62,68.15,1,b+32*60/136,0)
segment(68.15,75.57,1,b+64*60/136,0,'instrumental')
segment(75.57,89.42,1,b+64*60/136,0)
segment(89.42,104.77,1,b+96*60/136,0)
segment(104.77,117.85,1,b+96*60/136,0,'vocal')
segment(117.85,147.54,0,55.13,-2)
segment(147.54,158.72,1,b+4*60/136,0,'instrumental')
segment(158.72,162.67,1,b+4*60/136,0)
segment(162.67,163.10,1,b+3*60/136,0)
segment(163.1,167.78,1,b+4.5*60/136,0)
sections.append(dict(start=167.78,end=d,track=1,source=203.20,speed=0,semitones=0,role='reverb'))
layers=[]
sections,layers=layers,sections
segment(.15,.56,0,57.05,-2,'vocal')
segment(1.51,7.875,0,57.05,-2,'vocal')
segment(14.46,16.25,0,193.37,-2,'vocal')
segment(68,70.05,1,b+32*60/136,0,'vocal')
segment(104.62,117.98,0,18.65,-2,'instrumental')
segment(147.39,149.19,0,55.13,-2,'vocal')
sections,layers=layers,sections
beats=[round(.25+n*60/130,4) for n in range(355)]
assert all(c['end']<=d and c['start']<c['end'] for c in lyrics)
assert all(a['end']<=c['start'] for a,c in zip(lyrics,lyrics[1:]))
data=dict(duration=d,bpm=130,map=[[0,0],[d,d]],sections=sections,layers=layers,lyrics=lyrics,beats=beats)
def dump(x): return json.dumps(x,ensure_ascii=False,separators=(', ',': '))
with open('timing.js','w') as f:
  f.write('// Times are in seconds. Tracks 0 and 1 are 有些事 and 约翰蓝侬.\n')
  f.write('// map pairs playback time with reference time. layers lists overlapping parts.\n')
  f.write('window.MEDLEY = {\n')
  items=[]
  for key,val in data.items():
    if key in ('sections','layers','lyrics'): v='[\n    '+',\n    '.join(dump(i) for i in val)+'\n  ]'
    elif key=='beats':v='[\n    '+',\n    '.join(', '.join(map(str,val[i:i+12])) for i in range(0,len(val),12))+'\n  ]'
    else:v=dump(val)
    items.append('  '+key+': '+v)
  f.write(',\n'.join(items)+'\n};\n')
for c in lyrics:print(c['start'],c['text'])
