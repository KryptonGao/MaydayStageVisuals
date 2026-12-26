// Bespoke dry-brush title. Each knot controls position and brush pressure.
// The bristles follow the varying curvature independently at the two edges.
(() => {
  'use strict';
  const c=document.getElementById('lettering');
  const ctx=c.getContext('2d');
  ctx.scale(2,2);
  let seed=7654;
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const paths=[
    // 干
    [[90,96,1],[110,99,22],[134,95,34],[203,74,30],[254,60,30],[284,50,38],[306,54,25],[314,61,3],[283,68,1]],
    [[-6,220,1],[23,217,19],[45,211,35],[74,201,29],[137,180,22],[192,163,25],[253,148,22],[311,137,28],[337,134,35],[358,138,24],[377,147,1],[332,153,.7]],
    [[190,77,1],[204,88,25],[211,103,39],[204,149,33],[193,212,33],[184,280,32],[175,320,24],[162,363,7],[157,383,.6]],
    // 杯 · 木
    [[370,147,1],[389,153,25],[420,145,26],[476,124,23],[507,110,31],[528,111,21],[539,119,1],[522,122,.5]],
    [[452,1,.2],[470,13,20],[482,29,36],[474,68,29],[451,176,26],[434,274,36],[423,317,27],[415,344,2]],
    [[456,133,8],[445,154,29],[419,193,33],[383,235,25],[341,273,13],[286,307,.6]],
    [[451,170,2],[468,177,17],[484,187,27],[490,207,17],[488,216,1]],
    // 杯 · 不
    [[532,90,1],[555,98,23],[582,89,25],[655,61,23],[722,43,34],[748,41,39],[771,49,27],[789,58,2],[737,58,1]],
    [[661,56,4],[667,73,33],[645,109,42],[605,158,35],[554,207,21],[490,251,.7]],
    [[619,143,1],[633,154,25],[633,191,29],[624,255,37],[615,300,25],[604,333,6],[601,343,.3]],
    [[644,169,.2],[671,176,17],[716,201,26],[773,238,42],[815,263,35],[865,282,14],[904,290,1]]
  ];
  function spline(a,b,c,d,u) {
    return b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(-a+3*b-3*c+d)));
  }
  function stroke(knots) {
    const path=[];
    for(let j=0;j<knots.length-1;j++) {
      const a=knots[Math.max(j-1,0)], b=knots[j], c=knots[j+1], d=knots[Math.min(j+2,knots.length-1)];
      const count=Math.ceil(Math.hypot(b[0]-c[0],b[1]-c[1])/2);
      for(let k=0;k<count;k++) {
        const u=k/count;
        const [x,y,w]=b.map((v,i)=>spline(a[i],v,c[i],d[i],u));
        path.push({x,y,w:Math.max(0,w)*.54});
      }
    }
    for(let j=0;j<path.length;j++) {
      const p=path[j], q=path[Math.max(0,j-2)], r=path[Math.min(j+2,path.length-1)];
      const d=Math.hypot(r.x-q.x,r.y-q.y)||1;
      p.nx=(q.y-r.y)/d;
      p.ny=(r.x-q.x)/d;
      p.w*=.997+.033*Math.sin(j*.63)+.038*(rand()-.5);
    }
    for(let i=0;i<126;i++) {
      const p=(i/125-.5)*2.18;
      const edge=Math.pow(Math.abs(p),4);
      const bend=(rand()-.5)*.18;
      const begin=rand()*.033+.042*Math.abs(p);
      const end=1-rand()*.065-edge*.095*rand();
      const fibre=rand();
      ctx.lineWidth=.36+rand()*1.28;
      ctx.globalAlpha=(.63+.37*rand())*(1-.39*edge);
      ctx.beginPath();
      for(let j=0;j<path.length;j++) {
        const u=j/path.length;
        if(u<begin||u>end)continue;
        const point=path[j];
        const f=p+.04*Math.sin(u*14+fibre*9)+bend*(u-.5);
        const off=point.w*f+(rand()-.5)*(.56+.45*edge);
        const x=point.x+point.nx*off, y=point.y+point.ny*off;
        if(rand()<.02*edge+.013||rand()<edge*.22*u*u) ctx.moveTo(x,y);
        else ctx.lineTo(x,y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha=1;
  }
  ctx.save();
  ctx.translate(69,168);
  ctx.scale(.974,.92);
  ctx.strokeStyle='#fff6dd';
  ctx.lineJoin='round';
  paths.forEach((path,index)=>{
    if(index===3)ctx.translate(36,0);
    stroke(path);
  });
  ctx.restore();
  // Warm ivory and flecks of gold at the dry ends.
  const gradient=ctx.createLinearGradient(0,187,60,476);
  gradient.addColorStop(0,'#fff4da');
  gradient.addColorStop(.46,'#fffdf3');
  gradient.addColorStop(1,'#ffdda0');
  ctx.globalCompositeOperation='source-in';
  ctx.fillStyle=gradient;
  ctx.fillRect(0,0,1000,560);
  ctx.globalCompositeOperation='source-over';
  const spread=(s,x,step,font)=>{
    ctx.font=font;
    ctx.textAlign='center';
    for(let i=0;i<s.length;i++)ctx.fillText(s[i],x+step*i,89);
  };
  ctx.fillStyle='#ffe5ba';
  spread('五月天',332,43,'600 26px "PingFang SC", sans-serif');
  spread('MAYDAY',511,32.8,'600 23px "Helvetica Neue", Arial, sans-serif');
  const sparkle=new Path2D('M464 63 Q465 77 477 79 Q465 81 464 95 Q463 81 451 79 Q463 77 464 63');
  ctx.fill(sparkle);
})();
