import {readFileSync} from 'node:fs';

// Vocal onsets in the supplied stereo MP3, in LRC order. Skip the three credits.
const starts=[
  5.96,12.42,19.14,25.70,30.90,36.30,44.06,49.40,55.85,60.96,65.93,
  69.21,74.11,79.08,85.93,104.54,111.12,117.57,124.17,129.63,135.04,
  142.71,148.15,156.25,159.57,164.54,167.87,172.79,177.63,183.69,
  185.87,190.78,196.82,199.04,203.94,211.02,229.47,236.06,242.58,
  249.18,253.66,260.33
];
const data=readFileSync(new URL('../../少年他的奇幻漂流.lrc',import.meta.url),'utf8');
const words=Array.from(data.matchAll(/^\[\d+:\d+\.\d+\](.+)$/gm),m=>m[1].trim()).slice(3);
if(words.length!==starts.length) throw Error('Please check the lyric timing');
const lyrics=words.map((text,i)=>[starts[i],text]);
// Allow the sustained notes to ring out before clearing each column.
export const cues=[...lyrics,[100.30,''],[225.25,''],[267.30,'']].sort((a,b)=>a[0]-b[0]);
