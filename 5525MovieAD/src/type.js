import {T,V3,scene,screen,cam,shader,set,clip,lerp,norm,out,s,sin,cos,abs,max,min,PI,surface,tex,fs,rt,seed,resets,color} from './core'
import paths from './shapes.json'
const inkCache={}, geo={},layers=[],solids=[]
let nt=0,ns=0;resets.push(()=>{nt=ns=0})
const quad=new T.PlaneGeometry(1,1)
const glyphVS=`varying vec2 v;
void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
function glyph(text,font,tracking=0){
 const key=[text,font,tracking].join(':')
 if(inkCache[key])return inkCache[key]
 let size=Math.min(300,Math.floor(3700/(text.length*(1+tracking))))
 if(text.length>5 && font!='num')size=Math.min(size,168)
 const c=surface(1,1),ctx=c.getContext('2d',{willReadFrequently:true})
 ctx.font=size+'px '+font
 let dist=tracking*size
 const list=[...text].map(i=>ctx.measureText(i).width)
 const ww=list.reduce((a,b)=>a+b,0)+dist*(list.length-1)
 c.width=Math.ceil(ww+.42*size);c.height=Math.ceil(1.4*size);ctx.font=size+'px '+font
 let x=.21*size;let m=ctx.measureText(text);let y=(c.height+m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5
 ctx.fillStyle='white'
 ;[...text].forEach((ch,i)=>{ctx.fillText(ch,x,y);x+=list[i]+dist})
 // The shader supplies all colour. Keep only glyph coverage, including
 // the anti-aliased edges, in an R8 texture with a full mip chain.
 const pixels=ctx.getImageData(0,0,c.width,c.height).data
 const ink=new Uint8Array(c.width*c.height)
 for(let i=0;i<ink.length;i++)ink[i]=pixels[i*4+3]
 const map=new T.DataTexture(ink,c.width,c.height,T.RedFormat)
 map.flipY=true;map.generateMipmaps=true;map.anisotropy=4
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true
 return inkCache[key]={map,w:c.width/size,h:c.height/size}
}
export function words(text,size,x=0,y=0,o={}){
 if(!text||o.a<=.001)return
 const {map,w,h}=glyph(text,o.font||'sans',o.track??0)
 let n=nt++
 let m=layers[n]??=new T.Mesh(quad,shader(glyphVS,fs+`
  uniform sampler2D ink,pic;uniform vec3 tint;uniform vec4 cut;uniform vec4 shine;
  void main(){
   float a=texture2D(ink,v).r;
   float shadow=0.;
   if(shine.w>0.)shadow=shine.w*texture2D(ink,v+vec2(0.,.045),1.35).r;
   float coverage=a+(1.-a)*shadow;
   if(coverage<.005)discard;
   float k=v.x+.12*v.y;
   float grain=hash(floor(v*vec2(1750.,630.)));
   float edge=smoothstep(k-.07,k+.01,cut.x*1.36-.12+grain*.06);
   vec3 c=tint;
   if(shine.x>0.){
     vec3 t=texture2D(pic,(v-.5)*vec2(.97,1.15)+vec2(.5,.58)).rgb;
     c=mix(c,tint*(.68+.27*v.y+.48*t+grain*.085),shine.x);
     c+=shine.z*exp(-abs(k-shine.y)*17.);
   }
   if(cut.z>0.){c*=.77+grain*.28;edge*=smoothstep(.0,cut.z,grain);}
   if(cut.w>0.) c*=.76+.24*smoothstep(.015,.023,abs(v.y-.49));
   gl_FragColor=vec4(mix(vec3(.008,.012,.03),c,a/coverage),coverage*edge*cut.y);
  }`,{ink:null,pic:null,tint:0,cut:0,shine:0},{transparent:true,depthWrite:false,depthTest:false,side:T.DoubleSide,forceSinglePass:true}))
 set(m.material,{ink:map,pic:tex[o.pic||'red'],tint:o.rgb||[1,.976,.922],cut:[o.write??1,o.a??1,o.grain||0,o.slice||0],shine:[o.metal||0,o.glint||0,o.hot||0,o.shadow||0]})
 m.scale.set(w*size*(o.sx||1),h*size*(o.sy||1),1)
 m.position.set(x,y,o.z||0);m.rotation.set(o.rx||0,o.ry||0,o.rot||0,'ZYX')
 m.renderOrder=o.order??(50+n)
 ;(o.parent||screen).add(m);return m
}
export function extrude(c){
 if(geo[c])return geo[c]
 const path=new T.ShapePath()
 for(const [op,x,y,a,b,d,e] of paths[c].cmd){
  if(op==='M')path.moveTo(x,y)
  if(op==='L')path.lineTo(x,y)
  if(op==='Q')path.quadraticCurveTo(a,b,x,y)
  if(op==='C')path.bezierCurveTo(a,b,d,e,x,y)
  if(op==='Z')path.currentPath.closePath()
 }
 const shapes=path.toShapes(false)
 let g=new T.ExtrudeGeometry(shapes,{depth:7,curveSegments:12,bevelEnabled:true,bevelThickness:.48,bevelSize:.4,bevelSegments:2})
 g.translate(0,0,-7)
 return geo[c]=g
}
const dark=[.2,.35,.74]
export function spacing(text,i,space=.038,sx=1){
 const h=paths[text[0]].h,pad=space*h
 let size=0,at=0
 for(let j=0;j<text.length;j++){
   let w=paths[text[j]].w
   if(i===j)at=size+w*.5
   size+=w+pad
 }
 return (at-.5*(size-pad))*sx/h
}
export function solid(text,height,x=0,y=0,o={}){
 let ht=paths[text[0]].h,k=height/ht,pad=(o.space??.038)*ht
 let width=Array.from(text).reduce((n,c)=>n+paths[c].w+pad,0)-pad
 let cur=-width/2
 for(let i=0;i<text.length;i++){
  let ch=text[i], w=paths[ch].w, obj=ns++
  let m=solids[obj]??=new T.Mesh(undefined,shader(`varying vec3 nm,local;varying vec4 pos;varying float front;uniform vec4 optical;
    void main(){
      nm=normalize(normalMatrix*normal);
      front=normal.z;
      local=position;
      vec3 p=position;
      // Pull the counter of the flying letter open like an anamorphic lens.
      p.x+=optical.x*11.*clamp(p.x*.265,-1.,1.);
      pos=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_Position=pos;
    }`,
   fs+`varying vec3 nm,local;varying vec4 pos;varying float front;
   uniform vec3 tint,edge;uniform sampler2D picture;uniform vec4 optical;uniform vec4 info,matte;
   void main(){
    vec2 p=pos.xy/pos.w*.5+.5;
    vec3 n=normalize(nm);
    vec3 c=texture2D(picture,(p-.5)*.91+.5).rgb;
    float k=local.y/info.x+.5;
    float spec=pow(max(0.,dot(n,normalize(vec3(.4,.5,.8)))),12.);
    float line=exp(-abs(p.x+.32*p.y-info.y)*22.);
    float grain=hash(floor(local.xy*vec2(5.,9.)));
    vec3 face=tint*(.79+.13*k+.09*grain)+.18*line+spec*.18;
    face=mix(face,(.18+.86*c)*tint,matte.x);
    if(matte.y>0.){
     vec3 bronze=mix(vec3(.49,.056,.014),vec3(1.,.47,.21),smoothstep(.0,.64,k));
     float grad=smoothstep(.13,.73,k+.03*sin(p.x*22.));
     face=mix(bronze*(.89+.21*grain)+.38*c,face,grad);
     face+=.09*line+.05*cos(p.y*16.+p.x*13.+info.z*.68);
     // Soft, steady top light on the title, independent of its rotation.
     face+=(.045+.1*grad)*(1.-optical.y);
    }
    float stripe=pow(sat(.4+.55*sin(local.y*.3+local.z*.5)),3.);
    vec3 side=edge*(.12+.62*spec+.45*stripe+.38*line+.5*(n.y*.5+.5));
    if(optical.y>.001){
     // Deep brushed alloy. Overhead strip lamps repeat along the physical extrusion.
     float z=-local.z/7.;
     vec2 rail=vec2(z*13.,local.y*.13+local.x*.18);
     float line1=abs(fract(rail.x)-.5);
     float edge1=1.-smoothstep(.019,.039+fwidth(rail.x),line1);
     float band=pow(.5+.5*sin(rail.x*2.86+sin(rail.y*.89+info.z*5.5)),6.);
     float ceiling=pow(.5+.5*sin(rail.y*2.+z*3.),9.);
     float led=exp(-17.*abs(fract(z*4.5+.14)-.5));
     float lamp=pow(.5+.5*sin(local.y*.91+z*2.),10.);
     vec3 reflected=texture2D(picture,vec2(fract(p.x*.5+z*.38),fract(.73*p.y-.24*z))).rgb;
     vec3 glints=vec3(.46,.58,.71)*band*.54+reflected*.35;
     vec3 alloy=(vec3(.013,.021,.039)+glints*.65)*(1.-.69*edge1);
     alloy+=edge*(.044+edge1*.9+led*(.75+1.2*optical.z)+.35*ceiling);
     alloy+=vec3(1.,.86,.64)*(lamp*edge1+led*ceiling)*1.74;
     alloy+=vec3(.72,.86,1.)*(1.3*exp(-abs(z-.95)*31.)+.11*grain);
     side=mix(side,alloy,optical.y);
     if(matte.y<.5){
      // Reserve the brightest values for the strip light sweeping across
      // the metal. The lower edge picks up the colour of the stage.
      vec3 base=tint*(.645+.147*k+.051*grain)+.053*edge*(1.-k);
      base=mix(base,tint*(.22+.74*c),matte.x);
      face=base+.062*spec+(.135+.059*optical.z)*line;
      if(matte.z>0.){
       float reflection=smoothstep(.25,.72,k+.085*sin(p.x*12.-info.z*.73));
       face=mix(vec3(.19,.53,.86),vec3(.8,.936,1.),reflection)*(.92+.07*grain);
       face+=.17*line+vec3(.06,.08,.09)*exp(-abs(k-.94)*21.);
       side=side*vec3(.19,.26,.39)+vec3(.009,.036,.086);
      }
     }else{
      face+=edge*.055*sin(line+.013*local.y+optical.w)+(.13*line+.033*grain)*optical.z;
     }
    }
    // Classify the bevel in object space so a banked face stays a face.
    vec3 finalC=mix(side,face,smoothstep(.75,.94,abs(front)));
    if(local.z>-.05&&abs(front)<.995) finalC+=.22;
    if(matte.w>0. && abs(k-.475)<.009)discard;
    gl_FragColor=vec4(finalC,info.w);
   }`,{tint:null,edge:null,picture:null,info:0,matte:0,optical:0},{transparent:true,depthTest:true,depthWrite:true}))
  const shift=o.each?o.each(i):{}
  const angle=o.rot||0,ay=o.ry||0
  m.geometry=extrude(ch)
  m.scale.set(k*(o.sx||1)*(shift.sx||1)*(shift.scale??1),k*(shift.scale??1),k*(shift.depth||o.depth||1))
  let px=(cur+w/2)*k*(o.sx||1)+(shift.x||0)
  let py=(shift.y||0)-(ch===','?height*.46:0)
  m.position.set(x+px*cos(angle)*cos(ay)-py*sin(angle),y+px*sin(angle)*cos(ay)+py*cos(angle),(o.z||0)-px*sin(ay)+(shift.z||0))
  m.rotation.set((o.rx||0)+(shift.rx||0),ay+(shift.ry||0),angle+(shift.rot||0),'ZYX')
  m.renderOrder=o.order??10
  set(m.material,{optical:[shift.open||0,o.alloy||0,rt.beat,i],tint:shift.rgb||o.rgb||[1,.985,.935],edge:o.edge||dark,picture:tex[o.pic||'red'],info:[ht,o.glint??.65,rt.t,(o.a??1)*(shift.a??1)],matte:[o.mix||0,o.bronze||0,o.steel||0,o.slice||0]})
  ;(o.parent||screen).add(m)
  cur+=w+pad
 }
}
// Use one shared baseline for the whole line, including short glyphs like 一.
export function headline(str,size,x,y,progress=1,o={}){
 if(progress<=0||o.a<=.001)return
 const run=out(progress)
 const style={...o,rot:o.angle??.04,track:(o.spacing??1.13)-1,
  z:(o.z||0)+52*(1-run),write:clip(progress*1.07)}
 const lift=y-24*(1-run)
 words(str,size,x-1,lift-.052*size,{...style,rgb:[.055,.007,.014],a:(o.a??1)*.86})
 words(str,size,x,lift,style)
}
// The same travelling edge reveals the original calligraphy and releases
// flecks of gold from the strokes. Coordinates are local to the title.
const pen=`
 float edgeAt(vec2 uv){
  float bristle=hash(vec2(floor(uv.y*196.),floor(uv.x*14.)));
  return uv.x+.086*uv.y-.033*bristle-.024*hash(floor(uv*410.));
 }
