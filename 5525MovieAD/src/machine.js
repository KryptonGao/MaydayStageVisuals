import voice from './voices.json'
import {trace} from './stunts'
import {T,scene,screen,cam,shader,set,fs,vs,plane,rt,PI,sin,cos,clip,exp,pow,s,seed,surface} from './core'

const cyan=[.04,.47,1],red=[1,.085,.027]
let deck,rotor,globe,shroud
const tau=PI*2
function instances(geometry,count){
 const g=new T.InstancedBufferGeometry()
 g.index=geometry.index;g.attributes=geometry.attributes;g.instanceCount=count
 return g
}

// Mechanical, counter-rotating aluminium rings. The gaps between teeth are real.
function makeDial(){
 const geometry=instances(new T.BoxGeometry(1,1,1),180*10)
 const m=new T.Mesh(geometry,shader(`
 uniform vec4 tick;varying vec3 edge;varying float flash,layer,depth;
 varying vec3 N;
 void main(){
  float id=float(gl_InstanceID);
  float k=floor(id/180.);
  float i=mod(id,180.);
  float dir=mod(k,2.)*2.-1.;
  float r=4.1+k*.49;
  float a=i*.034906585+dir*(tick.x*(.18+.037*k)+.06*sin(tick.x*1.5+k*.5));
  float major=step(.9,fract((i+.5)/10.));
  float longBar=step(.5,mod(k,2.));
  float h=.048+.23*longBar+.22*major;
  float width=r*.0349*mix(.963,.25,longBar);
  mat2 spin=mat2(cos(a),sin(a),-sin(a),cos(a));
  vec2 d=spin*vec2(r+position.x*h,position.y*width);
  float z=sin(k*1.44+tick.x*.4)*.49+position.z*(.31+.3*major)-k*.11;
  vec4 eye=modelViewMatrix*vec4(d,z,1.);
  depth=-eye.z;
  N=normalMatrix*vec3(spin*normal.xy,normal.z);
  layer=longBar;
  edge=position;
  flash=pow(max(0.,sin(3.*a+tick.x*1.9+.18*k)),7.)+.5*major+.25*sin(k*2.+tick.x);
  gl_Position=projectionMatrix*eye;
 }`,`uniform vec3 tint;uniform vec4 tick;varying vec3 edge,N;varying float flash,layer,depth;
 void main(){
   float band=pow(.5+.5*cos(depth*8.),6.);
   vec3 chrome=vec3(.28,.32,.41)*(.054+.65*band+.75*max(0.,N.y));
   float line=1.-smoothstep(.018,.26,abs(edge.x));
   vec3 radiance=tint*(.22+flash*1.16+tick.y*.36);
   vec3 col=mix(chrome,radiance,(.35+.65*max(0.,N.z))*max(layer,line));
   col+=vec3(1.,.79,.57)*pow(max(0.,flash-.7),4.);
   gl_FragColor=vec4(col*tick.z,1.);
 }`,{tint:null,tick:0}))
 m.frustumCulled=false;return m
}
export function dial(t,hue=red,z=10,x=0,tilt=0,tiltY=0,light=1){
 rotor??=makeDial()
 cam.fov=52;cam.position.z=z;cam.updateProjectionMatrix()
 rotor.position.set(x,0,0);rotor.rotation.set(tilt,tiltY,t*.09)
 set(rotor.material,{tick:[t,rt.beat,light,0],tint:hue})
 scene.add(rotor)
}

