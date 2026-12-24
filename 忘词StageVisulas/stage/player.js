(() => {
  const $=id=>document.getElementById(id);
  const audio=$('music'),root=$('player'),controls=$('controls'),seek=$('seek');
  const stage=$('stage'), light=$('light'),ink=$('ink');
  const drawWords=createScore(ink);
  let drawLight;
  function setupLight(){
    try {drawLight=createCrystal(light);}catch(err){console.warn(err);}
    if(!drawLight){
      stage.style.background='radial-gradient(ellipse at 86% 11%, #092974,transparent 48%),radial-gradient(ellipse at 10% 82%,#051e65,transparent 45%),#02041c';
    }
  }
  setupLight();
  let quality=1, raf=0, hideTimer, dragging=false;
  let samples=0,lastTest=0,lastFrame=0;
  const stamp=secs=>Math.floor(secs/60)+':'+String(Math.floor(secs%60)).padStart(2,'0');
  function draw(t){
    if(!light.width)return;
    drawLight?.(t,quality);
    drawWords(t);
    if(!dragging)seek.value=t;
    seek.style.setProperty('--pos',100*t/(audio.duration||252.107)+'%');
    const pos=stamp(t);
    if($('current').value!==pos){
      $('current').value=pos;
      seek.setAttribute('aria-valuetext',pos);
    }
  }
  function resize(){
    const dpi=window.devicePixelRatio||1;
    const w=Math.round(Math.min(3200,stage.clientWidth*dpi)/16)*16;
    ink.width=w;ink.height=w*9/16;
    light.width=Math.round(Math.min(w,2240)*quality/16)*16;light.height=light.width*9/16;
    draw(audio.currentTime);
  }
  function loop(now){
    raf=0;
    if(audio.paused||document.hidden)return;
    raf=requestAnimationFrame(loop);
    if(now-lastFrame<13)return;
    lastFrame=now;
    draw(audio.currentTime);
    if(!lastTest)lastTest=now;
    if(++samples>=65){
      if((now-lastTest)/samples>24 && quality>.62 && !dragging){
        quality=Math.max(.59,quality*.82);resize();
      }
      samples=0;lastTest=now;
    }
  }
  function start(){
    lastTest=samples=0;
    if(!raf)raf=requestAnimationFrame(loop);
  }
  function reveal(){
    root.classList.remove('hide');clearTimeout(hideTimer);
    if(!audio.paused&&!dragging)hideTimer=setTimeout(()=>root.classList.add('hide'),1850);
  }
  function updateUI(){
    const paused=audio.paused;
    root.classList.toggle('playing',!paused);
    root.classList.toggle('done',audio.ended);
    const label=audio.ended?'重播':paused?'播放':'暂停';
    $('play').title=label+'（空格）';
    $('play').setAttribute('aria-label',label);
    reveal();
    if(paused){
      cancelAnimationFrame(raf);raf=0;
      draw(audio.currentTime);
    }else start();
  }
  function toggle(){
    if(audio.paused){
      if(audio.ended)audio.currentTime=0;
      audio.play().catch(err=>{if(err.name!=='AbortError')$('error').hidden=false;});
    }else audio.pause();
  }
  function syncSound(){
    const muted=audio.muted||!audio.volume;
    root.classList.toggle('silent',muted);
    $('volume').value=muted?0:audio.volume;
    $('volume').style.setProperty('--pos',(muted?0:audio.volume*100)+'%');
    $('mute').setAttribute('aria-label',muted?'取消静音':'静音');
    $('mute').title=(muted?'取消静音':'静音')+'（M）';
  }
  function mute(){
    if(audio.volume===0){audio.volume=.8;audio.muted=false;}else audio.muted=!audio.muted;
  }
  function full(){
    if(document.fullscreenElement||document.webkitFullscreenElement){
      (document.exitFullscreen||document.webkitExitFullscreen).call(document);
    }else (root.requestFullscreen||root.webkitRequestFullscreen)?.call(root);
  }
  function syncFull(){
    const on=!!(document.fullscreenElement||document.webkitFullscreenElement);
    root.classList.toggle('full',on);
    $('full').title=(on?'退出全屏':'全屏')+'（F）';
    $('full').setAttribute('aria-label',on?'退出全屏':'全屏');
    resize();reveal();
  }
  function seekTo(t){
    audio.currentTime=Math.max(0,Math.min(t,audio.duration||252.1));
    draw(audio.currentTime);
    root.classList.toggle('done',audio.ended);
    reveal();
  }
  controls.addEventListener('click',e=>e.stopPropagation());
  root.onpointermove=reveal;
  root.onpointerdown=()=>{if(!audio.paused)reveal();};
  root.onclick=e=>{if(e.detail<2)toggle();};
  root.ondblclick=e=>{if(!controls.contains(e.target)){toggle();full();}};
  $('play').onclick=toggle;
  $('mute').onclick=mute;
  $('full').onclick=full;
  $('volume').oninput=e=>{audio.muted=false;audio.volume=+e.target.value;};
  seek.oninput=()=>seekTo(+seek.value);
  seek.onpointerdown=()=>{dragging=true;};
  function release(){dragging=false;reveal();}
  window.addEventListener('pointerup',release);
  window.addEventListener('pointercancel',release);
  seek.onpointermove=e=>{
    const rect=seek.getBoundingClientRect();
    const x=Math.max(0,Math.min(rect.width,e.clientX-rect.left));
    $('tip').textContent=stamp(+seek.max*x/rect.width);
    $('tip').style.left=x+'px';
  };
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    switch(e.code){
      case 'Space': case 'KeyK': if(!e.repeat)toggle();break;
      case 'ArrowLeft':seekTo(audio.currentTime-5);break;
      case 'ArrowRight':seekTo(audio.currentTime+5);break;
      case 'ArrowUp': case 'ArrowDown':
        audio.muted=false;audio.volume=Ink.clamp(audio.volume+(e.code==='ArrowUp'?.05:-.05));break;
      case 'KeyF':if(!e.repeat)full();break;
      case 'KeyM':if(!e.repeat)mute();break;
      case 'Home':seekTo(0);break;
      case 'End':seekTo(audio.duration);break;
      case 'Tab':reveal();return;
      default:return;
    }
    e.preventDefault();reveal();
  });
  function duration(){
    if(Number.isFinite(audio.duration)){
      seek.max=audio.duration;
      $('total').value=stamp(audio.duration);
    }
  }
  audio.onloadedmetadata=duration;
  audio.ondurationchange=duration;
  audio.onvolumechange=syncSound;
  audio.onplay=audio.onpause=audio.onended=updateUI;
  audio.onseeked=()=>{if(audio.paused)updateUI();};
  audio.onerror=()=>{$('error').hidden=false;};
  document.addEventListener('fullscreenchange',syncFull);
  document.addEventListener('webkitfullscreenchange',syncFull);
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden){resize();if(!audio.paused)start();}
  });
  light.addEventListener('webglcontextlost',e=>e.preventDefault());
  light.addEventListener('webglcontextrestored',()=>{setupLight();resize();});
  window.addEventListener('resize',resize);
  duration(); resize();
})();
