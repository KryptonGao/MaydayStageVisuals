import {wirePath} from './strings'
import {T,screen,scene,cam,rt,vs,fs,plane,set,shader,throughView,nearView,s,lerp,norm,clip,out,pow,sin,cos,PI,abs,exp,seed,surface} from './core'
import {spacing} from './type'
import paths from './shapes.json'

// Sample the very same vector outlines used for the front faces. Sorted
// samples preserve local neighbourhoods as the lettering changes material.
export function trace(text,n,h,tracking=.065,order='x',rasterLabel=false){
 const c=surface(1792,896),ctx=c.getContext('2d',{willReadFrequently:true})
 if(rasterLabel){
  ctx.font=h+'px sans';ctx.textAlign='center'
  const box=ctx.measureText(text)
  ctx.translate(896,448);ctx.rotate(-.04)
  ctx.fillText(text,0,(box.actualBoundingBoxAscent-box.actualBoundingBoxDescent)/2)
 }else{
  const k=h/paths[text[0]].h
  for(let i=0;i<text.length;i++){
   const ch=text[i]
   ctx.setTransform(k,0,0,-k,896+spacing(text,i,tracking)*h,448+(ch===','?.46*h:0))
   ctx.beginPath()
   for(const [op,x,y,a,b,d,e] of paths[ch].cmd){
    if(op==='M')ctx.moveTo(x,y)
    if(op==='L')ctx.lineTo(x,y)
    if(op==='Q')ctx.quadraticCurveTo(a,b,x,y)
    if(op==='C')ctx.bezierCurveTo(a,b,d,e,x,y)
    if(op==='Z')ctx.closePath()
   }
   // Font outlines use nonzero winding. Intersecting strokes in 倔 and 强
   // belong to the glyph, while reverse-wound counters must stay clear.
   ctx.fill('nonzero')
  }
 }
 const raster=ctx.getImageData(0,0,1792,896).data,random=seed(347+n),cloud=[]
 for(let i=0;i<raster.length;i+=4)if(raster[i+3]>105)cloud.push(i/4)
 if(!cloud.length)throw new Error('字形为空 '+text)
 const scatter=[]
 for(let j=0;j<n;j++){
  const pt=cloud[Math.floor((j+random())/n*cloud.length)]
  const x=pt%1792-896+random(),y=448-Math.floor(pt/1792)+random()
  scatter.push([x,y,random()-.5,order==='x'?x:order==='y'?y:order==='rand'?random():Math.atan2(y,x)])
 }
 scatter.sort((a,b)=>a[3]-b[3])
 const buffer=new Float32Array(3*n)
 for(let j=0;j<n;j++)buffer.set(scatter[j].slice(0,3),3*j)
 return new T.InstancedBufferAttribute(buffer,3)
}

const pair={old:nearView.texture,next:throughView.texture}
let pan,cameraBack
// Project two concurrent views onto adjoining angular fields. Rays come from
// one rotating camera. At peak velocity the exposure spans both fields.
export function whip(direction,up,twist,weight=1){
 return (t,b,u)=>{
  const k=s(u,0,1),rate=sin(PI*k),v=rate*rate
  pan??=plane(shader(vs,fs+`
   uniform sampler2D old,next;
   uniform vec4 move;uniform vec2 spin;
   void main(){
    float k=move.x,velocity=move.y;
    vec2 base=(v-.5)*vec2(1.77778,1.);
    vec2 ray=rot(base,spin.x*velocity);
    float horizontal=step(.5,abs(move.z));
    vec2 side=vec2(move.z,move.w);
    vec2 mainAxis=mix(vec2(0.,side.y),vec2(side.x,0.),horizontal);
    vec2 crossAxis=mix(vec2(1.,0.),vec2(0.,1.),horizontal);
    float f=mix(1.32,.8,horizontal);
    float span=atan(f*.5);
    float d=dot(ray/vec2(1.77778,1.),mainAxis);
    float a=atan(d*f);
    float n=dot(ray/vec2(1.77778,1.),crossAxis);
    float theta=a+2.*span*k;
    float noise=hash(gl_FragCoord.xy+spin.y);
    vec3 sum=vec3(0.);
    for(int i=0;i<11;i++){
     float az=theta+velocity*.265*((float(i)+noise)/11.-.5);
     float part=step(span,az);
     float local=az-2.*span*part;
     float height=n*cos(a)/max(.1,cos(local));
     height+=velocity*(mix(move.z,move.w,horizontal)*(.12-.47*d)+.08*sin(az*3.2));
     vec2 uv=.5+mainAxis*(tan(local)/f)+crossAxis*height;
     uv=(1.-abs(mod(uv,2.)-1.));
     vec3 c=part>.5?texture2D(next,uv).rgb:texture2D(old,uv).rgb;
     sum+=c;
    }
    gl_FragColor=vec4(sum/11.,1.);
   }`,{...pair,move:0,spin:0}))
  set(pan.material,{move:[k,v*weight,direction,up],spin:[twist,Math.floor(t*47)]})
  scene.add(pan)
  rt.shift+=.096*v*direction;rt.drift+=.092*v*up
  rt.spin=twist*.095*rate;rt.ab=.001+.006*v
 }
}

