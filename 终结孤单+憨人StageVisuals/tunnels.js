// Four blue galleries share one central atrium. Around the last corner is a
// three-turn orange colonnade. The paint lives in the set, not on the lens.
window.makeTunnels = function() {
  'use strict';
  const {T,pi,path,smooth,aim,camera:newCamera,SetBuilder,material}=StageKit;
  const scene=new T.Scene(), camera=newCamera();
  const ice=material({open:0,close:0},`
    uniform float open, close;
    void main(){
      vec3 N=normalize(n);
      vec2 local=planar(p,N);
      float wall=1.-abs(N.y), ground=max(N.y,0.),roof=max(-N.y,0.);
      bool longArm=abs(p.x)>abs(p.z);
      float d=longArm?abs(p.x):abs(p.z);
      float a=longArm?sign(p.x)*p.z:-sign(p.z)*p.x;
      float side=longArm?abs(N.z):abs(N.x);
      float farwall=longArm?abs(N.x):abs(N.z);
      float cove=min(3.4-abs(p.y)*(1.-abs(N.y)),14.-d+farwall*9.);
      if(d>=4.1)cove=min(cove,4.1-abs(a)*(1.-side));
      float shade=.935+.085*ground-.124*roof+.068*cos(d*.99)+.054*sin(a*.61)+.073*pulse;
      shade*=1.-.36*exp(-max(cove,0.)*3.9);
      vec3 base=mix(vec3(.006,.815,.966),vec3(.01,.414,.876),sat(.31+.127*p.y+.061*a+.12*roof));
      base=mix(base,vec3(.012,.728,.972),.45*side);
      float covelight=exp(-max(0.,3.4-p.y)*1.7)*exp(-sq(distLine(d-1.2,3.15)*1.21));
      float k=0.;
      // Coordinates along each arm are permanent. The four stencils can be
      // viewed simultaneously when the lens sweeps through the intersection.
      if(paint.a>3.5){
        if(p.z>close*8.23-4.1)discard;
        float r=length(vec2(p.x*.897,p.y))/(2.72+.097*(p.z+4.1));
        k=smoothstep(-.02,.02,sin((r-.689)*16.));
      }else if(d>=4.095){
        float z=d-2.;
        float depth=.807*z+1.03;
        vec2 q=vec2(a,p.y)/depth;
        if(!longArm&&p.z<0.){
          k=word(0.,q-vec2(0.,.135),vec2(1.12,.219))
           +word(1.,q+vec2(0.,.136),vec2(1.355,.214));
          float r=length(q*vec2(.897,1.));
          float ring=sin((r-.689)*16.);
          k=max(k,step(.689,r)*smoothstep(-.018,.018,ring));
          if(paint.a>.5)shade*=paint.a<1.5?.54:.80;
        }else if(longArm&&p.x>0.){
          // An offset projector keeps each stroke straight on a flat wall.
          q.y=(p.y+.695)/depth-.128;
          k=word(2.,q,vec2(1.307,.373));
        }else if(!longArm){
          q.y=(p.y+.46)/depth-.065;
          k=word(3.,q,vec2(1.444,.353));
        }else{
          if(paint.a>2.5){
            if(p.y < open*7.1-3.4)discard;
            q.y-=open*7.1/depth;
          }
          q.y-=.038;
          k=word(0.,q,vec2(1.59,.365));
        }
      }
      vec3 col=mix(base,vec3(1.038,1.025,.994),sat(k))*shade;
      col+=covelight*vec3(.01,.235,.30)*wall;
      col+=vec3(.0,.073,.156)*exp(-sq(4.1-abs(a))*1.6)*ground;
      col+=grit(local).w*.016;
      gl_FragColor=vec4(linear(col),1.);
    }`);
  const ib=new SetBuilder();
  for(const s of [-1,1]){
    ib.box(0,s*3.50,0,28,.2,28,0);
    ib.box(0,0,s*14.1,8.28,6.8,.2,0);
    ib.box(s*14.10,0,0,.2,6.8,8.28,0,s<0?3:0);
    ib.box(s*4.104,0,0,.04,6.82,8.20,0,4);
    for(const h of [-1,1]){
      ib.box(s*4.2,0,h*9.05,.2,6.82,9.9,0);
      ib.box(s*9.05,0,h*4.2,9.9,6.82,.2,0);
    }
    ib.box(s*4.,0,-4.78,.088,6.8,.106,0,1);
    ib.box(s*4.05,0,-4.78,.11,6.8,.29,0,2);
    for(const y of [-2.7,-.8,1.3,2.8])ib.box(s*3.95,y,-4.78,.14,.14,.096,0,1);
  }
  const blue=ib.mesh(ice);
  scene.add(blue);
  // Fixed projectors aim down the three perpendicular lanes. The support
  // columns and lintels break each word up as the viewer passes between them.
  const fire=material({eye:new T.Vector3(),poster:0},`
    uniform vec3 eye;
    uniform float poster;
    void main(){
      vec3 N=normalize(n);
      vec2 m=planar(p,N);
      float z=-p.z;
      float dv=length(p-eye);
      vec3 V=normalize(eye-p);
      float top=max(N.y,0.),front=abs(N.z);
      float spec=pow(1.-sat(dot(V,N)),3.);
      float s=clamp(.39+N.z*.19+N.x*.17+top*.08-.18*max(0.,-N.y)+.14*sin(z*1.7+p.y*.37),0.,1.);
      float shad=fract((z+.55*p.x+.31*p.y)/4.);
      s+=.27*smoothstep(.24,.27,shad)-.24*smoothstep(.66,.68,shad);
      vec3 color=mix(vec3(.50,.003,.044),vec3(1.06,.32,.044),smoothstep(.08,.74,s));
      color=mix(color,vec3(1.16,.78,.26),smoothstep(.63,1.14,s));
      color*=paint.rgb;
      color+=spec*vec3(.15,.091,.049);
      if(paint.a==1.){
        float col=abs(p.x);
        float dist=abs(fract((z+.15)/4.)-.5);
        float ao=1.-.55*exp(-.36*sq(col-3.8)-2.*dist);
        float gleam=1.-smoothstep(.004,.024,dist);
        color=(color*.82+vec3(.29,.12,.01)*gleam)*ao;
        color=mix(color,vec3(1.,.56,.195),pow(sat(1.-dot(N,V)),2.)*.36);
      }
      if(paint.a==2.)color=vec3(1.27,.97,.57);
      float shade=.71+.18*front+.125*s+.10*top;
      float k=0.;
      if(poster<.5){
        if(z>-2.5&&z<21.5&&(p.x<2.59||z<8.6||(p.x<3.41&&(z<9.67||z>14.51)))){
          k=word(4.,p.xy/(z+4.12),vec2(1.461,.317));
        }else if(p.x>2.45&&p.x<27.5&&z>=8.6&&(z<14.18||p.x<14.41||
            z<16.13&&N.x<.9&&(abs(p.x-18.)>2.59||p.x<18.&&N.x<-.95))){
          k=word(1.,vec2(12.-z,p.y)/p.x,vec2(1.474,.275));
        }else if(z>=14.18&&z<39.5&&p.x>14.40&&p.x<27.4){
          k=word(0.,vec2(p.x-18.,p.y)/(z-12.),vec2(1.32,.286));
        }
        color=mix(color,vec3(.994,.054,.086)*(.68+.32*front+.26*s+.17*top),smoothstep(26.,47.,p.x)*.85);
        if(paint.a==4.)k=0.;
      }
      if(paint.a==3.){
        vec4 noise=grit(m*.5);
        color=vec3(.13,.152,.19)+dot(noise,vec4(.10,.12,.063,.045));
        color*=.68+.55*smoothstep(-2.,3.,-p.y);
      }else{
        color+=.012*grit(m).z;
        color=mix(color,vec3(1.,.39,.145),sat(.007*dv)*.54);
        color=mix(color,vec3(1.07,1.075,1.125)*shade,k);
        color*=1.+.091*pulse;
      }
      color+=poster*vec3(.067,.036,.011)*exp(-.09*abs(p.x));
      gl_FragColor=vec4(linear(color),1.);
    }`);
  // Each set is authored in its own coordinates. The doorway is shared.
  fire.vertexShader=fire.vertexShader.replace('p=(modelMatrix*vec4(position,1.)).xyz;', 'p=position;')
    .replace('n=mat3(modelMatrix)*normal;', 'n=normal;')
    .replace('projectionMatrix*viewMatrix*','projectionMatrix*modelViewMatrix*');
  const arch=new SetBuilder();
  arch.box(28,-3.54,-16,89,.28,56,0xffeedf,1);
  arch.box(28,3.54,-16,89,.28,56,0xde7265);
  arch.box(-3,0,-21.3,23,7,.5,0xffab5e);
  arch.box(27,0,-6,.41,7,32,0xffc477);
  arch.box(16,0,-39.1,23,7,.41,0xff9c5c);
  arch.box(-15,0,-7,.6,7,42,0xffb652);
  arch.box(68,0,-30,.3,7,19,0xffab5e,3);
  // Long returns collect the outer strokes on all three sides of a bend.
  for(const side of [-1,1]){
    arch.box(2.34,0,-12+side*2.23,.058,6.9,.85,0xffac71,4);
    arch.box(18+side*2.53,0,-14.89,.08,6.85,1.35,0xffcc75);
    arch.box(side*3.62,0,-3.30,.16,6.90,10.46,0xffaf72);
    arch.box(8.79,0,-12+side*3.266,11.70,6.9,.18,0xffba76);
    arch.box(18+side*3.636,0,-20.54,.19,6.9,10.06,0xffaf64);
    for(let i=0;i<7;i++){
      arch.box(side*3.49,0,1.41-1.57*i,.19,6.85,.08,0xffce85);
      arch.box(3.43+1.8*i,0,-12+side*3.19,.13,6.85,.17,0xffbd76);
    }
  }
  for(let i=-1;i<=6;i++) {
    const z=3-6*i;
    arch.box(8,2.943,z,37,.87,.89,0xffe1ab);
    arch.box(8,2.503,z+.375,37,.036,.048,0xffdc7c,2);
    arch.box(8,3.24,z-2.04,37,.23,.38,0xf5844c);
    for(let j=-2;j<=4;j++) {
      const x=3+j*6;
      if(i>=5&&j<1)continue;
      arch.box(x,0,z,.74,6.87,.72,0xffefbf);
      arch.box(x+.29,0,z+.357,.097,6.87,.192,0xe76c4e);
      if(i<4||j>1){
        arch.box(x+.19,0,z-1.47,.17,6.87,.24,0xffcb8a);
        arch.box(x,1.436,z,.332,.285,5.95,0xffd1a1);
        arch.box(x,-1.265,z,.426,.13,5.94,0xffd599);
      }
      if(i===2||i===3){
        arch.box(x,1.442,z,6.1,.249,.297,0xffebbc);
        arch.box(x,-.807,z,6.1,.156,.218,0xffd9ad);
        arch.box(x,0,z-1.11,.46,6.87,.22,0xffdaa4);
      }
      if(i>=4)arch.box(x,-3.36,z,6.1,.176,2.46,0xffbc71);
    }
  }
  for(let j=0;j<=4;j++){
    const x=3+j*6;
    arch.box(x,2.948,-13,.88,.86,47,0xffc787);
    arch.box(x-.41,2.507,-13,.048,.031,47,0xffdc7c,2);
  }
  // The last bend has no stencil. It runs into the dark concrete wall.
  for(let j=0;j<12;j++){
    const x=24+j*3.61;
    for(const s of [-1,1]){
      arch.box(x,0,-30+s*3.49,1.03,7,1.02,0xffb16a);
      arch.box(x+.88,0,-30+s*4.18,.14,7,1.21,0xff804a);
      arch.box(x,0,-30+s*7,3.7,7,.4,0xff8864);
    }
    arch.box(x,2.893,-30,1.17,1.,15,0xffcb7f);
    arch.box(x,-3.36,-30,1.41,.18,15,0xffad65);
  }
  const orange=arch.mesh(fire);
  orange.rotation.y=pi/2;
  orange.position.x=-26;
  scene.add(orange);

  const b=new SetBuilder();
  b.box(0,-3.6,-28,46,.20,86,0xffeedf,1);
  b.box(0,3.6,-28,46,.20,86,0xde7265);
  for(let i=0;i<17;++i) {
    const z=8-4*i;
    const span=i<7?3.15:i<11?3.75:4.3;
    const wide=i>=11?.76:.57;
    for(let j=-2;j<=2;j++) {
      for(let sign of [-1,1]){
        const x=sign*span+j*2*span;
        if(sign===-1&&j!==-2)continue;
        b.box(x,0,z,wide,7.1,.8,0xfff5d4);
        b.box(x-.18*sign,0,z+.30,.08,7,.24,0xff9045);
        if(i<11){
          b.box(x-sign*.13,0,z-1.32,.1,7,.22,0xfacd9d);
          b.box(x,1.49,z,.43,.29,4.1,0xffd1a5);
          if(i>=5)b.box(x,-1.22,z,.47,.115,4.1,0xffeed7);
        }
      }
    }
    b.box(0,2.88,z,38,.86,.83,0xffdda9);
    b.box(0,2.44,z+.335,38,.034,.05,0xffda8c,2);
    b.box(0,3.30,z-1.65,38,.28,.35,0xf88252);
    if(i>=5&&i<10) {
      for(const s of [-1,1]) {
        b.box(3.65*s,0,z-.8,.24,7,.98,0xffce86);
        b.box(4.1*s,.13,z,.13,.15,4.2,0xffdda9);
      }
    }
    if(i>=7 && i<=11) b.box(0,-3.44,z-1,21,.16,1.8,0xffbd7a);
    if(i>=12) b.box(0,-3.47,z,18,.09,1.4,0xffd794);
  }
  b.box(0,0,-59,42,10,.1,0xff9768,3);
  for(const s of [-1,1])b.box(s*15,0,-25,.1,7,76,0xff9966);
  const cover=b.mesh(fire);scene.add(cover);
  // Position, yaw, pitch, bank and lens. All rotations are unwrapped, in degrees.
  // Aim the approach at the centre of the first Y on the sliding end wall.
  const yStem=-StageType.center('MAYDAY',2)*1.59*(.807*12+1.03);
  const blueRoute=[
    [-4.55,.06,-.64,3.95,0,-69,0,65],[-4.35,0,-.43,3.68,0,-54,0,64],
    [-3.89,0,.0,3.16,0,0,0,63],
    [-2.8,0,.02,1.48,0,0,0,61],
    [-1.0,0,0,-.91,0,0,0,57],
    [0,0,0,-2.03,0,0,0,56],
    [.77,0,0,-2.62,0,0,0,56],
    [1.24,.05,-.16,-6.34,1,-2,1,60],
    [1.52,.26,-.74,-7.68,17,-17,5,66],
    [1.73,.92,-1.4,-5.32,63,-43,6,70],
    [1.91,1.29,-1.13,-2.18,86,-32,3,66],
    [2.22,1.65,-.38,-.16,90,-1,.5,57],
    [2.57,1.93,-.21,0,90,2,0,56],
    [3.16,2.35,-.18,0,90,2.1,0,55],
    [3.68,6.31,.14,.31,94,4,-2,62],
    [3.99,8.86,.54,.58,111,13,-7,64],
    [4.31,6.85,1.23,1.14,140,-16,-13,69],
    [4.55,2.67,1.12,1.52,173,-39,-5,65],
    [4.78,.24,.54,1.83,180,-9,-.4,57],
    [5.06,0,.16,2.01,180,-1.4,0,56],
    [5.76,0,.08,2.39,180,-.2,0,55],
    [6.19,-.14,.05,5.39,182,.3,2,59],
    [6.69,-.54,-.01,8.15,197,.3,6,64],
    [7.04,-1.05,-.26,5.04,224,6,5,65],
    [7.25,-1.62,-.49,1.25,263,7,2,59],
    [7.54,-1.94,-.28,.09,270,3,0,56],
    [7.87,-2.49,-.15,0,270,2,0,55],
    [8.60,-7.09,-.14,.71*yStem,270,-2,0,60],
    [9.04,-11.10,-.53,yStem,270,-4,0,62],
    [9.31,-13.19,-.71,yStem,270,-8,0,63],
    [9.44,-13.46,-.86,yStem,270,-19,0,65],
    [9.55,-13.58,-1.29,.983*yStem,270,-33,0,64],
    [9.62,-13.81,-1.40,.874*yStem,270,-43,0,63],
    [9.71,-17.44,-1.57,.52,270,-34,0,62],
    [9.97,-21.47,-.12,0,270,0,0,59],
    [10.29,-21.90,0,0,270,0,0,59],
    [10.57,-22.41,0,0,270,0,0,59],
    [11.06,-28.55,.14,-.08,271,.2,1,61],
    [11.46,-33.7,.26,-.13,278,2,4,64],
    [11.72,-37.18,.14,-.16,313,4,6,66],
    [11.95,-37.98,.02,-.16,357,.4,.57,58],
    [12.18,-38,0,0,360,0,0,56.1],
    [12.68,-38,0,-.48,360,0,0,56.8],
    [13.18,-38,-.05,-5.9,360,1,1.2,62],
    [13.60,-38.12,-.12,-11.77,357,2,-.6,63],
    [13.97,-38.29,-.12,-16,317,3,-5,65],
    [14.33,-38.08,-.1,-17.87,273,1,-1,62],
    [14.64,-38,0,-18,270,0,0,49.1],
    [15.11,-38.28,0,-18,270,0,0,50.4],
    [15.72,-44.71,.21,-18.14,270,.44,-.4,62],
    [16.37,-52.87,.33,-18.08,276,1.3,1.9,62],
    [16.72,-55.44,.17,-18.42,316,6,5,66],
    [17.03,-56,.07,-21.86,359,1,.3,62],
    [17.48,-56,0,-34.76,360,0,0,60],
    [18.06,-56,0,-49.84,360,0,0,60],
    [18.8,-56,0,-62.27,360,0,0,60],
    [19.38,-56,0,-66.62,360,0,0,60],
    [19.84,-56,0,-67.78,360,0,0,60]
  ];
  const lift=[[9.36,0],[9.42,.043],[9.49,.17],[9.56,.248],[9.61,.323],[9.73,1]];
  const rewind=[[96.70,9.51],[96.87,9.49],[96.98,9.389],[97.09,9.10],[97.33,8.50],[97.68,7.69],[97.85,7.39],
    [98.13,6.85],[98.45,6.23],[98.81,5.46],[99.10,4.86],[99.36,4.4],
    [99.71,3.47],[100.09,2.62],[100.38,2.21],[100.61,1.66],
    [100.96,1.07],[101.39,.35],[102.17,-.71],[103.46,-2.48],[105.,-4.51]];
  const eye=new T.Vector3();
  function update(t,beat,hit,reduced) {
    const a=t>90?path(rewind,t)[0]:t;
    const pulse=reduced?0:hit;
    cover.visible=t<0;
    blue.visible=t>=0&&a<10.04;
    orange.visible=t>=0&&a>9.24;
    if(t<0){
      aim(camera,0,-.43,4.78,0,-.136,4.78-6,70);
      eye.copy(camera.position);
    }else{
      const [x,y,z,yaw,pitch,bank,fov]=path(blueRoute,a);
      const r=yaw*pi/180, q=pitch*pi/180;
      aim(camera,x,y,z,x+Math.sin(r)*Math.cos(q),y+Math.sin(q),z-Math.cos(r)*Math.cos(q),
        fov,bank*(reduced?.26:1)*pi/180);
      eye.set(-z,y,x+26);
    }
    ice.set({time:t,pulse,open:path(lift,a)[0],close:smooth(101.1,102.15,t)});
    fire.set({time:t,pulse,eye,poster:+(t<0)});
  }
  return {scene,camera,update};
};
