// Export the stage's title state at two independent camera aspect ratios.
const {chromium}=require('playwright-core');
const {readFileSync,mkdirSync}=require('node:fs');
const {join}=require('node:path');
const root=join(__dirname,'../..');
const out=join(root,'导出');
const css=`
*{box-sizing:border-box}
body{overflow:hidden;background:#030204;color:#ffeccc;margin:0}
#sky,.shade{position:absolute;inset:0;width:100%;height:100%}
.shade{background:linear-gradient(0deg,#050104ee,#08020455 12%,transparent 26%,transparent 85%,#0c030537),radial-gradient(ellipse at 50% 56%,transparent 43%,#0c030613 66%,#03010792)}
.head{position:absolute;text-align:center;top:11.75vh;width:100%;filter:drop-shadow(0 3px 16px #1e0503)}
.name,.footer{display:flex;align-items:center;justify-content:center}
.name{font:500 1.29vw/1.35 'Helvetica Neue',sans-serif;letter-spacing:.52em;color:#ffdbad;gap:1.55vw}
.name span{width:6.7vw;height:1px;position:relative;background:linear-gradient(90deg,transparent,#efb773)}
.name span:last-child{transform:rotate(180deg);margin-left:-.52em}
.name span:after,.footer i{content:"";display:block;width:16px;height:21px;background:#ffe5be;clip-path:polygon(50% 0,58% 40%,100% 50%,58% 60%,50% 100%,42% 60%,0 50%,42% 40%)}
.name span:after{position:absolute;right:-7px;top:-10px}
h1{font:700 9.25vw/1.2 "Songti SC",STSong,serif;letter-spacing:.19em;padding-left:.19em;margin:1.09vw 0 .9vw;background:linear-gradient(172deg,#fffaf1 30%,#fff0d3 52%,#f0ae64 79%);background-clip:text;-webkit-text-fill-color:transparent}
.en{font:normal 1.78vw/1.2 Baskerville,serif;letter-spacing:.45em;padding-left:.45em;color:#ffdbb0}
.footer{position:absolute;width:100%;bottom:8%;font:500 1.44vw/1.25 "PingFang SC",sans-serif;letter-spacing:.32em;padding-left:.32em;gap:1.55vw;color:#ffeace;text-shadow:0 1px 6px #130000,0 2px 16px #140100,0 0 26px #140100}
.footer i{margin-left:-.32em}
@media(orientation:portrait){
.head{top:20%}
.name{font-size:2.95vw;gap:2.9vw}
.name span{width:12vw}
h1{font-size:17.4vw;letter-spacing:.16em;padding-left:.16em;margin:3.4vw 0 3.0vw}
.en{font-size:3.48vw}
.footer{font-size:3.4vw;bottom:14.8%;gap:2.75vw}
}`;
async function main(){
  mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
  try{
    for(const [width,height,dir] of [[1920,1080,'横'],[1080,1920,'竖']]){
      const vert=height>width;
      const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
      page.on('pageerror',e=>console.error(e));
      await page.setContent(`<!DOCTYPE html><html lang="zh-CN"><meta charset="UTF-8"><style>${css}</style>
       <canvas id="sky"></canvas><div class="shade"></div>
       <div class="head"><div class="name"><span></span>MAYDAY<span></span></div>
       <h1>诺亚方舟</h1><div class="en">NOAH’S ARK</div></div>
       <div class="footer">五月天<i></i>舞台视讯</div></html>`);
      let code=['score','timeline','ocean','magma','scenes','particles','stage']
        .map(f=>readFileSync(join(root,f+'.js'),'utf8')).join('\n;\n')
        .replace('width=unit*16;canvas.height=height=unit*9;',`width=${width*2};canvas.height=height=${height*2};`)
        .replace('const float AR=16./9.;',`const float AR=${width}./${height}.;`)
        .replace('preserveDrawingBuffer:false','preserveDrawingBuffer:true')
        .replace('seaY=-.234','seaY=-.318')
        .replace('arkSize=.33','arkSize='+(vert?'.421':'.64'))
        .replace('fire=.86','fire=.97')
        .replace('if(uArk.x>0.){',`
          // A sliver of the rising sun behind the vessel.
          vec2 v=p-vec2(0.,horizon()-.023);
          float radius=${vert?'.238':'.365'};
          float rim=length(v)-radius;
          float clip=smoothstep(.0,.006,v.y-.023);
          vec3 light=vec3(1.,.50,.165)*(.82*exp(-abs(rim)*290.)+.38*exp(-abs(rim)*34.));
          light+=vec3(1.,.21,.035)*(.82*exp(-abs(rim)*10.)+.42)*smoothstep(.002,-.002,rim);
          col+=light*clip*exp(-3.8*v.y);
          if(v.y<.023){
            float z=.023-v.y;
            float wake=field(vec2(v.x*16.,z*174.))-.48;
            float w=uArk.z*(.36-.24*z)+wake*(.08+z*.7);
            float shadow=(1.-smoothstep(w-.022,w+.025,abs(v.x)))*exp(-z*14.);
            col*=1.-.94*shadow;
          }
          if(uArk.x>0.){`)
        .replace('smoothstep(.002,-.002,rim)','(1.-smoothstep(-.002,.002,rim))')
        .replace('draw(1,2750)','draw(1,8700)');
      await page.addScriptTag({content:code});
      await page.evaluate((t)=>{
        const c=document.querySelector('canvas');
        const stage=makeStage(c);
        stage.render(t,true);
        const gl=c.getContext('webgl2');gl.finish();
        if(gl.getError()!==gl.NO_ERROR)throw Error('Stage failed');
        return document.fonts.ready.then(()=>true);
      },vert?6.5:4.5);
      const path=join(out,`诺亚方舟-${dir}版封面-${width}x${height}.jpg`);
      await page.screenshot({path,quality:98});
      console.log(path);await page.close();
    }
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1});
