// Rasterize only the transparent caption strip. FFmpeg places it on both edges.
async (texts) => {
  const font = new FontFace("SourceHan", 'url("bold.otf")', {weight:"700"});
  document.fonts.add(await font.load());
  const S = 4, W = 132, H = 1080, top = 46, step = 48;
  const canvas = document.createElement('canvas'), small = document.createElement('canvas');
  canvas.width = W*S; canvas.height = H*S;
  small.width = W; small.height = H;
  const g = canvas.getContext('2d'), out = small.getContext('2d');
  out.imageSmoothingQuality = 'high';
  g.lineJoin = 'round';
  g.lineWidth = 2.6*S;
  g.strokeStyle = 'rgba(0,0,0,.78)';
  g.fillStyle = '#FFFFFF';
  function draw(text, x, y) {
    g.save();
    g.shadowColor = 'rgba(0,0,0,.82)';
    g.shadowBlur = S*6;
    g.shadowOffsetY = S*2.5;
    g.strokeText(text,x,y);
    g.restore();
    g.fillText(text,x,y);
  }
  return texts.map(text => {
    g.clearRect(0,0,canvas.width,canvas.height);
    // Preserve the English phrase, including its interior spaces, as a single run.
    const runs = text.match(/[A-Za-z0-9][A-Za-z0-9 .,?!'’–-]*|./gu) || [];
    let y = top*S;
    for (let run of runs) {
      if (run === ' ') { y += 8*S; continue; }
      run = run.trimEnd();
      const latin = /^[A-Za-z0-9]/.test(run);
      g.font = '700 ' + S*(latin ? 44 : 46) + 'px SourceHan';
      const m = g.measureText(run);
      const mid = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent)/2;
      if (latin) {
        g.save();
        g.translate(W*S/2, y + m.actualBoundingBoxLeft);
        g.rotate(Math.PI/2);
        draw(run, 0, mid);
        g.restore();
        y += m.actualBoundingBoxLeft + m.actualBoundingBoxRight + 8*S;
      } else {
        draw(run, (W*S-m.width)/2, y+21.5*S+mid);
        y += step*S;
      }
    }
    if (y > (H-24)*S) throw Error('Caption exceeds space: ' + text);
    out.clearRect(0,0,W,H);
    out.drawImage(canvas,0,0,W,H);
    return small.toDataURL().split(',')[1];
  });
}
