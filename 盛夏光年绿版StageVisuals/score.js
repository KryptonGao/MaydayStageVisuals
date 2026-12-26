// All cues are in the edited FLAC's clock. There is no frame-to-frame integration:
// a seek and continuous playback at the same time give the same picture.
(() => {
  'use strict';
  const beat = 60 / 91, bar = 4 * beat;
  const clamp = x => Math.max(0, Math.min(1,x));
  function ease(x) { x = clamp(x); return x*x*(3-2*x); }
  const fract = x => x - Math.floor(x);
  const hits = [1.76, 10.52, 11.18, 11.95, 12.30, 19.57, 20.32, 20.94,
    22.68, 27.6, 30.27, 30.99, 31.46, 32.85, 34.77, 37.37, 40.03,
    43.52, 46.56, 50, 55.92, 67.28, 77.6, 80.33, 82.83, 85.43, 86.1,
    86.8, 88.35, 90.83, 93.44, 95.98, 98.78, 101.27, 103.89, 106.53,
    108.73, 119.4, 120.34, 121.67, 124.5, 127.2, 129.6, 130.23, 130.97, 132.1,
    134.83, 137.57, 140.2, 141.57, 142.7, 145.53, 148.27, 151.03, 151.7, 153.08, 153.54, 154.74];
  const music = window.SummerMusic;
  function envelope(t, channel, fall) {
    const k = t*50;
    let peak = 0;
    for (let j = Math.floor(k)+1; j>=0 && j>k-13; j--) {
      const v = music[4*j+channel] || 0;
      peak = Math.max(peak,v*(j>k ? 1+k-j : Math.exp((j-k)*fall)));
    }
    return peak/255;
  }

  window.SummerScore = (time, soften) => {
    const cover = time < 0;
    const t = cover ? 36.19 : time;
    const ramp = (a,b) => ease((t-a)/(b-a));
    const gate = (a,b,d=.09) => ramp(a,a+d)*(1-ramp(b-d,b));
    const pulse = (a,d) => t<a ? 0 : Math.exp(-(t-a)/d);
    const tick = (t-1.754)/beat;
    const kick = envelope(t,1,.245), bass = envelope(t,0,.125), snare = envelope(t,2,.29);
    const hit = .49*Math.exp(-5.5*fract(tick+.012))+.31*kick+.20*snare;
    const last = hits.findLast(x=> x <= t);
    let flash = last ? pulse(last,.122) : 0;
    let mode=0, satMode=0, radius=.282, sun=1, sat=0, outer=0, sy=.105;
    let jets=0, width=1, phase=fract((t-11.9)/(bar*2)), burst=-1, haze=.10, stars=.6;
    let dispersal=0, violet=0, gold=0, feed=0, white=0, shade=1;
    // Modes: suspended gold, solar plasma, eclipse, Earth, mechanical iris,
    // radial flare, cover, closing shell.
    if (t<11.93) {
      radius=.212+.083*ramp(.55,3.5)+.048*ramp(8.2,11.3);
      sun=.88+.12*ramp(.05,1.81);
      sat=ramp(3.3,5.3); outer=ramp(8.8,10);
      sy=.20-.115*ramp(3.5,10);
      haze=.025+.055*ramp(2,10); stars=1.35;
      white=.5*gate(10.48,11.93,.26);
      gold=ramp(6,9.6);
    } else if (t<32.82) {
      mode=1; sat=.9; haze=.15; stars=.71; gold=.89;
      sun=ramp(11.98,12.37);
      jets=1; width=.91+.19*Math.cos(phase*6.283-2.6);
      // Two successive annular explosions travel from the centre to both wings.
      if (t>=19.5 && t<22.68 || t>=30.22) {
        const a=t<25?21.43:31.53;
        if (t>a) {
          burst=t-a; sun=0; sat=0; jets=0; haze=0; stars=.78;
        } else {
          const g=.15+.85*Math.pow(.5+.5*Math.cos((t-a)*19),2);
          white=gate(a-1.17,a-.18,.2)*.33;
          sun*=g; jets*=g; sat*=g;
        }
      } else if (t>=27.60) {
        const on=.10+.9*ease(.5+.64*Math.cos((t-27.65)*Math.PI/beat*4));
        sun=jets=sat=on;
      } else if (t>22.65) {
        haze=.27;
        phase=fract((t-22.45)/(bar*2)+.3);
        gold=.62;
      }
    } else if (t<43.45 || t>=141.57 && t<153.54) {
      const end=t>100, section=t-(end?141.57:32.82);
      mode=2; satMode=0; sat=.93; outer=end?.69:.52;
      const turn=fract(section/bar);
      phase=fract(section/(bar*2)+.35);
      jets=(.69+.42*Math.sin(Math.PI*turn))*(1-ramp(end?149.4:41.2,end?151.6:43.47));
      width=.82+.26*Math.sin(turn*3.14);
      gold=.8; haze=.13+.68*(1-ease(turn*1.42)); stars=.63;
      if (end && t>151) {
        jets=gate(152.15,153.5,.24); sun=.27+.73*ramp(152.91,153.44);
        white=.23*gate(151.70,152.03);
        haze=.08; outer=0; sat=jets;
      }
    } else if (t<47.28) {
      sat=.65*(1-ramp(43.5,45.5)); outer=.36*(1-ramp(44.3,46.3)); sy=.03;
      stars=.58;
      sun=1-.90*gate(45.38,46.63,.37);
      haze=.24*sun; radius=.29;
      if(t>=46.55) mode=1;
    } else if (t<67.27) {
      mode=1; satMode=2; sat=.31; sy=.015;
      haze=.42; gold=.57; width=.54; stars=.18; feed=1;
      radius=.291;
      jets=.15+.06*hit; sun=1-.46*gate(65.95,67.25,.35);
    } else if (t<88.33 || t>=120.52 && t<141.57) {
      const end=t>100;
      mode=3; satMode=end && fract((t-120.5)/(bar*2))<.38?4:1; sat=.95; outer=.84; sy=.024;
      const u=t-(end?120.52:67.27), cycle=fract(u/bar);
      phase=fract(u/(bar*2));
      width=.64+.35*Math.sin(3.14159*cycle);
      haze=.51+.34*Math.cos(phase*12.566+.85);
      jets=.51+.2*Math.sin(u*4.8); gold=.32+.31*Math.cos(2.38*u); stars=1.4;
      if(end && (cycle>.52 || t>127 && t<130.3)) {
        jets*=.48; haze*=.69;
      }
      if(end) {
        for (const a of [126.88,132.4,137.65]) if (t>a && t<a+2) {
          const k=gate(a,a+2,.25);
          jets*=1-.93*k; haze*=1-.82*k;
          if (t-a>.81) burst=t-a-.81+.29;
        }
      } else if(t>85.45) {
        gold=1; white=.68*ramp(85.88,87.65);
        haze+=1.25*ramp(85.57,86.4); sun=1-ramp(86.3,87.94)*.65;
        width=1.2;
      }
    } else if(t<108.70) {
      const flips=[88.33,90.83,93.40,96,98.77,101.27,103.93,106.53,108.7];
      const i=flips.findLastIndex(x=>x<=t), u=(t-flips[i])/(flips[i+1]-flips[i]);
      violet=i%2; mode=u<.50||violet?5:2; satMode=violet?5:0;
      sat=.95; outer=.89; stars=.78;
      const tail = 1-ease((u-.69)/.26);
      haze=(.43+.9*(1-u))*tail; jets=(.77+.34*Math.sin(3.14*u))*tail;
      width=.66+.48*Math.sin(u*2.6); phase=fract(.13+.5*u+i*.5);
      gold=1-violet; sun=.33+.67*tail;
      sat*=sun; white=.18*(1-ease(u*4));
    } else if(t<120.52) {
      mode=satMode=4; sat=1; outer=.8;
      feed=t<119.37?1:0;
      radius=.264; haze=.034; stars=.16;
      if(t>119.32) {white=gate(119.32,120.52,.17)*.45; satMode=1;}
    } else {
      mode=7; sun=1-ramp(154.7,155.59); radius=.29;
      haze=.045*sun; stars=.75; gold=1;
      // Let the last gold particles coast through the guitar sustain.
      dispersal=.70*ramp(154.18,156.62)+.30*ramp(155.1,162.41);
      shade=1-ramp(159,162.41);
    }
    if (cover) {
      mode=6; radius=.329; sun=1; sat=outer=0;
      haze=.45; flash=0; stars=1.03; gold=.46; jets=1; width=1.13; phase=.32;
    }
    // Short punches in the two choruses pull the particles apart before
    // the next downbeat. Use longer transitions for the low-flash setting.
    if (!cover) {
      if (mode===3) {
        const accent=Math.exp(-3.6*fract((t-1.754)/bar+.032));
        radius+=accent*.014;
        width+=.16*accent;
        sun*=.93+.07*hit;
        haze*=.88;
      } else if (mode===2) {
        const cycle=(t-(t>130?141.57:32.82))/bar;
        const eclipse=ease(.56+.59*Math.cos(cycle*6.283-.6));
        sat*=.18+.82*eclipse;
        outer*=.33+.67*(1-eclipse);
        radius+=.016*Math.sin(cycle*3.14+.9);
      }
      if(t>11.95 && t<32.8) {
        const breathe=Math.sin((t-12.3)*Math.PI/bar);
        radius+=breathe*.011;
        sy=.136+.047*breathe;
        if(t>14.35 && t<15.6 || t>19.5 && t<20.3) sat*=.33;
      }
      if(t>90 && t<108.7){
        radius+=.019*Math.cos((t-88.33)*Math.PI/bar);
      }
      if(t>47.27 && t<67.27) {
        sy=0;
        sat*=.22+1.01*hit;
      }
      if(soften && (t>19.5 && t<21.43 || t>27.6 && t<31.53)){
        sun=.68+.32*sun; jets=.68+.32*jets;
      }
    }
    const dim = soften ? .23:1;
    return {
      t, feed, mode, satMode, burst, cover,
      clock:[t,tick,hit,bass], core:[radius*(1+.014*hit*(cover?0:1)),sun,sat,outer],
      field:[jets,width,phase,burst], space:[haze,stars,gold,violet],
      energy:[dispersal,flash*dim,white*dim,shade], detail:[kick,snare,sy,Number(cover)]
    };
  };
})();
