// 盛夏光年 · 手绘题字。坐标为 1200 × 400，笔画控制点为 [x, y, 笔锋宽度]。
(() => {
  'use strict';
  const canvas = document.getElementById('lettering');
  const pen = canvas.getContext('2d');
  const letters = [
    {
      // 盛
      x: 17, y: 54,
      strokes: [
        [[57,96,1],[79,101,17],[105,97,25],[172,77,13],[218,64,21],[243,62,12],[264,59,0]],
        [[83,90,1],[96,105,23],[89,135,21],[71,171,18],[44,201,10],[10,225,0]],
        [[79,140,1],[94,142,13],[120,130,16],[138,128,20],[133,150,23],[116,179,19],[108,181,12],[93,166,0]],
        [[207,89,0],[210,103,21],[199,124,21],[174,151,15],[145,177,9],[113,196,0]],
        [[130,6,0],[158,31,29],[165,55,22],[175,105,17],[191,140,19],[220,170,24],[249,185,21],[254,165,10],[252,125,0]],
        [[199,10,0],[220,19,14],[232,31,23],[230,45,0]],
        [[68,201,1],[86,218,18],[89,245,19],[88,277,5]],
        [[78,221,1],[102,217,14],[180,197,14],[207,191,21],[214,198,19],[204,218,24],[182,258,3]],
        [[122,213,0],[128,218,16],[126,247,18],[120,266,4]],
        [[164,200,1],[167,218,18],[161,241,17],[151,257,4]],
        [[-8,282,0],[20,291,22],[42,287,28],[103,268,17],[178,249,15],[220,240,24],[243,238,15],[273,241,0]]
      ]
    },
    {
      // 夏
      x: 288, y: 49,
      strokes: [
        [[10,72,0],[43,68,18],[76,63,25],[167,34,13],[229,14,27],[263,10,16],[309,9,0]],
        [[141,43,0],[150,49,20],[138,65,19],[107,90,1]],
        [[75,68,1],[91,91,23],[82,139,17],[76,166,25],[68,187,1]],
        [[81,94,1],[110,88,14],[159,72,15],[197,63,22],[216,67,25],[206,93,24],[187,148,24],[172,163,0]],
        [[85,116,1],[116,110,15],[148,98,14],[176,97,0]],
        [[79,143,1],[100,139,14],[137,126,14],[164,122,0]],
        [[70,173,1],[106,163,17],[157,147,16],[197,143,3]],
        [[109,162,1],[113,175,16],[96,196,25],[65,226,18],[18,258,9],[-18,274,0]],
        [[90,202,0],[115,199,15],[157,182,17],[184,178,19],[176,198,25],[140,232,26],[72,275,17],[7,303,7],[-71,324,0]],
        [[60,207,0],[97,211,9],[147,228,20],[190,240,29],[219,242,27],[248,243,6],[271,246,0]]
      ]
    },
    {
      // 光
      x: 555, y: 35,
      strokes: [
        [[120,-4,1],[150,16,25],[156,29,35],[141,87,23],[127,144,6]],
        [[36,71,0],[64,85,17],[79,101,28],[85,121,1]],
        [[233,21,0],[239,43,33],[219,63,26],[185,88,13],[151,107,0]],
        [[-8,156,0],[26,163,24],[60,154,22],[144,128,17],[217,107,20],[245,104,31],[292,107,0]],
        [[96,145,0],[105,163,29],[92,202,29],[64,240,23],[20,281,17],[-41,316,5],[-99,342,0]],
        [[161,129,0],[170,144,20],[164,165,30],[145,216,19],[148,243,21],[176,258,27],[228,253,28],[259,242,33],[263,222,15],[263,170,0]]
      ]
    },
    {
      // 年
      x: 868, y: 16,
      strokes: [
        [[91,0,0],[109,24,23],[104,42,33],[75,78,25],[40,113,12],[-11,148,0]],
        [[76,84,0],[113,80,21],[180,59,15],[228,45,26],[258,43,18],[290,44,0]],
        [[47,142,0],[73,146,21],[138,126,16],[210,104,21],[241,106,14],[256,110,0]],
        [[61,134,1],[74,153,23],[69,185,25],[67,218,6]],
        [[-27,230,0],[4,232,26],[42,221,25],[133,197,17],[217,176,18],[264,167,27],[291,165,22],[324,168,0]],
        [[150,60,1],[171,76,24],[166,115,31],[148,193,21],[132,271,28],[120,317,19],[103,354,4],[93,374,0]]
      ]
    }
  ];
  let seed = 5525;
  const random = () => (seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296;

  function brush(knots) {
    const samples = [];
    let length = 0;
    for (let i = 1; i < knots.length; ++i) {
      const a = knots[Math.max(0,i-2)], b = knots[i-1], c = knots[i], d = knots[Math.min(knots.length-1,i+1)];
      const steps = Math.ceil(Math.hypot(b[0]-c[0], b[1]-c[1]) / 1.7);
      for (let j = 0; j < steps; ++j) {
        const t = j / steps, v = 1 - t;
        const [x,y,width] = b.map((n,k) => n*v*v*(1+2*t) + c[k]*t*t*(1+2*v) +
          .39*t*v*((c[k]-a[k])*v - (d[k]-n)*t));
        if (samples.length) {
          const last = samples[samples.length-1];
          length += Math.hypot(x-last.x,y-last.y);
        }
        samples.push({x, y, radius: Math.max(.12,width*.52), length});
      }
    }
    samples.forEach((p,i) => {
      const a = samples[Math.max(0,i-2)], b = samples[Math.min(samples.length-1,i+2)];
      const d = Math.hypot(b.x-a.x,b.y-a.y) || 1;
      p.nx = (a.y-b.y)/d;
      p.ny = (b.x-a.x)/d;
      p.u = p.length/length;
    });

    pen.globalAlpha = .98;
    pen.beginPath();
    for (const side of [1,-1]) {
      for (let i = 0; i < samples.length; ++i) {
        const p = samples[side === 1 ? i : samples.length - 1 - i];
        const coverage = .82 * (1 - p.u**3) + .04 * Math.sin(p.length*.36) + .06*random();
        const off = side*coverage*p.radius;
        pen.lineTo(p.x + p.nx*off,p.y + p.ny*off);
      }
    }
    pen.fill();
    // Let a few hairs lag behind the moving brush, outside the solid core.
    if (length > 68) {
      for (let i = 0; i < 11; ++i) {
        const s = (random()<.5 ? -1:1)*(1.09 + random()*.4);
        const start = i<5 ? .47+random()*.3 : random()*.17;
        const end = i<5 ? .84+random()*.16 : .4+random()*.29;
        pen.globalAlpha = .4+random()*.53;
        pen.lineWidth = .32+random()*.68;
        const jitter = random()*12;
        pen.beginPath();
        for (const p of samples) {
          if (p.u < start || p.u > end) continue;
          const dist = s*(p.radius + 1.35*Math.sin(jitter+p.length*.05));
          const x = p.x + p.nx*dist, y = p.y + p.ny*dist;
          if (random() < .07) pen.moveTo(x,y);
          else pen.lineTo(x,y);
        }
        pen.stroke();
      }
    }
    // Several small clumps of ink travel together, then separate at the tip.
    for (let i = 0; i < 61; ++i) {
      const offset = i/60*2.30-1.15, edge = Math.abs(offset)**3;
      const drift = (random()-.5)*.3, phase = random()*6.28;
      const start = random()*.055*edge, end = 1 - random()*.16*edge;
      pen.lineWidth = .47 + random()*(1.35-.65*edge);
      pen.globalAlpha = (.72+random()*.28)*(1-edge*.35);
      pen.beginPath();
      for (const p of samples) {
        if (p.u < start || p.u > end) continue;
        const s = offset + drift*p.u + .045*Math.cos(phase+p.length*.068);
        const off = s*p.radius + (random()-.5)*(.37+.15*edge);
        const x = p.x+p.nx*off, y = p.y+p.ny*off;
        if (random() < edge*.12 + edge*.25*p.u*p.u) pen.moveTo(x,y);
        else pen.lineTo(x,y);
      }
      pen.stroke();
    }
  }
  pen.save();
  pen.scale(canvas.width/1200, canvas.height/400);
  pen.lineJoin = 'round';
  pen.fillStyle = pen.strokeStyle = '#fffbeb';
  for (const letter of letters) {
    pen.save();
    pen.translate(letter.x,letter.y);
    letter.strokes.forEach(brush);
    pen.restore();
  }

  // Fine droplets around the sweeping strokes.
  for (const [x,y,dx,dy] of [[36,312,66,-35],[246,380,86,-36],[607,53,-70,6],[431,344,83,-34],
    [792,124,48,-8],[990,331,-20,39],[1149,157,-57,13],[970,58,-39,38],[179,99,-12,-38]]) {
    for (let i=0; i<22; ++i) {
      const u = random(), r=(.24 + 2.6*random()**6)*(1-u*.5);
      pen.globalAlpha=.42 + random()*.56;
      pen.beginPath();
      pen.ellipse(x+u*dx+18*(random()-.5),y+u*dy+29*(random()-.5),r*1.22,r*.78,Math.atan2(dy,dx),0,Math.PI*2);
      pen.fill();
    }
  }
  pen.restore();
})();
