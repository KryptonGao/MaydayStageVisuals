(() => {
  'use strict';
  const {s,bloom,rect,mod}=window.fx;
  const canvas=document.getElementById('stage'), c=canvas.getContext('2d',{alpha:false});
  const W=1920,H=1080,images={};
  const layer=document.createElement('canvas');
  layer.width=W;layer.height=H;
  const b=layer.getContext('2d');
  const grain=document.createElement('canvas');
  grain.width=grain.height=256;
  const g=grain.getContext('2d'),pixels=g.createImageData(256,256);
  for(let j=0;j<pixels.data.length;j+=4){
    const v=Math.random()*255;
    pixels.data[j]=pixels.data[j+1]=pixels.data[j+2]=v;pixels.data[j+3]=255;
  }
  g.putImageData(pixels,0,0);
  const pattern=c.createPattern(grain,'repeat');
  const vignette=c.createRadialGradient(960,469,384,960,469,1172);
  vignette.addColorStop(0,'#08061200');vignette.addColorStop(.63,'#0b031421');vignette.addColorStop(1,'#03081a8c');
  const paths=['horizon.png','neon.png','dust.png','blue.png','night.png','dawn.png','sakura.png'];
  let station,scenes;
  async function init(){
    await Promise.all(paths.map(async path=>{
      const img=new Image();
      img.src=(window.packedArt || {})[path] || 'assets/'+path;
      await img.decode(); images[path.split('.')[0]]=img;
    }));
    scenes=makeScenery(b,images);
    render(-1);
    // Compile the station shaders before enabling playback. Seeking straight
    // into the station will not incur a first-frame compilation penalty.
    station=createStation(); station.draw(b,213,.1);
    b.clearRect(0,0,W,H);
  }
  function flare(t,dim){
    const x=2592-(t-28.56)*2820;
    c.save();
    const g=c.createLinearGradient(x-750,0,x+754,0);
    g.addColorStop(0,'#fa650000');g.addColorStop(.25,'#ff3066bb');
    g.addColorStop(.5,'#fff5fa');g.addColorStop(.72,'#ffdeb9fa');g.addColorStop(1,'#ec6e4400');
    c.globalAlpha=dim?.22:1;
    rect(c,g,0,0,W,H);
    c.globalCompositeOperation='lighter';
    bloom(c,x,386,1500,1691,'#fffcfa',.84);
    for(let j=0;j<134;j++){
      const y=mod(j*1538.163,1110),dx=Math.cos(j*34.62)*544;
      bloom(c,x+dx,y,552+351*Math.sin(j),2+(j%8)**2*.31,j%3?'#f94b25':'#fffaeb',.48);
    }
    c.restore();
  }
  function landscape(t,beat){
    b.clearRect(0,0,W,H);
    scenes.backgrounds(t,beat);
    if(t>=175){
      const pos=-320+1610*s(178.85,188.3,t);
      b.save();
      b.globalCompositeOperation='destination-out';
      const top=-103+37*s(165,177,t)+684*s(176,189,t);
      b.globalAlpha=s(175,176.7,t);
      // destination-out uses the inverse mask so that the transition is continuous.
      const gradient=b.createLinearGradient(0,Math.max(top,pos-258),0,Math.max(top+280,pos+294));
      gradient.addColorStop(0,'#000');gradient.addColorStop(1,'#0000');
      rect(b,gradient,0,0,W,H);
      b.restore();
    }
    c.drawImage(layer,0,0);
  }
  function finishFrame(t){
    rect(c,vignette,0,0,W,H);
    c.save();c.globalAlpha=.027;
    const i=Math.floor(t*24);
    c.translate(-(i*389%256),-(i*113%256));rect(c,pattern,0,0,2200,1400);
    c.restore();
  }
  function horizon(t){
    // The plate itself has no people or type. Only the green lettering fades in.
    c.drawImage(images.horizon,0,0,W,H);
    rect(c,'#120e282b',0,0,W,H);
    c.save();
    c.globalAlpha=s(242.95,244.59,t);
    c.translate(1094,96);c.scale(.487,.487);
    c.fillStyle='#8fea52';c.shadowBlur=11;c.shadowColor='#132d1f80';
    c.fill(lettering.night,'evenodd');
    c.restore();
  }
  function render(t){
    // A paused preview shows the completed neon wall. Playback always
    // begins at the dark LED wall and uses the original audio clock.
    if(t<0)t=18;
    if(t<=2.53){rect(c,'#000',0,0,W,H);return}
    const dim=Stage.dim;
    if(t>=241.28){
      horizon(t);
      finishFrame(t);
      c.save();
      c.globalAlpha=(1-s(241.75,242.94,t))*(dim?.08:1);
      rect(c,'#f4eaff',0,0,W,H);
      c.restore();return;
    }
    const a=t*30, i=Math.floor(a);
    const beat=((Accents[i]||0)*(1-(a-i))+(Accents[i+1]||0)*(a-i))/255*(dim?.48:1);
    if(t>=175)station.draw(c,t,beat);
    else rect(c,'#090b1b',0,0,W,H);
    if(t<188.3)landscape(t,beat);
    if(t>28.45&&t<30.1)flare(t,dim);
    finishFrame(t);
    if(t>240.5){
      c.save(); c.globalAlpha=s(240.5,241.28,t);
      if(dim){horizon(t);c.globalAlpha*=.08}
      rect(c,'#f4eaff',0,0,W,H);c.restore();
    }
  }
  window.Stage={render,dim:matchMedia('(prefers-reduced-motion: reduce)').matches,ready:init()};
})();
