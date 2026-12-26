'use strict';
(()=>{
  const $=s=>document.querySelector(s);
  const theatre=$('#theatre'), canvas=$('#stage'), audio=$('#music'), hud=$('#hud');
  const start=$('#start'),toggle=$('#toggle'),volume=$('#volume'),mute=$('#mute');
  const bar=$('#progress'),seek=$('#position'),curr=$('#now'),played=$('#elapsed'),hint=$('#hover');
  const list=$('#chapters'),open=$('#openChapters'),lyric=$('#lyric'),subs=$('#subs'),cover=$('#cover');
  if(typeof Stage==='undefined'||!Stage.show){
    problem('需要开启 WebGL。请使用支持硬件加速的 Chrome、Safari 或 Edge 打开。');return;
  }
  const tracks=[[0,'九号球'],[90.15,'恒星的恒心'],[Stage.beat(203),'时光机'],[Stage.beat(248),'恒星的恒心 · 尾声']];
  let intro=true,ready=false,print=false,lyrics=false,scrubbing=false,wasPlaying=false;
  let hideId,flashId,raf,quality=1,previous=0,slow=0,last=-1,chapter=-1;
  const limit=()=>Number.isFinite(audio.duration)?audio.duration:199.63;
  const fmt=t=>[Math.floor(t/60),Math.floor(t%60)].map(n=>String(n).padStart(2,'0')).join(':');
  const song=t=>tracks.reduce((current,row,i)=>t>=row[0]?i:current,0);
  function icon(el,id,label,key){
    el.querySelector('use').setAttribute('href','#i-'+id);
    el.setAttribute('aria-label',label);
    el.title=label+' ('+key+')';
  }
  function problem(msg){
    $('#problem').hidden=false;$('#problem').textContent=msg;
  }
  function notify(s){
    window.clearTimeout(flashId);
    const panel=$('#status');
    panel.textContent=s;panel.hidden=false;
    flashId=setTimeout(()=>panel.hidden=true,1460);
  }
  function menu(visible){
    list.hidden=!visible;
    open.setAttribute('aria-expanded',String(visible));
    controls();
  }
  function hide(){
    if(intro||!list.hidden||scrubbing||(audio.paused&&!audio.ended))return;
    theatre.classList.remove('controls');
    if(hud.contains(document.activeElement))document.activeElement.blur();
    hud.inert=true;
  }
  function controls(){
    if(intro)return;
    clearTimeout(hideId);
    hud.inert=false;
    theatre.classList.add('controls');
    hideId=setTimeout(hide,2100);
  }
  function text(t){
    if(lyrics){
      let str='';
      for(const [at,line] of window.LYRICS||[]){if(t<at)break;str=line}
      if(lyric.textContent!==str)lyric.textContent=str;
    }
    lyric.hidden=!lyrics||intro||!lyric.textContent;
    const i=song(t);
    if(chapter!==i){
      chapter=i;
      open.querySelector('span').textContent=tracks[i][1];
      Array.from(list.children).forEach((b,k)=>b.setAttribute('aria-current',String(k===i)));
    }
    let s=fmt(t);
    if(curr.textContent!==s)curr.textContent=s;
    played.style.width=(100*t/limit())+'%';
    if(!scrubbing)seek.value=t;
    seek.setAttribute('aria-valuetext',tracks[i][1]+' '+s);
  }
  function render(){
    if(!ready)return;
    const t=scrubbing?Number(seek.value):audio.currentTime;
    Stage.show(t,intro,print);
    text(t);
    last=t;
  }
  function loop(now){
    if(audio.paused||intro||scrubbing)return;
    const delay=now-previous;
    if(previous&&delay>41&&delay<260)slow++;else slow=Math.max(0,slow-.6);
    if(slow>42&&quality>.5){
      quality=Math.max(.5,quality*.77);Stage.resize(quality);slow=0;
    }
    previous=now;
    if(Math.abs(audio.currentTime-last)>.012)render();
    raf=requestAnimationFrame(loop);
  }
  function run(){
    cancelAnimationFrame(raf);
    previous=0;
    raf=requestAnimationFrame(loop);
  }
  function enter(){
    if(!intro)return;
    intro=false;theatre.classList.remove('intro');$('#poster').inert=true;
    $('#status').hidden=true;
    controls();
  }
  function play(){
    if(!ready)return;
    enter();
    if(audio.ended||audio.currentTime>=limit()-.01)audio.currentTime=0;
    audio.play().catch(err=>{
      if(err.name!=='AbortError')problem('无法播放，请确认 assets/medley.mp3 文件在原目录中。');
    });
  }
  function switchState(){
    if(!list.hidden){menu(false);return}
    if(audio.paused)play();else audio.pause();
  }
  function jump(to,resume=false){
    if(!ready)return;
    enter();menu(false);
    audio.currentTime=Math.min(limit(),Math.max(0,to));
    render();controls();
    if(resume&&audio.paused)play();
  }
  function coverChange(){
    print=!print;
    const name=print?'原版封面':'现场夜景';
    $('#posterCover span').textContent='片尾 · '+name;
    cover.setAttribute('aria-pressed',String(print));
    cover.title='片尾 · '+name+' (C)';
    if(!intro)notify('片尾 · '+name);
    render();
  }
  function captions(){
    lyrics=!lyrics;subs.setAttribute('aria-pressed',String(lyrics));
    text(audio.currentTime);notify(lyrics?'歌词已开启':'歌词已关闭');
  }
  async function fullscreen(){
    try{
      if(document.fullscreenElement||document.webkitFullscreenElement){
        if(document.exitFullscreen)await document.exitFullscreen();else document.webkitExitFullscreen();
      }else if(theatre.requestFullscreen)await theatre.requestFullscreen();
      else if(theatre.webkitRequestFullscreen)theatre.webkitRequestFullscreen();
      else notify('当前浏览器不支持网页全屏');
    }catch{notify('当前浏览器无法切换全屏')}
  }
  function fullIcon(){
    const on=!!(document.fullscreenElement||document.webkitFullscreenElement);
    document.querySelectorAll('.fullscreen').forEach(b=>icon(b,on?'small':'full',on?'退出全屏':'全屏','F'));
  }
  function audioUI(){
    const off=audio.muted||audio.volume===0;
    volume.value=off?0:audio.volume;
    volume.style.setProperty('--level',volume.value*100+'%');
    icon(mute,off?'muted':'volume',off?'取消静音':'静音','M');
  }
  function muteSound(){
    if(audio.volume===0){audio.volume=.8;audio.muted=false}else audio.muted=!audio.muted;
  }
  for(const [at,name] of tracks){
    const b=document.createElement('button');
    b.innerHTML='<span>'+name+'</span><time>'+fmt(at)+'</time>';
    b.onclick=()=>jump(at,true);list.appendChild(b);
    if(at){
      const mark=document.createElement('i');
      mark.style.left=100*at/199.63+'%';
      $('#markers').appendChild(mark);
    }
  }
  start.onclick=play;
  toggle.onclick=switchState;
  let tap;
  canvas.onclick=e=>{
    if(intro)return play();
    if(e.detail>1)return;
    clearTimeout(tap);tap=setTimeout(switchState,190);
  };
  canvas.ondblclick=()=>{clearTimeout(tap);fullscreen()};
  mute.onclick=muteSound;
  volume.oninput=()=>{audio.volume=Number(volume.value);audio.muted=false;audioUI()};
  audio.onvolumechange=audioUI;
  open.onclick=()=>menu(list.hidden);
  cover.onclick=coverChange;
  $('#posterCover').onclick=coverChange;
  subs.onclick=captions;
  document.querySelectorAll('.fullscreen').forEach(b=>b.onclick=fullscreen);
  document.onfullscreenchange=fullIcon;
  document.onwebkitfullscreenchange=fullIcon;
  audio.onloadedmetadata=()=>seek.max=limit();
  seek.max=limit();
  audio.onplay=()=>{
    icon(toggle,'pause','暂停','空格');
    controls();run();
  };
  audio.onpause=()=>{
    cancelAnimationFrame(raf);
    icon(toggle,audio.ended?'replay':'play',audio.ended?'重新播放':'播放','空格');
    render();controls();
  };
  audio.onended=()=>{
    icon(toggle,'replay','重新播放','空格');
    render();controls();
  };
  audio.onseeked=()=>{if(!scrubbing)render()};
  audio.onerror=()=>problem('找不到组曲音频，请保留 assets 文件夹。');
  if(audio.error)audio.onerror();
  bar.onpointermove=e=>{
    const r=bar.getBoundingClientRect();
    const x=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));
    const t=x*limit();
    hint.hidden=false;hint.textContent=fmt(t)+'　'+tracks[song(t)][1];
    const padding=hint.offsetWidth/2;
    hint.style.left=Math.max(padding,Math.min(r.width-padding,x*r.width))+'px';
  };
  bar.onpointerleave=()=>hint.hidden=true;
  seek.onpointerdown=e=>{
    scrubbing=true;wasPlaying=!audio.paused;
    seek.setPointerCapture(e.pointerId);audio.pause();
  };
  seek.oninput=()=>{
    if(!scrubbing)audio.currentTime=Number(seek.value);
    render();controls();
  };
  function release(){
    if(!scrubbing)return;
    scrubbing=false;
    audio.currentTime=Number(seek.value);
    if(wasPlaying)play();
    controls();
  }
  seek.onpointerup=release;seek.onpointercancel=release;seek.onlostpointercapture=release;
  theatre.onpointermove=controls;
  theatre.onpointerdown=controls;
  theatre.onpointerleave=e=>{if(e.pointerType==='mouse')hide()};
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    const k=e.key.toLowerCase();
    if(k==='tab'){controls();return}
    if(k==='escape'){menu(false);return}
    if(k==='enter'&&e.target.closest('button'))return;
    if(e.target.matches('input')&&k.startsWith('arrow'))return;
    if(k===' '||k==='k'||k==='enter')switchState();
    else if(k==='f')fullscreen();
    else if(k==='m')muteSound();
    else if(k==='l')captions();
    else if(k==='c')coverChange();
    else if(k==='home')jump(0,!audio.paused);
    else if(k==='arrowleft'||k==='arrowright')jump(audio.currentTime+(k==='arrowleft'?-5:5),intro);
    else if('1234'.includes(k)&&k.length===1)jump(tracks[Number(k)-1][0],true);
    else return;
    e.preventDefault();
    if(k!=='c')controls();
  });
  function resize(){if(ready){Stage.resize(quality);render()}}
  new ResizeObserver(resize).observe(canvas);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();audio.pause();problem('正在恢复画面…')});
  canvas.addEventListener('webglcontextrestored',()=>{$('#problem').hidden=true;resize()});
  Stage.ready.then(()=>{
    ready=true;resize();
    start.disabled=false;
    // Compile the remaining passes while the opening frame is on screen.
    setTimeout(()=>{
      if(!intro)return;
      for (const t of [89.13,132.1,133.4,149.1,174.1,185])Stage.show(t,false,false);
      render();
    },250);
  }).catch(e=>{console.error(e);problem('载入画面失败，请检查 assets 和 js 文件夹是否齐全。')});
})();
