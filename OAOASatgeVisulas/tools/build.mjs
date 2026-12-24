import {build} from 'esbuild'
import fs from 'node:fs'
import {embedControls} from '../../player/sync.mjs'
const read=f=>fs.readFileSync(f,'utf8')
const inline=(f,mime)=>'data:'+mime+';base64,'+fs.readFileSync(f).toString('base64')
const js=(await build({
  entryPoints:['js/main.js'],bundle:true,target:'es2020',format:'iife',
  minify:true,write:false,loader:{'.jpg':'dataurl','.glsl':'text'},legalComments:'inline',
})).outputFiles[0].text
const out='五月天 5525 · 开场 + OAOA.html'
fs.writeFileSync('show.js',js)
if (!process.argv.includes('--dev')) {
  let html=embedControls(read('index.html'),'oaoa')
    .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>')
    .replace('media/opening.mp4',()=>inline('media/opening.mp4','video/mp4'))
    .replace('media/live.m4a',()=>inline('media/live.m4a','audio/mp4'))
    .replace('<script src="show.js"></script>',()=>'<script>'+js.replaceAll(/<\/script/gi,'<\\/script')+'</script>')
  fs.writeFileSync(out,html)
  console.log(out, (fs.statSync(out).size/1048576).toFixed(2)+' MB')
}
