// WebGL 2 stage, self-contained for file:// playback.
(() => {
  const screen = `#version 300 es
  out vec2 uv;
  void main(){
    uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
    gl_Position=vec4(uv*2.-1.,0.,1.);
  }`;
  const reduce = `#version 300 es
  precision highp float;
  in vec2 uv;
  out vec4 frag;
  uniform highp sampler2D uInput;
  void main(){
    vec2 d=1.1/vec2(textureSize(uInput,0));
    vec2 v=vec2(d.x,-d.y);
    vec3 c=texture(uInput,uv).rgb*.32;
    c+=.17*(texture(uInput,uv+d).rgb+texture(uInput,uv-d).rgb+
            texture(uInput,uv+v).rgb+texture(uInput,uv-v).rgb);
    frag=vec4(min(c,vec3(3.)),1.);
  }`;
  const grade = `
  uniform highp sampler2D uBase,uB1,uB2,uB3,uB4,uB5;
  in vec2 uv;
  out vec4 frag;
  void main(){
    vec2 d=uv*2.-1.;
    vec3 base=texture(uBase,uv).rgb;
    vec3 bloom=texture(uB1,uv).rgb*.24+texture(uB2,uv).rgb*.22
       +texture(uB3,uv).rgb*.21+texture(uB4,uv).rgb*.19+texture(uB5,uv).rgb*.14;
    float gain=.58-.21*uLava.x+.23*uDisk.x;
    vec3 c=base+bloom*gain*vec3(1.,.74,.63);
    float vignette=1.-.215*dot(d,d);
    c*=vignette;
    // A long highlight shoulder keeps the centre creamy as the brightest stars overlap.
    c=.94*min(c,vec3(.63))+.404*(1.-exp(-2.35*max(c-.63,vec3(0.))));
    c+=vec3(.036,.055,.051)*smoothstep(.89,2.5,base.r);
    float grain=textureLod(uNoise,gl_FragCoord.xy/256.+fract(vec2(4.374,6.201)*floor(uFrame.x*30.)),0.).r-.5;
    c+=grain*(.006+.017*min(1.,c.r*2.));
    frag=vec4(sat(uLight.z)*c,1.);
  }`;
  function vessel() {
    const canvas=document.createElement('canvas');
    canvas.width=1000; canvas.height=400;
    const ctx=canvas.getContext('2d');
    function shape(d,color){
      ctx.fillStyle=color; ctx.fill(new Path2D(d));
    }
    const ink='#090404';
    const wall='#170a05';
    const edge='#351509';
    const box=(x,y,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(x,y,w,h);};
    // Terraced timber superstructure, pitched roof, slits of lamplight, iron bracing.
    box(161,189,646,103,wall);
    box(272,132,425,98,ink);
    shape('M206 144 L305 92 L622 92 L749 143 Z',ink);
    shape('M206 144 L305 92 L363 92 L439 144 Z',wall);
    shape('M327 102 L621 92 L749 143 L423 143Z',edge);
    shape('M114 202 L190 164 L766 164 L878 205 Z',ink);
    for(let i=0;i<2;i++){
      const y=i===0?144:208;
      for(let x=(i===0?275:176);x<(i===0?695:803);x+=22){
        box(x-5,y,4,52,edge);
        box(x,y,13,12,Math.cos(x*4.13)<-.09?'#ffa64a':'#602306');
      }
    }
    box(99,235,811,5,ink);
    for(let x=99;x<913;x+=23)box(x,233,5,42,ink);
    shape('M8 168 Q170 252 488 248 Q834 245 975 136 Q939 325 796 383 L178 383 Q69 341 8 168 Z',ink);
    shape('M11 170 Q372 386 973 137 Q611 355 21 197 Z',edge);
    shape('M24 218 Q410 389 958 193 Q634 366 27 228Z',wall);
    for(let i=0;i<23;i++) {
      const x=95+i*36;
      box(x,292-45*Math.pow((x-490)/400,2),9,8,i%3?'#943908':'#ffa837');
    }
    return canvas;
  }

  window.makeStage = (canvas) => {
    const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false});
    if(!gl)throw new Error('需要开启浏览器的 WebGL 2 图形加速。');
    const float=gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
    gl.disable(gl.DEPTH_TEST);
    const head='#version 300 es\n'+window.universe;
    function shader(type,src){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,src); gl.compileShader(shader);
      return shader;
    }
    function program(v,f) {
      const id=gl.createProgram();
      const vert=shader(gl.VERTEX_SHADER,v), frag=shader(gl.FRAGMENT_SHADER,f);
      gl.attachShader(id,vert); gl.attachShader(id,frag); gl.linkProgram(id);
      return {id,vert,frag,loc:{}};
    }
    const sky=program(screen,head+window.oceanGLSL+window.magmaGLSL+window.backdrop);
    const points=program(head+window.dustVertex,head+window.dustFragment);
    const trails=program(head+window.trailVertex,head+window.trailFragment);
    const down=program(screen,reduce);
    const finish=program(screen,head+grade);
    for (const pipe of [sky,points,trails,down,finish]) {
      const {id,loc,vert,frag}=pipe;
      if(!gl.getProgramParameter(id,gl.LINK_STATUS)) {
        throw new Error(gl.getShaderInfoLog(vert)+gl.getShaderInfoLog(frag)+gl.getProgramInfoLog(id));
      }
      gl.deleteShader(vert);gl.deleteShader(frag);
      const n=gl.getProgramParameter(id,gl.ACTIVE_UNIFORMS);
      for(let i=0;i<n;i++){
        const name=gl.getActiveUniform(id,i).name;
        loc[name]=gl.getUniformLocation(id,name);
      }
    }

    function texture(tile=false,mip=false){
      const tex=gl.createTexture(), kind=gl.TEXTURE_2D;
      gl.bindTexture(kind,tex);
      gl.texParameteri(kind,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
      gl.texParameteri(kind,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      for(const dir of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]){
        gl.texParameteri(kind,dir,tile?gl.REPEAT:gl.CLAMP_TO_EDGE);
      }
      return tex;
    }
    let seed=101107;
    function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
    const pixels=Uint8Array.from({length:256*256*4},()=>rand()*256);
    const noise=texture(true,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    gl.generateMipmap(gl.TEXTURE_2D);
    const ship=texture(false,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,vessel());
    gl.generateMipmap(gl.TEXTURE_2D);

    // Static seeds only. The GPU computes orbital positions and perspective on every seek.
    const count=148000;
    const buffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,Float32Array.from({length:count*12},rand),gl.STATIC_DRAW);
    function vao(instanced){
      const id=gl.createVertexArray();
      gl.bindVertexArray(id);
      for(let i=0;i<3;i++){
        gl.vertexAttribPointer(i,4,gl.FLOAT,false,48,i*16);
        gl.enableVertexAttribArray(i);
        gl.vertexAttribDivisor(i,instanced?1:0);
      }
      gl.bindVertexArray(null);
      return id;
    }
    const dots=vao(false),lines=vao(true);
    const levels=[];
    let width=0,height=0;
    function resize(maxWidth=1920) {
      let unit=Math.round(Math.min(maxWidth,Math.max(960,canvas.clientWidth*window.devicePixelRatio))/16);
      if(width===unit*16)return;
      canvas.width=width=unit*16;canvas.height=height=unit*9;
      for(const item of levels) {
        gl.deleteTexture(item.tex);
        gl.deleteFramebuffer(item.fb);
      }
      levels.length=0;
      for(let i=0;i<=5;i++){
        const w=Math.ceil(width/2**i), h=Math.ceil(height/2**i);
        const tex=texture();
        gl.texImage2D(gl.TEXTURE_2D,0,float?gl.RGBA16F:gl.RGBA8,w,h,0,gl.RGBA,float?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);
        const fb=gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
        if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('浏览器图形缓冲区初始化失败。');
        levels.push({w,h,tex,fb});
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    }
    function use(pipe,values) {
      gl.useProgram(pipe.id);
      if(values)for(const key in values){
        if(pipe.loc[key])gl.uniform4fv(pipe.loc[key],values[key]);
      }
    }
    function bindTexture(pipe,name,slot,tex){
      gl.activeTexture(gl.TEXTURE0+slot);gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.uniform1i(pipe.loc[name],slot);
    }
    function target(index){
      const dst=levels[index];
      gl.bindFramebuffer(gl.FRAMEBUFFER,dst?.fb||null);
      gl.viewport(0,0,dst?.w||width,dst?.h||height);
    }
    function render(t,cover=false) {
      const v=window.direct(t,cover,width,height);
      target(0);
      use(sky,v);
      bindTexture(sky,'uNoise',0,noise);
      bindTexture(sky,'uVessel',1,ship);
      gl.drawArrays(gl.TRIANGLES,0,3);
      gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
      use(points,v);
      bindTexture(points,'uNoise',0,noise);
      gl.bindVertexArray(dots);
      function draw(layer,n){
        gl.uniform1i(points.loc.uLayer,layer);
        gl.drawArrays(gl.POINTS,0,n);
      }
      if(v.uLava[0] < 1)draw(0,cover?22500:12500);
      draw(1,2750);
      if(v.uDisk[0]>0)draw(2,count);
      if(v.uNova[0]>0)draw(3,42700);
      if(v.uNova[0]>0||(!cover && t>=203.65 && t<=216)){
        gl.bindVertexArray(lines);
        use(trails,v);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,t<240?45:972);
      }
      gl.bindVertexArray(null);gl.disable(gl.BLEND);
      use(down);
      for(let i=1;i<=5;i++){
        target(i);
        bindTexture(down,'uInput',0,levels[i-1].tex);
        gl.drawArrays(gl.TRIANGLES,0,3);
      }
      target(-1);
      use(finish,v);
      bindTexture(finish,'uNoise',0,noise);
      bindTexture(finish,'uBase',1,levels[0].tex);
      for(let i=1;i<=5;i++)bindTexture(finish,'uB'+i,i+1,levels[i].tex);
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
    resize();
    return {render,resize};
  };
})();
