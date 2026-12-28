(() => {
  'use strict';
  const canvas = document.getElementById('stage');
  const gl = canvas.getContext('webgl2', {
    alpha:false, antialias:false, depth:false, stencil:false, powerPreference:'high-performance'
  });
  const S=window.stageShaders;
  function program(vertex,fragment) {
    const handle=gl.createProgram();
    for (const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader=gl.createShader(type);
      gl.shaderSource(shader,code);
      gl.compileShader(shader);
      gl.attachShader(handle,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(handle);
    if (!gl.getProgramParameter(handle,gl.LINK_STATUS)) {
      const errors=gl.getAttachedShaders(handle).map(s=>gl.getShaderInfoLog(s));
      throw Error(errors.join('\n')+gl.getProgramInfoLog(handle));
    }
    const loc={};
    for (let i=0; i<gl.getProgramParameter(handle,gl.ACTIVE_UNIFORMS); i++) {
      const {name}=gl.getActiveUniform(handle,i);
      loc[name]=gl.getUniformLocation(handle,name);
    }
    gl.useProgram(handle);
    ['source','bloom1','bloom2','bloom3','bloom4','bloom5','chart','noiseMap']
      .forEach((name,i)=>{if(loc[name])gl.uniform1i(loc[name],i)});
    return { handle, loc };
  }
  function bind(unit,tex) {
    gl.activeTexture(gl.TEXTURE0+unit);
    gl.bindTexture(gl.TEXTURE_2D,tex);
  }
  function texture(unit,w,h,format,type,data,wrap=gl.CLAMP_TO_EDGE) {
    const tex=gl.createTexture();
    bind(unit,tex);
    for (const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D,axis,wrap);
    for (const filter of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])
      gl.texParameteri(gl.TEXTURE_2D,filter,gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D,0,format,w,h,0,
      format===gl.R8?gl.RED:format===gl.RGB8?gl.RGB:gl.RGBA,type,data);
    return tex;
  }
  function buffer(w,h,hdr) {
    const tex=texture(0,w,h,hdr?gl.RGBA16F:gl.RGBA8,hdr?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);
    const fbo=gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)
      throw Error('Framebuffer incomplete');
    return {tex,fbo,w,h};
  }
  function target(pass){
    gl.bindFramebuffer(gl.FRAMEBUFFER,pass?.fbo||null);
    gl.viewport(0,0,pass?.w||canvas.width,pass?.h||canvas.height);
  }
  function activate({handle,loc},state){
    gl.useProgram(handle);
    if(!state)return;
    if(loc.resolution)gl.uniform2f(loc.resolution,canvas.width,canvas.height);
    if(loc.light)gl.uniform2fv(loc.light,state.light);
    for(const key of ['time','scene','music'])
      if(loc[key])gl.uniform4fv(loc[key],state[key]);
  }
  function generator(seed) {
    return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  }
  function particles(count,groupSize,seed) {
    const vao=gl.createVertexArray(), buf=gl.createBuffer();
    const data=new Float32Array(count*12);
    const random=generator(seed), shared=generator(9773);
    const group=new Float32Array(4);
    for(let i=0;i<count;i++) {
      if(i%groupSize===0) {
        for(let j=0;j<4;j++)group[j]=shared();
      }
      for(let j=0;j<8;j++)data[i*12+j]=random();
      data.set(group,i*12+8);
    }
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,buf);
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    for(let i=0;i<3;i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,4,gl.FLOAT,false,48,i*16);
      gl.vertexAttribDivisor(i,1);
    }
    gl.bindVertexArray(null);
    return {vao,count};
  }
  function setup() {
    if(!gl)throw Error('WebGL 2 unavailable');
    const hdr=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'));
    const sky=program(S.quad,S.sky), dust=program(S.particles,S.grain);
    const blur=program(S.quad,S.blur), lens=program(S.quad,S.lens);
    const chart=texture(6,12,5,gl.RGB8,gl.UNSIGNED_BYTE,null);
    const random=generator(1987);
    texture(7,256,256,gl.R8,gl.UNSIGNED_BYTE,
      Uint8Array.from({length:65536},()=>random()*256),gl.REPEAT);
    const layers=[
      [68*304,304], [68*9,9], [118,1], [16320,160], // azure cascades
      [14800,1], [2970,1], [136,1],                 // descending colour
      [42240,220], [2240,14], [166,1],              // stardust
      [15600,12], [720,9], [66,1]                   // cover
    ].map(([count,n],i)=>particles(count,n,13211+i*6361));

    let passes=[];
    let limit=2560;
    function resize() {
      const dpr=window.devicePixelRatio||1;
      const w=16*Math.ceil(Math.max(480,Math.min(limit,canvas.clientWidth*dpr))/16);
      if(w===canvas.width&&passes.length)return;
      canvas.width=w;
      canvas.height=9*w/16;
      for(const {tex,fbo} of passes) {
        gl.deleteTexture(tex); gl.deleteFramebuffer(fbo);
      }
      passes=Array.from({length:6},(_,i)=>buffer(
          Math.ceil(w/(2**i)),Math.ceil(canvas.height/(2**i)),hdr));
    }
    function render(t,reduced,idle) {
      resize();
      const state=score(t,reduced,idle);
      bind(6,chart);
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,12,5,gl.RGB,gl.UNSIGNED_BYTE,state.chart);
      target(passes[0]);
      activate(sky,state);
      gl.drawArrays(gl.TRIANGLES,0,3);
      activate(dust,state);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE,gl.ONE);
      for(let i=0;i<layers.length;i++) {
        const channel=i<4?0:i<7?1:i<10?2:3;
        if(state.scene[channel]<=.0001)continue;
        gl.uniform1i(dust.loc.layer,i);
        gl.bindVertexArray(layers[i].vao);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,layers[i].count);
      }
      gl.disable(gl.BLEND);
      gl.bindVertexArray(null);
      activate(blur);
      for(let i=1;i<passes.length;i++) {
        target(passes[i]);
        bind(0,passes[i-1].tex);
        gl.drawArrays(gl.TRIANGLES,0,3);
      }
      target(null);
      activate(lens,state);
      passes.forEach(({tex},i)=>bind(i,tex));
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
    return {render,lowerResolution() {
      if(canvas.width>1152)limit=Math.max(1152,Math.floor(canvas.width*.80/16)*16);
    }};
  }
  let stage=null;
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();
    document.getElementById('song').pause();
    stage=null;
  });
  window.stageVisuals={
    render(t,reduced=false,idle=0){
      if(gl?.isContextLost())return;
      stage??=setup();
      stage.render(t,reduced,idle);
    },
    lowerResolution(){stage?.lowerResolution()}
  };
})();
