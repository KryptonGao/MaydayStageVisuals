import {melt,seatAt,rackStop} from './transmute'
import paths from './shapes.json'
import {background,whip} from './stunts'
import {T,pics,screen,scene,cam,rt,plate,s,clip,sin,cos,lerp,norm,out,windowed,exp,pow,abs,PI} from './core'
import {words,solid,spacing} from './type'
import {atmosphere,beams,footlights} from './air'
import {stadium,tunnel} from './stadium'
import {distance} from './odometer'
import {shade} from './look'
import {dial,spectrum} from './machine'
import {tickets} from './tickets'
import {amps,ampStart} from './amps'
import {fly,reveal} from './crossing'
const calendar=[['2023.12.31', '台中'], ['2024.03.23', '高雄'], ['2024.05.18', '北京'], ['2024.08.04', '太原'], ['2024.11.20', '上海'], ['2025.01.12', '新加坡'], ['2025.03.29', '拉斯维加斯'], ['2025.06.27', '台北'], ['2025.09.23', '长沙'], ['2025.12.27', '台中'], ['2026.03.29', '香港'], ['2026.05.18', '北京'], ['2026.07.13', '台北']]
const sky=[.21,.58,1],fire=[1,.135,.048],silver=[.86,.94,1],honey=[1,.69,.29]
const hit=(t,k=.18)=>t>=0?exp(-t/k):0
function rail(t){
  const q=t-42.96
  tickets(Math.max(-.52,q))
  reveal(s(q,7.65,8.65),3,.5,.5,-.08,sky,30)
}

