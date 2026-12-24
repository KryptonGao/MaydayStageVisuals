import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Aircraft coordinates are in metres, with +Z forward and +Y up.
const PI = Math.PI, tau = PI * 2, { cos, sin, sqrt, pow, abs } = Math;
const mix = (a,b,t) => a+(b-a)*t;
const point = (x,y,z) => new THREE.Vector3(x,y,z);
const smooth = (color,metalness=.33,roughness=.3,extra={}) =>
  new THREE.MeshStandardMaterial({color,metalness,roughness,...extra});

// STARLUX's published colours, with brighter metal highlights under the stage lights.
const paint={ivory:'#fbfaf6',obsidian:'#3e454a',gold:'#80724f',rose:'#8f644d'};
function metallic(c,x0,y0,x1,y1,rose=false) {
  const g=c.createLinearGradient(x0,y0,x1,y1);
  const tones=rose ? [paint.rose,'#ba8264','#dbac88','#b97956',paint.rose]
                   : [paint.gold,'#b99a58','#debe7c','#b29251',paint.gold];
  tones.forEach((tone,i)=>g.addColorStop(i/4,tone));
  return g;
}

function fabric(w,h,draw) {
  const c=document.createElement('canvas');
  c.width=w; c.height=h;
  draw(c.getContext('2d'),w,h);
  const tex=new THREE.CanvasTexture(c);
  tex.colorSpace=THREE.SRGBColorSpace;
  tex.anisotropy=6;
  return tex;
}

