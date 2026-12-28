// A skeleton watch. Lengths are in stage units. The wheel trains, dial,
// case mouldings and escapement share one vertex stream per assembly.
window.makeClocks = function makeClocks(scene) {
  'use strict';
  const {cos, sin, PI} = Math;
  const tau = PI * 2;
  const uniforms = {time:{value:0}, chime:{value:0}, leave:{value:0}};
  const finish = new THREE.ShaderMaterial({
    uniforms, side:THREE.DoubleSide,
    vertexShader:`
      attribute vec4 axle;   // xy, speed, initial phase
      attribute vec4 alloy;  // reflectance and surface type
      varying vec4 tint;
      varying vec3 P,N;
      varying float depth;
      varying vec2 engraving;
      uniform float time,leave;
      void main() {
        float t=time;
        if(abs(axle.z+.0661)<.001)
          t+=.18*sin(t*.88);
        float a=axle.w+axle.z*t;
        mat2 spin=mat2(cos(a),sin(a),-sin(a),cos(a));
        vec3 p=vec3(spin*position.xy+axle.xy, position.z);
        // Separate the two outer tracks as the entire watch descends.
        if(abs(axle.x)>15.) p.x+=sign(axle.x)*leave;
        vec4 eye=modelViewMatrix*vec4(p,1.);
        P=eye.xyz;
        depth=position.z;
        N=normalMatrix*vec3(spin*normal.xy,normal.z);
        tint=alloy;
        engraving=position.xy;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      varying vec4 tint;
      varying vec3 P,N;
      varying float depth;
      varying vec2 engraving;
      uniform float time,chime;
      float light(float x){return 1./(1.+x*x);}
      float spacing(float v,float s){
        return 1.-smoothstep(s,s+max(fwidth(v),1e-6),abs(fract(v+.5)-.5));
      }
      void main() {
        vec3 m=clamp(tint.rgb,vec3(.0001),vec3(1.));
        float spec=tint.w;
        vec3 n=N*inversesqrt(max(dot(N,N),1e-8));
        vec3 V=normalize(-P);
        vec3 R=reflect(-V,n);
        vec2 uv=engraving;
        float r=length(uv);
        float phase=time*.51;
        // Mobile ribbons of light in the polished metal.
        float g=R.x*1.8+R.y*.63+R.z*.76+.28*sin(phase);
        float h=R.x*.61-R.y+.30*cos(phase*.4);
        float shine=.33*light(g*4.)+1.7*light(14.*(g-1.2))+1.2*light(24.*(h+.44))
                   +.9*light(46.*(g+.23))+.6*light((h-.15)*9.);
        float sweep=.5+.5*sin(.84*P.x+.46*P.y-1.4*time);
        float wave=light(4.*sin(.51*P.x-1.25*time+.1*P.y));
        float bell=chime*light(2.*sin(.29*P.x+.76*time));
        float brush=.965+.035*cos(293.*r+sin(r*27.)+sin(153.*r));
        float bloom=.048;
        vec3 color;
        if(spec>1.5 && spec<2.5) {
          // Inlaid lapis dial. Hairline engravings under the glass.
          float a=atan(uv.x,uv.y)/6.2831853*24.;
          float y=(r-6.29)/.99;
          float rim=smoothstep(.27,.52,abs(y-.5));
          float cuts=spacing(a*4.,.008)*.18+spacing(a+.5,.014)*.16+
                     (spacing(y*4.,.012)+.24*spacing(y*33.,.025))*.29;
          vec3 blue=m*(.62+.36*sweep+.23*cos(a*1.02+time*.3))+
                    vec3(.12,.035,.033)*sweep;
          color=vec3(.33,.16,.05)*bell+blue*(1.-.64*rim)*(1.-cuts)+vec3(.27,.28,.35)*shine*.35+
                vec3(.22,.09,.04)*(wave*.42+bloom+rim*.47);
        } else if(spec>.5 && spec<1.5) {
          color=m*(.73+.24*sweep+.25*wave+.14*shine+.72*bell+.21*chime+bloom);
        } else if(spec>2.5 && spec<3.5) {
          float flare=.5+.5*sin(time*.85+P.x*.8);
          color=m*(.62+.47*flare+.36*shine+wave*.41+.36*bell+.25*chime+bloom)*(.5+.58*n.z)
               +vec3(.45,.5,.67)*light((h-.14)*22.)*.42;
        } else {
          float soft=.21+.54*n.z+.19*n.y;
          float d=.78+.36*sweep+.27*wave+.4*bloom;
          float bright=soft*d+.48*shine;
          color=m*bright*brush+sqrt(m)*vec3(.23,.23,.22)*shine*shine;
          color+=vec3(.34,.063,.009)*wave*max(.0,n.y*.8+.16);
          // The back plates receive only the warm reflected light.
          float occlusion=smoothstep(.72,2.62,-depth);
          color*=mix(vec3(1.),vec3(.50,.25,.20),occlusion);
          color*=vec3(1.,.92,.92);
          color+=sqrt(m)*vec3(.32,.21,.13)*(bell+.25*chime)*(.5+.5*n.z);
          if(spec>3.5) color+=vec3(.6,.74,1.)*light(14.*length(R.xy-vec2(.35,.27)));
        }
        // Keep subpixel bevels finite before the HDR downsample.
        if(!all(lessThan(abs(color),vec3(100.)))) color=m;
        gl_FragColor=vec4(clamp(color,0.,3.),1.);
      }`
  });

  // Profile sweeps form the turning work, including bevels and pinions.
  // Vertex positions stay relative to each arbor for absolute-time seeking.
  const copper=0xb94a22, ruby=0xae240d, gold=0xe78c40, brass=0x894021,
    black=0x351417, steel=0x8b7980, cream=0xffce8a;
  let vertices,normals,materials,spins,indices,frame;
  function reset(){
    vertices=[]; normals=[]; materials=[]; spins=[]; indices=[];
    frame=[0,0,0,0];
  }
  function mesh(parent) {
    const g=new THREE.BufferGeometry();
    for(const [name,array,stride] of [
      ['position',vertices,3],['normal',normals,3],['axle',spins,4],['alloy',materials,4]
    ]) g.setAttribute(name,new THREE.Float32BufferAttribute(array,stride));
    g.setIndex(indices);
    const m=new THREE.Mesh(g,finish);
    m.frustumCulled=false;
    parent.add(m);
    reset();
    return m;
  }
  function vert(x,y,z,nx,ny,nz,c,s=0) {
    vertices.push(x,y,z);
    normals.push(nx,ny,nz);
    materials.push((c>>16)/255,(c>>8&255)/255,(c&255)/255,s);
    spins.push(...frame);
  }
  function connect(i,j){
    indices.push(i,j,j+1,i,j+1,i+1);
  }
  // Each lathe sample describes radius, elevation, radial normal, axial normal.
  function lathe(steps,c,profile,s=0,x=0,y=0) {
    const stride=profile.length;
    for(let i=0;i<=steps;i++){
      const a=i*tau/steps, u=cos(a), v=sin(a);
      const idx=vertices.length/3;
      for(const [r,z,d=0,e=1] of profile) vert(x+r*u,y+r*v,z,d*u,d*v,e,c,s);
      if(i)for(let j=0;j<stride-1;j++) connect(idx-stride+j,idx+j);
    }
  }
  function band(r,w,z,c,s=0,n=256) {
    lathe(n,c,[[r-w/2,z],[r+w/2,z]],s);
  }
  function bead(r,w,z,c,n=256) {
    lathe(n,c,[[r-w,z,-1,.05],[r-.62*w,z+w*.82,-.53,.85],
      [r+.42*w,z+w,.35,.94],[r+w,z,.96,.18]]);
  }
  function stud(x,y,z,r,c,n=12,s=0){
    lathe(n,c,[[0,z+r*.63],[r*.63,z+r*.5,.25,.96],[r,z,.97,.26]],s,x,y);
  }
  // Chamfered bar with tapered ends, in the local plane of an arbor.
  function bar(x1,y1,x2,y2,w,z,c,s=0,end=w,b=w*.17) {
    const len=Math.hypot(x1-x2,y1-y2);
    const u=(x2-x1)/len, v=(y2-y1)/len;
    const p=vertices.length/3;
    for(const a of [0,1]){
      const x=a?x2:x1,y=a?y2:y1,w2=(a?end:w)/2;
      vert(x+v*w2,y-u*w2,z-b,v,-u,.1,c,s);
      vert(x+v*(w2-b),y-u*(w2-b),z,0,0,1,c,s);
      vert(x-v*(w2-b),y+u*(w2-b),z,0,0,1,c,s);
      vert(x-v*w2,y+u*w2,z-b,-v,u,.1,c,s);
    }
    for(let j=0;j<3;j++) connect(p+j,p+j+4);
  }
  function radial(a,r1,r2,w,z,c,s=0,end=w) {
    bar(r1*cos(a),r1*sin(a),r2*cos(a),r2*sin(a),w,z,c,s,end);
  }

  function gear(x,y,z,pitch,n,drive,phase,c,style) {
    frame=[x,y,drive/n,phase/n];
    const r=pitch*n/tau, depth=pitch*.31, bevel=pitch*.078;
    const spokes=style===1?3:style===2?8:n>32?6:5;
    const bore=r*(style===1?.77:style===2?.85:n>30?.79:.72);
    const steps=n+6;
    // Open, stamped teeth with radiused shoulders and polished flanks.
    const path=[];
    for(let i=0;i<n;i++){
      for(const [da,m] of [[-.345,-1],[-.185,1],[.185,1],[.345,-1]]) {
        const a=(i+da)*tau/n;
        path.push([cos(a),sin(a),r+depth*m]);
      }
    }
    for(let i=0;i<path.length;i++){
      const [a,b,r0]=path[i], [u,v,r1]=path[(i+1)%path.length];
      const dx=v*r1-b*r0,dy=a*r0-u*r1;
      const len=Math.hypot(dx,dy);
      const nx=dx/len,ny=dy/len;
      const j=vertices.length/3;
      for(const [cx,cy,r2] of [[a,b,r0],[u,v,r1]]) {
        vert(cx*r2,cy*r2,z-.13,nx,ny,0,brass);
        vert(cx*r2,cy*r2,z-bevel,nx,ny,.13,c);
        vert(cx*(r2-bevel),cy*(r2-bevel),z,nx*.24,ny*.24,1,c);
        vert(cx*bore,cy*bore,z,0,0,1,c);
      }
      connect(j,j+4);connect(j+1,j+5);connect(j+2,j+6);
    }
    lathe(steps,c,[[bore-.008,z-.12,-1,0],[bore-.008,z-.015,-1,.2],[bore+.02,z+.001,-.18,1]]);
    if(n>20) {
      bead(bore+bevel*.9,bevel*.88,z,gold,steps);
      band(r-depth*1.15,bevel*.6,z+.003,brass,0,steps);
      if(n>35) bead((r+bore)*.5,bevel*.85,z+.003,brass,steps);
    }
    const rr=r*(style===1?.29:style===2?.17:.24);
    for(let i=0;i<spokes;i++) {
      const a=i*tau/spokes, w=r*(style===1?.21:style===2?.064:.126);
      radial(a,rr*.6,bore+.025,w*1.27,z-.025,c,0,w*.77);
      if(style!==2) radial(a,rr,bore,w*.27,z-.022,gold,0,w*.17);
      if(n>16) stud(bore*cos(a),bore*sin(a),z+.009,.027,c===ruby?cream:gold,7);
    }
    lathe(steps,c,[[0,z+.03],[rr*.79,z+.035,.03,1],[rr,z,.9,.2],[rr,z-.12,1,0]]);
    if(n>18){
      bead(rr*.8,rr*.07,z+.041,gold,20);
      band(rr*.53,rr*.36,z+.045,black,0,20);
    }
    stud(0,0,z+.045,rr*.41,style===1?steel:brass,18,4);
    bar(-rr*.27,0,rr*.27,0,.024,z+.045+rr*.261,black);
  }

  function train(x,y,z,pitch,speed,links){
    let teeth=0,phase=0;
    for(const [n,theta,c,style=0] of links){
      if(teeth){
        const delta=pitch*(teeth+n)/tau;
        x+=delta*cos(theta); y+=delta*sin(theta);
        phase=((teeth+n)*theta+(n-1)*PI-phase)%tau;
      }
      gear(x,y,z,pitch,n,speed,phase,c,style);
      teeth=n; speed=-speed;
    }
  }

  function movement() {
    frame=[0,0,0,0];
    band(3.17,6.34,-2.88,0x200911,0);
    bead(5.59,.29,-2.55,copper);
    // The distant balance wheels are brighter where the ruby bridges open.
    train(-3.9,.4,-2.49,.20,7.3,[
      [42,0,ruby],[69,1.02,gold,2],[51,.18,brass],[34,-.68,gold],[36,-1.58,ruby,2]]);
    train(-3.13,-.72,-2.67,.231,-8.6,[[33,0,ruby],[45,.01,gold,2],[50,.15,copper,1]]);
    train(.14,1,-2.24,.18,-6,[
      [45,0,gold,1],[14,2.03,copper],[22,2.42,cream],[50,3.26,brass,2],[18,4.37,ruby]]);
    train(-1.9,.03,-1.97,.192,9.7,[
      [31,0,ruby],[18,1.18,cream],[19,1.49,brass],[24,1.46,copper],[28,.15,cream,2],[19,-.67,ruby],[21,-.14,gold],[34,-.1,ruby]]);
    train(3.78,.64,-1.86,.179,6.5,[
      [65,0,gold,2],[21,2.93,copper],[35,3.67,gold,1]]);
    train(-3.26,4.09,-1.68,.15,7,[
      [31,0,cream,1],[18,3.75,ruby],[22,4.1,copper],[40,4.65,gold],[28,4.3,ruby]]);
    train(-3.32,.66,-1.39,.16,-8,[
      [34,0,gold],[24,1.73,ruby,1],[28,.98,copper,2],[61,.39,ruby],[29,.5,cream,1],[21,-.37,copper],[32,-.17,gold,2]]);
    train(2.43,1.06,-1.21,.16,10.6,[
      [24,0,cream],[19,.09,ruby],[32,.16,copper],[39,1.84,gold,1],[22,2.07,ruby]]);
    // Main constantly meshed train, viewed through the dial.
    train(-4.51,1.11,-.85,.193,8.7,[
      [24,0,gold],[55,.78,ruby,2],[43,-.85,copper],[56,.93,ruby],[25,.23,gold,1],[19,-.5,copper]]);
    train(.04,5.41,-.84,.135,7.1,[
      [40,0,gold,2],[16,2.59,ruby],[23,3.51,copper]]);
    train(-3.79,.27,-.53,.135,6.4,[
      [33,0,brass],[19,.22,copper],[18,.5,cream]]);
    train(2.09,.02,-.74,.145,-9,[
      [35,0,gold,1],[30,.54,copper],[16,.3,cream]]);
  }

  const hours=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
  function inscription(letter,x) {
    const y=6.78;
    const stroke=(a,b,c,d,w=.078) => bar(x+a,y+b,x+c,y+d,w,.047,cream,3);
    if(letter==='I'){
      stroke(0,-.292,0,.292);
      stroke(-.078,-.295,.078,-.295,.036);
      stroke(-.078,.295,.078,.295,.036);
    } else {
      if(letter==='V'){
        stroke(-.144,.293,0,-.30);
        stroke(.144,.293,0,-.30,.038);
      } else {
        stroke(-.134,.293,.134,-.293);
        stroke(.136,.293,-.136,-.293,.038);
        stroke(-.193,-.295,-.065,-.295,.036);
        stroke(.057,-.295,.206,-.295,.036);
      }
      stroke(-.212,.295,-.062,.295,.036);
      stroke(.062,.295,.198,.295,.036);
    }
  }
  function dial() {
    const spin=-.0661;
    frame=[0,0,spin,0];
    band(6.78,1.01,-.045,0x4556cf,2);
    for(let i=0;i<24;i++){
      frame=[0,0,spin,-tau*i/24];
      const number=hours[i%12],width=l=>l==='I'?.193:.422;
      let x=-[...number].reduce((len,l)=>len+width(l),0)/2;
      for(const l of number){inscription(l,x+width(l)/2);x+=width(l);}
      for(const y of [6.37,7.18]) {
        stud(.89,y,.0,.034,cream,8);
      }
      const a=PI/2-PI/24;
      for(const y of [6.38,7.09]) radial(a,y,y+.08,.027,.0,gold);
      stud(cos(a)*6.78,sin(a)*6.78,-.02,.052,gold,12);
    }
    frame=[0,0,0,0];
    for(const s of [-1,1]) {
      const edge=6.78+s*.47;
      band(edge+s*.08,.18,-.047,black);
      bead(edge,.028,-.013,gold);
      bead(edge+s*.093,.065,-.033,copper);
      band(edge+s*.092,.036,.035,0xffad61,1);
      band(edge+s*.177,.023,.026,0xffd89c,1);
    }
    lathe(256,brass,[[6.09,-.64,-1,.05],[6.09,-.078,-1,.24],[6.14,-.032,-.48,.88]]);
    bead(6.035,.028,-.24,ruby);
    frame=[0,0,-.041,0];
    for(let i=0;i<240;i++) {
      const a=i*tau/240;
      radial(a,6.055,i%10===0?5.901:5.979,.023,-.41,gold,0);
    }
  }
  function bezel(){
    frame=[0,0,.033,0];
    for(let i=0;i<300;i++){
      const a=i*tau/300;
      const major=!(i%5), cardinal=!(i%25);
      radial(a,major?7.605:7.72,8.128,cardinal?.047:major?.025:.014,-.02,cardinal?cream:major?0xe9bda2:0x957678,cardinal?1:0);
      if(major) stud(cos(a)*7.56,sin(a)*7.56,0,cardinal?.054:.025,cardinal?cream:gold,8);
    }
    frame=[0,0,0,0];
    bead(8.19,.047,-.027,gold);
    band(8.19,.041,.024,0xffdfbf,1);
    bead(8.265,.024,-.017,brass);
    band(8.31,.012,.0,0xffdeab);
  }
  // Thin tracks crossing the sky, with runners counter-rotating on each side.
  function arcs(){
    for(const sign of [-1,1]){
      for(let j=0;j<5;j++){
        const r=11.55+1.025*j;
        const speed=sign*(.081+j*.013);
        frame=[sign*18.3,10.3,speed,0];
        band(r,j===4?.033:.014,-1.45,j===4?0xfecb99:j===3?0x92603d:0x735966,j===4?1:0,384);
        for(let i=0;i<8;i++) {
          const a=i*tau/8+j*1.453;
          stud(cos(a)*r,sin(a)*r,-1.44,j===4?.06:.03,j===4?cream:gold,8);
        }
      }
    }
  }
  function sideWheels() {
    train(-1.16,1.85,-.76,.261,4.91,[
      [39,0,gold,2],[26,.18,copper,1],[16,-.23,cream],[27,.19,ruby]]);
    train(.38,3.87,-.99,.16,-5.62,[
      [25,0,gold],[38,2.96,copper],[40,3.87,gold,1]]);
    train(2.71,.51,-.86,.179,-8.2,[
      [46,0,gold],[24,2.82,ruby],[38,3.41,brass]]);
  }

  const opening=new THREE.Group(), outro=new THREE.Group();
  scene.add(opening,outro);
  reset();
  movement();dial();bezel();
  const watch=mesh(opening);
  watch.scale.set(.88,.88,1);
  arcs();
  mesh(opening);
  dial();
  const side=mesh(opening);
  bezel();
  bead(7.52,.102,-.02,gold);
  band(7.52,.048,.095,0xffda9d,1);
  band(7.05,.75,-.20,copper);
  bead(6.72,.27,-.14,gold);
  bead(6.41,.08,-.13,copper);
  const scale=mesh(outro);
  sideWheels();
  const wheels=mesh(outro);
  for(const sign of [-1,1]){
    const c=sign===1?side:side.clone();
    c.position.set(sign*14.24,-6.18,-.96);
    c.scale.set(.86,.86,1);
    opening.add(c);
    const a=side.clone();
    a.position.set(sign*10.38,-5.99,-.21);
    a.scale.set(.61,.61,1);
    outro.add(a);
    const gears=sign===1?wheels:wheels.clone();
    gears.scale.x=sign;
    gears.position.set(sign*10.38,-5.99,-.52);
    outro.add(gears);
    const b=sign===1?scale:scale.clone();
    b.position.set(sign*3.5,-8.25,-.95);
    b.scale.set(.515,.515,1);
    outro.add(b);
  }
  train(6.33,-4.55,-1.18,.179,6.39,[[28,0,gold,2],[16,3.56,copper]]);
  train(-6.33,-4.55,-1.18,.181,-6.39,[[28,0,gold,2],[16,-.35,copper]]);
  mesh(outro);
  return function update(t,intro,wings){
    uniforms.time.value=t;
    // The dial stays registered to the screen as the brass catches the lights.
    uniforms.chime.value=intro*(.32+.21*cos(.62*t))*THREE.MathUtils.smoothstep(t,6,13);
    opening.visible=intro>.001;
    outro.visible=wings>.001;
    if(opening.visible){
      watch.position.set(0,-4.56-1.9*(1-intro),-.18);
      watch.rotation.x=-.027;
      uniforms.leave.value=8.7*(1-intro);
      opening.position.y=-6.8*(1-intro);
    }
    if(outro.visible) outro.position.y=-5.5*(1-wings);
  };
};
