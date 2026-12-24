'use strict';
Stage.trail=(()=>{
  const {T,draw,material,add,clamp,ramp,ease,random,beat,pulse}=Stage;
  const rng=random(2023);
  const count=3800,geo=new T.BufferGeometry();
  const data=new Float32Array(count*3),attributes=[];
  const position=new T.BufferAttribute(data,3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',position);
  for(let i=0;i<count;i++){
    const style=i<2?3:i<1282?0:1;
    const age=style===3?0:style===0?(i-2)/1280:Math.pow(rng(),1.45);
    attributes.push(age,rng(),rng(),i===0?2:style);
  }
  geo.setAttribute('trail',new T.Float32BufferAttribute(attributes,4));
  const mat=material(`
    attribute vec4 trail;
    uniform float scale,blue,level;
    varying vec3 tint;
    varying float power,mode;
    void main(){
      float u=trail.x;mode=trail.w;
      float seed=trail.y;
      float bloom=trail.z;
      vec4 view=modelViewMatrix*vec4(position,1.);
      vec4 pos=projectionMatrix*view;
      float size=(.6+pow(1.-u,1.7)*11.)*scale;
      power=level;
      if(mode>.5 && mode<1.5){
        float theta=seed*345.+u*5.+time*.66;
        vec2 drift=vec2(cos(theta)*.5625,sin(theta));
        float spread=(.005+.13*u)*sq(1.-bloom)*scale;
        pos.xy+=drift*spread*pos.w;
        power*=pow(1.-u,1.45)*(.52+.42*sin(12.*time+seed*335.));
        size=(2.+sq(bloom)*5.+5.*sq(seed))*scale;
      }
      if(mode<.5)power*=pow(1.-u,.95)*.74;
      if(mode>1.5)size=(mode>2.5?175.:49.)*scale;
      gl_Position=pos;
      gl_PointSize=max(px*size,1.);
      vec3 warm=mix(vec3(1.,.22,.13),vec3(1.,.66,.46),bloom);
      tint=mix(warm,vec3(.065,.55,1.),blue);
      if(mode<.5)tint=mix(tint,vec3(1.,.83,.93),.22);
      if(mode>1.5)tint=mix(vec3(1.,.38,.24),vec3(.1,.56,1.),blue);
    }`,`
    varying vec3 tint;
    varying float power,mode;
    void main(){
      vec2 p=gl_PointCoord-.5;
      float d=length(p);
      float bright=exp(-19.*d*d);
      if(mode>1.5)bright=1.48*exp(-12.*d)+.22*exp(-15.*d*d);
      if(mode>2.5)bright+=.28*exp(-72.*abs(p.y)-abs(p.x)*6.);
      gl_FragColor=vec4(tint,power*(bright+.38*exp(-86.*d*d))*(1.-smoothstep(.35,.5,d)));
    }`,{scale:1,blue:0,level:1},{...add,depthWrite:false});
  const points=new T.Points(geo,mat);points.frustumCulled=false;
  const cam=new T.OrthographicCamera(0,1920,1080,0,.1,200);
  cam.position.z=100;
  const screenPath=pts=>new T.CatmullRomCurve3(pts.map(([x,y])=>new T.Vector3(x*1920,(1-y)*1080,0)));
  const impact=screenPath([[-.95,.57],[.04,.57],[.5,.57]]);
  const memory=screenPath([[-.65,.59],[-.12,.28],[.066,.32],[.22,.54],[.32,.698],[.407,.74],[.474,.658],[.5,.549]]);
  const pointer=new T.Vector3(),cache=Array.from({length:1281},()=>new T.Vector3());
  function emit(cam,path,u,tail,scale,blue,level){
    for(let i=0;i<=1280;i++) {
      const t=u-tail*i/1280;
      path.getPoint(clamp(t),cache[i]);
      if(t<0)cache[i].set(0,-2500,0);
    }
    for(let i=0;i<count;i++) {
      const j=Math.round(attributes[i*4]*1280);
      pointer.copy(cache[j]).toArray(data,i*3);
    }
    position.needsUpdate=true;
    mat.set('scale',scale).set('blue',blue).set('level',level);
    mat.depthTest=cam.isPerspectiveCamera===true;
    draw(points,cam);
  }
  function world(camera,shot,u,i){
    emit(camera,shot.path,u,.36+(i===5?.34:.19),1.45,0,(i===1?ease(0,.16,u):1)*(.90+.25*pulse.value));
  }
  function collision(t){emit(cam,impact,.5+.5*ramp(88.47,89.3,t),.78,1.45,1,1)}
  function studio(t){
    const u=.325+.675*(1-Math.pow(1-ramp(beat(234),beat(248),t),1.52));
    const power=ease(beat(234),beat(235),t)*(1-ease(beat(247),beat(248),t));
    emit(cam,memory,u,.52,1.16,.062,power*(.94+.27*pulse.value));
  }
  return {world,collision,studio};
})();

Stage.streaks=(()=>{
  const {T,draw,material,add,random}=Stage;
  const rng=random(1776), geo=new T.BufferGeometry();
  const coords=[],props=[],indices=[];
  for(let i=0;i<24;i++){
    let a=rng(),b=rng(),c=rng(),y=(i+rng())/24;
    for(let [x,j] of [[0,0],[1,0],[0,1],[1,1]]){
      coords.push(x,j,0);
      props.push(a,b,c,y);
    }
    indices.push(...[0,1,2,1,3,2].map(k=>i*4+k));
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  geo.setAttribute('props',new T.Float32BufferAttribute(props,4));
  geo.setIndex(indices);
  const mat=material(`
    attribute vec4 props;
    uniform float poster;
    varying vec2 p;
    varying vec3 tint;
    varying float id;
    void main(){
      vec2 corner=position.xy;
      p=vec2((corner.x-.92)*1.1,corner.y*2.-1.);
      float rate=.173+.232*props.y;
      float head=fract(time*rate+props.x)*1.6-.09;
      float y=mix(.07+.86*props.w,.08+.34*props.w,poster);
      float len=.158+.25*props.y;
      gl_Position=vec4(2.*vec2(head+p.x*len,y+p.y*(.024+.041*props.z))-1.,0.,1.);
      tint=mix(vec3(.095,.48,1.),vec3(1.,.6,.34),smoothstep(.3,.81,props.z));
      id=props.x;
    }`,`
    varying vec2 p;
    varying vec3 tint;
    varying float id;
    uniform float poster;
    void main(){
      float d=abs(p.y),u=sat(p.x+1.);
      float live=smoothstep(.1,.81,id);
      float line=exp(-d*25.)+.38*exp(-d*7.)+.079*exp(-d*3.);
      float tail=line*pow(u,1.8)*(1.-smoothstep(-.024,.0,p.x));
      float grain=hash21(vec2(floor(p.x*112.+time*16.),floor(p.y*11.)));
      float spark=step(.8,grain)*sq(grain)*.72*exp(-d*8.)*u*(1.-step(0.,p.x));
      float tip=exp(-abs(p.x)*76.-d*6.);
      vec3 c=(tint+.21)*((tail+spark)*(.8+.2*grain)+tip*.77);
      gl_FragColor=vec4(c,(.57+live*.74)*(1.-.17*poster));
    }`,{poster:0},{...add,depthTest:false,depthWrite:false});
  const mesh=new T.Mesh(geo,mat),cam=new T.Camera();mesh.frustumCulled=false;
  return poster=>{mat.set('poster',+!!poster);draw(mesh,cam)};
})();
