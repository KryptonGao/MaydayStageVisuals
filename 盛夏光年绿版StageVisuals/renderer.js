(() => {
  'use strict';
  const canvas = document.getElementById('stage');
  const gl = canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false});
  const S = window.SummerShaders;
  const ready = () => window.dispatchEvent(new Event('summer-ready'));
  const feedCanvas = document.createElement('canvas');
  feedCanvas.width=1280; feedCanvas.height=720;
  const drawFeed = window.SummerFeed(feedCanvas);
  const earth = new Image();
  earth.src=window.EarthSource;
  let draw;
  function build(){
    const half=gl.getExtension('EXT_color_buffer_float');
    const target=gl.TEXTURE_2D;
    const pipeline=(vs,fs)=>{
      const p=gl.createProgram();
      for(const [source,type] of [[vs,gl.VERTEX_SHADER],[fs,gl.FRAGMENT_SHADER]]){
        const shader=gl.createShader(type);
        gl.shaderSource(shader,source); gl.compileShader(shader);
        if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
        gl.attachShader(p,shader); gl.deleteShader(shader);
      }
      gl.linkProgram(p);
      if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
      const u={};
      for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
        const name=gl.getActiveUniform(p,i).name;
        u[name]=gl.getUniformLocation(p,name);
      }
      return {p,u};
    };
    const sky=pipeline(S.quad,S.backdrop), dust=pipeline(S.particles,S.spark);
    const ball=pipeline(S.sphereVertex,S.spherePixel);
    const blur=pipeline(S.quad,S.blur), finish=pipeline(S.quad,S.resolve);
    let width=0,height=0,buffer=[];
    function texture(w,h,hdr=false){
      const tex=gl.createTexture();
      gl.bindTexture(target,tex);
      gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texImage2D(target,0,hdr?gl.RGBA16F:gl.RGBA8,w,h,0,gl.RGBA,hdr?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);
      return tex;
    }
    function layer(w,h){
      const tex=texture(w,h,!!half), fbo=gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,target,tex,0);
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) throw Error('Framebuffer');
      return {tex,w,h,fbo};
    }
    const map=texture(1,1),feed=texture(1280,720);
    const uploadMap=()=>{
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(target,map);
      gl.texImage2D(target,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,earth);
      gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.REPEAT);
      gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.generateMipmap(target);
      ready();
    };
    if(earth.complete && earth.naturalWidth) uploadMap();
    else earth.onload=uploadMap;
    const noise=gl.createTexture();
    gl.activeTexture(gl.TEXTURE0+6);
    gl.bindTexture(gl.TEXTURE_3D,noise);
    gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    const voxels=new Uint8Array(64*64*64*4);
    let seed=58204;
    for(let i=0;i<voxels.length;i++) {
      seed=Math.imul(1664525,seed)+1013904223|0;
      voxels[i]=seed>>>24;
    }
    gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA8,64,64,64,0,gl.RGBA,gl.UNSIGNED_BYTE,voxels);
    gl.activeTexture(gl.TEXTURE0);
    function resize(){
      const pixelWidth=canvas.clientWidth*(window.devicePixelRatio || 1);
      const w=16*Math.min(120, Math.max(60,Math.ceil(pixelWidth/16)));
      if(width===w) return;
      width=canvas.width=w; height=canvas.height=width*9/16;
      for(const {tex,fbo} of buffer) {gl.deleteTexture(tex); gl.deleteFramebuffer(fbo);}
      buffer=[];
      for(let i=0;i<=5;i++) buffer.push(layer(Math.ceil(width/2**i),Math.ceil(height/2**i)));
    }
    const set=(l)=>{
      gl.bindFramebuffer(gl.FRAMEBUFFER,l?.fbo||null);
      gl.viewport(0,0,l?.w||width,l?.h||height);
    };
    function bind(index,loc,tex) {
      gl.activeTexture(gl.TEXTURE0+index);
      gl.bindTexture(target,tex);
      gl.uniform1i(loc,index);
    }
    const tri=()=>gl.drawArrays(gl.TRIANGLES,0,3);
    return (t,soften)=>{
      resize();
      const frame=window.SummerScore(t,soften);
      function use({p,u}){
        gl.useProgram(p);
        for(const name of ['clock','core','field','space','energy','detail']) {
          if(u[name])gl.uniform4fv(u[name],frame[name]);
        }
        if(u.resolution) gl.uniform2f(u.resolution,width,height);
        if(u.mode) gl.uniform1i(u.mode,frame.mode);
        if(u.noiseTex) gl.uniform1i(u.noiseTex,6);
        return u;
      }
      set(buffer[0]); gl.disable(gl.BLEND);
      let u=use(sky);
      bind(0,u.social,feed);
      if(frame.feed){
        drawFeed(t,soften);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
        gl.texSubImage2D(target,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,feedCanvas);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
      }
      gl.uniform1i(u.feed,frame.feed);
      tri();
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE);
      u=use(dust);
      function scatter(kind,count,weight=1){
        gl.uniform1i(u.kind,kind);
        gl.uniform1f(u.weight,weight);
        gl.drawArrays(gl.POINTS,0,count);
      }
      if(frame.field[0]>.01)scatter(0,frame.field[0]<.33?156000:368000);
      if(frame.field[0]>.29 && !frame.cover)scatter(4,260000);
      if(frame.space[1]>.01)scatter(1,4700);
      if(frame.burst>=0)scatter(2,114000,.73);
      gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      u=use(ball);
      bind(0,u.mapTex,map);
      const orb=(x,y,r,opacity,surface,id)=>{
        if(opacity<.002)return;
        gl.uniform1i(u.surface,surface);
        gl.uniform1f(u.satellite,id);
        gl.uniform4f(u.sphere,x,y,r,opacity);
        tri();
      };
      const [r,sun,sat,outer]=frame.core;
      const bob=.021*Math.sin(t*.98);
      for(const side of [-1,1]) {
        orb(side*(.689+.016*Math.sin(t*.69)),.276+bob,.062,outer,frame.satMode,2);
        orb(side*(.533+.025*Math.cos(t*.84)),frame.detail[2]-bob,.085+.006*Math.sin(t*1.18),sat,frame.satMode,1);
      }
      orb(0,frame.cover?.017:0,r,sun,frame.mode,0);
      if(frame.energy[0]>0 && frame.energy[3]>0){
        gl.blendFunc(gl.ONE,gl.ONE);
        u=use(dust); scatter(3,72500);
      }
      gl.disable(gl.BLEND);
      gl.useProgram(blur.p);
      u=blur.u;
      for(let i=1;i<buffer.length;i++){
        const input=buffer[i-1];
        set(buffer[i]);
        bind(0,u.src,input.tex);
        gl.uniform2f(u.stepSize,1.35/input.w,1.35/input.h);
        tri();
      }
      set(null);
      u=use(finish);
      for(const [i,k] of ['src','halo1','halo2','halo3','halo4'].entries())bind(i,u[k],buffer[[0,1,2,4,5][i]].tex);
      tri();
    };
  }
  let soften=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const flashStatus=document.createElement('span');
  flashStatus.id='flash-status'; flashStatus.setAttribute('role','status');
  document.getElementById('screen').append(flashStatus);
  let timer;
  window.addEventListener('keydown',e=>{
    if(e.code!=='KeyR'||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;
    soften=!soften;
    flashStatus.textContent=soften?'已减弱闪光':'已恢复舞台闪光';
    clearTimeout(timer);
    timer=setTimeout(()=>flashStatus.textContent='',1450);
    ready();
  });
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();draw=null;});
  canvas.addEventListener('webglcontextrestored',ready);
  window.SummerStage={
    render(t){
      if(!gl)throw Error('WebGL 2 is unavailable');
      if(gl.isContextLost())return;
      if(!draw)draw=build();
      draw(t,soften);
    }
  };
})();