function skin(n,m,pointAt,flip=false) {
  const pos=[],uv=[],tri=[];
  for(let j=0;j<=m;j++){
    for(let i=0;i<=n;i++){
      const s=i/n,t=j/m;
      const [x,y,z,u=s,v=t]=pointAt(s,t,i,j);
      pos.push(x,y,z); uv.push(u,v);
      if(j<m&&i<n) {
        const a=j*(n+1)+i,b=a+n+1;
        if(flip) tri.push(a,b,a+1,a+1,b,b+1);
        else tri.push(a,a+1,b,a+1,b+1,b);
      }
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(tri); g.computeVertexNormals();
  return g;
}
function add(parent,geometry,material,x=0,y=0,z=0) {
  const o=new THREE.Mesh(geometry,material);
  o.position.set(x,y,z); parent.add(o);
  return o;
}
function revolve(parent,mat,profile,count=80) {
  const g=skin(count,profile.length-1,(u,v,i,j)=>{
    const [z,r]=profile[j];
    return [r*sin(u*tau),r*cos(u*tau),z];
  });
  return add(parent,g,mat);
}

// Squared, condensed lettering from the aircraft livery.
function title(ctx,x,y,sign,color=paint.obsidian) {
  const glyphs={
    F:'M0 0H83V19H19V41H73V59H19V100H0Z',
    L:'M0 0H19V75Q19 81 25 81H80V100H25Q0 100 0 77Z',
    Y:'M0 0H23L51 39L79 0H102L61 59V100H41V59Z',
    T:'M0 0H98V19H59V100H39V19H0Z',
    O:'M25 0H82Q107 0 107 25V74Q107 100 82 100H25Q0 100 0 75V25Q0 0 25 0M26 19Q19 19 19 26V74Q19 81 26 81H81Q88 81 88 74V26Q88 19 81 19Z',
    2:'M0 0H67Q91 0 91 25V37Q91 61 67 61H27Q19 61 19 69V81H91V100H0V66Q0 42 26 42H65Q72 42 72 35V26Q72 19 65 19H0Z',
    5:'M0 0H92V19H19V39H62Q92 39 92 69Q92 100 62 100H0V81H61Q73 81 73 69Q73 58 61 58H0Z',
    H:'M0 0H19V40H76V0H95V100H76V59H19V100H0Z'
  };
  ctx.save();
  ctx.translate(x+(sign<0?21.2:0),y); ctx.scale(.0214*sign,.0202);
  ctx.fillStyle=color;
  const widths=[83,80,102,23,98,107,23,91,92,98,95];
  [...'FLY TO 25TH'].forEach((l,i)=>{
    if(l!==' ') ctx.fill(new Path2D(glyphs[l]),'evenodd');
    ctx.translate(widths[i]+8,0);
  });
  ctx.restore();
}

function paintHull(light) {
  return fabric(light?2304:4608,light?768:1536,(c,w,h)=>{
    c.fillStyle=light?'#000':paint.ivory; c.fillRect(0,0,w,h);
    for(const sign of [1,-1]){
      c.save();
      c.translate(0,h/2);
      c.scale(w/72,sign*h/(2*PI*3.9)); c.translate(0,3.9*PI/2);
      // Local horizontal coordinate is distance from the nose, vertical is arc length from beltline.
      const rect=(x,y,b,d,r,fill,stroke='',lw=.015)=>{
        c.beginPath(); c.roundRect(x,y,b,d,r);
        if(fill) {c.fillStyle=fill;c.fill();}
        if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke();}
      };
      const stripe=(p,fill)=>{
        c.fillStyle=fill; c.fill(new Path2D(p));
      };
      if(!light) {
        // Leave a continuous ivory sweep between the gold cheatline and the
        // graphite belly. Both curves meet their mirror smoothly underneath.
        stripe('M11.65 6.16 C11.65 3.58 19 1.36 30 1.39 C42 1.42 51 2.45 58 2.52 Q66 2.57 72 1.46 V6.16Z',paint.obsidian);
        stripe('M3.64 6.16 C3.64 3.23 16 .84 28 .87 C41 .89 49 1.84 56 1.57 C63.2 1.3 66.3 -2.2 66.3 -6.16 H70.3 C70.3 -2 64 1.72 56 2.04 C48.4 2.31 40 1.23 28 1.2 C19 1.21 8.53 3.97 8.53 6.16Z',
          metallic(c,0,6,0,-1.4));
        // Fine circumferential seams and flush fasteners.
        for(const l of [6.7,9.2,13.9,22.15,30.45,36,44.3,51.9,59.8,66.8]){
          rect(l,-5.8,.012,11.7,0,'#12274b27');
          rect(l+.018,-5.8,.016,11.7,0,'#ffffff9b');
          for(let q=-5;q<5.8;q+=.105)rect(l-.034,q,.014,.018,0,'#17264333');
        }
        for(const y of [-2.12,1.43,2.75,4.92]) rect(4.5,y,63,.011,0,'#14264b21');
        // Flush access covers, fasteners and static ports on the cheeks.
        const joint=c.createLinearGradient(0,-1.35,0,3.65);
        joint.addColorStop(0,'#16294800');joint.addColorStop(.55,'#16294857');joint.addColorStop(1,'#16294800');
        rect(1.27,-1.35,.021,5,0,joint);
        rect(1.32,1.32,1.42,1.18,.09,'','#132b4d38',.019);
        rect(1.36,1.36,1.34,1.10,.06,'','#ffffff90',.015);
        for(const row of [1.48,2.33]){
          for(let j=0;j<5;j++)rect(1.46+.277*j,row,.029,.044,.012,'#0b1b3d55');
        }
        for(const y of [.18,.58]){
          rect(2.5,y,.225,.215,.09,'#adbbd0','#fbfdff',.022);
          rect(2.551,y+.055,.113,.112,.055,'#3a4761');
        }
        for(const a of [8.55,37.45,44.5,58.4]){
          c.save();
          if(a===37.45){c.translate(a,0);c.scale(.83,1);c.translate(-a,0);}
          rect(a-.66,-1.32,1.32,2.48,.14,'','#2d426a',.034);
          rect(a-.585,-1.25,1.17,2.35,.09,'','#8e9aa5',.02);
          rect(a-.14,-.92,.28,.36,.13,'#64728e','#cad3db',.05);
          rect(a-.12,-.9,.24,.32,.1,'#1c284b');
          rect(a-.28,-.4,.57,.105,.02,'#a5aeb4','#334575',.014);
          rect(a-.23,-.38,.37,.039,.01,'#24374f');
          rect(a-.145,.84,.29,.08,.018,'#ce2632');
          rect(a-.58,1.1,1.16,.063,.02,'#445868');
          c.restore();
        }
        for(const [x,y] of [[4.7,.5],[5.3,.7],[8,1.8],[9.23,1.53],[11,1.0],[24,-2.36],[31,-1.55]]){
          rect(x,y,.14,.16,.04,'#768399','#415770',.02);
          rect(x+.14,y+.043,.28,.035,0,'#7b869c');
          rect(x+.14,y+.111,.22,.018,0,'#788296');
        }
        c.save();c.translate(0,-.54);
        c.lineWidth=.057; c.strokeStyle=paint.obsidian; c.lineJoin='round';
        c.stroke(new Path2D('M11.8 -.11L11.66 -1.52L12.5 -.61L13.34 -1.52L13.19 -.11M11.91 -.11L12.5 -1.92L13.1 -.11M11.9 -.07L13.13 -.07'));
        c.restore();
        title(c,14.28,-2.28,sign);
        c.save(); c.translate(12.51,-.38); c.scale(sign,1);
        c.font='bold 0.177px sans-serif';c.fillStyle=paint.obsidian;c.textAlign='center';c.fillText('MAYDAY',0,0); c.restore();
        c.save(); c.translate(10.47,.68); c.scale(sign,1);
        c.font='0.29px sans-serif';c.fillStyle=paint.obsidian;c.textAlign='center';c.fillText('B-58304',0,0);c.restore();
      }
      for(let i=0;i<74;i++){
        const a=9.84+i*.67;
        if([37.45,44.5,58.4].some(z=>abs(a-z)<.93))continue;
        const fade=.52+.46*sin(a*14.1)**2;
        if(!light) {
          rect(a-.17,-.334,.34,.478,.16,'#9faac0','#eff4fc',.025);
          rect(a-.138,-.292,.276,.412,.13,'#162240');
          rect(a-.1,-.248,.2,.285,.085,'#6c6175');
        } else {
          c.globalAlpha=fade;
          rect(a-.122,-.267,.244,.36,.1,'#ffcc8c');
          rect(a-.07,-.2,.14,.23,.05,'#fffbe4');
          c.globalAlpha=1;
        }
      }
      c.restore();
    }
  });
}

// Sections from nose to tail: Z, half-width, half-height, vertical centre.
const profile=[
  [36,0,0,-1.07],[35.55,1.015,.84,-1.053],[34.65,1.698,1.37,-.999],
  [33.88,2.07,1.68,-.912],[33.15,2.39,2.028,-.761],
  [32,2.85,2.742,-.403],[30.45,3.39,3.38,-.128],
  [28.5,3.8,3.82,-.026],[26,3.9,3.94,0],[21,3.9,3.94,0],
  [-13,3.9,3.94,0],[-17,3.87,3.87,.04],[-22,3.52,3.36,.41],
  [-27,2.71,2.39,1.00],[-31,1.71,1.43,1.58],[-34,.87,.76,1.95],
  [-35.9,.34,.34,2.13],[-36,.32,.32,2.14]
];
// Interpolate squared radii at the nose so the surface closes smoothly on its axis.
const noseSections=profile.map(([z,r,h,k])=>[z,r*r,h*h,k]);
function section(z) {
  const sections=z>=21?noseSections:profile;
  let i=0;
  while(i<sections.length-2&&z<sections[i+1][0])i++;
  const [a,b,c,d]=[sections[Math.max(0,i-1)],sections[i],sections[i+1],sections[Math.min(i+2,sections.length-1)]];
  const dz=c[0]-b[0],t=(z-b[0])/dz;
  return [1,2,3].map(k=>{
    const m0=(c[k]-a[k])/(c[0]-a[0])*dz;
    const m1=(d[k]-b[k])/(d[0]-b[0])*dz;
    const q=mix(b[k],c[k],t*t*(3-2*t))+t*(1-t)*((1-t)*m0-t*m1);
    return sections===noseSections&&k!==3?sqrt(Math.max(0,q)):q;
  });
}
// Broader cockpit shoulders fade into the circular cabin behind the first door.
function noseWidth(z,vertical) {
  const c=THREE.MathUtils.clamp(vertical,-1,1);
  return 1+THREE.MathUtils.smoothstep(z,21.5,27)*(.058*c+(c>0 ? .067 : -.046)*c*c);
}
function frontZ(x,y) {
  let a=26,b=36;
  for(let i=0;i<16;i++){
    const z=(a+b)/2,[r,h,k]=section(z);
    const v=(y-k)/h;
    if((x/(r*noseWidth(z,v)))**2+v*v>1)b=z;
    else a=z;
  }
  return (a+b)/2;
}

function fuselage(parent) {
  const stations=[];
  for(let i=0;i<profile.length-1;i++){
    const start=profile[i][0],end=profile[i+1][0];
    const n=i===0?22:start>26?14:7;
    // Sample evenly in radius near the tip, then along the aircraft's axis.
    for(let j=0;j<n;j++) stations.push(mix(start,end,i===0?(j/n)**2:j/n));
  }
  stations.push(-36);
  const radii=stations.map(section);
  const sides=144;
  const geo=skin(sides,stations.length-1,(s,t,i,j)=>{
    const [r,h,k]=radii[j],a=(s-.5)*tau,z=stations[j];
    return [r*sin(a)*noseWidth(z,cos(a)),h*cos(a)+k,z,(36-z)/72,1-s];
  });
  const normals=geo.attributes.normal;
  for(let i=0;i<=sides;i++) normals.setXYZ(i,0,0,1);
  // The lower skin is in the shadow of the nose and wing roots. Keep the
  // specular reflections from the stage lights on top of this soft shading.
  const shade=[];
  for(let i=0;i<normals.count;i++){
    const x=geo.attributes.position.getX(i),y=geo.attributes.position.getY(i),z=geo.attributes.position.getZ(i);
    const low=THREE.MathUtils.smoothstep(-normals.getY(i),.02,.84);
    const under=THREE.MathUtils.smoothstep(.42*x*x-y,1.54,3.64);
    const weight=THREE.MathUtils.smoothstep(z,23,30)*(.34*low+.66*under);
    shade.push(1-.73*weight,1-.72*weight,1-.67*weight);
  }
  geo.setAttribute('color',new THREE.Float32BufferAttribute(shade,3));
  // A satin radome diffuses the moving highlights, while the painted body
  // behind the windshield keeps the sharper, glossy reflections.
  const roughness=new THREE.DataTexture(new Uint8Array([255,255,255,255,255,130,255,255]),2,1);
  roughness.magFilter=THREE.LinearFilter;
  roughness.minFilter=THREE.LinearFilter;
  roughness.repeat.x=12;
  roughness.offset.x=.17;
  roughness.needsUpdate=true;
  const enamel=smooth(0xffffff,.24,.58,{
    vertexColors:true,roughnessMap:roughness,map:paintHull(false),
    emissive:0xffebd6,emissiveMap:paintHull(true),emissiveIntensity:1.8
  });
  add(parent,geo,enamel);
  // The luminous stencil is projected onto the aircraft only during the flyover.
  const stencil=fabric(3072,384,(c,w,h)=>{
    c.scale(w/21.2,h/2.1);
    title(c,.15,.04,1,'#fff6ed');
  });
  const lettering=add(parent,skin(64,32,(s,t)=>{
    const z=mix(18,-18,s),a=PI+(0.5-t)*1.144;
    const [r,h,k]=section(z);
    return [(r+.022)*sin(a),(h+.022)*cos(a)+k,z,s,t];
  }),smooth(0xffffff,.21,.3,{map:stencil,emissive:0x948e9c,alphaTest:.15}));
  lettering.name='Belly stencil';
  const glassTex=fabric(1024,192,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,3,h);
    for(const [s,col] of [[0,'#101e35'],[.12,'#396491'],[.29,'#234364'],[.42,'#1c3653'],[.48,'#10223c'],[.79,'#060e23'],[1,'#0b142c']])g.addColorStop(s,col);
    c.fillStyle=g;c.fillRect(0,0,w,h);
    c.transform(1,0,-.35,1,25,0);
    for(const [x,j] of [[64,6],[125,29],[161,3],[410,11],[626,69],[855,7],[875,32],[953,1]]){
      c.fillStyle='#b6e4ff19'; c.fillRect(x,0,j,h);
    }
  });
  const glass=smooth(0xffffff,.32,.2,{map:glassTex,emissive:0xffffff,emissiveMap:glassTex,emissiveIntensity:.25,envMapIntensity:.35});
  const frame=smooth(0x47566d,.65,.34),seal=smooth(0x071426,.15,.41),rim=smooth(0xb2c1cd,.59,.21);
  // The dark windscreen surround wraps around the outboard panes.
  const surround=smooth(0x111822,.14,.45),trim=smooth(0x313b43,.38,.32);
  add(parent,skin(104,20,(s,t)=>{
    const x=(s-.5)*5.18,u=abs(x)/2.59;
    const cap=sqrt(1-THREE.MathUtils.clamp((u-.77)/.23,0,1)**2);
    const y=.66+.24*u+(t-.5)*(1.03-.14*u)*cap;
    return [x,y,frontZ(x,y)+.012];
  }),surround);
  const panels=[
    [[.105,.282],[1.104,.422],[.902,1.116],[.112,1.048]],
    [[1.244,.448],[1.839,.534],[1.569,1.239],[1.047,1.135]],
    [[1.935,.55],[2.278,.595],[2.041,1.223],[1.667,1.256]]
  ];
  for(const sign of [-1,1])for(const [a,b,c,d] of panels) {
    for(const [u,l,mat] of [[1.15,.022,trim],[1.075,.034,frame],[1.045,.045,seal],[1,.057,glass]]) {
      const geom=skin(18,16,(s,t)=>{
        // Round the corners of the panes and follow the changing rake of the cockpit.
        const v=2*s-1,w=2*t-1;
        const i=Math.max(0,abs(v)-.72),j=Math.max(0,abs(w)-.72);
        const m=1-.28/Math.max(.28,Math.hypot(i,j));
        const f=(v-Math.sign(v)*i*m)*u*.5+.5,g=(w-Math.sign(w)*j*m)*u*.5+.5;
        const xy=k=>mix(mix(a[k],b[k],f),mix(d[k],c[k],f),g);
        const x=sign*xy(0),y=xy(1);
        return [x,y,frontZ(x,y)+l,.5+x/5,t];
      },sign<0);
      add(parent,geom,mat);
    }
  }
  // Recess the blades against the lower glazing, with the arms parked outboard.
  for(const sign of [-1,1]) {
    const strip=(track,r,mat)=>{
      const path=track.map(([x,y])=>point(x*sign,y,frontZ(x,y)+.084));
      add(parent,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path),14,r,6,false),mat);
    };
    strip([[.173,.276],[.55,.312],[.978,.382]],.018,seal);
    strip([[.52,.302],[.883,.316],[1.192,.37]],.014,frame);
    // Pitot assemblies stand off the fuselage below the outboard windows.
    for(const [z,angle] of [[31.62,1.62],[31.17,1.73]]){
      const [r,h,k]=section(z);
      const x=r*sin(angle)*noseWidth(z,cos(angle)),y=h*cos(angle)+k;
      const socket=add(parent,new THREE.SphereGeometry(1,12,8),frame,sign*x,y,z);
      socket.scale.set(.062,.092,.149);
      const path=[point(x*sign,y,z),point((x+.128)*sign,y,z+.17),point((x+.15)*sign,y,z+.46)];
      add(parent,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path),10,.036,8,false),rim);
    }
  }
  // Carry the fuselage artwork across the hatch, even while it slides aft.
  const entrance=(z,width,off,mat,painted=false)=>add(parent,skin(1,24,(s,t)=>{
    const a=1.859+t*.746,at=z+width*(.5-s);
    const uv=painted ? [(36-at)/72,.5-a/tau] : [s,t];
    return [(3.9+off)*sin(a),(3.94+off)*cos(a),at,...uv];
  },true),mat);
  entrance(20.5,1.51,.016,frame);
  entrance(20.5,1.43,.029,seal);
  const inside=fabric(128,256,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);
    g.addColorStop(0,'#fffbd7');g.addColorStop(.19,'#ffa34a');g.addColorStop(.33,'#50333d');g.addColorStop(1,'#091023');
    c.fillStyle=g;c.fillRect(0,0,w,h);
    c.fillStyle='#ffecd1'; c.fillRect(5,0,3,h); c.fillRect(w-8,0,3,h);
  });
  entrance(20.5,1.32,.04,new THREE.MeshBasicMaterial({map:inside}));
  const panel=entrance(20.5,1.435,.052,smooth(0xffffff,.24,.30,{map:enamel.map}),true);
  const edge=entrance(20.5,1.49,.046,frame);
  panel.attach(edge);
  const handle=add(parent,new THREE.BoxGeometry(.04,.08,.32),rim,3.33,-2.16,20.12);
  handle.name='latch';panel.name='hatch';
  const finlet=smooth(0xb7bfcc);
  for(const z of [4,-7,-19]){
    const aerial=add(parent,new THREE.BoxGeometry(.087,.55,.23),finlet,0,4.06,z);
    aerial.rotation.x=-.37;
  }
  return (door,gear)=>{
    lettering.visible=gear<.5;
    panel.position.z=-door*1.476;
    panel.position.x=.22*door;
    handle.position.z=20.12+panel.position.z;
    handle.position.x=3.33+panel.position.x;
  };
}

