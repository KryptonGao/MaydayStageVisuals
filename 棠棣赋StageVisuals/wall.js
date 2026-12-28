// The road runs down -Z. Each span owns the tower at its near end and a
// continuous mountain strip. Recycle whole spans only after they pass the eye.
(() => {
  'use strict';
  const {smooth} = Tang, T = THREE, D = 144, N = 5;
  const {sin, cos, abs, floor, max, min, PI} = Math;
  const variations = [
    // Horizontal bend, depth of saddle, position of low point, reverse bend
    [14, 15.2, .38,  7.8], [-19, 19, .37,  4.7], [17.6,14.1,.41,-6],
    [-12.2,18,.34,-10.5], [23, 20.7,.42, 5.5]
  ];
  function section(s) {
    const j=floor(s/D), u=(s-j*D)/D;
    const [a,h,m,b]=variations[(j%N+N)%N];
    const f = smooth(.073,.48,u)*(1-smooth(.49,.921,u));
    const x = f*(a + b*sin((u-.18)*PI*2.4));
    const d = u<m ? smooth(.065,m,u) : 1-smooth(m,.933,u);
    return [x,-h*d];
  }
  function hash(x,y) {
    let n = Math.imul(x,1597334677) ^ Math.imul(y,3812015801);
    n = Math.imul(n ^ n>>>16, 0x45d9f3b);
    return ((n ^ n>>>16)>>>0)/4294967296;
  }
  function noise(x,y) {
    const a=floor(x),b=floor(y);
    const u=smooth(0,1,x-a),v=smooth(0,1,y-b);
    return (1-v)*((1-u)*hash(a,b)+u*hash(a+1,b)) + v*((1-u)*hash(a,b+1)+u*hash(a+1,b+1));
  }
  function hills(j) {
    const pos=[], ids=[];
    const cols=192, rows=136;
    for(let r=0; r<=rows; r++) {
      const s=D*(j+r/rows)-10;
      const [cx,cy]=section(s);
      for(let c=0; c<=cols; c++){
        const k=(c-cols/2)*2/cols, dx=(k*.345+k*k*k*.655)*315;
        const x=cx+dx, d=abs(dx);
        let X=x/65, Y=(s+10)/72, scale=1, ridge=0, amp=1;
        for(let octave=0;octave<7;octave++){
          const period=10*scale;
          const q = ((Y*scale)%period+period)%period;
          const u = X*scale+19.7*octave, v = q;
          const n = v<period-1 ? noise(u,v) : noise(u,period-1)*(1-smooth(period-1,period,v)) + noise(u,0)*smooth(period-1,period,v);
          ridge+=amp*(1-abs(n*2-1)); amp*=.49; scale*=2;
        }
        const peak=(ridge-1.04)*57-17 + smooth(56,169,d)*21;
        const base=cy-4.2 - d*.97 + (ridge-1)*max(3,d*.67);
        const h=base+(peak-base)*smooth(9,83,d);
        pos.push(x,h,-s);
        const p=r*(cols+1)+c;
        if(c && r) ids.push(p-cols-2,p-cols-1,p,p,p-1,p-cols-2);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setIndex(ids); g.computeVertexNormals();
    return g;
  }
  function masonry(j) {
    let positions=[], tex=[], ao=[], indices=[], verts=0;
    const base=j*D;
    function quad(a,b,c,d,w,h,u,v,k=1,edge=k) {
      for(const p of [a,b,c,d]) positions.push(p[0],p[1],-p[2]);
      ao.push(k,k,edge,edge);
      tex.push(u,v,u+w,v,u+w,v+h,u,v+h);
      indices.push(verts,verts+1,verts+2,verts,verts+2,verts+3);
      verts+=4;
    }
    // A sheared rectangular course of masonry. The top can follow the incline independently.
    function block(a,b,l,r,y,z,dh,scale,k,cap=1,dy=0,sides=true,underside=false) {
      const [x0,h0]=section(a), [x1,h1]=section(b);
      const L=x0+l,R=x0+r,U=x1+l,V=x1+r, p=h0+y,q=h1+z,P=p+dh,Q=q+dh+dy;
      const w=(r-l)/scale, len=(b-a)/scale, h=dh/scale;
      const u=(a-base)/scale, v=y/scale, offset=hash(floor(a*13),floor(l*50));
      const A=[L,p,a], B=[R,p,a], C=[V,q,b], E=[U,q,b],
            F=[L,P,a], G=[R,P,a], H=[V,Q,b], I=[U,Q,b];
      quad(A,E,I,F,len,h,u,v,k,cap*k);
      quad(B,C,H,G,len,h,u,v,k,cap*k);
      quad(F,G,H,I,w,len,l/scale+offset,u,k*cap);
      if(underside) quad(A,B,C,E,w,len,l/scale,u,k*.62);
      if(sides) {
        quad(A,B,G,F,w,h,l/scale,v,k,cap*k);
        quad(E,C,H,I,w,h,l/scale,v,k,cap*k);
      }
    }
    const box=(a,b,l,r,y,z,k=1,scale=3.9,bottom=false)=>block(base+a,base+b,l,r,y,y,z-y,scale,k,1,0,true,bottom);
    // Five archways with a continuous barrel vault. Narrow gaps between
    // the piers throw shafts of moonlight across the floor.
    box(-10,10,-6.8,6.8,-13,0, .94,5.5);
    for(const dir of [-1,1]) {
      const pair=(l,r)=>dir<0?[-r,-l]:[l,r];
      box(-10,10,...pair(5.8,6.8),4.25,10,.57);
      box(-10.19,10.19,...pair(6.68,7.03),9.44,9.93,.97);
      for(let k=-5;k<=5;k++) {
        box(k*1.81-.49,k*1.81+.49,...pair(5.85,6.79),9.96,11.12,.85);
        box(k*1.81-.54,k*1.81+.54,...pair(5.78,6.86),11.12,11.25,1);
      }
      for(let n=-3;n<=3;n++) {
        box(dir*9.6-.42,dir*9.6+.42,n*1.76-.46,n*1.76+.46,9.96,11.12,.81);
        box(dir*9.6-.46,dir*9.6+.46,n*1.76-.53,n*1.76+.53,11.12,11.25);
      }
      for(let n=0;n<5;n++) {
        const a=-10+n*4.52,b=a+1.92;
        const k=n===0||n===4?.85:.47;
        box(a,b,...pair(2.74,6.8),0,9.96,k);
        box(a-.1,b+.1,...pair(2.60,5.95),2.62,2.86,k*1.1);
        box(a-.11,b+.11,...pair(2.63,6.88),0,.26,k);
        if(n<4) {
          box(b,a+4.52,...pair(5.8,6.8),0,.85,.65);
          box(b,a+4.52,...pair(3.1,5.81),4,9.9,.53,4,true);
        }
      }
    }
    box(-10,10,-6.8,6.8,6.02,9.98,.9);
    box(-10.22,-9.94,-7.04,7.04,9.44,9.93,1);
    box(9.94,10.22,-7.04,7.04,9.44,9.93,1);
    const arc=(a,b,r0,r1,rim,k)=>{
      for(let n=0;n<26;n++){
        const l=n*PI/26, r=(n+1)*PI/26;
        const vertex=(angle,rad,s)=>[cos(angle)*abs(rad),rad>0?2.78+sin(angle)*rad:6.12,s+base];
        const A=vertex(l,r0,a),B=vertex(r,r0,a),C=vertex(r,r0,b),E=vertex(l,r0,b);
        const x1=vertex(l,r1,a), x2=vertex(r,r1,a), x3=vertex(r,r1,b), x4=vertex(l,r1,b);
        const u=.079*n,v=(r1-r0)/4, col=k*(.85+.24*hash(n,j));
        quad(A,B,C,E,.08,(b-a)/4,u,a/4,col*.78);
        quad(A,B,x2,x1,.08,v,u,0,col);
        quad(E,C,x3,x4,.08,v,u,0,col);
        if(rim)quad(x1,x2,x3,x4,.08,(b-a)/4,u,a/4,col);
      }
    };
    arc(-10,10,3.1,-3.1,false,.48);
    for(let n=0;n<5;n++) {
      const a=-10+n*4.52;
      arc(a-.12,a+2.04,2.74,3.17,true,n===0||n===4?1.03:.67);
    }
    // Wall core, stair risers, flagstones, pierced crenels and overhanging coping.
    const n=66, length=(D-20)/n, tread=length/5;
    for(let i=0;i<n;i++){
      const a=base+10+i*length,b=a+length;
      block(a,b,-3.34,3.34,-21,-21,20.66,4.7,.60,1.4,0,false);
      for(let k=0;k<5;k++){
        const c=a+k*tread, d=c+tread, y=section((c+d)/2)[1];
        const e0=y-section(c)[1], e1=y-section(d)[1];
        block(c,d,-2.68,2.68,e0-.54,e1-.54,.54,6.52,.80+.18*hash(i*5+k,j),1.08);
      }
      for(const dir of [-1,1]){
        const X=(l,r)=>dir===1?[l,r]:[-r,-l];
        const d=a+length*.63, m=a+length*.225, o=a+length*.405;
        const tint=.91+.13*hash(i,dir);
        block(a,b,...X(2.58,3.36),-.63,-.63,1.51,3.58,.71*tint,1.28,0,false);
        block(a,m,...X(2.58,3.36),.88,.88,.71,3.58,tint);
        block(o,d,...X(2.58,3.36),.88,.88,.71,3.58,tint);
        block(m,o,...X(2.58,3.36),1.24,1.24,.35,3.58,tint,1,0,true,true);
        block(a-.04,d+.04,...X(2.52,3.42),1.59,1.59,.14,5.26,tint,1.15);
        block(d,b,...X(2.55,3.39),.88,.88,.09,4.6,tint,1.02);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
    g.setAttribute('shade',new T.Float32BufferAttribute(ao,1));
    g.setIndex(indices); g.computeVertexNormals();
    return g;
  }

  Tang.buildWall = function(scene, camera, mats, lamps){
    const spans=[];
    for(let j=0;j<N;j++){
      const group=new T.Group();
      group.add(new T.Mesh(hills(j),mats.hills),new T.Mesh(masonry(j),mats.wall));
      scene.add(group);
      const fires=[];
      const add=(s,x,y,w)=> {
        const [cx,cy]=section(j*D+s);
        fires.push([cx+x,cy+y,-(j*D+s),w]);
      };
      add(-9.5,0,10.34,4.6); add(-9.46,-2.52,10,2.42);add(-9.51,2.4,10,2.73);
      for (let f=0; f<8; f++) {
        const s = 13+15.75*f+hash(j,f)*5;
        add(s, (f%2===j%2?-1:1)*(1.15+hash(f,j)*1.16),.06,1.49+hash(j+1,f)*1.19);
      }
      spans.push({group,fires});
    }
    const aim=new T.Vector3();
    return function animate(q) {
      const {seg,p,t,cover}=q, j = seg%N;
      const u = p + .014*sin(p*PI*2);
      const s=(j+u)*D;
      const [x,y]=section(s);
      const arch=smooth(.049,.212,u)*(1-smooth(.79,.937,u));
      const hump = (a,b)=>Math.exp(-(((u-a)/b)**2));
      const mirror=variations[j][0]>0?1:-1;
      const deck = [1,1.6,1,1.5,.86][j];
      let rise = arch*(.63 + deck*6.9*hump(.263,.162) + 1.02*hump(.72,.077));
      let slide = arch*mirror*(1.12*sin(u*9.7)+[3.6,-5.7,5.1,-3.2,6.4][j]*hump(.403,.173));
      const shake=(q.shake*(.036*q.hit+.1*Math.exp(-q.life*4)));
      let fov=62+3.5*arch*sin((u-.04)*2*PI)+q.thrust*8;
      const ahead=13+10*arch+rise;
      const [ax,ay]=section(s+ahead), [farX,farY]=section(s+ahead+17);
      const k = arch * .24;
      camera.position.set(x+slide+shake*sin(t*61),y+2.16+rise+shake*cos(t*41),-s);
      // Follow the parapets into the gate, then let the horizon come back into view
      // before the fast drop on the far side of the pass.
      const tilt = (seg===4 || seg===9 ? .48 : .33) + (q.reduced ? .08 : 0);
      const yTarget=ay+(farY-ay)*k+2.23+arch*(.9+hump(.68,.24)*1.8);
      const h=yTarget+max(0,camera.position.y-yTarget)*tilt*(1-smooth(.22,.44,u));
      aim.set(ax+(farX-ax)*k,h,-s-ahead);
      if(cover) {
        camera.position.set(x-3.9,y+4.5,-s);
        aim.set(ax-1.25,ay+8.6,-s-ahead);
        fov=61;
      }
      camera.lookAt(aim);
      if(!cover)camera.rotateZ((q.reduced ? .4 : 1)*arch*(.039*mirror*sin(PI*2*u)+.008*cos(.9*t)) + shake*.026*cos(38*t));
      camera.fov=fov; camera.updateProjectionMatrix();
      q.azimuth = (aim.x-camera.position.x)/ahead;
      q.pitch = (aim.y-camera.position.y)/ahead;
      const emitters = [];
      for(let n=-1;n<4;n++){
        const id=(j+n+N)%N, {group,fires}=spans[id];
        group.visible = n>=0 || u<.04;
        group.position.z = -(j+n-id)*D;
        if(n>=0 && n<3)for(const [fx,fy,fz,w] of fires){
          const z=fz+group.position.z, dz=-z-s;
          if(dz> -6 && dz<245)emitters.push([fx,fy,z,w]);
        }
      }
      emitters.sort((a,b)=>b[2]-a[2]);
      lamps(emitters,q);
    };
  };
})();
