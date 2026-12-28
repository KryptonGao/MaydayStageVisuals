// The two interruptions in the eclipse. All motion is evaluated at audio time.
window.paintFeed = (() => {
  'use strict';
  const W = 1280, H = 720;
  const clamp = n => Math.max(0, Math.min(1, n));
  const rnd = n => { const x = Math.sin(n * 12.183 + .217) * 43758.54; return x - Math.floor(x); };
  const ramp = (x,a,b) => { const u = clamp((x-a)/(b-a)); return u*u*(3-2*u); };
  const gate = (t,a,b,c,d) => ramp(t,a,b)*(1-ramp(t,c,d));
  function sprite(w,h,draw) {
    const tile = document.createElement('canvas');
    tile.width = w;
    tile.height = h;
    draw(tile.getContext('2d'));
    return tile;
  }
  function light(g,x,y,r,c) {
    const gradient = g.createRadialGradient(x,y,0,x,y,r);
    gradient.addColorStop(0,c);
    gradient.addColorStop(1,'#5e000000');
    g.fillStyle = gradient;
    g.fillRect(x-r,y-r,r*2,r*2);
  }
  const person = new Path2D(`
    M149 28 C103 28 98 79 109 105 Q125 144 113 154
    C87 167 71 162 59 200 L36 286 Q18 315 25 352 L43 443
    C49 472 67 465 68 451 L66 342 Q82 306 86 252
    Q102 294 91 344 Q77 395 78 443 L93 615 L139 615
    L149 459 L161 615 L208 615 L225 443
    Q225 400 211 341 Q200 293 213 251 Q222 305 237 337
    L232 448 C234 478 256 468 264 442 L283 341 Q286 316 270 291
    L242 191 C235 165 218 164 186 154 Q177 145 190 105
    C201 74 196 28 149 28Z`);
  const palm = new Path2D(`
    M113 798 Q128 553 116 490 C105 452 98 428 81 405
    L24 299 C13 275 34 259 54 281 L104 341 Q114 350 109 320
    L63 160 C54 134 85 119 98 149 L146 278 Q152 290 156 270
    L138 80 C137 49 172 45 177 72 L205 252 Q210 275 215 250
    L224 47 C227 12 264 18 264 47 L262 257 Q265 277 273 255
    L320 105 C329 78 359 88 355 112 L316 299
    C304 344 300 403 270 468 Q248 497 259 553 L277 798Z`);
  // Rim-lit glass figures. A single texture can recur at different depths.
  function glass(shape,w,h,white) {
    return sprite(w,h,g => {
      g.lineJoin = 'round';
      g.shadowColor = white ? '#ffbbbb' : '#ff001c';
      g.shadowBlur = 22;
      g.fillStyle = white ? '#ffe7e5' : '#ce000e';
      g.fill(shape);
      if (white) return;
      g.shadowBlur = 0;
      g.save();
      g.clip(shape);
      const skin = g.createLinearGradient(0,0,w,h*.11);
      ['#f80021','#820011','#4e0009','#ad0015','#310007','#a70012','#f90022']
        .forEach((c,i) => skin.addColorStop(i/6,c));
      g.fillStyle = skin;
      g.fillRect(0,0,w,h);
      light(g,w*.37,h*.57,130,'#ff0019ac');
      light(g,w*.47,h*.15,78,'#210005ce');
      for (let i=0;i<25;i++) {
        const x = rnd(i)*w, y = rnd(i+60)*h*.6;
        g.save();
        g.translate(x,y);
        g.rotate(i*1.83);
        g.globalCompositeOperation = 'lighter';
        light(g,0,0,53,'#dd001457');
        g.fillStyle = '#ff9da6';
        for (let j=0;j<58;j++) {
          const k = i*72+j;
          const length = 7+rnd(k+30)*58;
          const side = (rnd(k+45)-.5)*length;
          g.globalAlpha = rnd(k)*.108;
          g.beginPath();
          g.moveTo(0,0);
          g.lineTo(length,side);
          g.lineTo(length*.95,side+rnd(k+88)*6);
          g.fill();
        }
        g.restore();
      }
      g.restore();
      const rim = g.createLinearGradient(0,0,w*.35,h);
      ['#ff7081','#ffbbbc','#bb001b','#ff1b30','#ffdbcc','#b90022','#f8020a']
        .forEach((c,i) => rim.addColorStop(i/6,c));
      g.strokeStyle = rim;
      g.shadowBlur = 12;
      g.lineWidth = 3;
      g.stroke(shape);
      g.shadowBlur = 3;
      g.lineWidth = 1.35;
      g.stroke(shape);
    });
  }
  const bodies = [glass(person,302,612,false),glass(person,302,612,true)];
  const hand = glass(palm,380,800,false);

  function crowd(g,t,strength,flash,kick) {
    for (let i=0;i<17;i++) {
      const near = i>10;
      const s = near ? .9+.28*rnd(i) : .68+.27*rnd(i);
      const a = t*(2.1+rnd(i+51)*1.5)+i*7.35;
      const x = near ? [50,335,492,763,943,1210][i-11] : i*130;
      const y = 746 + (near ? 78 : 0) + 12*Math.sin(a) - 9*kick;
      g.save();
      g.translate(x+17*Math.cos(a),y);
      g.rotate(.048*Math.sin(a*.7));
      g.scale((i%2===0?1:-1)*s*(.83+.18*rnd(i+53)),s);
      g.globalAlpha = clamp(strength*(near ? .881 : .58));
      g.drawImage(bodies[0],-151,-612);
      if (flash>0) {
        g.globalAlpha *= flash;
        g.drawImage(bodies[1],-151,-612);
      }
      g.restore();
    }
  }
  function hands(g,t,pulse) {
    for (let i=0;i<9;i++) {
      const a = i*1.69 + t*(3+rnd(i)*2);
      const s = i<5 ? 1.1 : 1.23;
      g.save();
      g.translate([132,378,633,922,1150,64,430,885,1236][i]+40*Math.sin(a),837+55*Math.cos(a*1.2)-18*pulse);
      g.rotate(.34*Math.sin(a*.72));
      g.scale((i%2?1:-1)*s,s);
      g.globalAlpha = i<5 ? .65 : .89;
      g.drawImage(hand,-191,-618);
      g.restore();
    }
  }

  const sign = path => sprite(104,100,g => {
    g.lineWidth=6;
    g.strokeStyle='#ef0020';
    g.lineJoin='round';
    g.shadowBlur=10;
    g.shadowColor='#d30014';
    g.stroke(new Path2D(path));
  });
  const message = sign('M19 23H85V69H41L25 82V69H19Z');
  const thumb = sign('M16 42H32V80H16ZM36 42L53 14Q69 9 59 39H87L82 80H36Z');
  function signs(g,t,like,alpha,kick) {
    g.save();
    g.globalCompositeOperation='lighter';
    g.fillStyle='#8b051c';
    const tick = Math.floor(t*9);
    for(let i=0;i<410;i++) {
      const depth=rnd(i+97);
      const size=(like?54:36)*( .7+depth)+8*kick;
      const x=(rnd(i)*1450+(1+depth)*t*34)%1450-85;
      const y=((i%14)*60-(t*26*(1+depth))%840+840)%840-60;
      g.globalAlpha=alpha*(.13+.29*rnd(i+tick))*(.45+.77*depth);
      g.drawImage(like?thumb:message,x,y,size,size);
      if (!like && i%2===0) g.fillRect(x+16,y+24,size*.17,size*.17);
    }
    g.restore();
  }
  const counters = [
    [145,548,30,184893], [317,156,19,503427], [319,428,16,225679],
    [964,489,29,642671], [1168,136,19,496895], [1178,571,15,201813]
  ];
  const number = new Intl.NumberFormat('en-US');
  function views(g,t) {
    g.save();
    g.textAlign = 'center';
    g.fillStyle = '#fff6f2';
    g.globalAlpha = gate(t,35.85,35.92,39.49,39.56);
    g.shadowColor = '#fca6b8';
    g.shadowBlur = 11;
    for (const [x,y,size,start] of counters) {
      const value = start + Math.floor((t-37.2)*30)*3503;
      g.font = 'bold '+size+'px Menlo, monospace';
      g.fillText(number.format(value)+' Views',x,y-(t-37.2)*7);
    }
    g.restore();
  }
  const alerts = [
    [8,42,300,0], [73,126,328,0],[1040,128,278,0], [818,425,309,0],
    [263,197,111,1],[1013,492,144,1],[38,417,141,1],[830,32,132,1]
  ];
  function errors(g,t,treble) {
    const tick = Math.floor(t*17);
    g.save();
    g.textAlign='center';
    g.textBaseline='middle';
    alerts.forEach(([x,y,size,icon],i) => {
      const age = t-(43.88+i*.018);
      if (age<0) return;
      g.save();
      g.translate(x+size/2+(rnd(i+tick)-.5)*(age<.08?34:3),y);
      const s = size*(1+.13*Math.exp(-age*27));
      if(icon){
        g.scale(s/100,s/100);
        g.fillStyle='#fff1eb';
        g.shadowColor='#ffacac';
        g.shadowBlur=18;
        g.fillRect(-50,0,100,87);
        g.shadowBlur=0;
        g.fillStyle='#740821';
        g.fillRect(-50,86,100,10);
        g.fill(new Path2D('M0 9L21 44H-21Z'));
        g.font='bold 30px Menlo,monospace';
        g.fillStyle='#fff7ee';
        g.fillText('!',0,31);
        g.fillRect(-9,90,18,2);
        g.font='bold 15px Menlo,monospace';
        g.fillStyle='#5b0b21';
        g.fillText('ERROR',0,64);
      } else {
        g.scale(s/320,s/320);
        g.fillStyle='#c3041a';
        g.fillRect(-160,0,320,154);
        g.fillStyle='#ffb1ac';
        g.font='bold 48px Menlo,monospace';
        g.fillText('ERROR',0,80);
        g.fillStyle='#910015';
        for (let j=0;j<154;j+=4) g.fillRect(-160,j,320,1);
        for (let j=0;j<11;j++) {
          g.fillStyle=j%2?'#ff968449':'#57000c4f';
          g.fillRect(-160+130*rnd(i+j+tick),153*rnd(j*5+tick),180,1+treble*6*rnd(j));
        }
      }
      g.restore();
    });
    g.restore();
  }

  // Perspective on a field of triangular emitters, with gaps at eye level.
  const headTile = sprite(464,720,()=>{});
  const face = headTile.getContext('2d');
  const shades = ['#671523','#b63d4b','#f67979','#fdb19c','#ffcec3','#fff7df'];
  function masks(g,t,kick,reduced) {
    const layers = shades.map(()=>new Path2D());
    const turn = .51+.47*Math.sin((t-44.77)*8.2);
    face.clearRect(0,0,464,720);
    light(face,243,278,234,'#ea494a96');
    light(face,218,478,188,'#bc25395c');
    for (let row=0;row<90;row++) {
      const y=row*8, dy=(y-277)/215;
      const skull = 160*Math.sqrt(Math.max(0,1-dy*dy))*(1-.22*ramp(dy,.19,.82));
      const jaw = turn*65*ramp(dy,.1,1);
      const neck = 74+17*ramp(y,520,700);
      const eye = Math.exp(-((y-242)**2)/948);
      for (let k=0;k<57;k++) {
        const x=k*8+(row%2)*4, noise=rnd(k+row*57);
        const edge=Math.max(skull-Math.abs(x-221-jaw),
          y>341 ? neck-Math.abs(x-211-turn*25) : -100);
        if (edge<(noise-.5)*15) continue;
        const theta = Math.asin(Math.min(1,Math.max(-1,(x-221-jaw)/Math.max(1,skull))));
        const u=(theta-turn);
        const slot=eye*(1-ramp(Math.abs(u),.42,.68));
        const lip=Math.exp(-((y-402)**2)/104)*(1-ramp(Math.abs(u),.15,.4));
        const flicker = Math.sin(noise*234+t*25);
        const brightness = .62+.62*noise+.19*flicker-.075*theta*theta
          -.96*slot-.33*lip-.17*ramp(y,360,620)-.46*(1-ramp(edge,-6,28));
        if(brightness<.09) continue;
        const layer=layers[Math.min(5,Math.floor(brightness*6.5))];
        const size=3+brightness*1.7+kick*.38;
        layer.moveTo(x-size,y-size);
        layer.lineTo(x+size,y);
        layer.lineTo(x-size,y+size);
        layer.closePath();
      }
    }
    layers.forEach((layer,i) => { face.fillStyle=shades[i]; face.fill(layer); });
    g.save();
    g.globalAlpha=reduced ? .64 : .97;
    g.shadowColor='#ff322888';
    g.shadowBlur=13;
    const drift = Math.sin(t*5)*9;
    g.drawImage(headTile,20+drift,0);
    g.translate(W,0);
    g.scale(-1,1);
    g.drawImage(headTile,20+drift,0);
    g.restore();
  }

  const outline = new Path2D(`M-81 1280 L-76 555 Q-77 503 -108 469
    C-208 358 -201 74 0 74 C201 74 208 358 108 469
    Q77 503 76 555 L81 1280`);
  function echoes(g,t,reduced) {
    const red = Math.max(
      gate(t,46.75,46.83,47.07,47.17),gate(t,47.17,47.23,47.48,47.57),
      gate(t,47.68,47.8,47.95,48.04),gate(t,48.16,48.23,48.47,48.54));
    const level = reduced ? 77+15*red : 7+209*red;
    g.fillStyle = 'rgb('+level+',0,9)';
    g.fillRect(0,0,W,H);
    for(let i=0;i<9;i++) {
      g.save();
      const distance = 1-i/11;
      const s=.56+.06*i;
      const x=[73,603,1192,365,904,514,745,219,1061][i];
      g.translate(x+distance*37*Math.sin(t*3+i),90-s*33);
      g.scale(s,s);
      g.fill(outline);
      g.globalAlpha = (.83-.28*red)*(1-.35*distance);
      g.strokeStyle='#ff396d';
      g.lineWidth=2.7;
      g.shadowColor='#ff0059';
      g.shadowBlur=9;
      g.stroke(outline);
      g.restore();
    }
    if(t>47.67){
      g.fillStyle='#fa001e';
      for(let i=0;i<265;i++){
        g.globalAlpha=.035+.08*rnd(i);
        g.fillRect((rnd(i)*1600+t*430)%1600-310,Math.floor(rnd(i+50)*70)*10,80+223*rnd(i+13),7);
      }
      g.globalAlpha=1;
    }
  }

  return function paintFeed(g,t,kick=0,treble=0,reduced=false) {
    // A field of raised hands returns under the last sustained vocal.
    if (t>=152.4 && t<157.12) {
      const reveal = gate(t,152.4,153.35,155.58,157.12);
      g.save();
      g.fillStyle='#270003';
      g.fillRect(0,0,W,H);
      for (let i=0;i<68;i++) {
        const s=.26+rnd(i+3)*.33;
        g.save();
        g.translate(rnd(i+131)*W,H+44+105*(1-reveal)+14*Math.sin(t*5+i));
        g.rotate(.27*Math.sin(i*2.15+3.7*t));
        g.scale(s*(i%2 ? 1:-1),s);
        g.globalAlpha=.84;
        g.drawImage(hand,-191,-635);
        g.restore();
      }
      g.restore();
      return reveal;
    }
    if (t<35.76 || (t>=40.51 && t<43.37) || t>=48.54) return 0;
    g.save();
    g.fillStyle='#040003';
    g.fillRect(0,0,W,H);
    g.fillStyle='#b3001c';
    for(let i=0;i<630;i++) {
      g.globalAlpha=.3+.24*Math.sin(t*3+i);
      g.fillRect(rnd(i)*W,(rnd(i+73)*H+920-t*14)%H,1+i%3,1+i%3);
    }
    g.globalAlpha=1;
    let mix=1;
    if(t<40.51){
      mix = gate(t,35.76,35.86,40.25,40.51);
      if (t>=36.39 && t<36.69) hands(g,t,kick);
      else {
        const white=gate(t,37.36,37.405,37.47,37.57);
        const opacity=Math.max(gate(t,35.76,35.83,36.74,36.83),
          .39*gate(t,36.83,36.99,37.21,37.27),white,gate(t,37.76,37.87,38.54,38.64));
        if(opacity>0) crowd(g,t,opacity,white*(reduced ? .24 : .93),kick);
      }
      const comments = Math.max(gate(t,38.55,38.67,39.13,39.54),.75*gate(t,40.26,40.34,40.39,40.5));
      if(comments>0) signs(g,t,false,comments,kick);
      if(t<39.56) views(g,t);
    } else if(t<44.79) {
      mix = .74*ramp(t,43.37,43.46)+.26*ramp(t,43.86,43.99);
      signs(g,t,true,1,kick);
      if(t>43.88) errors(g,t,treble);
    } else if(t<45.97){
      masks(g,t,kick,reduced);
    } else if(t<46.39) {
      const white=gate(t,46.135,46.2,46.26,46.346);
      crowd(g,t,1,white*(reduced ? .22 : .91),kick);
    } else if(t<46.58){
      hands(g,t,kick);
    } else {
      echoes(g,t,reduced);
      mix=1-ramp(t,48.46,48.54);
    }
    g.restore();
    return mix;
  };
})();
