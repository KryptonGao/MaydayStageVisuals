// Render the actual WebGL set with two camera lenses and reuse the vector title.
import {build} from 'esbuild'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
const root=fileURLToPath(new URL('../../', import.meta.url))
const page=readFileSync(join(root,'index.html'),'utf8')
const title=page.slice(page.indexOf('<div class="headline"'),page.indexOf('<div id="launch"'))
mkdirSync(join(root,'.export'),{recursive:true})
for (const portrait of [false,true]){
  const w=portrait?1080:1920, h=portrait?1920:1080
  const js=(await build({
    absWorkingDir:root, bundle:true,write:false,minify:true,target:'es2020',
    loader:{'.jpg':'dataurl','.glsl':'text'},
    stdin:{contents:`import {setup} from './js/renderer.js'
      setup(document.getElementById('scene')).then(stage=>{
        stage.size(${w*2})
        stage.render(0,true)
        window.ready=true
      })`,resolveDir:root},
    plugins:[{name:'poster-camera',setup(b){
      b.onLoad({filter:/[/]js[/]renderer\.js$/},({path})=>{
        let src=readFileSync(path,'utf8').replace('  size()','  size(3840)')
        if (portrait) src=src
          .replace('32,16/9,.7','32,9/16,.7')
          .replace('const h=w*9/16','const h=w*16/9')
          .replace('sampleFour(small,v,.0018)','sampleFour(small,v,.0028)')
          .replace('d*1.778','d*.5625')
        return {contents:src,loader:'js'}
      })
      b.onLoad({filter:/[/]js[/]camera\.js$/},({path})=>{
        let src=readFileSync(path,'utf8')
        if (portrait) src=src.replace('POSTER=[0,-3,70,1.18,32.25]','POSTER=[0,-2.4,70,5.1,52.5]')
        return {contents:src,loader:'js'}
      })
      b.onLoad({filter:/[/]js[/]scene\.glsl$/},({path})=>{
        let src=readFileSync(path,'utf8')
        if(portrait) src=src.replace('(uv-.5)*.948+.5','(uv-.5)*vec2(.61,.948)+.5')
          .replace('vec2(1.77778,1.)','vec2(.5625,1.)')
        src=src.replace('col*=.64;',`
          col*=.76;
          vec2 beacon=vec2(abs(xy.x)-${portrait?'.227':'.622'},uv.y-(rearY+.013));
          col+=shine(beacon,vec3(.66,.82,1.5))*.81;
          air+=vec3(.04,.12,.54)*glow(beacon.y,.0025)*glow(beacon.x,.19);
        `)
        return {contents:src,loader:'text'}
      })
    }}]
  })).outputFiles[0].text
  const html=`<!doctype html><meta charset="utf-8"><style>
    @font-face{font-family:Han;src:url(bold.otf);font-weight:700}
    *{box-sizing:border-box}
    body{margin:0;width:100vw;height:100vh;background:#030412;overflow:hidden;color:#fff;text-align:center}
    #scene{position:absolute;inset:0;width:200%;height:200%;transform-origin:0 0;transform:scale(.5)}
    .grade{position:absolute;inset:0;background:
      radial-gradient(ellipse at 50% 54%,transparent 42%,#02031828 70%,#01021199 100%),
      linear-gradient(180deg,#05072083,transparent 36%,transparent 71%,#04051baf 100%)}
    .headline,.base{position:absolute;left:0;right:0}
    .headline{top:5.9vh;filter:drop-shadow(0 4px 30px #5b74f266)}
    .eyebrow,.base{display:flex;align-items:center;justify-content:center}
    .eyebrow{font:700 1.45vw/1 "Helvetica Neue",Arial,sans-serif;gap:1.1vw;letter-spacing:.245em;color:#f2f6ff}
    .eyebrow span{width:5.3vw;height:2px;background:linear-gradient(to right,transparent,#ccdcffab)}
    .eyebrow span:last-of-type{transform:rotate(180deg)}
    .eyebrow svg{width:2.36vw;margin-left:-.24em;stroke:currentColor;stroke-width:2.6;fill:none;stroke-linejoin:round}
    h1{width:45vw;margin:1.12vw auto 0;transform:translateX(.71vw);line-height:0}
    h1 svg{width:100%}
    .base{bottom:7.85vh;font:700 1.62vw/1.3 Han;letter-spacing:.32em;gap:1.15vw;color:#e7ecff;
      text-shadow:0 2px 15px #05051a,0 0 40px #5676eeb3}
    .base i{width:7px;height:7px;margin-right:.32em;transform:rotate(45deg);background:#b9d8ff;box-shadow:0 0 21px #aad7ff}
    .base span:last-child{margin-right:-.32em}
    @media(orientation:portrait){
      .headline{top:14.6vh}
      .eyebrow{font-size:3vw;gap:2.1vw}
      .eyebrow svg{width:5vw}
      .eyebrow span{width:9vw}
      h1{width:85.5vw;margin-top:3.6vw;transform:translateX(1.36vw)}
      .base{bottom:16.4vh;font-size:3.5vw;gap:2.3vw}
    }
  </style>
  <canvas id="scene"></canvas><div class="grade"></div>
  ${title}
  <div class="base"><span>五月天</span><i></i><span>舞台视讯</span></div>
  <script>${js.replaceAll(/<\/script/gi,'<\\/script')}</script>`
  writeFileSync(join(root,'.export',w+'.html'),html)
}
