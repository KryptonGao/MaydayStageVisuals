import {T,cam,scene,rt,PI,sin,cos,abs,clip,pow,s,lerp,shader,set,seed,surface,plane,vs} from './core'
const stops=[
 ['上海','2024.11.20','55'],
 ['杭州','2025.05.28','80'],
 ['北京','2025.08.09','100'],
 ['长沙','2025.09.23','114'],
 ['台中','2026.01.04','138'],
 ['吉隆坡','2026.01.31','139'],
 ['台北','2026.07.13','162']
]
const atlas=[]
function printTicket([city,date,num],index){
 const c=surface(1536,640),g=c.getContext('2d'),rand=seed(11)
 const bg=index%2?'#153cc8':'#ef391b',ivory='#ffeece',black='#0d0c13'
 g.fillStyle=ivory;g.fillRect(0,0,1536,640)
 g.fillStyle=bg;g.fillRect(1160,0,376,640);g.fillRect(0,0,1158,124)
 const draw=(s,x,y,font,ink=black,align='left')=>{g.fillStyle=ink;g.textAlign=align;g.font=font;g.fillText(s,x,y)}
 draw('五月天',52,88,'74px sans',ivory);draw('回到那一天   /   25 周年巡回演唱会',1116,80,'40px sans',ivory,'right')
 draw(city,56,386,(city.length==3?'161':'192')+'px sans')
 draw(date,67,521,'82px num')
 draw('第',621,350,'70px sans');draw('场',1051,350,'70px sans')
 g.save();g.font='324px num';g.translate(869,0)
 g.scale(Math.min(1,341/g.measureText(num).width),1)
 draw(num,0,459,'324px num',bg,'center');g.restore()
 g.lineWidth=3;g.strokeStyle=black;g.beginPath();g.moveTo(591,141);g.lineTo(591,551);g.stroke()
 g.fillStyle=black;g.fillRect(51,561,1068,5)
 draw('巡 演 纪 念',68,612,'30px sans')
 draw('5525',1117,620,'49px num',black,'right')
 draw('5525',1348,189,'131px num',ivory,'center')
 draw(city,1348,288,'62px sans',ivory,'center')
 g.fillStyle=ivory;for(let i=0;i<258;){let w=3+Math.floor(9*rand());g.fillRect(1218+i,365,w,143);i+=w+2+Math.floor(8*rand())}
 draw('回 到 那 一 天',1348,577,'32px sans',ivory,'center')
 for(let i=0;i<640;i+=26){g.fillStyle=black;g.fillRect(1158,i,3,14)}
 let map=new T.CanvasTexture(c);map.anisotropy=4
 return map
}

