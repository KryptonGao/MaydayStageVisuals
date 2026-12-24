import * as T from 'three'
export {T}
export const {sin,cos,pow,abs,max,min,exp,PI}=Math
export const clip=(x,a=0,b=1)=>min(b,max(a,x)), lerp=(a,b,p)=>a+(b-a)*p
export const norm=(t,a,b)=>clip((t-a)/(b-a)),ease=x=>x*x*(3-2*x),s=(t,a,b)=>ease(norm(t,a,b)), out=x=>1-pow(1-clip(x),3),windowed=(x,a,b,w=.6)=>s(x,a,a+w)*s(x,b,b-w)
export const seed=i=>{let x=i|0;return()=>((x=Math.imul(x,1664525)+1013904223|0)>>>0)/4294967296}
export const V3=(...p)=>new T.Vector3(...p), v2=(...p)=>new T.Vector2(...p)
export function color(hex){return new T.Color(hex).convertLinearToSRGB()}
export const scene=new T.Scene(),cam=new T.PerspectiveCamera(45,16/9,1,1e5)
export const screen=new T.Scene(),lens=new T.PerspectiveCamera(2*Math.atan(450/1200)*180/PI,16/9,1,30000)
lens.position.z=1200
const flat=new T.PlaneGeometry(2,2)
export const pics={},tex={}
export function surface(w,h){let c=document.createElement('canvas'); c.width=w;c.height=h;return c}
export async function load(){
 const fonts=Object.entries(window.FACES).map(async([k,url])=>{const f=new FontFace(k,'url('+url+')');await f.load();document.fonts.add(f)})
 const list=Object.entries(window.STILLS).map(async([k,url])=>{let img=new Image();img.src=url;await img.decode();pics[k]=img;tex[k]=new T.Texture(img); tex[k].needsUpdate=true;tex[k].anisotropy=2})
 await Promise.all([...fonts,...list]);delete window.STILLS;delete window.FACES
}
export function shader(vertexShader,fragmentShader,values,extra={}){
 let uniforms={}; for(const k in values)uniforms[k]={value:values[k]}
 return new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,...extra})
}
export function set(mat,values){ for(let key in values)mat.uniforms[key].value=values[key] }
export const vs=`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`
export const fs=`varying vec2 v;
float sat(float a){return clamp(a,0.,1.);}
float hash(vec2 v){vec3 p=fract(vec3(v.xyx)*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec2 rot(vec2 p,float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c)*p;}`
export function plane(mat,order=0){const m=new T.Mesh(flat,mat);m.frustumCulled=false;m.renderOrder=order;return m}
export const rt={t:0,beat:0,zoom:0,glow:.37,fade:1,flash:0,light:[1,.8,.62],spin:0,shift:0,grit:.035,ab:.001,vig:.32,drift:0,center:[.5,.5]}
export function begin(t,beat){
 Object.assign(rt,{t,beat,zoom:0,glow:.33,fade:1,flash:0,light:[1,.8,.62],spin:0,shift:0,grit:.037,ab:.00085,vig:.32,drift:0,center:[.5,.5]})
 scene.clear();screen.clear();scene.fog=null;scene.background=null;cam.fov=45;cam.near=.05;cam.far=1e5;cam.zoom=1;cam.up.set(0,1,0);cam.position.set(0,0,1200);cam.rotation.set(0,0,0);cam.updateProjectionMatrix()
 for(const reset of resets) reset()
}
export const resets=[]
let ni=0;const plates=[];resets.push(()=>ni=0)
export function plate(id,z=1,x=.5,y=.5,o={}){
 const img=pics[id]; if(!img)return
 const num=ni++
 let m=plates[num]??=plane(shader(vs,fs+`
 uniform vec4 view;uniform vec4 grade;uniform vec4 optic;uniform vec4 sun;
 uniform sampler2D pic;uniform vec3 hue;uniform float strength,shape;
 void main(){
  vec2 q=rot((v-.5)*vec2(1.77778,1.),view.w)/vec2(1.77778,1.);
  vec2 uv=q*view.z*vec2(min(1.,1./shape),min(1.,shape))+view.xy;
  vec3 c=texture2D(pic,uv).rgb;
  float l=luma(c);
  c=mix(vec3(l),c,grade.y)*grade.x*hue;
  c+=vec3(.015,.018,.023)*(1.-l)*grade.z;
  c*=1.-grade.w*(1.-smoothstep(.0,.85,v.x));
  if(optic.x>0.) {
    vec2 p=(v-sun.xy)*vec2(1.77778,1.);
    float d=length(p);
    vec3 tint=mix(vec3(1.,.55,.22),vec3(.2,.5,1.),optic.y);
    c+=tint*optic.x*(.35*exp(-d*3.8)+.7*exp(-d*15.)+.3*exp(-abs(p.y)*80.-abs(p.x)*2.));
    c+=tint*optic.x*sun.w*.12*max(0.,cos(atan(p.y,p.x)*32.+optic.z)*sin(atan(p.y,p.x)*18.+optic.z)) *exp(-d*3.);
  }
  if(optic.w>0.) {
   float r=length(v-.5);
   c*=mix(1.,1.-smoothstep(.12,.67,r),optic.w);
  }
  gl_FragColor=vec4(c,strength);
 }`,{view:0,grade:0,optic:0,sun:0,pic:null,hue:0,strength:1,shape:0},{depthTest:false,depthWrite:false,transparent:true}),-300+num)
 set(m.material,{view:[x,1-y,1/z,o.rot||0],grade:[o.ev??1,o.sat??1,o.fog||0,o.shade||0],optic:[o.flare||0,o.cold||0,rt.t*.6,o.edge||0],sun:[o.fx??.5,1-(o.fy??.5),0,o.rays||0],hue:o.tint||[1,1,1],strength:o.a??1,pic:tex[id],shape:img.width/img.height/(16/9)})
 ;(o.front?screen:scene).add(m)
}
// Two-pass anamorphic light scatter. The final pass integrates the moving shutter.
const reduce=plane(shader(vs,fs+`
 uniform sampler2D src;uniform vec2 stepUV;uniform float threshold;
 void main(){
  vec3 c=texture2D(src,v).rgb*.2;
  for(int i=1;i<5;i++){
   vec2 d=stepUV*float(i);
   c+=(texture2D(src,v+d).rgb+texture2D(src,v-d).rgb)*(.15-.02*float(i));
  }
  c=max(c-threshold,0.);
  gl_FragColor=vec4(c,1.);
 }`,{src:null,stepUV:null,threshold:0}))
