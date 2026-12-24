import {futureCamera} from './stunts'
import {T,rt,screen,scene,cam,fs,vs,shader,set,plane,nearView,throughView,begin,expose,clip,lerp,norm,exp,s,PI,sin,cos,pow} from './core'
import {solid,spacing} from './type'
import paths from './shapes.json'

// A window is a surface behind the back bevel of an actual glyph. The other
// camera runs at audio time as well, even while only a sliver of it is visible.
let windowMesh,field
export function shoot(t,b,shots){
 let i=0
 while(t>=shots[i][0] && i<shots.length-1)i++
 const [end,lead,action,edit]=shots[i]
 const inside=t>end-lead && i<shots.length-1
 let destination
 if(inside){
  begin(t,b)
  shots[i+1][2](t,b,true)
  destination={...rt}
  expose()
  futureCamera.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
 }
 begin(t,b)
 action(t,b,false)
 // Once the front rim is out of frame, continue the shutter motion and
 // bloom of the arriving view instead of resetting the lens at the cut.
 if(destination && edit){
  expose(nearView)
  let original={...rt}
  begin(t,b)
  Object.assign(rt,original)
  edit(t,b,norm(t,end-lead,end),destination)
 }
 if(destination){
  const c=s(t,end-Math.min(.34,lead*.19),end)
  for(const key of ['zoom','glow','grit','vig','ab','shift','drift','spin']){
   rt[key]=lerp(rt[key],destination[key],c)
  }
  rt.flash=lerp(rt.flash,destination.flash,c)
  rt.light=rt.light.map((v,i)=>lerp(v,destination.light[i],c))
  rt.center=rt.center.map((v,i)=>lerp(v,destination.center[i],c))
 }
}
const glassVS=`varying vec2 v;varying vec4 projected;
void main(){
 v=uv;
 projected=projectionMatrix*modelViewMatrix*vec4(position,1.);
 gl_Position=projected;
}`
function glass(x,y,z,w,h,roll,f,edge,shape,twist){
 windowMesh??=new T.Mesh(new T.PlaneGeometry(1,1),shader(glassVS,fs+`
  varying vec4 projected;uniform sampler2D beyond;uniform vec4 phase;uniform vec3 rim;
  void main(){
   float k=phase.x;
   vec2 loc=(v-.5)*2.;
   vec2 ray=.5*projected.xy/projected.w;
   float d=length(loc);
   float q=smoothstep(.41,.95,k);
   vec2 uv=mix(loc*vec2(.39,.46),ray,q);
   float barrel=1.+.18*(1.-q)*(1.-dot(loc,loc));
   uv=rot(uv*vec2(1.77778,1.),phase.y*(1.-q))/vec2(1.77778,1.);
   uv=clamp(uv*barrel+.5,.001,.999);
   vec3 c=texture2D(beyond,uv).rgb;
   float pulse=exp(-abs(k-.67)*9.);
   float side=max(abs(loc.x),abs(loc.y));
   float edge1=pow(side,5.);
   c*=1.+.48*(1.-q);
   c+=rim*(.06+edge1*.83+.04*sin(65.*d-46.*k))* (1.-q);
   c+=vec3(1.,.78,.52)*.17*pulse*exp(-abs(loc.y)*39.);
   float mask=phase.z>.5?1.-smoothstep(.72,1.,abs(loc.y)):1.;
   gl_FragColor=vec4(c,smoothstep(.02,.28,k)*mix(mask,1.,q));
  }`,{beyond:throughView.texture,phase:0,rim:0},{depthWrite:false,depthTest:false,transparent:true,side:T.DoubleSide,forceSinglePass:true}))
 const m=windowMesh
 m.renderOrder=8;m.frustumCulled=false
 m.rotation.set(0,0,roll)
 m.position.set(x,y,z);m.scale.set(w,h,1)
 set(m.material,{phase:[f,twist,shape,0],rim:edge})
 screen.add(m)
}

