// Run from any folder using Node.js. No dependencies and no network requests.
import './pack.mjs';
import {embedControls} from '../../player/sync.mjs';
import { readFileSync as read,writeFileSync as write } from 'node:fs';
const target='五月天组曲-16x9.html';
const html=embedControls(read('index.html','utf8'),'time')
  .replace('<link rel="stylesheet" href="./style.css">',()=>'<style>\n'+read('style.css','utf8')+'</style>')
  .replace(/<script src="\.\/([^"]+)"><\/script>/g,(_,path)=>{
    const js=read(path,'utf8').replace(/<\/script/gi,'<\\/script');
    const note=path==='vendor/three.min.js'?'/*\n'+read('vendor/three.LICENSE.txt','utf8')+'\n*/\n':'';
    return '<script>\n'+note+js+'\n</script>';
  })
  .replace('src="./assets/medley.mp3"', ()=>'src="data:audio/mpeg;base64,'+read('assets/medley.mp3').toString('base64')+'"');
if (html.includes('src="./')||html.includes('href="./'))throw new Error('Found an external file dependency');
write(target,html);
console.log(target, (Buffer.byteLength(html)/1048576).toFixed(2)+' MiB');
