// The recording is in 4/4. All cues are indexed by quarter notes in Alive.mp3.
// Nothing in the score accumulates across frames, so arbitrary seeking is repeatable.
const clamp = t => Math.max(0,Math.min(1,t));
function ramp(a,b,x) { const s=clamp((x-a)/(b-a)); return s*s*(3-2*s) }
const ease = x => 1-Math.pow(1-clamp(x),3);
const verseCuts = [
  // red grid, compression field, blue membrane, double helix, thrust, slabs, fade
  [0,1],[1,0],[4,1],[5.5,2],[8,1],[12,2],[14,1],[15,0],[17,1],[19,2],[20,0],[22,1],[27,0],[29,3],[30,0],[31,1],
  [32,4],[35,5],[36,0],[37,5],[38,2],[40,4],[43,2],[44,0],[45,5],[46,3],[47,4],[49,2],[50,5],[55,4],[58,6],[59,4],[64,1],[66,6]
];
function getCue(t,cover=false) {
  const b=cover?0:t*142/60;
  const s={t,b,cover,kick:impact('bass',b,5.7),hat:impact('treble',b,7.5),power:impact('energy',b,1.15),
    scene:'intro',mode:0,q:0,a:0,alt:0,flash:0,fade:1,star:0,travel:0,tail:0,heat:0,
    tube:null,word:'',style:0,zoom:1,alpha:1,bend:0,light:0};
  const hit = (d,k=5) => d<0?0:Math.exp(-d*k);
  function title(w,d,duration=2,scale=1) {
    s.word=w;
    const out = ramp(duration-.59,duration,d);
    s.zoom=scale*(.54+.42*ease(d/.46)+.075*d/duration+out*out*1.8);
    s.alpha=ramp(0,.15,d)*(1-ramp(.67,1,out));
    s.bend=.1+.24*out+.1*(1-ramp(.04,.54,d));
    s.light=out+.28*hit(d);
  }
  function extrude(w,age,intoWave) {
    // A punch, a short recoil, then constant acceleration past the type.
    // Distances, rather than projected sizes, are animated during the fly-through.
    const entry=.42+.584*ease(age/.43)-.082*ramp(.43,.91,age)+.044*ramp(.92,1.38,age);
    const drive=clamp((age-1.11)/1.56)**2;
    const pull=ramp(.46,2.64,age);
    const wing=ramp(1.04,2.19,age);
    const lift=intoWave?ramp(6.34,7.93,age):0;
    const release=intoWave?1:1-ramp(7.26,7.98,age);
    const swing=(w==='ALIVE'?1:-1);
    s.word=age<3.35?w:'';
    s.zoom=entry/(1-.977*drive);
    s.alpha=ramp(0,.125,age);
    s.bend=.032+.10*(1-ramp(.10,.72,age))+.044*wing;
    s.light=.27*hit(age)+.16*pull+.5*ramp(1.54,2.37,age);
    s.tube={
      source:w,age,pull,round:ramp(1.94,3.64,age),yaw:0,
      curve:(.008+.206*wing)/s.zoom,
      drift:swing*(.065-.145*ramp(1.12,2.42,age))*(1-ramp(2.43,4.26,age)),
      center:(-.17-.29*ramp(.94,2.14,age)+.05*ramp(2.38,3.74,age))*(1-lift),
      lines:ramp(.40,1.09,age)*(1-.9*lift)*release,
      hoops:ramp(2.62,3.72,age)*(.41+.59*lift)*release,
      surge:ramp(1.53,2.58,age)*(1-ramp(2.71,3.85,age))+.78*hit(age-4,2)+.69*hit(age-5.5,2)
    };
  }
  if(b<44) {
    s.flash=.17*hit(b-40,3)+.32*hit(b-42);
    s.fade=1-ramp(43.84,44,b);
    return s;
  }
  if(b<112 || (b>=188 && b<256)){
    const q=b<112?b-44:b-188;
    const [start,id]=verseCuts.findLast(c=>c[0]<=q);
    s.scene='verse';s.alt=+(b>=188);s.q=q;s.a=q-start;s.mode=id;
    s.star=id===6?.05:.31;s.tail=.03;
    if(id===2||id===3) s.heat=-1;
    const flashCues = [4,11.5,13.5,16,19.5,23,27.5,30,37,46,50,53,57,65];
    for (const f of flashCues) s.flash+=hit(q-f,5.5)*.7;
    if(q>=66){s.star*=1-ramp(66,68,q);s.fade=1-ramp(66,68,q)}
    return s;
  }
  if(b>=324.75 && b<450.5) {
    s.scene='bridge';s.q=b-356;
    if (b<356) {
      s.mode=0;s.a=(b-324.75)/31.25;s.star=.13;
    } else if(b<420) {
      s.mode=1;s.a=(b-356)/64;
      s.star=.22+.67*ramp(381,393,b);
      s.travel=.013*Math.max(0,b-399)**2;s.tail=.04+ramp(400,416,b)*.63;
      s.flash=.25*hit(b-356,3)+ramp(415,420,b)*.45;
    } else {
      s.mode=2;s.a=b-420;s.star=.94+ramp(436,441,b)*.3;
      s.travel=.024*Math.max(0,b-437)**2;
      s.tail=.008+.99*ramp(438,445,b);
      s.flash=.82*hit(b-420,3)+.31*hit(b-444,2);
      s.heat=ramp(437,444,b);s.fade=1-ramp(449,450.5,b);
    }
    return s;
  }
  if(b>=488){
    const q=b-488,n=Math.floor(q/8),d=q%8,fire=+(n<4||n>=6);
    s.scene='chorus';s.mode=4;s.q=q;s.a=d;s.alt=n;
    s.star=1;s.heat=.7*fire;s.travel=q*.18;s.tail=.16;
    if(q>=64) {
      s.mode=5;s.a=q-64;s.travel=64*.18;s.tail=.035;s.heat=.2;
      s.fade=1-ramp(69,75.9,q);
      s.flash=hit(q-64,3)*.33;
    } else {
      const len=d<4?2:4,age=d<4?d%2:d-4;
      const w=d<2?'ALIVE':d<4?'AGAIN':n%4<2?'PARTY&GAME':'PASSION GAME';
      s.tail+= (.74*fire+.24)*Math.max(hit(age,2.2),ramp(len-.72,len,age));
      s.flash=hit(age)*.19*fire;
      title(w,age,len);
      s.bend*=.68;
      s.style=1;
    }
    return s;
  }
  // Vocal pickups precede the band's downbeats.
  s.scene='chorus';
  const start=b<188?116:b<324.75?260:452;
  const q=b-start;
  s.alt=start===116?0:start===260?1:2;
  s.q=q;s.star=.78;s.travel=q*.079;s.tail=.095;s.heat=.47;
  if(q<0) {
    s.mode=0;s.star=.15;s.tail=0;
    s.word='ALIVE';s.style=2;s.zoom=.93+.03*(q+2);s.alpha=ramp(-2.6,-1,q);
    if(s.alt===1) s.alpha*=.43;
    s.light=ramp(-.25,0,q);
    return s;
  }
  if(q>=64 || (q>=32 && start===452)) {
    const a=q-(start===452?32:64);
    s.mode=3;s.a=a;s.tail=.1+.85*ramp(4.5,6,a)*(1-ramp(6.5,8,a));
    s.travel+=.32*Math.max(0,a-4.5);
    const length=start===260?1.1:start===452?4:5.64;
    if(start===260) title('ALIVE',a,length);
    else {
      // Hold the long sung vowel by stretching the recoil, keeping the final
      // acceleration at the same speed as the shorter chorus entries.
      const glide=clamp((a-.44)/(length-1.90));
      const age=Math.min(a,.44)+.77*glide+Math.max(0,a-length+1.46);
      extrude('ALIVE',age,false);
    }
    s.star=1;s.flash=.23*hit(a);
    return s;
  }
  const d=q%32;
  if(d<16) {
    s.mode=1;s.a=d%8;
    extrude(d<8?'ALIVE':'NO TIME',s.a,d>=8);
    const thrust=ramp(1.27,2.49,s.a);
    s.travel+=.54*(Math.floor(q/32)*2+Math.floor(d/8)+thrust);
    s.tail=.06+.29*(1-ramp(.23,.88,s.a))+.61*thrust*(1-ramp(2.49,3.3,s.a));
    s.star=.52+.38*(1-ramp(.65,2,s.a))+.26*ramp(6,8,s.a);
    s.flash=.17*hit(s.a,4)+.25*hit(s.a-4,3)+.2*hit(s.a-5.5,3);
  } else {
    const a=d-16;
    s.mode=2;s.a=a;
    s.travel+=.54*(Math.floor(q/32)*4+2);
    const yaw=ramp(.72,2.75,a)*(1-ramp(13.71,15.63,a));
    const release=1-ramp(15.52,16,a);
    s.tube={source:'NO TIME',pull:1,round:1,yaw,center:0,
      lines:.10*(1-ramp(.02,.5,yaw))*release,hoops:release,surge:0};
    if(a>=7 && a<13.4) {
      const e=a-7;
      s.word=(q>=32||start===452)?'YOU CAN':'NO MATTER';
      s.style=3;s.zoom=.89+.09*ease(e*3)+.025*e/6;
      s.alpha=ramp(0,.39,e)*(1-ramp(5.56,6.4,e));
      s.light=+(e%2>1);
      s.flash=(.12+.22*+(s.alt>0))*hit(e%2,6);
      s.tube.hoops*=1-.62*s.alpha;
    }
    if(a>14.8 && q>48 && s.alt===0) s.fade=1-ramp(14.8,15.7,a);
  }
  return s;
}
