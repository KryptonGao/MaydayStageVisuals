import {T,scene,cam,rt,s,lerp,clip,seed,PI,sin,cos,pow,exp} from './core'

// Geometry is expressed in driver radii. The last two channels are suspension travel
// and an assembly ID for the retractable petals and the floating trim.
export const ampStart=89.87,ampRate=138/60
const tau=PI*2
const V=T.Vector3
// The emitter mesh and the arriving particle cloud use the same section,
// model matrix and suspension. These dimensions are in unscaled driver units.
export const lampModel=new T.Matrix4()
const collar=[.316,-.095],trim=[.966,.106]
export const driverMotion=/* glsl */`
 float driverPush(float age,float hit){
   return max(exp(-fract(age)*6.),smoothstep(.921,1.,fract(age)))*(.46+.54*hit);
 }
 float coneTravel(float age,float hit,float push){
   return .24*push*(.48+.52*cos(12.56637*fract(age)))-.027*hit;
 }
 float trimTravel(float phase,float push){
   return (1.-smoothstep(.15,4.3,phase))*.84+push*.16;
 }
 float lampGap(float angle){
   return smoothstep(-.94,-.78,cos(angle*12.));
 }
`
export const driverLamps=driverMotion+/* glsl */`
 vec3 lampPoint(float angle,float outer,float across,float phase,float hit){
   float push=driverPush(phase,hit);
   vec2 inner=vec2(${collar})+vec2(across*.003,coneTravel(phase,hit,push));
   vec2 rim=vec2(${trim})+vec2(across*.012,.25*trimTravel(phase,push));
   vec2 rz=mix(inner,rim,outer);
   return vec3(vec2(cos(angle),sin(angle))*rz.x,rz.y+.0006);
 }
`
function buildDriver(n,level){
 const hero=level===3, close=level>=2, mid=level>=1
 const pos=[], normal=[], parts=[], ids=[]
 function vertex(x,y,z,nx,ny,nz,type,travel=0,assembly=0){
   pos.push(x,y,z); normal.push(nx,ny,nz); parts.push(type,travel,assembly)
 }
 function quad(a,b,c,d){ids.push(a,b,d,b,c,d)}
 function lathe(path,type,assembly=0,segments=n,cx=0,cy=0){
   const blades=hero && assembly===1?12:1
   for(let k=0;k<blades;k++){
     const start=pos.length/3, count=segments/blades
     for(let j=0;j<path.length;j++){
       const p=path[j], a=path[Math.max(j-1,0)], b=path[Math.min(j+1,path.length-1)]
       const length=Math.hypot(b[0]-a[0],b[1]-a[1])
       const nr=-(b[1]-a[1])/length, nz=(b[0]-a[0])/length
       for(let i=0;i<=count;i++){
         const phi=(i/count+k)*tau/blades
         const u=cos(phi),v=sin(phi)
         vertex(cx+p[0]*u,cy+p[0]*v,p[1],u*nr,v*nr,nz,type,p[2],blades>1?k+1:assembly)
         if(j>0&&i>0){
           const r=start+j*(count+1)+i
           quad(r-count-2,r-1,r,r-count-1)
         }
       }
     }
   }
 }
 // A black cabinet with chamfered edges. The loudspeaker has a real recessed baffle.
 if(!hero){
   const box=(radius,z,bevel)=>{
     const r=radius,b=r-bevel
     return [[b,r,z],[-b,r,z],[-r,b,z],[-r,-b,z],[-b,-r,z],[b,-r,z],[r,-b,z],[r,b,z]]
   }
   const slices=[box(1.07,-.81,.1),box(1.07,-.005,.1),box(1.025,.035,.1)]
   for(let l=1;l<slices.length;l++)for(let k=0;k<8;k++){
     const i=pos.length/3
     const a=slices[l-1][k],b=slices[l-1][(k+1)%8],c=slices[l][(k+1)%8],d=slices[l][k]
     const ab=new V(...b).sub(new V(...a)),ad=new V(...d).sub(new V(...a))
     const norm=ab.cross(ad).normalize()
     for(const p of [a,b,c,d])vertex(...p,norm.x,norm.y,norm.z,l===1?6:2)
     quad(i,i+1,i+2,i+3)
   }
   const outer=box(1.025,.035,.1), inner=.89
   for(let i=0;i<8;i++){
     const phi=Math.atan2(outer[i][1],outer[i][0]), j=pos.length/3
     vertex(...outer[i],0,0,1,6)
     vertex(...outer[(i+1)%8],0,0,1,6)
     const next=Math.atan2(outer[(i+1)%8][1],outer[(i+1)%8][0])
     vertex(inner*cos(next),inner*sin(next),.035,0,0,1,6)
     vertex(inner*cos(phi),inner*sin(phi),.035,0,0,1,6)
     quad(j,j+1,j+2,j+3)
   }
 
   // Recessed back plate and the inset back of a cabinet, visible in the orbital shot.
   const plate=box(1.07,-.81,.1)
   const idx=vertex(0,0,-.81,0,0,-1,6)
   for(let j=0;j<8;j++){
     const b=vertex(...plate[j],0,0,-1,6),c=vertex(...plate[(j+1)%8],0,0,-1,6)
     ids.push(idx,c,b)
   }
   if(mid)lathe([[0,-.81],[.19,-.818],[.204,-.828],[.218,-.81]],2)
 }
 // Silk dust cap, its collar, a woven cone and the flexible surround.
 const dome=[]
 for(let i=0,m=hero?26:close?9:mid?5:3;i<=m;i++){
   const a=i/m*1.38
   dome.push([.292*sin(a),-.122+.162*cos(a),1])
 }
 lathe(dome,0,hero?1:0)
 lathe([[.286,-.093,1],[.315,-.109,1],[.349,-.11,.99]],2,hero?1:0)
 lathe(close?[[.338,-.111,1],[.361,-.123,1],[.423,-.122,.91],[.521,-.097,.78],[.652,-.029,.55],[.741,.037,.31],[.767,.062,.21]]:
   [[.338,-.111,1],[.545,-.086,.79],[.772,.062,.21]],1,hero?1:0)
 lathe(close?[[.755,.047,.23],[.776,.063,.20],[.789,.095,.16],[.815,.119,.1],[.840,.129,.09],[.867,.126,.07],[.896,.111,.04],[.912,.067,.01],[.922,.055,0]]:
   [[.75,.04,.23],[.84,.12,.1],[.923,.055,0]],3,hero?1:0)
 if(close){
   lathe([[.309,-.101,1],[collar[0]-.002,collar[1],1],[collar[0]+.002,collar[1],1],[.321,-.109,1]],4,hero?1:0)
   lathe([[.75,.046,.26],[.759,.055,.24],[.766,.047,.225]],2,hero?1:0)
 }
 // Outer aluminium casting, lamp channel and polished retainer.
 lathe(mid?[[.91,-.19],[.91,.056],[.93,.105],[.948,.108],[.97,.093],[.996,.093],[1.012,.06],[1.012,-.05]]:
   [[.90,.036],[.947,.118],[1,.063],[1.013,.026]],2)
 lathe([[trim[0]-.01,trim[1]],[trim[0]+.01,trim[1]]],4,hero?16:0)
 if(hero){
   lathe([[.91,-.18],[.945,-.27],[.99,-.27],[1.02,-.21],[1.02,.06],[1.015,.085]],6)
   lathe([[.909,-.24],[.909,-.16],[.905,-.156],[.905,-.145]],4)
   lathe([[.904,-.24],[.905,-.01],[.908,.04]],2)
   lathe([[.91,-.215],[.913,-.22],[1.015,-.22],[1.031,-.205],[1.031,-.184]],4)
   for(const [id,r,z,w] of [[17,1.038,.044,.025],[18,1.061,.036,.012],[19,.923,.095,.014]]){
     lathe([[r-w,z-.014],[r-w,z+.008],[r-.004,z+.015],[r+.004,z+.014],[r+w,z+.005],[r+w,z-.018],[r+w,z-.069],[r-w,z-.069],[r-w,z-.014]],2,id)
   }
   // Recessed mounting plate, outer edge follows the shape of the wall cavity.
   for(let i=0;i<n;i++){
     const j=pos.length/3
     for(let k=0;k<2;k++){
       const a=tau*(i+k)/n,q=cos(a),p=sin(a)
       const r=1.089/Math.max(Math.abs(q),Math.abs(p))
       vertex(1.008*q,1.008*p,-.099,0,0,1,6)
       vertex(q*r,p*r,-.105,0,0,1,6)
     }
     quad(j,j+1,j+3,j+2)
   }
   // Hex socket screws recessed in the casting, with sleeves that remain visible in the exploded view.
   for(let i=0;i<12;i++){
     const a=tau*(i+.5)/12, x=.983*cos(a), y=.983*sin(a)
     lathe([[0,.123],[.010,.123],[.011,.132],[.023,.132],[.029,.127],[.03,.114],[.03,.08]],2,20,12,x,y)
     lathe([[0,.131],[.012,.131],[.012,.133]],6,20,6,x,y)
     lathe([[.011,.024],[.011,.116]],2,20,12,x,y)
   }
 }
 const geometry=new T.BufferGeometry()
 for(const [name,values] of [['position',pos],['normal',normal],['detail',parts]])
   geometry.setAttribute(name,new T.Float32BufferAttribute(values,3))
 geometry.setAttribute('chord',new T.InstancedBufferAttribute(new Float32Array(1850*3),3))
 geometry.setIndex(ids)
 return geometry
}

