// All shot choices and camera poses are pure functions of the edited audio clock.
(() => {
  'use strict';
  const {T,pi,mix,sat,ramp,smooth,sheet,grain}=StageKit;
  const canvas=document.querySelector('#stage');
  const gpu=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance'});
  gpu.shadowMap.enabled=true;
  gpu.shadowMap.type=T.PCFSoftShadowMap;
  gpu.setClearColor(0x010008,1);
  const maxSamples=gpu.capabilities.maxSamples;
  const full=()=>new T.WebGLRenderTarget(16,9,{colorSpace:T.SRGBColorSpace,depthBuffer:true});
  const flat=()=>new T.WebGLRenderTarget(16,9,{colorSpace:T.SRGBColorSpace,depthBuffer:false});
  const main=full(), panel=full(), soft=flat(), glow=flat();
  const card=new T.PlaneGeometry(2,2), screenCam=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const screen=new T.Scene();
  const plane=new T.Mesh(card);
  plane.frustumCulled=false;screen.add(plane);
  function pass(fields,shader) {
    const uniforms={};
    for(const [name,value] of Object.entries(fields))uniforms[name]={value};
    const material=new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,
      vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader:`varying vec2 v; `+shader});
    return (values,out)=>{
      for(const name in values)uniforms[name].value=values[name];
      plane.material=material;
      gpu.setRenderTarget(out);gpu.render(screen,screenCam);
    };
  }
  // A wave of flipping vertical slats. The front and back bear different artwork.
  const blinds=pass({time:0,letters:sheet,rehearsal:main.texture,hit:0},`
    uniform sampler2D letters, rehearsal;
    uniform float time, hit;
    vec3 side(float frame, vec2 q) {
      bool single=mod(frame,2.)>.5;
      float warm=mod(frame*.5,2.);
      vec3 base=single?vec3(.003,.54,.98):(warm>.5?vec3(1.,.281,.009):vec3(.93,.005,.046));
      float row=single?8.:7.;
      vec2 xy=(q-.5)/vec2(single?.627:.91,single?.536:.358);
      vec2 st=vec2(.5+xy.x*.9375,(row+.5-xy.y*.84375)/16.);
      float k=texture2D(letters,st).r;
      if(max(abs(xy.x)*.9375,abs(xy.y)*.844)>.498)k=0.;
      return mix(base,vec3(1.,.968,.971),k);
    }
    void main(){
      const float count=32.;
      float id=floor(v.x*count), u=fract(v.x*count)-.5;
      float lag=abs((id+.5)/count-.5)*.88;
      float stepTime=max(0.,time-49.52);
      float index=min(6.,floor(stepTime/1.145));
      float progress=smoothstep(.04,.51,stepTime-index*1.145-lag);
      float angle=progress*3.141593;
      float visible=abs(cos(angle));
      bool reverse=progress>.5;
      float key=index+(reverse?1.:0.);
      float y=v.y-.5;
      vec2 q=vec2((id+.5+u/max(.0001,visible))/count,.5+y*(1.+.04*sin(angle)*u));
      vec3 paint=side(key,q);
      float edge=abs(u)*2.;
      float shade=.99-.22*abs(sin(angle))+.145*sin(2.*angle);
      shade*=.97-.19*smoothstep(.71,.995,edge)+.025*sin(id*121.53);
      shade+=.23*exp(-pow(abs(u+.456)*65.,2.));
      shade*=.91+.10*cos(4.*v.y-2.)+.083*hit;
      vec3 col=mix(vec3(.014,.004,.019),paint*shade,1.-smoothstep(visible-.046,visible-.006,edge));
      if(time>57.68) {
        float a=smoothstep(57.68+lag*.88,57.68+lag*.88+.32,time);
        float open=smoothstep(1.-a-.035,1.-a,edge);
        col=mix(col*(1.-a*.65),texture2D(rehearsal,v).rgb,open);
      }
      gl_FragColor=vec4(col,1.);
    }`);
  const downsample=pass({src:null,delta:new T.Vector2()},`
    uniform sampler2D src;
    uniform vec2 delta;
    void main(){
      vec3 c=texture2D(src,v).rgb*4.;
      c+=texture2D(src,v+delta).rgb+texture2D(src,v-delta).rgb;
      c+=texture2D(src,v+delta*vec2(-1.,1.)).rgb+texture2D(src,v+delta*vec2(1.,-1.)).rgb;
      gl_FragColor=vec4(c*.125,1.);
    }`);
  const finish=pass({src:null,blend:null,mixIn:0,flow:new T.Vector2(),soft:soft.texture,
     glow:glow.texture,noise:grain,clock:0,life:1,haze:0,exposure:1,light:0},`
    uniform sampler2D src,blend,soft,glow,noise;
    uniform float mixIn,clock,life,haze,exposure,light;
    uniform vec2 flow;
    void main() {
      vec2 d=v-.5;
      vec2 blur=d*flow.x+vec2(flow.y,0.);
      vec3 raw=texture2D(src,v).rgb;
      if(dot(blur,blur)>.0000005){
        // Stagger shutter samples per pixel to avoid repeated letter outlines.
        float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        vec3 c=vec3(0.);
        for(int i=0;i<16;i++) {
          vec2 p=blur*((float(i)+jitter)*.125-1.);
          c+=texture2D(src,v+p).rgb;
        }
        raw=mix(raw,c/16.,.84);
      }
      vec3 diff=texture2D(soft,v).rgb;
      vec3 wide=texture2D(glow,v).rgb;
      vec3 col=raw*exposure+max(diff-.22,vec3(0.))*.073+wide*.057;
      col+=wide*wide*.044;
      if(mixIn>.0)col=mix(col,texture2D(blend,v).rgb,mixIn);
      col*=1.018-dot(d,d)*.41;
      col+=light*vec3(1.,.686,.46);
      if(haze>.0)col+=vec3(.32,.049,.006)*haze*exp(-5.3*dot(d,d));
      vec3 tone=sRGBTransferOETF(vec4(max(vec3(0.),col),1.)).rgb;
      float grit=texture2D(noise,gl_FragCoord.xy/512.+fract(clock*vec2(2.16,1.87))).r-.5;
      gl_FragColor=vec4((tone+.019*grit)*life,1.);
    }`);
  const sets={tunnels:makeTunnels,garage:makeGarage,room:makeRoom,cell:makeCell,city:makeCity};
  const cache={};
  const get=id=>cache[id]||(cache[id]=sets[id]());
  let width=0,cap=1920;
  const offset=new T.Vector2(),flow=new T.Vector2();
  function layout() {
    const w=Math.min(cap,Math.max(640,Math.round(canvas.clientWidth*(devicePixelRatio||1)/16)*16));
    if(w===width)return;
    width=w; signKey='';
    const h=w*9/16;
    gpu.setSize(w,h,false);
    main.samples=maxSamples>=4&&cap>=1440?4:0;
    main.setSize(w,h); panel.setSize(w,h);
    soft.setSize(w/4,Math.floor(h/4));glow.setSize(w/16,Math.floor(h/16));
  }
  function shot(id,time,frame,output,reduced) {
    const set=get(id);
    set.update(time,frame.beat,frame.hit,reduced,output===panel?null:panel.texture);
    // Carry the camera pitch through the two unlettered concrete thresholds.
    if(id==='garage'){
      set.camera.rotateX(-1.17*(1.-smooth(19.59,20.17,time))-.98*smooth(96.29,96.84,time));
    }else if(id==='cell'&&time<105.36){
      set.camera.rotateX(-1.00*(1.-smooth(104.8,105.36,time)));
    }
    gpu.setRenderTarget(output);gpu.render(set.scene,set.camera);
  }
  // A rendered sign can be reused until the output target is resized or written.
  let signKey='';
  function sign(which,reduced){
    const key=which+width+reduced;
    if(key===signKey)return;
    if(which==='hey')blinds({time:49.06,hit:0},panel);
    else shot('room',86.77,LiveDynamics.at(86.77),panel,reduced);
    signKey=key;
  }
  function render(t,reduced=false){
    layout();
    const frame=LiveDynamics.at(Math.max(0,t));
    if(t<0||reduced)frame.hit=0;
    const draw=(id,out=main,time=t)=>shot(id,time,frame,out,reduced);
    let src=main, blend=0;
    const cut=(a,b)=>smooth(a,b,t);
    if(t<19.84){
      draw('tunnels');
      if(t>19.50){signKey='';draw('garage',panel);blend=cut(19.5,19.84);}
    }else if(t<49.06){
      sign('hey',reduced);
      draw('garage');
    }else if(t<58.4){
      if(t>57.68)draw('room');
      blinds({time:t,hit:frame.hit},panel);
      src=panel;signKey='';
    }else if(t<86.77){
      draw('room');
    }else if(t<96.86) {
      sign('believe',reduced);
      draw('garage');
      if(t>96.71){signKey='';draw('tunnels',panel,t);blend=cut(96.71,96.86);}
    }else if(t<104.98){
      draw('tunnels');
      if(t>104.72){draw('cell',panel);blend=cut(104.72,104.98);}
      signKey='';
    }else if(t<146.02){
      draw('cell');
      if(t>145.29){draw('city',panel);blend=cut(145.29,146.02);}
      signKey='';
    }else{
      draw('city');
    }
    const at=(s,d)=>Math.exp(-Math.pow((t-s)/d,2));
    let zoom=0,pan=0;
    if(t<19.84||t>=96.7&&t<104.96) {
      for(const center of [1.34,3.75,6.28,9.53,11.17,13.42,16.08,97.28,98.39,99.68,100.78])
        zoom+=.052*at(center,.32);
      pan=.023*at(1.69,.18)+.024*at(4.32,.25)+.028*at(7.09,.21)
        +.031*at(11.74,.2)-.029*at(13.96,.24)+.026*at(16.73,.187)
        -.038*at(98.01,.15)-.036*at(99.4,.18)-.029*at(100.62,.136);
      zoom+=.026*at(17.5,1.03);
    }
    if(t>=19.84&&t<97){
      pan=.036*at(29.55,.35)-.022*at(35.37,.49)-.077*at(39.51,.38)
         +.04*at(44.43,.36)+.018*at(47.4,.55)-.02*at(89.4,.45)
         +.023*at(68.50,.28)+.028*at(72.97,.25)+.025*at(77.87,.29)+.025*at(82.89,.26);
      zoom=.025*at(68.5,.29)+.03*at(48.78,.23)-.03*at(87.36,.5)-.037*at(95.4,.65);
    }
    const lamp=.13*at(9.62,.076)+.115*at(49.49,.124)+.105*at(58.17,.16)
      +.135*at(96.90,.091)+.24*at(145.68,.284)+.055*at(170.056,.20);
    const tex=src.texture;
    downsample({src:tex,delta:offset.set(1.22/width,2.17/width)},soft);
    downsample({src:soft.texture,delta:offset.set(6/width,10.67/width)},glow);
    finish({src:tex,blend:panel.texture,mixIn:blend,clock:Math.floor(t*30)/30,
      flow:flow.set(zoom,pan).multiplyScalar(reduced?.32:1),life:1.-cut(177.57,178.767),
      light:lamp*(reduced?.13:1),exposure:t<0?.81:1,haze:t<0?.35:0},null);
  }
  // Reduce fill rate only after sustained slow playback. Seeking never changes a shot.
  let slow=0,last=0;
  function playing(now) {
    const dt=now-last;last=now;
    if(dt<50&&dt>26)slow++;else if(dt>50&&dt<180)slow+=2;else slow=Math.max(0,slow-2);
    if(slow>44&&cap>960){
      cap=cap>1440?1440:cap>1152?1152:960;
      slow=0;width=0;
    }
  }
  // Build adjacent sets in idle time, long before the first cut into them.
  const later=window.requestIdleCallback||((fn)=>setTimeout(fn,150));
  const warm=['garage','room','cell','city'];
  function prepare(){
    const next=warm.shift();if(!next)return;
    const {scene,camera}=get(next);
    if(gpu.compileAsync)gpu.compileAsync(scene,camera).then(()=>later(prepare));
    else later(prepare);
  }
  later(prepare);
  window.stageVisuals={render,playing};
})();
