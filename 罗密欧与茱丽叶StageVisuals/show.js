(() => {
  "use strict";
  const {sin,cos,PI,min,max,abs,floor,exp}=Math;
  const tau=2*PI;
  const clamp=x=>min(1,max(0,x)), smooth=x=>clamp(x)**2*(3-2*clamp(x));
  const mix=(a,b,f)=>a+(b-a)*f;
  const bump=x=>exp(-x*x);
  const CHALK=0,CRIMSON=1,BLACK=2,NEON=3,INK=4;

  // A pair of stems weave over and under each other. Each main stalk has
  // smaller, independently curved filaments in the same coordinate frame.
  function duet(g,t,a,hero,prologue,early){
    const {beat,kick,snare,energy,pulse}=a;
    const beatLift=.046*kick+.024*snare+.027*pulse;
    const open=hero?0:smooth(t/4.55);
    const move=hero?0:t*(prologue?1.68:2.03);
    const breath=.79+.13*sin(t*2.16)+.23*energy;
    let scale=hero?1:breath+beatLift;
    if(early)scale*=1-.25*smooth((beat-92)*.19);
    const stems=hero||early?10:8;
    for(let i=0;i<stems;i++){
      const half=i%2,group=i>>1,sign=half?1:-1;
      let material=half===0?CHALK:CRIMSON;
      if(prologue)material=CHALK;
      if(early&&group>=1)material=group===2&&half?CRIMSON:CHALK;
      let off=(hero?[0,.12,.22,.34,.5]:[0,.088,.146,.214,.29])[group], rad=[.047,.019,.010,.005,.0024][group];
      if(!hero)rad*=[.67,.96,1.09,1.23,1.03][group];
      const speed=move*(1.58+.38*half+group*.08);
      const drift=hero?0:sin(.64*move+i*.86);
      const phase=3.69*group+half*.66;
      const pass=((move*.52+i*.19)%3)*2-3;
      g.stem(288,group<2?16:10,material,u=>{
        const x=(u*2-1)*2.55;
        const flow=x-.18*speed;
        const turn=flow*5.03+phase+.86*sin(2.7*x+move*.83)+move*2.35;
        const w=x*(2.98+.28*open)+.32*sin(3.2*x+.18+move)+sign*.14;
        const coverY=.314+sign*(.261*sin(w)+.084*sin(1.9*x+.1))+.052*sin(2.8*x+.38);
        const front=.14*sin(x*6.73+speed+phase);
        const arc=sin(4.54*x+speed+1.3*drift+.48*sin(1.8*x+move)+group*.4);
        const cross=sin(2.76*x-move*.83+.7*half+.34*group);
        const sway=.119*sin(2.1*x+move*1.31)+.071*sin(x*3.4-move*.61);
        const wave=scale*(sign*(.235*arc+.151*cross)+sway)+.008*sin(11.*x+speed*2);
        const noise=hero?0:bump((x-pass)*2.1)*((early?.017:.011)+.014*snare)*(sin(x*99+move*11)+.52*sin(x*57+move*4));
        let y=mix(coverY,wave,open)+sin(turn)*off*(hero?.56:.61)+noise;
        let z=mix(sign*.24*cos(w)+.14*sin(3.3*x),front+sign*(.21*cos(x*3.41+speed)+.12*sin(x*2.25-move)),open)+off*cos(turn)*1.45;
        let thick=rad*(1+.24*sin(x*3.3+speed+phase)+.1*cos(x*5.71-move+phase));
        let l=hero?1:(.88+.15*energy+.08*pulse+.042*snare);
        if(hero){thick*=1.02+.22*cos(x*2.1);l*=1-.52*smooth((abs(x)-.92)*1.1);}
        if(prologue&&!hero)l*=.12+.88*smooth((t-.04)*.87-abs(x)*.13);
        if(early&&material===CRIMSON)l*=1.12;
        if(!hero){
          thick*=1+.085*sin(34*x+phase+move*6.2)+.052*cos(87*x+move);
          y+=.0036*sin(88*x+move*7+phase);
        }
        return [x,y,z,thick,l];
      },(hero?[28,17,8,0,0]:[42,26,16,4,0])[group],i+1.48,group===0?1.16:1.44);
    }
  }

  // Isolated vertical flare before the opening riff.
  function ignition(g,t,a){
    let p=a.beat-24;
    const size=1-.77*smooth((p-5.4)/2.25);
    for(let i=0;i<6;i++){
      let r=1+(i>>1)*.31, sign=i%2?1:-1;
      g.stem(200,14,p>6.9?NEON:CHALK,u=>{
        let y=(u-.5)*3.8, x=.15*sign*sin(y*3.25-t*3.73+i*.14);
        let d=i*2.8+y*6.3-t*1.4;
        return [(x+.041*sin(d)*r)*size,y,sign*.19*cos(y*3.25-t*3.73)+.084*cos(d),.039*size/r,.96];
      },14,i*1.13+6,.86);
    }
  }

  function rings(g,b,factor=1){
    if(b<0||b>3.3)return;
    for(let i=0;i<4;i++){
      const t=b-i*.325;
      if(t<0||t>2.15)continue;
      let r=.07+t*1.08;
      for(let j=0;j<3;j++){
        g.stem(180,10,NEON,u=>{
          let a=u*tau, w=a*7+j*2.1+b*3.6, radius=r+.043*sin(w)*min(1.,t*3);
          return [radius*cos(a),radius*sin(a),-.51+.17*cos(w),j===0?.03:.013,factor*min(1,t*6,4*(2.15-t))];
        },17,j+i+7,1.14);
      }
    }
  }

  // Logarithmic depth spiral. Thick barbed black vines, red silhouettes and
  // fine wires share a travelling twist, with a different camera for each refrain.
  function spiral(g,shot,b,a,ink=false){
    const dir=[8,11].includes(shot)?-1:1;
    const spin=shot===8?1.33:shot===12?1.17:1;
    const t=(b+.8)*dir*spin;
    const roll=.641*t+.37*sin(.91*t)+shot*1.4;
    const zoom=1+.09*a.kick+.055*a.snare+.068*a.pulse+.125*sin(t*.56);
    const layers=shot===12||shot===8?4:3;
    const tilt=ink?1:.76+.071*sin(.4*t);
    const cx=.071*sin(t*.52),cy=.056*cos(t*.61);
    for(let i=0;i<layers*3;i++){
      const arm=i%layers,detail=floor(i/layers);
      const phase=tau*(arm/layers)+.31*sin(arm*7+t*.42);
      let material=ink?INK:BLACK;
      if(!ink&&detail===2)material=shot===12&&arm===0?CHALK:CRIMSON;
      let thick=[.091,.032,.012][detail]*(1+.34*sin(arm*3.81+.94));
      if(ink)thick*=.59;
      g.stem(247,detail===0?16:10,material,u=>{
        let log=-3.75+u*5.22;
        let r=exp(log);
        let spiral=log*(1.56+.12*sin(t*.213+phase))-.81*r/(.86+r);
        let angle=phase+roll+spiral+.19*sin(log*2.7+t*.86+arm*1.7)+.072*cos(log*4.-t*.3+i);
        let curl=log*4.3+t*1.69+arm*1.67+detail*.6;
        let sep=detail===0?0:detail===1?.172:.284;
        angle+=sep*sin(curl*.83);
        let dist=r*(1+.124*cos(3.1*log+t*.69+arm)+.06*sin(curl)+sep*.34*cos(curl));
        let depth=-.62+u*.9+dist*(.27*sin(angle+arm)+.1*cos(curl*1.1)+sep*cos(curl));
        let swell=ink?0:.072*bump((log+.93)*.91);
        let radius=(.023+swell+r*.9)*thick*(1+.25*sin(log*2+t*.83+i)+.15*cos(curl));
        let x=dist*cos(angle)*(ink?1.06:1.25), y=dist*sin(angle)*tilt;
        if(ink){
          x+=.14*sin(3.13*y+b*.73)*dist;
          y+=.17*sin(3.1*x-b*.9)*dist;
        }
        return [cx+x*zoom,cy+y*zoom,depth,radius*zoom,detail===2?1.02:1.08];
      },detail===0?36:detail===1?16:0,2.32+i,detail===0?.88:1.02);
    }
  }

  // Two superposed, travelling traces. The narrow secondary crest is offset
  // from the first, so that the two colours can slip in and out of phase.
  function pulseLine(g,b,a,lights){
    for(let i=0;i<7;i++){
      let red=i<3,j=red?i:i-3;
      const gain=red?lights.redGain:lights.whiteGain;
      if(gain<.018)continue;
      const flow=(red?b*.18:-b*.29)+(red?.34:.72);
      const grow=.76+.21*cos(b*1.57)+.09*a.kick+.055*a.snare;

      g.stem(688,12,red?NEON:CHALK,u=>{
        let x=(u-.5)*4.29;
        let q=x+j*.009*sin(7.1*x+b*2.8+j*5);
        let m=q*.9+flow;
        let id=floor(m+.5),v=m-id;
        let d=.5+.47*cos(id*4.2+b*.41);
        let w=(red?.126:.158)*(.89+.23*d);
        let peak=-sin((v+.005*j)/w*3.65)*bump(v/w*1.51);
        let bend=.32*bump((v+.129)*19)-.31*bump((v+.09)*25);
        let env=red?.22+.64*bump((x-.44*sin(b*.75))*2.6):.36+.66*d;
        let y=(peak+.4*bend)*env*grow;
        const spin=x*8.31+j*2.1+b*2.21;
        y*=red?.79:1.04;
        y=y*(.95+.14*sin(spin))+.014*(j+.55)*sin(spin)*(.18+.87*abs(y))+(red?0:.004);
        let z=(red?-.17:.1)+j*.039*cos(spin);
        y=.87*Math.tanh(y/.87);
        let strength=red?.98+.075*a.pulse:1.04;
        const front=red?x:-x;
        strength*=.12+.88*smooth((1.22+.71*sin(b*.81+j*.1)+front)*3.7);
        return [x,y,z,(j===0?.0112:.0049)*(1+.49*abs(peak))*(red?1:clamp(strength*2-.15)),strength];
      },j<2?28:0,i*1.73+16,1.19);
    }
  }

  function cuts(g,b){
    if(b<3.6||b>29.8)return;
    for(let i=0;i<5;i++){
      let x0=sin(i*2.81+b*.33)*1.93, slope=.64*sin(i*3.87+b*.417);
      if(b>16 && i<2)continue;
      g.stem(14,10,NEON,u=>{
        let y=(u-.5)*3;
        return [x0+y*slope,y,-1.28,.034+.018*sin(b+.99*i),1.12];
      });
    }
  }

  function coda(g,b,a){
    const converge=smooth((b-21.35)/2.65);
    const release=smooth((b-24.3)/5.1);
    const xList=[-1.224,-.809,0,.809,1.224];
    const live=.51+.32*a.energy+.38*a.snare+.16*a.pulse;
    for(let i=0;i<5;i++){
      let home=xList[i], r=1-converge, sign=home<0?-1:1;
      if(r<.001&&i!==2)continue;
      for(let j=0;j<4;j++){
        g.stem(228,12,NEON,u=>{
          const y=(u-.5)*3.47;
          const p=y*5.09-b*1.29+.24*sin(i*1.75);
          const wave=sin(p)*.71+sin(p*3.94+b)*.27+.38*cos(p*7.51+b*4.2);
          const coarse=sin(p*.94+j*1.62)+.44*cos(p*6+b*3.2);
          let width=(.056*wave+.036*coarse)*live;
          let x=home*r+width;
          if(i!==2){
            x+=sign*(.485*abs(home)+.036*j)*sin(y*(4+7*converge)+PI*.5)*sin(converge*PI);
          }
          let size=(.018-.0033*j)*(i===2?1:r);
          return [x*(1-.76*release),y,.11*cos(p+j),size*(1-.78*release),1];
        },21,3.1*i+j+4,.82);
      }
    }
  }

  // Measured from the center LED in 参考.MP4 at 30 Hz. Each hex digit is one
  // normalized layer level. No live video frames or audio are used for playback.
  const levels={
    opening:
      "9975547ccd899bc86dcc8abdd77acc855deb9fffaccde56bffcdfff9bbce46aeea8ede7abab35aeebdfffccddd46ceeb" +
      "aeffbcdde47aeeeabcda8bcd45aeeb8effcdedf5aadfb8fffdeeee359ee97deff5cde86cde94ffff9deff36bff49efb4" +
      "edee59ce87cbe94ddee2bbee8eefb4edee2b6229ff533f9441b6328dd337dc332b5336dd453fd433c64329b754ed8437" +
      "b432dd9537c55359333ed9629f6636a332fc9636956",
    white:
      "aee9b77b6aaff8dcffad5b75ebff8ddffad5898eaf9efffce67d6aaffdd8ffbd57b59affcc8cf7d97c599ddac8ffbd57" +
      "b599ffbc7eead68c6eabff8cbea95aa7c9bf8ddffcb6bb8d7bf8fdefca6dd8f8df9eeffb95aa7d9bf8ccffba68c6dabe" +
      "7cccf7bacc8e7bf8ddffb957b5dabfcc7ffbd97b68adfcc9ffcd97b69befdc9cfada7c68bffffadfa7c7abc9af9deffc" +
      "99ab8b78d8bd8eb7d7bb6a7dfaedffb856b5d9bf7cdffcd57c5d9ae7bceebc57bb596e7fcbda95bb7c99d7bbeea957a5" +
      "c9bf7cceea94aa5c89d69affb956b5d9bf8ddffb956b59e7ffb7ea6c6bb59bffdd7fa6c7bb596ebbe6d96c6aa596eabe" +
      "7dd676aa7b5dd6aadd8b4964baeea66ee687bb886ea7fbff685a68d7fdcceeab469478cc9a6eead97b589eebb7dd9b46" +
      "a488ddabe7dd68aa6a59c6ebad698aa686ae7ebad698bb7d6af7fdcf688aa676eeaeaad687aa675cc9c59cc64694b89c" +
      "9a6dd9a4694b89d6a9dd9a6584589aa699cc7a4964b9dd6a8cb874a64c9ccac6ca8c8686b6ca7daee995977c6eb8f9dd" +
      "6a7677b6db7d9dd795874b9dd7b6ca7a596101101d711ff22dbb51",
    red:
      "2ffeecde5a87732566bd6fc6a55533344bd6ccefd9455988f6ef7fd77543998a4cf6c956541444dcde6ccaa863777c5c" +
      "d5b988744ccae6cd6db78831688b6ffdec76232334a7ffde5773459cbf6ffff689432667a6eeceb65233888a5df6eb76" +
      "4445539aeeca467233aa9b5cd6a855433888fccf8deeeb85bbafcbf8cb77663554efffbbb886218b85ddffbb55223334" +
      "8ccef69345475665aadd6a354233887b5bf7fc89367bb9f6cf5eb89454666b5cdd5737376788a5ddca96622255695df5" +
      "da6ac8cffffffffffffffffffffffbfe77445997a6be6bb33302655fdff8c899772985dcff59333453764cbcc5945410" +
      "1554abbbac477224668a5cb5c677633774abdda9487437aa5a6fddf48653555d5bc4a97764255667bd59811121556c4b" +
      "c4984430004439bbaa47721234379dda93431226738afebc566476794abffde44442233378aa9936654367734ab4a843" +
      "332887c5ab5b844123336885a74b67712333ac4ba4a55521677894ba47666411247b96c9d698547aacd5fd8b56643466" +
      "4bbac9b63321355485bb59666232458a6b50fffff2fff26ff211ff",
    traceW:
      "87affaa942757bbfc88ffff96cfffff9dffffe8ffcfcbf488dd676477244672311021111111121110023212222221225" +
      "4594b777aea6f9cc5b6fa9d5ff6a8bb995c8495bb597b76a2a63d7cc284fa9e4ee5a8dd884e87a3a9354466212110011" +
      "12222112114272594844e9b77fdf8cfcfffffffffef99fbe77a8e4483651734221422121010002210121101002122111" +
      "2022211112011122022332743a8ee48affcc8fcdfcffeffffffeffcc8fc7e8cc37395472532211111111111111111111" +
      "111111111111111032243561447726218795e94feff7ceffffefefbffff8ff7dbee993995725a2546633144211111111" +
      "1111111111111111111111111111111111111111122331533123252254884a49b5abb655aae79cbffffccfffddbcbf6f" +
      "b5dbff8b9bbbcddba9accfbd79a8f88f9a55b5d48c494476b376372241111111111111211328563996c99d488eeaa59c" +
      "5fbbfa84ddab3682a76954155352231111111111111111111111111111111111111111111111111111111111241645a3" +
      "56bb7f48c47afa4d9eebf5d83c9dd8659777874114111f211f12ff823941222312",
    traceR:
      "ffd44332211111212211111111120121112111110002211111002001212133242621747713366452a67b2d82d8cc773b" +
      "99b7dbabeedbfeff9daecce7ee6aacc997999ba89a7978999aabadcceffffffeffffffffffffffdeecbbbbb99aa9a9b9" +
      "8b6aa57677466776aaccaccaacdf9ddab99cbba9bacc9fddccddaccaa877555887685a6778a89988999aa99abbbbbaab" +
      "9aa9a889988a78a57667676677988bbdddeebeddeaddacdeeeeffffecfebfcddab7da9c4a639599662c89d5cc487aa8a" +
      "4c85ebfffefffffffffffffeddffffd7baa7dc9cdccbeeffffffffaffde79a7989998aaaa79747435555866759749678" +
      "778888888877a999999aa998888789999bccbcbcbb989998abbcdeccdbcc9c9ac9cdda9adef9df8b88dccbbcccadcc7b" +
      "a7a8997888866477787556675787977a9977a8c9bdbcbba8786674643737735246122664254a896ddaebbe6abeecc7ad" +
      "6ca8a87177571361421212144240240311311256231552522512237736aa8a98899889899ddceedcd99878899aaabcad" +
      "ccbbcbbcdaacccbcaaa997975867766565ccfffffffff1fff1ff218a8237544412"
  };
  // A short symmetric envelope rounds off single-frame zoom jumps on drum hits.
  // Sampling around the audio time keeps the same result after scrubbing in either direction.
  function motionSignal(t){
    const signal=SONG_SYNC.sample(t);
    let kick=0,snare=0,pulse=0,energy=0;
    for(let i=-3;i<=3;i++){
      const v=i===0?signal:SONG_SYNC.sample(max(0,t+i/60));
      const w=(4-abs(i))/16;
      kick+=v.kick*w;snare+=v.snare*w;pulse+=v.pulse*w;energy+=v.energy*w;
    }
    return {beat:signal.beat,kick,snare,pulse,energy};
  }
  function measure(track,progress){
    return parseInt(track[Math.min(track.length-1,floor(clamp(progress)*track.length))],16)/15;
  }
  function exposure(beat,frame,cover){
    let whiteGain=1,redGain=1,warmth=.33;
    if(!cover){
      if(beat<24.8){
        const w=beat<0?[.79,.85,.97,.63,.71][frame%5]:measure(levels.opening,beat/24.8);
        whiteGain=.085+1.12*w;
        warmth=.04+.92*w*w;
      }else if(beat<32){
        whiteGain=[1.08,1.08,.81,.74,.93][frame%5]; warmth=.76;
      }else if(beat>=64&&beat<126.82){
        const p=(beat-64)/62.82;
        const w=measure(levels.white,p),r=measure(levels.red,p);
        whiteGain=.088+1.028*w;
        redGain=.08+1.06*r;
        warmth=.025+.31*w;
      }else if(beat>=160&&beat<224){
        const p=(beat-160)/64;
        const w=measure(levels.traceW,p),r=measure(levels.traceR,p);
        whiteGain=1.12*smooth((w-.09)*1.6);
        redGain=1.12*smooth((r-.09)*1.57);
        warmth=.84;
      }else if(beat>=416){
        redGain=[.96,.98,.92,.87,.93][frame%5];
      }else{
        redGain=[1,.96,.79,.85,1][frame%5];
      }
    }
    return {whiteGain,redGain,warmth};
  }
  window.Concert=class{
    constructor(canvas){
      this.g=new window.ThornRenderer(canvas,window.wallShader);
      this.reducedFlashes=false;
    }
    resize(w){this.g.resize(w);}
    render(time,cover=false){
      const g=this.g;
      g.reset();
      if(cover)time=0;
      const live=SONG_SYNC.sample(time);
      const {beat}=live;
      const shot=floor(beat/32);
      // The reference's 30 Hz samples control brightness only.
      const lightFrame=floor(time*30+.00001);
      const a=motionSignal(time);
      const b=beat-shot*32;
      const {kick,snare,pulse}=live;
      const impact=.49*kick+.32*snare+.40*pulse;
      const lights=exposure(beat,lightFrame,cover);
      const panels={...window.wallCues(shot,b,live),time,b,impact,air:.18,warmth:.56,cover:+cover,tail:0};
      if(this.reducedFlashes&&!cover){
        // Smooth short dips without bringing back a trace that's been cut.
        for(const key of ["whiteGain","redGain","warmth"]) lights[key]=0;
        for(let i=-6;i<=6;i++){
          const level=exposure(beat+i*SONG_SYNC.bpm/1800,Math.max(0,lightFrame+i),false);
          const weight=(7-abs(i))/49;
          for(const key of ["whiteGain","redGain","warmth"]) lights[key]+=level[key]*weight;
        }
        panels.accent*=.38;
      }
      const opts={panels,time,cover:+cover,light:1,glow:.38,shift:0,fade:1,...lights};
      if(cover){
        duet(g,0,a,true,false,false);
        panels.air=.62;panels.warmth=.92;
        opts.glow=.28;
      }else if(beat<32){
        panels.warmth=.07;panels.air=.21;
        if(beat<24.8)duet(g,time,a,false,true,false);
        if(beat>=24.8&&beat<31.57)ignition(g,time,a);
        if(beat>=30.97&&beat<31.57){
          panels.code=3;panels.width=.118;panels.count=1;
        }
        if(beat>=31.57)spiral(g,1,b-32,a);
        opts.fade=smooth(time/.6);
        opts.glow=.31+.14*opts.whiteGain;
      }else if(shot===2||shot===3){
        duet(g,time,a,false,false,true);
        rings(g,beat-93.1);
        opts.glow=.32;
        if(beat>126.82){
          Object.assign(panels,{code:9,width:.78,height:.33,count:10,accent:.75});
          opts.light=1-smooth((beat-126.82)*2.5);
        }
      }else if(shot===5||shot===6){
        pulseLine(g,a.beat-160,a,lights);
        rings(g,beat-189.3);
        panels.warmth=.91;panels.air=.12;
        opts.glow=.74;
      }else if(shot===9||shot===10){
        spiral(g,shot,a.beat-288,a,true);
        if(shot===10)cuts(g,b);
        opts.light=.95;opts.glow=.24;panels.air=.06;
      }else if(shot>=13){
        const end=beat-416;
        coda(g,a.beat-416,a);
        opts.glow=.74;panels.warmth=1;panels.air=.23;
        panels.tail=smooth((end-23.7)*2.7);
        opts.fade=(1-smooth((time-198.13)/1.76))*smooth(end*3.15);
      }else{
        spiral(g,shot,b,a);
        panels.air=.08;panels.warmth=1;
        opts.light=.96+impact*.22;
        opts.glow=.22+.07*kick;
        if(shot===12)opts.fade=1-smooth((b-31.3)*2.1);
      }
      g.draw(opts);
    }
  };
})();
