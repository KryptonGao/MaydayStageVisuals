import {trace} from './stunts'
import {T,scene,rt,shader,set,seed,fs,vs,plane,s} from './core'

// Keep one identity per light throughout the flight. Each tableau gets its
// own local coordinates, so a seek can evaluate any part of a trail directly.
const total=1500, tau=Math.PI*2
const {cos,sin,sqrt}=Math

// One mask per horizontal row. Both glyphs contain precisely 375 lamps.
const five=[
 0x0ffffc,0x0ffffc,0x0ffffc,0x0ffffc,0x0ffffc,0x0fc000,0x0fc000,0x0fc000,
 0x0fc000,0x0fc000,0x0fffc0,0x0ffff0,0x0ffff8,0x0ffffc,0x1ffffc,0x1fc1fe,
 0x0380fe,0x00007e,0x00007e,0x00007e,0x00007e,0x1f807e,0x1f807e,0x1fc0fe,
 0x0fe1fc,0x0ffffc,0x07fff8,0x07fff0,0x01ffe0,0x00ff80
]
const two=[
 0x001f00,0x00ffe0,0x03fff0,0x07fff8,0x0ffffc,0x0ffffc,0x1fe0fe,0x1fc0fe,
 0x1f807e,0x1f807e,0x00007e,0x00007e,0x0000fe,0x0000fe,0x0001fc,0x0003fc,
 0x0007f8,0x000ff0,0x001fe0,0x003fc0,0x007f80,0x00ff00,0x01fe00,0x03fc00,
 0x07f800,0x0fe000,0x1ffffe,0x1ffffe,0x1ffffe,0x1ffffe,0x1ffffe,0x1ffffe
]
function formations(){
 const rand=seed(2155),toasts=[],orbs=[],digits=[]
 ;[five,five,two,five].forEach((rows,i)=>{
  rows.forEach((row,y)=>{
   for(let x=0;x<22;x++)if(row&(1<<(21-x))){
    digits.push([(x-10.5)*13.93+323*(i-1.5),430*(.5-y/(rows.length-1)),rand()*9-4.5,i])
   }
  })
 })

 // Two hollow, footed goblets. Rings on the bowl start as blue glass,
 // then change to amber at the rim of the liquid.
 for(let side of [-1,1]){
  const ring=(count,r,y,kind,phase=0)=>{
   for(let j=0;j<count;j++){
    let a=tau*(j+phase)/count
    toasts.push([cos(a)*r,y,sin(a)*r,side*kind])
   }
  }
  for(let i=0;i<2;i++)ring(31-i*5,64-i*12,-220+i*8,1)
  for(let i=0;i<14;i++)ring(3,7,-203+i*9,1,i%2*.5)
  for(let i=0;i<20;i++){
   const k=i/19
   ring(17+Math.min(i,7),-9+80*Math.pow(k,.266)+16*(1-k),-76+252*k,i<13?2:1,i%2*.5)
  }
  ring(36,71,184,1)
  ring(32,59,88,2)
  for(let i=0;i<40;i++)toasts.push([(rand()-.5)*68,rand()*120-35,(rand()-.5)*64,3*side])
  for(let i=toasts.length;i<(side<0?750:1500);i++){
   const a=rand()*tau,r=rand()
   toasts.push([r*cos(a)*166,r*151+28,r*sin(a)*136,4*side])
  }
 }
 // A Fibonacci distribution avoids a bright clump at either pole.
 for(let i=0;i<5;i++)for(let j=0;j<300;j++){
  const y=(j+.5)/150-1,a=j*2.39996323,r=sqrt(1-y*y)
  orbs.push([r*cos(a),y,r*sin(a),i-2])
 }
 // Recursive axis matching keeps neighbouring paths together, even
 // when the five spheres have to divide into four digits.
 function match(a,b,level=0){
  if(a.length===1)return [[a[0],b[0]]]
  const d=level%2
  a.sort((p,q)=>p[d]-q[d]);b.sort((p,q)=>p[d]-q[d])
  const h=a.length>>1
  return match(a.slice(0,h),b.slice(0,h),level+1).concat(match(a.slice(h),b.slice(h),level+1))
 }
 const linked=match(orbs.map(o=>[o[0]+2.4*o[3],o[1],o]),digits)
 const attrs={bowl:[],globe:[],numberPos:[],randoms:[]}
 for(let i=0;i<total;i++){
  const [orb,digit]=linked[i]
  attrs.bowl.push(...toasts[i]);attrs.globe.push(...orb[2]);attrs.numberPos.push(...digit)
  attrs.randoms.push(rand(),rand(),rand(),rand())
 }
 for(const name in attrs)attrs[name]=new T.InstancedBufferAttribute(new Float32Array(attrs[name]),4)
 attrs.fleet=trace('1,500',1500,209)
 return attrs
}