// A 130 by 100 tessellation, with one separately animated light panel per cell.
// The panels can release their mountings, scatter, then assemble into a flat LED screen.
function buildOrb(){
 const geom=instances(new T.BoxGeometry(1,1,1),13000)
 geom.setAttribute('led',trace('13,000',13000,212,.065,'y'))
 const obj=new T.Mesh(geom,shader(`
 attribute vec3 led;uniform float form;varying float platePhase;varying vec3 emission;
 uniform vec4 state;uniform vec4 fly;
 varying vec2 v;varying vec3 N;varying vec3 point;
 varying vec4 data;varying vec2 local;
 float random(float x){return fract(sin(x*47.73+1.33)*17251.441);}
 void main(){
 float j=float(gl_InstanceID),row=floor(j/130.),col=mod(j,130.);
 float u=(col+.5)/130.,w=(row+.5)/100.;
 float t=state.x,r=3.45;
 float a=(u-.5)*6.2831853,lat=(w-.5)*3.14159265;
 vec3 forward=vec3(sin(a)*cos(lat),sin(lat),cos(a)*cos(lat));
 vec3 right=vec3(cos(a),0.,-sin(a)),up=cross(forward,right);
 float h=random(j),q=random(j+3043.);
 float turn=smoothstep(.0,1.,clamp(state.z*1.4-h*.35,0.,1.));
 float ang=turn*(14.+h*2.)+(1.-turn)*.08*sin(j*.3+t);
 mat2 rot=mat2(cos(ang),sin(ang),-sin(ang),cos(ang));
 mat3 axes=mat3(right,up,forward);
 float e=sin(7.*lat+6.*a-t*3.)*.5+.5;
 float f=sin(55.*lat+13.*a+2.*sin(t*.8)-3.*t)*.5+.5;
 float raised=state.y*(.02+.13*e*e+.083*pow(f,6.));
 float radius=r+raised+.025*sin(7.*a+lat*5.+t);
 // A wave travels across the actual LED tiles as the last loose
 // plates lock in. The warm edge of the wave cools to five blue paths.
 float charged=smoothstep(22.48,23.35,t)*(1.-smoothstep(24.47,25.51,t))*(1.-state.w);
 float distanceToPole=dot(forward,normalize(vec3(.32,.88,-.35)));
 float longitude=a+.93*sin(lat*1.39)+t*.54;
 float crest=distanceToPole-.24*sin(longitude*2.+lat*4.);
 float band=abs(fract(2.36*crest+1.72*(t-23.44))-.5);
 float filament=(1.-smoothstep(.01,.095,band))*charged;
 float spark=exp(-6.1*abs(crest-1.88*(t-23.58)));
 radius+=charged*(.11*filament+.23*spark);
 vec3 center=forward*radius;
 vec3 size=vec3(.1619*cos(lat),.104,.055);
 vec3 block=position*size;
 vec3 norm=normal;
 block.yz=rot*block.yz;norm.yz=rot*norm.yz;
 vec3 onBall=center+axes*block;
 vec3 onWall=vec3((u-.5)*14.9,(w-.5)*8.4,.065*sin(u*14.+w*16.+t))+position*vec3(.111,.081,.024);
 vec3 p=mix(onBall,onWall,state.w);
 p+=turn*vec3(2.*h-1.,2.*q-1.,random(j+21.)*2.-1.)*(5.+12.*q);
 p+=forward*(turn*.6);
 N=normalize(normalMatrix*mix(axes*norm,normal,state.w));
 point=p;
 v=vec2(u,w);
 local=position.xy;
 data=vec4(e,f,h,turn);
 emission=vec3(filament,spark*charged,charged);
 vec4 eye=modelViewMatrix*vec4(p,1.);
 float time=smoothstep(0.,1.,form*1.53-.32*(.5-led.x*.00133)-.18*h);
 float arc=sin(3.14159*time);
 vec3 front=vec3((led.xy+vec2(-335.,12.)+position.xy*vec2(3.12,3.12))*10./923.,-10.+led.z*.36+position.z*.029);
 eye.xyz=mix(eye.xyz,front,time);
 eye.xyz+=arc*vec3(sin(a*3.+t)*1.3+cos(4.*lat+t),2.79*cos(a+t*.92)+.46*sin(h*43.),2.25*sin(a*2.+lat)+q*2.);
 platePhase=time;
 gl_Position=projectionMatrix*eye;
 }`,fs+`
 uniform vec4 state;uniform vec4 fly;uniform sampler2D face;varying float platePhase;varying vec3 emission;
 varying vec3 N;varying vec3 point;varying vec4 data;varying vec2 local;
 void main(){
 float t=state.x;
 vec3 n=normalize(N);
 float lambert=.33+.67*max(0.,n.z);
 float rim=pow(1.-max(n.z,0.),3.);
 float h=data.z;
 vec2 q=v*vec2(2.,1.);
 float plasma=.5+.5*cos(q.x*18.+q.y*24.+sin(q.y*15.+q.x*8.+t*2.)*5.-4.*t);
 float wave=.5+.5*cos((q.x-.9)*7.+q.y*9.+t*.84);
 float tr=abs(fract(v.y*11.-t*.45)-.5);
 vec3 cold=mix(vec3(.006,.021,.12),vec3(.036,.46,1.),data.x*data.x);
 vec3 hot=mix(vec3(.18,.008,.001),vec3(1.,.21,.012),wave);
 vec3 c=mix(cold,hot,fly.x)*(.05+pow(plasma,2.)*.78+.3*pow(data.y,14.)+.18*wave);
 c+=mix(vec3(.05,.49,1.),vec3(1.,.42,.02),fly.x)*(.14+pow(data.x,3.))*exp(-tr*17.);
 c+=pow(max(0.,dot(n,normalize(vec3(.27,.73,.56)))),42.)*vec3(.49,.5,.58);
 c+=vec3(.85,.91,1.)*pow(max(0.,h-.55)*2.18,12.)*(.25+fly.y)*wave;
 c*=lambert*(.67+.52*h)*(.54+.68*fly.y);
 c+=rim*mix(vec3(.03,.23,.48),vec3(.49,.135,.01),fly.x);
 vec2 uv=(v+local/vec2(130.,100.)-.5)*vec2(3.38,2.38)+.5;
 uv=mix(uv,v,state.w);
 // Reflected light and LED rows stay attached to the rotating body.
 vec3 current=mix(vec3(.046,.44,1.),vec3(.96,.84,.5),smoothstep(.62,.94,emission.y));
 float amp=.56+.41*h+.28*state.y;
 c+=current*(.17*emission.z+.78*emission.x+1.43*emission.y)*amp;
 c+=vec3(.088,.38,1.)*emission.z*pow(1.-max(.0,n.z),2.)*.43;
 float label=texture2D(face,uv).r*fly.z;
 c=mix(c,vec3(1.,.96,.78)*(.79+.48*h),label);
 float dist=max(abs(local.x),abs(local.y));
 c*=1.-.45*smoothstep(.44,.5,dist);
 vec3 glints=mix(vec3(1.,.155,.02),vec3(1.,.924,.695),smoothstep(.19,.97,platePhase));
 glints*=.73+.56*h+.32*cos(t*4.+point.y*1.56);
 c=mix(c,glints,platePhase);
 gl_FragColor=vec4(c*fly.w,1.);
 }`,{state:0,fly:0,face:null,form:0}))
 obj.frustumCulled=false
 return obj
}
const textures={}
function mark(text){
 if(textures[text])return textures[text]
 const c=surface(1536,840),ctx=c.getContext('2d')
 ctx.fillStyle='black';ctx.fillRect(0,0,c.width,c.height)
 ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.font=/[0-9]/.test(text)?'530px num':'416px sans'
 ctx.fillText(text,768,447,1310)
 return textures[text]=new T.CanvasTexture(c)
}
export function orb(t,{z=10,x=0,y=0,yaw=0,roll=0,tilt=0,explode=0,wall=0,red=0,word='5525',ink=0,ev=1,fov=52,form=0}={}){
 globe??=buildOrb()
 cam.position.z=z;cam.fov=fov;cam.updateProjectionMatrix()
 set(globe.material,{form,state:[t,rt.beat,explode,wall],fly:[red,rt.beat,ink,ev],face:mark(word)})
 globe.scale.setScalar(1);globe.rotation.set(tilt,yaw,roll,'ZYX');globe.position.set(x,y,0);scene.add(globe)
 rt.glow=.55+.44*rt.beat
 return globe
}

