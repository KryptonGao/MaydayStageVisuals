// The surveillance sequence. All movement is relative to the audio clock, including after seeking.
(() => {
  'use strict';
  const W = 1280, H = 720, {sin, cos, floor, PI} = Math;
  const mod = (x, n) => x - floor(x / n) * n;
  const rand = i => mod(sin(i * 42.956 + 11.4) * 3927.36, 1);
  function fade(a, b, t) {
    const u = Math.max(0, Math.min(1, (t-a)/(b-a)));
    return u*u*(3-2*u);
  }
  const span = (t,a,b,d=.06) => fade(a,a+d,t) * fade(b,b-d,t);
  function tile(w, h, paint) {
    const el = document.createElement('canvas');
    el.width=w; el.height=h;
    paint(el.getContext('2d'));
    return el;
  }
  function stops(g, palette) {
    palette.forEach((color,i) => g.addColorStop(i/(palette.length-1),color));
    return g;
  }
  const ramp = (c,x,y,X,Y,...colors) => stops(c.createLinearGradient(x,y,X,Y),colors);
  const halo = (c,x,y,r,...colors) => stops(c.createRadialGradient(x,y,0,x,y,r),colors);
  function disc(c, x, y, r, color) {
    c.fillStyle=color;
    c.beginPath(); c.arc(x,y,r,0,2*PI); c.fill();
  }
  function box(c,x,y,w,h,r,color) {
    c.fillStyle=color;
    c.beginPath(); c.roundRect(x,y,w,h,r); c.fill();
  }

  // Cache the glowing edges and small lettering once instead of blurring the framebuffer.
  const bars = ['#49000a','#8c000e','#dc0014','#ff7334','#ffae4b','#ffdb71'].map((col,i) =>
    tile(224,68,c => {
      c.fillStyle=col; c.shadowColor=i<3 ? '#fc000a' : '#fe4700';
      c.shadowBlur = i<3 ? 5 : 14;
      c.fillRect(12,16,200,36);
      c.fillStyle=ramp(c,0,16,0,52,'#ffb59408','#ffb08b1a','#4900000c','#74000813');
      c.fillRect(12,16,200,36);
    }));
  const data = tile(1130,600,c => {
    c.font='bold 11px monospace';
    for (let i=0; i<50; i++) {
      let s='';
      for (let j=0;j<23;j++) s+=floor(rand(i*31+j)*0xffffffff).toString(16)+' ';
      c.fillStyle=i%8 ? '#ffd9c4' : '#fffaf4';
      c.fillText(s,0,11+12*i);
    }
  });
  const feed = tile(196,112,c => {
    c.fillStyle=ramp(c,0,0,0,112,'#8f0004','#ff5b1e','#c40004','#96000a','#4d0000');
    c.fillRect(0,0,196,112);
    c.fillStyle='#ffab48'; c.fillRect(0,21,196,5);
    c.fillStyle='#130004';
    for (let y=24; y<110; y++) {
      const w=y<62 ? Math.sqrt(1-((y-43)/20)**2)*25 : y<68 ? 15 : 58-0.046*(y-89)**2;
      c.fillRect(98-w+rand(y)*12-6,y,2*w,1);
    }
    c.strokeStyle='#190000'; c.lineWidth=3; c.strokeRect(0,0,196,112);
  });
  const beam=tile(8,170,c=>{
    c.fillStyle=ramp(c,0,0,0,170,'#f0000000','#e9000050','#f3000a','#ff191a','#f1000d','#d7000040','#e8000000');
    c.fillRect(0,0,8,170);
  });

  function packets(c,t,k,h,reduced) {
    const portraits=span(t,57.42,57.97)+span(t,64.96,65.54);
    const scan=span(t,58.69,59.98);
    const zoom=span(t,61.46,62.96)+span(t,66.93,67.45);
    const dim=span(t,63.43,63.68)+span(t,66.22,66.70)+span(t,69.23,69.49);
    const alpha=1-dim*(reduced ? .25 : .68);
    const power=alpha*(1-.86*portraits-.38*scan);
    if (portraits>0) {
      for(let r=0;r<7;r++) for(let j=-1;j<8;j++) {
        const x=j*196+mod((r%2 ? -132 : 132)*t,196);
        c.globalAlpha=portraits*(.55+.45*rand(r*71+j+floor(t*5)));
        c.drawImage(feed,x,112*r-24,196,112);
      }
    }
    if (scan) {
      c.globalAlpha=scan*.88;
      c.drawImage(beam,0,240+180*sin(9*t),W,260);
    }
    c.save();
    const z=1+zoom*.85;
    c.translate(640,360); c.scale(z,z); c.translate(-640,-360);
    for(let i=0;i<252;i++) {
      const layer=i%3, width=[112,166,287][layer], height=[20,29,52][layer];
      const speed=[202,-286,-384][layer];
      const x=mod(rand(31*i)*(W+width)+(t-57)*speed,W+width)-width;
      const y=floor(rand(23*i+3)*(H/height+1))*height-8;
      const hot=i>=226;
      const col=hot ? 3+layer : floor(rand(59*i+1)*2.72);
      c.globalAlpha=power*(hot ? .80+.13*k+.06*h : .19+rand(13*i)*.45);
      c.drawImage(bars[col], x-.06*width, y-.445*height, 1.12*width, 1.89*height);
    }
    c.restore();
    if (scan) {
      c.globalAlpha=scan*(reduced ? .48 : .85); c.fillStyle='#fff7ef';
      for(let i=-1;i<6;i++) c.fillRect(i*285+mod(110*t,285),0,6,H);
      for(let i=0;i<3;i++) c.fillRect(0,86+i*272, W,5);
    }
    const burst=span(t,64.16,64.52)+span(t,65.66,66.72);
    if (burst) {
      c.globalAlpha=(reduced ? .25 : .40)*burst*alpha;
      for(let i=0;i<4;i++) for(let j=0;j<4;j++) {
        if (rand(i*9+j+floor(t*7))>.68) continue;
        c.drawImage(data, floor(570*rand(i+35*j)),12*mod(floor(t*18)+j,30),320,216, i*320,j*216-72,320,216);
      }
    }
    for(let x=96;x<W;x+=544) for(let y=36;y<H;y+=648) {
      c.globalAlpha=(.09+h*.07)*alpha;
      c.drawImage(data,0,0,240,96,x-120,y-48,240,96);
      c.globalAlpha=alpha*(t<60 ? .2 : t<66.8 ? .76 : .3);
      c.strokeStyle='#fff4e3'; c.lineWidth=1.75;
      c.beginPath();
      for(let a of [-1,1]) for(let b of [-1,1]) {
        c.moveTo(x+a*65,y+b*10); c.lineTo(x+a*16,y+b*10); c.lineTo(x+a*16,y+b*54);
      }
      c.stroke();
    }
  }

  function mosaic(c,t,alpha) {
    const palette=['#2f0000','#530005','#980007','#c7000b','#f23e16','#ff9042','#ffd56f','#fff3b6'];
    c.globalAlpha=alpha;
    for(let col=0;col<20;col++) {
      const offset=mod(t*355,164);
      for(let row=-1;row<5;row++) {
        const y=floor(row*164+offset), cell=col+71*(row-floor(t*355/164));
        const intensity=rand(col*743)*.78+rand(cell)*.22;
        c.fillStyle=palette[Math.max(0, Math.min(7, floor(10*intensity)-1))];
        c.fillRect(col*64,y,64,164);
        for (let i=0;i<8;i++) {
          c.fillStyle=rand(cell*33+i)>.53 ? '#ffe7a01d' : '#6e000011';
          c.fillRect(col*64+(i%2)*32,y+floor(i/2)*41,32,41);
        }
      }
    }
  }

  function handset(lit) {
    return tile(284,740,c => {
      c.shadowColor='#f10016'; c.shadowBlur=9;
      box(c,28,28,221,423,15,ramp(c,28,20,251,35,'#810006','#ff2b23','#ff1b12','#890008','#f22320'));
      c.shadowBlur=0;
      box(c,35,33,215,418,14,ramp(c,0,33,0,451,'#ff1726','#61000b','#100002','#be0014'));
      box(c,38,36,208,411,13,ramp(c,0,36,0,447,'#f00016','#750011','#410008','#0f0003'));
      box(c,42,40,200,404,10,lit ? ramp(c,0,40,0,444,'#ff3b22','#db0011','#a0000b','#fa0a0a') :
        ramp(c,0,40,0,444,'#69000c','#110005','#0a0002','#080002','#180004'));
      c.shadowColor='#ff3618'; c.shadowBlur=10;
      box(c,41,27,199,5,3,ramp(c,41,29,240,29,'#fd431d','#fff0a3','#fff5e3','#ffb566','#c10707'));
      c.shadowBlur=0;
      for (let y of [70,127]) {
        disc(c,68,y,29,ramp(c,68,y-29,68,y+29,'#3e0004','#a90d1b','#290000','#fcc3ac'));
        disc(c,69,y-2,25,ramp(c,69,y-26,69,y+24,'#b30018','#57000e','#d11225'));
        disc(c,69,y-2,22,halo(c,70,y,23,'#46000a','#260005','#070204','#450005'));
        disc(c,65,y-9,6,'#ff646618');
        disc(c,77,y+8,3,'#ff807329');
      }
      disc(c,105,98,7,halo(c,105,98,7,'#fff3de','#fc8885a4','#fc717000'));
      c.lineJoin='round';
      const grip=new Path2D(`M 82 740 L 77 462 Q 76 433 62 402 Q 45 367 40 322
        L 14 184 Q 12 163 29 159 Q 46 155 52 174 L 78 266 L 77 240
        Q 77 220 93 219 Q 109 218 112 236 L 116 248 L 122 213 Q 124 193 141 195
        Q 157 196 157 211 L 155 243 L 162 190 Q 165 172 181 174 Q 198 175 197 194
        L 194 250 L 218 202 Q 225 183 240 188 Q 257 193 251 215
        L 233 298 Q 230 330 210 394 Q 198 432 198 469 L 216 740 Z`);
      c.strokeStyle=lit ? '#ff4a28' : '#79000b'; c.shadowColor='#b40014'; c.shadowBlur=7;
      c.lineWidth=4; c.stroke(grip);
      c.fillStyle=ramp(c,30,0,213,0,'#270004','#080001','#040001','#090001','#260004');
      c.fill(grip);
      c.clip(grip);
      c.strokeStyle=lit ? '#ee002238' : '#8e001538'; c.lineWidth=14; c.stroke(grip);
    });
  }
  const phones=[handset(false),handset(true)];
  const lensFlare=tile(100,100,c=>{
    disc(c,50,50,50,halo(c,50,50,50,'#fffad2','#fa171f','#b30000a8','#f900001e','#ff000000'));
  });
  const flare=tile(320,320,c=>{
    disc(c,160,160,160,halo(c,160,160,160,'#ffffed','#ffe279','#f5250de7','#ff000338','#ff000000'));
  });
  function crowd(c,t,k,h,reduced) {
    let light = span(t,74.32,74.89,.17)+span(t,75.15,75.53,.14)+span(t,75.93,76.52,.16)
      +span(t,77.09,77.92,.16)+span(t,82.68,83.37,.18);
    const camera=span(t,73.70,74.32,.18)+span(t,76.66,77.04,.12)+span(t,82.34,82.67,.11);
    const pulse = reduced ? .46 : 1;
    for(let row=0;row<4;row++) {
      const n=[15,10,7,5][row], w=W/n, s=[.43,.63,.88,1.24][row];
      for(let j=-1;j<=n;j++) {
        const i=34*row+j;
        const phase=rand(i*43)*2*PI;
        const move=sin(3.14*t+phase);
        const x=(j+.54)*w+(rand(i)-.5)*w*.31 + s*(24*move+33*sin(2.6*t));
        const y=[-64,52,243,477][row]+s*(146*(rand(i*7)-.5)+42*sin(3.8*t+phase)-26*k);
        c.save(); c.translate(x,y);
        c.rotate(.14*move+.17*(rand(i*14)-.5)+.065*cos(2.6*t));
        c.scale(s*(.88+.1*cos(t+phase)),s); c.translate(-140,-27);
        const bright=(.62+.12*row)*(.85+.15*k);
        c.globalAlpha=1;
        c.drawImage(phones[0],0,0);
        if(light>0) {
          c.globalAlpha=bright*light*pulse;
          c.drawImage(phones[1],0,0);
        }
        if(camera>.01) {
          c.globalAlpha=bright*camera*(.82+.18*h)*pulse;
          c.globalCompositeOperation='lighter';
          c.drawImage(lensFlare,32,33,74,74);
        }
        c.restore();
      }
    }
    const overlap=span(t,74.16,74.44)+span(t,75.15,75.44);
    if (overlap>0) mosaic(c,t,overlap*.5*pulse);
  }

  function palm(hot) {
    return tile(560,860,c=>{
      const p=new Path2D(`M 125 860 L 137 549 C 140 484 94 471 99 379
        Q 100 353 96 322 L 49 163 C 40 133 73 121 86 149 L 145 265
        Q 156 279 152 255 L 127 81 C 122 46 159 41 168 73 L 208 237
        Q 215 257 218 236 L 225 48 C 226 16 269 15 270 49 L 275 230
        Q 278 248 286 229 L 337 86 C 349 51 388 65 379 99 L 328 287
        Q 319 325 350 306 C 409 256 451 242 472 259 Q 493 281 460 304
        C 404 344 378 411 335 446 Q 286 485 277 539 L 292 860 Z`);
      c.fillStyle=hot ? ramp(c,64,400,405,335,'#3a0004','#be0013','#dc0519','#ff3205','#ff8940') : '#240003';
      c.shadowColor='#ff0026'; c.shadowBlur=35; c.fill(p);
      c.lineJoin='round';
      c.strokeStyle=hot ? '#f21329' : '#ff1845'; c.lineWidth=5; c.stroke(p); c.stroke(p);
      c.clip(p);
      c.strokeStyle=hot ? ramp(c,85,297,342,235,'#62050c','#db0a25','#ff4820','#ff9c48') : '#840010';
      c.lineWidth=26; c.stroke(p);
      c.shadowBlur=0;
    disc(c,201,421,229,halo(c,201,421,229,'#1b0001','#280002','#600004c2','#97000060','#9a000000'));
      c.fillStyle=ramp(c,112,0,294,0,'#31000200','#2c0000ec','#1e0000','#260001e8','#35000000');
      c.fillRect(103,437,188,423);
      c.shadowBlur=7;
      c.lineWidth=4; c.strokeStyle='#fc3169'; c.stroke(p);
    });
  }
  const hands=[palm(false),palm(true)];
  function reaching(c,t,k,reduced) {
    const reveal=fade(78.0,78.83,t);
    const spread=span(t,79.9,82.4,.52), lit=span(t,80.44,81.98,.29);
    const end=fade(83.86,84.26,t);
    for(let back=1;back>=0;back--) for(let side of [-1,1]) {
      if (back && !spread) continue;
      const sx=back ? 1.19 : 1+.42*end+.06*k;
      const x=back ? 330 : 116+178*spread+11*end;
      const y=back ? 352 : 416+39*spread;
      c.save();
      c.translate(side===1 ? x : W-x,y-375*(1-reveal)-92*end+14*sin(t*5.5));
      c.scale(side*sx,sx);
      c.rotate(.61*(1-reveal)+.18*sin(t*3)+.12*spread-.30*back);
      c.globalAlpha=back ? .42*spread : 1;
      c.drawImage(hands[+(t<79.68||t>83.8)],-210,-395);
      if (lit) {
        c.globalCompositeOperation='lighter';
        c.globalAlpha=lit*(reduced ? .48 : .96)*(back ? .44 : 1);
        c.drawImage(flare,-190,-190,380,380);
        c.fillStyle='#fffdf6'; c.fillRect(-27,-65,54,130);
      }
      c.restore();
    }
  }

  window.paintSignal = function (c,t,kick=0,treble=0,reduced=false) {
    c.save();
    c.globalAlpha=1;
    c.globalCompositeOperation='source-over';
    c.fillStyle=t<71 ? '#0e0002' : '#030001'; c.fillRect(0,0,W,H);
    if (t<71.03) {
      packets(c,t,kick,treble,reduced);
      if (t>69.4) mosaic(c,t,span(t,69.4,71.05,.17)*(reduced ? .63 : .9));
    } else if (t<71.65) {
      c.fillStyle='#940008'; c.fillRect(0,0,W,H);
    } else if (t<78 || t>=81.95 && t<83.9) {
      crowd(c,t,kick,treble,reduced);
    } else if (t<84.28) {
      reaching(c,t,kick,reduced);
    } else {
      c.fillStyle=ramp(c,0,0,W,0,'#c90011','#ff9f37','#fff9d6','#ff9f37','#c90011');
      c.fillRect(0,0,W,H);
    }
    c.restore();
  };
})();