const flight=/* glsl */`
 attribute vec3 fleet;attribute vec4 bowl,globe,numberPos,randoms;
 uniform vec2 now;
 varying vec2 uv0;
 varying vec3 tint;
 varying float blur;
 mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 float ease(float a,float b,float t){
  float k=clamp((t-a)/(b-a),0.,1.);
  return k*k*k*(k*(k*6.-15.)+10.);
 }
 vec3 location(float t){
  vec4 r=randoms;
  float side=sign(bowl.w),kind=abs(bowl.w);
  float open=ease(-.36,1.18,t-.22*r.x);
  float clink=ease(1.18,1.86,t)-.17*ease(1.87,2.42,t);
  float gust=ease(2.66,4.54,t-.31*r.z);
  float form=ease(4.84,6.12,t-.28*r.w-.15*numberPos.x/620.);
  float pulse=sin(gust*3.14159);
  float a=r.w*6.283185;
  vec3 p=bowl.xyz;
  if(kind<3.5){
   if(kind>2.5)p.y+=20.*sin(a+t*1.2);
   p.xy=turn(side*(.085+.313*clink))*p.xy;
   p.x+=side*141.;
  }else{
   float h=ease(1.69,2.71,t-.18*r.w);
   p.xz*=.04+.96*h;
   p.y=148.+p.y*h-108.*pow(max(t-2.28,0.),2.);
  }
  p.xz=turn(.29-.115*t)*p.xz;
  p.xy=turn(.28*(1.-open)-.045)*p.xy;
  p+=vec3(349.+28.*sin(t*.72),-9.+14.*cos(2.*t),18.*t);
  float theta=2.25*(1.-open)+a;
  p+=(1.-open)*vec3(140.+165.*cos(theta),sin(theta)*535.-258.,r.y*1140.-275.);
  float i=globe.w;
  vec3 q=globe.xyz*123.;
  q.xz=turn(.89*t+i*.83)*q.xz;
  q.yz=turn(i*.8+t)*q.yz;
  q+=vec3(i*268.,86.*sin(i*1.45-2.85*(t-4.5)),70.*cos(i*.98+1.8*(t-4.6)));
  q.xz=turn(.34-.48*(t-4.3))*q.xz;
  q.z-=533.;
  p=mix(p,q,gust);
  // The lens crosses a helical band of lights between the two tableaux.
  float phi=a+gust*2.4;
  p.xy=turn(-.33*pulse)*p.xy*(1.-.38*pulse);
  p+=pulse*vec3(-123.+cos(phi)*(130.+180.*r.z),sin(phi)*(80.+204.*r.y),350.+970.*r.x);
  vec3 target=numberPos.xyz;
  target.y+=12.;
  target.z-=533.;
  p=mix(p,target,form);
  p+=sin(form*3.14159)*vec3(28.*cos(a),70.*sin(a),160.*r.y);
  p.xy+=vec2(cos(a+1.8*t),sin(2.*t+6.28*r.z))*1.26;
  float settle=ease(4.79,6.37,t);
  p.z+=533.*settle;
  p.xz=turn(settle*(.30-.133*(t-4.84)))*p.xz;
  p.xy=turn(settle*(-.05+.018*(t-4.84)))*p.xy;
  p.z-=1200.-t*26.-465.*ease(2.6,4.38,t)+477.*settle-52.*ease(6.,7.6,t);
  float burst=ease(6.66,7.43,t);
  p.z+=burst*(241.+176.*randoms.z);
  p.xy=turn(-.35*burst)*p.xy;
  float lift=ease(2.11,3.42,t-.238*randoms.y);
  float from=ease(1.78,2.16,t);
  float departing=step(.61,randoms.w);
  vec3 tracePoint=vec3(fleet.xy+vec2(-432.,19.),-1086.+74.*fleet.z);
  vec3 swirl=mix(tracePoint,p,lift);
  swirl+=sin(lift*3.14159)*vec3(-146.*sin(a)+47.,334.*cos(a*.5+.41*t),532.*cos(a)+316.);
  p=mix(p,swirl,departing*from);
  p.xy=turn(-.45*sin(3.14159*ease(2.3,3.82,t)))*p.xy;
  return p;
 }
 vec3 projectLight(float t){
  vec3 p=location(t);
  return vec3(p.xy*vec2(projectionMatrix[0][0],projectionMatrix[1][1])/max(85.,-p.z),-p.z);
 }
 void main(){
  float t=now.x;
  uv0=position.xy;
  float kind=abs(bowl.w);
  float toast=1.-smoothstep(2.82,3.49,t);
  vec3 blue=vec3(.13,.42,1.);
  vec3 warm=vec3(1.,.43,.095);
  vec3 color=kind==1.?vec3(.32,.77,1.):warm;
  if(kind==3.||kind==4.)color=vec3(1.,.76,.32);
  float glint=0.5+.5*sin(randoms.x*31.+t*(3.+6.*randoms.y));
  float shine=.64+.38*glint+.15*now.y;
  if(kind==4.)shine*=mix(smoothstep(1.68,2.14,t-.2*randoms.y),1.,1.-toast);
  vec3 orbColor=mix(blue,vec3(.72,.25,1.),.52+.45*sin(globe.w*2.8+globe.y+t));
  if(globe.w==0.)orbColor=mix(warm,vec3(1.,.43,.45),.59+.31*globe.y);
  orbColor+=vec3(.38,.39,.32)*pow(max(0.,dot(globe.xyz,vec3(.4,.76,.49))),3.);
  color=mix(orbColor,color,toast);
  float finalTime=smoothstep(5.1,6.17,t);
  float sweep=exp(-6.*abs(numberPos.x/670.-1.89*(t-6.27)));
  vec3 icy=mix(vec3(.34,.41,1.),vec3(.31,.91,1.),.55+.43*sin(numberPos.y*.007+numberPos.x*.002+t));
  color=mix(color,mix(icy,vec3(1.,.86,.60),sweep),finalTime);
  shine*=1.+finalTime*(.42+.9*sweep);
  vec2 sz=vec2(800.,450.);
  #ifdef STREAK
   float age=(1.-position.y)*.5;
   float at=t-age*.126;
   vec3 pt=projectLight(at),nxt=projectLight(at+.007);
   vec2 delta=(nxt.xy-pt.xy)*sz;
   float speed=length(delta);
   vec2 edge=vec2(delta.y,-delta.x)/max(.00001,speed);
   float width=clamp(1.25*1000./max(100.,pt.z),1.,5.);
   vec2 xy=pt.xy+edge*position.x*width/sz;
   tint=color*shine*smoothstep(.28,2.7,speed)*.34*pow(1.-age,2.2);
   blur=0.;
  #else
   vec3 pt=projectLight(t);
   float scale=clamp(1086./max(90.,pt.z),.74,4.8);
   float size=(10.+randoms.z*2.7+1.1*now.y)*scale;
   vec2 xy=pt.xy+position.xy*size/sz;
   tint=color*shine;
   blur=1.-smoothstep(205.,675.,pt.z);
  #endif
  tint*=smoothstep(92.,225.,pt.z);
  gl_Position=vec4(xy,0.,1.);
 }`
