import * as THREE from 'three'
import { setup } from '../../js/renderer.js'
// Pack BT.709 limited-range I420 on the GPU. Each RGBA pixel carries four
// consecutive samples, in top-down order. Chroma uses the mean of a 2×2 block.
function makeFrameReader(renderer) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2))
  mesh.frustumCulled = false
  const camera = new THREE.OrthographicCamera(-1,1,1,-1,0,2)
  const pass = (fragmentShader, {rgb}) => new THREE.ShaderMaterial({
    uniforms:{rgb:{value:rgb}}, depthTest:false, depthWrite:false,
    vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader
  })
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
  mesh.material = yuv
  return (stage, t, buffer) => {
    stage.render(t, false, rgb)
    renderer.setRenderTarget(packed)
    renderer.render(mesh,camera)
    renderer.readRenderTargetPixels(packed,0,0,480,1620,buffer)
  }
}
window.renderFilm = async function({start, count}) {
  const send = async (route, body) => {
    const response = await fetch(route, {method:'POST', body});
    if (!response.ok) throw Error(await response.text());
  };
  const stage = await setup(document.getElementById('stage'));
  stage.size(1920);
  const gl = stage.renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
  await send('info', gpu + ' / ' + gl.drawingBufferWidth + ' × ' + gl.drawingBufferHeight);
  if (gl.drawingBufferWidth !== 1920 || gl.drawingBufferHeight !== 1080) throw Error('Unexpected stage size');
  const read = makeFrameReader(stage.renderer);
  const buffer = new Uint8Array(1920 * 1080 * 1.5);
  const pending = [];
  for (let f=0; f<count; ++f) {
    const t = (start + f) / 60;
    read(stage,t,buffer);
    if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) throw Error('WebGL read failed at ' + f);
    // Fetch takes a snapshot of the bytes. The receiver enforces frame order.
    pending.push(send('frame/'+f, buffer));
    if (pending.length >= 4) await pending.shift();
  }
  await Promise.all(pending);
  await send('done','');
}
