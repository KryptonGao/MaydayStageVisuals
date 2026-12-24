'use strict';

// Keep export edits local. The stage player and its LRC-derived cues stay intact.
async function makeCaptions() {
  const font = new FontFace('MedleyBold', 'url("bold.otf")', {weight: '700'});
  document.fonts.add(await font.load());
  const trim = new Map([[20.42, 20.30], [182.43, 182.53], [198.29, 198.52]]);
  const rows = window.LYRICS.map(([at, text]) => [trim.get(at) ?? at, text]);

  // Draw one high-resolution strip and sample it twice without reflecting glyphs.
  const strip = document.createElement('canvas');
  const scale = 3;
  strip.width = 132 * scale;
  strip.height = 1080 * scale;
  const ctx = strip.getContext('2d');
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = 'rgba(0,0,0,0.76)';
  ctx.fillStyle = '#fff';
  function ink(s, x, y) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.85)';
    ctx.shadowBlur = 6 * scale;
    ctx.shadowOffsetY = 2 * scale;
    ctx.strokeText(s, x, y);
    ctx.restore();
    ctx.fillText(s, x, y);
  }
  function typeset(line) {
    ctx.clearRect(0, 0, 132, 1080);
    ctx.save();
    let top = 46;
    const runs = line.match(/[a-zA-Z0-9][a-zA-Z0-9\x20-\x2f\x3a-\x40’“”–—]*|./gu) || [];
    for (const run of runs) {
      if (/^\s+$/.test(run)) { top += 16; continue; }
      if (/^[a-zA-Z0-9]/.test(run)) {
        ctx.save();
        ctx.font = '700 44px MedleyBold';
        const m = ctx.measureText(run.trimEnd());
        ctx.translate(66, top + m.actualBoundingBoxLeft);
        ctx.rotate(Math.PI / 2);
        ink(run.trimEnd(), 0, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
        ctx.restore();
        top += m.width + 8;
      } else {
        ctx.font = '700 46px MedleyBold';
        ctx.textAlign = 'center';
        const m = ctx.measureText('国');
        ink(run, 66, top + 22.5 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
        ctx.textAlign = 'left';
        top += 48;
      }
    }
    ctx.restore();
    if (top > 1080) throw Error('Caption overflows at ' + line);
  }
  const texture = new THREE.CanvasTexture(strip);
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  // Explicit coverage sampling keeps the 3x antialiasing, including the thin outline.
  const mat = Stage.pass(`
    uniform sampler2D strip;
    void main() {
      float x = gl_FragCoord.x;
      if (x > 132. && x < 1788.) discard;
      vec2 coord = vec2((x > 960. ? x - 1788. : x) / 132., gl_FragCoord.y / 1080.);
      vec4 c = vec4(0.);
      for (int i=-1; i<=1; ++i) for (int j=-1; j<=1; ++j) {
        vec4 a = texture2D(strip,coord+vec2(float(i),float(j))/vec2(396.,3240.));
        c += vec4(a.rgb*a.a,a.a);
      }
      gl_FragColor = vec4(c.rgb/max(c.a,.0001), c.a / 9.);
    }`, {strip: texture}, Stage.alpha);
  let cachedText = '';
  return function paintLyrics(t) {
    // A lyric holds at full opacity up to the very frame its successor replaces it.
    const text = rows.findLast(([at]) => at <= t)?.[1];
    if (!text) return;
    if (cachedText !== text) {
      typeset(text);
      texture.needsUpdate = true;
      cachedText = text;
    }
    Stage.paint(mat);
  };
}
