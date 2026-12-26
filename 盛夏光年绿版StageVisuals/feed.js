// The two network montages on the side screens, composed in 1280 × 720.
// All motion is sampled by song time so the masks also work when scrubbing.
window.SummerFeed = function (canvas) {
  'use strict';
  const g = canvas.getContext('2d');
  const W = 1280, H = 720;
  const lime = '#d3ff40', frost = '#fffde6', amber = '#ffc122', mint = '#70ff9c';
  const colors = [lime, frost, '#fff991', mint, '#e7e2ff', amber];
  const clamp = a => Math.max(0, Math.min(1, a));
  const fract = a => a - Math.floor(a);
  const rand = i => fract(Math.sin(i * 12.9898 + 39.7) * 43758.54531);
  const pick = i => colors[Math.floor(rand(i) * colors.length)];
  const tile = (w, h, paint) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    paint(c.getContext('2d'));
    return c;
  };
  const image = (c, x, y, w, h, a) => {
    g.globalAlpha = clamp(a);
    g.drawImage(c, x, y, w, h);
  };
  const rect = (x, y, w, h, color, a) => {
    g.globalAlpha = clamp(a);
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  };
  function ramp(ctx, h, ...colors) {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    colors.forEach((color, i) => grad.addColorStop(i / (colors.length - 1), color));
    return grad;
  }

  // Cache the small luminous signs, including their coloured registration error.
  const symbol = (path, solid = false) => tile(84, 84, ctx => {
    const p = new Path2D(path);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (const [dx, color, width] of [[3, '#9dff3466', 4], [-2, '#d898ff66', 3], [0, frost, 2.3]]) {
      ctx.setTransform(1, 0, 0, 1, 10 + dx, 10);
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.stroke(p);
      if (solid) {
        ctx.fillStyle = lime;
        ctx.fill(p);
      }
    }
  });
  const like = symbol('M5 26H16V55H5ZM21 27L30 17L33 5Q43 4 41 16L39 23H54Q60 23 59 31L54 51Q53 55 48 55H21Z');
  const heart = symbol('M2 6H62V46H42L32 57L22 46H2ZM32 36L20 25C14 16 25 10 32 18C39 10 50 16 44 25Z');
  const bell = symbol('M9 48Q16 40 16 29Q16 14 28 12Q32 2 36 12Q48 14 48 29Q48 40 55 48Z M26 53Q32 65 38 53Z', true);
  const cursor = symbol('M21 36V9Q25 1 29 9V28V22Q34 16 37 23V29V25Q41 19 45 26V32V29Q53 23 54 32V44L49 58H25L9 39Q6 31 14 32Z');
  const fire = symbol('M34 2C35 24 60 24 53 46C45 70 9 66 10 40C10 34 12 28 20 21C19 30 22 33 24 30C29 25 21 19 34 2Z M34 33Q12 54 33 59Q49 57 39 43L35 49Z', true);
  const dot = tile(64, 64, ctx => {
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, frost);
    grad.addColorStop(.12, '#e4ff6aaf');
    grad.addColorStop(1, '#92ec0700');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  });
  const grain = tile(320, 240, ctx => {
    for (let i = 0; i < 9500; i++) {
      ctx.globalAlpha = rand(i + 864);
      ctx.fillStyle = pick(i);
      ctx.fillRect(320 * rand(i + 20) | 0, 240 * rand(i + 6000) | 0, i % 5 ? 1 : 3, 1);
    }
  });
  const grid = tile(5, 6, ctx => {
    ctx.fillStyle = '#050a04';
    ctx.fillRect(4, 0, 1, 6);
    ctx.globalAlpha = .48;
    ctx.fillRect(0, 5, 4, 1);
  });
  const lattice = g.createPattern(grid, 'repeat');
  const snow = g.createPattern(grain, 'repeat');
  const ground = ramp(g, H, '#00000000', '#01240500', '#12580000', '#3aff0021', '#cbff25d6');
  const gold = ramp(g, H, '#ffdf29', '#ffac0e', '#d9ff03');
  const green = ramp(g, H, '#d1fa1f', '#389900', '#caff1f');

  // Text fragments and digital silhouettes are painted once. Slice them at
  // different offsets on the beat, without reading pixels back from the GPU.
  const terminal = tile(416, 960, ctx => {
    ctx.font = '11px Menlo, monospace';
    for (let i = 0; i < 64; i++) {
      if (i % 9 === 0) continue;
      const bits = n => (rand(n) * 0xffffffff >>> 0).toString(16).toUpperCase().padStart(8, '0');
      const id = i * 5;
      const prefix = ['     ', ' +   ', ' >>  ', ' :   '][i % 4];
      const content = i % 9 === 1
        ? '[ ' + bits(id) + ' ]   /   ' + bits(id + 1) + '  ' + bits(id + 2)
        : prefix + bits(id) + '   ' + bits(id + 1) + '   ' + bits(id + 2) + '   ' + bits(id + 3);
      ctx.fillStyle = i % 9 === 1 ? lime : i % 5 === 0 ? amber : frost;
      ctx.globalAlpha = .42 + .57 * rand(id);
      ctx.fillText(content.slice(0, 14 + 30 * rand(id + 4)), 10 * (i % 4), i * 15 + 11);
    }
  });
  const heads = tile(256, 336, ctx => {
    const profile = new Path2D('M8 332L50 294Q88 274 61 235C-42 21 196 -56 201 110L201 127L225 174L204 180L206 199L198 206L202 216L195 222Q206 252 184 255L146 254Q130 287 157 300L199 335Z');
    ctx.clip(profile);
    ctx.fillStyle = '#8dcf1644';
    ctx.fill(profile);
    for (let i = 0; i < 9100; i++) {
      ctx.fillStyle = pick(i);
      ctx.globalAlpha = .25 + rand(i + 710) * .75;
      ctx.fillRect(256 * rand(i + 293), 336 * rand(i + 19), 1 + 12 * rand(i + 324), 1 + i % 3);
    }
    ctx.strokeStyle = frost;
    ctx.lineWidth = 3;
    ctx.stroke(profile);
  });
  const stream = tile(360, 840, ctx => {
    ctx.font = '9px Menlo, monospace';
    for (let j = 0; j < 22; j++) {
      const x = 16 * j + rand(j) * 6;
      for (let i = 0; i < 70; i++) {
        const n = i + 83 * j;
        if (rand(n) < .39) continue;
        ctx.fillStyle = n % 4 ? frost : lime;
        ctx.globalAlpha = .25 + .7 * rand(n + 900);
        ctx.fillText(n % 2 ? '1' : '0', x, i * 12 + 9);
      }
    }
  });

  // Anonymous comment sprites use the supplied song title, generic counters
  // and raster lines in place of profile names or actual conversations.
  const posts = Array.from({ length: 8 }, (_, j) => tile(352, 104, ctx => {
    const color = j % 2 ? frost : lime;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(17, 18, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(heads, 6, 4, 22, 29);
    ctx.fillStyle = '#091402';
    ctx.beginPath();
    ctx.arc(17, 15, 6, 0, Math.PI * 2);
    ctx.arc(17, 30, 9, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.font = 'bold 11px Arial';
    ctx.fillText('LIVE IN THE SKY', 42, 14);
    ctx.globalAlpha = .55;
    ctx.fillText('0' + j + ' : ' + (10 + 49 * rand(j) | 0), 157, 14);
    for (let row = 0; row < 3; row++) {
      let x = 42;
      for (let k = 0; k < 55; k++) {
        const n = 77 * j + row * 33 + k;
        ctx.globalAlpha = .25 + .7 * rand(n);
        ctx.fillRect(x, 24 + row * 10, 2 + n % 4, 2 + 5 * rand(n + 900));
        x += 5.5 + (n % 7 === 0 ? 3 : 0);
        if (x > 180 + 160 * rand(17 * j + row)) break;
      }
    }
    ctx.globalAlpha = .9;
    ctx.drawImage(like, 39, 56, 24, 24);
    ctx.drawImage(heart, 124, 56, 24, 24);
    ctx.fillText(999 * rand(j) | 0, 68, 72);
    ctx.fillText(999 * rand(j + 6) | 0, 153, 72);
    ctx.globalAlpha = .35;
    ctx.fillRect(42, 89, 270, 1);
  }));
  const media = tile(944, 1080, ctx => {
    for (let i = 0; i < 80; i++) {
      const x = (i % 8) * 118, y = Math.floor(i / 8) * 108;
      const ink = i % 4 === 1 ? '#111a05' : pick(i);
      ctx.fillStyle = i % 4 === 1 ? frost : '#031004';
      ctx.fillRect(x, y, 114, 104);
      ctx.fillStyle = ink;
      ctx.fillRect(x + 4, y + 5, 14, 2);
      ctx.fillRect(x + 25, y + 5, 42, 2);
      ctx.fillRect(x + 4, y + 93, 95 * rand(i), 2);
      ctx.fillRect(x + 4, y + 98, 55, 1);
      ctx.save();
      ctx.translate(x + 4, y + 12);
      ctx.beginPath();
      ctx.rect(0, 0, 106, 76);
      ctx.clip();
      if (i % 9 === 0) {
        ctx.drawImage(terminal, 0, 0, 199, 450);
      } else if (i % 7 === 0) {
        ctx.drawImage(heads, 20, 1, 64, 84);
      } else if (i % 5 === 0) {
        ctx.drawImage(i % 2 ? like : heart, 16, 1, 74, 74);
      } else {
        ctx.fillStyle = ramp(ctx, 76, i % 4 ? ink : '#dad5f6', '#38451c');
        ctx.fillRect(0, 0, 106, 76);
        ctx.fillStyle = i % 2 ? '#070f05' : '#fff9da';
        ctx.beginPath();
        ctx.arc(20 + rand(i) * 65, 16 + rand(i + 90) * 35, 8 + rand(i + 33) * 29, 0, Math.PI * 2);
        ctx.fill();
        for (let k = 0; k < 53; k++) {
          ctx.fillStyle = '#0c1508';
          ctx.fillRect(2 * k, 52 + 7 * Math.sin(k * .16 + i) - rand(k + i) * 8, 2, 50);
        }
      }
      ctx.globalAlpha = .45;
      ctx.drawImage(grain, -30, -40);
      ctx.restore();
    }
  });

  let accent = 1;
  function raster(t, strength, start = 0, color = gold) {
    strength *= accent;
    const y = Math.round(H * start);
    rect(0, y, W, H - y, color, strength * .82);
    rect(0, y, W, H - y, lattice, strength * .52);
    rect(0, y, W, 3, frost, strength * .67);
    if (start > 0) return;
    for (let i = 0; i < 3; i++) {
      const v = Math.sin(t * 7 + i * 2.9);
      g.beginPath();
      g.moveTo(-50, H * (.44 + .27 * v));
      g.bezierCurveTo(320, 500 - 150 * v, 700, 100 + 420 * v, 1350, 260 - 120 * v);
      g.lineWidth = 6 + 21 * (1 + v);
      g.strokeStyle = i === 2 ? '#fdffcf' : '#fff624';
      g.globalAlpha = .23 * strength;
      g.stroke();
    }
  }
  function tears(t, count, a) {
    const tick = Math.floor(t * 24) * 501;
    for (let k = 0; k < count; k++) {
      const i = k * 17 + tick;
      const x = Math.floor(rand(i) * W / 18) * 18;
      const y = Math.floor(rand(i + 1) * H / 14) * 14;
      const w = 12 + 174 * rand(i + 2);
      rect(x, y, w, 1 + 28 * rand(i + 3) ** 4, pick(i + 4), a * rand(i + 5));
      rect(x + 7, y + 5, w * .4, 1, frost, a);
    }
  }
  function staticField(t, a) {
    g.save();
    g.translate(-320 * fract(t * 17), -240 * fract(t * 13));
    rect(0, 0, W + 320, H + 240, snow, a * accent);
    g.restore();
  }
  function columnText(t, a) {
    for (let j = 0; j < 5; j++) {
      const y = H - Math.floor(fract(j * .39 + t * .43) * 1500);
      image(terminal, j * 284 - 90, y, 310, 716, a);
      image(terminal, j * 284 - 18, y + (y < 0 ? 750 : -750), 310, 716, a * .72);
    }
  }
  function drift(t, sprite, count, a, minSize) {
    for (let i = 0; i < count; i++) {
      const z = rand(i + 45);
      const u = fract(rand(i) + t * (.3 + z * .54));
      const x = W * rand(i + 170) + 14 * Math.sin(t * 4 + i);
      const size = minSize * (.48 + z);
      const fade = Math.min(1, u * 10, (1 - u) * 8) * (.24 + .75 * z);
      const y = (1 - u) * (H + 80) - 80;
      image(sprite, x - size / 2, y, size, size, a * fade);
    }
  }
  function interference(t) {
    for (const x of [52, 307, 738, 986]) {
      for (let j = 0; j < 67; j++) {
        const n = rand(j + Math.floor(28 * t) * 70);
        const dx = (n - .5) * (10 + 140 * n ** 5) + 42 * Math.sin(1.3 * t + j * .08);
        g.globalAlpha = .48 + n * .52;
        g.drawImage(heads, 0, j * 5, 256, 5, x + dx, 112 + j * 8, 240, 8);
      }
    }
  }
  function rain(t, a) {
    for (let i = 0; i < 10; i++) {
      const y = 840 * fract(rand(i) + t * (.17 + rand(i + 90) * .43)) - 840;
      const opacity = a * (.4 + .55 * rand(i + 15));
      for (const top of [y, y + 840]) {
        g.globalAlpha = clamp(opacity);
        g.drawImage(stream, 16 * (i % 4), 0, 128, 840, 128 * i, Math.round(top), 128, 840);
      }
    }
  }
  function fountains(t) {
    for (let i = 0; i < 54; i++) {
      const u = fract(rand(i) + t * 1.6);
      const x = rand(i + 733) * W;
      const h = (200 + 323 * rand(i + 355)) * (1 - u * u);
      const w = 1 + 40 * rand(i + 8) ** 3;
      const y = H - h;
      g.globalAlpha = (1 - u) * .8;
      g.drawImage(grain, i * 4, 0, w, 175, x, y, w, h);
      image(dot, x - w, y - w, 3 * w, 3 * w, 1 - u);
      rect(x, y, 1, h, lime, .42 * (1 - u));
    }
  }
  function views(n) {
    const s = String(100000 + (n | 0) % 900000);
    return s.slice(0, 3) + ',' + s.slice(3) + ' Views';
  }
  function countUp(t) {
    g.fillStyle = frost;
    g.globalAlpha = .96;
    for (let i = 0; i < 10; i++) {
      g.font = 'bold ' + (13 + i % 3 * 4) + 'px Arial';
      g.fillText(views(690000 * rand(i) + t * 126353), 41 + rand(i + 42) * (W - 190), 90 + 556 * rand(i + 15));
    }
  }
  function fragments(t, a) {
    const tap = Math.floor(t * 9);
    for (let k = 0; k < 18; k++) {
      const i = tap * 83 + k;
      const x = Math.floor(rand(i) * 25) * 54, y = Math.floor(rand(i + 33) * 18) * 40;
      const h = 12 + 122 * rand(i + 39);
      const w = 23 + 62 * rand(i + 19);
      g.globalAlpha = a * rand(i + 40);
      g.drawImage(media, 710 * rand(i + 25), 840 * rand(i + 63), w, h, x, y, w, h);
      rect(x, y, w, 2, lime, a * .8);
    }
  }
  function comments(t, density, a) {
    for (let i = 0; i < density; i++) {
      const z = rand(i + 44);
      const x = rand(i + 13) * 1400 - 130;
      const y = fract(rand(i) - t * (.16 + z * .18)) * 860 - 120;
      const scale = .48 + .73 * z;
      image(posts[i % 8], x, y, 352 * scale, 104 * scale, a * (.46 + .54 * z));
    }
  }
  function ratings(t, a) {
    for (let i = 0; i < 23; i++) {
      const w = 118 + 240 * rand(i + 307);
      const h = w * .24;
      const x = W * rand(i + 42) - w / 2;
      const y = fract(rand(i) - t * .6) * 870 - 125;
      rect(x, y, w, h, i % 4 === 1 ? lime : '#000f04', a * .38);
      g.globalAlpha = a * .88;
      g.lineWidth = 1.4;
      g.strokeStyle = i % 2 ? frost : lime;
      g.strokeRect(x, y, w, h);
      image(like, x + w * .06, y + h * .12, h * .74, h * .74, a);
      image(heart, x + w * .54, y + h * .12, h * .74, h * .74, a);
      g.fillStyle = frost;
      g.font = 'bold ' + Math.round(w * .078) + 'px Arial';
      g.fillText(Math.floor(rand(i) * 99) + 'K', x + w * .27, y + h * .6);
      g.fillText(Math.floor(rand(i + 58) * 999), x + w * .76, y + h * .6);
    }
  }
  function notifications(t) {
    for (let i = 0; i < 21; i++) {
      const x = i * 64 - 34;
      const start = t - .011 * Math.abs(i - 10);
      const press = Math.sin(Math.PI * clamp(start / .39));
      const y = 320 - press * 16;
      image(bell, x, y, 60, 60, clamp(1 - (start - .25) * 7));
      image(cursor, x + 18, 379 - press * 36, 56, 56, .94);
      image(dot, x, y - 10, 80, 80, press * .36);
    }
  }
  function gallery(t, a) {
    for (let i = 0; i < 12; i++) {
      const y = Math.round(296 * fract(rand(i) + t * (i % 2 ? 1.48 : -1.48)));
      g.globalAlpha = a * (.68 + .32 * rand(i + 2));
      g.drawImage(media, 118 * (i % 8), y, 116, 780, i * 107, 0, 107, H);
    }
  }
  function ticker(t, rows) {
    for (let i = 0; i < rows; i++) {
      const row = H / rows;
      const big = rows === 9 && i === 4;
      const size = Math.floor(row * (big ? .95 : .56));
      const s = views(720000 * rand(i) + 568363 * t) + '   ';
      g.font = 'bold ' + size + 'px Arial';
      const offset = fract(rand(i) + t * (i % 2 ? 1 : -.72));
      g.globalAlpha = big ? .94 : .55 + .29 * rand(i);
      g.fillStyle = i % 3 ? frost : '#e3ff9c';
      g.fillText(s.repeat(7), -offset * g.measureText(s).width, row * (i + .5) + size * .34);
    }
  }

  function verse(t) {
    const rise = clamp((t - 47.27) * 4) * clamp((67.20 - t) * 4);
    const beat = fract((t - 47.32) * 91 / 60);
    rect(0, 0, W, H, ground, rise * (.78 + .22 * Math.exp(-5 * beat)));
    rect(0, H - 4, W, 4, lime, rise * .83);
    for (const hit of [47.32, 49.94, 52.56, 60.53]) {
      const p = (t - hit) / .19;
      if (p < 0 || p >= 1) continue;
      const a = Math.min(1, 7 * p, (1 - p) * 3);
      if (hit < 48 || hit > 60) staticField(t, a);
      raster(t, a * (hit < 48 ? .42 : .94));
      tears(t, 34, a * .67);
    }
    if (t >= 52.72 && t < 53.91) {
      drift(t - 52.72, like, 114, clamp((t - 52.67) * 4.4), 42);
      if (t > 53.74) tears(t, 57, .88);
    }
    if ((t >= 53.91 && t < 54.90) || (t >= 60.33 && t < 61.10)) fountains(t);
    if ((t >= 53.91 && t < 54.58) || (t >= 60.10 && t < 62.14)) countUp(t);
    if (t >= 54.93 && t < 55.45) interference(t);
    if ((t >= 55.33 && t < 55.49) || (t >= 57.76 && t < 57.91) || (t >= 63.12 && t < 63.28)) {
      rect(0, 0, W, H, '#cccaf1', .22 * accent);
      staticField(t, 1);
      tears(t, 63, .53);
    }
    if (t >= 55.50 && t < 56.32) {
      if (t > 55.93) raster(t, clamp((t - 55.93) * 5) * .84);
      drift(t - 55.5, heart, 142, clamp((t - 55.46) * 3.4), 63);
    }
    if (t >= 57.33 && t < 58.72) {
      columnText(t, .88);
      if (t < 57.52) {
        rect(0, 0, W, H, lattice, .76);
        tears(t, 75, .58);
      }
      if (t >= 57.92 && t < 58.18) raster(t, .93, .55 + 1.73 * (t - 57.92));
      if (t >= 58.17) rain(t, .4);
    }
    if (t >= 61.07 && t < 62.54) {
      rain(t, .97);
      if (t >= 61.69) drift(t, fire, 114, clamp((t - 61.69) * 2.2), 52);
    }
    if (t >= 62.78 && t < 67.10 && (t < 63.3 || t > 63.71)) {
      const a = clamp((67.10 - t) * 1.1);
      const hit = fract((t - 62.78) * 3.03);
      fragments(t, a * (1 - .69 * hit));
      rain(t, .33 * a);
      if (hit < .28) tears(t, 16, .6 * a);
      if ((t > 62.94 && t < 63.11) || (t > 64.13 && t < 64.38)) countUp(t);
    }
  }
  function bridge(t) {
    if (t < 110.34) {
      const a = .58 + .41 * Math.cos((t - 109.02) * 8.8);
      comments(t, 52, a);
      tears(t, 98, a * .85);
    } else if (t < 110.71) {
      raster(t, .66, 0, green);
      tears(t, 95, 1);
    } else if (t < 111.36) {
      if (t > 111.04) columnText(t, .6);
      ratings(t, .93);
    } else if (t < 111.51) {
      rect(0, 0, W, H, '#d8c8ff', .55 * accent);
      staticField(t, .21);
    } else if (t < 112.09) {
      notifications(t - 111.51);
    } else if (t < 112.71) {
      gallery(t, .93);
      fragments(t, .81);
    } else if (t < 113.48) {
      ticker(t - 112.71, 9);
      if (t > 113.34) raster(t, .56, 0, green);
    } else if (t < 113.92) {
      comments(t, 17, .67);
    } else if (t < 114.33) {
      gallery(t, .84);
    } else if (t < 114.74) {
      fragments(t, .91);
      if (t > 114.52) {
        staticField(t, .67);
        tears(t, 103, .86);
      }
    } else if (t < 115.14) {
      comments(t, 24, .94);
    } else if (t < 115.52) {
      raster(t, .97, 0, t < 115.34 ? green : gold);
    } else if (t >= 115.93 && t < 116.54) {
      ticker(t - 115.93, 5);
      staticField(t, clamp((116.33 - t) * 1.1));
    } else if (t >= 116.54 && t < 116.94) {
      raster(t, .85, clamp((t - 116.6) * 3), green);
    } else if (t >= 117.11 && t < 117.35) {
      rain(t, .86);
      countUp(t);
    } else if (t >= 117.35 && t < 117.76) {
      drift(t, fire, 76, .62, 44);
      notifications(t - 117.35);
    } else if (t >= 117.91 && t < 118.17) {
      raster(t, .92, .53 + (t - 117.91) * 1.77, green);
    } else if (t >= 118.33 && t < 118.68) {
      gallery(t, clamp((118.68 - t) * 2.86));
      tears(t, 61, .62);
    } else if (t >= 118.76) {
      ratings(t, .45);
      fragments(t, .81);
    }
  }
  return function draw(t, soften = false) {
    accent = soften ? .32 : 1;
    g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    g.clearRect(0, 0, W, H);
    if (t >= 47.27 && t < 67.20) verse(t);
    if (t >= 108.87 && t < 119.39) bridge(t);
    g.globalAlpha = 1;
  };
};
