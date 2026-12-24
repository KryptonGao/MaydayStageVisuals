import {whip,background} from './stunts'
import {coda} from './coda'
import {cam,rt,plate,clip,norm,out,windowed,s,exp,pow,sin,cos,PI,abs,lerp} from './core'
import {words,headline,title,solid} from './type'
import {stageLetters} from './stageLetters'
import {spark,fireworks} from './sky'
import {stadium,tunnel} from './stadium'
import {atmosphere,beams,footlights} from './air'
import {shade} from './look'
import {chorus,spectrum} from './machine'
import {cinema} from './marquee'
import {reveal} from './crossing'
import {ribbons} from './ribbons'

const cool=[.15,.49,1],soft=[.5,.78,1],red=[1,.13,.052],gold=[1,.67,.31]
const hit=(t,span=.17)=>t<0?0:exp(-t/span)

function finalNight(t,b){
 const q=t-103.79,p=q/18.81
 const wave=s(q,.18,3.54),spiral=s(t,114.75,119.28)
 const pull=s(t,105.69,107.89),scatter=s(t,119.18,120.55)
 // The audio spectrum momentarily takes over every seat, hiding the swap
 // from the concert total to the contours of the song title.
 const vocal=s(t,109.88,111.04)*(1-s(t,115.21,117.26))
 const morph=s(t,111.24,115.15)
 const d=-287+341*s(t,106.51,109.76)-182*s(t,112.44,115.51)+266*s(t,116.49,120.94)
 chorus(q*1.21,p,wave*1.24,spiral,0,pull*(1-scatter),d,24+93*(1-pull),morph,vocal)
 spark(.5+.047*sin(q*.36),.5-.093*sin(q*.204),t,(1.-s(q,1.98,3.4))*.86+spiral*.43,soft,.37+wave*.48+spiral*.85)
 if(t<107.42){
  const u=norm(t,103.79,107.42),a=windowed(t,103.89,107.42,.51)
  const arc=1.-s(u,.24,.81),z=-794+879*out(u)+794*u**8
  const x=260*sin(u*PI*1.36)*(1-u),y=59+82*sin(u*PI*1.35)
  shade(a*(.56+.19*arc))
  words('2026.07.13',123,x,y,{font:'num',a,track:.043,z,ry:.66*arc,rot:-.083*arc})
  words('台北大巨蛋  ·  收官之夜',40,x,y-122,{track:.13,z,a:a*s(q,.49,1.14),ry:.66*arc,rot:-.083*arc})
 }
 if(t>107.3){
  tunnel(9.6*t,1.2,.42*pull*(1-scatter)*(1-.77*vocal),soft)
  const a=windowed(t,107.43,110.36,.48)
  if(a>0)words('人同声合唱',52,0,-299,{a,z:d,track:.24})
  const turn=s(t,110.12,117.26)
  spark(.71-.48*turn,.5-.22*sin(PI*turn),t,turn*(.41+.49*sin(PI*turn))*(1-scatter),soft,1.4)
 }
 rt.fade=s(q,0,.29)
 if(t>119.48){
  background(s(t,119.48,120.33),-6)
  shade(.14*s(t,119.48,119.79)*(1-s(t,119.79,120.27)))
 }
 rt.spin=.029*sin(PI*vocal)-.05*scatter*(1-s(t,119.76,120.27))
 rt.drift=.012*sin(PI*vocal)
 rt.zoom=.045*hit(t-117.26)+.036*hit(t-111.2)
}

