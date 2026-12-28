// All cues follow the original audio clock, including after a seek.
(() => {
  'use strict';
  const bytes = text => Uint8Array.from(atob(text), c => c.charCodeAt(0));
  const levels = bytes(onlyCues.dynamics), lights = bytes(onlyCues.light);
  const chart = new Uint8Array(12 * 5 * 3);
  const ease = (a,b,t) => {
    const x = Math.min(1, Math.max(0, (t-a)/(b-a)));
    return x*x*(3-2*x);
  };
  const mix = (a,b,f) => a + (b-a)*f;

  // Time of the central LED palette in the audience recording.
  function colour(t) {
    let offset = 0;
    for (const [start, end] of onlyCues.windows) {
      if (t >= start && t <= end) {
        const pos = (t-start)*5;
        const i = (offset + Math.floor(pos))*chart.length;
        const j = Math.min(i+chart.length, lights.length-chart.length);
        for (let k=0; k<chart.length; ++k)
          chart[k] = Math.round(mix(lights[i+k], lights[j+k], pos%1));
        return;
      }
      offset += (end-start)*5 + 1;
    }
    chart.fill(0);
  }

  window.score = function(t, reduced, idle = 0) {
    const cover = t < 0;
    const second = Math.max(0,t);
    const beat = (second-.78)*138/60;
    const band = n => {
      const p = second*40;
      const i = Math.min(3*Math.floor(p),levels.length-6);
      return mix(levels[i+n], levels[i+n+3], p%1)/255;
    };
    const strength = reduced ? .23 : 1;
    const down = Math.exp(-((beat%4+4)%4)*3.1);
    const drum = strength*(band(0)*.84 + down*.16);
    const shimmer = strength*band(2);
    const volume = band(1);
    // The first chord, falling light, refracted rain and the two flights.
    const bokeh = ease(41.50,42.57,t) - ease(79.77,80.64,t)
                + ease(106.39,107.57,t) - ease(135.66,136.13,t)
                + ease(175.70,177.39,t) - ease(190.19,190.68,t);
    const stars = ease(135.66,136.13,t) - ease(162.80,163.82,t)
                + ease(190.19,190.68,t);
    const falls = 1 - bokeh - stars;
    const verse = t < 60 ? 0 : t < 140 ? 1 : 2;
    const waterfall = t - [2.5, 79.85, 162.9][verse];
    const fly = t < 180 ? t-135.86 : t-190.38;
    const outro = ease(206,214.8,t);
    const exposure = ease(.58,4.61,t) * (1-ease(213.95,215.91,t));
    const accents = [14.69,42.52,70.35,80.78,108.61,136.43,150.35,178.17,192.08,206.00];
    const accent = strength * accents.reduce((sum,at) =>
      sum + ease(at-.18,at,t)*Math.exp(-Math.max(0,t-at)*2.65),0);

    colour(second-2.24);
    return {
      chart,
      time: [cover ? idle : second,waterfall,fly,outro],
      scene: cover ? [0,0,0,1] : [falls,bokeh,stars,0],
      music: [drum,shimmer,volume,accent],
      light: [cover ? 1 : exposure, strength]
    };
  };
})();
