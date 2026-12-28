// Miniature buildings. All architecture shares a draw call, including the lightboxes,
// recessed walls, cornices and the moving leaves on the little rehearsal room.
window.makeBuildings = function(scene, textures) {
  'use strict';
  const T = THREE, capacity = 4600;

  function lightboxes() {
    const signs = [
      ['南陽街','NANYANG ST.'],['搖滾萬歲','ROCK RECORDS'],['行天宮','XINGTIAN TEMPLE'],
      ['士林','SHILIN'],['七號公園','PARK NO. 7'],['信義路','XINYI RD.'],
      ['練團室','STUDIO  2F'],['唱片行','STEREO RECORDS'],['台北','TAIPEI'],
      ['搖滾萬歲',''],['二樓前座',''],['唱片行',''],['現場演出',''],['南陽街',''],
      ['樂器行',''],['自強隧道',''],['音樂教室',''],['士林夜市','']
    ];
    const paper = document.createElement('canvas');
    paper.width = paper.height = 2048;
    const c = paper.getContext('2d');
    c.scale(2048/1536,2048/1536);
    c.textAlign='center'; c.textBaseline='middle';
    signs.forEach(([s,en],i)=>{
      const v=i>=9, w=v?166:498, h=v?498:166;
      const tint=['#ffbc59','#ff3942','#ff611e','#ff5361','#ff7442','#ffc454'][i%6];
      c.save();
      c.translate(v?768+(i-9)*85:256+(i%2)*512, v?1124:88+Math.floor(i/2)*172);
      if(v) c.scale(.46,1);
      c.fillStyle='#16080c'; c.fillRect(-w/2,-h/2,w,h);
      c.shadowBlur=8; c.shadowColor=tint;
      c.fillStyle=tint+'29'; c.fillRect(-w/2+4,-h/2+4,w-8,h-8);
      c.strokeStyle=tint; c.lineWidth=6;
      for(let j=0;j<2;j++){ c.strokeRect(-w/2+8,-h/2+8,w-16,h-16); }
      c.lineWidth=1.2;
      c.strokeStyle='#ffda99'; c.strokeRect(-w/2+16,-h/2+16,w-32,h-32);
      c.fillStyle=i%3===0?'#fff3ac':'#ffeaec';
      if(v){
        c.font='800 108px "PingFang TC","Microsoft JhengHei",sans-serif';
        for(let k=0;k<s.length;k++) c.fillText(s[k],0,(k-(s.length-1)/2)*112);
      } else {
        c.font='800 88px "PingFang TC","Microsoft JhengHei",sans-serif';
        c.fillText(s,0,-15,423);
        c.font='bold 25px Helvetica,Arial,sans-serif';
        c.letterSpacing='3px'; c.fillText(en,0,46,391);
      }
      c.restore();
    });
    return new T.CanvasTexture(paper);
  }

  const shape = new T.BoxGeometry(1,1,1);
  const traits = new T.InstancedBufferAttribute(new Float32Array(capacity*4),4);
  const colors = new T.InstancedBufferAttribute(new Float32Array(capacity*3),3);
  shape.setAttribute('traits',traits); shape.setAttribute('tint',colors);
  const u = { time:{value:0},
    lights:{value:lightboxes()}, rooms:{value:textures.memories}, street:{value:textures.facades},
    trips:{value:textures.journeys}, studio:{value:textures.studio} };
  const material = new T.ShaderMaterial({
    uniforms:u,
    vertexShader:`
      attribute vec4 traits;
      attribute vec3 tint;
      uniform float time;
      varying vec2 tex;
      varying vec4 info;
      varying vec3 color;
      varying float facing;
      void main() {
        vec4 world = instanceMatrix*vec4(position,1.);
        vec4 view = viewMatrix*world;
        vec3 n = normalize(mat3(instanceMatrix)*normal);
        float i=normal.z>.9?traits.x:traits.y;
        float phase = traits.w;
        float spec = pow(max(0.,dot(reflect(normalize(world.xyz-cameraPosition),n),
                                   normalize(vec3(.43*sin(time*.55),.52,.91)))),14.);
        float gain=traits.z;
        gain *= 1.-smoothstep(48.,103.,-view.z)*.94;
        if(i>=28. && i<46.){
          float flick=sin(time*3.+phase*11.);
          gain*=1.12+.08*flick;
          if(sin(phase*61.)>.4)gain*=.5+.5*smoothstep(-1.,-.94,flick);
        }
        float light=dot(n,normalize(vec3(-.25,.65,.64)));
        float side=(normal.z>.9?1.:.71);
        color=tint*gain;
        if (i<0.) {
          if(i< -1.5) color*=1.19+.12*sin(time*1.41+phase*31.);
          else color*=.56+.47*light+spec*.68;
          if(traits.x>=28. && traits.x<46.) color*=vec3(.34,.12,.05);
        } else if(i<28.) {
          float bulb = sin(time*.79+phase*9.4);
          color*=(1.035+.065*bulb)*side;
        }
        tex=uv;
        // Reuse the actual image of the door and jambs on three separate pieces.
        if(i>=46.) {
          if(i<47.) tex.x=uv.x*.382+.309;
          else if(i<48.) tex.x=.309*uv.x;
          else tex.x=.691+.309*uv.x;
          i=1.;
          if(abs(normal.z)<.5) {i=-1.;color=vec3(.37,.13,.06)*gain;}
        }
        info=vec4(i,phase,spec,normal.y);
        facing=abs(dot(n,normalize(cameraPosition-world.xyz)));
        gl_Position=projectionMatrix*view;
      }
    `,
    fragmentShader:`
      varying vec2 tex;
      varying vec4 info;
      varying vec3 color;
      varying float facing;
      uniform float time;
      uniform sampler2D rooms,street,trips,studio,lights;
      vec2 tile(float i,vec2 p){
        return (vec2(mod(i,3.),2.-floor(i/3.))+.014+.972*p)/3.;
      }
      void main() {
        float i=info.x;
        vec3 rgb=color;
        vec2 edge=min(tex,1.-tex);
        float d=min(edge.x,edge.y);
        if(i<0.) {
          if(i> -1.5) {
            float shininess=pow(max(0.,sin(tex.x*3.2+time+.37*info.y)),7.);
            rgb+=vec3(1.,.43,.16)*(.22*info.z+.12*shininess)*(1.-smoothstep(.0,.046,d));
          }
        } else if (i<28.) {
          vec3 sampleColor;
          if(i<9.) {
            sampleColor=texture2D(street,tile(i,tex)).rgb;
            float bright=smoothstep(.32,.75,sampleColor.g+.16*sampleColor.r);
            sampleColor*=mix(vec3(.86,.65,.96),vec3(1.28,1.14,1.25),bright);
            sampleColor+=vec3(.26,.07,.015)*bright*(.58+.42*sin(time*1.7+info.y*71.));
          } else if (i<18.) {
            sampleColor=texture2D(rooms,tile(i-9.,tex)).rgb;
            sampleColor*=vec3(1.14,1.045,1.13);
          } else if(i<27.) {
            sampleColor=texture2D(trips,tile(i-18.,tex)).rgb;
          } else {
            sampleColor=texture2D(studio,tex).rgb;
            float light=smoothstep(.54,.9,sampleColor.r);
            sampleColor+=light*vec3(.24,.15,.1)*.78;
          }
          rgb*=sampleColor*(.65+.35*smoothstep(-.01,.093,d));
          rgb+=vec3(.055,.027,.04)*(1.-facing);
        } else {
          float j=i-28.;
          vec2 uv=(j>=9.? vec2(768.+(j-9.)*85.,1124.)+(tex-.5)*vec2(76.,-497.)
                     : vec2(256.+mod(j,2.)*512.,88.+floor(j/2.)*172.)+(tex-.5)*vec2(497.,-165.) );
          rgb*=texture2D(lights,vec2(uv.x,1536.-uv.y)/1536.).rgb;
        }
        gl_FragColor=vec4(rgb,1.);
      }
    `
  });
  const mesh=new T.InstancedMesh(shape,material,capacity);
  mesh.frustumCulled=false;
  for (const a of [traits,colors,mesh.instanceMatrix]) a.setUsage(T.DynamicDrawUsage);
  scene.add(mesh);

  const transform = new T.Matrix4(), matrix = new T.Matrix4();
  const q=new T.Quaternion(), e=new T.Euler(), pos=new T.Vector3(), size=new T.Vector3();
  function begin(t){
    mesh.count=0; u.time.value=t;
  }
  function end(){
    mesh.visible=mesh.count>0;
    for (const a of [traits,colors,mesh.instanceMatrix]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0,mesh.count*a.itemSize);
      a.needsUpdate=true;
    }
  }
  const ivory=0xffffff, copper=0xc98255, bronze=0x74321c, shadow=0x260f19;
  // Fixed dimensions of a module are authored once in local coordinates.
  // Artwork goes on the inset back wall. Exterior ledges and frames project forward.
  function module(front, side, options={}) {
    const bits=[], id=options.seed??(front*.41+side);
    const room=front>=9 && front<28, neon=options.neon;
    const bright=neon?0xff5934:0xffc28a;
    function box(x,y,z,w,h,d,c=ivory,f=-1,s=-1,b=1,ry=0) {
      const local=new T.Matrix4().makeRotationY(ry);
      local.scale(size.set(w,h,d)); local.setPosition(x,y,z);
      bits.push({local,f,s,b,r:(c>>16)/255,g:((c>>8)&255)/255,a:(c&255)/255});
    }
    if(options.sign!==undefined){
      // Enamel sign and its two iron brackets.
      const v=options.sign>=9;
      box(0,0,.046,1,1,v?.12:.065,ivory,28+options.sign,-1,1);
      for(const y of [-.33,.33]) box(0,y,-.06,.045,.055,.21,bronze);
    } else if(options.leaf) {
      box(0,0,0,1,1,.036,ivory,front,front);
      for(const x of [-.492,.492]) box(x,0,.02,.016,1,.021,bronze);
      // The latch on the door is already painted, the narrow rails catch moving light.
      if(front===46) {
        for (const y of [-.36,.28]) box(-.498,y,.022,.022,.081,.012,0xb9986d);
      }
    } else {
      const depth=room?.20:.018;
      // Side walls are separate from the front plane so the cutaway has depth.
      box(0,0,-depth*.5,1,.98,1-depth,ivory,front,side);
      for(const sign of [-1,1]){
        if(room){
          box(sign*.487,0,.5-depth/2,.026,.979,depth+.004,0x783a2b);
          box(0,sign*.48,.5-depth/2,.969,.034,depth+.003,sign===1?0x4a211c:0x935128);
        }
        box(sign*.492,0,.502,.013,.996,.022,neon?0xe98a64:copper);
        box(0,sign*.506,0,1.061,.044,1.065,neon?0x35141a:shadow);
        box(0,sign*.507,.534,1.062,.008,.005,bright,neon||sign<0?-2:-1,-1,neon?.86:.64);
        if(!options.simple){
          box(0,sign*.477,.512,1,.015,.014,bronze);
          box(sign*.527,.505,0,.009,.009,1.06,bright,-2,-2,.69);
        }
      }
      if(!options.simple){
        box(-.5,.0,.398,.018,1,.027,bronze);
        box(0,-.553,-.032,.962,.058,.938,shadow);
        box(0,-.586,-.04,.89,.018,.84,bronze);
        box(0,-.599,-.055,.78,.009,.74,bright,-2,-2,.7);
        // Stepped brass facing, catchlight and dark reveal inside each open frame.
        if(room) {
          for(const sign of [-1,1]){
            box(sign*.475,0,.507,.019,.962,.017,shadow);
            box(sign*.482,0,.517,.003,.986,.003,0xf5bf99,-2,-2,.64);
            box(0,.476*sign,.516,.96,.006,.007,0xc78658);
            for(const y of [-.45,.45]) box(sign*.493,y,.519,.011,.012,.009,0xffdc9d,-2,-2,.84);
          }
        }
        if(!room && front%3===0) {
          // Outboard rainwater pipe and brackets.
          box(-.427,0,.5,.033,.979,.038,bronze);
          for(const y of [-.37,0,.37]) box(-.427,y,.506,.049,.016,.051,copper);
        }
        if(!room && front%3===1){
          // Slats, condenser grille and recessed fan housing.
          box(.365,-.252,.519,.26,.174,.12,0xb29989);
          box(.365,-.252,.58,.24,.154,.01,shadow);
          for(let i=-4;i<=4;i++) box(.365,-.251-i*.016,.589,.24,.006,.01,0xbeaba2);
          for(const x of [.27,.44]) box(x,-.251,.594,.009,.159,.014,0x685452);
        }
        if(!room && (front===0||front===4||front===8||front===3)){
          // Narrow wrought-iron balcony, suspended beyond the window.
          box(0,-.391,.563,.75,.024,.178,bronze);
          for(let j=-6;j<=6;j++) box(j*.059,-.30,.64,.007,.18,.007,shadow);
          for(const y of [-.21,-.251]) box(0,y,.64,.746,.012,.012,copper);
          for(const x of [-.36,.36]) box(x,-.21,.57,.017,.014,.152,bronze);
        }
        if(neon){
          box(-.445,0,.516,.012,.91,.02,0xffab52,-2,-2);
          box(-.411,0,.515,.006,.91,.01,0xff3218,-2,-2);
          for (let j=0;j<6;j++) box(.42,.386-j*.087,.529,.029,.022,.029,0xffda86,-2,-2,1.6);
        }
      }
    }
    return function place(x,y,z,w,h,depth,yaw=0,gain=1,pitch=0,roll=0){
      if(gain<.004||h<=.001||w<=.001||z>=13.7) return;
      if(Math.abs(x)> (14-z)*.64+Math.max(w,depth) || Math.abs(y)>(14-z)*.365+Math.max(h,depth)) return;
      q.setFromEuler(e.set(pitch,yaw,roll,'YXZ'));
      transform.compose(pos.set(x,y,z),q,size.set(w,h,depth));
      for (const bit of bits){
        const n=mesh.count++;
        matrix.multiplyMatrices(transform,bit.local);
        mesh.setMatrixAt(n,matrix);
        traits.setXYZW(n,bit.f,bit.s,gain*bit.b,id);
        colors.setXYZ(n,bit.r,bit.g,bit.a);
      }
    };
  }
  return { module, begin, end, mesh };
};
