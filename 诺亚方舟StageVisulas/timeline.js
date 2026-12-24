// Seconds on the supplied album recording. 32 beats = one 14.118 s phrase.
(() => {
  const clamp = x => Math.max(0, Math.min(1, x));
  const smooth = x => x*x*(3-2*x);
  const track = window.envelopes;
  const beat = 60/136;
  function soundAt(t) {
    const x = t*30;
    const i = Math.floor(x)*4;
    const frac = x-Math.floor(x);
    const sample = k => ((track[i+k]||0)*(1-frac)+(track[i+4+k]||0)*frac)/255;
    return [sample(0),sample(1),sample(2),sample(3)];
  }
  window.direct = function(t, cover, w, h) {
    const s = (a,b)=>smooth(clamp((t-a)/(b-a)));
    const range = (a,b,c,d)=>s(a,b)*(1-s(c,d));
    const flash = (at,seconds) => t<at ? 0 : Math.exp(-(t-at)/seconds);
    const intro = t<65;
    const coda = t>300;
    const audio = cover?[.22,.08,0,0]:soundAt(t);
    const [level,bass,,attack] = audio;
    const phase = (t/beat-13)/2;
    const throb = Math.exp(-5*(phase-Math.floor(phase)))*level;
    const kick = cover?0:Math.min(1,bass*.47+attack*.33+throb*.38);
    // Sea and horizon. The second verse continues the plane of the first galaxy.
    let sea = 1-s(21,33.97)+range(108,118.67,161,175.15)+s(324.5,334);
    let fire = intro ? .1+.75*range(3,16,20,33) :
               coda ? 1-s(331,342) : .1+.73*(1-s(111,132))+.67*s(145,172);
    let seaY = intro ? -.28+.40*s(0,32) : coda ? -.22 : -.16+.28*s(131,170);
    let seaTime = intro ? t : coda ? t-309 : t-108;
    let ark = range(6,15,23,32)*.9+range(129,145,159,173)+s(327,332);
    let arkX = intro ? -.055+.06*s(6,31) : coda ? .02 : -.18+.21*s(121,172);
    let arkSize = intro ? .24-.096*s(0,32) : coda ? .19-.085*s(327,343) : .115+.142*s(122,171);
    let veil = .6*(1-s(18,35))+.21*s(42,82)+.07*s(106,120)+.45*s(128,170);
    // Live ~60.4-88.6s, staged for both the short and the long chorus.
    const first = t<145;
    const local = t-(first?90.441:175.147);
    let disk = range(90.40,94.34,106,119.8)+range(174.94,178.80,203.34,205.55);
    let pitch = first ? .39+.148*s(90,100)-.48*s(100,117) :
                 .35+.09*s(176,188)+.135*s(189,204);
    let tilt = first ? .13+.054*s(90,100)-.184*s(101,116) :
                .125-.061*s(175,191)+.082*s(190,204);
    let size = first ? .59+.51*s(89,95)+.22*s(94,108)-.52*s(107,120) :
                 .75+.33*s(174,179)+.24*s(176,201)+.88*s(200,206);
    let diskY = first ? -.06-.066*s(102,119) : .056-.104*s(173,186)+.04*s(185,203);
    let spin = local*.137+(first?1.3:3.8)+1.1*s(197,205);
    let core = first ? .82+.22*s(90,104)-.58*s(104,118) : .96+.22*s(188,203);
    let red = range(201,204.2,205,206);
    // Constellations and embers, in three depths. Visibility is independent of FPS.
    let density = .165+.105*s(30,47)+.51*s(48,70)+.2*s(77,91)-.64*s(93,105)
                +.62*s(135,175)-.36*s(178,194);
    let sparks = 1-.73*disk-.45*range(203,205,230,236)-.72*range(265,268,324,331);
    let flow = t+.33*Math.max(t-58,0)+1.9*Math.max(t-198,0)+6*Math.max(t-231,0)-8.9*Math.max(t-267,0);
    // Molten surface, then the percussion break and the red smoke.
    let lava = range(203.31,204.94,265.22,268.27);
    let ash = s(231.47,232.23);
    let crash = flash(231.60,.32)*.83+flash(235.15,.42)*.37+
                flash(249.26,.38)*.21+flash(263.38,.54)*.33;
    let heat = .74+.26*s(217.5,231.60)+.20*s(246,263);
    // Live finale + two extra refrains on the record.
    let nova = range(263.4,267.8,323,334);
    let age = t-263.382;
    let radius = .059+.04*s(267,277.5)+.085*s(277,284)-.083*s(285,291.5)
               +.078*s(291.6,301)+.205*s(303,316)+.113*s(315,320)-.437*s(321,333);
    let speed = .17+.58*s(268,278)+.51*s(277,285)-.93*s(284,292)
                +.66*s(291,299)+.56*s(304,313)-1.32*s(317,321);
    let settle = s(317.8,321);
    let flashSun = flash(266.91,.45)*.32+flash(277.5,.76)*.38+
                   flash(291.618,.6)*.44+flash(305.735,1)*.52+flash(319.853,.84)*.67;
    let alpha = s(0,2.4)*(1-s(336.3,343.25));
    if (cover) {
      sea=1; seaY=-.234; seaTime=16+t*.35; fire=.86;
      ark=1; arkSize=.33; arkX=0;
      disk=0; veil=1; density=.23; sparks=.9; flow=t*.26+20;
      lava=0; nova=0; ash=0; crash=0; flashSun=0; alpha=1;
    }
    return {
      uFrame:[t,w,h,cover?1:0], uSound:audio, uSea:[sea,fire,seaY,seaTime],
      uArk:[ark,arkX,arkSize,veil], uDisk:[disk,pitch,tilt,size], uOrbit:[spin,diskY,core,red],
      uSpark:[density,sparks,flow,kick], uLava:[lava,ash,crash,heat],
      uNova:[nova,age,radius,speed], uLight:[settle,flashSun,alpha,throb]
    };
  };
})();
