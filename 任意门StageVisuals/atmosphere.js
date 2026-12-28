// Stars exist at multiple depths. The drifting pieces of type come from the dial,
// and enter the same perspective projection as the rooms.
window.makeSky = function(scene) {
  'use strict';
  const T=THREE;
  let state=1987;
  const random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
  const u={time:{value:0}, flight:{value:0}, sun:{value:0}, home:{value:0},
    tint:{value:0}, height:{value:1080}, count:{value:1}};
  const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:u,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 v;
      void main(){ v=position.xy*vec2(.88889,.5); gl_Position=vec4(position.xy,1.,1.); }`,
    fragmentShader:`varying vec2 v;
      uniform float time,sun,home,tint;
      float hash(vec2 v) {
        vec3 p=fract(v.xyx*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec2 p=v*4.2+vec2(time*.023,0.);
        float m=noise(p); p=mat2(1.9,1.3,-1.3,1.9)*p;
        m+=.51*noise(p)+.23*noise(p*2.4+time*.018)+.12*noise(p*4.9);
        float mist=max(0.,m-.48);
        float belt=pow(clamp(1.-abs(v.y-.2+v.x*.35+(m-.94)*.25),.0,1.),4.);
        vec3 ink=mix(vec3(.017,.012,.038),vec3(.041,.009,.02),tint);
        vec3 col=ink+mist*(.24+.9*belt)*mix(vec3(.078,.091,.192),vec3(.16,.046,.065),tint);
        col+=exp(-4.*length(v+vec2(.0,.35)))*vec3(.09,.012,.022);
        vec2 h=v-vec2(0.,.041);
        float r=length(h*vec2(.92,1.2));
        col+=(.65+.35*mist)*vec3(1.,.18,.038)*exp(-r*4.1)*sun;
        col+=vec3(.96,.56,.19)*exp(-r*19.)*sun*1.04;
        col+=vec3(.81,.32,.13)*exp(-abs(h.y)*99.-abs(h.x)*5.)*sun;
        col+=vec3(.9,.41,.12)*sun*exp(-15.*r)*pow(.5+.5*sin(22.*atan(h.y,h.x)+time*.4),6.)*.3;
        col+=vec3(1.,.79,.58)*sun*exp(-66.*r);
        col+=vec3(1.,.29,.075)*home*exp(-length(v-vec2(0.,.022))*4.)*(.76+mist*.23);
        gl_FragColor=vec4(col,1.);
      }`
  }));
  sky.frustumCulled=false; sky.renderOrder=-100; scene.add(sky);

  // Per-star pinpoints, a lens halo and occasional four-point diffraction spikes.
  const starGeo=new T.BufferGeometry();
  const seeds=[], centers=[];
  for(let i=0;i<3060;i++){
    const a=6.283185*random(), r=Math.sqrt(random());
    centers.push(r*Math.cos(a)*1.28,r*Math.sin(a)*.76,random());
    seeds.push(random(),random(),random(),random());
  }
  starGeo.setAttribute('position',new T.Float32BufferAttribute(centers,3));
  starGeo.setAttribute('seed',new T.Float32BufferAttribute(seeds,4));
  const stars=new T.Points(starGeo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:u,
    vertexShader:`attribute vec4 seed;
      uniform float time,flight,height;
      varying vec4 shine;
      void main(){
        float d=fract(position.z+(.021+.051*seed.y)*time+.49*flight);
        float z=mix(46.,3.,d);
        vec2 xy=position.xy*(.18+.81*pow(d,1.57));
        xy+=vec2(sin(time*.3+seed.x*53.),cos(time*.26+seed.z*29.))*.012;
        vec4 world=vec4(xy*z,14.-z,1.);
        float twinkle=pow(.5+.5*sin(43.*seed.z+time*(1.+seed.x*2.9)),5.);
        float light=(.32+1.06*seed.x+twinkle*1.24+.04)*smoothstep(.0,.33,d)*(1.-smoothstep(.86,1.,d));
        float size=.41+seed.x*.78+1.82*pow(seed.w,8.)+.75*twinkle;
        gl_Position=projectionMatrix*viewMatrix*world;
        gl_PointSize=max(2.,height*.0094*size*(.44+.82*d));
        shine=vec4(light,seed.y,.29+1.65*pow(seed.w,8.)*twinkle,seed.z);
      }`,
    fragmentShader:`varying vec4 shine;
      void main(){
        vec2 q=abs(gl_PointCoord-.5)*2.;
        float r=length(q);
        float halo=.23*exp(-r*5.)+1.1*exp(-r*r*61.);
        halo+=shine.z*exp(-min(q.x,q.y)*59.-r*4.);
        vec3 c=mix(vec3(.74,.81,1.),vec3(1.,.74,.32),shine.y);
        gl_FragColor=vec4(c*halo*shine.x,1.);
      }`
  }));
  stars.frustumCulled=false; scene.add(stars);

  const sheet=document.createElement('canvas');sheet.width=1536;sheet.height=864;
  const c=sheet.getContext('2d');
  ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'].forEach((n,i)=>{
    c.save(); c.translate((i%4+.5)*384,(Math.floor(i/4)+.5)*288);
    c.textAlign='center'; c.textBaseline='middle'; c.font='bold 186px "Times New Roman",serif';
    c.lineJoin='round';
    const grad=c.createLinearGradient(10,-72,-15,79);
    for (const [x,color] of [[0,'#fff5c8'],[.22,'#e59843'],[.45,'#fff0bf'],[.83,'#b95d24'],[1,'#ffdc93']])grad.addColorStop(x,color);
    c.fillStyle='#ba6434'; c.fillText(n,5,7,331);
    c.fillStyle=grad;c.fillText(n,0,0,331);
    c.strokeStyle='#ffecba';c.lineWidth=2.3;c.strokeText(n,0,0,331); c.restore();
  });
  u.figures={value:new T.CanvasTexture(sheet)};
  const fragments=new T.InstancedMesh(new T.PlaneGeometry(1,.75),new T.ShaderMaterial({
    uniforms:u,side:T.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`attribute vec4 key;
      uniform float time,flight,count;
      varying vec2 v; varying float f;
      void main(){
        float id=floor(key.x*12.);
        v=(uv+vec2(mod(id,4.),2.-floor(id*.25)))/vec2(4.,3.);
        float t=time*(.67+.68*key.x);
        float k=fract(key.y+.063*t+flight*.33);
        float a=key.z*6.283+.23*sin(key.x*23.+t*.32);
        float z=40.-k*36.;
        vec3 p=position*(.53+.63*key.w);
        float b=t*.67+key.w*387.;
        p.yz=mat2(cos(b),sin(b),-sin(b),cos(b))*p.yz;
        b=t*.42+key.z*99.;
        p.xz=mat2(cos(b),sin(b),-sin(b),cos(b))*p.xz;
        b=key.w*14.+t*(key.z-.5)*.63;
        p.xy=mat2(cos(b),sin(b),-sin(b),cos(b))*p.xy;
        p+=vec3(vec2(cos(a),sin(a))*(2.6+key.w*6.)+vec2(0.,2.),14.-z);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        f=smoothstep(.04,.48,k)*(1.-smoothstep(.91,1.,k))*(.85+.43*sin(t*1.63+key.w*88.))*count;
      }`,
    fragmentShader:`uniform sampler2D figures;varying vec2 v;varying float f;
       void main(){vec4 s=texture2D(figures,v);gl_FragColor=vec4(s.rgb*1.53,min(1.,s.a*f));}`
  }),150);
  fragments.geometry.setAttribute('key',new T.InstancedBufferAttribute(new Float32Array(seeds.slice(0,150*4)),4));
  fragments.frustumCulled=false; fragments.renderOrder=1; scene.add(fragments);
  return function update(s,h){
    for(const k of ['time','sun','home','flight','count','tint']) u[k].value=s[k];
    u.height.value=h; fragments.visible=s.count>.002;
  };
};
