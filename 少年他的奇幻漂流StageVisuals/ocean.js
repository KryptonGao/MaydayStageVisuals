// Sea surface. Intersect a moving height field, then sample the sky along
// the reflected direction. A second, deeper sea takes over for the storm.
window.seaGLSL = `
float n2(vec2 p){return textureLod(seaTex,p,0.).g-.5;}
float height(vec2 q, float tm){
 vec2 v=q*vec2(.008,.011);
 vec2 drift=vec2(-.005,.023)*tm;
 float h=n2(v+drift)*1.35;
 h+=.58*n2(rot(.84)*v*2.03+drift*1.51);
 h+=.31*n2(v*4.21+vec2(.024,.033)*tm);
 h+=.12*n2(rot(-.55)*v*8.-drift*2.8);
 return h*.037;
}
vec3 lookup(vec2 p,float lod){
 vec2 st=vec2(p.x,abs(p.y)/.86);
 return textureLod(skyTex,st,lod).rgb;
}
// The wind drops at dawn. A very shallow swell tilts the reflected rays
// by a fraction of a degree, without the specular trail of the squall.
vec3 stillWater(vec2 screen,float tm){
 float depth=-screen.y;
 float fade=S(.018,.36,depth);
 vec2 point=vec2((screen.x-.5)*1.77778,.84)*(.76/max(.025,depth));
 vec2 drift=tm*vec2(-.0022,.0047);
 vec2 slope=textureLod(seaTex,point*vec2(.032,.067)+drift,2.4).gb-.5;
 slope+=.55*(textureLod(seaTex,point*vec2(.13,.24)-drift,2.8).bg-.5);
 vec2 mirror=vec2(screen.x,depth)+vec2(.0016,.0042)*slope*fade;
 vec3 c=lookup(mirror,.78*fade);
 return c*(1.-.037*fade);
}
float lightning(vec2 p){return textureLod(boltTex,vec2(p.x,1.-p.y),0.).x;}
float rainLayer(vec2 p,float scale,float f){
 p=rot(-.145)*p;
 p*=vec2(1.,.089)*scale;
 p.y+=t*f*23.;
 vec2 cell=floor(p);
 vec2 rel=fract(p)-.5;
 vec3 rng=texelFetch(noiseTex,ivec2(cell)&255,0).rgb;
 float a=abs(rel.x+(.5-rng.x)*.76);
 return max(0.,1.-a*7.)*max(0.,1.-abs(rel.y)*2.)*S(.91,1.,rng.y);
}
vec3 ocean(vec2 v){
 float day=dawn();
 float storm=step(180.,t)*(1.-day);
 float h=horizon();
 float tilt=.035*sin(t*1.3)*storm;
 vec2 p=rot(tilt)*vec2((v.x-.5)*1.77778,v.y-h);
 vec2 screen=vec2(.5+p.x/1.77778,p.y);
 float lightningPower=flash.x;
 
 vec3 sky=lookup(screen,0.);
 vec3 bcol=vec3(.48,1.,1.45);
 if(lightningPower>.0){
  float val=lightning(v);
  float mask=1.-S(.73,.94,v.y);
  sky+=val*bcol*mask*1.66+sq(val)*vec3(.71,.27,.10)*mask;
 }
 vec3 color=sky;
 float tm=t-100.;
 vec3 rd=normalize(vec3(p,.84));
 vec3 ro=vec3(.0,1.32,tm*.37);

 float start=ro.y/max(.00001,-rd.y);
 if(p.y<0. && day>0.){
  color=stillWater(screen,t-202.758);
 }else if(p.y<.0 && storm==0.){
  float dist=min(start,480.);
  
  for(int j=0;j<2;j++){
   dist=start*(1.-height(ro.xz+rd.xz*dist,tm)/ro.y);
  }
  vec3 pos=ro+dist*rd;
  float ep=.014+min(.44,dist*.0032);
  float w=height(pos.xz,tm);
  vec2 grad=(vec2(height(pos.xz+vec2(ep,0.),tm),height(pos.xz+vec2(0.,ep),tm))-w)/ep;
  vec2 q=pos.xz*vec2(.039,.061);
  float lod=max(.0,log2(max(.001,dist)*.06));
  vec2 chop=(textureLod(seaTex,q*.24+tm*.013,lod).gb-.5);
  chop+=.51*(textureLod(seaTex,q*.57-tm*.027,lod).bg-.5);
  grad+=chop*.135;
  grad*=mix(1.,.13,S(22.,150.,dist));
  vec3 normal=normalize(vec3(-grad.x,1.,-grad.y));
  vec3 refl=reflect(rd,normal);
  vec2 sp=vec2(.5,0.)+refl.xy/max(.2,refl.z)*vec2(.4725,.84);
  vec3 reflection=lookup(sp,1.3+min(2.,lod));
  float fres=pow(1.-sat(dot(normal,-rd)),4.);
  vec3 water=reflection*(vec3(.66,.64,.69)+fres*.28)*(.87+normal.z*.45);
  water+=vec3(.002,.033,.084)*(.76-.46*fres)*.36;
  if(lightningPower>.0){
   float bolt=lightning(vec2(sp.x,h+sp.y));
   water+=bcol*bolt*.99+vec3(.016,.22,.59)*flash.z*exp(-abs(sp.x-flash.w)*43.);
  }
  // The first flashes pick out the chop underneath the clouds.
  float coda=(1.-S(111.,125.,t))*(1.-day);
  float sheen=exp(-abs(sp.x-.5)*6.)*(.04+.34*music.x+flash.x);
  water+=coda*sheen*vec3(.01,.46,.95)*S(-.12,.17,chop.y)*1.45;
  float edge=1.-S(-.004,.0002,p.y);
  color=mix(sky,water,edge);
 }
 if(t<161.){
  float brighten=.54+.99*flash.x+.4*music.w;
  float v1=1.-S(105.,126.,t);
  float front=exp(-5.8*length(vec2(p.x,v.y-.79)));

  float rain=rainLayer(p,355.,1.)*.065+rainLayer(p,127.,.85)*.09+rainLayer(p,184.,1.47)*.052;
  color+=vec3(.45,.78,1.)*rain*brighten*(1.-v1)*(.42+front*2.);
  color*=.73+.26*music.w+.18*hit()+.34*flash.x;
  color*=mix(1.,.74+.84*flash.x, v1);
  color*=1.-.77*S(157.,158.95,t);
 }
 float burst=exp(-abs(t-202.758)*8.);
 color+=burst*vec3(1.,.61,.26)*exp(-length((v-vec2(.65,h))*vec2(2.1,3.5)))*1.25;
 return color;
}
void main(){
 vec3 c=ocean(uv);
 frag=vec4(c,1.);
}
`;

