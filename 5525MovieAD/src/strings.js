import {T,scene,cam,rt,PI,s,cos} from './core'

// One path for the wound metal, travelling light and incoming number fragments.
// Lane 5 is the thickest string. The rake and six solo notes match sound.py.
export const wirePath=/* glsl */`
vec2 pickAge(float lane,float t){
 float solo=lane>4.5?17.29:lane>3.5?17.91:lane>2.5?18.20:
            lane>1.5?18.48:lane>.5?18.66:18.79;
 return vec2(t+16.94)-vec2(16.914+.018*(5.-lane),solo);
}
float ring(float a){
 return smoothstep(-.006,.008,a)*exp(-6.5*max(a,0.));
}
vec3 wireAxis(float lane,float z,float t){
 vec2 age=pickAge(lane,t);
 float speed=51.-4.4*lane;
 float x=0.,y=0.;
 for(int k=0;k<2;k++){
  float a=age[k];
  float amp=ring(a)*(k==0?.84:1.);
  float phase=(z+34.)*.245+10.*a+.31*lane;
  x+=amp*.072*sin(phase+1.04)*sin(speed*a+.71);
  y+=amp*.151*sin(phase)*cos(speed*a);
 }
 return vec3((lane-2.5)*1.63+x,.42+y,z);
}
float wireLight(float lane,float z,float t){
 vec2 age=pickAge(lane,t);
 float glow=0.;
 for(int k=0;k<2;k++){
  float a=age[k],strike=t-a;
  float start=12.-30.*strike-10.*smoothstep(1.26,1.94,strike)-8.4;
  float d=z-(start-80.*a);
  float tail=exp(-abs(d)*(d>0.?.112:.67));
  glow+=smoothstep(-.012,.003,a)*exp(-4.7*max(0.,a))*(tail+.54*exp(-d*d*.9));
 }
 return glow;
}
`

