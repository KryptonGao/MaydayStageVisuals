import {T,PI,shader,scene,rt,sin,cos} from './core'

// World units throughout the bowl. The six globes share one scale, including
// their depth, so a lateral move passes under the small ones before the portal.
const metre=1.32,mainRadius=6*metre,satelliteRadius=2.5*metre
const axis=14.4,origin=-57,ringZ=-59
export const hub=[0,axis,origin,mainRadius]
const globes=[hub]
for(let i=-2;i<=2;i++)globes.push([i*20.2,33.7-1.52*Math.abs(i),-38-1.9*Math.abs(i),satelliteRadius])

// Share this front between solid LED fragments and their emitted grains.
// Fixed object-space cells keep the breakup independent of frame rate.
export const disassembly=`
 float detachAt(vec3 p){
  vec3 d=(p-vec3(0.,14.4,-57.))*vec3(1.,1.12,.68);
  float radius=length(d);
  vec3 cell=floor(p*3.8);
  float shard=fract(dot(fract(cell*vec3(.173,.277,.117)),vec3(13.47,21.37,37.18)));
  return .0062*max(radius-7.,0.)+.125*shard+.031*sin(.31*p.x+.63*p.y);
 }
`
const common=disassembly+`
uniform vec4 show;uniform float breaking;
#define time show.x
#define pulse show.y
#define heat show.z
#define level show.w
vec3 deep(){return mix(vec3(.018,.075,.38),vec3(.47,.014,.008),heat);}
vec3 blue(){return mix(vec3(.056,.51,1.),vec3(1.,.26,.032),heat);}
vec3 ice(){return mix(vec3(.68,.9,1.),vec3(1.,.81,.47),heat);}
vec3 iris(){return mix(vec3(.52,.225,1.),vec3(1.,.085,.02),heat);}
float easeLight(float f){return .5+.5*cos(f);}
float flash(float f){return pow(easeLight(f),7.);}
`
const detail=`
float hash21(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*.1031);
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
 vec2 f=fract(p),i=floor(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),
            mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y);
}
float mist(vec2 p){
 mat2 M=mat2(1.82,1.04,-1.04,1.82);
 float v=0.,a=.53;
 for(int k=0;k<5;k++){v+=a*noise(p);p=M*p+8.91;a*=.5;}
 return v;
}
// Fade the LED lattice at distance so individual diodes cannot alias.
float led(vec2 p){
 vec2 d=fract(p)-.5;
 float phase=max(fwidth(p.x),fwidth(p.y));
 return mix(.45+1.08*exp(-6.*dot(d,d)),1.,smoothstep(.32,.8,phase));
}
`
const surfaceVS=`
 uniform bool replaceBall;
 attribute float kind;
 varying vec3 P,N; varying vec2 V; varying float id;
 void main(){
  if(replaceBall&&kind<.5){gl_Position=vec4(-3.,-3.,0.,1.);return;}
  vec4 world=instanceMatrix*vec4(position,1.);
  P=world.xyz;N=normalize(mat3(instanceMatrix)*normal);V=uv;id=kind;
  gl_Position=projectionMatrix*viewMatrix*world;
 }`
