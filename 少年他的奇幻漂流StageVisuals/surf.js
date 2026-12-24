// Spray in free flight. Coherent sheets and fine mist share the same
// launch velocities so the larger arc visibly breaks into droplets.
window.dropVertex=`#version 300 es
precision highp float;
precision highp sampler3D;
uniform sampler3D weather;
uniform sampler2D noiseTex;
uniform vec2 res;
uniform vec4 music;
uniform float t;
out vec3 tint;
out vec2 stretch;
vec3 rand(int i){
 return texelFetch(noiseTex,ivec2(i,i>>8)&255,0).rgb;
}
void main(){
 int id=gl_VertexID;
 int jet=id/2250;
 vec3 a=rand(jet*2343+128), q=rand(id*71+19);
 vec3 b=rand(jet*79+98);
 float age=t-60.648;
 float pace=age-.58*max(age-29.,0.);
 float curtain=1.-smoothstep(38.5,42.4,age);
 float pitch=1.643836;
 float cycle=pace/pitch+a.z*2.65;
 float life=fract(cycle);
 vec3 param=rand(jet*91+int(floor(cycle))*3653);
 float side=param.x-.5;
 float spread=(q.x-.5);
 float spray=step(.84,b.y);
 float w=spread*(.29+.69*param.y);
 float base=side*.98;
 float dt=life*2.-.13*spread-.055*q.y;
 float apex=(.15+.56*param.z)*(1.-1.85*side*side);
 apex*=.96+.18*sin((pace-dt)*1.91+a.y*12.);
 float v=(a.y-.5)*.34+side*.32;
 float x=base+w*.39+v*dt;
 float turbulence=textureLod(weather,vec3(w*.44,b.x,pace*.058),0.).x-.5;
 float speed=sqrt(max(.04,apex*.98))+.18*turbulence;
 float y=-.115+speed*dt*1.99-dt*dt*.934;
 vec3 pos=vec3(x,y,(a.x-.5)*.67+w*.21+dt*(b.z-.5)*.25);
 vec3 churn=textureLod(weather,pos*.42+vec3(b.x,life*.06,jet),0.).xxx;
 churn.y=textureLod(weather,pos*.61+vec3(b.y,life*.074,jet),0.).x;
 churn.z=textureLod(weather,pos*.53+vec3(b.z,life*.06,jet+44),0.).x;
 pos+=(churn-.5)*(.32+.19*dt);
 pos+=vec3(q.y-.5,q.z-.5,spread)*(.028+.032*dt+spray*.25)*(1.+dt);
 float z=1.-pos.z*.61;
 pos.x+=.029*sin(pace*1.6)+.33*pos.z*sin(pace*.5);
 pos.y+=.063*sin(pace*2.3+pos.x*5.)+.056;
 pos.xy*=.74+.26*curtain;
 gl_Position=vec4(pos.x*1.125,(pos.y-.36)*2.-.28*z,0.,z);
 float fade=smoothstep(-1.1,.18,age)*(1.-smoothstep(40.,42.12,age));
 float brightness=(.58+.39*music.x+.34*music.y)*fade;
 float point=pow(q.y,10.)*5.8+1.28;
 point*=.83+.51*churn.z;
 float sz=point*res.y/1080./z;
 float focus=1.-smoothstep(.27,.51,abs(pos.z));
 float blur=1.+(1.-focus)*2.5;
 gl_PointSize=clamp(sz*blur,1.,23.);
 float power=(.25+q.z*q.z)*min(1.,sz)*(.42+.58*focus)/(blur*blur);
 power*=.28+.73*spray;
 tint=vec3(.04+.51*pow(a.z,8.),.56+.27*b.y,1.)*power*brightness;
 tint*=smoothstep(.0,.23,life)*(1.-smoothstep(.8,1.,life));
 stretch=vec2(v,speed*2.-dt*1.868);
}`;
window.dropletGLSL=`
in vec3 tint;
in vec2 stretch;
void main(){
 vec2 d=gl_PointCoord-.5;
 float radius=dot(d,d)*4.;
 float dotGlow=max(0.,1.-radius);
 float rim=1.-smoothstep(.0,.22,abs(radius-.61));
 frag=vec4(tint*(pow(dotGlow,2.)+.17*rim+.13*dotGlow),1.);
}
`;

