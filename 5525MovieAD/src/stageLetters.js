import {T,scene,shader,seed,cos,sin} from './core'
import {stageSources,disassembly} from './liveStage'
import {trace} from './stunts'

// Sample the front skin of all six spheres, the true front of each rotated truss
// member and LED wall, the upper surfaces of the decks and individual lamps.
function sources(){
 const {globes,surfaces}=stageSources(),rnd=seed(55251226),points=[]
 function add(x,y,z,kind){
  points.push({x,y,z,kind,rank:x+(rnd()-.5)*(.28*Math.abs(x)+4.7)})
 }
 globes.forEach(([x,y,z,r],j)=>{
  const count=j?1840:19200
  for(let i=0;i<count;i++){
   const a=i*2.39996323,b=(i+rnd())/count,d=r*Math.sqrt(1-b*b)
   add(x+cos(a)*d,y+sin(a)*d,z+b*r,j)
  }
 })
 const pt=new T.Vector3(),area=surfaces.reduce((sum,e)=>sum+e.weight,0)
 let cursor=0,limit=surfaces[0].weight
 for(let i=0;i<43600;i++){
  const k=(i+rnd())*area/43600
  while(k>limit)limit+=surfaces[++cursor].weight
  const {lamp,m,kind,deck}=surfaces[cursor]
  if(lamp)pt.set(lamp[0]+(rnd()-.5)*.14,lamp[1]+(rnd()-.5)*.14,lamp[2])
  else{
   if(deck)pt.set(rnd()-.5,.5,rnd()-.5)
   else pt.set(rnd()-.5,rnd()-.5,.5)
   pt.applyMatrix4(m)
  }
  add(pt.x,pt.y,pt.z,kind)
 }
 // Neighbouring banks mostly enter the same glyph. Keep some crossover
 // near the middle so a single sphere can split between the two characters.
 points.sort((a,b)=>a.rank-b.rank)
 const src=new Float32Array(points.length*4)
 points.forEach(({x,y,z,kind},i)=>src.set([x,y,z,kind],4*i))
 return new T.InstancedBufferAttribute(src,4)
}
const flight=disassembly+`
 attribute vec4 start,seed;
 attribute vec3 letter;
 uniform mat4 pose;
 uniform vec2 cue;
 varying vec2 local; varying vec3 light;
 void main(){
  float releaseAt=detachAt(start.xyz);
  float age=cue.x-releaseAt;
  if(age<-.043){gl_Position=vec4(-3.,-3.,0.,1.);return;}
  float side=sign(letter.x);
  float duration=1.025+.22*seed.x+.079*side-.26*max(0.,releaseAt);
  float u=clamp(age/duration,0.,1.);
  float ease=u*u*(3.-2.*u);
  float air=sin(3.141593*u);
  float shell=1.-step(5.5,start.w);
  vec4 clip=projectionMatrix*viewMatrix*vec4(start.xyz,1.);
  // Both ends are in the same 1600x900 film gate. Use the actual stadium
  // camera until release and the extruded type's lens for the landing.
  vec2 gate=clip.xy/max(.2,clip.w)*vec2(800.,450.);
  gate=clamp(gate,vec2(-1900.,-1320.),vec2(1900.,1320.));
  vec3 target=(pose*vec4(letter.xy,letter.z*35.*air,1.)).xyz;
  // The two halves of the portal roll out into opposing spirals. A light's
  // lane comes from its physical mounting, keeping adjacent LEDs together.
  float theta=atan(start.y-14.4,abs(start.x)+.001);
  float group=1.81*theta+.026*abs(start.x)+.06*(start.z+57.);
  float phi=6.283185*seed.z;
  float twist=group-3.8*u+.19*(seed.y-.5);
  vec2 dir=vec2(side*cos(twist),sin(twist));
  vec2 scatter=vec2(cos(phi),sin(phi))*(16.+51.*seed.w+112.*pow(seed.w,22.));
  float radius=165.+1.94*abs(start.x)+48.*cos(group*3.)+44.*seed.y;
  vec2 arc=vec2(side*246.,side*49.)+dir*radius;
  arc.y+=side*53.*cos(twist);
  float push=air*(102.+224.*pow(seed.w,4.)+146.*cos(twist));
  vec2 film=mix(mix(gate,target.xy,ease),arc,air*air*.88)+air*scatter;
  float depth=1200./max(420.,1200.-target.z*ease-push);
  float visible=smoothstep(-.043,.026,age)*mix(smoothstep(.4,4.,clip.w),1.,smoothstep(.12,.46,u));
  vec2 along=vec2(side*sin(twist),-cos(twist))*radius*3.8;
  vec2 vel=normalize(mix((target.xy-gate)*(6.*u*(1.-u)),along,air*air*.88)
      +(arc-mix(gate,target.xy,ease))*5.53*air*cos(3.14159*u)+.0001);
  float glint=pow(seed.w,10.);
  float stretch=air*(1.45+glint*9.1)*(.67+.33*shell);
  float width=(1.+1.03*seed.y+2.85*glint)*depth;
  vec2 streak=vel*position.x*(width+stretch)+vec2(-vel.y,vel.x)*position.y*width;
  gl_Position=vec4((film*depth+streak)/vec2(800.,450.),0.,1.);
  float twinkle=.76+.24*cos(8.*seed.x+cue.x*(1.9+seed.w));
  vec3 tint=mix(vec3(.023,.21,1.),vec3(.42,.89,1.),seed.x*seed.x);
  tint=mix(tint,vec3(.91,.98,1.),.31*ease+.48*glint);
  tint=mix(tint,vec3(1.,.67,.29),step(.962,seed.y)*air);
  float hot=.38+seed.z*.42+.47*glint+.43*ease;
  light=tint*visible*cue.y*twinkle*hot*(1.-.41*air+.16*ease);
  local=position.xy;
 }`
let grains
const pose=new T.Matrix4(),rotation=new T.Euler()
export function stageLetters(clock,{z,rx,ry,rot},opacity){
 if(!grains){
  const g=new T.InstancedBufferGeometry(),q=new T.PlaneGeometry(2,2)
  const src=sources(),rnd=seed(12368)
  g.index=q.index;g.attributes=q.attributes;g.instanceCount=src.count
  g.setAttribute('start',src)
  g.setAttribute('seed',new T.InstancedBufferAttribute(Float32Array.from({length:4*src.count},rnd),4))
  g.setAttribute('letter',trace('倔强',src.count,451,.068))
  grains=new T.Mesh(g,shader(flight,`
   varying vec2 local; varying vec3 light;
   void main(){
    float r=dot(local,local);
    gl_FragColor=vec4(light*(1.45*exp(-6.*r)+.19*exp(-1.8*r)),1.);
   }`,{pose,cue:null},{transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending}))
  grains.frustumCulled=false;grains.renderOrder=28
 }
 pose.makeRotationFromEuler(rotation.set(rx,ry,rot,'ZYX'))
 pose.setPosition(0,0,z)
 grains.material.uniforms.cue.value=[clock-122.6,opacity]
 scene.add(grains)
}