// Swept airfoils formed from chord sections. Each row gives span station,
// centre height, leading edge, trailing edge, half-thickness and local cant.
function foil(rows,sign,mat,parent) {
  const points=rows.map(r=>[...r,0]);
  const sections=[];
  for(let i=0;i<points.length-1;i++) {
    const a=points[i],b=points[i+1];
    const n=Math.ceil((b[0]-a[0])*.8);
    for(let j=0;j<n;j++)sections.push(a.map((x,k)=>mix(x,b[k],j/n)));
  }
  sections.push(points.at(-1));
  const size=points.at(-1)[0];
  const g=skin(56,sections.length-1,(s,t,i,j)=>{
    const [x,y,front,back,r,angle]=sections[j],a=s*tau;
    const q=(1-cos(a))/2;
    const b=r*sin(a)*(.97+.44*cos(a)),z=mix(front,back,q);
    return [sign*(x-b*sin(angle)),y+b*cos(angle)+.042*r*sin(q*PI),z,x/size,s];
  },sign===1);
  return add(parent,g,mat);
}
function tailFin(parent) {
  // Draw on the side elevation, in metres. A chord-based map would stretch
  // the two wing marks and the North Star as the fin tapers towards the tip.
  const map=fabric(1280,768,(c,w,h)=>{
    c.fillStyle=paint.ivory;c.fillRect(0,0,w,h);
    c.scale(w/20,h/12);
    c.translate(-52,0);
    const fill=(d,col)=>{c.fillStyle=col;c.fill(new Path2D(d));};
    fill('M62.7 12 Q68.95 8.35 71.3 4.65 L72.3 4.65 V12Z',metallic(c,65,12,71,5));
    // Upper rose-gold wing, lower earth-gold wing.
    for(const [y,rose] of [[2.88,true],[4.99,false]]){
      c.save();c.translate(64.18,y);
      fill('M0 2.05 Q.21 2.04 .4 1.83 L1.98 .24 Q2.23 0 2.62 0 H4.49 Q4.2 .07 4.03 .27 L2.5 1.83 Q2.28 2.05 1.89 2.05Z',
        metallic(c,.35,1.56,4.1,.47,rose));
      c.restore();
    }
    c.save();c.translate(68.82,3.92);
    c.fillStyle=paint.rose;c.beginPath();
    for(let i=0;i<16;i++){
      const a=i*PI/8, r=i%2?.133:i%4?.353:.68;
      c.lineTo(r*cos(a),r*sin(a));
    }
    c.fill();c.restore();
    c.lineWidth=.022;c.strokeStyle='#3c414c53';
    c.stroke(new Path2D('M70.28 0 L67.4 6.4 Q66.85 7.62 65 9.39 M67.42 0 L57.5 10.24 M67.32 6.64 L70.67 6.64 M68.88 3.1 L71.32 3.1'));
    c.lineWidth=.011;c.strokeStyle='#3e454a32';
    for(let i=1;i<10;i++){
      c.beginPath();c.moveTo(55,i);c.lineTo(72,i);c.stroke();
    }
  });
  const fin=foil([
    [1.79,0,-16,-35,.72],[3.5,0,-20.7,-34.1,.65],[4.1,0,-22.4,-34.2,.62],
    [12,0,-30.2,-35.8,.25],[12.39,0,-30.9,-35.8,.035]
  ],1,smooth(0xffffff,.22,.32,{map}),parent);
  const {uv,position}=fin.geometry.attributes;
  for(let i=0;i<uv.count;i++){
    uv.setXY(i,(-position.getZ(i)-16)/20,(position.getX(i)-1)/12);
  }
  fin.rotation.z=PI/2;
  fin.name='fin';
}
function airfoils(parent) {
  const wingTex=fabric(2048,1024,(c,w,h)=>{
    c.fillStyle='#cad1df';c.fillRect(0,0,w,h);
    c.fillStyle='#9ba7be';c.fillRect(0,470,w,440);
    c.fillStyle='#75839a';c.fillRect(0,455,w,33);
    c.fillStyle='#b3bdca';c.fillRect(0,94,w,117);
    c.fillStyle='#dae2eb';c.fillRect(0,527,w,78);
    for(const x of [60,133,285,470,532,609,735,884,963]){
      c.fillStyle='#303c52';c.fillRect(0,x,w,1.5);
      c.fillStyle='#eef4fc';c.fillRect(0,x+2,w,1.5);
    }
    for(let x=62;x<w;x+=90){
      c.fillStyle='#25385566';c.fillRect(x,0,1,h);
      c.fillStyle='#f3ffff88';c.fillRect(x+1,0,2,h);
      c.fillStyle='#263758ab';c.fillRect(x,475,1,170);
      for(let j=0;j<h;j+=8)c.fillRect(x-2,j,1.1,1.1);
    }
    c.fillStyle=paint.obsidian; c.fillRect(w*.953,0,w*.047,h);
    c.fillStyle=paint.ivory;c.fillRect(w*.988,0,w*.012,h);
  });
  const wing=smooth(0xffffff,.53,.27,{map:wingTex}), chrome=smooth(0xe5eeff,.72,.19);
  const dark=smooth(0x1b2540,.44,.27);
  tailFin(parent);
  for(const sign of [-1,1]) {
    foil([
      [1.96,-1.3,10.3,-10.75,1.07],[5.2,-1.27,8.61,-10.55,.892],
      [12.8,-.68,4.3,-10.4,.681],[15.2,-.45,2.95,-10.31,.602],
      [26.3,.52,-3.8,-11.45,.392],[32.7,1.04,-7.55,-11.92,.224],
      [34.5,1.14,-8.59,-12.11,.165,.14],[35.03,1.31,-9.19,-12.22,.142,.5],
      [35.39,1.63,-9.95,-12.28,.12,.96],[35.58,2.06,-10.52,-12.36,.1,1.25],
      [35.96,3.24,-11.76,-12.61,.075,1.42],[35.97,3.34,-12.04,-12.63,.009,1.5]
    ],sign,wing,parent);
    foil([
      [.4,.98,-23,-33.7,.598],[4.41,1.21,-26.5,-34.34,.475],
      [12.87,2.73,-33.05,-35.34,.122],[13.1,2.77,-33.39,-35.39,.01]
    ],sign,wing,parent);
    for(const [x,y,z,r] of [[7,-1.27,-9,.34],[10,-1.03,-9.4,.3],[16.6,-.48,-9.7,.25],
                              [21,-.095,-10,.239],[24,.167,-10.2,.23],[29,.676,-10.8,.169],[32,.946,-11.3,.137]]){
      const f=add(parent,new THREE.SphereGeometry(r,12,8),dark,sign*x,y,z);
      f.scale.set(1,.87,7); f.rotation.x=.043;
    }
    const r=add(parent,new THREE.SphereGeometry(1,16,10),chrome,sign*34.81,1.257,-9.47);
    r.scale.set(.55,.11,.72);r.rotation.y=sign*.55;
  }
}