// Nine hundred and twenty-five ticks ride on the inside of a watch spring.
// A moving notch of warm light chases the camera through the dial.
let coil
function days(t,travel,arrive){
 if(!coil){
  const g=new T.InstancedBufferGeometry(),box=new T.BoxGeometry(1,1,1)
  g.index=box.index;g.attributes=box.attributes;g.instanceCount=925
  coil=new T.Mesh(g,new T.ShaderMaterial({
   uniforms:{info:{value:null}},
   vertexShader:`
    uniform vec4 info;varying vec4 light;varying vec3 loc;
    void main(){
      float i=float(gl_InstanceID),k=i/924.;
      float a=k*96.-info.y*6.75+info.x*.77;
      vec2 n=vec2(cos(a),sin(a)),r=vec2(-n.y,n.x);
      float major=step(5.,mod(i,6.));
      float depth=info.y*1540.-i*24.;
      vec3 p=vec3(n*(540.+125.*sin(i*.011)+position.y*(36.+major*86.))+r*position.x*18.,depth+position.z*19.);
      p.xy+=vec2(177.*sin(depth*.00082+info.x*3.),133.*cos(depth*.00047+info.x*3.));
      loc=position;
      light=vec4(major,i,smoothstep(-6400.,-1280.,depth)*(1.-smoothstep(460.,1150.,depth)),abs((i-info.y*64.16666)-29.));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,fragmentShader:`
    varying vec4 light;varying vec3 loc;uniform vec4 info;
    void main(){
     float pulse=exp(-light.w*.052);
     vec3 color=mix(vec3(.13,.43,1.),vec3(1.,.52,.16),pulse);
     color+=vec3(.68,.88,1.)*(1.-smoothstep(.12,.29,abs(loc.y)))*light.x;
     color*=.31+loc.z*.63+.3*light.x+.45*pulse;
     gl_FragColor=vec4(color*light.z*info.z,1.);
    }`,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  coil.frustumCulled=false;coil.renderOrder=-15
 }
 coil.material.uniforms.info.value=[t,travel,.93*arrive,0]
 screen.add(coil)
}

function dates(t,b){
 let q=t-51.62,p=norm(q,-.95,10.43),arrive=s(q,-1,.62),f=norm(t,59.45,62.05)
 let rate=(t-51.68)/.383+.42
 let hold=s(t,54.88,57.36)
 dial(t*.94,sky,16.2-7.6*hold-5.71*f,1.05*cos(q*1.3)*(1-hold),.23*cos(8*p),.58*sin(7*p),.63)
 tunnel(27*t+42*s(q,1,5)+95*f,5+b*7,.63)
 days(q,(q+.56)*2.17+2.*hold,arrive*(1-.44*hold))
 // Transparent captions need far-to-near order. Let the next stop
 // emerge from the dial before bringing it into the foreground.
 for(let i=calendar.length-1;i>=0;i--){
   let [txt,city]=calendar[i]
   let u=rate-i,z=(u-.45)*882
   if(z>1160||z< -4450)continue
   // Cross the middle plane on each individual tap in the score.
   let a=i*2.4-.8*q+.34*cos(q*1.8),r=1+.64*s(u,.03,1.59)
   let x=345*cos(a)*r,y=177*sin(a)*r
   let alpha=s(z,1160,696)*s(z,-4450,-420)
   const rot=.21*sin(a*2.),ry=.32*cos(a)
   words(txt,105,x,y,{font:'num',z,rot,ry,a:alpha,rgb:i%3?silver:honey,track:.04,shadow:.86})
   words(city,44,x+92*sin(rot),y-92*cos(rot),{z,rot,ry,a:alpha,track:.17,shadow:.91,rgb:[.72,.87,1]})
 }
 if(t>55.74){
   let z=-4176*(1-hold)-185+236*s(t,56.4,59.78),a=hold*(1-s(f,0,.24))
   const snap=s(t,57.36,58.58),bank=s(t,58.58,59.45)
   let x=125*sin(q*1.18)*(1-.76*hold)-112*sin(PI*snap)+124*sin(PI*bank),y=26*cos(q*1.71)
   z+=123*sin(PI*snap)-227*sin(PI*bank)
   const beat=hit(t-58.58)+hit(t-59.45)
   rt.zoom=.032*beat;rt.flash=.103*beat;rt.light=sky
   fly('925',371,x,y,{z,ry:.79-.88*hold+.16*sin(q*1.72)-.28*sin(PI*snap)+.42*sin(PI*bank),rot:-.59*(1-hold)+.091*sin(q*1.7),
    edge:sky,depth:6.3,glint:s(t,56.2,59.68)*1.66,mix:.18,f,i:0,spin:-1,turn:1.68,
    each:i=>{
     const k=1-s(t,54.05+i*.27,56.42+.26*i)
     return {a:s(t-.21*i,55.74,56.23),y:k*704*sin(i*4),z:-k*i*1486,rx:k*1.8,x:1030*k*(i-1)}
    }})
   words('从台中到台北',40,x,y+265,{a:a*s(t,56.11,56.7),track:.24,z})
   words('天',53,x,y-265,{a:a*s(t,56.11,56.7),z})
 }
}

// The wheels advance through cumulative tour milestones. Full revolutions
// let the low digits roll while the hundreds drum rises from under the rack.
const stops=[
 {at:77.71,city:'上海',date:'2024.11.13',code:'50',phase:[0,5,0]},
 {at:79.45,city:'北京',date:'2025.08.09',code:'100',phase:[1,10,10]},
 {at:81.19,city:'台北',date:'2026.07.13',code:'162',phase:[1,16,12]}
]
function counter(t,b){
 const p=norm(t,74.7,83.36),shatter=s(t,82.05,83.36)
 spectrum(t,clip(p*1.18),fire)
 const arrive=1-s(t,74.91,76.87)
 cam.rotateZ(1.08*arrive-.86*shatter)
 cam.position.y+=31*arrive+21*shatter
 cam.rotateX(-.47*arrive)
 if(shatter>0)background(shatter,3)
 beams(.5,.55,t,1.05+b,fire,1.4);tunnel(59*t,6,.66,fire)
 shade(.38)
 const start=s(t,75.12,77.71),second=s(t,78.53,79.45),last=s(t,80.37,81.19)
 const kick=sin(PI*second),recoil=sin(PI*last)
 const lock=stops.reduce((a,d)=>a+hit(t-d.at,.11),0)
 const angle=lerp(.29+.64*(1-start)-.53*second,rackStop.yaw,last)+.46*kick-.58*recoil
 const roll=lerp(-.14-.74*arrive+.265*second,rackStop.roll,last)+.12*kick
 const size=rackStop.height,x=648*(1-start)-78*start+161*second-83*last
 const y=rackStop.y-119*(1-start)-93*kick+81*recoil,z=rackStop.z-315*(1-start)+201*kick+134*recoil+42*lock
 const fade=1-s(t,81.75,82.34)
 for(let j=0;j<3&&fade>0;j++){
  const place=(k)=>spacing(stops[k].code,k?j:j-1,rackStop.gap)
  const col=size*lerp(lerp(j?place(0):-1.19,place(1),second),place(2),last)
  let phase=[-3,-6,-13][j]
  for(let k=0;k<3;k++){
   const stop=stops[k],span=k===0?2.76:.91
   const f=s(t,stop.at-span+.101*j,stop.at)
   phase=lerp(phase,stop.phase[j],f)
  }
  const hundreds=j?1:second
  if(hundreds<.002)continue
  const speed=1-start+kick+(j?recoil:0)
  for(let digit=Math.floor(phase)-2;digit<=Math.floor(phase)+3;digit++){
   const a=(phase-digit)*PI/5
   const front=cos(a)
   if(front<=.05)continue
   const alpha=fade*hundreds*lerp(1,speed,s(abs(a),.05,.58))*(.31+.69*front**2)
   if(alpha<.003)continue
   const dy=724*sin(a)-670*(1-hundreds),dz=724*(front-1)
   const dx=col*cos(angle)+dz*sin(angle)
   const glyph=String((digit+20)%10)
   const height=size*lerp(1,paths[glyph].h/paths['1'].h,last)
   solid(glyph,height,x+dx*cos(roll)-dy*sin(roll),y+dx*sin(roll)+dy*cos(roll),{
    z:z-col*sin(angle)+dz*cos(angle),rx:-a,ry:angle,rot:roll,edge:fire,depth:1.57,alloy:1,bronze:1,mix:.32,
    glint:((t-77.48)/1.74%1)*1.86-.16,a:alpha,rgb:[.33+.67*front,.18+.805*front,.094+.84*front]})
  }
 }
 for(let i=0;i<3;i++){
  const stop=stops[i],u=t-stop.at,a=windowed(u,-.26,i<2?1.14:1.19,.28)
  if(a<=0)continue
  const drift=234*(1-s(u,-.26,.14))-172*s(u,.81,1.19)
  const oy=290,opts={a,z:z-12,rot:roll,track:.107,shadow:.91}
  words(stop.city+'   ·   '+stop.date,48,x+drift-oy*sin(roll),y+oy*cos(roll),opts)
  words(i<2?'巡演累计场次':'场演唱会',55,x-drift+oy*sin(roll),y-oy*cos(roll),{...opts,track:.22})
 }
 melt(t,b);rt.flash=.15*lock;rt.light=honey
 rt.zoom=Math.max(rt.zoom,.032*lock+.055*(kick+recoil))
}
function audience(t,b,preview){
 const p=.49*s(t,81.54,83.46)+.066*s(t,83.3,84.78)+.44*s(t,84.57,88.42)
 const retreat=s(t,87.28,89.43)
 stadium(t,p,1,0,.86)
 cam.rotateZ(.76*(1-s(t,82.73,84.93))+.43*retreat)
 cam.fov+=37.*retreat
 cam.updateProjectionMatrix()
 shade(.38+.31*s(t,83.99,85.4))
 footlights(t,.73*(1-retreat),sky)
 rt.flash=.16*exp(-abs(t-83.36)/(t<83.36?.047:.14))+.084*hit(t-85.53)
 rt.light=sky
 melt(t,b,false,preview)
 if(preview)return
 if(t>87.41)background(s(t,87.63,seatAt),3)
 let a=windowed(t,85.02,87.59,.404),spin=-.09+.147*s(t,84.92,87.14)
 words('累计观众',39,0,226,{a,rot:spin,track:.24})
 words('人次',54,0,-213,{a,rot:spin,track:.24})
}

export const tour=[
 [51.62,1.01,rail],[62.05,2.6,dates],[75.97,.964,distance,whip(-.21,-1,.68,1.18)],
 [83.36,1.32,counter],[ampStart,2.46,audience],[103.79,0,(t,b)=>{
   amps(t-ampStart,b)
   if(t<ampStart){
    const a=1-s(t,88.26,ampStart)
    cam.fov+=25*a;cam.rotateZ(.46*a);cam.updateProjectionMatrix()
   }
   melt(t,b,true)
 }]
]
