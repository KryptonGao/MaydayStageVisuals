// Shared geometry, type stencils and shot interpolation. Lengths are in metres.
window.StageKit = (() => {
  'use strict';
  const T = THREE, pi = Math.PI, sat = v => Math.max(0, Math.min(1, v));
  const mix = (a,b,v) => a+(b-a)*v;
  const ramp = (a,b,x) => sat((x-a)/(b-a));
  const smooth = (a,b,x) => { const u = ramp(a,b,x); return u*u*(3-2*u); };
  function rng(seed) {
    return () => { seed = (Math.imul(1664525, seed) + 1013904223) >>> 0; return seed / 4294967296; };
  }
  // Monotone Hermite tracks. Fast pans coast through intermediate camera marks.
  function path(keys, t) {
    if (t <= keys[0][0]) return keys[0].slice(1);
    let i=1;
    while(i<keys.length && t>keys[i][0]) ++i;
    if (i===keys.length) return keys[i-1].slice(1);
    const a=keys[i-1], b=keys[i], h=b[0]-a[0], u=(t-a[0])/h;
    const slope=(v,w) => v*w>0 ? 2*v*w/(v+w) : 0;
    return b.slice(1).map((f,k) => {
      ++k;
      const d=(f-a[k])/h, l=keys[i-2], r=keys[i+1];
      const dl=l?slope(d,(a[k]-l[k])/(a[0]-l[0])):d;
      const dr=r?slope(d,(r[k]-f)/(r[0]-b[0])):d;
      return mix(a[k],f,u*u*(3-2*u))+h*u*(1-u)*((1-u)*dl-u*dr);
    });
  }
  function aim(cam,x,y,z,tx,ty,tz,fov=60,roll=0) {
    cam.position.set(x,y,z);
    cam.lookAt(tx,ty,tz);
    cam.rotateZ(roll);
    if (cam.fov!==fov) {cam.fov=fov;cam.updateProjectionMatrix();}
  }
  const camera=()=>new T.PerspectiveCamera(60,16/9,.025,200);
  // Neutral masks are packed into 16 rows with a gutter around each word.
  const words=['MAYDAY','VIVA LOVE','HIGH','HAPPY','LONELY','ALRIGHT','FINE','HEY HEY','HEY','ROAD','WORLD','HOPE','HEART','FRIEND','DREAM','BELIEVE'];
  function typeSheet() {
    const el=document.createElement('canvas');
    el.width=2048; el.height=4096;
    const g=el.getContext('2d');
    g.fillStyle='#000'; g.fillRect(0,0,2048,4096);
    g.fillStyle='#fff';
    words.forEach((word,i) => StageType.draw(g,word,1920,216,1024,128+256*i));
    const tex=new T.CanvasTexture(el);
    tex.flipY=false; tex.anisotropy=4;
    return tex;
  }
  // Seamless multiscale grain, four independent frequency bands.
  function surfaceTexture() {
    const n=512, rnd=rng(741), data=new Uint8Array(n*n*4);
    for(let k=0;k<data.length;k++) data[k]=rnd()*256;
    const tex=new T.DataTexture(data,n,n);
    tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.minFilter=T.LinearMipMapLinearFilter;tex.magFilter=T.LinearFilter;
    tex.generateMipmaps=true;tex.needsUpdate=true;
    return tex;
  }
  const sheet=typeSheet(), grain=surfaceTexture();
  const unitBox=new T.BoxGeometry(), tube=new T.CylinderGeometry(1,1,1,16), sphere=new T.SphereGeometry(1,16,10);
  // Bake the static architecture into a single indexed draw, preserving per-face normals.
  class SetBuilder {
    constructor() {
      this.pos=[]; this.norm=[]; this.ink=[]; this.ind=[];
    }
    add(geom,x,y,z,w,h,d,c,tag=0,rx=0,ry=0,rz=0){
      const p=geom.attributes.position, n=geom.attributes.normal;
      const mat=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ'));
      mat.scale(new T.Vector3(w,h,d)); mat.setPosition(x,y,z);
      const norm=new T.Matrix3().getNormalMatrix(mat);
      const v=new T.Vector3(), code=[(c>>16)/255,((c>>8)&255)/255,(c&255)/255,tag], off=this.pos.length/3;
      for(let i=0;i<p.count;++i) {
        v.fromBufferAttribute(p,i).applyMatrix4(mat);this.pos.push(v.x,v.y,v.z);
        v.fromBufferAttribute(n,i).applyNormalMatrix(norm);this.norm.push(v.x,v.y,v.z);
        this.ink.push(...code);
      }
      const idx=geom.index?.array;
      for(let i=0;i<(idx?.length||p.count);++i)this.ind.push(off+(idx?idx[i]:i));
    }
    box(...args){this.add(unitBox,...args);}
    pipe(x,y,z,r,h,axis,c,tag=0) {
      this.add(tube,x,y,z,r,h,r,c,tag,axis==='z'?pi/2:0,0,axis==='x'?pi/2:0);
    }
    ball(x,y,z,r,h,d,c,tag=0){this.add(sphere,x,y,z,r,h,d,c,tag);}
    mesh(mat) {
      const geom=new T.BufferGeometry();
      geom.setAttribute('position', new T.Float32BufferAttribute(this.pos,3));
      geom.setAttribute('normal', new T.Float32BufferAttribute(this.norm,3));
      geom.setAttribute('ink', new T.Float32BufferAttribute(this.ink,4));
      geom.setIndex(this.ind);
      const mesh=new T.Mesh(geom,mat); mesh.frustumCulled=false;
      return mesh;
    }
  }
  const vertexShader=`
    attribute vec4 ink;
    varying vec3 p, n; varying vec4 paint;
    void main(){
      p=(modelMatrix*vec4(position,1.)).xyz;
      n=mat3(modelMatrix)*normal;
      paint=ink;
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`;
  const common=`
    uniform sampler2D letters, grain;
    uniform float time, pulse;
    varying vec3 p, n; varying vec4 paint;
    float sq(float v){return v*v;}
    float sat(float a){return clamp(a,0.,1.);}
    float hash(vec2 x){return fract(sin(dot(x,vec2(37.992,73.319)))*1258.351);}
    float word(float row, vec2 xy, vec2 size){
      vec2 q=xy/size;
      vec2 st=vec2(0.5+q.x*.9375,(row+.5-q.y*.84375)/16.);
      float f=texture2D(letters,st).r;
      return max(abs(q.x)*.9375,abs(q.y)*.844)>.498?0.:f;
    }
    vec4 grit(vec2 q){
      return vec4(texture2D(grain,q*.0067).x,texture2D(grain,q*.037).y,texture2D(grain,q*.17).z,texture2D(grain,q*.64).w)-.5;
    }
    vec2 planar(vec3 v, vec3 N){
      vec3 a=abs(N);
      return (a.y>.65?v.xz:(a.x>.65?v.zy:v.xy));
    }
    float distLine(float f,float d){return abs(fract(f/d+.5)-.5)*d;}
    float line(float f,float width){return 1.-smoothstep(width,width+max(.0002,fwidth(f)),abs(f));}
    vec3 linear(vec3 rgb){return pow(max(rgb,vec3(0.)),vec3(2.2));}
  `;
  function material(extra,frag) {
    const uniforms={};
    for(const [key,value] of Object.entries({grain,letters:sheet,time:0,pulse:0,...extra}))uniforms[key]={value};
    const mat=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader:common+frag});
    mat.set=values=>{for(const k in values)uniforms[k].value=values[k];};
    return mat;
  }
  return {T,pi,mix,sat,ramp,smooth,rng,path,aim,camera,SetBuilder,sheet,grain,material,common};
})();