// A travelling mountain range of audio peaks. Each column owns a section of the wave.
let terrain
export function spectrum(t,p,tint,beat=rt.beat,percussive=false){
 if(!terrain){
 const geom=instances(new T.BoxGeometry(1,1,1),148*90)
 terrain=new T.Mesh(geom,shader(`
 uniform vec4 info; varying vec4 data;varying vec3 N,local;
 void main(){
   float i=float(gl_InstanceID);float x=mod(i,148.)-73.5,z=floor(i/148.)-44.5;
   float t=info.x;
   // Between hits the near field holds still. Only the camera moves.
   if(info.w>.5)t=14.9+info.z*.61;
   float h=sin(x*.22-t*3.3+z*.09)+cos(z*.19+t*2.)*.81+sin(x*.154+z*.08+t*2.1);
   float peak=exp(-.0011*pow(abs(x-52.*sin(t*.74)),2.));
   float band=.5+.5*sin(x*2.338+z*.02+t*4.);
   float height=.4+pow(.52+.17*h,2.)*(4.+7.*peak)+1.4*info.y*(1.+band);
   if(info.w>.5){
    float ridge=pow(.52+.17*h,2.);
    height=.55+ridge*(2.4+1.4*peak)+info.y*(1.14+1.46*band+2.58*ridge);
   }
   float width=.77;
   vec3 p=vec3(x*.83,height*(position.y+.5),z*.83)+position*vec3(width,0.,width);
   vec4 eye=modelViewMatrix*vec4(p,1.);
   N=normalMatrix*normal;local=vec3(position.x,p.y,position.z);
   data=vec4(h,height,band,-eye.z);
   gl_Position=projectionMatrix*eye;
 }`,`uniform vec4 info;uniform vec3 tint;varying vec4 data;varying vec3 N,local;
 void main(){
  vec3 n=normalize(N);
  float top=1.-smoothstep(.0,.23,data.y-local.y);
  float r=local.y/data.y;
  float clipLine=.25+.75*smoothstep(.08,.28,fract(local.y*2.6));
  vec3 c=tint*(.036+.8*pow(r,3.))*(.6+.49*data.z)*clipLine;
  c+=top*vec3(.74,.77,.89)*(.65+.4*data.z);
  if(info.w>.5)c+=info.y*(.18+.82*top)*(.48+.52*data.z)*vec3(.68,.16,.042);
  c*=.18+.82*max(n.z,0.);
  c=mix(c,vec3(.003,.008,.014),smoothstep(12.,65.,data.w));
  gl_FragColor=vec4(c,1.);
 }`,{info:0,tint:0}))
 terrain.frustumCulled=false
 }
 set(terrain.material,{info:[t,beat,p,percussive?1:0],tint})
 cam.fov=64;cam.position.set(sin(p*4.)*9,8+9*sin(PI*p),28-42*p)
 cam.lookAt(0,7,-32);cam.rotateZ(.27*cos(5*p));cam.updateProjectionMatrix()
 if(percussive)cam.rotateX(-.006*beat)
 scene.add(terrain);rt.glow=.69
}

