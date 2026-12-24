import {s,sin,PI,exp,clip} from './core'

// Final mix time, including the shorter vocal break. Frame IDs address the
// atlas in .work/projection.cjs. The film lanes advance independently.
const cuts=[
 [140.97,13],[141.35,13],[142.14,12],[142.78,0],[143.30,8],
 [143.94,10],[144.45,6],[144.84,7],[145.80,2],[146.37,11],
 [146.76,3],[147.52,10],[148.10,5],[148.64,8],[149.62,5],
 [150.59,12],[151,1],[151.76,13],[152.51,13],[152.90,13]
]
export function runReel(t){
 let i=0
 while(i+1<cuts.length&&cuts[i+1][0]<=t)i++
 const [at,pic]=cuts[i],dt=t-at,next=cuts[i+1]?.[0]??153.63
 const age=clip(dt/(next-at))
 // The film brakes before the snare. Its slow creep continues during exposure.
 const feed=(a,b)=>s(t,a-.175,a+.014)+s(t,b-.176,b+.012)
 const h=feed(144.84,145.80)+s(t,146.19,146.39)+.17*(t-144.84)
 const v=feed(147.52,148.10)+s(t,148.43,148.65)+.18*(t-146.76)
 const arc=(a,b)=>sin(PI*feed(a,b))**2
 const speed=arc(144.84,145.80)+arc(146.37,147.52)+arc(148.10,148.64)
 const pulse=t>=140.97?exp(-Math.max(0,dt)/.084):0
 const warmth=s(t,142.05,142.25)-s(t,143.77,144.13)+.65*(s(t,144.36,144.65)-s(t,146.58,146.9))
   +.67*(s(t,147.43,147.76)-s(t,149.36,149.75))+s(t,150.51,150.71)-s(t,151.64,151.96)
 return {gate:[t,pic,age,pulse],feed:[h,v,speed,warmth]}
}

// One original photograph for a single exposure. The positions are the
// vertical optical centres, measured from the bottom edge of the source.
const plates={
 0:['1771-02',.547,1.034,1.003], 1:['1771-10',.535,1.022,1.051],
 5:['1863-09',.51,1.016,1.076], 8:['2239-02',.494,1.004,1.042],
 10:['2326-03',.399,1.035,1.005],12:['2458-16',.491,1.003,1.037],
 13:['2465-03',.537,1.023,1.002]
}

export function aperture([t,id,progress],z,textures){
 const [key,y,begin,end]=plates[id]??plates[13]
 const source=textures[key]
 const aspect=source.image.width/source.image.height
 // The moving screen can extend well outside the frame. Fit only what
 // the lens actually sees, then progressively reveal the theatre sides.
 const height=.4059*z
 const x=Math.max(1,1.62*height),h=Math.max(1,height)
 const ratio=2.88*h/x
 let u=progress
 if(t<142.14)u=s(t,141.32,142.14)
 if(t>=151.76)u=s(t,151.76,152.97)
 const zoom=begin+(end-begin)*u
 const width=Math.min(1,ratio/aspect)/zoom
 const crop=Math.min(1,aspect/ratio)/zoom
 const aim=clip(y,.5*crop,1-.5*crop)
 return {source,lensCrop:[x*width,h*crop,.5,aim]}
}

