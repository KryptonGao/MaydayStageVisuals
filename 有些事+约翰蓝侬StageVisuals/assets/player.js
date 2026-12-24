(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const view=$('view'),stage=$('stage'),ctx=stage.getContext('2d',{alpha:false}),audio=$('audio'),go=$('go'),seek=$('seek'),volume=$('volume'),lyric=$('lyric');
  const {min,max,cos,sin,PI}=Math,{hash,clamp,mix}=Dir;
  const {ball,palette}=Balls;
  const pics={},timeline=window.MEDLEY||{map:[],lyrics:[],duration:171.7};
  let ready=false,cover=true,cc=false,ended=false,idle,loop=0,lastDraw=-1,lastPoster=-1;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
  const icon=(id,ref)=>$(id).querySelector('use').setAttribute('href','#'+ref);
  const percent=(slider,n)=>slider.style.setProperty('--pct',(n*100)+'%');
  const message=text=>{$('notice').textContent=text};
  const duration=timeline.duration;
  seek.max=String(duration);$('duration').textContent=clock(duration);$('total').textContent='/　'+clock(duration);
  const timeMap=timeline.map||[];
  function refTime(t){
    for(let i=1;i<timeMap.length;i++){
      const [t0,r0]=timeMap[i-1],[t1,r1]=timeMap[i];
      if(t<=t1&&t1>t0)return mix(r0,r1,clamp((t-t0)/(t1-t0)))
    }
    return t
  }
  function subtitle(t){
    let text='';
    if(cc){const line=timeline.lyrics.find(cue=>t>=cue.start&&t<cue.end);
      if(line)text=line.text.replace(/ +/g,'　')}
    if(lyric.textContent!==text)lyric.textContent=text
  }
  function render(t){
    if(!ready)return;
    Stage.frame(ctx,refTime(t),pics);
    subtitle(t);
    $('elapsed').textContent=clock(t);
    seek.value=String(t);percent(seek,min(t/duration,1));
    lastDraw=t
  }
  function vignette(x,y,rx,ry,col,p){
    ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);ctx.globalAlpha=p;
    const g=ctx.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,col);g.addColorStop(.44,col+'94');g.addColorStop(1,col+'00');
    ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
  }
  // The title artwork is only shown before play and after the last frame.
  function poster(t){
    const c=ctx;
    c.fillStyle='#080814';c.fillRect(0,0,1920,1080);
    vignette(1575,412,1170,1025,'#3f2ba3',.82);
    vignette(1120,990,932,489,'#032755',.64);
    vignette(450,-165,1180,1060,'#251746',.47);
    c.save();c.globalCompositeOperation='screen';
    // Star field and reflected stage light.
    for(let i=0;i<196;i++){
      const x=hash(5*i+3)*1930,y=hash(i*5+5)*1090;
      const r=.7+1.8*hash(i*5+6);
      c.fillStyle=i%2?'#f4edff':'#fff';c.globalAlpha=(.18+.13*cos(t+i))*(x<860?.48:1);
      c.beginPath();c.arc(x,y+5*sin(t*.63+i),r,0,PI*2);c.fill()
    }
    c.restore();
    const pieces=[
      [3,1163,299,196,-.112,-.141,-.381],
      [2,1609,281,219,.024,-.137,.269],
      [1,1080,748,174,-.199,.164,-.22],
      [4,1671,754,204,.163,.091,.27],
      [0,1376,570,248,-.137,-.077,-.082]
    ];
    for(const [k,ax,ay,r,yaw,pitch,angle] of pieces){
      const y=ay+sin(t*1.43+k*2)*12,x=ax+cos(t*.88+k)*5;
      vignette(x,y,r*1.62,r*1.53,palette[k],.14);
      vignette(x+15,y+42,r*1.23,r*1.21,'#05051b',.94);
      vignette(x,984,r*1.1,32,palette[k],.091);
      const blink=t<1.8 ? 0 : 1-Dir.s(Math.abs(Dir.frac((t-k*.924-1.123)/4.782)-.46),.002,.024);
      ball(c,k,x,y,r,{yaw:yaw+.041*sin(.98*t+2*k),pitch:pitch+.03*cos(t*1.3+2*k),roll:angle+.042*sin(.83*t+k),blink,look:-.72,tooth:true,open:k===3?1:0})
    }
  }
  function tick(now){
    loop=0;
    if(!ready||document.hidden)return;
    if(cover){
      if(now-lastPoster>32||lastPoster<0){poster(reduced?0:now*.001);lastPoster=now}
      if(!reduced)schedule();
    }else if(!audio.paused&&!audio.ended){
      if(Math.abs(audio.currentTime-lastDraw)>.012)render(audio.currentTime);
      schedule()
    }
  }
  function schedule(){if(!loop)loop=requestAnimationFrame(tick)}
  function wake(delay=2050){
    view.classList.remove('idle');clearTimeout(idle);
    if(!cover&&!audio.paused)idle=setTimeout(()=>{if(!cover&&!audio.paused)view.classList.add('idle')},delay)
  }
  function seekTo(t){
    if(!ready)return;
    if(cover){view.classList.remove('cover');cover=false;ended=false}
    const to=min(duration-.016,max(0,t));
    audio.currentTime=to;render(to);wake()
  }
  async function play(startOver=false){
    if(!ready)return;
    message('');
    if(startOver||ended||audio.ended)audio.currentTime=0;
    const wasCover=cover;
    view.classList.remove('cover');cover=false;ended=false;
    render(audio.currentTime);
    try{
      await audio.play();schedule();
      if(wasCover)view.classList.add('idle');else wake()
    }catch(err){if(err.name!=='AbortError')message('音频没有开始播放，请重新点击播放键。')}
  }
  function toggle(){
    if(audio.paused||cover)play();
    else audio.pause()
  }
  function volumeState(){
    const muted=audio.muted||audio.volume===0;
    const v=muted?0:audio.volume;
    volume.value=v;percent(volume,v);icon('speaker',muted?'mute':'sound');
    $('speaker').setAttribute('aria-label',muted?'取消静音':'静音')
  }
  function mute(){
    if(!audio.volume){audio.volume=.8;audio.muted=false}
    else audio.muted=!audio.muted;
    volumeState()
  }
  function captions(){
    cc=!cc;$('captions').setAttribute('aria-pressed',String(cc));subtitle(audio.currentTime)
  }
  function isFull(){return document.fullscreenElement||document.webkitFullscreenElement}
  async function fullscreen(){
    try{
      if(isFull())await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
      else await (document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen).call(document.documentElement)
    }catch(err){message('当前浏览器不支持网页全屏。');setTimeout(()=>message(''),2400)}
  }
  function fsState(){icon('fs',isFull()?'shrink':'expand');$('fs').setAttribute('aria-label',isFull()?'退出全屏':'全屏')}
  for(const ev of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(ev,fsState);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule()});
  audio.addEventListener('play',()=>{icon('toggle','pause');schedule()});
  audio.addEventListener('pause',()=>{icon('toggle','play');wake();if(!cover)render(audio.currentTime)});
  audio.addEventListener('seeked',()=>{if(!cover)render(audio.currentTime)});
  audio.addEventListener('ended',()=>{
    cover=true;ended=true;lastPoster=-1;wake();poster(0);view.classList.add('cover');
    $('startLabel').textContent='再播一次';schedule()
  });
  audio.addEventListener('volumechange',volumeState);
  audio.addEventListener('error',()=>message('音频未载入，请检查文件是否完整。'));
  go.onclick=()=>play(true);
  $('toggle').onclick=toggle;$('again').onclick=()=>play(true);$('speaker').onclick=mute;
  $('fs').onclick=fullscreen;$('captions').onclick=captions;
  $('transport').addEventListener('pointermove',e=>{e.stopPropagation();wake(3500)});
  seek.oninput=()=>seekTo(+seek.value);
  volume.oninput=()=>{audio.muted=false;audio.volume=+volume.value;volumeState()};
  view.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')wake()});
  view.addEventListener('pointerdown',e=>{if(e.target.closest('button,input'))wake(3600)});
  view.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&!cover&&!audio.paused)view.classList.add('idle')});
  stage.onclick=e=>{
    if(e.pointerType==='touch'&&view.classList.contains('idle')){wake(3300);return}
    toggle()
  };
  stage.ondblclick=fullscreen;
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    const key=e.key.toLowerCase();
    if(e.repeat&&!key.startsWith('arrow'))return;
    if(e.target.tagName==='BUTTON'&&e.key==='Enter')return;
    if(key===' '||key==='k'||key==='enter')toggle();
    else if(key==='f')fullscreen();
    else if(key==='c')captions();
    else if(key==='m')mute();
    else if(key==='home')play(true);
    else if(key==='arrowright'||key==='arrowleft')seekTo((cover?0:audio.currentTime)+(key==='arrowright'?5:-5));
    else if(key==='arrowup'||key==='arrowdown'){audio.muted=false;audio.volume=clamp(audio.volume+(key==='arrowup'?.05:-.05));wake()}
    else return;
    e.preventDefault()
  });
  async function init(){
    const plates=['den','paradise','road','forest'].map(name=>{
      let img=new Image();pics[name]=img;
      img.src=window.PLATES?window.PLATES[name]:'assets/'+name+'.png';
      return img.decode()
    });
    Balls.init();poster(0);
    try{
      await Promise.all(plates);
      if(!window.MEDLEY)throw Error('No cue sheet');
      go.disabled=false;ready=true;volumeState();schedule()
    }catch(err){message('画面素材缺失，请使用完整的 HTML 文件。');console.error(err)}
  }
  init()
})();
