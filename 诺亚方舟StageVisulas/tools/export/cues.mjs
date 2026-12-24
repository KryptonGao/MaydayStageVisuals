import {readFileSync} from 'node:fs';
// Vocal entrances measured on the supplied studio recording, in seconds.
const starts=[
  33.49,39.98,47.54,54.19,61.68,68.77,71.88,75.70,82.83,85.96,
  89.29,92.78,96.43,100.10,118.18,124.68,132.18,138.80,
  146.21,153.42,156.54,160.34,167.37,174.06,177.58,181.18,184.77,
  188.22,191.72,195.36,198.96,203.56,210.65,217.83,220.31,223.84,
  227.36,230.86,234.15,237.65,241.26,244.56,248.14,251.71,255.33,258.69,
  263.27,277.38,291.49,305.61
];
const splits=new Map([
  [4,[2,64.73]],[7,[2,78.59]],[18,[2,149.27]],[21,[2,163.54]],
  [22,[8,170.60]],[31,[7,206.78]],
  [46,[5,269.40]],[47,[5,283.52]],[48,[5,297.63]],[49,[5,311.76]]
]);
const raw=readFileSync(new URL('../../诺亚方舟.lrc', import.meta.url),'utf8');
const lines=Array.from(raw.matchAll(/^\[\d+:\d+\.\d+\](.+)$/gm), m=>m[1].trim()).slice(3);
if(lines.length!==starts.length)throw Error('Check source LRC');
export const cues=lines.flatMap((line,i)=>{
  if(!splits.has(i))return [[starts[i],line]];
  const [length,time]=splits.get(i);
  const clean=line.replaceAll(' ','');
  return [[starts[i],clean.slice(0,length)],[time,clean.slice(length)]];
});
cues.push([104.48,''],[320,'']);
cues.sort((a,b)=>a[0]-b[0]);
export const lrc=cues.map(([time,text])=>{
  const min=String(Math.floor(time/60)).padStart(2,'0');
  const sec=(time%60).toFixed(2).padStart(5,'0');
  return '['+min+':'+sec+']'+text;
}).join('\n')+'\n';
