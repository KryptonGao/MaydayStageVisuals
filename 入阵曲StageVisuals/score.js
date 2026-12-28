// Every cue is a function of the extracted audio's time, including on a cold seek.
(() => {
  'use strict';
  const clamp = v => Math.max(0, Math.min(1, v));
  const ease = (a,b,t) => {
    const x = clamp((t-a)/(b-a));
    return x*x*(3-2*x);
  };
  function keys(t, a) {
    let i = 0;
    while (i+2 < a.length && t >= a[i+2]) i += 2;
    return i+2 >= a.length ? a[i+1] :
      a[i+1] + (a[i+3]-a[i+1]) * ease(a[i],a[i+2],t);
  }
  const cold = [[95.59,97.59],[99.36,101.46],[103.89,105],[106.09,107.07],
    [108.13,109.10],[110.05,112.03],[112.89,113.99],[114.73,116],[117.03,117.97],
    [118.8,135.16]];
  // Keep the original cuts. Short light sweeps replace long, full-white frames.
  const hits = [
    [5.56,.28,.38],[7.54,.23,.16],[13.56,.58,.68],[14.51,.22,.21],
    [15.15,.5,.85],[23.24,.42,.78],[31.16,.52,.7],[31.96,.56,.62],
    [48.8,.31,.32],[55.56,.72,.72],[57.01,.48,.8],[69.55,.24,.32],
    [71.08,.6,.77],[79.4,.69,.68],[84.42,.48,.74],[85.01,.45,.44],
    [86.25,.68,.34],[102.6,.62,.5],[110.75,.62,.48],[114.73,.52,.48],
    [118.74,1.62,.88],[127.29,.43,.52],[128.51,.44,.51],[129.51,.44,.53],
    [130.5,.46,.55],[131.5,.49,.6],[132.47,.58,.64],[133.15,1.59,.87],
    [135.12,.66,.86],[146.04,.89,.72],[151.52,.33,.46],[152.53,.72,.52],
    [153.5,.85,.7],[155.94,1.12,.82],[157.04,.62,.82],[164.43,.87,.76],
    [172.55,.77,.86],[173.02,.5,.87]
  ];
  for (const [a,b] of cold.slice(0,-1)) hits.push([a,.26,.43],[b,.26,.43]);
  const gaze = [56,0,57.32,0,57.7,-.46,58.29,-.46,58.58,-.09,59.1,.45,59.8,.45,
    60.4,-.5,61.45,-.48,61.73,0,62.82,0,63.37,-.46,64.57,-.48,64.95,.06,
    65.83,.06,66.2,-.37,66.64,-.37,67.15,.51,68.22,.52,68.7,-.03,69.12,-.03,
    69.63,.49,70.56,.49,71.16,0,72.85,0,73.39,-.58,74.28,-.6,74.72,0,75.33,.58,
    76.41,.58,76.87,.05,77.53,-.6,78.55,-.6,79.03,.06,79.42,0,80.12,-.59,
    81.4,-.59,81.87,0,82.63,.64,83.32,.62,83.72,0,85,0];
  const eyeShut = [57.19,59.26,59.78,62.49,63.0,65.01,67.36,68.05,70.08,71.92,
    73.95,74.29,75.22,77.68,79.95,80.22,81.52,82.92,84.23,137.55,140.82,142.18,
    143.87,146.56,148.52];
  const iris = (t,delay) => {
    const v = eyeShut.find(s => Math.abs(t-delay-s)<.24);
    return v ? ease(.038,.224,Math.abs(t-delay-v)) : 1;
  };
  const shadow = [15.1,0,15.7,.04,16.3,.38,17.69,.14,18.25,-.21,19.72,-.64,
    20.28,.13,21.06,.72,21.64,.92,22.72,.13,23.44,.36,24.4,-.24,25.57,.56,
    26.35,.01,27.22,-.28,28.32,.64,29.13,1.52,30.38,-.5,31.35,.19,32.3,0];

  window.stageScore = function(t,reduced) {
    if (t < 0) return {
      scene:9, time:12.6, pulse:[.24,.3,.45,0], core:[.351,.025,0,0],
      side:[.635,0,.108,0], light:[0,0,1,0], lens:[0,1,1,1], reduced
    };
    const scene = t < 15.08 ? 0 : t < 32 ? 1 : t < 48.68 ? 2 : t < 56.23 ? 3 :
      t < 84.52 ? 4 : t < 119.4 ? 5 : t < 135.16 ? 6 : t < 157.12 ? 7 : 8;
    const loc = t * 50, i = 3 * Math.floor(loc), f = loc % 1;
    const level = n => ((window.levels[i+n] || 0)*(1-f)+(window.levels[i+3+n] || 0)*f)/255;
    const beat = Math.exp(-6.4 * ((t + .962) * 2 % 1));
    const kick = level(0), high = level(1), energy = level(2);
    const movement = (reduced ? .4 : 1) * (.73*kick + .27*beat);
    let flash = 0, fade = 1;
    for (const [start,duration,gain] of hits) {
      if (start <= t && t < start+duration)
        flash = Math.max(flash,gain*(1-ease(.025,.97,(t-start)/duration)));
    }
    if (reduced) flash *= .1;
    if (t > 172.9) fade = 1-ease(173.35,173.71,t);
    if (t < 23.32) fade *= 1-.98*ease(22.7,22.85,t)*(1-ease(23.22,23.3,t));
    const blue = cold.some(([a,b]) => t>=a && t<b) ? 1 : 0;
    let radius=.294, cy=.036, sx=.633, sy=-.012, sr=.127, sw=1;
    let shade=0, heat=0, burst=0, open=1;
    switch(scene) {
      case 0:
        radius = .305+.026*ease(6,13,t);
        sy = .72-.455*ease(5.6,8.8,t)-.05*ease(9,15,t);
        sw = ease(5.55,6.15,t);
        heat = .47+.27*ease(8.7,12,t)-.61*ease(12.7,13.69,t);
        break;
      case 1:
        radius = .316-.026*Math.cos(.75*(t-15));
        sy = .213-.141*ease(15,32,t);
        shade = keys(t,shadow);
        heat = .31+.15*energy;
        break;
      case 2:
        sy = .072-.089*ease(32,49,t);
        heat = .05+.5*ease(32.35,37,t)+.04*Math.sin(3.8*t);
        sw = ease(32.5,35.7,t);
        radius += .019*Math.sin(.61*t);
        break;
      case 3:
        heat = .72+.095*Math.sin(4.3*t);
        radius += .04*ease(48.7,55.6,t);
        burst = (t-48.82+2)%2/2;
        break;
      case 4:
        radius = .288; cy=.034; sy=0; sr=.122;
        open = ease(56.28,57.12,t)*(1-ease(84.3,84.61,t));
        break;
      case 5:
        radius = .316+.032*ease(87,94,t)-.05*ease(100,104,t);
        cy=.008; sy=-.056; sr=.119;
        heat = 1-ease(86.54,92.75,t);
        burst = ((t - 102.96 + 18) % 1);
        break;
      case 6:
        radius = .301+.039*ease(126,134,t);
        sw = ease(133.24,134.45,t);
        break;
      case 7:
        heat = keys(t,[135.1,.15,137.4,.66,139.5,1,144,.81,146,.64,149,.92,152,.74,
          153.65,.96,154.1,.32,155.63,.6,156.21,1.5,157.15,.89]);
        radius = .286+.036*ease(136,144,t)+.037*ease(149,157,t);
        sy=-.023;
        break;
      case 8:
        radius=.318+.031*Math.sin(t*.72);
        heat=.86+.073*Math.sin(2.9*t);
        sy=-.04; cy=.003;
        break;
    }
    radius += .009*movement; sr += .004*movement;
    return {scene,time:t,pulse:[kick,high,energy,beat],core:[radius,cy,shade,heat],
      side:[sx,sy,sr,sw],light:[blue,flash,fade,burst],
      lens:[keys(t,gaze),iris(t,0),iris(t,.17),open],reduced};
  };
})();
