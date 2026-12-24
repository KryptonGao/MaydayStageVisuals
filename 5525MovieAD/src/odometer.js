import {T,pics,scene,cam,rt,s,clip,sin,cos,shader,set} from './core'
import {words,solid} from './type'
import {createEarth} from './earth'
import {trace} from './stunts'
import {shade} from './look'

// Hangzhou is a stop total, Taichung a running tour total, Kuala Lumpur a single night.
// See 制作资料/巡演数字.md for the three closing reports.
const stops=[
 {time:0,lon:120.15,lat:30.27,city:'杭州 · 5 场合计',count:'25',unit:'万人次'},
 {time:1.74,lon:120.67,lat:24.14,city:'台中返场 · 巡演累计',count:'626',unit:'万人次'},
 {time:3.48,lon:101.69,lat:3.14,city:'吉隆坡 · 单场',count:'55,000',unit:'人'}
]
const amber=[1,.49,.13],ice=[.29,.69,1]
let earth
function marker(stop,pin,q){
 const u=q-stop.time
 const sign=stop===stops[1]?-1:1
 const rise=1-s(u,-.13,.29),leave=s(u,1.29,1.65),a=s(u,-.13,.05)*(1-s(u,1.44,1.63))
 if(a<.001)return
 const x=clip(pin.x*800,-405,405)+sign*(rise*363-leave*852)
 const y=92+clip(pin.y*450+320,-125,125)*.46-rise*311+leave*97
 const z=-145+u*162-rise*720+leave*455,ry=sign*(.33-.28*u+.91*rise-.78*leave)
 const rot=sign*(.102-.11*u-.42*rise+.51*leave),h=235
 const dx=stop.count.length===2?241:stop.count.length===3?307:414
 const edge=sign>0?amber:ice
 const left=stop.unit.length===1?46:91
 solid(stop.count,h,x-left*cos(rot),y-left*sin(rot),{z,ry,rot,edge,a,depth:2.3,alloy:1,glint:u*.93,
   each:i=>({y:-rise*i*112,rx:rise*i*.81,z:-rise*i*211})})
 const opts={a,z,rot,ry,shadow:.94}
 const px=dx-left,tx=x+px*cos(rot)*cos(ry)+85*sin(rot),ty=y+px*sin(rot)*cos(ry)-85*cos(rot)
 const unit={...opts,z:z-dx*sin(ry)}
 // Track the projected baseline as the globe and its city lights pass
 // underneath. Keep the horizon and the destination marker visible.
 const lens=1200/(1200-unit.z)
 shade(.72*a,.5+ty*lens/900,3.25/lens,.5+tx*lens/1600,1.97/lens)
 words(stop.unit,56,tx,ty,unit)
 words(stop.city,58,x-197*sin(rot),y+197*cos(rot),{...opts,track:.09,metal:.47,hot:.49,glint:u})
}

export function distance(t,b){
 const q=t-62.05
 earth??=createEarth(pics)
 const stop=q<-.15||q>5.11?null:stops[q<1.61?0:q<3.35?1:2]
 const pin=earth(scene,cam,q,b,stop)
 if(stop)marker(stop,pin,q)
 const pitch=.39*s(t,71.44,73.19)+.61*s(t,73.23,75.97)
 if(q>4.61){
  const lift=s(t,66.88,69.01),push=s(t,68.65,71.89),a=s(t,68.53,68.93)*(1-s(t,71.38,71.77))
  const x=410-271*lift-249*push,y=81*sin(1.21*q)*(1-.57*push)
  const z=-587+469*lift+177*push
  const h=232+69*push
  const tilt=.41-.68*lift+.44*push+pitch*1.37
  if(t<71.88)solid('100,400',h,x,y,{z,ry:tilt,rot:-.18+.26*lift-.16*push,alloy:1,a:1-s(t,71.44,71.88),glint:q*.39-2.37,space:.057,
   rgb:[1,.917,.75],edge:amber,depth:1.55,
   each:i=>{
    const settle=s(t,66.70+i*.086,68.03+i*.156),o=1-settle,ph=-2.4+q*1.28-i*.48
    return {x:o*(185*(i-3)+1070*cos(ph)),y:o*(290+736*sin(ph)),z:-o*(610+873*sin(i*1.17+q)),ry:-1.25*o,rot:.34*o,rx:o*.71,a:1-o**3}
   }})
  if(t>71.36)orbit(t-71.44,x,y,z,tilt,h)
  words('全程走过',44,x,y+h*.78,{track:.34,a,z,ry:tilt,shadow:.94});words('公里',47,x,y-h*.84,{a,z,track:.36,shadow:.94})
 }
 rt.zoom=.046*(1-s(q,0,1.12))+.054*pitch;rt.spin=-.07*pitch
}