const surfaceFS=common+detail+`
 varying vec3 P,N; varying vec2 V; varying float id;
 vec3 planet(vec3 n,vec3 eye){
  float satellite=step(.5,id);
  float rot=time*.22+id*1.95;
  vec2 coord=mat2(.92,.392,-.392,.92)*n.xy;
  vec2 p=vec2(coord.x-.38*n.z+rot,coord.y+.15*sin(4.*coord.x+rot));
  float gas=mist(p*vec2(2.,4.6));
  float cloud=mist(p*vec2(5.,13.)+gas*2.54);
  float h=.66*gas+.61*cloud;
  vec3 ocean=mix(deep()*.46,blue(),smoothstep(.37,.78,h));
  ocean=mix(ocean,ice()*1.32,smoothstep(.7,.93,h));
  float bands=sin(p.y*12.+gas*8.+cloud*3.);
  ocean+=iris()*(.12+.37*cloud)*smoothstep(.1,.94,bands);
  vec3 key=normalize(vec3(-.79,.71,.31));
  float incidence=dot(key,n);
  float lit=smoothstep(-.37,.5,incidence);
  float edge=1.-clamp(dot(n,eye),0.,1.);
  vec3 c=ocean*(.16+1.04*lit+.18*pulse);
  c+=ice()*(.11+.21*satellite)*lit*lit;
  c+=mix(iris(),ice()*1.25,lit)*(.74+.44*lit)*pow(edge,2.2);
  c+=blue()*.22*pow(edge,.61);
  c+=ice()*.64*smoothstep(.83,1.,edge);
  // A bright, warm terminator separates the main globe from its arc lights.
  float dawn=exp(-4.3*abs(incidence-.2))*pow(.83+.31*cloud,4.);
  c+=mix(vec3(1.,.57,.28),ice(),heat)*dawn*.43*(1.-satellite);
  return c*led(V*vec2(238.,119.))*(.942-.09*satellite);
 }
 vec3 panorama(){
  // One continuous image across both physical walls, reflected about the hub.
  vec2 p=vec2(abs(P.x),P.y-13.);
  float x=p.x;
  float sweep=x*.11-time*1.65;
  float y=p.y-2.7*sin(.081*x+time*.56)-.052*(x-29.);
  vec2 st=vec2(x*.063-.16*time,y*.13);
  float fog=mist(st),veil=mist(st*vec2(1.67,4.5)+fog*1.38);
  float core=abs(y+2.9*(veil-.53));
  float line=exp(-.29*core);
  vec3 col=deep()*(.11+.66*fog);
  col+=mix(iris(),blue(),fog)*(.31*veil+.76*line*veil);
  col+=ice()*(.44*line*line+.88*line*pow(veil*1.26,4.));
  float threads=pow(easeLight(y*3.2+.07*x+2.*fog),11.);
  col+=ice()*.35*threads*line;
  // Echo the curved tracks of the central clock on the wings.
  float radius=length(vec2(x,p.y*1.45));
  float arc=fract(radius*.089-.14*time);
  col+=blue()*(.14*exp(-4.*arc)+.38*exp(-170.*abs(arc-.05)));
  vec2 pixel=p*2.15;
  float star=hash21(floor(pixel));
  col+=ice()*smoothstep(.957,1.,star)*exp(-12.*dot(fract(pixel)-.5,fract(pixel)-.5));
  float beacon=flash(sweep);
  col*=.64+.39*beacon+.16*pulse;
  return col*led(p*4.);
 }
 void main(){
  vec3 eye=normalize(cameraPosition-P),n=normalize(N);
  vec3 c;float x=abs(P.x);
  if(id<6.)c=planet(n,eye);
  else if(id<7.)c=n.z>.9?panorama():deep()*.13;
  else if(id<8.){
   // Black steel, illuminated along the edge by moving heads.
   float a=atan(P.y-14.4,P.x);
   float spec=flash(a*4.-time*2.)+.24*flash(x*.22+time);
   c=(.14*blue()+ice()*(.14+.49*spec))*(.46+.54*abs(n.y)+.42*n.z);
   if(P.z> -50. && x<4.){
    vec2 lens=(V-.5)*vec2(1.,.83);
    float spot=1.-smoothstep(.17,.34,length(lens));
    float chase=exp(-.13*abs(P.z+52.+58.*breaking));
    c=c*.19+max(n.z,0.)*spot*(blue()*.64+ice()*(.38+1.92*chase));
   }
  }else if(id<9.){
   // A dark, brushed runway with reflections that point back to the globe.
   vec2 tile=fract(P.xz*vec2(.66,.43));
   float seam=smoothstep(.003,.038,min(tile.x,tile.y));
   float fleck=.35+.7*noise(vec2(P.x*1.8,P.z*39.));
   float reflection=exp(-.87*x)*(.8+.2*sin(P.z*1.4-time*4.));
   float banks=exp(-2.4*abs(x-3.68))*.67;
   c=deep()*.072+blue()*(.046+fleck*(banks+reflection)*.53)*seam;
   c*=.24+.76*max(0.,n.y);
   // A chase along the runway converges at the portal on the last pass.
   if(breaking> -1.44 && breaking<.18 && P.z<19.){
    float runner=exp(-.105*abs(P.z+52.+breaking*58.));
    c+=blue()*runner*(.11+.37*fleck)*max(0.,n.y)*smoothstep(-1.44,-1.12,breaking);
   }
  }else if(id<10.){
   float pulseAt=flash(x*.21-4.7*time);
   c=mix(blue(),ice(),.25+.52*pulseAt)*(.62+.42*pulseAt+.36*pulse);
  }else if(id<11.){
   float a=atan(P.y-14.4,P.x);
   float glint=flash(a*4.+2.*time);
   c=mix(blue(),ice(),.54+.45*glint)*(.92+.96*glint+.35*pulse);
  }else if(id<12.){
   c=ice()*(.73+.61*flash(P.z*.32-time*6.));
  }else c=deep()*.03;
  if(breaking>-.19){
   float age=breaking-detachAt(P);
   if(age>.0)discard;
   c+=blue()*.49*smoothstep(-.055,0.,age);
  }
  gl_FragColor=vec4(c*level,1.);
 }`