export function background(strength=1,order=-7){
 cameraBack??=plane(shader(vs,fs+`
 uniform sampler2D frame;uniform float amount;
 void main(){gl_FragColor=vec4(texture2D(frame,v).rgb,amount);}
 `,{frame:throughView.texture,amount:1},{transparent:true,depthTest:false,depthWrite:false}))
 cameraBack.renderOrder=order;set(cameraBack.material,{amount:strength});screen.add(cameraBack)
}
let paper,drop
// The old world remains live on a continuous, subdivided, two-sided sheet.
// Two creases run across it, folding the stadium onto the back of the first ticket.
export function foldTicket(t,b,u){
 const peel=s(u,.03,.76),sail=s(u,.32,1)
 background(1)
 paper??=new T.Mesh(new T.PlaneGeometry(1600,900,180,12),shader(`
  varying vec2 v;varying float value;uniform vec4 shape;
  void main(){
   vec3 p=position;float k=shape.x;
   float split=399.;
   float bend=abs(p.x)-split;
   float flap=sign(p.x);
   float angle=k*(2.93+.11*flap);
   float f=angle*min(1.,max(0.,bend*.038));
   if(bend>0.){
    p.x=flap*(split+bend*cos(angle));p.z=bend*sin(angle)+flap*.034*bend;
   }
   p.z+=k*(42.*sin(uv.x*4.71+shape.y*7.)+64.*cos(uv.y*4.7));
   p.y*=1.-.61*k;
   v=uv;value=.77+.23*cos(f)+.13*sin(f*4.);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`,fs+`
  varying float value;uniform sampler2D old;uniform vec4 shape;
  void main(){
   vec3 ink=texture2D(old,v).rgb;
   float line=step(abs(sin(v.x*321.)),.55);
   vec3 stock=mix(vec3(.98,.896,.74),vec3(.94,.105,.027),step(.7,v.y));
   if(v.y<.35&&v.y>.14)stock*=.17+.83*line;
   vec3 c=gl_FrontFacing?ink:stock;
   c=mix(c,stock,.16*shape.x);
   gl_FragColor=vec4(c*value,1.);
  }`,{old:nearView.texture,shape:0},{side:T.DoubleSide,transparent:true,forceSinglePass:true}))
 paper.renderOrder=1;set(paper.material,{shape:[peel,u,b,0]})
 paper.rotation.set(.72*peel+1.27*sail,-.84*peel-1.5*sail,.46*peel+1.27*sail)
 paper.position.set(1640*sail*sail-133*peel,517*sail,254*peel-574*sail)
 screen.add(paper);rt.spin=.076*sin(PI*peel);rt.shift=.063*sin(PI*sail)
}

