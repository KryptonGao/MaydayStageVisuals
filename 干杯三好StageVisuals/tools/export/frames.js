// Offline only. Render to an RGBA framebuffer and pack BT.709 I420 on the GPU.
async function renderFilm({lines,start,count}) {
  // Frame data travels in order on one backpressured binary stream.
  const socket=new WebSocket(location.href.replace(/^http:/,'ws:')+'frames');
  await new Promise((ok,fail)=>{socket.onopen=ok;socket.onerror=fail});
  const receipts=[];
  socket.onmessage=({data})=>{
    const ack=receipts.shift();
    if(ack.i===Number(data))ack.resolve();
    else ack.reject(Error('Wrong frame acknowledgement '+data));
  };
  socket.onclose=()=>{for(const ack of receipts)ack.reject(Error('Encoder disconnected'))};
  function sendFrame(i,bytes){
    return new Promise((resolve,reject)=>{
      receipts.push({i,resolve,reject});
      socket.send(bytes);
    });
  }
  async function send(route,body){
    const response=await fetch(route,{method:'POST',body});
    if(!response.ok)throw Error(await response.text());
    await response.text();
  }
  const font=new FontFace('HanBold','url("bold.otf")',{weight:'700'});
  document.fonts.add(await font.load());
  const canvas=document.getElementById('stage');
  const stage=window.GBStage;
  stage.render(0);
  const gl=canvas.getContext('webgl2');
  if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')))
    throw Error('Requires WebGL2 with floating point render targets');
  const ext=gl.getExtension('WEBGL_debug_renderer_info');
  const gpu=gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER);
  if(canvas.width!==1920||canvas.height!==1080) throw Error('Invalid resolution');
  const captions=document.createElement('canvas'), small=document.createElement('canvas');
  const scale=4;
  small.width=132; small.height=1080;
  captions.width=132*scale; captions.height=1080*scale;
  const ctx=captions.getContext('2d'), dest=small.getContext('2d');
  dest.imageSmoothingQuality='high';
  ctx.scale(scale,scale);
  ctx.lineWidth=2.6; ctx.lineJoin='round'; ctx.strokeStyle='rgba(0,0,0,.78)';
  ctx.fillStyle='#fff';
  function ink(s,x,y){
    ctx.save();ctx.shadowColor='rgba(0,0,0,.85)';ctx.shadowBlur=6*scale;ctx.shadowOffsetY=2*scale;
    ctx.strokeText(s,x,y);ctx.restore();ctx.fillText(s,x,y);
  }
  function caption(text){
    ctx.clearRect(0,0,132,1080);
    let y=46;
    for(const run of text.match(/[A-Za-z0-9][A-Za-z0-9 .,?!'’“”–—-]*|./gu)||[]){
      if(run===' '){ y+=10;continue; }
      const latin=/^[A-Za-z0-9]/.test(run), str=run.trimEnd();
      ctx.font='700 '+(latin?44:46)+'px HanBold';
      const m=ctx.measureText(str);
      const center=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;
      if(latin){
        ctx.save();ctx.translate(66,y+m.actualBoundingBoxLeft);ctx.rotate(Math.PI/2);
        ink(str,0,center);ctx.restore();
        y+=m.actualBoundingBoxLeft+m.actualBoundingBoxRight+8;
      }else{
        ink(str,66-m.width/2,y+21.5+center);
        y+=48;
      }
    }
    if(y>1060)throw Error('Lyric overflow '+text);
    dest.clearRect(0,0,132,1080);dest.drawImage(captions,0,0,132,1080);
    gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,strip);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,small);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  }
  const rows=lines.map(([t,text],i)=>{
    const next=lines[i+1]?.[0]??Infinity;
    return [Math.round(60*t),Math.round(60*next),text];
  });
  function tex(){
    const id=gl.createTexture(), T=gl.TEXTURE_2D;
    gl.bindTexture(T,id);
    for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(T,p,gl.LINEAR);
    for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(T,p,gl.CLAMP_TO_EDGE);
    return id;
  }
  function target(w,h){
    const texture=tex(), fb=gl.createFramebuffer();
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Framebuffer');
    return {texture,fb};
  }
  gl.activeTexture(gl.TEXTURE8);
  const rgb=target(1920,1080), packed=target(480,1620), strip=tex();
  const pass=gl.createProgram();
  function attach(type,source){
    const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(pass,s);
  }
  attach(gl.VERTEX_SHADER,`#version 300 es
  void main(){gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0.,1.);}`);
  attach(gl.FRAGMENT_SHADER,`#version 300 es
  precision highp float;
  uniform highp sampler2D rgb,caption;
  out vec4 frag;
  vec3 readRGB(vec2 at){
    vec3 c=textureLod(rgb,vec2(at.x/1920.,1.-at.y/1080.),0.).rgb;
    if(at.x<132.||at.x>1788.){
      vec4 s=textureLod(caption,vec2(at.x>960.?at.x-1788.:at.x,at.y)/vec2(132.,1080.),0.);
      c=c*(1.-s.a)+s.rgb;
    }
    return c;
  }
  void main(){
    vec2 p=floor(gl_FragCoord.xy);
    vec4 samples;
    if(p.y<1080.){
      for(int i=0;i<4;++i){
        vec3 c=readRGB(vec2(p.x*4.+float(i),p.y)+.5);
        samples[i]=16.+219.*dot(c,vec3(.2126,.7152,.0722));
      }
    }else{
      vec2 a=vec2(mod(p.x,240.)*8.,mod(p.y,270.)*4.+2.*floor(p.x/240.));
      vec3 k=p.y<1350.?vec3(-.114572,-.385428,.5):vec3(.5,-.454153,-.045847);
      for(int i=0;i<4;++i){
        vec3 c=readRGB(a+vec2(1.+float(i)*2.,1.));
        samples[i]=128.+224.*dot(c,k);
      }
    }
    frag=samples/255.;
  }`);
  gl.linkProgram(pass);
  if(!gl.getProgramParameter(pass,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pass));
  gl.useProgram(pass);
  gl.uniform1i(gl.getUniformLocation(pass,'rgb'),8);
  gl.uniform1i(gl.getUniformLocation(pass,'caption'),9);
  gl.disable(gl.DITHER);
  const buffer=new Uint8Array(3110400);
  const pending=[];
  const P=gl.PIXEL_PACK_BUFFER;
  const ring=Array.from({length:4},()=>{
    const id=gl.createBuffer();gl.bindBuffer(P,id);
    gl.bufferData(P,buffer.length,gl.STREAM_READ);return id;
  });
  async function drain(i){
    gl.bindBuffer(P,ring[i%ring.length]);
    gl.getBufferSubData(P,0,buffer);
    if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR) throw Error('Frame read failed '+i);
    pending.push(sendFrame(i,buffer));
    if(pending.length>=5)await pending.shift();
  }
  let last;
  await send('info',gpu+' 1920x1080 • '+rows.filter(r=>r[2]).length+' lines');
  for(let f=0;f<count;f++){
    const n=start+f;
    const line=rows.find(([a,b])=>n>=a&&n<b)?.[2]||'';
    if(line!==last){caption(line);last=line;}
    stage.render(n/60);
    // Keep the stage renderer unchanged. Copy its unscaled back buffer before yielding.
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,rgb.fb);
    gl.blitFramebuffer(0,0,1920,1080,0,0,1920,1080,gl.COLOR_BUFFER_BIT,gl.NEAREST);
    gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,rgb.texture);
    gl.bindFramebuffer(gl.FRAMEBUFFER,packed.fb);gl.viewport(0,0,480,1620);
    gl.useProgram(pass);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.bindBuffer(P,ring[f%ring.length]);
    gl.readPixels(0,0,480,1620,gl.RGBA,gl.UNSIGNED_BYTE,0);
    gl.flush();
    if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('WebGL read failed at '+n);
    if(f>=ring.length-1)await drain(f-ring.length+1);
  }
  for(let i=Math.max(0,count-ring.length+1);i<count;i++)await drain(i);
  await Promise.all(pending);await send('done','');
}
