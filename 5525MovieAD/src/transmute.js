import {T,rt,screen,scene,sin,cos,PI,clip,norm,s,exp,pow,shader,set,seed} from './core'
import {trace,futureCamera} from './stunts'
import {lampModel,driverLamps,ampStart,ampRate} from './amps'
import {beatAt} from './attacks'

const launchHits=[0,1,2].map(i=>beatAt(ampStart+i/ampRate))
const emberEnd=ampStart+2/ampRate+.81
// The last counter stop is also the birth plane of the hot metal.
export const rackStop={height:399,gap:.132,y:45,z:44,yaw:.139,roll:.06}

// A single moving population. Change from hot metal to concert lamps in
// mid-air, sort into a headcount, then coil onto the loudspeaker surround.
let cast
function build(){
 const g=new T.InstancedBufferGeometry(),quad=new T.PlaneGeometry(2,2),n=37200,rand=seed(1139)
 g.index=quad.index;g.attributes=quad.attributes;g.instanceCount=n
 g.setAttribute('rack',trace('162',n,rackStop.height,rackStop.gap,'x'))
 g.setAttribute('people',trace('7,490,000',n,241,.055,'x'))
 g.setAttribute('rnd',new T.InstancedBufferAttribute(Float32Array.from({length:n*4},rand),4))
 const obj=new T.Mesh(g,shader(driverLamps+`
   attribute vec3 rack,people;attribute vec4 rnd;
   uniform mat4 speaker,driver;uniform bool mounted;
   uniform vec4 movement,time;uniform vec3 peaks;
   varying vec3 rgb;varying vec2 v;varying float glare;
   mat2 R(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
   float charge(float age){
    return .027+.102*smoothstep(-.036,.004,age);
   }
   // The same grains eject in driver space. Each leaves once: a broad
   // first strike at the collar, its aftershock, then the outer blue rim.
   void eject(float rot,float wide){
    float rate=${ampRate};
    float phase=movement.z;
    float wave=step(.57,rnd.x)+step(.721,rnd.x);
    float age=(phase-wave)/rate;
    float peak=peaks[int(wave)];
    float angle=rot-.52*max(age,0.);
    vec3 p=lampPoint(angle,wide,rnd.y-.5,min(phase,wave),age<0.?time.w:peak);
    float gap=lampGap(angle);
    float life=.39+.405*rnd.w;
    if(age>life||gap<.001){gl_Position=vec4(3.,3.,0.,1.);return;}
    vec2 radial=vec2(cos(angle),sin(angle));
    vec2 tangent=vec2(-radial.y,radial.x);
    // Broad range of launch angles, with hotter jets at the twelve vents.
    float jet=pow(.5+.5*cos(12.*angle),4.);
    float grain=fract(dot(rnd,vec4(7.319,19.751,17.21,14.58)));
    float speed=(.18+3.3*rnd.z*rnd.z+1.14*rnd.w)*(.68+.65*jet+.15*cos(5.*angle));
    float hot=pow(rnd.w,12.);
    speed*=1.+.78*hot;
    float spray=.09+2.1*rnd.y*rnd.y+.12*speed;
    // The collar recoils under the slower grains. At the outer lip,
    // sparks fan out over both sides of the casting as the lens pulls back.
    float slip=pow(1.-rnd.y,1.52)*(1.-wide);
    speed*=mix(1.,1.46*grain-.78,wide);
    vec3 impulse=vec3(radial*speed+tangent*((grain-.5)*1.56+.24*sin(12.*angle)),spray);
    impulse*=1.-.13*wave;
    // Integrate drag analytically. Once airborne the particles do not
    // inherit the recoil or the rotation of the next pulse.
    float dt=max(0.,age);
    float friction=2.65+2.2*rnd.y;
    float fade=exp(-friction*dt);
    vec3 gravity=vec3(0.,-1.67,0.);
    p+=impulse*(1.-fade)/friction+.5*gravity*dt*dt;
    vec3 velocity=impulse*fade+gravity*dt;
    float recoil=exp(-14.*dt);
    p.z-=.24*slip*(1.-recoil);
    velocity.z-=.24*14.*slip*recoil;
    mat4 vp=projectionMatrix*viewMatrix*driver;
    vec4 q=vp*vec4(p,1.);
    if(q.w<.12){gl_Position=vec4(3.,3.,0.,1.);return;}
    // Project the velocity as well as the centre. The shutter streaks
    // foreshorten correctly when the speaker turns towards the lens.
    vec4 dq=vp*vec4(velocity,0.);
    vec2 size=vec2(800.,450.);
    vec2 motion=(dq.xy-q.xy*(dq.w/q.w))*size/q.w;
    vec2 axis=normalize(motion+vec2(.0001));
    float flight=smoothstep(0.,.023,dt);
    float radius=mix(.84+.79*rnd.y,(1.08+rnd.y+hot*2.16)*clamp((3.24+2.1*wide)/q.w,.58,2.6),flight);
    float tail=min(27.,length(motion)*(.0017+.0038*grain+.004*hot))*flight;
    vec2 offset=axis*position.x*(radius+tail)+vec2(-axis.y,axis.x)*position.y*radius;
    q.xy+=offset*q.w/size;
    q.z-=q.w*.00001;
    gl_Position=q;
    v=position.xy;
    float fire=exp(-dt*5.2);
    vec3 flame=mix(vec3(1.,.071,.008),vec3(1.,.54,.11),.73*rnd.y+.26*fire);
    vec3 rim=mix(vec3(.06,.25,1.),vec3(.24,.91,1.),rnd.z);
    rgb=mix(flame,rim,wide)+hot*fire*vec3(.37,.41,.65);
    float power=(.19+.33*rnd.z+.47*hot)*(.54+.69*fire);
    power*=mix(1.,1.34,wide)*sqrt(radius/(radius+tail*.48));
    glare=gap*mix(charge(age),power,smoothstep(0.,.038,dt));
    glare*=smoothstep(.14,.83,q.w)*(1.-smoothstep(.085,life,dt));
   }
   void main(){
    float t=time.x,k=movement.x,f=movement.y,order=float(gl_InstanceID)/37200.;
    float rot=6.283185*order*5.+t*.52;
    float wide=step(.78,rnd.x);
    if(mounted&&movement.z>=0.){eject(rot,wide);return;}
    float angle=rnd.x*6.283185307;
    float turn=smoothstep(.0,1.,clamp(1.42*k-.27*rnd.w-.14*order,0.,1.));
    float arc=sin(turn*3.14159265);
    // Match the type's Y rotation before its Z roll. Keep the grains on
    // the face until they leave it, then give the flying pieces depth.
    vec3 first=vec3(rack.xy,3.5+46.*rack.z*arc);
    first.xz=R(-${rackStop.yaw})*first.xz;
    first.xy=R(${rackStop.roll})*first.xy+vec2(0.,${rackStop.y.toFixed(1)});
    first.z+=${rackStop.z.toFixed(1)};
    vec3 second=vec3(people.xy,49.*people.z);
    float yaw=.46*(1.-time.y)-.107*time.y;
    second.xz=R(yaw)*second.xz;
    second.xy=R(.245-.286*time.y)*second.xy;
    second.xy+=vec2(34.*sin(t*2.8),18.);
    second.z+=-357.+399.*time.y;
    vec3 p=mix(first,second,turn);
    // A travelling fracture, followed by a half-beat midair suspension.
    float m=order*16.+k*7.7;
    vec3 torrent=vec3(453.*cos(m),573.*sin(m),652.*cos(m+2.2));
    torrent+=vec3(308.*sin(angle),309.*cos(angle),845.*(rnd.y-.51));
    p+=torrent*arc;
    p.xy=R(-1.81*arc*arc)*p.xy;
    p.yz=R(arc*.51)*p.yz;
    float kick=sin(3.14159265*time.z);
    p.z-=1190.*time.z; p.xz=R(.36*kick)*p.xz;
    p.xy=R(-.64*time.z)*p.xy;
    float atrium=smoothstep(.0,1.,clamp(f*1.36-.31*rnd.z,0.,1.));
    float bend=sin(3.14159265*atrium);
    vec4 cone=driver*vec4(lampPoint(rot,wide,rnd.y-.5,0.,time.w),1.);
    vec4 projected=mounted?projectionMatrix*viewMatrix*cone:speaker*cone;
    vec2 ring=clamp(projected.xy/max(.31,projected.w),-3.,3.)*vec2(800.,450.);
    float z=1200.-p.z;
    vec2 center=p.xy*1200./max(55.,z);
    center=mix(center,ring,atrium)+bend*(.65+rnd.x)*vec2(388.*cos(rot+.7),275.*sin(rot+.7));
    float c=cos(angle+t*5.);
    float flash=pow(max(0.,cos(.0053*people.x+4.*t)),9.);
    float w=(1.67+rnd.y*1.58)*clamp(1200./max(1.,z),.45,3.);
    vec2 sz=vec2(w,w*(1.+arc*1.37+2.6*bend));
    float hot=step(.985,rnd.x);
    vec2 unit=R(1.12*c+3.*atrium)*position.xy*sz*(1.+hot*2.14);
    // When the flecks seat in the channel, let the dome and retainer
    // occlude the far side instead of drawing a second ring over the cap.
    float seated=smoothstep(.945,.999,atrium);
    float depth=mounted?seated*(projected.z/max(.01,projected.w)-.00001):0.;
    gl_Position=vec4((center+unit)/vec2(800.,450.),depth,1.);
    v=position.xy;
    vec3 warm=vec3(1.,.16,.019),cool=vec3(.11,.53,1.);
    rgb=mix(warm,cool,smoothstep(.16,.76,turn));
    rgb=mix(rgb,vec3(1.,.89,.62),pow(rnd.w,5.));
    rgb=mix(rgb,mix(vec3(1.,.185,.032),cool,wide),atrium);
    rgb+=vec3(.51,.74,.93)*flash*turn*(1.-atrium);
    glare=(.63+.45*c+.36*rnd.w+time.w*.29)*movement.w;
    glare*=mix(1.,lampGap(rot)*.23,seated);
    glare*=smoothstep(35.,287.,z)*(1.-time.z*.44)*(1.-.43*bend);
    if(mounted){
     glare=mix(glare,lampGap(rot)*charge(movement.z/${ampRate}),smoothstep(-.98,-.33,movement.z));
    }
   }`,`
    varying vec3 rgb;varying vec2 v;varying float glare;
    void main(){
     float r=dot(v,v);
     vec3 c=rgb*(1.5*exp(-5.*r)+.36*exp(-1.5*r))+vec3(.83)*exp(-21.*r);
     gl_FragColor=vec4(c*glare,1.);
    }`,{movement:0,time:0,peaks:launchHits,speaker:futureCamera,driver:lampModel,mounted:false},{transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending}))
 obj.frustumCulled=false;obj.renderOrder=24
 return obj
}
// Hand the particles to the speaker depth buffer when the incoming view fills the frame.
export const seatAt=88.82
export function melt(t,b,mounted=false,preview=false){
 if(t<=81.66||t>=emberEnd)return
 // Arrest the spin as the backing track drops out. Hold the flecks in
 // space for a fraction of a beat, with just a trace of parallax.
 const k=.43*s(t,81.97,83.29)+.001*s(t,83.22,83.56)+.06*s(t,83.46,83.95)+.509*s(t,83.75,85.47)
 const f=s(t,87.52,89.56),pull=s(t,87.19,88.39)
 if(!mounted){
  rt.glow+=(.93-rt.glow)*s(t,81.66,81.92)
  if(t<seatAt){
   const brake=s(t,83.06,83.31)*(1.-s(t,83.46,83.71))
   rt.zoom=-.066*sin(pull*PI)
   rt.spin=.041*sin(k*PI)*(1.-.94*brake)+.09*sin(pull*PI)
  }
 }
 // Both cameras must hand over identical lens settings. Only one of
 // them draws the particle field, even during a background crossfade.
 if(preview||(t>=seatAt)!==mounted)return
 cast??=build()
 cast.material.depthTest=mounted
 set(cast.material,{mounted,movement:[k,f,(t-ampStart)*ampRate,s(t,81.66,82.21)],time:[t-81.21,s(t,84.36,86.82),pull,b]})
 if(mounted){scene.add(cast);return}
 screen.add(cast)
}

let scaffold
export function skeleton(t,f){
 if(f<=0)return
 if(!scaffold){
  const grp=new T.Group()
  for(let i=0;i<11;i++){
   const rim=new T.Mesh(new T.TorusGeometry(3.27+.102*i,.014+(i%3)*.006,6,160),shader(`
    varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
   `,`varying vec2 v;uniform vec3 state;
    void main(){
      float d=v.x*6.283+state.x*(.48+.22*state.z);
      float n=pow(max(0.,cos(d*2.)),8.);
      float k=.14+pow(max(0.,cos(d*77.)),4.)*.47+n*.87;
      vec3 col=mix(vec3(1.,.074,.014),vec3(1.,.79,.48),n);
      gl_FragColor=vec4(col*k*state.y,1.);
    }`,{state:0},{transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending}))
   grp.add(rim)
  }
  scaffold=grp
 }
 scaffold.children.forEach((rim,i)=>{
  rim.rotation.set(t*.64+i*.41,t+1.7*i,t*.36-.77*i)
  set(rim.material,{state:[t,f,i]})
 })
 scaffold.position.set(2.69,0,-.3)
 scaffold.scale.setScalar(.55+.34*f+.03*rt.beat)
 scene.add(scaffold)
}
