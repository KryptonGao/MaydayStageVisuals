// Canvas 2D shares the timed geometry with WebGL. Bake the brightest parts of
// the lamp and its halo into each sprite so no per-particle blur is needed.
window.GBCanvas = function (canvas) {
  'use strict';
  const ctx = canvas.getContext('2d', { alpha: false });
  const tile = 80, pitch = tile + 2;
  const levels = [1, 4, 18];
  const atlas = document.createElement('canvas');
  atlas.width = 5 * levels.length * pitch;
  atlas.height = 17 * pitch;
  const brush = atlas.getContext('2d');
  const pixels = brush.createImageData(atlas.width, atlas.height);

  // Profiles are sampled just once. The outermost texels repeat on both
  // ends of each streak to keep the joints of adjacent arc segments bright.
  const shapes = new Float32Array(5 * pitch * pitch);
  for (let y = 0; y < pitch; y++) {
    const v = (y - pitch / 2 + .5) / tile;
    const line = Math.exp(-325 * v * v) + .20 * Math.exp(-42 * v * v);
    for (let x = 0; x < pitch; x++) {
      const u = Math.min(1, Math.max(0, (x - .5) / tile));
      const r2 = 25 * ((u - .5) ** 2 + v * v);
      const j = 5 * (y * pitch + x);
      shapes[j] = line;
      shapes[j + 1] = line * u * u * (1.7 - .7 * u);
      shapes[j + 2] = Math.exp(-r2);
      shapes[j + 3] = .72 / (1 + (r2 * 1.12) ** 6) + .28 * Math.exp(-r2 * .75);
      shapes[j + 4] = line * (1 - u * .73);
    }
  }

  // Four rose shades, then thirteen steps from scarlet through gold to white.
  for (let row = 0; row <= 16; row++) {
    const h = (row - 4) / (row < 4 ? 4 : 12);
    const g = (h < 0 ? .052 + .04 * h : .052 + .81 * h ** 1.5) ** .82;
    const b = (h < 0 ? .0055 - .042 * h : .0055 + .65 * h ** 4) ** .82;
    for (let col = 0; col < levels.length * 5; col++) {
      const level = levels[Math.floor(col / 5)];
      for (let y = 0; y < pitch; y++) {
        let k = 4 * ((row * pitch + y) * atlas.width + col * pitch);
        for (let x = 0; x < pitch; x++) {
          const value = (level * shapes[(y * pitch + x) * 5 + col % 5]) ** .82;
          pixels.data[k++] = 255 * (1 - Math.exp(-value));
          pixels.data[k++] = 255 * (1 - Math.exp(-value * g));
          pixels.data[k++] = 255 * (1 - Math.exp(-value * b));
          pixels.data[k++] = 255;
        }
      }
    }
  }
  brush.putImageData(pixels, 0, 0);

  const titleShade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  titleShade.addColorStop(0, '#060307f5');
  titleShade.addColorStop(.42, '#0603076e');
  titleShade.addColorStop(1, '#06030700');

  function draw(data, count, width, height, state) {
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    const s = width / 1920;
    ctx.resetTransform();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = state.fade <= 0 ? '#000' : '#060307';
    ctx.fillRect(0, 0, width, height);
    if (state.fade <= 0) return;
    ctx.globalCompositeOperation = 'lighter';

    for (let i = 0; i < 8 * count; i += 8) {
      let power = data[i + 5];
      if (power < .003) continue;
      const x = data[i], y = data[i + 1], a = data[i + 2], b = data[i + 3];
      const heat = data[i + 6], kind = data[i + 7];
      const row = Math.min(16, Math.max(0, 4 + Math.round(heat * (heat < 0 ? 4 : 12))));
      let l, t, w, h;
      if (kind === 2 || kind === 3) {
        ctx.setTransform(s, 0, 0, s, 0, 0);
        w = Math.max(a, .75 / s) * 5;
        h = Math.max(b, .75 / s) * 5;
        power *= (25 * a * b) / (w * h);
        l = x - w / 2;
        t = y - h / 2;
      } else {
        const dx = a - x, dy = b - y;
        const length = Math.sqrt(dx * dx + dy * dy);
        if (!length) continue;
        const nx = s * dx / length, ny = s * dy / length;
        ctx.setTransform(nx, ny, -ny, nx, x * s, y * s);
        const size = Math.max(data[i + 4], .85 / s);
        power *= data[i + 4] / size;
        l = kind === 0 ? -.18 / s : 0;
        w = length - l * 2;
        h = size * 10;
        t = -.5 * h;
      }
      // Crossfade between exposures so slowly fading sparks never snap.
      const level = power <= 1 ? 0 : power <= 4 ? 1 : 2;
      const tx = (5 * level + kind) * pitch + 1, ty = row * pitch + 1;
      const low = levels[level - 1] || 0;
      const mix = Math.min(1, (power - low) / (levels[level] - low)) ** .78;
      if (level && mix < 1) {
        ctx.globalAlpha = 1 - mix;
        ctx.drawImage(atlas, tx - 5 * pitch, ty, tile, tile, l, t, w, h);
      }
      ctx.globalAlpha = mix;
      ctx.drawImage(atlas, tx, ty, tile, tile, l, t, w, h);
    }
    ctx.globalCompositeOperation = 'source-over';
    if (state.poster) {
      ctx.setTransform(width * .39, 0, 0, height * .33, width * .5, height * .345);
      ctx.fillStyle = titleShade;
      ctx.globalAlpha = 1;
      ctx.fillRect(-1, -1, 2, 2);
    }
    ctx.resetTransform();
    if (state.fade < 1) {
      ctx.globalAlpha = 1 - state.fade;
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, width, height);
    }
  }
  return { draw };
};
