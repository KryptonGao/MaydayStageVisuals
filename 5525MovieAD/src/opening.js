import {count} from './takeoff'
import {skeleton} from './transmute'
import {whip,background,foldTicket,unbolt,pluck} from './stunts'
import {rt,screen,cam,plate,lerp,s,norm,clip,out,windowed,sin,cos,PI,pow,exp,abs} from './core'
import {words,headline,solid,spacing} from './type'
import {dial,orb,spectrum} from './machine'
import {fly,reveal} from './crossing'
import {hub} from './liveStage'
import {stadium,stageSet,tunnel} from './stadium'
import {beams,atmosphere} from './air'
import {shade} from './look'
import {fireworks,spark} from './sky'
import {strings} from './strings'
import {drum} from './attacks'
import {drones} from './drones'

const red=[1,.091,.017],blue=[.046,.41,1],ivory=[1,.94,.81],amber=[1,.48,.145]
const hit=(t,k=.16)=>t<0?0:exp(-t/k)
const tip=(t,d)=>clip(1+t/d)

function band(t,b){
 let p=norm(t,1.6,5.23),dive=tip(t-5.23,1.34)
 stadium(1.23*t,p,2,.91);beams(.5,.51,t,.82*(1-dive),red,1.38)
 tunnel(t*73,3,.45*(1-dive),amber);shade(.37*(1-dive))
 let arrive=1-out((t-1.91)/1.23)
 fly('五月天',326,-72+123*p,42+25*cos(6*p),{z:-190+240*p-arrive*600,rot:.14-.13*p,ry:.42-.72*p,depth:4.2,bronze:1,mix:.34,edge:red,glint:p*1.83,
   each:i=>({ry:1.1*arrive,x:(i-1)*650*arrive,y:arrive*(i===1?340:-340)}),
   f:dive,i:1,spin:-1,turn:.23})
 // State the premise while the band name is still arriving.
 const cue=windowed(t,2.39,4.43,.32),z=-366+409*out((t-2.4)/.8)+713*s(t,3.98,4.58)
 if(cue>0){
  shade(.59*cue,.224,3.3)
  const face={a:cue,z,track:.098,rot:.012,ry:.27*(1-s(t,2.4,3.18))}
  words('162 场演唱会，汇成一部电影',55,0,-248,{...face,shadow:.93,rgb:[1,.96,.79]})
 }
 atmosphere(t,1,.69*(1-dive),red)
 rt.zoom+=.081*exp(-abs(t-2.38)/(t<2.38?.044:.082))
 rt.flash=.17*exp(-abs(t-2.38)/(t<2.38?.048:.19))
}
function premiere(t){
 let p=norm(t,7,12.86)
 plate('1771-10',1.69-.64*out(p)+.21*p**8,.5,.49,{ev:.83,rot:.34*(1-p)**3-.068*p,flare:.25})
 fireworks(t-8.65,.89);shade(.63)
 rt.zoom=.036*hit(t-10.77)+.042*s(t,11.49,12.39);rt.light=amber;rt.flash=.12*hit(t-10.77)
 if(t>=9.05)anniversaryType(t)
}
function anniversaryType(t){
 // The very same 2 and 5 travel from the anniversary lock-up to the first night's headcount.
 let run=s(t,7.22,8.99),p=norm(t,5,12.86),f=tip(t-12.86,1.25)
 let u=s(t,5,7.7),a=s(t,5,5.88)*(1-s(t,7.29,7.92)),caption=s(t,8.48,9.06)*(1-s(t,10.91,11.43))
 // After the first night, peel the six characters off the type in a
 // travelling wave. Keep the date still until the last clean beat.
 const flick=s(t,10.74,12.54)
 let h=352+36*u-89*run,space=.061,z=-300+341*u-151*run+159*s(t,9.36,11.63)
 let x=-(spacing('25,000',0,space)+spacing('25,000',1,space))*.5*h*(1-run)+32*cos(p*6.)-217*s(f,.17,.65)-183*flick-42*(1-run)
 let y=41+17*sin(6*p)-36*run+47*(1-run)
 let ry=-.33+.55*u-.36*run+.21*s(t,9.1,11.12)-.56*s(f,.25,.87),rot=.096*cos(9*p+.2)
 fly('25,000',h,x,y,{z,rot,ry,depth:4.4,space,glint:p*2.7-.12,edge:run<.48?blue:amber,
   rgb:[.36+.64*run,.77+.21*run,1.-.09*run],mix:.48-.31*run,pic:'2326-03',
   f:0,
   each:i=>{
    let swing=i<2?0:1-s(t,7.24+.152*(i-2),8.24+.25*(i-2))
    const u=s(t,10.73+i*.148,11.875+.119*i)
    const crest=sin(PI*u),step=u*u
    return {a:1-swing,x:750*swing-242*step,y:sin(i*2.4)*620*swing+85*crest+63*step*(2-i),
     ry:-1.8*swing-.34*crest-.94*step,rx:.18*crest,rot:.63*swing+.26*step,z:612*swing+94*crest+step*(661-i*161)}
   }})
 // Carry the anniversary unit alongside the 5, leaving its baseline clear.
 if(a>.001){
  const side=232+32*cos(p*6.)-315*run,step=1-s(t,5.36,5.89)
  for(let i=0;i<2;i++)words('周年'[i],56,side+79*step,78-i*67+16*sin(6*p),{
   a:a*(1-step),z:z+11,rot:.016,rgb:[.86,.94,1.]})
  headline('回到那一天',102,0,-193-132*run,clip((t-5.02)*1.34),{a,z:z+37,angle:.031,spacing:1.15})
  headline('巡回演唱会',39,0,-301-162*run,1,{a:a*s(t,5.37,5.83),angle:.007,spacing:1.34,z})
 }
 words('2023.12.31   台中首夜',44,24,237,{track:.19,z,a:caption,rot,shadow:.9})
 words('人',55,8,-264,{z,a:caption,rot,shadow:.9})
}
function anniversary(t){
 let q=t-5.23,k=s(t,7.31,9.05)
 dial(t,blue,14.8-1.8*q-3.99*k,.3*cos(q*1.5),.13+.31*k,.45-.29*q)
 beams(.48,.55,t,.53,blue,1.7)
 reveal(k,0,.5,.511,.35,amber)
 anniversaryType(t)
 rt.zoom=.045*sin(PI*k)**2+.049*hit(q)
}

