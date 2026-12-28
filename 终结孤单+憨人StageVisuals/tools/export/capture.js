// No animation clock or adaptive resolution changes during export.
async function capture(count) {
  await vivaArt.decode();
  const socket = new WebSocket(location.href.replace(/^http:/, 'ws:') + 'frames');
  await new Promise((ok, fail) => { socket.onopen = ok; socket.onerror = fail; });
  const receipts = [];
  socket.onmessage = e => {
    const ack = receipts.shift();
    if (+e.data === ack.index) ack.ok();
    else ack.fail(Error('Out of sequence: ' + e.data));
  };
  socket.onclose = () => receipts.forEach(ack => ack.fail(Error('Capture interrupted')));

  const canvas = document.getElementById('stage');
  const gl = canvas.getContext('webgl2');
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  console.log(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  const w = 1920, h = 1080, output = new Uint8Array(w*h*4);
  const target = gl.PIXEL_PACK_BUFFER;
  const ring = Array.from({length: 4}, () => {
    const buf = gl.createBuffer();
    gl.bindBuffer(target, buf);
    gl.bufferData(target, output.byteLength, gl.STREAM_READ);
    return buf;
  });
  gl.bindBuffer(target, null);
  const sent = [];
  for (let i = 0; i < count + ring.length - 1; ++i) {
    if (i < count) {
      stageVisuals.render(i / 60, false);
      if (canvas.width !== w || canvas.height !== h) throw Error('Invalid frame dimensions');
      gl.bindBuffer(target, ring[i % ring.length]);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, 0);
      gl.bindBuffer(target, null);
      gl.flush();
    }
    const index = i - ring.length + 1;
    if (index >= 0) {
      gl.bindBuffer(target, ring[index % ring.length]);
      gl.getBufferSubData(target, 0, output);
      gl.bindBuffer(target, null);
      if (gl.isContextLost() || gl.getError()) throw Error('Failed to read frame ' + index);
      sent.push(new Promise((ok, fail) => {
        receipts.push({index, ok, fail});
        socket.send(output);
      }));
      if (sent.length >= 4) await sent.shift();
    }
  }
  await Promise.all(sent);
  socket.send('done');
}
