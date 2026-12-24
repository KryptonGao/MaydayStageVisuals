import {s,exp,lerp} from './core'
import envelope from './pulse.json'

// The live cone and the particles at the instant they leave it must use
// the same level, even when the playhead skips over the actual contact.
export function beatAt(t){
 const v=t*50,i=Math.floor(v)
 return lerp(envelope[i]||0,envelope[i+1]||0,v%1)/255
}

// Peaks in the final mix, including the fill before 14.578 and the change
// of tempo between the two live takes. Time is always the audio playhead.
export const attacks=[
 [12.672,1],[12.86,.60],[13.153,.56],[13.630,.75],
 [14.104,.82],[14.352,.91],[14.578,1],[15.058,.58],
 [15.534,.75],[15.784,.58],[16.015,.82],[16.503,.49],
 [16.720,1],[16.950,1],[17.306,.94],[17.741,.85],
 [18.177,1],[18.612,.78],[19.046,.94],[19.482,1]
]
export function drum(t){
 let value=0
 for(const [at,weight] of attacks){
  const dt=t-at
  if(dt<-.029)break
  if(dt>.39)continue
  // Fast pickup to the transient, short shoulder, then a damped release.
  const lift=s(dt,-.029,0)*exp(-Math.max(dt-.007,0)/(.051+weight*.034))
  value=Math.max(value,weight*lift)
 }
 return value
}
