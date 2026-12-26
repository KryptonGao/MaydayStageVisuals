// Coordinates use screen height as one world unit. All fields are analytic,
// including the folded sheets of particles and the rotating globe.
window.SummerShaders = (() => {
  const head = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler3D;
uniform sampler3D noiseTex;
uniform vec4 clock, core, field, space, energy, detail;
uniform vec2 resolution;
uniform int mode;
#define T clock.x
#define BEAT clock.y
#define HIT clock.z
#define BASS clock.w
#define R core.x
#define FOG space.x
#define GOLD space.z
#define UVBLUE space.w
#define COVER detail.w
#define PI 3.14159265
#define TAU 6.28318531
float sat(float x){return clamp(x,0.,1.);}
float sq(float a){return a*a;}
mat2 rot(float x){float c=cos(x),s=sin(x);return mat2(c,s,-s,c);}
float hash(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
vec3 rnd(vec3 p){
  p=fract(p*vec3(.1031,.1030,.0973));
  p+=dot(p,p.yxz+33.33);
  return fract((p.xxy+p.yxx)*p.zyx);
}
vec3 wave(vec3 p){return textureLod(noiseTex,(p+.5)/64.,0.).xyz*2.-1.;}
float n(vec3 p){return wave(p).x;}
float mist(vec3 p){
  float m=.52*n(p); p=p.zxy*2.07+5.42;
  m+=.255*n(p); p=p.zxy*2.03+6.11;
  m+=.13*n(p); p=p.zxy*2.11+8.7;
  return m+.066*n(p)+.032*n(p*2.02);
}
vec3 warp(vec3 p){
  vec3 q = p+.67*wave(p*.87);
  return q+.33*wave(q.yzx*1.73)+.14*wave(q.zxy*3.86)+.06*wave(q*9.15);
}
vec2 screen(vec2 p){return p*vec2(1.125,2.);}
vec3 lime = vec3(.56,1.,.035);
vec3 amber = vec3(1.,.58,.125);
vec3 ice = vec3(.54,.76,1.);
vec3 mint = vec3(.07,.94,.39);
vec3 warm = vec3(1.,.93,.62);
vec3 palette(vec3 a, vec3 b){return mix(a,b,UVBLUE);}
`;
  const quad = head+`
out vec2 uv;
void main(){
  uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(uv*2.-1.,0.,1.);
}
`;
  const backdrop = head+`
in vec2 uv; out vec4 outColor;
uniform sampler2D social;
uniform int feed;
void main(){
  vec2 p=(uv-.5)*vec2(16./9.,1.);
  float r=length(p), x=abs(p.x);
  float d=abs(r-R);
  vec3 green=palette(vec3(.17,.65,.14),vec3(.14,.055,.92));
  vec3 hot=palette(mix(vec3(.93,1.,.14),vec3(1.,.58,.16),GOLD),vec3(.49,.042,1.));
  vec3 col=vec3(.002,.004,.007);
  float smoke=mist(vec3(p*vec2(2.1,3.7),T*.18)+vec3(7.1,2.,0.));
  float haze=.52+.59*smoke;
  col+=space.y*green*(.11+.39*FOG)*haze*haze*exp(-r*2.1);
  if(FOG>.008){
    vec2 q=vec2(x,p.y);
    float a=atan(q.y,q.x);
    float speed=.38+.72*field.x;
    vec3 base=vec3(q*vec2(5.,4.8)-vec2(T*speed,0.),T*.58);
    base.y+=.6*sin(6.*x-T*1.5);
    vec3 flow=warp(base+vec3(.09*sign(p.x),.0,.0));
    float value=mist(flow*1.56);
    float web=abs(value+.09);
    float density=.12+.53*sat(.56+1.6*value)+.20*exp(-web*28.)+.08*exp(-web*126.);
    float angle=mist(vec3(cos(a)*3.2,sin(a)*3.2,T*.55));
    float rays=1.+.5*angle+.4*mist(vec3(q*vec2(2.4,5.),T*.38));
    float width=.112+.5*field.x*field.y;
    float decay=exp(-max(0.,r-R)*3.75/width*1.55);
    float sides=exp(-sq((x-.34)/(.29*field.y+.06))-sq(p.y/(.165+field.x*.097)));
    float fall=(.38+.88*sides)*decay+.45*sides;
    float blaze=(.42+.9*sat(1.-d*5.))*max(0.,1.-x);
    float band=exp(-d*(17.+7.*angle));
    float sun=exp(-d*92.)*.6+band*.8;
    float glow=(1.12*fall+.24*band)*rays;
    vec3 dust=palette(mix(vec3(.005,.7,.24),vec3(1.,.56,.18),smoothstep(-.32,.31,flow.z-base.z+.4*GOLD-.26)),
                    mix(vec3(.038,.086,1.),vec3(.74,.016,1.),smoothstep(-.32,.72,flow.z-base.z)));
    col+=FOG*dust*(density*density*2.6+max(0.,value)*.42)*glow;
    col+=FOG*hot*(sun*(1.6+1.6*value)+blaze*fall*max(0.,value+.11))*(.55+HIT*.39);
    // The screen behind the globe is a separate, fast-moving layer of
    // luminous gas. Strand density follows a folded, advected noise volume.
    if(field.x>.27 && COVER<.5){
      vec3 v=vec3((x-.22)*5.1-T*.92,p.y*5.36,T*.53);
      v=warp(v+.29*wave(v*.76));
      vec3 whorl=warp(v.yzx*1.75);
      float clouds=mist(whorl);
      float strands=abs(clouds+value*.42);
      float sparks=exp(-strands*14.)+.69*exp(-strands*67.);
      float petals=sin(11.*x-4.*T+p.y*4.);
      float mass=smoothstep(-.25,.32,value+clouds*.43+.15*petals);
      float energySide=exp(-sq((x-.518)/(.364*field.y))-sq((p.y+.061*petals)/.246));
      vec3 g=palette(mix(vec3(.025,.95,.36),vec3(.97,.72,.19),sat(.15+.9*GOLD+.95*clouds+.3*petals)),
                    mix(vec3(.047,.06,1.),vec3(.91,.098,1.),sat(.28+value)));
      float bloom=mode==3||mode==5 ? .78+.65*FOG : .26+.33*FOG;
      col+=g*(.54+.96*sparks)*bloom*energySide*mass*(.32+.91*HIT)*field.x;
    }
    if(mode==3 || mode==1 || mode==6){
      float edge=abs(r-R-.015-.012*value);
      float side=sat(.48-.56*p.x/max(.01,r)+.23*angle);
      col+=FOG*side*(2.4*exp(-edge*38.)+2.*exp(-edge*165.))*vec3(1.,.92,.31);
    }
    if(T>85.6 && T<87.6) {
      float rush=mist(vec3(x*.8-T*7.,p.y*19.,T));
      col+=vec3(1.,.6,.06)*(.41+.54*rush)*smoothstep(85.6,86.5,T);
    }
  }
  if(feed==1) col+=texture(social,vec2(uv.x,1.-uv.y)).rgb;
  if(COVER>.5) col*=.72;
  outColor=vec4(max(col,vec3(0)),1.);
}
`;

  // The jet is a sheet, folded in 3-D before perspective projection. Its
  // creases gather much more light than the open areas between the folds.
  const particles = head+`
uniform int kind;
uniform float weight;
out vec3 color;
out float softness;
void main(){
  int i=gl_VertexID;
  float side=(i&1)==0?-1.:1.;
  float id=float(i/2);
  vec3 v=rnd(vec3(mod(id,157.),floor(id/157.),.27));
  vec3 h=rnd(vec3(mod(id,193.),floor(id/193.),17.3));
  float size=1.;
  vec2 p=vec2(0);
  softness=0.;
  color=vec3(0);
  if(kind==0){
    float layer=floor(v.z*5.);
    float u=fract(v.x+T*(.118+.017*layer));
    float a=v.y*TAU;
    float roll=field.z*TAU;
    float head=smoothstep(.02,.87,u);
    float spread=.078+.24*head+.089*sin(roll+1.8);
    if(COVER>.5) spread=.061+.165*head+.054*sin(roll+1.8);
    float radius=spread*(.61+.39*sin(8.*u+roll-layer*.67));
    float x=.095+u*.89*field.y;
    float spin=2.15*x+1.21*sin(5.8*x-roll+layer*.61)+.74*T;
    vec3 q=vec3(x,radius*cos(a+spin),radius*sin(a+spin));
    q.y+=.06*sin(6.*x-roll+layer*1.47)+.07*sin(8.*x+T*.5)*u;
    q.z+=.08*(layer-2.);
    q.xy=rot(.18*sin(roll+.42*layer)) * q.xy;
    vec3 w=q*vec3(2.75,3.42,3.39)-vec3(T*.46,0.,.21*T);
    vec3 bend=wave(w)*.145;
    w+=bend*4.7;
    bend+=.074*wave(w.yzx*1.94); w+=bend*1.85;
    bend+=.032*wave(w.zxy*4.24+.24*T);
    bend+=.011*wave((w+bend)*10.2);
    bend+=.004*wave(w*26.);
    q+=bend*(.50+.74*head);
    if(COVER<.5){
      // Stronger turbulence as the skirts of the two jets curl back in.
      float front=.40+.33*sin(roll+layer*.45+1.6);
      vec2 delta=q.xy-vec2(front, .123*cos(layer*2.5+T*.76));
      float spin2=(layer>2.?1.:-1.)*(1.95+.82*cos(roll))*exp(-dot(delta,delta)*15.);
      q.xy+=rot(spin2)*delta-delta;
      vec3 f=wave(6.74*q+vec3(-1.34*T,.0,.42*T));
      q+=f*.072+.023*wave(14.9*q+f*1.44+T*.26);
      q.y*=1.09+.085*sin(T*1.9);
    }
    q+=vec3(h-.5)*(.002+.038*pow(fract(v.z*5.),5.));
    float depth=1./(1.06-.38*q.z);
    p=q.xy*depth;
    float trail=smoothstep(0.,.25,u)*(1.-smoothstep(.77,1.,u));
    float light=(.35+1.1*h.x)*(.72+.7*HIT)*trail;
    vec3 green=mix(vec3(.035,1.,.38),lime, .5+.47*sin(7.*x+layer+roll));
    vec3 gold=mix(vec3(1.,.35,.09),vec3(1.,.86,.49),.54+.46*cos(layer+spin+4.*q.y));
    vec3 dye=mix(green,gold,smoothstep(-.34,.64,GOLD-.39+.34*sin(3.*u+layer+T*.6)+q.z*.6));
    if(layer==4.) dye=mix(dye,vec3(.96,.85,1.),.83);
    color=palette(dye,mix(vec3(.14,.17,1.),vec3(.99,.105,.95),.5+.5*cos(4.*x-layer+T)))*light*field.x*.49;
    size=(1.+.91*h.y*h.y)*depth;
    if(COVER<.5){
      color*=1.48+.43*detail.y;
      size*=1.22+.28*pow(h.z,5.);
    }
    p.x*=side;
  } else if(kind==1) {
    // Wake of motes at different focal distances.
    float z=fract(v.z-T*(.024+.012*h.x));
    float lens=1./(.48+.86*z);
    p=(vec2(fract(v.x+.014*T*(h.y-.48)),fract(v.y+.014*T*(h.x+.35)))-.5)*vec2(2.1,1.15)*lens;
    float glow=pow(h.z,8.);
    float sparkle=.54+.46*sin(T*(2.+6.*v.x)+v.y*167.);
    size=(.81+1.04*h.z+4.*glow*glow)*lens;
    softness=glow;
    color=palette(mix(lime,warm,h.y),mix(ice,vec3(1.,.55,.93),h.y))*(.10+.97*glow)*(.15+1.17*sparkle)*space.y;
    if(h.x>.87) color=mix(color,vec3(1.,.87,.92)*sparkle*space.y,.76);
    if(h.x<.18) {size*=2.7; softness=1.;color*=.26;}
    if(COVER<.5) {
      size*=1.35+.26*h.z;
      color*=1.36;
      if(h.x>.93) {
        float a=TAU*v.y;
        float t=fract(v.z-T*.139);
        float dist=.29+pow(1.-t,2.)*.86;
        p=vec2(cos(a),sin(a)) * dist;
        color*=warm*(6.45*min(t,1.-t));
        size*=1.+.9*dist;
      }
    }
  } else if(kind==2){
    float which=step(.29,v.z);
    float age=field.w-.26*which;
    float u=sat(age/.96);
    float a=TAU*v.y;
    vec2 dir=vec2(cos(a),sin(a));
    vec3 w=vec3(dir*4.2,T*1.5+which);
    float flames=.56*mist(w)+.28*mist(w*3.76);
    float r=(.044+.207*(1.-sq(1.-u)))*(1.+flames*.97*v.x+(.26+.24*u)*(h.x-.58));
    p=dir*r+vec2(.536*which,0.);
    p+=wave(vec3(p*14.,T*2.)).xy*.036*v.x;
    p.x*=side;
    color=mix(vec3(1.,.23,.018),vec3(1.,.92,.28),h.y*h.y);
    color*=1.54*step(0.,age)*(1.-smoothstep(.33,.91,u))*(.26+1.6*HIT+h.z);
    size=1.14+1.13*v.x;
  } else if(kind==4) {
    // A bright, filigree-like inner current doubles back toward the sun.
    // Points lie on families of perturbed vortex tubes with drifting centres.
    float a=TAU*v.x, u=v.y, family=floor(v.z*6.);
    float k=field.z*TAU+family*.43;
    float curl=.5+.5*cos(k+1.3);
    float wind=sin(k+u*4.27+family);
    vec3 anchor=vec3(.23+.49*u,.15*wind,.103*sin(4.*u+k));
    float z=.023+.088*sin(u*3.14)*(.7+.6*curl);
    float turns=a+3.9*u+T+family;
    vec3 filament=anchor+vec3(.038*sin(turns*2.3+k),cos(turns)*z,sin(turns)*z);
    filament.xy+=.148*vec2(cos(6.*u-k),sin(6.*u-k))*(.25+.75*curl);
    vec3 q=filament*5.7+vec3(-T*.78,.2*T,.32*T);
    vec3 v1=wave(q);
    vec3 v2=wave((q+v1*.91).zxy*2.45);
    vec3 v3=wave((q+v1*.42+v2*.46).yzx*5.);
    filament+=.096*v1+.033*v2+.009*v3+.003*(h-.5);
    p=filament.xy/(1.-filament.z*.41);
    p.x*=side;
    vec3 glow=mix(vec3(.13,1.,.28),vec3(1.,.47,.12),sat(GOLD+wind*.57));
    if(family==2.||family==5.) glow=mix(warm,ice,h.z);
    color=palette(glow,mix(vec3(.15,.23,1.),vec3(.85,.17,.97),.5+.5*wind));
    color*=field.x*(.23+.58*h.x)*(.54+HIT)*smoothstep(.0,.29,u)*(1.-smoothstep(.64,1.,u));
    size=1.25+.93*pow(h.y,3.);
  } else {
    // Gold particles break loose on the last chord.
    float age=energy.x;
    float a=TAU*v.x;
    float r=R*sqrt(1.-sq(v.y));
    vec2 dir=vec2(cos(a),sin(a));
    p=dir*r;
    vec3 w=wave(vec3(p*7.,v.z));
    p+=age*(dir*(v.z*.35+.12)+w.xy*.24+vec2(.58*(h.x-.5),.65*h.y));
    color=mix(warm,lime,h.z)*age*(1.-smoothstep(155.12,161.9,T))*1.45;
    size=1.14+h.x*1.25;
  }
  float scale=resolution.y/1080.;
  float px=max(1.,size*scale);
  color*=weight*sq(size*scale/px);
  gl_PointSize=px;
  gl_Position=vec4(screen(p),0.,1.);
}
`;
  const spark = head+`
in vec3 color;
in float softness;
out vec4 outColor;
void main(){
  vec2 p=gl_PointCoord*2.-1.;
  float r=dot(p,p);
  float fall=(1.-smoothstep(.05,1.,r))*mix(1.,exp(-r*4.),softness);
  outColor=vec4(color*fall,0.);
}
`;
  const sphereVertex = head+`
out vec2 plane;
uniform vec4 sphere;
void main(){
  vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  plane=(v*2.-1.)*1.012;
  gl_Position=vec4(screen(sphere.xy+plane*sphere.z),0.,1.);
}
`;
  const spherePixel = head+`
in vec2 plane;
out vec4 outColor;
uniform sampler2D mapTex;
uniform vec4 sphere;
uniform int surface;
uniform float satellite;
float stripe(float x,float w){return 1.-smoothstep(w,w+.006,abs(x));}
vec3 globe(vec3 s, float z, float grain){
  // Longitude / latitude are evaluated on a tilted sphere, including foreshortening.
  vec3 q=s;
  q.xy=rot(-.235+.13*sin(T*.46))*q.xy;
  q.zy=rot(.21+.21*cos(T*.54))*q.zy;
  float t=T<100.?T-67.3:T-120.5;
  q.xz=rot(-1.78-t*.53-.28*sin(1.64*t))*q.xz;
  vec2 st=vec2(atan(q.x,q.z)/TAU+.5,.5-asin(clamp(q.y,-1.,1.))/PI);
  vec3 map=textureLod(mapTex,st,.35).rgb;
  float land=smoothstep(-.04,.047,max(map.g,map.r)-map.b);
  float altitude=pow(sat(dot(map,vec3(.96,.98,-.55))),.8);
  vec2 grid=st*vec2(24.,12.);
  vec2 sep=abs(fract(grid+.5)-.5);
  vec2 aa=clamp(fwidth(grid),.001,.085);
  vec2 line=1.-smoothstep(vec2(.003),.009+aa*.74,sep);
  vec2 cityUV=st*vec2(624.,312.);
  float marks=step(.975,hash(floor(cityUV)))*(1.-smoothstep(.08,.33,length(fract(cityUV)-.5)));
  float signal=mist(q*12.+vec3(0,-T*.47,0));
  float gleam=pow(max(0.,dot(s,normalize(vec3(-.6,.66,.44)))),9.);
  vec3 col=vec3(.003,.019,.021)+vec3(.012,.089,.058)*(.5+.44*signal);
  vec3 city=mix(mint*.68,vec3(.9,1.,.018),sat(.15+altitude*.78+.86*signal));
  col+=city*land*(.56+grain*.69+.92*signal+altitude*.31);
  col*=1.-.36*land*smoothstep(-.28,.48,signal);
  col+=vec3(.76,1.,.13)*pow(max(0.,.5+signal*.85),4.)*land;
  col+=mint*.58*land*max(0.,.36-altitude);
  col+=lime*land*pow(grain,7.)*.48;
  col+=warm*(marks*(.13+land*.98)+(.35+.13*grain)*max(line.x,line.y));
  col+=lime*gleam*.28;
  float edge=pow(1.-z,2.);
  float light=sat(-s.x+.36*s.y);
  col+=mix(mint,warm,light)*edge*(.44+2.4*light);
  col+=lime*light*pow(1.-z,5.)*2.2;
  return col;
}
vec3 mechanism(vec3 s, float z) {
  // Gimballed lens, annular windings and a faceted shell, all in model space.
  vec3 q=s;
  float t=(T-108.6)*2.+satellite*1.89;
  q.xy=rot(.36*sin(t*.72))*q.xy;
  q.yz=rot(.42*sin(t*.86))*q.yz;
  q.xz=rot(.89*sin(t)+.15*sin(t*2.2))*q.xz;
  q.xy=rot(t*.83)*q.xy;
  float r=length(q.xy), a=atan(q.y,q.x);
  float f=asin(min(.9999,r));
  vec3 light=normalize(vec3(-.59,.63,.64));
  float angle=dot(s,light);
  vec3 alloy=mix(vec3(.012,.026,.026),vec3(.28,.34,.23),sat(.46+.5*angle));
  float b=n(vec3(q*5.+T*.2));
  float reflectance=.3+.53*cos(22.*angle+b*.55)+.36*cos(9.*angle);
  vec3 col=alloy*(.48+.92*reflectance)+warm*pow(sat(reflectance),7.)*.63;
  float panels=abs(fract((a+.45*q.z)*3.82)-.5);
  float rim=abs(fract(f*4.7)-.5);
  col*=.54+smoothstep(.025,.08,min(rim,panels))*.57;
  col+=vec3(.73,1.,.08)*(.75*stripe(rim,.016)+.76*stripe(panels,.012));
  col+=lime*(.48+.45*sin(a*24.))*stripe(q.z,.063);
  float k=mod(a*12.+.19,TAU);
  float lens=.29+.027*BASS;
  if(q.z>.50){
    float u=r-lens;
    float band=.5+.5*cos(124.*u);
    float silver=.5+.48*cos(5.*a+1.3*f)+.42*cos(13.*a);
    col=vec3(.012,.022,.019)+alloy*(1.15+silver)*(.21+band*.97);
    col+=(.17+.74*sq(silver))*warm*(stripe(u-.112,.016)+stripe(u-.26,.024)+stripe(u-.514,.018));
    col+=lime*(1.27+HIT)*(.72*stripe(u-.32,.01)+stripe(u-.426,.023)+.74*stripe(u-.117,.004));
    col+=mix(vec3(1.,.235,.013),amber,.5+.5*cos(a))*(1.+silver)*stripe(u-.208,.033);
    col*=1.-.69*stripe(k-3.14,.13)*smoothstep(.06,.10,u);
    col+=warm*stripe(k-2.86,.08)*stripe(u-.371,.024)*1.9;
    col+=lime*(.26+2.6*HIT)*pow(.5+.5*cos(12.*a+t),12.)*stripe(u-.05,.036);
    float pupil=r/lens;
    if(pupil<1.){
      vec3 eye=mix(vec3(.009,.011,.015),vec3(.085,.4,.143),sq(pupil));
      eye+=lime*exp(-abs(.83-pupil)*31.)*(.81+2.*HIT);
      eye+=vec3(.97,1.,.62)*pow(1.-pupil*.94,2.3)*(.27+3.*HIT);
      eye+=vec3(.86,1.,.89)*exp(-120.*dot(q.xy/lens-vec2(-.32,.38),q.xy/lens-vec2(-.32,.38)));
      col=eye;
    }
  }
  return col+lime*1.38*pow(1.-z,3.);
}
void main(){
  float r=length(plane);
  float edge=1./(sphere.z*resolution.y);
  if(r>=1.+edge) discard;
  float z=sqrt(max(0.,1.-r*r));
  vec3 s=vec3(plane,z);
  vec3 p=s;
  float id=satellite;
  float t=T+id*3.05;
  p.xy=rot(.29*sin(.62*t)+id*.66)*p.xy;
  p.xz=rot(.54*t+.246*sin(.74*t))*p.xz;
  p.yz=rot(.23*t)*p.yz;
  float grain=hash(floor(gl_FragCoord.xy)+floor(t*20.)*11.);
  float stars=pow(grain,4.);
  float rim=pow(1.-z,2.);
  vec3 color=vec3(0.);
  if(surface==3){
    color=globe(s,z,grain);
  } else if(surface==4) {
    color=mechanism(s,z);
  } else {
    vec3 w=warp(2.7*p+vec3(.23*t,-.22*t,.1*t));
    float fl=mist(1.32*w);
    float flecks=mist(4.72*w);
    float hair=abs(n(w*2.24)+flecks*.34);
    float threads=exp(-hair*19.)+.42*exp(-abs(flecks)*42.);
    float textureLight=.34+.81*grain+.83*stars;
    vec3 vein=mix(vec3(1.,.38,.10),vec3(1.,.94,.55),sat(.56+flecks));
    if(surface==0 || surface==7) {
      float gold=.5+.47*sin(2.32*p.y+3.31*p.z+1.5*fl+.56*t);
      float open=.5+.5*sin(6.*p.x+3.*p.z+2.5*fl+t*.3);
      float gas=sat(.23+.8*fl+.23*open);
      vec3 glass=mix(vec3(.025,.015,.071),vec3(.76,.43,.074),gold);
      color=glass*(.08+.51*gas);
      color+=mix(vec3(.82,.75,1.),warm,gold)*textureLight*(.15+gas*1.49)*(.16+1.19*threads);
      color+=vein*(1.26*gas*gas+1.31*stars*gas);
      color+=vec3(1.,.78,.51)*rim*1.86;
      if(id>.0){
        float belt=abs(s.y+.17*sin(s.x*2.8+t*1.54)+fl*.18);
        color*=.58;
        color+=mix(amber,warm,grain)*exp(-belt*3.65)*1.64;
      } else if(T<12. || surface==7) {
        // Liquid gold fills the transparent orb, then drains in the coda.
        float level=surface==7 ? .89-1.85*smoothstep(153.53,154.3,T) :
                       -1.13+2.28*smoothstep(5.43,9.69,T);
        float h=s.y-level-.091*sin(3.85*s.x+2.78*T)-.09*s.x-.037*fl;
        vec3 liquid=mix(lime,vec3(1.,.8,.075),sat(z+fl*.6));
        liquid*=.58+.33*fl+.76*grain+.28*threads;
        color=mix(color,liquid,1.-smoothstep(-.012,.016,h));
        color+=vec3(1.,.97,.56)*(1.74*exp(-abs(h)*27.)+.76*exp(-abs(h)*9.));
        if(T<2.53)color=mix(vec3(.91,1.13,.65)*(.64+.47*z),color,smoothstep(.9,2.53,T));
        if(surface==7)color*=smoothstep(smoothstep(154.35,155.39,T)-.05,1.1,grain+.23);
      }
    } else if(surface==1){
      float stream=sin(p.x*3.3+1.4*p.y+fl*2.07-.48*t+1.23*sin(2.4*s.x+1.75*s.z));
      float arc=sin(5.*s.x+2.2*s.z+fl*2.8+.85*sin(.95*t)+.56*cos(2.3*s.y+.5*t));
      float fire=stream*.37+.53*arc+fl*.55;
      if(t>47.&&t<67.4&&id==0.){
        float flame=mist(w*1.92+vec3(s.x*3.,-t*1.27,t*.63));
        fire=.65*sin(9.8*s.x+5.37*p.z+s.y+2.6*fl+2.15*flame-t*.82)+.62*flame+.64*fl;
      }
      float day=smoothstep(-.39,.64,fire);
      vec3 tint=mix(mint*.43,vec3(.78,1.,.04),sat(.51+fire*.53+.73*fl));
      color=vec3(.003,.017,.011)+tint*(.12+1.17*day)*textureLight*(.36+1.12*day+.32*threads);
      color+=vein*(day*day)*(.22+.66*fl+threads*.64);
      if(t>47.&&t<67.4&&id==0.){
        color*=vec3(1.26,.87,.59);
        color+=vec3(.91,.29,.034)*.86*day;
        color+=lime*threads*.26;
      }
      color+=vec3(1.,1.,.59)*pow(day,5.)*(.21+.73*grain);
      color+=mix(lime,amber,smoothstep(-.98,.8,s.x))*(1.39+fl)*rim;
    } else if(surface==5) {
      float a=atan(s.y,s.x);
      float l=.32+.24*sin(t*2.4);
      float iris=mist(vec3(cos(a)*8.,sin(a)*8.,r*2.-3.*t)+.39*w);
      float streamer=pow(sat(.51+iris),2.)*1.44;
      vec3 dye=palette(mix(vec3(.03,.44,.014),lime,.5+.5*cos(3.*a+t+fl)),mix(vec3(.022,.021,.61),vec3(.85,.036,.99),.5+.5*cos(a+t+fl)));
      color=dye*(.45+fl*.64+.47*threads+streamer)*smoothstep(l-.13,l+.32,r+fl*.33);
      color+=dye*(.28+stars*.72)*(.46+fl)+dye*rim*2.2;
      color+=palette(warm,vec3(.96,.35,1.))*smoothstep(.52,.93,iris+.4*r)*.77;
    } else {
      // A moving terminator. A few scattered flecks survive on the night side.
      float angle=(surface==6?-.78:t*1.18+id);
      vec2 light=vec2(cos(angle),sin(angle)*.56);
      float facing=dot(s.xy,light);
      float day=pow(sat(.30+facing*.72-z*.55+fl*.33),1.66);
      float rimLight=.28+.92*abs(dot(normalize(s.xy+1e-5),normalize(light)));
      color=vec3(.004,.014,.013)+vec3(.017,.048,.021)*(.5+fl);
      if(surface==2 && id==0.) {
        day=sat(day*1.56+pow(sat(1.1*facing+fl*.83-.08),3.)*.97);
      }
      if(surface==6){
        color*=.61;
        day*=.115;
        rimLight=.55+.71*abs(s.x);
      }
      vec3 band=mix(vec3(.29,1.,.12),vec3(1.,.56,.14),sat(.52+.46*s.y+fl));
      color+=palette(band,vec3(.53,.08,.99))*day*textureLight*(1.4+threads+.9*fl);
      color+=palette(warm,ice)*stars*stars*.55*day;
      color+=palette(mix(lime,warm,s.y*.45+.5),ice)*rimLight*rim*(1.07+fl);
      color+=vec3(.96,1.,.73)*exp(-abs(1.-r)*260.)*.89*rimLight;
      color+=vec3(.15,.24,.12)*pow(sat(dot(s,normalize(vec3(-.6,.67,.29)))),12.);
    }
  }
  if(id>0. && surface!=4 && UVBLUE>.5) color*=vec3(.83,.21,1.);
  color*=sphere.w*(.87+.21*HIT+.11*BASS);
  float alpha=(1.-smoothstep(1.-edge,1.+edge,r))*smoothstep(0.,.44,sphere.w);
  outColor=vec4(color,alpha);
}
`;
  const blur=head+`
uniform sampler2D src;
uniform vec2 stepSize;
in vec2 uv;out vec4 outColor;
void main(){
  vec2 d=stepSize;
  vec3 b=texture(src,uv).rgb*4.;
  b+=texture(src,uv+d).rgb+texture(src,uv-d).rgb;
  d.x=-d.x;
  b+=texture(src,uv+d).rgb+texture(src,uv-d).rgb;
  outColor=vec4(b*.125,1.);
}
`;
  const resolve=head+`
uniform sampler2D src, halo1, halo2, halo3, halo4;
in vec2 uv;out vec4 outColor;
void main(){
  vec2 p=uv-.5;
  vec3 base=texture(src,uv).rgb;
  vec3 fine=texture(halo1,uv).rgb;
  vec3 mid=texture(halo2,uv).rgb;
  vec3 wide=texture(halo3,uv).rgb;
  vec3 air=texture(halo4,uv).rgb;
  float vignette=1.-.59*dot(p,p);
  vec3 c=base*.96+(.14*fine+.21*mid+.24*wide+.40*air)*(.78+.37*HIT);
  c*=vignette;
  vec3 light=palette(vec3(.93,1.,.65),vec3(.82,.67,1.));
  c+=light*energy.y*(.085+1.13*exp(-8.*length(p))+.79*mid);
  c+=light*energy.z*(.24+1.73*exp(-5.*dot(p,p)));
  if(T<2.) c+=vec3(.71,.98,.58)*.71*exp(-3.*T-12.*dot(p,p));
  c=max(c,vec3(0.));
  // Soft highlight rolloff and a small amount of monochromatic dithering.
  c=1.-exp(-1.28*c);
  c=pow(c,vec3(1.08));
  float luma=dot(c,vec3(.2126,.7152,.0722));
  c=mix(vec3(luma),c,1.075);
  c+=(hash(gl_FragCoord.xy+floor(T*47.))-.5)*.012;
  outColor=vec4(clamp(c*energy.w,0.,1.),1.);
}
`;
  return {quad,backdrop,particles,spark,sphereVertex,spherePixel,blur,resolve};
})();