function lamps(parent) {
  const stars=[];
  const glow=fabric(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64);
    for(const [p,a] of [[0,1],[.034,1],[.078,.8],[.16,.34],[.25,.20],[.53,.055],[1,0]])g.addColorStop(p,'rgba(255,255,255,'+a+')');
    c.fillStyle=g;c.fillRect(0,0,128,128);
  });
  const light=(x,y,z,color,size,rate,stretch=1)=>{
    const sprite=new THREE.Sprite(new THREE.SpriteMaterial({
      color,map:glow,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false
    }));
    sprite.position.set(x,y,z);sprite.scale.set(size*stretch,size,1);
    parent.add(sprite);stars.push([sprite,rate]);
  };
  for(const sign of [-1,1]){
    light(sign*35.02,1.38,-8.88,sign<0?0x32ffdc:0xff2532,2.2,0);
    light(sign*35.24,1.55,-9.45,0xe0f5ff,7.9,1,1.95);
    light(sign*6.27,-1.14,8.18,0xffecc9,3.16,2,1.54);
    light(sign*6.47,-1.18,8.08,0xffebc5,1.71,2,1.5);
  }
  light(0,4.11,8.18,0xff2e1e,5.9,3,1.76);
  light(0,-4.14,12,0xff321d,7.9,3,1.5);
  return (t,p)=>{
    const strobe=(t*1.18)%1;
    for(const [s,r] of stars) {
      s.material.opacity = r===0?.98:r===1?strobe<.05||(strobe>.14&&strobe<.18)?1:0
        :r===2?.5+p*.48:pow(Math.max(0,cos(t*tau*.86)),16);
    }
  };
}

