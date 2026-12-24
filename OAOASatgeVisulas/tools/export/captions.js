// Draw one strip at 4×, then reuse its alpha and luminance on both edges.
async ({lines}) => {
  const face = new FontFace('SourceHan', 'url("http://local.invalid/bold.otf")', {weight:'700'})
  document.fonts.add(await face.load())
  const sheet = document.createElement('canvas'), out = document.createElement('canvas')
  const k = 4
  out.width = 132
  out.height = 540
  sheet.width = k * out.width
  sheet.height = k * out.height
  const ctx = sheet.getContext('2d')
  const sample = out.getContext('2d')
  ctx.scale(k,k)
  ctx.strokeStyle = 'rgba(0,0,0,0.8)'
  ctx.lineWidth = 2.8
  ctx.lineJoin = 'round'
  ctx.fillStyle = '#ffffff'
  function ink(text,x,y) {
    ctx.save()
    ctx.shadowColor='rgba(0,0,0,0.8)'
    ctx.shadowBlur=6*k
    ctx.shadowOffsetY=2*k
    ctx.strokeText(text,x,y)
    ctx.restore()
    ctx.fillText(text,x,y)
  }
  sample.imageSmoothingQuality='high'
  return lines.map(line=>{
    ctx.clearRect(0,0,132,540)
    let y=46
    for (const run of line.match(/[a-zA-Z]+(?: [a-zA-Z]+)*|./gu)||[]) {
      if(run===' ') { y+=9; continue }
      const latin = /^[a-z]/i.test(run)
      ctx.font='700 '+(latin?44:46)+'px SourceHan'
      const m=ctx.measureText(run)
      const center=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2
      if (latin) {
        ctx.save()
        ctx.translate(66,y+m.actualBoundingBoxLeft)
        ctx.rotate(Math.PI/2)
        ink(run,0,center)
        ctx.restore()
        y+=m.actualBoundingBoxRight+m.actualBoundingBoxLeft
      } else {
        ink(run,66-m.width/2,y+21.5+center)
        y+=48
      }
    }
    if(y>526) throw Error('Caption too long: '+line)
    sample.clearRect(0,0,132,540)
    sample.drawImage(sheet,0,0,132,540)
    return out.toDataURL().split(',')[1]
  })
}
