// A dolly down the red corridor and through the little grille in the end door.
window.makeCell=function(){
  'use strict';
  const {T,pi,mix,rng,ramp,smooth,path,aim,camera:newCamera,SetBuilder,material}=StageKit;
  const random=rng(10525), scene=new T.Scene(),camera=newCamera();
  const b=new SetBuilder();
  const steel=0x727584, shadow=0x34303b, stone=0xaca7a9;
  // Long corridor with steel doors, clerestories and strung conduit.
  for(const s of [-1,1]) {
    b.box(s*3.02,2.02,18,.24,4.04,36,0x9a9195);
    for(let i=0;i<11;i++){
      const z=1.8+i*3.3;
      b.box(s*2.86,1.55,z,.17,3.1,1.84,shadow,2);
      b.box(s*2.73,1.51,z,.128,3.,1.64,steel,2);
      for(let k of [-1,1]){
        b.box(s*2.66,1.52,z+k*.817,.13,3.02,.068,steel,2);
        b.box(s*2.62,1.99+k*.32,z,.11,.06,1.065,shadow,2);
      }
      b.box(s*2.644,2.,z,.055,.58,.98,0xff9287,3);
      for(let j=-3;j<=3;j++)b.pipe(s*2.59,2.,z+j*.138,.024,.618,'y',shadow,2);
      b.box(s*2.63,1.14,z+.604,.174,.24,.15,steel,2);
      b.box(s*2.52,1.16,z+.516,.09,.062,.31,shadow,2);
      for(let j=0;j<3;j++)b.box(s*2.624,.23+j*.075,z,.107,.038,.72,shadow,2);
      b.box(s*2.803,2.,z-1.52,.33,4,.22,steel,2);
    }
    b.pipe(s*2.33,3.58,18,.117,36,'z',steel,2);
    b.pipe(s*2.04,3.68,18,.064,36,'z',shadow,2);
    b.box(s*2.91,1.95,0,4.13,4,.27,stone);
    b.box(s*.806,1.5,.044,.097,3.08,.317,shadow,2);
    b.box(s*.676,1.53,.04,.226,3.02,.18,0x626071,2);
  }
  for(let i=0;i<16;i++) {
    b.box(0,3.75,i*2.35,6,.15,.125,shadow,2);
    b.box(0,3.61,i*2.35,.98,.117,.491,0x3e3742,2);
    for(let k of [-1,1])b.pipe(0,3.53,i*2.35+k*.106,.047,.92,'x',0xf3666c,4);
  }
  for(let j=-2;j<=2;j++)b.pipe(.23*j,3.883,18,.086,36,'z',steel,2);
  b.box(0,4.1,17,6.4,.2,36,shadow);
  b.box(0,-.1,17,6.4,.2,36,stone,1);
  b.box(0,3.56,0,3,1.08,.27,stone);
  b.box(0,1,0,1.28,2,.16,0x544957,2);
  b.box(0,2.86,0,1.28,.406,.16,0x635164,2);
  b.box(-.48,1.26,.11,.26,.39,.09,shadow,2);
  b.box(-.402,1.31,.211,.277,.044,.084,steel,2);
  for(let j of [-3,-2,-1,1,2,3])b.pipe(.169*j,2.33,0,.017,.708,'y',shadow,2);
  // The cell. Staggered masonry, a barrel vault, rusted rings and a cot.
  for(const s of [-1,1]){
    b.box(s*3.41,1.64,-5,.29,3.28,10.36,0x605e66,5);
    b.box(s*2.31,2.51,-9.15,3.2,5.05,.26,0x87858e,5);
    for(let row=0;row<9;row++){
      for(let j=0;j<=10;j++){
        const z=-10.45+j*1.063+row%2*.53;
        if(z>=.24)continue;
        b.box(s*(3.41+random()*.05),.191+.38*row,z,.372,.372,1.046,[0x908387,0x746d79,0x847b81][j%3],5);
      }
    }
  }
  b.box(0,1.379,-9.15,2.01,2.76,.26,0x8f8892,5);
  b.box(0,4.52,-9.15,2.01,1.58,.26,0x8f8892,5);
  b.box(0,3.23,-9.356,1.62,1.13,.103,0xffd9d9,6);
  for(let j=-3;j<=3;j++)b.pipe(j*.1778,3.216,-9.018,.026,1.049,'y',shadow,2);
  for(let j of [-1,1])b.box(0,3.23+j*.498,-8.991,1.52,.097,.32,0x514956,2);
  b.box(0,-.135,-5.5,7,.27,11,0xa19398,7);
  for(let i=0;i<36;i++) {
    const theta=(i+.5)*pi/36;
    const x=3.32*Math.cos(theta),y=3.23+1.915*Math.sin(theta);
    const a=Math.atan2(1.915*Math.cos(theta),-3.32*Math.sin(theta));
    b.box(x,y,-4.52,.431,.19,9.35,stone,5,0,0,a);
    for(let z of [-8.89,-5.46,-1.99])b.box(.954*x,3.23+.924*(y-3.23),z,.398,.246,.256,0x716777,5,0,0,a);
  }
  for(let k=0;k<2;k++) {
    b.pipe(-2.953+k*.126,1.29,-7.78,.053,2.58,'y',steel,2);
    b.pipe(-2.953+k*.126,2.58,-4.14,.063,7.33,'z',steel,2);
  }
  b.box(-2.89,2.1,-6.85,.21,.322,.21,0xff966d,4);
  // A low riser catches the last light from the floor. The porcelain
  // fixture and the cot sit at different depths, as in the centre screen.
  b.box(0,.125,-8.13,6.5,.25,1.84,0x9c8987,7);
  b.box(0,.24,-7.21,6.52,.05,.065,0xd1aea3,7);
  b.box(-2.51,.196,-6.82,1.51,.394,2.16,0x9e8581,7);
  b.box(-2.51,.38,-6.82,1.53,.037,2.22,0xd5b7ac,7);
  const porcelain=0xe0cfbf;
  const china=[
    [.165,0],[.18,.04],[.126,.148],[.156,.27],[.281,.394],
    [.315,.493],[.317,.514],[.26,.514],[.24,.465],[.12,.32],[0,.3]
  ].map(([r,y])=>new T.Vector2(r,y));
  b.add(new T.LatheGeometry(china,32),-2.42,.4,-6.74,1,1,1.19,porcelain,2);
  b.add(new T.TorusGeometry(.299,.032,8,36),-2.42,.914,-6.74,1,1.19,1,porcelain,2,pi/2);
  b.pipe(-2.42,1.08,-7.063,.042,.38,'y',steel,2);
  b.pipe(-2.68,1.27,-7.063,.042,.524,'x',steel,2);
  {
    const x=2.08,z=-6.88;
    b.box(x,.502,z,1.27,.144,2.47,steel,2);
    b.box(x,.68,z,1.232,.218,2.412,0xb0a1a3,5);
    for(let s of [-1,1])for(let j of [-1,1]){
      b.pipe(x+.59*s,.443,z+1.178*j,.04,.87,'y',steel,2);
      b.ball(x+.59*s,.89,z+1.178*j,.064,.076,.064,steel,2);
    }
    b.ball(x,.77,z-.86,.526,.142,.275,0xafa1a1,5);
  }
  // Closest approach of each view ray and each light shaft. Finite cones
  // scatter in front of the surface only, so the bars and walls occlude them.
  const mat=material({flare:0,shaft:0,road:new T.Vector3(),world:new T.Vector3(),
      dream:new T.Vector3(),bend:new T.Vector3(),heart:new T.Vector3(),hope:new T.Vector3()},`
    uniform float flare,shaft;
    // One projector per surface and cue. Origins move through the set
    // continuously so the text can spill over a corner or a change of level.
    uniform vec3 road,world,dream,bend,heart,hope;
    float slide(float row,vec2 surface,vec3 lamp,vec2 size) {
      if(lamp.z<=0.)return 0.;
      return lamp.z*word(row,surface-lamp.xy,size);
    }
    float fogBeam(vec3 source,vec3 axis,vec3 rd,float dist,float width,float divergence) {
      vec3 q=cameraPosition-source;
      float f=dot(axis,rd);
      float s=(dot(q,axis)*f-dot(q,rd))/max(.0001,1.-f*f);
      vec3 rel=q+clamp(s,0.,dist)*rd;
      float h=dot(rel,axis);
      vec3 side=rel-axis*h;
      float radius=width+divergence*max(h,0.);
      return exp(-dot(side,side)/(radius*radius))*smoothstep(-.21,.22,h)
              /(1.+.33*h*h*.24)*smoothstep(-.36,.4,dist-s);
    }
    void main(){
      vec3 N=normalize(n), D=p-cameraPosition;
      float dist=length(D), x=p.x,y=p.y,z=p.z,tag=paint.a;
      vec3 rd=D/dist;
      vec2 st=planar(p,N);
      vec4 g=grit(st*1.1);
      float rough=dot(vec4(.29,.38,.57,.48),g);
      float edge=pow(1.-sat(dot(-rd,N)),3.);
      vec3 wine=vec3(1.,.235,.312), pink=vec3(1.,.687,.622), cold=vec3(.16,.612,1.);
      float cell=step(z,-.29);
      vec3 base=paint.rgb;
      vec3 color=vec3(0.);
      float halo=0., k=0.;
      if(cell<.5) {
        float pitch=distLine(z-1.8,3.3);
        float gate=exp(-sq(pitch*1.15));
        float spill=exp(-sq((z-.5*x-1.8-floor((z-.5*x-1.8)/3.3+.5)*3.3)*1.82));
        float curtain=smoothstep(1.8,2.7,abs(x))*gate;
        float glow=exp(-.89*length(vec3(x,y-2.33,z)*vec3(1.,1.,.43)));
        color=base*(wine*(.23+.16*gate+.36*spill+.76*glow+.31*curtain)+vec3(.04,.035,.075));
        color+=edge*vec3(.16,.034,.061)+.069*cold*smoothstep(2.9,3.91,y);
        if(tag==1.) {
          color+=wine*(.19*pow(spill,.5)+edge*.22);
          color*=1.-.23*line(min(distLine(x,1.45),distLine(z,1.65)),.012);
        }
        if(tag==3.)color=wine*1.6+pink*.15;
        if(tag==4.)color=pink*(.51+.26*sin(z*8.+time*3.))+.062*pulse;
        // Four distinct, fixed stencils. Their apparent motion is produced
        // entirely by the camera passing them on its way to the grille.
        if(abs(x)>2.17&&z>1.02&&y<3.35){
          // Project through the door jambs from each reading position.
          // The lettering stays fixed as we pass that point and the edges
          // break up in perspective exactly like the wall itself.
          float depth=2.71/abs(x);
          float v=(y-1.59)*depth;
          if(x<0.){
            k=word(9.,vec2((31.5-z)*depth-7.53,v),vec2(7.32,2.27));
            k+=word(12.,vec2((11.54-z)*depth-6.65,v),vec2(6.71,2.27));
          }else{
            k=word(10.,vec2(7.29-(31.5-z)*depth,v),vec2(7.78,2.27));
            k+=word(11.,vec2(6.82-(19.86-z)*depth,v),vec2(6.38,2.27));
          }
          k*=.91*smoothstep(2.17,2.57,abs(x))*(1.-smoothstep(7.,18.,dist));
          if(tag==3.)color*=.44;
        }
        float idx=(cameraPosition.z-1.8)/3.3;
        vec3 src=vec3(2.61,2.,1.8+3.3*floor(idx));
        for(int i=0;i<4;i++){
          float fade=1.;
          if(i==0)fade=smoothstep(0.,.7,fract(idx));
          if(i==3)fade=1.-smoothstep(0.,.7,fract(idx));
          if(src.z>0.)halo+=fade*fogBeam(src,normalize(vec3(-1.,-.34,-.44)),rd,dist,.255,.103);
          src.z-=3.3;
        }
        halo*=.82*(1.-.58*smoothstep(1.81,2.76,abs(x)));
        color+=wine*.09*min(dist*.14,1.);
      }else{
        vec2 m=st+g.xy*.041;
        m.x+=mod(floor(m.y/.382),2.)*.531;
        float joint=min(distLine(m.x+.53,1.063),distLine(m.y,.382));
        if(tag==5.){
          base*=.78+.33*hash(floor(m/vec2(1.063,.382)));
          base*=1.-.44*line(joint,.009);
          base+=vec3(.087)*line(joint-.018,.007);
        }
        if(tag==7.) {
          base*=1.-.41*line(min(distLine(z,.31),distLine(x+floor(z/.31)*.796,2.22)),.008);
          base+=grit(vec2(x*.2,z*4.)).z*.15;
        }
        float rear=length(vec3(x,y-3.23,z+9.)*vec3(1.,1.,.58));
        float shade=exp(-.67*rear);
        vec3 light=vec3(.058,.055,.111)+wine*(.18+shade*.96);
        float spot=exp(-.32*sq(x+2.88)-.87*sq(y-2.1)-.47*sq(z+6.85));
        light+=vec3(1.,.38,.25)*spot*.85;
        float blue=exp(-.55*sq(x-3.25)-.87*sq(y-3.3)-.46*sq(z+5.5));
        light+=cold*blue*.91;
        light+=pink*exp(-sq(x*.64)-sq((z+4.)*.43))*.34;
        color=light*base;
        color+=edge*light*.165;
        if(tag==6.) color=vec3(1.41,.896,.927);
        if(tag==4.) color=vec3(1.12,.47,.273);
        if(tag==7.){
          color+=wine*exp(-sq(x*.7)-sq((z+5.36)*.42))*(.42+edge*.42);
          color+=pink*shaft*exp(-sq(distLine(x,.73)*4.9)-sq((z+4.1)*1.8)-sq(x*.42))*.42;
        }
        vec3 source=vec3(0.,3.23,-8.83);
        for(int i=-2;i<=2;i++) {
          float f=float(i);
          halo+=fogBeam(source+vec3(f*.17,0.,0.),normalize(vec3(.184*f,-.64,1.)),rd,dist,.075,.052);
        }
        halo=halo*(.095+1.36*shaft)+.165*exp(-.88*rear);
        // Unwrap each of the four corners the projection traverses. This
        // keeps the baseline continuous across masonry, risers and the floor.
        float side=smoothstep(2.97,3.19,abs(x));
        vec2 floorUV=vec2(x+sign(x)*side*y,-z);
        float carpet=slide(9.,floorUV,road,vec2(6.1,2.16))
                    +slide(10.,floorUV,world,vec2(6.62,2.49));
        k=carpet*(1.-smoothstep(.37,.95,y)*(1.-side));
        vec2 wallNoise=g.xy*.035+g.zw*.022;
        if(x>2.87){
          vec2 right=vec2(z,y-.063*(z+6.1))+wallNoise;
          k=max(k,slide(14.,right,dream,vec2(4.41,1.23))*smoothstep(2.87,3.04,x));
        }
        if(x<0.&&dream.z>0.){
          vec2 ar=vec2(-z-6.05,y-dream.y+.33);
          float dir=(1.-smoothstep(.077,.104,abs(ar.y)))*step(-1.42,ar.x)*step(ar.x,.46);
          dir=max(dir,(1.-smoothstep(.115,.135,abs(abs(ar.y)+ar.x-.47)))*step(-.135,ar.x)*step(abs(ar.y),.55));
          k=max(k,dir*smoothstep(2.92,3.19,-x)*dream.z*(1.-smoothstep(126.5,127.54,time)));
        }
        float left=smoothstep(2.49,2.78,-x),back=smoothstep(8.71,9.,-z);
        float wallZ=-z+(-z-1.33)*left*(3.22/max(-x,2.55)-1.);
        float around=wallZ+max(0.,x+3.22)*back;
        vec2 turn=vec2(around,y)+wallNoise;
        k=max(k,slide(9.,turn,bend,vec2(7.41,1.94))*max(left,back));
        // Foreshorten HEART for the low angle of the final left pan.
        float along=13.17-35.7/max(wallZ+.19,.12);
        vec2 low=vec2(along,y-max(x+3.22,0.)*(1.-left))+wallNoise;
        k=max(k,slide(12.,low,heart,vec2(5.53,1.73))*max(left,1.-smoothstep(.12,.46,y)));
        vec2 rearUV=vec2(x+side*sign(x)*y,-z+y*(1.-side));
        k=max(k,slide(11.,rearUV,hope,vec2(5.2,3.41))*(1.-smoothstep(.56,1.48,y)*(1.-back)));
        k*=clamp(.94+rough*.34,.36,1.14);
      }
      color*=clamp(1.+rough*.66,.39,1.45);
      color+=pink*k*(.82+.36*rough);
      vec3 radiance=linear(color);
      radiance+=vec3(.635,.101,.147)*halo*(.88+pulse*.18);
      if(cell>.5)radiance+=vec3(.077,.16,.29)*halo*shaft;
      radiance+=vec3(.93,.101,.142)*flare*(.7+.3*rd.x);
      gl_FragColor=vec4(radiance,1.);
    }`);
  scene.add(b.mesh(mat));
  // Backlit floating dust, with analytically repeatable positions after seeking.
  const motes=new T.BufferGeometry(),points=[];
  for(let i=0;i<7200;i++)points.push((random()-.5)*5.36,random()*3.85,random()*40-8.92);
  motes.setAttribute('position',new T.Float32BufferAttribute(points,3));
  const dust=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{time:mat.uniforms.time},vertexShader:`
      uniform float time; varying float opacity;
      void main(){
        vec3 q=position+.083*sin(position.yzx*3.8+time*.58);
        q.y=mod(q.y-.065*time,3.78);
        vec4 v=modelViewMatrix*vec4(q,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(10./max(.01,-v.z),1.,6.);
        opacity=(.125+.085*sin(q.x*34.+q.z*19.+time))*smoothstep(.07,.91,-v.z);
      }`,
    fragmentShader:`varying float opacity;
      void main(){gl_FragColor=vec4(1.,.615,.52,opacity*(1.-smoothstep(.08,.5,length(gl_PointCoord-.5))));}`});
  scene.add(new T.Points(motes,dust));
  const track=[
    [104.9,32.51,1.59,62],[106.25,29.6,1.61,61],[111.54,18.7,1.45,56],
    [115.1,10.63,1.61,59],[117.25,5.97,1.99,60],[118.93,2.12,2.29,58],
    [120.21,.675,2.33,56],[120.89,-.34,2.24,58],[122.61,-1.29,1.69,64],
    [124.11,-1.47,1.73,65],[126.40,-1.64,1.58,65.5],[129.68,-1.18,1.76,65.8],
    [132.81,-1.05,1.68,64.8],[135.74,-1.39,1.51,64],[138.54,-1.52,1.55,66],
    [141.61,-1.22,1.61,66],[144.52,-1.38,1.68,65],[146.12,-1.43,1.71,65]
  ];
  // Look a little to the right as DREAM rises, then follow the return
  // projection around the left-hand corner. Keep the arched window in shot.
  const turn=[
    [104.8,0,0,1.68],[106.12,-.04,.29,1.6],[108.42,.03,-.21,1.68],
    [111.07,-.04,.34,1.56],[113.3,.02,.03,1.72],[115.12,.06,-.32,1.65],
    [117.21,0,0,1.7],[120.55,0,0,2.33],[122.87,-.15,.04,1.14],[124.03,-.13,.08,1.25],
    [126.74,-.36,.61,1.73],[130.1,-.096,-.05,1.22],[132.58,.04,-.21,1.45],
    [135.9,.28,-.72,1.49],[138.39,.29,-.56,1.38],[141.51,.38,-1.11,1.22],
    [143.63,.16,-.39,1.42],[145.8,-.03,.04,1.46]
  ];
  const cues={
    // Times, two coordinates on the receiving surface, light level.
    road:[[121.92,1.23,3.14,0],[122.63,1.12,4.72,.88],[124.68,.34,5.26,1],
          [126.28,-.57,5.55,.9],[127.03,-.98,5.63,.64],[127.71,-1.49,6.46,0]],
    dream:[[124.03,-6.91,1.03,0],[125.13,-6.39,1.67,.645],[125.94,-6.33,1.99,1],
           [127.18,-6.25,2.14,1],[128.36,-6.18,2.37,.82],[129.34,-5.46,2.99,0]],
    world:[[127.85,.54,3.32,0],[128.7,.25,4.74,.92],[130.32,.05,5.33,1],
           [131.5,-.11,5.58,.94],[132.18,-.31,5.97,.61],[132.89,-.51,6.6,0]],
    bend:[[132.98,10.06,1.65,0],[133.99,9.41,1.44,.8],[135.37,8.2,1.37,1],
          [137.03,6.97,1.37,.97],[137.62,6.65,1.35,.68],[138.45,6.02,1.25,0]],
    heart:[[139.08,4.51,-.74,0],[140.23,5.26,.44,.78],[141.41,5.68,1.1,1],
           [142.57,5.88,1.39,.97],[143.83,6.16,1.79,0]],
    hope:[[144.33,.24,7.41,0],[145.16,-.1,8.51,.92],[146.07,0,8.65,1]]
  };
  function update(t,beat,hit,reduced){
    const [z,y,f]=path(track,t);
    const cross=smooth(117.21,120.55,t);
    const [dx,tx,ty]=path(turn,t);
    const x=(1.-cross)*Math.sin(t*.89)*.118+dx;
    aim(camera,x,y,z,tx,ty,z-5,f,.016*Math.sin(.91*t)*(1-cross));
    for(const key in cues)mat.uniforms[key].value.fromArray(path(cues[key],t));
    const shaft=smooth(122,123.83,t)*smooth(127.56,125.66,t)+smooth(128,129.62,t)*smooth(132.41,131.,t)+.32*smooth(143.8,145.8,t);
    const hitFlash=reduced?0:hit;
    mat.set({time:t,pulse:hitFlash,shaft:shaft*(1.+.07*hitFlash),
      flare:(reduced?.115:.49)*smooth(115.57,117.85,t)*smooth(119.1,117.83,t)});
  }
  return {scene,camera,update};
};
