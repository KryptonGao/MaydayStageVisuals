(() => {
  'use strict';
  const canvas = document.getElementById('stage');
  const gl = canvas.getContext('webgl2', {
    alpha:false, antialias:false, depth:false, stencil:false, powerPreference:'high-performance'
  });
  // The offline canvas renders the moving 2D layers at full size every frame.
  // Interactive playback keeps the lighter 720p / 30 Hz cache.
  const offline = canvas.hasAttribute('data-offline');
  const plate = document.createElement('canvas');
  plate.width=offline ? 1920 : 1280;
  plate.height=offline ? 1080 : 720;
  const ctx = plate.getContext('2d',{alpha:false});
  ctx.scale(plate.width/1280,plate.height/720);
  let lastPlate=-1, overlay=0, state;

  function program(fragment) {
    const p=gl.createProgram();
    function attach(type,source) {
      const s=gl.createShader(type);
      gl.shaderSource(s,source);
      gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p,s);
      gl.deleteShader(s);
    }
    attach(gl.VERTEX_SHADER,window.stageGL.vertex);
    attach(gl.FRAGMENT_SHADER,fragment);
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const u={};
    for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++) {
      const name=gl.getActiveUniform(p,i).name;
      u[name]=gl.getUniformLocation(p,name);
    }
    return {p,u};
  }
  function texture(unit,w,h,filter,wrap,data=null) {
    const tex=gl.createTexture();
    gl.activeTexture(gl.TEXTURE0+unit);
    gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter===gl.NEAREST ? filter : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
    return tex;
  }
  function target(tex) {
    const f=gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER,f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)
      throw Error('Framebuffer incomplete');
    return f;
  }
  function setup() {
    const noise=program(window.stageGL.field);
    const sky=program(window.stageGL.sky);
    const mix=program(window.stageGL.composite);
    let seed=11053;
    const bytes=new Uint8Array(256*256*4);
    for(let i=0;i<bytes.length;i++) {
      seed^=seed<<13; seed^=seed>>>17; seed^=seed<<5;
      bytes[i]=seed>>>24;
    }
    const source=texture(0,256,256,gl.NEAREST,gl.REPEAT,bytes);
    const flow=texture(1,2048,2048,gl.LINEAR_MIPMAP_LINEAR,gl.REPEAT);
    const temp=target(flow);
    gl.viewport(0,0,2048,2048);
    gl.useProgram(noise.p);
    gl.uniform1i(noise.u.seed,0);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.deleteFramebuffer(temp);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.deleteTexture(source);
    gl.deleteProgram(noise.p);

    texture(2,plate.width,plate.height,gl.LINEAR,gl.CLAMP_TO_EDGE);
    const frame=texture(3,canvas.width,canvas.height,gl.LINEAR_MIPMAP_LINEAR,gl.CLAMP_TO_EDGE);
    const buffer=target(frame);
    gl.useProgram(sky.p);
    gl.uniform1i(sky.u.field,1);
    gl.uniform1i(sky.u.plate,2);
    gl.useProgram(mix.p);
    gl.uniform1i(mix.u.frame,3);
    state={sky,mix,buffer};
    lastPlate=-1;
  }
  function backdrop(s) {
    const time=s.time;
    if(!(s.scene===2 && time>=35.69 && time<48.58) && s.scene!==4 &&
       !(s.scene===7 && time>=152.4 && time<157.12)) return 0;
    const index=Math.floor(time*30)*2 + Number(s.reduced);
    if(offline || index!==lastPlate) {
      lastPlate=index;
      const [k,h]=s.pulse;
      if(s.scene===2 || s.scene===7) {
        overlay=window.paintFeed(ctx,time,k,h,s.reduced);
      } else {
        const w=Math.max(0,Math.min(1,(time-57.05)*3.1));
        overlay=w*w*(3-2*w);
        if(overlay) window.paintSignal(ctx,time,k,h,s.reduced);
      }
      if(overlay) {
        gl.activeTexture(gl.TEXTURE2);
        gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,plate);
      }
    }
    return overlay;
  }
  function render(t,reduced) {
    if(!gl) throw Error('WebGL 2 unavailable');
    if(gl.isContextLost()) return;
    const width=canvas.getBoundingClientRect().width;
    const unit=Math.max(40,Math.min(120,Math.ceil(width*window.devicePixelRatio/16)));
    const w=unit*16, h=unit*9;
    if(canvas.width!==w || canvas.height!==h) {
      canvas.width=w; canvas.height=h;
      if(state) {
        gl.activeTexture(gl.TEXTURE3);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      }
    }
    if(!state) setup();
    const s=window.stageScore(t,reduced);
    const {sky,mix,buffer}=state, u=sky.u;
    gl.viewport(0,0,w,h);
    gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
    gl.useProgram(sky.p);
    gl.uniform2f(u.size,w,h);
    gl.uniform1f(u.t,s.time);
    gl.uniform1i(u.scene,s.scene);
    gl.uniform1f(u.reduced,+reduced);
    gl.uniform1f(u.overlay,backdrop(s));
    for(const key of ['core','light','lens','side','pulse']) gl.uniform4fv(u[key],s[key]);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.activeTexture(gl.TEXTURE3);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.useProgram(mix.p);
    gl.uniform1f(mix.u.fade,s.light[2]);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();state=null;});
  window.stageVisuals={render};
})();
