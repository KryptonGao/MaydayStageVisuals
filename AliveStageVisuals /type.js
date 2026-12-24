// Two sets of display capitals for the wide signs and the tighter lyric lines.
// Coordinates in cap-height units of 100. A nested tuple is a quadratic Bézier.
(() => {
  'use strict';

  const wide = {
    A: [138,
      [0,100, 36,0, 102,0, 138,100, 96,100, 91,85, 47,85, 42,100],
      [54,62, 64,24, 74,24, 84,62]],
    L: [102,[0,0, 41,0, 41,75, 102,75, 102,100, 0,100]],
    I: [41,[0,0, 41,0, 41,100, 0,100]],
    V: [135,[0,0, 43,0, 65,73, 70,73, 92,0, 135,0, 99,100, 36,100]],
    E: [107,
      [0,0, 106,0, 106,23, 40,23, 40,39, 102,39, 102,60, 40,60, 40,77, 107,77, 107,100, 0,100]],
    N: [133,
      [0,0, 58,0, 97,64, 97,0, 133,0, 133,100, 77,100, 36,34, 36,100, 0,100]],
    O: [130,
      [49,0, 81,0, [113,0,122,10], [130,18,130,39], 130,61, [130,82,122,90], [113,100,81,100],
        49,100, [17,100,8,90], [0,82,0,61], 0,39, [0,18,8,10], [17,0,49,0]],
      [59,25, 71,25, [89,25,89,39], 89,61, [89,75,71,75], 59,75, [41,75,41,61],
        41,39, [41,25,59,25]]],
    G: [131,
      [50,0, 83,0, [112,0,122,9], [131,16,131,34], 90,34, [89,24,74,24], 59,24,
        [41,24,41,39], 41,61, [41,76,59,76], 74,76, [91,76,91,65], 91,61, 65,61, 65,43,
        131,43, 131,65, [131,87,120,93], [111,100,81,100], 50,100, [18,100,9,90], [0,82,0,61],
        0,39, [0,18,9,10], [18,0,50,0]]],
    T: [113,[0,0, 113,0, 113,26, 77,26, 77,100, 36,100, 36,26, 0,26]],
    M: [164,
      [0,0, 62,0, 82,54, 102,0, 164,0, 164,100, 127,100, 127,34, 101,100, 63,100,
        37,34, 37,100, 0,100]],
    P: [119,
      [0,0, 79,0, [119,0,119,31], 119,43, [119,73,82,73], 41,73, 41,100, 0,100],
      [41,24, 66,24, [79,24,79,35], 79,38, [79,49,66,49], 41,49]],
    R: [121,
      [0,0, 85,0, [121,0,121,28], 121,35, [121,54,101,57], [120,60,120,76],
        120,100, 79,100, 79,82, [79,70,67,70], 41,70, 41,100, 0,100],
      [41,24, 67,24, [80,24,80,34], 80,36, [80,46,67,46], 41,46]],
    Y: [134,[0,0, 46,0, 67,37, 89,0, 134,0, 88,64, 88,100, 46,100, 46,64]],
    S: [122,
      [43,0, 78,0, [101,0,110,6], [120,12,120,31], 81,31, [81,22,68,22], 51,22,
        [41,22,41,29], [41,35,50,36], 93,39, [122,41,122,63], 122,70,
        [122,87,112,94], [103,100,78,100], 41,100, [17,100,8,93], [0,87,0,68],
        40,68, [40,78,53,78], 71,78, [82,78,82,71], [82,64,71,63], 31,60,
        [1,58,1,35], 1,29, [1,11,12,6], [21,0,43,0]]],
    '&': [135,
      [0,70, [0,48,24,44], [12,37,12,25], [12,0,57,0], [103,0,103,24],
        [103,41,76,49], 91,60, [96,54,96,46], 126,46, [126,64,112,74], 135,91,
        135,100, 100,100, 90,93, [75,100,49,100], [0,100,0,70]],
      [44,26, [44,34,54,38], [70,32,70,25], [70,18,57,18], [44,18,44,26]],
      [40,57, [34,61,34,68], [34,79,52,79], [64,79,68,76]]]
  };

  const narrow = {
    N: [63,[0,0, 25,0, 41,47, 41,0, 63,0, 63,100, 39,100, 22,51, 22,100, 0,100]],
    O: [64,
      [32,0, [64,0,64,32], 64,68, [64,100,32,100], [0,100,0,68], 0,32, [0,0,32,0]],
      [32,18, [37,18,37,25], 37,75, [37,82,32,82], [27,82,27,75], 27,25, [27,18,32,18]]],
    M: [84,
      [0,0, 34,0, 42,48, 50,0, 84,0, 84,100, 62,100, 62,37, 51,100, 33,100,
        22,37, 22,100, 0,100]],
    A: [68,
      [0,100, 14,0, 54,0, 68,100, 41,100, 40,85, 28,85, 27,100],
      [29,66, 33,23, 35,23, 39,66]],
    T: [56,[0,0, 56,0, 56,21, 41,21, 41,100, 15,100, 15,21, 0,21]],
    E: [51,[0,0, 50,0, 50,21, 26,21, 26,39, 48,39, 48,59, 26,59, 26,79, 51,79, 51,100, 0,100]],
    R: [62,
      [0,0, 34,0, [62,0,62,24], 62,31, [62,47,48,49], [62,52,62,67],
        62,100, 36,100, 36,68, [36,59,29,59], 26,59, 26,100, 0,100],
      [26,18, 29,18, [36,18,36,26], 36,32, [36,40,29,40], 26,40]],
    F: [50,[0,0, 50,0, 50,21, 26,21, 26,40, 48,40, 48,60, 26,60, 26,100, 0,100]],
    L: [47,[0,0, 26,0, 26,79, 47,79, 47,100, 0,100]],
    Y: [64,[0,0, 25,0, 32,36, 39,0, 64,0, 45,64, 45,100, 19,100, 19,64]],
    U: [64,[0,0, 27,0, 27,74, [27,82,32,82], [37,82,37,74], 37,0, 64,0, 64,68,
        [64,100,32,100], [0,100,0,68]]],
    C: [64,[32,0, [64,0,64,30], 64,42, 37,42, 37,26, [37,18,32,18], [27,18,27,26],
        27,74, [27,82,32,82], [37,82,37,74], 37,56, 64,56, 64,70, [64,100,32,100],
        [0,100,0,68], 0,32, [0,0,32,0]]],
    G: [64,[32,0, [64,0,64,30], 64,37, 37,37, 37,26, [37,18,32,18], [27,18,27,26],
        27,74, [27,82,32,82], [38,82,38,74], 38,60, 32,60, 32,45,
        64,45, 64,100, 47,100, 45,93, [40,100,27,100], [0,100,0,68], 0,32, [0,0,32,0]]],
    H: [64,[0,0, 27,0, 27,36, 37,36, 37,0, 64,0, 64,100, 37,100, 37,58, 27,58, 27,100, 0,100]]
  };

  const cap = 224, pad = cap / 8, range = cap / 10;
  const height = cap + 2 * pad;
  const tracking = { PA:-17, TY:-1, GA:-2, AG:-2, IV:-1, VE:-1, '&G':-3 };
  const tight = { FA:-7, AT:-5, LY:-9, RY:-4, CA:-1 };

  function sign(text, font) {
    const extended = font === wide;
    const glyphs = [];
    let cursor = 0;
    for (let i = 0; i < text.length; i++) {
      const letter = text[i];
      if (letter === ' ') {
        cursor += extended ? 31 : 22;
        continue;
      }
      if (i) {
        const pair = text.slice(i - 1, i + 1);
        cursor += (extended ? 8 : 5) + ((extended ? tracking : tight)[pair] || 0);
      }
      const glyph = font[letter];
      glyphs.push([cursor, glyph]);
      cursor += glyph[0];
    }

    // Keep rows naturally aligned for gl.R8 texture uploads.
    const width = Math.round(cursor * cap / 400) * 4 + pad * 2;
    const scaleX = (width - 2 * pad) / cursor, scaleY = cap / 100;
    const distance = new Float32Array(width * height).fill(range * range);
    const crossings = Array.from({ length: height }, () => []);
    const trace = text === 'ALIVE' || text === 'NO TIME';
    const segments = [];
    let length = 0;

    // Accumulate the squared distance to each segment, only inside its support.
    // The same edges supply even-odd scanline crossings for the sign.
    function edge(x0, y0, x1, y1) {
      const dx = x1 - x0, dy = y1 - y0;
      const square = dx * dx + dy * dy;
      if (!square) return;
      if (trace) {
        // Use the very same flattened Béziers as the SDF, including counters.
        const len = Math.sqrt(square);
        segments.push({x0,y0,dx,dy,len,start:length});
        length += len;
      }
      const bottom = Math.max(y0,y1), top = Math.min(y0,y1);
      for (let y = Math.ceil(top); y < bottom; y++)
        crossings[y].push(x0 + (y - y0) * dx / dy);
      const left = Math.ceil(Math.min(x0,x1) - range);
      const right = Math.floor(Math.max(x0,x1) + range);
      for (let y = Math.ceil(top - range); y <= bottom + range; y++) {
        const py = y - y0;
        let index = y * width + left;
        for (let x = left; x <= right; x++, index++) {
          const px = x - x0;
          const k = Math.min(1, Math.max(0, (px * dx + py * dy) / square));
          const vx = px - k * dx, vy = py - k * dy;
          const d = vx * vx + vy * vy;
          if (d < distance[index]) distance[index] = d;
        }
      }
    }

    for (const [offset, glyph] of glyphs) {
      const ox = pad - 0.5 + offset * scaleX, oy = pad - 0.5;
      for (let j = 1; j < glyph.length; j++) {
        const path = glyph[j];
        const x0 = ox + path[0] * scaleX, y0 = oy + path[1] * scaleY;
        let x = x0, y = y0;
        for (let i = 2; i < path.length;) {
          const command = path[i++];
          if (typeof command === 'number') {
            const nx = ox + command * scaleX, ny = oy + path[i++] * scaleY;
            edge(x, y, nx, ny);
            x = nx; y = ny;
            continue;
          }
          const ax = x, ay = y;
          const bx = ox + command[0] * scaleX, by = oy + command[1] * scaleY;
          const cx = ox + command[2] * scaleX, cy = oy + command[3] * scaleY;
          const steps = Math.ceil(Math.sqrt(4 * Math.hypot(ax - 2 * bx + cx, ay - 2 * by + cy)));
          for (let n = 1; n <= steps; n++) {
            const t = n / steps, u = 1 - t;
            const nx = u*u*ax + 2*u*t*bx + t*t*cx;
            const ny = u*u*ay + 2*u*t*by + t*t*cy;
            edge(x, y, nx, ny);
            x = nx; y = ny;
          }
        }
        edge(x, y, x0, y0);
      }
    }

    const data = new Uint8Array(width * height);
    for (let y = 0; y < height; y++) {
      const xs = crossings[y].sort((a,b) => a - b);
      let next = 0;
      for (let i = y * width, x = 0; x < width; i++, x++) {
        while (x >= xs[next]) next++;
        const d = Math.sqrt(distance[i]) / range;
        data[i] = Math.round(127.5 * (1 + (next % 2 ? d : -d)));
      }
    }
    const result = {data, width, height, aspect: (width - 2 * pad) / cap};
    if (trace) {
      // One anchor per longitudinal strand, ordered around the tunnel's axis.
      const anchors = [];
      let j=0;
      for (let i=0;i<256;i++) {
        const distance=(i+.5)*length/256;
        while(j+1<segments.length && distance>=segments[j+1].start) j++;
        const s=segments[j], u=(distance-s.start)/s.len;
        const x=(s.x0+s.dx*u+.5-pad)/(width-2*pad)-.5;
        const y=.5-(s.y0+s.dy*u+.5-pad)/cap;
        anchors.push([x,y]);
      }
      anchors.sort((a,b)=>Math.atan2(a[1],a[0])-Math.atan2(b[1],b[0]));
      result.anchors=new Float32Array(anchors.flat());
    }
    return result;
  }

  window.makeType = () => {
    const result = {};
    for (const text of ['ALIVE','NO TIME','AGAIN','PARTY&GAME','PASSION GAME'])
      result[text] = sign(text, wide);
    for (const text of ['NO MATTER','FALL OR FLY','YOU CAN','LAUGH OR CRY'])
      result[text] = sign(text, narrow);
    return result;
  };
})();