const composite=plane(shader(vs,fs+`
 uniform sampler2D src,glowMap;uniform vec4 p,q;uniform vec3 lamp,focus;uniform vec2 motion;
 void main(){
  vec2 point=v-focus.xy;
  vec2 offset=point*p.x+motion+vec2(-point.y*.5625,point.x*1.77778)*p.w;
  float noise=hash(gl_FragCoord.xy+floor(q.x*30.));
  float d=dot(v-.5,v-.5);
  vec2 aberr=(v-.5)*d*focus.z;
  vec3 c=texture2D(src,v).rgb;
  c.r=mix(c.r,texture2D(src,v+aberr).r,.48);
  c.b=mix(c.b,texture2D(src,v-aberr).b,.48);
  if(abs(p.x)+abs(p.w)+length(motion)>.001){
    // Pair samples across the shutter centre. Keep equal sharpness in
    // all three channels so moving type doesn't leave magenta edges.
    vec3 exposure=vec3(0.);
    for(int i=0;i<4;i++){
     vec2 delta=offset*((float(i)+noise)*.125);
     exposure+=texture2D(src,v+delta).rgb+texture2D(src,v-delta).rgb;
    }
    c=mix(exposure*.125,c,.23);
  }
  vec3 g=texture2D(glowMap,v).rgb;
  c+=g*p.y*(1.12-c*.62);
  c=c*(1.+.07*(1.-c))-.011;
  c*=1.-q.w*d*1.97;
  c+=lamp*q.z;
  // Preserve colour in the bloom around the LEDs and bright metal.
  c=min(c,.86)+.14*(1.-exp(-max(c-.86,0.)/.14));
  c+=(noise-.5)*q.y;
  gl_FragColor=vec4(max(vec3(0.),c)*p.z,1.);
 }`,{src:null,glowMap:null,p:0,q:0,focus:0,lamp:0,motion:0}))
// A second, live view is rendered only for the frames in which the lens sees two worlds.
export const throughView = new T.WebGLRenderTarget(1600,900)
export const nearView = throughView.clone()
export let expose
export function createRenderer(canvas){
 const r=new T.WebGLRenderer({canvas,powerPreference:'high-performance',alpha:false,antialias:false,preserveDrawingBuffer:false})
 r.autoClear=false;r.setClearColor(0x010103,1)
 const main=new T.WebGLRenderTarget(1600,900), a=new T.WebGLRenderTarget(400,225,{depthBuffer:false}),b=a.clone()
 function resize(width){
  const w=Math.round(width/16)*16,h=w*9/16;r.setSize(w,h,false)
  main.setSize(w,h);throughView.setSize(w,h);nearView.setSize(w,h);a.setSize(w/4,h/4|0);b.setSize(w/4,h/4|0)
 }
 function exposeScene(target){
  r.setRenderTarget(target);r.clear();r.render(scene,cam)
  if(screen.children.length){r.clearDepth();r.render(screen,lens)}
 }
 expose=(target=throughView)=>exposeScene(target)
 function draw(){
  exposeScene(main)
  r.setRenderTarget(a);set(reduce.material,{src:main.texture,stepUV:[.0028,0],threshold:.34});r.render(reduce,lens)
  r.setRenderTarget(b);set(reduce.material,{src:a.texture,stepUV:[0,.0044],threshold:0});r.render(reduce,lens)
  r.setRenderTarget(null);set(composite.material,{src:main.texture,glowMap:b.texture,p:[rt.zoom,rt.glow,rt.fade,rt.spin],q:[rt.t,rt.grit,rt.flash,rt.vig],lamp:rt.light,focus:[...rt.center,rt.ab*8],motion:[rt.shift,rt.drift]});r.render(composite,lens)
 }
 return {r,draw,resize}
}
