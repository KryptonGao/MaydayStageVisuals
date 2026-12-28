// A continuous tracking shot, through the parking bays and into a mechanical sign.
// For the return journey the lens pulls out of the very same sign in reverse.
window.makeGarage=function(){
  'use strict';
  const {T,pi,mix,ramp,smooth,path,aim,camera:newCamera,SetBuilder,material}=StageKit;
  const scene=new T.Scene(),camera=newCamera();
  const grey=0xaca8ab, dark=0x36333f, steel=0xa8aaba;
  const b=new SetBuilder();
  const mat=material({panel:null,back:0},`
    uniform sampler2D panel;
    uniform float back;
    const vec3 scarlet=vec3(1.025,.007,.137),cyan=vec3(.006,.765,1.03),orange=vec3(1.08,.385,.024);
    vec3 ink(vec3 col,float letter){return mix(col,vec3(1.05,1.03,1.015),letter);}
    float capsule(vec2 p, vec2 b, float r){return length(max(abs(p)-b,vec2(0.)))-r;}
    void main() {
      vec3 N=normalize(n), V=normalize(cameraPosition-p);
      vec2 st=planar(p,N);
      vec4 g=grit(st);
      float speck=dot(g,vec4(.07,.091,.083,.123));
      float d=length(p-cameraPosition);
      float y=p.y;
      float tag=paint.w;
      if(tag==6.){
        vec2 uv=vec2((p.x-6.5)/3.76,(y-1.86)/2.115)+.5;
        vec3 screen=texture2D(panel,clamp(uv,vec2(.002),vec2(.998))).rgb;
        gl_FragColor=vec4(screen,1.);return;
      }
      vec3 col=paint.rgb;
      float floorN=max(0.,N.y);
      float gloss=pow(sat(1.-dot(N,V)),2.6);
      float cover=0.;
      if(tag>2.27 && tag<2.29) {
        float lift=smoothstep(23.93,25.2,time)*(1.-smoothstep(94.,95.24,time));
        if(y<4.7*lift) discard;
      }
      if(tag<2.5){
        if(tag<1.5){
          col+=speck;
          vec2 seams=vec2(distLine(st.x,3.2),distLine(st.y,2.3));
          col*=1.-.21*line(min(seams.x,seams.y),.006);
          vec2 mounts=abs(mod(st+vec2(.4,.32),vec2(.8,1.15))-vec2(.4,.575));
          col*=1.-.28*line(length(mounts),.021)*(1.-floorN);
          col*=1.-.21*exp(-3.*abs(y-.12))*(1.-floorN);
          if(tag==1.&&abs(p.x)>4.){
            float parking=max(line(distLine(p.z+.23,3.),.047)*step(7.,abs(p.x)),line(abs(p.x)-6.95,.046));
            col=mix(col,vec3(.98,.71,.21),parking*.84);
          }
        }
        float ax=abs(p.x);
        if(p.z>10.6||ax<4.16&&p.z>-9.1||tag>2.27&&tag<2.29){
          vec2 uv=vec2(p.x,y-2.22)/max(.2,28.75-p.z);
          if(tag>2.27&&tag<2.29)uv*=vec2(1.,.97);
          float a=abs(uv.x)*.48+abs(uv.y);
          float red=1.-smoothstep(.334,.337,a);
          vec3 c=ink(scarlet,word(1.,uv,vec2(1.035,.179)));
          col=mix(col,c,red);
          cover=red;
        }else if(ax>=4.16 && p.z>-12.2){
          bool left=p.x<0.;
          bool nearBay=p.z>-.25;
          float center=nearBay?5.58:-6.28;
          vec2 uv=vec2((p.z-center)*(left?-1.:1.),y-1.66)/max(.13,ax-5.57);
          uv.y+=.075;
          float wl=nearBay?5.:(left?6.:0.);
          float type=word(wl,uv,nearBay?vec2(.979,.226):(left?vec2(.79,.263):vec2(.967,.232)));
          float mask=nearBay?length(uv*vec2(.96,1.))-.365:
              (left?capsule(uv,vec2(.21,0.),.309):abs(uv.x-.16*uv.y)*.43+abs(uv.y)-.39);
          cover=1.-smoothstep(.0,.003,mask);
          if(left&&nearBay){cover=0.;type=0.;}
          col=ink(mix(col,nearBay?cyan:(left?scarlet:orange),cover),type);
          cover=max(cover,type);
        }else {
          vec2 uv=vec2(p.x+.65,y-2.03)/max(.11,-6.55-p.z);
          uv.y+=.041;
          float type=word(0.,uv,vec2(1.22,.276));
          cover=1.-smoothstep(.298,.303,.61*abs(uv.x)+.52*uv.y);
          cover*=step(-.90,uv.y);
          col=ink(mix(col,cyan,cover),type);
          cover=max(cover,type);
        }
        col*=1.+speck*.33*cover;
      }
      float lx=distLine(p.x,6.), lz=distLine(p.z,6.);
      float beam=exp(-.46*sq(lz)-.23*sq(lx));
      float occ=exp(-max(.0,4.61-y)*3.)*(1.-abs(N.y));
      float light=.56+.14*floorN+.14*N.z+.066*N.x+.24*beam-.24*occ;
      float bounce=exp(-sq(lx*.64)-sq(lz*.8));
      light+=.11*bounce+.04*sin(p.x*.82+p.z*.5)+.028*cos(p.z*1.7+y);
      if(tag==1.){
        float shadow=exp(-sq((abs(p.x)-3.74)*1.24)-sq(distLine(p.z,5.58)*1.24));
        shadow+=exp(-sq((abs(p.x)-13.25)*1.6)-sq((p.z-8.88)*.77));
        shadow+=exp(-sq((p.x+13.5)*1.5)-sq((p.z+3.4)*.79));
        shadow+=exp(-sq((p.x-.22)*1.5)-sq((p.z+12.)*1.5));
        shadow+=exp(-sq((abs(p.x)-13.76)*2.4)-sq((abs(p.z)-2.6)*1.06));
        light-=.48*shadow;
      }
      if(tag==2.)light*=.8+.19*max(.0,dot(normalize(vec3(-.5,1.,.2)),N));
      if(tag==3.)light+=.24*abs(sin(N.x*5.5+N.z*5.+y*.3));
      float em=tag==4.?1.:0.;
      light=mix(light,.86+.36*(light-.64),cover);
      if(tag==2.)light*=.78+.31*N.y+.15*N.z+.07*N.x;
      col*=light;
      if(tag==1.) {
        // Long, broken reflections of the overhead fluorescents.
        vec3 r=reflect(-V,N);
        vec2 q=p.xz+r.xz*4.1/max(.01,r.y);
        vec2 spec=vec2(distLine(q.x,6.),distLine(q.y,6.));
        float streak=exp(-sq(spec.x*.86)-sq(spec.y*1.1))*(1.+speck*2.1);
        col+=gloss*(vec3(.084,.10,.13)+streak*.35);
      }else col+=gloss*vec3(.052,.05,.055);
      col=mix(col,paint.rgb*1.28,em);
      col+=vec3(.155,.008,.024)*exp(-sq(p.x*.203))*smoothstep(-10.,3.,p.z);
      col+=vec3(.004,.053,.088)*exp(-sq((p.z-5.5)*.18))*smoothstep(5.,11.,p.x);
      col+=.034*pulse;
      col=mix(col,vec3(.24,.18,.24),min(.4,max(0.,d-10.)*.013));
      gl_FragColor=vec4(linear(col),1.);
    }`);
  b.box(0,2.3,-8.75,7.8,4.6,.067,0x9b9699,2.28);
  b.box(0,-.1,9,32.4,.2,50,0x93939e,1);
  b.box(0,4.75,6,32.4,.3,44,0x73717b);
  b.box(0,2.3,-14.15,32.1,4.65,.3,grey);
  for (const s of [-1,1]){
    b.box(s*16.12,2.3,2,.24,4.65,34,grey);
    b.box(s*4.3,2.3,20.46,1.28,4.6,12.18,0xdddadd);
    b.box(s*10,2.3,13.9,12,4.6,.26,grey);
    b.box(s*11.36,4.26,-.29,.74,.78,26,grey);
    for(let j=-2;j<=3;++j){
      const z=j*5.58;
      b.box(s*3.74,2.3,z,.59,4.6,.63,grey);
      b.box(s*3.74,.15,z,.69,.3,.73,0x848390);
      if(j>=2){
        b.box(s*3.36,1.34,z,.158,.3,.31,steel,3);
        b.pipe(s*3.37,2.87,z,.031,2.83,'y',steel,3);
      }
      if(j<2&&j%2===0) {
        b.box(s*11.33,2.3,z,.57,4.6,.66,grey);
        b.box(s*11.33,1.31,z+.356,.32,.5,.054,0x43404f,3);
        for(let k=-3;k<=3;k++)b.box(s*11.33,1.32+k*.048,z+.39,.24,.013,.022,steel,3);
      }
      if(j<2){
        // Wheel stops and their painted reflectors.
        for(let l=0;l<2;l++){
          const u=z+1.31+2.82*l;
          b.box(s*14.74,.077,u,.18,.154,1.79,0x383745,2);
          for(let m=-1;m<=1;m++)b.box(s*14.74,.077,u+.6*m,.19,.159,.26,0x7f7e87,2);
        }
      }
    }
    b.box(s*3.73,4.29,6,.62,.62,40,grey);
    b.box(s*2.87,3.86,6,.68,.39,40,steel,3);
    for(let k=0;k<3;k++){
      b.pipe(s*(1.64+k*.26),4.04,6,k?.057:.103,40,'z',k===2?0xad2a30:steel,3);
    }
    for(let i=-6;i<=12;i++){
      b.box(s*2.87,3.86,i*2,.704,.403,.043,0x666673,3);
      b.box(s*1.92,3.86,i*2,.97,.043,.04,0x93959b,3);
      b.pipe(s*2.28,4.22,i*2,.012,.71,'y',dark,3);
    }
    // Recessed fire doors in the entrance.
    for(let z of [15.84,20.62,24.97]){
      b.box(s*3.63,1.39,z,.16,2.78,2.23,0x454750);
      for(let k of [-1,1]){
        b.box(s*3.51,1.34,z+k*.532,.108,2.68,1.05,0xb5b0b2);
        b.box(s*3.44,1.22,z+k*.14,.047,.48,.051,steel,3);
      }
      b.box(s*3.55,2.99,z,.17,.18,.48,0xffdcd3,4);
    }
  }
  for(let j=-2;j<5;j++){
    b.box(0,4.29,j*6+.76,32,.52,.44,0x9f99a2);
    for(let x=-12;x<=12;x+=6){
      b.box(x,3.9,j*6,2.03,.088,.34,0x373643,3);
      for(let k of [-1,1]) {
        b.pipe(x,3.829,j*6+k*.076,.037,1.89,'x',0xfff1eb,4);
        b.pipe(x+k*.88,4.2,j*6,.016,.62,'y',steel,3);
      }
    }
    for(let k=0;k<3;k++)b.pipe(0,4.24,j*6+1.23+k*.17,.054,32,'x',k===0?0xad353b:steel,3);
  }
  // Bent chromed steel frame with piped, square-tufted cushions.
  function vinyl(w,h,d,r) {
    const g=new T.BoxGeometry(1,1,1,7,7,7);
    const P=g.attributes.position,N=g.attributes.normal,n=new T.Vector3();
    for(let i=0;i<P.count;i++){
      n.fromBufferAttribute(P,i);
      const a=Math.sign(n.x), b=Math.sign(n.y), c=Math.sign(n.z);
      n.set(n.x-a/14,n.y-b/14,n.z-c/14).normalize();
      N.setXYZ(i,n.x,n.y,n.z);
      P.setXYZ(i,a*(w*.5-r)+r*n.x,b*(h*.5-r)+r*n.y,c*(d*.5-r)+r*n.z);
    }
    return g;
  }
  function sofa(s,z){
    const x=s*13.38, fabric=s>0?0x9bd9ff:0xfd3a52;
    const pad=vinyl(.263,.268,.411,.092);
    const cushion=(x,y,z,lean=0)=>b.add(pad,x,y,z,1,1,1,fabric,2,0,0,lean);
    for(let i=0;i<6;i++){
      const a=z+(i-2.5)*.39;
      for(let j=0;j<4;j++)cushion(x+s*(j-.5*3)*.248,.452-.019*j,a,-s*.07);
      for(let j=0;j<3;j++)cushion(x+s*(.343+j*.069),.592+j*.245,a,-s*.279);
      if(i!==5)for(let j=0;j<2;j++)b.ball(x+s*(.29+j*.066),.71+j*.244,a+.194,.026,.026,.026,fabric,2);
    }
    for(let side of [-1,1]){
      for(let k of [-1,1]){
        b.box(x,.155,z+side*.928,1.12,.032,.04,0xd1cfd6,3,0,0,k*.252);
        b.pipe(x+.521*k,.022,z+side*.928,.034,.036,'y',dark,3);
      }
      b.pipe(x+.24*side,.284,z,.031,2.22,'z',steel,3);
      if(s<0)b.add(vinyl(1.16,.604,.342,.165),x,.586,z+side*1.21,1,1,1,fabric,2);
    }
    b.box(x+s*.571,.788,z,.051,.946,2.304,steel,2,0,0,-s*.27);
  }
  sofa(1,8.88); sofa(-1,-3.4);
  for(const [x,z,s] of [[13.8,2.07,1],[14.39,-3.34,1],[-13.21,-9.61,-1],[-13.21,8.71,-1]]) {
    b.box(x,.64,z,.69,1.28,.91,0x858991,2);
    b.box(x,.133+1.28,z,.55,.25,.79,grey,2);
    for(let y of [.341,.938]) {
      b.pipe(x-s*.356,y,z,.26,.094,'x',0x373842,2);
      b.pipe(x-s*.411,y,z,.201,.037,'x',grey,2);
      b.pipe(x-s*.437,y,z,.091,.051,'x',0x424252,2);
    }
    for(let i=-3;i<=3;i++)b.pipe(x-s*.3,1.4,z+i*.09,.021,.053,'x',0x45424d,3);
  }
  // A small blue backline remains visible behind the LED sign.
  b.pipe(.23,.54,-12.1,.54,.68,'z',0x334961,2);
  b.pipe(.23,.54,-11.75,.502,.03,'z',0x8ca7bb,2);
  const hoop=new T.TorusGeometry(.523,.028,6,50);
  b.add(hoop,.23,.54,-11.73,1,1,1,steel,3);
  b.pipe(.47,.335,-11.694,.088,.033,'z',dark,3);
  for(let j=0;j<10;j++){
    const a=j*pi/5;
    b.pipe(.23+.54*Math.cos(a),.54+.54*Math.sin(a),-12.051,.019,.723,'z',steel,3);
  }
  for(let i of [-1,1]) {
    const x=.23+i*1.12;
    b.pipe(.23+i*.37,1.08,-12.1,.277,.36,'y',0x588ab7,2);
    for(let j of [-1,1])b.pipe(.23+i*.37,1.08+j*.168,-12.1,.292,.036,'y',steel,3);
    b.pipe(x,.805,-12.21,.021,1.61,'y',steel,3);
    b.pipe(x,.69,-12.21,.032,.081,'y',dark,3);
    b.pipe(x,1.645,-12.21,.025,.181,'y',steel,3);
    b.ball(x,1.62,-12.21,.448,.042,.448,0xa8b2c7,3);
    b.ball(x,1.652,-12.21,.124,.063,.124,0xc9dff7,3);
    for(let k=0;k<3;k++)b.box(x,.12,-12.21,.019,.038,.69,steel,3,.33,k*pi/3,0);
  }
  b.box(6.5,1.86,-13.82,3.979,2.32,.35,0x1c1920,3);
  b.box(6.5,1.86,-13.633,3.76,2.115,.024,0,6);
  for(let s of [-1,1])b.pipe(6.5+s*1.52,3.76,-13.8,.038,1.61,'y',dark,3);
  scene.add(b.mesh(mat));
  // position xyz, target xyz, focal angle, roll
  const track=[
    [19.52,0,2.22,29.2, 0,2.22,15, 59,0],
    [19.86,0,2.22,28.81,0,2.22,15, 58,0],
    [20.93,0,2.22,28.44,0,2.22,15, 56,0],
    [22.87,0,2.18,24.34,0,2.1,14, 57,0],
    [25.54,0,1.90,18.31,0,1.9,6, 61,0],
    [28.43,0,1.59,11.98,0,1.82,1, 65,0],
    [29.06,.22,1.58,10.4,1.6,1.75,.0, 65,-.017],
    [29.86,1.6,1.56,8.45,12.5,1.48,3.77, 55,-.023],
    [31.12,3.4,1.7,6.47,14,1.37,5.1, 51,.006],
    [33.51,5.57,2.05,5.58,16,1.38,5.58, 45.6,0],
    [34.20,5.66,2.06,5.55,16,1.35,5.58, 45.5,0],
    [34.88,5.86,1.8,3.02,15,1.45,3.14, 49,.024],
    [35.88,5.93,1.66,-2.54,14,1.29,-5.73, 51,.046],
    [36.93,5.88,1.8,-4.84,15,1.5,-5.78, 47,.015],
    [38.52,5.57,2.05,-6.28,16,1.34,-6.28, 46,0],
    [38.99,5.45,2.04,-6.31,16,1.34,-6.31, 46,0],
    [39.54,.12,1.63,-6.53,.36,1.6,-11, 64,-.06],
    [40.16,-4.70,1.37,-6.97,-14,1.18,-5.53, 53,-.02],
    [41.5,-5.08,1.85,-6.68,-15,1.34,-6.19, 45,.024],
    [42.9,-5.57,2.05,-6.28,-16,1.37,-6.28, 42,0],
    [43.54,-5.68,2.03,-6.29,-16,1.38,-6.31, 42,0],
    [44.66,-3.22,1.72,-6.84,-2.86,1.61,-14, 58,-.026],
    [45.78,-1.04,1.92,-6.69,-.68,1.7,-14, 50,.0],
    [46.34,-.65,2.03,-6.55,-.65,1.72,-14, 48.5,0],
    [46.88,.02,1.97,-6.54,-.58,1.71,-14, 49,.002],
    [47.94,4.94,1.82,-7.97,6.21,1.85,-13.63, 51,.012],
    [48.48,6.49,1.86,-9.56,6.5,1.86,-13.63, 49,0],
    [49.06,6.50,1.86,-11.311,6.5,1.86,-13.63, 49,0]
  ];
  const retreat=[
    [86.77,49.06],[87.52,48.42],[88.58,47.37],[89.45,44.42],[90.16,28.58],
    [91.38,27.12],[93.04,25.57],[94.1,24.3],[95.68,21.38],[96.85,19.72]
  ];
  const returnTrack=[
    [88.58, ...path(track,47.37)],
    [89.44,1.12,1.82,-1.32,-.13,1.56,-10.34, 59,.014],
    [90.03,.08,1.41,4.88,0,1.66,-8.34, 66,-.016],
    [90.74,0,1.43,8.72,0,1.79,-6, 66,0],
    [91.38,...path(track,27.12)]
  ];
  function update(t,beat,hit,reduced,screen){
    const back=t>80;
    const time=back?path(retreat,t)[0]:t;
    let q=(t>88.58&&t<91.38)?path(returnTrack,t):path(track,time);
    if(reduced)q[7]*=.15;
    aim(camera,...q);
    mat.set({time:t,pulse:reduced?0:hit,back:+back,panel:screen});
  }
  return {scene,camera,update};
};
