import {T,scene,cam,rt,shader,set,surface,fs,vs,plane,s,exp,sin,cos} from './core'

let backdrop,silk,voices,name,foil
function ribbonType(str,font){
 const n=str.length,size=490
 const c=surface(size*n,size),g=c.getContext('2d')
 g.fillStyle='white';g.font=font;g.textAlign='center'
 for(let i=0;i<n;i++){
  const m=g.measureText(str[i])
  g.fillText(str[i],(i+.5)*size,size*.5+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5,472)
 }
 const map=new T.CanvasTexture(c)
 map.anisotropy=4;map.wrapS=T.RepeatWrapping
 return map
}
function strips(count,n,m,vertex,fragment,ink,order,extra={}){
 const q=new T.PlaneGeometry(1,1,n,m),geo=new T.InstancedBufferGeometry()
 geo.index=q.index;geo.attributes=q.attributes;geo.instanceCount=count
 const material=shader(vertex,fragment,{clock:0,ink},{side:T.DoubleSide,forceSinglePass:true,...extra})
 const o=new T.Mesh(geo,material)
 o.renderOrder=order;o.frustumCulled=false
 return o
}
const common=/* glsl */`
uniform vec4 clock;
varying vec2 st;
varying vec3 world;
varying vec4 prop;
mat2 spin(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float sq(float x){return x*x;}
float wave(float x){return .5+.5*sin(x);}
vec3 dye(float h,float hot){
 vec3 cool=mix(vec3(.02,.095,.73),vec3(.015,.68,1.),h);
 vec3 warm=mix(vec3(.84,.01,.014),vec3(1.,.49,.045),h*h);
 vec3 middle=mix(vec3(.47,.032,.78),vec3(1.,.12,.46),h);
 return mix(mix(cool,middle,smoothstep(.035,.605,hot)),warm,smoothstep(.49,.95,hot));
}
`
// Longitudinal tension and transverse curl are independent. The central
// score advances exactly one glyph per eighth-note pair.
const weave=common+/* glsl */`
void main(){
 float i=float(gl_InstanceID),t=clock.x,b=clock.y;

 #ifdef VOICE
  i=mod(i+1.,5.);
 #endif
 float r=fract(i*3.8591+.13),ph=i*2.39996;
 float tail=smoothstep(5.19,6.32,t);
 float push=smoothstep(8.32,9.45,t);
 float beats=b-.084*sin(6.28318*b);
 #ifdef VOICE
  bool front=i<.5;
  float signY=mod(i,2.)>.1?1.:-1.;
  // On beat four the chorus strips catch in the projector. A single
  // quick pull-down advances three frames and stops on a syllable.
  float fast=smoothstep(3.06,3.97,b);
  float arc=uv.x*22.-6.5-beats*(front?1.:.6+.73*r)-2.*fast;
  float d=arc*(front?515.:343.);

  float y0=front?0.:signY*(470.+floor((i-1.)/2.)*325.);
  float width=front?553.:316.;
  float bend=d*.0026+t*1.71+ph;
  float twist=.52*sin(d*.0022+ph+t*1.28)+.15*sin(bend*1.7);
  float crossAxis=position.y*width;
  vec3 p=vec3(d, y0+147.*sin(bend-.5)+42.*sin(.0035*d-t*1.64+ph),
            36.+208.*cos(.00217*d+t*1.4+ph));
  p.yz+=spin(twist)*vec2(crossAxis,16.*sin(3.14*uv.y+bend));
  if(!front){
   p.z-=366.+r*546.;
   p.xy=spin(.16*sin(.84*t+ph)+signY*.13)*p.xy;
  }else{
   p.z+=167.*sin(t*2.2)+32.*cos(b*6.283);
   float pivot=167.*sin(t*2.2)+36.+208.*cos(t*1.4);
   p.z-=pivot*.87;
   float fly=smoothstep(3.34,3.88,t)*(1.-smoothstep(4.18,4.71,t));
   p.xz=spin((.54-.57*fly)*sin(t*2.07-.36))*p.xz;
   p.z-=83.*fly;
   p.z+=pivot*.87;
   p.y*=.89;
   p.y-=39.*sin(t*1.71-.5)+92.*fly;
  }
  p.yz=spin(-.26*cos(t*1.4)+.042)*p.yz;
  p.z+=tail*1770.;
  p.y+=tail*385.;
  st=vec2(uv.x*22.,uv.y);
  prop=vec4(i,r,twist,front?1.:0.);
 #else
  float a=uv.x-.5;
  float d=a*7160.;
  float dir=mod(i,2.)<.5?1.:-1.;
  float flow=d*.00172+t*(.95+r*.54)+ph;
  float curl=d*.0026+t*1.12+i;
  bool cord=mod(i,4.)>1.5;
  float width=cord?3.+8.*r:17.+109.*r*r;
  float rise=397.+280.*r+tail*(119.+112.*cos(i));
  float shift=ph+sin(d*.001+t)*.83+t*.93;
  vec3 p=vec3(d,dir*(rise+141.*sin(flow)+103.*sin(shift)),
            -315.+425.*cos(flow*.81)+224.*sin(curl));
  float fg=step(29.5,i);
  p.z+=fg*730.;
  p.y+=fg*dir*(114.+212.*cos(.002*d+ph+1.73*t));
  p.y+=dir*tail*(fg*100.);
  p.yz+=spin(curl*.91+sin(flow*.7))*
        vec2(width*position.y,6.*sin(uv.y*4.)*r);
  p.xz=spin(sin(ph+t*.5)*.32)*p.xz;
  p.xy=spin(.18*dir*cos(t*1.36+ph)+.11*sin(ph))*p.xy;
  p.y+=dir*(42.*sin(curl+flow)+push*85.);
  p.z+=push*650.;
  st=vec2(a*10.+t*.45+ph,uv.y);
  prop=vec4(i,r,flow,cord?1.:0.);
 #endif
 world=p;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}
`
const sheen=common+/* glsl */`
uniform sampler2D ink;
void main(){
 float t=clock.x,b=clock.y,hot=clock.z;
 vec3 n=normalize(cross(dFdx(world),dFdy(world)));
 vec3 eye=normalize(cameraPosition-world);
 float d=distance(cameraPosition,world);
 float a=st.x+prop.x;
 float gr=wave(a*8.+2.*st.y+2.2*t);
 vec3 c=dye(.06+.94*wave(prop.x*4.83+.6*sin(a*3.)+.65*t),hot);
 float face=abs(dot(n,eye));
 float cut=abs(st.y-.5);
 float l=abs(dot(n,normalize(eye+normalize(vec3(.45*sin(t),.72,.28)))));
 float flash=pow(l,29.)+.4*pow(l,5.);
 float edge=pow(max(0.,1.-face),3.)+.6*smoothstep(.442,.497,cut);
 float band=pow(wave(a*7.-2.8*t+.65*st.y),12.);
 vec3 pearl=mix(vec3(.76,.915,1.),vec3(1.,.89,.55),hot);
 #ifdef VOICE
  float reel=smoothstep(2.37,3.95,b-.00056*world.x-.164*prop.x);
  float inked=texture2D(ink,vec2(st.x,(st.y-.5)*(1.+.15*reel)+.5)).a;
  float front=prop.w;
  float sweep=exp(-abs(world.x)*.0029);
  float gate=smoothstep(.0, .05,1.-cut*2.);
  float thread=.77*exp(-abs(cut-.481)*305.)+.22*exp(-abs(cut-.467)*670.);
  vec3 faceColor=c*(.075+.14*face+.094*gr+.12*band)+pearl*.071*flash;
  float glisten=pow(wave(8.*a-3.3*t-1.87*st.y),19.);
  faceColor+=c*(.074+.14*flash)*glisten;
  faceColor*=mix(.51,.93,front);
  vec3 brush=mix(c*.84,pearl,.53+.33*gr)+flash*.23+band*.24;
  brush*=mix(.59,1.,front)*(.57+.61*sweep+.34*clock.w);
  float glow=exp(-.012*abs(world.x-230.*sin(6.28318*b)));
  vec3 outColor=mix(faceColor,brush,inked);
  outColor+=thread*(c+.3*pearl)+.023*c*sin(st.y*229.);
  outColor+=(c+.22*pearl)*glow*(.16+.08*clock.w)*(.35+.65*front);
  // The perforations are cut out of the warped strip itself. Outside
  // the gate the film is dark, with a narrow glint on the cut edge.
  float alpha=max(max(inked,thread),gate*(.42+.40*front));
  vec2 p=abs(vec2((fract(st.x*6.)-.5)/6.,cut-.441))-vec2(.032,.022);
  float hole=length(max(p,0.))+min(max(p.x,p.y),0.)-.007;
  float aa=clamp(fwidth(hole)*.8,.001,.03);
  float frame=smoothstep(.011,.022,min(fract(st.x),1.-fract(st.x)))*(1.-smoothstep(.379,.394,cut));
  float lit=pow(max(0.,1.-abs(world.x)*.0018),3.);
  float wash=.56*lit*(.67+.33*clock.w)*front;
  vec3 film=mix(.13*c+.022+pearl*(.16*thread+.09*flash),outColor+wash*c,frame);
  film+=.68*pearl*(1.-smoothstep(.0,.008+aa,abs(hole)));
  outColor=mix(outColor,film,reel);
  alpha=mix(alpha,max(alpha,.95-.23*frame)*smoothstep(-aa,aa,hole),reel);
  alpha*=.72+.28*front;
  alpha*=smoothstep(65.,318.,d)*(1.-smoothstep(2150.,3680.,d));
  alpha*=1.-smoothstep(5.55,6.29,t);
  gl_FragColor=vec4(outColor,alpha);
 #else
  if(prop.y>.82)c=mix(c,pearl,.8);
  float comb=wave(st.y*111.+prop.z);
  float sparkle=.9*flash+.36*edge+.48*band;
  c=c*(.25+.47*gr+.16*comb+.43*prop.w)+sparkle*(.46*pearl+.43*c);
  c*=mix(.57,1.,smoothstep(130.,680.,d))*(1.-.74*smoothstep(1300.,3300.,d));
  gl_FragColor=vec4(c,1.);
 #endif
}
`
// The loose filaments of each letter line up independently from left to
// right. They never swap geometry, including when the camera passes them.
const assembleName=common+/* glsl */`
void main(){
 float id=float(gl_InstanceID),t=clock.x;
 float slot=floor(id/56.),row=mod(id,56.);
 float v=(row+uv.y)/56.;
 v+=.028*sin(uv.x*4.+v*5.)+.008*cos(uv.x*11.-v*9.);
 float u=(slot+uv.x)/3.;
 float r=fract(sin(id*18.093)*573.23),drift=.5+.5*cos(row*.49+slot);
 float leave=smoothstep(8.46,9.23,t-.024*r+.057*(1.-u));
 float hit=6.154+.7692*slot;
 float bind=hit-.363+.167*uv.x+.117*drift+.079*r;
 float loose=1.-smoothstep(bind-1.17,bind,t);
 float x=(u-.5)*1488.+(uv.x-.5)*12.,y=(v-.5)*554.;
 float bump=exp(-sq(8.*(t-hit)));
 y*=1.+.069*bump;
 float theta=(u*3.+v*.24)*2.2+t*1.46;
 vec3 p=vec3(x,y+.073*x+13.*sin(theta),27.*cos(theta*1.31)+22.*sin(v*5.-t));
 p.x+=loose*(1470.+713.*r);
 p.y+=loose*(393.*sin(row*.45+4.*t+slot)+320.*cos(theta+t));
 p.z+=loose*(622.*sin(theta+drift*2.)-313.*r)+bump*86.;
 p.z+=leave*(1190.+144.*r);
 p.y+=leave*(44.*cos(.42*row+.71*t)+x*.33);
 st=vec2(u,v);
 world=p;
 prop=vec4(loose,leave,r,slot);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}
`
const letter=common+/* glsl */`
uniform sampler2D ink;
void main(){
 float a=texture2D(ink,st).a;
 float edge=texture2D(ink,st+vec2(.001,.004)).a;
 if(a<.022)discard;
 float x=st.x+.058*st.y;
 float shine=exp(-18.*abs(x-((clock.x-5.76)*.405)));
 vec3 c=mix(vec3(1.,.37,.055),vec3(1.,.944,.67),smoothstep(.16,.75,st.y));
 c=mix(c,vec3(1.,.913,.72),.51-.38*prop.x+.095*clock.w);
 c+=shine*.47+.07*prop.z*prop.x-.36*(1.-edge);
 gl_FragColor=vec4(c,a*(1.-prop.x*.8));
}
`
const sky=fs+/* glsl */`
uniform vec4 clock;
void main(){
 float t=clock.x;
 vec2 p=(v-.5)*vec2(1.77778,1.);
 p=rot(p,.3*cos(t*1.41));
 vec2 a=p-vec2(.57*cos(1.13*t),-.08+.21*sin(1.82*t));
 vec2 q=p+vec2(.29,-.45);
 float l=.35*exp(-1.9*length(a))+.62*exp(-4.*length(q))+
  exp(-10.*length(a))*.35+.23*exp(-61.*abs(a.y)-2.*abs(a.x));
 float f=atan(a.y,a.x);
 l+=.22*pow(max(0.,cos(f*14.+t)*sin(f*17.-t)),3.)*exp(-length(a)*2.);
 vec3 hue=mix(vec3(.021,.23,.83),vec3(.92,.062,.014),clock.z);
 hue=mix(hue,vec3(.55,.066,.858),.72*exp(-18.*(clock.z-.43)*(clock.z-.43)));
 float late=smoothstep(5.,6.3,t);
 float fly=exp(-12.*(t-4.02)*(t-4.02));
 vec3 c=vec3(.012,.007,.035)+l*hue*(.75+.24*clock.w+.68*fly);
 c+=late*(vec3(.22,.018,.003)*exp(-length(q)*2.66));
 c+=vec3(.33,.26,.23)*exp(-19.*length(a));
 gl_FragColor=vec4(c,1.);
}`
const flurry=common+/* glsl */`
void main(){
 float id=float(gl_InstanceID),t=clock.x;
 vec3 r=fract(id*vec3(.618034,.37193,.954923));
 float angle=6.28*r.x+1.71*cos(id)+t*(.35+.3*r.z);
 float z=fract(r.z+t*.172);
 float radius=179.+1035.*r.y;
 vec3 p=vec3(radius*cos(angle),.67*radius*sin(angle)+83.*sin(3.*t+id),z*3500.-2180.);
 vec3 f=vec3(position.x*5.,position.y*(7.+22.*r.x*r.x),0.);
 f.xz=spin(t*(3.+5.*r.x)+id)*f.xz;
 f.xy=spin(angle+2.*sin(4.*t+id))*f.xy;
 float defocus=1.-smoothstep(117.,669.,distance(cameraPosition,p));
 f*=1.+defocus*1.6;
 st=uv;prop=vec4(defocus,z,r.y,id);world=p;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p+f,1.);
}
`
function init(){
 silk=strips(36,376,6,weave,sheen,null,2)
 voices=strips(5,520,12,'#define VOICE\n'+weave,'#define VOICE\n'+sheen,ribbonType('啦','393px sans'),4,{transparent:true,depthWrite:false})
 name=strips(168,48,1,assembleName,letter,ribbonType('五月天','438px sans'),5,{transparent:true,depthWrite:false,depthTest:false})
 foil=strips(1900,1,1,flurry,common+`
 void main(){
  vec3 hot=mix(vec3(.34,.82,1.),vec3(1.,.61,.18),clock.z);
  float flash=pow(wave(prop.w+clock.x*7.),4.);
  vec3 c=mix(hot,vec3(1.),flash)*(.33+flash);
  float edge=2.*max(abs(st.x-.5),abs(st.y-.5));
  float alpha=(1.-smoothstep(1.-.93*prop.x-.022,1.,edge))*(1.-prop.x*.61);
  gl_FragColor=vec4(c,.58*alpha*smoothstep(.0,.42,prop.y)*(1.-smoothstep(.81,.977,prop.y)));
 }`,null,6,{transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 backdrop=plane(shader(vs,sky,{clock:0},{depthWrite:false,depthTest:false}),-300)
}
export function ribbons(u,beat=0){
 if(!silk)init()
 const b=u/.7692,hot=s(u,1.96,6.12),turn=s(u,4.88,6.81)
 const sub=b-Math.floor(b),throb=exp(-4.2*sub)+s(sub,.88,1)*.76,end=s(u,8.34,9.23)
 const data={clock:[u,b,hot,throb*.63+beat*.44]}
 for(const mesh of [backdrop,silk,voices,name,foil])set(mesh.material,data)
 scene.add(backdrop,silk,foil)
 if(u<6.3)scene.add(voices)
 if(u>4.92)scene.add(name)
 const catchUp=sin(Math.PI*s(b,3.06,3.97))
 const arc=.45*sin(u*1.41+.5)*(1.-turn)+.34*catchUp
 cam.fov=48+4*sin(u*1.8)*(1.-turn)
 cam.position.set(456*sin(u*1.76)*(1.-turn)+122*turn*cos(u*1.55),
  (212*cos(u*2.08))*(1.-turn),1126.+166.*sin(1.08*u)+74.*turn-145.*end)
 cam.lookAt(0,0,0)
 cam.rotateZ(arc+.17*sin(u*.96)*(1.-turn)+.11*end)
 cam.updateProjectionMatrix()
 rt.glow=.52+.15*beat;rt.grit=.031;rt.ab=.0011+.0011*throb
 rt.shift=-.042*catchUp;rt.zoom=.067*exp(-6.*Math.max(0,u))+.012*throb+.12*end
 rt.flash=.23*exp(-7.*Math.max(0,u))+.031*throb+.51*end**5
 rt.light=[.42+.58*hot,.64,.99-.67*hot]
}
