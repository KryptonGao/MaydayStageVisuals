// Optional localhost preview with byte-range support for audio seeks.
// Opening index.html directly works as well.
import {createServer} from 'node:http';
import {createReadStream,statSync} from 'node:fs';
import {extname} from 'node:path';
const root = new URL('../', import.meta.url);
const allowed = new Set([
 'index.html','player.css','player.js','renderer.js','earth.js','sky.js','ocean.js',
 'spiral.js','bolts.js','surf.js','lyrics.js','少年他的奇幻漂流.mp3',
 'assets/earth.jpg','assets/earth-clouds.jpg','assets/foam.jpg',
 'assets/dynamics.bin','assets/weather.bin','assets/earth-credits.txt'
]);
const types={'.mp3':'audio/mpeg','.html':'text/html; charset=utf-8','.css':'text/css',
 '.js':'text/javascript','.txt':'text/plain; charset=utf-8','.jpg':'image/jpeg'};
const port=Number(process.argv[2]||8716);
createServer((req,res)=>{
 const reject = code=>{res.writeHead(code);res.end()};
 if(!['GET','HEAD'].includes(req.method))return reject(405);
 let path;
 try{path=decodeURIComponent(req.url.split('?')[0].slice(1))||'index.html'}catch{return reject(400)}
 if(!allowed.has(path))return reject(404);
 const file=new URL(path,root);
 const size=statSync(file,{throwIfNoEntry:false})?.size;
 if(!size)return reject(404);
 res.setHeader('Content-Type',types[extname(path)]||'application/octet-stream');
 res.setHeader('Accept-Ranges','bytes');
 res.setHeader('Cache-Control','no-cache');
 res.setHeader('Cross-Origin-Resource-Policy','same-origin');
 let start=0, end=size-1;
 if(req.headers.range){
   const match=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
   if(!match)return reject(416);
   start=match[1]?Number(match[1]):Math.max(0,size-Number(match[2]));
   if(match[1]&&match[2])end=Math.min(end,Number(match[2]));
   if(start>end){res.setHeader('Content-Range','bytes */'+size);return reject(416)}
   res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size);
   res.statusCode=206;
 }
 res.setHeader('Content-Length',end-start+1);
 if(req.method==='HEAD')return res.end();
 const stream=createReadStream(file,{start,end});
 res.on('close',()=>stream.destroy());
 stream.on('error',()=>res.destroy());
 stream.pipe(res);
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/'));
