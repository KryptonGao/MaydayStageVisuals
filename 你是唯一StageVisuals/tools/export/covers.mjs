// Print the stage's own title scene at double resolution, independent of playback.
import {mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';

const root=fileURLToPath(new URL('../..',import.meta.url));
const output=resolve(process.argv[2]||join(root,'导出'));
const chrome=process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const read=file=>readFileSync(join(root,file),'utf8');
const bundle=['cues','score','shaders','stage'].map(s=>read(s+'.js')).join('\n;\n')
    .replace('let limit=2560','let limit=3840')
    .replace('[15600,12]', '[34800,12]')
    .replace('diameter=.0012+.0062*pow(b.z,3.);', 'diameter=.001+.0058*pow(b.z,3.);')
    .replace('bright=.12+1.4*pow(b.w,3.);', 'bright=.18+2.45*pow(b.w,3.);')
    .replace('c*=.89-.57*exp', 'c*=.86-.62*exp');

function printCover(tall){
  const w=tall?1080:1920,h=tall?1920:1080;
  const stage=document.getElementById('stage');
  stageVisuals.render(-1,false,tall?7.4:2.8);
  const gl=stage.getContext('webgl2');
  if(gl.isContextLost()||gl.getError()||stage.width!==3840)throw Error('Cover render failed');
  const paper=document.createElement('canvas');
  paper.width=w*2;paper.height=h*2;
  const c=paper.getContext('2d',{alpha:false});
  c.scale(2,2);
  c.save();
  c.translate(w/2,h/2);
  if(tall)c.rotate(-Math.PI/2);
  c.drawImage(stage,-960,-540,1920,1080);
  c.restore();

  // Keep the long connecting flourish of 是 intact in the two-line lockup.
  const strokes=new Path2D();
  for(const p of document.querySelectorAll('svg g path')){
    const group=p.parentElement;
    const m=group.transform.baseVal.consolidate()?.matrix||new DOMMatrix();
    const first=group.id==='ni'||group.id==='shi';
    const offset=tall?(first?[-285,-245]:[-679,10]):[-484,-126];
    strokes.addPath(new Path2D(p.getAttribute('d')),m.translate(...offset));
  }
  c.save();
  c.translate(w/2,tall?926:488);
  const scale=tall?1.29:1080/981;
  c.scale(scale,scale);
  c.fillStyle='#ffffff';
  c.shadowColor='rgba(44,105,238,.87)';c.shadowBlur=60;
  c.fill(strokes);
  c.shadowColor='rgba(215,244,255,.47)';c.shadowBlur=12;
  c.fill(strokes);
  // A small point of light caught at the tip of the final stroke.
  c.translate(tall?278:473,tall?88:-48);
  c.globalCompositeOperation='lighter';
  function glint(rx,ry,alpha,rgb) {
    c.save();c.scale(rx,ry);
    const shine=c.createRadialGradient(0,0,0,0,0,1);
    for(const [r,a] of [[0,1],[.07,.73],[.26,.22],[.66,.035],[1,0]])
      shine.addColorStop(r,'rgba('+rgb+','+alpha*a+')');
    c.shadowColor='transparent';c.fillStyle=shine;c.fillRect(-1,-1,2,2);
    c.restore();
  }
  glint(84,80,.7,'88,186,255');
  glint(25,24,1,'181,230,255');
  glint(128,3.4,1,'174,236,255');
  glint(3,82,1,'213,249,255');
  c.restore();

  c.save();
  c.translate(w/2,tall?1300:707);
  c.font='500 '+(tall?30:28)+'px "Avenir Next","Helvetica Neue",sans-serif';
  c.fillStyle='#e3f3ff';c.textBaseline='middle';c.textAlign='center';
  c.shadowBlur=24;c.shadowColor='#58b4ff';
  [...'MAYDAY'].forEach((ch,i)=>c.fillText(ch,(i-2.5)*(tall?43:41),0));
  c.restore();

  const final=document.createElement('canvas');
  final.width=w;final.height=h;
  const out=final.getContext('2d',{alpha:false});
  out.imageSmoothingQuality='high';out.drawImage(paper,0,0,w,h);
  return final.toDataURL('image/png');
}

const scratch=mkdtempSync(join(tmpdir(),'only-poster-'));
try {
  const file=join(scratch,'print.html');
  const html=`<!doctype html><meta charset="utf-8">
  <canvas id="stage" width="3840" height="2160"></canvas>${read('title.svg')}
  <script>${bundle}
  ${printCover}
  document.body.textContent=[printCover(false),printCover(true)].join(' ');
  </script>`;
  writeFileSync(file,html);
  const content=execFileSync(chrome,['--headless=new','--enable-gpu','--user-data-dir='+scratch,
    '--force-device-scale-factor=1','--force-color-profile=srgb','--disable-background-networking',
    '--no-first-run','--no-default-browser-check','--disable-extensions','--dump-dom',pathToFileURL(file).href],
    {encoding:'utf8',maxBuffer:36*1024*1024,timeout:60000,stdio:['ignore','pipe','pipe']});
  const pngs=[...content.matchAll(/data:image\/png;base64,([a-zA-Z0-9+/=]+)/g)];
  if(pngs.length!==2)throw Error('Expected two covers');
  mkdirSync(output,{recursive:true});
  for(const [i,m] of pngs.entries()){
    const path=join(output,'你是唯一-'+(i?'竖':'横')+'版封面.png');
    writeFileSync(path,Buffer.from(m[1],'base64'));
    console.log(path);
  }
}finally{
  rmSync(scratch,{recursive:true,force:true,maxRetries:5,retryDelay:100});
}