const chromeVert=driverMotion+/* glsl */`
 uniform float phase,hit;
 attribute vec3 detail,chord;
 varying vec3 song;
 varying vec3 local,world,norm;
 varying vec4 part;
 varying float cameraDepth;
 void main(){
   vec3 center=instanceMatrix[3].xyz;
   float scale=length(instanceMatrix[0].xyz);
   song=chord;
   bool big=chord.z>1.5;
   float wave = length(center.xy)*.117 - center.z*.085;
   if(abs(center.x)<6.8 && center.z< -3.9) wave=.17*center.z;
   float age = phase-(big?0.0:wave);
   float push = driverPush(age,hit);
   float bass = push*(.48+.52*cos(12.56637*fract(age)));
   float activation = .5+.5*cos(3.14159*(age-.17));
   activation*=activation;
   float power = (.89*activation+.19*push);
   if(big) power=.78+push*.55;
   vec3 p=position, n=normal;
   float r=length(position.xy);
   p.z+=detail.y*coneTravel(age,hit,push);
   n.xy+=position.xy*detail.y*(.41*bass);
   if(big) {
     float release=chord.x;
     float last=chord.y;
     float screw=step(19.5,detail.z);
     // The moving bell, suspension and the two machined bezels open on independent axes.
     if(detail.z>16.5 && detail.z<19.5){
       float dir=detail.z==17.?1.:detail.z==18.?-1.:.61;
       float u=release*dir*1.32;
       mat2 m=mat2(cos(u),sin(u),-sin(u),cos(u));
       p.yz=m*p.yz;n.yz=m*n.yz;
       p.xy*=1.+release*mix(.23,.62,.5+.5*dir);
       p.xz=m*p.xz;n.xz=m*n.xz;
       p.z+=dir*release*.34;
     }
     if(detail.z>0.&&detail.z<12.5){
       // Twelve independently hinged blades unfold into a deep aperture.
       float a=(detail.z-.5)*.523598776;
       vec2 u=vec2(cos(a),sin(a));
       float d=dot(p.xy,u)-.928;
       float theta=release*1.17;
       p.xy+=u*((cos(theta)-1.)*d + sin(theta)*p.z + release*.075);
       p.z=cos(theta)*p.z-sin(theta)*d-.53*release;
       p.xy+=u*release*(.18+.074*sin(a*8.));
       p.z+=release*.16*sin(a*5.);
       p.xy+=.24*release*vec2(-u.y,u.x);
       float nd=dot(n.xy,u);
       n.xy+=u*(nd*(cos(theta)-1.) + sin(theta)*n.z);
       n.z=cos(theta)*n.z-sin(theta)*nd;
     }
     if(screw>.5){
       float angle=(floor(atan(p.y,p.x)/.5235988)+.5)*.5235988;
       vec2 u=vec2(cos(angle),sin(angle));
       p.xy+=u*release*.4;
       p.z+=release*(.55+.41*sin(5.*angle));
     }
     if(detail.x==6. && detail.z==0. && min(abs(p.z+.1),abs(p.z+.105))<.002){
       p.xy*=1.-release;
     }
     if(detail.z>15.5){
       float lift = detail.z==17.? .32 : detail.z==18.? .45 : detail.z==19.? .17 : detail.z==20.? .11 : .25;
       p.z+=lift*trimTravel(phase,push);
     }
   }
   vec4 w = instanceMatrix*vec4(p,1.);
   vec4 eye=viewMatrix*w;
   norm=mat3(instanceMatrix)*n;
   local=position;
   world=w.xyz;
   part=vec4(detail.x,power,scale,wave);
   cameraDepth=-eye.z;
   gl_Position=projectionMatrix*eye;
 }
`

