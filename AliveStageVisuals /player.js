(() => {
  const $ = id => document.getElementById(id);
  const player = $('player'), music = $('music'), slider = $('scrub'), vol = $('vol');
  const lyrics = $('lyrics'), caption = $('caption');
  let showLyrics = new URLSearchParams(location.search).get('lyrics') !== '0';
  const format = t => Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
  let cover = true, dragging = false, resume = false, hideTimer, previous = -1, raf;
  const report = msg => { $('message').hidden = false; $('message').textContent = msg };
  let draw;
  try { draw = createStage($('stage')) }
  catch(e) { console.error(e); report('无法启动舞台画面，请用开启图形加速的 Chrome 或 Safari 打开。'); return }
  function frame(now) {
    const t = music.currentTime;
    if ((cover && Math.abs(now - previous) > 32) || (!cover && t !== previous)) {
      previous = cover ? now : t;
      // Web captions follow the shared player layout. Keep the canvas clean.
      draw(cover ? now / 1000 : t, cover);
      const cue = showLyrics && !cover ? AliveLyrics.at(t) : null;
      const line = cue?.line || '';
      if (caption.textContent !== line) caption.textContent = line;
      caption.style.opacity = cue?.opacity ?? 0;
      if(!cover && !dragging) {
        slider.value = t;
        slider.style.setProperty('--level', (t / +slider.max * 100) + '%');
        $('pos').textContent = format(t);
      }
    }
    if (cover || !music.paused || music.seeking) raf=requestAnimationFrame(frame);
  }
  function refresh() {cancelAnimationFrame(raf);previous=-100;raf=requestAnimationFrame(frame)}
  function show() {
    clearTimeout(hideTimer);player.classList.add('show');
    hideTimer = setTimeout(() => {
      if(!dragging && !music.paused) {
        if($('controls').contains(document.activeElement)) document.activeElement.blur();
        player.classList.remove('show');
      }
    },1900);
  }
  function play() {
    cover=false;
    if(music.ended) music.currentTime=0;
    player.classList.remove('ready','show');
    music.play().catch(e => {if(e.name!=='AbortError') report('音频无法播放，请检查同目录下的 Alive.mp3。')});
    refresh();
  }
  function toggle() {if(music.paused) play(); else music.pause()}
  function fullscreen() {
    if(document.fullscreenElement || document.webkitFullscreenElement)
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else (player.requestFullscreen || player.webkitRequestFullscreen)?.call(player);
  }
  function seek(time) {
    music.currentTime=Math.max(0,Math.min(time,music.duration||238.25));
    show();refresh();
  }
  let clickDelay;
  $('toggle').onclick=toggle;
  player.onclick=e=>{
    if($('controls').contains(e.target)) return;
    clearTimeout(clickDelay);
    if(cover) play();
    else if(e.detail===1) clickDelay=setTimeout(toggle,220);
  };
  player.ondblclick=e=>{
    if(!$('controls').contains(e.target)){
      clearTimeout(clickDelay);
      fullscreen();
    }
  };
  $('full').onclick=fullscreen;
  function setLyrics(enabled) {
    showLyrics=enabled;
    lyrics.setAttribute('aria-pressed',String(enabled));
    lyrics.title=(enabled?'关闭':'显示')+'歌词 (L)';
    refresh();
  }
  setLyrics(showLyrics);
  lyrics.onclick=()=>{setLyrics(!showLyrics);show()};
  $('mute').onclick=()=>{music.muted=!music.muted;if(!music.volume)music.volume=1};
  player.onpointermove=()=>{ if(!cover)show() };
  player.onpointerleave=e=>{ if(e.pointerType==='mouse'&&!dragging)player.classList.remove('show') };
  // A local link ending in #t=48.4 cues the first chorus without starting sound.
  const offset = Number(location.hash.match(/^#t=(\d+(?:\.\d+)?)$/)?.[1]);
  music.onloadedmetadata=()=>{
    slider.max=music.duration;$('duration').textContent=format(music.duration);
    if(cover && offset>0 && offset<music.duration){
      cover=false;
      player.classList.remove('ready');
      seek(offset);
    }
  };
  if(music.readyState)music.onloadedmetadata();
  music.onplay=()=>{
    if($('controls').contains(document.activeElement)) show();
    player.classList.add('playing');refresh();
  };
  music.onpause=()=>{player.classList.remove('playing');refresh()};
  music.onended=()=>{cover=true;player.classList.add('ready');refresh()};
  music.onseeked=refresh;
  music.onvolumechange=()=>{
    player.classList.toggle('muted',music.muted || !music.volume);
    vol.value=music.muted?0:music.volume;
    vol.style.setProperty('--level',(+vol.value*100)+'%');
  };
  vol.oninput=()=>{music.volume=+vol.value;music.muted=false;show()};
  slider.onpointerdown=e=>{resume=!music.paused;dragging=true;music.pause();slider.setPointerCapture(e.pointerId)};
  slider.onlostpointercapture=()=>{dragging=false;if(resume)play();show()};
  slider.oninput=()=>{
    slider.style.setProperty('--level', (+slider.value / +slider.max * 100) + '%');
    $('pos').textContent=format(+slider.value);seek(+slider.value);
  };
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey)return;
    switch(e.code){
      case 'Space':if(e.target===lyrics)return;toggle();break;
      case 'KeyK': toggle();break;
      case 'KeyF':fullscreen();break;
      case 'KeyM':$('mute').click();break;
      case 'KeyL':if(!e.repeat)lyrics.click();break;
      case 'ArrowRight':case 'ArrowLeft':
        if(cover)play();
        seek(music.currentTime+(e.code==='ArrowRight'?5:-5));break;
      case 'Home':if(!cover)seek(0);break;
      default:return;
    }
    e.preventDefault();
  });
  window.addEventListener('resize',refresh);
  $('stage').addEventListener('webglcontextrestored',()=>{draw=createStage($('stage'));refresh()});
  $('stage').addEventListener('webglcontextlost',e=>{e.preventDefault();music.pause()});
  refresh();
})();
