import {liveStage} from './liveStage'
import {T,cam,scene,screen,rt,seed,shader,set,lerp,clip,s,sin,cos,pow,PI} from './core'
let crowd,fixtures
// Each light represents a seat. The bowl is banked by tier and split by walkways.
function buildCrowd(){
 const random=seed(1999329),pos=[],meta=[]
 function add(x,y,z,type=0){
  pos.push(x,y,z)
  meta.push(random(),random(),type,random())
 }
 for(let r=0;r<82;r++){
  let level=Math.floor(r/28),k=r%28
  for(let i=0;i<656;i++){
   if(i%41<3||k===0)continue
   const angle=i/656*PI*2
   const radius=76+level*24+k*.73
   let x=radius*cos(angle),z=radius*sin(angle)*1.16,y=2+level*19+k*.58
   add(x,y+random()*.7,z)
  }
 }
 for(let i=0;i<171;i++)for(let j=0;j<170;j++){
  if(i%36<3||j%32<2)continue
  let x=(i-85)*.83,z=(j-79)*.968
  if(Math.hypot(x,z*.862)>73||z<-54|| (Math.abs(x)<5&&z<22))continue
  add(x+random()*.5,random()*.62,z+random()*.6)
 }
 for(let i=0;i<1000;i++){
  let x=PI*2*i/1000
  for(let r=0;r<4;r++)add(cos(x)*(147+r*.6),58+r*.35,sin(x)*(147+r*.6)*1.16,1)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('meta',new T.Float32BufferAttribute(meta,4))
 const m=new T.Points(g,shader(`attribute vec4 meta;
 uniform vec4 info;uniform vec3 tint,alt;
 varying vec3 c; varying vec3 shape;
 void main(){
 float t=info.x,beat=info.y;
 vec3 p=position;float a=meta.x*6.283;
 float waving=sin(t*4.+p.z*.072+sin(p.x*.5)+meta.w*3.);
 float wave=.5+.5*cos(length(p.xz)*.16-4.*t+meta.z);
 float blink=.56+.44*cos(waving*2.+a+t*1.7);
 float width=.32+meta.x*.32;
 float lum=.42+wave*wave*.7+blink*.47+beat*.42;
 c=mix(tint,alt,pow(wave,3.))*(.46+blink*.82);
 if(meta.z<.5){
  p.x+=.49*waving;p.y+=.92+.37*cos(a+3.*t);
  c+=vec3(.82,.78,.81)*pow(meta.w,12.)*blink;
 }else{
  width=.39;lum=1.64;
  c=mix(tint,alt,.4);
 }
 vec4 v=modelViewMatrix*vec4(p,1.);
 float z=-v.z;
 float defocus=1.-smoothstep(2.,18.,z);
 gl_PointSize=clamp(width*info.z/max(z,1.),1.75,81.)*(1.+defocus);
 gl_Position=projectionMatrix*v;
 c*=lum*.88*info.w*smoothstep(1.,6.,z);
 shape=vec3(waving*.68,defocus,meta.z);
 }`,`varying vec3 c,shape;
 void main(){
 vec2 p=gl_PointCoord*2.-1.;
 vec2 q=p;q.x+=q.y*shape.x;
 q.x*=shape.z<.5?2.92:1.;
 float d=mix(length(q),length(p),shape.y);
 float f=exp(-d*d*4.2)*1.46+.33*exp(-dot(p,p)*3.);
 gl_FragColor=vec4(c*min(1.,f)*(1.-shape.y*.75),1.);
 }`,{info:0,tint:0,alt:0},{transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 m.frustumCulled=false;m.renderOrder=-90;return m
}
function rig(){
 const g=new T.InstancedBufferGeometry(),quad=new T.PlaneGeometry(1,1)
 g.index=quad.index;g.attributes=quad.attributes;g.instanceCount=40
 const m=new T.Mesh(g,shader(`
 varying vec2 v;varying float shine;uniform vec4 param;
 void main(){
 float i=float(gl_InstanceID),x=(i-20.+step(20.,i))*3.,h=x/120.;
 float s=sign(h);float t=param.x;
 vec3 foot=vec3(x,3.96,-53.67);
 float pulse=param.y;
 float ang=h*1.76+sin(t*1.33+abs(h)*6.)*.4*s;
 vec3 dir=normalize(vec3(sin(ang),cos(ang),.55+.4*cos(t+abs(h)*16.)));
 float dist=uv.y*200.;
 vec4 a=modelViewMatrix*vec4(foot+dir*dist,1.);
 vec2 tangent=normalize((modelViewMatrix*vec4(dir,0.)).xy);
 float radius=.18+dist*(.012+mod(abs(x)/3.,6.)*.007);
 a.xy+=vec2(tangent.y,-tangent.x)*position.x*radius*2.;
 v=uv;
 shine=(.69+.57*sin(t*2.+abs(x)*.38))*(.88+.66*pulse)*param.z;
 gl_Position=projectionMatrix*a;
 }`,`varying vec2 v;varying float shine;uniform vec3 tint;
 void main(){float k=abs(v.x-.5)*2.;
 float f=exp(-k*k*3.)*exp(-4.35*v.y)*shine;
 gl_FragColor=vec4(tint*f*.86+vec3(.8)*f*exp(-v.y*60.),1.);
 }`,{param:0,tint:0},{transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true,depthWrite:false}))
 m.renderOrder=-85;m.frustumCulled=false;return m
}
// Film time, eye XYZ, target XYZ, vertical field of view and bank. The
// slopes are shared across keys so the camera never stops at the deck lip.
// The runway surface is at 2.08. The first hit comes at 122.60.
const diveKeys=[
 [119.48, 55,72,107,  -7, 0,-23, 42, .39],
 [120.14, 33,51, 85,  -4, 5,-32, 41, .25],
 [120.77, 12,29, 59,  -2, 9,-43, 39,-.09],
 [121.21,  0,11, 36,   0,14,-57, 44, 0],
 [121.62,-.76,3.77,16, 0,11,-57, 55, .048],
 [122.03, .31,3.09,-2, 0, 9,-57, 67,-.034],
 [122.37, .12,3.7,-21, 0,11,-57, 74,-.058],
 [122.62,  0,8.2,-36,  0,14,-57, 66, 0],
 [122.97, -4,11, 8,    0,14,-57, 69, .12],
 [123.38,-11,15,37,    0,14,-57, 58, .23],
 [123.98,-14,19,54,    0,14,-57, 54, .31]
]
function flyStage(time,p){
 let i=0
 while(i<diveKeys.length-2&&time>diveKeys[i+1][0])i++
 const a=diveKeys[i],b=diveKeys[i+1],span=b[0]-a[0],u=clip((time-a[0])/span)
 const left=diveKeys[i-1],right=diveKeys[i+2]
 function slope(l,m,r,k){
  if(!l||!r)return 0
  const x=(m[k]-l[k])/(m[0]-l[0]),y=(r[k]-m[k])/(r[0]-m[0])
  return x*y<=0?0:2*x*y/(x+y)
 }
 function value(k){
  const m=slope(left,a,b,k),n=slope(a,b,right,k)
  return lerp(a[k],b[k],u*u*(3-2*u))+u*(1-u)*span*((1-u)*m-u*n)
 }
 const orbit=s(time,123.42,125.66),heading=p*1.37
 cam.position.set(lerp(value(1),sin(heading)*(21+p*73),orbit),
  lerp(value(2),6+132*p*p,orbit),lerp(value(3),cos(heading)*(12+113*p),orbit))
 cam.fov=lerp(value(7),cam.fov,orbit)
 cam.lookAt(value(4),lerp(value(5),11,orbit),lerp(value(6),-48+44*p,orbit))
 return lerp(value(8),-.25*sin(PI*2*p),orbit)
}
export function stageSet(time,red,lights,bright=1,breaking=-10,replaceBall=false){
 crowd??=buildCrowd();fixtures??=rig()
 let b=rt.beat,t=time
 let a=[.045+.955*red,.27-.22*red,1-.98*red],c=[.24+.76*red,.83-.51*red,1-.928*red]
 // Correct the projected size of the light sticks for the longer lens
 // above the stands. Ease back to the normal size at runway height.
 const lens=1+.73*(1-s(breaking,-1.95,-1.02))*s(breaking,-3.5,-3.1)
 set(crowd.material,{info:[t,b,1050*lens,lights],tint:a,alt:c})
 set(fixtures.material,{param:[t,b,lights*(1-s(breaking,.08,.48)),0],tint:c})
 scene.add(crowd,fixtures)
 if(breaking<.63)liveStage(time,red,bright*lights,breaking,replaceBall)
}
export function stadium(time,p,mode,red=0,lights=1){
 const bright=mode===3?1.16-.26*s(rt.t,121.76,122.49):mode===1?.38:mode===2?.60:1
 stageSet(time,red,lights,bright,mode===3?rt.t-122.6:-10)
 const b=rt.beat
 cam.fov=68+3*b
 let roll
 if(mode===0){
  // The return in gold runs across the crowd from the opposite side.
  let a=-1.38*(1-p),r=109-65*p
  cam.position.set(r*sin(a),5+56*pow(1-p,2),r*cos(a))
  cam.fov=53+13*s(p,.53,.92)+1.6*b
  cam.lookAt(0,10,-50);roll=.18*sin(p*PI)
 }else if(mode===1){
  // The low end of the orbit stays on the audience side of the LED wall.
  let angle=p*3.55-.62,r=62+25*cos(p*6)-56*s(p,.66,.93)
  cam.position.set(r*sin(angle),5+175*pow(sin(p*PI),2),r*cos(angle))
  cam.lookAt(0,7,-29)
  roll=.44*sin(p*6.28)
 }else if(mode===2){
  cam.fov=74;cam.position.set(22*cos(PI*1.1*p),3.25+1.9*sin(p*6)+p*p*8,100-p*143)
  cam.lookAt(0,11+p*6,-60);roll=-.18*sin(PI*2*p)
 }else{
  roll=flyStage(rt.t,p)
 }
 cam.rotateZ(roll);cam.updateProjectionMatrix()
 rt.glow=.84+.42*b;rt.vig=.29
}
let dust
export function tunnel(t,speed,energy,color=[.3,.6,1]){
 if(!dust){
  let rng=seed(5482),spatial=[]
  for(let i=0;i<4400;i++){
   let a=rng()*2*PI,r=3+rng()*70
   spatial.push(cos(a)*r,sin(a)*r,rng()*300,rng())
  }
  let geo=new T.InstancedBufferGeometry(),q=new T.PlaneGeometry(1,1);geo.index=q.index;geo.attributes=q.attributes
  geo.setAttribute('xyz',new T.InstancedBufferAttribute(new Float32Array(spatial),4))
  dust=new T.Mesh(geo,shader(`attribute vec4 xyz;uniform vec3 param;varying vec2 v;varying float power;
   void main(){
   float d=mod(xyz.z-param.x,300.);
   vec3 p=vec3(xyz.xy,-d+position.y*param.y);
   p.xy+=normalize(vec2(-p.y,p.x))*position.x*(.08+xyz.w*.21);
   p.xy*=1.+position.y*.004;
   v=uv;power=(.26+.74*xyz.w)*param.z*(1.-smoothstep(25.,245.,d))*smoothstep(0.,11.,d);
   gl_Position=vec4(p.xy*vec2(.8,1.42),-p.z*.998,-p.z);
   }`,`varying vec2 v;varying float power;uniform vec3 rgb;
   void main(){float d=length((v-.5)*2.);gl_FragColor=vec4(rgb*exp(-d*d*2.6)*power,1.);}`,
   {param:0,rgb:0},{depthWrite:false,depthTest:false,blending:T.AdditiveBlending,transparent:true,side:T.DoubleSide,forceSinglePass:true}))
  dust.frustumCulled=false;dust.renderOrder=-80
 }
 set(dust.material,{param:[t,speed,energy],rgb:color});screen.add(dust)
}