function engines(parent) {
  // Draw the cowling seams on the enamel so they can't flicker against it
  // when the camera looks almost edge-on down the length of the nacelle.
  const cowling=fabric(1024,512,(c,w,h)=>{
    c.fillStyle=paint.obsidian;c.fillRect(0,0,w,h);
    for(const i of [2,4,6]){
      const y=Math.round(h*i/7);
      c.fillStyle='#141c22';c.fillRect(0,y-1,w,2);
      c.fillStyle='#a6acaf';c.fillRect(0,y+1,w,1);
      c.fillStyle='#8b939c';
      for(let j=0;j<w;j+=8)c.fillRect(j,y-3,1,1);
    }
    for(const x of [w*.25,w*.75]){
      c.fillStyle='#b8bec0';c.fillRect(x-16,347,32,20);
      c.fillStyle='#42474c';c.fillRect(x-14,349,28,16);
      c.fillStyle='#9fa5ab';
      for(let i=0;i<3;i++)c.fillRect(x-11,352+4*i,22,1.5);
      c.strokeStyle='#232a31';c.lineWidth=1.5;
      c.beginPath();c.roundRect(x+33,208,24,63,5);c.stroke();
    }
  });
  const casing=smooth(0xffffff,.36,.29,{map:cowling}),pylon=smooth(0xd2d5d7,.39,.31);
  const polished=smooth(0xb6c5d4,.74,.24,{emissive:0x182346});
  const lip=smooth(0xc8d4e1,.69,.2);
  const intake=smooth(0x0e172d,.32,.64);
  const shadow=smooth(0x020713,.07,.62);
  const cone=smooth(0x0a1225,.37,.38);
  const blade=smooth(0x506f97,.68,.32,{side:THREE.DoubleSide,emissive:0x1d579f});
  const stripe=smooth(0xc7eaff,.46,.29,{side:THREE.DoubleSide,emissive:0x5cb7ed});
  const blue=new THREE.MeshBasicMaterial({color:0x95e4ff});
  const rotor=new THREE.Group(); const count=26;
  // A swept fan with a twisted, dished face and bright leading edges.
  function fanLayer(mat,part,raise) {
    const geometry=skin(4,14,(s,t)=>{
      const a=-.73*(t-.58)**2+.11*t+(s*part-.52)*(.17+.21*pow(1-t,2));
      const r=.47+1.177*t;
      return [r*cos(a),r*sin(a),.21*(1-t)-.18*s*part+.085*sin(s*part*PI)+raise];
    },true);
    const inst=new THREE.InstancedMesh(geometry,mat,count);
    for(let i=0;i<count;i++)inst.setMatrixAt(i,new THREE.Matrix4().makeRotationZ(i*tau/count));
    rotor.add(inst);
  }
  fanLayer(blade,1,0); fanLayer(stripe,.12,.007);
  const hub=revolve(rotor,cone,[[.614,.01],[.60,.127],[.56,.23],[.459,.352],[.30,.43],[0,.49]],48);
  hub.scale.x=hub.scale.y=1.31;
  const helix=[];
  for(let j=0;j<=22;j++){
    const t=j/22,a=t*6.41,r=.031+.297*t;
    helix.push(point(r*cos(a),r*sin(a),.634-r*r*1.29));
  }
  const line=add(rotor,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helix),28,.022,5,false),blue);
  line.scale.x=line.scale.y=1.31;
  const pod=new THREE.Group();
  // Lip of a turbofan, acoustic lining, tapered nacelle and bypass nozzle.
  revolve(pod,casing,[[3.17,1.975],[2.74,2.046],[1.85,2.12],[.76,2.14],[-.78,2.08],[-1.97,1.94],[-2.72,1.78],[-3.4,1.56]]);
  revolve(pod,lip,[[3.18,1.694],[3.365,1.741],[3.451,1.82],[3.445,1.899],[3.335,1.948],[3.164,1.981]]);
  revolve(pod,intake,[[1.82,1.646],[2.42,1.679],[3.187,1.696]]);
  revolve(pod,shadow,[[1.81,1.67],[1.81,.002]]);
  revolve(pod,polished,[[-3.31,1.61],[-3.64,1.514],[-3.69,1.40]]);
  revolve(pod,shadow,[[-3.69,1.4],[-3.69,.028]]);
  revolve(pod,polished,[[-3.51,1.063],[-4.38,.93],[-4.76,.618]]);
  revolve(pod,cone,[[-4.58,.76],[-5.33,.109]]);
  batch(pod);
  const fanMounts=[];
  for(const sign of [-1,1])for(const inner of [true,false]){
    const x=(inner?13:26.3)*sign, y=inner?-3.55:-2.27,z=inner?5.19:-2.24;
    const instance=pod.clone();
    const fan=rotor.clone();
    fan.position.z=2.128;
    instance.position.set(x,y,z);
    instance.rotation.y=-sign*(inner?.016:.032);
    instance.add(fan);
    fanMounts.push(fan);
    parent.add(instance);
    const support=foil([
      [0,0,1.44,-6.17,.322],[.68,0,.44,-6.34,.37],
      [1.65,0,-1.35,-6.7,.518],[2,0,-2.14,-6.61,.218]
    ],1,pylon,parent);
    support.rotation.z=PI/2;
    support.position.set(x,y+1.68,z);
    support.scale.x=.721;
  }
  return (t,power)=>{
    // Angular speed is deliberately below blade-passing alias at 60 Hz.
    fanMounts.forEach((obj,i)=>obj.rotation.z=-(1.53+t*.0011)*t+i*.429);
    blade.emissiveIntensity=.16+power*1.09;
    stripe.emissiveIntensity=.27+power*1.62;
  };
}