const chromeFrag=driverMotion+/* glsl */`
 uniform float phase,hit;
 varying vec3 song;
 varying vec3 local,world,norm;
 varying vec4 part;
 varying float cameraDepth;
 
 float grain(vec2 p){
   vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
   q+=dot(q,q.yxz+33.33);return fract((q.x+q.y)*q.z);
 }
 float band(float v,float k){return exp(-abs(v)*k);}
 const vec3 hot=vec3(1.,.16,.026);
 const vec3 cold=vec3(.10,.46,1.);
 void main(){
   float mat=part.x;
   bool rim=mat==2.;
   bool cabinet=mat==6.;
   bool big=song.z>1.5;
   float power=part.y;
   float r=length(local.xy), a=atan(local.y,local.x);
   float detail=1.-smoothstep(.001,.006,fwidth(r));
   float noise=mix(.5,grain(floor(local.xy*620.)),detail);
   vec3 n=normalize(norm);
   if(!gl_FrontFacing) n=-n;
   vec3 v=normalize(cameraPosition-world);
   float fres=pow(1.-clamp(dot(n,v),0.,1.),3.);
   vec3 refl=reflect(-v,n);
   float spin=phase*.22;
   // Moving stage battens reflected by dark metal. Wide diffusers and very narrow
   // highlights are kept separate to preserve the scale in close-up.
   vec3 red=normalize(vec3(.8+.25*cos(spin),.36+.24*sin(spin),-.58));
   vec3 ice=normalize(vec3(-.7,.63,.33+.45*cos(spin*.79)));
   float k=dot(refl,red),m=dot(refl,ice);
   float warm=max(0.,dot(n,red));
   float blue=max(0.,dot(n,ice));
   float rough=rim?1.:mat==0.?.44:mat==3.?.19:.105;
   float h=dot(refl,normalize(vec3(.23+.22*sin(spin*.51),1.,-.29)));
   float strip=band(h-.45,24.)+.32*band(h-.43,8.);
   float frost=band(m-.715,24.)*.54+band(m-.72,6.)*.46;
   float key=band(k-.46,21.)+band(k-.42,4.)*.72;
   float glint=band(h+.18,74.)+band(h+.24,52.)*.32;
   float hard=pow(max(k,0.),11.);
   float bright=.76+.42*hit;
   vec3 env = hot*(.37*warm+.33*hard+rough*key) + cold*(.13*blue+.87*rough*frost);
   env += vec3(.96,.92,.99)*(rough*(strip*.81+glint*.61));
   env += vec3(1.,.35,.12)*pow(max(0.,k),58.)*.78;
   float gain=big?1.:.54+.69*power;
   vec3 c=vec3(.018,.022,.033)+bright*gain*env;
   c+=(.15+.36*rough)*fres*mix(cold,hot,smoothstep(-.45,.18,n.x));
   if(mat==0.){
     c+=vec3(.06,.066,.082)*(1.-r*2.);
     c+=vec3(.15,.14,.13)*detail*(.13+.06*cos(r*1520.));
     c*=.86+.17*noise;
   }else if(mat==1.){
     vec2 q=vec2(local.x+local.y,local.x-local.y)*255.;
     float textile=sin(q.x)*sin(q.y);
     c*=.73+detail*(.17*textile+.16*noise+.065*sin(r*1150.));
     c+=vec3(.037,.042,.046)*(.63+detail*.31*textile);
     c+=hot*power*(.34*band(r-.317,23.)+.17*band(r-.762,27.));
   }else if(mat==3.){
     c*=.93+.1*noise;
     c+=hot*power*.27*band(r-.935,29.);
   }else if(rim){
     c+=vec3(.078,.083,.093);
     c*=.92+detail*(.14*noise+.079*sin(r*1880.));
     if(big&&r>1.008) c*=.63+.36*smoothstep(-.2,.04,sin(180.*a));
     if(big&&r>.9&&r<.911&&local.z<0.) c*=.25+.72*smoothstep(.1,.18,sin(72.*a));
   }else if(mat==4.){
     float cell=big?1.:smoothstep(.08,1.,power);
     float gap=big?lampGap(a):1.;
     vec3 lamp=mix(hot,cold,smoothstep(.83,.99,sin(part.w*2.54+phase*.415)));
     c=gap*lamp*(1.43*cell+.19)+vec3(.83,.45,.19)*cell*gap*.65;
     if(big && r<.35) c*=.65; if(!big)c*=.39;
   }else if(cabinet){
     c*=.37;
     vec2 d=abs(local.xy);
     float trim=step(.971,d.y)*step(d.y,1.006)*step(abs(d.x-.81),.125);
     c+=hot*power*trim*.87;
     c+=vec3(.016+.021*noise);
     c+=hot*power*band(r-1.,12.)*.115;
     if(local.z<-.01)c*=.48+.5*step(0.,sin(local.z*37.));
   }
   if(!big){
     float head=pow(clamp(power,0.,1.),2.);
     float accent=smoothstep(.61,.97,sin(part.w*1.3+phase*.35));
     vec3 tube=mix(vec3(1.,.199,.044),vec3(.13,.52,1.),accent);
     float radius=abs(r-.957);
     float front=smoothstep(-.18,.046,local.z);
     // Use a finite band, even on subpixel filaments in the rear of the array.
     float signal=exp(-radius*31.)+exp(-radius*8.)*.34+.5*exp(-abs(r-.322)*21.);
     c+=tube*signal*head*(.92+hit*.6)*(.3+.7*front);
     c+=tube*.15*head*exp(-r*1.83);
     c+=vec3(.07,.033,.013)*fres;
   }
   float iceGlow=song.y;
   float progress=song.x;
   float high=song.z;
   if(!big){
     vec3 hue=mix(vec3(1.,.115,.007),vec3(.032,.47,1.),iceGlow);
     float field=smoothstep(7.86,9.42,phase)*(1.-smoothstep(12.35,15.04,phase));
     float wave=1.-smoothstep(.06,.13,abs(r-.968));
     float core=exp(-2.13*r*r);
     float light=wave+core+exp(-abs(r-.329)*33.)*.6;
     c*=mix(1.,.265+.36*progress,field);
     c+=hue*(progress*(.11+.61*light)+high*(.37+1.18*light));
     c+=vec3(1.,.81,.52)*(progress*progress*(.72*wave+.24*core)+high*high*2.1*core);
     float mic=smoothstep(15.,17.,phase)*(1.-smoothstep(24.,28.,phase));
     c+=mic*hue*(.45*wave+.11+.19*fres)*(.6+.61*power);
   }else{
     float energy=progress*progress;
     c+=energy*(.69*fres+.24*rough)*mix(hot,cold,.5+.5*cos(a+phase*.25));
     c+=vec3(1.,.42,.08)*iceGlow*(.38+.65*fres+1.2*band(r-.77,27.));
   }
   // A compressed haze keeps separation between the flying cabinets.
   float fog=1.-exp(-.011*max(cameraDepth-7.,0.));
   vec3 shade=mix(vec3(.12,.015,.009),vec3(.07,.072,.12),smoothstep(-.3,.95,n.y));
   c=mix(c,shade,fog*.74);
   gl_FragColor=vec4(c,1.);
 }
`