export const photography=/* glsl */`
uniform sampler2D album,source;
uniform vec4 lensCrop;
uniform vec4 gate,feed;
// Recover the still's aspect ratio before cropping it to the aperture.
// Aim the crop at the action on the field rather than the venue roof.
vec3 printAt(float n,vec2 p,float ratio,float zoom){
 n=mod(n,14.);
 float shape=n==3.?.8444:(n==5.?1.784:1.5);
 float sy=n==8.?.416:(n==11.?.427:(n==13.?.461:(n==7.?.517:(n==10.?.384:.494))));
 vec2 scale=min(vec2(1.),vec2(ratio/shape,shape/ratio))/zoom;
 vec2 aim=vec2(.5,clamp(sy,scale.y*.5,1.-scale.y*.5));
 vec2 st=clamp(aim+scale*(p-.5),.006,.994);
 vec2 cell=vec2(mod(n,4.),3.-floor(n/4.));
 vec3 c=texture2D(album,(cell+st)*.25).rgb;
 float gain=n==3.||n==8.||n==9.?1.48:(n==2.||n==7.||n==11.?1.29:1.06);
 return max(vec3(.0),c*gain);
}
vec3 silver(vec3 c){
 float y=dot(c,vec3(.29,.58,.13));
 return vec3(.009,.021,.04)+vec3(1.,.97,.89)*pow(max(.0,y),.84);
}
float slit(vec2 d,float a){
 return 1.-smoothstep(-a,a,max(d.x,d.y));
}
vec3 looseFrame(float slot,vec2 uv){
 vec2 p=abs(uv-.5);
 vec3 c=printAt(slot,uv,1.44,1.04);
 float matte=slit(p-vec2(.468,.451),.009);
 c=mix(c,silver(c),step(.74,fract(slot*.162))*.91);
 return mix(vec3(.53,.435,.297),c,matte)*(1.33+.35*gate.w);
}

// The perforations and the frame lines use the film coordinate before
// wrapping into a cell. The two edges therefore accelerate with the image.
vec3 scopeReel(vec2 uv){
 float t=gate.x;
 vec2 p=(uv-.5)*vec2(2.88,1.);
 p=rot(p,.035-.062*sin(2.3*(t-144.5)));
 p.y+=.042*p.x*p.x-.022;
 p*=1.+.051*p.x;
 float x=p.x/1.34+feed.x+.5;
 vec2 frame=vec2(fract(x),p.y+.5);
 float id=floor(x);
 float slot=mod(6.+id*5.,14.);
 float aa=clamp(fwidth(p.y),.001,.012);
 vec2 edge=abs(frame-.5);
 float matte=slit(edge-vec2(.486,.377),aa);
 vec3 photo=printAt(slot,(frame-.5)*vec2(1.027,1.321)+.5,1.73,1.042);
 float side=smoothstep(.19,1.,abs(p.x));
 vec3 tone=mix(photo,silver(photo),side*.96);
 float hot=exp(-16.*abs(p.x-.46));
 vec3 base=vec3(.057,.027,.017)+hot*vec3(.13,.032,.003);
 vec2 hole=abs(vec2((fract(x*8.)-.5)*.1675,edge.y-.443));
 vec2 rect=hole-vec2(.035,.022);
 float contour=length(max(rect,vec2(0.)))+min(0.,max(rect.x,rect.y))-.0075;
 float tooth=1.-smoothstep(-aa,aa,contour);
 vec3 sprocket=vec3(.91,.73,.48)*(.54+.51*abs(cos(1.92*p.x+.58*t)));
 base+=tooth*sprocket;
 base+=vec3(.85,.285,.045)*(.61*exp(-437.*abs(edge.y-.397))+.75*exp(-542.*abs(edge.y-.485)));
 float splice=step(.958,fract(x*16.))*step(.386,edge.y)*(1.-step(.417,edge.y));
 base+=vec3(.96,.365,.037)*splice*.8;
 return mix(base,tone,matte)*(1.-smoothstep(.492,.501,edge.y));
}

// Three independent vertical strips turn into a receding contact print.
// The strips retain their neighbours on each counter-running advance.
vec3 proof(vec2 uv){
 float t=gate.x;
 float pull=smoothstep(148.41,149.44,t);
 vec2 p=rot((uv-.5)*vec2(2.88,1.),-.021+.107*pull);
 p*=1.+1.14*pull;
 vec2 grid=vec2(p.x/.982,p.y/1.093);
 float lane=floor(grid.x+.5);
 float direction=mod(lane,2.)==0.?-1.:1.;
 grid.y+=direction*feed.y+.113*lane+.14*pull;
 vec2 f=fract(grid+.5);
 vec2 edge=abs(f-.5);
 float row=floor(grid.y+.5);
 float idx=mod(3.+5.*lane+row*3.,14.);
 float pad=.012+.004*pull;
 float aa=clamp(fwidth(p.y),.001,.014);
 float matte=slit(edge-vec2(.5-pad,.487),aa);
 float paper=slit(edge-vec2(.497,.498),aa);
 vec3 c=printAt(idx,f,.898,1.04);
 float gray=1.-smoothstep(.0,.5,abs(lane));
 float red=step(.63,fract(.33*lane+.48*row+.04));
 vec3 warm=mix(c,silver(c)*vec3(1.13,.95,.84),.28);
 vec3 col=mix(warm,silver(c),.94*gray);
 col=mix(col,vec3(.85,.112,.038)*silver(c)+c*.44,red*.75*pull);
 vec3 mount=mix(vec3(.93,.754,.518),vec3(.59,.75,.93),gray);
 return mix(mount*.82,col,matte)*paper;
}

vec3 photograph(vec2 uv){
 float t=gate.x;
 float frame=floor(24.*t);
 vec2 jitter=vec2(hash(vec2(frame,93.)),hash(vec2(91.,frame)))-.5;
 vec2 st=uv+jitter*vec2(.0016,.0043);
 bool printMode=t>=144.45&&t<149.62;
 vec3 c;
 if(!printMode){
  // The full-size photograph bypasses the miniature-print grid, film weave
  // and the travelling shutter. No intermediate resize or crop.
  vec2 p=(uv-.5)*lensCrop.xy+lensCrop.zw;
  c=texture2D(source,p).rgb;
  if(gate.y==8.)c*=1.12;
  if(gate.y==13.)c*=vec3(.88,.94,1.);
 }else{
  bool horizontal=t<146.76;
  c=horizontal?scopeReel(st):proof(st);
  // Integrate the film travel without blurring the seats or typography.
  if(feed.z>.001){
   vec2 off=(horizontal?vec2(.023,.0):vec2(0.,.064))*feed.z;
   for(int i=1;i<=2;i++){
    vec2 d=off*float(i);
    c+=horizontal?scopeReel(st+d)+scopeReel(st-d):proof(st+d)+proof(st-d);
   }
   c*=.2;
  }
 }
 float leak=exp(-6.*abs(t-144.45))+exp(-8.*abs(t-146.76))+exp(-6.*abs(t-149.62));
 vec2 q=(uv-.5)*vec2(2.88,1.);
 float heat=exp(-3.3*abs(q.x+1.12-1.8*leak-.22*q.y));
 float halo=exp(-dot(q,q)*.98);
 float film=hash(floor(uv*vec2(1520.,528.))+frame)-.5;
 c*=(printMode?.96+.075*hash(vec2(77.,frame)):1.)+.081*gate.w;
 c*=1.-.22*dot(uv-.5,uv-.5);
 c+=vec3(1.,.28,.045)*heat*leak*.96;
 if(printMode)c+=vec3(.016,.024,.061)+film*.049+vec3(.051,.103,.16)*halo;
 else c+=vec3(.003,.006,.012);
 // A soft optical mask protects only the moving title on a bright print.
 float caption=smoothstep(144.61,145.4,t)*(1.-smoothstep(149.27,149.86,t));

 float under=1.-smoothstep(.047,.288,abs(uv.y-.554-.039*q.x));
 float shadeX=1.-smoothstep(.53,1.05,abs(q.x));
 c*=1.-.61*caption*under*shadeX;
 // Protect the last lines of gold lights from the white stadium rim,
 // then let the fireworks shine through the middle of the spiral.
 float choir=smoothstep(149.33,149.67,t)*(1.-smoothstep(150.3,150.93,t));
 c*=1.-.58*choir*(1.-smoothstep(.16,.83,uv.y));
 c*=1.-.36*smoothstep(150.41,150.81,t)*(1.-smoothstep(151.07,151.54,t));
 // The projector closes briefly between the first four exposures.
 float change=exp(-39.*abs(t-142.14))+exp(-41.*abs(t-142.78))+exp(-40.*abs(t-143.30))+exp(-40.*abs(t-143.94));
 c*=1.-.33*change;
 return c;
}
`
