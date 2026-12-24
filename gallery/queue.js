// The gallery owns the running order. Only the current work gets a renderer.
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const drawer = $('#queue');
  const list = $('#queue-list');
  const viewer = $('#viewer');
  const mini = $('#mini');
  const toast = $('#queue-toast');
  const modes = {order: '顺序播放', repeat: '列表循环', 'repeat-one': '单曲循环'};
  const storageKey = 'mayday-stage.queue.v1';
  const captionsKey = 'mayday-stage.captions.v1';
  const homeTitle = document.title;
  let queue = [], mode = 'order', current = null, frame;
  let paused = true, ended = false, ready = false, autoplay = false;
  let volume = 1, muted = false, captions = true;
  let toastTimer;

  function label(button, text) {
    button.title = text;
    button.setAttribute('aria-label', text);
  }
  function setIcon(button, id) {
    button.querySelector('use').setAttribute('href', '#' + id);
  }

  // Keep the works list as the only source for titles, paths and covers.
  const tracks = [...document.querySelectorAll('.works li')].map(card => {
    const link = card.querySelector('a');
    const title = card.querySelector('h3').textContent;
    const duration = card.querySelector('time').textContent;
    const [minutes, seconds] = duration.split(':').map(Number);
    const row = $('#queue-item').content.firstElementChild.cloneNode(true);
    const add = document.createElement('button');
    add.className = 'add-track';
    add.innerHTML = '<svg aria-hidden="true"><use href="#plus"/></svg>';
    card.append(add);
    const track = {
      card, link, title, add, row, duration,
      id: link.getAttribute('href'), src: card.querySelector('img').src,
      artist: card.querySelector('p').firstChild.textContent.trim(),
      seconds: minutes * 60 + seconds
    };
    row.querySelector('img').src = track.src;
    row.querySelector('strong').textContent = title;
    label(row.querySelector('.track'), '播放《' + title + '》');
    label(row.querySelector('.remove'), '移除《' + title + '》');
    row.querySelector('.track').onclick = () => watch(track, true);
    row.querySelector('.remove').onclick = () => remove(track);
    row.querySelector('.move-next').onclick = () => playNext(track);
    const handle = row.querySelector('.handle');
    label(handle, '拖动或按上下方向键调整《' + title + '》的顺序');
    handle.onpointerdown = event => drag(event, track);
    handle.onkeydown = event => {
      if (!['ArrowUp','ArrowDown'].includes(event.key)) return;
      event.preventDefault();
      move(track, queue.indexOf(track) + (event.key === 'ArrowUp' ? -1 : 1));
      handle.focus();
    };
    add.onclick = () => {
      if (queue.includes(track)) return showQueue(track);
      queue.push(track);
      update();
      added(track);
    };
    return track;
  });

  // Store relative catalogue keys only. Ignore removed works and corrupt data.
  try {
    captions = localStorage.getItem(captionsKey) !== 'false';
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved?.items)) {
      queue = tracks.filter(t => saved.items.includes(t.id))
        .sort((a,b) => saved.items.indexOf(a.id) - saved.items.indexOf(b.id));
      if (Object.hasOwn(modes, saved.mode)) mode = saved.mode;
    }
  } catch { /* Local files can run with storage disabled. */ }

  function adjacent(offset) {
    if (!current) return;
    const index = queue.indexOf(current) + offset;
    if (mode === 'repeat' && queue.length > 1) return queue[(index + queue.length) % queue.length];
    return queue[index];
  }

  function playback() {
    const action = ended ? '重播' : paused ? '播放' : '暂停';
    setIcon($('#toggle-track'), paused ? 'play' : 'pause');
    label($('#toggle-track'), action);
    setIcon($('#queue-play'), paused ? 'play' : 'pause');
    $('#queue-play span').textContent = action;
    $('#queue-play').disabled = !!current && !ready;
    $('#toggle-track').disabled = !ready;
    if (current) {
      const status = !ready ? '正在载入' : ended ? '已播完' : paused ? '已暂停' : '正在播放';
      current.row.querySelector('small').textContent = status + ' · ' + current.duration;
    }
  }

  function update() {
    const count = queue.length;
    const total = queue.reduce((sum,t) => sum + t.seconds, 0);
    for (const badge of document.querySelectorAll('.queue-count')) {
      badge.hidden = !count;
      badge.textContent = count;
    }
    $('#queue-info').textContent = count ? count + ' 部作品 · ' + Math.floor(total/60) + ' 分 ' + total%60 + ' 秒' : '';
    $('#queue-empty').hidden = !!count;
    $('#queue-actions').hidden = $('#queue-more').hidden = list.hidden = !count;
    $('#add-more').hidden = count === tracks.length;
    $('#shuffle-queue').disabled = count < (current ? 3 : 2);
    $('#mode span').textContent = modes[mode];
    $('#mode').classList.toggle('active', mode !== 'order');
    setIcon($('#mode'), mode);
    for (const track of tracks) {
      const included = queue.includes(track);
      setIcon(track.add, included ? 'check' : 'plus');
      track.add.setAttribute('aria-pressed', included);
      label(track.add, included ? '已加入，查看《' + track.title + '》在队列中的位置' : '将《' + track.title + '》加入播放队列');
    }
    const upNext = current ? adjacent(1) : queue[0];
    for (const track of queue) {
      const {row, artist, duration, title} = track;
      row.setAttribute('aria-current', track === current);
      const upcoming = current && track === upNext && mode !== 'repeat-one';
      row.querySelector('small').textContent = (upcoming ? '下一首' : artist) + ' · ' + duration;
      const next = row.querySelector('.move-next');
      next.disabled = track === current || track === upNext;
      label(next, (current ? '下一首播放' : '移到队首') + '《' + title + '》');
    }
    if (count !== list.childElementCount || queue.some((t,i) => list.children[i] !== t.row)) {
      list.replaceChildren(...queue.map(t => t.row));
    }
    mini.hidden = !current || !viewer.inert;
    if (current) {
      $('#expand img').src = current.src;
      $('#expand strong').textContent = current.title;
      $('#expand small').textContent = current.artist + ' · ' + current.duration;
      for (const [button,track] of [[$('#prev-track'),adjacent(-1)], [$('#next-track'),adjacent(1)]]) {
        button.disabled = !track;
        button.title = button.getAttribute('aria-label') + (track ? ' · ' + track.title : '');
      }
      sendState();
    }
    playback();
    try { localStorage.setItem(storageKey, JSON.stringify({items:queue.map(t => t.id), mode})); }
    catch { /* The in-memory queue still works. */ }
  }

  function added(track) {
    clearTimeout(toastTimer);
    toast.hidden = false;
    toast.querySelector('span').textContent = '已加入播放队列';
    const action = toast.querySelector('button');
    const canMove = current && track !== adjacent(1);
    action.textContent = canMove ? '下一首播放' : '查看队列';
    action.onclick = () => {
      toast.hidden = true;
      if (canMove) playNext(track);
      else showQueue(track);
    };
    toastTimer = setTimeout(() => { toast.hidden = true; }, 2800);
  }

  function move(track, index) {
    if (index < 0 || index >= queue.length || index === queue.indexOf(track)) return;
    queue.splice(queue.indexOf(track), 1);
    queue.splice(index, 0, track);
    update();
    $('#queue-feedback').textContent = track.title + '已移到第 ' + (index + 1) + ' 位';
  }
  function playNext(track) {
    const index = queue.indexOf(current);
    move(track, queue.indexOf(track) < index ? index : index + 1);
    if (drawer.open) track.row.querySelector('.track').focus();
  }

  // Capture the pointer on the grip so the rest of each row still scrolls on touch.
  function drag(event, track) {
    if (!event.isPrimary || event.button !== 0) return;
    const grip = event.currentTarget;
    const row = track.row;
    const from = queue.indexOf(track);
    const height = row.offsetHeight;
    const start = event.clientY + list.scrollTop;
    const bounds = list.getBoundingClientRect();
    let to = from;
    grip.setPointerCapture(event.pointerId);
    row.classList.add('dragging');
    grip.onpointermove = e => {
      if (e.clientY < bounds.top + 32) list.scrollTop -= 12;
      if (e.clientY > bounds.bottom - 32) list.scrollTop += 12;
      const delta = e.clientY + list.scrollTop - start;
      to = Math.max(0, Math.min(queue.length - 1, from + Math.round(delta / height)));
      queue.forEach((item,i) => {
        const shift = i > from && i <= to ? -height : i < from && i >= to ? height : 0;
        item.row.style.transform = 'translateY(' + (i === from ? delta : shift) + 'px)';
      });
    };
    grip.onpointerup = grip.onlostpointercapture = e => {
      grip.onpointermove = grip.onpointerup = grip.onlostpointercapture = null;
      row.classList.remove('dragging');
      for (const t of tracks) t.row.style.transform = '';
      if (e.type === 'pointerup') move(track, to);
    };
  }

  function remove(track) {
    const index = queue.indexOf(track);
    const next = adjacent(1);
    queue.splice(index, 1);
    if (track === current) load(next, !paused);
    else update();
    (queue[Math.min(index,queue.length-1)]?.row.querySelector('.remove') || $('#browse')).focus();
  }
  $('#clear').onclick = () => {
    queue = [];
    load(null);
    $('#browse').focus();
  };
  $('#mode').onclick = () => {
    const keys = Object.keys(modes);
    mode = keys[(keys.indexOf(mode) + 1) % keys.length];
    update();
  };
  $('#shuffle-queue').onclick = () => {
    // Make the randomized order visible and editable, preserving the current work.
    const rest = queue.filter(t => t !== current);
    for (let i = rest.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [rest[i],rest[j]] = [rest[j],rest[i]];
    }
    const offset = current ? 1 : 0;
    if (rest.every((t,i) => queue[i + offset] === t)) rest.push(rest.shift());
    queue = current ? [current, ...rest] : rest;
    update();
    list.scrollTop = 0;
  };

  function showQueue(track = current) {
    toast.hidden = true;
    drawer.showModal();
    if (track) track.row.scrollIntoView({block:'nearest'});
  }
  for (const button of [$('#queue-open'),$('#mini-queue'),$('#viewer-queue')]) {
    button.onclick = () => showQueue();
  }
  $('#queue-close').onclick = () => drawer.close();
  drawer.onclick = event => {
    if (event.target === drawer && event.clientX < drawer.getBoundingClientRect().left) drawer.close();
  };
  drawer.onclose = () => { if (!viewer.inert) frame?.focus(); };
  $('#add-more').onclick = $('#browse').onclick = () => {
    drawer.close();
    const browse = () => $('#works').scrollIntoView();
    if (viewer.inert) browse();
    else {
      // Wait for the browser to finish restoring the gallery scroll position.
      window.addEventListener('popstate', () => requestAnimationFrame(browse), {once:true});
      expand(false);
    }
  };

  // The top-level page owns fullscreen and history so switching works keeps
  // the screen mode, search, scroll position and a single Back step.
  const full = () => document.fullscreenElement || document.webkitFullscreenElement;
  function toggleFullscreen() {
    const root = document.documentElement;
    const request = full() ? (document.exitFullscreen || document.webkitExitFullscreen)?.call(document)
      : (root.requestFullscreen || root.webkitRequestFullscreen)?.call(root);
    request?.catch(() => {});
  }
  function expand(open) {
    viewer.inert = !open;
    for (const element of document.querySelectorAll('body > header, main, footer')) element.inert = open;
    mini.hidden = !current || open;
    document.title = open ? current.title + ' · 五月天舞台视觉' : homeTitle;
    if (open) {
      if (location.hash !== '#player') history.pushState(history.state, '', '#player');
      if (!drawer.open) frame.focus();
    } else {
      if (full()) toggleFullscreen();
      if (location.hash === '#player') history.back();
    }
  }
  function restoreView() {
    if (current) expand(location.hash === '#player');
    else if (location.hash === '#player') history.replaceState(history.state, '', location.href.split('#')[0]);
  }
  window.addEventListener('popstate', restoreView);
  restoreView();
  $('#viewer-back').onclick = () => expand(false);
  $('#expand').onclick = () => expand(true);
  $('#stop').onclick = () => load(null);

  function load(track, start = false) {
    frame?.remove();
    frame = null;
    current = track;
    paused = true;
    ended = false;
    ready = false;
    autoplay = start;
    toast.hidden = true;
    if (track) {
      frame = document.createElement('iframe');
      frame.title = track.title;
      // file: frames have opaque origins. Delegate playback only to the
      // active frame, whose URL always comes from an existing catalogue link.
      frame.allow = 'autoplay *';
      frame.src = track.link.href + '#queue';
      $('#loading-actions').hidden = false;
      viewer.append(frame);
      if (!viewer.inert) expand(true);
    } else expand(false);
    update();
  }
  function watch(track, start) {
    drawer.close();
    if (track !== current) {
      if (!queue.includes(track)) queue.splice(queue.indexOf(current) + 1, 0, track);
      load(track, start);
    } else if (start && paused) toggle();
    expand(true);
  }
  function toggle() {
    if (!current) watch(queue[0], true);
    else if (ready) send('toggle');
  }
  function skip(offset) {
    const track = adjacent(offset);
    if (track) load(track, true);
  }
  $('#queue-play').onclick = $('#toggle-track').onclick = toggle;
  $('#prev-track').onclick = () => skip(-1);
  $('#next-track').onclick = () => skip(1);

  // Also works with file: URLs, where the child DOM isn't directly accessible.
  const local = location.protocol === 'file:';
  function send(type, data) {
    frame.contentWindow.postMessage({type:'sv:' + type, ...data}, local ? '*' : location.origin);
  }
  function sendState(init = false) {
    if (!ready) return;
    send(init ? 'init' : 'state', {
      previous: adjacent(-1)?.title || '', next: adjacent(1)?.title || '',
      count: queue.length, fullscreen: !!full(), volume, muted, captions, autoplay
    });
  }
  for (const event of ['fullscreenchange','webkitfullscreenchange']) {
    document.addEventListener(event, () => sendState());
  }
  window.addEventListener('message', event => {
    if (!frame || event.source !== frame.contentWindow) return;
    // Local messages may have a null origin even when window.origin is file://.
    if (event.origin !== window.origin && !(local && event.origin === 'null')) return;
    const data = event.data;
    switch (data?.type) {
      case 'sv:ready':
        ready = true;
        $('#loading-actions').hidden = true;
        sendState(true);
        playback();
        if (!viewer.inert && !drawer.open) frame.focus();
        break;
      case 'sv:status':
        ({paused,volume,muted} = data);
        if (!paused) ended = false;
        playback();
        break;
      case 'sv:captions':
        if (typeof data.enabled !== 'boolean') break;
        captions = data.enabled;
        try { localStorage.setItem(captionsKey, String(captions)); }
        catch { /* Keep the preference for this queue when storage is disabled. */ }
        break;
      case 'sv:ended':
        paused = ended = true;
        playback();
        if (mode === 'repeat-one' || (mode === 'repeat' && queue.length === 1)) send('toggle');
        else skip(1);
        break;
      case 'sv:previous': skip(-1); break;
      case 'sv:next': skip(1); break;
      case 'sv:queue': showQueue(); break;
      case 'sv:home': expand(false); break;
      case 'sv:fullscreen': toggleFullscreen(); break;
    }
  });

  // Keep normal links available to open a standalone work in a separate tab.
  for (const link of document.querySelectorAll('.works a, .watch')) {
    const track = tracks.find(t => t.link.href === link.href);
    if (!track) continue;
    link.onclick = e => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      watch(track, !!current && !paused);
    };
  }
  $('#play-all').onclick = () => {
    queue = tracks.filter(track => !track.card.hidden);
    load(queue[0], true);
    expand(true);
  };
  document.addEventListener('keydown', event => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.repeat ||
        event.target instanceof HTMLInputElement || $('#guide').open) return;
    const key = event.key.toLowerCase();
    if (key === 'q') drawer.open ? drawer.close() : showQueue();
    else if (event.shiftKey && key === 'p') skip(-1);
    else if (event.shiftKey && key === 'n') skip(1);
    else if (key === ' ' && current && event.target === document.body && !drawer.open) toggle();
    else return;
    event.preventDefault();
  });
  update();
  $('#queue-open').hidden = $('#play-all').hidden = false;
})();
