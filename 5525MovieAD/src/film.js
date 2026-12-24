import {tour} from './tour'
import {shoot} from './crossing'
import {opening} from './opening'
import {finale} from './finale'
import {rt,plate,sin,begin} from './core'
import {title} from './type'
import {atmosphere,beams} from './air'
import {beatAt} from './attacks'
const cuts=[...opening,...tour,...finale]
export const duration=180
export function cover(t){
 begin(t,0)
 plate('red',1.045+.02*sin(.172*t),.501,.5,{ev:.75,sat:1.22,flare:.26,fx:.49,fy:.84,edge:.22})
 beams(.49,.84,t*.64,.42,[1,.22,.08],1.1)
 atmosphere(t*.42,1,.45,[1,.23,.11])
 title(t,true);rt.vig=.46;rt.glow=.26
}
export function film(t){
 shoot(t,beatAt(t),cuts)
}
