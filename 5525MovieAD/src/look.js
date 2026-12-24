import {screen,plane,set,shader,fs,vs,resets} from './core'
// The wide exposure adjustment and local caption shadows can overlap.
// Reuse their planes separately for each camera pass.
const filters=[]
let index=0
resets.push(()=>index=0)
export function shade(strength,centre=.5,falloff=1.38,x=.5,horizontal=.72){
 if(strength<=.001)return
 const filter=filters[index++]??=plane(shader(vs,fs+`
  uniform float amount;uniform vec4 focus;
  void main(){float a=1.-smoothstep(.04,.53,length((v-focus.xy)*focus.zw));
  gl_FragColor=vec4(.004,.01,.018,a*amount);}`,{amount:0,focus:null},{depthWrite:false,depthTest:false,transparent:true}),-1)
 set(filter.material,{amount:strength,focus:[x,centre,horizontal,falloff]});screen.add(filter)
}