function shout(t,b){
 const p=norm(t,124.36,132.29),dive=s(t,129.88,132.29)
 const strike=s(t,128.41,129.12),ring=hit(t-129.12),tilt=.73*(1-p)-.23
 const z=-573+965*p+741*p**14
 const clock=rt.t
 stadium(t*.8,p,3,0,.91*(1.-.79*s(clock,122.64,123.41)+.24*s(clock,124.84,125.87)))
 shade(.36*s(clock,125.03,125.73))
 // Backlight the grains in place, then throw the cast metal forward.
 // Its leading edge passes the lens on the same pan as the next syllable.
 const open=s(t,129.88,131.63)
 const pose={z:z+105*ring,rx:.095*sin(t*.86),ry:tilt-.105*strike+.91*open,rot:.045+.032*sin(t*.45)-.39*open}
 if(strike<1&&clock>122.48)stageLetters(clock,pose,1-strike)
 if(strike>0){
  solid('倔强',451,52*sin(dive*PI),0,{...pose,a:strike,alloy:1,steel:1,edge:soft,depth:1.1+.62*strike+1.78*open,space:.068,
    glint:.96*(t-128.96),
    each:i=>({z:open*(i?628:-1006),y:(i?1:-1)*234*open,ry:-.82*open,rx:.3*open})})
  beams(.52,.64,t,.68*strike+.76*ring,soft,1.51)
  atmosphere(.77*t,2,.54*strike,soft)
 }
 cam.rotateZ(-1.6*dive)
 cam.fov+=17*dive;cam.updateProjectionMatrix()
 rt.glow=.92+.24*b-(.6+.14*b)*strike;rt.zoom=.039*windowed(clock,121.34,122.66,.46)+.057*hit(t-126)+.046*ring+.071*p**9
 rt.light=soft;rt.flash=.24*exp(-abs(t-126)/(t<126?.049:.21))+.14*ring
}
function wordsInAir(t,b){
 // Race parallel to a curved wall, then back far enough to read the single line.
 const tick=(t-132.29)/.545
 const forward=clip(tick/5)*5
 const locked=s(t,135.02,135.93)
 const pull=1-locked
 const track=(forward-.079*sin(2.*PI*forward))*pull+2.5*locked
 const flip=s(t,137.36,138.56)
 const z=468-2342*locked-642*flip
 const curvature=.322*pull
 const roll=.143*cos(tick*1.16)*pull+.069-.56*flip
 const bounce=pow(.5+.5*cos(2*PI*tick),5)
 spectrum(t,.92-.71*locked,red,b)
 cam.rotateZ(roll+.52*flip)
 shade(.44)
 const height=498
 for(let j=0;j<6;j++){
  const d=j-track,angle=d*curvature
  const dist=curvature>.0001?sin(angle)*579/curvature:d*579
  let cx=dist*cos(roll),cy=dist*sin(roll)
  let cz=z-(curvature>.0001?(1-cos(angle))*579/curvature:0)
  const focus=exp(-d*d*4)
  const y=cy+38*focus*bounce*pull+163*locked+1130*flip
  const glyph='这次换你来唱'[j]
  const dim=1.-(1-focus)*.46*pull
  solid(glyph,height,cx,y,{z:cz,depth:1.83,alloy:1,edge:red,mix:.21,bronze:1,rgb:[dim,dim*.925,dim*.84],
   glint:((t-132.29)*.6)%1.48,rot:roll,ry:angle,rx:-.14*pull+1.25*flip})
  // Two tiers on the curved wall, under the raised main type.
  if(pull>.016)for(let sign of [-1,1]){
   words(glyph,437,cx-sign*570*sin(roll),y+sign*570*cos(roll),{z:cz-187,
    ry:angle,rot:roll,rx:-.37*sign,metal:.85,hot:.68,glint:.37*(t-132.29),rgb:[.68,.137,.035],a:.69*pull})
  }
 }
 let a=s(t,135.73,136.48)*(1-flip)
 headline('再大声一点',100,0,-123+426*flip,a,{angle:.067,a,z:-520+523*locked,spacing:1.22,rgb:[1,.77,.31]})
 beams(.5,.26,t,.67+.31*b,red,2.23)
 rt.shift=.033*(1-bounce)*pull;rt.spin=.057*sin(PI*locked)
 rt.zoom=-.12*sin(PI*locked);rt.glow=.43+.32*b
}
function stream(t,b){
 const u=t-157.03
 ribbons(u,b)
 rt.flash*=(1.-s(u,8.83,9.2))*exp(Math.min(0,u)/.056)
 reveal(s(u,8.47,9.2),5,.5,.5,-.24,gold,9)
}
function arena(t,b){
 let p=norm(t,165.5,169.38),f=s(t,168.,169.38)
 stadium(t,p,0,1,.97);beams(.48,.54,t,.52+.45*b,gold,1.02)
 fireworks(t-166.37,.80*(1-f));atmosphere(t*.72,2,.61*(1-f),gold)
 cam.rotateZ(-1.36*f);cam.position.y+=f*53.;cam.rotateX(-.62*f)
 rt.flash=.205*exp(-abs(t-166.23)/(t<166.23?.052:.27));rt.light=gold;rt.zoom=.08*p**9
}
function name(t){
 const p=norm(t,176.97,183.40),u=Math.max(t-176.97,0)
 plate('red',1.026+.48*exp(-u*2.53)+.037*p,.5,.5,{ev:.77,sat:1.22,flare:.38,fx:.49,fy:.84,edge:.29})
 beams(.49,.84,t,.48+.43*(1-p),[1,.31,.12],1.23)
 footlights(t,.28,red);atmosphere(1.25*u-.052*u*u+13.4,1,.63+.56*exp(-u),red)
 if(t>=176.97)title(u)
 rt.ab=.001+.013*exp(-u*3)
 rt.zoom=.17*exp(-u*3.27);rt.glow=.37+.47*exp(-u*2);rt.vig=.41
 rt.flash=1.19*exp(-abs(t-176.97)/(t<176.97?.061:.24))+.19*hit(u-.78,.26);rt.light=[1,.51+.49*exp(-u*18),.35+.65*exp(-u*18)]
 rt.fade=1-s(p,.81,.989)
}
// The final chorus keeps its recorded tempo and all its original cues.
// Only the preceding sustained note and room decay were shortened.
const pickup=3.4
const lastChorus=[
 [132.29,.92,shout,whip(-1,.19,-.45)],
 [138.61,1.18,wordsInAir,whip(-.28,-1,.28)],
 [157.03,2.76,cinema],[166.23,.73,stream],[169.38,1.38,arena,whip(1,.31,-.53,.9)],
 [176.97,0,coda],[183.40,0,name]
]
export const finale=[
 [120.48,1.,finalNight],
 ...lastChorus.map(([end,lead,shot,transition])=>[end-pickup,lead,(t,b,preview)=>shot(t+pickup,b,preview),transition])
]
