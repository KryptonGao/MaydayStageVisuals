(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const player = $('player'), song = $('song'), progress = $('progress');
  const lyrics = $('lyrics'), caption = $('caption'), lines = window.lines;
  const clock = t => [Math.floor(t / 60), Math.floor(t % 60)]
    .map(n => String(n).padStart(2, '0')).join(':');
  let cover = true, dragging = false, resume = false;
  let idleTimer, clickTimer, animation, lastSecond = -1;
  let posterTimer, previousFrame = 0, frames = 0, late = 0;
  const posterStart = performance.now();

  let reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let statusTimer;
  function reduceFlash() {
    reduced = !reduced;
    $('status').textContent = reduced ? '已减弱闪光' : '已恢复闪光';
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => $('status').textContent = '', 1500);
    schedule();
  }

  function notice(message) {
    $('notice').textContent = message;
    $('notice').hidden = !message;
  }
  function controls() {
    clearTimeout(idleTimer);
    if (cover) return;
    player.classList.add('visible');
    idleTimer = setTimeout(() => {
      if (!dragging && !$('controls').matches(':active')) {
        player.classList.remove('visible');
      }
    }, 2100);
  }
  function setCover(value) {
    cover = value;
    player.classList.toggle('cover', value);
    player.classList.remove('visible');
    if (cover) { caption.textContent = ''; player.classList.add('paused'); }
  }
  // The original credits run independently of the lyric switch. Keep the
  // last frame on screen until the viewer starts the song again.
  function credits(t) {
    const fade = (a,b) => {
      const v = Math.min(1, Math.max(0, (t-a)/(b-a)));
      return v*v*(3-2*v);
    };
    const presentation = fade(220.73,221.58)*(1-fade(225.55,226.30));
    const band = fade(226.30,227.15)*(1-fade(233.92,235.37));
    $('credits').hidden = !(presentation || band);
    if ($('credits').hidden) return;
    $('presentation').style.opacity = presentation;
    $('band').style.opacity = band;
  }
  function subtitles(t) {
    if (cover || lyrics.getAttribute('aria-pressed') !== 'true') {
      caption.textContent = '';
      return;
    }
    // Let the first syllable land near the end of the fade-in.
    const i = lines.findLastIndex(([start, line]) => t >= start - (line ? .10 : 0));
    const line = lines[i]?.[1] || '';
    if (caption.textContent !== line) caption.textContent = line;
    if (!line) return;
    const [end, next] = lines[i + 1];
    const fadeIn = (t - lines[i][0] + .10) / .12;
    const fadeOut = next ? (end - .10 - t) / .10 : (end - t) / .35;
    caption.style.opacity = Math.max(0, Math.min(1, fadeIn, fadeOut));
  }
  function schedule() {
    if (!animation) animation = requestAnimationFrame(draw);
  }
  function draw(now) {
    animation = 0;
    clearTimeout(posterTimer);
    const t = dragging ? +progress.value : song.currentTime;
    const playing = !cover && !dragging && !song.paused && !document.hidden;
    if (playing && previousFrame) {
      if (now - previousFrame > 27) late++;
      if (++frames === 96) {
        if (late > 30) window.stageVisuals.lowerResolution();
        frames = late = 0;
      }
    }
    previousFrame = playing ? now : 0;
    try {
      const idle = reduced ? 0 : (now - posterStart) / 1000;
      const frame = cover && !song.ended ? -1 : t;
      player.classList.toggle('finished',cover && song.ended);
      credits(frame);
      window.stageVisuals.render(frame, reduced, idle);
    } catch (error) {
      console.error(error);
      song.pause();
      notice('画面加载失败，请使用支持 WebGL 2 的浏览器并开启硬件加速。');
      return;
    }
    if (cover) {
      if (!song.ended && !reduced && !document.hidden) posterTimer = setTimeout(schedule, 46);
      return;
    }
    if (!dragging) progress.value = t;
    progress.style.setProperty('--p', (100 * t / progress.max) + '%');
    if (lastSecond !== Math.floor(t)) {
      lastSecond = Math.floor(t);
      $('elapsed').textContent = clock(t);
      progress.setAttribute('aria-valuetext', clock(t));
    }
    subtitles(t);
    if (playing && !song.ended) schedule();
  }
  function metadata() {
    if (Number.isFinite(song.duration)) progress.max = song.duration;
  }
  async function toggle() {
    if (dragging) return;
    if (!song.paused) return song.pause();
    try {
      if (song.ended) song.currentTime = 0;
      await song.play();
      notice('');
    } catch (error) {
      // An embedded queue can request autoplay before the browser grants it.
      // Keep the cover's play button available for the first user gesture.
      if (error.name !== 'AbortError' && error.name !== 'NotAllowedError') {
        notice('无法播放，请确认「任意门.mp3」与网页在同一目录。');
      }
    }
  }
  function seek(t) {
    if (cover) setCover(false);
    song.currentTime = Math.max(0, Math.min(+progress.max, t));
    controls();
    schedule();
  }
  song.addEventListener('loadedmetadata', metadata);
  song.addEventListener('play', () => {
    player.classList.remove('paused');
    if (cover) setCover(false);
    else controls();
    schedule();
  });
  song.addEventListener('seeking', schedule);
  song.addEventListener('pause', () => {
    player.classList.add('paused');
    schedule();
  });
  song.addEventListener('seeked', () => {
    if (cover && song.currentTime > 0 && !song.ended) setCover(false);
    schedule();
  });
  song.addEventListener('ended', () => {
    setCover(true);
    schedule();
  });
  song.addEventListener('error', () => notice('无法读取同目录的「任意门.mp3」。'));

  // Preview the dragged frame without decoding a fresh audio position on every move.
  progress.addEventListener('pointerdown', () => {
    dragging = true;
    resume = !song.paused;
    song.pause();
  });
  progress.addEventListener('input', () => dragging ? schedule() : seek(+progress.value));
  function commit() {
    if (!dragging) return;
    dragging = false;
    seek(+progress.value);
    if (resume) toggle();
  }
  window.addEventListener('pointerup', commit);
  window.addEventListener('pointercancel', commit);
  progress.addEventListener('change', commit);

  $('start').onclick = $('play').onclick = toggle;
  $('mute').onclick = () => {
    if (song.volume === 0) { song.volume = .7; song.muted = false; }
    else song.muted = !song.muted;
    controls();
  };
  lyrics.onclick = () => {
    lyrics.setAttribute('aria-pressed', lyrics.getAttribute('aria-pressed') !== 'true');
    subtitles(dragging ? +progress.value : song.currentTime);
    controls();
  };
  $('full').onclick = async () => {
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      } else {
        await (player.requestFullscreen || player.webkitRequestFullscreen).call(player);
      }
    } catch {
      notice('当前浏览器不支持网页全屏。');
      setTimeout(() => notice(''), 2200);
    }
  };
  $('stage').onclick = event => {
    if (cover) return toggle();
    if (event.pointerType === 'touch' && !song.paused) return controls();
    if (event.detail < 2) clickTimer = setTimeout(toggle, 220);
  };
  $('stage').ondblclick = () => {
    clearTimeout(clickTimer);
    $('full').click();
  };
  for (const type of ['pointermove', 'pointerdown', 'pointerup', 'focusin']) {
    player.addEventListener(type, controls);
  }
  document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (['Enter', 'Space'].includes(event.code) && event.target.closest('button, a')) return;
    switch (event.code) {
      case 'Enter': case 'Space': case 'KeyK': if (!event.repeat) toggle(); break;
      case 'KeyR': if (!event.repeat) reduceFlash(); break;
      case 'KeyF': if (!event.repeat) $('full').click(); break;
      case 'KeyL': if (!event.repeat) lyrics.click(); break;
      case 'KeyM': if (!event.repeat) $('mute').click(); break;
      case 'ArrowRight': seek(song.currentTime + 5); break;
      case 'ArrowLeft': seek(song.currentTime - 5); break;
      case 'Home': seek(0); break;
      default: return;
    }
    event.preventDefault();
  });
  window.addEventListener('resize', schedule);
  new ResizeObserver(schedule).observe($('screen'));
  document.addEventListener('visibilitychange', schedule);
  $('stage').addEventListener('webglcontextrestored',schedule);
  $('stage').addEventListener('texturesready',schedule);
  metadata();
  schedule();
})();
