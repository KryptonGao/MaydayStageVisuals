import {T,rt,screen,set,shader,PI,s,abs,exp,sin,norm,out,windowed} from './core'
import {project} from './screen'
import {words,headline} from './type'
import {tunnel} from './stadium'
import {trace} from './stunts'
import {shade} from './look'

const soft=[.5,.78,1]
let lamps
// Give each seat a strand of light. Ordered samples keep adjacent seats
// together when the rows rise, spell the chorus and stream back into film.
function buildLights(){
 const geo=new T.InstancedBufferGeometry(),quad=new T.PlaneGeometry(2,2)
 geo.index=quad.index;geo.attributes=quad.attributes;geo.instanceCount=19200
 geo.setAttribute('glyph',trace('一起唱',geo.instanceCount,246,.1,'x',true))
 const mesh=new T.Mesh(geo,shader(`
 attribute vec3 glyph;
 uniform vec4 cue;
 varying vec3 rgb;
 varying vec2 v;
 void main(){
  float i=float(gl_InstanceID),t=cue.x,z=cue.y,beat=cue.z;
  vec3 random=fract(vec3(i)*vec3(.618034,.32314,.71823));
  float row=floor(mod(i,160.)/8.)/19.;
  float col=(floor(i/160.)+random.y)/120.-.5;
  float depth=pow(row,1.48);
  float delay=depth*.65+abs(col)*.9;
  float front=cue.w-delay;
  float glow=smoothstep(0.,.16,front)*(.47+.53*random.x+.95*exp(-abs(front-.12)*8.));
  vec2 seat=vec2(1670.*col,-154.-depth*307.+(14.+18.*depth)*(random.z-.5)+.02*glyph.y);
  float rise=smoothstep(149.44,150.73,t-col*.94-.54*depth-.19*random.x);
  float arc=sin(rise*3.14159);
  float gather=smoothstep(152.67,153.98,t);
  float launch=smoothstep(153.42,155.54,t-.39*abs(glyph.x/370.)-.23*random.y);
  vec2 origin=vec2(0.,128.*(1.-smoothstep(1.,2.1,z)));
  vec3 target=vec3(glyph.xy*mix(1.,1.38,gather)+vec2(0.,-78.+186.*gather),glyph.z*51.);
  vec3 p=mix(vec3(seat*z,0.),target,rise);
  p+=arc*vec3(76.*sin(10.*col+6.*rise)+99.*glyph.z,80.+58.*cos(col*11.+t)+52.*random.x,385.*random.z);
  float curl=sin(3.14159*launch);
  float lane=floor(random.z*5.);
  float a=launch*5.1+lane*1.256637+col*.93;
  vec2 ring=vec2(cos(a),sin(a))*(1.+.19*random.x);
  p.z+=53.*exp(-abs(t-152.06)*5.2)*rise;
  p=mix(p,vec3(origin*z,0.),launch)+curl*vec3(ring*vec2(568.,283.),284.*ring.y);
  float width=(4.81+2.5*random.x)*(.89+.16*beat+.22*curl);
  vec2 d=position.xy;
  d.y*=1.+arc+.8*(1.-rise)*depth;
  d+=curl*vec2(-ring.y,ring.x)*dot(d,vec2(-ring.y,ring.x))*4.;
  p.xy+=width*d;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  vec3 blue=vec3(.088,.46,1.);
  vec3 gold=mix(vec3(1.,.32,.022),vec3(1.,.71,.25),random.x);
  rgb=mix(mix(blue,gold,step(.82,random.y)),gold,rise);
  rgb=mix(rgb,blue,smoothstep(.02,.71,launch));
  rgb*=glow*(1.-smoothstep(.53,.96,launch))*(.27+.15*rise+.12*beat)*(1.-.48*arc+.53*gather-.84*curl);
  v=position.xy;
 }`,`
 varying vec3 rgb;
 varying vec2 v;
 void main(){
  float r=dot(v,v);
  gl_FragColor=vec4(rgb*(2.*exp(-r*22.)+.13*exp(-r*4.)),1.);
 }`,{cue:0},{transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending}))
 mesh.frustumCulled=false;mesh.renderOrder=6
 return mesh
}

export function cinema(t,b){
 const k=s(t,142.12,144.91),pull=s(t,145.47,147.87),rush=s(t,154.16,157.03)**2
 const z=1.016+2.68*(1-pull)+.06*s(t,149.22,154)+2.69*rush
 const sweep=t-147.47
 project(t-138.61,sweep,k,z,s(t,154.71,156.48))
 rt.light=soft
 if(t<145.55){
  const f=s(t,142.08,144.75)
  words('场演唱会',54,0,-376+21*s(t,140.52,141.68),{a:windowed(t,140.53,142.54,.44),track:.24,z:-58})
  tunnel(t*51,2.+7.*f,.37,soft)
  rt.zoom=-.057*sin(f*PI)
  rt.spin=.051*sin(f*PI)
  rt.flash=.16*exp(-abs(t-141.68)/(t<141.68?.045:.28))+.24*exp(-abs(t-144.76)/(t<144.76?.062:.29))
 }
 const reveal=windowed(t,144.71,147.87,.55)
 if(reveal>0){
  const focus=norm(t,144.71,147.87)
  const lift=s(t,146.25,147.72)
  const y=128*z*(1-s(z,1,2.1))-232*(1-lift),type={z:-510+560*out(focus*1.6)-203*pull,a:reveal,track:.113,ry:.28-.42*focus}
  // Move only the soft shadow, at the projected height of the title.
  shade(.69*reveal,.5+y*1200/((1200-type.z)*900),2.74)
  words('汇入一块银幕',100,0,y-5,{...type,rgb:[.016,.011,.023]})
  words('汇入一块银幕',100,0,y,{...type,metal:.31,glint:focus*2.-.48,hot:.28})
 }
 if(t>147.36&&t<156.2){
  lamps??=buildLights()
  set(lamps.material,{cue:[t,z,b,sweep]})
  screen.add(lamps)
  const lead=norm(t,148.03,149.36),a=windowed(t,148.03,153.23,.53)
  if(t>148.13)shade(.37*windowed(t,148.13,154.94,.64))
  // Keep the rising gold seats legible as the bright prints move behind
  // them, then open the projector back up during the spiral.
  const gather=s(t,152.67,153.98)
  shade(.55*windowed(t,150.4,154.72,.74),.5+(-78+186*gather)/900,1.65-.3*gather,.5,1.1-.28*gather)
  if(a>0)headline('整座电影院',108,96*(1-out(lead)),145+38*s(t,151.51,153.23),lead,{a,z:-442+494*out(lead),spacing:1.11,angle:.039})
 }
 if(t>154){
  rt.zoom=.08*rush
  rt.flash=.23*exp(-abs(157.03-t)/.052)
 }
}