// Expand a translucent strip perpendicular to the projected tangent of each
// string. Identical longitudinal subdivisions keep both centre lines coincident.
const segments=480
function lightRails(clock,amp){
 const m=new T.PlaneGeometry(2,154,2,segments)
 const g=new T.InstancedBufferGeometry()
 g.index=m.index;g.attributes=m.attributes;g.instanceCount=6
 const material=new T.ShaderMaterial({
  uniforms:{clock,amp},transparent:true,side:T.DoubleSide,forceSinglePass:true,
  blending:T.AdditiveBlending,depthWrite:false,depthTest:false,
  vertexShader:wirePath+`
   uniform float clock;
   varying vec4 beam;
   void main(){
    float lane=float(gl_InstanceID),z=position.y-34.;
    vec3 axis=wireAxis(lane,z,clock);
    vec3 eye=cameraPosition-axis;
    vec3 tangent=wireAxis(lane,z+.04,clock)-wireAxis(lane,z-.04,clock);
    vec3 side=normalize(cross(tangent,eye));
    float radius=.041+.016*lane;
    float note=wireLight(lane,z,clock);
    float spread=radius*3.2+min(.4,length(eye)*.011)+.43*note*note;
    vec3 p=axis+position.x*spread*side;
    vec4 view=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*view;
    beam=vec4(position.x,note,-view.z,radius/spread);
   }`,
  fragmentShader:`
   uniform float clock,amp;
   varying vec4 beam;
   void main(){
    float d=abs(beam.x);
    float core=exp(-8.*d*d/(beam.w*beam.w+.003));
    float veil=exp(-5.6*d*d)*(1.-smoothstep(.72,1.,d));
    float weight=smoothstep(.48,2.2,beam.z)*(1.-smoothstep(22.,72.,beam.z));
    vec3 hue=mix(vec3(.058,.35,1.),vec3(1.,.19,.03),smoothstep(.22,2.17,clock));
    vec3 hot=mix(vec3(.7,.89,1.),vec3(1.,.86,.49),smoothstep(.05,1.47,clock));
    vec3 c=veil*hue*(.14+.09*amp+.49*beam.y)+core*hot*(.3+.09*amp+beam.y);
    c+=veil*beam.y*beam.y*hot*.33;
    gl_FragColor=vec4(c,weight);
   }`})
 const rails=new T.Mesh(g,material)
 rails.frustumCulled=false
 return rails
}
let neck
// The six strings are curved, wound metal cylinders. The fret markers and
// strings share a real vanishing point that swings around the pickups.
function build(){
 const rig=new T.Group(),clock={value:0},amp={value:0}
 const program=new T.ShaderMaterial({
  uniforms:{clock,amp},side:T.DoubleSide,
  vertexShader:wirePath+`
  uniform float clock,amp;
  attribute float lane;
  varying vec3 norm,loc;
  varying vec4 ray;
  varying float key;
  void main(){
   float i=lane;
   vec3 p=position;
   vec3 n=normal;
   if(i<6.){
    float z=position.y-34.;
    p=wireAxis(i,z,clock)+vec3(position.x,-position.z,0.);
    n=vec3(n.x,-n.z,n.y);
    float a=z*(167.-16.*i);
    n.z+=.34*sin(a);
   }
   norm=n;loc=p;key=i;
   ray=modelViewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*ray;
  }`,
  fragmentShader:wirePath+`
   varying vec3 norm,loc;varying vec4 ray;
   varying float key;uniform float clock,amp;
   void main(){
    vec3 n=normalize(norm);
    vec3 e=normalize(cameraPosition-loc);
    float weight=clamp(1.+ray.z*.012,0.,1.);
    vec3 r=reflect(-e,n);
    vec3 ice=vec3(.08,.37,1.);
    vec3 copper=vec3(1.,.255,.041);
    float mix1=smoothstep(.0,2.16,clock);
    vec3 base=mix(ice,copper,mix1);
    float streak=pow(abs(dot(r,normalize(vec3(.35,1.,-.09)))),14.);
    float reflection=pow(abs(r.x),16.);
    float light=pow(abs(sin(r.y*4.+r.z*3.)),12.);
    float high=pow(1.-abs(dot(n,e)),3.);
    vec3 c=base*(.045+.18*light+high*.66)+base.bgr*(.47*reflection)+vec3(.96,.87,.77)*(streak+pow(light,7.)*.59);
    if(key<6.){
     float wire=sin(loc.z*(167.-16.*key));
     float wind=mix(.71,.6+.36*wire,clamp(1.-fwidth(loc.z)*16.,0.,1.));
     c*=wind+.14;
     float note=wireLight(key,loc.z,clock);
     c+=base*(.19+.12*amp)+vec3(1.,.68,.22)*note*(.64+.39*high);
    }else if(key>5.5 && key<6.5){
     c+=vec3(.75,.8,.92)*(.14+.36*light)+base*.33;
    }else if(key>6.5){
     float grain=sin(loc.x*143.+sin(loc.z*.57+loc.x*3.)*7.);
     float hoop=pow(max(0.,cos(.392699*loc.z)),186.);
     float marker=1.-smoothstep(.22,.264,length(vec2(loc.x,mod(loc.z,15.99)-4.)));
     c=c*.057+vec3(.047,.014,.007)*(1.3+grain)+base*(hoop*.44+.06)+vec3(.66,.51,.39)*marker;
    }
    vec3 sun=mix(vec3(.18,.45,.94),vec3(1.,.42,.08),mix1);
    c+=sun*exp(-.08*abs(loc.z+23.+clock*28.))*.14;
    gl_FragColor=vec4(mix(sun*.41,c,weight),1.);
   }`})
 function add(g,lane){
  g.setAttribute('lane',new T.BufferAttribute(new Float32Array(g.attributes.position.count).fill(lane),1))
  const obj=new T.Mesh(g,program)
  obj.frustumCulled=false
  rig.add(obj)
 }
 for(let i=0;i<6;i++){
  const r=.041+i*.016
  add(new T.CylinderGeometry(r,r,154,24,segments,true),i)
 }
 for(let i=0;i<16;i++){
  add(new T.CylinderGeometry(.18,.18,11.1,12).rotateZ(PI*.5).translate(0,-.14,24-8*i),6)
 }
 add(new T.BoxGeometry(11,1,181).translate(0,-.78,-43),7)
 rig.add(lightRails(clock,amp))
 const direction=new T.Vector3()
 return (t,b)=>{
  clock.value=t;amp.value=b
  scene.add(rig)
  const k=s(t,-.7,2.74),pull=s(t,1.04,2.45)
  cam.fov=65+14*pull
  let x=4.1*cos(k*PI*1.35),z=12-t*30.-10*s(t,1.26,1.94)
  cam.position.set(x,1.25+1.56*(1.-k)+2.23*pull,z)
  cam.lookAt(.55*x,.11+3.*pull,z-5-4*k)
  cam.rotateZ(.59*cos(6.*k)-.63+1.9*pull)
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
  direction.copy(cam.position);direction.z-=100;direction.project(cam)
  rt.center=[.5+.5*direction.x,.5+.5*direction.y]
  rt.glow=.71+.11*b;rt.zoom=.014+.016*b
 }
}
export function strings(t,b){
 neck??=build()
 neck(t,b)
}
