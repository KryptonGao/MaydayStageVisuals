// Orthographic spheres. The stationary studio lighting is baked from the
// surface normals once. Facial paths move in 3D beneath the highlights.
(() => {
  'use strict';
  const {sin,cos,abs,max,min,sqrt,PI,pow,exp}=Math, TAU=PI*2;
  const RED=0,GREEN=1,BLUE=2,PINK=3,GOLD=4;
  const palette=['#ff3524','#00eb87','#10c8ff','#ff21ab','#ffcd27'];
  const colors=[
    [[255,105,46],[255,43,25],[160,2,22],[255,93,74]],
    [[56,255,166],[1,240,129],[0,107,83],[60,255,200]],
    [[51,240,255],[4,185,255],[18,40,174],[21,225,255]],
    [[255,88,188],[255,12,157],[157,0,98],[255,45,160]],
    [[255,239,94],[255,202,25],[225,88,1],[255,214,93]]
  ];
  const ink='#220e23',white='#fffdfa', iris=['#00d992','#f02d3e','#10132a','#03b9ee','#ef2499'];
  const solid=[],small=[],pillow=[],mini=new Map();
  const sat=x=>min(1,max(0,x)),sq=x=>x*x, ease=x=>x*x*(3-2*x);
  function surface(n){
    const c=document.createElement('canvas');c.width=c.height=n;
    return c;
  }
  function bake(n,box,output){
    const planes=colors.map(()=>surface(n)), buf=planes.map(p=>p.getContext('2d').createImageData(n,n));
    const pixels=buf.map(a=>a.data);
    for(let j=0,o=0;j<n;j++)for(let i=0;i<n;i++,o+=4){
      let x=(2*i+1)/n-1,y=(2*j+1)/n-1;
      const q=box?sq(x*x)+sq(y*y):x*x+y*y;
      if(q>1+4/n) continue;
      let z=sqrt(max(0,1-q));
      if(box){
        const f=1/sqrt(x**6+y**6+z**3);
        x=x*x*x*f; y=y*y*y*f; z=z*sqrt(z)*f;
      }
      // Diffuse wrap, floor bounce, cool strip reflected from the back,
      // and a broad soft key with a narrower core.
      const shade=sat(.42+.42*y+.17*x-.225*z);
      const dark=ease(sat((shade-.23)*1.42));
      const lit=ease(sat((.39-shade)*1.72));
      const rim=pow(1-z,3);
      const u=(x+.665)*.84+(y+.44)*.543;
      const v=(y+.44)*.84-(x+.665)*.543;
      let spec=.49*exp(-sq(u/.098)-sq(v/.202))+.32*exp(-sq(u/.19)-sq(v/.36));
      spec+=.18*exp(-sq((x-.54)/.15)-sq((y+.68)/.111));
      spec+=.22*exp(-sq((z-.33)/.11))*sat(-y*1.65-.4);
      spec+=.23*rim*(1-y)*.5+.10*exp(-sq((z-.25)/.12))*sat(x*.9);
      const fill=.31*exp(-sq((z-.28)/.22))*sat(y*2-.17);
      const tint=9*sat(y+.03)+22*rim;
      const grain=((i*31219^j*7919^i*j*349)%97/97-.5)*2.2;
      const alpha=255*sat(.5+(1-q)*n/(box?8:4));
      for(let k=0;k<5;k++){
        let data=pixels[k], [top,mid,lower,edge]=colors[k];
        for(let a=0;a<3;a++){
          let base=mid[a]+(top[a]-mid[a])*lit+(lower[a]-mid[a])*dark;
          base+=(edge[a]-base)*fill;
          const s=a===0?247:a===1?253:255;
          data[o+a]=base+(s-base)*spec+grain+(a===2?tint:0);
        }
        data[o+3]=alpha;
      }
    }
    planes.forEach((p,k)=>{
      p.getContext('2d').putImageData(buf[k],0,0);output[k]=p;
      if(!box){
        let s=surface(360);s.getContext('2d').drawImage(p,0,0,360,360);small[k]=s;
      }
    })
  }
  function init(){
    if(solid.length)return;
    bake(936,false,solid);bake(320,true,pillow);
  }
  // Face points are normalized in the frontal pose, then rotated around
  // the centre of the ball. This also foreshortens the glasses and eyes.
  function face(c,k,a){
    const yaw=a.yaw||0, pitch=a.pitch||0, cy=cos(yaw),sy=sin(yaw),cp=cos(pitch),sp=sin(pitch);
    if(cy<-.59)return;
    const close=1-(a.blink||0), open=a.open||0, spiral=a.spiral, worry=a.worry;
    const gx=a.look||0,gy=a.down||0,roll=a.roll||0;
    c.save();c.rotate(roll);c.lineCap='round';c.lineJoin='round';
    const proj=(x,y)=>{
      let z=sqrt(max(0,1-x*x-y*y)),w=z*cp-y*sp;
      let X=cy*x+sy*w,Y=cp*y+sp*z,Z=w*cy-x*sy;
      if(Z<0){const inv=1/sqrt(X*X+Y*Y+.000001);X*=inv;Y*=inv}
      return [X,Y];
    };
    const point=(x,y)=>c.lineTo(...proj(x,y));
    const M=(x,y)=>c.moveTo(...proj(x,y));
    const Q=(x,y,u,v)=>c.quadraticCurveTo(...proj(x,y),...proj(u,v));
    const C=(x,y,u,v,l,m)=>c.bezierCurveTo(...proj(x,y),...proj(u,v),...proj(l,m));
    const start=(x,y)=>{c.beginPath();M(x,y)};
    const fill=(s)=>{c.fillStyle=s;c.fill()};
    const line=(w=.063,s=ink)=>{c.strokeStyle=s;c.lineWidth=w*max(.09,min(1,cy*1.4));c.stroke()};
    function oval(x,y,rx,ry,color,half=false){
      const n=half?14:28;
      c.beginPath();
      for(let j=0;j<=n;j++){
        const t=(half?PI:TAU)*j/n;
        point(x+cos(t)*rx,y+sin(t)*ry);
      }
      c.closePath(); fill(color)
    }
    let X=[.242,.128,.176,.19,.316][k],Y=[-.049,-.139,-.071,-.087,-.103][k];
    let W=[.168,.165,.106,.179,.211][k],H=[.194,.128,.089,.242,.209][k];
    if(k===BLUE){
      const sc=a.large?1.21:1;
      for(let s of [-1,1]){
        const u=.255*s*sc,v=-.073*sc,r=.065,w=.223*sc,h=.243*sc;
        start(u-w+r,v-h);
        Q(u,v-h-.014,u+w-r,v-h);Q(u+w,v-h,u+w,v-h+r);
        Q(u+w+.006,v,u+w,v+h-r);Q(u+w,v+h,u+w-r,v+h);
        Q(u,v+h-.006,u-w+r,v+h);Q(u-w,v+h,u-w,v+h-r);
        Q(u-w-.009,v,u-w,v-h+r);Q(u-w,v-h,u-w+r,v-h);
        c.closePath();line(.078,'#e69113');line(.069,'#ffdf37');
        if(worry){
          if(s<0){start(-.307,-.438);Q(-.241,-.385,-.131,-.51)}
          else{start(.12,-.505);Q(.21,-.524,.307,-.439)}
          line(.048)
        }
      }
      start(-.067,-.148);Q(0,-.178,.067,-.148);line(.061,'#ffdf37');
    }
    for(const s of [-1,1]){
      let x=X*s,y=Y,half=k===GOLD&&!spiral;
      if(k===BLUE&&spiral) {x=s*.222;W=.144;H=.133}
      if(k===GOLD&&spiral){x=s*.254;H=.161;W=.195;y=-.06}
      const ex=x+gx*(k===BLUE?.034:k===GREEN?.021:.045),ey=y+gy*.038;
      if(close<.079){
        if(k!==BLUE){start(x-W*.8,y);Q(x,y+.004,x+W*.8,y);line(.017,white)}
        continue
      }
      let base=y+(half?(1-close)*.064:0);
      oval(x,base,W,H*close,white,half);
      c.save();c.clip();
      if(spiral){
        c.beginPath();
        for(let j=0;j<74;j++){
          const theta=j*.222-(a.spinClock||0);
          point(x+W*(.045+.0101*j)*cos(theta),base+H*close*(.045+.0101*j)*sin(theta))
        }
        line(.023,k===BLUE?'#f23592':iris[k]);
      }else{
        const shift=k===BLUE?-s*.031:0;
        oval(ex+shift,base+(ey-y)*close,W*(k===BLUE?.53:(k===GREEN?.56:.66)),H*close*(k===GOLD?.69:.72),iris[k],half);
      }
      c.restore()
    }
    if(a.oh){
      oval(0,.238,.115,.118,ink)
    }else if(k===RED){
      if(open>.05){start(-.186,.204);Q(-.01,.251,.194,.194);C(.133,.277+open*.2,-.12,.31+open*.2,-.186,.204);fill(ink)}
      else {start(-.136,.219);point(-.19,.292);Q(-.021,.321,.208,.266);line(.063,'#530e22')}
    }else if(k===GREEN||k===PINK){
      if(open>.01){
        let y=k===GREEN?.179:.224;
        start(-.186,y);Q(-.025,y-.075,.181,y);
        C(.121,y+.32*open,-.129,y+.32*open,-.186,y);
        fill(ink)
      }
      if(k===GREEN){
        start(-.357,.166);C(-.151,.142,-.134,.109,-.058,.219);
        C(.012,.314,.018,.304,.076,.218);C(.168,.086,.208,.165,.349,.182);line(.084,'#102129')
      }else{
        start(-.297,.194);C(-.21,.31,-.088,.183,-.018,.179);
        C(.061,.17,.166,.311,.292,.195);line(.071,'#440c28')
      }
    }else if(k===BLUE){
      if(worry){start(-.211,.364);point(.212,.286);line(.065,'#112040')}
      else{
        let h=a.large?.288:.247;
        start(-.183,h);point(0,h+.153);point(.18,h);
        if(open>.2){Q(0,h-.038,-.183,h);fill(ink);line(.048)}
        else line(.068,'#101835')
      }
    }else if(a.tooth){
      start(-.235,.232);Q(.019,.286,.222,.196);
      C(.322,.536,-.11,.674,-.235,.232);fill(white);
      start(.104,.358);Q(.174,.356,.235,.33);line(.059);
    }else if(open>.1){
      start(-.237,.159);Q(-.024,.245,.224,.161);
      C(.199,.503,-.178,.533,-.237,.159);fill(ink)
    }else{start(-.116,.237);C(-.088,.373,.096,.381,.117,.24);line(.071)}
    c.restore()
  }
  function ball(c,k,x,y,r,a={}){
    if(r<=.2||!Number.isFinite(x+y+r))return;
    const img=a.box?pillow:r<=161?small:solid;
    c.save();c.translate(x,y);c.scale(r*(a.sx||1),r*(a.sy||1));
    c.drawImage(img[k],-1,-1,2,2);
    if(a.club){
      c.save();c.beginPath();c.arc(0,0,.999,0,TAU);c.clip();
      let g=c.createLinearGradient(-.5,-.8,.35,.94);
      g.addColorStop(0,'rgba(62,252,232,.15)');g.addColorStop(.5,'rgba(48,0,194,0)');g.addColorStop(.84,'rgba(42,0,199,.67)');g.addColorStop(1,'rgba(109,22,255,.5)');
      c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
    }
    if(a.next!=null){
      const u=a.turn, split=cos(PI*u);
      c.save();c.beginPath();
      c.arc(0,0,1,-PI/2,PI/2);
      for(let j=0;j<=56;j++){let t=PI/2-j/56*PI;c.lineTo(split*cos(t),sin(t))}
      c.closePath();c.clip();c.drawImage(img[a.next],-1,-1,2,2);
      if(u>.24)face(c,a.next,{...a.enter,yaw:(1-u)*PI});
      c.restore();
      if(u<.76)face(c,k,{...a,yaw:-u*PI})
    }else if(!a.back)face(c,k,a);
    c.restore()
  }
  function sprite(k,kind=0){
    const id=k+kind*5;
    if(!mini.has(id)){
      const c=surface(220),ctx=c.getContext('2d');
      ball(ctx,k,110,110,109.6,{open:kind===1?1:0,back:kind===2,tooth:k===4,box:kind>=3,yaw:kind===4?-.38:0});
      mini.set(id,c)
    }
    return mini.get(id)
  }
  window.Balls={init,ball,sprite,palette,RED,GREEN,BLUE,PINK,GOLD};
})();
