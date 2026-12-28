// Offline copy. All linked scripts execute in document order after the page markup.
import {readFileSync,writeFileSync} from 'node:fs';
import {embedControls} from '../../player/sync.mjs';
const root=new URL('../',import.meta.url);
const read=(name,encoding='utf8')=>readFileSync(new URL(name,root),encoding);
const scripts=[];
let html=read('index.html').replace(/  <script defer src="([^"]+)"([^>]*)><\/script>\s*\n/g,(_,path,attr)=>{
  if(path==='../player/controls.js'){
    scripts.push('<script src="../player/controls.js"'+attr+'></script>');
  }else{
    const text=read(path).replace(/<\/script/gi,'<\\/script');
    scripts.push('<script>\n'+text+'\n</script>');
  }
  return '';
});
html=html.replace('</body>',()=>scripts.join('\n')+'\n</body>');
html=embedControls(html,'cangjie');
html=html.replace('src="live.m4a"',()=> 'src="data:audio/mp4;base64,'+read('live.m4a','base64')+'"')
  .replace('src="art/lettering.svg"',()=> 'src="data:image/svg+xml;base64,'+read('art/lettering.svg','base64')+'"')
  .replace('</head>','<style>#sv-player .sv-home {display:none}</style>\n</head>');
const license=read('vendor/three.LICENSE.txt');
html=html.replace('</html>',()=> '<!--\nThree.js\n'+license+'-->\n</html>');
writeFileSync(new URL('终结孤单＋憨人.html',root),html);
