const chorusGL=`
vec3 inferno(vec2 p){
  float r=length(p),ang=atan(p.y,p.x);
  float a=Q*.67;
  vec2 v=vec2(log(r+.18)*2.7-a*3.,ang*3.);
  v.y+=.53*sin(v.x*1.4+ang*6.+a)*.74;
  vec2 f=vec2(fbm(v),fbm(v+vec2(4.,.2)));
  float g=fbm(v+f*2.62);
  float k=sq(ss(.25,.87,g));
  vec3 col=RED*ss(.245,.56,g)*.54+vec3(1.,.32,.08)*k+WHITE*sq(k);
  float w=.5+.47*cos(a*1.8+.91*ang+sin(ang*3.));
  float rim=exp(-sq((r-(.85+.25*w))*3.));
  return col*(.23+.7*rim+.26*abs(sin(a*2.)))*ss(.05,.75,r);
}
vec3 sunrise(vec2 p){
  vec2 center=vec2(0.,-4.38+.14*ss(.0,6.,A));
  float x=length(p-center)-3.62;
  float theta=atan(p.x,p.y-center.y);
  float cloud=fbm(vec2(60.*theta-Q*.13,x*42.+A*.25));
  float h=ss(.0,5.,A);
  float d=abs(x);
  vec3 c=PINK*.039*exp(-sq(d*1.7));
  c+=RED*exp(-d*7.)*(.57+.42*cloud);
  c+=FIRE*exp(-d*30.)*1.19;
  c+=WHITE*exp(-d*90.)*1.4;
  if (x<0.){
    float f=ss(-.03-.168*h,0.,x+.055*cloud);
    c+=mix(RED,WHITE,f)*f*1.3;
    c+=RED*sq(cloud)*.25;
  }
  c+=AMBER*exp(-length(vec2(x*10.,theta*6.)))*.75;
  return c;
}
void main(){
  vec2 p=coord();
  float r=length(p);
  vec3 c=vec3(.004,.0,.003);
  if(mode==0){
    c+=PINK*exp(-r*1.5)*.047;
  }else if(mode<=3){
    // The mesh supplies all the depth and light. Leave the title on a dark field.
    c+=PINK*exp(-r*1.7)*.032;
  }else if(mode==4){
    c+=vec3(.083,.002,.015)*exp(-r);
    float m=alt<4.||alt>=6.?1.:0.;
    if(m>0.)c+=inferno(p)*(.52+.37*power)*ss(1.2,2.3,A);
    c+=RED*exp(-abs(p.y)*2.2)*(.12+kick*.23);
  }else if(mode==5){c+=sunrise(p);}
  frag=vec4(c,1.);
}`;