// Render the heavy swell as a projected grid. Each strip is drawn from
// the horizon toward the camera, with progressively tighter spacing.
window.swellVertex=`#version 300 es
precision highp float;
uniform sampler2D seaTex;
uniform float t;
out vec3 world;
out vec2 slope;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float n2(vec2 p){return textureLod(seaTex,p,0.).g-.5;}
float height(vec2 q, float tm){
 vec2 v=q*vec2(.008,.011);
 vec2 drift=vec2(-.005,.023)*tm;
 float h=n2(v+drift)*1.35;
 h+=.58*n2(rot(.84)*v*2.03+drift*1.51);
 h+=.31*n2(v*4.21+vec2(.024,.033)*tm);
 h+=.12*n2(rot(-.55)*v*8.-drift*2.8);
 float swell=sin(q.y*1.27+tm*2.65+sin(q.x*.51)+1.42*h);
 float choppy=.59*swell+.48*sin(q.y*.88+q.x*.34+tm*1.93+.67*h);
 // A second train of swells sweeps across the bow under the vocal lift.
 float group=exp(-pow(abs((tm-95.9)*.41),2.));
 float swell2=sin(q.y*1.62+3.08*tm-.45*q.x+.52*sin(q.x)+.61*h);
 float g=group*(.61+.27*swell2);
 return h*2.32+(.69*choppy+.18*choppy*choppy)+g;
}

void main(){
 int row=gl_VertexID/1030;
 int column=gl_VertexID%1030;
 int j=clamp(column-1,0,1027);
 float across=float(j/2)/513.;
 float away=1.-float(row+(j&1))/312.;
 float tm=t-100.;
 float z=.36*exp(away*5.7);
 vec2 p=vec2((across-.5)*2.36*z,tm*1.29+z);
 float y=height(p,tm);
 world=vec3(p.x,y,p.y);
 float ep=.17;
 slope=(vec2(height(p+vec2(ep,0.),tm),height(p+vec2(0.,ep),tm))-y)/ep;
 float a=-.035*sin(t*1.3);
 vec2 c=mat2(cos(a),sin(a),-sin(a),cos(a))*vec2(p.x,y-1.59-.14*sin(t*2.))*.84;
 c.y+=(.01+.026*sin(t*1.6))*z;
 gl_Position=vec4(c*vec2(1.125,2.),0.,z);
}`;
window.swellGLSL=`
in vec3 world;
in vec2 slope;
void main(){
 float tm=t-100.;
 vec3 eye=vec3(0.,1.59+.14*sin(t*2.),1.29*tm);
 vec3 rd=normalize(world-eye);
 float dist=length(world-eye);
 vec2 gradient=slope*(1.-.72*S(22.,100.,dist));
 vec3 N=normalize(vec3(-gradient.x,1.,-gradient.y));
 vec3 refl=reflect(rd,N);
 vec2 sp=vec2(.5,0.)+refl.xy/max(.24,refl.z)*vec2(.4725,.84);
 vec3 reflection=textureLod(skyTex,vec2(sp.x,abs(sp.y)/.86),4.6).rgb;
 float lod=max(.0,log2(max(.001,dist)*.07));
 float froth=textureLod(seaTex,world.xz*.026+vec2(.003,.034)*tm,lod*.72+.85).r;
 float white=S(.18,1.13,world.y+.22*length(gradient)+froth*.62);
 float detail=textureLod(seaTex,world.xz*.014+tm*.02,lod+.73).b;
 float crest=white*(.13+froth*1.21+detail*.77);
 vec3 c=marine(crest*1.13)*(.76+.33*hit())+reflection*.37;
 c+=vec3(.0,.055,.118)*max(0.,world.y);
 c=mix(c,vec3(.004,.093,.27),.82*S(18.,115.,dist));
 c+=exp(-abs(t-202.758)*8.)*vec3(1.,.61,.26)*exp(-length((gl_FragCoord.xy/res-vec2(.65,horizon()))*vec2(2.1,3.5)))*1.25;
 frag=vec4(c,1.);
}
`;
