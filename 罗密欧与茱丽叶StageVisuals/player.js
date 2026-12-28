(() => {
"use strict";
// From the supplied LRC. Keep a local copy here so double-click playback also works offline.
const words = [
  [4.58, "而没有轰轰烈烈剧情"],
  [7.96, "而没有朱门恩怨背景"],
  [11.43, "但是在两人眼里"],
  [14.06, "心底反复的天地"],
  [32.67, "而开始总是一场沉迷"],
  [36.07, "而我在你家楼下等你"],
  [39.46, "于是我糊涂说出一句"],
  [43.2, "不能没有你"],
  [46.57, "唱过了一首又一首插曲"],
  [49.96, "枕头之上的漫长旅行"],
  [53.5, "我已经开始有点忘记"],
  [57.14, "当初的原因"],
  [59.64, "有一种狂热让我们生病"],
  [63.32, "一场华丽而快乐的病"],
  [66.82, "睁开了双眼看不到东西"],
  [70.29, "Oh Yeah"],
  [74.62, "其实是莎翁一场诡计"],
  [77.97, "故事的终点不是殉情"],
  [81.48, "被困在童话之外我和你"],
  [85.12, "要往哪里去"],
  [88.42, "而爱情本来就是种考验"],
  [92.0, "当耗尽所有激情与好奇"],
  [95.5, "上天给人们一些小甜蜜"],
  [99.06, "和一卡车难题"],
  [101.75, "有一种狂热"],
  [103.49, "让我们生病"],
  [105.38, "一场华丽而快乐的病"],
  [108.84, "睁开了双眼"],
  [110.71, "看不到东西"],
  [112.4, "Oh Yeah"],
  [115.7, "有一个漩涡"],
  [117.59, "让我们躲避"],
  [119.43, "真实世界"],
  [121.04, "有什么刺激"],
  [122.87, "闭上了双眼"],
  [124.59, "却看到了你"],
  [126.42, "Oh Yeah"],
  [157.9, "有一种狂热"],
  [159.53, "让我们生病"],
  [161.45, "一场华丽而快乐的病"],
  [164.91, "睁开了双眼"],
  [166.72, "看不到东西"],
  [168.5, "Oh Yeah"],
  [171.75, "有一个漩涡"],
  [173.65, "让我们躲避"],
  [175.46, "真实世界"],
  [177.19, "有什么刺激"],
  [178.87, "闭上了双眼"],
  [180.71, "却看到了你"],
  [182.5, "Oh Yeah"],
  [186.9, "多希望世界就快要消失"],
  [190.06, "好让我俩享受没有明天"],
  [193.59, "即使是电光石火幻觉"],
  [197.34, "罗密欧与茱丽叶"]
];
const $=id=>document.getElementById(id);
const theater=$("theater"),stage=$("stage"),bar=$("bar"),song=$("song"),canvas=$("visual");
const play=$("play"),seek=$("seek"),now=$("now"),total=$("total"),captions=$("lyrics");
const volume=$("volume"),mute=$("mute"),full=$("full"),line=$("line"),message=$("message");
const panorama=new URLSearchParams(location.search).get("screen")==="3840x480";
if(panorama){
  document.documentElement.classList.add("panorama");
  document.title+=" · 3840 × 480";
  canvas.setAttribute("aria-label","罗密欧与茱丽叶 · 8:1 舞台视讯");
}
const fmt=t=>Math.floor(t/60)+":"+String(Math.floor(t%60)).padStart(2,"0");
const limit=t=>Math.max(0,Math.min(duration,t));
let show, raf=0, idle=0, duration=SONG_SYNC.duration;
let poster=true, lyricsOn=false, adjusting=false, frameTime=-1, quality=1, lastStamp=0, slow=0;
const fail=error=>{
  message.textContent=error.message||error;
  message.hidden=false;
  song.pause();
};
function fit(){
  const target=Math.min(innerWidth,innerHeight*16/9)*(devicePixelRatio||1);
  show.resize(panorama?3840:Math.min(2560,Math.max(960,target))*quality);
  requestFrame();
}
function startRenderer(){
  try{
    show=new Concert(canvas,{wide:panorama});
    show.reducedFlashes=$("flash").getAttribute("aria-pressed")==="true";
    message.hidden=true;
    fit();
  }catch(e){fail(e); console.error(e);}
}
function draw(stamp){
  raf=0;
  let t=song.currentTime;
  if(!show||show.g.gl.isContextLost())return;
  show.render(t,poster);
  frameTime=t;
  updateText(t);
  if(!song.paused && !song.ended && !document.hidden){
    // Use audio time exclusively. Reduce pixel count if the display misses sustained frames.
    if(lastStamp && stamp-lastStamp>27 && stamp-lastStamp<230)slow++;
    else slow=Math.max(0,slow-.35);
    lastStamp=stamp;
    if(!panorama&&slow>18&&show.g.w>1200){
      slow=0;quality*=.8;fit();
    }
    requestFrame();
  }else{lastStamp=0;}
}
function requestFrame(){if(!raf)raf=requestAnimationFrame(draw);}
function updateText(t){
  if(now.textContent!==fmt(t))now.textContent=fmt(t);
  seek.value=t;
  seek.style.setProperty("--filled",100*t/duration+"%");
  let active="";
  if(lyricsOn && !poster){
    for(let [time,text] of words){
      if(time>t+.035)break;
      if(t-time<5.35)active=text;
    }
    if((t>=18.62 && t<32.67) || (t>=130.73 && t<157.9) || t>=199.69)active="";
  }
  if(active!==line.textContent)line.textContent=active;
}
function label(el,text,key){
  el.setAttribute("aria-label",text);
  el.title=text+"（"+key+"）";
}
function reveal(){
  clearTimeout(idle);
  theater.classList.remove("clean");
  if(!song.paused&&!adjusting)idle=setTimeout(hide,1750);
}
function hide(){
  if(!song.paused&&!adjusting)theater.classList.add("clean");
}
function setPoster(v){
  poster=v;
  theater.classList.toggle("poster",v);
  requestFrame();
}
function playing(v){
  theater.classList.toggle("running",v);
  label(play,v?"暂停":"播放","空格");
  if(v){setPoster(false); if(document.activeElement===play)play.blur();}
  reveal();
  requestFrame();
}
function toggle(){
  if(!song.paused){song.pause();return;}
  if(!show||show.g.gl.isContextLost())return;
  if(song.ended || song.currentTime>=duration-.01)song.currentTime=0;
  song.play().catch(e=>{
    if(e.name!=="AbortError")fail("无法播放音源。请确认 MP3 和网页保存在同一目录。");
  });
}
function go(t){
  if(!Number.isFinite(t))return;
  song.currentTime=limit(t);
  setPoster(t<=0&&song.paused);
  updateText(song.currentTime);
  reveal();
}
function toggleFlashes(){
  if(!show)return;
  const reduced=show.reducedFlashes=!show.reducedFlashes;
  $("flash").setAttribute("aria-pressed",reduced);
  label($("flash"),reduced?"恢复现场闪烁":"减弱闪烁","R");
  requestFrame();
  reveal();
}
function toggleLyrics(){
  lyricsOn=!lyricsOn;
  captions.setAttribute("aria-pressed",lyricsOn);
  label(captions,lyricsOn?"隐藏歌词":"显示歌词","L");
  updateText(song.currentTime);
  reveal();
}
function audioUI(){
  let v=song.muted?0:song.volume;
  mute.classList.toggle("muted",v===0);
  label(mute,v===0?"取消静音":"静音","M");
  volume.value=v;
  volume.style.setProperty("--filled",100*v+"%");
}
function toggleMute(){
  if(song.volume===0){song.volume=.8;song.muted=false;}
  else song.muted=!song.muted;
  reveal();
}
function isFull(){return document.fullscreenElement||document.webkitFullscreenElement;}
async function toggleFull(){
  try{
    if(isFull())await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
    else await (theater.requestFullscreen||theater.webkitRequestFullscreen).call(theater);
  }catch(e){console.warn(e);}
  reveal();
}
function fullscreenUI(){
  theater.classList.toggle("wide",!!isFull());
  label(full,isFull()?"退出全屏":"全屏","F");
  fit();
}
if(!theater.requestFullscreen&&!theater.webkitRequestFullscreen)full.style.display="none";
document.addEventListener("fullscreenchange",fullscreenUI);
document.addEventListener("webkitfullscreenchange",fullscreenUI);
function metadata(){
  if(Number.isFinite(song.duration)){
    duration=song.duration;
    total.textContent=fmt(duration);
    seek.max=duration;
  }
}
song.addEventListener("loadedmetadata",metadata);
song.addEventListener("durationchange",metadata);
song.addEventListener("play",()=>playing(true));
song.addEventListener("pause",()=>playing(false));
song.addEventListener("ended",()=>{setPoster(true);label(play,"重播","空格");});
song.addEventListener("seeked",requestFrame);
song.addEventListener("timeupdate",()=>{if(!document.hidden && Math.abs(frameTime-song.currentTime)>.12)requestFrame();});
song.addEventListener("volumechange",audioUI);
song.addEventListener("error",()=>fail("无法读取《罗密欧与茱丽叶.mp3》。请将音源与网页放在同一文件夹。"));
seek.addEventListener("input",()=>go(+seek.value));
seek.addEventListener("pointermove",e=>{
  const box=seek.getBoundingClientRect();
  const x=Math.min(box.width,Math.max(0,e.clientX-box.left));
  $("hoverTime").style.left=x+"px";
  $("hoverTime").textContent=fmt(duration*x/box.width);
});
volume.addEventListener("input",()=>{song.volume=Number(volume.value);song.muted=false;});
play.addEventListener("click",toggle);
captions.addEventListener("click",toggleLyrics);
$("flash").addEventListener("click",toggleFlashes);
mute.addEventListener("click",toggleMute);
full.addEventListener("click",toggleFull);
stage.addEventListener("click",e=>{
  if(e.detail>1)return;
  if(e.pointerType==="touch"&&!song.paused&&theater.classList.contains("clean")){reveal();return;}
  toggle();
});
stage.addEventListener("dblclick",()=>{toggle(); toggleFull();});
bar.addEventListener("pointerdown",()=>{adjusting=true;reveal();});
function release(){
  if(!adjusting)return;
  adjusting=false;
  reveal();
}
window.addEventListener("pointerup",release);
window.addEventListener("pointercancel",release);
bar.addEventListener("focusin",reveal);
theater.addEventListener("pointermove",e=>{if(e.pointerType!=="touch")reveal();});
theater.addEventListener("pointerleave",e=>{if(e.pointerType==="mouse")hide();});
document.addEventListener("keydown",e=>{
  if(e.altKey||e.metaKey||e.ctrlKey)return;
  const k=e.key.toLowerCase();
  if(e.repeat&&[" ","k","l","f","m","r"].includes(k)){e.preventDefault();return;}
  switch(k){
    case " ":case "k":toggle();break;
    case "arrowleft":go(song.currentTime-(e.shiftKey?10:5));break;
    case "arrowright":go(song.currentTime+(e.shiftKey?10:5));break;
    case "home":go(0);break;
    case "arrowup":case "arrowdown":
      song.muted=false;song.volume=Math.max(0,Math.min(1,song.volume+(k==="arrowup"?.05:-.05)));reveal();break;
    case "f":toggleFull();break;
    case "l":toggleLyrics();break;
    case "r":toggleFlashes();break;
    case "m":toggleMute();break;
    case "h":theater.classList.toggle("clean");break;
    default:return;
  }
  e.preventDefault();
});
document.addEventListener("visibilitychange",()=>{lastStamp=0;if(!document.hidden)requestFrame();});
window.addEventListener("resize",()=>{if(show)fit();});
canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();song.pause();});
canvas.addEventListener("webglcontextrestored",startRenderer);
metadata();audioUI();startRenderer();
})();
