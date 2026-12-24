// 雷云段 • A stepped leader opens the channel before the drum hit.
// The return stroke lights that channel again after the smaller forks fade.
(() => {
  'use strict';
  const W = 1920, H = 1080, sea = 0.79;
  function surface() {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d', { alpha: false });
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.strokeStyle = '#fff';
    return ctx;
  }
  const frame = surface();
  let channel, forks;

  // Timing measured in the studio track. Source x, end x/y, sky gain,
  // afterglow length and number of major branches differ on each stroke.
  const score = [
    [103.388, .438, .367, .26, .32, 1.43, 1],
    [109.110, .662, .725, .22, .19, 1.15, 1],
    [116.543, .511, .455, .32, .47, 1.91, 3],
    [125.583, .345, .405, .25, .28, 1.25, 1],
    [129.279, .535, .554, .31, .42,  .41, 2],
    [129.689, .535, .516,  sea, .78, 2.20, 3],
    [132.153, .423, .349, .40, .43, 1.68, 2],
    [138.718, .577, .611,  sea, .75, 2.58, 3],
    [143.240, .472, .426, .54, .54, 2.06, 3],
    [149.364, .401, .469,  sea, .81, 2.48, 4],
    [153.114, .568, .527,  sea, .82, 1.64, 3],
    [154.758, .465, .486,  sea, .93, 1.23, 4],
    [155.990, .505, .499,  sea, 1.0, 3.29, 5]
  ];
  const fade = (a, b, x) => {
    const f = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return f * f * (3 - 2 * f);
  };

  function drawStrike(i) {
    if (!channel) { channel = surface(); forks = surface(); }
    const [, x, ex, ey, gain, , count] = score[i];
    let seed = Math.imul(0x65a3e9, i + 19);
    const rand = () => {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      return (seed >>> 0) / 4294967296;
    };
    const between = (a, b) => a + (b - a) * rand();
    // Perpendicular random displacements at progressively finer scales.
    // Smaller kinks ride on longer bends, without a preferred axis.
    function fracture(a, b, path = [a], depth = 0) {
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const d = Math.sqrt(dx*dx + dy*dy);
      if (d < 2.5 || depth >= 10) {
        path.push(b);
      } else {
        const f = between(.39, .61);
        const h = (rand() + rand() - 1) * .33 / (1 + d / 460);
        const p = [a[0] + dx*f + dy*h, a[1] + dy*f - dx*h];
        fracture(a, p, path, depth + 1);
        fracture(p, b, path, depth + 1);
      }
      return path;
    }
    function discharge(ctx, a, b, width, luminosity, level, side, grounded = false) {
      const path = fracture(a, b);
      const len = Math.hypot(b[1] - a[1], b[0] - a[0]);
      const sections = grounded ? 1 : 4;
      for (let j = 0; j < sections; j++) {
        const from = Math.floor(j * (path.length - 1) / sections);
        const to = Math.floor((j + 1) * (path.length - 1) / sections);
        const trace = new Path2D();
        trace.moveTo(...path[from]);
        for (let k = from + 1; k <= to; k++) trace.lineTo(...path[k]);
        const s = width * (1 - j * .18);
        const l = luminosity * (1 - j * .19);
        // Three radii form a tight halo even on browsers without canvas blur.
        if (s > 1) {
          ctx.lineWidth = s * 7.5;
          ctx.globalAlpha = .043 * l;
          ctx.stroke(trace);
        }
        ctx.lineWidth = s * 3.2;
        ctx.globalAlpha = .14 * l;
        ctx.stroke(trace);
        ctx.lineWidth = s;
        ctx.globalAlpha = l;
        ctx.stroke(trace);
      }
      if (level > 0 && len > 32) {
        const n = Math.min(15, Math.ceil(len / between(30, 64)));
        for (let k = 0; k < n; k++) {
          const f = between(.06, .93);
          const p = path[Math.floor(f * path.length)];
          const dir = rand() < .68 ? side : -side;
          const angle = Math.atan2(b[0] - a[0], b[1] - a[1]) * .78 + dir * between(.32, 1.31);
          const r = len * (1 - f) * between(.1, .52);
          const end = [p[0] + Math.sin(angle)*r, Math.min(sea*H - 3, p[1] + Math.cos(angle)*r)];
          discharge(forks, p, end, Math.max(.58, width*between(.28, .57)), between(.55,.96)*luminosity, level - 1, dir);
        }
      }
      return path;
    }
    for (const ctx of [channel, forks]) {
      ctx.globalAlpha = 1;
      ctx.fillRect(0, 0, W, H);
    }
    const root = [x * W, H * .135];
    const main = discharge(channel, root, [ex * W, ey * H], 1 + gain * 3.1, 1, 2, rand() < .5 ? 1 : -1, ey === sea);
    for (let j = 0; j < count; j++) {
      const side = (j % 2) ? -1 : 1;
      const p = main[Math.floor(main.length * between(.014, .34))];
      const reach = between(.60, .99) * (ey - .135);
      const end = [p[0] + side * between(.24,.63) * (ey - .03) * H, H * (.135 + reach)];
      discharge(forks, p, end, between(1.22, 2.28)*(.69 + gain*.43), .96, 2, side);
    }
  }
  let last = '', cached = -1;
  function black() {
    const dirty = last !== 'black';
    if (dirty) {
      frame.globalAlpha = 1;
      frame.fillRect(0, 0, W, H);
      last = 'black';
    }
    return dirty;
  }
  function update(t) {
    let i = score.length - 1;
    while (i >= 0 && t < score[i][0] - .16) i--;
    if (i < 0 || t >= score[i][0] + score[i][5] || t >= 159.278) {
      return { dirty: black(), x: .5, light: 0, hit: 0, hitX: .5 };
    }
    const [time, x, hitX, end, gain, length] = score[i];
    const age = t - time, d = Math.max(age, 0);
    const reveal = fade(-.16, 0, age);
    const tail = 1 - fade(length * .57, length, age);
    const main = Math.exp(-d / (length * .46));
    const echo = Math.exp(-Math.pow((age - .235) / .084, 2));
    const charge = fade(-.15, .0, age) * main;
    const light = Math.min(1, gain * tail * (.66 * charge + .34 * Math.exp(-d * 14) * reveal + .24 * echo));
    const lum = tail * (.58 + gain * .42);
    const core = lum * Math.min(1, charge * (.81 + .23*Math.exp(-d*7)) + .39 * echo);
    const arc = lum * Math.min(1, reveal * Math.exp(-d / (length * .35)) + .18 * echo);
    const hit = end === sea ? core * fade(-.024, 0, age) : 0;
    const c = Math.round(255 * core), f = Math.round(255 * arc);
    const top = Math.round((.135 + reveal * (end - .135)) * H);
    if (!(c || f) || top <= Math.floor(.135 * H)) {
      return { dirty: black(), light, x, hit, hitX };
    }
    const key = [i, c, f, top].join('/');
    const dirty = key !== last;
    if (dirty) {
      if (cached !== i) { drawStrike(i); cached = i; }
      frame.globalCompositeOperation = 'source-over';
      frame.globalAlpha = 1;
      frame.fillRect(0, 0, W, H);
      frame.globalCompositeOperation = 'lighter';
      frame.globalAlpha = f / 255;
      frame.drawImage(forks.canvas, 0, 0, W, top, 0, 0, W, top);
      frame.globalAlpha = c / 255;
      frame.drawImage(channel.canvas, 0, 0, W, top, 0, 0, W, top);
      frame.globalCompositeOperation = 'source-over';
      last = key;
    }
    return { dirty, light, x, hit, hitX };
  }
  window.bolts = { canvas: frame.canvas, update };
})();
