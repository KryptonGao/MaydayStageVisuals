'use strict';
Stage.billiards=(()=>{
  const {T,aspect,material,pass,paint,draw,random,alpha,add,clamp,ramp,ease}=Stage;
  // Times refer to the 30 fps concert recording. Angle zero faces the audience.
  // number, x, y, radius (units of screen height), fade-in, fade-out, phase, period, RGB
  const cues=[
    [2,.642,.421,.061,10.9,12.2,77.9,79.1,27,36,[.055,.15,.77]],
    [12,.323,.641,.087,9.9,11.8,75.3,77.1,38.3,36,[.465,.172,.79]],
    [7,.683,.713,.093,9.9,11.8,83.8,85.2,19,36,[.98,.144,.04]],
    [11,.148,.361,.122,14,15.2,89.26,89.4,18.5,17.5,[.98,.042,.083]],
    [6,.854,.263,.12,18.7,20.6,89.26,89.4,21,17.5,[.31,.91,.083]],
    [9,.5,.57,.147,9.08,9.73,89.26,89.4,14.1,36,[1,.585,.009]]
  ];
  const atmosphere = pass(`
    void main(){
      vec2 p=(v-vec2(.46,.49))*vec2(1.5,1.);
      float haze=noise2(v*vec2(7.,3.)+vec2(time*.013,-.04*time))*.42+.58;
      vec3 c=vec3(.0009,.002,.005)+vec3(.024,.023,.036)*haze*exp(-4.*dot(p,p));
      vec2 q=v-vec2(.45,.6);
      c+=vec3(.023,.01,.002)*exp(-13.*dot(q,q))*haze;
      float rays=noise2(vec2(24.*(p.x-.4*p.y)+.09*time,time*.062));
      c+=vec3(.011,.013,.022)*haze*rays*pow(v.y,1.9)*exp(-2.*abs(p.x));
      // Light leaks through the dark scrim immediately before the first projection.
      float pre=smoothstep(1.,8.8,time)*(1.-smoothstep(9.08,9.65,time));
      vec2 focus=(v-vec2(.5,.724))*vec2(1.77778,1.);
      float distanceToCenter=length(focus);
      c+=vec3(1.,.58,.16)*pre*exp(-distanceToCenter*8.)*.19*haze;
      c+=vec3(1.,.75,.42)*pre*exp(-abs(distanceToCenter-.147)*138.)*smoothstep(.03,.15,focus.y-focus.x)*.19;
      gl_FragColor=vec4(c,1.);
    }`);
  const rng=random(5225);
  const geo=new T.BufferGeometry(),pos=[];
  for(let i=0;i<1900;i++)pos.push(rng(),rng(),rng());
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  const dustMat=material(`
    varying vec3 color;
    void main(){
      float id=position.z;
      vec2 p=position.xy;
      p+=vec2(.006*sin(7.*id+time*.16)+time*.0013,.004*time*(.2+id));
      p=fract(p);
      float blur=pow(id,19.);
      float lum=.07+.32*sq(sin(time*(.22+id*.4)+id*323.));
      color=mix(vec3(1.,.71,.48),vec3(.52,.72,1.),step(.47,fract(id*129.)))*lum*(1.-blur*.94);
      gl_Position=vec4(p*2.-1.,0.,1.);
      gl_PointSize=max(1.,px*(1.5+3.*id+15.*blur));
    }`,`
    varying vec3 color;
    void main(){float d=length(gl_PointCoord-.5); gl_FragColor=vec4(color,1.-smoothstep(.04,.49,d));}
  `,{}, {...add,depthWrite:false,depthTest:false});
  const dust=new T.Points(geo,dustMat),cam=new T.Camera();
  dust.frustumCulled=false;
  const label=document.createElement('canvas');
  label.width=512; label.height=512*cues.length;
  const ctx=label.getContext('2d');
  ctx.fillStyle='#000';ctx.fillRect(0,0,label.width,label.height);
  ctx.fillStyle='#fff';ctx.textBaseline='alphabetic';ctx.textAlign='center';
  ctx.font='900 310px "Helvetica Neue",Arial,sans-serif';
  cues.forEach(([n],i)=>{
    ctx.save();ctx.translate(256,512*i+256);ctx.scale(n===11||n===12?.84:.92,1.18);
    const tm=ctx.measureText(String(n));
    ctx.fillText(String(n),0,(tm.actualBoundingBoxAscent-tm.actualBoundingBoxDescent)*.5);
    if(n===6||n===9)ctx.fillRect(-54,127,108,12);
    ctx.restore();
  });
  const glyph=new T.CanvasTexture(label);
  glyph.anisotropy=4;
  // Analytic sphere normals. The numeral is decal-mapped in the rotating local frame.
  const enamel=material(`
    uniform vec2 center;
    uniform float radius;
    varying vec2 p;
    void main(){
      p=position.xy*2.05;
      gl_Position=vec4((center-vec2(.5))*2.*vec2(1.,-1.)+p*vec2(.5625,1.)*radius*2.,0.,1.);
    }`,`
    varying vec2 p;
    uniform float turn,opacity,idx,striped,hero,lowKey,radius;
    uniform vec3 base;
    uniform sampler2D glyph;
    float box(vec2 p,vec2 s,float r) {
      vec2 a=abs(p)-s;return 1.-smoothstep(0.,r,max(a.x,a.y));
    }
    void main(){
      float d=length(p), aa=.86/(radius*1080.*px);
      if(d>1.+aa){
        float a=exp(-(d-1.)*5.7)*(.04+.035*hero)*opacity;
        gl_FragColor=vec4(base*.94,a); return;
      }
      vec3 n=vec3(p,sqrt(max(.0001,1.-dot(p,p))));
      vec3 r=reflect(vec3(0.,0.,-1.),n);
      vec3 local=vec3(n.x*cos(turn)-n.z*sin(turn),n.y,n.z*cos(turn)+n.x*sin(turn));
      vec2 decal=vec2(local.x*sign(local.z),local.y);
      float spot=(1.-smoothstep(.428-aa,.428+aa,length(decal)))*max(step(.0,local.z),hero);
      float chalk=texture2D(glyph,vec2(decal.x/.86+.5,1.-(idx+.5-decal.y/.86)/6.)).r*spot;
      float band=mix(1.,1.-smoothstep(.506-aa,.506+aa,abs(n.y-.015*n.z)),striped);
      vec3 ivory=vec3(.984,.955,.902);
      vec3 coat=mix(mix(ivory,base,band),ivory,spot);
      coat=mix(coat,vec3(.009,.005,.013),chalk);
      vec3 L=normalize(vec3(-.73,.64,.56-lowKey*.34));
      float diffuse=pow(sat((dot(n,L)+.32)/1.32),1.26+lowKey*.95);
      float bounce=pow(max(dot(n,normalize(vec3(-.28,-.85,.24))),0.),7.);
      float fresnel=pow(1.-n.z,3.);
      float fill=.22+.12*hero-lowKey*.135;
      vec3 c=coat*(vec3(.62,.72,1.)*fill+(1.08+.135*hero+.055*kick)*diffuse*vec3(1.06,1.,.94));
      c+=coat*bounce*mix(base,vec3(1.,.92,.8),.5)*.34;
      c+=base*pow(max(0.,-p.y),4.)*.1;
      c+=vec3(.65,.81,1.)*fresnel*(.16+.4*max(.0,p.y))*(1.-.45*lowKey);
      c+=base*pow(sat(dot(n,normalize(vec3(-.6,.32,.74)))),8.)*.19*band*(1.-spot);
      // Wide key bank and long reflected strip lights on the lacquer.
      float spec=pow(sat(dot(n,normalize(vec3(-.56,.52,.76)))),30.);
      c+=vec3(1.,.94,.86)*(.27*spec+.40*pow(spec,7.));
      vec2 q=vec2(r.x*.80+r.z*.60,r.y)-vec2(0.,.72);
      q.x+=q.y*.46;
      float soft=box(q,vec2(.298,.059),.047)*smoothstep(-.1,.18,r.z);
      c+=vec3(1.,.984,.955)*soft*(.33+.34*step(.09,fract(q.x*5.)));
      c+=vec3(.67,.81,1.)*pow(max(dot(n,normalize(vec3(.93,.36,.18))),.0),115.)*.51;
      vec2 glint=vec2(r.z,r.y)-vec2(-.63,.24);
      c+=vec3(.66,.84,1.)*box(glint,vec2(.021,.37),.049)*step(0.,p.x)*.45;
      c+=vec3(1.,.67,.43)*pow(sat(dot(n,normalize(vec3(-.98,-.05,.26)))),75.)*.68;
      float glitters=hash21(floor(vec2(atan(local.z,local.x)*38.,local.y*45.)));
      c+=vec3(1.,.89,.74)*smoothstep(.966,1.,glitters)*.21*smoothstep(.66,1.,d);
      c*=1.-.17*smoothstep(.987,1.,d);
      c*=1.-.82*chalk;
      gl_FragColor=vec4(c,opacity*(1.-smoothstep(1.-aa,1.+aa,d)));
    }`,{center:new T.Vector2(),radius:0,turn:0,opacity:0,idx:0,striped:0,hero:0,lowKey:0,base:new T.Vector3(),glyph},
    {...alpha,depthTest:false,depthWrite:false});
  const ball=new T.Mesh(new T.PlaneGeometry(2,2),enamel);
  ball.frustumCulled=false;
  function render(t,poster=false){
    if(!poster)paint(atmosphere);
    draw(dust,cam);
    cues.forEach(([n,x,y,r,inAt,litAt,outAt,offAt,front,period,rgb],i)=>{
      if(poster && n!==9) return;
      let opacity=ease(inAt,litAt,t)*(1-ease(outAt,offAt,t));
      const motion=1-ease(10,21,t);
      if(n===9)y-=.294*(1-ramp(9.08,45.8,t));
      if(n===12)x-=.073*motion;
      if(n===2||n===7)x+=.05*motion;
      let turn=2*Math.PI*(t-front)/period;
      if(poster){x=.712;y=.412;r=.24;turn=-.136;opacity=1}
      if(opacity<=0)return;
      enamel.uniforms.center.value.set(x,y);
      enamel.uniforms.base.value.set(...rgb);
      enamel.set('radius',r).set('opacity',opacity).set('turn',turn).set('idx',i)
        .set('hero',+(n===9)).set('striped',+(n>8)).set('lowKey',n===2?1:n===7?.8:n===9?0:.27);
      draw(ball,cam);
    });
  }
  return render;
})();
