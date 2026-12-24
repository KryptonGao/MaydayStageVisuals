// Cues are in seconds of the supplied live reference. All poses can be
// evaluated at any time, so scrubbing does not alter the choreography.
(() => {
  'use strict';
  const {PI,sin,cos,abs,min,max,floor}=Math;
  const {RED:R,GREEN:G,BLUE:B,PINK:P,GOLD:Y}=Balls;
  const clamp=x=>max(0,min(1,x));
  const ramp=(x,a,b)=>clamp((x-a)/(b-a));
  const s=(x,a,b)=>{let u=ramp(x,a,b);return u*u*(3-2*u)};
  const win=(t,a,b,d=.15)=>s(t,a-d,a+d)-s(t,b-d,b+d);
  const mix=(a,b,u)=>a+(b-a)*u;
  const frac=x=>x-floor(x);
  const beat=t=>(t-.25)*130/60;
  const jump=u=>{u=frac(u);return 4*u*(1-u)};
  const pop=(t,a,n=.36)=>{let u=ramp(t,a,a+n);return 1+(u-1)**2*(3.3*(u-1)+2.3)};
  const hash=i=>frac(sin(i*44.31+9.14)*16435.32134);
  function track(t,pts,smooth=true){
    if(t<=pts[0])return pts[1];
    for(let i=2;i<pts.length;i+=2){
      if(t<=pts[i])return mix(pts[i-1],pts[i+1],(smooth?s:ramp)(t,pts[i-2],pts[i]))
    }
    return pts[pts.length-1]
  }
  const blinks=[1.80,2.60,3.27,3.87,4.37,5.00,5.67,6.27,6.80,8.03,9.27,10.43,11.20,12.07,13.03,14.27,15.47,16.67,17.87,18.67,19.47,20.30,20.90,21.35,22.20,23.33,24.13,24.97,26.47,27.00,28.07,28.67,29.93,30.70,31.57,32.35,33.40,34.33,35.27,36.20,37.13,38.20,39.50,42.07,43.13,44.63,46.17,46.63,48.63,49.53,50.50,51.43,54.27,55.27,56.80,58.73,59.53,63,64.80,66.20,67.83,69.85,70.63,72.28,73,74.90,75.30,77.40,78.50,80.07,81.33,82.53,83.70,85.20,86.83,88.53,89.97,91.33,92.40,94,95.27,96.73,98.13,99.93,101.60,103.27,104.45,124.40,128.85,134.27,135.67,140.77,144.05,148.53,149.37,150.33,151.03,151.87,152.87,154.13,154.67,156.47,157.93,159.20,159.93,161.37,163,164.57,166.13];
  const solo=[104.5,5,106.467,149,108.60,321,112,583,113.93,737,115.567,865,119.3,1070];
  const cuts=[
    [0,R],[21.63,G],[38.51,B],[53.04,P],[56.80,Y],[67.80,B],[75.267,R],[89.933,P],
    [99.933,Y],[104.50,R],[106.467,G],[108.60,Y],[112,P],[113.933,R],[115.567,B],
    [119.73,P],[133.66,B],[148.24,R],[151.20,Y],[155.12,G],[158.35,P],[162.77,R]
  ];
  const turns=[[21.51,21.78,R,G],[38.365,38.666,G,B],[52.90,53.18,B,P],[133.49,133.87,P,B]];
  // Order on the two wings, from house left to house right.
  const formations=[
    [0,        G,Y,R,P],
    [53.04,    B,R,G,Y],
    [56.80,    P,B,R,G],
    [67.80,    G,Y,R,P],
    [75.267,   B,P,G,Y],
    [89.933,   Y,R,B,G],
    [99.933,   G,B,R,P],
    [104.50,   Y,P,G,B],
    [106.467,  P,Y,B,R],
    [108.60,   B,R,G,P],
    [112,      Y,B,R,G],
    [113.933,  G,P,B,Y],
    [115.567,  Y,R,G,P]
  ];
  function sidelines(t){
    for(let i=formations.length-1;i>=0;i--){
      if(t>=formations[i][0])return formations[i].slice(1)
    }
  }
  function lead(t){
    let k=R;for(const [time,who] of cuts){if(t<time)break;k=who}
    return k
  }
  function pose(t,k){
    const b=beat(t),pulse=cos(b*2*PI),nod=.5*sin(PI*b)+.5*sin(2*PI*b);
    let a={yaw:0,pitch:0,look:0,down:0,roll:0,blink:0,spinClock:t*6};
    for(let mark of blinks){
      if(mark>t+.49)break;
      if(mark<t-.49)continue;
      const width=(mark===124.4||mark===128.85)?.39:.123;
      a.blink=max(a.blink,1-s(abs(t-mark),width*.16,width))
    }
    if(t<21.64){
      a.yaw=track(t,[1,.05,2.2,0,3.77,0,4.07,-.364,4.86,-.34,5.16,-.05,6.74,-.02,6.98,.07,7.66,0,8.4,.14,9.28,.07,9.51,.22,10.33,.27,10.71,0,14,0,14.47,-.12,15.55,-.09,16.33,0,16.78,-.29,18,-.31,18.76,0,19.54,-.28,20.36,0]);
      a.pitch=track(t,[3.6,-.02,3.96,.03,4.91,.045,5.15,.224,6.67,.216,6.98,-.014,7.9,-.01,8.55,-.17,9.39,-.06,10.54,-.08,11,.026,13.79,.035,14.45,-.2,15.08,.07,15.95,-.166,16.64,-.026,20.1,-.045]);
      a.pitch+=.067*win(t,10.45,21.38)*nod;
      a.look=track(t,[2,0,3.96,-.91,4.78,-.94,5.08,-.51,6.77,-.8,6.96,.99,10.34,.96,10.64,0,16.65,0,16.85,-1,17.84,-.96,18.42,0,19.68,-1,20.3,0]);
      a.down=win(t,4.91,6.85);a.oh=t>21.42
    }else if(t<38.53){
      a.yaw=track(t,[21.63,.3,22.23,0,24.86,-.016,25.34,-.46,27.56,-.43,28.05,-.345,30.42,-.344,31.6,-.29,32.75,0,35.93,.04,37.63,0]);
      a.pitch=track(t,[21.65,-.19,22.64,-.04,24.88,-.028,25.3,.153,27.79,.17,28.07,-.172,30.36,-.174,32.57,-.04,37.77,-.012]);
      a.look=-win(t,24.93,32.52);a.open=win(t,30.41,38.16,.08);a.oh=t>=38.16;
      a.pitch+=win(t,30.35,38.3)*.132*sin(b*PI)
    }else if(t<53.05){
      a.worry=t<45.66;
      a.yaw=track(t,[38.44,.31,39.08,.095,39.47,.086,39.96,-.145,41.95,-.125,42.45,.227,43.39,.245,43.85,.006,45.69,.006,46.39,-.077,47.08,0]);
      a.roll=win(t,39.75,42.1)*.077-win(t,42.36,43.56)*.068;
      a.look=3.9*a.yaw;a.down=win(t,39.03,45.47)*.43;
      a.pitch=track(t,[38.63,0,40.4,.072,42.18,.081,43.4,.057,44,-.014,45.56,.016,45.77,.17,45.98,-.34,46.21,.096,46.38,-.195,46.61,.06,46.85,-.036]);
      a.pitch+=.075*win(t,46.87,53.1)*sin(b*PI);a.roll+=.065*win(t,46,52.79)*sin(PI*b*.5);
    }else if(t<56.8){
      a.look=win(t,53.36,54.23)-win(t,55,56.53);
      a.yaw=a.look*.21;a.pitch=.034*sin(b*PI)
    }else if(t<67.8){
      a.tooth=true;
      a.yaw=track(t,[56.8,0,58.52,0,58.91,-.34,59.49,-.405,59.87,.31,60.43,.446,62.54,.384,63.25,.028,64.69,.015,65.23,.021]);
      a.look=clamp(abs(a.yaw)*3)*Math.sign(a.yaw);
      a.pitch=.195*win(t,59.44,59.86,.23)+.082*nod*win(t,63,67.95);
      a.roll=.049*win(t,64,67.6)*sin(PI*b*.5)
    }else if(t<75.267){
      a.large=true;a.yaw=.43*win(t,70.86,72.25,.245)-.094*win(t,68.3,69.5);
      a.pitch=.095*nod-.19*win(t,70.76,71.8);a.look=a.yaw*2;a.roll=.03*sin(PI*b)
    }else if(t<89.933){
      a.spiral=t<77.4;a.oh=a.spiral;a.open=win(t,77.42,78.56,.09);
      a.yaw=-.355*win(t,81.44,84.29,.24)+.097*win(t,85.18,86.28);
      a.pitch=.061*nod+.091*win(t,82.46,83.62);a.look=-win(t,81.38,84.31)+win(t,85.22,86.24);
      a.roll=.047*sin(PI*b*.5)
    }else if(t<99.933){
      a.open=win(t,89.96,93.98,.075)+win(t,98.16,100,.084);
      a.look=win(t,93.89,95.3)-win(t,95.3,98.15);
      a.yaw=.25*a.look+.092*sin(PI*b*.5);a.roll=.038*sin(PI*b*.5);a.pitch=.086*nod
    }else if(t<104.5){
      a.look=win(t,99.86,101.71)-win(t,101.73,103.39);
      a.yaw=.366*a.look;a.pitch=.031*nod
    }else if(t<119.73){
      a.roll=track(t,solo,false)*PI/180;a.oh=k===R;a.open=1;a.spiral=true;
      a.pitch=.06*nod;a.yaw=.048*sin(b*PI)
    }else if(t<133.66){
      a.yaw=.604+.08*sin(b*PI*.5);a.pitch=-.244+.103*sin(PI*b)-.169*win(t,120.31,122.22);
      a.look=1;a.down=-.5;a.open=win(t,124.67,134,.102);a.roll=.035*sin(b*PI)
    }else if(t<148.24){
      a.club=true;a.spiral=t>140.8;a.open=win(t,144.08,148.5,.13);
      a.roll=.089*sin(b*PI*.5);a.pitch=.067*nod;a.yaw=.04*cos(b*PI);
      a.look=.88*sin(PI*b*.25);a.down=-.24
    }else{
      a.oh=(t>=150.97&&t<151.23)||(t>=154.75&&t<155.2);
      a.tooth=k===Y&&!a.oh;a.open=win(t,158.21,162.33,.09);
      a.yaw=.284*win(t,155,156.51)-.316*win(t,160.58,162.37);
      a.look=a.yaw*2.5;a.pitch=.048*nod*(1-s(t,163.45,164.36))
    }
    return a
  }
  function center(t){
    for(const [st,en,from,to] of turns){
      if(t>=st&&t<en)return [from,{...pose(st-.04,from),turn:s(t,st,en),next:to,enter:pose(en+.04,to)}]
    }
    const id=lead(t);return [id,pose(t,id)]
  }
  function side(t,k,i,extra={}){
    const b=beat(t),v=t+i*1.32;
    let u=frac((v+hash(k+i)*3)/2.61);
    const blink=1-s(abs(u-.5),.006,.047);
    return {yaw:(i<2?.22:-.22)+.16*sin(v*1.86),pitch:.107*cos(PI*b+i),look:sin(v*2.31),roll:.118*cos(PI*b*.5+i),blink,open:win(frac(b*.25+i*.34),.26,.73,.09),tooth:k===Y,...extra}
  }
  window.Dir={beat,lead,center,pose,side,sidelines,s,win,clamp,pop,hash,track,mix,jump,frac,ramp}
})();
