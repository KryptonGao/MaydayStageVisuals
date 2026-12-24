// The low sun and lightning are independent light sources inside a moving volume.
// The sky buffer starts at the waterline and extends above the frame for reflections.
window.commonGLSL = `
precision highp float;
precision highp sampler3D;
uniform float t;
uniform vec2 res;
uniform vec4 music, flash;
uniform sampler3D weather;
uniform sampler2D noiseTex, seaTex, boltTex, skyTex, frameTex, earthMap, earthCloud;
in vec2 uv;
out vec4 frag;
#define S smoothstep
#define sat(x) clamp(x,0.,1.)
#define PI 3.14159265
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float sq(float x){return x*x;}
float decay(float time,float speed){return time<0.?0.:exp(-time*speed);}
float dr(vec2 p){return dot(p,p);}
float beat(){return exp(-6.*fract((t-.648)*1.2166667));}
float hit(){return music.x*.42+music.y*.35+beat()*.23;}
float dawn(){return step(202.758,t);}
float morning(){return S(212.,267.,t);}
float horizon(){
 float h=mix(.21,.51,S(180.,186.,t))+.026*sin(t*1.6)*S(183.,186.,t);
 if(t<180.) h=.21;
 return mix(h,.35+.088*morning(),dawn());
}
vec2 sun(){
 float m=morning();
 return vec2(.674-.063*m,.005+.064*m);
}
vec3 marine(float a){
 return vec3(.001,.078,.31)*min(1.,a*4.)+vec3(.004,.57,.76)*smoothstep(.12,1.,a)
      + vec3(.63,.53,.3)*smoothstep(.82,1.68,a);
}
`;
window.skyGLSL = `
float puff(vec3 p){return textureLod(weather,p,0.).x;}
float deck(vec3 p){
 return .78*puff(p)+.22*puff(p*3.23+.31);
}
float layer(vec3 pos, float k){
 return S(.0, .47,k)*(1.-S(.65,1.,k))*.19;
}
void main(){
 float x=uv.x-.5, y=uv.y*.86;
 vec3 rd=normalize(vec3(x*1.77778,y,.84));
 float d=step(202.758,t),m=morning();
 vec2 sunP=sun();
 // The sun lights the volume from above the haze bank. Its diffuse
 // core sits at the horizon, so sky and reflection share a single glow.
 vec2 diff=vec2((uv.x-sunP.x)*1.77778,y);
 float r=length(diff);
 // Cool upper bank of clouds remains in the Earth's shadow as the
 // sun breaks through from the right. Keep the low horizon warm.
 float west=1.-S(-.14,.24,x);
 float shadowLine=.29-.143*west+.016*m;
 float cobalt=S(shadowLine-.055,shadowLine+.20,y)*(.26+.74*west);
 vec3 ld=normalize(vec3((sunP.x-.5)*1.77778,sunP.y,.84));
 float mu=dot(rd,ld);
 float air=exp(-3.3*y);
 // Twilight turns gold behind the receding storm.
 vec3 cyan=mix(vec3(.002,.015,.096),vec3(.003,.12,.36),m);
 vec3 base=mix(cyan,vec3(.019,.268,.76)+vec3(.0,.22,.17)*m,exp(-2.45*y));
 base=mix(base,vec3(1.26,.161,.01)+vec3(.02,.38,.175)*m,exp(-8.*y));
 base+=vec3(1.,.35,.08)*exp(-4.8*r)*1.38+vec3(.056,.08,.02)*m;
 base+=vec3(.82,.67,.26)*exp(-9.*r)+vec3(.11,.12,.1)*exp(-80.*y);
 base+=vec3(.62,.57,.66)*exp(-30.*r);
 vec3 nightSky=mix(vec3(.009,.114,.71),vec3(.001,.003,.05),S(.30,.67,y));
 base=mix(base,nightSky,cobalt*.97);
 float pre=1.-S(103.,111.,t);
 float surge=S(182.,187.,t)*(1.-d);
 float disturb=mix(.61+.8*S(118.,135.,t),1.,surge);
 float rumble=.27+.25*music.w+.09*music.x+.15*cos(t*1.24);
 rumble*=1.-.78*S(157.,158.5,t);
 float bolt=flash.x;
 vec2 core=vec2(mix(.5+.095*sin(t*.6),flash.y,sat(bolt*2.)),.85);
 float distanceFlash=length((vec2(uv.x,y+horizon())-core)*vec2(1.78,1.));
 float shine=exp(-5.75*distanceFlash);
 float broad=exp(-3.*length(vec2(x*1.78,y+horizon()-.87)));
 float intensity=rumble*disturb*broad+bolt*shine*2.5;
 vec3 dark=vec3(.004,.013,.046)+vec3(.0,.032,.124)*air;
 dark+=marine(intensity*.72)*.39;
 if(surge>0.) dark+=surge*(.17+music.x*.09)*marine(.77+rd.y*.35)*exp(-4.*y);
 // Rays traverse an inhomogeneous cloud layer. Density, erosion and
 // lighting all live in world space, so perspective changes with travel.
 float start=.86/max(rd.y,.035), stop=min(30.,4.8/max(rd.y,.035));
 float stride=(stop-start)/46.;
 float z=start+stride*(.22+.56*texelFetch(noiseTex,ivec2(gl_FragCoord.xy)&255,0).g);
 vec4 cloud=vec4(0.);
 float age=mix(t-104.,t-202.5,d);
 vec3 wind=mix(vec3(-.066*age,2.8,.135*age),vec3(-.012*age,8.9,.062*age),d);
 
 for(int i=0;i<46;++i){
  if(cloud.a>.994 || z>=stop)break;
  vec3 p=rd*z;
  float k=(p.y-.86)*.255;
  vec3 q=(p+wind)*vec3(.119,.164,.118);
  q.y+=.00097*age;
  float rho=puff(q)*.711;
  float rim=layer(p,k);
  float sunHole=.24*exp(-2.8*r-r*.7)*(.55+.7*m);
  float gap=.17*exp(-dot(vec2(x+.16,y-.49),vec2(x+.16,y-.49))*22.);
  float threshold=mix(.630-.025*surge,.626+.018*m+sunHole*.68+gap,d);
  float density=rho+rim-threshold;
  if(density>-.21){
   vec3 fine=q*4.32+vec3(.0,age*.003,-age*.005);
   density+=.289*puff(fine)+.115*(puff(fine*3.62)-.48)+.053*(puff(fine*9.818)-.52);
   if(density>.0){
    float a=1.-exp(-density*stride*14.0);
    vec3 ray=ld*vec3(.119,.164,.118);
    float l1=deck(q+ray*.46)+layer(p,k+ld.y*.11)-threshold;
    float l2=deck(q+ray*1.15)+layer(p,k+ld.y*.28)-threshold;
    float l3=puff(q+ray*2.84)+layer(p,k+ld.y*.72)-threshold;
    float edge=(density+.049)-(.71*puff(q+ray*.124)+.289*puff(fine+ray*.53)+rim-threshold);
    float dL=clamp(.38+edge*3.6+(density-l1)*1.77,.04,1.);
    float direct=exp(-max(l1,0.)*9.-max(l2,0.)*13.-max(l3,0.)*17.)*dL;
    float scattering=pow(max(0.,mu),12.);
    float haze=S(6.,35.,z);
    float alt=sat((p.y-.9)*.36);
    vec3 shadow=mix(vec3(.014,.002,.034),vec3(.075,.11,.25),alt+.08*m);
    shadow+=vec3(.12,.069,.075)*m;
    float low=exp(-3.5*y);
    shadow+=vec3(.47,.052,.009)*low+vec3(.31,.023,.014)*scattering;
    vec3 amb=mix(shadow,vec3(.95,.12,.013)+m*vec3(.18,.32,.18),.53*exp(-3.*max(.0,l2))*low);
    float sil=exp(-density*4.);
    vec3 light=mix(vec3(1.35,.185,.017),vec3(1.15,.61,.27),m*.84);
    vec3 hot=amb+direct*(.24+1.21*scattering+.46*sil)*light+scattering*vec3(.54,.07,.015)*sil;
    hot+=vec3(.089,.03,.06)*S(.45,.9,mu)*direct;
    hot=mix(hot,base,haze*.69);
    hot+=vec3(.014,.12,.40)*dL*exp(-sq((x+.17)*3.3))*S(.22,.55,y);
    float fringe=direct*.79+sil*.24+dL*.19;
    vec3 indigo=vec3(.006,.004,.059)+fringe*vec3(.065,.134,.56);
    indigo+=vec3(.11,.026,.18)*(1.-S(.21,.51,y))*sil;
    float cloudLight=(direct*.56+sil*.31+dL*.22)*exp(-sq((y-.385)*5.8));
    indigo+=vec3(.018,.203,.55)*cloudLight;
    hot=mix(hot,indigo,cobalt);
    vec3 cool=vec3(.002,.01,.047)*(.36+alt)+vec3(.0,.04,.082)*haze;
    float field=puff(q+vec3(0.,.04,.01));
    float inside=exp(-max(0.,.70*field-.18+density)*2.9);
    float topLeak=sat(.65+2.7*(density-l1));
    float pulse=intensity*(.12+inside*4.6*dL+1.42*direct+1.3*topLeak*dL);
    cool+=marine(pulse)*(.86+.09*bolt);
    cool+=surge*marine((.12+topLeak*.98*dL)*(.86+.43*cos(5.*rd.x+t*1.4)))*.87;

    cloud+=vec4(mix(cool,hot,d),1.)*(1.-cloud.a)*a;
   }
  }
  z+=stride;
 }
 vec3 color=mix(dark,base,d)*(1.-cloud.a)+cloud.rgb;
 vec3 glare=vec3(.91,.23,.035)*exp(-4.8*r)*.69 + vec3(.93,.53,.14)*exp(-r*15.)*.88;
 glare+=vec3(.8,.37,.09)*exp(-34.*abs(diff.y)-1.7*abs(diff.x))*.52;
 glare+=vec3(.84,.74,.51)*exp(-length(diff*vec2(5.,14.)));
 color+=d*glare*(1.-.62*cloud.a);
 color+=vec3(.02,.06,.14)*intensity*(1.-d);
 color+=vec3(.01,.13,.13)*pow(shine,3.)*bolt;
 color*=mix(.8+.17*d,1.,S(.00,.07,y))+vec3(.024,.038,.045)*d*exp(-18.*y);
 color*=1.-.19*pre;
 color*=1.-d*(.69-.35*m)*S(.28,.74,y);
 color=pow(max(color,vec3(0.)),vec3(1.04,1.12,1.05));
 color+=vec3(.49,.105,.01)*exp(-y*13.)*exp(-1.2*abs(diff.x))*d;
 color.g=mix(color.g,1.-exp(-color.g*1.09),d*.82);
 color.b=mix(color.b,1.-exp(-color.b*1.02),d*.83);
 color+=vec3(.062,.155,.061)*m*exp(-3.*abs(x-.20))*(1.-cobalt);
 color*=1.-.53*surge*(.8-.48*abs(x));
 color=mix(color,dark,.96*(1.-d)*(1.-S(.028,.155,y)));
 color+=vec3(.016,.055,.165)*surge*exp(-4.*y);
 frag=vec4(color,1.);
}
`;
