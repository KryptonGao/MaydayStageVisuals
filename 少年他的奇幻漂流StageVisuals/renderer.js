'use strict';
const vertexGLSL = `#version 300 es
out vec2 uv;
void main(){
 uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
 gl_Position=vec4(uv*2.-1.,0.,1.);
}
`;
const postGLSL = `
vec3 blur(vec2 p, float level){
 vec2 o=exp2(level)/res*.48;
 return (textureLod(frameTex,p+o,level).rgb+textureLod(frameTex,p-o,level).rgb
 +textureLod(frameTex,p+vec2(-o.x,o.y),level).rgb+textureLod(frameTex,p+vec2(o.x,-o.y),level).rgb)*.25;
}
void main(){
 vec2 q=(uv-.5)*vec2(1.28,1.);
 float v=dr(q);
 vec3 c=textureLod(frameTex,uv,0.).rgb;
 vec3 near=blur(uv,2.25);
 vec3 glow=.33*near+.41*blur(uv,4.4)+.26*blur(uv,6.4);
 float k=S(58.,61.,t)*(1.-S(202.,203.,t));
 c+=max(glow-.065,vec3(0.))*(.13+.23*k)*(1.-c*.8);
 c+=.108*(c-near);
 c*=1.-v*(.27+.22*k);
 c+=.011*(hash(gl_FragCoord.xy+floor(t*23.))-.5);
 float fade=1.-S(267.,274.5,t);
 frag=vec4(c*fade,1.);
}`;
const samplers=['noiseTex','weather','earthMap','earthCloud','seaTex','boltTex','skyTex','frameTex'];
async function makeStage(canvas) {
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false,powerPreference:'high-performance'});
 if(!gl)throw Error('此浏览器没有启用 WebGL 2，请在支持硬件加速的浏览器中打开。');
 const tex=gl.TEXTURE_2D, vol=gl.TEXTURE_3D;
 const aniso=gl.getExtension('EXT_texture_filter_anisotropic');
 const textures=samplers.map(()=>gl.createTexture());
 const slots={};
 function bind(i,kind=tex){
   gl.activeTexture(gl.TEXTURE0+i);
   gl.bindTexture(kind,textures[i]);
 }
 function params(kind,wrapS,wrapT,mip=true){
   gl.texParameteri(kind,gl.TEXTURE_WRAP_S,wrapS);
   gl.texParameteri(kind,gl.TEXTURE_WRAP_T,wrapT);
   gl.texParameteri(kind,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
   gl.texParameteri(kind,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   if(mip)gl.generateMipmap(kind);
 }
 const local=window.embedded;
 const bytes=async name=>{
   if(local)return Uint8Array.from(atob(local[name]),c=>c.charCodeAt(0));
   const req=await fetch('assets/'+name);
   if(!req.ok)throw Error(name+' 加载失败');
   return new Uint8Array(await req.arrayBuffer());
 };
 const source=async name=>{
   const img=new Image();
   img.src=local?'data:image/jpeg;base64,'+local[name]:'assets/'+name;
   await img.decode();
   return img;
 };
 const data=Promise.all([bytes('weather.bin'),bytes('dynamics.bin'),...['earth.jpg','earth-clouds.jpg','foam.jpg'].map(source)]);
 const repeat=gl.REPEAT, edge=gl.CLAMP_TO_EDGE;
 let seed=928174;
 const noise=Uint8Array.from({length:256*256*4},()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed&255;});
 bind(0);
 gl.texImage2D(tex,0,gl.RGBA8,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,noise);
 params(tex,repeat,repeat);
 function compile(type,str) {
  const shader=gl.createShader(type);
  gl.shaderSource(shader,str); gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){
    console.error(str);
    throw Error(gl.getShaderInfoLog(shader));
  }
  return shader;
 }
 function program(name,src,vert=vertexGLSL){
  const p=gl.createProgram();
  const a=compile(gl.VERTEX_SHADER,vert), b=compile(gl.FRAGMENT_SHADER,'#version 300 es\n'+commonGLSL+src);
  gl.attachShader(p,a); gl.attachShader(p,b);
  gl.linkProgram(p); gl.deleteShader(a);gl.deleteShader(b);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(name+' '+gl.getProgramInfoLog(p));
  gl.useProgram(p);
  let m={p};
  for(const k of ['t','res','music','flash']) m[k]=gl.getUniformLocation(p,k);
  samplers.forEach((s,j)=>gl.uniform1i(gl.getUniformLocation(p,s),j));
  slots[name]=m;
 }
 program('earth',earthGLSL+`void main(){
 vec3 c=earth(uv);
 c*=1.-.99*S(59.22,60.765,t);
 frag=vec4(c,1.);
 }`);
 program('sky',skyGLSL);
 program('ocean',seaGLSL);
 program('swell',swellGLSL,swellVertex);
 program('post',postGLSL);
 if(window.maelstromGLSL)program('vortex',maelstromGLSL);
 if(window.splashGLSL)program('water',splashGLSL);
 if(window.dropletGLSL)program('droplets',dropletGLSL,dropVertex);
 const [volume,amplitude,...maps]=await data;
 bind(1,vol);
 gl.texImage3D(vol,0,gl.R8,128,128,128,0,gl.RED,gl.UNSIGNED_BYTE,volume);
 params(vol,repeat,repeat,false);
 maps.forEach((img,i)=>{
   bind(i+2);
   gl.texImage2D(tex,0,i===1?gl.R8:gl.RGBA8,i===1?gl.RED:gl.RGBA,gl.UNSIGNED_BYTE,img);
   params(tex,repeat,i===2?repeat:edge);
   if(aniso&&i<2) gl.texParameterf(tex,aniso.TEXTURE_MAX_ANISOTROPY_EXT,4);
 });
 bind(5);
 gl.texImage2D(tex,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,bolts.canvas);
 params(tex,edge,edge,false);
 const buffers=[];
 let skyAt=-100;
 function target(i,w,h){
   let fb=buffers[i]||gl.createFramebuffer();
   bind(i);
   gl.texImage2D(tex,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
   params(tex,edge,edge);
   gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,tex,textures[i],0);
   fb.w=w;fb.h=h;buffers[i]=fb;
 }
 function resize(w){
  const width=Math.round(w/16)*16;
  if(width===canvas.width&&buffers[7])return;
  canvas.width=width; canvas.height=width*9/16;
  target(6,Math.round(width*.52),Math.round(canvas.height*.446));
  target(7,width,canvas.height);
  skyAt=-100;
 }
 resize(Math.min(1920,Math.max(1024,canvas.clientWidth*devicePixelRatio)));
 let time=0,light=[0,.5,0,.5],music=[0,0,0,0];
 function pass(name,index=7,mode=gl.TRIANGLES,count=3,output=null){
  const p=slots[name];
  const fb=buffers[index];
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb||output);
  gl.viewport(0,0,fb?fb.w:canvas.width,fb?fb.h:canvas.height);
  gl.useProgram(p.p);
  gl.uniform1f(p.t,time);
  gl.uniform2f(p.res,canvas.width,canvas.height);
  gl.uniform4fv(p.music,music);
  gl.uniform4fv(p.flash,light);
  gl.drawArrays(mode,0,count);
 }
 function mip(i){bind(i);gl.generateMipmap(tex);}
 // A supplied framebuffer requests an offline frame, including a fresh sky.
 function render(t,output=null){
  time=t;
  let j=Math.floor(t*50)*4, f=t*50%1;
  for(let i=0;i<4;i++) music[i]=((1-f)*amplitude[j+i]+f*amplitude[j+i+4])/255 || 0;
  const b=bolts.update(t);
  light=[b.light,b.x,b.hit,b.hitX];
  if(b.dirty){
    bind(5);
    gl.texSubImage2D(tex,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,bolts.canvas);
  }
  gl.disable(gl.BLEND);
  if(t<60.648){
    pass('earth');
  }else if(t<103.32 && slots.water){
    pass('water');
  }else if(t>=159.278 && t<185.58 && slots.vortex){
    pass('vortex');
  }else{
    if(output||Math.abs(t-skyAt)>.03||b.light>.025||(t>=202.758)!==(skyAt>=202.758)){
      pass('sky',6); mip(6); skyAt=t;
    }
    pass('ocean');
    if(t>=185.58 && t<202.758)pass('swell',7,gl.TRIANGLE_STRIP,1030*312);
  }
  if(t>59.28 && t<103.30 && slots.droplets){
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE);
    pass('droplets',7,gl.POINTS,288000);
    gl.disable(gl.BLEND);
  }
  mip(7);pass('post',null,gl.TRIANGLES,3,output);
 }
 return {render,resize,gl};
}
