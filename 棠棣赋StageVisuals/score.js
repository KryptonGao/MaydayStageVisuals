// All times are seconds on 棠棣赋.mp3. The reference runs at 0.97946 + 1.001 * t.
(() => {
  const A = window.TANG_AUDIO;
  const sat = x => Math.max(0, Math.min(1, x));
  const smooth = (a,b,v) => { const u = sat((v-a)/(b-a)); return u*u*(3-2*u) };
  const pulses = [82.56, 123.33, 124.89, 135.30, 155.48, 165.86, 183.93, 194.42, 210.58, 211.91];
  const thunder = [125.31,129.53,131.31,135.04,157.22,157.86,159.08,159.78,160.98,
    161.81,163.38,164.37,165.01,171.2,172.53,174.49,175.91,177.38,179.46,
    185.7,186.59,187.49,188.39,189.29,190.15,190.94,191.95,193.22,196.41,199.02,199.63,
    201.05,203.08,204.37,205.6,206.14,207.59,208.11,214.27,214.78,215.73,216.17];
  // Portal centres, including the anacrusis and the wall beyond the final gate.
  const gates = [11.92,25.24,38.27,52.41,66.82,80.96,94.92,109.81,123.85,
                 136.78,153.49,166.24,180.69,194.02,209.24,222.69];
  window.Tang = {sat, smooth, score(time, reduced) {
    const cover = time < 0, t = cover ? 100.6 : Math.min(A.duration,time);
    const sample = a => {
      const i = Math.max(0, Math.min(a.length - 1.001, t*A.fps)), n = Math.floor(i);
      return a[n]+(a[n+1]-a[n])*(i-n);
    };
    const hit = sample(A.onset), bass = sample(A.bass), high = sample(A.high);
    const seg = Math.max(0, gates.findLastIndex(s=>t>=s));
    const p = sat((t-gates[seg])/(gates[seg+1]-gates[seg]));
    const w = (a,b,c,d) => smooth(a,b,t)*(1-smooth(c,d,t));
    const shake = reduced ? .15 : 1;
    const strike = thunder.findLastIndex(s=>t>=s);
    const dt = t-thunder[strike];
    const bolt = strike<0 ? 0 : (Math.exp(-dt*3.9)+.6*Math.exp(-Math.abs(dt-.16)*24)+.17*Math.exp(-dt*.85)) * (t<140 ? .63 : 1);
    const blast = t-(pulses.findLast(s=>t>=s) ?? -10);
    const life = blast < 2.65 ? blast : 4;
    const cold = w(67,69,71,74)*.81 + w(99.3,100.45,102.7,103.95)
      + w(119.1,120.8,123.2,124.9)+ w(146.35,148.41,150.4,151.65);
    const fade = smooth(.22,3.18,t)*(1-w(10.82,11.15,11.205,11.44))*
      (1-w(80.57,81.24,82.45,82.72))*(1-.59*w(111.25,112.84,114.97,116.7))*(1-w(152.72,153.74,155.25,155.84))*
      (1-w(179.93,181.71,183.83,184.16))*(1-smooth(216.53,218.77,t));
    return {
      t, cover, reduced, shake, p:cover?.395:p, seg:cover?6:seg, hit,bass,high,
      beat: Math.exp(-5*((Math.max(0,t-.808)*2.25)%1)),
      intro:!cover && t<11.18, smoke:w(11.18,11.45,12.54,15.22),
      fire:cover?1:smooth(82.24,83.19,t), heat:cover?.2:smooth(66.8,69.2,t),
      cold:cover?.92:cold, lava:cover?0:w(124.63,125.98,136.88,138.79)+smooth(155.54,156.36,t),
      bolt:cover?.42:Math.min(1,bolt), strike:cover?15:strike,
      flash:cover?.12:shake*(bolt*.88 + w(205.25,205.65,206.13,206.59)*.63 + w(214.34,214.96,215.85,216.68)*.92),
      life:cover?4:life, fade:cover?1:fade,
      crash:shake*w(3.56,3.683,3.72,4.03), thrust:w(119.7,121.15,122.67,124)+w(150.1,151.9,153.29,154.13)
    };
  }};
})();
