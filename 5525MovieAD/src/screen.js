import {photography,runReel,aperture} from './reel'
import {throughView,T,rt,scene,screen,tex,cam,surface,shader,set,plane,vs,fs,PI,s,sin,cos} from './core'
let panels,cinema
function buildScreens(){
 const g=new T.InstancedBufferGeometry(),q=new T.PlaneGeometry(1,1,5,1)
 g.index=q.index;g.attributes=q.attributes;g.instanceCount=162
 // The three display digits contain exactly 49, 59 and 54 lit cells.
 const mask=[
 ['..###..','.####..','#####..','#####..','..###..','..###..','..###..','..###..','..###..','..###..','#######','#######'],
 ['.#####.','#######','##...##','##.....','######.','#######','##...##','##...##','##...##','##...##','#######','.#####.'],
 ['.#####.','#######','##...##','.....##','....###','...####','..####.','.####..','####...','###....','#######','#######']]
 const cells=[]
 mask.forEach((block,i)=>block.forEach((line,j)=>[...line].forEach((c,k)=>{
  if(c==='#')cells.push((i-1)*8.71+k-3,5.5-j,i)
 })))
 if(cells.length!==g.instanceCount*3)throw Error('银幕阵列的编号不完整')
 g.setAttribute('letter',new T.InstancedBufferAttribute(new Float32Array(cells),3))
 // Each panel carries one number in the series of 162 shows.
 const c=surface(2304,1536),ctx=c.getContext('2d')
 ctx.fillStyle='white';ctx.textAlign='center';ctx.font='111px num'
 for(let i=0;i<162;i++)ctx.fillText(('00'+(i+1)).slice(-3),192*(i%12)+96,109*Math.floor(i/12)+98,174)
 const label=new T.CanvasTexture(c);label.anisotropy=4
 const m=new T.Mesh(g,shader(`
 attribute vec3 letter;varying vec3 stage;varying vec2 v,seq;varying vec4 data;uniform vec4 info;uniform vec4 lead;
 void main(){
  float i=float(gl_InstanceID);
  float row=floor(i/18.),col=mod(i,18.);
  float t=info.x,join=info.y;
  float order=fract(i*.618033988);
  float start=smoothstep(0.,1.,clamp(lead.y*1.5-.24*order-.13*letter.z,0.,1.));
  float blend=smoothstep(0.,1.,clamp(join*1.56-order*.34-.21*(letter.y+5.5)/11.,0.,1.));
  float arc=sin(3.14159265*blend);
  float w=mix(.93,1.,smoothstep(.69,.95,blend));
  vec3 target=vec3(col-8.5,4.-row,0.)+position*w;
  target.x*=1.44;
  float a=letter.x*.248+t*.88;
  vec3 lane=vec3(7.2*sin(a),letter.y*1.56,7.4*cos(a)-.37*letter.x);
  vec3 signPos=vec3(letter.xy*vec2(.949,1.),0.);
  float fly=1.-start;
  float z=sin(a*1.35+letter.y*2.14+t)*6.3;
  vec3 p=mix(signPos,lane,fly);
  vec3 corner=position*vec3(.931,.968,1.);
  float angle=fly*(a+3.14159)+arc*(4.12+2.*order);
  float flip=arc*(.4+1.8*order);
  corner.xz=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*corner.xz;
  corner.xy=mat2(cos(flip),sin(flip),-sin(flip),cos(flip))*corner.xy;
  p+=(sin(3.14159*start))*vec3(2.*cos(i),2.*sin(i),z);
  vec3 loc=mix(p+corner,target,blend);
  float theta=order*6.2831853+2.*t;
  loc+=arc*vec3(cos(theta)*(9.+6.*order),sin(theta)*(7.+2.*order),12.*sin(i*1.7+t)+3.);
  stage=vec3(start,arc,letter.y);
  vec4 eye=modelViewMatrix*vec4(loc,1.);
  gl_Position=projectionMatrix*eye;
  v=uv;seq=vec2(col,8.-row);
  data=vec4(i,order,blend,-eye.z);
 }`,fs+photography+`
 varying vec3 stage;varying vec2 seq; varying vec4 data;uniform sampler2D numbering,show;
 uniform vec4 info,lead;
 void main(){
  float t=info.x,k=data.z;
  vec2 num=(vec2(mod(data.x,12.),13.-floor(data.x/12.))+vec2(.06+.88*v.x,.055+.877*v.y))*vec2(.08333333,.0709635)+vec2(0.,.0065);
  float n=texture2D(numbering,num).a;
  vec2 local=(v-.5)*vec2(1.44,1.);
  vec2 uv=(v+seq)/vec2(18.,9.);
  float d=min(.5-abs(v.x-.5),.5-abs(v.y-.5));
  float e=smoothstep(.55,.99,k);
  vec3 accent=mix(vec3(.058,.35,1.),vec3(1.,.12,.02),smoothstep(.38,.46,data.y));
  vec3 tile=accent*(.09+.81*exp(-d*33.)+.34*sin(data.x*.43+t*2.));
  tile+=vec3(.97,.88,.78)*n*.65;
  tile+=.19*vec3(.65,.76,.88)*exp(-abs(v.x-v.y+cos(t*2.+data.x))*9.);
  vec2 p=(uv-vec2(.5,.43))*vec2(2.88,1.);
  float a=atan(p.x,p.y),l=length(p);
  float f=pow(max(0.,cos(34.*a+7.*sin(a*6.+t))),21.);
  float rays=pow(max(0.,cos(a*11.-t*3.)),13.);
  float crowd=step(p.y,.05+.14*p.x*p.x)*pow(hash(floor(uv*vec2(738.,161.))),4.)*(.55+.45*cos(uv.x*35.+t*4.));
  vec3 light=(.2+1.18*vec3(.17,.46,1.))*(f*.41+rays*.81+.3)*exp(-3.7*l);
  light+=vec3(.021,.25,.98)*crowd+vec3(1.,.86,.51)*exp(-l*22.);
  light+=vec3(.52,.73,1.)*exp(-abs(p.y)*17.-abs(p.x)*2.3)*(.4+.56*info.z);
  float glint=pow(max(0.,cos((v.y+stage.z)*.31-4.*t)),14.);
  vec3 mark=mix(vec3(.99,.24,.057),vec3(1.,.94,.82),smoothstep(-5.,2.,stage.z+v.y));
  mark*=.73+.26*fract(data.x*.372)+.57*glint;
  mark=mix(mark,vec3(.059,.004,.014),n*.46);
  float front=stage.x*(1.-smoothstep(.0,.57,k));
  if(gate.x>138.76 && gate.x<141.22){
   float showPhoto=smoothstep(.004,.105,k+.061*data.y)*smoothstep(138.86,139.84,gate.x);
   vec2 face=vec2(gl_FrontFacing?v.x:1.-v.x,v.y);
   vec3 card=looseFrame(mod(data.x*5.+4.*floor(data.x/18.)+3.*floor(data.x/54.),14.),face);
   tile=mix(tile,card,showPhoto);
   mark=mix(mark,card,showPhoto);
   light=mix(light,card,showPhoto*(1.-smoothstep(140.69+.31*data.y,141.21,gate.x)));
  }
  if(gate.x>140.57 && e>.002 && info.w<1.){
   float strike=smoothstep(141.1,141.43,gate.x);
   vec3 photo=photograph(uv);
   light=mix(light,photo+.08*light*(1.-smoothstep(141.25,141.66,gate.x)),strike);
  }
  vec3 c=mix(mix(tile,mark,front),light,e);
  c*=.97-.49*smoothstep(19.,51.,data.w);
  float rim=exp(-d*26.);
  float pulse=pow(max(0.,cos(4.6*t+stage.z*.45)),8.);
  c+=stage.y*(.26+.89*rim+.28*pulse)*mix(vec3(.056,.41,1.),vec3(1.,.49,.147),data.y);
  c+=stage.y*n*.075;
  c*=mix(.24,1.,smoothstep(.0,.024,d)+e*(1.-smoothstep(.0,.024,d)));
  if(info.w>0.){
   vec2 uv2=(uv-.5)*vec2(1.62,1.)*lead.x+.5;
   vec3 into=texture2D(show,clamp(uv2,.002,.998)).rgb;
   c=mix(c,into,info.w);
  }
  gl_FragColor=vec4(c,1.);
 }`,{info:0,lead:0,numbering:label,show:null,album:tex.projection,source:null,lensCrop:0,gate:0,feed:0},{side:T.DoubleSide}))
 m.frustumCulled=false
 return m
}
// The camera exits the actual 3D screen array through the cinema proscenium.
export function project(t,sweep,joined,z,portal=0){
 panels??=buildScreens()
 // Crop vertically to fill the extra-wide screen until the camera passes its side borders.
 const reel=runReel(rt.t)
 set(panels.material,{...reel,...aperture(reel.gate,z,tex),info:[t,joined,rt.beat,portal],show:portal>0?throughView.texture:null,lead:[Math.max(1/1.62,.4059*z),s(t,-.28,2.02),0,0]})
 const full=s(joined,.63,1)
 const offset=1.-s(z,1.,2.1)
 cam.fov=57;const hf=Math.tan(cam.fov*PI/360)
 let distance=9./(.4059*z*hf*2.)
 const turn=s(t,-.8,2.22),fire=s(t,3.45,5.78),burst=sin(PI*fire)
 const bank=1.-s(t,.69,2.24)
 const yaw=1.31*(1-turn)+.128*cos(1.75*t)+.93*burst
 const radius=8.63+10.45*turn+5.62*burst
 const launch=s(t,4.82,6.08)
 cam.position.set(sin(yaw)*radius*(1-launch),(5.4*bank+9.83*burst)*(1-launch),cos(yaw)*radius*(1-launch)+distance*launch)
 cam.lookAt(0,.21*bank-.38*(1-launch),0)
 cam.rotateZ((-.64*bank+.055*sin(1.94*t)+1.81*burst)*(1-launch))

 cam.updateProjectionMatrix()
 panels.position.set(0,full*offset*.1419*9/.4059,0)
 scene.add(panels)
 if(full>.95){
  cinema??=plane(shader(vs,fs+`
   uniform sampler2D hall;uniform vec3 scale,spill;
   void main(){
    vec2 center=vec2(.5,.64187);
    vec2 p=(v-.5)/scale.x+mix(vec2(.5),center,smoothstep(1.,2.1,scale.x));
    vec2 screen=(p-center)/vec2(.65425,.4058);
    float border=max(abs(screen.x),abs(screen.y))-.5;
    vec3 c=texture2D(hall,p).rgb;
    c*=.74+scale.y*.42;
    c+=vec3(.05,.25,.74)*exp(-abs(border)*25.)*.36;
    c+=vec3(.086,.32,.74)*max(0.,.35-border)*scale.y*.43;
    // Light reflected at the edge of the screen and in the aisles.
    float bounce=exp(-max(0.,border)*6.)+.24*exp(-max(0.,border)*1.3);
    c+=spill*bounce*(.079+dot(c,vec3(.21,.48,.19))*.65);
    // Projector wash arriving at the seats, in the same coordinates as the lights.
    float sweep=scale.z;
    if(sweep>-.55 && sweep<1.9){
     vec2 ray=(p-vec2(.5,.611))*vec2(1.7778,1.);
     float angle=abs(atan(ray.x,-ray.y));
     float fall=1.-smoothstep(.93,1.31,angle);
     float row=(-ray.y-.282)/.341;
     float age=sweep-.65*row-.9*abs(ray.x/1.855);
     float blade=.44+.17*cos(angle*43.)+.18*cos(angle*77.+sweep*4.);
     float scatter=exp(-abs(age)*3.)*.63+.59*exp(-abs(age)*14.);
     vec3 beam=vec3(.125,.47,1.)*fall*blade*scatter;
     c+=beam;
    }
    gl_FragColor=vec4(c,smoothstep(-.008,.002,border));
   }`,{hall:tex.theatre,scale:0,spill:0},{transparent:true,depthWrite:false,depthTest:false}),-65)
  const warm=reel.feed[3],exposure=.82+.29*rt.beat+.56*reel.gate[3]
  const spill=[(.19+.84*warm)*exposure,(.49-.16*warm)*exposure,(1.-.92*warm)*exposure]
  set(cinema.material,{scale:[z,rt.beat,sweep],spill});screen.add(cinema)
 }
 const wide=s(rt.t,141.12,141.55)*(1.-s(rt.t,143.89,144.47))
 rt.glow=.52-.29*wide;rt.grit*=1.-.72*wide;rt.ab*=1.-.78*wide
}

