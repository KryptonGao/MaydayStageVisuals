import {setup} from './renderer.js'
import {clamp,CUT,END,chapters} from './score.js'
const $=id=>document.getElementById(id)
const root=$('player'),canvas=$('screen'),intro=$('intro'),audio=$('live')
const slider=$('scrub'),track=slider.parentElement,vol=$('volume'),list=$('chapters')
let stage,initial=true,drag=false,wasPlaying=false,timer,raf=0,last=-1,chapter=-1
const resolutions=[2560,1920,1440,1120]
let widthLimit=resolutions[0],count=0,since=0,startAt=0
const time=seconds=>[Math.floor(seconds/60),Math.floor(seconds%60)].map(v=>String(v).padStart(2,'0')).join(':')
const active=t=>chapters.findLastIndex(([start])=>start<=t)
const getTime=()=>clamp(drag?+slider.value:audio.currentTime,0,END)
function icon(element,code){$(element).querySelector('use').setAttribute('href','#'+code)}
function fail(message){
  $('error').hidden=false
  $('error').textContent=message
}
function controls(){
  const ended=audio.ended||getTime()>=END
  icon('toggle',ended?'again':audio.paused?'play':'pause')
  const title=ended?'重新播放':audio.paused?'播放':'暂停'
  $('toggle').title=title+' (空格)'
  $('toggle').setAttribute('aria-label',title)
}
function sound(){
  const muted=audio.muted||audio.volume===0
  icon('sound',muted?'muted':'vol')
  $('sound').setAttribute('aria-label',muted?'取消静音':'静音')
  $('sound').title=(muted?'取消静音':'静音')+' (M)'
  vol.value=muted?0:audio.volume
  vol.style.setProperty('--vol',+vol.value*100+'%')
}
function wake(){
  clearTimeout(timer)
  root.classList.remove('quiet')
  if(!audio.paused&&!initial&&!drag&&list.hidden)timer=setTimeout(()=>{
    if(!$('bottom').matches(':hover') || matchMedia('(hover: none)').matches) root.classList.add('quiet')
  },2000)
}
function popup(which){
  icon('feedback',which)
  $('feedback').classList.remove('pop')
  void $('feedback').offsetHeight
  $('feedback').classList.add('pop')
}
function resize(){
  if(!stage)return
  stage.size(widthLimit);last=-1
  if(initial)stage.render(0,true)
  else queue()
}
function updateTrack(t){
  if(!drag)slider.value=t
  track.style.setProperty('--p',t/END*100+'%')
  const txt=time(t)
  if($('elapsed').textContent!==txt)$('elapsed').textContent=txt
  const i=active(t)
  if(chapter!==i){
    chapter=i
    $('chapterName').textContent=chapters[i][1]
    Array.from(list.children).forEach((e,n)=>e.classList.toggle('current',n===i))
  }
}
function syncIntro(t){
  const delta=t-intro.currentTime
  if(Math.abs(delta)>(audio.paused?.024:.15)&&(!intro.seeking||audio.paused))intro.currentTime=t
  if(!audio.paused&&!drag) {
    if(intro.paused)intro.play().catch(()=>{})
    const rate=clamp(1+delta*.36,.97,1.03)
    if(Math.abs(rate-intro.playbackRate)>.007)intro.playbackRate=rate
  }else if(!intro.paused)intro.pause()
}
function queue(){if(!raf)raf=requestAnimationFrame(tick)}
function tick(now){
  raf=0
  if(initial||!stage)return
  const t=getTime()
  if(t<CUT){
    intro.style.visibility='visible';syncIntro(t)
  }else{
    if(!intro.paused)intro.pause()
    if(t!==last)stage.render(t)
    intro.style.visibility='hidden'
  }
  updateTrack(t)
  if(t>=END&&!audio.paused)audio.pause()
  if(!audio.paused&&t>=CUT&&t<395.9){
    if(!since)since=now
    count++
    if(now-since>=2500){
      if(!document.hidden&&count*1000/(now-since)<30){
        const next=resolutions.find(w=>w<canvas.width)
        if(next){widthLimit=next;stage.size(widthLimit)}
      }
      count=0;since=now
    }
  }else{since=0;count=0}
  last=t
  if(!audio.paused)queue()
}
function exitCover(){
  if(!initial)return
  initial=false
  root.classList.remove('start')
  $('fromStart').blur();$('fromSong').blur()
}
function seek(t){
  t=clamp(t,0,END)
  if(!stage)return
  exitCover()
  startAt=t;audio.currentTime=t
  if(t<CUT)intro.currentTime=t
  last=-1;queue();wake();controls()
}
function play(at){
  if(!stage)return
  exitCover()
  if(at!==undefined)seek(at)
  else if(audio.ended||getTime()>=END)seek(0)
  if(getTime()<CUT)intro.play().catch(()=>{})
  audio.play().then(()=>{wake();queue()}).catch(err=>{
    if(err.name!=='AbortError')fail('无法播放 Live 音轨。请在 Chrome 或 Safari 中打开完整的 HTML 文件。')
  })
}
function toggle(){
  if(initial){play(0);return}
  if(audio.paused){play();popup('play')}
  else{audio.pause();popup('pause')}
}
function mute(){
  if(+audio.volume===0){audio.volume=1;audio.muted=false}
  else audio.muted=!audio.muted
  sound();wake()
}
function chaptersOpen(next=list.hidden){
  list.hidden=!next
  $('chapter').setAttribute('aria-expanded',String(next))
  wake()
}
function full(){
  if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
  else if(root.requestFullscreen)root.requestFullscreen().catch(()=>{})
  else if(root.webkitRequestFullscreen)root.webkitRequestFullscreen()
}
function startDrag(){
  if(drag)return
  wasPlaying=!audio.paused
  drag=true;audio.pause();wake()
}
function endDrag(){
  if(!drag)return
  drag=false;seek(+slider.value)
  if(wasPlaying&&getTime()<END)play()
}
function hint(e){
  const box=slider.getBoundingClientRect()
  const p=clamp((e.clientX-box.left)/box.width)
  const t=END*p
  $('hint').style.display='block'
  $('hint').value=time(t)+'　'+chapters[active(t)][1]
  const m=$('hint').offsetWidth/2
  $('hint').style.left=clamp(p*box.width,m,box.width-m)+'px'
}
for (const [start,name] of chapters){
  const el=document.createElement('button')
  el.textContent=name
  const stamp=document.createElement('span');stamp.textContent=time(start);el.append(stamp)
  el.onclick=()=>{chaptersOpen(false);play(start)}
  list.append(el)
  if(start){
    const marker=document.createElement('i')
    marker.style.left=start/END*100+'%'
    $('marks').append(marker)
  }
}
$('fromStart').onclick=()=>play(0)
$('fromSong').onclick=()=>play(128.72)
$('toggle').onclick=toggle
$('nextChapter').onclick=()=>play(chapters[(chapter+1)%chapters.length][0])
$('sound').onclick=mute
$('fullscreen').onclick=full
$('chapter').onclick=()=>chaptersOpen()
vol.oninput=()=>{audio.volume=+vol.value;audio.muted=false;sound()}
audio.onvolumechange=sound
audio.onplay=()=>{queue();wake();controls()}
audio.onpause=()=>{intro.pause();queue();wake();controls()}
audio.onended=()=>{controls();queue();wake()}
audio.onseeked=()=>{queue();controls()}
audio.onloadedmetadata=()=>{if(startAt>0&&audio.currentTime<.001)audio.currentTime=startAt}
audio.onerror=()=>fail('未能载入 Live 音轨，请打开完整的单文件 HTML。')
intro.onerror=()=>fail('未能加载开场 VCR，请打开完整的单文件 HTML。')
slider.onpointerdown=e=>{slider.setPointerCapture(e.pointerId);startDrag();hint(e)}
slider.oninput=()=>{if(drag){last=-1;queue()}else seek(+slider.value)}
slider.onpointerup=slider.onpointercancel=slider.onlostpointercapture=endDrag
slider.onpointermove=hint
slider.onpointerleave=()=>{$('hint').style.display='none'}
let singleClick=0
root.addEventListener('click',e=>{
  if(e.target.closest('button,input,#bottom,#chapters'))return
  if(!list.hidden){chaptersOpen(false);return}
  if(e.target.closest('#launch'))return
  if(initial){play(0);return}
  if(e.detail>1){clearTimeout(singleClick);return}
  if(matchMedia('(hover: none)').matches&&root.classList.contains('quiet')){wake();return}
  singleClick=setTimeout(toggle,200)
})
root.addEventListener('dblclick',e=>{
  if(e.target.closest('button,input,#bottom,#chapters'))return
  clearTimeout(singleClick);full()
})
root.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')wake()})
root.addEventListener('focusin',wake)
window.addEventListener('resize',resize)
document.addEventListener('fullscreenchange',()=>{
  const big=!!document.fullscreenElement
  icon('fullscreen',big?'exit':'full')
  $('fullscreen').title=(big?'退出全屏':'全屏')+' (F)'
  $('fullscreen').setAttribute('aria-label',big?'退出全屏':'全屏')
  resize()
})
document.addEventListener('visibilitychange',()=>{
  since=0;count=0
  if(!document.hidden){last=-1;queue()}
})
window.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey||!stage)return
  const k=e.key.toLowerCase()
  if(k===' ' || k==='k') toggle()
  else if(k==='f')full()
  else if(k==='m')mute()
  else if(k==='escape')chaptersOpen(false)
  else if(k==='c'&&!initial)chaptersOpen()
  else if(/^[1-9]$/.test(k)){chaptersOpen(false);play(chapters[+k-1][0])}
  else if(k==='arrowright'||k==='arrowleft')seek(getTime()+(k==='arrowright'?5:-5))
  else if(k==='arrowup'||k==='arrowdown'){
    audio.muted=false;audio.volume=clamp(audio.volume+(k==='arrowup'?.05:-.05))
    wake()
  }else if(k==='home')seek(0)
  else return
  e.preventDefault()
})
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();audio.pause();fail('图形设备连接中断，正在等待浏览器恢复。')})
canvas.addEventListener('webglcontextrestored',()=>{$('error').hidden=true;resize()})
async function init(){
  try{
    stage=await setup(canvas)
    resize()
    root.classList.remove('loading')
    $('fromStart').disabled=$('fromSong').disabled=false
  }catch(e){console.error(e);fail('无法启动 3D 图形。请使用支持 WebGL 2 且已开启硬件加速的浏览器打开。')}
}
init()
