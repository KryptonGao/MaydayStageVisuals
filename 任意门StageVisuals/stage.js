// 16:9 concert canvas. Working colours are display-referred, with headroom for the lamps.
(() => {
  'use strict';
  const T=THREE;
  T.ColorManagement.enabled=false;
  const canvas=document.querySelector('#stage');
  const gl=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance'});
  gl.outputColorSpace=T.LinearSRGBColorSpace;
  const fp=gl.capabilities.isWebGL2 && gl.extensions.has('EXT_color_buffer_float');
  const scene=new T.Scene(), lens=new T.PerspectiveCamera(2*Math.atan(5/14)*180/Math.PI,16/9,.15,145);
  // Fixed audience view. All perspective comes from the sets moving on stage.
  lens.position.set(0,0,14);
  const loader=new T.TextureLoader();
  const textures={};
  const loaded=Promise.all(Object.entries(Plates).map(([name,src])=>new Promise((ok,fail)=>{
    textures[name]=loader.load(src,ok,undefined,fail);
    textures[name].anisotropy=Math.min(4,gl.capabilities.getMaxAnisotropy());
  })));
  const sky=makeSky(scene), clock=makeClocks(scene), ribbons=makeRibbons(scene);
  const city=makeShow(scene,textures);

  // Resolve the main image once, then gather light at five different radii.
  function buffer(depth=false) {
    return new T.WebGLRenderTarget(16,9,{
      depthBuffer:depth,type:fp?T.HalfFloatType:T.UnsignedByteType,
      samples:depth&&fp?2:0
    });
  }
  const film=buffer(true), pyramid=Array.from({length:5},()=>buffer());
  const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const quad=new T.Mesh(new T.PlaneGeometry(2,2));
  quad.frustumCulled=false;
  const common=`varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;
  const reduce=new T.ShaderMaterial({
    vertexShader:common,depthWrite:false,depthTest:false,
    uniforms:{source:{value:null},stepUV:{value:new T.Vector2()},first:{value:false}},
    fragmentShader:`uniform sampler2D source;uniform vec2 stepUV;uniform bool first;varying vec2 v;
    void main(){
      vec2 d=stepUV;
      vec3 c=.25*texture2D(source,v).rgb;
      c+=.1875*(texture2D(source,v+d).rgb+texture2D(source,v-d).rgb+
               texture2D(source,v+vec2(d.x,-d.y)).rgb+texture2D(source,v+vec2(-d.x,d.y)).rgb);
      if(first){
        float l=dot(c,vec3(.32,.52,.16));
        float gain=.52*max(max(c.r,c.g),c.b)+.48*l;
        c*=smoothstep(.35,.91,gain);
      }
      gl_FragColor=vec4(c,1.);
    }`
  });
  const out={imageMap:{value:film.texture},time:{value:0},dim:{value:0},
    glow:{value:.5},flare:{value:0},poster:{value:0}};
  pyramid.forEach((p,i)=>out['halo'+i]={value:p.texture});
  const finish=new T.ShaderMaterial({
    uniforms:out,vertexShader:common,depthTest:false,depthWrite:false,
    fragmentShader:`
      uniform sampler2D imageMap,halo0,halo1,halo2,halo3,halo4;
      uniform float time,dim,glow,flare,poster;
      varying vec2 v;
      float grain(vec2 p){
        vec3 p3=fract(p.xyx*.1031);
        p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);
      }
      void main(){
        vec2 q=v-.5;
        vec3 c=texture2D(imageMap,v).rgb;
        vec3 bloom=texture2D(halo0,v).rgb*.2+texture2D(halo1,v).rgb*.32
          +texture2D(halo2,v).rgb*.52+texture2D(halo3,v).rgb*.63+texture2D(halo4,v).rgb*.85;
        c+=bloom*glow*vec3(1.04,.9,.92);
        c*=1.045;
        c+=vec3(.014,.002,.011)*(1.-c);
        c+=flare*vec3(1.,.73,.46)*exp(-dot(q,q)*3.8);
        c*=1.-.41*smoothstep(.17,.73,length(q));
        c*=1.-poster*(.44*exp(-4.2*length((q-vec2(0.,.08))*vec2(.9,1.15)))+.13);
        // Soft shoulder preserves the shape of bright filaments in motion.
        c=max(vec3(0.),c-.009);
        vec3 hi=max(c-.75,0.);
        c=min(c,vec3(.75))+.25*(1.-exp(-hi*4.));
        c+=.023*(grain(gl_FragCoord.xy+floor(time*24.))-.5);
        gl_FragColor=vec4(c*dim,1.);
      }`
  });
  function expose(s){
    gl.setRenderTarget(film);gl.render(scene,lens);
    let source=film;
    quad.material=reduce;
    for(const p of pyramid){
      reduce.uniforms.first.value=source===film;
      const factor=source===film?.77:1.19;
      reduce.uniforms.stepUV.value.set(factor/source.width,factor/source.height);
      reduce.uniforms.source.value=source.texture;
      gl.setRenderTarget(p);gl.render(quad,ortho);
      source=p;
    }
    out.time.value=s.time;
    out.glow.value=s.glow;
    out.flare.value=s.flare;
    out.poster.value=s.poster?1:0;
    out.dim.value=s.dim;
    gl.setRenderTarget(null);quad.material=finish;gl.render(quad,ortho);
  }

  let limit=1920;
  function size() {
    const px=Math.min(limit,Math.max(640,Math.ceil(canvas.clientWidth*devicePixelRatio/16)*16));
    if(film.width===px)return;
    gl.setSize(px,px*9/16,false);
    film.setSize(px,px*9/16);
    pyramid.forEach((p,i)=>p.setSize(Math.ceil(px/2**(i+1)),Math.ceil(px*9/16/2**(i+1))));
  }
  const {exp,max,min}=Math;
  const smooth=(a,b,t)=>{const x=min(1,max(0,(t-a)/(b-a)));return x*x*(3-2*x)};
  function score(time,reduced,idle){
    const poster=time<0;
    const t=poster?16+idle*.56:time;
    const S=(a,b)=>smooth(a,b,t), on=(a,b,c,d)=>S(a,b)*(1-S(c,d));
    const accent=(cue,len)=>exp(-(((t-cue)/len)**2));
    const beat=Rhythm.beat(t), street=on(56.38,58.82,81.78,88);
    const climax=on(138.2,139.81,161,165)+on(200.66,201.77,219.15,221.77);
    const reveal=S(252.6,255.44)*(1-S(256,262));
    const s={time:t,beat,poster};
    if(poster)return Object.assign(s,{intro:.568,wings:0,light:.81,fabric:0,
      flight:0,sun:.14,home:0,count:.78,tint:.36,glow:.39,dim:1,flare:0});
    s.intro=1-S(55.84,58.73);
    s.wings=S(165.07,175.21)*(1-.72*on(252.28,257.34,258.1,261.36));
    s.light=on(10.52,12.63,54.64,56.84)*.93+on(137.85,139.84,161.4,165.6)
      +on(170.4,174.3,217.73,220.64)*(.73+.25*climax);
    s.fabric=S(218.87,221.61)*(1-.94*on(252,257.5,258.1,261.81));
    s.flight=2.92*S(55,85)+.64*S(137,166)+.72*S(199,226)+.79*S(251,264);
    s.sun=street*1.085+.37*on(162.5,165.9,166.1,170.5);
    s.home=.84*reveal+.36*on(85,87.3,87.5,90)+.11*on(166.9,174.5,217.76,227.7);
    s.count=.11+.96*(1-S(77.2,87))+.82*on(200.3,202.7,217.96,222.93)+.45*reveal;
    s.count*=1-S(258.42,260.35);
    s.tint=.08+.6*on(13,36,55,68)+.84*on(56,60,80,92)+.76*on(136,151,224,246);
    s.glow=.365+.062*climax;
    s.dim=.43+.57*S(0,1.24);
    s.flare=(reduced?.08:1)*(.58*accent(58.82,.36)+.26*accent(81.965,.26)
       +.16*accent(93.54,.46)+.42*accent(139.81,.28)+.20*accent(162.93,.3)
       +.32*accent(174.51,.4)+.44*accent(201.77,.32)+.66*accent(220,.65)
       +.23*accent(236.45,.38)+.68*accent(255.16,.78));
    return s;
  }
  function render(time,reduced=false,idle=0) {
    size();
    const s=score(time,reduced,idle),t=s.time;
    sky(s,film.height);
    clock(t,s.intro,s.wings);
    ribbons(t,s.light,s.fabric);
    city(s);
    expose(s);
  }
  canvas.addEventListener('webglcontextlost',e=>e.preventDefault());
  window.stageVisuals={
    render,ready:loaded,
    lowerResolution(){limit=Math.max(960,Math.min(limit-160,Math.round(film.width*.82/16)*16));}
  };
  loaded.then(()=>canvas.dispatchEvent(new Event('texturesready'))).catch(()=>{
    const msg=document.querySelector('#notice');
    msg.textContent='场景纹理读取失败，请重新打开网页。';msg.hidden=false;
  });
})();
