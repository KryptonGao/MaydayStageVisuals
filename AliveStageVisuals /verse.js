// Reflected ray / box intersections keep the wireframe lattice locked to each face.
const verseGL=`
vec3 lattice(vec3 d, bool cold) {
  float z=min(5.5,min(3.38/(abs(d.x)+.00001),1.43/(abs(d.y)+.00001)));
  vec3 p=d*z;
  vec2 g=p.xy;
  float wall=0.;
  if(z<5.499){
    wall=1.;
    g=abs(p.y)>1.429?vec2(p.x,p.z-5.5+1.43):vec2(p.z-5.5+3.38,p.y);
    g.y+=.04*sin(T);
  }
  g/=.356;
  if(wall>0.)g+=vec2(abs(p.y)>1.429?0.:1.,abs(p.y)>1.429?1.:0.)*Q*.64;
  float k=grid(g,.61),sw=exp(-8.*abs(fract((z*.23)+Q*.45)-.5));
  vec2 cell=abs(fract(g-.5)-.5);
  float v=exp(-min(cell.x,cell.y)*18.);
  vec3 col=mix(RED,AMBER,.45+.45*sin(g.x*.28+T))*(.044+.39*v+.54*sw*v);
  col+=mix(vec3(1.,.23,.07),vec3(1.,.76,.59),sw)*k*(.74+kick*.5);
  col+=RED*.02*(1.+cos(g.y*1.8));
  if(cold)col=ICE*(v*.13+k*.46+.035+sw*.035);
  return col*(.7+wall*.28+.19*sin(g.x*.17+Q));
}
vec3 cube(vec2 p,vec3 bg,vec2 pivot,float sz){
  vec3 d=normalize(vec3(p-pivot,2.8));
  vec3 eye=vec3(0,0,-3.8);
  float phase=Q*.32+alt*2.2;
  float ax=.44*sin(phase*1.53)+.24+Q*.146;
  float ay=phase+.41*sin(phase*2.1)+.2;
  float az=-.41*cos(phase*1.39)+.42*sin(phase*.41);
  d.xy=rot(az)*d.xy;
  d.xz=rot(ay)*d.xz;eye.xz=rot(ay)*eye.xz;
  d.yz=rot(ax)*d.yz;eye.yz=rot(ax)*eye.yz;
  vec3 invD=1./d;
  vec3 m=-eye*invD,rr=abs(invD)*sz;
  vec3 near=m-rr,far=m+rr;
  float t=max(near.x,max(near.y,near.z)),end=min(far.x,min(far.y,far.z));
  if(t>end)return bg;
  vec3 n=-sign(d)*step(near.yzx,near.xyz)*step(near.zxy,near.xyz);
  vec3 h=(eye+t*d)/sz;
  vec2 f=abs(n.x)>.5?h.zy:abs(n.y)>.5?h.xz:h.xy;
  float facing=abs(dot(n,d));
  float lit=sat(.46+.49*dot(n,normalize(vec3(.7,.4,-.6)))+.13*sin(phase*2.));
  vec2 uv=(f+1.)*3.5;
  float edge=max(abs(f.x),abs(f.y));
  float g=grid(uv,.94);
  vec2 v=abs(fract(uv)-.5);
  float bevel=smoothstep(.36,.51,max(v.x,v.y));
  float spec=exp(-9.*abs(f.x+f.y*.56+1.6*sin(Q*1.27)));
  float flare=sq(sat(.55+.46*sin(Q*1.55+dot(n,vec3(3.,2.,1.)))));
  vec3 glass=reflect(d,n);
  float reflection=noise(glass.xy*4.+vec2(Q*.4,0.));
  float pattern=noise(floor(uv)+floor(Q*2.));
  float streak=noise(vec2(f.y*56.,f.x*1.2+Q));
  vec3 c=mix(vec3(.037,.004,.012),vec3(.43,.009,.009),lit*lit);
  c+=vec3(1.,.062,.02)*((.09+reflection*.34)*lit+pattern*.075+bevel*.16+flare*streak*.38);
  c*=.38+lit*.84;
  c+=FIRE*(spec*.26+sq(sq(reflection))*.22+flare*.19)*lit;
  c+=mix(RED,WHITE,lit*.72+flare*.33)*(g*(.38+lit*.61+kick*.26)+bevel*.13);
  c+=AMBER*ss(.97,1.,edge)*.86+FIRE*ss(.992,1.,edge)*.82;
  c+=vec3(.74,.10,.026)*pow(1.-facing,3.);
  c+=spec*WHITE*.53;
  return c;
}
vec3 membrane(vec2 p) {
  vec3 col=lattice(vec3(p,1.72),true)*.69;
  vec2 v=p;
  float a=A*.83+Q*.16;
  float f=fbm(v*3.-vec2(T,.82*T));
  float radius=.47+.11*sin(a)+.075*kick;
  if(mode==3){
    v=rot(-.36*sin(T*2.2))*p;
    float x=v.x*4.7+a*2.;
    float h=.36+.05*cos(a*4.);
    float z=h*sin(x);
    float d=abs(abs(v.y)-abs(z));
    float bars=abs(fract(v.x*13.+a)-.5);
    col+=ICE*exp(-max(0.,abs(v.y)-abs(z))*40.)*(.17+.55*exp(-bars*9.));
    col+=vec3(.12,.82,1.)*(exp(-d*68.)+exp(-d*10.)*.32);
  }
  float intensity=0.,core=0.;
  for(int i=0;i<7;i++){
    float j=float(i);
    vec2 u=v;
    float closeUp=step(36.,Q);
    if(mode==3)u.x+=sign(p.x)*.98;
    else if(Q<35.||Q>47.)u.x=abs(p.x)-(.42+.24*sin(1.63*a+j*.05));
    u=rot(.31*sin(a*2.2)+.1*j)*u;
    u.y*=.92+.22*sin(a+j*.09);
    float an=atan(u.y,u.x);
    float r=length(u);
    float dist=radius+.024*j+.08*sin(3.*an+1.3*a+j*.22)+.056*sin(2.*an-2.*a+j*.26);
    if(mode==3)dist*=.79;
    dist+=(f-.5)*(.063+.08*closeUp)+.016*sin(an*12.+a*5.+j*.2);
    float d=abs(r-dist);
    intensity+=exp(-d*13.)*(.79+.21*cos(an*6.+j));
    core+=exp(-d*162.)*(.53+.47*sin(j+a*3.+an*2.));
  }
  col+=vec3(.008,.156,.47)*intensity*(.42+f*.65);
  col+=vec3(.055,.7,1.)*core*.74;
  col+=vec3(.0,.094,.37)*sq(f)*exp(-dot(v,v))*2.3;
  return col;
}
vec3 velocity(vec2 p,vec2 center){
  vec2 v=rot(.29*sin(Q*.31)+.26*sin(Q*.12))*(p-center);
  vec3 col=vec3(.017,.001,.006);
  float angle=atan(v.y,v.x),r=length(v);
  float fan=abs(fract(angle*7.6394)-.5);
  float e=exp(-fan*r*70.);
  col+=mix(RED,FIRE,.4+.4*cos(angle*5.+Q))*(.08+e)*(.4+.4*abs(sin(Q)));
  for(int i=0;i<2;i++){
    float side=float(i)*2.-1.;
    vec2 d=vec2(v.x,v.y*side+.062);
    vec2 z=vec2(d.x,d.y)/max(.045,abs(d.y));
    vec2 g=vec2(z.x*1.7,1.36/max(.035,abs(d.y))+.74*Q);
    float mask=ss(.03,.15,d.y);
    float line=grid(g,.52)*mask;
    col+=mix(RED,FIRE,.5+.47*sin(Q+v.x*.5))*line*.96;
    if(mode==5){
      vec2 st=vec2(z.x*.83,g.y*.58+Q*1.27);
      float id=hash2(floor(st));
      vec2 f=abs(fract(st)-.5);
      float strip=(1.-ss(.43,.49,f.x))*(1.-ss(.46,.49,f.y));
      col+=mix(RED,AMBER,id)*strip*ss(.16,.77,id)*mask*(.45+kick*.73);
    }
  }
  float l=abs(v.y+.16*sin(Q*.58)*v.x);
  float rip=noise(vec2(v.x*.65-Q,l*110.));
  col+=AMBER*exp(-l*6.)*(.16+1.3*sq(rip));
  return col;
}
void main(){
  vec2 p=coord();
  if(alt>0.)p.x=-p.x;
  if(mode==2||mode==3){frag=vec4(membrane(p),1.);return;}
  vec2 center=vec2((Q<32.?.63:.37)*sin(.505*Q-.39),.14*sin(.83*Q));
  float sz=.484+.047*cos(Q*.7)+.046*kick;
  float twist=Q<32.?.055:.41;
  vec2 st=rot(twist*sin(Q*.52))*p;
  vec3 bg;
  if(mode==0){
    vec2 v=p-center;
    float r=length(v),phase=Q*.6;
    vec2 k=rot(.21*sin(phase))*v;
    k*=1.+.58*exp(-2.8*r)*sin(7.*r-Q);
    k.x+=.07*sin(5.*v.y+phase);
    float light=exp(-r*1.24);
    float g=grid(k*17.5,.21);
    bg=mix(RED,FIRE,light)*(.08+.94*g)*light*1.26+RED*light*.17;
  }else if(mode==1){
    bg=lattice(vec3(st+center*.094,1.92+.22*sin(Q*.83)),false);
  }else if(mode==6){
    bg=velocity(st*vec2(1.,6.+2.*A),center)*.23;
    sz*=1.-ss(.0,1.5,A);
    if(sz<.01){frag=vec4(bg,1.);return;}
  }else{
    bg=velocity(p,center);
  }
  float halo=exp(-length(p-center)*2.3);
  bg+=RED*halo*(.61+.48*kick);
  vec3 col=cube(p,bg,center,sz);
  col+=RED*halo*.07;
  frag=vec4(col,1.);
}`;
