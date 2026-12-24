/* Small rehearsal-room props. Each painted prop is cached once at high resolution. */
(() => {
  'use strict';
  const cache = new Map();
  function sprite(ctx, id, x, y, scale, angle, mirror, width, height, draw) {
    if (!(scale > 0)) return;
    let sheet = cache.get(id);
    if (!sheet) {
      sheet = document.createElement('canvas');
      sheet.width = width * 2;
      sheet.height = height * 2;
      const brush = sheet.getContext('2d');
      brush.setTransform(2, 0, 0, 2, width, height);
      brush.lineCap = brush.lineJoin = 'round';
      draw(brush);
      cache.set(id, sheet);
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(mirror ? -scale : scale, scale);
    ctx.drawImage(sheet, -width/2, -height/2, width, height);
    ctx.restore();
  }
  function stops(gradient, colors) {
    colors.forEach((c, i) => gradient.addColorStop(i / (colors.length - 1), c));
    return gradient;
  }
  function linear(c, x, y, a, b, ...colors) {
    return stops(c.createLinearGradient(x, y, a, b), colors);
  }
  function radial(c, x, y, r, ...colors) {
    return stops(c.createRadialGradient(x, y, 0, x, y, r), colors);
  }
  function shape(c, d, color, line, w) {
    const path = typeof d === 'string' ? new Path2D(d) : d;
    if (color) { c.fillStyle = color; c.fill(path); }
    if (line) { c.strokeStyle = line; c.lineWidth = w; c.stroke(path); }
    return path;
  }
  function oval(c, x, y, rx, ry, fill, stroke, w, angle = 0) {
    const p = new Path2D();
    p.ellipse(x, y, rx, ry, angle, 0, 2 * Math.PI);
    return shape(c, p, fill, stroke, w);
  }
  function box(c, x, y, w, h, r, fill, stroke, lw) {
    const p = new Path2D();
    p.roundRect(x, y, w, h, r);
    return shape(c, p, fill, stroke, lw);
  }
  function shine(c, x, y, rx, ry, angle, opacity = 1) {
    c.save();
    c.translate(x,y);
    c.rotate(angle);
    c.scale(rx,ry);
    c.globalAlpha = opacity;
    oval(c, 0, 0, 1, 1, radial(c,0,0,1,'#ffffffff','#ffffffce','#ffffff52','#ffffff00'));
    c.restore();
  }
  const shades = {
    red:  ['#fff4df','#ff9484','#ff314a','#ea0528','#a00227','#520222','#ff506b'],
    blue: ['#f0ffff','#73f1ff','#0dbbff','#0878fa','#073cc5','#011e74','#367afd'],
    black:['#fff4f1','#babecb','#484254','#1b1824','#100f18','#05040a','#634053']
  };

  function receiver(c, color, ring) {
    const [spec,light,hi,mid,lo,dark,rim] = shades[color];
    const handle = 'M 28 -172 C -116 -168 -116 168 28 172 L 26 103 C -45 95 -45 -95 26 -103 Z';
    shape(c,handle,radial(c,107,0,198,dark,dark,lo,mid,hi,light),dark,3);
    c.save();
    c.clip(new Path2D(handle));
    shape(c,handle,linear(c,0,-157,0,157,dark+'60','#ffffff00',dark+'25',dark+'ae'));
    shape(c,'M 20 -142 C -102 -110 -75 113 0 141',null,
       linear(c,0,-139,0,140,spec+'00',spec+'c4',spec+'00',rim+'25'),7);
    shape(c,'M -33 -118 C -89 -41 -80 74 -28 131',null,
       linear(c,0,-114,0,130,light,spec+'7a',light+'28',rim),2.5);
    shape(c,'M 21 -116 C -51 -106 -51 97 22 118',null,
       linear(c,0,-120,0,130,light+'00',light+'53',light+'d5',light+'00'),5);
    c.restore();
    for (const sign of [-1,1]) {
      c.save();
      c.translate(22,119*sign);
      c.rotate(sign * -0.365);
      const top = sign < 0;
      oval(c,-13,0,61,75,radial(c,-34,-49,134,light,hi,mid,lo,dark),dark+'9c',2);
      oval(c,-10,-2,60,72,linear(c,-48,-65,33,75,spec+'90',spec+'00',lo+'00',dark+'97'));
      oval(c,14,0,47,77,linear(c,12,-76,12,77,light,hi,mid,lo,dark),dark+'9c',2);
      oval(c,17,0,44,75,linear(c,2,-75,23,75,spec,hi,mid,light+'99',mid,lo));
      oval(c,20,0,41,71,linear(c,16,-71,16,70,light,hi,mid,lo,rim));
      oval(c,29,1,31,64,linear(c,8,-57,53,46,light,hi,mid,lo),light+'ca',2.3);
      oval(c,30,1,23,49,radial(c,33,15,54,mid,lo,dark),dark+'92',1.4);
      oval(c,31,5,20,42,linear(c,16,31,36,-40,hi,mid,lo));
      for (let i=0;i<7;i++) {
        const a=(i-1)*Math.PI/3, r=i ? 1 : 0;
        const px=31+12*r*Math.cos(a), py=4+26*r*Math.sin(a);
        oval(c,px,py+1,3.6,6.3,light+'96');
        oval(c,px,py,3.4,6.0,dark);
      }
      shine(c,-30,-48,25,10,-.47,top ? .93 : .70);
      shine(c,-34,-47,12,5,-.47,.95);
      shine(c,-52,-25,4,6,.14,.7);
      shine(c,11,24,4,15,-.01,.86);
      shape(c,'M -52 47 Q -25 79 5 63',null,light+'4a',3.4);
      c.restore();
    }
    if (ring) {
      const bolt='M -80 -80 L -7 -124 L -23 -78 L 23 -84 L -49 -19 L -37 -60 L -80 -51 Z';
      shape(c,bolt,'#df5e04','#99592599',4);
      c.translate(-2,-4);
      shape(c,bolt,linear(c,-63,-103,3,-35,'#fffbe3','#ffdd61','#ff9100'),'#fff99d',3);
      shape(c,'M -71 -80 L -15 -116 L -62 -78 Z','#fff');
    }
  }
  function handset(c, x, y, h, angle=0, color='blue', ring=false) {
    const paint = color === 'red' ? 'red' : 'blue';
    sprite(c, paint+(ring?'ring':''), x, y, h/400, angle, false, 204, 414,
      g=>receiver(g,paint,ring));
  }

  function guitar(c) {
    c.save();
    c.translate(-4,-7);
    c.scale(.885,.885);
    c.rotate(-.54);
    const body='M -27 -16 C -50 -20 -40 -52 -59 -47 C -75 -43 -75 -26 -91 -24 C -138 -21 -134 49 -93 51 C -72 53 -72 37 -57 38 C -37 43 -27 33 -25 20 Q -10 14 -27 -16 Z';
    shape(c,body,linear(c,-77,-46,-73,47,'#ff979c','#ff2040','#da0929','#740425'),'#450720',9);
    shape(c,body,radial(c,-110,-22,97,'#ff7e9f','#ff1237','#b00725'),'#ed1531',3);
    shape(c,'M -26 -11 L 85 -11 L 115 -20 Q 127 -18 124 -5 L 116 10 L 80 12 L -26 11 Z',
      linear(c,-20,-14,-20,12,'#663739','#260e1a','#130c1d'),'#230818',7);
    shape(c,'M -61 -34 C -66 -12 -101 -25 -97 -2 Q -103 7 -92 14 C -82 25 -63 15 -51 25 Q -44 32 -32 17 L -24 9 L -22 -9 L -48 -14 Q -58 -18 -61 -34 Z',
      linear(c,-63,-28,-76,28,'#fff','#fffdf2','#cebabc'),'#ffe7df',2);
    box(c,-48,-10,129,20,2,linear(c,-11,-10,-11,11,'#754451','#2e0c18','#220c16'));
    for (let i=0;i<10;i++) {
      const x=-42+8.5*i+.51*i*i;
      shape(c,'M'+x+' -10v20',null,'#ffddaf80',1.8);
    }
    for (let i=0;i<3;i++) {
      box(c,-85+14*i,-11,6.5,22,2,'#35273a');
      oval(c,89+11*i,-15-3*i,4,4,'#ffe1a7','#4c2932',1.5);
      oval(c,88+11*i,13,4,4,'#ffe1a7','#4c2932',1.5);
    }
    for(let i=-1;i<=1;i++) shape(c,'M-85 '+i*5+' L 102 '+i*5,null,'#ffedceac',1.6);
    oval(c,-68,26,4.3,4.3,'#fff7b3');
    shine(c,-110,-10,14,5,-.8);
    c.restore();
  }
  function drum(c) {
    c.save();
    c.translate(0,7);
    c.scale(.94,.94);
    shape(c,'M-68 -9 L-68 40 C-60 99 60 99 68 40 L68 -9 Z',
      linear(c,-68,0,68,0,'#751333','#ff0841','#d90046','#830636'),'#3b0c36',9);
    oval(c,0,40,67,39,null,'#fff1f2',6);
    for (let i=-2;i<=2;i++) {
      const x=i*31, y=32*Math.sqrt(1-x*x/(69*69))-8;
      box(c,x-3,y,6,46,3,'#fff3f2');
      box(c,x-6,y+15,12,20,3,linear(c,x-6,0,x+6,0,'#b196b5','#fff6f8','#c0a2b5'));
    }
    oval(c,0,-8,68,49,linear(c,0,-56,0,37,'#b080ad','#fff6ff','#fff'),'#481745',6);
    oval(c,0,-10,68,46,null,'#fff4fa',7);
    oval(c,0,-9,60,38,linear(c,0,-47,0,28,'#cdbed9','#fff','#fff3ee'),'#a885ae',3);
    for(const d of [-1,1]) {
      c.save();
      c.scale(d,1);
      shape(c,'M 9 4 L -66 -85',null,'#872438',11);
      shape(c,'M 9 4 L -66 -85',null,linear(c,-70,-85,9,3,'#ffae3d','#ffd280','#de733c'),6.5);
      oval(c,10,5,5,7,'#ffcf80','#783137',2,-.73);
      c.restore();
    }
    c.restore();
  }
  function thought(c,item) {
    const outline='M 85 91 Q 111 139 112 144 Q 117 154 104 151 Q 55 136 17 112 C -77 119 -146 69 -146 0 C -146 -65 -77 -112 0 -112 C 78 -112 146 -64 146 0 Q 146 58 85 91 Z';
    c.save();
    c.translate(0,6);
    shape(c,outline,'#391027b7','#3b132592',8);
    c.restore();
    const inside=shape(c,outline,linear(c,-130,30,132,-40,'#ff317085','#8d64afad','#5b3a8ebd','#ff87aea6'),
      linear(c,-117,-63,110,74,'#ff9f99','#ff577d','#ffb2da','#fff9f9'),9);
    c.save(); c.clip(inside);
    shape(c,outline,null,linear(c,0,-105,0,96,'#ffccd7ca','#ffffff24','#ff86b478'),20);
    shape(c,'M -131 20 C -135 -100 -8 -127 73 -85 Q -29 -81 -131 20','#fff2fd24');
    shine(c,-78,-85,51,6,-.41,.85);
    shine(c,127,21,8,36,.34,.78);
    c.restore();
    if (item==='drum') drum(c); else guitar(c);
  }
  function bubble(c, x, y, w, item='guitar', flip=false) {
    sprite(c, item, x, y, w/300, 0, flip, 324, 338, g=>thought(g,item));
  }

  function rotary(c) {
    // Bakelite instrument, separate metal dial and ebonite finger stop.
    oval(c,0,141,239,24,radial(c,0,139,238,'#020008b0','#15020b8f','#06030a00'));
    for(const x of [-148,108]) box(c,x,127,40,27,9,'#0b0710');
    const base='M-190 126 L-190 95 Q-190 79 -182 62 L-132 -40 Q-124 -65 -108 -66 L108 -66 Q124 -65 132 -40 L182 62 Q190 79 190 95 L190 126 Q184 146 158 146 H-158 Q-184 146 -190 126 Z';
    shape(c,base,linear(c,-190,66,183,35,'#05040c','#332d3c','#0e0a13','#241a23','#06040c','#402439','#0e0810'),'#16070e',4);
    const top='M -180 74 L -120 -46 Q -115 -56 -104 -58 H104 Q115 -56 120 -46 L180 74 Q185 91 154 93 L-154 93 Q-185 91 -180 74 Z';
    shape(c,top,linear(c,0,-65,0,95,'#080710','#302333','#1c1728','#0f0d19','#38323e','#0b0c11'));
    shape(c,top,linear(c,-173,64,171,52,'#fff3ff28','#89778b00','#ffffff22','#5a1f3e19','#ff505040'));
    shape(c,'M -188 100 H 188 M-179 136 H174',null,linear(c,-190,0,192,0,'#bbacb7','#412436','#1e1824','#501e2a','#bd8c93'),3);
    shape(c,'M-178 70 L-122 -42 M178 70 L122 -42',null,
      linear(c,0,-47,0,67,'#f8dcdf00','#d9eafa9c','#ffdcf244'),4);
    shine(c,-154,88,34,5,.07);
    shine(c,147,87,26,4,-.08,.68);
    box(c,-126,-104,252,70,15,linear(c,-127,0,128,0,'#716170','#0d0d16','#251827','#050309','#592135'));
    for(const x of [-114,72]){
      box(c,x,-120,42,72,11,linear(c,x,0,x+42,0,'#403346','#11121b','#090612'));
    }
    c.save();
    c.translate(0,18);
    c.scale(1,.694);
    const metal=linear(c,-115,-58,96,81,'#928891','#fff9fa','#b39894','#fffef5','#564952','#fff4f2');
    oval(c,0,8,114,114,'#07070a','#565268',4);
    oval(c,0,0,112,112,metal,'#f2d8bd',2);
    oval(c,0,0,104,104,'#15101d','#8c7187',2);
    oval(c,0,0,91,91,metal,'#d1c5ca',2);
    for(let j=0;j<10;j++){
      const angle = .26-j*.54;
      const x=68*Math.cos(angle), y=68*Math.sin(angle);
      oval(c,x,y,15.6,15.6,'#160d15','#e9d5ce',3);
      oval(c,x+1,y+4,11.8,10.8,'#423440');
    }
    oval(c,0,0,47,47,'#17101e','#584551',3);
    oval(c,0,0,37,37,linear(c,-37,-34,42,28,'#a58373','#fff8e1','#faf4d9'),'#ffddc5',4);
    shape(c,'M -21 -7 H 21 M-21 9 H 21',null,'#915e52',2.5);
    shape(c,'M72 74 Q80 63 69 46 L57 38 Q53 33 60 30 Q100 39 94 58 Z',metal,'#221922',3);
    c.restore();

    // Coil and side exit.
    shape(c,'M -207 -9 C -237 27 -247 75 -205 119 C -198 129 -190 127 -175 123',null,'#110e18',9);
    for (let i=0; i<16; i++) {
      const a = 3.68 - i * .14;
      const x = -164 + Math.cos(a)*61, y=47 + Math.sin(a)*86;
      oval(c,x,y,11,5,null,'#090714',6,a+Math.PI);
      oval(c,x,y-2,11,5,null,'#867489',1.7,a+Math.PI);
    }
    c.save();
    c.translate(0,-66);
    c.rotate(Math.PI/2);
    c.scale(1.05,1.19);
    receiver(c,'black',false);
    c.restore();
  }
  function telephone(c,x,y,w) {
    sprite(c, 'rotary', x, y, w/480, 0, false, 500, 360, rotary);
  }

  window.Props=Object.freeze({handset,bubble,telephone});
})();
