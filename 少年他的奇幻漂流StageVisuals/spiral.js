// A descending camera tracks the raised collar of the funnel. Angular
// velocity increases toward the throat. Foam travels inward with the flow.
window.maelstromGLSL=`
float current;
vec2 race(vec2 p,float tm){
 float radius=length(p);
 float angle=1.82*log(.31+radius)+1.45/(radius+.57)+.13*sin(tm*.77+.87*radius);
 return rot(angle-.33*tm)*p;
}
float lift(vec2 p){
 float r=length(p);
 vec2 track=race(p,current);
 float relief=textureLod(seaTex,track*.052+.238,1.6).g-.5;
 relief+=.28*(textureLod(seaTex,track*.102+current*.006,2.).b-.5);
 float body=-3.98/(.37+sq(r*.78));
 float a=atan(p.y,p.x);
 float swell=.082*sin(4.*a+r*2.6-current*1.74+relief*3.);
 return body+.83*relief+swell*1.28;
}
void main(){
 float age=t-159.278;
 float dive=S(0.,22.,age);
 current=age+2.*S(8.,13.,age)+3.*S(21.,26.,age);
 vec2 p=(uv-.5)*vec2(1.7777778,1.);
 float roll=.049*sin(age*.55)-.077+.08*dive;
 p=rot(roll)*p;
 float angle=mix(.632,1.087,dive)+.072*sin(age*.413);
 float range=6.9-2.39*dive+.68*cos(age*.48);
 vec3 ro=vec3(.0,sin(angle)*range,-cos(angle)*range);
 vec3 fw=normalize(vec3(.47*cos(age*.24),-1.5+.43*cos(age*.5),.34)-ro);
 vec3 rt=normalize(cross(vec3(0.,1.,0.),fw));
 vec3 up=cross(fw,rt);
 vec3 rd=normalize(fw*.94+rt*p.x+up*p.y);
 float z=max(.2,(ro.y-.83)/max(.01,-rd.y));
 vec3 a=ro+z*rd;
 for(int i=0;i<40;++i){
   a=ro+z*rd;
   float h=a.y-lift(a.xz);
   if(h<.005||z>43.)break;
   z+=max(.005,min(.38,h*.54));
 }
 vec2 q=a.xz;
 float r=length(q);
 float ep=.012+z*.002;
 float e=lift(q);
 vec2 n=(vec2(lift(q+vec2(ep,0.)),lift(q+vec2(0.,ep)))-e)/ep;
 float depth=S(-4.3,-.68,a.y);
 vec3 N=normalize(vec3(-n.x,1.,-n.y));
 vec3 reflection=reflect(rd,N);
 vec2 f=race(q,current);
 vec3 base=textureLod(seaTex,f*.052+.238,.77).rgb;
 vec2 distorted=f+.36*(base.gb-.5);
 
 vec2 stream=rot(2.28*log(.43+r)-.306*current)*q;
 vec3 small=textureLod(seaTex,stream*.108+.15,.57).rgb;
 vec3 bubbles=textureLod(seaTex,.12*distorted+current*.007,.0).rgb;
 float a1=atan(q.y,q.x);
 float strip=sin(4.*a1+5.0*log(r+.27)-current*1.53+small.g*3.6);
 float strip2=cos(8.*a1+12.3*log(r+.11)-current*2.47+small.g*4.0);
 float interrupt=cos(a1*2.+r*1.4+base.g*4.-current*.35);
 float arc=S(-.67,1.,.58*strip+.34*strip2+.41*interrupt+.48*(bubbles.b-.5));
 float k=dot(N,normalize(vec3(-.21,.78,.36)));
 float rim=pow(1.-max(0.,dot(-rd,N)),3.);
 float white=S(.35,.94,base.g+.11*arc+.27*(small.b-.45)+.21*(bubbles.r-.23));
 float bubblesLit=(.57*small.r+.84*base.r+.53*bubbles.r+.43*bubbles.b);
 float outer=exp(-.062*max(.0,r-4.));
 float caustic=pow(max(0.,dot(reflection,normalize(vec3(.46,.78,.16)))),8.);
 float lum=(.54*white+.54*arc+.17*rim+.065*caustic);
 float v=(lum*bubblesLit+.28*white+.17*arc+.04*k+.1*rim);
 v*=outer*depth*(.97+.25*hit()+.05*cos(2.*age));
 vec3 c=marine(pow(max(.0,v),1.45));
 c+=vec3(.001,.06,.124)*sat(k)*depth*outer;
 c+=vec3(.008,.017,.042)*S(4.,18.,z);
 c+=vec3(.08,.43,.73)*pow(max(.0,small.r),4.)*arc*depth;
 c*=.84+.16*S(.0,1.24,age);
 c+=vec3(.025,.23,.35)*decay(age,4.);
 c*=1.-.16*S(24.,26.,age);
 frag=vec4(c,1.);
}`;