`
let brush,filings
function signature(phase){
 if(!filings){
  const g=new T.InstancedBufferGeometry(),q=new T.PlaneGeometry(2,2)
  g.index=q.index;g.attributes=q.attributes;g.instanceCount=12300
  const mat=shader(fs+pen+`
   uniform sampler2D strokes;uniform float penTime;
   varying vec2 local;varying vec3 light;
   void main(){
    float n=float(gl_InstanceID);
    vec2 uv=fract((n+.5)*vec2(.754877666,.569840296));
    float ink=1.-textureLod(strokes,uv,0.).r;
    float k=hash(vec2(n,29.)),h=hash(vec2(n,46.)),m=hash(vec2(n,17.));
    float life=.21+.32*h;
    float age=(penTime*1.25-.096-edgeAt(uv))*.68;
    if(age<0.||age>life||ink<.64){gl_Position=vec4(-2.,0.,0.,1.);return;}
    float u=age/life;
    vec2 dir=normalize(vec2(.32+.46*m,(k-.31)*1.24));
    vec2 p=(uv-.5)*vec2(843.,260.);
    float distance=(23.+172.*m*m)*(1.-exp(-u*2.75));
    p+=dir*distance+vec2(0.,-56.*u*u);
    p+=dir*position.x*(1.+4.5*m*(1.-u))+vec2(-dir.y,dir.x)*position.y*(.78+.98*h);
    vec4 pos=vec4(p/vec2(843.,260.),0.,1.);
    vec4 eye=modelViewMatrix*pos;
    eye.z+=163.*u*(k-.39);
    gl_Position=projectionMatrix*eye;
    local=position.xy;
    light=mix(vec3(1.,.22,.035),vec3(1.,.83,.34),k)*pow(1.-u,1.62)*(.34+1.25*h);
   }`,`
   varying vec2 local;varying vec3 light;
   void main(){
    float r=dot(local,local);
    gl_FragColor=vec4(light*(exp(-3.7*r)+.19*exp(-1.7*r)),1.);
   }`,{strokes:tex.brush,penTime:0},{transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending})
  filings=new T.Mesh(g,mat);filings.frustumCulled=false;filings.renderOrder=93
 }
 set(filings.material,{penTime:phase})
 filings.position.copy(brush.position);filings.scale.copy(brush.scale);filings.rotation.copy(brush.rotation)
 screen.add(filings)
}
export function title(t,idle=false){
 const f=idle?1:out(t/1.6),a=idle?1:s(t,-.08,.24)
 const center=idle?100:45, scale=idle?1:1.08
 const phase=idle?(t*.165)%3-1:t*.35-.28
 const z=idle?8*sin(t*.43):500*(1-f)-t*4
 solid('5525',278*scale,0,center,{z,rot:.046,ry:idle?-.04*sin(t*.34):-.52*(1-f),sx:1.39,space:.024,bronze:1,depth:1.2,edge:[.9,.095,.042],pic:'red',rgb:[1,.89,.78],mix:.34,glint:phase,a,each:i=>({x:((i-1.5)*72+10)*(1-f),y:105*(1-f)*(i%2-.5),ry:-.12-.3*(1-f),rot:-.075})})
 const top=idle?1:s(t,.3,1)
 words('五月天',58*scale,-52,center+194*scale,{z,rot:.018,track:.17,a:top,metal:.28,glint:phase,hot:.3})
 words('大电影',26*scale,122*scale,center+193*scale,{z,rot:.018,track:.2,a:top})
 const progress=idle?1:clip((t-.71)/.85)
 brush??=new T.Mesh(quad,shader(glyphVS,fs+pen+`
 uniform sampler2D pic;uniform vec2 phase;
 void main(){
 float k=1.-texture2D(pic,v).r;
 float shadow=1.-texture2D(pic,v+vec2(.005,.03)).r;
 float delta=phase.x*1.25-.096-edgeAt(v);
 float a=smoothstep(-.076,.048,delta);
 vec3 tint=vec3(1.,.965,.87)+.14*exp(-20.*abs(v.x-phase.y));
 float tip=exp(-11.*abs(delta))*(1.-smoothstep(.88,1.,phase.x));
 tint=mix(tint,vec3(1.,.56,.083),tip)+vec3(.51,.31,.09)*tip*tip;
 gl_FragColor=vec4(mix(vec3(.12,.001,.0),tint,k),a*max(k,shadow*.95));}`,
 {pic:tex.brush,phase:null},{transparent:true,depthTest:false,depthWrite:false}))
 set(brush.material,{phase:[progress,phase]})
 brush.scale.set(843*scale,260*scale,1);brush.position.set(45,center-172*scale,z+5);brush.rotation.z=.063
 brush.renderOrder=92;screen.add(brush)
 if(!idle&&t>.69&&t<2.23)signature((t-.71)/.85)
}
