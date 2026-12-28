(() => {
  const T=THREE;
  function instances(size){
    const quad=new T.PlaneGeometry(1,1);
    const geo=new T.InstancedBufferGeometry();
    geo.index=quad.index; geo.attributes=quad.attributes;
    const data=new T.InstancedBufferAttribute(new Float32Array(size*4),4);
    geo.setAttribute('info',data); geo.instanceCount=size;
    return [geo,data];
  }
  Tang.makeFire=(world,U)=>{
    const [geometry,info]=instances(32);
    const material=new T.ShaderMaterial({
      uniforms:U, transparent:true, depthWrite:false, blending:T.AdditiveBlending,
      vertexShader:`
        attribute vec4 info;
        varying vec2 p;
        varying float seed, alpha;
        void main(){
          vec4 a=viewMatrix*vec4(info.xyz,1.);
          alpha=smoothstep(.52,2.85,-a.z);
          seed=fract(sin(info.x*3.76)*515.);
          p=vec2(position.x*2.25,position.y*2.36+.78);
          a.xy+=p*info.w;
          gl_Position=projectionMatrix*a;
        }`,
      fragmentShader:Tang.shaders.common+`
        varying vec2 p;
        varying float seed,alpha;
        void main(){
          vec2 q=p;
          float t=time*(1.4+.54*seed)+seed*14.;
          float s=length(q*vec2(.98,.65)-vec2(0.,.2));
          vec2 f=q*vec2(4.61,2.04)-vec2(seed,t*1.6);
          q.x-=q.y*.15+.35*(fb(f*.67)-.5)*q.y;
          float g=fb(f*1.56+fb(f*2.62)*2.);
          float e=fb(vec2(q.x*8.1-t*.34,q.y*3.44-t*4.1)+vec2(2.7*g));
          float h=.856-abs(q.x)*1.16-max(.0,q.y)*.736+1.34*(g-.54)+.83*(e-.49);
          h*=smoothstep(-.108,.086,q.y)*(1.-smoothstep(1.24,1.78,q.y));
          h*=1.-smoothstep(.58,1.04,abs(q.x));
          vec3 col=flame(h*1.33);
          col+=vec3(.96,.154,.006)*pow(sat(1.-s*.935),3.)*(.71+.3*g+.14*bass);
          gl_FragColor=vec4(col,alpha*fire);
        }`
    });
    const fires=new T.Mesh(geometry,material);
    fires.frustumCulled=false;
    world.add(fires);
    return (lights,q)=>{
      fires.visible=q.fire>.01;
      geometry.instanceCount=Math.min(info.count,lights.length);
      for(let i=0;i<geometry.instanceCount;i++)info.setXYZW(i,...lights[i]);
      info.needsUpdate=true;
      U.lamps.value.forEach((v,i)=>lights[i]?v.set(...lights[i]):v.set(0,0,0,0));
    };
  };
  Tang.embers=(scene,U)=>{
    const [geometry,info]=instances(1050);
    let r=19;
    const rand=()=> (r=(Math.imul(r,1664525)+1013904223)>>>0)/4294967296;
    for(let i=0;i<info.count;i++)info.setXYZW(i,rand(),rand(),rand(),rand());
    const material=new T.ShaderMaterial({
      uniforms:U, transparent:true, side:T.DoubleSide, depthWrite:false, depthTest:false, blending:T.AdditiveBlending,
      vertexShader:`
        attribute vec4 info;
        uniform float time,life,bass,fire,smoke,cover,high,fade;
        varying vec2 coord;
        varying float value;
        void main(){
          float t=time;
          float d=fract(info.z-.137*t);
          vec2 f=vec2(info.x-.5,fract(info.y+t*(.077+info.w*.124))-.5);
          f+=vec2(.038*sin(info.y*64.+time*1.56),.5-smoothstep(.0,1.,d))*.53;
          vec2 xy=f*2.4/(d+.21);
          vec2 vel=normalize(xy+vec2(.01,1.11));
          float speed=.6+pow(1.-d,3.)*3.+.65*high;
          float light=max(fire*(.37+.68*info.w),smoke);
          if(info.w<.43 && life<2.65){
            xy=normalize(info.xy-.5)*vec2(1.,1.63)*(.25+info.z*2.23)*(1.-exp(-life*2.4));
            xy.y-=.26*life*life;
            vel=normalize(xy);
            speed=3.+exp(-life*4.)*23.;
            light=(1.-smoothstep(.31,1.6,life))*1.3;
          }
          value=light*fade*(1.-cover*.46)*smoothstep(.0,.22,d)*(1.-smoothstep(.79,1.,d))*(.71+.3*cos(8.*t+info.z*44.));
          coord=position.xy*2.;
          vec2 b=(vec2(-vel.y,vel.x)*coord.x*4.5+vel*coord.y*(3.2+speed*2.6))*(.54+.84*info.z);
          gl_Position=vec4(xy+b/vec2(960.,540.),0.,1.);
        }`,
      fragmentShader:`
        varying vec2 coord;
        varying float value;
        void main(){
          float r=length(coord);
          vec3 color=vec3(1.,.27,.022)*exp(-24.*r*r)+vec3(.52,.075,.005)*exp(-4.*r*r);
          gl_FragColor=vec4(color,value);
        }`
    });
    const mesh=new T.Mesh(geometry,material);
    mesh.frustumCulled=false;
    scene.add(mesh);
  };
})();
