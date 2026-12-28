// 憨人 · At dawn the camera pulls back until five projections read as one word.
window.makeCity = function makeCity() {
  'use strict';
  const T = THREE, scene = new T.Scene(), camera = new T.PerspectiveCamera(40,16/9,.22,530);
  const lerp = (a,b,t) => a+(b-a)*t, clamp = x => Math.max(0,Math.min(1,x));
  let seed=5219;
  const random = () => ((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pick = xs => xs[(random()*xs.length)|0];
  const surface = (w,h) => {
    const c=document.createElement('canvas'); c.width=w; c.height=h;
    return c.getContext('2d');
  };
  function texture(ctx, color=true) {
    const t=new T.CanvasTexture(ctx.canvas);
    if(color) t.colorSpace=T.SRGBColorSpace;
    t.anisotropy=4;
    return t;
  }
  const clock = {value:0}, pulse={value:0};
  const rnd=new Uint8Array(256*256);
  for(let i=0;i<rnd.length;i++) rnd[i]=255*random();
  const noise=new T.DataTexture(rnd,256,256,T.RedFormat);
  noise.magFilter=noise.minFilter=T.LinearFilter;
  noise.wrapS=noise.wrapT=T.RepeatWrapping; noise.needsUpdate=true;
  // The sky is a second, much slower layer of motion than the foreground.
  const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{clock,noise:{value:noise}},depthWrite:false,
    vertexShader:`
    varying vec2 at;
    void main(){at=uv;gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader:`
    varying vec2 at;
    uniform float clock;
    uniform sampler2D noise;
    float f(vec2 p) {
      return texture2D(noise,p).r*.49+texture2D(noise,p*2.4).r*.25+
             texture2D(noise,p*5.3).r*.14+texture2D(noise,p*11.4).r*.08+
             texture2D(noise,p*23.).r*.04;
    }
    void main() {
      vec2 p=at;
      float h=clamp((p.y-.61)*2.45,0.,1.);
      vec3 c=mix(vec3(1.,.661,.51),vec3(.19,.56,.82),pow(h,.86));
      float glow=clamp(1.-length((p-vec2(.04,.72))*vec2(1.32,1.92)),0.,1.);
      c=mix(c,vec3(1.,.847,.668),pow(glow,1.75)*.97);
      vec2 u=(p+vec2(-clock*.0013,0.))*vec2(.029,.018);
      float fluff=f(u*.85+.122);
      float density=fluff-.37-h*h*.36+.038*sin(29.*p.x);
      float rim=fluff-f(u*.85+.122+vec2(-.0007,.0007));
      float billow=f(u*1.54+vec2(.221,.542)-vec2(clock*.00004,0.));
      vec3 cloud=mix(vec3(.726,.428,.516),vec3(1.,.89,.81),
                     clamp(.11+rim*3.1+h*.5+glow*.26+(billow-.4)*.8,0.,1.));
      c=mix(c,cloud,smoothstep(-.047,.035,density)*.88);
      c+=.068*smoothstep(-.03,.012,density)*(1.-smoothstep(.015,.061,density));
      float haze=f(u*vec2(.5,4.1)+vec2(.36,.04));
      c+=vec3(.125,.103,.091)*smoothstep(.54,.78,haze);
      c+=.27*pow(glow,7.);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  }));
  sky.frustumCulled=false; sky.renderOrder=999; scene.add(sky);

  // One orthographic depth map for the whole city, generated just once.
  // A box projects to a hexagon. Intersect its three depth intervals per texel.
  const sw=1536, sh=1024, sun=new Uint8Array(sw*sh*2); sun.fill(255);
  function shadow(x,y,z,w,h,d) {
    const xmin=x-w/2,xmax=x+w/2;
    const u0=4*(192+z-d/2+xmin*.45),u1=4*(192+z+d/2+xmax*.45);
    const v0=4*(84+y+xmin*.86),v1=4*(84+y+h+xmax*.86);
    for(let j=Math.max(0,Math.floor(v0));j<sh&&j<=v1;j++){
      let v=(j+.5)/4-84-y;
      let l=Math.max(xmin,(v-h)/.86),r=Math.min(xmax,v/.86);
      for(let i=Math.max(0,Math.floor(u0));i<sw&&i<=u1;i++){
        const u=(i+.5)/4-192-z;
        const near=Math.max(l,(u-d/2)/.45);
        if(near>Math.min(r,(u+d/2)/.45))continue;
        const index=(j*sw+i)*2, value=Math.max(0,Math.floor((near+160)*204.8));
        if(value<(sun[index]*256+sun[index+1])){
          sun[index]=value>>8; sun[index+1]=value&255;
        }
      }
    }
  }
  const dmap=new T.DataTexture(sun,sw,sh,T.RGFormat);
  dmap.needsUpdate=true;
  const sign=surface(2048,620);
  function lettering(ctx,text,w,h,x,y,font='900 500px "Arial Black", Arial, sans-serif'){
    ctx.save();ctx.font=font;ctx.textAlign='center';ctx.textBaseline='alphabetic';
    const m=ctx.measureText(text);
    ctx.translate(x,y);ctx.scale(w/(m.actualBoundingBoxLeft+m.actualBoundingBoxRight),
                                    h/(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent));
    ctx.fillText(text,(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,
      (m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);ctx.restore();
  }
  sign.fillStyle='#fff';StageType.draw(sign,'DREAM',2000,596,1024,310);
  const mask=texture(sign,false);
  camera.position.set(0,50,166); camera.rotation.x=-.125; camera.updateMatrixWorld();
  // Lock the projected letters to the final view. As the camera moves,
  // adjacent parts of each letter travel at different speeds.
  const photo = new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  const bmat=new T.ShaderMaterial({
    uniforms:{clock,pulse,photo:{value:photo},dmap:{value:dmap},mask:{value:mask}},
    vertexColors:true,
    vertexShader:`
      varying vec3 world,tint,N;
      varying vec2 st;
      varying vec3 key;
      attribute vec3 params;
      void main(){
        key=params; tint=color; world=position;N=normal;st=uv;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      varying vec3 world,tint,N;
      varying vec2 st;
      varying vec3 key;
      uniform sampler2D dmap,mask;
      uniform mat4 photo;
      uniform float clock,pulse;
      float hash(vec2 p) {
        vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      float sun(vec2 q) {
        vec2 r=texture2D(dmap,q).rg;
        float cover=dot(r,vec2(318.75,1.245117))-160.;
        return smoothstep(-.08,.12,cover-world.x+.29);
      }
      void main(){
        vec2 s=(vec2(world.z,world.y)+world.x*vec2(.45,.86)+vec2(192.,84.))/vec2(384.,256.);
        vec2 ds=vec2(.00032,.00047);
        float lit=(sun(s-ds)+sun(s+ds)+sun(s+vec2(ds.x,-ds.y))+sun(s+vec2(-ds.x,ds.y)))*.25;
        if(s.x<0.||s.x>1.||s.y<0.||s.y>1.)lit=1.;
        vec3 dir=normalize(vec3(-1.,.86,.45));
        float lambert=max(dot(dir,N),0.);
        float direct=lit*lambert*(.97+.057*pulse);
        float amb=.56+.28*N.y-.14*N.x;
        float height=smoothstep(8.,50.,world.y);
        float sweep=sin(.26*world.x+.19*world.z-.78*clock);
        vec3 paper=tint*mix(.55,1.,height)*(.96+.04*hash(floor(st*1.32)));
        vec3 day=paper*(amb*vec3(.87,.74,.93)+direct*vec3(1.66,1.01,.70));
        vec3 c=day;
        float style=key.x,id=key.y;
        float glass=0.,shine=0.;
        float dist=distance(cameraPosition,world);
        if(style>0.){
          vec2 grid=st*vec2(key.z,1.12+.14*id);
          vec2 cell=floor(grid), rad=abs(fract(grid)-.5);
          float lum=hash(cell+id*73.2),row=hash(vec2(cell.y,id)),col=hash(vec2(id,cell.x));
          vec2 size=vec2(.35,.32);
          if(style>1.5)size=vec2(.46,.36);
          if(style>2.5)size=vec2(.438,.19);
          if(style>3.5)size=vec2(.29,.415);
          if(style>4.5)size=vec2(.19,.27);
          vec2 aa=clamp(fwidth(grid)*.54,.015,.44);
          vec2 u=1.-smoothstep(size-aa,size+aa,rad);
          glass=u.x*u.y;
          float blinds=smoothstep(.56,.61,fract(grid.y)+.24*lum);
          float sky=clamp(.25+.33*id+height*.45+.48*row-.2*blinds,0.,1.);
          vec3 windows=mix(vec3(.035,.048,.089),vec3(.20,.39,.52),sky*sky);
          windows*=.43+.53*lum+.4*col;
          windows+=.16*tint;
          windows*=amb+direct*.45;
          shine=smoothstep(.76,.99,col)*(.6+.4*row)*lit;
          float glint=pow(max(sweep,0.),26.)*shine;
          windows+=glint*vec3(.57,.34,.224)*(.73+.17*pulse);
          windows+=shine*vec3(.41,.178,.133);
          windows+=smoothstep(.94,.978,lum)*vec3(.485,.238,.124)*(.45+.04*pulse);
          if(style>1.5&&style<3.5) {
            float rib=smoothstep(.475-aa.y,.475+aa.y,rad.y);
            c*=1.-.54*rib;
          }
          c=mix(c,windows,glass);
          c*=.932+.068*row;
        }
        vec4 finalP=photo*vec4(world,1.);
        vec2 p=finalP.xy/finalP.w*.5+.5;
        vec2 mark=(p-vec2(.475,.382))/vec2(.596,.277)+.5;
        float a=texture2D(mask,clamp(mark,0.,1.)).a;
        a*=smoothstep(17.,28.,world.z)*(1.-smoothstep(132.,140.,world.z));
        vec3 paint=vec3(1.,.93,.874)*(.76+.13*lit-.364*glass+.085*shine-.26*N.x+.04*pulse)+c*.247;
        c *= mix(1.,.46,smoothstep(14.,35.,world.z));
        c = pow(c,vec3(1.18,1.22,1.205));
        c=mix(c,paint,a*.969);
        float fog=1.-exp(-.0000095*dist*dist);
        float glow=clamp(.5-(world.x-cameraPosition.x)/dist,0.,1.);
        c+=vec3(.055,.022,.009)*glow*glow*smoothstep(13.,45.,world.y);
        vec3 haze=mix(vec3(.825,.5,.576),vec3(1.,.715,.561),clamp(.45-world.x*.007,0.,1.));
        c=mix(c,haze,fog*.83);
        c+=vec3(.018,.007,.023);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  });
  const positions=[],normals=[],colors=[],uvs=[],params=[],indices=[];
  const work=new T.Color();
  function quad(a,b,c,d,nx,ny,nz,w,h,rgb,style,id,freq) {
    const k=positions.length/3;
    positions.push(...a,...b,...c,...d);
    uvs.push(0,0,w,0,w,h,0,h);
    for(let i=0;i<4;i++){
      normals.push(nx,ny,nz);colors.push(rgb.r,rgb.g,rgb.b);params.push(style,id,freq);
    }
    indices.push(k,k+1,k+2,k,k+2,k+3);
  }
  function block(x,y,z,w,h,d,color,style=0,casts=false){
    const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2,g=y+h;
    const id=random(),freq=(1.08+.72*id)*(style===3 ? .51 : 1);
    work.set(color);
    quad([a,y,e],[b,y,e],[b,g,e],[a,g,e],0,0,1,w,h,work,style,id,freq);
    if(b>.12)quad([a,y,c],[a,y,e],[a,g,e],[a,g,c],-1,0,0,d,h,work,style,id,freq);
    if(a<-.12)quad([b,y,e],[b,y,c],[b,g,c],[b,g,e],1,0,0,d,h,work,style,id,freq);
    quad([a,g,e],[b,g,e],[b,g,c],[a,g,c],0,1,0,w,d,work,0,id,freq);
    if(casts)shadow(x,y,z,w,h,d);
  }
  const paint=['#ffefe4','#eedbd0','#ede6d5','#fff3de','#bcafb5','#bfcddd','#98b7c6',
               '#be624d','#eb9579','#e85647','#ffb5a1','#535971','#273654','#296984','#408585'];
  const ivory=0xffebd2, blue=0x385064, rust=0xb84f38, concrete=0xb7b2b2, ink=0x223041;
  function tower(x,z,w,h,d,style,tint,feature=true) {
    const stepped=feature&&random()>.76;
    const top=stepped?h-2.4:h;
    block(x,0,z,w,top,d,tint,style,true);
    if(stepped){
      block(x,top,z,w*.84,1.45,d*.79,tint,style,true);
      block(x,top+1.45,z,w*.65,.95,d*.68,tint,0,true);
      w*=.65;d*=.68;
    }
    if(!feature)return;
    const trim=pick([ivory,ivory,tint,blue,concrete]);
    block(x,h,z,w+.13,.17,d+.13,trim);
    block(x,h+.17,z,w-.18,.044,d-.18,concrete);
    if(random()>.56){
      const end=style===4?1:3;
      for(let i=0;i<=end;i++)
        block(x-w*.48+i*w*.96/end,0,z+d/2,.19,h,.23,trim);
    }
    if(style===3||random()>.7){
      const count=Math.min(6,Math.floor(h/5));
      for(let i=1;i<count;i++)
        block(x,h-4*i,z,w+.16,.24,d+.16,trim);
    }
    const roof=h+.215;
    const hut=1.04+random()*1.59;
    block(x,roof,z,w*.37,hut,d*.37,pick([ivory,concrete,blue,tint]),0,true);
    block(x,roof+hut,z,w*.4,.12,d*.4,trim);
    if(random()>.48) {
      const mast=1.65+random()*4.2;
      block(x,roof+hut,z,.088,mast,.088,blue);
      block(x,roof+hut+mast*.5,z,.53,.068,.09,blue);
      block(x,roof+hut+mast,z,.14,.16,.14,rust);
    }
    if(Math.abs(x)<52&&z>-44) {
      const localSeed=seed;
      if(Math.abs(x)<35&&z>-30){
        // Louvres, access doors and utility rails on the nearer roofs.
        const edge=z+d*.185;
        block(x-.17*w,roof,edge+.02,.39,.79,.04,blue);
        for(let k=0;k<4;k++)block(x+.045*w,roof+.18+k*.125,edge+.02,.63,.058,.048,ink);
        const f=roof+.107;
        if(random()>.4){
          for(let k=-3;k<=3;k++)block(x+w*.145*k,f-.115,z-d*.43,.055,.46,.055,blue);
          block(x,f+.344,z-d*.43,w*.902,.045,.055,blue);
          block(x,f+.17,z-d*.43,w*.902,.025,.055,blue);
        }
        const bx=x+w*.36,bz=z-d*.18;
        block(bx,roof,bz,.48,.72,.69,trim);
        block(bx,roof+.72,bz,.34,.35,.39,blue);
        block(bx,roof+1.07,bz,.47,.058,.55,trim);
      }
      seed=localSeed;
      for(let i=0;i<3;i++){
        const px=x-w*.34+i*.84,pz=z+d*.32;
        block(px,roof,pz,.72,.47,1.04,concrete,0,true);
        block(px,roof+.47,pz,.51,.026,.52,blue);
        if(Math.abs(x)<32&&z>-20) {
          const localSeed=seed;
          for(let l=-2;l<=2;l++)block(px+l*.085,roof+.5,pz,.028,.03,.55,trim);
          for(let l=0;l<3;l++)block(px,roof+.106+l*.098,pz+.53,.535,.052,.038,ink);
          seed=localSeed;
        }
      }
    }
  }
  for(let j=0;j<29;j++){
    const z=111-j*10.2;
    const count=Math.min(24,Math.ceil(4+(166-z)*.075));
    for(let i=-count;i<=count;i++){
      const x=i*9.19+((j%2)*.5-.24)*8.9+(random()-.5)*.84;
      const far=z<-38;
      let h=22+random()*22;
      if(far)h=29+random()*30+(random()>.89?random()*13:0);
      else if(z<0)h+=6;
      else if(z<110&&z>43&&Math.abs(x)<37)h=31+random()*13;
      if(z<0&&z>-40&&Math.abs(x)<29)h=Math.min(h,39.8);
      if(z>=0)h=Math.min(h,44.3);
      if(j===0&&i===-3)continue;
      const style=pick([1,1,2,2,2,3,3,4,5]);
      tower(x,z,4.3+3.68*random(),h,5.3+3.56*random(),style,pick(paint),z>-69);
    }
  }
  for(let i=-3;i<=3;i++) {
    const x=i*8.55;
    if(i===2)continue;
    tower(x,122,7.4,24+random()*8,7.9,pick([2,3,4]),pick(paint));
    if(Math.abs(i)<3)tower(x,134,7.6,22+random()*6,8.5,1,pick(paint));
  }
  block(-28.9,0,111,8.36,44.46,8.45,'#dc4137',0,true);
  block(-28.9,0,115.35,1.07,44.46,.33,'#30313b');
  block(-28.9,44.46,111,8.46,.21,8.52,ivory);
  block(-28.9,44.67,111,4.16,1.36,4.13,rust);
  block(-28.9,46.03,111,4.21,.109,4.16,concrete);
  for(let i=0;i<14;i++){
    const z=107.44+i*.56;
    block(-24.72,0,z,.12,44.46,.104,rust);
    block(-32.57+.56*i,0,115.236,.067,44.46,.11,rust);
  }
  for(let i=0;i<4;i++)block(-28.73+.26*i,35,115.583,.081,9.43,.115,ink);

  // Advertising on the roofs. All imagery is drawn in the page so the
  // player can also run as a local file without any image requests.

  function marquee(x,y,z,w,h,draw,supports=1.4) {
    const cw=768, ch=Math.round(768*h/w), ctx=surface(cw,ch);

    draw(ctx,cw,ch);
    const face=new T.Mesh(new T.PlaneGeometry(w,h),
      new T.MeshBasicMaterial({map:texture(ctx)}));
    face.position.set(x,y,z);
    scene.add(face);
    if(z<126)block(x,0,z-.88,w+.24,y-h*.5-supports*.37,2.1,blue,4,true);
    block(x,y-h*.5-.085,z-.16,w+.2,h+.17,.28,ink,0,true);
    block(x,y-h*.5-.19,z-.05,w+.48,.13,.59,blue);
    for(let i=-1;i<=1;i++){
      block(x+i*w*.4,y-h*.5-supports,z-.21,.15,supports,.25,blue);
      block(x+i*w*.35,y+h*.5+.08,z,.09,.09,.68,ink);
      block(x+i*w*.35,y+h*.5+.015,z+.32,.44,.18,.13,blue);
      block(x+i*w*.35,y+h*.5-.025,z+.4,.33,.072,.025,ivory);
    }

    return face;
  }
  function banner(text,bg,fg,slant=false) {
    return function(ctx,w,h) {
      ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
      ctx.fillStyle=fg;
      if(text==='MAYDAY RECORDS')StageType.draw(ctx,text,w*.9,h*.69,w*.5,h*.5);
      else lettering(ctx,text,w*.9,h*.69,w*.5,h*.5,(slant?'italic ':'')+'900 224px Arial, sans-serif');
    };
  }
  function launch(ctx,w,h) {
    ctx.fillStyle='#162d41';ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#ecfcff';ctx.beginPath();
    ctx.moveTo(w*.29,h*.08);ctx.lineTo(w*.71,h*.08);
    ctx.lineTo(w*.71,h*.49);ctx.lineTo(w*.5,h*.63);ctx.lineTo(w*.29,h*.49);ctx.fill();
    ctx.fillStyle='#1b334a';lettering(ctx,'π',134,132,w*.5,h*.32);
    ctx.fillStyle='#93dcdc';
    for(const [k,x,y] of [['W',.146,.17],['O',.146,.42],['R',.854,.17],['K',.854,.42]])
      StageType.draw(ctx,k,84,85,x*w,y*h);
    ctx.fillStyle='#d8edeb';ctx.fillRect(30,h*.68,w-60,h*.28);
    ctx.fillStyle='#fc4e48';
    for(const x of [.13,.87])for(const y of [.76,.88]){
      ctx.beginPath();ctx.arc(x*w,y*h,36,0,Math.PI*2);ctx.fill();
    }
    ctx.fillStyle='#192742';lettering(ctx,'M A Y D A Y',w*.47,h*.095,w*.5,h*.82);
  }
  function sleeve(ctx,w,h) {
    ctx.fillStyle='#08ced0';
    ctx.fillRect(0,0,w,h);
    if(vivaArt.naturalWidth) ctx.drawImage(vivaArt,0,0,w,h);
  }
  marquee(-10.8,44.64,-12,11,1.83,banner('[mayday] [mayday]','#3f303d','#fff1dc'),9);
  marquee(5.4,45.81,-11,9.1,2.09,banner('MAYDAY RECORDS','#03abcb','#fff6e2'),8);
  marquee(-1.42,43.19,15,6.42,1.22,banner('DON’T STOP','#fff4d9','#272f44',true),15);
  marquee(-22.9,43.94,4,6.1,3.9,banner('5525','#187a8c','#fff4de',true),13);
  marquee(14.58,45.1,39,6.58,6.19,launch,14);
  marquee(-25.1,43.81,45,9.8,2.55,banner('MAYDAY','#eb563a','#fff4d9',true),15);
  marquee(-17.85,33.35,121.54,10.5,1.84,banner('[mayday] [mayday]','#2b2942','#faefe1'),14);
  block(18.8,0,122,8.82,37.5,8.07,'#3f475c',3,true);
  const sleeveTexture=marquee(19.42,42.01,127.48,9.96,6.17,sleeve,3).material.map;
  if(!vivaArt.complete) vivaArt.addEventListener('load',()=>{
    sleeve(sleeveTexture.image.getContext('2d'),sleeveTexture.image.width,sleeveTexture.image.height);
    sleeveTexture.needsUpdate=true;
  },{once:true});
  for(let i=-2;i<=2;i++){
    const x=19.42+i*2.23;
    block(x,45.14,127.79,.075,.24,.76,blue);
    block(x,45.02,128.12,.42,.185,.28,ink);
    block(x,44.98,128.09,.365,.055,.218,ivory);
  }
  for(let i=-5;i<=5;i++)block(19.42+.95*i,38.7,127.64,.036,.49,.054,blue);
  block(19.42,39.17,127.64,10,.037,.054,blue);

  function airship() {
    const ship=new T.Group();
    const body=surface(1536,1536);
    body.fillStyle='#fff1d8';body.fillRect(0,0,1536,1536);
    body.fillStyle='#fd906b';body.fillRect(0,917,1536,317);
    body.fillStyle='#d1503e';body.fillRect(0,925,1536,14);
    for(const x of [1159,1191]){
      body.fillStyle='#ec6445';body.fillRect(x,0,x===1159?15:76,1536);
    }
    for(let i=0;i<40;i++){
      const k=i*38.4;
      body.fillStyle='rgba(121,51,55,0.11)';body.fillRect(0,k,1536,1.5);
      body.fillStyle='rgba(255,255,255,0.52)';body.fillRect(0,k+1.5,1536,1.5);
      if(!(i%2)){
        body.fillStyle='rgba(106,38,32,0.05)';body.fillRect(i%4*32,k,1536,38.4);
      }
    }
    for(let i=0;i<15;i++){
      body.fillStyle='rgba(114,74,57,.136)';body.fillRect(i*100,0,2,1536);
    }
    body.fillStyle='#203147';lettering(body,'MAYDAY',612,124,667,799,'italic 900 172px Arial, sans-serif');
    body.fillStyle='#20485b';lettering(body,'F L Y    T O    2 0 2 5',360,28,666,890);
    const points=[],tex=[],idx=[];
    for(let j=0;j<=48;j++){
      const angle=(j/48-.5)*Math.PI*2;
      for(let i=0;i<=56;i++){
        const u=i/56*Math.PI, a=-Math.cos(u);
        const r=2.36*Math.pow(Math.sin(u),1.055)*(1.-a*.28);
        points.push(a*7.45,r*Math.sin(angle),r*Math.cos(angle));
        tex.push(.5+a*.5,j/48);
        if(i<56&&j<48) {
          const k=j*57+i;
          idx.push(k,k+1,k+58,k,k+58,k+57);
        }
      }
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
    geometry.setIndex(idx);geometry.computeVertexNormals();
    const hull=new T.Mesh(geometry,new T.MeshLambertMaterial({map:texture(body)}));
    ship.add(hull);
    const dark=ink,orange=0xf97244,shell=0xffebd4;
    const shipParts=[];
    const unit=new T.BoxGeometry();
    function add(g,m,x,y,z,w=1,h=1,d=1) {
      const part=new T.Object3D();
      part.position.set(x,y,z);part.scale.set(w,h,d);
      shipParts.push([part,g,new T.Color(m)]);
      return part;
    }
    const fin=new T.Shape();
    fin.moveTo(4.12,.05);fin.lineTo(4.42,1.47);fin.lineTo(6.32,2.48);
    fin.lineTo(7.16,2.48);fin.lineTo(7.15,1.65);fin.lineTo(6.8,.34);
    const wing=new T.ExtrudeGeometry(fin,{depth:.055,bevelEnabled:false});
    for(let i=0;i<4;i++) {
      const a=i*Math.PI*.5;
      add(wing,orange,0,0,0).rotation.x=a;
      add(unit,shell,5.95,1.61*Math.cos(a),1.61*Math.sin(a),2.23,.16,.074).rotation.x=a;
    }
    add(unit,shell,-1.32,-2.5,0,2.6,.66,.83);
    add(unit,dark,-1.36,-2.51,0,2.58,.3,.86);
    add(unit,dark,-1.28,-2.86,0,2.05,.11,.76);
    for(let i=0;i<5;i++)add(unit,shell,-2.25+i*.48,-2.51,0,.054,.36,.874);
    const engine=new T.SphereGeometry(1,12,10);
    for(const k of [-1,1]) {
      add(engine,orange,.44,-2.29,.81*k,.58,.23,.22);
      add(unit,dark,.95,-2.29,.81*k,.08,.16,.52);
    }
    // All fixed metalwork shares one draw call on each airship.
    const parts=new T.BufferGeometry(),xyz=[],norm=[],tints=[];
    for(const [part,g,col] of shipParts){
      part.updateMatrix();
      const mesh=g.index?g.toNonIndexed():g.clone();
      mesh.applyMatrix4(part.matrix);
      xyz.push(...mesh.attributes.position.array);
      norm.push(...mesh.attributes.normal.array);
      for(let i=0;i<mesh.attributes.position.count;i++)tints.push(col.r,col.g,col.b);
    }
    parts.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    parts.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
    parts.setAttribute('color',new T.Float32BufferAttribute(tints,3));
    ship.add(new T.Mesh(parts,new T.MeshLambertMaterial({vertexColors:true})));
    return ship;
  }
  scene.add(new T.HemisphereLight(0xfff7f6,0xffb092,1.86));
  const sunKey=new T.DirectionalLight(0xffe4cb,2.72);
  sunKey.position.set(-22,23,10);scene.add(sunKey);
  const balloon=airship(), distant=balloon.clone();
  distant.rotation.set(.05,Math.PI+.47,-.108);distant.scale.setScalar(.79);
  balloon.rotation.set(.08,-.18,.069);
  scene.add(balloon,distant);
  const geometry = new T.BufferGeometry();
  for(const [name, arr, size] of [['position',positions,3],['normal',normals,3],['color',colors,3],['params',params,3],['uv',uvs,2]])
    geometry.setAttribute(name,new T.Float32BufferAttribute(arr,size));
  geometry.setIndex(indices);
  for(const arr of [positions,normals,colors,params,uvs,indices])arr.length=0;
  const city=new T.Mesh(geometry,bmat);
  city.frustumCulled=false;
  scene.add(city);
  function update(t,beat=0,hit=0,reduced=false) {
    const tm=t-145.25, u=clamp(tm/19.55), q=1-Math.pow(1-u,1.82);
    clock.value=tm;
    balloon.position.set(33.1-.477*(tm-14),58.58+.31*Math.sin(tm*.75),97.4);
    distant.position.set(-94+tm*.631,74.44+.75*Math.cos(tm*.61),-21);
    pulse.value=reduced?0:hit;
    camera.zoom=1+.0065*clamp((t-164)/15);
    camera.updateProjectionMatrix();
    camera.position.set(0,50,lerp(22,166,q));
    camera.rotation.x=-.125;
  }
  return {scene,camera,update};
};