// Scatter the exact contours into streams on inclined orbits. The earth's
// depth buffer hides the far side even while the lens spirals into the ring.
let sparks
function orbit(t,x,y,z,tilt,h){
 if(!sparks){
  const g=new T.InstancedBufferGeometry()
  const quad=new T.PlaneGeometry(1,1)
  g.setAttribute('position',quad.attributes.position)
  g.setIndex(quad.index)
  g.instanceCount=19100
  g.setAttribute('digit',trace('100,400',g.instanceCount,300,.057,'x'))
  const mat=shader(`
   attribute vec3 digit;
   uniform vec4 pose;
   uniform vec2 motion;
   varying vec3 color;
   varying vec2 localUV;
   vec2 turn(vec2 p,float a) {
     return mat2(cos(a),sin(a),-sin(a),cos(a))*p;
   }
   void main(){
     float t=motion.x;
     float k=digit.z+.5;
     float u=float(gl_InstanceID)/19100.;
     float band=floor(k*5.);
     float rnd=fract(k*527.);
     float release=smoothstep(.04,.53,t-.1*u+.1*k);
     float fly=smoothstep(.09,1.65,t-.31*u+.33*k);
     float ignite=smoothstep(-.08,.24,t);
     vec3 pixels=vec3(digit.xy*motion.y/300.,0.);
     pixels.xz=turn(pixels.xz,-pose.w);
     pixels.xy=turn(pixels.xy,-.08);
     pixels+=pose.xyz;
     float initial=1200.-pixels.z;
     vec3 start=.001*vec3(pixels.xy*vec2(1./800.,1./450.)*1200./vec2(projectionMatrix[0][0],projectionMatrix[1][1]),-initial);
     // Sweep in the same direction as the dive. The five glowing lanes
     // become almost straight as the camera rushes past their inner edge.
     float phase=6.283185*u+1.44*t+.14*t*band+digit.y*.002+position.x*fly*(.007+.073*rnd*rnd);
     float r=1.16+.088*band+.041*fract(k*5.)+.000116*digit.y;
     vec3 end=vec3(r*cos(phase),.033*(rnd-.5),r*sin(phase));
     end.xy=turn(end.xy,.38+.034*band);
     end.yz=turn(end.yz,1.00-.76*smoothstep(1.74,3.28,t));
     vec3 p=mix(start,(modelViewMatrix*vec4(end,1.)).xyz,fly);
     p.y+=release*(1.-fly)*(.45*sin(9.*u-3.*t)+digit.y*.005+digit.z*.21);
     p.xy+=position.xy*(.0039+.0041*rnd*rnd)*max(.26,-p.z*.65);
     gl_Position=projectionMatrix*vec4(p,1.);
     localUV=position.xy;
     color=mix(vec3(1.,.39,.09),vec3(1.,.83,.48),rnd*rnd);
     if(band==3.)color=vec3(.42,.73,1.);
     color*=ignite*(1.-smoothstep(3.5,4.26,t))*(1.33+.41*fly)*(.48+.89*rnd);
   }
  `,`
    varying vec3 color;varying vec2 localUV;
    void main(){gl_FragColor=vec4(color*(1.-smoothstep(.14,.53,length(localUV))),1.);}
  `,{pose:null,motion:null},{transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
  sparks=new T.Mesh(g,mat);sparks.frustumCulled=false
 }
 set(sparks.material,{pose:[x,y,z,tilt],motion:[t,h]})
 scene.add(sparks)
}
