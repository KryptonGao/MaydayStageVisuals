(() => {
  'use strict';
  const {PI,sin,cos,pow,max,min,floor,abs,sqrt}=Math,TAU=PI*2;
  const {RED:R,GREEN:G,BLUE:B,PINK:P,GOLD:Y,palette,ball,sprite}=Balls;
  const {beat,lead,center,pose,side,sidelines,s,win,clamp,pop,hash,track,mix,jump,frac,ramp}=Dir;
  const W=1920,H=1080,mid=960;
  let c,pics,b,throb;
  const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
  const cover=(color,a=1)=>{if(a<=.001)return;c.save();c.globalAlpha*=min(1,a);box(0,0,W,H,color);c.restore()};
  const oval=(x,y,w,h,color)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);c.fill()};
  const round=(x,y,w,h,r,color)=>{c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()};
  const grad=(x,y,x1,y1,colors)=>{
    const f=c.createLinearGradient(x,y,x1,y1);
    colors.forEach((co,i)=>f.addColorStop(i/(colors.length-1),co));return f
  };
  function glow(x,y,w,h,color,a=1){
    if(w<=0||h<=0||a<=0)return;
    c.save();c.translate(x,y);c.scale(w,h);c.globalAlpha*=min(1,a);
    const f=c.createRadialGradient(0,0,0,0,0,1);
    f.addColorStop(0,color);f.addColorStop(.48,color+'80');f.addColorStop(1,color+'00');
    box(-1,-1,2,2,f);c.restore()
  }
  function ground(x,y,r,color,air=0,strength=1){
    const u=clamp(air/r);
    glow(x,y+8,r*1.27,r*.18,color,.41*strength);
    glow(x,y,r*(1.18+u*.14),r*(.15+u*.1),'#0e0615',strength*(.91-.42*u));
    glow(x,y-1,r*.62,r*.06,'#090214',strength*(1-u*.85));
  }
  function plate(img,z=1,dx=0,dy=0){
    c.drawImage(img,(1-z)*mid+dx,(1-z)*H/2+dy,W*z,H*z)
  }
  function mote(x,y,r,k,style,roll=0,aspect=1){
    if(r<1)return;
    c.save();c.translate(x,y);c.rotate(roll);c.drawImage(sprite(k,style),-r*aspect,-r,2*r*aspect,2*r);c.restore()
  }
  function shimmer(t,seed,n,x,y,w,h,color){
    c.save();c.globalCompositeOperation='screen';
    for(let i=0;i<n;i++){
      const a=seed+i*6.31;
      const u=frac(hash(a)+t*(.03+.059*hash(a+4))),r=hash(a+3);
      const px=x+w*hash(a+1)+24*sin(t*1.34+a),py=y+h*(1-u);
      c.globalAlpha=(.2+.35*r)*sin(PI*u);
      oval(px,py,1+r*3,1+r*3,color)
    }
    c.restore()
  }
  function castShadow(x,y,r,k){
    glow(x,y+r*.59,r*1.26,r*.74,'#110326',.39);
    glow(x-r*.31,y-r*.26,r*1.32,r*1.25,palette[k],.09)
  }
  function leadBall(t,x,y,r,extra={}){
    const [k,a]=center(t);
    ball(c,k,x,y,r,{...a,...extra})
  }
  function sceneDen(t){
    const radio=t>=38.46;
    const z=radio?1.024+.016*s(t,38,53):1.018+.032*sin(PI*t/41);
    plate(radio?pics.paradise:pics.den,z,0,-6);
    const k=lead(t),r=radio?328:341;
    const hover=9*sin(PI*b*.5)+4*sin(PI*b);
    const floor=radio?926:912,x=mid,y=floor-r-13+hover;
    c.save();c.globalCompositeOperation='screen';
    glow(x,y,r*1.53,r*1.46,palette[k],.23);
    glow(x,floor+128,450,204,palette[k],.29+.06*throb);
    if(!radio){
      // Subtle television scan and warm haze over the amplifier
      glow(269,782,259,202,'#cbbaff',.055+.037*sin(34*t));
      glow(1577,156,454,176,'#ff8c41',.15+.04*throb)
    }
    c.restore();
    shimmer(t,458,60,60,62,1800,914,'#ffd8bf');
    ground(x,floor,r,palette[k],13-hover);
    if(!radio){
      const entry=pop(t,8.45,.65),p0=s(t,8.42,9.32);
      const off=1-s(t,36.1,37.42),phone=pop(t,21.37,.43)*off;
      const u=s(t,16.08,17),v=s(t,21.4,22.29);
      const px=418+24*sin(b*PI*.25)-150*(1-p0)-44*v-69*u;
      const py=727-87*jump(b*.5)+67*(1-p0);
      const yx=1493+185*(1-p0)+31*sin(PI*b*.5)+184*v;
      const yy=725-85*jump(b*.5+.175)-84*v;
      const rad=142*entry*off;
      if(rad>0){
        const squash=1-jump(b*.5);
        ground(px,888,rad,palette[P],888-py-rad);
        ground(yx,894,rad,palette[Y],894-yy-rad);
        const redUp=pop(t,23.29,.56)*off;
        if(redUp>.01){
          const ax=1450+30*sin(PI*b*.5+.47),ay=812-161*jump(b*.5+.47);
          ground(ax,908,128,palette[R],908-ay-123);
          ball(c,R,ax,ay,127*redUp,side(t,R,2,{yaw:-.345,open:win(t,30.51,34.79)}))
        }
        const redPhone=pop(t,16.24,.54)*off;
        if(redPhone>.01)Props.handset(c,px-152,py+2,256*redPhone,-.14+.09*sin(PI*b),'red');
        ball(c,P,px,py,rad,side(t,P,1,{yaw:.315+.067*sin(t*4),sx:1+.073*sq(squash),sy:1-.081*sq(squash),open:win(t,30.1,37)}));
        ball(c,Y,yx,yy,rad*1.02,side(t,Y,2,{yaw:-.35+.08*cos(t*3),pitch:.084*sin(PI*b),tooth:t>=30.4,open:win(t,30.4,37)}))
      }
      leadBall(t,x,y,r);
      if(phone>.01){
        const fx=516+8*sin(b*PI),fy=514+18*cos(b*PI);
        Props.handset(c,fx,fy,357*phone,-.112+.062*sin(PI*b),'blue',t>22.67&&t<25.03);
      }
      const talk=pop(t,25.71,.4)*(1-s(t,30.67,31.01));
      if(talk>.001)Props.bubble(c,px-64,py-216,189*talk,'guitar',false);
      const echo=pop(t,26.19,.43)*(1-s(t,30.37,30.82));
      if(echo>.001)Props.bubble(c,145,209+16*cos(PI*b),232*echo,'guitar',false)
    }else{
      const u=pop(t,40.83,.58)*(1-s(t,51.57,52.52));
      const base=751;
      if(u>.001){
        for(const [i,k2] of [R,Y,P,G].entries()){
          let x2=[218,471,1446,1708][i],y2=base-106*jump(b*.5+i*.092);
          const r2=(i===0||i===3?139:151)*u;
          castShadow(x2,y2,r2,k2);ground(x2,905,r2,palette[k2],905-y2-r2);
          ball(c,k2,x2,y2,r2,side(t,k2,i,{yaw:(i<2?.23:-.23),open:win(t,46.05,52,.15)}));
          const factor=pop(t,41.26+i*.197,.44)*(1-s(t,45.21+i*.106,45.74+i*.076));
          if(factor>.01){
            Props.bubble(c,[128,472,1455,1786][i],y2-229-(i%2)*66,205*factor,'drum',i<2)
          }
        }
      }
      leadBall(t,x,y,r);
      ground(472,926,147,'#761137');
      Props.telephone(c,462,845,253)
    }
    if(t<2.06){
      cover('#030107',1-s(t,1.65,2.06));
      const z=win(t,.56,1.71,.38);
      glow(mid,565,764,651,'#602097',z*.52);
      glow(mid-178,343,126,123,'#c67cff',z*.59);
      glow(mid+178,343,126,123,'#c67cff',z*.59);
      cover('#d993ff',win(t,1.23,1.38,.099)*.22)
    }
  }
  function sq(n){return n*n}
  // Small spinning balls in tilted lanes. The backdrop changes on the
  // same two-beat sequence as the LED wall.
  const papercuts=[52.733,53.967,54.933,55.867,56.733,57.633,58.533,59.5,60.4,61.767,62.733,63.667,64.567,65.467,66.433,67.333];
  function rain(t,dark=false){
    let i=0;
    while(i+1<papercuts.length&&t>=papercuts[i+1])i++;
    const paints=['#ff8ce6','#53e7fc','#54e9ed','#f896e7','#23ebb3','#60e3ff','#ff89e4','#35e6ce','#ff8bda','#23e7c3','#50e8fc','#ff97e5','#1ff0ba','#39defe','#ff98e7'];
    const color=dark?'#03020a':paints[i%paints.length];
    cover(color);
    if(dark)glow(mid,461,1368,1040,'#2a0647',.29);
    else glow(mid,563,1485,892,'#fff8de',.35);
    const step=dark?195:225,phase=t*(dark?92:119),drift=(dark?-.43:.42)*phase;
    const accelerate=s(t,96.78,100.15)*win(t,92,104.56);
    c.save();c.translate(mid,540);c.rotate(.28+.047*sin(t*1.12)+accelerate*.24);
    for(let row=-6;row<=5;row++){
      for(let col=-8;col<=7;col++){
        const logicalRow=row+floor(phase/step);
        const id=logicalRow*37+col-floor(drift/step),seed=hash(id);
        const x=(col+frac(drift/step))*step+(logicalRow%2)*69,y=(row-frac(phase/step))*step;
        if(x*x+y*y>1410000||x*x+y*y<60000)continue;
        const kind=floor(hash(id+50)*5);
        const a=t*.94+seed*11.8,turn=cos(a);
        const r=(26+46*seed)*(1+.37*accelerate)*(.983+.048*throb);
        const angle=.43*sin(1.2*t+id);
        if(dark)glow(x,y,r*1.31,r*1.31,palette[kind],.22);
        else glow(x+7,y+14,r*1.26,r*1.14,'#411750',.22);
        ball(c,kind,x,y,r,{roll:angle,yaw:a,open:id&1,tooth:kind===Y,back:turn<-.52})
      }
    }
    c.restore()
  }
  function wall(t){
    const start=s(t,68.21,69.8);
    if(start<.99)rain(t,true);else cover('#210a29');
    for(let i=-3;i<=3;i++){
      let w=313,jitter=sin(b*PI*.5+i*1.3),x=mid+i*307;
      let top=1100;
      for(let j=0;j<5;j++){
        const k=[G,P,Y,R,B,Y,P,R,G][(i+12+j*2)%9];
        const delay=68.16+j*.251+.15*hash(5*i+j);
        let h=284+42*sin(j+i*.35+b*PI*.32)+jitter*16;
        let p=pop(t,delay,.72);
        let y=top-h/2-(1-p)*(top+1.1*h);
        if(p>0){
          const amount=max(0,p-1)*.6;
          c.drawImage(sprite(k,(j+i)%2?4:3),x-w/2-w*amount/2,y-h/2,w*(1+amount),h*(1-amount))
        }
        top-=h-17
      }
    }
    cover('#2c0928',.115);
  }
  function tunnel(t){
    const q=t>104? t-104.56:t-74.866;
    const rhythm=q*130/60;
    const bands=['#ff3757','#ff9e48','#ffe0af','#036dff','#14cdbb','#fff2d3','#ff5265','#ed0076','#fd662d','#ffcb45','#f9eadb','#09bfcf','#005aee','#ff3468'];
    const K=bands.length;
    const time=rhythm*.98+.034*sin(PI*rhythm);
    const shift=floor(time);
    cover('#fa345b');
    c.save();c.translate(mid,540);
    for(let i=16;i>=0;i--){
      let step=i-shift;
      const radius=128+(i+frac(time))*79.3;
      const col=bands[(step%K+K)%K];
      oval(0,0,radius,radius,col);
      if((step%5+5)%5===3){
        c.save();c.rotate(q*.42+step);
        c.strokeStyle='rgba(255,244,214,.33)';c.lineWidth=62;c.setLineDash([radius*.091,radius*.089]);c.beginPath();c.arc(0,0,radius-36,0,TAU);c.stroke();
        c.restore()
      }else if(step%7===0){
        c.strokeStyle='rgba(255,251,224,.49)';c.lineWidth=5;c.beginPath();c.arc(0,0,radius-21,0,TAU);c.stroke()
      }
    }
    for(let i=0;i<53;i++){
      let p=frac(hash(i+300)+q*(.14+.06*hash(i+750))),a=hash(i+253)*TAU+.37*q;
      let r=255+990*sq(p),size=5+32*sq(p),x=r*cos(a),y=r*sin(a);
      if(i%5===2)mote(x,y,size,i%5,0,a);
      else oval(x,y,size,size,i%3?'#fff6df':bands[(i+2)%K])
    }
    c.restore()
  }
  function lineup(t){
    // Reflow the very wide side walls into two diagonal pairs for 16:9.
    const k=lead(t),ids=sidelines(t),spin=t>=104.5&&t<119.73,stack=t>=68.3&&t<74.87;
    for(let i=0;i<4;i++){
      const dir=i<2?-1:1,outer=i===0||i===3;
      const shift=i*.153;
      const dx=outer?757:482;
      let x=mid+dir*(dx+(outer?20:17)*sin(PI*b*.5+shift));
      let y= (outer?674:349)+66*cos(PI*b*.5+i*.85);
      let r=(outer?154:142)*(1+.024*throb);
      if(stack){y+=43*jump(b*.5);x+=dir*23}
      if(spin){let h=(t-104.5)*1.81+i*1.73;y+=88*sin(h);x+=36*cos(h)}
      castShadow(x,y,r,ids[i]);
      const roll=spin?(.88*(t-104.5)+i*.63):.112*sin(b*PI*.5+i);
      ball(c,ids[i],x,y,r,side(t,ids[i],i,{roll,spiral:spin&&i%2===1,open:spin?1:win(frac(b*.25+i*.1),.31,.8,.08)}));
    }
    const y=534+18*cos(PI*b*.5),r=333+6*throb;
    castShadow(mid,y,r,k);leadBall(t,mid,y,r);
  }
  function popSet(t){
    if(t<67.333)rain(t);
    else if(t<68.3)rain(t,true);
    else if(t<74.867)wall(t);
    else if(t<89.9)tunnel(t);
    else if(t<104.567)rain(t,true);
    else tunnel(t);
    lineup(t)
  }
  function crossing(t){
    const u=ramp(t,119.6,133.85),step=(t-119.63)*130/60;
    plate(pics.road,1.11-.042*u,70-126*u,0);
    const sh=grad(0,580,0,1080,['#00125800','#00094716','#120f502e']);cover(sh);
    // Slight, staggered squash on contact. Shadows stay on the crosswalk.
    const members=[B,G,P,R,Y],at=[189,477,960,1445,1731],radii=[122,143,262,143,122];
    for(let i of [0,4,1,3,2]){
      const x=at[i]+mix(-41,40,u)+10*sin(PI*(step-i*.13));
      const k=members[i],r=radii[i],v=step*.5-i*.138,p=jump(v);
      const h=[59,84,116,98,74][i]*p;
      const foot=[810,841,918,849,823][i],sx=1+.065*sq(1-p),sy=1/sx;
      const y=foot-r*sy-h;
      glow(x-69,foot+4,r*1.44,r*.245,'#181138',.47-h/780);
      ground(x,foot,r,palette[k],h,.89);
      if(i===2)leadBall(t,x,y,r,{sx,sy});
      else ball(c,k,x,y,r,side(t,k,i,{yaw:.56+.066*sin(t*2+i),look:.85,roll:.06*cos(PI*v*2),pitch:-.118+.095*cos(PI*v*2),sx,sy}))
    }
  }
  function sparks(x,y,t,id){
    let on=win(t,134.01,146.8,.32);
    if(on<=0)return;
    c.save();c.globalCompositeOperation='lighter';
    glow(x,y-152,129,365,'#f5542e',(.19+throb*.08)*on);
    glow(x,y,42,104,'#ffcc6b',.4*on);
    c.lineCap='round';
    for(let j=0;j<165;j++){
      const a=j*11+id,spin=hash(a+2),life=.43+spin*.84;
      const u=frac(hash(a)+t/life),speed=230+hash(a+5)*475;
      const dx=(hash(a+1)-.5)*282;
      const da=.008+spin*.024;
      const xx=x+dx*u, yy=y-speed*u+438*u*u;
      const alpha=on*(1-s(u,.48,1))*(.5+spin*.5)*(.7+.3*sin(a+t*30));
      if(yy>y+6||alpha<.05)continue;
      c.globalAlpha=alpha;
      c.strokeStyle=spin>.76?'#fffadd':hash(a+10)>.37?'#ffac53':'#ff6947';
      c.lineWidth=1+2.9*spin;
      c.beginPath();c.moveTo(xx,yy);c.lineTo(xx+da*dx,yy+da*(876*u-speed));c.stroke()
    }
    c.restore()
  }
  function crowd(t){
    cover('#090417');
    glow(mid,620,1340,844,'#70119b',.53);
    // Receding rows of individual spectators and seat backs
    for(let j=0;j<8;j++){
      const q=j/7,r=37+q*q*43,base=39+373*q+260*q*q,span=2*r+8;
      for(let i=-16;i<=16;i++){
        const id=(j*49+i+120),a=hash(id);
        const x=960+(i+(j%2)*.48)*span;
        if(x < -100 || x>2020)continue;
        const k=(floor((x+210)/405)+j+floor(a*1.8)+10)%5;
        const y=base+(.5+q)*41*cos(PI*b*.5+hash(id+95)*2)-42*sq((x-960)/970);
        const h=1-s(t,146.5,147);
        c.save();c.globalAlpha=(.32+.64*q)*h;
        glow(x,y,r*1.22,r*1.22,palette[k],.29);
        mote(x,y,r,k,a>.28?1:0,.158*sin(PI*b+a*9));
        c.restore();
        const g=grad(x,y+.25*r,x,y+1.5*r,['#603180','#150c38','#090a21']);
        round(x-r*1.04,y+.47*r,r*2.08,r*1.28,r*.27,g);
        round(x-r,y+.56*r,r*2,r*.92,r*.25,'#0a062d77')
      }
    }
    cover(grad(0,0,0,880,['#060014a8','#1a064b08','#19056113','#00012336']));
    box(0,762,1920,318,grad(0,762,0,1080,['#241342','#160d31','#07051d','#030410']));
    for(let i of [0,1,2,3]){
      const x=[134,490,1425,1783][i];
      glow(x,845,254,147,['#313dfb','#af17ff','#289bff','#dd1592'][i],.51);
      const who=[R,Y,P,G][i],r=[121,135,133,119][i],y=742-r-jump(b*.5+i*.16)*66;
      ground(x,774,r,palette[who],78);
      ball(c,who,x,y,r,side(t,who,i,{club:true,yaw:i<2?.29:-.29,open:win(t,144,147)}));
      round(x-r*1.01,742,r*2.02,97,28,grad(x,742,x,825,['#603f8e','#181739','#090c21']));
      glow(x,824,135,23,palette[who],.37)
    }
    for(let i=0;i<4;i++)sparks([281,626,1291,1643][i],792,t,131*i);
    glow(mid,944,588,155,'#173dec',.7);
    ground(mid,931,358,palette[B],15);
    leadBall(t,mid,541+16*cos(PI*b*.5),354);
    c.save();c.globalCompositeOperation='screen';
    glow(601,145,385,500,'#ffa283',.2+.08*throb);
    glow(1398,174,383,460,'#47c6ff',.24+.1*throb);c.restore()
  }
  // Slot positions in the crush at the end of the guitar outro. The
  // departing character slips under the next one and rejoins the wings.
  const crush=[
    [148,148.46,R,B],[150.80,151.48,Y,R],[154.74,155.38,G,Y],[157.99,158.61,P,G]
  ];
  const Ltop=[499,312,-.64],Llow=[478,728,-.4],Rtop=[1420,312,.47],Rlow=[1421,737,.48];
  const F=[mid,535,0],flank=[1645,546,.33],east=[1395,746,.32];
  // Indexed by red, green, blue, pink, yellow. Positions are interpolated
  // between arrangements while each transition passes through the frame.
  const poses=[
    [Ltop,Llow,F,Rtop,[1422,739,.24]],
    [F,Llow,[1643,558,-.58],Rtop,east],
    [Ltop,Llow,Rlow,Rtop,F],
    [Ltop,F,Rlow,Rtop,flank],
    [Ltop,Llow,Rlow,F,[1410,315,.34]],
    [[1047,533,0],[591,747,-.36],[609,331,-.57],[1480,352,.48],[1492,781,.31]]
  ];
  function huddle(t,forest=false){
    let step=forest?5:0,swap;
    if(!forest)for(const cue of crush){
      if(t>=cue[1])step++;else if(t>=cue[0])swap=cue
    }
    const from=poses[step],to=swap?poses[step+1]:from;
    let actors=[];
    for(let k=0;k<5;k++){
      const [x0,y0,z0]=from[k],[x1,y1,z1]=to[k];
      const isLead=from[k]===F||(forest&&k===R);
      const coming=swap&&k===swap[2],leaving=swap&&k===swap[3];
      const front=coming||isLead;
      const u=swap?s(t,swap[0]+(leaving?.068:0),swap[1]):0,arc=sin(PI*u);
      let x=mix(x0,x1,u),y=mix(y0,y1,u),roll=mix(z0,z1,u);
      let r=mix(isLead?(forest?331:354):201,coming||(!swap&&isLead)?354:201,u);
      if(!front){
        const scale=forest?1:s(t,146.88,147.57)*(1-s(t,159.83,160.61));
        x=mix(x<mid?-73:1993,x,scale);
        y=mix(y<500?-90:1150,y,scale);
      }
      if(coming){y+=(y0>500?99:-99)*arc;r+=17*arc}
      if(leaving){x+=(mid-x1)*.19*arc;y-=(y1-535)*.45*arc;r-=24*arc}
      const air=front?1:1.8;
      x+=front?0:15*sin(PI*b*.5+k*.46);
      y+=9*air*cos(PI*b*.5+k*.39);
      let a=front?pose(swap?(coming?swap[1]+.01:swap[0]+.11):t,k):
        side(t,k,x<mid?1:2,{yaw:x<mid?.11:-.11,open:0,tooth:k===Y});
      if(swap&&front){
        a.yaw=(coming?x0-mid:mid-x1)*arc*.00059;
        a.pitch=(coming?(y0>500?.47:-.47):.17)*arc;
        a.blink=arc**8
      }
      a.roll=roll+(front?0:.066*cos(PI*b*.5+k));
      const depth=coming?4:isLead?3:k===B?0:1;
      actors.push({x,y,r,k,a,depth})
    }
    for(const ob of actors.sort((a,b)=>a.depth-b.depth)){
      const {x,y,r,k,a}=ob;
      castShadow(x,y,r,k);
      ball(c,k,x,y,r,a)
    }
  }
  function finale(t){
    if(t<162.67){
      if(t<160.57){rain(t,true);glow(mid,574,840,694,'#060111',.88)}
      else{
        cover('#05020a');
        glow(mid,616,846,722,'#660839',.53)
      }
      if(t<160.58)huddle(t);
      else{
        const u=s(t,160.58,161.13);
        for(let j=0;j<4;j++){
          let k=[B,Y,R,G][j];
          let x=[145,461,1461,1779][j],yy=382+246*(j%2)+44*sin(b*PI*.5+j);
          ball(c,k,x,yy,124*u,side(t,k,j))
        }
        leadBall(t,mid,529,363)
      }
    }else{
      plate(pics.forest,1.055-.045*s(t,162.7,168.7));
      glow(259,445,551,867,'#03080c',.69);
      shimmer(t,12,173,0,60,1920,968,'#c7fff1');
      c.save();c.fillStyle='#fffaf0';c.textAlign='center';c.textBaseline='middle';
      c.shadowColor='#00181d';c.shadowBlur=13;c.shadowOffsetY=5;
      c.font='bold 83px "Kaiti SC","STKaiti","DFKai-SB","Songti SC",serif';
      const title=(text,x,y)=>{
        [...text].forEach((ch,i)=>{
          c.save();c.translate(x+sin(4*i)*6,y+86*i);c.rotate(.076*sin(i*2+x));
          c.fillText(ch,0,0);c.restore()
        })
      };
      title('神的孩子都',294,361);title('在跳舞',189,414);
      c.font='italic 900 103px Georgia,serif';c.fillText('5',339,207);
      c.font='800 22px "PingFang SC",sans-serif';c.fillText('五月天',342,270);
      c.restore();huddle(t,true)
    }
  }
  function frame(ctx,t,images){
    pics=images;c=ctx;
    c.save();c.setTransform(c.canvas.width/W,0,0,c.canvas.height/H,0,0);
    b=beat(t);throb=pow(1-frac(b),3);
    cover('#000000');
    if(t<52.733)sceneDen(t);
    else if(t<119.73)popSet(t);
    else if(t<133.61)crossing(t);
    else if(t<146.867)crowd(t);
    else finale(t);
    // Two bright cuts in the original, a little softened here.
    cover('#fff8ed',s(t,119.21,119.53)-s(t,119.76,120.185));
    cover('#fbf7ff',(s(t,162.48,162.665)-s(t,162.875,163.36))*.94);
    cover('#000000',s(t,168,169.13));c.restore()
  }
  window.Stage={frame}
})();
