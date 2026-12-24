// Everything here is a function of the one media clock. Seeking is frame-independent.
import timing from '../media/timing.json'
export const CUT=95.48, END=396
export const chapters=[
  [0,'开场 VCR'], [CUT,'进场开舱'], [128.72,'飞机掠过'], [153,'机库开门'],
  [197.54,'四发亮相'], [228.39,'红色机库'], [271.25,'滑行'], [325.68,'飞越城市'], [387.82,'尾声']
]
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
export function ease(a,b,x){
  const v=clamp((x-a)/(b-a)); return v*v*(3-2*v)
}
export const mix=(a,b,k)=>a+(b-a)*k
const step=3/7
// The climb resolves over Taipei. From Tokyo, cut every eight beats.
// Time, full-frame plate, lateral drift, fuselage light, vertical anchor
// (1 keeps the top edge for spires, -1 keeps the bottom for water).
export const cities=[
  [325.68,'taipei',       -1,0x488dff, .72],
  [332.54,'tokyo',         1,0xcf66ff,-.65],
  [335.97,'shanghai',      1,0xec92c1, .15],
  [339.40,'hongkong',   -.35,0xff7395,-.72],
  [342.83,'chongqing',     1,0xff634a, .45],
  [346.25,'singapore',    -1,0x39dcff,-.86],
  [349.68,'sydney',        1,0xffbc82,  -1],
  [353.11,'vegas',         1,0xff5c99, .95],
  [356.54,'sanfrancisco', -1,0xff9a5e, .98],
  [359.96,'newyork',       1,0x3aa8ff,-.58],
  [363.39,'rio',          -1,0xf5b95b, .26],
  [366.82,'london',       -1,0xffb590,   1],
  [370.25,'paris',         1,0x9483ff, .96],
  [373.68,'dubai',         1,0xff739d, .92],
  [377.11,'santorini',    -1,0x33cbff,-.95],
  [380.54,'venice',        1,0xffc486, .86],
  [383.96,'clouds',       -1,0xffae88,-.72],
  [387.39,'canyon',        1,0xff4f3a, .38]
]
const returnTime=393.39
const flares=[95.48,123.03,128.72,134.54,138.67,142.25,145.68,148.95,152.965,166.68,179.65,191.65,197.54,204.39,211.25,218.11,223.25,228.39,242.11,255.82,269.54,271.25,278.11,284.97,291.82,298.68,305.54,312.39,319.25,...cities.map(row=>row[0]),returnTime]
export function score(t,cover=false){
  const i=clamp(t*timing.fps,0,timing.bass.length-2)
  function sample(seq){return mix(seq[i|0],seq[1+(i|0)],i%1)/255}
  const bass=sample(timing.bass),hit=sample(timing.attack),high=sample(timing.high)
  const beat=t<128.72?(t-95.535)/.625:(t-152.965)/step
  const pulse=Math.exp(-((beat+128)%1)*6)
  const amp=clamp(.55*bass+.20*high+.25*hit)
  const kick=.32*pulse+.30*bass+.24*hit+.14*high
  const smooth=(a,b)=>ease(a,b,t)
  let flash=0
  for (const f of flares) if(t>=f && t-f<.85)flash=Math.exp(-(t-f)*7)
  const apron=t<128.72, prelude=t>=128.72&&t<134.54
  const blackout=(1-smooth(127.62,127.96)+smooth(128.69,128.94))*
    (1-smooth(134.13,134.44)+smooth(134.54,134.73))*
    (1-.985*smooth(193.48,194.1)+.985*smooth(197.39,197.56))*
    (1-.93*smooth(269.33,269.63)+.93*smooth(271.1,271.3))*(1-smooth(394.24,395.91))
  const cold=smooth(140.1,141.8)-smooth(152.58,152.97)+smooth(178.9,179.55)-smooth(180.25,180.45)+smooth(191.1,192)
  const open=.20*smooth(137.5,150.6)+.13*smooth(152.7,193.8)+.25*smooth(193.8,197.37)
  const taxi=smooth(255.82,284.97),lift=smooth(309,325.68)-smooth(391.9,393.39)
  let cityId=-1,pass=0,dir=1,veil=0,anchor=0
  let light=apron?0x4774ff:prelude?0xaeceff:t<194?(cold>.5?0x568eff:0xff2f4a):t<228.39?0xae7aff:t<255.82?0xff4b31:t<271.25?0xff376f:t<298.68?0x4a9fff:0xad65ff
  if(t>=cities[0][0] && t<returnTime) {
    cityId=cities.findLastIndex(row=>row[0]<=t)
    const [start,,direction,hue,framing]=cities[cityId]
    const stop=cities[cityId+1]?.[0]??returnTime
    dir=direction;light=hue;anchor=framing
    pass=(t-start)/(stop-start)
    veil=1-smooth(start,start+.28)+smooth(stop-.14,stop)
  }else if(t>=returnTime)light=0x907cff
  const gear=apron?0:prelude?1:cityId>=0?3:2
  if(cover)return {t:208.72,gear:2,amp:.5,kick:.4,open:1.2,light:0x759cff,flash:0,blackout:1,taxi:0,lift:0,cold:1,pass:0,dir:1,veil:0,cityId:-1,cover:true,beat:0}
  return {t,beat,amp,kick,open,cold,taxi,lift,gear,cityId,veil,dir,anchor,light,pass,flash,blackout,cover}
}
