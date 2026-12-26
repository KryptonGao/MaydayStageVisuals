import {readFileSync} from 'node:fs';

// Seconds measured against the lead vocal in assets/medley.m4a, after both
// edits. Start at the first consonant. The last unworded outro has no text.
const source = readFileSync(new URL('../../score.js', import.meta.url), 'utf8');
const lines = JSON.parse(source.match(/window\.Cues\s*=\s*(\[[^;]+\]);/)[1]).filter(([,s])=>s);
const attacks = [
    1.30,   7.02,  12.66,  18.30,
   30.12,  35.96,  41.37,  46.30,  52.99, 58.78, 64.55,
   74.12,  79.89,  81.62,  85.96,  89.09, 92.73,
   96.94, 102.80, 104.52, 108.61, 111.83,
  119.91, 126.61, 129.54, 131.68, 138.12,
  147.26, 153.10, 158.55,
  165.61, 171.20, 177.24, 184.03,
  188.26, 194.16, 200.12, 203.32,
  211.57, 217.70
];
const releases = [28.50, 49.85, 73.10, 118.68, 145.91, 210.22, 221.40];
if(lines.length!==attacks.length || lines.some(([t],i)=>Math.abs(t-attacks[i])>.4))
  throw Error('Check subtitle timings against the edited audio');
export const cues = [
  ...lines.map(([,s],i)=>[attacks[i],s.replace(/(?<=\p{Script=Han})\s+(?=\p{Script=Han})/gu,'')]),
  ...releases.map(t=>[t,''])
].sort(([a],[b])=>a-b);
