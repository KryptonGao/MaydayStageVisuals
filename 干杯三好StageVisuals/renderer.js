(() => {
  'use strict';
  const {score,beat,piano,smooth,sample}=window.GBScore;
  const {sin,cos,abs,exp,pow,PI,max,min,floor}=Math;
  const canvas=document.getElementById('stage');
  const CX=960;
  const tau=PI*2;
  const mix=(a,b,x)=>a+(b-a)*x;
  const fract=x=>x-floor(x);
  const bell=x=>exp(-x*x);
  // A stable seed for each object and each life, so seeking never resets a particle system.
  function hash(n) {
    n=Math.imul(n^(n>>>16),0x21f0aaad);
    n=Math.imul(n^(n>>>15),0x735a2d97);
    return ((n^(n>>>15))>>>0)/4294967296;
  }
  const data=new Float32Array(24000*8);
  let n=0;
  function put(x,y,u,v,w,lum,heat,k) {
    if(lum<.00035) return;
    data[n++]=x; data[n++]=y; data[n++]=u; data[n++]=v;
    data[n++]=w; data[n++]=lum; data[n++]=heat; data[n++]=k;
  }
  function spot(x,y,rx,ry,lum,heat,kind=2) {
    put(x,y,rx,ry,0,lum,heat,kind);
  }
  function gleam(x,y,r,lum,heat) {
    spot(x,y,r*2.6,r*2.6,lum*.11,heat-.46);
    spot(x,y,r*6,r*6,lum*.028,heat-.65);
    spot(x,y,r,r,lum,heat);
    spot(x,y,r*9,.52*r,lum*.16,heat-.25);
    spot(x,y,.5*r,r*5,lum*.12,heat-.35);
  }
  // Warm motes, moving in and out of the focal plane. During the chorus the
  // bright tips lift clear of the thin verticals and drift into the dark.
  function motes(s) {
    const {time:t,axis:y,dust,poster,rose}=s;
    const chorus=poster?0:smooth(.39,.98,dust);
    for(let i=1;i<1550;i++) {
      const seed=i*51337, depth=hash(seed+1);
      const phase=t/(4.1+7*hash(seed+2))+hash(seed);
      const id=seed+floor(phase)*131;
      const u=fract(phase);
      const fly=hash(id+4)<.72;
      const x=hash(id+9)*2020-50 + sin(u*4+i)*(2+depth*depth*26);
      const h=fly ? -u*(450+hash(id+5)*610) : u*445;
      const py=y+h+sin(i+u*PI)*7;
      if (py< -30 || py>1100) continue;
      const alive=smooth(0,.17,u)*(1-smooth(.58,1,u));
      const focus=sin(t*.74+i)*.5+.5;
      const r=(.49+depth**4*2.45)*(1+hash(id+3));
      const blur=depth>.91 ? pow(focus,3)*r*3 : 0;
      const flicker=.68+.17*cos(t*3.4+i)+.15*sin(t*5.4+i*9);
      const sparkle=.09+2.9*pow(hash(id+33),4);
      const strength=alive*flicker*min(.57+dust,1)*smooth(0,.14,dust*1.07-hash(seed+43))*
        (poster?1-.86*bell((x-CX)/350)*bell((py-355)/306):1);
      const bright=sparkle*strength*(1+2.2*chorus)/(1+blur*.57)*(fly?1:.37);
      if(bright<.002)continue;
      const temp=hash(id+21)*.69+.27+chorus*.17;
      if(blur>.65) spot(x,py,r+blur,r+blur,bright*.32,temp,3);
      spot(x,py,r+blur,r*1.13+blur,bright,temp);
      if(r>2.3 && sparkle>.6) {
        spot(x,py,r*3.6,r*3.6,.12*bright,temp-.59-rose*.96);
        if(r>3.8) spot(x,py,r*7,r*7,.038*bright,temp-.83-rose*.62);
      }
    }
    // A very distant, slower layer is visible even before the piano enters.
    for(let i=1;i<=570;i++) {
      const x=hash(2311*i)*1950-15+12*sin(t*.24+i*9);
      const yy=fract(hash(i*433)-t*(.002+.011*hash(181*i)))*1140-30;
      const r=.45+1.32*hash(171*i)**4;
      const a=(.2+.16*sin(i*3.1+t*(.7+hash(i)*2)))*(.28+dust+(.38*s.fire));
      spot(x,yy,r,r*1.22,a,hash(i*19));
    }
  }
  function horizon(s) {
    const {time:t,pulse,beam,axis:y,poster,rose}=s;
    if(beam<.001)return;
    const radius=max(2,1000*s.reach);
    const gain=beam*(1+.48*pulse);
    const soft=smooth(.85,1.77,beam);
    const temp=.21-rose*.41;
    // Hot, very thin continuous filament with small local irregularities.
    const gap=radius/64;
    for(let i=-64;i<64;i++) {
      const x=CX+i*gap;
      const l=.8+.23*cos(.011*x-1.73*t)+.14*sin(.046*x+.67*t)+.21*hash(i*811);
      put(x,y,x+gap,y,1.95+beam*2.65,gain*(1.95+.32*l),temp+.09,0);
      spot(x+.5*gap,y,gap*.86,(8+39*soft)*l,.21*gain*l,temp-.2);
    }
    spot(CX,y,radius,12+14*soft,gain*.21,temp-.32);
    spot(CX,y,radius,47+35*soft,gain*.11,temp-.25);
    spot(CX,y,radius,125+71*soft,gain*.019,temp-.28);
    if (t<4.2) {
      const first=(1-smooth(3.26,4.2,t))*(.45+.65*smooth(.21,3.25,t));
      gleam(CX,y,4.8+2*first,2.15*first,.87);
      spot(CX,y,radius*.88,1.75,.69*first,.34);
      spot(CX,y,81,16,.18*first,.16);
    }
    if (s.reach<1) for(const side of [-1,1]) {
      gleam(CX+side*radius,y,3.1+3.9*beam,1.85*smooth(0,1,beam)+1.18,.88);
    }
    if (soft>.01||poster) {
      const g=(poster ? .81:soft)*(.89+pulse*.38);
      spot(CX,y,575,29,g*.45,temp);
      spot(CX,y,297,13,g*2.7,.47);
      spot(CX,y,147,5.8,g*4,.86);
      spot(CX,y,136,54,g*.38,.29);
    }
    // Light travels out from the middle on the start of a phrase.
    const f=s.since/1.45;
    if (f>=0 && f<1.05) {
      const g=smooth(0,.12,f)*(1-smooth(.73,1.05,f))*beam;
      for(const side of [-1,1]) {
        const x=CX+side*f*985;
        spot(x,y,191,7,g*1.19,.58);
        spot(x,y,77,22,g*.5,temp);
        gleam(x,y,7,g*3.5,.91);
      }
    }
  }
  function columns(s) {
    const {time:t,count,axis:y,poster,pulse,rose}=s;
    if(count<.0001)return;
    // Depth changes the diameter, extinction and the length of each reflection.
    // In the second verse some of the light returns to the horizon from above.
    const back=smooth(104,113,t)*(1-smooth(136,147,t));
    const tall=smooth(3.15,6.4,t);
    const density=.89+.34*s.energy+.24*pulse;
    for(let i=1;i<=368;i++) {
      const key=4817*i;
      const d=hash(key+11);
      const space=(i-1+hash(key+1))*1920/368;
      const near=Math.pow(d,3);
      const x=space+(3+5*near)*sin(1.31*i+.21*t);
      const edge=abs(x-CX)/960;
      const visible=smooth(-.042,.036,count-hash(key+3))*smooth(-.025,.063,s.reach-edge);
      if(visible<.002)continue;
      const phi=s.drift/(2.55+hash(key+4)*4.35)+hash(key+8);
      const id=key+floor(phi)*79;
      const p=fract(phi);
      const u=mix(p,1-p,hash(key+18)<.54?back:s.reprise);
      const life=smooth(0,.1,p)*(1-smooth(.73,1,p));
      const wave=.89+.09*sin(x*.008+s.drift*.67)+.053*cos(x*.027-.65*s.drift);
      const h=(110+hash(id+9)*617)*s.lift*wave;
      const mask=poster ? .42+.72*smooth(.07,.61,edge) : 1;
      const start=smooth(0,.32,count-hash(key+3)+.093);
      const height=h*(1-(1-u)**1.63)*mask*tall*(.52+.48*start);
      const reflection=height*(.26+.23*hash(id+7));
      const head=y-height;
      const transient=bell((s.since-.18-.99*edge)/.19);
      const tone=hash(id+17);
      const a=visible*life*density*(.66+.32*tone+.38*transient);
      if(a<.001)continue;
      const w=1.22+2.13*near;
      const light=a*(.54+1.72*near+.52*tone);
      const temp=.033+.24*tone-.71*rose;
      // Straight shaft plus its shorter, darker echo below the line.
      put(x,y,x,head,w,light*1.18,temp,4);
      put(x,y,x,y+reflection,w*.87,.6*light,temp-.06,4);
      spot(x,y-.24*height,3*w,.38*height,.058*light,temp-.21);
      spot(x,y,4.2*w,34+reflection*.67,.08*light,temp-.18);
      const rad=(1.26+2.29*near+.67*tone)*(.71+.35*life);
      const flare=hash(id+10);
      const white=.59+.33*tone;
      const tip=light*(1.12+2.25*tone+.46*transient);
      spot(x,head,rad,rad*1.15,tip,white);
      spot(x,head,rad*2.42,rad*2.82,.15*tip,temp+.16);
      spot(x,y+reflection,rad*.85,rad,.39*tip,temp+.22);
      spot(x,head+rad*3,rad*.59,rad*4.6,light*.96,.46);
      const threshold=poster ? .72:.91-.04*rose;
      if(flare>threshold) {
        const q=pow((flare-threshold)/(1-threshold),3);
        const burn=a*(.28+q*1.45)*(.24+.98*count+.4*pulse+.65*rose);
        const size=rad*(2.28+q*3.28)*(poster?1:.57+.39*count+.26*rose);
        gleam(x,head,size*.79,burn*2.58,.89);
        spot(x,head,size*2.05,size*2.28,burn*.56,temp-.39-.52*rose);
        spot(x,y+reflection,rad*2.1,rad*2.3,burn*.35,.58);
      }
      if(tone>.8) spot(x,y,rad*3.4,2.7*rad,tip*.32,.34);
    }
  }
  // Project a fan of sparks from a common vanishing point. The shutter is
  // modelled by sampling an earlier position on the same ballistic trajectory.
  // Each generation uses fresh angles, velocities, depth and exposure.
  function fireworks(s) {
    const {time:t,low:y,fire,launch,blaze,pulse}=s;
    if(fire<.0001)return;
    const age=t-launch;
    const fade=smooth(0,.32,fire);
    const quiet=smooth(253,257,t);
    const end=smooth(264.85,279,t);
    const spread=1-.17*quiet-.07*end;
    const strength=fire*(.91+.29*s.energy+.35*pulse);
    const wind=.013*sin(t*.76)+.005*sin(t*2.1);
    const start=smooth(0,.98,age);
    const base=.17+.95*fire;
    for(let i=1;i<=2220;i++) {
      const key=9239*i;
      const fine=i>640;
      const floorRay=i>1700;
      const duration=floorRay?(.51+.7*hash(key+7)):(1.23+1.63*hash(key+7));
      const phi=age/duration + hash(key);
      const id=key+327*floor(phi);
      const u=fract(phi);
      // At the cut seed a tight flash, then reveal longer trails as they travel.
      const birth=smooth(-.17,.22,age-u*duration+.11);
      if (birth<.001)continue;
      const active=smooth(-.11,.21,base-(fine?1.11:.86)*hash(id+20));
      if (active<.001)continue;
      const alive=smooth(0,.09,u)*(1-smooth(.57+.21*hash(id+32),1,u));
      const speed=.61+.86*hash(id+1);
      const side=hash(id+2);
      const theta=floorRay ? 1.13+side*.88 : .029+side*(PI-.058)+wind;
      const z=(hash(id+8)-.48)*.9;
      const gravity=floorRay?17:32*hash(id+5);
      const offset=floorRay?(hash(id+24)-.5)*1775:0;
      const vx=floorRay ? (offset*.29+cos(theta)*136)*speed : cos(theta)*speed*1230;
      const vy=sin(theta)*speed*(floorRay?284:-910)*spread;
      const path=v=>v*(1.13-.17*v)/(1.-v*z);
      const r=path(u);
      const x=CX+vx*r;
      const h=vy*r+gravity*u*u;
      if(h< -950 || h>483 || x< -245 || x>2165)continue;
      if(!floorRay && h>0)continue;
      const rise=y+h;
      const density=(.53+hash(id+3)**2*1.68)*active*birth*alive;
      const depth=1/(1.-u*z);
      const star=hash(id+10);
      const blur=hash(id+17);
      const track=floorRay ? .28+.18*star : fine ? (.035+.083*star) : (.071+.21*blur);
      const pre=max(0,u-track);
      const tail=path(pre);
      const tx=CX+vx*tail+offset, ty=y+vy*tail+gravity*pre*pre;
      const width=depth*(fine ? .65+1.28*blur:1.34+5.32*star**4);
      const q=hash(id+16);
      const temp=.02+.29*q+.06*blaze;
      const onBeat=1+.78*bell((u-.55)/.17)*sample('hit',t-u*duration);
      let a=density*strength*onBeat*(fine ? .63:1.18);
      if(floorRay)a*=1.38*(1-smooth(96,211,h));
      if(a<.003) continue;
      // A thin, dark red persistence trail, an incandescent tip and small flying chips.
      if (!fine&&blur>.13) {
        const back=max(0,u-.39);
        put(CX+vx*path(back),y+vy*path(back)+gravity*back*back,x,rise,
          width*.68,.31*a,temp-.27,1);
      }
      put(tx,ty,x+offset,rise,width,a,temp,1);
      const radius=width*(.67+star*.55);
      if(!floorRay) {
        spot(x,rise,radius,radius,a*(.96+q*1.51),.55+.45*q);
        if(!fine) {
          spot(x,rise,radius*3.5,radius*3.5,.132*a,temp);
          put(x*.86+tx*.14,rise*.86+ty*.14,x,rise,width*1.19,a*1.32,.5+.29*q,1);
          if(star>.915) {
            const sparkle=.42+.58*bell((u-.59)/.21);
            gleam(x,rise,radius*1.12,a*sparkle,.8+.2*q);
          }
        }
      }
    }
    // Short sprays in time with the kick, also seen across the edges of the light.
    const beatIndex=floor(s.b);
    for(let j=0;j<4;j++) {
      const time=piano+(beatIndex-j)*beat;
      const v=(t-time)/2.15;
      if(v>1 || time<launch-.1)continue;
      const amount=(.37+sample('bass',time+.06)*.9+sample('hit',time+.04))*
        strength*(1-smooth(.21,1,v))*smooth(0,.08,v);
      for(let i=0;i<65;i++) {
        const seed=(beatIndex-j+1)*1591+i*131;
        const theta=hash(seed)*PI;
        const speed=hash(seed+1)*.92+.35;
        const dx=cos(theta)*1080*speed,dy=-sin(theta)*815*speed;
        const r=v*(1.39-.36*v);
        const w=.9+hash(seed+8)*1.33;
        const x=CX+dx*r,yy=y+dy*r+26*r*r;
        put(x-.07*dx,yy-.07*dy,x,yy,w,amount,.41,1);
        spot(x,yy,w,w,amount*2,.78);
      }
    }
    // Low horizontal star with the flared triangular shoulders of the live screen.
    const line=fade*(1.05+.42*pulse+.2*blaze-.49*quiet);
    const wide=(.26+.74*start)*(.94+.11*pulse-.32*quiet);
    for(let i=-60;i<=60;i++) {
      const h=i/60;
      const profile=max(0,1-abs(h)*1.99);
      const d=6.2+profile**1.4*51*wide;
      const light=.46+1.49*profile;
      const m=1+.08*sin(i*.31-t*3)+.048*sin(i*.94+t*5);
      spot(CX+16.7*i,y,18,d*m,line*light*.65,.27+.26*profile);
      spot(CX+16.7*i,y,20,d*2.17,line*.13*light,.037);
    }
    spot(CX,y,1190*wide,27,strength*.41,-.06);
    spot(CX,y,766*wide,81,strength*.17,.012);
    spot(CX,y,568*wide,239,strength*.062,.15);
    spot(CX,y,472*wide,11,strength*1.75,.62);
    spot(CX,y,298*wide,33,strength*1.72,.79);
    const core=(.66+.21*pulse+.1*blaze+.42*quiet)*(1-.37*end);
    const burn=fade*(.93+.48*pulse);
    spot(CX,y,59*core,77*core,5*burn,1);
    spot(CX,y,86*core,91*core,1.3*burn,.49);
    spot(CX,y-25*core,33*core,102*core,1.23*burn,.81);
    if(age<2) {
      for(let i=1;i<29;i++) {
        const ang=hash(97*i)*tau;
        const length=(.4+hash(151*i)*.6)*562*smooth(0,.52,age);
        put(CX,y,CX+length*cos(ang),y+sin(ang)*length*.73,1.71+hash(397*i)*7,
          1.8*exp(-2.3*age),.18,4);
      }
    }
  }
  // Families of tilted rings. They sweep through the front plane one by one.
  // Adjacent ribbons have a small parallax offset rather than a shared 2D scale.
  function orbits(s) {
    const {arcs,low:y,pulse,time:t}=s;
    if(arcs<.001)return;
    const solo=t<200;
    const period=beat*(solo?6:8);
    const phase=(t-(solo?174.47:217.62))/period-.09;
    for(let band=0;band<3;band++) {
      const q=phase+band/3;
      const u=fract(q), cycle=floor(q)*3-band;
      const sign=(cycle&1)?-1:1;
      const a=arcs*smooth(0,.14,u)*(1-smooth(.89,1,u));
      if(a<.002)continue;
      const focus=bell((u-.822)/.115)*(band===0 ? 1.43 : .6);
      const camera=1.48-.59*u;
      const tilt=.21+.21*cos(cycle*.74);
      const size=(solo ? .77:1)*(.56+u*.74);
      const inclination=1.04-.99*u-.57*u**9+.11*sin(cycle*.86);
      const lines=solo?3:5;
      for(let j=0;j<lines;j++) {
        const r=size*(.95+j*.026);
        const turnJ=inclination+j*.019;
        let lastX=0,lastY=0;
        const segments=162;
        for(let k=0;k<=segments;k++) {
          const angle=(k/segments-.5)*PI*1.2;
          const x=sin(angle)*r, z=cos(angle)*r;
          const v=z*sin(turnJ)+x*tilt;
          const depth=1/(camera-.33*cos(turnJ)*z);
          const px=CX+sign*(x*977+sin(cycle*1.71)*z*245)*depth;
          const py=y-(v*920+33)*depth;
          if(k>0 && px> -100 && px<2020 && py> -100 && py<1130) {
            const flow=.47+.43*sin(angle*11+q*15+j*.25)**4+.095*sin(angle*41-t*3.9);
            const rim=smooth(-.01,.37,cos(angle))*(1-smooth(y-18,y+139,py));
            const spark=bell((angle-2.36*(u*1.6-.81))/.183);
            const warm=.06+.31*focus+.28*spark;
            const lum=a*rim*(flow+spark*.94)*(.72+focus*2.24+spark*.55)*(.65+.63*depth+.32*pulse);
            const width=(1.37+2.11*focus+.42*spark)*depth;
            put(lastX,lastY,px,py,width,lum,warm,0);
            if(focus>.1&&k%2===0) {
              spot(px,py,9+depth*11,3+width*2,.17*focus*lum,.12+spark*.24);
            }
          }
          lastX=px;lastY=py;
        }
      }
    }
  }
  function coda(s) {
    if(!s.wash)return;
    const {time:t,low:y,wash}=s;
    const g=wash*(.82+.23*s.pulse+.28*bell((t-276.93)/1.9));
    const w=.54+.46*smooth(265.2,275,t);
    spot(CX,y,806,13,1.72*g,.15);
    spot(CX,y,613,52,1.45*g,.28);
    spot(CX,y+53,390,106,.73*g,.82);
    spot(CX,y,331,51,2.32*g,.98);
    spot(CX,y+133,424*w,153,1.18*g,.95);
    spot(CX,y+88,687,215,.08*g,.8);
    spot(CX,y+237,495,132,.24*g,.99);
    spot(CX,y-9,47,74,g,.86);
    if(t>282) {
      const out=1-smooth(282.3,288,t);
      spot(CX,y,558*out,3.5,2.18*out,.59);
      gleam(CX,y,6,2*out,.8);
    }
  }
  let engine, current=-1;
  function render(t) {
    current=t;
    if(!engine) engine=window.GBLight(canvas);
    const s=score(t);
    n=0;
    motes(s);
    horizon(s);
    columns(s);
    fireworks(s);
    orbits(s);
    coda(s);
    const w=min(2560,max(640,Math.round(canvas.clientWidth*devicePixelRatio/16)*16));
    engine.draw(data,n/8,w,w*9/16,s);
  }
  canvas.addEventListener('webglcontextlost',e=>e.preventDefault());
  canvas.addEventListener('webglcontextrestored',()=>{ engine=null;render(current); });
  window.GBStage={render};
})();