// The coordinate along the two tracks is measured in seconds of camera travel.
// Their frames are transported along the same continuous 3D curve as the dolly.
const V=T.Vector3, tau=2*PI
function path(q){
 const bend=1-s(q,6.32,8.48)
 return new V((7.65*sin(q*1.27)+1.7*sin(q*2.44))*bend,
   (4.54*sin(q*1.69+.6)+1.6*cos(.62*q))*bend,-22*q)
}
function frame(q,angle=0){
 const origin=path(q)
 const z=path(q-.15).sub(path(q+.79)).normalize()
 const right=new V(0,1,0).cross(z).normalize(),up=z.clone().cross(right)
 const x=right.clone().multiplyScalar(cos(angle)).addScaledVector(up,sin(angle))
 const y=z.clone().cross(x)
 const rotation=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
 return {origin,rotation,x,y,z}
}
function bank(q){
 return (-.34*cos(q*2.35)+.27*sin(q*1.02)+.54*sin(q*2.05)*s(q,2.3,4.3))*(1-s(q,6.91,8.48))
}
function helix(q,lane){
 return q*1.94-.64*cos(q*1.74)+.31*sin(2.4*q)+lane*PI
}
function track(q,lane){
 const f=frame(q,helix(q,lane))
 const r=9.3+.95*cos(2.78*q)+1.2*sin(q*1.44+lane*.92)
 f.origin.addScaledVector(f.x,r)
 return f
}
const pass=[.47,1.57,2.68,3.79,4.92,6.06,7.27]
const pose=[
 // x, y, pitch, yaw, roll, departure direction, fan tilt
 [-.87,.16,-.08,.27,-.14,-1,.72],
 [1.39,.31,.16,-.26,.14,1,-.73],
 [-1.13,-.32,-.24,.14,.085,-1,-.95],
 [1.18,.06,.12,-.23,-.18,1,.64],
 [-1.27,.28,.205,.33,.18,-1,.35],
 [.86,-.38,-.18,-.23,-.09,1,-.67],
 [-.75,.14,.07,.12,.08,-1,.34]
]
function heroMap(map,stub){
 // Separate surfaces let the detachable coupon fold and then rip off at the perforation.
 const crease=1159.5/1536,start=stub?crease:0,end=stub?1:crease
 const card=new T.PlaneGeometry(12*(end-start),5,stub?23:65,24)
 card.translate((start+end-1)*6,0,0)
 const uv=card.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setX(i,lerp(start,end,uv.getX(i)))
 const material=shader(/* glsl */`
   uniform vec4 motion;
   uniform vec4 tear;
   uniform float coupon;
   varying vec2 v;varying vec3 viewP;
   varying float foil;
   void main(){
     v=uv;
     vec3 p=position;
     float t=motion.y;
     float hinge=3.05859;
     float offset=p.x-hinge;
     float bend=motion.z;
     float ripple=.155*sin(.72*p.x+2.55*t+.47*p.y)+.065*cos(p.y*1.5-2.8*t);
     p.z+=ripple + bend*(sin(.50*p.x-3.1*t+.62*p.y)+.5*cos(.8*p.y-1.9*t));
     // Match the local tangent of the paper to the detached edge.
     float d=p.x-hinge;
     float angle=tear.x;
     if(coupon>.5){
       p.x=hinge+cos(angle)*d;
       p.z+=sin(angle)*d;
       p.y+=tear.y;
       p.x+=tear.z;
       p.z+=tear.w;
     }
     float serration=clamp(1.-abs(offset)*13.,0.,1.)*.033;
     p.x+=serration*cos(v.y*75.3982);
     viewP=(modelViewMatrix*vec4(p,1.)).xyz;
     gl_Position=projectionMatrix*vec4(viewP,1.);
     foil=motion.w;
   }
 `,/* glsl */`
   uniform sampler2D ticket;
   varying vec2 v;varying vec3 viewP;
   varying float foil;
   void main(){
     float border=min(v.y,1.-v.y);
     float scallop=length(vec2(min(v.x,1.-v.x)*2.4,fract(v.y*19.)/19.-.026316));
     if(scallop<.015 || length(vec2((v.x-.7549)*2.4,border))<.052) discard;
     vec3 n=normalize(cross(dFdx(viewP),dFdy(viewP)));
     vec3 eye=normalize(-viewP), c=texture2D(ticket,gl_FrontFacing?v:vec2(1.-v.x,v.y)).rgb;
     vec3 key=normalize(vec3(.22,.7,1.));
     float shade=.55+.49*max(0.,dot(n,key));
     float roll=dot(n,normalize(vec3(-.92,.4,.4)));
     float gilded=exp(-abs(v.x+.29*v.y-foil)*19.);
     float lip=.085*exp(-border*240.)+.055*exp(-abs(v.x-.755)*104.);
     c=c*shade+gilded*vec3(.29,.21,.11)+lip;
     c+=vec3(.11,.14,.25)*max(0.,roll);
     c+=pow(1.-abs(dot(eye,n)),2.)*vec3(.29,.16,.08);
     c+=.036*fract(sin(dot(floor(v*vec2(1250.,512.)),vec2(14.,111.)))*574.2);
     c*=1.-.88*smoothstep(14.,56.,-viewP.z);
     if(!gl_FrontFacing) c=mix(vec3(.35,.28,.23),c,.25);
     gl_FragColor=vec4(c,1.);
   }
 `,{ticket:map,motion:[0,0,0,0],tear:[0,0,0,0],coupon:stub?1:0},{side:T.DoubleSide})
 const mesh=new T.Mesh(card,material)
 mesh.frustumCulled=false
 return mesh
}

function hero(i,map){
 const main=heroMap(map,false),coupon=heroMap(map,true)
 const [px,py,rx,ry,rz,sign,tilt]=pose[i],time=pass[i]
 const heading=bank(time)
 const axis=new T.Quaternion(),twist=new T.Euler()
 return q=>{
   const dt=q-time
   if(dt< -1.82||dt>.96)return
   const last=i===6
   const arrive=s(-dt,.17,1.19), fly=last?s(dt,.105,.89):s(dt,.136,1.025)
   const open=s(dt,last?.17:.28,last?.82:.89)
   const lag=last?.46-dt*.203-.78*dt*dt*dt:.467-dt*.184-(dt>0?.495:.52)*dt*dt*dt
   const follow=last?s(dt,-.2,.36):0
   const f=frame(time+.65*dt,lerp(heading+tilt*dt*.21,bank(q),follow))
   const pos=path(q+lag)
   // Each leaf catches the moving camera briefly, then banks into the opposite stream.
   const x=px+sign*(dt*.89+fly*11.1)+sign*arrive*10.25
   const y=py+.39*sin(dt*2.91+i*1.26)+tilt*(-arrive*4.2+fly*4.73)
   pos.addScaledVector(f.x,x).addScaledVector(f.y,y)
   const pitch=rx-.13*dt+tilt*(1.13*arrive-.96*fly)
   const yaw=ry+.21*dt+sign*(-.98*arrive+(last?.33:1.2)*fly)
   const roll=rz-.22*tilt*dt+tilt*(1.48*arrive+.76*fly)-.19*follow
   axis.setFromEuler(twist.set(pitch,yaw,roll,'ZYX')).premultiply(f.rotation)
   const motion=[dt,q+i*1.77,.055+.82*(arrive+fly),.64+dt*1.64]
   const tear=[.155*sin(dt*5.1+i)+1.21*arrive+.89*fly+.61*open,open*(last?-.1:tilt*4.),open*(last?17.4:1.93),open*1.55]
   for(const card of [main,coupon]){
     card.position.copy(pos);card.quaternion.copy(axis)
     set(card.material,{motion,tear})
     scene.add(card)
   }
 }
}

