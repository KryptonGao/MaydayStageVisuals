import {createRequire} from 'node:module';
const {WebSocketServer}=createRequire(import.meta.url)('ws');
import {parseArgs} from 'node:util';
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
const {values:{wide,clean},positionals} = parseArgs({
  options:{wide:{type:'boolean',default:false},clean:{type:'boolean',default:false}},
  allowPositionals:true
});
if (positionals.length>3) throw Error('Usage: render.mjs [--wide] [--clean] [output.mp4 [first [last]]]');
const [width,height] = wide ? [3840,480] : [1920,1080];
const frameBytes = width*height*3/2; // Planar 8-bit YUV 4:2:0
const format = wide ? '3840×480 60fps' : '1080p60';
const name = `五月天 - 罗密欧与茱丽叶 - ${format} ${clean?'纯画面':'双侧字幕'}.mp4`;
const dst = resolve(positionals[0] ?? join(root,'导出',name));
const first = Number(positionals[1] ?? 0);
const last = Number(positionals[2] ?? 12046);
const count = last-first;
if (!(Number.isInteger(first) && Number.isInteger(last) && first>=0 && count>0 && last<=12046)) throw Error('Invalid frame range');
const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if (!existsSync(chrome)) throw Error('Missing input: '+chrome);
if (existsSync(dst)) throw Error('Choose a new output filename: '+dst);
const cues=clean ? [] : (await import('./cues.mjs')).cues;
const font=clean ? null : readFileSync(process.env.HAN_BOLD||join(homedir(),'Library/Fonts/SourceHanSansSC-Bold-2.otf'));
mkdirSync(dirname(dst),{recursive:true});
const scratch = mkdtempSync(join(tmpdir(),'stage-export-'));
const path = '/'+randomUUID()+'/';
const tmp=dst+'.partial.mp4';
const bundle=['sync','renderer','panels','show','tools/export/frames']
  .map(file=>readFileSync(join(root,file+'.js'),'utf8')).join('\n;\n');
const html = `<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,">
<canvas id="stage" style="width:${width}px;height:${height}px"></canvas>
<script>
function failed(why){fetch('failure',{method:'POST',body:String(why?.stack || why)})}
window.onerror=(message,file,line)=>failed([message,file,line].join(' '));
window.onunhandledrejection=e=>failed(e.reason);
</script>
<script src="film.js"></script>
<script>window.lines=${JSON.stringify(cues)};renderFilm(${JSON.stringify({start:first,count,width,height,wide,clean})}).catch(failed)</script>`;

let chromeProcess, ff, index=0, ready=false, started=0;
const complete = Promise.withResolvers();
let watchdog;
function reset() {
  clearTimeout(watchdog);
  watchdog = setTimeout(()=>complete.reject(Error('Timeout at frame '+index)),60000);
}
async function serve(req,res) {
  if (!req.url.startsWith(path)) { res.writeHead(404).end(); return; }
  const key=req.url.slice(path.length);
  if (req.method==='GET') {
    if (key==='') { res.writeHead(200,{'Content-Type':'text/html'}).end(html); return; }
    if (font && key==='bold.otf') { res.writeHead(200,{'Content-Type':'font/otf'}).end(font);return; }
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
  } else if (key==='done') {
    if (index!==count) throw Error('Missing frames');
    ready=true;
    res.end('ok');
    ff.stdin.end();
  } else throw Error(key+' '+bytes.toString());
}
const server = http.createServer((req,res)=>serve(req,res).catch(complete.reject));
const stream=new WebSocketServer({server,path:path+'frames',maxPayload:frameBytes,perMessageDeflate:false});
stream.on('connection',socket=>{
  socket.on('error',complete.reject);
  socket.on('close',()=>{if(!ready)complete.reject(Error('Connection lost at '+index))});
  let queue=Promise.resolve();
  socket.on('message',(bytes,binary)=>{
    reset();
    queue=queue.then(async()=>{
      if (!binary || bytes.length!==frameBytes || index>=count) throw Error('Invalid frame '+index);
      if (!ff.stdin.write(bytes)) await once(ff.stdin,'drain');
      socket.send(String(index++));
      if(index===1||index%300===0||index===count)
        console.log(index+'/'+count,(index*1000/(Date.now()-started)).toFixed(1)+' fps',new Date().toLocaleTimeString());
    }).catch(complete.reject);
  });
});
try {
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const address = 'http://127.0.0.1:'+server.address().port+path;
  ff = spawn('ffmpeg',[
    '-v','warning','-nostdin','-y','-f','rawvideo','-pixel_format','yuv420p',
    '-video_size',`${width}x${height}`,'-framerate','60','-i','pipe:0',
    '-ss',String(first/60),'-t',String(count/60),'-i',join(root,'罗密欧与茱丽叶.mp3'),
    '-map','0:v:0','-map','1:a:0','-map_metadata','-1','-metadata','artist=五月天','-metadata','title=罗密欧与茱丽叶',
    '-vf','setsar=1,setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709','-c:v','libx264','-preset','fast','-crf','14','-profile:v','high','-level:v',wide?'5.1':'4.2',
    '-g','120','-maxrate','50M','-bufsize','62M','-x264-params','aq-mode=3:aq-strength=0.85:colorprim=bt709:transfer=bt709:colormatrix=bt709',
    '-video_track_timescale','60000','-c:a','aac_at','-b:a','320k','-movflags','+faststart',
    '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-color_range','tv',tmp
  ], {stdio:['pipe','ignore','inherit']});
  ff.on('error',complete.reject);
  ff.stdin.on('error',complete.reject);
  ff.on('exit',code=>code===0 && ready ? complete.resolve() : complete.reject(Error('Encoder exited '+code)));
  chromeProcess=spawn(chrome,['--headless=new','--user-data-dir='+scratch,
    '--no-first-run','--no-default-browser-check','--disable-background-networking',
    '--disable-extensions','--disable-background-timer-throttling','--disable-renderer-backgrounding',
    '--force-device-scale-factor=1','--enable-gpu',`--window-size=${width},${height}`,address],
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
  for(const socket of stream.clients)socket.terminate();
  stream.close();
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
