(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const player = $('player'), song = $('song'), progress = $('progress');
  const lyrics = $('lyrics'), caption = $('caption'), lines = window.Cues;
  const clock = t => [Math.floor(t / 60), Math.floor(t % 60)]
    .map(n => String(n).padStart(2, '0')).join(':');
  let cover = true, dragging = false, resume = false;
  let idleTimer, clickTimer, animation, lastSecond = -1;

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
    player.classList.toggle('finish', value && song.ended);
    if (cover) caption.textContent = '';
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
    if (!$('start').disabled && !animation) animation = requestAnimationFrame(draw);
  }
  function draw() {
    animation = 0;
    const t = dragging ? +progress.value : song.currentTime;
    try {
      window.Stage.render(cover && !song.ended ? -1 : t);
    } catch (error) {
      console.error(error);
      song.pause();
      notice('画面加载失败，请使用支持 WebGL 2 的浏览器并开启硬件加速。');
      return;
    }
    if (cover) return;
    if (!dragging) progress.value = t;
    progress.style.setProperty('--p', (100 * t / progress.max) + '%');
    if (lastSecond !== Math.floor(t)) {
      lastSecond = Math.floor(t);
      $('elapsed').textContent = clock(t);
      progress.setAttribute('aria-valuetext', clock(t));
    }
    subtitles(t);
    if (!song.paused && !song.ended) schedule();
  }
  function metadata() {
    if (Number.isFinite(song.duration)) progress.max = song.duration;
  }
  async function toggle() {
    if (dragging || $('start').disabled) return;
    if (!song.paused) return song.pause();
    try {
      if (song.ended) song.currentTime = 0;
      await song.play();
      notice('');
    } catch (error) {
      // An embedded queue can request autoplay before the browser grants it.
      // Keep the cover's play button available for the first user gesture.
      if (error.name !== 'AbortError' && error.name !== 'NotAllowedError') {
        notice('无法播放，请确认音轨 assets/medley.m4a 可读取。');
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
  song.addEventListener('timeupdate', () => {
    if (song.paused && !dragging && !cover) schedule();
  });
  song.addEventListener('play', () => {
    player.classList.remove('paused');
    if (cover) setCover(false);
    else controls();
    schedule();
  });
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
  song.addEventListener('error', () => notice('无法读取音轨 assets/medley.m4a。'));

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
    if (event.code === 'Enter' && event.target.closest('button, a')) return;
    switch (event.code) {
      case 'Enter': case 'Space': case 'KeyK': if (!event.repeat) toggle(); break;
      case 'KeyF': if (!event.repeat) $('full').click(); break;
      case 'KeyL': if (!event.repeat) lyrics.click(); break;
      case 'KeyM': if (!event.repeat) $('mute').click(); break;
      case 'ArrowRight': seek(song.currentTime + 5); break;
      case 'ArrowLeft': seek(song.currentTime - 5); break;
      case 'Digit1': seek(18); break;
      case 'Digit2': seek(29.7); break;
      case 'Digit3': seek(175); break;
      case 'KeyR':
        if (!event.repeat) {
          window.Stage.dim = !window.Stage.dim;
          notice(window.Stage.dim ? '已减弱闪光' : '已恢复闪光');
          clearTimeout(flashTimer);
          flashTimer = setTimeout(() => notice(''),1500);
          schedule();
        }
        break;
      case 'Home': seek(0); break;
      default: return;
    }
    event.preventDefault();
  });
  window.addEventListener('resize', schedule);
  document.addEventListener('visibilitychange', schedule);
  let flashTimer;
  metadata();
  window.Stage.ready.then(() => {
    $('start').disabled = false;
    schedule();
  }).catch(error => {
    console.error(error);
    notice('加载舞台失败，请确认素材完整，并用开启硬件加速的浏览器打开。');
  });
})();