// Keep fixed subassemblies in a single draw call per finish.
function batch(part) {
  const surfaces=new Map();
  for(const child of part.children) {
    if(!child.isMesh||child.isInstancedMesh||child.name||child.children.length)continue;
    if(!surfaces.has(child.material))surfaces.set(child.material,[]);
    surfaces.get(child.material).push(child);
  }
  for(const [mat,set] of surfaces){
    if(set.length<2)continue;
    const g=mergeGeometries(set.map(o=>{
      o.updateMatrix();
      return o.geometry.clone().applyMatrix4(o.matrix);
    }));
    if(g){
      part.remove(...set);
      add(part,g,mat);
    }
  }
}

function landingGear(parent) {
  const steel=smooth(0xa2b1c6,.64,.33),joint=smooth(0x465269,.47,.43);
  const rubber=smooth(0x0b0e15,.03,.8), brake=smooth(0x151e2c,.39,.44);
  const lamp=new THREE.MeshBasicMaterial({color:0xfff9e0});
  const wheel=new THREE.Group();
  const tire=add(wheel,new THREE.TorusGeometry(.501,.193,12,36),rubber);
  tire.rotation.y=PI/2;tire.scale.z=1.32;
  const rod=(p,from,to,r,material=steel)=>{
    const axis=to.clone().sub(from),center=to.clone().add(from).multiplyScalar(.5);
    const tube=add(p,new THREE.CylinderGeometry(r,r,axis.length(),14),material);
    tube.position.copy(center);
    tube.quaternion.setFromUnitVectors(point(0,1,0),axis.normalize());
    return tube;
  };
  const cross=(g,x,y,z,r,len,m)=>rod(g,point(x-len/2,y,z),point(x+len/2,y,z),r,m);
  cross(wheel,0,0,0,.389,.254,rubber);
  cross(wheel,0,0,0,.341,.28,steel);
  cross(wheel,0,0,0,.304,.298,brake);
  cross(wheel,0,0,0,.253,.316,joint);
  cross(wheel,0,0,0,.123,.364,steel);
  for(let i=0;i<8;i++)cross(wheel,0,.184*sin(i*PI/4),.184*cos(i*PI/4),.033,.328,brake);
  batch(wheel);
  function bogie(front,offset,length) {
    const main=new THREE.Group(),factor=front?.735:1;
    const end=-length+.694*factor;
    const strut=(y1,y2,r,m)=>rod(main,point(0,y1,0),point(0,y2,0),r,m);
    strut(0,end,.125*factor,steel);
    strut(0,end*.68,.19*factor,joint);
    strut(end*.23,end*.61,.196*factor,steel);
    for(const s of [.15,.29,.62,.69,.95])strut(end*s-.063,end*s+.063,.226*factor,brake);
    for(const sign of [-1,1]) {
      rod(main,point(sign*.11,0,sign*1.09),point(0,end*.52,0),.069,joint);
      if(front) {
        add(main,new THREE.BoxGeometry(.077,1.28,1.18),steel,.499*sign,-1.48,0);
        add(main,new THREE.SphereGeometry(.093,10,6),lamp,.117*sign,end*.59,.149);
      }
    }
    if(!front) {
      rod(main,point(0,end,-.839),point(0,end,.839),.177,joint);
      const side=-Math.sign(offset[0]);
      rod(main,point(.06*side,end*.62,0),point(1.48*side,-.43,0),.104,steel);
      rod(main,point(.13*side,end*.48,0),point(.82*side,end*.34,0),.061,joint);
      rod(main,point(.13*side,end*.45,.05),point(.13*side,end*.89,.05),.048,brake);
    }
    for(const z of front?[0]:[-.835,.835]) {
      cross(main,0,end,z,.126,1.10*factor,brake);
      for(const sign of [1,-1]){
        for(const part of wheel.children){
          const o=part.clone();
          o.position.copy(part.position).multiplyScalar(factor);
          o.position.add(point(sign*factor*.45,end,z));
          o.scale.multiplyScalar(factor);
          main.add(o);
        }
      }
    }
    batch(main);
    main.position.set(...offset);
    parent.add(main);
    return main;
  }
  const nose=bogie(true,[0,-2.91,27.23],4.59);
  const arms=[];
  for(const sign of [-1,1]) {
    const outer=bogie(false,[5.67*sign,-1.54,-1.8],5.96);
    const inner=bogie(false,[2.24*sign,-2.34,-6.23],5.16);
    arms.push({outer,inner,sign});
  }
  return value=>{
    const up=1-value;
    nose.rotation.x=up*1.53;
    nose.visible=value>.001;
    for(const {outer,inner,sign} of arms) {
      outer.rotation.z=up*sign*-1.55;
      inner.rotation.x=up*1.735;
      outer.visible=inner.visible=nose.visible;
    }
  };
}

export function createJet() {
  const group=new THREE.Group();
  group.name='Fly to 25th';
  const hatch=fuselage(group);
  airfoils(group);
  const thrust=engines(group);
  const signal=lamps(group);
  const gear=landingGear(group);
  batch(group);
  function update(t,power=0,door=0,extension=0) {
    thrust(t,power); signal(t,power); hatch(door,extension); gear(extension);
  }
  update(0,0,0);
  return {group,update};
}
