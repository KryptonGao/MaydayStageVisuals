'use strict';
const Stage = (() => {
  const T = THREE, canvas = document.querySelector('#stage');
  const renderer = new T.WebGLRenderer({canvas, antialias:false, alpha:false, powerPreference:'high-performance'});
  renderer.autoClear = false;
  const aspect = 16/9;
  const frame = new T.WebGLRenderTarget(1280,720, {depthBuffer:true});
  const chain = Array.from({length:5},()=>new T.WebGLRenderTarget(1,1,{depthBuffer:false}));
  const rect = new T.PlaneGeometry(2,2);
  const camera2 = new T.OrthographicCamera(-1,1,1,-1,0,1);
  const quad = new T.Mesh(rect);
  quad.frustumCulled = false;
  const clock = {value:0}, pulse = {value:0}, pixel = {value:1};
  const tex = {};
  const ready = Promise.all(Object.entries(window.STAGE_TEXTURES).map(([name,url])=>new Promise((resolve,reject)=>{
    const img = new Image();
    img.onload=()=>{ const map=new T.Texture(img); map.needsUpdate=true; tex[name]=map; resolve() };
    img.onerror=reject;
    img.src=url;
  })));
  delete window.STAGE_TEXTURES;
  const clamp=(t,a=0,b=1)=>Math.min(b,Math.max(t,a));
  const ramp=(a,b,t)=>clamp((t-a)/(b-a));
  const ease=(a,b,t)=>{ const x=ramp(a,b,t); return x*x*(3-2*x) };
  function random(seed=348) {
    return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  }
  const glsl = `
    uniform float time, kick, px;
    float sat(float x){return clamp(x,0.,1.);}
    float sq(float x){return x*x;}
    float hash21(vec2 p){
      vec3 p3=fract(p.xyx * vec3(.1031,.0973,.1099));
      p3+=dot(p3,p3.yzx+33.33);
      return fract((p3.x+p3.y)*p3.z);
    }
    float noise2(vec2 x){
      vec2 i=floor(x),f=fract(x);
      f=f*f*(3.-2.*f);
      return mix(mix(hash21(i), hash21(i+vec2(1,0)), f.x),
                 mix(hash21(i+vec2(0,1)),hash21(i+1.),f.x),f.y);
    }
  `;
  function material(vs,fs,uniforms={},opt={}) {
    const u={time:clock,kick:pulse,px:pixel};
    for (const [k,v] of Object.entries(uniforms)) u[k]={value:v};
    const mat=new T.ShaderMaterial({uniforms:u,vertexShader:glsl+vs,fragmentShader:glsl+fs,...opt});
    mat.set=(k,v)=>{ u[k].value=v; return mat };
    return mat;
  }
  const screenVS=`varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;
  function pass(fragment,u={},opt={}) {
    return material(screenVS,'varying vec2 v;\n'+fragment,u,{depthWrite:false,depthTest:false,...opt});
  }
  function paint(mat) {
    quad.material=mat;
    renderer.render(quad,camera2);
  }
  function draw(scene,camera) {renderer.render(scene,camera)}
  const down = pass(`
    uniform sampler2D src; uniform vec2 off; uniform float extract;
    void main(){
      vec3 c=(texture2D(src,v+off).rgb+texture2D(src,v-off).rgb+
              texture2D(src,v+vec2(off.x,-off.y)).rgb+texture2D(src,v+vec2(-off.x,off.y)).rgb)*.25;
      float l=dot(c,vec3(.28,.55,.17));
      c*=mix(1.,smoothstep(.24,.95,l)*.96+.04,extract);
      gl_FragColor=vec4(c,1.);
    }`,{src:null,off:new T.Vector2(),extract:0});
  const final = pass(`
    uniform sampler2D base,b0,b1,b2,b3,b4;
    uniform float bloom,flash,fade,poster;
    uniform vec3 tint;
    void main(){
      vec3 raw=texture2D(base,v).rgb;
      vec3 light=texture2D(b0,v).rgb*.14+texture2D(b1,v).rgb*.19+
                 texture2D(b2,v).rgb*.26+texture2D(b3,v).rgb*.45+texture2D(b4,v).rgb*.85;
      vec3 c=1.-(1.-raw)*exp(-light*bloom);
      vec2 p=v-.5;
      c*=1.-dot(p,p)*(.29+.5*poster);
      if(poster>.0) c*=.22+.78*smoothstep(.02,.72,v.x);
      c=mix(c*fade,tint,flash);
      c+=(hash21(gl_FragCoord.xy+floor(time*24.))-.5)*.012;
      gl_FragColor=vec4(c,1.);
    }`,{
      base:frame.texture, b0:chain[0].texture,b1:chain[1].texture,b2:chain[2].texture,
      b3:chain[3].texture,b4:chain[4].texture,bloom:1,flash:0,fade:1,poster:0,tint:new T.Vector3(1,1,1)
    });
  function resize(quality=1) {
    const w=16*Math.round(clamp(canvas.clientWidth*(window.devicePixelRatio||1)*quality,800,quality<1?1600:2240)/16), h=w*9/16;
    if (canvas.width===w && canvas.height===h) return;
    renderer.setSize(w,h,false); pixel.value=h/1080;
    frame.setSize(w,h);
    chain.forEach((m,i)=>m.setSize(w>>(i+1),h>>(i+1)));
  }
  // Same downbeat and quarter note as tools/audio/mix.py. Get each light
  // cue directly from media time, including after a seek or dropped frame.
  const beat=n=>.515+n*60/83;
  const accents=[
    204,205.5,206,208,209.5,210,212,213.5,214,216,217.5,218,218.5,219,
    220,221,222,222.5,223,224,225,226,226.5,227,228,229,230,230.5,231,232,233,234,
    236,237.5,238,238.5,240,240.5,242,242.5,244,244.5,246,247,
    248,249,250,251,252,253,254,255,256,257,258,259,260,262,263,264
  ].map(beat);
  function accent(t){
    if(t<beat(203)){
      const n=(t-.515)*83/60;
      return Math.exp(-5*(n-Math.floor(n)));
    }
    for(let i=accents.length-1;i>=0;i--){
      const age=t-accents[i];
      if(age>=0)return Math.exp(-age*(i===accents.length-1 ? .63 : 5.3));
    }
    return 0;
  }
  function begin(t) {
    clock.value=t;
    pulse.value=accent(t);
    renderer.setRenderTarget(frame);
    renderer.setClearColor(0x000000,1);
    renderer.clear();
  }
  function finish({bloom=1,flash=0,fade=1,tint=[1,1,1],poster=false}={}) {
    let src=frame;
    chain.forEach((target,i)=>{
      renderer.setRenderTarget(target);
      const k=i?1.26:.65;
      down.uniforms.off.value.set(k/src.width,k/src.height);
      paint(down.set('src',src.texture).set('extract',i===0?1:0));
      src=target;
    });
    renderer.setRenderTarget(null);
    final.uniforms.tint.value.set(...tint);
    paint(final.set('bloom',bloom).set('flash',flash).set('fade',fade).set('poster',poster?1:0));
  }
  const alpha={transparent:true}, add={transparent:true,blending:T.AdditiveBlending};
  return {T,renderer,tex,ready,aspect,clock,pulse,beat,pixel,glsl,clamp,ramp,ease,random,material,pass,paint,draw,resize,begin,finish,alpha,add};
})();
