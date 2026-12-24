// Perspective trails are oriented quads. A cycle is anchored to each particle,
// so stepping back through a burst gives exactly the same positions.
const starVS=`
out vec2 local;
out vec3 color;
out float glitter;
void main(){
  float i=float(gl_InstanceID);
  float r=hash2(vec2(i,71.)),d=hash2(vec2(i,117.)),e=hash2(vec2(i,35.));
  float ang=r*TAU;
  vec2 dir=vec2(cos(ang),sin(ang));
  float age=fract(d+T*(.066+.071*e)+fly.y*(.72+.41*e));
  float z=exp2(age*3.82)*(.078+.166*e);
  vec2 p=dir*vec2(1.63,1.)*z;
  // A wider, almost stationary layer fills the field during the exposed vocal.
  float quiet=1.-ss(.015,.29,fly.z);
  if(mod(i,4.)<2.) {
    p=dir*vec2(2.46,1.39)*sqrt(age+.00001);
    z=2.1*sqrt(age);
  }
  dir=normalize(p);
  float strength=ss(.0,.14,age)*(1.-ss(.92,1.,age));
  float width=(.39+2.4*e*e)*(.65+age*.63)*(.78+.22*quiet);
  float tail=fly.z*(.12+e*e)*(.56+age)*z*148.;
  float lit=.46+.5*e+.23*sin(8.*T+i*.19);
  float star=ss(.94,1.,e)*sq(.5+.5*sin(2.*T+12.*d))*(1.-ss(.0,.23,fly.z));
  glitter=star;
  float len=width*(2.+5.*star)+tail;
  width*=2.+5.*star;
  vec2 v=vec2(float(gl_VertexID&1),float((gl_VertexID>>1)&1))*2.-1.;
  local=v;
  p+=(dir*v.x*len+vec2(-dir.y,dir.x)*v.y*width)*2./res.y;
  vec3 tint=mix(PINK,FIRE,.32+.56*fly.w);
  if(fly.w<0.)tint=ICE;
  color=mix(tint,WHITE,star*.9+sq(r)*.18)*strength*fly.x*(lit+kick*.23+star);
  gl_Position=vec4(p.x*.5625,p.y,0.,1.);
}`;
const starFS=`
in vec2 local;
in vec3 color;
in float glitter;
void main(){
  vec2 v=abs(local);
  float alpha=exp(-5.*sq(v.y))*(1.-ss(.04,1.,v.x));
  float flare=exp(-6.*length(v))+exp(-v.y*35.-v.x*4.)+exp(-v.x*35.-v.y*4.);
  frag=vec4(color*mix(alpha,flare,ss(.0,.35,glitter)),1.);
}`;
// Two directions of a single ruled surface. u runs from the far to the near
// mouth. The same cross sections turn toward the right around the vertical axis.
const tubeVS=`
layout(location=0) in vec2 anchor;
uniform bool along;
uniform vec4 form;     // extrusion, circularization, yaw, projected center
uniform vec3 energy;   // axial lines, hoops, light pulse
out vec3 beam;
out float across;

float amplitude(float x){
  return .5+.215*sin(Q*1.41+x*3.4)+.225*sin(x*6.4-Q*1.69)+.095*sin(x*9.+Q*2.53);
}
vec2 vertex(float u,float angle,float delay){
  float x=(u-.5)*5.46;
  float yaw=form.z;
  float side=ss(.015,.88,yaw);
  float amp=amplitude(x);
  float radius=mix(.168+.365*u,.071+.68*amp*(.81+.23*kick),side);
  float skew=side*(.44+.24*sin(Q*1.41+x*3.4-.42));
  vec3 point=vec3(radius*cos(angle)*sqrt(1.-skew*skew),
                  radius*sin(angle),-x-radius*cos(angle)*skew);
  point.xz=rot(yaw*PI*.5)*point.xz;
  float f=mix(3.29,4.,side);
  vec2 origin=flight.xy;
  vec2 pos=origin+point.xy*f/(f+point.z);
  if(along && form.y<1.){
    // Use the same camera and curved face as the letter shader. Blend the
    // actual cross sections before projection to avoid kinks in the trails.
    vec2 g=anchor;
    g.x/=1.+g.y*ink.w*.41;
    g.y*=1.+ink.w*(sq(g.x*2.)-.36);
    vec2 ray=g*ink.xy-origin;
    float frontZ=1./ink.z-flight.z*sq(ray.x);
    float pull=ss(.38+delay,2.26+delay,flight.w);
    float depth=(1.-u)*pull*(4.1+1.55*sin(angle*5.+Q*.54));
    float blend=ss(.09*delay,.84+.145*u,form.y);
    vec2 section=mix(ray,point.xy,blend);
    float distance=mix(frontZ+depth,1.+point.z/f,blend);
    pos=origin+section/max(.018,distance);
  }
  return pos;
}
void main(){
  float id=float(gl_InstanceID);
  float t=float(gl_VertexID/2)/256.;
  float u=along?t:id/127.;
  float angle=TAU*(along?(id+.5)/256.-.5:t);
  float delay=.36*(1.-sat(abs(anchor.x)*2.))+.11*hash(id)+.08*sin(5.*angle);
  vec2 p=vertex(u,angle,delay);
  vec2 next=vertex(along?u+.001:u,along?angle:angle+.004,delay);
  vec2 dt=next-p;
  vec2 n=vec2(-dt.y,dt.x)*inversesqrt(max(dot(dt,dt),1.e-14));
  across=float(gl_VertexID%2)*2.-1.;
  float x=(u-.5)*5.46;
  float side=ss(.03,.78,form.z);
  float a=Q*1.41+x*3.4;
  float pulseRing=.5+.5*cos(41.*u-4.7*Q);
  float halo=pow(pulseRing,5.);
  float width;
  if(along) {
    float spread=mix(1.,.08+.92*pow(abs(cos(angle)),2.2),form.y);
    float intensity=(.73+.48*form.y)*(.48+.67*u)*spread;
    float ribbon=.74+.26*cos(angle*6.+Q*.79);
    float hot=ss(.24,.97,energy.z);
    float rim=(1.-form.y)*exp(-abs(1.-u)*16.);
    vec3 hue=mix(RED,FIRE,sat(.08+.25*ribbon+.49*hot+.15*cos(5.*u-Q*2.6)));
    // Send a highlight from the text towards the throat, then back to camera.
    float age=flight.w-delay;
    float charge=exp(-sq((age-.64-(1.-u)*.89)*7.));
    float rush=exp(-sq((age-1.58-.88*u)*6.));
    float flow=pow(.5+.5*cos(12.*u-7.8*Q+2.8*sin(angle*4.)),7.);
    float spark=(charge+.44*rush)*(1.-form.y)+.4*flow*form.y;
    float on=flight.w<0.?1.:ss(.38,.79,age);
    float taper=mix(ss(.0,.36,u),1.,form.y);
    beam=(hue+WHITE*(.48*rim+.88*spark))*energy.x*intensity*taper*on*(.62+.47*ribbon+.24*kick+hot*.68);
    width=(1.72+.28*hat+1.08*hot+.93*rim+1.38*spark)*(.75+.44*u);
  }else{
    vec3 front=mix(RED,FIRE,.03+.59*halo);
    vec3 lateral=mix(RED,FIRE,.44+.4*sin(a*1.3+.7*sin(angle)));
    float density=mix(.12+.87*halo+.07*energy.z,.87+.21*cos(angle)+.21*kick,side);
    beam=mix(front,lateral,side)*energy.y*density;
    width=mix(1.6+halo*2.2,2.16+.33*hat,side);
  }
  p+=n*across*width*2./res.y;
  gl_Position=vec4(p.x*.5625,p.y,0.,1.);
}`;
const tubeFS=`
in vec3 beam;
in float across;
void main(){
  frag=vec4(beam*(1.-ss(.1,1.,abs(across))),1.);
}`;
