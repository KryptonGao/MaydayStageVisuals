import {readFileSync} from 'node:fs';

// The words already reflect both cuts in the stage FLAC. Match the attacks
// (including unvoiced initial consonants) and the releases of sustained notes.
const lyrics=readFileSync(new URL('../../lyrics.js',import.meta.url),'utf8');
const rows=JSON.parse(lyrics.slice(lyrics.indexOf('['),lyrics.lastIndexOf(']')+1));
const timings=[
  12.74,18.12,23.44,28.80,38.48,
  41.95,46.48,47.56,52.79,58.09,63.39,
  68.23,73.45,78.80,84.16,93.74,97.22,104.17,
  109.81,112.49,114.61,116.02,117.32,120.85,
  121.00,126.30,131.60,136.86,144.42,144.77,155.25
];
if(rows.length!==timings.length || rows.some(([t],i)=>Math.abs(t-timings[i])>.3))
  throw Error('Check the export cues against the stage track and lyrics.js');
export const cues=rows.map(([,text],i)=>[timings[i],text.replaceAll('　','')]);
