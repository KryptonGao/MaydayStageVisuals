(() => {
  const $ = id => document.getElementById(id);
  const player=$('player'), audio=$('audio'), canvas=$('stage');
  const progress=$('progress'), volume=$('volume'), caption=$('caption');
  const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
  const clock = time => [Math.floor(time/60), Math.floor(time%60)].map(n=>('0'+n).slice(-2)).join(':');
  const length = () => Number.isFinite(audio.duration) ? audio.duration : 344.55;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cover=true, subtitles=false, scrubbing=false, pending=false, lost=false;
  let idleTimer,stage,previewTime=0,coverTime=0,previous=0,shownLine='',wakeLock;
  let fading=false,clickTimer=0;
  function notice(message) {
    $('notice').innerText=message;
    $('notice').hidden=!message;
  }
  function metadata(){
    $('duration').textContent=clock(length());
    progress.max=length();
  }
  function showControls(period=2400){
    clearTimeout(idleTimer);
    player.classList.add('visible');
    idleTimer=setTimeout(()=>{
      if(!scrubbing && !audio.paused && !volume.matches(':active')) {
        player.classList.remove('visible');
      }
    },period);
  }
  function lyric(t) {
    if(!subtitles || cover) return '';
    const index=window.lines.findLastIndex(item=>t>=item[0]);
    if(index<0)return '';
    const [at,line]=window.lines[index];
    // Leave room for the instrumental breaks and the long final chord.
    const next=window.lines[index+1]?.[0] ?? 320;
    const stop=next-at>15 ? at+6.5 : next;
    caption.style.opacity=clamp(Math.min((t-at)*5.5,(stop-t)*4),0,1);
    return t<stop?line:'';
  }
  function sync(t) {
    if(!scrubbing)progress.value=t;
    progress.style.setProperty('--part',(t/length()*100)+'%');
    $('elapsed').textContent=clock(t);
    const line=lyric(t);
    if(shownLine!==line)caption.textContent=shownLine=line;
  }
  function schedule(){
    if(!pending && !lost){pending=true;requestAnimationFrame(draw);}
  }
  function draw(now) {
    pending=false;
    if(lost)return;
    const dt=now-previous;
    if(cover){
      if(dt>40 || !previous || reduced){
        if(!reduced && previous)coverTime+=Math.min(.08,dt/1000);
        stage.render(coverTime,true);
        previous=now;
      }
      if(!reduced)schedule();
      return;
    }
    const t=scrubbing ? previewTime : audio.currentTime;
    if(fading){
      const opacity=clamp(1-t/.86,0,1);
      canvas.style.opacity=opacity;
      if(opacity>0 && !audio.paused && !scrubbing){schedule();return;}
      canvas.style.opacity=1;
      fading=false;
    }
    if(dt>=12.5 || audio.paused || scrubbing || !previous){
      stage.render(t);
      if(player.classList.contains('visible') || audio.paused || subtitles || scrubbing)sync(t);
      previous=now;
    }
    if(!audio.paused && !audio.ended)schedule();
  }
  function enter(fade=false){
    if(!cover)return;
    cover=false;
    fading=fade && !reduced;
    player.classList.remove('cover');
    previous=0;
    showControls(1450);
    schedule();
  }
  async function play(){
    if(audio.ended)audio.currentTime=0;
    try{
      await audio.play();
      notice('');
    }catch(e){
      if(e.name!=='AbortError')notice('无法播放音频，请检查同一目录下的「诺亚方舟.mp3」。');
    }
  }
  function toggle(){
    if(audio.paused || audio.ended)play();
    else audio.pause();
  }
  function seek(t){
    enter();
    fading=false;
    canvas.style.opacity=1;
    audio.currentTime=clamp(t,0,length());
    previous=0;
    sync(audio.currentTime);
    showControls();
    schedule();
  }
  function setLabel(button,label,shortcut){
    button.title=label+' ('+shortcut+')';button.setAttribute('aria-label',label);
  }
  function playback(){
    player.classList.toggle('paused',audio.paused);
    setLabel($('toggle'),audio.paused?'播放':'暂停','空格');
    if(!audio.paused) {
      if(cover)enter(audio.currentTime<.5);
      else showControls(1600);
    }
    sync(audio.currentTime);
    previous=0;schedule();
  }
  function setVolume(){
    const muted=audio.muted || audio.volume===0;
    player.classList.toggle('muted',muted);
    setLabel($('mute'),muted?'取消静音':'静音','M');
    volume.value=muted?0:audio.volume;
    volume.style.setProperty('--part',(+volume.value*100)+'%');
  }
  function mute(){
    if(!audio.volume){audio.volume=.75; audio.muted=false;}
    else audio.muted=!audio.muted;
    showControls();
  }
  function toggleLyrics(){
    subtitles=!subtitles;
    $('lyrics').setAttribute('aria-pressed',subtitles);
    $('lyrics').title=(subtitles?'隐藏':'显示')+'歌词 (L)';
    showControls();
    sync(audio.currentTime);
  }
  const isFull=()=>!!(document.fullscreenElement || document.webkitFullscreenElement);
  function screenMode(){
    player.classList.toggle('max',isFull());
    setLabel($('full'),isFull()?'退出全屏':'全屏','F');
    resize();
  }
  async function fullscreen(){
    try{
      if(isFull())await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
      else await (player.requestFullscreen||player.webkitRequestFullscreen).call(player);
    }catch {notice('此浏览器不支持网页全屏。');setTimeout(()=>notice(''),2500);}
    showControls();
  }
  function resize(){
    if(lost||!stage)return;
    stage.resize();
    previous=0;
    schedule();
  }
  async function preventSleep(){
    if(!navigator.wakeLock || wakeLock || audio.paused || document.hidden)return;
    try {
      wakeLock=await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release',()=>{wakeLock=null;});
      if(audio.paused)wakeLock.release();
    } catch {}
  }
  audio.addEventListener('loadedmetadata',metadata);
  audio.addEventListener('playing',()=>{playback();preventSleep();});
  audio.addEventListener('pause',()=>{playback();wakeLock?.release();});
  audio.addEventListener('seeked',()=>{previous=0;schedule();});
  audio.addEventListener('ended',()=>{
    cover=true;coverTime=0;previous=0;
    player.classList.add('cover','paused');
    caption.textContent=shownLine='';
    schedule();
  });
  audio.addEventListener('volumechange',setVolume);
  audio.addEventListener('error',()=>notice('找不到「诺亚方舟.mp3」或浏览器无法解码音频。'));
  $('start').addEventListener('click',toggle);
  $('toggle').addEventListener('click',toggle);
  $('mute').addEventListener('click',mute);
  $('lyrics').addEventListener('click',toggleLyrics);
  $('full').addEventListener('click',fullscreen);
  volume.addEventListener('input',()=>{audio.muted=false;audio.volume=+volume.value;showControls();});
  progress.addEventListener('pointerdown',()=>{scrubbing=true;previewTime=audio.currentTime;});
  progress.addEventListener('input',()=>{
    previewTime=+progress.value;
    if(!scrubbing){seek(previewTime);return;}
    sync(previewTime);
    previous=0;
    schedule();
  });
  function commit(){
    if(!scrubbing)return;
    scrubbing=false;
    seek(previewTime);
  }
  progress.addEventListener('change',commit);
  window.addEventListener('pointerup',commit);
  window.addEventListener('pointercancel',commit);
  progress.addEventListener('pointermove',e=>{
    const rect=progress.getBoundingClientRect(),x=clamp(e.clientX-rect.left,0,rect.width);
    $('preview').style.cssText='display:block;left:'+clamp(x,30,rect.width-30)+'px';
    $('preview').textContent=clock(length()*x/rect.width);
  });
  progress.addEventListener('pointerleave',()=>{$('preview').style.display='none';});
  canvas.addEventListener('click',e=>{
    if(cover){play();return;}
    if(e.pointerType==='touch' && !audio.paused){showControls();return;}
    if(e.detail<2)clickTimer=setTimeout(toggle,190);
  });
  canvas.addEventListener('dblclick',()=>{clearTimeout(clickTimer);fullscreen();});
  player.addEventListener('pointermove',()=>{if(!cover)showControls();});
  player.addEventListener('pointerdown',()=>{if(!cover)showControls();});
  player.addEventListener('focusin',()=>showControls());
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.code==='Enter' && e.target instanceof HTMLButtonElement)return;
    switch(e.code){
      case 'Space': case 'KeyK': case 'Enter': if(!e.repeat)toggle();break;
      case 'KeyF': if(!e.repeat)fullscreen();break;
      case 'KeyM': if(!e.repeat)mute();break;
      case 'KeyL': if(!e.repeat)toggleLyrics();break;
      case 'ArrowLeft': seek(audio.currentTime-5);break;
      case 'ArrowRight': seek(audio.currentTime+5);break;
      case 'ArrowUp': case 'ArrowDown':
        audio.muted=false;audio.volume=clamp(audio.volume+(e.code==='ArrowUp'?.05:-.05),0,1);showControls();break;
      case 'Home':seek(0);break;
      default:return;
    }
    e.preventDefault();
  });
  document.addEventListener('fullscreenchange',screenMode);
  document.addEventListener('webkitfullscreenchange',screenMode);
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){resize();preventSleep();}});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;audio.pause();notice('图形连接中断，正在恢复…');});
  canvas.addEventListener('webglcontextrestored',()=>{lost=false;notice('');init();});
  function init(){
    try{
      stage=makeStage(canvas);
      metadata();setVolume();previous=0;schedule();
    }catch(e){
      console.error(e);
      lost=true;audio.pause();
      notice('无法启动舞台画面，请使用开启图形加速的 Chrome 或 Safari。');
      $('start').disabled=true;
    }
  }
  init();
})();
