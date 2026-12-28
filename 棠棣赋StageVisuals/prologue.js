/* Both the prologue and fireballs use the same type of fractured rock. */
(() => {
  'use strict';
function makeStones(T) {
  let seed = 3782;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const mix = (a,b,t) => a + (b-a) * t;
  const smooth = x => x*x*(3-2*x);
  const lattice = Float32Array.from({length: 32768}, () => random() * 2 - 1);
  function noise(x,y,z) {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
    const a = i & 31, b = (i+1) & 31, c = (j & 31) << 5, d = ((j+1) & 31) << 5;
    const e = (k & 31) << 10, f = ((k+1) & 31) << 10;
    const u = smooth(x-i), v = smooth(y-j), w = smooth(z-k);
    return mix(mix(mix(lattice[e+c+a],lattice[e+c+b],u),mix(lattice[e+d+a],lattice[e+d+b],u),v),
               mix(mix(lattice[f+c+a],lattice[f+c+b],u),mix(lattice[f+d+a],lattice[f+d+b],u),v),w);
  }

  // Form a welded stone mesh, with broad facets, veins and chipped ridges.
  function boulder(res, key) {
    const points = [], faces = [], shade = [], ids = new Map();
    function point(i,j,k) {
      const index = i + 128*j + 16384*k;
      if (ids.has(index)) return ids.get(index);
      const a = points.length / 3;
      ids.set(index,a);
      let x = i * 2 / res - 1, y = j * 2 / res - 1, z = k * 2 / res - 1;
      const l = Math.hypot(x,y,z);
      x /= l; y /= l; z /= l;
      const planes = 1 / Math.cbrt(Math.abs(x*x*x)+Math.abs(y*y*y)+Math.abs(z*z*z));
      const px = x + y*.28, py = y - x*.21, pz = z + x*.1;
      const broad = noise(1.75*px+key,1.75*py,1.75*pz);
      const veins = noise(3.7*px+key,5.3*py,4.6*pz);
      const crack = Math.abs(veins + .14*noise(14*x,12*y,13*z));
      const split = Math.exp(-crack*8);
      const grit = noise(11*px,18*py+key,14*pz) + .48*noise(24*px,43*py,22*pz);
      const r = mix(1,planes,.44) + .134*broad + .073*veins - .045*split + .032*grit;
      points.push(r*x,r*y,r*z);
      shade.push(.96 + .11*broad - .23*split + .12*grit);
      return a;
    }
    for (let i=0; i<res; i++) for (let j=0; j<res; j++) {
      for (const [u,v] of [[0,1],[res,-1]]) {
        const a = v>0 ? i+1:i, b = a-v;
        const quad = (p,q,r,s) => faces.push(p,q,r,p,r,s);
        quad(point(u,a,j),point(u,b,j),point(u,b,j+1),point(u,a,j+1));
        quad(point(j,u,a),point(j,u,b),point(j+1,u,b),point(j+1,u,a));
        quad(point(a,j,u),point(b,j,u),point(b,j+1,u),point(a,j+1,u));
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    g.setAttribute('shade',new T.Float32BufferAttribute(shade,1));
    g.setIndex(faces);
    g.computeVertexNormals();
    return g;
  }

  // Mipmapped strata and pitting, sampled in object space so highlights
  // follow the crags as the two rocks turn.
  const size = 256, data = new Uint8Array(size*size);
  for (let i=0; i<data.length; i++) {
    const u=(i%size)*32/size, v=Math.floor(i/size)*32/size;
    const low=noise(u,v,3.3), mid=noise(2*u,2*v,6.1);
    const val=.48 + .23*low + .13*mid + .088*noise(4*u,4*v,7.1)
      + .035*(random()-.5) - .16*Math.exp(-Math.abs(low+.23*mid)*12);
    data[i] = 255 * Math.min(1,Math.max(0,val));
  }
  const strata = new T.DataTexture(data,size,size,T.RedFormat);
  strata.wrapS = strata.wrapT = T.RepeatWrapping;
  strata.generateMipmaps = true;
  strata.minFilter = T.LinearMipmapLinearFilter;
  strata.magFilter = T.LinearFilter;
  strata.needsUpdate = true;

  const flash = {value:0};
  function rockMaterial(hot=false) {
    return new T.ShaderMaterial({
      defines:hot?{VOLCANIC:1}:{},
      uniforms:{ strata:{value:strata}, flash },
      vertexShader:`
        attribute float shade;
        varying vec3 loc,rawN,P,N;
        varying float occlusion, grain;
        void main() {
          loc=position; rawN=normal; occlusion=shade; grain=1.;
          vec4 pos=vec4(position,1.);
          vec3 n=normal;
          #ifdef USE_INSTANCING
            pos=instanceMatrix*pos;
            mat3 basis=mat3(instanceMatrix);
            n=basis*(n/vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2])));
            loc*=.42;
            grain=length(basis[0])*1.65;
          #endif
          P=(modelViewMatrix*pos).xyz;
          N=normalize(normalMatrix*n);
          gl_Position=projectionMatrix*vec4(P,1.);
        }`,
      fragmentShader:`
        uniform sampler2D strata;
        uniform float flash;
        varying vec3 loc,rawN,P,N;
        varying float occlusion, grain;
        float crag(vec3 p,vec3 w) {
          return dot(w,vec3(texture2D(strata,p.yz).r,texture2D(strata,p.zx).r,texture2D(strata,p.xy).r));
        }
        void main() {
          vec3 n=normalize(N);
          vec3 V=normalize(-P);
          vec3 w=rawN*rawN; w/=dot(w,vec3(1.));
          vec3 q=vec3(loc.x+loc.y*.47,loc.y-loc.x*.33,loc.z)*vec3(.86,1.65,1.);
          float h=crag(q,w)+.32*crag(3.4*q.yzx,w.yzx);
          vec3 dpdx=dFdx(P), dpdy=dFdy(P);
          vec3 a=cross(dpdy,n), b=cross(n,dpdx);
          float det=dot(dpdx,a);
          vec3 slope=a*dFdx(h)+b*dFdy(h);
          float strength=.058*grain*max(.14,abs(dot(V,n)));
          vec3 m=normalize(max(1e-10,abs(det))*n-strength*sign(det)*slope);
          #ifdef VOLCANIC
          vec3 L=normalize(vec3(-P.xy*.82+vec2(-.76,.71),-1.35));
          float rim=pow(1.-max(0.,dot(m,V)),2.);
          float cut=1.-smoothstep(.257,.34,h*.55+.3*(occlusion-.7));
          float heat=(.19+.81*flash)*(.31*rim+.96*max(0.,dot(L,m))+.85*cut);
          vec3 color=vec3(.032,.011,.019)*occlusion+vec3(1.,.17,.024)*heat;
          color+=vec3(.14,.39,.06)*smoothstep(.6,1.,heat);
          gl_FragColor=vec4(color,1.);
          #else
          vec3 L=normalize(vec3(-.8,.67,-.61));
          float stress=smoothstep(-.4,.76,dot(n,L))*.93+.07;
          float core=max(0.,dot(m,L));
          float rough=clamp(.51+.8*h,.4,1.3);
          float shine=pow(max(0.,dot(m,normalize(V+L))),17.);
          float rim=pow(1.-max(dot(n,V),0.),3.);
          float low=max(0.,dot(m,normalize(vec3(.45,-.78,-.56))));
          float sky=max(0.,m.y);
          vec3 color=vec3(.024,.015,.041)+vec3(.026,.019,.041)*sky;
          color+=vec3(1.,.63,.52)*stress*(.78*core+.24*shine)*rough;
          color+=vec3(.94,.71,.64)*stress*(.68*shine+.23*rim);
          color+=vec3(.17,.041,.028)*low*(.31+rim);
          color+=flash*vec3(1.,.46,.26)*(.07+.52*rim+.19*core);
          gl_FragColor=vec4(color*occlusion,1.);
          #endif
        }`
    });
  }

  return {random,boulder,rockMaterial,flash};
}

/* 双石。相撞前后共用原点，旋转、碎屑弹道均由音乐位置直接求值。 */
window.makePrologue = function makePrologue(scene, camera) {
  const T=window.THREE, impact=3.65;
  const {random,boulder,rockMaterial,flash}=makeStones(T);
  const rock=rockMaterial();
  const west=new T.Mesh(boulder(65,9.6),rock);
  const east=new T.Mesh(boulder(65,14.1),rock);
  west.scale.set(1.37,1.52,1.42);
  east.scale.set(1.61,1.89,1.6);
  scene.add(west,east);

  // Chunks fan out from the contact point. A small fraction travel towards
  // camera so the parallax and change in apparent size come from projection.
  const piece=new T.Object3D(), clouds=[];
  for (const [count,dim,radius] of [[34,5,.16],[90,3,.073],[235,2,.03]]) {
    const fragments=new T.InstancedMesh(boulder(dim,24*random()),rock,count);
    fragments.frustumCulled=false;
    fragments.instanceMatrix.setUsage(T.DynamicDrawUsage);
    const specs=Array.from({length:count},()=>{
      const angle=random()*Math.PI*2;
      const speed=.5+random()*2.9;
      const r=radius*(.24+.78*random());
      return {
        delay:random()*.16, a:random()*6, b:random()*6,
        x:Math.cos(angle)*speed*1.35, y:Math.sin(angle)*speed*.87,
        z:random()*4.9-2.2, spin:(.5+random()*1.1)*(random()>.5?1:-1),
        sx:r, sy:r*(.52+.88*random()), sz:r*(.39+.48*random())
      };
    });
    scene.add(fragments);
    clouds.push({fragments,specs});
  }

  camera.aspect=16/9;
  camera.near=.09;
  camera.far=95;
  camera.fov=40;
  camera.updateProjectionMatrix();

  return function update(t,reduced) {
    const age=t-impact, d=Math.max(0,age);
    const approach=Math.max(0,1-(t/impact)**3.6);
    const separation=.166*d+.035*d*d/(1+.3*d);
    const jolt=(reduced?0:.044)*Math.exp(-d*5)*Math.sin(32*d);
    camera.position.set(jolt,jolt*.6,8.9+.24*approach+.35*(1-Math.exp(-d*2)));
    camera.rotation.set(0,0,jolt*.1);
    west.position.set(-1.66-2.38*approach-1.13*separation,-.25-.18*approach+.026*d,-.41-.048*d);
    east.position.set(1.26+2.48*approach+.88*separation,.20+.16*approach+.019*d,.24-.029*d);
    west.rotation.set(.3+age*.12,.82+age*.33,.25-age*.098);
    east.rotation.set(-.31-age*.095,-.24-age*.24,-.07+age*.096);
    flash.value=(reduced?.26:1)*Math.exp(-d*6)*Math.max(0,Math.min(1,1+age*10));
    for (const {fragments,specs} of clouds) {
      fragments.visible=age>0;
      if (!fragments.visible) continue;
      for (let i=0; i<specs.length; i++) {
        const p=specs[i], s=Math.max(0,d-p.delay);
        const drift=Math.log1p(.62*s)/.62+.77*(1-Math.exp(-3*s));
        piece.position.set(-.33+drift*p.x,drift*p.y-.045*s*s,drift*p.z+.25);
        piece.rotation.set(p.a+s*p.spin,p.b-s*p.spin*.73,s*p.spin*.25);
        const k=Math.max(.001,Math.min(1,5*s));
        piece.scale.set(k*p.sx,k*p.sy,k*p.sz);
        piece.updateMatrix();
        fragments.setMatrixAt(i,piece.matrix);
      }
      fragments.instanceMatrix.needsUpdate=true;
    }
  };
};

// A short, wide cone of hot rock. The pieces nearest the lens tumble past
// first; smaller chips arc back down as their exposed edges cool.
window.makeShards = function makeShards(scene,camera) {
  const T=window.THREE;
  const {random,boulder,rockMaterial,flash}=makeStones(T);
  const material=rockMaterial(true);
  const piece=new T.Object3D(), groups=[];
  camera.aspect=16/9;
  camera.position.set(0,0,9);
  camera.rotation.set(0,0,0);
  camera.near=.1;
  camera.far=40;
  camera.fov=40;
  camera.updateProjectionMatrix();
  for (const [count,dim,radius] of [[28,6,.222],[55,3,.096],[90,2,.041]]) {
    const chunks=new T.InstancedMesh(boulder(dim,27*random()),material,count);
    chunks.frustumCulled=false;
    chunks.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(chunks);
    const specs=Array.from({length:count},()=>{
      const r=radius*(.36+.66*random());
      return {
        radius:r, yRatio:.52+random()*.69, zRatio:.39+random()*.63,
        speed:.25+Math.pow(random(),.79)*3, depth:3.16*random()-.72,
        angle:random()*6.28, offset:random()*6.28,
        spin:(1+random()*3.4)*(random()<.5?-1:1),
        delay:.07+random()*.09, end:1.28+random()*1.17
      };
    });
    groups.push({chunks,specs});
  }
  return function update(life,seed=0,reduced=false) {
    const twist=seed*2.39996, tilt=Math.sin(seed*5.31)*.19;
    flash.value=(reduced?.62:1)*Math.exp(-.9*Math.max(0,life-.29));
    for (const {chunks,specs} of groups) {
      chunks.visible=life>.07 && life<2.45;
      if (!chunks.visible) continue;
      for (let i=0;i<specs.length;i++) {
        const p=specs[i], s=Math.max(0,life-p.delay);
        const angle=p.angle+twist+p.offset*tilt;
        const drift=(1-Math.exp(-3.8*s))*(1+s*.74);
        const d=p.speed*drift, x=Math.cos(angle)*d;
        piece.position.set(1.24*x,.71*Math.sin(angle)*d+.61*drift-.25-1.92*s*s+tilt*x,
          drift*(p.depth+.33*Math.cos(p.offset+twist)));
        piece.rotation.set(p.angle+s*p.spin,angle-.85*s*p.spin,p.offset+.54*s*p.spin);
        const k=p.radius*(reduced?.81:1)*Math.max(.001,Math.min(1,s*7,(p.end-life)*1.65));
        piece.scale.set(k,p.yRatio*k,p.zRatio*k);
        piece.updateMatrix();
        chunks.setMatrixAt(i,piece.matrix);
      }
      chunks.instanceMatrix.needsUpdate=true;
    }
  };
};
})();