// A pullback from an enormous LED wall: its individual rows break away
// from the rig as the actual camera cranes up and clears the stadium roof.
export function unbolt(t,b,u){
 background()
 const f=s(u,.04,.97)
 if(!drop){
  let g=new T.InstancedBufferGeometry(),q=new T.BoxGeometry(1,1,1)
  g.index=q.index;g.attributes=q.attributes;g.instanceCount=52*26
  drop=new T.Mesh(g,shader(`
   varying vec2 v;varying vec3 light;uniform vec3 motion;
   void main(){
    float id=float(gl_InstanceID),i=mod(id,52.),j=floor(id/52.);
    float k=motion.x;
    float delay=(i/52.+j/26.)*.245;
    float f=smoothstep(.0,1.,clamp(k*1.56-delay,0.,1.));
    float jitter=fract(sin(343.2*id)*1731.);
    vec3 p=position*vec3(30.8,34.65,.15+8.*f);
    float a=(i/52.-.5)*3.14;
    float flip=f*(2.7+2.*jitter);
    p.yz=mat2(cos(flip),sin(flip),-sin(flip),cos(flip))*p.yz;
    p.xy+=(vec2(i,j)-vec2(25.5,12.5))*vec2(1600./52.,900./26.);
    p.z-=f*1370.*(1.01+sin(a)*.37+jitter*.37);
    p.x+=f*sin(a)*257.;p.y+=f*(920.+690.*jitter)+158.*sin(a*4.)*sin(f*3.14);
    light=vec3(abs(normal.z),f,jitter);
    v=(vec2(i,j)+position.xy+.5)/vec2(52.,26.);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,fs+`
    varying vec3 light;uniform sampler2D old;
    void main(){
     vec3 c=texture2D(old,v).rgb;
     c=mix(c,vec3(.165,.57,1.),light.y*light.z*.79);
     c+=light.y*(1.-light.x)*vec3(.39,.54,.72);
     gl_FragColor=vec4(c,1.-smoothstep(.65,1.,light.y));
    }`,{old:nearView.texture,motion:0},{transparent:true,side:T.DoubleSide,forceSinglePass:true}))
  drop.frustumCulled=false;drop.renderOrder=20
 }
 set(drop.material,{motion:[f,t,b]})
 drop.rotation.set(-.88*f,.38*sin(PI*f),-.83*f)
 drop.position.z=-1230*f;screen.add(drop)
 rt.spin=-.046*sin(PI*f);rt.zoom=-.088*sin(PI*f)
}

export const futureCamera=new T.Matrix4()
let strands
// One delayed wave of metal flecks per string, each landing on the incoming
// fretboard in world coordinates. A few sparks jump across adjacent strings.
export function pluck(u,t){
 if(!strands){
  const g=new T.InstancedBufferGeometry(),q=new T.PlaneGeometry(2,2)
  g.index=q.index;g.attributes=q.attributes;g.instanceCount=18864
  g.setAttribute('origin',trace('150,000',18864,237))
  strands=new T.Mesh(g,shader(wirePath+`
   attribute vec3 origin;uniform mat4 fret;uniform vec2 phase;
   varying vec2 v;varying vec4 tint;
   void main(){
    float i=float(gl_InstanceID);
    float lane=floor(i/3144.);
    float along=fract(i/3144.);
    float r=origin.z+.5;
    float k=smoothstep(.0,1.,clamp(phase.x*1.52-.066*lane-.15*r,0.,1.));
    float time=phase.y;
    float z=37.-along*104.;
    vec3 pt=wireAxis(lane,z,time);
    vec4 dest=fret*vec4(pt,1.);
    vec2 target=dest.xy/max(dest.w,.35)*vec2(800.,450.);
    // Project from the settled face of 150,000 before the first string
    // pulls free. Include the slight yaw and bank of the number.
    float x=origin.x*.96;
    vec2 p=mat2(cos(.031),sin(.031),-sin(.031),cos(.031))*vec2(x*cos(.02),origin.y);
    p=(p+vec2(198.,26.))*1200./(1175.+x*sin(.02));
    p=mix(p,clamp(target,vec2(-2100.),vec2(2100.)),k);
    float air=sin(k*3.14159);
    p+=vec2(air*(r-.5)*79.,air*(357.*sin(lane*.86+k*5.+along*5.)+origin.z*120.));
    p+=vec2(0.,air*16.*sin(time*46.+along*18.));
    vec2 size=position.xy*vec2(2.3+air*4.,2.7-air);
    vec2 dir=normalize(target-origin.xy+vec2(.01));
    p+=mat2(dir.x,dir.y,-dir.y,dir.x)*size;
    gl_Position=vec4(p/vec2(800.,450.),.0,1.);
    v=position.xy;
    tint=vec4(mix(vec3(1.,.68,.27),vec3(.19,.52,1.),k),(.52+.43*r)*smoothstep(-3.,0.,dest.w+18.*(1.-k)));
   }`,`varying vec2 v;varying vec4 tint;uniform vec2 phase;
   void main(){
    float d=dot(v,v);
    gl_FragColor=vec4((tint.rgb+.48)*exp(-2.4*d),tint.a*smoothstep(0.,.17,phase.x)*(1.-smoothstep(.74,.997,phase.x)));
   }`,{phase:0,fret:futureCamera},{transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending}))
  strands.renderOrder=21;strands.frustumCulled=false
 }
 set(strands.material,{phase:[u,t-16.94]});screen.add(strands)
}
