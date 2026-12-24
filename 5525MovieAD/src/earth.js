import * as T from 'three'

const rad = Math.PI / 180
const V = T.Vector3
const smooth = (start, end, t) => T.MathUtils.smoothstep(t, start, end)

// The sky and the surface use the same view ray and limb angle. Earth radius = 1.
const light = /* glsl */ `
  uniform vec3 sun;
  uniform vec3 right;
  uniform vec3 up;
  uniform float epoch;
  uniform float exposure;
  uniform float pulse;
  uniform float sunrise;

  float square(float x) { return x*x; }
  vec3 finish(vec3 c) {
    // Shoulder for the luminous limb and the sun. Values supplied in display space.
    c = max(c * exposure, vec3(0.0));
    c = c / pow(1.0 + c*c*c, vec3(1.0 / 3.0));
    return c;
  }
  vec3 solar(vec3 ray) {
    vec3 d = ray - sun;
    float r = length(d);
    float x = abs(dot(d,right));
    float y = abs(dot(d,up));
    float lens = exp(-r*3.8) * 0.087 + exp(-r*12.0)*0.29 + exp(-r*53.0)*1.02;
    float flare = exp(-y * 530.0 - x*4.9) * 0.25 + exp(-y*110.0 - x*8.0)*0.12;
    return sunrise * (
       vec3(1.0,0.62,0.38)*lens + vec3(0.80,0.80,1.0)*flare +
       vec3(1.3,1.1,0.86)*(2.5*exp(-r*204.0) + 2.0*(1.0-smoothstep(.003,.007,r)))
    );
  }
  vec3 air(float d) {
    // d measures angular distance along the limb from the rising sun.
    return vec3(0.012,0.038,0.145) + vec3(0.15,0.52,0.90)*exp(-2.45*d)
         + vec3(0.74,0.62,0.47)*exp(-7.0*d)*(.44+.56*sunrise);
  }
`

const skyFrag = /* glsl */ `
  ${light}
  varying vec3 direction;
  void main(){
    vec3 ray = normalize(direction);
    float miss = max(0.0, length(cross(cameraPosition, ray)) - 1.0);
    float d = distance(ray,sun);
    float lightFalloff = exp(-miss*84.0);
    vec3 base = vec3(.005,.009,.02) + vec3(.012,.028,.062)*exp(-miss*3.3);
    vec3 c = base + air(d)*(.08*exp(-miss*13.0)+.29*lightFalloff+.66*exp(-miss*268.0));
    c += vec3(.17,.30,.40) * (.3+.7*exp(-d*2.)) * exp(-square((miss-.001)/.0026));
    c += solar(ray);
    gl_FragColor = vec4(finish(c),1.);

  }
`