// The rig follows a banking, off-axis approach. Aim, roll and forward speed
// have independent curves so the chosen counter is in sight before the dive.
export function fly(txt,h,x,y,o={}){
 const f=clip(o.f||0),i=o.i??txt.length-1,ch=txt[i],k=h/paths[txt[0]].h
 const edge=o.edge||[.09,.43,1],side=o.spin??1
 const hole=ch==='6'||ch==='9',gap=ch!=='0'&&!hole&&ch!=='月'
 const mode=ch==='月'
 const lip=hole?16.36*(ch==='6'?-1:1):mode?26.3:0
 const sx=o.sx||1,space=o.space??.065
 const u=spacing(txt,i,space,sx)*h
 const target=gap?(u+spacing(txt,i+1,space,sx)*h)*.5:u+(mode?7.7:hole?(ch==='6'?-.25:.25):0)*k
 const org=o.z||0
 const face=s(f,0,.52),center=s(f,.015,.615),pitch=o.ry||0
 const turn=(o.rot||0)*(1-face)+side*(o.turn??.61)*s(f,.04,.84)
 const bank=turn+.09*side*sin(PI*face)
 const opening=s(f,.23,.62),depth=lerp(o.front??1.39,o.depth||4.8,s(f,.07,.45))
 const back=k*7.61*depth
 // Time remap from tangential flight to a close pass, braking inside the tunnel.
 const rem=1-f
 const run=rem*rem*(1+1.0*f)
 const planeZ=lerp(1200+back-3,org,run)
 const camX=x*(1-center)-target*center*cos(bank)+lip*k*center*sin(bank)
 const camY=y*(1-center)-target*center*sin(bank)-lip*k*center*cos(bank)
 const steer=1-s(f,0,.37)
 const aperture=o.widen??1
 const move=o.each
 solid(txt,h,camX,camY,{...o,space,z:planeZ,rot:bank,ry:pitch*(1-face),rx:(o.rx||0)*(1-face),edge,alloy:1,depth,
  each:j=>{
   let a=move?move(j):{},extra=gap?(j<=i?-1:1)*h*.107:mode?0:Math.sign(j-i)*h*.14
   return {...a,x:(a.x||0)*steer+opening*extra*aperture*cos(bank),
    y:(a.y||0)*steer+opening*extra*aperture*sin(bank),z:(a.z||0)*steer,
    sx:lerp(1,a.sx??1,steer),scale:lerp(1,a.scale??1,steer),
    rot:(a.rot||0)*steer,ry:(a.ry||0)*steer,rx:(a.rx||0)*steer,
    open:(!gap&&!mode&&j===i)?opening*aperture:0}
  }})
 if(f>.02){
  let scale=(o.sx||1)*k
  const ww=mode?43*k:gap?h*(.20+.37*opening):(18+21*opening*aperture)*scale
  const hh=mode?16*k:gap?h*.94:hole?30*k:63*k
  const cx=camX+target*cos(bank)-lip*k*sin(bank), cy=camY+target*sin(bank)+lip*k*cos(bank)
  glass(cx,cy,planeZ-back,ww,hh,bank,f,edge,gap?1:0,(o.twist??.35)*side)
  rt.center=[.5+cx/1600,.5+cy/900]
  rt.zoom=Math.max(rt.zoom,(o.blur??.078)*sin(f*PI)**2+.043*s(f,.72,1))
  rt.ab=.001+.005*sin(PI*f)**2
  rt.vig=.32+.15*sin(f*PI)
 }
 return {z:planeZ,alpha:1-s(f,0,.25)}
}

// The alternate path is used where a whole surface breaks open. The iris
// follows a lit edge in the scene and exposes a live full-resolution background.
export function reveal(f,kind=0,x=.5,y=.5,angle=0,edge=[.17,.46,1],order=6){
 if(f<=0)return
 field??=plane(shader(vs,fs+`
  uniform sampler2D beyond;uniform vec4 pass;uniform vec3 color;uniform float spin;
  void main(){
   float k=pass.x,mode=pass.y;
   vec2 p=rot((v-pass.zw)*vec2(1.77778,1.),spin*(1.-k));
   float a=atan(p.y,p.x),d=length(p);
   float iris=d;
   if(mode<.5)iris=d*(.98+.046*sin(9.*a+k*6.)+.038*cos(5.*a-6.*k));
   else if(mode<1.5)iris=max(abs(p.x)*.8,abs(p.y)*1.5);
   else if(mode<2.5)iris=d*(1.+.16*sin(15.*a-4.*d+7.*k)+.08*sin(33.*a+k*3.));
   else if(mode<3.5)iris=abs(p.x)+abs(p.y)*.24;
   else if(mode<4.5)iris=abs(p.y)*1.6+.025*sin(15.*p.x+6.*k);
   else iris=d+.086*sin(3.*a+6.*d+k*14.)+.032*sin(32.*d+13.*a);
   float size=mix(-.12,1.49,k*k*.68+k*.32);
   float feather=mode<.5?.044:mode<1.5?.003:mode<2.5?.135:mode<3.5?.025:mode<4.5?.009:.19;
   float l=iris-size;
   float opacity=1.-smoothstep(-feather,feather,l);
   vec2 u=mix(p/vec2(1.77778,1.)*(1.32+.24*(1.-d)),v-.5,smoothstep(.15,.98,k));
   vec3 c=texture2D(beyond,clamp(.5+u,.001,.999)).rgb;
   float edge=exp(-abs(l)*32.)*smoothstep(.0,.28,k)*(1.-smoothstep(.62,.97,k));
   gl_FragColor=vec4(c+color*edge*(mode<1.5?.27:.79),opacity);
  }`,{beyond:throughView.texture,pass:0,color:null,spin:0},{depthTest:false,depthWrite:false,transparent:true}),order)
 field.renderOrder=order
 set(field.material,{pass:[clip(f),kind,x,y],color:edge,spin:angle})
 screen.add(field)
}
