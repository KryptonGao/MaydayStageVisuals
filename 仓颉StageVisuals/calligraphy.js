// 沿笔路推进笔锋。红通道存墨量，绿通道存笔触时间，蓝通道给边注或印章，透明通道单独记录韩文。
const ScriptArt = (() => {
  const title = {
    倉: [
      [45,2,.7,50,5,6.6,51,9,9.6,39,24,6.4,21,41,4,1,54,.15],
      [49,12,2.3,61,19,4.1,81,27,8.9,90,29,8.3,103,30,.1],
      [35,31,.6,42,31,3.3,53,27,6.6,58,27,1.7],
      [29,39,.15,34,42,5.3,32,57,6.2,27,72,5.2,20,83,3.4,5,96,.12],
      [33,41,1.5,44,39,3.5,60,35,5,65,36,7.3,67,39,7.2,64,44,5.1,60,58,6.2,57,62,1],
      [32,51,.8,45,48,3.8,55,46,5,59,47,1],
      [31,61,.6,40,60,3.3,57,56,5.2,60,57,.8],
      [29,69,.5,34,71,5.9,38,87,5.8,40,95,1.1],
      [36,72,1.1,52,68,3.2,66,64,6.8,72,67,8.4,66,74,5,59,86,4,56,90,.35],
      [39,89,2,52,86,4,63,84,7,70,85,1.2]
    ],
    頡: [
      [0,39,.45,8,40,5,34,31,6.8,44,30,.35],
      [15,10,.45,20,13,5,23,17,8.9,22,28,6.4,21,49,4.5,19,54,.55],
      [6,55,.55,12,55,4.6,32,48,6.6,39,49,.45],
      [4,64,.55,10,66,6,15,83,6.1,16,87,.6],
      [11,67,1,22,64,4.2,32,60,6.7,37,62,7,34,66,4,28,79,3],
      [15,82,2,22,80,3.5,31,77,6.5,35,78,.7],
      [41,21,.45,51,20,4.4,75,12,7,83,11,7.2,90,12,.3],
      [59,17,.8,63,21,7.9,55,33,3.5,51,37,.3],
      [44,35,.3,48,38,5.7,48,53,5.6,46,70,7.2,48,75,.8],
      [48,39,2,58,35,4,73,30,5.6,78,31,9.4,79,38,6.3,79,64,7.1,77,72,6.3,75,73,.5],
      [48,49,.35,55,47,3.7,67,43,5.2,72,44,.6],
      [48,59,.5,56,57,3.9,68,53,5,72,54,.6],
      [48,70,1,61,66,4.4,71,64,5,76,65,1],
      [54,71,.6,58,73,6.2,55,79,8,43,89,4.6,24,98,.15],
      [66,74,.3,77,78,4.6,90,88,8.5,94,94,3.7,88,93,.2]
    ]
  };
  let seed;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function path(p,x,y,w,slant) {
    const out=[];
    for(let j=0;j<p.length-3;j+=3) {
      const n=Math.ceil(1+Math.hypot(p[j+3]-p[j],p[j+4]-p[j+1])*w/72);
      for(let i=0;i<=n;i++) {
        const t=i/n;
        const v=[0,1,2].map(k=>{
          const a=p[Math.max(j-3,0)+k],b=p[j+k],c=p[j+3+k],d=p[Math.min(j+6,p.length-3)+k];
          return b+.5*t*((c-a)+t*(2*a-5*b+4*c-d+t*(3*b-3*c+d-a)));
        });
        out.push([x+(v[0]-50+(50-v[1])*slant)*w/100,y+(v[1]-50)*w/100,v[2]*w/200]);
      }
    }
    return out;
  }
  const make=(w,h)=>{
    const c=document.createElement('canvas');
    c.width=w;c.height=h;return c.getContext('2d',{willReadFrequently:true});
  };
  function paint(c,letters,nib=1.02) {
    const w=c.canvas.width,h=c.canvas.height;
    const paths=letters.flatMap(([letter,x,y,size,skew])=>
      (title[letter]||InkStrokes[letter]).map(p=>path(p,x*w,y*h,size*w,skew)));
    let total=0;
    for(const line of paths) {
      let last=line[0];
      for(const a of line) {
        total+=Math.hypot(a[0]-last[0],a[1]-last[1]);
        a[3]=total;last=a;
      }
      total+=w*.042;
    }
    const moves=[], pixels=c.createImageData(w,h), data=pixels.data;
    for(const line of paths) {
      const hairs=Array.from({length:62},()=>random());
      let drift=0;
      for(let i=0;i<line.length;i++) {
        const [x,y,r0,s]=line[i],u=line[Math.max(i-2,0)],v=line[Math.min(i+2,line.length-1)];
        const d=Math.max(.001,Math.hypot(v[0]-u[0],v[1]-u[1]));
        const time=s/total;
        const xx=(v[0]-u[0])/d, yy=(v[1]-u[1])/d;
        const r=Math.max(.7,r0*nib);
        drift=drift*.93+(random()-.5)*.04;
        if(i%3===0) moves.push([time,x/w,y/h]);
        const length=Math.ceil(r*1.26);
        for(let j=-length;j<=length;j++){
          const k=j/r, off=k+drift;
          if(Math.abs(off)>1.2) continue;
          const hair=hairs[Math.floor((off+1.2)*25)];
          const edge=Math.abs(off)+.18*(hair-.45)+random()*.08;
          if(edge>1 && (edge>1.15 || hair>.15)) continue;
          const amount=Math.min(1,1.1-.08*random()-.27*hair-(edge>.74?hair*.32:0)-(edge>1?.3:0));
          const dx=x-yy*j+.22*j,dy=y+xx*j;
          const index=(Math.floor(dy)*w+Math.floor(dx))*4;
          for(let a=0;a<=1;a++) for(let b=0;b<=1;b++) {
            const m=index+(a*w+b)*4;
            const value=amount*(1.32-Math.abs((dx%1)-b)*.54-Math.abs((dy%1)-a)*.54)*255;
            if(data[m]>=value||data[m]>212) continue;
            data[m]=value;data[m+1]=data[m]*time;data[m+3]=255;
          }
        }
      }
    }
    c.putImageData(pixels,0,0);
    return moves;
  }
  function marginal(c,words,x,y,align,size,alpha=1) {
    c.textAlign=align;c.fillStyle='rgba(0,0,255,'+alpha+')';
    c.font='600 '+size+'px "Baskerville", "Times New Roman",serif';
    c.fillText(words,x,y);
  }
  function hangul(c,word,x,y,align,size){
    // 先按大字运笔，缩小后仍然保留钩、点和渐细的笔锋。
    const count=word.length,step=.93,em=184,span=1+step*(count-1);
    const sheet=make(Math.ceil(span*em),em);
    paint(sheet,[...word].map((letter,i)=>[
      letter,(.5+i*step)/span,.506,.969/span,.024
    ]),size<50?1.29:1.16);
    const pix=sheet.getImageData(0,0,sheet.canvas.width,em);
    for(let i=0;i<pix.data.length;i+=4)pix.data[i+3]=pix.data[i];
    sheet.putImageData(pix,0,0);
    sheet.globalCompositeOperation='source-in';
    sheet.fillStyle=c.fillStyle;sheet.fillRect(0,0,sheet.canvas.width,em);
    const offset=align==='right'?1:align==='center'?.5:0;
    c.imageSmoothingQuality='high';
    c.drawImage(sheet.canvas,x-size*span*offset,y-size*.84,size*span,size);
  }
  function layers(c,moves,ko){
    const {width,height}=c.canvas;
    const rgba=c.getImageData(0,0,width,height).data;
    c.clearRect(0,0,width,height);
    c.fillStyle='white';
    if(ko)hangul(c,...ko);
    const mask=c.getImageData(0,0,width,height).data;
    for(let i=0;i<rgba.length;i+=4){
      const a=rgba[i+3]/255;
      rgba[i]*=a;rgba[i+1]*=a;rgba[i+2]*=a;
      rgba[i+3]=mask[i+3];
    }
    return {width,height,rgba:new Uint8Array(rgba.buffer),moves};
  }
  function main(index){
    seed=1257+index;
    const c=make(576,800);
    const moves=paint(c,[
      [['自',.7188,.213,.5072,0],['由',.753,.578,.4543,0]],
      [['愛',.458,.643,.893,0]],
      [['家',.612,.3734,.7332,0]],
      [['生',.2764,.2794,.5048,0],['命',.5072,.704,.5986,0]]
    ][index],1.085);
    c.globalCompositeOperation='lighter';
    const [en,fr,es,it]=[
      ['FREEDOM','LIBERTÉ','LIBERTAD','LIBERTÀ'],
      ['LOVE','AMOUR','AMOR','AMORE'],
      ['HOME','FOYER','HOGAR','CASA'],
      ['LIFE','VIE','VIDA','VITA']
    ][index];
    const left=index===0||index===2;
    const x=left?50:526,y=index===2?687:80,align=left?'left':'right';
    marginal(c,en,x,y,align,45);
    marginal(c,fr,x,y+30,align,18,.8);
    marginal(c,es,x,y+52,align,18,.77);
    marginal(c,it,left?522:51,index===2?739:index===0?727:81,left?'right':'left',25,.8);
    c.save();
    c.translate(index===0||index===2?62:520,400);
    c.rotate(index===0||index===2?-Math.PI/2:Math.PI/2);
    marginal(c,en.split('').join('  '),0,0,'center',13,.69);
    c.restore();
    return layers(c,moves,[
      ['자유',206,667,'center',67],['사랑',64,197,'left',68],
      ['집',494,628,'right',78],['생명',48,657,'left',54]
    ][index]);
  }
  function mini([word,en],index){
    if(word==='놓치다'){
      const c=make(768,320);
      // Front riser has long, diagonal marks instead of vertical streaks.
      seed=383;
      c.strokeStyle='#0f0';
      for(let i=0;i<165;i++){
        const x=random()*800,y=random()*320;
        const dx=21+random()**3*294,dy=dx*(random()-.46)*1.4;
        c.beginPath();c.moveTo(x,y);
        c.lineTo(x+dx*.6,y+dy*.6+random()*11-5);
        c.lineTo(x+dx,y+dy);
        c.lineWidth=.8+random()**3*4;
        c.globalAlpha=.2+.8*random();
        c.stroke();
      }
      c.globalAlpha=1;
      c.fillStyle='#00f';
      hangul(c,word,75,138,'left',94);
      return layers(c);
    }
    const c=make(320,400);
    seed=4600+index;
    const left=index%2===0;
    const size=word.length===1?240:163;
    paint(c,[...word].map((letter,i)=>[
      letter,word.length===1?.5:((left?99:215)+i*12)/320,
      word.length===1?.429:(122+157*i)/400,size/320,.018
    ]),1.1);
    c.textBaseline='alphabetic';
    marginal(c,en,word.length===1?160:left?297:21,word.length===1?346:left?114:296,
      word.length===1?'center':left?'right':'left',word.length===1?37:Math.min(26,148/en.length));
    const ko={未來:'미래',希望:'희망',勇氣:'용기',信念:'신념',和平:'평화',夢想:'꿈',心:'마음',愛:'사랑'}[word];
    const position=word.length===1?[ko,160,383,'center',32]:
      [ko,left?298:23,left?158:255,left?'right':'left',37];
    return layers(c,null,ko?position:null);
  }
  function poster(){
    seed=129;
    const c=make(1536,768);
    paint(c,[['倉',.286,.53,.414,.055],['頡',.719,.502,.407,.045]],.95);
    c.fillStyle='#00f';c.textAlign='center';c.textBaseline='middle';
    c.font='bold 55px "Kaiti TC",STKaiti,serif';
    c.translate(1468,514);c.rotate(.03);
    c.lineWidth=5;c.strokeStyle='#00f';c.strokeRect(-33,-89,66,178);
    [...'五月天'].forEach((a,i)=>c.fillText(a,0,(i-1)*54));
    return {source:c.canvas};
  }
  return {main,mini,poster};
})();
