/* The opening constellation. Geometry is sampled from the audio clock, including
   the perspective turns, so scrubbing and a fresh playback give the same frame. */
(() => {
  'use strict';
  const {sin, cos, pow, exp, PI} = Math;
  const sat = x => Math.min(1, Math.max(0, x));
  const mix = (x, y, a) => x + (y - x) * a;
  function ramp(from, to, t) {
    const x = sat((t - from) / (to - from));
    return x * x * (3 - 2 * x);
  }
  let seed = 1277;
  function random() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const array = (n, f) => Array.from({length:n}, (_, i) => f(i));
  const glyphs = [];
  // Each junction is shared between the perimeter, truss and translucent facets.
  function glyph(left, width, points, rim, truss, facets) {
    const center = left + width / 2 - 233;
    glyphs.push({
      center, rim, truss, facets,
      points: points.map(([x, y]) => ({
        x: x - width / 2, y: y - 50, z: random() - .5,
        phase: random() * 2 * PI, lag: random(), intensity: .65 + random() * .6
      }))
    });
  }

  glyph(0,94, [
    [0,100],[18,48],[35,0],[59,0],[76,48],[94,100],[70,100],
    [63,78],[31,78],[24,100],[36,60],[58,60],[47,20]
  ], [[0,1,2,3,4,5,6,7,8,9,0],[10,11,12,10]],
     [[0,8,1,12,4,7,5],[1,10,7,11,8,10,2,12,3,11,4],[2,11],[3,10]],
     [[0,1,8],[0,8,9],[1,8,10],[1,10,12],[1,2,12],[2,12,3],[3,4,12],
      [4,12,11],[4,11,7],[4,5,7],[5,6,7],[7,8,10],[7,10,11]]);
  glyph(124,59, [
    [0,0],[22,0],[22,47],[22,80],[59,80],[59,100],[0,100],[0,47]
  ], [[0,1,2,3,4,5,6,7,0]],
     [[0,2,7,1],[7,3,6,2],[3,5],[6,4]],
     [[0,1,7],[1,7,2],[7,2,3],[7,3,6],[6,3,5],[3,4,5]]);
  glyph(219,22, [
    [0,0],[22,0],[22,48],[22,100],[0,100],[0,48]
  ], [[0,1,2,3,4,5,0]],
     [[0,2,4],[1,5,3],[2,5]],
     [[0,1,2],[0,2,5],[5,2,4],[4,2,3]]);
  glyph(277,94, [
    [0,0],[24,0],[37,42],[47,79],[57,42],[70,0],[94,0],
    [77,44],[59,100],[35,100],[17,44]
  ], [[0,1,2,3,4,5,6,7,8,9,10,0]],
     [[0,2,10,3,7,4,6],[1,10],[5,7],[2,9,3,8,4]],
     [[0,1,2],[0,2,10],[2,10,3],[10,3,9],[9,3,8],[3,7,8],[3,4,7],[4,5,7],[5,6,7]]);
  glyph(406,60, [
    [0,0],[60,0],[60,20],[22,20],[22,40],[56,40],[56,59],[22,59],
    [22,80],[60,80],[60,100],[0,100],[0,80],[0,50],[0,20]
  ], [[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,0]],
     [[0,3,1],[0,2],[14,3,13,4,6],[14,4,7,5],[7,13,8,11,9],[7,12,8,10]],
     [[0,1,3],[3,1,2],[0,3,14],[14,3,13],[13,3,4],[13,4,7],[4,7,5],
      [5,7,6],[13,7,12],[12,7,8],[12,8,11],[8,9,11],[9,10,11]]);

  const dust = array(475, i => ({
    x: (random() - .5) * 2430,
    y: (random() + random() - 1) * (i < 180 ? 355 : 760),
    z: .32 + random() * 1.5,
    scale: i < 22 ? 22 + random() * 50 : 1 + pow(random(), 3) * 5,
    angle: random() * 2 * PI, freq: .15 + random()
  }));

  const lattice = array(6, row => {
    const count = 7 + row % 3;
    return array(count, i => ({
      x: ((i + random() * .66) / count - .5) * 2250,
      z: 1 + .6 * random(), phase: random() * PI * 2,
      y: (random() - .5) * 550, lag: random(), speed: .45 + .8 * random()
    }));
  });
  const streaks = array(4, n => array(8, i => ({
    x: (i - 3.5 + random() * .5) * 425, y: (random() - .5) * 540,
    speed: .7 + random(), phase: random() * 2 * PI
  })));

  function texture(stops) {
    const img = document.createElement('canvas');
    img.width = img.height = 256;
    const c = img.getContext('2d');
    const gradient = c.createRadialGradient(128,128,0,128,128,128);
    for (const [location,col] of stops) gradient.addColorStop(location, col);
    c.fillStyle = gradient;
    c.fillRect(0,0,256,256);
    return img;
  }
  const haze = texture([[0,'#eb072b'],[.26,'#cd031caa'],[.63,'#a1001644'],[1,'#88041b00']]);
  const star = texture([[0,'#ffffff'],[.07,'#ffefe5'],[.11,'#ff8a80e5'],[.17,'#ff2d4888'],
                        [.29,'#ff002647'],[.55,'#ff002017'],[1,'#ee001d00']]);
  const spark = texture([[0,'#fffbe9'],[.17,'#ffc9bc'],[.27,'#ff445eb0'],[.54,'#f8083850'],[1,'#c2062300']]);

  function light(ctx, sprite, x, y, width, height, alpha) {
    ctx.globalAlpha = sat(alpha);
    ctx.drawImage(sprite, x - width*.5, y - height*.5, width, height);
  }
  function pen(ctx, color, width, alpha) {
    ctx.lineWidth = width;
    ctx.globalAlpha = sat(alpha);
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  function segment(ctx, a, b, fraction=1) {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(mix(a.x, b.x, fraction), mix(a.y, b.y, fraction));
  }
  function trace(ctx, points, paths) {
    ctx.beginPath();
    for (const indexes of paths) {
      const first = points[indexes[0]];
      ctx.moveTo(first.x, first.y);
      for (let i=1; i<indexes.length; i++) {
        const target = points[indexes[i]];
        ctx.lineTo(target.x,target.y);
      }
    }
  }

  function cosmos(ctx,t,ink,assembled,pulse) {
    light(ctx, haze, 0, 0, 2520, 1120, ink * (.078 + .03*pulse));
    light(ctx, haze, 0, 0, 2340, 430, assembled * .06);
    for (const p of dust) {
      const x = p.x + p.z * (43 * sin(.58*t + p.angle) + 26 * sin(.27*t));
      const y = p.y + p.z * 44 * cos(t*.37 + p.angle);
      const lightness = ink * (.62 + .38*cos(t*p.freq*2.5+p.angle)) *
        (1 - assembled * .72 * (1-ramp(180,300,Math.abs(y))) * (1-ramp(690,860,Math.abs(x))));
      const d = p.scale * p.z;
      if (p.scale>20) {
        light(ctx, haze, x,y,d,d,lightness * .09);
      } else if (d<2.5) {
        ctx.globalAlpha = lightness * .68;
        ctx.fillStyle = '#ff6070';
        ctx.fillRect(x,y,d,d);
      } else {
        light(ctx, spark, x,y,d*2.9,d*2.9,lightness);
      }
    }
  }

  // The first four moving line strips sweep past the lens before the wider net forms.
  function sweep(ctx,t,b,level) {
    for (let j=0; j<streaks.length; j++) {
      const strip=streaks[j];
      const points=strip.map(p => {
        const x = p.x + 207 * sin(.87*t + p.phase) + (j%2 ? -1 : 1) * (t-5)*142;
        const y = p.y*.76 + 102 * cos(t*p.speed+p.phase);
        return {x,y};
      });
      for(let i=1; i<points.length; i++){
        const a=points[i-1], c=points[i];
        const progress = ramp(2.56,3.47,t-.16*j-.09*Math.abs(i-4));
        const intensity = level * (.19 + .81*pow(.5+.5*sin(t*2.2+j*5+i*1.4),2));
        if(!progress) continue;
        segment(ctx, a, c, progress);
        pen(ctx,'#ff0622',9,intensity*.24);
        pen(ctx,'#ff2741',3.7,intensity);
        pen(ctx,'#ffd1af',1.5,intensity*.9);
        const x=mix(a.x,c.x,progress), y=mix(a.y,c.y,progress);
        light(ctx,star,x,y,70,70,intensity);
        if (progress<1) light(ctx,spark,x,y,125,5,level);
        // A light runs the length of each wire every bar.
        const phase = ((b + j) % 4) * .25;
        const distance = (j%2 ? phase : 1-phase) * (points.length-1) - i+1;
        if (distance >= 0 && distance <= progress) {
          const headX = mix(a.x,c.x,distance), headY = mix(a.y,c.y,distance);
          light(ctx,star,headX,headY,110,110,level);
          light(ctx,spark,headX,headY,210,5,level);
        }
      }
    }
  }

  function network(ctx,t,energy,assembled,beat) {
    const spread = .56 + .54*ramp(5.4,9.8,t);
    const stretch = 1 - .44*ramp(7.2,10,t) + .22*assembled;
    const layers = lattice.map((row,j) => row.map(p => {
      const a = p.phase + t * p.speed * (1.15 - .1*j);
      const x = spread*p.x + 112*sin(a)*p.z + 175*cos(.54*t+j);
      const y = stretch * p.y + 84*cos(.93*a) + 50*sin(j+1.44*t);
      return { x,y, lag:p.lag, luma: (.45 + .55 * (.5+.5*cos(a*1.6))) *
        (1 - assembled*.76*(1-ramp(600,855,Math.abs(x)))) };
    }));
    for (let j=0; j<layers.length; j++) {
      const points=layers[j];
      for(let i=0;i<points.length;i++){
        const a=points[i];
        const growth=ramp(5.19,5.79,t-a.lag*.7);
        const level=energy*growth*a.luma;
        const to = [points[i+1]];
        if (j>0 && (i%2===0 || j%2)) to.push(layers[j-1][i]);
        for(const c of to) {
          if(!c) continue;
          segment(ctx, a,c,growth);
          pen(ctx,'#ff041b',5.8,level*.18);
          pen(ctx,'#ff2140',1.9,level);
          pen(ctx,'#ffc7a9',.85,level*(.35+a.lag*.59));
        }
        const size=34+a.lag*24+8*beat;
        light(ctx,spark,a.x,a.y,size,size,level*.92);
      }
    }
  }

  function title(ctx,t,pulse,cover) {
    const settle = ramp(10.6,15.5,t);
    const scale = (cover ? 3.01 : 2.87 + .30*settle) * (1 + .005*pulse + .007*sin(t*1.15));
    const yaw = .11*(1-settle)*sin(t*2) + .024*sin(t*.62);
    for(let i=0; i<glyphs.length;i++){
      const letter=glyphs[i];
      const age=t-8.35-.32*i;
      if(age < 0) continue;
      const grow=ramp(0,1.22,age);
      const turn=ramp(10.2,15.56,t-.15*sin(i*4));
      const angle=(1-turn)*(-1.35 + .57*sin(t*2.3+i*4.1)*(1-turn)) + yaw;
      const cx=letter.center * (.94 + .06*turn);
      const cy=(1-turn)*18*sin(t*2.3+i*4.7);
      const points=letter.points.map(p=>{
        const flutter = 1-ramp(.5,4.56,age);
        const x = p.x + flutter*54*sin(t*1.8 + p.phase);
        const y = p.y + flutter*67*cos(t*1.62 + p.phase);
        const z = p.z*(1-turn)*35;
        const depth = -x*sin(angle) + z*cos(angle) - yaw*cx;
        const factor = scale*1150/(1150-depth);
        return {
          x: factor*(cx + x*cos(angle) + z*sin(angle)),
          y: factor*(cy + y*1.14 - depth*.054),
          alpha:ramp(p.lag*.88,.44+p.lag*.88,age)
        };
      });
      const ignited=ramp(.82,3.2,age);
      const shade=ignited*(.63+.37*turn);
      const blaze=.88+.12*cos(i*1.6+t*2) + pulse*.2;
      if (ignited>0) {
        // A restrained ruby reflection travels through the triangular panes.
        ctx.fillStyle = '#ff092c';
        for (let f=0;f<letter.facets.length;f++) {
          const tri=letter.facets[f];
          const glint = pow(.5+.5*cos(t*2.9 - i*1.32 - f*1.7),5);
          ctx.globalAlpha = shade*(.057 + .151*glint + pulse*.023);
          trace(ctx,points,[tri]);
          ctx.fill();
        }

        trace(ctx,points,letter.truss);
        pen(ctx,'#fb0014',5.4,shade*.28);
        pen(ctx,'#ff2837',1.95,shade*blaze);
        pen(ctx,'#ffd3a8',.9,shade*.77);
        trace(ctx,points,letter.rim);
        pen(ctx,'#ff071d',27,shade*.055);
        pen(ctx,'#ff001b',11,shade*.23);
        pen(ctx,'#ff2435',4.4,shade);
        pen(ctx,'#ffe5cc',1.8,shade*(.76+.13*pulse));
      }
      for (let j=0;j<points.length;j++){
        const p=points[j],g=letter.points[j];
        if (!p.alpha) continue;
        const flicker=.5+.5*sin(t*3.2+g.phase);
        const swell=pow(flicker,6);
        const strength=p.alpha*(.76+.24*flicker);
        const d = (86 + swell*50 + pulse*15 + 57*(1-grow)) * g.intensity;
        light(ctx,star,p.x,p.y,d,d,strength);
        light(ctx,star,p.x,p.y,d*.45,d*.45,p.alpha*.87);
        light(ctx,spark,p.x,p.y,d*(1.22+1.8*swell),4.5,strength*(.32+.6*swell));
        if(swell>.1) light(ctx,spark,p.x,p.y,3.8,d*1.1,strength*swell*.72);
      }
    }
  }

  window.drawIntro = function drawIntro(ctx,t,b,cover=false) {
    const time = cover ? 16 + t*.48 : t;
    const pulse = cover ? .32+.3*sin(t*2.1) : exp(-5.2*(b%1));
    const ink = .21 + .79*ramp(1.6,4.6,time);
    const assembled = ramp(9,15,time);
    ctx.save();
    ctx.translate(960,cover?480:540);
    ctx.globalCompositeOperation='lighter';
    ctx.lineJoin=ctx.lineCap='round';
    cosmos(ctx,time,ink,assembled,pulse);
    if(time < 4.24) {
      const warmup = (.35 + .65*ramp(0,3.36,time)) * (1-ramp(3.38,4.24,time));
      const radius = 48 + 240*warmup;
      light(ctx,star,0,0,radius,radius,warmup);
      light(ctx,spark,0,0,18+920*warmup*warmup,6,warmup);
    }
    if (time>2.42 && time<8.84) sweep(ctx,time,b,ramp(2.42,3.4,time)*(1-ramp(5.64,8.84,time)));
    if (time>5.2) network(ctx,time,.95-.28*assembled+.12*pulse,assembled,pulse);
    if (time>8.35) title(ctx,time,pulse,cover);
    ctx.restore();
  };
})();
