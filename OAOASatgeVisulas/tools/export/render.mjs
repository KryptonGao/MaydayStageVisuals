// Render the WebGL part to a lossless 60 fps intermediate. Requires Chrome and FFmpeg.
import {build} from 'esbuild'
import http from 'node:http';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {existsSync, mkdtempSync, readFileSync, rmSync, renameSync, mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join, dirname, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {randomUUID} from 'node:crypto';

const root = fileURLToPath(new URL('../..', import.meta.url));
const dst = resolve(process.argv[2] ?? join(root,'.export/stage.mkv'));
const first = Number(process.argv[3] ?? 5729);
const last = Number(process.argv[4] ?? 23760);
const count = last-first;
if (!(first>=5729 && count>0 && last<=23760)) throw Error('Invalid frame range');
const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if (!existsSync(chrome)) throw Error('Missing input: '+chrome);
if (existsSync(dst)) throw Error('Choose a new output filename: '+dst);
mkdirSync(dirname(dst),{recursive:true});
const scratch = mkdtempSync(join(tmpdir(),'stage-export-'));
const path = '/'+randomUUID()+'/';
const tmp = dst+'.partial.mkv';
const bundle = (await build({
  absWorkingDir:root, entryPoints:['tools/export/frames.js'],bundle:true,target:'es2020',
  write:false, loader:{'.jpg':'dataurl','.glsl':'text'}, minify:true,
  plugins:[{name:'offline-output',setup(builder){
    // Expose the offscreen destination only in this build of the player.
    builder.onLoad({filter:/[/]js[/]renderer\.js$/},({path})=>{
      const contents=readFileSync(path,'utf8')
        .replace('render(time,cover=false)','render(time,cover=false,dest=null)')
        .replace('pass(finish,null)','pass(finish,dest)')
        .replace('return {size,render}', 'return {size,render,renderer}')
      if (!contents.includes('pass(finish,dest)')) throw Error('Check renderer output')
      return { contents, loader:'js' }
    })
  }}]
})).outputFiles[0].contents;
const html = `<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,">
<canvas id="stage" style="width:1920px;height:1080px"></canvas>
<script>
function failed(why){fetch('failure',{method:'POST',body:String(why?.stack || why)})}
window.onerror=(message,file,line)=>failed([message,file,line].join(' '));
window.onunhandledrejection=e=>failed(e.reason);
</script>
<script src="film.js"></script>
<script>renderFilm({start:${first},count:${count}}).catch(failed)</script>`;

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
    '-v','warning','-nostdin','-y','-f','rawvideo','-pixel_format','yuv420p',
    '-video_size','1920x1080','-framerate','60','-i','pipe:0',
    '-vf','setsar=1','-an','-c:v','libx264','-preset','ultrafast','-qp','0',
    '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-color_range','tv',tmp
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
