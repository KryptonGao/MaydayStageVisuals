// 《任意门》Light trails and satin ribbons.
// Trajectories are functions of the playhead, shared by the light and its sparks.
window.makeRibbons = function makeRibbons(scene) {
  'use strict';
  const uniforms={
    clock:{value:0}, light:{value:0}, silk:{value:0}
  };
  const common=`
    uniform float clock,light,silk;
    const float tau=6.283185307;
    // Values along a ray are expressed on the z=0 plane. Moving the
    // curves in depth then weaves them through the room geometry.
    vec3 stage(float x,float y,float z) {
      return vec3(vec2(x,y)*(1.-z/14.),z);
    }
    float bridge(float t) {
      return smoothstep(168.,175.,t)*(1.-smoothstep(196.,202.,t));
    }
    vec3 path(float x,float k) {
      float t=clock;
      if(t<57.) {
        // The two lobes sweep outwards once every nineteen seconds.
        float p=.49*(sqrt(x*x+.7)-4.3)-(t-14.3)*.337;
        float y=-1.53+1.70*cos(p)+.16*sin(.25*x-.53*t);
        return vec3(x,y,-2.05+.87*sin(p)+.68*cos(.7*x));
      }
      float signX=(k==1.)?-1.:1.;
      float a=(.37+.068*k)*x+(-(.56+.057*k)*t+k*2.37)*signX;
      float b=.32*x+.41*t+1.83*k;
      float q=bridge(t);
      float y=-1.68+(.87+.35*sin(b))*cos(a)+.50*sin(b)+.19*sin(.77*x-.55*t);
      float z=-.31+3.49*sin(.72*a+2.02*k+.35*sin(b));
      return vec3(x,mix(y,-.81+.51*cos(a)+.23*sin(b),q),
                     mix(z,-1.51+2.42*sin(a),q));
    }
  `;
  const radiance={
    uniforms, blending:THREE.AdditiveBlending, transparent:true,
    depthWrite:false, depthTest:true, side:THREE.DoubleSide, forceSinglePass:true
  };
  const trace=new THREE.ShaderMaterial({...radiance,
    vertexShader:common+`
      varying vec3 uvw;
      varying float intensity;
      void main() {
        float x=position.x;
        float i=position.z;
        vec3 p=path(x,i);
        float q=bridge(clock);
        float gain=(i<.5?1.:i<1.5?.82:.51);
        gain*=1.-q*smoothstep(4.5,7.6,abs(x));
        if(clock<57.) gain*=i==0.?.89:0.;
        uvw=position;
        intensity=gain*light;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(stage(x,p.y+position.y,p.z),1.);
      }`,
    fragmentShader:`
      uniform float clock;
      varying vec3 uvw;
      varying float intensity;
      float bell(float d, float w){
        float a=d/w;
        return exp2(-a*a);
      }
      void main() {
        float k=uvw.z,y=uvw.y;
        float x=(k>.5 && k<1.5) ? -uvw.x:uvw.x;
        float first=1.-step(57.,clock);
        float u=x*.74-clock*2.25+k*2.6;
        float v=x*.97+clock*.86+k;
        float move=.5+.5*cos(.68*u+.56*cos(v));
        float glint=bell(sin(.42*u),.24);
        float power=.846+.25*move+.54*glint;
        float w=(.019+.009*cos(v)+.007*glint+.001)*(1.-.32*first);
        float dist=y-.008*sin(v*1.1)*cos(u);
        float pixel=max(.002,fwidth(dist));
        w=max(w,.66*pixel);
        vec3 base=k<.5?vec3(1.,.51,.16):k<1.5?vec3(1.,.73,.63):vec3(1.,.31,.076);
        vec3 white=k<.5?vec3(1.,.93,.72):k<1.5?vec3(.93,.92,1.):vec3(1.,.78,.48);
        // Glassy centre with a broad, warm scatter around a twisting strand.
        float core=bell(dist,w);
        float fall=bell(dist,.058)*.34+bell(dist,.146)*.115+bell(dist,.32)*.035;
        float edge=.37*bell(dist+.022*cos(.6*v),w*1.6);
        float fiber=0.;
        for(int j=1;j<=5;j++){
          float a=float(j);
          float h=.56*x+a*.72-clock*.62;
          float dy=(.018+.026*a)*(1.-.46*first)*sin(h+.9*sin(x*.36+clock*.88+a*3.));
          float lightness=.50+.43*sin(.84*u+a*4.5);
          fiber+=bell(dist-dy,max(.004,pixel*.72))*(.15+.14*glint)*lightness;
        }
        vec3 c=white*(.77*core)+base*(fall+edge+fiber);
        gl_FragColor=vec4(c*power*intensity,1.);
      }`
  });

  // Indexed strips share one draw call. During the first verse only the
  // leading strip is submitted.
  function surface(count,across,along,width) {
    const coords=[],indices=[];
    for(let layer=0;layer<count;layer++) {
      for(let i=0;i<=along;i++) for(let j=0;j<=across;j++){
        const a=coords.length/3,b=a+across+1;
        coords.push((i/along-.5)*22,(j/across*2-1)*width,layer);
        if(i<along && j<across) indices.push(a,b,a+1,b,b+1,a+1);
      }
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
    g.setIndex(indices);
    return g;
  }
  const strokes=new THREE.Mesh(surface(3,1,272,.66),trace);

  // Glowing dust leaves the moving ribbons and dissipates as it rises.
  // These are camera-facing quads so their glints can be smaller than a pixel.
  const sparks=new THREE.ShaderMaterial({...radiance,
    vertexShader:common+`
      attribute vec4 seed;
      varying vec2 pos;
      varying vec3 color;
      void main() {
        float t=clock;
        float i=position.z;
        float direction=i==1.?-1.:1.;
        float x=direction*22.*(fract(seed.x+t*(.044+.139*seed.y))-.5);
        vec3 p=path(x,i);
        float age=fract(seed.w+t*(.22+.28*seed.z));
        float phi=seed.z*tau;
        float distance=(.062+.77*age*age)*(.08+.92*seed.z);
        float y=p.y+distance*sin(phi)+.34*age*age;
        float z=p.z+distance*cos(phi);
        float alpha=light*(.22+.74*cos(t*2.5+phi)*cos(t*2.5+phi));
        alpha*=smoothstep(.0,.16,age)*(1.-smoothstep(.53,1.,age));
        alpha*=1.-bridge(t)*smoothstep(4.5,7.6,abs(x));
        float rare=step(.94,seed.y);
        float radius=(.021+.034*seed.z+.034*rare)*1.05;
        if(t<57.){
          alpha*=i==0.?.65:0.;
          radius*=.88;
        }
        pos=position.xy;
        vec2 shift=radius*pos;
        shift.x*=1.0+seed.y*.65;
        color=mix(vec3(1.,.46,.085),vec3(1.,.94,.76),seed.z)*alpha*(1.4+rare);
        gl_Position=projectionMatrix*modelViewMatrix*
          vec4(stage(x+shift.x,y+shift.y,z),1.);
      }`,
    fragmentShader:`
      varying vec2 pos;
      varying vec3 color;
      void main() {
        float r2=dot(pos,pos);
        float lum=exp2(-21.*r2)+.17*exp2(-4.6*r2);
        lum+=.34*exp2(-11.*r2-32.*abs(pos.x*pos.y));
        gl_FragColor=vec4(color*lum,1.);
      }`
  });
  const particles=new THREE.BufferGeometry();
  const pos=[],seed=[],order=[];
  let state=5525;
  const random=()=>((state=Math.imul(state,1664525)+1013904223)>>>0)/4294967296;
  for(let i=0;i<3;i++)for(let j=0;j<450;j++){
    const a=pos.length/3, params=[random(),random(),random(),random()];
    for(const [x,y] of [[-1,-1],[1,-1],[-1,1],[1,1]]) {
      pos.push(x,y,i);
      seed.push(...params);
    }
    order.push(a,a+1,a+2,a+1,a+3,a+2);
  }
  particles.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  particles.setAttribute('seed',new THREE.Float32BufferAttribute(seed,4));
  particles.setIndex(order);
  const dust=new THREE.Mesh(particles,sparks);

  // Two satin lengths wind through the clockwork in the coda. Each point
  // follows a twisted section of the cloth, including a rolled hem.
  const satin=new THREE.ShaderMaterial({
    uniforms,side:THREE.DoubleSide,
    vertexShader:common+`
      varying vec3 uvw;
      varying vec3 normalEye,eye,warp;
      vec3 weave(float x,float q,float i) {
        float t=(clock-219.)*.76;
        float side=smoothstep(1.75,6.75,abs(x));
        float a=x*.85+t*(.86-1.56*i)+.4*cos(.34*x+.52*t)+i*2.54;
        float b=1.41*x-.76*t+2.31*i;
        float y=-4.82+1.66*side+.16*i*side+(.20+.36*side)*sin(a)+.22*sin(b);
        float passage=smoothstep(3.93,5.33,abs(x));
        float lift=1.-smoothstep(0.,2.31,abs(abs(x)-4.72));
        y+=lift*(.58+.07*sin(a));
        float z=mix(-2.58+3.98*passage,-3.17,i)+.45*cos(.56*x+.48*t+i*2.8);
        float angle=.61*sin(b)+1.31*sin(.73*a+.21*t)+i*.78+.23;
        float width=(.54+.12*cos(.67*a))*(.62+.55*side)*(1.-i*.34);
        float across=width*q;
        float fold=width*(1.-q*q)*(.29*sin(a+q)+.22*cos(b+q*.93));
        fold+=.018*sin(4.52*q+.27*x+t*.62)+.0081*sin(11.*q+1.22*x-.68*t);
        fold+=.008*smoothstep(.94,1.,abs(q));
        y+=across*cos(angle)-fold*sin(angle)-2.83*(1.-silk);
        z+=across*sin(angle)+fold*cos(angle);
        return stage(x+.24*q*width*sin(a),y,z);
      }
      void main() {
        float x=position.x,q=position.y,i=position.z;
        vec3 p=weave(x,q,i);
        vec3 along=weave(x+.004,q,i)-p;
        vec3 across=weave(x,q+.004,i)-p;
        vec4 view=modelViewMatrix*vec4(p,1.);
        normalEye=normalize(normalMatrix*cross(along,across));
        warp=normalize(normalMatrix*along);
        eye=view.xyz;
        uvw=position;
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`
      uniform float clock;
      varying vec3 uvw;
      varying vec3 normalEye,eye,warp;
      float shine(float x,float k){return pow(max(0.,x),k);}
      void main(){
        vec3 N=normalize(normalEye);
        vec3 V=normalize(-eye);
        vec3 U=normalize(warp);
        float back=gl_FrontFacing?0.:1.;
        N*=1.-back*2.;
        float x=uvw.x, q=uvw.y;
        float key=.5+.5*cos(.68*x+.47*clock);
        vec3 A=normalize(vec3(cos(.19*clock)-x*.41,3.2,1.88));
        vec3 B=normalize(vec3(-1.2,-.75,.74));
        vec3 H=normalize(V+A);
        vec3 binormal=normalize(cross(U,N));
        float a=clamp(dot(N,A),0.,1.);
        float b=clamp(dot(N,B),0.,1.);
        float edge=pow(1.-abs(dot(N,V)),3.);
        float yarn=dot(binormal,H);
        float sheen=exp2(-8.7*yarn*yarn)*shine(dot(N,H),5.);
        float thin=shine(dot(N,H),48.);
        float lower=shine(dot(N,normalize(B+V)),12.);
        vec3 base=mix(vec3(.95,.34,.15),vec3(.65,.116,.093),back);
        float gloss=shine(dot(N,normalize(V+vec3(.45,.32,.84))),6.);
        vec3 c=base*(.19+.56*a+.25*b+key*.15);
        c+=vec3(1.,.62,.34)*(.52*sheen+.24*thin+.25*lower+.27*gloss);
        c+=vec3(.89,.37,.19)*edge*(.15+.23*key);
        float v=q+.048*sin(x*.84+clock*.3);
        float thread=1.+.018*cos(97.*v)+.013*cos(131.*v+.41*x);
        c*=thread*(.8+.22*key);
        float hem=smoothstep(.96,.997,abs(q));
        c+=vec3(.82,.51,.31)*hem;
        c+=vec3(.18,.11,.08)*shine(abs(dot(N,A)),8.);
        c*=1.-.19*uvw.z;
        gl_FragColor=vec4(c,1.);
      }`
  });
  const cloth=new THREE.Mesh(surface(2,32,248,1.),satin);
  for(const object of [strokes,dust,cloth]){
    object.frustumCulled=false;
    scene.add(object);
  }
  return function update(t,light,fabric) {
    uniforms.clock.value=t;
    uniforms.light.value=light;
    uniforms.silk.value=fabric;
    cloth.visible=fabric>.001;
    strokes.visible=dust.visible=light>.001;
    if(strokes.visible){
      for(const g of [strokes.geometry,particles])
        g.setDrawRange(0,g.index.count/(t<57?3:1));
    }
  };
};