const earthFrag = /* glsl */ `
  ${light}
  uniform sampler2D night;
  uniform sampler2D clouds;
  uniform vec3 anchor;
  uniform float arrival;
  varying vec3 vWorld;
  varying vec2 uv0;
  float hash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(.1031,.1030,.0973));
    p3 += dot(p3,p3.yzx + 33.33);
    return fract((p3.x + p3.y)*p3.z);
  }
  void main() {
    vec3 n = normalize(vWorld);
    vec3 ray = normalize(vWorld-cameraPosition);
    float nv = max(dot(n,-ray),0.0);
    float dist = distance(ray,sun);
    float nl = dot(n,sun);
    float atm = pow(1.0-nv,3.9);
    // Use the red channel for VIIRS lights. The blue channel separates land from water.
    vec3 texel = texture2D(night,uv0).rgb;
    float land = smoothstep(.083,.175,texel.b);
    float energy = max(texel.r-.38*texel.b-.016,0.);
    float spill = max(texture2D(night,uv0,2.1).r-.080,0.);
    float scatter = max(texture2D(night,uv0,4.5).r-.09,0.);
    float grain = hash(floor(uv0*vec2(49152.,24576.)));
    float windows = mix(1.,0.55+1.1*grain,1.0-smoothstep(.0,.00015,fwidth(uv0.x)));
    float glow = pow(energy,.78)*1.94*windows;
    vec3 city = vec3(1.,.66,.30)*(glow + spill*.63 + scatter*.46);
    city += vec3(.50,.65,.69)*square(glow)*.44;
    // Evaluate cloud parallax on a second curved shell.
    vec3 p = normalize(n - ray*(sqrt(nv*nv+.0050)-nv));
    vec2 uvCloud = vec2(.5-atan(p.z,p.x)*.15915494 + epoch*.00034, .5+asin(p.y)*.31830989);
    float layer = texture2D(clouds,uvCloud).r;
    float high = texture2D(clouds,uvCloud*vec2(4.,2.)+vec2(.24,.16)).r;
    float haze = smoothstep(.06,.97,layer*.84+high*.19);
    float lit = smoothstep(-.23,.06,nl);
    vec3 c = mix(vec3(.007,.022,.055),vec3(.035,.059,.092),land);
    c += vec3(.018,.034,.060)*land*(texel.b*5.5);
    c += city*(1.-haze*.42)*(.93+pulse*.16)*(1.0-atm*.66);
    c += vec3(.19,.35,.54)*lit*(.07+.44*land);
    c += haze*(vec3(.055,.085,.134)+vec3(.32,.40,.53)*lit+.092*high);
    // Forward scatter in the lower atmosphere and a narrow upper blue shell.
    c += air(dist)*(.48*atm+.52*pow(1.-nv,15.0))*(.70+.55*lit);
    c += vec3(.16,.28,.42)*exp(-nv*36.)*(.3+.7*exp(-dist*2.));
    c += solar(ray);
    // The light travels over the curved ground, foreshortening at the limb.
    if(arrival>-.13 && arrival<1.8) {
      float d=length(n-anchor);
      float k=smoothstep(-.13,.05,arrival)*(1.-smoothstep(1.12,1.8,arrival));
      float ripple=fract(arrival*1.17);
      float rim=exp(-abs(d-.056*ripple)/max(.00046,fwidth(d)))*(1.-ripple);
      c+=vec3(1.,.51,.13)*k*(rim*1.4+4.*exp(-d*258.)+.56*exp(-d*48.));
    }
    gl_FragColor = vec4(finish(c),1.);

  }
`

