// 「星空」 Ring station. All motion is evaluated at the current media time,
// including rotations, microgravity debris, glints and the final pull-back.
(() => {
  'use strict';
  const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos;
  function smooth(t,a,b) {
    const u = Math.max(0, Math.min(1, (t-a)/(b-a)));
    return u*u*(3-2*u);
  }

  window.createStation = function () {
    const T = window.THREE;
    let seed = 5525;
    const rand = () => (seed = Math.imul(seed,1664525)+1013904223 >>> 0) / 4294967296;
    const pick = a => a[Math.floor(rand()*a.length)];
    const renderer = new T.WebGLRenderer({antialias:false, powerPreference:'high-performance'});
    const W = 1920, H = 1080;
    renderer.setSize(W,H,false);
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(43,16/9,.12,180);
    const focal = H * .5 / Math.tan(camera.fov*PI/360);
    function group(parent) {
      const g = new T.Group();
      parent.add(g);
      return g;
    }
    const time = {value:0}, heat = {value:0}, pulse = {value:0}, ice = {value:0};
    function shader(uniforms,vertexShader,fragmentShader,options) {
      return new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,...options});
    }
    const quadCamera = new T.OrthographicCamera(-1,1,1,-1,0,1);
    const quad = new T.PlaneGeometry(2,2);
    const flatVS = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
    function plane(uniforms,fragmentShader) {
      const m = new T.Mesh(quad,shader(uniforms,flatVS,'varying vec2 v;\n'+fragmentShader,{depthWrite:false,depthTest:false}));
      m.frustumCulled = false;
      return m;
    }
    function target(w,h,depthBuffer=false) {
      return new T.WebGLRenderTarget(w,h,{depthBuffer});
    }
    function pass(m,dest) {
      renderer.setRenderTarget(dest);
      renderer.render(m,quadCamera);
    }

    // Bake the gaseous clouds once. A finer particle field moves in front.
    const sky = target(1536,864);
    const cloud = plane({},`
      float hash(vec2 p) {
        vec3 q = fract(p.xyx * vec3(.1231,.11693,.1387));
        q += dot(q, q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      float fbm(vec2 p){
        float f=0., k=.53;
        for(int i=0;i<8;i++){
          f+=k*noise(p);
          p=mat2(1.71,-1.24,1.24,1.71)*p+.55;
          k*=.51;
        }
        return f;
      }
      void main(){
        vec2 p=(v-.5)*vec2(6.4,3.6)+8.8;
        float a=fbm(p*1.05);
        float b=fbm(p*1.9+vec2(a*.72,-a*1.3));
        float c=fbm(p*3.6+vec2(b,a)*.96);
        float band=exp(-abs(p.y-8.68-(p.x-8.8)*.45+.77*(b-.5))*2.1);
        float dust=pow(max(0.,b*.98+c*.6-a*.41),3.8);
        vec3 gas=mix(vec3(.06,.23,.62),vec3(.42,.28,.7),smoothstep(.2,.8,a));
        vec3 color=vec3(.009,.014,.044)+gas*(.024+dust*.55);
        color+=band*(.13+a)*dust*vec3(.3,.62,.96);
        color*=.65+hash(gl_FragCoord.xy)*.52;
        gl_FragColor=vec4(color,1.);
      }`);
    pass(cloud,sky);
    let cloudReady=true;
    renderer.domElement.addEventListener('webglcontextrestored',()=>{ cloudReady=false; });
    const skyScreen = plane({tex:{value:sky.texture},time},`
      uniform sampler2D tex;
      uniform float time;
      void main(){
        vec2 uv = .84*v+vec2(.067+.00063*time,.132-.00145*time);
        gl_FragColor=texture2D(tex,uv);
      }`);
    skyScreen.renderOrder=-20;
    scene.add(skyScreen);
    function geometry(data,attr) {
      const g = new T.BufferGeometry();
      for(const key in data) g.setAttribute(key,new T.Float32BufferAttribute(data[key],attr[key]||3));
      return g;
    }
    const st = {position:[],magnitude:[]};
    for(let i=0;i<7500;i++) {
      const z = i<6950 ? 65+rand()*42 : 3+rand()*51;
      st.position.push((rand()-.5)*z*2,(rand()-.5)*z*1.27,-z);
      st.magnitude.push(rand()**5,rand(),rand());
    }
    const stars = new T.Points(geometry(st,{}),shader({time},`
      uniform float time;
      attribute vec3 magnitude;
      varying vec3 tint;
      varying float power;
      void main(){
        vec3 p=position;
        float m=magnitude.x, z=-p.z;
        p.xy+=vec2(-time*.00052*z,-time*.057)+vec2(.6,-.9)*sin(.13*time+magnitude.z*6.)*.08;
        gl_Position=projectionMatrix*vec4(p,1.);
        gl_PointSize=(2.3+pow(m,3.)*11.+min(5.,26./z))*(z<40.?1.8:1.);
        power=(.1+1.31*m)*(.82+.18*sin(time*(1.+magnitude.z*2.)+m*40.));
        tint=mix(vec3(.32,.58,1.),vec3(1.,.89,.95),magnitude.y);
      }`,`
      varying vec3 tint;
      varying float power;
      void main(){
        vec2 q=gl_PointCoord-.5;
        float d=length(q);
        float a=exp(-d*d*68.)+.25*exp(-d*7.);
        gl_FragColor=vec4(tint*power*a,1.);
      }`,{blending:T.AdditiveBlending,transparent:true,depthWrite:false}));
    stars.frustumCulled=false;
    scene.add(stars);

    // Sheet seams, service hatches, ventilation and optical fibres. The map
    // follows the individual hull pieces when they orbit around the axle.
    const plate = document.createElement('canvas');
    plate.width=plate.height=1024;
    const pc=plate.getContext('2d');
    function paint(x,y,w,h,value) {
      pc.fillStyle='rgb('+value+','+value+','+value+')';
      pc.fillRect(x,y,w,h);
    }
    paint(0,0,1024,1024,28);
    for(let y=0;y<1024;y+=64) {
      for(let x=0;x<1024;) {
        const w=pick([16,32,64,64,96,128]), v=120+Math.floor(rand()*114);
        paint(x+1,y+1,w-1,63,v);
        paint(x+1,y+1,1,63,248);
        paint(x+1,y+1,w-1,1,239);
        if(rand()<.27) {
          paint(x+w*.08,y+4,w*.84,26,60);
          for(let j=0;j<6;j++) paint(x+w*.08,y+4+j*4,w*.84,1,v);
        }
        for(let i=0;i<5;i++) paint(x+rand()*w*.66,y+33+rand()*28,w*rand()*.3,2,Math.floor(rand()*234));
        x+=w;
      }
    }
    const plating=new T.CanvasTexture(plate);
    plating.wrapS=plating.wrapT=T.RepeatWrapping;
    const metal=shader({heat,pulse,time,ice,plating:{value:plating}},`
      attribute vec3 surface;
      varying vec3 n,p,local,s;
      void main(){
        n=normalMatrix*normal;
        local=position;
        p=(modelViewMatrix*vec4(position,1.)).xyz;
        s=surface;
        gl_Position=projectionMatrix*vec4(p,1.);
      }`,`
      uniform float heat,pulse,time,ice;
      uniform sampler2D plating;
      varying vec3 n,p,local,s;
      void main(){
        vec3 N=normalize(n);
        if(!gl_FrontFacing) N=-N;
        vec3 V=normalize(-p), R=reflect(-V,N);
        vec2 uv=local.xy+local.z*vec2(.78,-1.13);
        float map=texture2D(plating,uv*.43).r;
        float raw=s.x*(map*.74+.40);
        vec3 sun=normalize(vec3(-.39,.73,.44));
        vec3 bounce=normalize(vec3(.7,.24,-.6));
        float diff=max(0.,dot(N,sun));
        float glint=pow(max(0.,dot(R,sun)),18.);
        float fill=pow(max(0.,dot(R,bounce)),14.);
        float rim=pow(clamp(1.-dot(V,N),0.,1.),4.);
        float scuff=smoothstep(.8,.93,map)*.17;
        vec3 a=vec3(.028,.042,.095)+diff*vec3(1.,.95,1.17)+max(0.,dot(N,bounce))*vec3(.24,.37,.69);
        vec3 color=a*raw+(.1+raw)*(.39*rim+scuff+1.7*glint+1.45*fill)*vec3(.7,.82,1.);
        float r=length(local.xy);
        float proximity=exp(-abs(r-2.04)*1.65)*step(.2,r);
        color*=.72;
        color=color/(1.+.6*max(vec3(0.),color-.52));
        float redness=exp(-abs(r-7.54)*3.)+proximity;
        color+=vec3(.76,.025,.007)*heat*redness*(map*.85+.11)*(.33+raw);
        if(s.y>.5) {
          float strobe=.5+.5*sin(s.z+time*4.);
          if(s.y<1.5) {
            color+=vec3(.4,.75,1.)*s.x*(.65+strobe*.59);
          } else if(s.y<2.5) {
            float hot=heat*(.7+.3*strobe);
            color=mix(vec3(1.,.031,.014),vec3(.55,.76,1.),ice)*s.x*(.61+hot+pulse*.35);
          } else if(s.y<3.5) {
            float flame=.67+.25*map+.15*sin(10.*time+r*18.+s.z);
            float f=flame*(.48+.75*heat+.49*pulse);
            float center=1.-smoothstep(.0,.39,abs(r-2.05));
            color=vec3(f*1.91,(.019+center*.34)*f*f,.004+.019*center*f*f);
          } else if(s.y<4.5) {
            color+=vec3(1.,.91,.89)*s.x*(.7+.47*strobe);
          } else {
            color+=vec3(.95,.12,.026)*redness*(.24+.61*strobe);
          }
        }
        gl_FragColor=vec4(color,1.);
      }`,{side:T.DoubleSide});

    // Form one indexed mesh per mechanical assembly, so thousands of
    // separate armour plates, brackets and pylons cost only a few draws.
    function assembly(parent,make) {
      const g=group(parent), data={position:[],normal:[],surface:[]}, indices=[];
      const v1=new T.Vector3(), v2=new T.Vector3();
      let shade,kind,id;
      function face(a,b,c,d) {
        const start=data.position.length/3;
        const n=v1.subVectors(b,a).cross(v2.subVectors(c,a)).normalize();
        for(const v of [a,b,c,d]) {
          data.position.push(v.x,v.y,v.z);
          data.normal.push(n.x,n.y,n.z);
          data.surface.push(shade,kind,id);
        }
        indices.push(start,start+1,start+2,start,start+2,start+3);
      }
      function arc(r,w,z,h,a,span,tone=.12,type=0,step=.064) {
        const segments=Math.max(1,Math.ceil(span/step));
        shade=tone; kind=type; id=rand()*TAU;
        let last;
        for(let i=0;i<=segments;i++) {
          const th=a+span*(i/segments-.5), x=cos(th),y=sin(th);
          const section=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>{
            const rad=r+.5*w*u;
            return new T.Vector3(x*rad,y*rad,z+v*h*.5);
          });
          const [A,B,C,D]=section;
          if(!i) face(A,B,C,D);
          else {
            for(let j=0;j<4;j++) {
              const k=(j+1)%4;
              face(last[j],section[j],section[k],last[k]);
            }
            if(i===segments) face(A,D,C,B);
          }
          last=section;
        }
      }
      function ring(r,w,z,h,tone,type=0) {
        arc(r,w,z,h,0,TAU,tone,type,.044);
      }
      make(arc,ring);
      const geo=geometry(data,{});
      geo.setIndex(indices);
      g.add(new T.Mesh(geo,metal));
      return g;
    }
    function repeat(n,fn,span=TAU) {
      for(let i=0;i<n;i++) fn(span*i/n,span/n,i);
    }
    const iron=[.07,.09,.14,.18,.22,.3,.48];
    const silver=[.35,.48,.6,.79,1.02,1.34];
    const hull=group(scene);
    function track(parent,r,w,depth,tone,count,style,extent=TAU) {
      return assembly(parent,(arc,ring)=>{
        const half=depth*.5;
        arc(r,w,0,depth,extent*.5,extent,.078);
        for(const j of [-1,1]) {
          arc(r+j*w*.49,w*.072,.01,depth*1.11,extent*.5,extent,tone*.84);
          arc(r+j*w*.55,w*.032,.01,depth*.88,extent*.5,extent,tone*.9);
        }
        repeat(count,(a,span,i)=>{
          a+=span*.5;
          const k=i%7===0, lit=i%6!==2;
          const shade=pick(silver)*tone;
          arc(r,w*.83,half+.022,.065,a,span*.986,shade);
          arc(r+.21*w,w*.23,half+.077,.05,a,span*.925,shade*.5);
          arc(r+.21*w,w*(style===2?.144:.076),half+.11,.025,a,span*.817,lit?1.1:.075,lit?style:0);
          arc(r-.21*w,w*.22,half+.062,.059,a,span*.95,.066);
          for(let j=-1;j<=1;j++) {
            arc(r-.226*w,w*.156,half+.096,.049,a+span*.285*j,span*.224,pick(iron)*tone*2);
          }
          if(k) {
            arc(r,w*1.39,half+.12,.11,a,span*.18,tone);
            arc(r+w*.77,w*.24,.03,depth*1.7,a,span*.116,.44);
            arc(r+w*1.12,w*.65,half+.082,.018,a,.003,1.26);
          }
          const sign=i%2?1:-1;
          arc(r+sign*w*.566,w*.12,.04,depth*.6,a,span*.58,shade);
          if(i%3===0) arc(r+w*.63,w*.037,0,depth*.23,a,span*.39,1.39,1);
          if(i%2===1) arc(r-w*.37,w*.053,half+.11,.075,a,span*.23,1.45,4);
        },extent);
      });
    }
    const outer=track(hull,7.44,.71,.78,.61,62,2);
    const mid=track(hull,5.48,.5,.48,.79,48,4);
    mid.position.z=-.44;
    assembly(outer,arc=>{
      repeat(8,(a,span,i)=>{
        const quality=i%2?.43:1.26;
        for(const j of [-1,1]) {
          arc(6.47,2.25,.27,.14,a+j*.019,.012,quality);
          arc(6.47,2,.42,.04,a+j*.019,.003,quality*1.3,4);
          arc(6.45,1.81,.02,.06,a+j*.052,.006,.53);
          arc(7.4,1.11,.49,.2,a+j*.039,.02,.68);
          arc(7.4,.29,.61,.065,a+j*.039,.014,1.28,2);
        }
        repeat(7,(x,_,k)=>arc(5.62+k*.25,.04,.22,.12,a,.109,.45),.1);
        arc(6.79,.44,.34,.18,a,.087,.16);
        arc(6.94,.066,.44,.19,a,.095,.67);
        arc(5.42,.72,.165,.52,a,.091,.45);
        arc(5.42,.56,.416,.116,a,.069,.95);
      });
      // Uneven silhouettes and changes in scale where the service decks
      // interrupt the regular pattern of struts.
      for(const [a,span] of [[.34,.27],[1.29,.54],[3.1,.43],[4.28,.19],[5.83,.52]]) {
        arc(7.96,.28,-.1,.49,a,span,.15);
        arc(8.16,.08,.11,.36,a,span,.76);
        arc(8.03,.06,.19,.11,a,span,.58,2);
        for (let j=0; j<13; j++) {
          const b=a+span*(j/13-.48);
          arc(8.11,.31+rand()*.47,-.03,.39,b,span*.054,pick(iron));
          arc(7.97,.38,.22,.26,b,span*.014,.34);
          if (j%4===0) arc(8.17,.73,.19,.08,b,.004,1.09);
        }
      }
      for(const [a,span] of [[.82,.58],[1.9,.37],[4.84,.63],[3.93,.25]]) {
        arc(6.76,.24,-.16,.36,a,span,.17);
        arc(6.58,.06,-.05,.34,a,span,.46);
        arc(6.96,.04,-.04,.25,a,span,.47);
        for (let j=0; j<12; j++) {
          const b=a+span*(j/12-.46);
          arc(6.77,.15,.04,.06,b,span*.066,j%4 ? .55:1.44,j%4?2:5);
          arc(6.77,.66,.03,.13,b+span*.034,.004,pick(silver));
          arc(6.68,.54,-.02,.35,b+.01,.006,.31);
        }
      }
    });
    const vanes=assembly(hull,(arc,ring)=>{
      ring(4.05,.58,-2.2,1.08,.088);
      ring(3.68,.065,-1.55,.1,.41);
      repeat(30,(a,span,i)=>{
        arc(4.59,1.21,-1.63,.48,a,span*.83,pick(iron)*.72);
        arc(4.72,.44,-1.31,.22,a,span*.69,.074);
        for(let j=-2;j<=2;j++) {
          arc(4.83,.6,-1.16,.16,a+j*.024,.012,pick(iron));
          arc(4.35,.31,-1.24,.047,a+j*.024,.005,.24);
        }
        arc(3.92,.55,-1.55,.62,a,span*.74,pick(iron)*.5);
        if(i%4===0) {
          arc(3.58,.043,-1.37,.12,a,span*.85,.94,2);
          arc(3.39,.05,-1.58,.08,a,span*.49,1.54,2);
        }
        if(i%5===0) {
          arc(3.76,2.31,-1.02,.59,a,.077,.074);
          for (let j=0;j<7;j++) arc(2.96+j*.29,.08,-.74,.109,a,.091,.18);
          arc(3.86,1.34,-.678,.09,a,.009,.68);
        }
      });
    });
    const core=assembly(hull,(arc,ring)=>{
      ring(2.13,1.1,0,1.72,.067);
      ring(1.59,.045,.87,.09,.58);
      ring(2.57,.13,.81,.28,.32);
      repeat(8,(a,span,i)=>{
        const size=span*.79;
        arc(2.07,.66,.88,.16,a,size,.12,3);
        for(const j of [-1,1]) {
          arc(2.07+.365*j,.032,.973,.058,a,size,1.38,2);
          arc(2.05,.96,1.03,.28,a+span*.422*j,span*.065,.13);
          arc(2.11,.54,1.14,.136,a+span*.422*j,.017,.44);
          arc(2.51,.113,1.12,.14,a+span*.422*j,.044,.71);
          arc(2.07,.72,.982,.068,a+span*.215*j,.011,.15);
        }
        arc(2.076,.643,.993,.075,a,.021,.18);
        arc(2.7,.27,.33,1.04,a,span*.55,.058);
        arc(2.85,.039,.19,.44,a,span*.53,1.09,2);
        for(let j=-3;j<=3;j++) {
          const b=a+span*.105*j;
          arc(2.5,.098,1.029,.21,b,.053,pick(iron));
          arc(1.687,.098,.993,.12,b,.065,pick(iron));
        }
      });
    });
    const hub=assembly(hull,(arc,ring)=>{
      ring(.96,.79,.49,2.15,.077);
      ring(.52,.074,1.51,.29,.26);
      ring(.78,.043,1.59,.105,.69);
      ring(1.35,.03,1.37,.084,.95);
      ring(.166,.26,1.53,1.19,.13);
      ring(.063,.061,2.18,.42,.61);
      repeat(54,(a,step,i)=>{
        const tint=pick(silver)*1.23;
        arc(1.078,.52,1.55,.35,a,step*.96,tint);
        arc(1.21,.12,1.73,.21,a,step*.83,.16);
        arc(1.21,.08,1.847,.041,a,step*.56,i%3?.63:1.22,i%3?0:1);
        arc(.93,.091,1.71,.16,a,step*.78,tint*.42);
        if(i%3===0) {
          arc(1.13,.75,1.88,.093,a,.034,tint);
          arc(1.41,.13,1.67,.43,a,.064,.74);
          arc(.689,.23,1.62,.15,a,.028,.96);
          arc(.379,.19,1.54,.21,a,.077,.49);
        }
      });
      repeat(4,a=>{
        arc(.349,.49,1.44,.087,a,.053,.79);
        arc(.18,.14,2.096,.21,a,.26,.71);
        arc(.154,.056,2.25,.17,a,.069,1.37,1);
      });
    });
    // The shielding rotates independently from the rings and the central spindle.
    const shield=assembly(hull,(arc,ring)=>{
      ring(2.84,.14,.61,.21,.185);
      ring(2.94,.031,.59,.08,.68);
      for(const [a,w] of [[.85,.49],[2.18,.22],[3.67,.51],[4.34,.33],[5.68,.22]]) {
        arc(2.16,1.47,1.29,.23,a,w,.047);
        arc(1.84,.32,1.49,.23,a,w*.9,.11);
        arc(2.19,.055,1.44,.08,a,w*.94,.37,2);
        arc(2.58,.28,1.43,.18,a,w,.125);
        for(let i=0;i<12;i++) {
          const b=a+(i/12-.46)*w;
          arc(2.61,.38,1.55,.095,b,w*.039,pick(iron));
          if(i%4===0) arc(2.83,.58,1.44,.23,b,.016,.37);
        }
      }
    });
    core.scale.setScalar(.9);
    hub.scale.setScalar(.9);
    shield.scale.setScalar(.9);
    const far=track(scene,4.64,.95,.97,1.62,29,1,4.34);
    const escort=group(scene);
    const stern=track(escort,5.02,.68,.75,1.05,39,1,5.33);
    const docking=track(escort,3.81,.78,.61,1.24,32,4,4.42);
    docking.position.z=1.35;
    const nose=track(escort,2.65,.55,.57,1.39,29,4,5.44);
    nose.position.z=2.28;
    const broken=track(scene,6.74,1.17,1.03,1.31,19,1,2.72);
    assembly(broken,(arc,ring)=>{
      for(let a=.13;a<2.6;a+=.508) {
        arc(6.26,.91,0,1.11,a,.14,.21);
        arc(6.35,.48,.57,.12,a,.12,.46);
        arc(6.35,.39,.64,.09,a,.09,.092);
        for(const side of [-1,1]){
          arc(5.69,.7,.26,.28,a+.03*side,.03,.28);
          arc(5.67,.52,.42,.04,a+.03*side,.01,1.18,4);
          arc(5.24,.74,.13,.07,a+.018*side,.007,.55);
        }
        arc(5.22,.34,0,1.02,a,.118,.089);
        for(let i=0;i<7;i++) {
          arc(5.21,.28,.54,.064,a+(i-3)*.014,.009,.4);
          arc(6.35,.41,.72,.035,a+(i-3)*.013,.006,.61,2);
        }
      }
    });
    const segment=track(scene,5,.79,.64,1.45,8,4,1.12);
    const fragment=track(scene,4,.98,.8,1.18,6,2,.86);
    const wreckage=Array.from({length:14},(_,i)=>{
      const piece=track(scene,3.81,.73,.45,1.45,(i%4)+1,4,.17*((i%4)+1));
      const t=221+rand()*11;
      const anchor=(i%2===0 ? -1:1);
      return {piece,t,anchor,y:rand()*1300-190,z:10+rand()*25,rate:.18+rand()*.54};
    });
    // A shallow shell of drifting metallic shards and ice fragments. Their
    // positions are seeded so a seek produces exactly the same composition.
    const chips = new T.InstancedMesh(new T.IcosahedronGeometry(1,0),
      new T.MeshPhongMaterial({flatShading:true,shininess:27,specular:0x7d7ea9}),550);
    chips.frustumCulled=false;
    const parts=[], pivot=new T.Object3D(), white=new T.Color();
    for(let i=0;i<chips.count;i++) {
      let x=rand()*2.5-1.25, y=rand()*1.8-.9;
      const z=5+rand()*42;
      if(z<21 && Math.abs(x)<.4) x+=x<0?-.57:.57;
      const size=(.00133+.0095*rand()**7)*z;
      parts.push({x,y,z,sx:(rand()-.76)*.004,sy:(rand()-.57)*.006,
                  scale:[size*(1+rand()),size*.79,size*(.22+rand()*.6)],spin:.04+rand()*.27});
      chips.setColorAt(i,white.setRGB(.69,.71,1).multiplyScalar(.33+rand()*1.36));
    }
    scene.add(chips);
    const sun=new T.DirectionalLight(0xffe0dd,3.8);
    sun.position.set(-2,3,2);
    scene.add(sun,new T.HemisphereLight(0x96a6e7,0x37436b,1.13));

    // Soft optical spill from the exposed rails and reactor. Use low-res
    // separable blur passes and retain the native-resolution surface detail.
    const base=target(W,H,true);
    if (renderer.capabilities.isWebGL2 && navigator.hardwareConcurrency>=8) {
      base.samples=4;
    }
    const soft=target(W/4,H/4), temp=target(W/4,H/4);
    const wide=target(W/16,68), small=target(W/16,68);
    const high=plane({source:{value:base.texture}},`
      uniform sampler2D source;
      void main(){
        vec3 light=vec3(0.);
        for(int i=0;i<2;i++) for(int j=0;j<2;j++){
          vec3 c=texture2D(source,v+(vec2(float(i),float(j))*2.-1.)/vec2(1920,1080)).rgb;
          light+=c*smoothstep(.35,.95,max(c.r,max(c.g,c.b)));
        }
        gl_FragColor=vec4(light*.25,1.);
      }`);
    const sampler={value:null}, axis={value:new T.Vector2()};
    const blur=plane({source:sampler,axis},`
      uniform sampler2D source;
      uniform vec2 axis;
      void main(){
        vec3 b=texture2D(source,v).rgb*.227027;
        b+=(texture2D(source,v+axis*1.384615).rgb+texture2D(source,v-axis*1.384615).rgb)*.316216;
        b+=(texture2D(source,v+axis*3.230769).rgb+texture2D(source,v-axis*3.230769).rgb)*.07027027;
        gl_FragColor=vec4(b,1.);
      }`);
    function blurInto(from,to,dx,dy) {
      sampler.value=from.texture;
      axis.value.set(dx/to.width,dy/to.height);
      pass(blur,to);
    }
    const finish=plane({source:{value:base.texture},halo:{value:soft.texture},glare:{value:wide.texture},pulse},`
      uniform sampler2D source,halo,glare;
      uniform float pulse;
      void main(){
        vec2 p=v-.5;
        vec2 d=p*.001*dot(p,p);
        vec3 c=texture2D(source,v).rgb;
        c.r=texture2D(source,v+d).r;
        c.b=texture2D(source,v-d).b;
        vec3 g=texture2D(halo,v).rgb;
        vec3 b=texture2D(glare,v).rgb;
        c+=(g*.63+b*1.08)*(.84+pulse*.27);
        c*=1.03-.65*dot(p,p);
        gl_FragColor=vec4(c,1.);
      }`);

    function place(obj,x,y,z) {
      obj.position.set((x-W*.5)*z/focal,(H*.5-y)*z/focal,-z);
    }
    function draw(ctx,t,beat=0) {
      if (!cloudReady) {
        pass(cloud,sky);
        cloudReady=true;
      }
      const u=t-178;
      time.value=u;
      pulse.value=beat;
      const exit=smooth(t,221,242), swing=smooth(t,220,236);
      heat.value=(.56+.36*sin(u*1.86)+.26*beat)*(1-exit);
      ice.value=smooth(t,222,231);
      const intro=smooth(t,180.8,197.4);
      const settle=smooth(t,182,204);
      const drift=sin(u*.33);
      const x=1840-650*intro-91*settle+19*drift-210*exit;
      const y=-708+235*smooth(t,180.45,183.6)+964*intro-59*settle+sin(u*.29)*28+32*exit;
      const z=20.8-5.7*intro-1.1*settle+.44*sin(u*.37)+exit*32;
      place(hull,x,y,z);
      hull.rotation.set(.28-.47*settle+.152*cos(u*.19)+.78*exit,
        -.64+.57*intro+.198*sin(u*.22)-.84*swing,.1*sin(u*.14));
      outer.rotation.z=-u*.107-.74*swing;
      mid.rotation.z=.16*u+1.48*exit;
      vanes.rotation.z=-.133*u;
      core.rotation.z=.33*u-.035*sin(u*3.);
      shield.rotation.z=-.153*u;
      hub.rotation.z=-.224*u;
      place(far,245-u*1.17-530*exit,231+u*4.43+76*exit,58.2-.12*u+32*exit);
      far.rotation.set(.45*sin(.11*u),-.47-.2*drift,-.48+u*.051);
      const approach=smooth(t,221.5,230);
      place(escort,3460-2180*approach-317*exit,1240-694*approach,5.6+swing*8+19*exit);
      escort.visible=t>221.5;
      escort.rotation.set(-.44+.52*exit,.6-.3*swing,-u*.12);
      stern.rotation.z=u*.43;
      docking.rotation.z=-u*.27;
      nose.rotation.z=u*.17;
      const fly=smooth(t,219.5,232.1);
      place(broken,-2170+3144*fly,736+125*sin(u*.26),6+10*fly+12*exit);
      broken.visible=t>219.5;
      broken.rotation.set(-.56+.71*swing,.73-.5*swing,-.62+2.41*fly+.16*(t-230));
      place(segment,-529+838*smooth(t,227,235)+153*exit,653+282*drift,24+12*exit);
      segment.visible=t>227;
      segment.rotation.set(.63,.45,u*.22);
      place(fragment,2740-733*smooth(t,225,230)-435*exit,505+282*sin(u*.53),11+9*exit);
      fragment.visible=t>225;
      fragment.rotation.set(.52,-.3,-u*.33);
      for(const {piece,t:start,anchor,y,z,rate} of wreckage) {
        piece.visible=t>start;
        if(!piece.visible) continue;
        const elapsed=t-start;
        place(piece,960+anchor*(1630-1310*smooth(elapsed,0,15)),y,z+elapsed*.47);
        piece.rotation.set(u*rate,anchor*u*rate*.63,u*rate*.52);
      }
      for(let i=0;i<parts.length;i++) {
        const p=parts[i], a=p.spin*u;
        const dist=p.z*(1+exit*.4);
        pivot.position.set((p.x+u*p.sx)*p.z,(p.y+u*p.sy)*p.z,-dist);
        pivot.scale.set(...p.scale);
        pivot.rotation.set(a,a*.79,a*1.33);
        pivot.updateMatrix();
        chips.setMatrixAt(i,pivot.matrix);
      }
      chips.instanceMatrix.needsUpdate=true;
      renderer.setRenderTarget(base);
      renderer.render(scene,camera);
      pass(high,soft);
      blurInto(soft,temp,1.55,0);
      blurInto(temp,soft,0,1.55);
      blurInto(soft,small,2.11,0);
      blurInto(small,wide,0,2.11);
      pass(finish,null);
      ctx.drawImage(renderer.domElement,0,0,W,H);
    }
    return {draw};
  };
})();
