// 入阵曲 · 手写题字。每组 [x1, y1, x2, y2] 标出一笔两侧的轮廓。
(() => {
  'use strict';
  const canvas = document.getElementById('lettering');
  const ink = canvas.getContext('2d');
  let seed = 458;
  const rand = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;

  function stroke(...edges) {
    // Interpolate the two sides together so the bristles fan out at each turn.
    const trail = [edges[0]];
    for (let i=1; i<edges.length; i++) {
      const a=edges[i-2] || edges[0], b=edges[i-1], c=edges[i], d=edges[i+1] || c;
      const count = Math.ceil(Math.max(Math.hypot(b[0]-c[0], b[1]-c[1]), Math.hypot(b[2]-c[2], b[3]-c[3])));
      for (let j=1; j<=count; j++) {
        const t = j / count, s = 1-t;
        trail.push(b.map((p,k) => p*s*s*(1+2*t) + c[k]*t*t*(1+2*s)
          + .36*t*s*((c[k]-a[k])*s - (d[k]-p)*t)));
      }
    }
    const last = trail.length-1;
    const bend = .5 * rand(), lean = .05 * (rand()-.5);
    const splitSide = rand()<.5 ? -1 : 1;
    const groove = (.19+.21*rand())*splitSide;
    const grain = .57+.67*rand();
    function ribbon(offset, width, start, end, dry) {
      const phase = rand()*7, rate=.018+rand()*.03;
      const lift = (rand()-.5)*dry*.06;
      ink.beginPath();
      for (const sign of [1,-1]) {
        const step = sign*2;
        for (let i = sign>0 ? start : end; i>=start && i<=end; i+=step) {
          const [a,b,c,d] = trail[i], t = i/last;
          const pressure = .79 + .076*Math.cos(bend*10+9*t) + .027*Math.sin(i*.06);
          const x = offset + .016*Math.sin(i*.035+bend*27) + t*(lift+lean);
          const flick = .013*Math.sin(phase+i*rate) + .024*(rand()-.5);
          const spread = .5 + x*pressure + flick + sign*width*(.72-.28*t + rand()*.54);
          const roughness = .29+(1+t*.25)*dry;
          ink.lineTo(a+spread*(c-a)+(rand()-.5)*roughness, b+spread*(d-b)+(rand()-.5)*roughness);
        }
      }
      ink.fill();
    }
    // The bundle parts unevenly as it drags, leaving the paper visible.
    for (let i=0; i<28; i++) {
      const u = (i+.5)/28-.5;
      const edge = (Math.abs(u)*2)**4;
      const dry = grain * Math.max(edge, Math.max(0,1-6*Math.abs(groove-u)));
      ink.globalAlpha=.99-.29*dry*rand();
      ribbon(u, .038-.027*dry, Math.floor(last*rand()*.12*edge), last-Math.floor(last*rand()*.18*edge), dry);
    }
    for (let i=0; i<24; i++) {
      const u = (.47 + rand()**2*.193)*(i%2 ? 1 : -1);
      const start = Math.floor(last*rand()**2*.52);
      const end = last-Math.floor(last*rand()**2*.6);
      ink.globalAlpha=.53+.46*rand();
      ribbon(u, .003+.011*rand(), start, end, 1);
    }
  }

  ink.save();
  ink.scale(canvas.width/1200,canvas.height/450);
  ink.fillStyle='#fff9ee';

  // 入
  stroke([211,115,214,117],[183,160,250,179],[154,222,226,235],
    [111,287,163,304],[70,330,107,341],[12,377,12,377]);
  stroke([82,95,82,95],[166,76,137,111],[210,61,174,124],[255,88,191,151],
    [258,146,216,212],[282,215,232,279],[311,260,259,325],[337,293,285,368],
    [360,310,333,343],[385,324,385,324]);

  // 阵 · 左耳
  stroke([395,136,395,136],[435,134,440,174],[498,106,476,147],[546,79,532,121],
    [573,98,505,150],[539,138,488,170],[500,187,461,195],
    [519,206,469,210],[525,238,487,234],[500,285,477,245],[479,283,475,249],[455,238,455,238]);
  stroke([418,131,418,131],[434,172,479,170],[425,223,454,221],
    [410,303,449,299],[391,362,429,370],[384,409,384,410]);

  // 阵 · 车
  stroke([560,144,560,144],[599,129,588,165],[687,96,683,129],[788,52,751,110],
    [808,65,810,94],[849,79,849,79]);
  stroke([670,12,670,12],[679,42,731,37],[643,107,693,99],[601,163,631,173],
    [545,199,613,190],[559,250,617,197],[623,221,646,184],[685,198,693,162],
    [751,185,754,151],[786,164,786,164]);
  stroke([477,309,477,309],[538,289,523,339],[657,246,661,278],
    [758,213,737,255],[785,213,786,244],[822,226,822,226]);
  stroke([670,131,670,131],[681,166,727,150],[660,256,695,256],
    [636,361,674,359],[612,409,642,399],[580,443,580,443]);

  // 曲
  stroke([823,132,823,132],[845,183,891,161],[830,251,865,260],
    [801,343,852,322],[806,368,844,368],[824,388,824,388]);
  stroke([840,172,840,172],[885,159,885,190],[986,129,988,157],
    [1125,67,1107,120],[1186,95,1122,130],[1151,149,1101,178],
    [1096,279,1064,243],[1062,342,1041,289],[1029,363,1028,290],[1006,277,1006,277]);
  stroke([858,249,858,250],[901,227,898,253],[996,197,996,225],
    [1040,195,1037,215],[1065,210,1065,211]);
  stroke([937,58,937,58],[944,98,990,81],[926,150,966,150],
    [905,232,941,224],[882,306,916,293],[881,337,881,337]);
  stroke([1052,14,1052,14],[1056,62,1108,47],[1021,139,1062,130],
    [990,217,1029,204],[962,291,989,292],[951,321,951,321]);
  stroke([827,319,827,319],[876,307,862,346],[982,274,965,312],
    [1035,260,1035,299],[1086,285,1086,285]);

  // Stray ink at the tips of the long sweeps.
  for (const [x,y,dx,dy] of [[77,81,102,-30],[118,333,-71,55],[312,379,51,-24],
      [581,63,-69,28],[567,349,54,-19],[732,62,66,-25],[819,411,69,-41],[1107,282,-33,61]]) {
    for (let i=0; i<19; i++) {
      const t=rand(), r=(.38+4.1*rand()**5)*(1-.54*t);
      const px=x+t*dx+21*(rand()-.5), py=y+t*dy+34*(rand()-.5);
      ink.globalAlpha=.52+.47*rand();
      ink.beginPath();
      ink.ellipse(px,py,r*(1+rand()),r*.87,Math.atan2(dy,dx),0,2*Math.PI);
      ink.fill();
    }
  }
  ink.restore();
})();
