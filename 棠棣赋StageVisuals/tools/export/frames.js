// Offline only. Render to an RGBA framebuffer and pack BT.709 I420 on the GPU.
async function renderFilm({lines,start,count}) {
  const send=async (route,body)=>{
    const response=await fetch(route,{method:'POST',body});
    if(!response.ok)throw Error(await response.text());
    await response.text();
  };
  const font=new FontFace('HanBold','url("bold.otf")',{weight:'700'});
  document.fonts.add(await font.load());
  const canvas=document.getElementById('stage');
  const stage=window.stageVisuals;
  const titles=document.getElementById('titles'), signs=titles.getContext('2d');
  await stage.loaded;
  // Use an independent compositor so its pack pass never changes Three.js state.
  const screen=canvas.getContext('webgl2');
  const gl=document.createElement('canvas').getContext('webgl2',{antialias:false,depth:false});
  if (!screen || !gl) throw Error('WebGL 2 unavailable');
  stage.render(start/60,false);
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
  ctx.fillStyle='#FFFFFF';
  function ink(s,x,y){
    ctx.save();ctx.shadowColor='rgba(0,0,0,.85)';ctx.shadowBlur=6*scale;ctx.shadowOffsetY=2*scale;
    ctx.strokeText(s,x,y);ctx.restore();ctx.fillText(s,x,y);
  }
  function caption(text){
    ctx.clearRect(0,0,132,1080);
    let y=46;
    for(const run of text.match(/[A-Za-z0-9][A-Za-z0-9 .,?!'’“”–—-]*|./gu)||[]){
      if(!run.trim())continue;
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
  // Match the player's 210 ms lead on vocal attacks. Blanks clear exactly on cue.
  const rows=lines.map(([t,text])=>[Math.round(60*(t-(text ? .21 : 0))),text]);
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
  const packed=target(480,1620), strip=tex();
  function layer(unit,source){
    gl.activeTexture(gl.TEXTURE0+unit);
    const id=tex();
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,1920,1080);
    return ()=>{
      gl.activeTexture(gl.TEXTURE0+unit);
      gl.bindTexture(gl.TEXTURE_2D,id);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,source);
    };
  }
  const background=layer(8,canvas), lettering=layer(10,titles);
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
  uniform highp sampler2D rgb,caption,letters;
  out vec4 frag;
  vec3 readRGB(vec2 at){
    vec2 uv=at/vec2(1920.,1080.);
    vec3 c=textureLod(rgb,uv,0.).rgb;
    vec4 l=textureLod(letters,uv,0.)*smoothstep(95.,130.,min(at.x,1920.-at.x));
    c=c*(1.-l.a)+l.rgb;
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
  gl.uniform1i(gl.getUniformLocation(pass,'letters'),10);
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
    pending.push(send('frame/'+i,buffer));
    if(pending.length>=5)await pending.shift();
  }
  let last;
  await send('info',gpu+' 1920x1080 • '+rows.filter(r=>r[1]).length+' lines');
  for(let f=0;f<count;f++){
    const n=start+f;
    const line=rows.findLast(([a])=>n>=a)?.[1]||'';
    if(line!==last){caption(line);last=line;}
    // Reframe the animated lyrics inside the two caption columns, keeping the
    // three-dimensional scene and the opening calligraphy at their original size.
    signs.clearRect(0,0,1920,1080);
    signs.save();
    if(n>=11*60)signs.setTransform(.90,0,0,.90,96,54);
    stage.render(n/60,false);
    signs.restore();
    if(screen.isContextLost())throw Error('Stage context lost at '+n);
    background();lettering();
    gl.bindFramebuffer(gl.FRAMEBUFFER,packed.fb);gl.viewport(0,0,480,1620);
    gl.disable(gl.DITHER);
    gl.useProgram(pass);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.DITHER);
    gl.bindBuffer(P,ring[f%ring.length]);
    gl.readPixels(0,0,480,1620,gl.RGBA,gl.UNSIGNED_BYTE,0);
    gl.flush();
    if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('WebGL read failed at '+n);
    if(f>=ring.length-1)await drain(f-ring.length+1);
  }
  for(let i=Math.max(0,count-ring.length+1);i<count;i++)await drain(i);
  await Promise.all(pending);await send('done','');
}
