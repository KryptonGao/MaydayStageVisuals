import * as T from 'three'
import {createJet} from './plane.js'
import {setupJet,flyPast} from './camera.js'
import {score,cities,ease} from './score.js'
import sceneCode from './scene.glsl'
import apron from '../media/plate3.jpg'
import home from '../media/plate4.jpg'
const vertex='varying vec2 v; void main(){ v=uv;gl_Position=vec4(position.xy,0.,1.); }'
function randomTile(){
  let seed=17
  const data=new Uint8Array(256*256)
  for(let i=0;i<data.length;i++) {
    seed=Math.imul(seed,1664525)+1013904223|0
    data[i]=seed>>>24
  }
  const noise=new T.DataTexture(data,256,256,T.RedFormat)
  noise.wrapS=noise.wrapT=T.RepeatWrapping
  noise.magFilter=noise.minFilter=T.LinearFilter
  noise.needsUpdate=true
  return noise
}
const down=`varying vec2 v;
uniform sampler2D source;
uniform vec2 stride;
uniform float threshold;
void main(){
  vec2 a=stride*vec2(1.,-1.);
  vec3 col=(texture2D(source,v+stride).rgb+texture2D(source,v-stride).rgb+
    texture2D(source,v+a).rgb+texture2D(source,v-a).rgb)*.25;
  float b=max(col.r,max(col.b,col.g));
  col=col*min(max(b-threshold,0.),1.75)/max(b,.001);
  gl_FragColor=vec4(col,1.);
}`
// Exponential motion blur along the flight path. Each pass combines five
// adjacent intervals, so four passes cover 625 samples without any gaps.
const sweep=`varying vec2 v;
uniform sampler2D source;
uniform float stride,attenuation,taper,crop;
void main(){
  vec2 uv=vec2(v.x,v.y*crop);
  vec4 sum=vec4(0.);
  float total=0.,weight=1.;
  for(int i=0;i<5;i++){
    vec4 sampleColor=texture2D(source,uv);
    if(crop<1.){
      // Diffuse the edges across the slipstream, keeping bright glints.
      vec2 dx=vec2(.0028,0.);
      sampleColor=sampleColor*.4+
        (texture2D(source,uv-dx)+texture2D(source,uv+dx))*.23+
        (texture2D(source,uv-2.*dx)+texture2D(source,uv+2.*dx))*.07;
    }
    sum+=sampleColor*weight;
    total+=weight;
    uv.y+=stride;
    uv.x=.5+(uv.x-.5)*taper;
    weight*=attenuation;
  }
  gl_FragColor=sum/total;
}`
const present=`varying vec2 v;
uniform sampler2D film,small,mediumGlow,wideGlow,ambientGlow;
uniform float fade,glare,seconds,front;
vec3 color(vec3 x){
  // Smooth highlight roll-off, with a long shoulder for strobe hits.
  return clamp(x*(1.86*x+.123)/(x*(1.85*x+.82)+.122),0.,1.);
}
vec3 sampleFour(sampler2D im,vec2 p,float d){
  vec2 u=vec2(d,.0),w=vec2(.0,d*1.778);
  return (texture2D(im,p+u).rgb+texture2D(im,p-u).rgb+texture2D(im,p+w).rgb+texture2D(im,p-w).rgb)*.25;
}
void main(){
  vec2 q=v-.5;
  vec3 original=texture2D(film,v).rgb;
  vec3 bloom=sampleFour(small,v,.0018)*.23+sampleFour(mediumGlow,v,.0048)*.25
    +sampleFour(wideGlow,v,.011)*.38+sampleFour(ambientGlow,v,.023)*.51;
  vec3 rgb=original+bloom*(.53+glare*.26);
  rgb+=vec3(.00005,.00008,.0003);
  rgb*=1.06-.86*dot(q,q);
  rgb*=1.-front*(.8*smoothstep(.73,1.,v.y)+.62*(1.-smoothstep(.0,.27,v.y)));
  rgb=color(rgb*.84); rgb=mix(vec3(dot(rgb,vec3(.22,.67,.11))),rgb,1.12);rgb=max(vec3(.0),rgb-.0033);
  rgb=pow(rgb,vec3(.45455));
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy+fract(seconds*17.)*287.,vec2(.06711056,.00583715))));
  vec3 finalLight=(rgb+(grain-.5)*.017)*fade;
  if((seconds>193.48 && seconds<197.56) || (seconds>269.33 && seconds<271.3)){
    float d=q.y+.342+.07*abs(q.x);
    float rail=.32*exp(-abs(d)*128.)+.62*exp(-abs(d)*444.);
    float aim=q.x+.07*sin(seconds*4.)+q.y*.34*sin(seconds*3.);
    float pattern=abs(fract(aim*16.)-.5);
    float top=smoothstep(-.35,.56,q.y);
    float fog=.06*top+.11*top*exp(-pattern*11.);
    float chute=pow(abs(sin(48.*q.x)),27.)*exp(-abs(d)*61.);
    finalLight+=vec3(.53,.77,1.)*(rail+fog+chute*.58)*(1.-fade);
  }
  gl_FragColor=vec4(finalLight,1.);
}`
export async function setup(canvas){
  const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance'})
  renderer.setClearColor(0,0)
  const half=renderer.extensions.has('EXT_color_buffer_float')
  function target(hasDepth=false,msaa=hasDepth){
    const rt=new T.WebGLRenderTarget(16,9,{
      depthBuffer:hasDepth,type:half?T.HalfFloatType:T.UnsignedByteType,samples:msaa?Math.min(2,renderer.capabilities.maxSamples):0
    })
    return rt
  }
  const airplane=target(true),film=target(),glows=[target(),target(),target(),target()]
  const longView=new T.PerspectiveCamera()
  const path=target(true,false),sweeps=[target(),target()],trail=target()
  const jet=createJet(),scene=new T.Scene(),camera=new T.PerspectiveCamera(32,16/9,.7,320)
  const pose=setupJet(scene,camera,renderer,jet)
  const texLoader=new T.TextureLoader()
  // esbuild bundles the JPEGs as data URLs so both pages play from file://.
  const routes=cities.map(([,id])=>require('../media/cities/'+id+'.jpg'))
  const [apronPlate,homePlate,...cityPlates]=await Promise.all([apron,home,...routes].map(async url=>{
    const tex=await texLoader.loadAsync(url)
    tex.colorSpace=T.SRGBColorSpace
    return tex
  }))
  // Decode once, but keep only the active and adjacent shots in video memory.
  const resident=new Set()
  function flightPlate(s){
    const id=s.cityId
    const upcoming=id<0 && s.t>322 && s.t<cities[0][0]
    for(const i of resident){
      if(id>=0 ? Math.abs(i-id)<=1 : upcoming && i===0)continue
      cityPlates[i].dispose()
      resident.delete(i)
    }
    if(id>=0)resident.add(id)
    const next=id+1
    if((upcoming||s.pass>.55)&&next<cityPlates.length&&!resident.has(next)){
      renderer.initTexture(cityPlates[next])
      resident.add(next)
    }
    return id>=0 ? cityPlates[id] : s.gear===0 ? apronPlate : homePlate
  }
  const screen=new T.Mesh(new T.PlaneGeometry(2,2))
  screen.frustumCulled=false
  const ortho=new T.OrthographicCamera(-1,1,1,-1,0,2)
  const make=(code,values)=>{
    const uniforms={}
    for(const name in values)uniforms[name]={value:values[name]}
    return new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,vertexShader:vertex,fragmentShader:code})
  }
  const compose=make(sceneCode,{
    t:0,amp:0,kick:0,open:0,cold:0,taxi:0,lift:0,pass:0,dir:1,flash:0,floorY:0,rearY:0,beat:0,
    mode:0,veil:0,anchor:0,cover:false,tint:new T.Color(),jet:airplane.texture,plate:null,noiseMap:randomTile(),
    afterglow:trail.texture,shutter:sweeps[1].texture,trailStrength:0
  })
  const expose=make(sweep,{source:null,stride:0,attenuation:0,taper:1,crop:1})
  const blur=make(down,{source:null,stride:new T.Vector2(),threshold:0})
  const finish=make(present,{film:film.texture,small:glows[0].texture,mediumGlow:glows[1].texture,
    wideGlow:glows[2].texture,ambientGlow:glows[3].texture,fade:1,glare:0,seconds:0,front:0})
  function pass(shader,dest){
    screen.material=shader
    renderer.setRenderTarget(dest)
    renderer.render(screen,ortho)
  }
  // The upward shot moves strictly along screen Y. Keep two frame heights
  // above the crop so the streak continues after the tail leaves the frame.
  function renderTrail(time){
    longView.copy(camera)
    longView.setViewOffset(16,9,0,-18,16,27)
    renderer.setRenderTarget(path)
    renderer.render(scene,longView)
    const h=2*Math.abs(camera.position.y)/camera.projectionMatrix.elements[5]
    const length=(flyPast(time)-flyPast(time-.37))/h
    const u=expose.uniforms
    let src=path
    for(let i=0;i<4;i++){
      const last=i===3, fraction=5**i/625
      const dst=last?trail:sweeps[i%2]
      u.source.value=src.texture
      u.stride.value=length*fraction/3
      u.attenuation.value=Math.exp(-4.45*fraction)
      u.taper.value=Math.exp(.16*length*fraction)
      u.crop.value=last?1/3:1
      pass(expose,dst)
      src=dst
    }
  }
  let width=0
  function size(limit=2560){
    const w=Math.max(480,Math.round(Math.min(limit,canvas.clientWidth*devicePixelRatio)/16)*16)
    if(width===w)return
    width=w; const h=w*9/16
    renderer.setSize(w,h,false)
    airplane.setSize(w,h);film.setSize(w,h)
    const tw=Math.min(768,w/2),th=Math.ceil(tw*9/16)
    trail.setSize(tw,th)
    for(const layer of [path,...sweeps])layer.setSize(tw,th*3)
    glows.forEach((rt,i)=>rt.setSize(Math.ceil(w/2**(i+1)),Math.ceil(h/2**(i+1))))
  }
  function render(time,cover=false){
    const s=score(time,cover)
    const strength=s.gear===1 ? ease(133.32,133.69,time)*(1-ease(133.93,134.26,time)) : 0
    const floorY=pose(s)
    if(strength>0)renderTrail(time)
    renderer.setRenderTarget(airplane)
    renderer.render(scene,camera)
    const u=compose.uniforms
    u.trailStrength.value=strength
    for(const name in s)if(u[name])u[name].value=s[name]
    u.mode.value=s.gear
    u.tint.value.setHex(s.light)
    u.plate.value=flightPlate(s)
    u.floorY.value=floorY.floor;u.rearY.value=floorY.rear
    pass(compose,film)
    let previous=film
    for(let i=0;i<glows.length;i++){
      blur.uniforms.source.value=previous.texture
      blur.uniforms.stride.value.set(.83/previous.width,.83/previous.height)
      blur.uniforms.threshold.value=i===0?.69:0
      pass(blur,glows[i])
      previous=glows[i]
    }
    const f=finish.uniforms
    f.fade.value=s.blackout;f.seconds.value=s.t;f.glare.value=s.amp+s.flash;f.front.value=cover?1:0
    pass(finish,null)
  }
  size()
  // Compile the trail pass and allocate its targets before playback starts.
  pose(score(133.75))
  renderTrail(133.75)
  return {size,render}
}
