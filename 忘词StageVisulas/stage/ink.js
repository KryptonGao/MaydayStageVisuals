// Coordinates are in the 1920 × 1080 composition. Each pen lift is a new path.
window.inkGlyphs = {
  '嗯': [
    'M14 24 Q9 43 10 60 C17 55 33 28 22 32 Q13 37 10 55',
    'M56 12 Q48 41 54 48 C69 45 84 -2 71 4 Q59 7 53 29',
    'M57 25 L69 19 Q65 35 49 52',
    'M59 20 Q54 30 63 34',
    'M43 62 Q26 79 16 100',
    'M48 75 Q53 85 64 78',
    'M63 67 L69 70',
    'M81 65 Q85 72 95 77'
  ],
  '搭': [
    'M8 47 Q13 47 30 33', 'M25 32 Q23 85 10 99', 'M2 76 L31 59',
    'M51 21 L81 6', 'M64 4 L62 19', 'M84 1 L75 19',
    'M69 32 L33 68', 'M68 33 Q70 29 86 44',
    'M54 64 C88 44 60 72 58 91 Q74 61 71 82 L59 97 Q71 89 97 79'
  ],
  '啦': [
    'M7 40 L2 64 Q25 41 12 43 L6 57',
    'M26 29 Q42 24 54 9', 'M48 5 L36 87', 'M25 59 L42 47',
    'M81 14 L83 20', 'M68 38 L88 27', 'M73 42 L74 63',
    'M93 38 L72 68', 'M59 76 Q80 64 100 67'
  ],
  '起': [
    'M21 20 L33 14', 'M35 6 C33 23 17 43 18 46 L33 35',
    'M28 41 Q17 66 25 64 L38 52', 'M16 56 L0 77',
    'M14 60 Q35 71 61 76', 'M60 23 Q78 21 63 31 Q58 35 56 47 Q57 52 100 42'
  ],
  '來': [
    'M29 24 L65 13', 'M60 1 C47 47 38 109 18 95', 'M35 29 L13 52', 'M29 33 L44 40',
    'M76 23 L53 43', 'M63 33 Q72 40 82 38', 'M43 50 L7 73','M38 56 Q64 66 91 68'
  ]
};

