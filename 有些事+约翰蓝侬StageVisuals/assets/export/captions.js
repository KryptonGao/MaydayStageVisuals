// 1920 × 1080. Each cue is one complete sung line. Reuse the same
// transparent strip on each side, so both edges change on the same frame.
window.Captions = (() => {
  // Align to the lead vocal in the edited medley. End on the next cue
  // when the singer continues, leaving real instrumental breaks blank.
  const timings = [
    [0.55,8.00], [8.00,16.08],
    [23.05,27.25], [27.25,30.94], [30.94,36.48],
    [37.86,42.03], [42.03,45.66], [45.66,51.52],
    [52.52,56.27], [56.27,59.53], [59.53,64.10], [64.10,69.86],
    [89.48,93.22], [93.22,96.34], [96.34,101.00], [101.00,107.16],
    [107.68,117.36], [118.68,126.08], [126.08,133.53],
    [133.53,140.92], [140.92,149.04]
  ];
  if(timings.length!==MEDLEY.lyrics.length) throw Error('Check cue order');
  const cues = MEDLEY.lyrics.map(({text},i) => {
    const [start,end]=timings[i];
    return {first:Math.round(60*start), stop:Math.round(60*end), text};
  });
  const cache = new Map();
  const width=108, height=896, scale=3;
  async function init(){
    const face = new FontFace('LyricHan','local("SourceHanSansSC-Bold")',{weight:'700'});
    await face.load();
    document.fonts.add(face);
    for(const {text} of cues) if(!cache.has(text)) cache.set(text,strip(text));
  }
  function strip(text){
    const canvas = document.createElement('canvas');
    canvas.width=width*scale; canvas.height=height*scale;
    const pen=canvas.getContext('2d');
    pen.scale(scale,scale);
    pen.fillStyle='#FFFFFF';
    pen.strokeStyle='rgba(0,0,0,.79)';
    pen.lineWidth=3.25;
    pen.lineJoin='round';
    pen.textAlign='center';
    pen.textBaseline='alphabetic';
    function ink(run,x,y){
      pen.save();
      pen.shadowColor='rgba(0,0,0,.89)';
      pen.shadowOffsetY=2.35*scale;
      pen.shadowBlur=4.8*scale;
      pen.strokeText(run,x,y);
      pen.restore();
      pen.fillText(run,x,y);
    }
    let top=46;
    const words=text.match(/[A-Za-z]+(?:[ ’'-][A-Za-z]+)*|[^\s]/gu);
    for(const [i,word] of words.entries()){
      const english=/[A-Za-z]/.test(word);
      if(english){
        pen.save();
        pen.font='700 44px LyricHan';
        const m=pen.measureText(word);
        pen.translate(width/2,top+m.actualBoundingBoxLeft);
        pen.rotate(Math.PI/2);
        ink(word,0,(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);
        pen.restore();
        top+=Math.ceil(m.actualBoundingBoxLeft+m.actualBoundingBoxRight)+6;
      }else{
        pen.font='700 46px LyricHan';
        if(i===0) top+=pen.measureText(word).actualBoundingBoxAscent-40;
        ink(word,width/2,top+40);
        top+=48;
      }
    }
    if(top>height-8) throw Error('Lyric overflow '+text);
    const bitmap=document.createElement('canvas');
    bitmap.width=width; bitmap.height=height;
    const out=bitmap.getContext('2d');
    out.imageSmoothingQuality='high';
    out.drawImage(canvas,0,0,width,height);
    return bitmap;
  }
  function paint(ctx,n){
    const line=cues.find(c=>n>=c.first && n<c.stop);
    if(!line) return;
    const art=cache.get(line.text);
    for(const x of [66,1920-66]) ctx.drawImage(art,x-width/2,0);
  }
  return {init,paint,cues};
})();
