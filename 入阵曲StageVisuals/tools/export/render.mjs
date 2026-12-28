import {homedir} from 'node:os';
import http from 'node:http';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {existsSync, mkdtempSync, readFileSync, rmSync, renameSync, mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join, dirname, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {randomUUID} from 'node:crypto';

const root = fileURLToPath(new URL('../..', import.meta.url));
const dst = resolve(process.argv[2] ?? join(root,'导出/入阵曲 - 五月天 - 1080p60 - 双侧字幕.mp4'));
const first = Number(process.argv[3] ?? 0);
const last = Number(process.argv[4] ?? 10851);
const count = last-first;
if (!(Number.isInteger(first) && Number.isInteger(last) && first>=0 && count>0 && last<=10851)) throw Error('Invalid frame range');
const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if (!existsSync(chrome)) throw Error('Missing input: '+chrome);
if (existsSync(dst)) throw Error('Choose a new output filename: '+dst);
mkdirSync(dirname(dst),{recursive:true});
// Keep the original lyric text and use the vocal attacks of this live take.
const timing = JSON.parse(readFileSync(join(root,'tools/export/timing.json'),'utf8')).flat();
if (!timing.every((t,i)=>Number.isFinite(t) && t>(timing[i-1]??0) && t<10851/60))
  throw Error('Invalid subtitle times');
const font=readFileSync(process.env.HAN_BOLD||join(homedir(),'Library/Fonts/SourceHanSansSC-Bold-2.otf'));
const scratch = mkdtempSync(join(tmpdir(),'stage-export-'));
const path = '/'+randomUUID()+'/';
const tmp=join(dirname(dst),'.'+randomUUID()+'.partial.mp4');
const bundle=['music','score','feed','signal','eye','shaders','renderer','tools/export/frames']
  .map(file=>readFileSync(join(root,file+'.js'),'utf8')).join('\n;\n');
const html = `<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,">
<div id="screen"><canvas id="stage" data-offline width="1920" height="1080" style="width:1920px;height:1080px"></canvas></div>
<script>
function failed(why){fetch('failure',{method:'POST',body:String(why?.stack || why)})}
window.onerror=(message,file,line)=>failed([message,file,line].join(' '));
window.onunhandledrejection=e=>failed(e.reason);
</script>
<script src="film.js"></script>
<script>renderFilm({lines:window.lines,timing:${JSON.stringify(timing)},start:${first},count:${count}}).catch(failed)</script>`;

const post = new Map();
let chromeProcess, ff, draining=false, index=0, ready=false, started=0;
const complete = Promise.withResolvers();
let watchdog;
function reset() {
  clearTimeout(watchdog);
  watchdog = setTimeout(()=>complete.reject(Error('Timeout at frame '+index)),60000);
}
async function drain() {
  if (draining) return;
  draining=true;
  while (post.has(index)) {
    const {bytes, res} = post.get(index);
    post.delete(index);
    if (!ff.stdin.write(bytes)) await once(ff.stdin,'drain');
    index++;
    if (index===1 || index%300===0 || index===count)
      console.log(index+'/'+count, (index*1000/(Date.now()-started)).toFixed(1)+' fps', new Date().toLocaleTimeString());
    res.end('ok');
  }
  draining=false;
}
async function serve(req,res) {
  if (!req.url.startsWith(path)) { res.writeHead(404).end(); return; }
  const key=req.url.slice(path.length);
  if (req.method==='GET') {
    if (key==='') { res.writeHead(200,{'Content-Type':'text/html'}).end(html); return; }
    if (key==='bold.otf') { res.writeHead(200,{'Content-Type':'font/otf'}).end(font);return; }
    if (key!=='film.js') { res.writeHead(404).end(); return; }
    res.writeHead(200,{'Content-Type':'text/javascript'});
    res.end(bundle);
    return;
  }
  reset();
  const parts=[];
  for await (const chunk of req) parts.push(chunk);
  const bytes=Buffer.concat(parts);
  if (key==='info') {
    console.log(bytes.toString());
    started=Date.now();
    res.end('ok');
  } else if (key.startsWith('frame/')) {
    const n=Number(key.slice(6));
    if (!Number.isInteger(n) || n<index || n>=count || post.has(n) || bytes.length!==3110400)
      throw Error('Unexpected frame '+n+' size '+bytes.length);
    post.set(n,{bytes,res});
    await drain();
  } else if (key==='done') {
    if (index!==count) throw Error('Missing frames');
    ready=true;
    res.end('ok');
    ff.stdin.end();
  } else throw Error(key+' '+bytes.toString());
}
const server = http.createServer((req,res)=>serve(req,res).catch(complete.reject));
try {
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const address = 'http://127.0.0.1:'+server.address().port+path;
  ff = spawn('ffmpeg',[
    '-v','warning','-nostdin','-y','-f','rawvideo','-pixel_format','yuv420p',
    '-video_size','1920x1080','-framerate','60','-i','pipe:0',
    ...(count===10851 ? [] : ['-ss',String(first/60),'-t',String(count/60)]),'-i',join(root,'入阵曲.m4a'),
    '-map','0:v:0','-map','1:a:0','-map_metadata','-1','-metadata','artist=五月天','-metadata','title=入阵曲',
    '-vf','setsar=1,setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709','-c:v','libx264','-preset','fast','-crf','14','-profile:v','high','-level:v','4.2',
    '-g','120','-maxrate','60M','-bufsize','62M','-x264-params','aq-mode=3:aq-strength=0.85:colorprim=bt709:transfer=bt709:colormatrix=bt709',
    '-video_track_timescale','60000','-movie_timescale','48000','-c:a','copy','-movflags','+faststart',
    '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-color_range','tv',tmp
  ], {stdio:['pipe','ignore','inherit']});
  ff.on('error',complete.reject);
  ff.stdin.on('error',complete.reject);
  ff.on('exit',code=>code===0 && ready ? complete.resolve() : complete.reject(Error('Encoder exited '+code)));
  chromeProcess=spawn(chrome,['--headless=new','--user-data-dir='+scratch,
    '--no-first-run','--no-default-browser-check','--disable-background-networking',
    '--disable-extensions','--disable-background-timer-throttling','--disable-renderer-backgrounding',
    '--force-device-scale-factor=1','--enable-gpu','--force-color-profile=srgb','--window-size=1920,1080',address],
    {stdio:['ignore','ignore','pipe']});
  chromeProcess.stderr.on('data',msg=>{
    if (/WebGL|ERROR:gpu|FATAL|CONSOLE/.test(msg)) console.warn(String(msg).trim());
  });
  chromeProcess.on('error',complete.reject);
  chromeProcess.on('exit',code=>{if(!ready)complete.reject(Error('Chrome exited '+code))});
  reset();
  await complete.promise;
  renameSync(tmp,dst);
  console.log(dst);
} finally {
  clearTimeout(watchdog);
  server.close();
  server.closeAllConnections();
  ff?.kill();
  if (chromeProcess?.pid && chromeProcess.exitCode===null && !chromeProcess.signalCode) {
    const ended=once(chromeProcess,'exit');
    chromeProcess.kill();
    await ended;
  }
  rmSync(tmp,{force:true});
  rmSync(scratch,{force:true,recursive:true,maxRetries:4,retryDelay:200});
}
