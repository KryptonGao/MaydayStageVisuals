// A round brilliant with a table, stars, bezels and split pavilion facets.
// The same rotating stone is photographed from different crops in the final pass.
(() => {
  const vertex = `#version 300 es
    out vec2 uv;
    void main() {
      uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
      gl_Position = vec4(uv * 2. - 1., 0., 1.);
    }`;
  const common = `#version 300 es
    precision highp float;
    precision highp sampler2D;
    in vec2 uv;
    out vec4 color;
    uniform float t, clock, lift, bar, snare, title, ending, solo, coda;
    uniform vec3 levels;
    uniform sampler2D noiseMap;
    mat2 rot(float a) {float c=cos(a),s=sin(a); return mat2(c,s,-s,c);}
    float sq(float x){return x*x;}
    float sat(float v){return clamp(v,0.,1.);}
    float soft(float d, float r) { return exp2(-sq(d/r)); }
    float n(vec2 p){return texture(noiseMap,p/256.).r;}
  `;

  function brilliant() {
    const f = [], pi = Math.PI;
    const pt = (r,h,i) => [Math.cos(pi*i/8)*r,h,Math.sin(pi*i/8)*r];
    const sub = (a,b) => a.map((x,i)=>x-b[i]);
    function face(a,b,c) {
      const [x,y,z]=sub(a,b),[u,v,w]=sub(a,c);
      let normal = [y*w-z*v, z*u-x*w, x*v-y*u];
      const d = a.reduce((sum,x,i)=>sum+x*normal[i],0);
      const len = Math.sign(d)*Math.hypot(...normal);
      f.push(...normal.map(x=>x/len),d/len);
    }
    const table=i=>pt(.55,.335,i), star=i=>pt(.81,.18,i),
          rim=i=>pt(1,0,i), tip=[0,-.895,0], half=i=>pt(.32,-.595,i);
    f.push(0,1,0,.335);
    for(let i=0;i<16;i+=2) {
      face(table(i), table(i+2), star(i+1));
      face(table(i), star(i+1), rim(i));
      face(star(i+1), rim(i), rim(i+1));
      face(star(i+1), rim(i+2), rim(i+1));
      face(tip,rim(i),half(i+1));
      face(half(i+1),rim(i),rim(i+1));
      face(half(i+1),rim(i+2),rim(i+1));
    }
    return new Float32Array(f);
  }

  const gem = common + `
    const int N=57;
    uniform vec4 planes[N];
    // Two broad blue soft boxes, a narrow white strip and a spectrum at grazing angles.
    vec3 studio(vec3 ray, vec3 p, float spread){
      vec3 d=normalize(ray+p*.29);
      d.xz=rot(.35*sin(clock*.32)+clock*.11)*d.xz;
      float a=dot(d,vec3(.312,.86,.399))-.32;
      float b=dot(d,vec3(-.887,.335,.315))+.25;
      float c=dot(d,vec3(.53,.18,-.83))-.61;
      float lob=soft(d.x-.48,.37);
      vec3 field=vec3(.04,.16,1.)*(soft(a,.28)*(.28+.7*d.z)+soft(b,.31)*.22);
      field+=vec3(.06,.7,1.65)*soft(a,.076)*smoothstep(-.23,.62,d.z);
      field+=vec3(.7,1.52,2.3)*soft(a,.025)*lob*smoothstep(.12,.46,d.z);
      field+=vec3(.026,.21,1.55)*soft(c,.113)*soft(d.y+.3,.4);
      field+=vec3(.46,1.,1.1)*soft(c-.021,.017)*soft(d.y+.39,.23);
      vec3 disperse = (b-vec3(.03,.004,-.018)*spread)/vec3(.016,.022,.031);
      field+=vec3(1.8,2.,2.5)*exp2(-disperse*disperse)*soft(d.y-.31,.23);
      vec3 crystal=(c+.2+vec3(.034,.0,-.028)*spread)*23.;
      field+=vec3(.39,.88,1.8)*exp2(-crystal*crystal)*soft(d.x+.72,.15);
      field+=vec3(.104,.055,.91)*soft(b+.08,.075)*soft(d.z+.46,.29);
      return max(field, vec3(.004,.012,.05));
    }
    void main(){
      vec2 st=(uv-.5)*2.22;
      vec3 ro=vec3(0.,-.19,3.8);
      vec3 rd=normalize(vec3(st,-3.8));
      mat2 tilt=rot(-.83+.62*sin(clock*.27-.39)), spin=rot(.2+clock*.219);
      ro.yz=tilt*ro.yz; rd.yz=tilt*rd.yz;
      ro.xz=spin*ro.xz; rd.xz=spin*rd.xz;
      float nearT=-25., farT=25.;
      vec3 normal=vec3(0);
      for(int i=0;i<N;i++){
        vec4 plane=planes[i];
        float facing=dot(plane.xyz,rd);
        float dist=(plane.w-dot(plane.xyz,ro))/facing;
        if(facing<0.){
          if(dist>nearT){nearT=dist;normal=plane.xyz;}
        } else farT=min(dist,farT);
      }
      if(farT<=nearT){color=vec4(0);return;}
      vec3 p=ro+rd*nearT;
      vec3 refl=reflect(rd,normal);
      float f=.15+.78*pow(1.+dot(rd,normal),5.);
      vec3 light=studio(refl,p,.33)*f;
      vec3 ray=refract(rd,normal,.547);
      float weight=1.-f;
      for (int k=0;k<5;k++){
        float len=10.;
        vec3 normal2=vec3(0.);
        for(int j=0;j<N;j++){
          vec4 plane=planes[j];
          float facing=dot(plane.xyz,ray);
          float sep=plane.w-dot(plane.xyz,p);
          if(facing>0. && sep<len*facing){
            len=sep/facing;
            normal2=plane.xyz;
          }
        }
        p += ray*len;
        vec3 exitRay=refract(ray,-normal2,1.828);
        weight*=.93;
        if (dot(exitRay,exitRay)>.1) {
          light+=studio(exitRay,p,1.+float(k)*.33)*weight;
          weight*=.16;
          if(weight<.05)break;
        }
        ray=reflect(ray,normal2);
      }
      light+=vec3(.008,.027,.12)*weight*studio(ray,p,1.).z;
      // Store an extended brightness range for optical diffusion.
      color=vec4(sqrt(max(light,vec3(0.))*.47),1.);
    }`;

  const optics=common+`
    uniform sampler2D stone;
    // Fine splinters catching the light above and below the writing.
    vec3 glints(vec2 p, float seed){
      vec2 q=rot(.48)*p*vec2(4.6,4.)+vec2(clock*.127,clock*.19)+seed;
      vec2 cell=floor(q), st=fract(q)-.5;
      vec3 h=texture(noiseMap,(cell+.5)/256.).rrr;
      h.y=texture(noiseMap,(cell+43.5)/256.).r;
      h.z=texture(noiseMap,(cell+93.5)/256.).r;
      vec2 dp=st+(h.xy-.5)*.67;
      dp=rot(h.y*4.+clock*.42)*dp;
      float phase=.5+.5*sin(clock*(1.61+h.z*1.6)+31.*h.y);
      float spark=pow(phase,5.)*smoothstep(.53,.97,h.x);
      float w=.014+.029*h.z;
      float inside=1.-smoothstep(-.003,w,abs(dp.x*2.)+abs(dp.y*.48)+dp.y*.23);
      float glow=exp2(-dot(dp,dp)*134.);
      return mix(vec3(.03,.43,1.),vec3(1.,.85,.96),pow(h.y,4.))*(inside+glow*.26)*spark;
    }
    
    vec3 lens(vec2 p, float blur, float light){
      vec2 q=p*.445+.5;
      float dist=length(p);
      vec3 disp=textureLod(stone,q,blur).rgb;
      vec3 halo=textureLod(stone,q,blur+2.6).rgb;
      vec3 fog=textureLod(stone,q,blur+4.9).rgb;
      vec3 v=disp*disp*2.38+halo*halo*.52+fog*fog*.3;
      v*=.17+1.55*smoothstep(.08,.92,v.b+v.g*.74+v.r);
      return v*light*(1.-smoothstep(.55,1.12,dist));
    }
    float haze(vec2 p){
      return n(p)*.55+n(p*2.11)*.25+n(p*4.37)*.14+n(p*9.71)*.06;
    }
    void main(){
      vec2 p=(uv-.5)*vec2(3.555556,2.);
      float tm=clock;
      float sw=sin(tm*.36), dr=sin(tm*.18+2.1);
      vec2 v=rot(.28*solo*sin(clock*.25)+.27*coda)*p;
      v*=1.-solo*(.17+.12*sin(clock*.36));
      v+=p*dot(p,p)*.013;
      float flow=.5+.5*sin(tm*.63);
      float stepLight=bar*(.25+.75*lift);
      float zoom=1.15+dr*.15+lift*.095+stepLight*.028+.026*levels.x;
      vec2 r=rot(-.16+.22*sw+.09*dr)*(v-vec2(1.09+.16*dr-.53*solo,.47+.23*sw-.19*solo))/zoom;
      vec2 l=rot(2.92+.34*sin(tm*.27+1.4))*(v-vec2(-1.14+.17*sw+.26*solo,-.38+.29*dr+.19*solo))/(2.32-zoom);
      float blade=.72+.19*lift+.13*levels.z+snare*.19+.16*solo;
      float focus=1.-smoothstep(.7,.99,sin(tm*.31-.5));
      vec3 col=lens(r,.65+(1.-focus)*2.04, blade);
      col+=lens(l,.77+focus*2.84,blade*.71);
      // A second, inclined reflection breaks the outer silhouette.
      vec2 folds=vec2(abs(p.x)-1.12,p.y);
      vec2 facet=rot(-.35+.31*cos(tm*.37))*vec2(folds.x*1.42,folds.y-.17*sw);
      facet.y=abs(facet.y)-.73;
      vec3 spec=lens(vec2(facet.x,facet.y)*1.06,1.85+flow*1.28,.51);
      col+=spec*(.14+.65*smoothstep(.12,.96,abs(p.y)));
      // Reflections beyond the focus plane.
      col+=lens(rot(-.5+sw*.26)*p*.39+vec2(.02,.4),4.4,.26+.11*flow);
      vec2 pos=vec2(p.x*.87+p.y*.21,p.y*1.05);
      float m=haze(pos*3.6+vec2(tm*.48,-tm*.22));
      float pl=haze(pos*vec2(6.1,2.)+vec2(-tm*.28,31.+tm*.12));
      float blue=soft(p.x+.45+.81*sw-.35*p.y,.69)*soft(p.y-.9,.6)
                +soft(p.y+1.,.44)*soft(p.x-.22-.83*dr,1.06);
      float sea=soft(p.x-.17+.45*p.y-1.34*cos(tm*.38),.49);
      float edge=soft(p.x+.34*p.y+1.69,.37)+soft(p.x+.31*p.y-1.68,.31);
      float veil=pow(m*.74+pl*.26,3.)*(.5+sea+blue*1.5+edge);
      col+=vec3(.012,.093,.49)*veil*(.22+.35*levels.y+.6*stepLight+.35*lift);
      col+=vec3(.021,.23,.63)*blue*m*m*(.35*lift+.34*snare+.15);
      col+=vec3(.006,.02,.094)*(pl*pl+.068);
      // At the guitar breaks the camera passes through the mirrored pavilion.
      if(solo>.0){
        vec2 mirror=vec2(abs(v.x),v.y);
        vec2 u=rot(.35*sin(clock*.19)+coda*.64)*(mirror-vec2(.23+.34*sw,.15));
        u.x=abs(u.x);
        col+=lens(u*(.86+.16*dr),.83+.79*flow,.73)*solo;
        float beam=haze(vec2((abs(p.x)-.58*p.y+sw*.45)*8.,p.y-tm*.22));
        col+=vec3(.058,.36,.81)*solo*beam*beam*(.13+stepLight+.14*levels.y)*(.6+.4*p.y);
        col+=vec3(.043,.125,.32)*solo*soft(v.x+.9*v.y,.91)*soft(v.y-.68,.39)*(.17+levels.z);
      }
      vec2 pupil=p*vec2(.76,1.42);
      float centre=1.-exp(-dot(pupil,pupil)*1.1);
      col*=mix(.095+.49*solo,.79,centre)*(.84+.22*levels.x+.18*lift+.15*snare);
      col=pow(col*vec3(.91,1.,1.),vec3(1.18,1.21,1.235))*1.28;
      float aperture=smoothstep(.01, .76, abs(p.y)+.105*p.x*p.x);
      col*=mix(.33+.4*title+.53*solo,1.,aperture);
      col+=vec3(.005,.011,.046);
      col+=glints(p,12.)*(.52+.33*lift+.42*snare)*smoothstep(.19,.91,centre);
      col+=vec3(.025,.18,.39)*title*edge*pl*pl;
      col=1.-exp(-col*vec3(1.64,1.32,1.08));
      col+=.043*pow(max(col.b,0.),3.);
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy+floor(t*23.),vec2(.06711056,.00583715))));
      col+=(grain-.5)*(.012+.018*col.g);
      color=vec4(col*ending,1.);
    }`;

  const clamp=x=>Math.max(0,Math.min(1,x));
  function smooth(a,b,t) {const f=clamp((t-a)/(b-a));return f*f*(3-2*f);}
  function cues(t){
    const envelope=(a,b,c,d)=>smooth(a,b,t)*(1-smooth(c,d,t));
    const lift=.35*envelope(5,10.66,13.45,14.1)+.85*envelope(12.7,14.08,26.98,27.65)
      +.44*envelope(45.9,55.2,67,69)+envelope(66.5,68.94,94.64,96.39)
      +.45*envelope(104,113.51,124,127.2)+envelope(125,127.23,154.66,157)
      +.77*envelope(154.66,157,167,168.25)+.48*envelope(168,170,181,182.1)
      +envelope(179.9,182.08,208.8,211)+.87*envelope(208.85,211,236.9,237.6);
    const part=t*30, i=Math.floor(part)*3, x=part%1;
    const levels=[0,1,2].map(j=>((window.levels.charCodeAt(i+j)||0)*(1-x)+(window.levels.charCodeAt(i+j+3)||0)*x)/255);
    const beats=(t-.37)*70/60;
    const pulse=(rate,off,decay)=>beats<0?0:Math.exp(-((beats+off)%rate)*decay);
    const bar=pulse(4,0,2.35),snare=pulse(2,1,4.3)*(.3+levels[2]*.7);
    const clock=t*.76+Math.max(0,t-10.66)*.34-Math.max(0,t-27.8)*.23
      +[68.94,127.23,182.08].reduce((s,a,i)=>s+clamp((t-a)/[27.43,41.14,54.86][i])*[8.8,12.4,17][i],0);
    const coda=envelope(216.4,222.9,237,244.7);
    const solo=.74*envelope(12.41,15.84,24.46,27.8)+.95*envelope(155,158.8,165.6,168.29)+coda;
    return {t,levels,lift,clock,bar,snare,solo,coda,title:1-smooth(7,12,t),ending:1-smooth(237.1,250,t)};
  }

  function createCrystal(canvas){
    const gl=canvas.getContext('webgl2',{alpha:false, depth:false,antialias:false,powerPreference:'high-performance'});
    if(!gl) return null;
    const shader=(src,type)=>{
      const sh=gl.createShader(type);
      gl.shaderSource(sh,src);
      gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
      return sh;
    };
    const make=source=>{
      const program=gl.createProgram();
      gl.attachShader(program,shader(vertex,gl.VERTEX_SHADER));
      gl.attachShader(program,shader(source,gl.FRAGMENT_SHADER));
      gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      const uniform=name=>gl.getUniformLocation(program,name);
      const setters={};
      for(const key of Object.keys(cues(0))) {
        const loc=uniform(key);
        if(loc)setters[key]=value=>key==='levels'?gl.uniform3fv(loc,value):gl.uniform1f(loc,value);
      }
      gl.uniform1i(uniform('stone'),0);gl.uniform1i(uniform('noiseMap'),1);
      gl.uniform4fv(uniform('planes[0]'),brilliant());
      return params=>{
        gl.useProgram(program);
        for (const name in setters) setters[name](params[name]);
        gl.drawArrays(gl.TRIANGLES,0,3);
      };
    };
    const renderGem=make(gem),renderLens=make(optics);
    let seed=7311;
    const noise=Uint8Array.from({length:65536},()=>((seed=seed*16807%2147483647)%256));
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,noise);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    const tex=gl.createTexture(),fb=gl.createFramebuffer();
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
    let size=0;
    return function render(t,quality=1){
      const params=cues(t);
      const res=Math.min(1440,Math.max(512,Math.round(canvas.height*quality*1.12/32)*32));
      if(res!==size) {
        size=res;
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
      gl.viewport(0,0,size,size);
      renderGem(params);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.viewport(0,0,canvas.width,canvas.height);
      renderLens(params);
    };
  }
  window.createCrystal=createCrystal;
  window.musicCues=cues;
})();
