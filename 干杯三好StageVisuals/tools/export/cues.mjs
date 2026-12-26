import {readFileSync} from 'node:fs';

// Vocal starts in the decoded project MP3. The quick verses in particular
// pick up before the LRC timestamps. Keep the player and original LRC intact.
const starts=[
  5.43,11.25,17.11,23.00,28.11,
  40.68,43.63,46.56,49.44,50.74,52.94,55.35,58.26,
  61.16,62.51,64.61,67.03,69.06,70.45,72.90,74.18,
  77.14,82.97,88.82,94.68,99.81,
  112.39,115.36,118.28,121.20,122.47,124.66,127.04,129.97,
  132.88,134.18,136.37,138.75,140.02,142.22,144.60,145.87,
  150.17,156.12,161.96,167.81,172.99,
  191.25,197.12,202.99,208.80,213.92,
  217.60,223.44,229.32,235.15,240.29,243.21,246.17,
  253.34,259.33,265.08,271.02
];
const lrc=readFileSync(new URL('../../干杯.lrc',import.meta.url),'utf8');
const lines=Array.from(lrc.matchAll(/^\[(\d+):(\d+\.\d+)\](.+)$/gm),
  ([,m,s,text])=>[60*Number(m)+Number(s),text.trim().replace(/\s+/gu,' ')]).slice(4);
if (lines.length!==starts.length || lines.some(([t],i)=>Math.abs(t-starts[i])>.26))
  throw Error('Check vocal timing against 干杯.lrc');
const lyrics=lines.map(([,text],i)=>[starts[i],text]);
const clears=[31.28,103.20,176.30,276.75].map(t=>[t,'']);
export const cues=[...lyrics,...clears].sort((a,b)=>a[0]-b[0]);