function createMachine(){
 const uniforms={phase:{value:0},hit:{value:0},fracture:{value:0},spin:{value:0},focus:{value:new T.Vector2()},pressure:{value:0},measure:{value:0}}
 const chrome=new T.ShaderMaterial({uniforms,vertexShader:chromeVert,fragmentShader:chromeFrag,side:T.DoubleSide})
 const units=[14,26,64,192].map((n,level)=>{
   const mesh=new T.InstancedMesh(buildDriver(n,level),chrome,level===3?2:1850)
   mesh.frustumCulled=false
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   return mesh
 })
 const backdrop=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   uniforms, depthWrite:false,depthTest:false,
   vertexShader:`varying vec2 q;void main(){q=position.xy;gl_Position=vec4(q,1.,1.);}`,
   fragmentShader:/* glsl */`
     varying vec2 q;
     uniform float phase,hit,fracture,spin,pressure,measure;uniform vec2 focus;
     void main(){
       float reveal=1.-smoothstep(29.8,31.4,phase);
       float dawn=smoothstep(11.1,15.4,phase);
       vec2 p=q*vec2(1.78,1.);
       float d=length(p);
       float z=.64+.36*sin(phase*.75);
       vec3 c=mix(vec3(.09,.014,.012),vec3(.019,.071,.18),smoothstep(.05,.77,p.y));
       c+=vec3(1.,.127,.019)*(.16+.19*hit)*exp(-abs(p.x)*2.7);
       c+=vec3(.15,.35,1.)*exp(-abs(p.x-.19*cos(phase*.7))*9.)*.26;
       c+=vec3(1.,.12,.025)*exp(-abs(p.y-.13*sin(phase*.77))*7.)*.31;
       c+=vec3(1.,.51,.19)*exp(-3.4*d)*(1.14+.31*z);
       vec2 v=q*vec2(1.78,1.)-focus;
       float r=length(v);
       float a=atan(v.y,v.x);
       float line=.4+.6*pow(max(0.,cos(21.*a+spin*2.+sin(3.*a+spin)*4.)),6.);
       float field=pressure*(.54*exp(-3.6*r)+.74*exp(-abs(v.y)*38.-abs(v.x)*1.6));
       field+=pressure*.9*exp(-abs(v.y)*158.-abs(v.x)*2.1);
       float blast=smoothstep(29.99,31.1,measure);
       float shock=exp(-abs(r-3.3*blast)*(42.-26.*blast));
       field+=shock*.71*pressure;
       field+=pressure*.14*exp(-16.*abs(v.y+.085*cos(19.*v.x+spin)));
       float depth=smoothstep(12.,15.9,measure);
       float wobble=measure*.17;
       vec2 h=mat2(cos(wobble),sin(wobble),-sin(wobble),cos(wobble))*normalize(p);
       float shafts=pow(abs(h.x),16.)*(.29+.71*pow(max(0.,cos(44.*atan(h.y,h.x)+sin(17.*atan(h.y,h.x)))),6.));
       c+=depth*vec3(.073,.239,.518)*shafts*exp(-length(p)*.62);
       c+=depth*vec3(.15,.026,.013)*pow(.5+.5*cos(atan(p.y,p.x)*8.-spin),7.)*exp(-length(p)*.71);
       vec3 flare=mix(vec3(.08,.39,1.),vec3(1.,.16,.01),smoothstep(-.84,.51,sin(a-spin+.36*r)));
       vec3 sky=mix(vec3(.003,.005,.013),vec3(.016,.051,.123),smoothstep(-1.,1.,p.y));
       sky+=flare*line*exp(-.98*r)*(.28+.53*exp(-abs(r-.53)*4.));
       sky+=vec3(1.,.66,.3)*(.19*exp(-abs(v.y)*9.-abs(v.x)*4.)+.35*exp(-r*6.));
       c=mix(c*(.16+.84*dawn),sky,fracture);
       c+=vec3(1.,.34,.08)*(line*shock*pressure);
       c*=1.-smoothstep(27.75,30.21,measure)*.91;
       reveal=1.-smoothstep(30.62,31.4,measure);
       c+=field*vec3(1.,.51,.29);
       gl_FragColor=vec4(c*reveal,1.);
     }
   `
 }))
 backdrop.frustumCulled=false;backdrop.renderOrder=-200
 const matrix=new T.Matrix4(),x=new V(),y=new V(),z=new V(),p=new V()
 const look=new V(),forward=new V()
 const slot=(radius,hero=false,signal=0,temp=0,peak=0)=>{
   const d=p.distanceTo(cam.position)
   if(!hero){
     const dz=(p.x-cam.position.x)*forward.x+(p.y-cam.position.y)*forward.y+(p.z-cam.position.z)*forward.z
     if(dz<-.9 || dz+2.4<d*.47)return
   }
   const mesh=units[hero?3:d<8.5?2:d<25?1:0]
   matrix.makeBasis(x,y,z)
   matrix.scale(scaling.setScalar(radius))
   matrix.setPosition(p)
   if(hero)lampModel.copy(matrix)
   mesh.geometry.getAttribute("chord").setXYZ(mesh.count,signal,temp,hero?2:peak)
   mesh.setMatrixAt(mesh.count++,matrix)
 }
 const scaling=new V()
 const canonical=()=>{x.set(1,0,0);y.set(0,1,0);z.set(0,0,1)}
 const path=[
   // Phase, position, target, field of view, roll and pitch of the horizon.
   [0,2.35,-2.19,1.27, .23,-.39,-.21,48,-.34,0],
   [2,1.66,-1.85,3.58, .12,-.12,-.16,49,-.2,0],
   [4,-.8,-.63,6.8, 0,0,0,52,.14,0],
   [6,-3.68,1.02,9.18, .04,0,-.21,58,.13,0],
   [7.83,-4.5,2.46,14.3, .15,0,0,58,-.11,0],
   // Pull through the shock front and accelerate laterally, above the acoustic ridge.
   [8.46,-6.2,2.47,18.63, .35,.3,0,62,-.26,0],
   [9.94,-10.2,3.7,39.4, -1.12,0,0,62,-.093,0],
   [11,1.,3.1,40.3, 1.2,.16,-1.,55,.02,0],
   [12.1,13.6,1.13,33.74, 4.11,.1,-.31,54,.15,0],
   [13.44,19.3,4.4,8.2, 8.19,.1,-.41,59,.37,0],
   [14.08,15.,8.75,7.4, 2.88,1.13,-.79,68,.64,.24],
   [14.98,4.6,20.7,9.58, -2.45,1.5,1.86,76,.17,.91],
   [15.6,.61,21.32,13.37, -.88,8.62,10.12,73,-.08,1.26],
   // Full bank into the vertical chasm, redirect the look at the bottom.
   [16.37,-.93,13.73,12.13, .35,-1.24,13.77,87,-.73,1.65],
   [17.1,1.33,-1.75,10.08, .63,-15.68,10.2,91,-1.92,1.44],
   [17.92,.1,-16.42,9.16, -1.38,-23.45,1.5,82,-2.8,.78],
   [18.48,-.84,-20.7,6.2, -.56,-15.64,-.72,76,-4.75,-.42],
   [19.23,-5.81,-13.36,7.7, .64,1.32,-.18,64,-6.21,-.29],
   // Hold the shockwave almost still for one four-beat orbit.
   [20.12,-8.34,-5.81,7.6, .47,.27,-.14,56,-6.47,0],
   [21.14,-6.7,-.56,4.57, -.17,.29,-.59,64,-6.67,0],
   [22.34,-.34,2.78,6.84, .13,-.25,.11,69,-6.01,0],
   [23.63,6.8,4.43,7.4, -.14,.84,.04,59,-5.76,0],
   [24.42,9.52,6.7,6.72, .11,.14,.46,58,-5.96,0],
   [25.13,8.14,13.39,13.17, .59,1.4,.55,68,-6.42,0],
   [26.17,1.3,23.89,22.84, -.71,.84,.64,78,-7.47,0],
   [27.18,-17.94,23.3,37.44, -1.48,.45,1.51,75,-8.6,0],
   [28.65,-24.2,2.6,54.22, -.2,-.19,.67,52,-9.45,0],
   [29.95,1.88,-3.78,46.4, 0,0,0,45,-9.46,0],
   [31.,5.73,.67,57.24, .11,-.09,0,72,-9.68,0],
   [32,7.2,1.7,69.1, .44,-.09,.4,85,-10.4,0]
 ]
 const pose=new Float32Array(10)
 function fly(q){
   let i=1
   while(i<path.length-1&&q>path[i][0])++i
   const a=path[Math.max(0,i-2)],b=path[i-1],c=path[i],d=path[Math.min(path.length-1,i+1)]
   const span=c[0]-b[0],r=clip((q-b[0])/span),v=1-r
   for(let k=1;k<10;k++){
     const m=(c[k]-a[k])/(c[0]-a[0]),n=(d[k]-b[k])/(d[0]-b[0])
     pose[k]=lerp(b[k],c[k],r*r*(1+2*v))+span*r*v*(v*m-r*n)
   }
 }
 const particles=createDebris(uniforms),electrics=createAudio(uniforms)
 const rnd=seed(52525),cabinet=[]
 for(let i=-19;i<=19;i++)for(let j=-11;j<=11;j++){
   if(Math.abs(i)<=1&&Math.abs(j)<=1)continue
   let d=Math.hypot(i,j),a=Math.atan2(j,i)
   cabinet.push([i,j,d,a,rnd(),rnd(),rnd(),rnd(),rnd()])
 }
 const pivot=new V(),rot=new T.Euler(),w=new T.Matrix4(),c=new V(),shield=new V()
 const combine=(a,b,gamma)=>{
    rot.set(a,b,gamma,'YXZ')
    w.makeRotationFromEuler(rot)
    w.extractBasis(x,y,z)
 }
 return (t,beat)=>{
   const phase=clip(t*ampRate,0,32)
   const kick=exp(-6*(phase%1))*(.24+.76*beat)
   const shock=s(phase,17.78,19.96),delay=s(phase,19.96,24.22)
   const rewind=s(phase,24.21,27.41)
   // Stopping the environment and leaving the camera in motion produces
   // the change of speed without losing synchronization on a seek.
   const fracture=(shock+.045*delay)*(1.-rewind)
   const clock=phase-(phase-20)*s(phase,19.13,20.09)+.37*delay-3.11*rewind
   const power=s(phase,27.31,29.82),burst=s(phase,29.84,31.15)
   const crest=s(phase,7.9,9.97)*(1-s(phase,12.49,14.73))
   const flash=s(phase,17.96,18.39)*(1-s(phase,18.46,19.94))
   const pressure=s(phase,29.26,29.99)*(1-s(phase,30.,30.81))
   uniforms.measure.value=phase;uniforms.phase.value=clock;uniforms.hit.value=lerp(beat,.34,fracture)
   uniforms.fracture.value=clip(fracture)
   uniforms.spin.value=phase*.57+2.4*rewind
   uniforms.pressure.value=pressure*2.4+.74*flash
   for(const mesh of units)mesh.count=0
   fly(phase)
   cam.position.fromArray(pose,1)
   look.fromArray(pose,4)
   cam.position.z+=kick*.16*(1.-fracture)
   cam.up.set(0,cos(pose[9]),-sin(pose[9]))
   cam.near=.045;cam.far=250
   cam.fov=pose[7]+1.81*kick*(1.-fracture)
   cam.lookAt(look)
   cam.rotateZ(pose[8])
   cam.updateProjectionMatrix();cam.updateMatrixWorld()
   cam.getWorldDirection(forward)
   pivot.set(0,0,0).project(cam)
   uniforms.focus.value.set(clip(pivot.x,-2.2,2.2)*1.78,clip(pivot.y,-2.2,2.2))
   scene.add(backdrop,...units)
   if(phase<7)scene.add(particles)
   electrics(phase,clock,fracture,power,burst,crest,pressure)
   // The primary unit breaks into a spinning set of gimbal rings.
   const open=s(phase,18.04,19.74)*(1-s(phase,24.28,26.99))
   combine(-.18*open,.33*open,open*(1.11+delay*.66))
   p.set(0,0,0)
   slot(3.12*(1.+.035*open)*(1-.975*power)+.001,true,open,pressure)
   const fold=s(phase,13.88,16.4)*(1-s(phase,24.66,27.18))
   for(const [i,j,lane,angle,h,k,g,m,u] of cabinet){
     const a=Math.abs(i),sign=i<0?-1:1
     const hinge=fold*(1.514+.036*cos(j*.5+phase*.92))
     const foot=2.185*Math.min(2,a),plate=2.185*Math.max(a-2,0)
     const wave=.295*sin(phase*2.25-lane*.84)
     const retract=Math.min(1,lane*.081)*3.48*(1-fold)
     // Illuminate, then physically lift each section of the sound wave.
     const line=sound(i,phase),distance=Math.abs(j)
     const signal=crest*s(line-distance,-.6,.91),glint=crest*exp(-Math.abs(line-distance)*1.53)
     const z0=wave-retract+(1.26*signal+1.14*glint)+.36*fold*cos(j*.82-phase*2.88)
     p.set(sign*(foot+plate*cos(hinge)),j*2.185,z0+plate*sin(hinge))
     const wobble=-i*.014*(1.-fold)-sign*hinge
     if(a<2){
       // The three center columns slide under the bed of the canyon.
       p.z-=fold*(1.87+.42*j*j/33.+2.*(1.-a))
     }
     // Delay the response of far cabinets. The break releases energy outward
     // into a tilted annulus around the orbit of the camera.
     const drop= a===0?.77:0.
     const t0=s(phase,17.65+lane*.025-drop,19.86+lane*.015-drop*.47)
     const drift=(t0+.041*delay)*(1.-s(phase,24.15+(1-h)*.47,27.36-.42*k))
     const theta=angle+.78*drift+delay*.24*drift+.23*(h-.5)
     const rad=16.5+lane*1.66+11.8*g+5.8*h
     const targetZ=(u-.53)*54.+9.*sin(theta*3.+k)
     c.set(cos(theta)*rad,sin(theta)*rad*.78,targetZ)
     p.lerp(c,drift)
     // Snap back into a concave sound mirror, then contract and throw
     // the remains tangentially, leaving a single white compression line.
     const collapse=s(phase,27.26+.043*lane,29.99-.015*lane)
     const shot=s(phase,29.95+.095*h,31.31+.32*k)
     if(phase>25.23){
       let a=angle+collapse*(2.53+.77*k)+shot*1.14
       let radius=lane*2.185
       let distance=.034*radius*radius*s(phase,25.23,27.83)*(1.-collapse)
       c.set(cos(a)*radius,sin(a)*radius,distance+4.*sin(angle*4.+radius*.2)*collapse)
       p.lerp(c,s(phase,25.83,27.93))
       p.multiplyScalar(1.-collapse*.989)
       p.x+=cos(a)*shot*(62.+32.*g)
       p.y+=sin(a)*shot*(19.+68.*k)
       p.z+=shot*(22.+68.*h)
     }
     let r=1.-.989*collapse+.77*shot
     // Keep the camera's sweep zone clear of stray baffles during the break.
     const near=p.distanceTo(cam.position)
     if(near<3.31&&phase>12){
       shield.subVectors(p,cam.position).normalize()
       p.addScaledVector(shield,(3.31-near)*.87)
       r*=.28+.72*s(near,.25,3.)
     }
     const tumble=drift*(3.45+.56*delay)+collapse*3.5+shot*4.
     combine((g-.5)*2.85*tumble-(a<2?1.14*fold*(1.-drift):0.),wobble*(1.-drift)+(h-.5)*4.*tumble,(k-.5)*6.41*tumble)
     slot(r,false,signal+power*.51+burst*.45+(a<2?fold*.66*(1.-drift):0.),clip(.4-.08*i+.54*(h-.5)),glint+shot*.74)
   }
   for(const mesh of units){
     mesh.instanceMatrix.needsUpdate=true
     mesh.geometry.getAttribute('chord').needsUpdate=true
   }
   const accent=(at,width=.31)=>exp(-Math.abs(phase-at)/width)
   const pull=accent(8.98,.44),slash=accent(13.29,.32),plunge=accent(17.22,.6)
   rt.zoom=.003+.016*kick+.052*pull+.049*plunge+.084*flash+.074*accent(29.37,.67)+.081*burst
   rt.shift=.068*slash-.022*accent(27.32,.31)
   rt.drift=.017*plunge
   rt.glow=.44+.15*kick+.13*crest+.17*pressure
   rt.vig=.39;rt.ab=.00126+.0014*plunge+.002*pressure;rt.grit=.031
   rt.flash=.021*kick+.097*accent(8.,.22)+.124*flash+.067*accent(24.03)+.31*accent(30.19,.19)
   rt.light=[1,.47+.17*flash,.19+.36*pressure]
   rt.fade=1.-s(phase,30.85,31.78)
 }
}
function sound(i,t){
 const x=i*.92+1.3*sin(i*.052+t*1.42)
 const peak=(d,w)=>exp(-d*d/w)
 return 1.12+.47*sin(.78*t+1.47*x)+.33*cos(1.58*t-.95*x)
   +6.4*peak(x+9.7-.45*cos(t),2.34)+3.2*peak(x+5.81,1.8)
   +8.6*peak(x+1.65-.27*sin(t*2.3),1.04)+5.51*peak(x-2.4,2.23)
   +2.64*peak(x-6.1,1.75)+6.2*peak(x-11.6,2.93)
}

