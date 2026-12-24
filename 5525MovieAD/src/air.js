import {T,shader,set,screen,scene,seed,rt,plane,fs,vs,clip,sin,cos,max} from './core'
let air
// Hundreds of independent rotating pieces of foil. Distance controls defocus and drift.
export function atmosphere(time,mode=0,amount=.6,tint=[1,.76,.5],wind=0){
 if(!air){
  const g=new T.InstancedBufferGeometry(),q=new T.PlaneGeometry(2,2)
  g.index=q.index;g.attributes=q.attributes;let random=seed(5516)
  let seeds=new Float32Array(1400*4)
  for(let i=0;i<seeds.length;i++)seeds[i]=random()
  g.setAttribute('particle',new T.InstancedBufferAttribute(seeds,4))
  air=new T.Mesh(g,shader(`attribute vec4 particle; varying vec2 v;varying vec4 data;varying float opacity;
   uniform vec4 info;void main(){
   float t=info.x;float k=particle.z,phi=particle.y*6.2832;
   float z=fract(k+t*info.w*.04),d=pow(z,5.);
   bool foil=info.y>0.5;
   float x=fract(particle.x+(.012+.041*z)*t+.05*sin(phi+1.8*t*k)+.05*info.w*t);
   float y=fract(particle.y-(.06+.115*k)*t+.045*sin(2.2*t+particle.w*41.));
   float ang=t*(.8+4.*particle.w)+phi,pitch=sin(t*(3.+k)+phi);
   vec2 wh=foil?vec2(1.1+abs(pitch)*3.,11.)*(.35+4.*d):vec2(1.1+9.*d);
   float blur=foil?smoothstep(.70,1.,z)*.74:smoothstep(.2,1.,z);
   vec2 p=position.xy*wh*(1.+blur*1.6);
   p=mat2(cos(ang),sin(ang),-sin(ang),cos(ang))*p;
   vec2 off=(vec2(x,y)-.5)*vec2(2.4,2.5)*(1.+info.w*.15*d);
   // Let foil cross the centre without obscuring the calligraphy.
   float rim=length(off*vec2(1.15,1.32));
   opacity=info.y==1. ? .24+.76*smoothstep(.55,.96,rim):1.;
   gl_Position=vec4(off+p/vec2(800.,450.),0.,1.);
   v=position.xy;data=vec4(blur,foil?.48+pitch*.45:particle.w,particle.x,particle.z);
  }`,`varying vec2 v;varying vec4 data;varying float opacity;uniform vec4 info; uniform vec3 tint;
  void main(){
   float d=length(v),f=data.x;
   float a=(1.-smoothstep(.76-.72*f,1.,d))*(1.-.78*f);
   vec3 c=tint*(.78+data.y*.55);a*=.72;
   if(info.y>.5){
    d=max(abs(v.x+.13*v.y*v.y),abs(v.y));
    a=(1.-smoothstep(.78-.7*f,1.,d))*(1.-.79*f);
    c=mix(tint*.26,vec3(1.,.89,.76),pow(data.y,3.));
    c+=tint*data.y*.66;
    if(data.z<.6)c*=vec3(1.,.33,.25);
    if(info.y>1.5)c=mix(tint,vec3(1.),data.y);
   }
   gl_FragColor=vec4(c,a*info.z*opacity);
  }`,{info:0,tint:0},{depthWrite:false,depthTest:false,transparent:true}))
  air.frustumCulled=false;air.renderOrder=1000
 }
 air.geometry.instanceCount=mode?Math.floor(320*amount):410
 set(air.material,{info:[time,mode,Math.min(amount*1.25,1),wind],tint})
 screen.add(air)
}
let lights
export function beams(centerX,centerY,t,energy=.4,tint=[1,.18,.06],spread=.82){
 lights??=plane(shader(vs,fs+`
 uniform vec4 origin;uniform vec3 tint; uniform float energy;
 void main(){
  vec2 p=(v-origin.xy)*vec2(1.77778,1.);
  float a=atan(p.x,p.y);float d=length(p),t=origin.z;
  float f=0.;
  for(int i=0;i<5;i++){
   float j=float(i);
   float dir=.08+j*origin.w*.27+.14*sin(t*.86+j*.42);
   float theta=abs(abs(a)-dir);
   f+=exp(-theta*(34.+sin(t+j)*14.))*(.45+.48*cos(j+t*1.25));
   f+=.25*exp(-theta*320.);
  }
  f=(f+.08)*exp(-d*2.35);
  gl_FragColor=vec4(tint*f*energy,1.);
 }`,{origin:0,tint:0,energy:1},{depthTest:false,depthWrite:false,transparent:true,blending:T.AdditiveBlending}),-10)
 set(lights.material,{origin:[centerX,1-centerY,t,spread],tint,energy});screen.add(lights)
}
let wands
// Two ranks of nearby spectators, with out-of-focus, independently swinging light sticks.
export function footlights(t,opacity,tint){
 if(!wands){
  const g=new T.InstancedBufferGeometry(),q=new T.PlaneGeometry(1,1),rand=seed(2948)
  g.index=q.index;g.attributes=q.attributes
  g.setAttribute('seed',new T.InstancedBufferAttribute(Float32Array.from({length:34*4},rand),4))
  wands=new T.Mesh(g,shader(`
   varying vec2 p;varying float haze;
   attribute vec4 seed;uniform vec2 timing;
   void main(){
    float t=timing.x;
    float x=seed.x*2.1-1.05;
    float h=.055+seed.z*.135+pow(abs(x),3.)*.21;
    float a=.43*sin(2.44*t+x*4.+seed.w*2.2)+.14*cos(seed.y*11.+t*3.);
    vec2 loc=vec2(position.x*.77,(position.y+.55)*1.57);
    p=loc;haze=seed.z;
    vec2 at=mat2(cos(a),sin(a),-sin(a),cos(a))*loc;
    gl_Position=vec4(vec2(x,-1.065-.065*seed.y)+at*h*vec2(.5625,1.),0.,1.);
   }`,`varying vec2 p;varying float haze;
    uniform vec2 timing;uniform vec3 tint;
    void main(){
      vec2 delta=vec2(p.x,p.y-clamp(p.y,.17,1.24));
      float d=length(delta);
      float h=exp(-d*d*(132.-70.*haze));
      vec3 color=tint*(h+.21*exp(-d*6.))+vec3(.45)*h*h;
      gl_FragColor=vec4(color*timing.y*(.4+.6*haze),1.);
    }`,{timing:0,tint:0},{transparent:true,blending:T.AdditiveBlending,depthTest:false,depthWrite:false}))
  wands.frustumCulled=false;wands.renderOrder=49
 }
 set(wands.material,{timing:[t,opacity],tint});screen.add(wands)
}