// The SDF is stored with 1/8 cap height of padding on all sides.
const letterGL=`
uniform int style;
uniform vec4 stamp;
float sdf(sampler2D src,vec2 p,float aspect){
  vec2 v=vec2(p.x,-p.y)*vec2(aspect/(aspect+.25),.8)+.5;
  return (texture(src,v).r-.5)*.2;
}
float contour(vec2 v,float bend){
  v.y/=1.+bend*(sq(v.x*2.)-.36);
  v.x*=1.+v.y*bend*.41;
  return sdf(tex,v,ink.z);
}
// Trace from the front cap along the extrusion. At high speed the first
// samples also integrate the moving rim over a short shutter interval.
vec4 flyingType(vec2 p){
  float age=flight.w, bend=stamp.z;
  float open=ss(.35,1.95,age), drive=ss(1.27,2.56,age);
  float pass=ss(2.35,3.24,age);
  // Intersect the camera ray with the shallow parabolic title surface.
  vec2 ray=p-flight.xy;
  float k=4.*flight.z*sq(ray.x);
  float invZ=1./stamp.x;
  vec2 front=(flight.xy+ray*2.*invZ/(1.+sqrt(1.+k*invZ)))/ink.xy;
  float d=contour(front,bend);
  float facing=ss(-.002,.002,d);
  float edge=exp(-abs(d)*80.);
  float shell=0., ribs=0., blur=0.;
  float thickness=(.062+.43*open+.25*drive)*(1.-pass);
  for(int i=1;i<=28;i++){
    float f=float(i)/28.;
    float depth=(.21*f+.79*f*f)*thickness;
    float z=invZ+depth;
    float dd=contour((flight.xy+ray*2.*z/(1.+sqrt(1.+k*z)))/ink.xy,bend);
    float aa=.006+.032*f*drive;
    float inside=ss(-aa,.002,dd);
    float rim=1.-ss(.001,.009+aa,abs(dd));
    shell=max(shell,inside*(1.-f*.89));
    ribs=max(ribs,rim*(1.-f*.87));
    if(i<=8)blur+=(inside+.66*rim)*.125;
  }
  float wave=abs(front.x)*2.;
  float sweep=exp(-sq((age-1.83+.61*wave)*5.6));
  float shine=.5+.5*sin(8.*front.x-3.*front.y-age*3.9);
  float hot=ss(.95,2.42,age);
  float streak=cos(455.*front.y)*.5+.5;
  vec3 cap=vec3(.81,.032,.01)+vec3(.31,.195,.069)*(.22+shine+.19*streak);
  cap+=FIRE*(.19*stamp.w+.25*sweep+.08*shine);
  cap+=vec3(1.,.57,.29)*exp(-abs(d)*28.)*.59+WHITE*edge*1.27;
  vec3 side=mix(RED,FIRE,.09+.51*shell+.14*streak+.24*sweep);
  side*=.76+.39*shell+.25*hot;
  side+=WHITE*(.34*ribs+.21*sweep+.09*hot);
  float alpha=max(facing,max(edge,max(.97*shell,.79*ribs)));
  vec3 c=mix(side,cap,facing);
  c+=WHITE*(edge*.56+blur*(1.-facing)*.27*drive);
  alpha=max(alpha,blur*.74*drive);
  return vec4(c,stamp.y*alpha);
}
void main(){
  vec2 p=coord();
  float z=stamp.x,alpha=stamp.y,bend=stamp.z,light=stamp.w;
  if(flight.w>=0.){frag=flyingType(p);return;}
  if(style==3){
    vec2 v=p/z;
    bool bottom=v.y<0.;
    float move=(1.-alpha)*(bottom?1.:-1.);
    float h=.57;
    float w=bottom?3.1:(ink.z<5.?2.04:2.91);
    vec2 st=vec2((v.x+move)/w,(v.y-(bottom?-.33:.33))/h);
    float d=bottom?sdf(texB,st,ink.w):sdf(tex,st,ink.z);
    float edge=1.-ss(.005,.011,abs(d));
    float fill=ss(-.003,.004,d);
    float ill=ss(.4,.68,sin((p.x*1.7-A*3.14))*.5+.5)*.69;
    float solid=light>.5?.98:ill*.31;
    vec3 face=mix(RED,AMBER,.54+.4*sin(A*2.1+v.x*2.+v.y));
    face+=.23*FIRE*ss(.42,.72,noise(p*3.+Q));
    vec3 c=mix(face,vec3(1.,.72,.36),edge);
    c+=FIRE*.58*exp(-abs(d)*61.);
    float opacity=max(edge,max(exp(-abs(d)*44.)*.65,fill*solid));
    frag=vec4(c,alpha*opacity);return;
  }
  vec2 st=p/(ink.xy*z);
  st.y/=1.+bend*(sq(st.x*2.)-.36);
  st.x*=1.+st.y*bend*.41;
  float d=sdf(tex,st,ink.z);
  if(style==2){
    float edge=1.-ss(.001,.004,abs(d));
    vec3 c=mix(vec3(.52,.23,.4),WHITE,.42+.34*sin(15.*p.x+8.*p.y+6.*Q));
    frag=vec4(c+light*FIRE,alpha*(edge+.18*exp(-abs(d)*94.)));return;
  }
  float bevel=exp(-abs(d)*57.);
  float depth=0.,slice=0.;
  for(int i=1;i<=14;i++){
    float k=float(i)/14.;
    vec2 pt=st*(1.+k*(.096+.12*light));
    float dd=sdf(tex,pt,ink.z);
    float flag=ss(-.008,.001,dd);
    depth=max(depth,flag*(1.-k*.65));
    slice=max(slice,ss(-.005,0.,-abs(dd))*(1.-k*.48));
  }
  float edge=1.-ss(.006,.012,abs(d));
  float face=ss(-.004,.001,d);
  float stepY=cos(st.y*640.);
  vec3 metal=vec3(.79,.028,.012);
  float spec=.46+.37*sin(4.*p.x-1.4*p.y-Q*3.)+.18*noise(st*5.+Q*.2);
  metal+=vec3(.41,.193,.094)*(spec+.45*st.y+.28*stepY);
  if(style==1)metal*=.7;
  vec3 side=(RED*.43+AMBER*.73*depth+FIRE*slice*.79)*(.8+.2*stepY);
  vec3 c=mix(side,metal,face);
  c+=vec3(1.,.44,.24)*exp(-abs(d)*24.)*.48;
  c+=WHITE*(bevel*.94+edge*.51);
  c+=FIRE*light*.5;
  c+=FIRE*max(0.,spec-.49)*.5;
  float mask=max(max(edge,max(face,depth)),exp(-abs(d)*43.)*.65);
  frag=vec4(c,alpha*mask);
}`;
