// Node 22+, Chrome with WebGL2, FFmpeg with libx264. No npm dependencies.
// AUDIO=... FONT=... CHROME=... node tools/export/render.mjs [file.mp4] [startSec] [endSec]
import http from 'node:http';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {existsSync, mkdtempSync, readFileSync, rmSync, renameSync, mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join, dirname, resolve} from 'node:path';
import {tmpdir, homedir} from 'node:os';
import {randomUUID} from 'node:crypto';

const root = fileURLToPath(new URL('../..', import.meta.url));
const dst = resolve(process.argv[2] ?? join(root,'导出/五月天组曲-1080p60-字幕直切版.mp4'));
const first = Math.round(60*Number(process.argv[3] ?? 0));
const last = Math.round(60*Number(process.argv[4] ?? 199.63));
const count = last-first;
if (!(first>=0 && count>0 && last<=11978)) throw Error('Invalid frame range');
const selected = process.env;
const chrome = selected.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const audio = selected.AUDIO || join(root,'assets/medley.mp3');
const font = selected.FONT || join(homedir(),'Library/Fonts/SourceHanSansSC-Bold-2.otf');
for (const input of [chrome,audio,font]) if (!existsSync(input)) throw Error('Missing input: '+input);
if (existsSync(dst)) throw Error('Choose a new output filename: '+dst);
mkdirSync(dirname(dst),{recursive:true});
const scratch = mkdtempSync(join(tmpdir(),'stage-export-'));
const path = '/'+randomUUID()+'/';
const tmp = dst+'.partial.mp4';
const scripts = ['vendor/three.min.js','assets/textures.js','js/renderer.js',
  'js/billiards.js','js/light.js','js/city.js','js/score.js','js/lyrics.js',
  'tools/export/captions.js','tools/export/frames.js'];
const html = `<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,">
<canvas id="stage" style="width:1920px;height:1080px"></canvas>
<script>
function failed(why){fetch('failure',{method:'POST',body:String(why?.stack || why)})}
window.onerror=(message,file,line)=>failed([message,file,line].join(' '));
window.onunhandledrejection=e=>failed(e.reason);
</script>
${scripts.map(file=>'<script src="'+file+'"></script>').join('\n')}
<script>renderFilm({start:${first},count:${count}}).catch(failed)</script>`;

const assets = new Map(scripts.map(name=>[name,join(root,name)]));
assets.set('bold.otf',font);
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
    if (!assets.has(key)) { res.writeHead(404).end(); return; }
    res.writeHead(200,{'Content-Type':key==='bold.otf'?'font/otf':'text/javascript'});
    res.end(readFileSync(assets.get(key)));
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
    if (n<index || n>=count || post.has(n) || bytes.length!==3110400)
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
    '-v','warning','-nostdin','-n','-f','rawvideo','-pixel_format','yuv420p',
    '-video_size','1920x1080','-framerate','60','-i','pipe:0',
    '-ss',String(first/60),'-t',String(Math.min(last/60,199.63)-first/60),'-i',audio,
    '-map','0:v','-map','1:a','-map_metadata','-1','-metadata','artist=五月天',
    '-metadata','title=九号球 · 恒星的恒心 · 时光机',
    '-vf','setsar=1,setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709',
    '-c:v','libx264','-preset','fast','-crf','14','-pix_fmt','yuv420p',
    '-profile:v','high','-level:v','4.2','-maxrate','52M','-bufsize','62M',
    '-g','120','-x264-params','aq-mode=3:aq-strength=0.85:colorprim=bt709:transfer=bt709:colormatrix=bt709',
    '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-color_range','tv',
    '-c:a','aac','-b:a','320k','-ar','44100','-ac','2','-movflags','+faststart',tmp
  ], {stdio:['pipe','ignore','inherit']});
  ff.on('error',complete.reject);
  ff.stdin.on('error',complete.reject);
  ff.on('exit',code=>code===0 && ready ? complete.resolve() : complete.reject(Error('Encoder exited '+code)));
  chromeProcess=spawn(chrome,['--headless=new','--user-data-dir='+scratch,
    '--no-first-run','--no-default-browser-check','--disable-background-networking',
    '--disable-extensions','--disable-background-timer-throttling','--disable-renderer-backgrounding',
    '--force-device-scale-factor=1','--enable-gpu','--window-size=1920,1080',address],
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
  rmSync(scratch,{force:true,recursive:true,maxRetries:4,retryDelay:200});
}
