'use strict';
Stage.city=(()=>{
  const {T,material,pass,paint,draw,random,add,ramp,ease,beat}=Stage;
  const sky=pass(`
    uniform float poster;
    void main(){
      vec2 q=v-vec2(.63,.05);
      float edge=1.-v.y;
      float f=noise2(v*4.+vec2(time*.01,0.))*.6+noise2(v*9.)*.3+noise2(v*19.)*.1;
      vec3 c=mix(vec3(.004,.009,.032),vec3(.02,.32,.93),pow(edge,2.4));
      c+=vec3(.022,.08,.26)*f*(1.-smoothstep(.16,.84,v.y));
      c+=vec3(.02,.11,.25)*exp(-5.*dot(q,q));
      vec2 star=v*vec2(340.,191.);
      float b=hash21(floor(star));
      c+=vec3(.68,.84,1.)*smoothstep(.985,1.,b)*exp(-70.*dot(fract(star)-.5,fract(star)-.5))*(.6+.24*sin(973.*b+time));
      if(poster>0.){
        vec2 p=(v-vec2(.71,.49))*vec2(1.78,1.);
        c=mix(c,vec3(.003,.016,.04),.22+.55*v.y);
        c+=vec3(.04,.24,.47)*exp(-4.8*dot(p,p))*f;
      }
      gl_FragColor=vec4(c,1.);
    }`,{poster:0});
  const walls=material(`
    uniform float nearView;
    attribute float anchorX;
    attribute vec4 props;
    attribute vec2 extent;
    varying vec4 info;
    varying vec2 coord,dim;
    varying vec3 pos,n;
    void main(){
      info=props;dim=extent;coord=uv;pos=position;n=normal;
      if(nearView<.5)pos.x+=1404.*floor((cameraPosition.x+702.-anchorX)/1404.);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
    }`,`
    varying vec4 info;
    varying vec2 coord,dim;
    varying vec3 pos,n;
    uniform vec3 comet;
    uniform float nearView;
    float rectangle(vec2 p,vec2 size,vec2 dp){
      vec2 m=1.-smoothstep(size-dp,size+dp,abs(p));return m.x*m.y;
    }
    float line(float d,float w,float a){return 1.-smoothstep(w-a,w+a,abs(d));}
    void main(){
      float seed=floor(info.x+.5),kind=info.y,lightness=info.z;
      vec3 view=cameraPosition-pos;
      float dist=length(view);
      vec2 p=coord*dim;
      vec2 delta=max(fwidth(p)*.59,vec2(.001));
      vec3 base=vec3(.008,.023,.068);
      float hot=0.;
      if (kind<4.5) {
        float face=.45+.46*abs(n.z)+.22*max(.0,n.x);
        vec2 counts=vec2(floor(dim.x/mix(1.4,2.42,fract(seed*7.))+.5),floor(dim.y/3.16+.5));
        counts=max(counts,vec2(1.));
        vec2 grid=coord*counts;
        vec2 cell=floor(grid);
        vec2 f=fract(grid)-.5;
        vec2 dp=max(fwidth(grid)*.58,vec2(.0001));
        float val=hash21(cell+seed);
        float col=hash21(vec2(cell.x,seed)),row=hash21(vec2(seed,cell.y));
        float block=hash21(floor(cell*vec2(.36,.56))+seed);
        float occupancy=val*.65+row*.16+block*.19;
        vec2 size=vec2(.35,.236);
        if(kind<.5)size=vec2(.406,.34);
        else if(kind<1.5)size=vec2(.295,.305);
        else if(kind<2.5)size=vec2(.46,.217);
        else if(kind<3.5)size=vec2(.402,.37);
        float w=rectangle(f,size,dp);
        float shade=rectangle(f+vec2(.012,.032),size+vec2(.046,.055),dp);
        float crossbar=line(f.x,.022,dp.x);
        float mullion=line(.5-abs(f.x),.043,dp.x);
        float slab=line(.5-abs(f.y),.043,dp.y);
        float edge=min(p.x,dim.x-p.x);
        float rim=line(edge,.141,delta.x);
        float reflectSky=pow(coord.y,3.)*.66+coord.y*.28;
        vec3 blue=mix(vec3(.093,.19,.49),vec3(.005,.59,.99),fract(seed*.21));
        base=vec3(.006,.016,.042)+blue*(.04+.47*reflectSky)*lightness*face;
        base+=blue*(col*.055+row*.04)*face;
        if (kind>3.5) base+=vec3(.05,.055,.097);
        base*=1.-.52*shade;
        float cyan=smoothstep(.985,1.,hash21(vec2(cell.x,seed*3.)));
        vec3 glass=blue*(.041+.24*col*sq(coord.y)+.057*val)*face;
        glass+=vec3(.02,.10,.2)*max(.0,sin(pos.x*.22+pos.z*.08+view.x*.02))*sq(coord.y);
        base=mix(base,glass,w);
        float bright=smoothstep(.698,.746,occupancy);
        float floorOn=smoothstep(.93,.96,row)*step(.29,block)*step(.5,fract(seed*.1757));
        float lum=max(floorOn*.75,bright)*(.75+.25*col);
        lum*=.95+.05*sin(time*(.4+val)+seed*33.);
        vec3 warm=mix(vec3(.39,.68,1.),vec3(.91,.95,1.),block);
        if(row+val*.34>1.) warm=mix(vec3(1.,.68,.51),vec3(1.,.935,.83),col);
        if(nearView>.5) warm=mix(warm,vec3(1.,.58,.38),.39);
        float blinds=1.-.33*line(fract(4.*f.y)-.5,.082,min(.48,dp.y*4.))*step(.53,val);
        float lightMask=w*blinds*(.89+.20*f.y);
        if (kind>1.)lightMask*=1.-crossbar*.58;
        base+=warm*lum*lightMask*1.18;
        base+=warm*lum*.24*exp(-5.*dot(f,f));
        base+=cyan*blue*mullion*.54;
        if(kind<1.5){
          base+=blue*(.06+.31*reflectSky)*mullion;
          base+=vec3(.07,.18,.32)*line(fract(grid.x*.25)-.5,.025,dp.x*.25);
        } else {
          base+=slab*blue*(.12+.24*reflectSky);
          base*=1.-.45*line(f.y+.41,.046,dp.y);
        }
        if(kind>3.5){
          base+=line(f.y+.4,.067,dp.y)*vec3(.069,.13,.22);
          base*=1.-smoothstep(.2,.49,f.y)*.54;
        }
        base+=blue*(rim*.26+line(dim.y-p.y,.17,delta.y)*.55);
        base+=vec3(.065,.1,.175)*exp(-abs(dim.y-p.y)*.4);
        if(info.w>0.)base+=vec3(.44,.02,.06)*info.w*(1.-w)*(.4+.6*coord.y);
        hot=.88-.51*w;
      } else if(kind<5.5) {
        float rim=min(min(p.x,p.y),min(dim.x-p.x,dim.y-p.y));
        base=vec3(.009,.02,.055)+vec3(.02,.068,.15)*line(rim,.16,delta.x);
        if(pos.y<.5)base+=vec3(.028,.056,.114)*(.63+.18*step(.031,fract(p.x))+.18*step(.04,fract(p.y)));
        base+=vec3(.012,.032,.057)*step(.98,fract(p.x*.4));
        hot=.26;
      } else if (kind<6.5) {
        base=vec3(.07,.174,.32)*lightness*(.63+.37*abs(n.z));
        hot=.5;
      } else if(kind<7.5){
        base=vec3(.012,.055,.085)*lightness;
        hot=.61;
      } else {
        // Regular blocks, sidewalks, wet asphalt, zebra crossings, lamp reflections.
        vec2 road=abs(mod(pos.xz+vec2(18.,17.),vec2(36.,34.))-vec2(18.,17.));
        vec2 lanes=vec2(18.,17.)-road;
        float curb=min(lanes.x,lanes.y);
        float paving=smoothstep(5.8,6.1,curb);
        float rough=noise2(pos.xz*vec2(.9,9.));
        base=mix(vec3(.004,.019,.047),vec3(.027,.045,.081),paving);
        base+=vec3(.06,.105,.155)*line(curb-5.83,.085,delta.x);
        base+=vec3(.09,.105,.14)*line(curb-3.8,.08,delta.x)*step(6.,max(lanes.x,lanes.y));
        base+=vec3(.135,.12,.08)*line(curb-.26,.058,delta.x)*step(8.,max(lanes.x,lanes.y));
        float stripe=step(.5,fract(min(lanes.x,lanes.y)*1.4));
        if(curb<5.6&&abs(max(lanes.x,lanes.y)-7.18)<1.42)base+=vec3(.14,.22,.29)*stripe;
        if(paving>.5)base*=.77+.23*step(.025,fract(pos.x))*step(.025,fract(pos.z));
        base+=vec3(.025,.124,.34)*exp(-.19*sq(curb-4.5))*(rough+.26)*(.55+.45*cos(pos.z*.29));
        base*=.83+.4*rough;
        hot=.32;
      }
      vec3 diff=comet-pos;
      float d=length(diff);
      float fall=(.13+.88*max(.0,dot(n,diff/max(d,.01))))/(1.+.011*d*d);
      vec3 lit=vec3(1.,.19,.061)*fall*1.69+vec3(1.,.415,.33)*exp(-d*.23)*.73;
      base+=lit*hot;
      float low=1.-smoothstep(0.,nearView>.5?33.:90.,pos.y);
      float fog=1.-exp(-sq(dist*(nearView>.5?.0069:.00275)));
      vec3 haze=mix(vec3(.018,.063,.22),vec3(.025,.35,.91),low);
      if(nearView>.5)haze=mix(vec3(.008,.051,.16),vec3(.015,.15,.49),low);
      base=mix(base,haze,fog*.87);
      base+=vec3(.008,.092,.31)*sq(low)*(.85+.15*kick)*(1.-nearView*.6);
      base+=vec3(.013,.06,.15)*max(0.,1.-abs(pos.y-2.)*.14)*(1.-nearView*.76);
      if(kind>7.5)base=mix(base,vec3(.011,.08,.25),smoothstep(100.,240.,dist));
      gl_FragColor=vec4(base,1.);
    }`,{comet:new T.Vector3(0,-999,0),nearView:0},{side:T.DoubleSide});
  // Branches and leaves catch the amber light in the street-level cuts.
  const canopy=material(`
    uniform vec3 comet;
    attribute vec2 data;
    varying vec3 col;
    void main(){
      vec4 eye=modelViewMatrix*vec4(position,1.);
      float lit=exp(-distance(comet,position)*.125);
      float blue=.24+.76*data.y;
      col=blue*vec3(.03,.132,.22)+lit*vec3(1.,.49,.25)*(.46+data.y);
      gl_Position=projectionMatrix*eye;
      gl_PointSize=max(px*data.x*1650./max(1.,-eye.z),1.);
    }`,`
    varying vec3 col;
    void main(){
      vec2 p=gl_PointCoord-.5;
      if(length(p)>.46)discard;
      gl_FragColor=vec4(col*(1.05-.83*p.y),1.);
    }`,{comet:walls.uniforms.comet.value});
  const pointMat=material(`
    attribute vec3 tint;attribute float size;
    varying vec3 c;
    void main(){
      vec3 loc=position;
      loc.x+=1404.*floor((cameraPosition.x+702.-loc.x)/1404.);
      vec4 eye=modelViewMatrix*vec4(loc,1.);
      gl_Position=projectionMatrix*eye;
      gl_PointSize=clamp(px*size*1000./max(1.,-eye.z),1.,320.);
      c=tint*(.9+.10*sin(position.x*96.+time*3.));
    }`,`
    varying vec3 c;
    void main(){
      vec2 p=gl_PointCoord.xy-.5;
      float d=length(p);
      float I=exp(-16.*d)*.9+exp(-70.*d)*2.3+.17*exp(-14.*dot(p,p));
      I+=.18*exp(-abs(p.y)*100.-abs(p.x)*7.);
      gl_FragColor=vec4(c,I*(1.-smoothstep(.3,.5,d)));
    }`,{}, {...add,depthWrite:false});
  function build(which){
    const rng=random(939+which*137), positions=[],normals=[],uvs=[],props=[],extent=[],indices=[],origins=[];
    const lights=[],tints=[],sizes=[],leaves=[],leafData=[];
    function tree(x,z,h){
      box(x,0,z,.164,h*.77,.18,7,.48);
      for(let i=0;i<1600;i++){
        const y=rng()*2.-1,theta=rng()*6.283,rad=(1.-.24*y)*Math.sqrt(1.-y*y)*Math.cbrt(rng());
        const spread=rad*(1.1+.16*Math.sin(theta*5+y*7))*(h/5.6);
        leaves.push(x+Math.sin(theta)*spread,h*.74+y*h*.387,z+Math.cos(theta)*spread);
        leafData.push(.075+rng()*.18,.08+(.12+.71*rng())*(.8+.34*y));
      }
    }
    const light=(x,y,z,w,c)=>{lights.push(x,y,z);tints.push(...c);sizes.push(w)};
    function face(origin,dx,dy,normal,dim,info){
      const id=positions.length/3;
      for (const [i,j] of [[0,0],[1,0],[1,1],[0,1]]) {
        for(let k=0;k<3;k++) positions.push(origin[k]+dx[k]*i+dy[k]*j);
        origins.push(origin[0]+.5*dx[0]);normals.push(...normal);uvs.push(i,j);extent.push(...dim);props.push(...info);
      }
      indices.push(id,id+1,id+2,id,id+2,id+3);
    }
    function box(x,y,z,w,h,d,kind,bri=1,red=0) {
      const l=x-w/2,r=x+w/2,a=z-d/2,b=z+d/2;
      const seed=Math.floor(rng()*876),info=[seed,kind,bri,red];
      face([l,y,b],[w,0,0],[0,h,0],[0,0,1],[w,h],info);
      face([r,y,a],[-w,0,0],[0,h,0],[0,0,-1],[w,h],info);
      face([l,y,a],[0,0,d],[0,h,0],[-1,0,0],[d,h],[seed+2,kind,bri,red]);
      face([r,y,b],[0,0,-d],[0,h,0],[1,0,0],[d,h],[seed+2,kind,bri,red]);
      face([l,y+h,a],[w,0,0],[0,0,d],[0,1,0],[w,d],[seed,5,bri,0]);
    }
    function tower(x,z,w,h,d,k,bri,red=0){
      box(x,0,z,w,h,d,k,bri,red);
      box(x,h,z,w+.21,.37,d+.21,6,.85);
      const rooftop=rng();
      if(rooftop>.42){
        const crown=Math.min(h*.1,8);
        box(x,h+.37,z,w*.74,crown,d*.72,rooftop>.7?k:6,bri*.71);
        h+=crown;
        if(rooftop>.75) box(x,h,z,w*.47,1.9,d*.47,6);
      }
      for(let i=0;i<4;i++)box(x+w*(rng()-.5)*.64,h+.3,z+d*(rng()-.5)*.5,1+rng()*2,.68+rng()*1.34,1+rng()*2,6,.33);
      if(k===1||rooftop>.87){
        const mast=4+rng()*12;
        box(x,h,z,.22,mast,.22,6,1.3);
        light(x,h+mast,z,1.5,[1,.1,.14]);
      }
      if(rng()>.52)light(x-w/2,h+.54,z+d*.5,1.25,[1,.061,.076]);
      if (k===0||k===1) {
        for(const side of [-1,1])box(x+side*w*.445,0,z+d*.5,.56,h,.38,6,bri*1.5);
      }
      if(k===4) {
        const count=Math.round(h/3.16);
        for(let j=1;j<count;j++){
          box(x,h*j/count,z+d*.5,w+.4,.27,1.2,6,1.1);
          if(j%3===0)box(x,h*j/count+.64,z+d*.5+.57,w,.064,.055,6);
        }
      }
    }
    if(!which){
      for(let row=0;row<7;row++){
        for(let i=-19;i<=19;i++){
          const x=i*36+rng()*8, z=-row*48-3-rng()*11;
          let h=29+rng()*92+row*2;
          if(row<2&&i%5===2)h*=.55;
          if(row===0&&i%4===0)h*=.59;
          const w=13+rng()*17;
          tower(x,z,w,h,14+rng()*17,Math.floor(rng()*4),.43+rng()*1.1);
        }
      }
    }else{
      face([-450,0,-400],[900,0,0],[0,0,800],[0,1,0],[900,800],[0,8,1,0]);
      for(let j=-6;j<5;j++)for(let i=-6;i<=6;i++) {
        let x=i*36,z=j*34,h=17+rng()*33;
        if(j< -2) h+=rng()*42;
        if(j>0&&Math.abs(i)<2){
          if(which===1||which===3){
            if(j===1&&i===0)tower(0,z,21,14,16,3,.57);
            if(j===1&&i!==0)tower(x,z,21,20,16,2,.5);
          }
          continue;
        }
        if(i===0&&j===0){
          if(which===2){
            tower(0,0,18,25,18,4,1.45);
          }else if(which===4){
            tower(-5.5,0,10.9,19,19,4,1.1);
            tower(5.6,-.4,11,22.1,19,2,1.25,1.);
          }else tower(0,0,21,which===1?31:39,19,2,.95);
          continue;
        }
        if(which===1&&j===0&&Math.abs(i)===1)h=i>0?41:32;
        if(j>0)h=Math.min(h,24);
        tower(x,z,17+rng()*5,h,15+rng()*5,Math.floor(rng()*5),.65+rng()*.81);
        if(j<2 && Math.abs(i)<4)light(x-9,6,z+10.8,9,[.16,.52,1]);
      }
      for(let i=-3;i<=3;i++)for(let j=-4;j<2;j++) {
        for(let s of [-1,1]){
          const x=i*36+s*11.84,z=j*34+9.8;
          box(x,0,z,.11,6,.11,6,.49);box(x+s*.73,6,z,1.56,.095,.14,6,.74);
          light(x+s*1.47,5.96,z,6,[.18,.58,1]);
          light(x+s*1.47,5.94,z+.05,1.25,[.88,.92,1]);
        }
      }
    }
    if(which===2||which===4){
      const d=which===2?9:9.5;
      // Recessed shop fronts, a narrow pavement, handrails and street trees.
      box(0,.05,.2,23.6,.175,21.8,6,.71);
      box(0,3.12,d+.63,which===2?18.5:22.2,.21,1.82,6,1.22);
      for(let i=-4;i<=4;i++){
        box(i*2,.12,d+.49,.14,2.95,.47,6,1.);
        box(i*2,.12,d+.49,.37,.38,.51,6,.66);
      }
      for(let side of [-1,1]){
        tree(side*(which===2?10.47:11.95),8.18,5.4);
        tree(side*(which===2?10.63:11.88),-8.46,6.2);
        tree(side*23.56,7.55,6.6);
        tree(side*24.6,-6.7,5.95);
        for(let j=0;j<4;j++)box(side*(7.3+j*1.4),.14,10.7,.094,.73,.1,6,1.06);
        box(side*9.44,.835,10.7,4.33,.061,.08,6,1.23);
        light(side*7,3,d+1.5,1.58,[.23,.47,.95]);
      }
    }
    const mesh=new T.BufferGeometry(),bulbs=new T.BufferGeometry();
    for(const [name,arr,n] of [['position',positions,3],['normal',normals,3],['uv',uvs,2],['props',props,4],['extent',extent,2],['anchorX',origins,1]])
      mesh.setAttribute(name,new T.Float32BufferAttribute(arr,n));
    mesh.setIndex(indices);
    for(const [name,arr,n] of [['position',lights,3],['tint',tints,3],['size',sizes,1]])
      bulbs.setAttribute(name,new T.Float32BufferAttribute(arr,n));
    const scene=new T.Scene();
    const cityMesh=new T.Mesh(mesh,walls), lamps=new T.Points(bulbs,pointMat);
    cityMesh.frustumCulled=false;lamps.frustumCulled=false;
    scene.add(cityMesh,lamps);
    if(leaves.length){
      const trees=new T.BufferGeometry();
      trees.setAttribute('position',new T.Float32BufferAttribute(leaves,3));
      trees.setAttribute('data',new T.Float32BufferAttribute(leafData,2));
      scene.add(new T.Points(trees,canopy));
    }
    return scene;
  }
  const camera=new T.PerspectiveCamera(40,16/9,.55,980);
  const worlds=Array.from({length:5},(_,i)=>build(i));
  const vec=(...p)=>new T.Vector3(...p);
  // Each one-shot has a separate camera move and an arc in world coordinates.
  const shots=[
    [beat(203),beat(209),[52,69,93],[41,67,90],[0,24,1],32,
      [[-59,23,11],[-25,29,14],[7,27,12],[19,24,11],[26,17,3]]],
    [beat(209),beat(215),[1,12.1,65],[-1,12.65,60],[0,10,0],33,
      [[18,2,26],[10,8,15],[6,11,11],[1,12.8,11],[-12,14.5,12]]],
    [beat(215),beat(220),[-42,76,95],[-52,73,91],[0,28,0],33,
      [[-62,35,-9],[-30,34,8],[-12,31,13],[5,27,13],[24,27,8]]],
    [beat(220),beat(227),[68,66,83],[61,60,76],[0,26,0],32,
      [[26,27,-48],[17,24,-17],[13,23,3],[12.15,22,10.9],[6,21,12],[-24,22,11]]],
    [beat(227),beat(234),[0,13.15,84],[0,13.65,68],[0,11,1],31,
      [[-34,1,15],[-14,8,12],[-8,11,11],[2,13,10.6],[8.2,13.65,9.82]]]
  ].map(([start,end,a,b,at,fov,pts])=>({start,end,a:vec(...a),b:vec(...b),at:vec(...at),fov,path:new T.CatmullRomCurve3(pts.map(p=>vec(...p)))}));
  function render(t,poster=false){
    paint(sky.set('poster',+poster));
    let which=0,shot,u;
    if(t<shots[0].start||poster){
      const x=poster?96:(t-100)*48.5+126.5;
      const y=poster?112:82+3.2*Math.sin(t*.16);
      camera.position.set(x,y,155);
      camera.lookAt(x+9,y+(poster?8:-6),0);
      camera.fov=poster?47:39;
      walls.uniforms.comet.value.set(0,-1500,0);
    }else{
      which=Math.min(shots.length,1+shots.filter(s=>s.end<=t).length);
      shot=shots[which-1];
      u=ramp(shot.start,shot.end,t);
      camera.position.lerpVectors(shot.a,shot.b,u);
      camera.lookAt(shot.at);
      camera.fov=shot.fov;
      shot.path.getPoint(u,walls.uniforms.comet.value);
    }
    camera.updateProjectionMatrix();
    walls.set('nearView',+(which>0));
    draw(worlds[which===5?4:which===4?3:which],camera);
    if(shot) Stage.trail.world(camera,shot,u,which);
  }
  return render;
})();