window.Ink = (() => {
  const clamp = x => Math.max(0,Math.min(1,x));
  const smooth = v => {const f=clamp(v);return f*f*(3-2*f);};
  const paths = new Map();
  // Sample each curve once in path order. Repeated SVG length queries on long
  // scribbles can otherwise block the first frame of the pen stroke.
  function measure(d) {
    const a=d.match(/[MLQC]|-?\d+(?:\.\d+)?/g);
    let i=1, x=+a[i++], y=+a[i++], length=0, cursor=0;
    const points=[{x,y,length}];
    function add(u,v){
      const delta=Math.hypot(u-x,v-y);
      if(delta<.0001)return;
      length+=delta;
      points.push({x:u,y:v,length});
      x=u;y=v;
    }
    while(i<a.length){
      const command=a[i++];
      const x0=x, y0=y, x1=+a[i++], y1=+a[i++];
      if(command==='L'){add(x1,y1);continue;}
      const x2=+a[i++], y2=+a[i++];
      const cubic=command==='C', x3=cubic?+a[i++]:x2, y3=cubic?+a[i++]:y2;
      const span=Math.hypot(x1-x0,y1-y0)+Math.hypot(x2-x1,y2-y1)+Math.hypot(x3-x2,y3-y2);
      const n=Math.max(6,Math.ceil(Math.sqrt(span)*2));
      for(let j=1;j<=n;j++){
        const t=j/n, r=1-t;
        if(cubic) add(r*r*r*x0+3*r*r*t*x1+3*r*t*t*x2+t*t*t*x3,r*r*r*y0+3*r*r*t*y1+3*r*t*t*y2+t*t*t*y3);
        else add(r*r*x0+2*r*t*x1+t*t*x2,r*r*y0+2*r*t*y1+t*t*y2);
      }
    }
    function point(pos) {
      while(cursor<points.length-2&&points[cursor+1].length<pos)cursor++;
      const a=points[cursor],b=points[cursor+1];
      const k=(pos-a.length)/(b.length-a.length);
      return {x:a.x+k*(b.x-a.x),y:a.y+k*(b.y-a.y)};
    }
    return {length,point};
  }
  function pathData(d, width, dry=false) {
    const key=d+';'+width+';'+dry;
    if(paths.has(key))return paths.get(key);
    const {length,point}=measure(d);
    const count=Math.max(4,Math.ceil(length/(dry?2.35:1.45)));
    const pts=[],phase=length*.23;
    let seed=(Math.floor(length*300)+43)%2147483647;
    const rand=()=> (seed=seed*16807%2147483647)/2147483647;
    for(let i=0;i<=count;i++){
      const u=i/count;
      const {x,y}=point(length*u);
      const pressure=(.97+.14*Math.sin(u*6.4+phase)+.086*Math.cos(u*12+phase*.5))
        *(.58+.42*smooth(u*6))*(1-.63*smooth((u-.71)*3.45));
      const tooth=dry? .44+rand()*.81: .914+.108*rand();
      const radius=width*.5*pressure*tooth*(length<12?1.23:1);
      const wobble=dry?.76:width*.037;
      pts.push({x:x+wobble*(rand()-.5),y:y+wobble*(rand()-.5),r:radius});
    }
    // Broad diagonal nib, with occasional skips in the finer correction marks.
    const shape=f=>{
      const p=new Path2D();
      const end=Math.max(1,Math.ceil(f*count));
      const left=[],right=[];
      for(let i=0;i<=end;i++){
        const {x,y,r}=pts[i],a=pts[Math.max(i-1,0)],b=pts[Math.min(i+1,count)];
        const h=Math.hypot(b.x-a.x,b.y-a.y)||1;
        const dx=(a.y-b.y)/h,dy=(b.x-a.x)/h;
        const k=r*(.84+.26*Math.abs(dx+.56*dy));
        left.push([x+dx*k,y+dy*k]);
        right.push([x-dx*k,y-dy*k]);
        if(!i||i===end||i%3===0){
          p.moveTo(x+.77*k,y);
          p.arc(x,y,.77*k,0,Math.PI*2);
        }
      }
      p.moveTo(...right[0]);
      for(let i=1;i<=end;i++)p.lineTo(...right[i]);
      for(let i=end;i>=0;i--)p.lineTo(...left[i]);
      p.closePath();
      return p;
    };
    const data={length,shape,full:shape(1)};
    paths.set(key,data);
    return data;
  }

  function line(ctx,d,w,f=1,dry=false){
    if(f<=0)return;
    const seg=pathData(d,w,dry);
    ctx.fill(f>=1?seg.full:seg.shape(f));
  }

  const glyphs={};
  function prepare(ch){
    if(glyphs[ch])return glyphs[ch];
    const weight='默豁鐘應該練麼對斷像'.includes(ch)?5.04:('了又一口不在'.includes(ch)?6.28:5.75);
    if(!window.inkGlyphs[ch])throw Error('Missing glyph '+ch);
    const strokes=window.inkGlyphs[ch].map(d=>pathData(d,weight));
    const length=strokes.reduce((sum,p)=>sum+p.length+8,0);
    return glyphs[ch]={strokes,length};
  }
  function glyph(ctx,ch,f){
    if(f<=0)return;
    const {length,strokes}=prepare(ch);
    let pos=(1-Math.pow(1-clamp(f),1.55))*length;
    for(const stroke of strokes){
      if(pos<=0) break;
      ctx.fill(pos>=stroke.length?stroke.full:stroke.shape(pos/stroke.length));
      pos-=stroke.length+8;
    }
  }

  const logotype=[
    ['M568 52 Q588 60 555 86',9.8],
    ['M515 117 C529 116 557 92 587 89 Q562 104 549 143 Q553 148 583 132',10.7],
    ['M535 173 Q507 212 471 257',10.6],
    ['M540 198 Q552 227 573 207',9.4],['M562 194 Q569 198 576 196',6],
    ['M597 183 Q609 199 621 218',8.7],
    ['M704 147 Q702 154 690 162',9],
    ['M670 186 Q687 171 708 165',8.7],['M674 207 Q690 195 699 195',9],
    ['M667 238 Q689 221 700 219',7.5],
    ['M689 232 Q672 257 672 279 C686 283 714 240 690 251 Q680 255 675 275',10.2],
    ['M754 145 Q790 120 788 160 C786 186 776 250 766 280 Q764 291 750 277',8.1],
    ['M751 193 Q757 182 762 188 L753 192',9],
    ['M746 211 Q727 238 733 245 Q748 209 756 224 Q751 242 736 255 C746 257 749 238 791 228',8],
    ['M709 295 Q786 270 861 281 Q790 281 743 294 Q790 299 841 286 Q823 296 780 298 L873 293 L813 296',3.9]
  ];
  function signature(ctx,t){
    if(t>13.6)return;
    ctx.save();
    const size=1.93+.092*smooth(t/11.25);
    ctx.translate(960,517);ctx.scale(size,size);ctx.translate(-658,-174);
    ctx.globalAlpha*=1-smooth((t-12.2)/1.05);
    for(const [d,w] of logotype)line(ctx,d,w);
    for(const [d,w,at,dur] of [
      ['M766 101 Q797 129 863 165',6,2.87,.28],
      ['M767 168 Q798 126 854 82',5.2,3.14,.3],
      ['M408 121 Q579 105 713 111 Q553 119 383 151',3.5,4.63,.47],
      ['M380 158 Q613 132 729 133 Q695 130 571 136',3.9,5.1,.38]
    ])line(ctx,d,w,(t-at)/dur,true);
    ctx.restore();
  }
  return {glyph,prepare,line,signature,clamp,smooth};
})();