// Two continuous curled metal tracks with aluminium lips, recessed beads and hairline lamps.
function rails(){
 const pts=[],attrs=[],ids=[]
 for(let side=0;side<2;side++)for(const edge of [-1,1]){
   const start=pts.length/3
   for(let i=0;i<=630;i++){
     const q=i/58-.9
     const {origin,x,y}=track(q,side)
     for(const slot of [-1,1]){
       const p=origin.clone().addScaledVector(y,edge*1.94+slot*.43).addScaledVector(x,-.38)
       pts.push(...p.toArray());attrs.push(slot,q,side)
     }
     if(i>0){
       const j=start+i*2
       ids.push(j-2,j-1,j+1,j-2,j+1,j)
     }
   }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 geo.setAttribute('data',new T.Float32BufferAttribute(attrs,3));geo.setIndex(ids)
 const mat=shader(`
   attribute vec3 data;varying vec3 v;
   void main(){v=data;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}
 `,`
   uniform float q;
   varying vec3 v;
   void main(){
     float x=abs(v.x),d=v.y-q;
     vec3 c=mix(vec3(1.,.34,.09),vec3(.09,.46,1.),v.z);
     float shine=1.37*exp(-x*16.)+.68*exp(-x*5.5)+.18*exp(-x*2.5);
     float bead=.65*exp(-abs(x-.23)*41.)+.38*exp(-abs(x-.17)*25.);
     float flash=.87+.30*cos(12.*v.y+q*6.8);
     vec3 rgb=(c*shine+bead*mix(c,vec3(.9),.64))*flash;
     float glow=1.-smoothstep(.4,4.3,d);
     gl_FragColor=vec4(rgb*glow*(1.-smoothstep(7.49,8.16,q)),1.);
   }
 `,{q:0},{transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide})
 const mesh=new T.Mesh(geo,mat)
 mesh.frustumCulled=false;mesh.renderOrder=1;mat.forceSinglePass=true
 return mesh
}

// Loose leaves rush past in the slipstream. The more orderly inner lanes hug the tracks.
function paperStreams(){
 const rand=seed(5525),geometry=new T.PlaneGeometry(1,1,12,3)
 const cards=atlas.map(()=>[])
 for(let side=0;side<2;side++){
   for(let j=0;j<265;j++){
     const inner=j<82
     const u=inner?j/8.2-.75:rand()*10.4-.6
     const f=track(u,side)
     const r=rand()
     const point=f.origin.clone().addScaledVector(f.x,inner?.1:1.2+rand()*14.4)
     point.addScaledVector(f.y,inner?.11*cos(u*7):17*(rand()-.5))
     const rot=f.rotation.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(
       inner?.2*cos(u*9):2.8*r-.95,
       inner?1.38+.09*sin(u*3.5):.18+rand()*2.1,
       inner?0:rand()*tau
     )))
     const scale=inner?1.1:.45+rand()*1.15
     const matrix=new T.Matrix4().compose(point,rot,new V(scale*3.73,scale*1.55,scale))
     const index=clip(Math.round(u/1.13-.5),0,6)
     cards[index].push({matrix,u,r,inner})
   }
 }
 return cards.map((group,i)=>{
   const g=geometry.clone()
   const params=[]
   const mat=shader(/* glsl */`
     uniform float q;
     attribute vec3 card;
     varying vec2 v; varying float shade;
     void main(){
       float seed=card.y,inner=card.z;
       float a=seed*31.+q*(1.5+seed*2.35);
       vec3 p=position;
       p.z=.22*sin(a+position.x*4.2+position.y);
       float w=mix(a,.12*sin(a),inner);
       p.yz=mat2(cos(w),sin(w),-sin(w),cos(w))*p.yz;
       vec4 wp=instanceMatrix*vec4(p,1.);
       wp.xy+=(1.-inner)*vec2(cos(a),sin(a))*(1.+seed);
       float leave=smoothstep(7.45,8.55,q);
       vec4 eye=viewMatrix*wp;
       eye.x+=sign(eye.x)*leave*(9.+max(0.,-eye.z)*1.5);
       v=uv;
       shade=(.47+.24*abs(sin(w+seed*21.))-.09*inner)
          *(1.-smoothstep(12.,72.,-eye.z))*(1.-smoothstep(7.9,8.48,q));
       gl_Position=projectionMatrix*eye;
     }`,/* glsl */`
     uniform sampler2D ticket;
     varying vec2 v; varying float shade;
     void main(){
       if(shade<.01)discard;
       vec3 ink=texture2D(ticket,gl_FrontFacing?v:vec2(1.-v.x,v.y)).rgb;
       if(!gl_FrontFacing)ink=mix(vec3(.68,.52,.35),ink,.29);
       gl_FragColor=vec4(ink*shade,1.);
     }`,{ticket:atlas[i],q:0},{side:T.DoubleSide})
   const mesh=new T.InstancedMesh(g,mat,group.length)
   group.forEach(({matrix,u,r,inner},index)=>{
     params.push(u,r,inner?1:0)
     mesh.setMatrixAt(index,matrix)
   })
   g.setAttribute('card',new T.InstancedBufferAttribute(new Float32Array(params),3))
   mesh.frustumCulled=false
   return mesh
 })
}
function stardust(){
 const rand=seed(987),pos=[]
 for(let j=0;j<19000;j++)pos.push((rand()-.5)*158,(rand()-.5)*82,12-299*rand())
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 const mat=shader(`
   varying float a;
   void main(){
     vec4 p=viewMatrix*vec4(position,1.);
     float light=fract(abs(position.x*5.65));
     gl_PointSize=clamp((.39+light)*122./max(1.,-p.z),1.,8.);
     gl_Position=projectionMatrix*p;
     a=(.11+.79*light)*smoothstep(2.,17.,-p.z)*(1.-smoothstep(47.,120.,-p.z));
   }`,`
   varying float a;void main(){
     vec2 uv=gl_PointCoord-.5;
     gl_FragColor=vec4(vec3(.78,.83,1.)*a*exp(-dot(uv,uv)*15.),1.);
   }`,{},{transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const m=new T.Points(geo,mat);m.frustumCulled=false
 return m
}
function makeFlight(){
 stops.forEach((stop,i)=>atlas.push(printTicket(stop,i)))
 const leads=atlas.map((map,i)=>hero(i,map)),trails=rails(),papers=paperStreams(),stars=stardust()
 const sky=plane(shader(vs,`
   varying vec2 v;
   uniform float q;
   void main(){
     vec2 p=(v-.5)*vec2(1.77778,1.);
     float end=smoothstep(6.95,8.5,q);
     vec2 source=mix(.17*vec2(cos(q*1.3),sin(q*2.1)),vec2(0.),end);
     float d=distance(p,source);
     vec3 back=vec3(.008,.012,.029)+vec3(.024,.055,.126)*exp(-d*2.9);
     vec3 tint=mix(vec3(1.,.36,.11),vec3(.13,.46,1.),end);
     back+=tint*(.49*exp(-d*9.)+.72*exp(-d*64.))*(1.-end*.72);
     back+=tint*.19*exp(-abs(p.y-source.y)*150.-abs(p.x-source.x)*4.)*(1.-end);
     back+=vec3(.013,.034,.088)*exp(-distance(p,vec2(.57,.35))*2.);
     gl_FragColor=vec4(back,1.);
   }
 `,{q:0},{depthWrite:false,depthTest:false}),-120)
 return q=>{
   const f=frame(q,bank(q))
   cam.position.copy(f.origin)
   cam.quaternion.copy(f.rotation)
   cam.fov=53.4+3.2*sin(q*1.28)+5.6*s(q,7.51,8.55)
   cam.near=.08;cam.far=200;cam.updateProjectionMatrix();cam.updateMatrixWorld()
   set(sky.material,{q});scene.add(sky,stars)
   if(q<8.48){
     for(const card of papers){set(card.material,{q});scene.add(card)}
     set(trails.material,{q});scene.add(trails)
   }
   for(const key of leads)key(q)
   const glide=pow(abs(sin((q-.47)/1.13*PI)),6)
   rt.zoom=.003+.019*glide+.016*s(q,7.6,8)
   rt.ab=.00067;rt.glow=.29;rt.vig=.40;rt.grit=.037
 }
}
let flight
export function tickets(q){
 flight??=makeFlight()
 flight(q)
}
