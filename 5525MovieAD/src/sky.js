import {T,screen,PI,sin,cos,seed,shader,set,plane,fs,vs} from './core'
let firework,star
export function spark(x,y,t,strength=1,rgb=[.24,.53,1],width=1){
 star??=plane(shader(vs,fs+`
 uniform vec4 info;uniform vec3 tint;uniform float size;
 void main(){
 vec2 p=(v-info.xy)*vec2(1.77778,1.)/size;
 float r=length(p),t=info.z;
 float g=.008/(.003+15.*r*r)+.38*exp(-r*8.)+.67*exp(-r*70.);
 float line=exp(-abs(p.y)*370.-abs(p.x)*4.)*.43;
 float streak=pow(max(0.,cos(atan(p.y,p.x)*8.-t*.25)),8.)*exp(-r*38.);
 gl_FragColor=vec4((tint*(g+line+.4*streak)+.84*exp(-r*130.))*info.w,1.);
 }`,{info:0,tint:0,size:1},{depthWrite:false,depthTest:false,transparent:true,blending:T.AdditiveBlending}),7)
 set(star.material,{info:[x,1-y,t,strength],tint:rgb,size:width});screen.add(star)
}
function pyro(){
 let rand=seed(2026),g=new T.BufferGeometry(),loc=[],data=[]
 for(let j=0;j<13;j++){
  let x=(rand()-.5)*1630,y=78+rand()*313
  for(let i=0;i<264;i++){
   let angle=rand()*PI*2,k=180+rand()*233,r=rand()*1.2+.81
   for(let a=0;a<8;a++){
    loc.push(x,y,100*(j%3)-130)
    data.push(k*cos(angle),k*sin(angle),j*.32+(a*.016),r-a*.07)
   }
  }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(loc,3));g.setAttribute('data',new T.Float32BufferAttribute(data,4))
 const m=new T.Points(g,shader(`attribute vec4 data;uniform vec3 info;varying vec3 c;
 void main(){
  float t=info.x-data.z;
  vec3 p=position;
  float time=max(0.,t);
  p.xy+=data.xy*(1.-exp(-time*2.3));
  p.y-=82.*time*time;
  float energy=smoothstep(0.,.12,time)*(1.-smoothstep(.21,data.w+.46,time));
  c=vec3(1.,.66,.32)*energy*info.y*(.6+.4*sin(47.*time+data.x));
  c+=vec3(.4,.43,.51)*pow(energy,4.)*info.y;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  gl_PointSize=clamp(data.w*2.4,1.,6.);
 }`,`varying vec3 c;void main(){gl_FragColor=vec4(c*exp(-14.*pow(length(gl_PointCoord-.5),2.)),1.);}`,
 {info:0},{depthWrite:false,depthTest:false,transparent:true,blending:T.AdditiveBlending}))
 m.frustumCulled=false;m.renderOrder=15;return m
}
export function fireworks(t,k=1){
 firework??=pyro();set(firework.material,{info:[t,k,0]});screen.add(firework)
}