function createDebris(uniforms){
 const rnd=seed(525),pos=[]
 for(let i=0;i<3900;i++){
   const a=tau*rnd(),r=.73+2.16*rnd()
   pos.push(r*cos(a),r*sin(a),rnd())
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 const object=new T.Points(geo,new T.ShaderMaterial({
   uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:/* glsl */`
     uniform float phase,hit;
     varying vec3 c;
     void main(){
       float q=position.z;
       float age=fract(phase*.3+q*1.6);
       float r=length(position.xy);
       float height=1.3*age*(1.-age)*(q+.26);
       vec3 point=vec3(position.xy*(1.+height*.72),max(-.08,(r-1.7)*.56)+height+q*q*.57);
       vec4 p=viewMatrix*vec4(point,1.);
       float f=(1.-smoothstep(3.75,7.,phase))*smoothstep(.0,.17,age)*(1.-smoothstep(.7,1.,age));
       c=mix(vec3(.38,.64,1.),vec3(1.,.54,.18),smoothstep(-1.,1.,point.x))*f*(.1+.58*q);
       gl_PointSize=clamp(7.4/(-p.z),1.1,10.)*(.49+1.5*q);
       gl_Position=projectionMatrix*p;
     }
   `,
   fragmentShader:/* glsl */`
     varying vec3 c;
     void main(){
       vec2 p=gl_PointCoord-.5;gl_FragColor=vec4(c*exp(-dot(p,p)*18.),1.);
     }
   `
 }))
 object.frustumCulled=false
 return object
}

// The runners of the two banks are theatrical laser emitters. The beam quad
// faces the camera, while its endpoints stay attached to the rigid cabinets.
function createAudio(uniforms){
 const blend={
   uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
   forceSinglePass:true,blending:T.AdditiveBlending
 }
 function multi(N,geometry,vertexShader,fragmentShader){
   const g=new T.InstancedBufferGeometry()
   g.index=geometry.index;g.attributes=geometry.attributes;g.instanceCount=N
   const m=new T.Mesh(g,new T.ShaderMaterial({...blend,vertexShader,fragmentShader}))
   m.frustumCulled=false
   return m
 }
 const ray=multi(42,new T.PlaneGeometry(2,2),/* glsl */`
   uniform float phase,hit,fracture;
   varying vec4 tint;
   varying vec2 v;
   void main(){
     float i=float(gl_InstanceID),k=floor(i*.5),side=2.*mod(i,2.)-1.;
     float t=phase;
     float y=22.-k*2.17;
     float d=13.44+6.55*sin(k*2.04+.133*t);
     float width=1.09+1.04*sin(k*3.24+t);
     vec3 emit=vec3(side*4.41,y,d+5.73*side);
     vec3 aim=vec3(-4.41*side,y+3.7*sin(k*.75+t*.94),14.86-7.5*side+sin(t*1.94+k)*3.41);
     vec4 eye=viewMatrix*vec4(mix(emit,aim,uv.y),1.);
     vec3 dir=(viewMatrix*vec4(aim-emit,0.)).xyz;
     vec2 off=normalize(cross(dir,eye.xyz).xy);
     eye.xy+=off*position.x*.17;
     v=position.xy;
     float power=pow(.5+.5*cos(y*.72-phase*3.54),3.);
     vec3 hue=mix(vec3(.93,.064,.01),vec3(.04,.29,1.),step(.0,side));
     float light=smoothstep(14.45,15.57,phase)*(1.-smoothstep(17.89,18.45,phase));
     tint=vec4(hue,light*(.26+.93*power)*(1.+hit*.82));
     gl_Position=projectionMatrix*eye;
   }`,/* glsl */`
   varying vec2 v;
   varying vec4 tint;
   void main(){
     float u=abs(v.x),dotF=pow(abs(v.y),27.);
     float fire=exp(-u*13.)+.198*exp(-3.41*u*u);
     vec3 c=tint.rgb*(fire+.44*dotF*(1.-u))+.49*fire*dotF;
     gl_FragColor=vec4(c*tint.w,1.);
   }`)
 const shrapnel=multi(8400,new T.PlaneGeometry(2,2),/* glsl */`
   uniform float measure,hit,spin,fracture,pressure;
   varying vec2 v;
   varying vec3 tint;
   float rand1(float p){return fract(sin(p*24.77)*1923.1253);}
   void main(){
     float phase=measure;
     float i=float(gl_InstanceID);
     vec4 rnd=vec4(rand1(i+.03),rand1(i+567.63),rand1(i+949.94),rand1(i+128.88));
     float age=fracture,move=1.-smoothstep(19.7,20.5,phase)+smoothstep(23.91,24.55,phase);
     float finalWave=smoothstep(29.6,31.34,phase);
     float finalRim=smoothstep(27.,29.49,phase);
     float expand=smoothstep(25.61,27.52,phase);
     float a=i*2.39996+age*.89+expand*.21*age+finalRim*1.3;
     float axial=rnd.z*1.95-.975;
     float z=sqrt(max(0.,1.-axial*axial));
     vec3 axis=vec3(z*cos(a),z*sin(a),axial);
     float radius=(.99+rnd.y*18.72)*age;
     radius+=24.*smoothstep(24.12,25.98,phase)*(1.-finalRim);
     radius+=finalWave*(37.+83.*rnd.y);
     float t=sin(spin*.84+6.28*rnd.w);
     vec3 world=axis*radius;
     world.y-=age*age*rnd.w*.44;
     world.xy+=age*vec2(.35*cos(a*3.74+spin*.24),.28*sin(a*1.4-spin*.24));
     vec4 q=viewMatrix*vec4(world,1.);
     float depth=-q.z;
     vec3 dir=(viewMatrix*vec4(axis,0.)).xyz;
     vec2 up=normalize(cross(dir,q.xyz).xy);
     vec2 along=vec2(up.y,-up.x);
     float near=1.-smoothstep(1.,8.,depth);
     float streak=move*.48*age+3.1*pressure+6.1*finalWave;
     float g=.48+.87*rnd.x;
     q.xy+=(along*position.y*(.045+streak*(.14+.92*rnd.y))+up*position.x*mix(.042,.27,finalRim))*g*(1.+1.32*near);
     float grow=smoothstep(.05,.64,age)*(1.-expand)+finalRim*(.002+smoothstep(.07,.37,finalWave));
     float effective=grow*smoothstep(.89,4.33,depth)*(1.-smoothstep(16.,110.,depth))*(1.-.72*near);
     vec3 gold=mix(vec3(1.,.18,.02),vec3(1.,.78,.47),rnd.w*rnd.w);
     tint=mix(gold,vec3(.17,.51,.99),step(.69,rnd.z));
     tint*=effective*(1.+1.62*finalRim)*(.074+.79*pow(rnd.w,2.))*(.56+.51*t*t);
     v=position.xy;
     gl_Position=projectionMatrix*q;
   }`,/* glsl */`
    varying vec2 v;
    varying vec3 tint;
    void main(){
      float r=dot(v,v);
      gl_FragColor=vec4(tint*(1.41*exp(-16.*r)+.31*exp(-5.*r)),1.);
    }`)
 const kernel=multi(1,new T.PlaneGeometry(2,2),/* glsl */`
    varying vec2 v;
    uniform float phase;
    void main(){
      vec4 p=viewMatrix*vec4(0.,0.,0.,1.);
      p.xy+=position.xy*2.1;
      v=position.xy;
      gl_Position=projectionMatrix*p;
    }`,/* glsl */`
    varying vec2 v;
    uniform float phase,fracture,hit,spin;
    void main(){
      float r=length(v),a=atan(v.y,v.x);
      float fade=1.-smoothstep(.5,.96,r);
      float ray=max(0.,cos(16.*a+sin(7.*a+2.*r+spin)*4.));
      float disk=.39*exp(-4.*r)+1.68*exp(-22.*r)+.26*pow(ray,6.)*exp(-4.95*r);
      float arc=exp(-109.*abs(r-.34-.011*sin(spin*3.+9.*a)));
      vec3 heat=mix(vec3(.086,.54,1.),vec3(1.,.31,.11),smoothstep(-.41,.78,cos(a+spin*.57)));
      gl_FragColor=vec4(((disk+.35*arc)*heat+vec3(exp(-12.*r)))*fade*pow(fracture,3.)*1.29,1.);
    }`)
 return (phase,clock,fracture,power,burst,crest,pressure)=>{
   if(phase>14.75 && phase<18.46)scene.add(ray)
   if(fracture>0.)scene.add(kernel)
   if(fracture>0.||power>0.)scene.add(shrapnel)
 }
}

let machine
export function amps(t,beat=0){
 machine??=createMachine()
 machine(t,beat)
}
