// Camera looking straight out to sea. The horizon is .045 above the optical axis.
window.oceanGLSL = /* glsl */ `
float ocN(vec2 p) {
  vec2 f=fract(p);
  return textureLod(uNoise,(floor(p)+f*f*(3.-2.*f)+.5)/256.,0.).x-.5;
}

float ocMist(vec2 p, float t) {
  mat2 r=mat2(1.64,1.21,-1.21,1.64);
  p.x+=t*.058;
  float n=ocN(p);
  p=r*p;
  n+=.59*ocN(p-t*.045);
  p=r*p;
  n+=.33*ocN(p+vec2(t*.075,0.));
  p=r*p;
  n+=.18*ocN(p);
  return n+.092*ocN(r*p);
}

vec3 ocHeat(float x,float fire) {
  x=max(0.,x);
  vec3 a=vec3(1.,mix(.048,.235,fire),mix(.018,.052,fire))*x;
  a.yz *= .61+.85*min(x,7.);
  return 1.16*a/(a+.93);
}

float ocSwell(vec2 q,float t) {
  float h=.12*sin(dot(q,vec2(-1.03,3.25))+t*1.02+2.1*ocN(q*.66-t*.078));
  h+=.086*sin(dot(q,vec2(2.73,4.13))+t*1.3);
  h+=.18*ocN(q*vec2(.93,1.8)+vec2(.11,.25)*t);
  h+=.089*ocN(q*vec2(1.53,4.2)+vec2(-.27,.45)*t);
  return h*(1.+.85*h);
}

// Analytic gradient of a smooth, wind-stretched noise cell.
vec2 ocRipple(vec2 q,float scale,vec2 v) {
  vec2 p=q*vec2(.54,1.)*scale+v;
  ivec2 cell=ivec2(floor(p));
  vec2 f=fract(p), w=f*f*(3.-2.*f);
  float a=texelFetch(uNoise,cell&255,0).g;
  float b=texelFetch(uNoise,(cell+ivec2(1,0))&255,0).g;
  float c=texelFetch(uNoise,(cell+ivec2(0,1))&255,0).g;
  float d=texelFetch(uNoise,(cell+1)&255,0).g;
  return (vec2(b-a,c-a)+(a-b-c+d)*w.yx)*6.*f*(1.-f)*vec2(.54,1.);
}

// Find the first water crossing along the view ray, then refine it with
// three bounded secant steps. The swell height stays between -.25 and .45.
vec2 ocSurface(vec2 center,vec2 delta,float t) {
  vec2 lo=vec2(.45,.1), hi=vec2(-.25,-.1);
  for(int i=0;i<7;i++) {
    float m=.35-.1*float(i);
    float h=m-ocSwell(center-delta*m,t);
    if(h<0.) {hi=vec2(m,h);break;}
    lo=vec2(m,h);
  }
  for(int i=0;i<3;i++) {
    float m=mix(lo.x,hi.x,clamp(lo.y/(lo.y-hi.y),.08,.92));
    float h=m-ocSwell(center-delta*m,t);
    if(h<0.) hi=vec2(m,h); else lo=vec2(m,h);
  }
  return center-delta*mix(lo.x,hi.x,lo.y/(lo.y-hi.y));
}

vec3 ocean(vec2 p,float t,float fire,float kick) {
  p.y-=.045;
  float x=abs(p.x);
  float light=(1.+fire*.82)*(.97+.13*kick);
  if(p.y>=0.) {
    if(p.y>.52) return vec3(0.);
    vec2 st=p*vec2(3.6,10.4);
    float puff=ocMist(st+vec2(.3,.13),t);
    float smoke=ocMist(st*1.75+puff+vec2(7.,.15*t),t);
    float h=p.y*max(.28,1.07+.64*puff);
    float dust=.54*(.84+smoke*.91)*exp(-h*7.8-1.3*x);
    dust+=.62*(1.+puff*.51)*exp(-h*24.-1.44*x);
    dust+=2.0*exp(-h*39.-x*5.)+.55*exp(-h*120.-x*3.8);
    dust+=.078/(.008+length(p*vec2(1.,1.6)))*exp(-x*2.-h*7.);
    return ocHeat(light*dust,fire)*(1.-smoothstep(.27,.52,p.y));
  }

  float d=-p.y;
  vec2 eye=vec2(.16*sin(t*.13),t*.038);
  vec2 offset=vec2(p.x,1.57)*(1.62/max(.004,d));
  float scale=smoothstep(.012,.78,d)*.42;
  vec2 q=ocSurface(eye+offset,offset*scale,t);
  vec2 ep=vec2(.007,0.);
  float h=ocSwell(q,t);
  vec2 slope=(vec2(ocSwell(q+ep.xy,t),ocSwell(q+ep.yx,t))-h)/ep.x;

  // Retire shorter wavelengths with distance to keep the reflection stable.
  vec4 fades=smoothstep(vec4(.02,.11,.22,.48),vec4(.28,.46,.73,1.04),vec4(d));
  slope*=.50;
  mat2 wind=mat2(.964,.266,-.266,.964);
  slope+=.235*ocRipple(q,6.1,t*vec2(-.32,.86));
  slope+=.22*transpose(wind)*ocRipple(wind*q,13.,t*vec2(.52,1.1))*fades.x;
  slope+=.27*wind*ocRipple(transpose(wind)*q,28.,t*vec2(-.62,1.67))*fades.y;
  slope+=.24*transpose(wind*wind)*ocRipple(wind*wind*q,61.,t*vec2(.17,2.08))*fades.z;
  slope+=.20*ocRipple(q,122.,t*vec2(-.98,2.7))*fades.w;
  slope*=.59+.19*fades.x;
  slope*=vec2(1.22,1.);

  vec3 n=normalize(vec3(-slope.x,1.,-slope.y));
  vec3 ray=normalize(vec3(p.x,p.y,1.57));
  vec3 r=reflect(ray,n);
  float visibility=smoothstep(-.02,.17,r.y+.05)*smoothstep(-.09,.22,-dot(ray,n));
  float rim=exp(-abs(r.y)*4.);
  float sky=exp(-abs(r.x)*4.)*.76+.132;
  float l=sky*rim*visibility;
  vec3 halfVec=normalize(vec3(0.,.021,1.)-ray);
  float spec=max(0.,dot(n,halfVec));
  l+=(1.5*pow(spec,21.)+4.*pow(spec,114.)+13.*pow(spec,640.))*(.45+.55*smoothstep(-.25,.19,h));
  l+=.08*smoothstep(-.15,.34,h)*(.55+exp(-x))*(.5+.5*r.y);
  l+=(.22+.58*exp(-abs(r.x)*6.))*exp(-abs(r.y)*9.)*smoothstep(0.,.27,h);

  float veil=1.-smoothstep(.02,.42,d);
  l=mix(l,.072+.098*exp(-x*3.)+.49*exp(-x/(.031+d*.55)),veil*.63);
  float haze=exp(-d*14.);
  l=l*(1.-.73*haze)+haze*(.82*exp(-x*1.44)+1.98*exp(-x*6.));
  return ocHeat(l*light,fire);
}
`;
