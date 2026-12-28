(() => {
  'use strict';
  const T=THREE, shaders=Tang.shaders;
  const canvas=document.getElementById('stage');
  const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance'});
  renderer.autoClear=false;
  const sky=new T.Scene(), wall=new T.Scene(), rocks=new T.Scene(), sparks=new T.Scene(), shards=new T.Scene();
  const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const camera=()=>new T.PerspectiveCamera(64,16/9,.08,452);
  const eye=camera(), introEye=camera(), debrisEye=camera();
  const main=new T.WebGLRenderTarget(1920,1080,{samples:2});
  const half=()=>new T.WebGLRenderTarget(480,270,{depthBuffer:false});
  const blurA=half(),blurB=half();
  const U = {};
  for(const key of 'time intro smoke fire heat cold lava beat bass high hit bolt flash life crash thrust shake pitch azimuth fade cover'.split(' ')) U[key]={value:0};
  U.lamps={value:Array.from({length:14},()=>new T.Vector4())};
  U.picture={value:main.texture};
  U.glow={value:blurB.texture};
  let seed=5;
  const lut=Uint8Array.from({length:256*256},()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>24);
  const grid=new Uint8Array(2*lut.length);
  for(let i=0; i<lut.length; i++){
    grid[i*2]=lut[i]; grid[i*2+1]=lut[((i+19)&255) + (((i>>8)+43)&255)*256];
  }
  const noise=new T.DataTexture(grid,256,256,T.RGFormat);
  noise.wrapS=noise.wrapT=T.RepeatWrapping; noise.magFilter=noise.minFilter=T.LinearFilter;
  noise.needsUpdate=true;
  U.turbulence={value:noise};

  let lastTime=-1, lastReduced=false, active=true, ready=false;
  const loader=new T.TextureLoader();
  const textures=['stone','clouds'].map(name=>new Promise((resolve,reject)=>{
    const map=loader.load(TANG_ART[name],resolve,undefined,reject);
    map.wrapS=map.wrapT=name==='stone'?T.RepeatWrapping:T.MirroredRepeatWrapping;
    map.anisotropy=name==='stone'?Math.min(renderer.capabilities.getMaxAnisotropy(),6):1;
    U[name==='stone'?'bricks':'clouds']={value:map};
  }));
  const fullscreen=(scene,code,uniforms=U)=>{
    const plane=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
      vertexShader:shaders.screen,fragmentShader:code,uniforms,depthWrite:false,depthTest:false
    }));
    plane.frustumCulled=false;
    scene.add(plane);
    return scene;
  };
  fullscreen(sky,shaders.sky);
  const lighting=window.makeBolts(sky);
  const post=fullscreen(new T.Scene(),shaders.post);
  const glow=(texture,x,y,threshold)=>fullscreen(new T.Scene(),shaders.blur,{
    inputMap:{value:texture},axis:{value:new T.Vector2(x,y)},threshold:{value:threshold}
  });
  const horizontal=glow(main.texture,1.35/480,0,.41);
  const vertical=glow(blurA.texture,0,1.35/270,-.43);
  const surface=fragmentShader=>new T.ShaderMaterial({uniforms:U,vertexShader:shaders.terrainVertex,fragmentShader,side:T.DoubleSide});
  const animate=Tang.buildWall(wall,eye,{hills:surface(shaders.rock),wall:surface(shaders.stone)},Tang.makeFire(wall,U));
  const prologue=window.makePrologue(rocks,introEye);
  const debris=window.makeShards(shards,debrisEye);
  Tang.embers(sparks,U);

  let cap=1920;
  const lyrics=document.getElementById('lyrics');
  function render(t,reduced=false){
    lastTime=t; lastReduced=reduced;
    if(!active||!ready)return;
    const q=Tang.score(t,reduced);
    const target=Math.min(cap,Math.max(640,Math.ceil(canvas.clientWidth*(devicePixelRatio||1)/16)*16));
    if(canvas.width!==target || main.width!==target){
      renderer.setSize(target,target*9/16,false);
      main.setSize(target,target*9/16);
    }
    if(q.intro)prologue(q.t,reduced); else animate(q);
    for(const key of Object.keys(q)) if(U[key])U[key].value=Number(q[key]);
    U.time.value=q.t;
    U.pitch.value=q.pitch||0; U.azimuth.value=q.azimuth||0;
    lighting(q.t,q.bolt*(q.reduced?.26:1),q.strike);
    renderer.setRenderTarget(main);
    renderer.clear();
    renderer.render(sky,ortho);
    if(q.intro)renderer.render(rocks,introEye);
    else renderer.render(wall,eye);
    renderer.setRenderTarget(blurA);
    renderer.render(horizontal,ortho);
    renderer.setRenderTarget(blurB);
    renderer.render(vertical,ortho);
    renderer.setRenderTarget(null);
    renderer.render(post,ortho);
    if (debris && q.life<2.65 && q.fade>.05){
      debris(q.life,Math.round(q.t-q.life),reduced);
      renderer.clearDepth();
      renderer.render(shards,debrisEye);
    }
    if(q.fire>0||q.smoke>0)renderer.render(sparks,ortho);
    Tang.drawSigns(q,lyrics.getAttribute('aria-pressed')==='true');
  }
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();active=false;});
  canvas.addEventListener('webglcontextrestored',()=>{active=true;render(lastTime,lastReduced);});
  const loaded=Promise.all(textures).then(()=>{
    ready=true;
    render(lastTime,lastReduced);
  });
  window.stageVisuals={render,loaded};
})();
