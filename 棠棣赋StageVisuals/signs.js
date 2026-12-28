// The small and the monumental type are one lyric track. L hides both.
// The title is an independent vector layer, so ink stays sharp at low GPU resolutions.
(() => {
  const canvas=document.getElementById('titles'), ctx=canvas.getContext('2d');
  const {smooth,sat}=Tang;
  const lines=TANG_LYRICS.filter(([,text])=>text);
  const font='"Songti SC","STSong","Noto Serif CJK SC","SimSun",serif';
  const ink=document.createElement('canvas');
  ink.width=1380;ink.height=620;
  const brush=ink.getContext('2d');
  paintTangTitle(brush,690,310,1240,'#fff');
  function title(x,y,w,color,amount){
    brush.globalCompositeOperation='source-in';
    brush.fillStyle=color;
    brush.fillRect(0,0,1380,620);
    ctx.save();
    ctx.globalAlpha=amount;
    ctx.shadowBlur=27;
    ctx.shadowOffsetY=7;
    ctx.shadowColor='#090410f5';
    ctx.translate(x,y);
    ctx.scale(w/1240,w/1240);
    ctx.drawImage(ink,-690,-310);
    ctx.restore();
  }
  const gold=brush.createLinearGradient(0,55,0,570);
  gold.addColorStop(0,'#fff8e1');gold.addColorStop(.58,'#ffeec9');gold.addColorStop(1,'#e8ba7f');
  function cover(){
    let shade=ctx.createRadialGradient(940,355,65,940,390,830);
    shade.addColorStop(0,'#06101bb9');shade.addColorStop(.52,'#08122158');shade.addColorStop(1,'#0d121900');
    ctx.fillStyle=shade;ctx.fillRect(0,0,1920,1080);
    title(942,389,924,gold,1);
    ctx.save();
    ctx.shadowColor='#020612';ctx.shadowBlur=8;
    ctx.fillStyle='#f9e6be';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='bold 35px '+font;
    for(const [i,c] of [...'五月天阿信'].entries())ctx.fillText(c,960+61*(i-2)+(i>2?16:-16),146);
    for(const sign of [-1,1]){
      const x=960+sign*201;
      let g=ctx.createLinearGradient(x,0,x+sign*132,0);
      g.addColorStop(0,'#ffeabaeb');g.addColorStop(1,'#fddcb000');
      ctx.fillStyle=g;ctx.fillRect(x,145.5,sign*132,1.6);
      ctx.save();ctx.translate(x,146);ctx.rotate(Math.PI*.25);ctx.fillRect(-3,-3,6,6);ctx.restore();
    }
    ctx.restore();
  }

  const cache=new Map();
  // Cache the glyph and its penumbra together. Only the compositing changes per frame.
  function glyph(c,mode){
    const key=mode+c;
    if(cache.has(key))return cache.get(key);
    const edge=mode==='edge', small=mode==='line';
    const s=small?128:416;
    const cv=document.createElement('canvas');
    cv.width=cv.height=s*1.25;
    const g=cv.getContext('2d');
    g.font=(small?'600 ':'bold ')+s+'px '+font;
    g.textAlign='center'; g.textBaseline='alphabetic';
    const metrics=g.measureText(c);
    const m=cv.width/2, b=m+(metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)*.5;
    g.lineJoin='round';
    g.shadowColor='#0c0403';
    g.shadowBlur=small?13:17;
    g.shadowOffsetY=small?3:5;
    g.strokeStyle=edge?'#f8deaa':small?'#160905c0':'#130a05a8';
    g.lineWidth=edge?2.9:(small?7.4:4.5);
    g.strokeText(c,m,b);
    if(!edge){
      const gradient=g.createLinearGradient(0,m-s*.47,0,m+s*.56);
      gradient.addColorStop(0,'#fffbed');gradient.addColorStop(.66,small?'#ffebc4':'#ffe5b8');
      gradient.addColorStop(1,small?'#ffe4b9':'#dfb079');
      g.shadowBlur=0; g.shadowOffsetY=0;
      g.fillStyle=gradient;g.fillText(c,m,b);
    }
    if(cache.size>=100)cache.delete(cache.keys().next().value);
    cache.set(key,cv);
    return cv;
  }
  function word(s,x,y,size,advance,alpha=1,mode='line',width=.94,tilt=0,mask=null) {
    if(alpha<=0||!s)return;
    ctx.save();ctx.translate(x,y);ctx.transform(1,0,tilt,1,0,0);
    const h=size*1.25, w=h*width;
    for(let i=0;i<s.length;i++){
      if(s[i]===' ')continue;
      const opacity=sat(alpha*(mask?mask(i):1));
      if(!opacity)continue;
      const dx=(i-(s.length-1)*.5)*advance;
      ctx.globalAlpha=opacity;
      ctx.drawImage(glyph(s[i],mode),dx-w*.5,-h*.5,w,h);
    }
    ctx.restore();
  }
  function gate(t,a,b,soft=.22){return smooth(a,a+soft,t)*(1-smooth(b-soft,b,t))}
  function echo(l,r,t,a,b,filled=false){
    const p=sat((t-a)/(b-a));
    const amount=gate(t,a,b,.27);
    const drift=68*(1-p)**3+10*p;
    const stroke=filled?1-smooth(.56,.94,p):0;
    for(const [s,d] of [[l,-1],[r,1]]) {
      const x=960+d*(628+drift);
      const height=456+48*p, space=526/s.length;
      word(s,x,530,height,space,amount*(filled?.66:.57),'edge',space/height*.96,-.038);
      if(filled)word(s,x,530,height,space,amount*stroke*.92,'solid',space/height*.96,-.038,i=>smooth(i*.085,.23+i*.085,p));
    }
  }
  function split(a,b,x,t,duration,size=72){
    const fade=gate(t,-.17,duration-.08,.22);
    const gap=Math.min(105,780/Math.max(a.length,b.length));
    word(a,x,534,size,gap,fade);
    word(b,1920-x,534,size,gap,fade*smooth(.45,1.18,t));
  }
  function ask(dt,end,reduced) {
    const f=gate(dt,-.12,end,.18);
    if(!f)return;
    const out=smooth(end-.53,end,dt), a=1-out;
    const w=.923+.051*dt+.067*(1-smooth(-.07,.29,dt));
    const draw=()=>{
      for(const [s,x] of [['什么',-565],['最难忘',402]]){
        const k=-.084;
        word(s,x,0,521,304,f*(.42+out*.52),'edge',.589,k);
        word(s,x,0,521,304,f*a,'solid',.589,k);
      }
    };
    ctx.save();ctx.translate(960,530);ctx.scale(w,w);
    if(out>0&&!reduced) {
      for(let j=-12;j<=12;j++) {
        ctx.save();ctx.beginPath();ctx.rect(-1400,29*j,2800,29.5);ctx.clip();
        ctx.translate(121*Math.sin(j*91+Math.floor(dt*17))*out,0);
        draw();ctx.restore();
      }
    } else draw();
    ctx.restore();
  }
  function verse(i,text,dt,duration,t) {
    let [a,b,c]=text.split(' ');
    const reveal=(s,u,e)=> {
      const spread=Math.min(154,1340/s.length);
      const op=gate(u,-.18,e-.05,.22);
      word(s,960,527,88,spread+7*sat(u/e),op,'line',.96,0,
        j=>smooth(-.15+.04*(j%2)+.022*j,.18+.08*(j%2)+.027*j,u));
    };
    if(i===0||i===3) {
      const cut=i===0?3.44:3.04;
      if(dt<cut-.08)reveal(i===0?a:a+' '+b,dt,cut);
      else reveal(i===0?b:c,dt-cut,duration-cut);
    }else if(i<6)reveal(text,dt,duration);
    else if(i===6){
      if(dt<3.43){
        echo('命运','烙上',dt,-.15,3.46);
        split(a.slice(0,3),a.slice(3),352,dt,3.54,66);
      }else{
        echo('姓氏','长相',dt,3.38,duration);
        split(b.slice(0,2),b.slice(2),354,dt-3.55,duration-3.55,66);
      }
    }else if(i===7)split(a.slice(0,5),a.slice(5),448,dt,duration);
    else if(i===8){
      echo('手足','肩膀',dt,.01,duration);
      split(a.slice(0,3),a.slice(3),388,dt,duration,76);
    }else if(i===9){
      if(dt<3.13)reveal(a+' '+b,dt,3.2);
      else {
        echo('一诺','同往',dt,3.48,duration-.1);
        split(c.slice(0,2),c.slice(2),408,dt-3.25,duration-3.25);
      }
    }else if(i===10)split(a,b,439,dt,duration);
    else split(a.slice(0,3),a.slice(3),445,dt,duration);
  }
  function bridge(i,text,dt,duration,rep){
    const [a,b]=text.split(' ');
    if(i<=1){
      const f=gate(dt,-.12,duration-.24,.25);
      const x=350-46*(1-sat(dt/.68))**2;
      word(a,x,257,209,134,f,'solid',.619,-.033);
      word(b.slice(-4),1920-x,805,209,134,f*smooth(.91,1.32,dt),'solid',.619,-.033);
      split(a,b,454,dt,duration,68);
    }else if(i===2) split(a.slice(0,5),a.slice(5),442,dt,duration);
    else {
      const p=smooth(.66,2.7,dt);
      const scale=rep?1+1.82*p:1;
      word(text,960,533,78*scale,164+23*p,gate(dt,-.13,rep?3.91:duration-.09,.21),scale>1?'solid':'line',.91-.24*p,-.032*p);
    }
  }
  function chorus(i,text,dt,duration,rep) {
    let [a,b]=text.split(' ');
    const f=gate(dt,-.12,duration-.12,.18);
    const phase=dt/duration;
    const fill=gate(dt,1.18,duration-.19,.22);
    if(i===0) {
      const flow=(dt-1.4)*102;
      const alpha=gate(dt,rep?1.28:1.02,duration,.24);
      for(let j=-1;j<=1;j++)
        word(b,1140+flow+1080*j,530,419,242,alpha*.58,'edge',.58,-.074);
      if(rep){
        const first=gate(dt,-.16,1.18,.18);
        word(a,960,531,90,244,first);
        word(b,960,531,79,144,fill);
      }else word(text,960,530,72,163,f);
    }else if(i===1)word(text,960,529,74,161,f);
    else if(i===2){
      word(a,960,532,84,180,gate(dt,-.13,1.55));
      echo(b.slice(1,3),b.slice(3),dt,1.32,duration-.16,true);
      word(b,960,531,65,105,gate(dt,1.4,duration-.2));
    }else if(i===3){
      if(rep){
        word(a,960,526,97,138,gate(dt,-.15,1.16,.21));
        const z=gate(dt,1.29,duration-.23,.28);
        word(b.slice(0,3),395,522,365,218,z,'solid',.56,-.052);
        word(b.slice(3),1582,522,365,230,z,'solid',.61,-.052);
      }else split(a,b,433,dt,duration,79);
    }else if(i===4||i===5){
      if(i===5&&rep) {
        word(a,635,442,134,139,f,'solid',.78);
        word(b,1270,621,134,139,fill,'solid',.78);
      } else {
        word(a,960,529,80,143,gate(dt,-.13,1.44));
        echo(b.slice(0,2),b.slice(2),dt,1.24,duration-.03,true);
        word(b,960,532,70,128,fill);
      }
    }else if(i===6){
      if(rep===1){
        word(a.slice(1),375,244,197,148,f*.91,'solid',.72,-.155);
        word(b.slice(1),1510,825,197,153,fill*.97,'solid',.72,-.155);
      }
      split(a,b,429,dt,duration,70);
    }else{
      if(rep)word(b,960,525,408+phase*51,254,f*.5,'edge',.518,-.085);
      split(a,b,433,dt,duration,71);
    }
  }
  Tang.drawSigns=(q,on)=>{
    ctx.clearRect(0,0,canvas.width,canvas.height);
    if(q.cover)return cover();
    const t=q.t;
    if(q.intro){
      const op=gate(t,6.62,9.05,.38);
      if(op)title(947,510,1145+24*(t-7),'#ffced7',op);
      return;
    }
    if(!on)return;
    if (q.life<2.4 || q.flash>.23) {
      const fog=ctx.createLinearGradient(0,120,0,953);
      fog.addColorStop(0,'#0c040000');fog.addColorStop(.5,'#0c0400');
      fog.addColorStop(1,'#0c040000');ctx.fillStyle=fog;
      ctx.globalAlpha=Math.min(.38,.23*q.flash+.37*gate(q.life,-.14,2.39,.39));
      ctx.fillRect(0,120,1920,833);ctx.globalAlpha=1;
    }
    const i=lines.findLastIndex(([start])=>t>=start-.16);
    if(i<0)return;
    const [start,text]=lines[i], dt=t-start;
    const duration=(lines[i+1]?.[0]||216.16)-start;
    if(i<12) verse(i,text,dt,i===5?3.55:duration,t);
    else if(i<16)bridge(i-12,text,dt,duration,0);
    else if(i<24)chorus(i-16,text,dt,duration,0);
    else if(i<26)ask(dt,i===24?1.52:1.73,q.reduced);
    else if(i<30)bridge(i-26,text,dt,duration,1);
    else if(i<46)chorus((i-30)%8,text,dt,duration,i<38?1:2);
    else ask(dt,2.17,q.reduced);
  };
})();
