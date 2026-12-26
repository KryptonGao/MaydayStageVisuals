// Each layer has its own apparent depth, speed and occlusion. Times are in the
// edited stereo track. No accumulated animation state is needed after a seek.
(() => {
  'use strict';
  const {PI,cos,sin,min,max,pow,abs,floor} = Math, tau=PI*2;
  const mod=(n,d)=>n-d*floor(n/d);
  const s=(a,b,t)=>{let x=max(0,min(1,(t-a)/(b-a)));return x*x*(3-2*x)};
  const noise=i=>mod(sin(i*13.265+1.38)*35484.234,1);
  const canvas=(w,h,paint)=>{
    const b=document.createElement('canvas'); b.width=w; b.height=h;
    paint(b.getContext('2d')); return b;
  };
  const stops=(g,arr)=>{
    for(const [p,color] of arr) g.addColorStop(p,color);
    return g;
  };
  function path(c,d,color,width){
    const p=new Path2D(d);
    if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke(p)}
    else {c.fillStyle=color;c.fill(p)}
  }
  function clip(c,x,y,w,h){
    c.beginPath(); c.rect(x,y,w,h); c.clip();
  }
  function rect(c,color,x,y,w,h){
    c.fillStyle=color;c.fillRect(x,y,w,h);
  }
  const lights = {};
  function bloom(c,x,y,rx,ry,color,a=1){
    if(a<=0 || x<-rx || x>1920+rx) return;
    if(!lights[color])lights[color]=canvas(192,192,b=>{
      const g=b.createRadialGradient(96,96,0,96,96,96);
      stops(g,[[0,color],[.11,color+'c0'],[.29,color+'68'],[.56,color+'24'],[1,color+'00']]);
      rect(b,g,0,0,192,192);
    });
    const opacity=c.globalAlpha;
    c.globalAlpha=opacity*min(1,a);
    c.drawImage(lights[color],x-rx,y-ry,rx*2,ry*2);
    c.globalAlpha=opacity;
  }
  function glint(c,x,y,w,color,p){
    bloom(c,x,y,w,w,color,p*.68);
    bloom(c,x,y,w*1.9,2.1,color,p);
    bloom(c,x,y,1.9,w*.65,'#fffbea',p*.9);
    bloom(c,x,y,w*.19,w*.19,'#fffbee',p);
  }
  const rock=canvas(820,1030,b=>{
    // Near, rusted thermal shield that hides the cut to the blue city.
    const g=stops(b.createLinearGradient(0,0,820,20),[[0,'#46202a'],[.12,'#bd3f29'],[.22,'#822324'],[.48,'#350f23'],[.81,'#130f20'],[1,'#0d111c']]);
    rect(b,g,0,0,820,1030);
    for(let i=0;i<1900;i++){
      let x=noise(i)*820,y=noise(i*1.9)*1030;
      rect(b,i%3?'#05071a5f':'#ff6a4328',x,y,2+noise(i+335)*57,1+noise(i+704)*125);
    }
    for(let i=0;i<33;i++){
      let x=noise(i)*820,w=noise(i+1)*19;
      rect(b,'#120f1d9f',x,0,w,1030);
      rect(b,'#ff624040',x+w,0,1.25,1030);
    }
    for(let y of [84,128,560,620,880]){
      rect(b,'#120d18bb',0,y,820,15); rect(b,'#f0492666',0,y,820,2);
      for(let j=2;j<820;j+=20)rect(b,'#00010b80',j,y+4,4,6);
    }
    for(let i=0;i<14;i++){
      let x=noise(i+12)*820,y=noise(i+64)*1030;
      rect(b,'#1a0f1b',x,y,55,112);
      for(let j=0;j<10;j++)rect(b,j%5?'#70222e':'#f64b21',x+6,y+j*9,43,1);
    }
    for(let x of [100,116,730,775]){
      const g=stops(b.createLinearGradient(x,0,x+15,0),[[0,'#6e3933'],[.18,'#301323'],[.8,'#070917'],[1,'#3b1b22']]);
      rect(b,g,x,0,15,1030);
    }
  });
  function cactus(b,variant){
    b.translate(107,405);
    b.lineJoin='round'; b.lineCap='round';
    const segments=['M0 5 Q6 -180 0 -355','M-2 -96 Q-66 -97 -69 -139 L-68 -238','M6 -179 Q58 -179 58 -238 L60 -287'];
    if(variant===1)segments.splice(1,1,'M0 -170 Q-41 -187 -38 -221 L-38 -268');
    if(variant===2)segments.pop();
    for(let j=0;j<segments.length;j++){
      b.save();
      for(const [dx,col,w] of [[0,'#e3784d',32],[-3,'#24182c',29],[-4,'#120f22',24],[-10,'#4b2834',1.6],[1,'#522331',2],[7,'#993839',2]]){
        b.save();b.translate(dx,0);path(b,segments[j],col,w*(j?.72:1));b.restore();
      }
      b.restore();
    }
    for(let j=0;j<100;j++)rect(b,'#06091da0',noise(j)*24-12,-noise(j+5)*350,1,4);
  }
  const plants=[0,1,2].map(j=>canvas(215,420,b=>cactus(b,j)));
  function district(i,night) {
    return canvas(1600,400,b=>{
      for(let j=0;j<19;j++){
        const x=j*96-35, w=56+floor(noise(j*54+i)*86),h=48+floor(227*pow(noise(i*3+j),2.43)), y=400-h;
        const tint=night?'#fc4fa1':'#3797ff';
        const g=stops(b.createLinearGradient(x,0,x+w,0),[[0,night?'#471741':'#0d234c'],[.3,'#0c0b22'],[.8,'#08081a'],[1,'#1b1442']]);
        rect(b,g,x,y,w,h);rect(b,'#08081b',x+w*.12,y-17,w*.28,20);
        rect(b,tint+'b0',x,y,w,1.8);
        if(j%3===0){
          rect(b,'#08081c',x+15,y-62,2,59);
          rect(b,'#ff384f',x+14,y-64,4,4);
          rect(b,'#0d0f1c',x+10,y-31,8,16);
        }
        for(let r=0;r<h-19;r+=12)for(let q=4;q<w-10;q+=9){
          const v=noise(q*r+j+i+q);
          if(v>.67)rect(b,v>.91?'#9cf5ff91':tint+'73',x+q,y+10+r,5,4);
        }
        if(j%4===1){
          rect(b,tint,x+3,y+12,3,h-20);
          rect(b,tint+'80',x+7,y+12,4,h-20);
          bloom(b,x+4,y+62,22,102,tint,.49);
        }
      }
    });
  }
  const roofs=[district(11,false),district(30,true)];
  // Silhouettes in the flight lanes, assembled in a separate plane from the skyline.
  function skimmer(c,t,start,speed,y,k,red){
    const x=speed>0?-200+(t-start)*speed:2120+(t-start)*speed;
    if(x<-250 || x>2170)return;
    c.save();c.translate(x,y+8*k*sin(t*1.2));c.scale(k*Math.sign(speed),k);
    const color=red?'#fb474c':'#55e3ff';
    const g=stops(c.createLinearGradient(0,-20,0,17),[[0,'#f2dcd5'],[.28,red?'#821027':'#272451'],[.38,'#170921'],[.65,'#342039'],[.82,'#090719'],[1,'#9d5452']]);
    path(c,'M-72 0L-47 -9L-23 -13 Q12 -38 40 -11 L72 -4 L83 3 L54 13 L-46 14Z',g);
    path(c,'M-15 -13 Q14 -34 34 -12Z','#071222');
    path(c,'M-66 1 L50 0 L75 2 L48 4 L-55 5Z',color);
    rect(c,'#fdfbe8',62,-2,12,4);rect(c,'#a7edff',-34,14,76,2);
    c.globalCompositeOperation='lighter';
    bloom(c,69,0,35,12,'#a1e6ff',.85);
    bloom(c,-52,3,89,17,color,.9);
    bloom(c,-48,4,204,3,color,.68);
    c.restore();
  }
  function sweep(c,x,y,w,h,color,a){
    const g=stops(c.createLinearGradient(x,0,x+w,0),[[0,color+'00'],[.44,color+'99'],[1,color+'00']]);
    c.save();c.globalAlpha*=a;rect(c,g,x,y,w,h);c.restore();
  }
  window.makeScenery=(c,images)=>{
    const {neon,dust,blue,night,dawn,sakura}=images;
    // The positions below are in the panorama, registered to the 00:18 shot.
    const script=canvas(1200,740,b=>{
      b.fillStyle='#fff';
      b.fill(lettering.day,'evenodd');
    });
    const bulbs=[];
    for(let i=0;i<10;i++){
      const a=-1.59+tau*i/10;
      bulbs.push([864+38*cos(a),652+39*sin(a),27]);
    }
    for(const [x,y,u,v,n] of [[193,491,221,707,7],[197,490,254,593,4],[206,611,268,530,5],
      [266,525,294,691,6],[183,839,424,823,9],[197,863,433,846,9],[212,884,392,873,7],
      [1004,564,1009,655,5],[418,637,465,609,3],[1230,804,1362,838,5],[1132,835,1228,806,4]]){
      for(let i=0;i<n;i++)bulbs.push([x+(u-x)*i/n,y+(v-y)*i/n,21]);
    }
    const festoons=[
      [182,272],[230,299],[279,323],[321,341],[362,354],[407,366],[453,376],[495,384],
      [533,382],[569,379],[606,376],[642,368],[680,357],[716,346],[748,332],[788,312],
      [810,298],[835,277],[861,240],[965,198],[990,221],[1016,241],[1046,262],[1080,279],
      [1104,290],[1127,300],[1158,312],[1198,324],[1236,332],[1270,340],[1295,343],
      [1334,348],[1369,346],[1405,343],[1452,334],[1490,321],[1525,306],[1559,289],
      [1586,265],[1616,248]
    ];
    function vegas(t,beat){
      const rush=s(27.23,29.14,t);
      // Preserve both ends of the sign graveyard for the complete wide shot.
      const k=1920/1672*(1+rush*.042);
      c.save(); c.translate(960-836*k,540-470.5*k);c.scale(k,k);
      c.drawImage(neon,0,0);
      c.save(); c.globalCompositeOperation='screen';
      c.globalAlpha=.975*s(2.59,2.99,t);
      c.drawImage(script,622,95,227,140);
      c.restore();
      c.globalCompositeOperation='lighter';
      bulbs.forEach(([x,y,r],i)=>{
        const power=.12+.75*pow(.5+.5*sin(i*1.31-t*9.1),3)+.24*beat;
        bloom(c,x,y,r,r,'#ff962d',power);
        bloom(c,x,y,7,7,'#fff1a0',power);
      });
      festoons.forEach(([x,y],i)=>{
        const power=.27+.61*pow(.5+.5*cos(i*.98-t*7),3)+beat*.22;
        bloom(c,x,y,22,22,'#ffba59',power);
        bloom(c,x,y,6,6,'#fff7ba',power);
      });
      const p=.5+.38*cos((t-1.6)*4.398);
      for(const [x,y,r] of [[398,517,122],[722,567,119],[1428,457,130],[539,532,110]])
        bloom(c,x,y,r,r*.67,'#ff4b26',.18+p*.17+beat*.19);
      [[864,616],[353,460],[300,380],[531,480],[1358,430],[961,821],[638,502],[1013,565],[223,829]].forEach(([x,y],i)=>{
        glint(c,x,y,92,'#ffaf4d',pow(max(0,cos(t*2.19+i*3.9)),14)*(.55+.52*beat));
      });
      c.restore();
      // The centre panels light together, then the edges move outwards.
      if(t<17.9){
        const aperture=222+831*min(1,max(0,(t-2.65)/15.25));
        const center=965;
        for(const dir of [-1,1]){
          const x=center+dir*aperture;
          const grad=stops(c.createLinearGradient(x-48*dir,0,x+53*dir,0),[[0,'#00000000'],[.57,'#010105b0'],[1,'#000000']]);
          rect(c,grad,x-dir*130,0,dir*1400,1080);
        }
        const glow=s(2.53,3.93,t);
        rect(c,'rgba(25,0,4,'+(.45*(1-glow))+')',0,0,1920,1080);
        c.save(); c.globalAlpha=1-glow; rect(c,'#000',0,0,1920,1080); c.restore();
      }
    }
    // Bring the two close, red-lit monoliths past the distant array on
    // independent tracks. Their bases lie behind the nearer plants.
    const monolith=canvas(228,401,b=>{
      b.translate(-86,-254);
      b.clip(new Path2D('M90 654L95 599L113 599L115 584L125 576L133 311L141 304L175 305L187 289L205 286L207 273L255 268L264 277L266 293L284 301L292 557L292 604L302 617L308 654Z'));
      b.drawImage(dust,0,0);
      b.globalCompositeOperation='multiply';
      rect(b,'#ff593c',86,254,228,401);
      b.globalCompositeOperation='screen';
      rect(b,stops(b.createLinearGradient(98,0,299,0),[[0,'#210507'],[.63,'#8e1d08'],[.71,'#bf1a04'],[1,'#36080a']]),86,254,228,401);
    });
    function passTower(x,y,w){
      if(x<-w||x>1920+w)return;
      c.save();c.translate(x,y);
      path(c,'M-93 0 L98 0 L-209 38 L-575 32Z','#5c1019ad');
      c.drawImage(monolith,-w/2,-w*1.76,w,w*1.76);
      bloom(c,0,0,w*.88,35,'#fb5227',.45);
      c.restore();
    }
    function desert(t,beat){
      const p=max(0,min(1,(t-29)/48));
      const h=1148-32*p, w=h*dust.width/dust.height, x=1920*(.641-.105*p)-w*.58;
      c.drawImage(dust,x,-24,w,h);
      c.save(); c.globalCompositeOperation='lighter';
      for(const [px,py] of [[.44,.482],[.688,.477],[.116,.274],[.339,.442]]){
        const amp=.31+.52*pow(.5+.5*sin(5*t+px*8),4);
        glint(c,x+w*px,h*py-24,27,'#ffc88c',amp);
      }
      for(let i=0;i<25;i++){
        const px=mod(2611*noise(i)-t*(42+43*noise(i+48)),2800)-490;
        bloom(c,px,790+noise(i+28)*108,320,13+21*noise(i+555),'#ff8655',.16);
      }
      c.restore();
      passTower(221-69*(t-30),894,484);
      passTower(2054-30*(t-42),865,295);
      // Nearest desert floor passes more quickly than distant observatories.
      for(let i=0;i<289;i++){
        const d=noise(i+113),y=844+d*245;
        const xx=mod(noise(i+1020)*2120-t*(33+d*214),2120)-70;
        const r=d*d*22+1.8;
        rect(c,'#761e2666',xx-r*1.25,y,r*1.6,1+d*3);
        rect(c,'#8f312b',xx,y-r*.17,r*.55,r*.29);
      }
      for(let i=0;i<33;i++){
        const d=pow(noise(i+1300),1.7),x=mod(noise(i+90)*7850-t*(52+d*178),7850)-180;
        if(x>2100)continue;
        const h=28+d*321,w=h*.51,base=840+244*d;
        c.save();
        c.translate(x,base); c.rotate(.12*(noise(i+880)-.5));
        c.scale(i%2?-1:1,1);
        bloom(c,0,-.5,w*.75,h*.041,'#400c1e',.71);
        c.drawImage(plants[i%3],-w/2,-h,w,h);
        c.restore();
      }
      for(let i=0;i<190;i++){
        const z=noise(i+367), x=mod(i*93.3-t*(z*255+50),2000)-30;
        const y=832+253*z+sin(t+i)*9;
        rect(c,'#ffd78166',x,y,z*9+2,1.3);
      }
      skimmer(c,t,20.8,41,425,.79,true);
      skimmer(c,t,40.8,-377,405,.26,false);
      skimmer(c,t,49.9,292,474,.4,true);
      skimmer(c,t,52.6,285,504,.3,false);
      skimmer(c,t,59.3,-193,179,.7,true);
    }
    function city(t,beat,magenta){
      const start=magenta?109:68, end=magenta?169:120;
      const p=max(0,min(1,(t-start)/(end-start)));
      const h=magenta?936+24*p:1121+37*p;
      // On the first visible strip of blue the sail roofs are already in view.
      const plate=magenta?night:blue, width=h*plate.width/plate.height;
      const x=magenta ? -4-(width-1928)*(.045+.859*p) : 1920*(.895-.234*p)-width*.73;
      const y=magenta?-14:-13-33*p;
      const col=magenta?'#ff3699':'#64d8ff';
      c.drawImage(plate,x,y,width,h);
      if(magenta){
        // Extend the shaded bases of the rooftops below the panorama.
        // The opaque background keeps the earlier harbour behind the truss.
        const shade=stops(c.createLinearGradient(0,y+h-118,0,y+h),[[0,'#0b071700'],[1,'#0b0717']]);
        rect(c,shade,0,y+h-118,1920,310);
      }
      c.save(); c.globalCompositeOperation='lighter';
      const beacons=magenta?[[.713,.476,234],[.594,.463,154],[.90,.429,153],[.253,.43,76],[.47,.423,90]]:
         [[.484,.332,66],[.293,.213,93],[.216,.68,131],[.118,.387,56],[.713,.534,178],[.78,.563,154]];
      for(const [px,py,r] of beacons){
        const v=.55+.45*sin(t*2.1+px*42);
        const u=x+width*px;
        bloom(c,u,y+h*py,r*1.3,r,magenta?'#fa3e89':'#ff895f',.19+.18*beat+.07*v);
        glint(c,u,y+h*py,r*.45,col,v*v*.69);
      }
      // Air traffic proceeds on straight and ascending lanes in the distance.
      for(let j=0;j<28;j++){
        const d=noise(j+289), dir=j%2?1:-1;
        const u=mod(noise(j+492)*2970+dir*t*(39+d*156),2970)-400;
        const v=112+noise(j+901)*673+sin(t*.4+j)*36;
        const color=j%4?'#77cfff':'#ff5235';
        sweep(c,u-65*d*(dir>0),v,65*d,1.7,color,.89);
        bloom(c,u,v,9*d+3,5,color,.87);
        rect(c,'#fffffe',u-1,v,3,1);
      }
      for(let i=0;i<180;i++){
        const u=x+noise(i+621)*width,v=y+h*(.32+.395*noise(i+217));
        const a=pow(max(0,sin(t*1.55+i*11.2)),12);
        if(a>.12)glint(c,u,v,6+4*beat,'#9eebff',a*.58);
      }
      if(magenta){
        // Pulse the ring and chase the bulbs above and below the sign.
        const bx=x+width*.713, by=y+h*.475;
        for(let i=0;i<=16;i++){
          const a=i/16-.5, power=pow(.5+.5*cos(t*4.4-i*.47),5);
          for(const k of [-1,1]){
            bloom(c,bx+width*.056*a,by+k*h*(.063-.088*a*a),9,9,'#ff688f',power);
          }
        }
        bloom(c,bx,by,h*.072,h*.072,'#ff1640',.29+.3*beat);
      }
      c.restore();
      if(magenta){
        skimmer(c,t,113.6,219,443,.65,true);
        skimmer(c,t,116.8,233,477,.42,false);
        skimmer(c,t,126.75,-195,517,.84,false);
        skimmer(c,t,138,388,331,.72,true);
        skimmer(c,t,144.8,-254,391,.44,true);
        skimmer(c,t,148,-310,405,.29,true);
      }else{
        skimmer(c,t,70,227,357,.35,false);
        skimmer(c,t,77.3,-275,259,.45,true);
        skimmer(c,t,83.3,-194,458,.72,true);
        skimmer(c,t,95.34,318,317,.51,false);
        skimmer(c,t,98,336,331,.45,false);
        skimmer(c,t,103.6,-204,223,.62,true);
      }
      if(magenta){
        // Nearby roofs and moving aircraft lights separate the skyline planes.
        for(let xx=-mod(t*87,1600);xx<1920;xx+=1600)c.drawImage(roofs[1],xx,781,1600,329);
        const haze=stops(c.createLinearGradient(0,710,0,1080),[[0,col+'00'],[.5,col+'1c'],[1,'#11052957']]);
        rect(c,haze,0,710,1920,370);
        c.save();
        c.globalCompositeOperation='lighter';
        for(let i=0;i<3;i++){
          const dy=882+i*26;
          for(let k=0;k<4;k++){
            const u=mod(k*807+t*(i%2?264:-351)+i*795,3350)-631;
            sweep(c,u,dy-1,251,2.7,i%2?'#68eeff':'#ff4a58',.85);
          }
        }
        c.restore();
      }else{
        // Break up the harbour reflections with short glints on passing waves.
        const line=y+h*.732;
        c.save();
        c.globalCompositeOperation='lighter';
        for(let i=0;i<610;i++){
          const depth=noise(i+724), drift=depth*74+24;
          const xx=mod(noise(i+352)*2180-drift*t,2180)-117;
          const yy=line+depth*313+2.5*sin(t*1.2+42*i);
          const spark=pow(max(0,sin(t*(1.57+depth)+i*53)),3);
          const shade=i%3===1?'#63cdff':'#ffc179';
          if(spark>.08)bloom(c,xx,yy,2+depth*19,1+depth*2.3,shade,spark*.85);
        }
        c.restore();
      }
    }
    function sunrise(t,beat){
      const p=s(152,186,t),dy=37*s(165,177,t)+684*s(176,189,t);
      const h=1196+43*p, w=h*2.4, x=-(w-1923)*p, y=-103+dy;
      c.save();
      if(t>=175){
        // Darken the high atmosphere as the camera breaks through the clouds.
        const offset=s(177,189.7,t)*935;
        const opacity=1-s(185.12,188.3,t);
        c.globalAlpha=opacity;
        c.drawImage(dawn,x,y,w,h);
        const g=stops(c.createLinearGradient(0,offset-390,0,offset+260),[[0,'#040819'],[.55,'#071734b5'],[1,'#0b2e7200']]);
        c.globalAlpha*=s(175,179,t); rect(c,g,0,y,1920,1080); c.globalAlpha=opacity;
      }else c.drawImage(dawn,x,y,w,h);
      const fade=1-s(173,184,t);
      rect(c,'#07319557',0,y,1920,h);
      c.globalCompositeOperation='lighter';
      const sun=x+w*.69, sy=y+h*.38;
      bloom(c,sun,sy,370,306,'#ffe9cb',(.48+beat*.21)*fade);
      bloom(c,sun,sy,730,6,'#ffcd89',.42*fade);
      for(let i=0;i<8;i++){
        const r=.36+noise(785+i)*1.75;
        bloom(c,sun+(960-sun)*r,sy+(540-sy)*r,15+12*i,14+12*i,'#558eff',.155*fade);
      }
      c.restore();
      c.save();
      c.globalAlpha=1-s(174,181,t);
      for(let xx=-mod(t*96,1600);xx<1920;xx+=1600)c.drawImage(roofs[0],xx,821+dy,1600,319);
      c.restore();
      if(t<179)skimmer(c,t,164.3,-189,433+dy,.67,false);
    }
    function petals(t,front){
      const amp=s(149.5,156,t)*(1-s(171,179,t));
      if(amp<=0)return;
      c.save();
      const n=front?61:340;
      for(let i=1;i<=n;i++){
        const a=noise(i+561),k=(.16+.84*a)*(front?1.2:.55);
        const x=mod(noise(i)*3000-t*(110+295*k)+sin(i*13+t*.59)*47,3000)-510;
        const y=mod(noise(i+113)*1140+t*(29+19*k),1140)+29*sin(i+t*1.76)-64;
        if(x<0||x>1940||y<-10||y>1100)continue;
        const release=s(149,160,t)*(1-s(168,177,t));
        const lo=1960-(t-151)*177;
        if(y<40||x<lo-700)continue;
        c.save();c.translate(x,y);c.rotate(sin(i+t*1.4)*2.65);
        c.globalAlpha=amp*(.3+.69*a)*(.5+.5*release);
        c.scale(k,k*(.13+.91*abs(cos(i*57+t*2.64))));
        c.fillStyle=i%3===0?'#fff0ed':i%2?'#ff8ac2':'#ff397b';
        c.beginPath();c.moveTo(-12,0);
        c.bezierCurveTo(5,-8,11,-7,9,-1);c.bezierCurveTo(13,4,0,7,-12,0);c.fill();
        c.restore();
      }
      c.restore();
    }
    function bridge(x,t,beat){
      // Side projection of the angled truss. Its leading and trailing beams
      // occlude the two city plates as the shot crosses into the neon district.
      c.save(); c.translate(x,0);
      c.transform(1,0,-.22,1,0,0); c.scale(1,1.42);
      for(const k of [-166,0,170]){
        rect(c,'#0a071a',k-27,0,65,800); rect(c,'#261638',k-14,0,27,800);
        rect(c,k<0?'#4b8dc9':'#ca3bae',k+29,0,2,790);
        for(let y=0;y<800;y+=91){
          rect(c,'#0e1024',k-27,y,65,9); rect(c,'#a1c6ff88',k-7,y-5,8,2);
        }
      }
      for(let i=0;i<4;i++){
        const y=i*214;
        for(const dx of [-161,5]){
          c.beginPath(); c.moveTo(dx,y);c.lineTo(dx+166,y+211);
          c.moveTo(dx+166,y);c.lineTo(dx,y+211);
          c.lineWidth=18;c.strokeStyle='#0c0919';c.stroke();
          rect(c,'#150e27',dx,y,175,26);
          rect(c,'#72317c',dx,y,175,3);
        }
        rect(c,'#ff2965',-5,y+5,18,6);
        bloom(c,4,y+8,50,44,'#ff1832',.54+beat*.28);
      }
      c.restore();
    }
    function backgrounds(t,beat){
      if(t<29.48){
        vegas(t,beat);
        if(t>28.79){
          const edge=2592-(t-28.56)*2820;
          c.save();clip(c,edge,0,2200,1080);desert(t,beat);c.restore();
        }
        return;
      }
      const wall=960-(t-71.57)*208;
      const girder=1074-(t-114.1)*249;
      // A slow reveal on the left side of the crown, then a closer pass
      // as its trunk crosses the centre of the screen around 02:44.
      const trunk=960-(t-164)*101-13.1*max(0,t-164)**2;
      if(wall>0)desert(t,beat);
      if(wall<1920 && girder>0){
        c.save(); clip(c,wall,-10,20000,1090); city(t,beat,false); c.restore();
      }
      if(wall>-430&&wall<2350){
        c.drawImage(rock,wall-385,-29,788,1170);
        bloom(c,wall-358,362,230,760,'#ff440d',.23);
        bloom(c,wall+366,545,136,441,'#1c38ef',.17);
      }
      if(girder<2190 && trunk>-228){
        c.save(); c.beginPath(); c.moveTo(girder,-5); c.lineTo(girder-241,1080);
        c.lineTo(2000,1080); c.lineTo(2000,-5); c.clip(); city(t,beat,true);c.restore();
      }
      if(girder>-215 && girder<2380)bridge(girder,t,beat);
      if(trunk<2140){
        if(trunk<-225) sunrise(t,beat);
        else{
          // Feather the change of light behind the trunk.
          const b=transition.getContext('2d'); b.clearRect(0,0,1920,1080);
          c.save(); clip(c,trunk-220,0,2700,1080);
          b.drawImage(c.canvas,0,0); sunrise(t,beat);
          b.globalCompositeOperation='destination-in';
          const g=stops(b.createLinearGradient(trunk-220,0,trunk+220,0),[[0,'#000'],[1,'#0000']]);
          rect(b,g,0,0,1920,1080); b.globalCompositeOperation='source-over';
          c.drawImage(transition,0,0);c.restore();
        }
      }
      if(trunk<2450&&trunk>-2015){
        c.drawImage(sakura,trunk-571,-193,2576,1288);
        c.save();c.globalCompositeOperation='lighter';
        bloom(c,trunk+26,205,608,378,'#ff1b53',.21+beat*.16);
        bloom(c,trunk+661,339,529,281,'#ff3985',.21);c.restore();
      }
      if(t>149&&t<179){petals(t,false);petals(t,true)}
    }
    const transition=canvas(1920,1080,()=>{});
    return {backgrounds};
  };
  window.fx={s,bloom,rect,mod};
})();
