'use strict';
(() => {
 const el = id => document.getElementById(id);
 const audio = el('music'), canvas = el('film'), root = document.body.classList;
 const scrub = el('scrub'), volume = el('volume'), play = el('play');
 const sections=[[0,'地球'],[60.648,'浪花'],[103.388,'雷云'],[159.278,'漩涡'],[185.58,'巨浪'],[202.758,'朝霞']];
 const max=n=>Math.min(Number(scrub.max),Math.max(0,n));
 const clock=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');
 let stage, lastFrame=-1, timer, lyrics=false, dragging=false, previousFrame=0;
 const status = message=>{el('status').textContent=message};
 const label=(item,text,key)=>{
   item.setAttribute('aria-label',text);
   item.title=text+'（'+key+'）';
 };
 const hide=()=>{if(!audio.paused&&!dragging)root.add('idle')};
 function show(delay=2050){
   root.remove('idle');
   clearTimeout(timer);
   if(!audio.paused)timer=setTimeout(hide,delay);
 }
 function caption(t){
   let i=lines.findLastIndex(line=>line[0]-.17<=t);
   if(!lyrics||i<0){el('caption').textContent='';return}
   const [start,text]=lines[i];
   let end=lines[i+1]?.[0]??267.63;
   if(end-start>10)end=start+9.35;
   const opacity=Math.max(0,Math.min(1,(t-start+.17)/.23,(end-t-.045)/.27));
   const line=text.replaceAll(' ','　');
   if(el('caption').textContent!==line)el('caption').textContent=line;
   el('caption').style.opacity=opacity;
 }
 function draw(t=audio.currentTime){
   if(!stage)return;
   stage.render(t);
   lastFrame=t;
   scrub.value=t;
   el('rail').style.setProperty('--p',t/Number(scrub.max)*100+'%');
   el('elapsed').textContent=clock(t);
   scrub.setAttribute('aria-valuetext',clock(t));
   caption(t);
 }
 function tick(now){
   if(audio.paused||!stage)return;
   if(now-previousFrame>=15.9&&lastFrame!==audio.currentTime){
     previousFrame=now;
     draw();
   }
   requestAnimationFrame(tick);
 }
 async function toggle(){
   if(!stage)return;
   if(!audio.paused){audio.pause();return}
   if(audio.ended||audio.currentTime>=Number(scrub.max)-.01)audio.currentTime=0;
   try{
     await audio.play();
     status('');
   }catch(e){if(e.name!=='AbortError')status('音频无法播放，请确认同目录下的 MP3 可以打开。')}
 }
 function seek(time){
   if(!stage)return;
   root.remove('ended');
   root.toggle('poster',time===0&&audio.paused);
   label(play,audio.paused?'播放':'暂停','空格');
   audio.currentTime=max(time);
   draw(max(time));
   show();
 }
 function toggleLyrics(){
   lyrics=!lyrics;
   el('cc').setAttribute('aria-pressed',String(lyrics));
   caption(audio.currentTime);
 }
 function full(){
   if(document.fullscreenElement)document.exitFullscreen();
   else if(document.webkitFullscreenElement)document.webkitExitFullscreen();
   else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>{});
   else document.documentElement.webkitRequestFullscreen?.();
 }
 function syncFull(){
   const enabled=!!(document.fullscreenElement||document.webkitFullscreenElement);
   root.toggle('full',enabled);
   label(el('full'),enabled?'退出全屏':'全屏','F');
   show(900);
 }
 function syncVolume(){
   const muted=audio.muted||audio.volume===0;
   root.toggle('muted',muted);
   label(el('mute'),muted?'取消静音':'静音','M');
   volume.value=muted?0:audio.volume;
   volume.style.setProperty('--volume',volume.value*100+'%');
 }
 audio.addEventListener('play',()=>{
   root.remove('poster','ended');
   root.add('playing');
   label(play,'暂停','空格');
   show(650);
   requestAnimationFrame(tick);
 });
 audio.addEventListener('pause',()=>{
   root.remove('playing');
   label(play,'播放','空格');
   show();draw();
 });
 audio.addEventListener('ended',()=>{
   root.add('ended','poster');
   label(play,'重新播放','空格');
   stage.render(0);
   show();
 });
 audio.addEventListener('durationchange',()=>{
   if(Number.isFinite(audio.duration)){
     scrub.max=audio.duration;
     el('length').textContent=clock(audio.duration);
   }
 });
 audio.addEventListener('error',()=>status('无法读取同目录下的《少年他的奇幻漂流》MP3。'));
 audio.addEventListener('volumechange',syncVolume);
 el('mute').onclick=()=>{
   if(!audio.volume){audio.volume=.6;audio.muted=false}
   else audio.muted=!audio.muted;
 };
 volume.oninput=()=>{audio.volume=+volume.value;audio.muted=false};
 el('cc').onclick=toggleLyrics;
 el('full').onclick=full;
 play.onclick=toggle;
 canvas.onclick=e=>{if(e.detail<2)toggle()};
 canvas.ondblclick=()=>{toggle();full()};
 document.addEventListener('fullscreenchange',syncFull);
 document.addEventListener('webkitfullscreenchange',syncFull);
 document.addEventListener('pointermove',()=>show());
 document.addEventListener('pointerdown',e=>{dragging=true;show()});
 document.addEventListener('pointerup',()=>{dragging=false;show(1300)});
 document.addEventListener('pointercancel',()=>{dragging=false;show()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&stage)draw()});
 document.addEventListener('mouseleave',hide);
 sections.slice(1).forEach(([time])=>{
   const tick=document.createElement('i');
   tick.style.left=time/275.577*100+'%';
   el('ticks').append(tick);
 });
 scrub.oninput=()=>seek(+scrub.value);
 scrub.onpointermove=e=>{
   const rect=scrub.getBoundingClientRect();
   const n=max((e.clientX-rect.x)/rect.width*Number(scrub.max));
   const hint=el('hint');
   hint.style.left=Math.max(0,Math.min(rect.width,e.clientX-rect.x))+'px';
   hint.textContent=sections.findLast(([time])=>time<=n)[1]+'　'+clock(n);
 };
 document.addEventListener('keydown',e=>{
   if(e.metaKey||e.ctrlKey||e.altKey)return;
   const k=e.key.toLowerCase();
   if(k===' '||k==='k'){if(!e.repeat)toggle()}
   else if(k==='f')full();
   else if(k==='l'||k==='c')toggleLyrics();
   else if(k==='m'){el('mute').click();show()}
   else if(k==='arrowright'||k==='arrowleft'){
     seek(audio.currentTime+(k==='arrowleft'?-1:1)*(e.shiftKey?1:5));
   }else if(k==='arrowup'||k==='arrowdown'){
     audio.volume=Math.min(1,Math.max(0,audio.volume+(k==='arrowup'?.05:-.05)));
     audio.muted=false;show();
   }else if(k==='home')seek(0);
   else if(/^[1-6]$/.test(k))seek(sections[Number(k)-1][0]);
   else if(k==='tab'){show();return}
   else return;
   e.preventDefault();
 });
 canvas.addEventListener('webglcontextlost',e=>{
   e.preventDefault();stage=null;audio.pause();play.disabled=true;status('画面恢复中…');
 });
 canvas.addEventListener('webglcontextrestored',init);
 async function init(){
   try{
     if(location.protocol==='file:'&&!window.embedded){
       await new Promise((ok,fail)=>{
         const tag=document.createElement('script');
         tag.src='assets/local.js';
         tag.onload=ok;tag.onerror=fail;document.head.append(tag);
       });
     }
     stage=await makeStage(canvas);
     draw();
     root.remove('waiting');
     status('');
     play.disabled=false;
     syncVolume();
   }catch(error){
     console.error(error);
     status(error.message?.includes('WebGL')?error.message:'画面载入失败，请用开启硬件加速的 Chrome 浏览器打开。');
   }
 }
 let resizeTimer;
 window.addEventListener('resize',()=>{
   clearTimeout(resizeTimer);
   resizeTimer=setTimeout(()=>{
     if(!stage)return;
     stage.resize(Math.min(1920,Math.max(1024,canvas.clientWidth*devicePixelRatio)));
     if(audio.paused){
       if(audio.ended)stage.render(0);
       else draw();
     }
   },150);
 });
 init();
})();
