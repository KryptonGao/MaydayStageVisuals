import * as T from 'three'
import {clamp,ease,CUT} from './score.js'
const {sin,cos,PI}=Math
const point=(x,y,z)=>new T.Vector3(x,y,z)
function studio(renderer){
  // A high dynamic range light box for metallic edges and cockpit windows.
  const w=512,h=256, data=new Float32Array(w*h*4)
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    const a=x/w,v=y/h
    let strip= (Math.abs(v-.65)<.013 || Math.abs(v-.37)<.009) && a%.25<.184 ? 1.75 : 0
    strip+=Math.abs(a%.18-.055)<.004 && Math.abs(v-.535)<.09?4.1:0
    let b=.023+Math.max(0,v-.5)*.7+Math.exp(-Math.pow((v-.54)*24,2))*.58
    data.set([strip+b*.49,strip+b*.75,strip+b*1.1,1],4*(y*w+x))
  }
  const tex=new T.DataTexture(data,w,h,T.RGBAFormat,T.FloatType)
  tex.mapping=T.EquirectangularReflectionMapping;tex.needsUpdate=true
  const gen=new T.PMREMGenerator(renderer), target=gen.fromEquirectangular(tex)
  gen.dispose();tex.dispose()
  return target.texture
}
// A sliding platform and telescoping flight of stairs deploy from the passenger hatch.
function airstairs(scene){
  const base=new T.Group(), flight=new T.Group()
  scene.add(base);base.add(flight)
  const metal=new T.MeshStandardMaterial({color:0x647895,roughness:.31,metalness:.58})
  const dark=new T.MeshStandardMaterial({color:0x171d32,roughness:.48,metalness:.25})
  const neon=new T.MeshBasicMaterial({color:new T.Color(1.6,2.35,3.8)})
  const bulb=new T.PointLight(0xffce85,0,6,2)
  bulb.position.set(2.6,1.3,0)
  base.add(bulb)
  const boxGeo=new T.BoxGeometry(1,1,1)
  function box(parent,mat,w,h,d,x,y,z,angle=0){
    const item=new T.Mesh(boxGeo,mat)
    item.scale.set(w,h,d)
    item.position.set(x,y,z)
    item.rotation.z=angle
    parent.add(item)
    return item
  }
  const landing=new T.Group()
  base.add(landing)
  box(landing,metal,2.8,.13,1.84,1.4,-.065,0)
  for(const k of [-1,1]){
    box(landing,metal,.071,1.06,.06,2.65,.53,.89*k)
    box(landing,neon,1.82,.046,.059,1.91,1.06,.89*k)
  }
  flight.rotation.y=-.38
  const distance=6.8,drop=4.1,count=21
  const treads=new T.InstancedMesh(boxGeo,dark,count)
  const strips=new T.InstancedMesh(boxGeo,neon,count)
  const posts=new T.InstancedMesh(boxGeo,metal,2*count)
  flight.add(treads,strips,posts)
  const part=new T.Object3D()
  function instance(mesh,i,x,y,z,w,h,d){
    part.position.set(x,y,z)
    part.scale.set(w,h,d)
    part.updateMatrix()
    mesh.setMatrixAt(i,part.matrix)
  }
  for(let n=0;n<count;n++){
    const a=(n+.5)/count
    instance(treads,n,distance*a,-drop*a,0,.33,.2,1.68)
    instance(strips,n,distance*a+.171,-drop*a+.058,0,.024,.052,1.67)
    for(let k=0;k<2;k++)instance(posts,n*2+k,distance*a,-drop*a+.51,(k-.5)*1.76,.033,1.15,.034)
  }
  const length=Math.hypot(distance,drop),angle=-Math.atan2(drop,distance)
  for(const k of [-1,1]){
    box(flight,metal,length,.31,.12,distance/2,-drop/2-.15,.9*k,angle)
    box(flight,neon,length,.073,.085,distance/2,-drop/2+1.07,.9*k,angle)
  }
  return function deploy(offset,opening,extension){
    base.visible=opening>0
    if(!base.visible)return
    base.position.set(2.02,-3.4,20.5+offset)
    landing.scale.x=opening
    bulb.intensity=opening*7
    flight.position.x=2.8*opening
    flight.visible=extension>0
    flight.scale.set(Math.max(.001,extension),Math.max(.001,extension),1)
  }
}
// A side-on arrival and the overhead flypast lead into the locked frontal shot.
const SIDE=[152,.4,0,.4,16.5]
// Keep the forward fuselage in proportion to the full span with a long lens.
const FRONT=[0,.55,92,-.08,22.93]
const POSTER=[0,-3,70,1.18,32.25]
const STOP=105.5
function taxiIn(time){
  const u=clamp((time-CUT)/(STOP-CUT))
  // Start at taxi speed and ease to rest, without reversing or overshooting.
  // The near tailplane projects beyond the body. Offset the parked jet to center its silhouette.
  return 1.30-76.72*(1-u)**3*(1+1.49*u)
}
// Integral of a smoothstep velocity ramp, including travel at full speed.
function travel(t,start,duration){
  const u=clamp((t-start)/duration)
  return duration*u**3*(1-.5*u)+Math.max(0,t-start-duration)
}
export function flyPast(time){
  // Keep the lettered section in slow motion. Most of the speed change
  // happens in the short bursts at the nose and the tail, on the Live clock.
  const dt=time-131.54, a=Math.abs(dt)
  const slow=3.3, cruise=12.25
  const burst=dt<0 ? (112-cruise)*travel(a,2.13,.48)
                   : (116-cruise)*travel(a,1.79,.61)
  return Math.sign(dt)*(slow*a+(cruise-slow)*travel(a,0,2.1)+burst)
}
export function setupJet(scene,camera,renderer,jet){
  scene.environment=studio(renderer)
  const light=(hex,x,y,z)=>{
    const l=new T.DirectionalLight(hex,1)
    l.position.set(x,y,z)
    scene.add(l);return l
  }
  const sky=new T.HemisphereLight(0xe6ebff,0x413778,1)
  const key=light(0xffebdf,7,12,18), rim=light(0x4060ff,-8,4,-13), fill=light(0x1535fa,0,-4,9)
  const overhead=new T.PointLight(0xe8f2ff,0,23,2)
  overhead.position.set(-3,7,41)
  scene.add(overhead)
  const work=new T.PointLight(0x9fcfff,0,46,2)
  const sun=new T.PointLight(0xff3430,0,40,2)
  // Translucent contact patches keep the wheels anchored as perspective changes.
  const shade=new T.Group(),shadowCanvas=document.createElement('canvas')
  shade.name='Ground shadows'
  shadowCanvas.width=128;shadowCanvas.height=128
  const c=shadowCanvas.getContext('2d')
  const brush=c.createRadialGradient(64,64,0,64,64,64)
  brush.addColorStop(0,'#000010ff');brush.addColorStop(.38,'#000010b5');brush.addColorStop(1,'#00001000')
  c.fillStyle=brush;c.fillRect(0,0,128,128)
  const shadowTex=new T.CanvasTexture(shadowCanvas)
  function patch(x,z,w,l,strength){
    const blob=new T.Mesh(new T.PlaneGeometry(w,l),new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false,opacity:strength}))
    blob.position.set(x,-7.51,z);blob.rotation.x=-PI/2;blob.userData.power=strength;shade.add(blob)
  }
  for(const k of [-1,1]){
    patch(k*2.24,-6.23,4,5.2,.92)
    patch(k*5.67,-1.8,4,5.2,.92)
    patch(k*13,4,10,15,.47)
    patch(k*26,-2.2,9,16,.46)
  }
  patch(0,27.23,3.6,4,.94);patch(0,0,22,88,.84);patch(0,0,77,26,.47)
  scene.add(shade)
  const jetGroup=jet.group
  scene.add(jetGroup,sky,work,sun)
  const deploy=airstairs(scene)
  const stencil=jetGroup.getObjectByName('Belly stencil')
  function frame(view){
    const [x,y,z,targetY,fov]=view
    camera.position.set(x,y,z)
    camera.lookAt(0,targetY,0)
    camera.fov=fov
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  return function draw(s){
    const {t,gear:g,amp,kick,light,flash,taxi,cover,lift}=s
    const step=(a,b)=>ease(a,b,t)
    const landing=g===1?0:t>=393.39?1:1-step(314,319.9)
    const power=clamp(.1+.32*amp+.26*step(146,204)+.25*taxi+.18*kick)
    const side=g===0
    const flyover=g===1
    camera.up.set(0,flyover?0:1,flyover?1:0)
    if(flyover)frame([0,-23,0,0,54])
    else frame(cover?POSTER:side?SIDE:FRONT)
    const offset=side?taxiIn(t):flyover?flyPast(t):0
    jetGroup.position.set(0,0,offset)
    // The camera follows the jet. Lower the ground with the runway in
    // scene.glsl, converting its screen displacement at the wing roots to metres.
    // Ground contact ends well before the landing gear starts retracting.
    const drop=g===2 ? lift*.493*2*camera.position.z/camera.projectionMatrix.elements[5] : 0
    const contact=1-ease(0,.085,lift)
    shade.position.set(0,-drop,offset)
    shade.visible=(side||g===2)&&contact>0
    shade.children.forEach(p=>{
      p.material.opacity=p.userData.power*contact
      p.scale.setScalar(1+.4*(1-contact))
    })
    const door=side?step(105.62,107.64):0
    deploy(offset,door,step(107.18,109.92))
    jet.update(t,power,door,landing)
    if(stencil)stencil.visible=flyover

    // Lights follow the score independently of the aircraft and the lens.
    work.position.set(14*sin(t*.82),7+4*cos(t*.79),39)
    sun.position.set(25*cos(t*.77),-8,17*sin(t*.6)+11)
    key.position.set(9*cos(t*.44)-4,17,9);key.color.setHex(0xfffbf6)
    fill.position.set(-2,-6,3)
    overhead.intensity=side||flyover?0:73+20*amp+13*kick
    rim.position.set(15*sin(t*.36),6+3*sin(t*1.03),-8)
    sky.color.setHex(0xe1ebff);sky.groundColor.setHex(light)
    fill.color.setHex(light);rim.color.setHex(0x5ab3ff)
    sun.color.setHex(0xfa1978);work.color.setHex(0x95cbff)
    scene.environmentIntensity=.42
    sky.intensity=.64;key.intensity=1.16+.12*amp+flash
    fill.intensity=1.5+.95*kick;rim.intensity=3.3
    work.intensity=80+90*kick;sun.intensity=73+46*amp
    if(side){
      // Neutral apron floodlights keep the ivory and earth gold readable
      // while the blue rim and the moving beacons pick up the runway colours.
      key.position.set(14,9,12);key.color.setHex(0xf4f4ff)
      key.intensity=1.57+.24*amp;fill.position.set(7,-3,-12)
      fill.color.setHex(0xb7d1ff);fill.intensity=1.12;rim.intensity=5.3
      rim.position.set(-12,8,-9)
      sky.intensity=.52;sky.groundColor.setHex(0xff9d99)
      work.position.set(9.8,-5,26+3*sin(t*.8));work.intensity=48+27*kick
      work.color.setHex(0xffbe75)
      sun.position.set(14,7,22+14*sin(t*.34));sun.intensity=125+75*amp
      sun.color.setHex(0x6097ff)
    }else if(flyover){
      key.position.set(9,-5,4);key.intensity=.86
      fill.position.set(0,-10,0);fill.intensity=.53
      sky.intensity=.13;scene.environmentIntensity=.26
      sun.position.set(8,-9,3);work.position.set(-7,-8.5,2)
      sun.intensity=98;work.intensity=95;rim.intensity=2.4
      rim.position.set(-8,4,-13)
    }else if(t<197.54){
      key.color.setHex(0xffe9df);key.intensity=.87+.55*kick
      rim.color.setHex(light);rim.intensity=4.7
      sky.intensity=.55;fill.intensity=1.9+.8*amp
      work.color.setHex(0xffd5f4);work.intensity=62
      sun.color.setHex(light);sun.intensity=235*(.3+kick)
    }else if(g===3){
      rim.color.setHex(light);rim.intensity=5;sky.intensity=.73
      key.intensity=1.49;fill.intensity=1.3+amp
      sun.color.setHex(light);sun.intensity=175+120*amp;scene.environmentIntensity=.64
    }else if(cover){
      key.intensity=1.31;fill.intensity=1.43;sky.intensity=.74
      rim.position.set(-10,14,-2)
      work.intensity=94;sun.intensity=171
    }else{
      key.intensity=1.35+.31*amp;rim.color.setHex(light)
      rim.intensity=5.1;fill.intensity=1.53+amp
      work.intensity=108+81*amp
      sun.color.setHex(t<255.82?0xff215a:0x662aff);sun.intensity=165+110*kick
    }
    const base=point(0,-7.5-drop,27.23).project(camera)
    const aft=point(0,-7.5-drop,-6.23).project(camera)
    return {floor:base.y*.5+.5, rear:aft.y*.5+.5}
  }
}
