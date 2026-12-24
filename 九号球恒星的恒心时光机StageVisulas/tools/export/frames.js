'use strict';

// Pack BT.709 limited-range I420 on the GPU. Each RGBA pixel carries four
// consecutive samples, in top-down order. Chroma uses the mean of a 2×2 block.
function makeFrameReader() {
  const {renderer, pass, paint} = Stage;
  const rgb = new THREE.WebGLRenderTarget(1920, 1080, {depthBuffer:false});
  const packed = new THREE.WebGLRenderTarget(480, 1620, {depthBuffer:false});
  const yuv = pass(`
    uniform sampler2D rgb;
    vec3 readRGB(vec2 at) {
      return texture2D(rgb,vec2(at.x/1920.,1.-at.y/1080.)).rgb;
    }
    void main() {
      vec2 p = floor(gl_FragCoord.xy);
      vec4 samples;
      if (p.y < 1080.) {
        for (int i=0; i<4; ++i) {
          vec3 c=readRGB(vec2(p.x*4.+float(i),p.y)+.5);
          samples[i]=16.+219.*dot(c,vec3(.2126,.7152,.0722));
        }
      } else {
        vec2 a = vec2(mod(p.x,240.)*8., mod(p.y,270.)*4.+2.*floor(p.x/240.));
        vec3 k = p.y < 1350. ? vec3(-.114572,-.385428,.5) : vec3(.5,-.454153,-.045847);
        for (int i=0; i<4; ++i) {
          vec3 c=readRGB(a+vec2(1.+float(i)*2.,1.));
          samples[i]=128.+224.*dot(c,k);
        }
      }
      gl_FragColor = samples/255.;
    }`,{rgb:rgb.texture});
  // The player normally displays the final pass directly on the screen.
  // Redirect only its default framebuffer for this isolated, offline render.
  const set = renderer.setRenderTarget.bind(renderer);
  renderer.setRenderTarget = target => set(target ?? rgb);
  return buffer => {
    set(packed);
    paint(yuv);
    renderer.readRenderTargetPixels(packed,0,0,480,1620,buffer);
  };
}

async function renderFilm({start, count}) {
  const send = async (route, body) => {
    const response = await fetch(route, {method:'POST', body});
    if (!response.ok) throw Error(await response.text());
  };
  const paintLyrics = await makeCaptions();
  await Stage.ready;
  Stage.resize();
  const gl = Stage.renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
  await send('info', gpu + ' / ' + gl.drawingBufferWidth + ' × ' + gl.drawingBufferHeight);
  if (gl.drawingBufferWidth !== 1920 || gl.drawingBufferHeight !== 1080) throw Error('Unexpected stage size');
  const read = makeFrameReader();
  const buffer = new Uint8Array(1920 * 1080 * 1.5);
  const pending = [];
  for (let f=0; f<count; ++f) {
    const t = (start + f) / 60;
    Stage.show(t,false,false);
    paintLyrics(t);
    read(buffer);
    if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) throw Error('WebGL read failed at ' + f);
    // Fetch takes a snapshot of the bytes. The receiver enforces frame order.
    pending.push(send('frame/'+f, buffer));
    if (pending.length >= 4) await pending.shift();
  }
  await Promise.all(pending);
  await send('done','');
}
