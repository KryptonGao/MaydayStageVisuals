import {T,screen,rt,fs,vs,shader,set,plane,seed,PI,s,sin,exp,abs,lerp} from './core'
import {extrude} from './type'
import {trace} from './stunts'
import {reveal} from './crossing'
import paths from './shapes.json'

// The front bevel and the machined sidewalls are cut into matching plates.
// Interpolate the vertex normals at every cut so the joins disappear at rest.
function plates(ch,axis,count){
 const source=extrude(ch),p=source.attributes.position,n=source.attributes.normal
 const {w,h}=paths[ch],step=(axis?h:w)/count,base=-step*count*.5
 const pos=[],normal=[],slots=[]
 const trim=(poly,cut,dir)=>{
  const out=[]
  for(let i=0;i<poly.length;i++){
   let a=poly[i],b=poly[(i+1)%poly.length]
   const da=(a[axis]-cut)*dir,db=(b[axis]-cut)*dir
   if(da>=0)out.push(a)
   if((da>0&&db<0)||(da<0&&db>0))out.push(a.map((v,j)=>lerp(v,b[j],da/(da-db))))
  }
  return out
 }
 function vert(a,j,cap=0){
  pos.push(a[0]/h,a[1]/h,(a[2]+3.5)/h)
  if(cap)normal.push(axis?0:cap,axis?cap:0,0)
  else normal.push(a[3],a[4],a[5])
  slots.push(j/(count-1),((j+.5)*step+base)/h,cap)
 }
 for(let i=0;i<p.count;i+=3){
  const face=[i,i+1,i+2].map(k=>[p.getX(k),p.getY(k),p.getZ(k),n.getX(k),n.getY(k),n.getZ(k)])
  const ext=face.map(a=>Math.floor((a[axis]-base)/step))
  for(let j=Math.max(0,Math.min(...ext));j<=Math.min(count-1,Math.max(...ext));j++){
   const lo=base+step*j,hi=lo+step
   const poly=trim(trim(face,lo,1),hi,-1)
   for(let k=2;k<poly.length;k++){
    vert(poly[0],j);vert(poly[k-1],j);vert(poly[k],j)
   }
   if(!face.every(a=>a[2]>0)||poly.length<3)continue
   for(let k=0;k<poly.length;k++){
    let a=poly[k],b=poly[(k+1)%poly.length]
    if(abs(a[axis]-b[axis])>1e-5)continue
    let side=abs(a[axis]-lo)<1e-5?-1:abs(a[axis]-hi)<1e-5?1:0
    if(!side)continue
    let c=[...b],d=[...a];c[2]=d[2]=-7.48
    for(const pt of [a,b,c,c,d,a])vert(pt,j,side)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
 g.setAttribute('slice',new T.Float32BufferAttribute(slots,3))
 return g
}
const common=`
mat2 twist(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float sq(float a){return a*a;}
`
// One choreography per pair. Coordinates are in units of cap height.
// For each handoff the departing plates and arriving ones share a direction.
const digitVS=common+`
attribute vec3 slice;
uniform vec4 clock;
varying vec3 norm,point,local;varying float facing;
varying vec4 parts;
void main(){
 float id=clock.x,d=clock.y,h=clock.z,stepper=slice.x;
 facing=abs(normal.z);
 float hand=step(.5,stepper)*2.-1.;
 float q=stepper-.5;
 float stagger=.09*stepper;
 float arrive=1.-smoothstep(-.425+stagger,-.064+stagger,d);
 float leave=smoothstep(.515+stagger,.935+stagger,d);
 float blow=sin(3.141593*leave);
 float kick=exp(-max(0.,d)*6.2)*sin(12.8*max(0.,d));
 vec3 p=position;
 vec3 n=normalize(normal);
 float w=id>3.5?1.39:1.25;
 p.x*=w;p.z*=2.28;
 float yaw=0.,pitch=0.,roll=0.;
 vec3 offset=vec3(0.);
 if(id<.5){
  // A foreshortened five recoils on the first downbeat, then shears to the left.
  float pull=exp(-9.*d);
  yaw=-.42+.76*d-.31*pull;
  pitch=.22-.37*d;roll=.14-.34*d+.14*pull;
  offset=vec3(-.09+.24*d,.026-.094*d,.30*pull+.078*d);
  p.y-=slice.y;p.xz=twist(leave*(1.3+q*1.56))*p.xz;p.y+=slice.y;
  n.xz=twist(leave*(1.3+q*1.56))*n.xz;
  offset+=vec3(-1.98*leave,q*blow*1.09,.43*blow);
 }else if(id<1.5){
  // Four catches the sliding pieces. They hinge into the floor on departure.
  arrive=1.-smoothstep(-.55+.092*stepper,-.047+.051*stepper,d);
  yaw=.40-.97*d+arrive*.45;pitch=-.2+.46*d;roll=-.125+.31*d;
  offset=vec3(.17-.39*d,-.066+.15*d,-.09+.25*d);
  offset+=vec3(1.98*arrive,-q*.76*sin(3.14159*arrive),.24*sin(3.14159*arrive));
  p.y-=slice.y;
  float rod=(1.68+q*.84)*leave;
  p.yz=twist(rod)*p.yz;n.yz=twist(rod)*n.yz;p.y+=slice.y;
  pitch+=1.48*leave;
  offset+=vec3(.15*blow,-1.58*leave,blow*(.51+q*.76));
 }else if(id<2.5){
  // Three falls from overhead, spins open and dives down the optical axis.
  yaw=-.29+.71*d;pitch=.41-.86*d+1.28*arrive;roll=.093-.22*d;
  offset=vec3(-.105+.24*d,.018-.105*d,-.048+.144*d);
  offset+=vec3(q*.48*arrive,1.57*arrive,-.32*arrive);
  float arc=leave*(3.71+q*1.34);
  p.xy=twist(arc)*p.xy;n.xy=twist(arc)*n.xy;
  offset+=vec3(blow*cos(arc)*q*1.15,blow*sin(arc)*q*1.15,-6.4*leave*leave);
 }else if(id<3.5){
  // The two turns out of the vortex, banks right, then splits on its spine.
  roll=-.24+.65*d-2.14*arrive;
  yaw=-.46+1.17*d-1.3*arrive;pitch=-.07-.21*d;
  offset=vec3(-.13+.32*d,-.066+.15*d,-.14+.44*d-5.6*arrive*arrive);
  p.x-=w*slice.y;
  float turn=hand*leave*2.19;
  p.xz=twist(turn)*p.xz;n.xz=twist(turn)*n.xz;p.x+=w*slice.y;
  offset+=vec3(hand*1.71*leave,hand*blow*.28,.45*blow);
 }else{
  // The last two banks clap shut, hold pressure and turn into stage shrapnel.
  arrive=1.-smoothstep(-.428+.075*abs(q),-.009,d);
  leave=smoothstep(.62+.145*abs(q),.956+.057*abs(q),d);

  yaw=.32-.78*d+hand*arrive*1.46;pitch=.15-.19*d;roll=.068-.16*d;
  offset=vec3(hand*arrive*1.49,.032-.067*d,-.18+.62*d-.21*kick);
  offset+=vec3(4.8*q*leave,leave*.94*sin(stepper*25.),.92*leave);
  p.yz=twist(q*6.*leave)*p.yz;n.yz=twist(q*6.*leave)*n.yz;
 }
 float spring=1.-.085*kick;
 p.y*=spring;p.x/=spring;
 p.xz=twist(yaw)*p.xz;n.xz=twist(yaw)*n.xz;
 p.yz=twist(pitch)*p.yz;n.yz=twist(pitch)*n.yz;
 p.xy=twist(roll)*p.xy;n.xy=twist(roll)*n.xy;
 p+=offset;
 norm=n;point=p;local=position;
 parts=vec4(stepper,abs(slice.z),arrive,leave);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p*h,1.);
}`
const digitFS=fs+common+`
uniform vec4 clock;
uniform vec3 hue;
varying vec4 parts;
varying vec3 norm,point,local;varying float facing;
void main(){
 float d=clock.y;
 float alive=(1.-smoothstep(.67,.994,parts.w))*(1.-smoothstep(.72,1.,parts.z));
 if(alive<.002)discard;
 vec3 n=normalize(norm);
 vec3 eye=normalize(vec3(0.,0.,1200./clock.z)-point);
 vec3 ref=reflect(-eye,n);
 float rim=pow(1.-abs(dot(eye,n)),2.);
 float bevel=pow(max(0.,dot(ref,normalize(vec3(-.59,.56,.65)))),8.);
 float stripe=sin(128.*local.z+local.y*3.);
 float angle=atan(ref.y,ref.x);
 float flake=hash(floor(vec2(local.x*1600.,local.y*4120.)));
 float hot=clock.w;
 float band=exp(-abs(point.x-.45*point.y+.47-1.56*d)*12.);
 float y=local.y+.19*local.x+ref.y*.11;
 float foil=smoothstep(-.445,.36,y);
 vec3 white=vec3(1.,.974,.884);
 vec3 cold=vec3(.71,.91,1.);
 vec3 metal=mix(white,cold,step(.5,hue.b));
 vec3 face=mix(.26*metal+.54*hue,.96*metal,foil);
 face+=.07*sin(y*9.+1.1)+.31*band+.048*flake;
 face+=.19*metal*exp(-abs(y+.21+.13*ref.x)*18.);
 face*=.74+.26*pow(max(0.,dot(n,eye)),4.);
 face+=.13*pow(.5+.5*sin(12.*ref.y+4.*ref.x+1.2),8.);
 face*=.67+.33*smoothstep(.32,.93,abs(n.z));
 face+=hue*(hot*.187+.24*exp(-abs(y+.38)*14.));
 face-=.17*exp(-abs(y+.295)*19.);
 vec3 side=mix(vec3(.019,.018,.034),hue,.18+.12*stripe);
 side+=hue*(.24+.65*hot)*pow(.5+.5*cos(local.z*302.+1.9),8.);
 side+=metal*(.11+.11*stripe)*(.5+.5*cos(17.*angle));
 side+=metal*(bevel*.92+.72*pow(.5+.5*sin(5.*ref.y+9.*ref.z+1.5*d),19.));
 side+=hue*.54*rim+band*.34;
 if(parts.y>.5)side=hue*(.56+.72*stripe)+metal*.41;
 vec3 c=mix(side,face,smoothstep(.79,.99,facing)*(1.-parts.y));
 c+=metal*exp(-abs(local.z-.043)*830.)*(.19+band);
 c+=hue*.36*(parts.z+parts.w);
 gl_FragColor=vec4(c,alive);
}`

// A continuous field of stage lights. It changes from a spinning wall into
// two sweeping banks, rolls vertical, then folds into the outline of an iris.
const arenaFS=fs+common+`
 uniform vec4 state;
 uniform vec3 hue,flare;
 void main(){
  vec2 p=(v-.5)*vec2(1.77778,1.);
  float t=state.x,h=state.y;
  p=twist(.32*cos(3.8*t)+.11*t)*p;
  float r=length(p),a=atan(p.y,p.x);
  float arc=sin(3.*a+4.*t)+.44*cos(8.*a-6.*t);
  float cloud=sin(9.*p.y+6.*p.x+2.6*t+arc)+cos(-7.*p.y+4.*p.x+1.5*t+arc*.56);
  float source=length(p-vec2(.45*sin(t*6.2-1.4),.22*cos(t*5.3)));
  float fog=exp(-3.6*source)*(.74+.12*cloud+.26*arc)+.27*exp(-r*2.2);
  float wave=exp(-abs(r-.22-state.z*.94)*18.)*h;
  float crash=pow(sin(3.14159*smoothstep(.5,1.,state.z)),3.);
  float streak=abs(p.y+.06*cos(4.*p.x+t*5.));
  float fire=exp(-streak*41.)+.21*exp(-streak*8.);
  float shot=pow(.5+.5*cos(a*6.+t),18.);
  float streaks=(.7+.3*shot)*fire*crash;
  vec3 c=hue*(.026+.37*fog*(.83+.91*h)+.16*wave);
  c+=flare*(.027*exp(-r*1.7)+.074*wave+.079*fog);
  c+=.034*pow(.5+.5*sin(7.*a+t*3.+r*6.),6.)*exp(-2.7*r)*hue;
  c+=(hue*1.15+flare*.19)*streaks*(.7+.3*cos(p.x*4.2));
  gl_FragColor=vec4(c,1.);
 }`
const seatsVS=common+`
 attribute vec4 rnd;
 uniform vec4 state,stage;
 uniform vec3 hue,flare;
 varying vec2 v;
 varying vec3 ink;
 vec3 track(float angle,float layer,float level){
  float t=state.x;
  float a=angle+level*.31;
  float beating=state.z;
  float radius=414.+940.*layer*layer+38.*cos(5.*a+level*8.+7.*t)+level*220.;
  radius+=166.*exp(-sq((layer-beating)*4.6));
  vec3 p=vec3(radius*cos(a),radius*sin(a),-206.-1540.*level+layer*219.);
  p.z+=138.*sin(a*3.+layer*2.+5.*t);
  p.yz=twist(.53*cos(t*4.7)+.19)*p.yz;
  p.xy=twist(t*.88-.9)*p.xy;

  vec3 rack=vec3(cos(angle)*1340.,(sin(angle)>0.?1.:-1.)*(232.+442.*layer),-level*1020.);
  rack.y+=134.*sin(4.7*t+angle*4.05+layer*3.4);
  rack.xy=twist(stage.x)*rack.xy;
  p=mix(p,rack,stage.y);
  p.xy=twist(stage.z)*p.xy;
  p.z+=state.y*158.-110.;
  return p;
 }
 void main(){
  float i=float(gl_InstanceID),t=state.x;
  float row=mod(floor(i/336.),29.)/28.;
  float level=floor(i/9744.)*.50;
  float a=6.2831853*(mod(i,336.)+level*1.71+row*5.)/336.+t*(.93-.7*level)+stage.w;
  vec3 p=track(a,row,level);
  vec3 next=track(a+.003,row,level);
  vec3 back=track(a-.003,row,level);
  vec3 tangent=normalize(next-back);
  vec3 side=normalize(cross(tangent,vec3(0.,0.,1200.)-p));
  float power=pow(.5+.5*cos(11.*a-5.*t-5.*row+level),4.);
  float k=.31+1.21*power;
  float beam=step(.86,rnd.y)*pow(.5+.5*sin(1.66+i*8.77),3.);
  float len=(3.3+6.*row+beam*17.)*(1.+state.y*2.8+stage.y*.63);
  p+=position.x*tangent*len+side*position.y*(1.+2.*rnd.w+.83*beam);
  float band=pow(.5+.5*sin(21.*row+5.*t+3.*a),4.);
  float strength=(.09+.58*band+.96*beam)*(.74+state.y*.99)*k;
  strength*=clamp(1.13+p.z*.00042,.16,1.)*(1.-.32*row);
  ink=mix(hue,flare,rnd.x*rnd.x*.47+beam*.41)*strength;
  v=position.xy;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`
const scatterVS=common+`
 attribute vec3 stamp;attribute vec4 rnd;
 uniform vec4 clock;uniform vec3 hue,flare;
 varying vec2 v; varying vec3 ink;
 void main(){
  float d=clock.y,id=clock.x;
  float t=max(0.,d-.058*rnd.w);
  float a=6.28318*rnd.x+.33*t;
  float life=1.-smoothstep(.27,1.12,t);
  float push=1.-exp(-2.86*t);
  vec3 p=vec3(stamp.xy,stamp.z*115.);
  vec2 dir=normalize(p.xy*.006+.93*vec2(cos(a),sin(a)));
  p.xy+=dir*(135.+1520.*rnd.y*rnd.y)*push;
  p.z+=push*(rnd.z*1680.-680.);
  p.xy=twist(.19*sin(id*4.)+t*(rnd.w-.5)*.56)*p.xy;
  p.y-=t*t*183.;
  float old=step(3.5,id);
  float blast=smoothstep(.66,1.,d)*old;
  life+=old*.78*sin(blast*3.14159);
  p.xy+=dir*(1000.+970.*rnd.z)*blast;p.z+=360.*blast;
  float glint=pow(.5+.5*sin(12.*t+rnd.z*63.),10.);
  float wide=.43+1.53*rnd.w*rnd.w+2.3*glint*rnd.z;
  float stroke=(1.5+push*(1.-push)*89.*rnd.y*rnd.y)*(1.+blast*5.);
  vec2 vec=normalize(dir+vec2(.002));
  p.xy+=vec*stroke*position.x+vec2(-vec.y,vec.x)*wide*position.y;
  v=position.xy;
  ink=mix(hue,flare,rnd.y*.49+.49*glint)*(.54+.88*glint)*life
   *smoothstep(-.02,.095,d)*(1.-smoothstep(760.,1120.,p.z))*(1.-smoothstep(.84,1.,blast));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`
const lampsFS=`
 varying vec2 v; varying vec3 ink;
 void main(){
  float f=exp(-dot(v,v)*2.86);
  gl_FragColor=vec4(ink*f,1.);
 }`
function lights(vertex,n,uniforms,order,stamp){
 const quad=new T.PlaneGeometry(2,2),g=new T.InstancedBufferGeometry()
 g.index=quad.index;g.attributes=quad.attributes;g.instanceCount=n
 const rand=seed(10449+n)
 g.setAttribute('rnd',new T.InstancedBufferAttribute(Float32Array.from({length:n*4},rand),4))
 if(stamp)g.setAttribute('stamp',trace(stamp,n,574,.02,'rand'))
 const m=new T.Mesh(g,shader(vertex,lampsFS,uniforms,{side:T.DoubleSide,forceSinglePass:true,
  depthWrite:false,depthTest:false,transparent:true,blending:T.AdditiveBlending}))
 m.frustumCulled=false;m.renderOrder=order
 return m
}
const warm=[1,.104,.019],cold=[.034,.38,1],ivory=[1,.83,.5],ice=[.46,.9,1]
const cache=[]
let vault,seats
function make(i){
 const ch='54321'[i]
 const body=new T.Mesh(plates(ch,i<3?1:0,[15,10,14,10,18][i]),shader(digitVS,digitFS,
  {clock:0,hue:0},{side:T.DoubleSide,transparent:true,forceSinglePass:true,depthTest:true,depthWrite:true}))
 body.frustumCulled=false;body.renderOrder=9
 const motes=lights(scatterVS,3900,{clock:0,hue:0,flare:0},15,ch)
 return {body,motes}
}
const lerp3=(a,b,p)=>a.map((n,i)=>lerp(n,b[i],p))
export function count(t,b){
 const q=t/.476,j=Math.min(4,Math.floor(q)),u=q-j
 const hit=exp(-u*5.8),rush=sin(PI*s(u,.52,1)),peak=.84*hit+.10*b+.19*rush
 const swap=s(u,.57,.99),phase=j+swap
 const blue=(j%2?1-swap:swap)*(1-s(q,3.71,4.08))
 const hue=lerp3(warm,cold,blue),flare=lerp3(ivory,ice,blue)
 const state=[t,peak,u,phase]
 const roll=.21*sin(q*1.83)-1.59*s(q,1.44,2.19)+2.32*s(q,2.51,3.18)-1.33*s(q,3.38,4.28)
 const banks=s(q,.5,1.02)*(1-s(q,1.53,2.1))+s(q,3.45,4.13)
 const stage=[-.36+.32*sin(q*1.6),banks,roll,phase*.38]
 vault??=plane(shader(vs,arenaFS,{state:0,hue:0,flare:0},{transparent:true,depthWrite:false,depthTest:false}),-42)
 seats??=lights(seatsVS,29232,{state:0,stage:0,hue:0,flare:0},-38)
 set(vault.material,{state,hue,flare});set(seats.material,{state,stage,hue,flare})
 screen.add(vault,seats)
 const open=s(q,4.50,4.996)
 if(open>0)reveal(open,3,.5,.5,.085,warm,5)
 for(let i=0;i<5;i++){
  const d=q-i
  if(d<-.55||d>1.12)continue
  const {body,motes}=cache[i]??=make(i)
  const clock=[i,d,[653,694,672,685,633][i],exp(-abs(d)*5.)]
  const color=i%2?cold:warm
  set(body.material,{clock,hue:color})
  set(motes.material,{clock,hue:color,flare:i%2?ice:ivory})
  if(d<1.03)screen.add(body)
  if(d>0)screen.add(motes)
 }
 rt.light=flare
 rt.glow=.69+.31*peak
 rt.ab=.0017+.004*peak
 rt.vig=.44
 rt.flash=.067*hit+.12*exp(-abs(t-2.38)/.06)
 rt.zoom=.049*hit+(.028+.033*(j===2))*rush
 rt.shift=(j===0?.065:j===3?-.025:0)*rush
 rt.drift=(j===1?.068:0)*rush
 rt.spin=(j===2?.15:.017)*rush
}
