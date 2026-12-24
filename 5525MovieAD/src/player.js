import {createRenderer,load,clip} from './core'
import {cover,film,duration} from './film'

const el=q=>document.querySelector(q)
const main=el('main'), sound=el('audio'), rail=el('input'), screen=el('canvas')
const bar=el('#bar'),go=el('#go'),clock=el('output'),mute=el('#mute')
let mode='loading',player,size=1920,last=0,slow=0
let frozen='idle',dragId=null,overBar=false,hideTimer
let ceiling=1920,stable=0,resizeTimer,previewPending=false
// The movie lives inside a 16:9 viewport, even in fullscreen or portrait.
function resizeMovie(width){
 size=width;last=0;stable=0;slow=0
 player.resize(width)
}
function measure(){
 ceiling=clip(Math.round(main.getBoundingClientRect().width*devicePixelRatio/16)*16,1280,1920)
 if(size===ceiling)return
 resizeMovie(ceiling)
 // Changing a WebGL buffer clears its contents. A paused film has no
 // upcoming playback frame to replace it.
 if(mode==='loading')return
 render(dragId!==null?+rail.value:mode==='idle'?performance.now()*.001:sound.currentTime)
}
function queueMeasure(){
 clearTimeout(resizeTimer);resizeTimer=setTimeout(measure,135)
}
function quality(dt){
 slow=slow*.94+.06*Math.min(120,dt)
 if(slow>39&&size>1120)resizeMovie(Math.max(1120,size-256))
 // Let quiet shots restore detail after a heavy scene. Wait for sustained
 // headroom to avoid alternating between two resolutions on every beat.
 stable=slow<27?stable+dt:0
 if(stable>3500&&size<ceiling)resizeMovie(Math.min(ceiling,size+256))
}
function showControls(){
 if(mode!=='playing'&&mode!=='paused')return
 main.classList.add('controls')
 clearTimeout(hideTimer)
 if(mode==='playing'&&!overBar&&dragId===null){
  hideTimer=setTimeout(()=>main.classList.remove('controls'),2600)
 }
}
function progress(t){
 if(dragId===null)rail.value=t
 rail.style.setProperty('--played',100*t/duration+'%')
 const text=[Math.floor(t/60),Math.floor(t%60)].map(n=>('0'+n).slice(-2)).join(':')
 if(clock.value!==text)clock.value=text
}
function render(t){
 if(!player)return
 if(mode==='idle')cover(t)
 else film(t)
 player.draw()
}
function full(){
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
 else if(main.requestFullscreen)main.requestFullscreen().catch(()=>{})
 else if(main.webkitRequestFullscreen)main.webkitRequestFullscreen()
}
function toggleMute(){
 sound.muted=!sound.muted
 showControls()
}
function volumeState(){
 mute.setAttribute('aria-pressed',String(sound.muted))
 mute.title=sound.muted?'取消静音 (M)':'静音 (M)'
}
function status(state){
 mode=state
 main.className='ready '+state
 go.setAttribute('aria-label',state==='playing'?'暂停':'继续播放')
 if(state==='idle'){
  if(size!==ceiling)resizeMovie(ceiling)
  clearTimeout(hideTimer);overBar=false;dragId=null
 }else{
  progress(sound.currentTime);showControls()
 }
 last=0; slow=0; stable=0
}
function seek(t){
 t=clip(t,0,duration-.03)
 if(sound.readyState!==0)sound.currentTime=t
 progress(t)
 showControls()
 render(t)
}
function play(){
 sound.play().catch(e=>{
  if(e.name==='AbortError')return
  status('paused');el('#err').textContent='音轨未能加载，请重新播放。'
 })
}
function toggle(){
 if(!player||mode==='loading'||dragId!==null)return
 el('#err').textContent=''
 if(mode==='playing'){
  sound.pause();status('paused');render(sound.currentTime)
 }else{
  if(mode==='idle')sound.currentTime=0
  status('playing')
  play()
 }
}
// Sound is the only timebase. A dropped frame never shifts a later cut.
function tick(ms){
 requestAnimationFrame(tick)
 if(mode==='loading'||!player||document.hidden)return
 if(dragId!==null){
  // A high-frequency pointing device can deliver several positions
  // within one refresh interval. Draw only the most recent one.
  if(previewPending){render(+rail.value);previewPending=false}
  return
 }
 if(mode==='paused'||(mode==='idle'&&ms-last<33))return
 if(mode==='playing'&&last)quality(ms-last)
 last=ms
 const t=mode==='idle'?ms/1000:sound.currentTime
 if(mode==='playing')progress(t)
 render(t)
}
function controls(){
 main.addEventListener('click',e=>{if(!e.target.closest('#bar'))toggle()})
 el('#full').onclick=full;go.onclick=toggle;mute.onclick=toggleMute
 sound.addEventListener('volumechange',volumeState)
 volumeState()
 document.addEventListener('pointermove',showControls,{passive:true})
 document.addEventListener('pointerdown',showControls,{passive:true})
 document.addEventListener('fullscreenchange',()=>{
  el('#full').title=document.fullscreenElement?'退出全屏 (F)':'全屏 (F)'
  showControls();queueMeasure()
 })
 window.addEventListener('resize',queueMeasure)
 document.addEventListener('visibilitychange',()=>{last=0;stable=0})
 bar.onpointerenter=e=>{overBar=e.pointerType==='mouse';showControls()}
 bar.onpointerleave=()=>{overBar=false;showControls()}
 // During a drag the slider owns the picture. Seek the audio once on release.
 rail.onpointerdown=e=>{
  if(e.button!==0||dragId!==null)return
  dragId=e.pointerId;previewPending=false
  sound.pause()
  showControls()
 }
 rail.oninput=()=>{
  if(dragId===null){seek(+rail.value);return}
  progress(+rail.value);previewPending=true
 }
 function finishDrag(e){
  if(dragId===null||(e.pointerId!=null&&dragId!==e.pointerId))return
  dragId=null;previewPending=false;last=0
  seek(+rail.value)
  if(mode==='playing')play()
 }
 window.addEventListener('pointerup',finishDrag,true)
 window.addEventListener('pointercancel',finishDrag,true)
 window.addEventListener('blur',finishDrag)
 // Keep the transport consistent if the browser or system media keys pause the soundtrack.
 sound.onpause=()=>{
  if(mode==='playing'&&dragId===null&&!sound.ended&&sound.paused)status('paused')
 }
 sound.onplaying=()=>{
  if(mode==='paused'&&dragId===null&&!sound.paused)status('playing')
 }
 sound.onended=()=>{
  status('idle');main.classList.add('replay');el('#start b').textContent='重新播放'
  el('#start').setAttribute('aria-label','重新播放预告片')
 }
 document.addEventListener('keydown',e=>{
  if(e.metaKey||e.altKey||e.ctrlKey||dragId!==null)return
  if(e.key===' '||e.code==='KeyK'){
   e.preventDefault()
   if(!e.repeat)toggle()
  }else if(e.code==='KeyF'&&!e.repeat)full()
  else if(e.code==='KeyM'&&!e.repeat)toggleMute()
  else if(mode!=='idle'&&['ArrowLeft','ArrowRight','Home'].includes(e.key)){
   e.preventDefault();seek(e.key==='Home'?0:sound.currentTime+(e.key==='ArrowRight'?5:-5))
  }
 })
 screen.addEventListener('webglcontextlost',e=>{
   e.preventDefault();frozen=mode
   sound.pause();status('paused')
   el('#err').textContent='正在恢复画面…'
 })
 screen.addEventListener('webglcontextrestored',()=>{
   el('#err').textContent=''
   if(frozen==='idle'){status('idle');render(0);return}
   seek(sound.currentTime)
   if(frozen==='playing')toggle()
 })
 window.__seek=t=>{sound.pause();status('paused');seek(t);main.className='ready playing'}
 window.__cover=()=>{sound.pause();status('idle');render(0)}
}
async function start(){
 await load()
 player=createRenderer(screen)
 // Compile the different pipelines and upload the large textures while the screen is hidden.
 player.resize(288)
 for(const t of [
  .22,.81,1.22,1.67,2.03,3.5,7.1,10,12.46,15,16.37,22,29,31.5,36.4,37.96,40,42,42.58,
  44,47.4,51,52.32,54,55.24,58,61,62.54,64.2,65.88,69.8,72,77.9,79,79.7,82.29,86,90,97.72,
  105,110,125,126,132,134,139,142.36,143.1,143.67,147,155,162,173.01,174.68
 ]){
  film(t);player.draw()
 }
 size=288;measure()
 status('idle');render(0);controls()
 requestAnimationFrame(tick)
}
start().catch(err=>{
 console.error(err);el('#loading').remove()
 el('#err').textContent='画面加载失败，请使用支持硬件加速的浏览器。'
})