// Exactly 45,000 floating sticks. The initial single light cues a travelling wave.
// Each stick has a pivot, inclination, phase and turn in the spiral.
import paths from './shapes.json'
import {spacing} from './type'
// Sample the exact contours used for the solid type. No second particle
// system or bitmap swap: every seat in the wave becomes one point in 45,000.
function makeSign(density){
 const text='45,000',height=312,k=height/paths['4'].h
 const c=surface(1600,640),g=c.getContext('2d',{willReadFrequently:true})
 const rand=seed(45000),positions=new Float32Array(density*3)
 for(let i=0;i<text.length;i++){
  const ch=text[i]
  g.setTransform(k,0,0,-k,800+spacing(text,i,.072)*height,320+(ch===','?.46*height:0))
  g.beginPath()
  for(const [op,x,y,a,b,d,e] of paths[ch].cmd){
   if(op==='M')g.moveTo(x,y)
   if(op==='L')g.lineTo(x,y)
   if(op==='Q')g.quadraticCurveTo(a,b,x,y)
   if(op==='C')g.bezierCurveTo(a,b,d,e,x,y)
   if(op==='Z')g.closePath()
  }
  g.fill('evenodd')
 }
 const raster=g.getImageData(0,0,1600,640).data
 for(let i=0;i<density;){
  const x=rand()*1600|0,y=rand()*640|0
  if(raster[(y*1600+x)*4+3]<150)continue
  positions[i*3]=x-800;positions[i*3+1]=320-y;positions[i*3+2]=rand()*43-21.5;i++
 }
 return new T.InstancedBufferAttribute(positions,3)
}
// One symmetric filter per response, evaluated once on the recorded spectrum.
// Fast syllables can light a strand without steering it back and forth.
// Keeping both sides of each sample preserves timing and makes seeks repeatable.
function voiceTexture(){
 const {width,pixels,rate}=voice,rows=pixels.length/width
 const data=new Uint16Array(pixels.length*4)
 function channel(index,seconds){
  const sigma=seconds*rate,radius=Math.ceil(sigma*3.5)
  const weights=Float64Array.from({length:2*radius+1},(_,i)=>exp(-.5*((i-radius)/sigma)**2))
  const norm=255*weights.reduce((a,b)=>a+b,0)
  for(let y=0;y<rows;y++){
   for(let x=0;x<width;x++){
    let sum=0
    for(let k=0;k<weights.length;k++){
     const row=clip(y+k-radius,0,rows-1)
     sum+=weights[k]*pixels[row*width+x]
    }
    data[4*(y*width+x)+index]=T.DataUtils.toHalfFloat(sum/norm)
   }
  }
 }
 channel(0,.04)  // brightness
 channel(1,.12)  // wave height
 channel(2,.18)  // direction and depth
 const bands=new T.DataTexture(data,width,rows,T.RGBAFormat,T.HalfFloatType)
 bands.magFilter=bands.minFilter=T.LinearFilter
 bands.needsUpdate=true
 return bands
}
let cloud
export function chorus(t,p,spread,spiral,hot=0,form=0,depth=0,lev=0,morph=0,vocal=0){
 if(!cloud){
  let g=instances(new T.PlaneGeometry(2,2),45000),rand=seed(45162)
  g.setAttribute('person',new T.InstancedBufferAttribute(Float32Array.from({length:180000},rand),4))
  g.setAttribute('signPos',makeSign(45000))
  g.setAttribute('constellation',trace('知足',45000,446,0,'x',true))
  const bands=voiceTexture()
  cloud=new T.Mesh(g,shader(`
   uniform sampler2D bands;uniform vec2 song;
   attribute vec3 signPos,constellation;uniform float morph;attribute vec4 person;uniform vec4 info;uniform vec4 turn;uniform float rise;
   varying vec2 v;varying vec4 data;
   void main(){
    float t=info.x;float b=info.y;float p=info.z;
    float index=float(gl_InstanceID);
    float i=mod(index,250.)-124.5,j=floor(index/250.)-89.5;
    float a=person.x*6.2831853,k=person.z;
    float d=length(vec2(i,j));
    float height=sin(i*.04+j*.061+t*1.3)*3.4+sin(j*.13-t*1.51)*2.;
    height+=pow(abs(i)*.008,3.)*21.+6.*cos(i*.042+j*.032+t*.5);
    vec3 seat=vec3(i+person.y,height+person.w,j+person.z);
    float radius=pow(person.x,.68)*116.;
    float theta=index*1.25663706+.055*radius+(person.z-.5)*1.23+t*.25;
    vec3 sky=vec3(radius*cos(theta),radius*sin(theta),26.*cos(a*2.)+(person.y-.5)*26.);
    float lift=smoothstep(0.,1.,info.w*1.3-.29*person.z);
    vec3 pt=mix(seat,sky,lift);
    float light=smoothstep(-.009,.035,turn.x-d*.0067);
    vec4 eye=modelViewMatrix*vec4(pt,1.);
    float join=smoothstep(.0,1.,turn.z*1.44-.44*person.z);
    float arc=sin(join*3.14159265);
    vec3 target=signPos;
    float face=(1.-smoothstep(9.05,10.26,t));
    float ang=.82*(1.-join)+face*.44*sin(1.84*t-.62);
    target.xy+=face*vec2(69.*sin(t*1.26),42.*cos(1.2*t));
    float roll=face*.156*sin(t*1.3+.45);
    target.xy=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*target.xy;
    target.xz=mat2(cos(ang),sin(ang),-sin(ang),cos(ang))*target.xz;
    target.y+=rise;
    float change=smoothstep(.0,1.,clamp(1.61*morph-.36*person.y-.25*(.5+.5*target.x/560.),0.,1.));
    float air=sin(3.14159265*change);
    vec3 ink=constellation;
    ink.z=ink.z*87.+(.16+sin(.9*t)*.2)*ink.x;
    float angle=-.19+sin(.69*t)*.25;
    ink.xz=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*ink.xz;
    float wind=target.x*.0034-4.26*change;
    target=mix(target,ink,change);
    target+=air*vec3(509.*sin(wind)+133.*cos(a),189.*sin(3.*wind)+165.*sin(a)+29.,607.*cos(wind)+309.*cos(a));
    float bank=-.78*air;
    target.xy=mat2(cos(bank),sin(bank),-sin(bank),cos(bank))*target.xy;
    target.z-=337.*air;
    float vocal=song.x;
    float volume=0.;
    if(vocal>0.){
      // Five interleaved sheets carry the harmonics from the centre to
      // the wings. Each receding layer is a slightly older spectrum.
      float strand=mod(j+89.5,5.);
      float row=(floor((j+89.5)/5.)-17.5)/17.5;
      float x=(i+.81*(person.x-.5))/125.;
      float note=abs(x)*.83+.036*strand;
      float delay=.002*strand+.004*(1.-row)+.003*abs(x);
      vec3 response=texture2D(bands,vec2(note,song.y-delay)).rgb;
      volume=response.r;
      float onset=smoothstep(111.16,111.4,109.+song.y*9.);
      float phase=1.62*x+.64+.64*response.b-.91*t+1.256637*strand;
      float crest=onset*(38.+211.*response.g);
      float h=row*crest;
      float e=sin(phase+1.88*x+row*.49);
      vec3 line=vec3(940.*x, h*(.58+.52*e)+.5*crest*e, 209.*cos(phase)+row*131.);
      line.y+=onset*(98.*sin(x*4.3+.95*t)+x*137.*sin(.52*t));
      line.x+=onset*112.*cos(phase+row*.64);
      line.y+=11.*(person.w-.5);
      line.z+=97.*(person.z-.5);
      float fan=sin(vocal*3.14159);
      target=mix(target,line,vocal)+fan*vec3(75.*cos(a+t),91.*sin(x*6.+t),420.*sin(phase));
    }
    vec3 mark=vec3(target.xy*.166632,(target.z+turn.w-1200.)*.1);
    eye.xyz=mix(eye.xyz,mark,join);
    eye.xyz+=arc*vec3(38.*cos(a+t),36.*sin(a+t),93.*person.w);
    float z=-eye.z;
    float tilt=.51*cos(t*2.5+seat.x*.081+seat.z*.02+k*.95);
    float dis=1.-smoothstep(1.,18.,z);
    vec2 size=mix(vec2(.28,1.02),vec2(.63),lift)*(1.+dis*2.+person.x);
    size=mix(size,vec2(.54,.54)*(1.+.94*person.w),join);
    size*=(1.-.33*arc)*(1.+.38*air);
    size*=1.-.23*vocal;
    vec2 off=position.xy*size;
    eye.xy+=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*off;
    v=position.xy;
    float sweep=pow(max(0.,cos(target.x*.0051+target.y*.0012-3.75*t)),9.);
    float strength=(1.-.46*arc)*mix(1.,.54+.35*sweep+.94*pow(person.z,11.),join);
    strength=mix(strength,.24+.76*volume+.32*person.y,vocal);
    data=vec4(light*smoothstep(1.,6.,z)*strength,dis,person.w,.6+.4*sin(t*1.65+i*.11+j*.018));
    gl_Position=projectionMatrix*eye;
   }`,`varying vec4 data;varying vec2 v;uniform vec4 info,turn;
    void main(){
     float r=length(vec2(v.x,max(abs(v.y)-.45*(1.-info.w),0.)));
     float beam=exp(-12.*r*r)+.25*exp(-3.5*dot(v,v));
     vec3 c=mix(vec3(.046,.39,1.),vec3(1.,.097,.025),turn.y);
     c=mix(c,vec3(1.),pow(data.z,7.));
     c*=data.x*(.19+.85*data.w+.64*info.y)*(.24+.7*data.z)*(1.-.78*data.y);
     gl_FragColor=vec4(c*beam,1.);
   }`,{info:0,turn:0,rise:0,morph:0,bands,song:0},{transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  cloud.frustumCulled=false;cloud.renderOrder=-5
 }
 set(cloud.material,{info:[t,rt.beat,p,spiral],turn:[spread,hot,form,depth],rise:lev,morph,song:[vocal,((rt.t-voice.time)*voice.rate+.5)*voice.width/voice.pixels.length]})
 let angle=2.38*p-.57
 let distance=13+59*p+spiral*74
 cam.fov=64
 cam.position.set(sin(angle)*distance*(1.-spiral),6+34*p+8*sin(p*6.),cos(angle)*distance*(1.-spiral)+spiral*distance)
 cam.lookAt(0,4,0);cam.rotateZ(.18*sin(p*9.)-.55*spiral);cam.updateProjectionMatrix()
 scene.add(cloud)
 rt.glow=.94
}
