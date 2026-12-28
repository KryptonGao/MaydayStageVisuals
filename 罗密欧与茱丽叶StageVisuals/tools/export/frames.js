// Draw one strip at 4× resolution, then composite it at both ends of the wall.
async function makeCaptions(wide) {
  const font=new FontFace('HanBold','url("bold.otf")',{weight:'700'});
  document.fonts.add(await font.load());
  const captions=document.createElement('canvas'), small=document.createElement('canvas');
  const scale=4;
  const width=wide?192:132, height=wide?480:1080;
  small.width=width; small.height=height;
  captions.width=width*scale; captions.height=height*scale;
  const ctx=captions.getContext('2d'), dest=small.getContext('2d');
  dest.imageSmoothingQuality='high';
  ctx.scale(scale,scale);
  ctx.lineWidth=2.6; ctx.lineJoin='round'; ctx.strokeStyle='rgba(0,0,0,.78)';
  ctx.fillStyle='#fff';
  function ink(s,x,y){
    ctx.save();ctx.shadowColor='rgba(0,0,0,.85)';ctx.shadowBlur=6*scale;ctx.shadowOffsetY=2*scale;
    ctx.strokeText(s,x,y);ctx.restore();ctx.fillText(s,x,y);
  }
  return text=>{
    ctx.clearRect(0,0,width,height);
    const runs=text.match(/[A-Za-z0-9][A-Za-z0-9 .,?!'’“”–—-]*|./gu)||[];
    const step=wide?42:48;
    const layout=runs.map(run=>{
      if(run===' ')return {advance:10};
      const latin=/^[A-Za-z0-9]/.test(run), str=run.trimEnd();
      const font='700 '+(latin?(wide?38:44):(wide?40:46))+'px HanBold';
      ctx.font=font;
      const m=ctx.measureText(str);
      const advance=latin?m.actualBoundingBoxLeft+m.actualBoundingBoxRight+(wide?0:8):step;
      return {str,font,latin,m,advance};
    });
    const span=layout.reduce((total,run)=>total+run.advance,0);
    let y=wide?(height-span)/2:46;
    if(y+span>height-20)throw Error('Lyric overflow '+text);
    for(const {str,font,latin,m,advance} of layout){
      if(!str){y+=advance;continue;}
      ctx.font=font;
      const center=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;
      if(latin){
        ctx.save();ctx.translate(width/2,y+m.actualBoundingBoxLeft);ctx.rotate(Math.PI/2);
        ink(str,0,center);ctx.restore();
      }else{
        ink(str,(width-m.width)/2,y+(wide?21:21.5)+center);
      }
      y+=advance;
    }
    dest.clearRect(0,0,width,height);dest.drawImage(captions,0,0,width,height);
    return small;
  };
}

// Offline only. Render to an RGBA framebuffer and pack BT.709 I420 on the GPU.
async function renderFilm({start,count,width,height,wide,clean}) {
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
  const canvas=document.getElementById('stage');
  const stage=new Concert(canvas,{wide}), gl=stage.g.gl;
  stage.resize(width);
  const ext=gl.getExtension('WEBGL_debug_renderer_info');
  const gpu=gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER);
  if(canvas.width!==width||canvas.height!==height) throw Error('Invalid resolution');
  const paint=clean?null:await makeCaptions(wide);
  function caption(text){
    const small=paint(text);
    gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,strip);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,small);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  }
  const rows=clean?[]:window.lines.map(([t,text],i)=>{
    const next=window.lines[i+1]?.[0]??SONG_SYNC.duration;
    return [Math.round(60*t),Math.round(60*(next)),text];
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
  // One packed texel stores 4 adjacent Y, U or V bytes. Each chroma plane
  // occupies a quarter of the source height, two scanlines per packed row.
  const packW=width/4, packH=height*3/2;
  const rgb=target(width,height), packed=target(packW,packH), strip=clean?null:tex();
  stage.g.outputTarget=rgb.fb;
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
  const vec2 size=vec2(${width}.,${height}.);
  const float edge=${wide?192:132}.;
  out vec4 frag;
  vec3 readRGB(vec2 at){
    vec3 c=textureLod(rgb,vec2(at.x/size.x,1.-at.y/size.y),0.).rgb;
    #if ${clean?0:1}
    if(at.x<edge||at.x>size.x-edge){
      vec2 local=vec2(at.x>edge?at.x-(size.x-edge):at.x,at.y);
      vec4 s=textureLod(caption,local/vec2(edge,size.y),0.);
      c=c*(1.-s.a)+s.rgb;
    }
    #endif
    return c;
  }
  void main(){
    vec2 p=floor(gl_FragCoord.xy);
    vec4 samples;
    if(p.y<size.y){
      for(int i=0;i<4;++i){
        vec3 c=readRGB(vec2(p.x*4.+float(i),p.y)+.5);
        samples[i]=16.+219.*dot(c,vec3(.2126,.7152,.0722));
      }
    }else{
      float halfRow=size.x/8.;
      vec2 a=vec2(mod(p.x,halfRow)*8.,mod(p.y,size.y/4.)*4.+2.*floor(p.x/halfRow));
      vec3 k=p.y<size.y*1.25?vec3(-.114572,-.385428,.5):vec3(.5,-.454153,-.045847);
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
  if(!clean)gl.uniform1i(gl.getUniformLocation(pass,'caption'),9);
  gl.disable(gl.DITHER);
  const buffer=new Uint8Array(packW*packH*4);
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
  let last=clean?'':undefined;
  await send('info',gpu+' '+width+'x'+height+' • '+rows.filter(r=>r[2]).length+' lines');
  for(let f=0;f<count;f++){
    const n=start+f;
    const line=rows.find(([a,b])=>n>=a&&n<b)?.[2]||'';
    if(line!==last){caption(line);last=line;}
    stage.render(n/60);
    gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,rgb.texture);
    gl.bindFramebuffer(gl.FRAMEBUFFER,packed.fb);gl.viewport(0,0,packW,packH);
    gl.useProgram(pass);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.bindBuffer(P,ring[f%ring.length]);
    gl.readPixels(0,0,packW,packH,gl.RGBA,gl.UNSIGNED_BYTE,0);
    gl.flush();
    if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('WebGL read failed at '+n);
    if(f>=ring.length-1)await drain(f-ring.length+1);
  }
  for(let i=Math.max(0,count-ring.length+1);i<count;i++)await drain(i);
  await Promise.all(pending);await send('done','');
}
