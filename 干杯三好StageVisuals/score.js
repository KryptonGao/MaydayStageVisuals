// Musical time is driven exclusively by the supplied MP3. The live screen
// changes form on 也许会, then adds the sweeping orbits on 终究会.
(() => {
  'use strict';
  const beat=60/82, piano=3.256;
  const clamp=x=>Math.min(1,Math.max(0,x));
  function smooth(a,b,x) {
    const u=clamp((x-a)/(b-a));
    return u*u*(3-2*u);
  }
  function curve(t, keys) {
    for(let i=2;i<keys.length;i+=2) {
      if(t<=keys[i]) return keys[i-1]+(keys[i+1]-keys[i-1])*smooth(keys[i-2],keys[i],t);
    }
    return keys[keys.length-1];
  }
  // [time, amount] pairs. The second verse is absent from the reference.
  const counts=[
    0,0, 3.17,.008, 5.45,.09, 11.3,.155, 17.8,.18, 23.05,.195, 28.1,.21,
    29.38,.24, 29.95,.76, 34,.84, 40.87,.66, 52.98,.79, 58.39,.86, 64.68,.73,
    70.6,.91, 76.95,.84, 77.95,.99, 84,.68, 88.6,.8, 89.73,0,
    103.3,0, 108.25,.27, 112.42,.54, 113.44,.79, 122,.89, 130.05,.71,
    136.4,.81, 142.24,.985, 146.76,.85, 149.65,.22, 150.1,.24, 151.23,.91,
    155,.94, 161.82,.76, 162.9,0, 190.6,0,
    192.24,.055, 197.2,.145, 200.8,.22, 202.12,.59, 203.14,0
  ];
  const beam=[
    0,.025, 3.16,.045, 3.46,.48, 8.5,.34, 16,.28, 18,.4, 23,.51, 27.45,.37,
    29.36,.51, 29.66,1.03, 34,.8, 41,.57, 53,.67, 60,.81, 64.65,.55, 72,.76,
    76.96,.67, 77.36,1.75, 82.93,1.55, 86.5,1.79, 88.68,1.6, 89.65,0,
    102,0, 107.5,.85, 112.4,.47, 113.09,.88, 122,.59, 130.2,.8, 136,.68, 141.78,.91,
    146.3,.74, 149.7,.32, 150.05,.38, 150.57,1.87, 157.63,1.58, 161.86,1.91, 162.78,0,
    190.6,0, 191.76,.43, 196.8,.24, 200.5,.66, 202.16,1.35, 203,0
  ];
  const scatter=[
    0,.018, 3.5,.06, 12,.11, 22,.16, 29.52,.1, 30.12,.24, 40,.17, 58,.19, 75,.27,
    77.14,.29, 79,.66, 83.13,1.08, 88.83,1.24, 91.5,.43, 96,.22, 101,.35, 106,1,
    112.39,.43, 113.35,.26, 130,.29, 140,.25, 147.5,.48, 150,.42, 154,.89, 161.83,1.18,
    165,.3, 176,.15, 187,.32, 190.24,.56, 191.5,.155, 197,.17, 201.45,.48,
    202.85,.65, 208,.19, 218,.15, 250,.2, 253.45,.47, 264.9,.28, 277,.14, 286,0
  ];
  const fountain=[
    0,0, 88.82,0, 89.54,.59, 94.66,.64, 99.91,.7, 101.3,.86, 104.56,.51, 107.3,0,
    161.98,0, 162.64,.68, 169,.85, 174.48,.91, 180,.86, 186,.97, 189.9,.9, 191.51,0,
    202.21,0, 202.95,.79, 208.9,.83, 214.4,.78, 217.52,.84, 218.45,1.12, 227,1,
    229.33,1.18, 234.93,1.1, 242.9,1.23, 247.23,1.25, 252.4,1.16, 253.72,.85,
    259.3,.91, 265.07,.74, 265.5,.6, 271.1,.49, 275.86,.24, 277,.18, 282.4,0
  ];
  const accents=[3.256,5.45,11.3,17.89,23.05,28.17,29.596,35.45,41.30,53.01,64.72,70.57,
    77.2,77.89,83.03,88.87,94.69,99.9,101.3,107.16,113.01,124.72,136.43,142.28,
    150.24,151.06,156.18,161.99,167.8,173,174.47,180.33,186.18,187.65,
    191.45,197.15,200.82,202.28,203.01,208.86,213.94,217.62,218.38,223.52,
    229.37,235.2,240.33,243.26,246.18,252.03,253.46,259.33,265.2,271.04,276.91,282.04];

  function sample(band,t) {
    const a=window.GBMusic[band];
    const x=Math.max(0,Math.min(a.length-1.001,t*window.GBMusic.fps));
    const i=Math.floor(x);
    return (a[i]+(a[i+1]-a[i])*(x-i))/255;
  }
  // Integrate the change of speed once. Multiplying song time by a changing
  // speed would skip several particle lifetimes during a quick crescendo.
  const tempo=[0,.65,24,.75,29.9,1.1,42,.94,72,.99,77.8,1.29,88,1.2,104,.77,112,.82,
    146,1.07,150,.74,151,1.21,175,1,192,.41,197,.58,202,1.29];
  const motion=new Float32Array(window.GBMusic.energy.length);
  for(let i=1;i<motion.length;i++) {
    const t=i/window.GBMusic.fps;
    motion[i]=motion[i-1]+curve(t,tempo)*(.87+.26*sample('energy',t))/window.GBMusic.fps;
  }
  function elapsed(t) {
    const x=Math.min(motion.length-1.001,t*window.GBMusic.fps);
    const i=Math.floor(x);
    return motion[i]+(x-i)*(motion[i+1]-motion[i]);
  }
  function score(time) {
    const poster=time<0;
    const t=poster?81.29:time;
    const b=(t-piano)/beat;
    const at=accents.findLast(v=>v<=t+.03);
    const since=at===undefined?100:t-at;
    const accent=smooth(-.03,.035,since)*Math.exp(-Math.max(0,since)*2.45);
    const hit=sample('hit',t), bass=sample('bass',t), energy=sample('energy',t);
    const pulse=.48*bass+.37*hit+.35*accent;
    const fire=curve(t,fountain);
    const launch=t<135?88.82:t<195?161.98:202.21;
    const blaze=smooth(218,220,t)*(1-smooth(252,254,t));
    const wash=smooth(264.84,266.04,t)*(1-smooth(282.2,287.5,t));
    return {
      time:t,b,since,energy,pulse,fire,launch,blaze,wash,poster,
      fade:poster?1:smooth(-.05,1.4,t)*(1-smooth(282.06,288.35,t)),
      count:poster ? .795:curve(t,counts),
      beam:poster?1.45:curve(t,beam),
      dust:poster ? .91:curve(t,scatter),
      rose:poster ? .17:curve(t,[0,0,64,.07,76.91,.02,80.3,.95,91,.62,98,.15,116,.14,
        133,.53,142,.32,149,.1,152,1,164,.36,175,.08,191,.35,194,.08,201,.73,205,.14,218,0]),
      drift:poster?t:elapsed(t),
      // The horizon of the burst sits below the line of rising lights.
      axis:poster?701:663,
      low:poster?701:775,
      reach:poster?1:smooth(-.3,3.83,t),
      lift:poster ? .53:curve(t,[0,.89,3,.65,8,.93,27,.98,29.38,.7,30.22,1,42,.92,67,1,77,.94,
        82,.68,88,.8,90,.53,105,.41,114,.95,124,1.08,135,.78,142,1,149.93,.45,151,.99,
        161,.77,163,.45,191,.3,196,1,201,.94,203,.44]),
      // From the single piano note back into the last full-band refrain.
      reprise:smooth(187.63,191.46,t)*(1-smooth(200.8,202.27,t)),
      arcs:curve(t,[0,0,174.29,0,175.43,.36,184.6,.51,187.65,.21,189.2,0,
        217.35,0,218.45,.74,223.45,.87,229.27,1,248,1,252.85,.84,253.56,0])
    };
  }
  window.GBScore={score,beat,piano,smooth,sample};
})();
