// Sung lines from the local LRC, in seconds. Keep the cues inline so the
// player also works from file://. Switch languages on the vocal pickups.
const AliveLyrics = (() => {
  const cues = [
    [3.18, "Alive again a party & a game"],
    [6.41, "Alive again a party & a game"],
    [9.75, "Alive again a passion passion game"],
    [13.05, "Alive again a passion passion game"],
    [17.00, ""],
    [18.14, "多久没有一首歌"],
    [19.89, "让你有种悸动或冲动"],
    [22.12, "让自己能够放肆自我"],
    [23.64, "尽情失态到失控"],
    [25.60, "生活说现实太沉重"],
    [27.07, "要我学会低头"],
    [28.32, "可我胸口那火光"],
    [29.78, "怎么灭都还想疯"],
    [31.73, "They say the world's too cold"],
    [33.13, "But I burn to stay warm"],
    [35.06, "就算双手还在颤抖"],
    [36.69, "I won't let it go"],
    [38.46, "Every scar every lost"],
    [40.10, "都必须歌颂 提醒我还能冲"],
    [43.32, "还能为 自己怒吼"],
    [47.96, ""],
    [48.42, "I'm Still Alive Oh Oh Oh Oh Oh Oh"],
    [51.78, "We've Got No Time Oh Oh Oh Oh Oh Oh"],
    [55.17, "要活出一场痛快"],
    [58.40, "No matter fall or fly"],
    [61.92, "I'm Still Alive Oh Oh Oh Oh Oh Oh"],
    [65.42, "We've Got No Time Oh Oh Oh Oh Oh Oh"],
    [68.70, "生命是一场狂欢"],
    [72.17, "You can laugh or cry"],
    [75.28, "I'm Still Alive"],
    [79.28, "你的今天是谁曾渴望"],
    [80.95, "最珍贵的明天"],
    [82.68, "也将会是明天的自己"],
    [84.03, "回不去的昨天"],
    [85.81, "来日并不总是方长"],
    [87.42, "但世事总是无常"],
    [89.18, "只要灵魂还发烫"],
    [90.59, "就活成自己的模样"],
    [92.45, "Stop waiting for the sign"],
    [94.06, "I'm crossing every line"],
    [95.92, "这一次彻底摊牌"],
    [97.58, "No fear inside"],
    [99.34, "Every doubt in my mind"],
    [100.96, "都只是试炼 我不再妥协"],
    [104.23, "我不再 为谁而活"],
    [108.86, ""],
    [109.25, "I'm Still Alive Oh Oh Oh Oh Oh Oh"],
    [112.56, "We've Got No Time Oh Oh Oh Oh Oh Oh"],
    [115.95, "要活出一场痛快"],
    [119.24, "No matter fall or fly"],
    [122.84, "I'm Still Alive Oh Oh Oh Oh Oh Oh"],
    [126.12, "We've Got No Time Oh Oh Oh Oh Oh Oh"],
    [129.52, "生命是一场狂欢"],
    [133.02, "You can laugh or cry"],
    [136.11, "I'm Still Alive"],
    [136.96, "Alive again a party & a game"],
    [140.25, "Alive again a party & a game"],
    [143.21, "Alive again a passion passion game"],
    [146.62, "Alive again a passion passion game"],
    [149.96, "不是每一片天都平静"],
    [153.18, "但我知道我还想飞"],
    [156.55, "当世界要我变得平凡"],
    [159.31, "I refuse to fade away"],
    [163.31, "让所有质疑的声音"],
    [166.75, "都成为我的和声"],
    [170.27, "就算奋战到最后一秒"],
    [173.18, "我也要发光发热"],
    [176.86, "I'm Still Alive Oh Oh Oh Oh Oh Oh"],
    [180.21, "We've Got No Time Oh Oh Oh Oh Oh Oh"],
    [183.59, "要活出一场痛快"],
    [186.84, "No matter fall or fly"],
    [190.43, "I'm Still Alive Oh Oh Oh Oh Oh Oh"],
    [193.75, "We've Got No Time Oh Oh Oh Oh Oh Oh"],
    [197.12, "生命是一场狂欢"],
    [200.60, "You can laugh or cry"],
    [203.65, "I'm Still Alive"],
    [205.93, "Alive again a party & a game"],
    [209.18, "Alive again a party & a game"],
    [212.61, "Alive again a passion passion game"],
    [215.93, "Alive again a passion passion game"],
    [219.36, "Alive again a party & a game"],
    [222.71, "Alive again a party & a game"],
    [226.15, "Alive again a passion passion game"],
    // The LRC cuts to credits early. Follow the final eight beats.
    [229.53, "Alive again a passion passion game"],
    [233.36, ""],
  ];

  // Share the original cue timing between the web player and canvas renders.
  function at(t) {
    const i = cues.findLastIndex(([start]) => start <= t + .07);
    if (i < 0 || !cues[i][1]) return null;
    const [start, line] = cues[i], [end, next] = cues[i + 1];
    const prev = cues[i - 1]?.[1];
    const enter = prev === line ? 1 : ramp(-.07, prev ? .025 : .11, t - start);
    const leave = next === line ? 1 : 1 - ramp(next ? -.135 : -.33, -.07, t - end);
    return {line, opacity: enter * leave};
  }

  // Only the double-sided canvas layout needs the bundled display font.
  const font = '700 46px "Alive Lyrics"';
  let loaded = false, ready;
  function loadFont() {
    return ready ??= document.fonts.load(font, '词Alive').then(faces => {
      if (!faces.length) throw Error('Missing Source Han Sans SC');
      loaded = true;
    });
  }
  const top = 46;
  const inset = 66;

  // Draw one narrow strip and reuse it on both sides of the final composite.
  function createStrip() {
    loadFont();
    const canvas = document.createElement('canvas');
    canvas.width = 112;
    canvas.height = 1080;
    const ctx = canvas.getContext('2d');
    let cached = '';
    function paint(line) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.translate(canvas.width / 2, top);
      ctx.font = font;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff';
      // The edge and soft shadow keep white legible during the stage flashes.
      ctx.lineJoin = 'round';
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = 'rgba(0,0,0,.52)';
      ctx.shadowColor = 'rgba(0,0,0,.95)';
      ctx.shadowOffsetY = 2;
      ctx.shadowBlur = 8;
      function write(text, y) {
        ctx.strokeText(text, 0, y);
        ctx.fillText(text, 0, y);
      }
      if (/^[a-z]/i.test(line)) {
        // Preserve word shapes and kerning in top-to-bottom Latin type.
        ctx.rotate(Math.PI / 2);
        ctx.font = '700 44px "Alive Lyrics"';
        ctx.textAlign = 'left';
        const m = ctx.measureText(line);
        ctx.scale(Math.min(1, 820 / m.width), 1);
        ctx.translate(m.actualBoundingBoxLeft, 0);
        write(line, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
      } else {
        // Align the first glyph's ink to the same top edge as the Latin text.
        let y = ctx.measureText(line[0]).actualBoundingBoxAscent;
        for (const c of line) {
          if (c !== ' ') write(c, y);
          y += c === ' ' ? 12 : 48;
        }
      }
      ctx.restore();
    }

    function update(t, upload) {
      const cue = at(t);
      if (!cue || !loaded) return 0;
      const {line, opacity} = cue;
      if (cached !== line) {
        paint(line);
        upload(canvas);
        cached = line;
      }
      return opacity;
    }
    return {canvas, update, inset};
  }
  return {at, createStrip, get ready() { return loadFont(); }};
})();