function six(t){
 const q=t-12.86,p=norm(q,-1,4.08),unpack=s(t,13.02,14.104),f=tip(t-16.94,1.38)
 const punch=drum(t)
 spectrum(t,p,red,punch,true);shade(.33)
 if(f>0){background(s(f,.22,.71),2);pluck(f,t)}
 tunnel(38*t,3,.42*(1-f),amber)
 const size=481-187*unpack
 let z=-230+220*s(q,-1,.42)+122*unpack
 let x=47-544*unpack,y=52-27*unpack,blur=1-s(f,.0,.24)
 solid('6',size,x-522*s(f,0,.51),y-105*s(f,0,.39),{a:1-s(f,.06,.38),z:z-711*s(f,.04,.45),depth:2.45,alloy:1,edge:red,bronze:1,ry:.42*sin(5*p),rot:-.28*(1-unpack)+.05,glint:unpack*1.2})
 words('台中首站',38,x,249,{z,a:unpack*blur,track:.19})
 words('场',48,x,-198-57*(1-unpack),{z,a:blur*s(q,-.24,.09),shadow:.9})
 let open=s(q,.15,.97)
 if(open>0){
  fly('150,000',237,198+392*(1-unpack),26,{sx:.96,rot:-.052+.083*unpack,ry:-.28+.3*unpack,z:-64+89*unpack,
   a:1-s(f,.035,.194),f:0,depth:2.,glint:1.74*(q-.54)/2.41,edge:red,
   each:i=>{
    const a=1-s(t,13.04+i*.086,lerp(13.98,14.578,i/6))
    return {x:245*a,y:464*sin(i*1.17)*a,z:-1900*a,rx:a*1.61,ry:-a*.78,a:1-a}
   }})
  words('观众人次',44,200,-194,{a:unpack*blur,track:.24,shadow:.9})
 }
 rt.glow=.61+.22*punch
}
function guitar(t){
 let q=t-16.94
 strings(q,drum(t))
 const aperture=s(t,18.25,19.55)
 reveal(aperture,4,.50,.48,-.59,amber)
 rt.zoom+=.061*sin(aperture*PI)**2
}
function panels(t,b){
 const q=t-19.55
 const fan=s(t,18.62,20.58),peel=s(t,21.46,23.49),pull=s(t,22.35,23.51),launch=s(t,25.65,27.05)
 const yaw=-.82*(1-fan)+.34*sin(q*1.5)-2.84*peel*(1-s(t,23.51,24.97))
 const mounted=windowed(t,22.91,24.86,.36)
 const wide=s(t,22.97,23.57)*(1-s(t,23.69,24.55))
 const z=5.72+5.04*fan-3.94*s(t,21.,22.77)+8.54*pull-7.92*s(t,23.59,24.74)+3.7*s(t,25.31,26.78)+21.6*wide
 const tiles=orb(t,{z,x:(2.71-.36*sin(q*2))*fan*(1-peel),red:1-.88*pull,tilt:-.56*(1-fan)+.74*sin(peel*PI),
  roll:.21*cos(1.4*q)+.95*sin(PI*pull),yaw,ink:s(t,23.66,24.72),explode:launch,form:1-peel})
 if(mounted>0){
  // Keep the rolling tiles in the centre of the lens. As the camera pulls
  // out, the full stadium turns into view around this same physical orb.
  stageSet(t,.18,.94*mounted,.92,-10,true)
  const scale=hub[3]/3.45,r=z*scale
  const yaw=mounted*(.36-.81*(t-23.29)),pitch=.235*mounted
  cam.position.set(r*sin(yaw)*cos(pitch),hub[1]+r*sin(pitch),hub[2]+r*cos(yaw)*cos(pitch))
  cam.lookAt(0,hub[1],hub[2]);cam.rotateZ(.31*mounted*sin((t-23.61)*3.3))
  tiles.scale.setScalar(scale)
  tiles.position.applyQuaternion(cam.quaternion).multiplyScalar(scale)
  tiles.position.y+=hub[1];tiles.position.z+=hub[2]
  tiles.quaternion.premultiply(cam.quaternion)
 }
 skeleton(q,(1-s(t,22.19,23.53)))
 spark(.68,.51,t,.9*(1-peel),amber,.78)
 const a=s(t,19.69,20.22)*(1-s(t,21.9,22.61))
 words('台中  ·  球形舞台装置',34,-335,189,{a,track:.15})
 words('片定制曲面屏',42,-335,-164,{a,track:.18})
 atmosphere(t*.46,0,.32*(1-peel),amber)
 const arc=windowed(t,23.23,25.83,.58)
 if(arc>0){
  beams(.5,.53,t,arc*(.43+.28*b),blue,2.2)
  atmosphere(t*.67,0,.36*arc,blue)
 }
 rt.zoom=-.096*sin(PI*pull)+.032*hit(t-23.51)+.063*sin(PI*wide);rt.spin=.056*sin(PI*peel)
 if(launch>0){reveal(launch,2,.52,.5,.29,blue,10);rt.zoom=.07*launch}
}
function swarm(t,b){
 let q=t-27.05,arrival=s(q,-.46,.28),drift=s(q,1.53,2.82)
 // Hold the clink, then throw the whole formation around the turn in half a bar.
 const clock=q+.13+.71*s(q,2.,3.14)-.71*s(q,3.46,5.85)
 drones(clock,b)
 let x=-405+36*cos(1.92*q)-314*(1-arrival),y=18+10*sin(2.4*q)
 let z=-167+138*arrival+57*q,a=arrival*(1-s(q,1.68,2.39))
 if(q<2.47){
  solid('1,500',199,x,y,{z,rot:.093-.055*q,edge:blue,ry:-.43+.22*q,glint:.62*q+.11,
   depth:1.51,space:.065,alloy:1,a:1-s(q,1.72,2.19),each:i=>({ry:1.2*(1-arrival),z:-460*(1-arrival)*i})})
  words('哈尔滨站',37,x,y+174,{a,track:.29,z})
  words('架无人机   /   20 种图案',32,x,y-177,{a,track:.074,z})
 }
 // The three concert dates pass below the five illuminated globes.
 const audience=windowed(t,30.16,32.96,.41)
 if(audience>0){
  const land=s(t,30.16,30.78),depart=s(t,32.2,32.96)
  const push=-790*(1-land)+383*depart
  const y=-267-113*(1-land)-298*depart
  words('哈尔滨  ·  3 场',49,-278,y,{z:push,a:audience,ry:.41*(1-land),track:.105})
  words('90,000',100,104,y,{font:'num',a:audience,z:push,track:.034,rgb:[1,.76,.39]})
  words('人次',47,335,y-15,{a:audience,z:push,track:.1})
 }
 rt.spin=-.046*sin(PI*s(q,2.27,3.82))
}
function wall(t,b){
 let p=norm(t,33.39,38.61),k=s(p,.01,.4),f=tip(t-38.61,1.52)
 // Skim the pixels on the right wall, then open across the stage length.
 const race=s(t,33.57,37.81),sweep=s(t,35.04,36.77)
 stageSet(t,.29+.48*race,.68,.96)
 cam.position.set(66-57*race,10.5+3.6*sin(PI*race),-59+15.*race+20.*sweep)
 cam.fov=48+13*(1-sweep)
 cam.lookAt(40.-46.*s(t,33.54,36.93),11.4,-62.)
 cam.rotateZ(-.28+.39*race+.24*f)
 cam.updateProjectionMatrix()
 shade(.78,.5,.97)
 rt.glow=.66
 const relay=s(t,35.07,35.85)
 const x=245*(1-k)-64*p,y=25*sin(p*7),z=-401+517*k-1300*f*f
 if(t<35.85){
  let a=s(t,33.75,34.3)*(1-relay)
  for(let j=0;j<2;j++){
   const dir=j?1:-1,shift=dir*(255+529*relay)
   const section=z-1054*relay
   solid(j?'8':'3',202,shift-47,y+368*relay,{z:section,a,ry:-dir*.28+.67*relay,edge:red,alloy:1,rx:1.5*relay})
   words(j?'场':'周',55,shift+97,y-51+368*relay,{a,z:section})
  }
 }
 if(t>=35.05){
 fly('125',313,x-59,y,{z,ry:-.78+.89*k,rot:-.22+.29*k,glint:1.82*p,depth:2.,i:1,f:0,a:relay,
   each:i=>({rx:(1-relay)*-1.45,z:(i-1)*424*(1-relay),y:-384*(1-relay)})})
 const a=s(relay,.74,1)*(1-s(f,0,.32))
 words('米',83,x+258,-99,{z,a})
 words('主舞台大屏全长',42,x,-235,{z,a,track:.21})
 }
 words('2025  台北大巨蛋',38,x*.44,243,{z,a:s(t,33.82,34.3)*(1-s(f,.05,.41)),track:.18})
}
function nest(t,b){
 let p=norm(t,37.27,42.96),u=t-38.61,k=s(u,1.55,2.59),f=tip(t-42.96,1.28)
 plate('1863-09',2.48-1.37*out(p)+.12*f**2,.49,.5,{rot:1.25*(1-p)**2-.07*f,flare:.18,cold:1,ev:.88,fx:.51,fy:.59})
 shade(.79,.48,1.01)
 words('北京鸟巢  ·  演出场次',39,0,220,{track:.22,a:1-s(f,0,.26),shadow:.86})
 for(let i=0;i<3&&k<1;i++){
  let r=u-.41*i,bend=1-s(r,-.82,.09),rise=s(r,-1.,-.35)*(1-k),x=(i-1)*(365-300*k),z=94+67*u-1341*bend-683*k
  solid(['10','13','12'][i],193,x,5+318*bend*sin(i*4),{a:rise,z,edge:blue,rot:-.12+.09*u,ry:.16*(i-1)+.86*bend,alloy:1,depth:1.3,space:.075})
  const date=[2024,2025,2026][i]+' 年'
  words(date,35,x,-151,{a:rise,track:.08,z,shadow:.91})
 }
 if(k>0){
   fly('35',318,0,-2,{a:k,z:-1351*(1-k)+105*k,depth:4.7,glint:3*p-1.5,f:0,i:0,
    each:i=>({x:(i-.5)*774*(1-k),ry:(i-.5)*3.17*(1-k)})})
   words('场演唱会',43,0,-239,{a:k*(1-s(f,.06,.31)),track:.18,shadow:.9})
 }
 rt.zoom=Math.max(rt.zoom,.025*(1-s(u,0,.24)))
}
export const opening=[
 [2.38,1,count],[5.23,1.34,band],[9.05,1.74,anniversary],[12.86,.72,premiere,whip(1,.15,.14)],
 [16.94,1.38,six],[19.55,1.3,guitar],[27.05,1.4,panels],
 [34.28,.71,swarm,whip(.29,1,-.29)],[38.61,1.13,wall,unbolt],[42.96,.83,nest,foldTicket]
]
