function createStage(canvas) {
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,powerPreference:'high-performance'});
  if(!gl)throw Error('WebGL 2 unavailable');
  const full=`#version 300 es
    out vec2 uv;
    void main(){
      uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
      gl_Position=vec4(uv*2.-1.,0.,1.);
    }`;
  const base=`#version 300 es
    precision highp float;
    precision highp int;
    uniform vec4 clock,pulse,cue,ink,fly;
    uniform vec4 flight;  // vanishing point, wing depth, beat since launch
    uniform vec2 res;
    uniform sampler2D tex,texB,texC,dust;
    #define T clock.x
    #define B clock.y
    #define Q clock.z
    #define A clock.w
    #define kick pulse.x
    #define hat pulse.y
    #define power pulse.z
    #define flash pulse.w
    #define mode int(cue.x)
    #define alt cue.y
    #define PI 3.14159265
    #define TAU 6.2831853
    #define RED vec3(1.,.036,.022)
    #define PINK vec3(1.,.135,.21)
    #define AMBER vec3(1.,.33,.065)
    #define FIRE vec3(1.,.62,.34)
    #define ICE vec3(.035,.38,1.)
    #define WHITE vec3(1.,.94,.89)
    #define sat(x) clamp(x,0.,1.)
    #define ss smoothstep
    float sq(float x){return x*x;}
    mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
    float hash(float n){return fract(sin(mod(n,918.7)*34.16+3.4)*4275.29);}
    float hash2(vec2 p){
      vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));v+=dot(v,v.yzx+33.33);
      return fract((v.x+v.y)*v.z);
    }
    float noise(vec2 p){return textureLod(dust,p/256.,0.).r;}
    float fbm(vec2 p){
      mat2 r=mat2(1.64,1.27,-1.27,1.64);
      return .55*noise(p)+.27*noise(r*p+5.)+.13*noise(r*r*p)+.05*noise(r*r*r*p);
    }`;
  const header=base+`
    in vec2 uv;
    out vec4 frag;
    vec2 coord(){return (uv-.5)*vec2(3.5555556,2.);}
    float line(float x,float w){return 1.-ss(w,w+max(.0003,fwidth(x)),abs(x));}
    float grid(vec2 g,float w){
      vec2 aa=max(fwidth(g),vec2(.0001));
      vec2 px=abs(fract(g-.5)-.5)/aa;
      vec2 s=(1.-ss(vec2(w),vec2(w+1.),px))*(1.-ss(vec2(.35),vec2(.84),aa));
      return max(s.x,s.y);
    }
  `;
  function shader(kind,src) {
    const obj=gl.createShader(kind);
    gl.shaderSource(obj,src);gl.compileShader(obj);
    if(!gl.getShaderParameter(obj,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(obj));
    return obj;
  }
  function program(fs,vs) {
    const p=gl.createProgram();
    gl.attachShader(p,shader(gl.VERTEX_SHADER,vs?base+vs:full));
    gl.attachShader(p,shader(gl.FRAGMENT_SHADER,(vs?base+"out vec4 frag;\n":header)+fs));
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    const u={};gl.useProgram(p);
    for(let i=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)-1;i>=0;i--){
      const {name}=gl.getActiveUniform(p,i);u[name]=gl.getUniformLocation(p,name);
    }
    ['tex','texB','texC','dust'].forEach((n,i)=>{if(u[n])gl.uniform1i(u[n],i)});
    return {p,u};
  }
  const scenes={
    intro:program('void main(){frag=vec4(texture(tex,vec2(uv.x,1.-uv.y)).rgb,1.);}'),
    verse:program(verseGL),chorus:program(chorusGL),bridge:program(bridgeGL)
  };
  const letters=program(letterGL),tube=program(tubeFS,tubeVS),stars=program(starFS,starVS);
  const blur=program(`
    void main(){
      vec2 v=1./res*.565;
      vec3 c=texture(tex,uv+v).rgb+texture(tex,uv-v).rgb+
             texture(tex,uv+vec2(v.x,-v.y)).rgb+texture(tex,uv+vec2(-v.x,v.y)).rgb;
      frag=vec4(c*.25,1.);
    }`);
  const composite=program(`
    // Two octaves of spectral scatter and a subtle horizontal lens fringe.
    vec3 scatter(sampler2D s,vec2 st,vec2 stepUV){
      vec3 c=texture(s,st).rgb*4.;
      c+=(texture(s,st+stepUV).rgb+texture(s,st-stepUV).rgb);
      stepUV.y=-stepUV.y;
      c+=(texture(s,st+stepUV).rgb+texture(s,st-stepUV).rgb);
      return c*.125;
    }
    void main(){
      vec2 p=uv-.5;
      float r=dot(p,p);
      vec2 shift=p*r*(.003+.005*fly.z+.001*kick);
      vec3 c=vec3(texture(tex,uv+shift).r,texture(tex,uv).g,texture(tex,uv-shift).b);
      vec3 soft=scatter(texB,uv,6./res);
      vec3 broad=scatter(texC,uv,33./res);
      float strength=cue.w;
      vec3 glow=(soft*.57+broad*.73)*strength;
      c+=glow*(1.-.73*c);
      c*=1.03-.63*r;
      c+=flash*vec3(1.,.81,.71)*(.55+soft*.45);
      c+=vec3(.011,.003,.008)*(1.-sat(c.r));
      float grain=(hash2(gl_FragCoord.xy+999.*fract(T*.62))-.5)*(.017+min(.056,c.r*.082));
      c+=grain;
      c*=1.-.016*cos(uv.y*res.y*PI);
      frag=vec4(c*cue.z,1.);
    }`);
  const bind=(tx,i=0)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tx)};
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
  function texture(w,h,data=null,repeat=false) {
    const tx=gl.createTexture();bind(tx);
    for (const f of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,f,gl.LINEAR);
    for (const f of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,f,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,data?gl.R8:gl.RGBA8,w,h,0,data?gl.RED:gl.RGBA,gl.UNSIGNED_BYTE,data);
    return tx;
  }
  const types=window.makeType();
  for(const [word,g] of Object.entries(types)){
    g.tx=texture(g.width,g.height,g.data);
    const big=word==='ALIVE'||word==='AGAIN';
    g.w=word==='NO TIME'?3.04:big?2.69:3.22;
    g.h=word==='NO TIME'?.62:big?.735:.417;
    if(g.anchors){
      g.vao=gl.createVertexArray();
      gl.bindVertexArray(g.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER,g.anchors,gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
      gl.vertexAttribDivisor(0,1);
      gl.bindVertexArray(null);
    }
  }
  let seed=10621;
  const grain=texture(256,256,Uint8Array.from({length:65536},()=>{seed=seed*16807%2147483647;return seed%256}),true);
  bind(grain,3);
  function buffer(w,h) {
    const tx=texture(w,h),fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tx,0);
    return {fb,w,h,tx};
  }
  const W=1920,H=1080;
  const chain=Array.from({length:6},(_,i)=>buffer(W>>i,H>>i));
  const dst={w:W,h:H,fb:null};
  const input=texture(W,H),layer=document.createElement('canvas');
  layer.width=W;layer.height=H;
  const ctx=layer.getContext('2d',{alpha:false});
  let s;
  function use(prog,target=chain[0]) {
    const {p,u}=prog;
    gl.bindFramebuffer(gl.FRAMEBUFFER,target.fb);
    gl.viewport(0,0,target.w,target.h);gl.useProgram(p);
    if(u.res)gl.uniform2f(u.res,target.w,target.h);
    if(u.clock)gl.uniform4f(u.clock,s.t,s.b,s.q,s.a);
    if(u.pulse)gl.uniform4f(u.pulse,s.kick,s.hat,s.power,s.flash);
    if(u.cue)gl.uniform4f(u.cue,s.mode,s.alt,s.fade,s.scene==='intro'?.72:.82);
    if(u.fly)gl.uniform4f(u.fly,s.star,s.travel,s.tail,s.heat);
    if(u.flight)gl.uniform4f(u.flight,s.tube?.drift??0,s.tube?.center??0,
                                    s.tube?.curve??0,s.tube?.age??-1);
    return u;
  }
  const quad=()=>gl.drawArrays(gl.TRIANGLES,0,3);
  function drawType(showLyrics){
    const g=types[s.word],other=types[s.word==='YOU CAN'?'LAUGH OR CRY':'FALL OR FLY'];
    bind(g.tx);bind(other.tx,1);
    const u=use(letters);
    gl.uniform4f(u.ink,g.w,g.h,g.aspect,other.aspect);
    // Leave a gutter for the two columns on the widest outro titles.
    const zoom=showLyrics && s.style===1 && s.word.endsWith('GAME') ? s.zoom*.94 : s.zoom;
    gl.uniform4f(u.stamp,zoom,s.alpha,s.bend,s.light);
    gl.uniform1i(u.style,s.style);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    quad();
  }
  function drawTube() {
    const m=s.tube, g=types[m.source], u=use(tube);
    gl.uniform4f(u.form,m.pull,m.round,m.yaw,m.center);
    gl.uniform3f(u.energy,m.lines,m.hoops,m.surge);
    gl.uniform4f(u.ink,g.w,g.h,s.zoom,s.bend);
    gl.bindVertexArray(g.vao);
    if(m.lines>.001) {
      gl.uniform1i(u.along,1);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,514,256);
    }
    if(m.hoops>.001) {
      gl.uniform1i(u.along,0);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,514,128);
    }
    gl.bindVertexArray(null);
  }
  // Apply the captions after bloom, grain and flashes, at native resolution.
  function createLyricPass() {
    const strip=AliveLyrics.createStrip();
    const {width,height}=strip.canvas;
    const tx=texture(width,height);
    const pass=program(`
      uniform float opacity;
      void main(){
        vec4 c=texture(tex,vec2(uv.x,1.-uv.y));
        frag=vec4(c.rgb,c.a*opacity);
      }`);
    const upload=canvas=>gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
    return t=>{
      bind(tx);
      const opacity=strip.update(t,upload);
      if(!opacity)return;
      const u=use(pass,dst);
      gl.uniform1f(u.opacity,opacity);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      for(const x of [strip.inset,W-strip.inset]){
        gl.viewport(x-width/2,0,width,height);
        quad();
      }
      gl.disable(gl.BLEND);
    };
  }
  let drawLyrics;
  return (t,cover=false,showLyrics=false)=>{
    s=getCue(t,cover);
    if(s.scene==='intro'){
      ctx.fillStyle='black';ctx.fillRect(0,0,W,H);
      window.drawIntro(ctx,t,s.b,cover);
      bind(input);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,layer);
    }
    use(scenes[s.scene]);quad();
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
    if(s.star>.001) {
      use(stars);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,s.scene==='bridge'?6700:2100);
    }
    if(s.tube) drawTube();
    if(s.word) drawType(showLyrics);
    gl.disable(gl.BLEND);
    for(let i=1;i<chain.length;i++){bind(chain[i-1].tx);use(blur,chain[i]);quad()}
    bind(chain[0].tx);bind(chain[2].tx,1);bind(chain[5].tx,2);
    use(composite,dst);quad();
    if(showLyrics&&!cover){
      drawLyrics??=createLyricPass();
      drawLyrics(t);
    }
  };
}