// Each point is mounted to the same truss, stair tread or runway as its lens.
function lamps(points){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points.xyz,3))
 g.setAttribute('lamp',new T.Float32BufferAttribute(points.lamp,3))
 const m=new T.Points(g,shader(common+`
  attribute vec3 lamp;varying vec3 glow;varying float flare;
  void main(){
   vec4 eye=viewMatrix*vec4(position,1.);
   float travel=flash(abs(position.x)*.166+position.z*.18+lamp.z-4.7*time);
   float light=.48+.76*travel+.38*pulse;
   glow=level*mix(blue(),ice(),.23+.72*lamp.y)*light;
   if(position.z> -50. && position.y<3.)glow*=.67+1.73*exp(-.15*abs(position.z+52.+58.*breaking));
   if(breaking>-.19)glow*=1.-smoothstep(-.05,.04,breaking-detachAt(position));
   flare=lamp.y;
   gl_PointSize=clamp(850.*lamp.x/max(-eye.z,1.),2.5,112.);
   gl_Position=projectionMatrix*eye;
  }`,`
  varying vec3 glow;varying float flare;
  void main(){
   vec2 p=gl_PointCoord*2.-1.;
   float r=dot(p,p);
   float f=exp(-r*73.)*2.6+exp(-r*8.)*.29;
   f+=flare*(.6*exp(-p.y*p.y*350.-p.x*p.x*2.7)+.19*exp(-r*3.9));
   gl_FragColor=vec4(glow*f,1.);
  }`,stageState,{transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 m.renderOrder=-84
 return m
}
// Local scattering in the stage haze, depth-tested behind each globe.
function haze(){
 const g=new T.InstancedBufferGeometry(),q=new T.PlaneGeometry(2,2)
 g.index=q.index;g.attributes=q.attributes;g.instanceCount=globes.length
 g.setAttribute('orb',new T.InstancedBufferAttribute(new Float32Array(globes.flat()),4))
 const fog=new T.Mesh(g,shader(`
  attribute vec4 orb;varying vec2 offset;
  void main(){
   vec4 eye=viewMatrix*vec4(orb.xyz,1.);
   offset=position.xy*3.6;
   eye.xy+=offset*orb.w;
   gl_Position=projectionMatrix*eye;
  }`,common+`
  varying vec2 offset;
  void main(){
   float d=max(0.,length(offset)-1.);
   float k=.19*exp(-4.8*d)+.15*exp(-1.1*d*d);
   gl_FragColor=vec4(mix(blue(),deep(),.52)*k*(.85+.43*pulse)*level*(1.-smoothstep(.06,.39,breaking)),1.);
  }`,stageState,{transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 fog.renderOrder=-87;fog.frustumCulled=false
 return fog
}
let rig
const stageState={show:new T.Vector4(),breaking:-10,replaceBall:false}
const surfaces=[]
// Keep references to the actual transforms and light mounts for the transfer.
export function stageSources(){
 rig??=assemble()
 return {globes,surfaces}
}
function assemble(){
 const group=new T.Group(),skins=shader(surfaceVS,surfaceFS,stageState)
 const boxes=[],balls=[],spots={xyz:[],lamp:[]}
 function lamp(x,y,z,width,flare=0,delay=0){
  spots.xyz.push(x,y,z);spots.lamp.push(width,flare,delay)
  surfaces.push({lamp:[x,y,z],weight:.52*width,kind:13})
 }
 function box(x,y,z,w,h,d,kind,a=0){
  const m=new T.Matrix4().makeRotationZ(a)
  m.scale(new T.Vector3(w,h,d)).setPosition(x,y,z);boxes.push([m,kind])
  if(kind===12)return
  const deck=kind===8
  const weight=deck?(w<10?370:27):w*h*(kind===6?1:kind===7?1.5:4.2)
  surfaces.push({m,weight,kind,deck})
 }
 function batch(geometry,cells){
  geometry.setAttribute('kind',new T.InstancedBufferAttribute(Float32Array.from(cells,c=>c[1]),1))
  const mesh=new T.InstancedMesh(geometry,skins,cells.length)
  cells.forEach(([m],i)=>mesh.setMatrixAt(i,m))
  group.add(mesh)
 }
 globes.forEach(([x,y,z,r],i)=>{
  balls.push([new T.Matrix4().makeScale(r,r,r).setPosition(x,y,z),i])
  if(i)for(const side of [-1,1])box(x+side*.55,y+19,z,.054,33,.055,12)
 })
 batch(new T.SphereGeometry(1,80,56),balls)
 // Three stepped circular gantries. Each has two rails and triangular webbing.
 const step=PI*2/144
 for(let k=0;k<3;k++){
  const radius=9.04+1.86*k,z=ringZ-.74*k
  for(let i=0;i<144;i++){
   const a=step*(i+.5),x=cos(a),y=sin(a),arc=step*radius
   for(const side of [-1,1]){
    const r=radius+.46*side
    box(x*r,axis+y*r,z,r*step*1.02,.15,.55,7,a+PI/2)
   }
   box(x*radius,axis+radius*y,z,Math.hypot(.93,arc),.084,.14,7,a+(i%2?1:-1)*Math.atan2(arc,.93))
   const rim=radius-.43
   if((i+4*k)%12!==0)box(x*rim,axis+rim*y,z+.34,step*rim*.974,.25,.12,10,a+PI/2)
   if(k===2&&i%12===5)lamp(x*(radius+.44),axis+(radius+.44)*y,z+.51,4.85,.86)
   if(!(i%2))lamp(x*(radius+.44),axis+(radius+.44)*y,z+.37,1.1,.26)
  }
 }
 // The dark annulus behind the sphere isolates the portal from rear seating.
 const disc=new T.Mesh(new T.CircleGeometry(13.22,144),new T.MeshBasicMaterial({color:0x01030b,side:T.DoubleSide}))
 disc.position.set(0,axis,-61.24);group.add(disc)
 for(const side of [-1,1]){
  // Two separate sections per wing, with an inset joint and rigging seams.
  for(const [l,r,h,z] of [[7,36.5,15.34,-62.55],[37,62.5,15.34,-62.55]]){
   let x=(l+r)*.5*side,y=4.3+h*.5
   box(x,y,z,r-l,h,1.,6)
   for(let j=0;j<=1;j++){
    const rail=4.1+j*(h+.4)
    box(x,rail,z,r-l,.43,1.45,7)
    box(x,rail,z+.77,r-l,.15,.09,9)
    box((j?l:r)*side,y,z,.28,h,1.29,7)
   }
  }
  // Raked support lattice and the lighting bar on each wing.
  for(let i=0;i<49;i++){
   const x=side*(13.75+i)
   box(x,20.39,-62.6,1.34,.108,.21,7,(i%2?1:-1)*.71)
   lamp(x,20.93,-62.36,i%7===0?3.56:1.25,i%7===0?1:.17)
   for(let j=0;j<3;j++)lamp(x,2.31+j*.61,-52.19-j*.12,1.67,.21,j*.72)
  }
  box(side*37.74,20.94,-62.62,49.3,.17,.49,7)
 }
 // Concentric stair treads light up from the portal to the outer decks.
 for(let j=0;j<5;j++){
  const w=126-2*j,h=1.65+j*.53,front=-49.5-j*1.08
  box(0,h*.5,front-8,w,h,16.,8)
  box(0,h-.11,front+.055,w,.106,.14,9)
  for(let k=-13;k<=13;k++)lamp(k*.91,h-.22,front+.13,1.24,.22,j)
 }
 for(let i=-20;i<=20;i++)lamp(i*3,3.96,-53.67,5.5,.96,i*.08)
 // Runway and illuminated edge strips. Keep the road below the opening fly-by.
 box(0,1.04,-15.9,8,2.08,71.9,8)
 for(let side of [-1,1]){
  box(side*3.84,2.12,-15.9,.072,.09,71.9,11)
  box(side*3.48,2.09,-15.9,.041,.03,71.9,9)
  for(let j=0;j<66;j++){
   const z=19.34-j*1.057
   box(side*3.69,2.22,z,.35,.29,.45,7)
   lamp(side*3.69,2.25,z+.261,1.63,.46)
  }
 }
 batch(new T.BoxGeometry(),boxes);group.add(lamps(spots),haze())
 group.userData.disc=disc
 return group
}
export function liveStage(t,red,level,breaking=-10,replaceBall=false){
 rig??=assemble()
 stageState.show.set(t,rt.beat,red,level)
 for(const obj of rig.children){
  if(!obj.material.uniforms)continue
  const u=obj.material.uniforms
  u.breaking.value=breaking
  u.replaceBall.value=replaceBall
 }
 rig.userData.disc.visible=breaking<.09
 scene.add(rig)
}
