// Keep the original inputs and event handlers so each renderer owns its timeline.
// The shared transport exposes only playback, sound and fullscreen controls.
(() => {
  'use strict';
  const name = document.currentScript.dataset.player;
  const layouts = {
    movie:   { stage:'main', bar:'#bar', play:'#go', now:'output', end:'#bar > span', launch:'#start', label:'#start b' },
    alive:   { stage:'#screen', play:'#toggle', now:'#pos', volume:'#vol', launch:'#start', short:true },
    oaoa:    { stage:'.stage', bar:'#bottom', play:'#toggle', now:'#elapsed', end:'.controls time', mute:'#sound', full:'#fullscreen', launch:'#fromStart', label:'#fromStart span' },
    time:    { stage:'#viewport', bar:'#hud', play:'#toggle', now:'#now', end:'.total', full:'#hud .fullscreen', launch:'#start', label:'#start strong' },
    cangjie: { stage:'#screen', now:'#elapsed', launch:'#start' },
    boy:     { stage:'#screen', bar:'.controls', now:'#elapsed', end:'#length', short:true },
    forget:  { stage:'#stage', now:'#current', end:'#total', short:true },
    lennon:  { stage:'#view', bar:'#transport', play:'#toggle', now:'#elapsed', end:'#total', mute:'#speaker', full:'#fs', launch:'#go', label:'#startLabel', short:true },
    romeo:   { stage:'#stage', bar:'#bar', now:'#now', end:'#total', short:true },
    ark:     { stage:'#screen', play:'#toggle', now:'#elapsed', launch:'#start' }
  };
  const config = layouts[name];
  const $ = selector => document.querySelector(selector);
  const make = (tag, className) => {
    const element = document.createElement(tag);
    element.className = className;
    return element;
  };
  const stage = $(config.stage);
  const bar = $(config.bar || '#controls');
  const audio = $('audio');
  const seek = bar.querySelector('input[type=range]');
  const play = $(config.play || '#play');
  const mute = $(config.mute || '#mute');
  const full = $(config.full || '#full');
  const volume = $(config.volume || '#volume') || make('input', '');
  const now = $(config.now);
  const end = $(config.end || '#duration');
  const total = end.textContent.match(/\d+:\d\d/g)?.pop() || '00:00';
  const time = seconds => [Math.floor(seconds/60), Math.floor(seconds%60)]
    .map(n => String(n).padStart(2, '0')).join(':');

  const icons = {
    back: '<path d="M20 12H4m7-7-7 7 7 7"/>',
    play: '<path fill="currentColor" stroke="none" d="M5 4.6Q5 2 7.4 3.3l12.8 7.4q2.3 1.3 0 2.6L7.4 20.7Q5 22 5 19.4Z"/>',
    pause: '<path stroke-width="4" stroke-linecap="butt" d="M7.5 4v16m9-16v16"/>',
    replay: '<path d="M4 4v6h6M4 10a8.3 8.3 0 1 1 1 6"/>',
    speaker: '<path d="M3 9h4l5-4v14l-5-4H3Z" fill="currentColor" stroke-width="1.2"/>',
    sound: '<path d="M15.5 8.4a5 5 0 0 1 0 7.2m3-10.2a9 9 0 0 1 0 13.2"/>',
    silent: '<path d="m16 9 6 6m0-6-6 6"/>',
    full: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
    exit: '<path d="M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4"/>'
  };
  function icon(button, path) {
    let svg = button.querySelector('.sv-icon');
    if (!svg) {
      svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.setAttribute('class','sv-icon');
      svg.setAttribute('viewBox','0 0 24 24');
      svg.setAttribute('aria-hidden','true');
      button.append(svg);
    }
    svg.innerHTML = path;
  }

  document.documentElement.id = 'sv-player';
  document.documentElement.dataset.player = name;
  stage.dataset.svStage = '';
  bar.classList.add('sv-controls');
  bar.setAttribute('role','group');
  bar.setAttribute('aria-label','播放控制');
  // An icon can change while its click is still bubbling to the stage.
  // Treat gestures on the transport separately from clicks on the artwork.
  bar.addEventListener('click', event => event.stopPropagation());
  bar.addEventListener('dblclick', event => event.stopPropagation());
  if (!stage.contains(bar)) bar.classList.add('sv-outside');

  // Some controllers still look up secondary controls and markers by ID,
  // including after a seek or keyboard shortcut. Keep them outside the toolbar.
  const bindings = document.createElement('div');
  bindings.hidden = true;
  bindings.inert = true;

  const rail = seek.parentElement === bar ? make('div','sv-rail') : seek.parentElement;
  rail.classList.add('sv-rail');
  seek.classList.add('sv-range');
  seek.setAttribute('aria-label','播放进度');
  // This medley updates the width of a custom fill instead of a CSS variable.
  const fill = rail.querySelector('#elapsed');
  if (fill) {
    const progress = () => seek.style.setProperty('--p',fill.style.width || '0%');
    new MutationObserver(progress).observe(fill,{attributeFilter:['style']});
    progress();
  }
  const tip = make('span','sv-hint');
  tip.setAttribute('aria-hidden','true');
  bindings.append(...rail.children);
  rail.append(seek,tip);
  function preview(event) {
    const rect = seek.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    tip.style.left = 'clamp(28px, ' + ratio * 100 + '%, 100% - 28px)';
    tip.textContent = time(ratio * seek.max);
  }
  seek.addEventListener('pointerdown',preview);
  seek.addEventListener('pointermove',preview);

  const row = make('div','sv-row');
  const clock = make('div','sv-clock');
  const duration = make('span','sv-duration');
  const separator = make('span','sv-divider');
  separator.textContent = '/';
  duration.textContent = total.padStart(5,'0');
  if (config.short) now.classList.add('sv-short');
  clock.append(now, separator, duration);
  // Some controllers update their original duration node after metadata loads.
  end.hidden = true;
  clock.append(end);
  function showDuration() {
    if (Number.isFinite(audio.duration)) duration.textContent = time(audio.duration);
  }
  audio.addEventListener('loadedmetadata', showDuration);
  showDuration();

  play.classList.add('sv-play');
  mute.classList.add('sv-mute');
  full.classList.add('sv-full');
  if (!volume.isConnected) {
    // The trailer provides a mute button but has no volume slider.
    volume.type = 'range';
    volume.min = '0';
    volume.max = '1';
    volume.step = '.01';
    volume.setAttribute('aria-label','音量');
    const update = () => {
      volume.value = audio.muted ? 0 : audio.volume;
      volume.style.setProperty('--level', volume.value * 100 + '%');
    };
    volume.oninput = () => {
      audio.muted = Number(volume.value) === 0;
      if (!audio.muted) audio.volume = Number(volume.value);
    };
    audio.addEventListener('volumechange', update);
    update();
  }
  volume.classList.add('sv-volume');
  row.append(play, mute, volume, clock, make('div','sv-space'), full);
  bindings.append(...bar.children);
  bar.replaceChildren(rail, row);
  if (name === 'oaoa') {
    bindings.append($('#fromSong'), $('#chapters'));
    // Opening the old menu would suspend auto-hide even when it is offscreen.
    document.addEventListener('keydown',event => {
      if (event.key.toLowerCase() === 'c' && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.stopPropagation();
      }
    },true);
  }
  if (bindings.childElementCount) document.body.append(bindings);

  // Use the same launch treatment on existing title art and on canvas-only covers.
  let launch = config.launch && $(config.launch);
  if (!launch) {
    launch = make('button','');
    stage.append(launch);
    launch.onclick = event => { event.stopPropagation(); play.click(); };
    const readiness = () => { launch.disabled = play.disabled; };
    new MutationObserver(readiness).observe(play,{attributeFilter:['disabled']});
    readiness();
    if (name === 'forget') {
      const poster = () => stage.classList.toggle('sv-intro', audio.paused && !audio.currentTime);
      audio.addEventListener('play',poster);
      audio.addEventListener('seeked',poster);
      poster();
    }
  }
  const label = config.label ? $(config.label) : make('span','');
  if (!label.textContent) label.textContent = '播放';
  const length = make('span','sv-length');
  length.textContent = duration.textContent;
  launch.classList.add('sv-launch');
  launch.replaceChildren(label,length);
  icon(launch, icons.play);

  // The cover has a single fullscreen shortcut.
  const corner = make('div','sv-corner');
  corner.addEventListener('click',event => event.stopPropagation());
  corner.addEventListener('dblclick',event => event.stopPropagation());
  const coverFull = make('button','');
  coverFull.onclick = () => full.click();
  corner.append(coverFull);
  stage.append(corner);

  // Only one of the cover and transport is shown. Let each control its own link
  // so the transport's fade, hit testing and keyboard access stay in sync.
  const homeURL = new URL('../index.html', document.currentScript.src || location.href);
  for (const host of [corner, bar]) {
    const home = make('a','sv-home');
    home.href = homeURL.href;
    home.title = '返回首页';
    home.setAttribute('aria-label',home.title);
    icon(home,icons.back);
    const text = make('span','');
    text.textContent = home.title;
    home.append(text);
    home.addEventListener('keydown',event => {
      if (event.key === 'Enter') event.stopPropagation();
    });
    host.prepend(home);
  }

  function playback() {
    const title = audio.ended ? '重播' : audio.paused ? '播放' : '暂停';
    icon(play, audio.ended ? icons.replay : audio.paused ? icons.play : icons.pause);
    play.setAttribute('aria-label', title);
    play.title = title + '（空格）';
    if (!config.label) label.textContent = audio.ended ? '重新播放' : '播放';
  }
  function sound() {
    const silent = audio.muted || audio.volume === 0;
    icon(mute, icons.speaker + (silent ? icons.silent : icons.sound));
    mute.setAttribute('aria-label',silent ? '取消静音' : '静音');
    mute.title = mute.getAttribute('aria-label') + '（M）';
  }
  function fullscreen() {
    const wide = document.fullscreenElement || document.webkitFullscreenElement;
    for (const button of [full,coverFull]) {
      icon(button,wide ? icons.exit : icons.full);
      button.setAttribute('aria-label',wide ? '退出全屏' : '全屏');
      button.title = button.getAttribute('aria-label') + '（F）';
    }
  }
  for (const type of ['play','pause','ended']) audio.addEventListener(type, playback);
  audio.addEventListener('volumechange',sound);
  document.addEventListener('fullscreenchange',fullscreen);
  document.addEventListener('webkitfullscreenchange',fullscreen);
  playback();
  sound();
  fullscreen();
})();
