'use strict';
Stage.show=(()=>{
  const {pass,paint,add,alpha,tex,ramp,ease,beat}=Stage;
  const room=pass(`
    uniform sampler2D wall;
    uniform float zoom,blend;
    void main(){
      vec2 p=v-.5;
      vec2 q=p/zoom+.5;
      vec3 a=texture2D(wall,q).rgb;
      float side=abs(q.x-.5);
      float flutter=noise2(vec2(time*.54,p.x*8.))+.42*kick;
      a+=a*vec3(.043,.041,.16)*flutter;
      float spot=sat(1.-abs(side-.162)*5.);
      a+=vec3(.088,.028,.069)*spot*flutter;
      vec2 cell=q*vec2(115.,64.)+vec2(time*.27,-time*.42);
      float star=hash21(floor(cell));
      vec2 h=fract(cell)-.5;
      a+=vec3(1.,.71,.83)*pow(star,53.)*exp(-42.*dot(h,h))*(.5+.5*sin(time*2.+star*614.));
      gl_FragColor=vec4(a,blend);
    }`,{wall:null,zoom:1,blend:0},alpha);
  const album=pass(`
    uniform sampler2D night,wide,original;
    uniform float printEdition,title,hold;
    void main(){
      vec3 c;
      if (printEdition>.5){
        // The central square uses the Apple Music master itself. Only the
        // lateral strips and a narrow joining margin use the outpainting.
        vec2 local=vec2((v.x-.5)*1.77777778+.5,v.y);
        vec2 sideUV=vec2((367.1+938.3*local.x+3.*(1.-v.y))/1672.,1.-(1.-v.y)*.992);
        vec3 extension=texture2D(wide,sideUV).rgb;
        float seam=smoothstep(.002,.014,min(local.x,1.-local.x));
        c=mix(extension,texture2D(original,local).rgb,seam);
      }else{
        c=texture2D(night,v).rgb;
        vec2 xy=v*vec2(1.,-1.)+vec2(0.,1.);
        float label=(1.-smoothstep(.443,.467,xy.x))*(1.-smoothstep(.265,.293,xy.y));
        label*=smoothstep(.046,.1,xy.y)*smoothstep(.066,.118,xy.x);
        vec3 a=texture2D(night,vec2(v.x,.938),2.).rgb;
        vec3 b=texture2D(night,vec2(v.x,.714),2.).rgb;
        vec3 sky=mix(a,b,sat((xy.y-.068)/.219));
        vec2 star=xy*vec2(135.,76.);
        sky+=vec3(.41,.68,1.)*pow(hash21(floor(star)),38.)*exp(-81.*dot(fract(star)-.5,fract(star)-.5));
        c=mix(c,sky,(1.-title)*label);
        float windows=sq(1.-v.y)*smoothstep(.25,.74,c.r);
        c+=vec3(.14,.052,.014)*(.35*kick+hold)*windows;
        c+=vec3(.009,.044,.061)*hold*smoothstep(.52,.95,c.b)*(1.-label);
      }
      gl_FragColor=vec4(c,1.);
    }`,{night:null,wide:null,original:null,printEdition:0,title:1,hold:0},alpha);
  const blackout=pass(`
    uniform float start,dir;
    void main(){
      float a=smoothstep(start-.12,start+.12,v.x);
      gl_FragColor=vec4(.001,.002,.008,mix(a,1.-a,dir));
    }`,{start:0,dir:0},alpha);
  const breakLights=pass(`
    uniform float u,y;
    void main(){
      float x=v.x+u*5.2;
      float gl=smoothstep(.75,1.25,x)*(1.-smoothstep(2.1,2.93,x));
      vec3 c=vec3(.01,.25,.77);
      float a=abs(fract(x*.91+.19)-.5);
      float b=abs(fract(v.y*.94+.54)-.5);
      c+=vec3(.055,.62,.55)*exp(-4.*a)+vec3(.42,.44,.31)*exp(-12.*b);
      c+=vec3(.71,.83,.84)*exp(-14.*a);
      c+=.2*noise2(vec2(floor(x*3.),floor(v.y*6.)));
      float ray=abs(x-4.57);
      c=c*gl+vec3(.03,.66,1.)*exp(-6.*ray-105.*abs(v.y-y));
      c+=vec3(.23,.89,1.)*exp(-13.*ray-220.*abs(v.y-y));
      gl_FragColor=vec4(c,1.);
    }`,{u:0,y:0},add);
  function bridge(t){
    const start=[133.053,134.163,135.806,136.84,137.575];
    for(let i=0;i<start.length;i++){
      const u=(t-start[i])/.95;
      if(u<0||u>1)continue;
      if(i===4&&u<.61)continue;
      paint(breakLights.set('u',u).set('y',[.83,.28,.78,.45,.4][i]));
    }
  }
  // Night skyline catches each sustained 你. Let the last chord decay
  // without any more pulses. The print edition stays completely still.
  function skyline(t){
    const lift=(n,end)=>ease(beat(n-.5),beat(n),t)*(1-ease(beat(n),end,t));
    return .68*lift(256,beat(258.5))+.86*lift(260,beat(262.5))+lift(264,198.58);
  }
  return function show(t,poster,print){
    Stage.begin(t);
    if(poster){
      Stage.city(116,true);Stage.streaks(true);Stage.billiards(27,true);
      Stage.finish({poster:true,bloom:1.16});
      return;
    }
    let flash=0,fade=1,bloom=1.02,tint=[1,1,1];
    if(t<89.64){
      Stage.billiards(t);
      fade=.15+.53*ease(0,8.5,t)+.32*ease(8.84,9.5,t);
      if(t>=88.4)Stage.trail.collision(t);
      bloom=.71;
    }else if(t<132.3||t>138.04&&t<144.56){
      Stage.city(t); Stage.streaks(false);
      if(t>=131.84&&t<=132.3) paint(blackout.set('start',1.15-ramp(131.84,132.27,t)*1.32).set('dir',0));
      if(t>=138&&t<138.5) paint(blackout.set('start',1.14-ramp(138.04,138.46,t)*1.28).set('dir',1));
      if(t>=144.29)paint(blackout.set('start',1.18-ramp(144.29,144.55,t)*1.31).set('dir',0));
      bloom=1.36;
    }else if(t<beat(203)) {
      if(t>132&&t<138.1)bridge(t);
    }else if(t<beat(248.25)){
      const blend=ease(beat(233.7),beat(234.3),t);
      if(blend<1) Stage.city(t);
      if(blend>0){
        const zoom=1+.44*Math.pow(ramp(beat(234),beat(248),t),2.7);
        paint(room.set('wall',tex.studio).set('zoom',zoom).set('blend',blend));
        Stage.trail.studio(t);
      }
      fade=ease(beat(203),beat(204),t);
      bloom=1.05-.37*blend+.13*Stage.pulse.value;
    }else{
      paint(album.set('night',tex['cover-night']).set('wide',tex['cover-wide']).set('original',tex['cover-original'])
        .set('printEdition',+print).set('title',ease(beat(251.75),beat(252.25),t)).set('hold',skyline(t)));
      bloom=print?0:.32+.17*skyline(t);
    }
    if(t>89.16&&t<90.5){
      flash=ease(89.16,89.29,t)*(1-ease(89.78,90.47,t));
      const a=ease(89.39,89.92,t);
      tint=[1-.12*a,1-.053*a,1];
    }
    if(t>=beat(246)&&t<beat(251)){
      flash=ease(beat(246),beat(248),t)*(1-ease(beat(248.5),beat(251),t));
      tint=[.89,.92,1.];
    }
    Stage.finish({bloom,flash,fade,tint});
  };
})();
