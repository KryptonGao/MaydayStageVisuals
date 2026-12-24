// Keep the original inputs and event handlers so each renderer owns its timeline.
// Only players with a subtitle track expose a captions toggle.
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
  const captions = bar.querySelector('button:is(#lyrics, #subs, #cc, #captions)');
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
    captions: '<rect x="2" y="4.5" width="20" height="15" rx="3"/><path d="M6 10.5h3m3 0h6M6 14.5h6m3 0h3"/>',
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
  if (captions) full.before(captions);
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

  // The cover has its own shortcuts while the transport is hidden.
  const corner = make('div','sv-corner');
  corner.addEventListener('click',event => event.stopPropagation());
  corner.addEventListener('dblclick',event => event.stopPropagation());
  const coverFull = make('button','');
  coverFull.onclick = () => full.click();
  corner.append(coverFull);
  stage.append(corner);

  // Both views follow the original button, including changes made by shortcuts.
  const coverCaptions = captions && make('button','');
  const inQueue = window !== parent && location.hash === '#queue';
  const captionsKey = 'mayday-stage.captions.v1';
  let preferredCaptions;
  function restoreCaptions(enabled) {
    if (!captions || typeof enabled !== 'boolean') return;
    preferredCaptions = enabled;
    if (captions.getAttribute('aria-pressed') !== String(enabled)) {
      captions.click();
      if (name === 'time') $('#status').hidden = true;
    }
  }
  if (captions) {
    coverFull.before(coverCaptions);
    coverCaptions.onclick = () => captions.click();
    const key = name === 'lennon' ? 'C' : 'L';
    for (const button of [captions,coverCaptions]) {
      button.classList.add('sv-lyrics');
      button.setAttribute('aria-keyshortcuts',key);
      icon(button,icons.captions);
      button.addEventListener('keydown',event => {
        if (event.key === ' ' || event.key === 'Enter') event.stopPropagation();
      });
    }
    function updateCaptions() {
      const enabled = captions.getAttribute('aria-pressed') === 'true';
      coverCaptions.setAttribute('aria-pressed',String(enabled));
      for (const button of [captions,coverCaptions]) {
        button.setAttribute('aria-label','字幕');
        button.title = (enabled ? '关闭' : '开启') + '字幕（' + key + '）';
      }
      // Save only changes made after the initial preference was applied.
      if (preferredCaptions === undefined || enabled === preferredCaptions) return;
      preferredCaptions = enabled;
      if (inQueue) send('captions',{enabled});
      else {
        try { localStorage.setItem(captionsKey, String(enabled)); }
        catch { /* The button still works without storage. */ }
      }
    }
    new MutationObserver(updateCaptions).observe(captions,{attributeFilter:['aria-pressed']});
    updateCaptions();
  }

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
  function showFullscreen(wide) {
    for (const button of [full,coverFull]) {
      icon(button,wide ? icons.exit : icons.full);
      button.setAttribute('aria-label',wide ? '退出全屏' : '全屏');
      button.title = button.getAttribute('aria-label') + '（F）';
    }
  }
  function fullscreen() {
    showFullscreen(document.fullscreenElement || document.webkitFullscreenElement);
  }
  for (const type of ['play','pause','ended']) audio.addEventListener(type, playback);
  audio.addEventListener('volumechange',sound);
  document.addEventListener('fullscreenchange',fullscreen);
  document.addEventListener('webkitfullscreenchange',fullscreen);
  playback();
  sound();
  fullscreen();

  // Wait for the standalone renderer's deferred click handlers before restoring.
  if (!inQueue) {
    if (captions) document.addEventListener('DOMContentLoaded',() => {
      const override = name === 'alive' ? new URLSearchParams(location.search).get('lyrics') : null;
      if (override !== null) return restoreCaptions(override !== '0');
      let enabled = true;
      try { enabled = localStorage.getItem(captionsKey) !== 'false'; }
      catch { /* Use the first-open default. */ }
      restoreCaptions(enabled);
    },{once:true});
    return;
  }
  const local = location.protocol === 'file:';
  const send = (type, data) => parent.postMessage({type:'sv:' + type, ...data}, local ? '*' : location.origin);

  function queueButton(action, title, key, path) {
    const button = make('button','sv-' + action);
    button.setAttribute('aria-label',title);
    button.setAttribute('aria-keyshortcuts',key);
    button.onclick = () => send(action);
    button.onkeydown = event => {
      if (event.key === ' ' || event.key === 'Enter') event.stopPropagation();
    };
    icon(button,path);
    return button;
  }
  const skip = '<path fill="currentColor" d="M5 5v14l11-7Z"/><path d="M19 5v14"/>';
  const previous = queueButton('previous','上一首','Shift+P',skip);
  const next = queueButton('next','下一首','Shift+N',skip);
  const queueIcon = '<path d="M3 5h18M3 12h10M3 19h10"/><path d="M16 10.5v10l7-5Z" fill="currentColor" stroke="none"/>';
  const queues = [captions || full,coverCaptions || coverFull].map(button => {
    const queue = queueButton('queue','播放队列','Q',queueIcon);
    queue.setAttribute('aria-haspopup','dialog');
    button.before(queue);
    return queue;
  });
  play.before(previous);
  play.after(next);
  previous.disabled = next.disabled = true;

  for (const home of document.querySelectorAll('.sv-home')) {
    home.onclick = event => { event.preventDefault(); send('home'); };
  }
  // Keep the parent (and its queue) in fullscreen across track changes.
  full.addEventListener('click',event => {
    event.stopImmediatePropagation();
    send('fullscreen');
  },true);
  window.addEventListener('keydown',event => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key.toLowerCase();
    const button = key === 'q' ? queues[0] : key === 'f' ? full :
      event.shiftKey && key === 'p' ? previous : event.shiftKey && key === 'n' ? next : null;
    if (!button) return;
    event.preventDefault();
    event.stopPropagation();
    if (!event.repeat) button.click();
  },true);

  // The renderers handle double clicks differently. Disambiguate mouse
  // gestures here, leaving taps, keyboard activation and controls untouched.
  let singleClick;
  function artwork(event) {
    if (!event.detail || event.pointerType === 'touch' ||
        event.target.closest('button, a, .sv-controls, .sv-corner')) return;
    event.stopPropagation();
    clearTimeout(singleClick);
    if (event.type === 'dblclick') send('fullscreen');
    else if (event.detail === 1) singleClick = setTimeout(() => play.click(),220);
  }
  const main = $('main');
  main.addEventListener('click',artwork,true);
  main.addEventListener('dblclick',artwork,true);

  const status = () => send('status',{paused:audio.paused, volume:audio.volume, muted:audio.muted});
  for (const type of ['play','pause','volumechange']) audio.addEventListener(type,status);
  let finished = false;
  function finish() {
    if (!finished) send('ended');
    finished = true;
  }
  audio.addEventListener('play',() => { finished = false; });
  audio.addEventListener('ended',finish);
  if (name === 'oaoa') {
    // The opening stops at the visual cut, just before the audio file ends.
    audio.addEventListener('pause',() => {
      if (audio.currentTime >= Number(seek.max)) finish();
    });
  }
  window.addEventListener('message',event => {
    if (event.source !== parent) return;
    if (event.origin !== window.origin && !(local && event.origin === 'null')) return;
    const data = event.data;
    if (data?.type === 'sv:toggle') return play.click();
    if (data?.type !== 'sv:init' && data?.type !== 'sv:state') return;
    for (const [button,track] of [[previous,data.previous],[next,data.next]]) {
      button.disabled = !track;
      button.title = button.getAttribute('aria-label') + (track ? ' · ' + track : '') +
        '（' + button.getAttribute('aria-keyshortcuts') + '）';
    }
    for (const queue of queues) queue.title = '播放队列 · ' + data.count + ' 首（Q）';
    showFullscreen(data.fullscreen);
    if (data.type === 'sv:init') {
      audio.muted = data.muted;
      audio.volume = data.volume;
      restoreCaptions(data.captions);
      if (data.autoplay && audio.paused) launch.click();
      status();
    }
  });

  // Deferred player scripts bind their handlers before DOMContentLoaded.
  // Others enable the launch button only after textures and shaders are ready.
  document.addEventListener('DOMContentLoaded',() => {
    function ready() {
      if (launch.disabled || (name === 'movie' && !stage.classList.contains('ready'))) return;
      observer.disconnect();
      if (!$('[role="alert"]:not([hidden])')?.textContent) send('ready');
    }
    const observer = new MutationObserver(ready);
    observer.observe(launch,{attributeFilter:['disabled']});
    if (name === 'movie') observer.observe(stage,{attributeFilter:['class']});
    ready();
  },{once:true});
})();