function makeStars(uniforms, rand) {
  const positions = [], magnitudes = []
  for (let i=0; i<14200; i++) {
    const az = rand()*Math.PI*2
    const ny = rand()*2-1
    const r = Math.sqrt(1-ny*ny)
    const radius = 29+rand()*28
    positions.push(Math.cos(az)*r*radius,ny*radius,Math.sin(az)*r*radius)
    magnitudes.push(.09 + .85*Math.pow(rand(),5),rand(),rand())
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('mag',new T.Float32BufferAttribute(magnitudes,3))
  const mat = new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute vec3 mag;
      uniform float epoch;
      uniform float exposure;
      varying vec3 light;
      void main(){
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
        gl_PointSize = 1.25+mag.x*2.6;
        light = mix(vec3(.50,.72,1.),vec3(1.,.91,.8),mag.y)*mag.x*
          (.63+.13*sin(epoch*2.3+mag.z*32.))*exposure;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 light;
      void main(){
        vec2 a = gl_PointCoord-.5;
        vec3 c = light*exp(-dot(a,a)*13.);
        gl_FragColor=vec4(c,1.);

      }
    `
  })
  return new T.Points(geometry,mat)
}

function basis(lon,lat) {
  const a = lon*rad, b = lat*rad
  const outward = new V(Math.cos(a)*Math.cos(b),Math.sin(b),-Math.sin(a)*Math.cos(b))
  const east = new V(-Math.sin(a),0,-Math.cos(a))
  const north = new V().crossVectors(outward,east)
  return {outward,east,north}
}

// All the streaks use one draw call. They are light trails in orbit, not a route map.
function makeOrbits(uniforms) {
  const geo = new T.BufferGeometry()
  const pos = [], e1 = [], e2 = [], timing = [], style = [], index = []
  const segments = 196
  function comet(lon,lat,tilt,height,pass,speed,length,brightness,width) {
    const {outward,east,north} = basis(lon,lat)
    const tangent = east.multiplyScalar(Math.cos(tilt*rad)).addScaledVector(north,Math.sin(tilt*rad))
    const start = pos.length/3
    for(let i=0; i<=segments; i++){
      for(const side of [-1,1]) {
        // Slightly denser sampling toward the glowing head.
        const s = Math.pow(i/segments,1.45)
        pos.push(.055-s*(length+.055),side,0)
        e1.push(...outward.toArray())
        e2.push(...tangent.toArray())
        timing.push(pass,speed,length,height)
        style.push(brightness,width)
      }
      const k = start+2*i
      if (i<segments) index.push(k,k+1,k+2,k+1,k+3,k+2)
    }
  }
  comet(101,22,12, .024,1.34,.78,1.24,1.12,.66)
  comet(112,22,24, .062,2.98,.88,1.46,1.02,.73)
  comet(115,35,-15,.095,4.16,.93,1.8, .85,.88)
  comet(116,20,25,.14,5.55,1.07,2.26,1.10,.9)
  comet(113,24,26,.137,5.67,1.07,2.25,.45,.62)
  comet(116,30,13,.22,6.82,.94,2.84,.84,.85)
  comet(124,39,-23,.08,7.87,.90,2.58,.85,.73)
  comet(121,9,29,.27,8.53,1.13,3.07,1.12,1.08)
  comet(121,8,30,.267,8.59,1.13,2.88,.53,.57)
  comet(119,6,30,.27,8.66,1.13,2.54,.32,.44)
  comet(123,14,5,.19,9.49,.88,2.54,.89,.87)
  comet(139,27,-19,.114,10.95,.88,2.14,1.13,.91)
  comet(151,14,20,.085,12.02,.73,1.91,1.03,.83)
  comet(147,12,-7,.037,12.93,.84,.52,.90,.78)
  for (const [name,values,size] of [['position',pos,3],['base',e1,3],['axis',e2,3],['timing',timing,4],['style',style,2]])
    geo.setAttribute(name,new T.Float32BufferAttribute(values,size))
  geo.setIndex(index)
  const mat = new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false,
    uniforms,
    vertexShader: /* glsl */ `
      uniform float epoch;
      attribute vec3 base;
      attribute vec3 axis;
      attribute vec4 timing;
      attribute vec2 style;
      varying vec4 ribbon;
      void main() {
        float elapsed = epoch-timing.x;
        float along = elapsed*timing.y+position.x;
        float alpha = smoothstep(-2.5,-1.2,elapsed*timing.y)
                    * (1.-smoothstep(1.5,2.55,elapsed*timing.y));
        float alt = timing.w;
        vec3 p = (1.+alt)*(base*cos(along)+axis*sin(along));
        vec3 t = (1.+alt)*(axis*cos(along)-base*sin(along));
        vec4 a = viewMatrix*vec4(p,1.);
        vec4 b = viewMatrix*vec4(t,0.);
        vec2 dir = b.xy*a.z-a.xy*b.z;
        vec2 off = normalize(vec2(-dir.y,dir.x)+1.e-9);
        float thickness = style.y*clamp(.95/sqrt(max(.15,-a.z)),.75,1.35);
        a.xy += off*position.y*(-a.z)*.029*thickness;
        ribbon = vec4(position.x/timing.z,position.y,style.x*alpha,position.x/max(.2,-a.z));
        gl_Position = projectionMatrix*a;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float exposure;
      uniform float pulse;
      varying vec4 ribbon;
      void main(){
        float x = ribbon.x;
        float y = abs(ribbon.y);
        float u = ribbon.w;
        float tail = smoothstep(-1.,.005,x)*(1.-smoothstep(0.,.0035,u));
        // Resolve the subpixel core analytically when the trail narrows in the distance.
        float px = max(.0001,fwidth(ribbon.y));
        float width = .044*(.35+.65*tail);
        float filtered = sqrt(width*width + .31*px*px);
        float core = exp(-pow(y/filtered,2.))*tail*(width/filtered);
        float wake = exp(-y*6.4)*tail*tail;
        float head = exp(-length(vec2(u*32.,y))*6.6);
        vec3 c = vec3(1.,.42,.09)*(.44*wake+1.05*core+1.42*head)
           + vec3(.97,.89,.78)*(.65*core*tail+head*1.77);
        c *= ribbon.z*exposure*(.94+.17*pulse);
        gl_FragColor=vec4(c,1.);

      }
    `
  })
  mat.forceSinglePass=true
  const mesh = new T.Mesh(geo,mat)
  mesh.frustumCulled=false
  return mesh
}

export function createEarth(images) {
  function texture(name){
    const tex = new T.Texture(images[name])
    tex.wrapS = T.RepeatWrapping
    tex.anisotropy = 4
    tex.needsUpdate = true
    return tex
  }
  const uniforms = {
    anchor:{value:new V()},arrival:{value:-1},night:{value:texture('night.jpg')}, clouds:{value:texture('clouds.jpg')},
    epoch:{value:0},pulse:{value:0},exposure:{value:1},sunrise:{value:1},
    sun:{value:new V()},right:{value:new V()},up:{value:new V()},forward:{value:new V()},
    lens:{value:new T.Vector2()}
  }
  const planet = new T.Mesh(new T.SphereGeometry(1,256,160),new T.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      varying vec2 uv0;
      void main(){
        uv0=uv;
        vWorld=position;
        gl_Position = projectionMatrix*viewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:earthFrag
  }))
  const sky = new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,
    vertexShader: /* glsl */ `
      varying vec3 direction;
      uniform vec3 right;
      uniform vec3 up;
      uniform vec3 forward;
      uniform vec2 lens;
      void main(){
        gl_Position=vec4(position.xy,1.,1.);
        direction=forward+position.x*lens.x*right+position.y*lens.y*up;
      }
    `,fragmentShader:skyFrag
  }))
  sky.frustumCulled=false
  sky.renderOrder=-100
  let seed=5525
  const stars=makeStars(uniforms,()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296)
  const orbits=makeOrbits(uniforms)
  return (scene,camera,t,beat=0,stop)=>{
    // Cruise south between the show locations. An upward bank lets the
    // horizon flatten just as the kilometre tally locks to the solo.
    const change=smooth(1.37,2.12,t),swing=smooth(3.09,3.87,t)
    const pull=smooth(4.75,7.38,t)
    const dive=.34*smooth(9.54,11.29,t)+.66*smooth(11.73,14.07,t)
    const r=1.12+.026*Math.sin(t*2.1)*(1.-pull)+1.76*pull-1.846*dive
    const lon=116.5+2.09*t-1.49*change-21.88*swing-17*pull+43*dive
    const lat=25.04-6.13*change-21.00*swing+25*pull-15*dive
    const {outward,east,north}=basis(lon,lat)
    camera.position.copy(outward).multiplyScalar(r)
    camera.near=.002
    camera.far=64
    camera.fov=52-5*pull+12*dive
    const lens=Math.tan(camera.fov*rad/2)
    const arc=Math.asin(1/r)
    const top=.26+.55*pull+.98*dive
    const angle=(arc-Math.atan(top*lens))*(1.-smooth(11.25,14.2,t))
    const forward=uniforms.forward.value
    forward.copy(outward).multiplyScalar(-Math.cos(angle)).addScaledVector(north,Math.sin(angle))
    camera.up.copy(north)
    camera.lookAt(camera.position.clone().add(forward))
    camera.rotateZ(-.23+.49*change-.62*swing+.55*pull-.43*smooth(7,9.9,t)+3.58*dive)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    uniforms.lens.value.set(lens*camera.aspect,lens)
    uniforms.right.value.setFromMatrixColumn(camera.matrixWorld,0)
    uniforms.up.value.setFromMatrixColumn(camera.matrixWorld,1)
    const alpha=.49+.42*smooth(1.2,8.2,t)+.42*dive
    const delta=-.026+.045*smooth(.15,2.55,t)-.058*smooth(3.2,8.4,t)
    const phase=arc+delta
    uniforms.sun.value.copy(outward).multiplyScalar(-Math.cos(phase))
      .addScaledVector(north,Math.sin(phase)*Math.cos(alpha))
      .addScaledVector(east,Math.sin(phase)*Math.sin(alpha))
    uniforms.sunrise.value=smooth(-.017,.006,delta)
    uniforms.epoch.value=t
    uniforms.pulse.value=beat
    uniforms.exposure.value=(1.-.81*smooth(12.88,14,t))*(.98+beat*.045)
    scene.add(sky,planet,stars,orbits)
    uniforms.arrival.value=stop?t-stop.time:-1
    if(stop){
      const pin=basis(stop.lon,stop.lat).outward
      uniforms.anchor.value.copy(pin)
      return pin.project(camera)
    }
  }
}
