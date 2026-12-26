(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const player=$('player'),song=$('song'),progress=$('progress'),screen=$('screen'),stage=$('stage');
  const format=seconds=>[Math.floor(seconds/60),Math.floor(seconds%60)].map(x=>String(x).padStart(2,'0')).join(':');
  const message=err=>{console.error(err);$('notice').textContent=err.message||err;$('notice').hidden=false};
  let renderer,redraw=true,limit=2560,showLyrics=false,cover=true,drag=false,resume=false;
  let timer,raf,stamp=0,prev=0,frames=0,slow=0;
  let firstFrame=null,returnAt=null;
  const start=performance.now();
  function display(t){
    if(!drag)progress.value=t;
    progress.style.setProperty('--p',t/progress.max*100+'%');
    $('elapsed').textContent=format(t);
    progress.setAttribute('aria-valuetext',format(t));
    let a=0,line='';
    if(showLyrics&&!cover) {
      const list=Score.lyrics,index=list.findLastIndex(v=>t>=v[0]-.09);
      if(index>=0){
        const [inTime,text]=list[index],outTime=list[index+1]?.[0]||302;
        line=text;
        a=Score.ease((t-inTime+.09)/.23)*Score.ease((outTime-t-.08)/.19);
      }
    }
    const cap=$('caption');
    // 尾奏的小石沿上下边缘离场，最后三句放在主石之间的留白。
    cap.classList.toggle('coda',t>=277 && t<293);
    if(cap.textContent!==line)cap.textContent=line;
    cap.style.opacity=a;
  }
  function resize(){
    if(!renderer)return;
    renderer.resize(limit);redraw=true;
  }
  function animate(now) {
    const playing=!song.paused && !drag;
    const t=drag?+progress.value:song.currentTime;
    if(redraw || playing || (cover&&now-stamp>31)) {
      if(cover){
        renderer.render(4+(now-start)*.0006,true,returnAt===null?1:Score.ease((now-returnAt)/850));
      }else if(firstFrame!==null&&t<.75){
        renderer.render(firstFrame+t*.6,true,1-Score.ease(t/.75));
      }else{
        firstFrame=null;
        renderer.render(t);
      }
      if(!cover)display(t);
      stamp=now;redraw=false;
    }
    if(playing&&prev) {
      const ms=now-prev;
      if(ms<155) {frames++;if(ms>28)slow++;}
      if(frames===80){
        if(slow>25&&limit>1152){
          limit=Math.max(1152,Math.round(Math.min(renderer.w,limit)*.8/16)*16);resize();
        }
        slow=frames=0;
      }
    }
    prev=playing?now:0;
    raf=requestAnimationFrame(animate);
  }
  function init(){
    try {
      renderer=new Stage(stage);
      resize();animate(performance.now());
    } catch(error){message(error);}
  }
  function ui(){
    player.classList.add('visible');
    clearTimeout(timer);
    if(!song.paused&&!drag)timer=setTimeout(()=>{
      if(!drag && !$('controls').matches(':hover'))player.classList.remove('visible');
    },2100);
  }
  function setCover(v){
    cover=v;player.classList.toggle('cover',v);
    $('start').tabIndex=v?0:-1;
    $('controls').inert=v;
    redraw=true;
  }
  function state(){
    const b=song.paused;
    player.classList.toggle('paused',b);player.classList.toggle('playing',!b);
    const label=b?'播放':'暂停';
    $('play').title=label+' (空格)';$('play').setAttribute('aria-label',label);
    redraw=true;
    if(b)ui();
  }
  function play(){
    if(song.ended)song.currentTime=0;
    const opening=cover;
    if(opening) firstFrame=4+(performance.now()-start)*.0006;
    setCover(false);
    song.play().catch(e=>{
      if(e.name==='AbortError')return;
      if(opening)setCover(true);
      message('无法播放。请确认「仓颉.mp3」和网页在同一目录。');
    });
    if(opening)player.classList.remove('visible');
    else ui();
  }
  function toggle(){
    if(drag)return;
    song.paused?play():song.pause();
  }
  function lyrics(){
    showLyrics=!showLyrics;
    $('lyrics').setAttribute('aria-pressed',showLyrics);
    $('lyrics').title=(showLyrics?'隐藏':'显示')+'歌词 (L)';
    redraw=true;
  }
  function sound(){
    const silent=song.muted||song.volume===0;
    player.classList.toggle('muted',silent);
    const v=silent?0:song.volume;
    $('volume').value=v;$('volume').style.setProperty('--p',v*100+'%');
    $('mute').title=(silent?'取消静音':'静音')+' (M)';
    $('mute').setAttribute('aria-label',silent?'取消静音':'静音');
  }
  function mute(){
    if(song.volume===0){song.volume=.7;song.muted=false;}
    else song.muted=!song.muted;
  }
  async function full(){
    try {
      if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
      else await (player.requestFullscreen||player.webkitRequestFullscreen).call(player);
    }catch(e){console.warn(e);}
  }
  function fullscreen(){
    const big=!!(document.fullscreenElement||document.webkitFullscreenElement);
    player.classList.toggle('wide',big);
    $('full').title=(big?'退出全屏':'全屏')+' (F)';
    $('full').setAttribute('aria-label',big?'退出全屏':'全屏');
    resize();
  }
  const seek=t=>{
    firstFrame=null;
    setCover(false);
    song.currentTime=Math.max(0,Math.min(+progress.max,t));redraw=true;ui();
  };
  const meta=()=>{if(isFinite(song.duration)){
    progress.max=song.duration;$('duration').textContent=format(song.duration);
  }};
  song.addEventListener('loadedmetadata',meta);meta();
  song.addEventListener('error',()=>message('无法加载「仓颉.mp3」，请保留同目录里的原始音频。'));
  song.addEventListener('volumechange',sound);
  song.addEventListener('play',state);song.addEventListener('pause',state);
  song.addEventListener('seeked',()=>{redraw=true});
  song.addEventListener('ended',()=>{
    returnAt=performance.now();setCover(true);display(0);player.classList.remove('visible')
  });
  $('start').onclick=$('play').onclick=toggle;
  $('full').onclick=full;$('lyrics').onclick=lyrics;$('mute').onclick=mute;
  $('volume').oninput=e=>{song.muted=false;song.volume=Number(e.target.value)};
  progress.onpointerdown=e=>{
    resume=!song.paused;drag=true;progress.setPointerCapture(e.pointerId);song.pause();ui();
  };
  progress.oninput=()=>{
    const t=+progress.value;
    if(!drag)seek(t);
    redraw=true;display(t);
  };
  const finishDrag=()=>{
    if(!drag)return;
    drag=false;
    seek(+progress.value);
    if(resume)play();
  };
  progress.onlostpointercapture=finishDrag;
  progress.onchange=finishDrag;
  progress.onpointermove=e=>{
    const r=progress.getBoundingClientRect();
    const x=Score.clamp((e.clientX-r.left)/r.width);
    const tip=$('preview');
    tip.style.display='block';tip.textContent=format(x*progress.max);
    tip.style.left='clamp(24px,'+100*x+'%,100% - 24px)';
  };
  progress.onpointerleave=()=>{$('preview').style.display='none'};
  let click;
  stage.onclick=e=>{
    if(cover){play();return}
    if(e.pointerType==='touch'&&!player.classList.contains('visible')){ui();return}
    clearTimeout(click);click=setTimeout(toggle,200);
  };
  stage.ondblclick=()=>{clearTimeout(click);full()};
  screen.addEventListener('pointermove',e=>{if(e.pointerType!=='touch'&&!cover)ui()});
  screen.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&!drag)player.classList.remove('visible')});
  $('controls').addEventListener('pointerleave',ui);
  document.addEventListener('fullscreenchange',fullscreen);
  document.addEventListener('webkitfullscreenchange',fullscreen);
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    const k=e.key.toLowerCase();
    if(k===' '||k==='k')toggle();
    else if(k==='f')full();
    else if(k==='l')lyrics();
    else if(k==='m')mute();
    else if(k==='arrowleft'||k==='arrowright')seek(song.currentTime+(k==='arrowleft'?-5:5));
    else if(k==='home')seek(0);
    else if(k==='arrowup'||k==='arrowdown'){song.muted=false;song.volume=Score.clamp(song.volume+(k==='arrowup'?.05:-.05));ui()}
    else return;
    e.preventDefault();
  });
  window.addEventListener('resize',resize);
  new ResizeObserver(resize).observe(screen);
  stage.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(raf);song.pause()});
  stage.addEventListener('webglcontextrestored',init);
  setCover(true);sound();init();
  const position=location.hash.match(/^#t=(\d+(?:\.\d+)?)$/);
  if(position){
    const cue=()=>seek(Number(position[1]));
    if(song.readyState)cue();
    else song.addEventListener('loadedmetadata',cue,{once:true});
  }
})();
