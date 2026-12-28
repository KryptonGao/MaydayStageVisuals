import {WebSocketServer} from 'ws';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {mkdirSync, mkdtempSync, readFileSync, rmSync, renameSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';

const root = fileURLToPath(new URL('../..', import.meta.url));
const count = Number(process.argv[2] ?? 10727);
if (!Number.isInteger(count) || count < 4 || count > 10727) throw Error('Invalid frame count');
const work = join(root, '.analysis/render');
mkdirSync(work, {recursive:true});
const output = join(work, count === 10727 ? 'stage.mp4' : 'test.mp4');
const temp = output + '.partial.mp4';
const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const dir = mkdtempSync(join(tmpdir(), 'stage-'));
const path = '/' + randomUUID() + '/';
const bundle = ['vendor/three.min', 'art/billboard', 'dynamics', 'stage-type', 'stage-kit',
  'tunnels', 'garage', 'room', 'cell', 'city', 'renderer', 'tools/export/capture']
  .map(file => readFileSync(join(root, file + '.js'), 'utf8')).join('\n;\n');
const html = `<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,">
<canvas id="stage" width="1920" height="1080" style="width:1920px;height:1080px"></canvas>
<script>
function failed(e){fetch('failed',{method:'POST',body:String(e?.stack || e)})}
window.onerror = (m,s,l) => failed([m,s,l].join(' '));
window.onunhandledrejection = e => failed(e.reason);
console.log = m => fetch('log',{method:'POST',body:String(m)});
</script><script src="main.js"></script><script>capture(${count}).catch(failed)</script>`;
const complete = Promise.withResolvers();
const server = createServer(async (req,res) => {
  if (req.url === path) return res.writeHead(200, {'Content-Type':'text/html'}).end(html);
  if (req.url === path+'main.js') return res.writeHead(200, {'Content-Type':'text/javascript'}).end(bundle);
  if (req.url === path+'failed' || req.url === path+'log') {
    let msg='';
    for await (const part of req) msg += part;
    if (req.url === path+'failed') complete.reject(Error(msg));
    else console.log(msg);
    return res.end('ok');
  }
  res.writeHead(404).end();
});
const stream = new WebSocketServer({server, path:path+'frames', maxPayload:1920*1080*4, perMessageDeflate:false});
let ff, browser, timer, n=0, ending=false;
function reset() {
  clearTimeout(timer);
  timer = setTimeout(() => complete.reject(Error('Timeout at frame ' + n)), 60000);
}
const time = Date.now();
stream.on('connection', socket => {
  socket.on('error', complete.reject);
  socket.on('close', () => { if (!ending) complete.reject(Error('Stream closed at frame ' + n)); });
  let queue = Promise.resolve();
  socket.on('message', (data, binary) => {
    reset();
    queue = queue.then(async () => {
      if (!binary && data.toString()==='done' && n===count) {
        ending=true;
        ff.stdin.end();
        return;
      }
      if (!binary || data.length !== 1920*1080*4 || n >= count) throw Error('Invalid frame '+n);
      if (!ff.stdin.write(data)) await once(ff.stdin,'drain');
      socket.send(String(n++));
      if (n===1 || n%300===0 || n===count)
        console.log(n+'/'+count, (1000*n/(Date.now()-time)).toFixed(1)+' fps',new Date().toLocaleTimeString());
    }).catch(complete.reject);
  });
});
try {
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const url = 'http://127.0.0.1:'+server.address().port+path;
  // Lossless cache in final BT.709 YUV space. Subtitle timings can be corrected
  // without having to render the 3D stage again.
  ff=spawn('ffmpeg', [
    '-loglevel','warning','-nostdin','-y','-f','rawvideo','-pixel_format','rgba','-video_size','1920x1080',
    '-framerate','60','-i','pipe:0','-vf','vflip,scale=out_color_matrix=bt709:out_range=tv:flags=bicubic+accurate_rnd+full_chroma_int,format=yuv420p,setsar=1',
    '-c:v','libx264','-qp','0','-preset','ultrafast','-g','120','-color_primaries','bt709','-color_trc','bt709',
    '-colorspace','bt709','-color_range','tv','-video_track_timescale','60000',temp
  ],{stdio:['pipe','ignore','inherit']});
  ff.on('error',complete.reject);
  ff.stdin.on('error',complete.reject);
  ff.on('exit', code => code===0 && ending ? complete.resolve() : complete.reject(Error('Encoder exited '+code)));
  browser = spawn(chrome,['--headless=new','--user-data-dir='+dir,'--no-first-run','--no-default-browser-check',
    '--disable-background-networking','--disable-extensions','--disable-background-timer-throttling',
    '--disable-renderer-backgrounding','--force-device-scale-factor=1','--enable-gpu','--window-size=1920,1080',url],
    {stdio:['ignore','ignore','pipe']});
  browser.stderr.on('data', b=>{ if (/WebGL|ERROR:gpu|FATAL|CONSOLE/.test(b)) console.warn(String(b).trim()); });
  browser.on('error',complete.reject);
  browser.on('exit',code=>{ if (!ending) complete.reject(Error('Chrome exited '+code)); });
  reset();
  await complete.promise;
  renameSync(temp, output);
  console.log(output);
} finally {
  clearTimeout(timer);
  for(const socket of stream.clients) socket.terminate();
  stream.close();
  server.close();
  server.closeAllConnections();
  ff?.kill();
  if (browser?.pid && browser.exitCode===null && !browser.signalCode) {
    const ended=once(browser,'exit');
    browser.kill();
    await ended;
  }
  rmSync(dir,{force:true,recursive:true,maxRetries:4,retryDelay:200});
}
