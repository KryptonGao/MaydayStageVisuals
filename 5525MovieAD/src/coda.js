import {T,cam,scene,rt,plane,shader,fs,vs,s,seed,cos,sin,exp,PI} from './core'
import paths from './shapes.json'

// Each seat is a small light box. Unroll four sections of the bowl in successive
// waves, retaining neighbourhoods as the rows become the strokes of the type.
function sections(){
 const data=[],dest=[],rnd=seed(74183),ctx=document.createElement('canvas').getContext('2d')
 for(let j=0;j<4;j++){
  const points=[],path=new Path2D()
  for(const [op,x,y,a,b,c,d] of paths['5525'[j]].cmd){
   if(op==='M')path.moveTo(x,y)
   if(op==='L')path.lineTo(x,y)
   if(op==='Q')path.quadraticCurveTo(a,b,x,y)
   if(op==='C')path.bezierCurveTo(a,b,c,d,x,y)
   if(op==='Z')path.closePath()
  }
  for(let x=-24;x<=24;x++)for(let y=-44;y<=44;y++)if(ctx.isPointInPath(path,x,y))points.push([x*1.08+(j-1.5)*55,y*.86])
  const rows=30,cols=Math.ceil(points.length/rows)
  for(let k=0;k<points.length;k++){
   const i=Math.floor(k/rows),r=k%rows
   const a=((i+.5)/cols+j-2)*PI/2
   data.push(a,r,rnd(),(i%16===0?1:0)+((r%10===0)?2:0))
   dest.push(...points[k],j,cols)
  }
 }
 return [data,dest]
}
const sceneClock=`
uniform vec4 clock;
#define t clock.x
#define pulse clock.y
#define energy clock.z
#define blaze clock.w
`
const unfold=sceneClock+`
attribute vec4 stadium;
attribute vec4 address;
varying vec2 texc;
varying vec3 light;
varying vec3 info;
void main(){
 float a=stadium.x,r=stadium.y,h=stadium.z,j=address.z;
 float tier=floor(r*.1);
 float launch=.455*j+2.76;
 float seq=(address.x-55.*(j-1.5))*.007+address.y*.0023;
 float dt=t-launch-.28*seq-.065*h;
 float v=smoothstep(.0,2.18-.402*j,dt);
 float arc=sin(v*3.14159265);
 float rad=75.+r*1.6+tier*4.;
 float ang=a+.36*arc;
 float alt=(r-14.5)*1.06+(tier-1.)*4.;
 vec3 start=vec3(rad*sin(ang),alt,-rad*cos(ang));
 vec3 end=vec3(address.xy,0.);
 // Rotate each bank like a hinged vane, then arrest its spin on the downbeat.
 float turn=ang*(1.-v)+arc*(.65+j*.32);
 float tilt=.89*(1.-v)+arc*.95;
 vec3 X=vec3(cos(turn),0.,sin(turn));
 vec3 Z=vec3(-sin(turn)*cos(tilt),sin(tilt),cos(turn)*cos(tilt));
 vec3 Y=cross(Z,X);
 vec3 pivot=mix(start,end,v)+arc*vec3(13.*sin(3.*a),42.+19.*cos(2.*a)+h*1.7,-26.+r*.8);
 float kick=exp(-max(0.,dt)*4.)*smoothstep(-.13,.0,dt);
 float flash=pow(.5+.5*cos(a*8.-t*6.+r*.086),6.);
 float heat=.18+.35*h+.31*flash+.24*energy+.38*pulse+kick;
 float sweep=pow(.5+.5*cos(address.x*.029+address.y*.018-6.85*(t-5.19)),8.);
 float strobe=pow(max(0.,sin(25.*h+23.*t)),14.);
 float gold=clamp(.04+.88*flash+.9*kick+.8*arc+blaze,0.,1.);
 float rail=step(1.8,stadium.w);
 float gap=mod(stadium.w,2.);
 float gain=(1.-gap*.92)*mix(.36+1.02*h,1.15,rail);
 vec3 copper=mix(vec3(1.,.042,.007),vec3(1.15,.62,.178),gold);
 vec3 enamel=mix(vec3(.91,.115,.015),vec3(1.19,.69,.26),smoothstep(-33.,37.,address.y+7.*sin(.04*address.x+t)));
 enamel+=vec3(.34,.51,.62)*(sweep+.25*pulse+.54*blaze);
 light=mix(copper*gain*(heat+.42*strobe),enamel*(.78+.32*h+.24*pulse+.17*strobe),v);
 info=vec3(v,h,arc);
 texc=uv;
 vec3 scale=mix(vec3(rad*1.565/address.w,1.86,2.6),vec3(1.073,.854,16.),v);
`
const blockVS=`
varying vec3 N,W;
varying vec2 face;
varying float front;
`+unfold+`
 vec3 u=vec3(position.xy,position.z-.5)*scale;
 W=pivot+u.x*X+u.y*Y+u.z*Z;
 N=normal.x*X+normal.y*Y+normal.z*Z;
 front=normal.z;
 face=position.xy;
 gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);
}`
const blockFS=sceneClock+`
varying vec3 N,W,info,light;
varying vec2 texc,face;
varying float front;
void main(){
 vec3 E=normalize(cameraPosition-W);
 float side=abs(dot(N,E));
 float fres=pow(1.-side,3.);
 float v=info.x;
 vec2 q=abs(texc-.5)*2.;
 float f=1.-smoothstep(.76,.96,max(q.x,q.y));
 vec3 color;
 if(front>.5){
   float size=clamp(fwidth(face.x)*1.8,0.,1.);
   float led=1.-smoothstep(.23,.45,length(face));
   float glint=pow(max(0.,1.-length(face)*2.6),3.);
   float mask=mix(.12*f+led,.6*f+.42*led,v);
   color=light*mix(mask,.48+.39*v,size);
   color+=glint*light.r*vec3(1.,.72,.28);
 }else{
   vec3 reflected=reflect(-E,N);
   float band=pow(max(0.,cos(W.y*.18+reflected.z*7.+t*3.)),8.);
   float spec=band*.52+.45*fres+.1+.18*info.y;
   color=vec3(.85,.17,.025)*spec*(.31+.69*f);
   color+=vec3(1.,.54,.18)*pow(band,3.)*.58*(1.-f);
   color*=.38+.62*v;
 }
 float fog=1.-exp(-length(cameraPosition-W)*.0014);
 gl_FragColor=vec4(color*(1.-.47*fog)+vec3(.14,.018,.017)*fog,1.);
}`
const glowVS=unfold+`
 vec4 p=viewMatrix*vec4(pivot+Z*.32,1.);
 float g=(.08+.24*strobe+.24*flash+.27*rail)*(1.-.76*v);
 light*=g;
 p.xy+=position.xy*mix(7.6,4.,v);
 gl_Position=projectionMatrix*p;
}`
const glowFS=`
varying vec2 texc;
varying vec3 light;
void main(){
 vec2 p=texc-.5;
 float k=max(0.,1.-2.*length(p));
 float flare=max(0.,1.-2.*length(p*vec2(1.,6.)));
 gl_FragColor=vec4(light*(k*k*k+.38*flare),1.);
}`
// Searchlights ride the last row and sweep inward over the audience.
const beamVS=unfold+`
 vec3 dir=normalize(mix(vec3(-sin(a)*.55,.67,cos(a)*.55),vec3(sin(a*6.+t),.8,cos(a*3.+t)),.5+.4*sin(t*2.+a*5.)));
 vec3 B=normalize(cross(cameraPosition-pivot,dir));
 vec3 point=pivot+dir*(uv.y*180.)+B*position.x*(1.15+uv.y*14.);
 light=vec3(1.,.53,.21)*(.32+.45*flash+.53*pulse)*(1.-smoothstep(.02,.68,v));
 gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
}`
const beamFS=`
varying vec2 texc;
varying vec3 light;
void main(){
 float d=abs(texc.x-.5);
 float k=(1.-smoothstep(.0,.5,d))*pow(1.-texc.y,2.)/(1.+texc.y*6.);
 gl_FragColor=vec4(light*k,1.);
}`
const bgFS=fs+sceneClock+`
uniform vec3 viewDir;
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void main(){
 vec2 p=(v-.5)*vec2(1.778,1.);
 float r=length(p);
 vec2 z=rot(p*3.6+viewDir.xy*2.,viewDir.z)+vec2(-t*.14,t*.04);
 float fog=.0;
 for(int i=0;i<5;i++){
   fog+=noise(z)*exp2(-float(i)-1.);
   z=rot(z*2.12,.61)+.28*t;
 }
 float a=atan(p.y,p.x);
 float shafts=noise(vec2(a*34.,t*.57))*.36+noise(vec2(10.*a,t*.54))*.64;
 shafts=mix(.32,shafts,smoothstep(.00,.31,r)*smoothstep(-1.,-.91,cos(a)));
 float fill=smoothstep(4.,5.5,t);
 float rim=exp(-3.7*abs(r-.47));
 float halo=exp(-3.1*r);
 vec3 c=vec3(.006,.007,.017)+vec3(.108,.012,.023)*fog;
 c+=vec3(.28,.016,.001)*pow(fog,2.)*rim*(1.+pulse);
 c+=vec3(1.,.10,.012)*fog*halo*(.6+fill)*(.5+shafts);
 c+=vec3(1.,.47,.09)*halo*pow(shafts,3.)*(.26+.78*pulse+3.*blaze);
 c+=blaze*vec3(.98,.26,.05)*(.2+fog*rim+1.8*halo);
 gl_FragColor=vec4(c,1.);
}`
const sparkVS=sceneClock+`
attribute vec4 rand;
varying vec3 light;
varying vec2 texc;
void main(){
 vec4 h=rand;
 float speed=h.x*130.+40.;
 float burst=step(.35,h.x);
 float spread=h.z*6.283;
 float age=max(.0,t-4.97-h.y*.73);
 float spread2=h.x*62.83;
 float late=max(.0,t-7.64-h.y*.37);
 vec3 d=vec3(sin(spread),cos(spread),.7*sin(spread2));
 vec3 p=(h.xyz-.5)*vec3(420.,260.,350.);
 p.y+=28.*sin(t+spread2);
 vec3 fire=vec3((h.w-.5)*215.,0.,-22.)+d*(age*speed*.6+late*speed*1.47);
 fire.y-=age*age*13.;
 p=mix(p,fire,burst);
 vec4 cp=viewMatrix*vec4(p,1.);
 vec2 dir=normalize((viewMatrix*vec4(mix(vec3(.8,1.,.4),d,burst),0.)).xy);
 float dist=max(.84,-cp.z*.0028);
 float lengthen=.74+h.w+burst*(1.74+late*21.+pulse*4.);
 cp.xy+=(position.x*vec2(-dir.y,dir.x)*(.1+.56*h.x)+position.y*dir*lengthen)*dist;
 texc=uv;
 float on=mix(.67+.33*sin(t*9.+h.y*52.),smoothstep(.0,.09,age)*(.29+.65*exp(-age*1.4)+.77*blaze),burst);
 light=vec3(1.,.23+.63*h.x,.08+.4*h.x)*(on*(.25+1.38*h.x));
 gl_Position=projectionMatrix*cp;
}`
const sparkFS=`
varying vec3 light;
varying vec2 texc;
void main(){
 vec2 q=texc-.5;
 gl_FragColor=vec4(light*max(0.,1.-abs(q.x)*2.)*max(0.,1.-abs(q.y)*2.),1.);
}`
let objects
const clock=new T.Vector4(),viewDir=new T.Vector3()
function setup(){
 const [data,dest]=sections(),rnd=seed(221)
 const bg=plane(shader(vs,bgFS,{clock,viewDir},{depthWrite:false,depthTest:false}),-300)
 const quad=new T.PlaneGeometry()
 function batch(base,vert,frag,attrs,add){
   const geo=new T.InstancedBufferGeometry()
   geo.index=base.index
   geo.attributes={...base.attributes}
   for(const [k,v] of Object.entries(attrs)){
    geo.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(v),4))
    geo.instanceCount=v.length/4
   }
   const mat=shader(vert,frag,{clock},add?{transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,forceSinglePass:true}:{})
   const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false
   return mesh
 }
 const lights=[],dests=[]
 for(let i=29;i<data.length/4;i+=120){
   lights.push(...data.slice(i*4,i*4+4))
   dests.push(...dest.slice(i*4,i*4+4))
 }
 const attrs={stadium:data,address:dest}
 return [bg,batch(new T.BoxGeometry(),blockVS,blockFS,attrs,false),batch(quad,glowVS,glowFS,attrs,true),batch(quad,beamVS,beamFS,{stadium:lights,address:dests},true),batch(quad,sparkVS,sparkFS,{rand:Array.from({length:24000},()=>rnd())},true)]
}
const hits=[3.03,3.47,3.92,4.44,4.62,4.8,4.99,5.19,6.13,7.04,7.69,8.26,8.45,8.9]
export function coda(t,b){
 t-=168
 if(!objects)objects=setup()
 let pulse=0
 for(let h of hits)pulse=Math.max(pulse,s(t,h-.04,h)*exp(-Math.max(0,t-h)*9))
 const lift=s(t,2.09,3.09),dive=s(t,3.35,5.24),swing=s(t,5.13,7.48),blast=s(t,7.58,9.23)
 const blaze=s(t,7.72,8.95),hit=s(t,8.76,8.975)
 clock.set(t,pulse,b,blaze)
 const a=.87*t-4.29+.96*s(t,1.3,2.72)+.82*lift+.72*dive-.435*(t-5.21+Math.hypot(t-5.21,.25))+.99*swing-.52*blast
 const radius=63+lift*96+dive*38-7*swing-22*sin(PI*swing)+350*blast*blast
 const y=-1.+5*t*(1.-lift)+234*lift-208*dive-44*swing+32*blast
 cam.position.set(radius*sin(a),y,-radius*cos(a))
 cam.lookAt(93*sin(a+.74)*(1.-lift),-5*(1.-lift),-93*cos(a+.74)*(1.-lift))
 const roll=-.34+.55*s(t,.15,1.96)-.75*lift+1.3*s(t,3,4.53)-.69*s(t,4.34,5.32)-.20*swing+.22*blast
 cam.rotateZ(roll)
 cam.fov=70.-14*lift-12*dive+4*swing+11*blast-1.05*pulse
 cam.updateProjectionMatrix()
 viewDir.set(sin(a),cos(a),-roll)
 scene.add(...objects)
 rt.glow=.57+.23*pulse+.32*blaze
 rt.vig=.41-.25*blaze
 rt.ab=.0024
 rt.zoom=.065*sin(PI*lift)+.023*sin(PI*dive)+.12*blast
 rt.shift=.003*(1.-lift)+.009*sin(PI*lift)
 rt.flash=.055*pulse+.13*blaze+1.08*hit*hit
 rt.light=[1,.66+.31*hit,.31+.63*hit]
}