const emit=/* glsl */`
varying vec2 uv0;varying vec3 tint;varying float blur;
void main(){
 #ifdef STREAK
  vec3 c=tint*exp(-3.4*uv0.x*uv0.x);
 #else
  float q=dot(uv0,uv0);
  float center=exp(-q*mix(84.,14.,blur));
  float glow=exp(-q*10.)*.37+exp(-q*3.)*.086;
  vec3 c=tint*(1.33*center+glow)+vec3(.68*center*center*length(tint));
  c*=1.-.59*blur;
 #endif
 gl_FragColor=vec4(c,1.);
}`
const backdrop=/* glsl */`
uniform float time;
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void main(){
 float fast=smoothstep(2.8,4.9,time);
 vec2 h=(v-.5)*vec2(1.7778,1.);
 vec2 p=rot(h,.09*fast-.02*time)+vec2(.045*fast+.012*time,.0);
 vec2 q=p*vec2(2.9,5.75);
 float cloud=.0,w=.55;
 for(int j=0;j<5;j++){
   cloud+=w*noise(q+vec2(.033*time,14.1));
   q=rot(q,.47)*2.21+3.;w*=.52;
 }
 float horizon=exp(-max(0.,.593+p.y)*3.6);
 float d=length((h-vec2(.39*(1.-fast),-.12))*vec2(.86,.98));
 float pool=exp(-d*2.)*(.27+cloud*cloud);
 vec3 col=vec3(.015,.019,.043)+vec3(.047,.116,.306)*pool+vec3(.084,.105,.248)*horizon;
 col+=vec3(.123,.037,.155)*max(cloud-.55,0.)*2.;
 col+=vec3(.09,.08,.23)*exp(-14.*abs(p.y+.565))*cloud;
 vec2 cell=p*91.;
 float gate=hash(floor(cell));
 vec2 offset=vec2(hash(floor(cell)+2.),hash(floor(cell)+8.));
 float star=exp(-dot(fract(cell)-offset,fract(cell)-offset)*260.);
 col+=smoothstep(.889,1.,gate)*star*vec3(.2,.25,.32);
 vec2 flare=h-vec2(.397,.121);
 float spark=exp(-8.*abs(time-1.94));
 col+=vec3(1.,.55,.21)*spark*(.57*exp(-length(flare)*6.)+.47*exp(-abs(flare.x)*4.-abs(flare.y)*239.));
 col*=.61+.39*smoothstep(.25,.71,v.x+fast);
 gl_FragColor=vec4(col,1.);
}`

let sky,heads,tails
function init(){
 const data=formations()
 function mesh(trail){
  const quad=new T.PlaneGeometry(2,2,1,trail?9:1),g=new T.InstancedBufferGeometry()
  g.index=quad.index;g.attributes={...quad.attributes,...data};g.instanceCount=total
  const m=new T.Mesh(g,shader(flight,emit,{now:[0,0]},{
   defines:trail?{STREAK:1}:{},transparent:true,blending:T.AdditiveBlending,depthTest:false,depthWrite:false
  }))
  m.frustumCulled=false;m.renderOrder=trail?2:3
  return m
 }
 heads=mesh(false);tails=mesh(true)
 sky=plane(shader(vs,fs+backdrop,{time:0},{depthTest:false,depthWrite:false}),-300)
}

export function drones(t,beat=0){
 if(!sky)init()
 set(sky.material,{time:t})
 const now=[t,beat]
 set(heads.material,{now});set(tails.material,{now})
 scene.add(sky,tails,heads)
 rt.glow=.56+.16*beat
 rt.grit=.026
 rt.vig=.38
 rt.ab=.00075+.0012*s(t,2.85,3.5)*s(t,4.5,3.9)
}
