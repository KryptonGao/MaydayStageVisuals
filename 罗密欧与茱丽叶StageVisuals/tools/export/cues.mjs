import {readFileSync} from 'node:fs';

const source = readFileSync(new URL('../../罗密欧与茱丽叶.lrc', import.meta.url),'utf8');
const lyrics = Array.from(source.matchAll(/^\[(\d+):(\d+\.\d+)\](.+)$/gm),
  ([,min,sec,line]) => [60 * Number(min) + Number(sec), line.trim()]).slice(4);
if (lyrics.length !== 54) throw Error('Check LRC cue count');
// Some pickups precede the LRC marker. Times are measured from the decoded MP3,
// indexed by sung line (starting at 1). Leave other cues on the source clock.
const onsets = {
  1: 4.36, 2: 7.84, 3: 11.37, 4: 13.86,
  5: 32.49, 6: 35.93, 8: 43.10, 9: 46.45, 11: 53.43,
  15: 66.74, 17: 74.53, 20: 85.04, 24: 98.97,
  27: 105.31, 29: 110.56, 32: 117.52, 33: 119.31,
  37: 126.36, 38: 157.83, 40: 161.37, 42: 166.63,
  43: 168.40, 46: 175.37, 47: 177.09, 49: 180.61,
  50: 182.41, 51: 186.78, 54: 197.27
};
const sung = lyrics.map(([t,line],i) => [onsets[i+1] ?? t, line]);
export const cues = [...sung, [18.62,''], [130.73,''], [199.65,'']].sort((a,b)=>a[0]-b[0]);