window.splashGLSL=`
float star(vec2 p,float f){
 vec2 id=floor(p*f);
 vec3 rng=texelFetch(noiseTex,ivec2(id)&255,0).rgb;
 vec2 pt=fract(p*f)-.17-rng.xy*.66;
 return exp(-dot(pt,pt)*sq(700./f))*S(.78,.99,rng.z);
}
vec3 surf(vec2 p){
 float at=t-60.648;
 float clock=at-.54*max(at-29.,0.);
 float dissolve=S(37.,42.3,at);
 float swell=sin(clock*1.91)+.42*sin(clock*.96);
 vec3 foam=vec3(0.);
 float lum=0.;
 float foamy=0.;
 for(int i=0;i<5;i++){
  float a=float(i);
  float v=clock*(.27+.035*a)+13.54*a;
  vec2 w=p;
  w.x+=.095*sin(2.*v)+.044*sin(6.*v);
  float frontSwell=.049*sin(w.x*8.+2.*v)+.073*sin(w.x*4.6-4.*v);
  float peak=(.46-.066*a+.092*sin(7.3*v)+frontSwell+.05*swell);
  float switchback=sin(.63*clock+a*2.8);
  w.x+=.34*switchback*(w.y-.22)+.051*sin(w.y*15.-v*3.);
  peak*=1.-.38*dissolve;
  float profile=peak-exp2(1.8-a*.15)*sq(w.x*(.72-.024*a));
  profile-=.17*S(.18,.66,abs(w.x));
  profile+=.047*sin(w.x*14.+4.6*v);
  vec2 field=vec2(w.x*1.12,w.y-.53*frontSwell);
  field.x-=.056*sin(v*2.)+.061*sin(field.y*4.+v);
  field.y-=v*.16;
  vec3 f=textureLod(seaTex,field*.62,0.).rgb-.5;
  vec2 warp=vec2(f.g,f.b)*vec2(.11,.055);
  vec3 q=textureLod(seaTex,field*.53+warp+vec2(v*.051,.38*a),.06).rgb;
  vec3 lit=textureLod(seaTex,field*.88-warp,.3).rgb;
  float rim=p.y-profile+.37*f.g+.15*(q.g-.5)+.089*f.b;
  float crest=exp(-abs(rim)*24.);
  float water=(1.-S(-.018,.036,rim))*S(-.24,-.041,rim);
  float facets=pow(q.r*.54+lit.r*.72,.81);
  float bright=(.68*facets+.31*lit.b+.11+.71*f.g);
  float streak=crest*(bright+.75*facets)+water*bright*.32;
  lum=max(lum*.97,(streak*1.05+lum*.13));
  foamy+=streak*.09;
 }
 float shadow=(1.-S(.38,.89,abs(p.x)));
 vec3 c=marine((lum*1.06+foamy)*1.24)*shadow;
 return c*(.77+.32*hit()+.07*swell)*(.84+.23*music.w);
}
void main(){
 vec2 p=(uv-vec2(.5,0.))*vec2(1.77778,1.);
 float st=star(p-vec2(.003,.008)*t,23.)+star(p+vec2(.006,.023)*t,36.)*.32;
 vec3 color=vec3(.001,.004,.014)+vec3(.3,.57,.84)*st;
 color+=vec3(.003,.045,.128)*exp(-4.8*length(p-vec2(.0,.3)));
 color+=surf(p)*S(60.10,60.93,t);
 color*=1.-S(100.,103.0,t);
 frag=vec4(color,1.);
}`;
