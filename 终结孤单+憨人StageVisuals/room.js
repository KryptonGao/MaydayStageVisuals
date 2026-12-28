// The rehearsal room. Each word has its own fixed projector in world space.
// The camera lands on its optical axis, turning the fragments back into type.
window.makeRoom = function makeRoom() {
  'use strict';
  const T = THREE, pi = Math.PI, half = pi / 2, {sin, cos, max, min} = Math;
  const V = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(35,16/9,.035,70);
  const white = 0xa3ebff, ice = 0x57daf9, sky = 0x1db8ed, teal = 0x00a1d7;
  const steel = 0x0972af, cobalt = 0x034788, navy = 0x052f69, black = 0x041938;
  const parts = new T.Group(), darken = new T.Color();
  const shadow = document.createElement('canvas');
  shadow.width = 1536; shadow.height = 768;
  const ctx = shadow.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0,0,1536,768);
  // Tiny occlusion pools for stand feet, instrument cases and seats.
  function pool(x,z,w,d,a=.65,angle=0) {
    ctx.save();
    ctx.translate((x+10)*76.8,(z+4)*76.8);
    ctx.rotate(-angle); ctx.scale(w*76.8,d*76.8);
    const g=ctx.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,'rgba(0,0,0,'+a+')');
    g.addColorStop(.45,'rgba(0,0,0,'+(a*.66)+')');
    g.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  }
  function group(parent,x=0,y=0,z=0,ry=0,rx=0,rz=0) {
    const obj = new T.Group();
    obj.position.set(x,y,z); obj.rotation.set(rx,ry,rz,'YXZ');
    parent.add(obj);
    return obj;
  }
  // Only the transform and geometry are needed until the single buffer is baked.
  function put(parent,geo,c,x,y,z,rx=0,ry=0,rz=0,gloss=.10) {
    const o=group(parent,x,y,z,ry,rx,rz);
    o.geo=geo; o.c=c; o.gloss=gloss;
    return o;
  }
  const cube = new T.BoxGeometry(), orb = new T.SphereGeometry(1,12,8);
  function box(p,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,s=.08) {
    const o=put(p,cube,c,x,y,z,rx,ry,rz,s); o.scale.set(w,h,d); return o;
  }
  function ball(p,c,x,y,z,w,h=w,d=w,s=.28) {
    const o=put(p,orb,c,x,y,z,0,0,0,s); o.scale.set(w,h,d); return o;
  }
  function cyl(p,c,x,y,z,r,h,rx=0,r2=r,n=24,s=.29) {
    return put(p,new T.CylinderGeometry(r,r2,h,n),c,x,y,z,rx,0,0,s);
  }
  function hoop(p,c,x,y,z,r,d=.004,rx=half,s=.88) {
    return put(p,new T.TorusGeometry(r,d,6,48),c,x,y,z,rx,0,0,s);
  }
  const up=V(0,1,0), tubeGeo=new T.CylinderGeometry(1,1,1,10);
  function rod(p,c,a,b,r=.01,s=.85) {
    const v=V(...a), delta=V(...b).sub(v);
    v.addScaledVector(delta,.5);
    const o=put(p,tubeGeo,c,v.x,v.y,v.z,0,0,0,s);
    o.scale.set(r,delta.length(),r);
    o.quaternion.setFromUnitVectors(up,delta.normalize());
    return o;
  }
  function wire(p,c,points,r=.006,s=.18,n=42) {
    const path=new T.CatmullRomCurve3(points.map(a=>V(...a)));
    put(p,new T.TubeGeometry(path,n,r,6,false),c,0,0,0,0,0,0,s);
  }
  // Rounded edges with analytic normals. Used for vinyl, cases, pads and keys.
  function soft(p,c,x,y,z,w,h,d,r,rx=0,ry=0,rz=0,s=.12) {
    const g=new T.BoxGeometry(1,1,1,5,5,5), {position:P,normal:N}=g.attributes;
    r=min(r,w*.5,h*.5,d*.5);
    const n=V();
    for(let i=0;i<P.count;i++) {
      n.fromBufferAttribute(P,i);
      const a=Math.sign(n.x), b=Math.sign(n.y), f=Math.sign(n.z);
      n.set(n.x-a*.1,n.y-b*.1,n.z-f*.1).normalize();
      N.setXYZ(i,n.x,n.y,n.z);
      P.setXYZ(i,a*(w*.5-r)+n.x*r,b*(h*.5-r)+n.y*r,f*(d*.5-r)+n.z*r);
    }
    return put(p,g,c,x,y,z,rx,ry,rz,s);
  }
  function tripod(p,x,z,h,r=.235) {
    const base=group(p,x,0,z);
    cyl(base,steel,0,h*.32+.05,0,.013,h*.64-.1,0,.013,12,.8);
    cyl(base,ice,0,h*.82,0,.008,h*.36,0,.008,12,1);
    for(const y of [.12,.24,h*.64]) {
      cyl(base,navy,0,y,0,.022,.033,0,.022,12);
      rod(base,ice,[.016,y,0],[.039,y-.006,0],.005);
    }
    for(let i=0;i<3;i++) {
      const a=i*2*pi/3+.4, dx=r*cos(a), dz=r*sin(a);
      rod(base,steel,[0,.242,0],[dx,.02,dz],.009);
      rod(base,sky,[0,.125,0],[dx*.71,.084,dz*.71],.005);
      ball(base,black,dx,.015,dz,.017,.015,.017);
      const foot=base.localToWorld(V(dx,0,dz));
      pool(foot.x,foot.z,.058,.045,.85);
    }
    return base;
  }
  function drum(p,x,y,z,r,h,rx,ry,body,lugs=8) {
    const d=group(p,x,y,z,ry,rx);
    cyl(d,body,0,0,0,r,h,0,r,48,.4);
    for (const side of [-1,1]) {
      const u=side*h*.5;
      cyl(d,side>0&&rx===half ? steel : ice,0,u,0,r*.988,.01,0,r*.988,48,.13);
      cyl(d,steel,0,u-side*.012,0,r+.009,.018,0,r+.009,48,.8);
      hoop(d,white,0,u+side*.003,0,r,.007);
      hoop(d,navy,0,u+side*.003,0,r-.009,.003);
      for(let i=0;i<lugs;i++) {
        const a=2*pi*i/lugs, k=group(d,0,0,0,a);
        const deep=min(.078,h*.26);
        box(k,navy,0,u-side*deep,r,.025,.036,.022);
        rod(k,white,[0,u-side*deep,r+.018],[0,u+side*.004,r+.018],.005);
        cyl(k,steel,0,u+side*.005,r+.016,.009,.016,0,.009,8,1);
      }
    }
    box(d,cobalt,0,0,r+.004,.064,.036,.01);
    box(d,ice,0,0,r+.011,.045,.012,.002);
    return d;
  }
  function cymbal(base,h,r,angle) {
    const p=group(base,0,h,0,.3,angle,-.10);
    const profile=[[.008,.15],[.12,.15],[.18,.135],[.29,.063],[.62,.022],[1,0],[1,-.011],[.62,.008],[.32,.036],[.18,.11],[.008,.12]];
    put(p,new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x*r,y*r)),56),sky,0,0,0,0,0,0,.85);
    [1,.87,.82,.73,.71,.39].forEach(q=>hoop(p,q===1?white:steel,0,(1-q)*r*.08,0,q*r,.0013));
    cyl(p,navy,0,.15*r+.006,0,.017,.026);
    cyl(p,white,0,.15*r+.024,0,.008,.035);
    rod(p,steel,[-.019,.15*r+.036,0],[.019,.15*r+.036,0],.005);
  }
  function drums() {
    const p=group(parts,0,0,1.05,-.25);
    pool(0,1.02,1.37,1,.72); pool(-.06,1.14,.58,.48,.88);
    pool(-.345,.668,.942,.57,.56); pool(.435,.623,.45,.39,.42);
    const bass=drum(p,0,.355,.045,.327,.475,half,0,sky,10);
    cyl(bass,navy,-.141,.248,.117,.052,.009,0,.052,32);
    hoop(bass,ice,-.141,.252,.117,.052,.003);
    hoop(bass,navy,0,.246,0,.284,.002);
    hoop(bass,ice,0,.246,0,.277,.0015);
    // Small drum badge and vent below the upper hoop.
    for(const k of [-1,1]){
      rod(bass,cobalt,[k*.045,.245,-.184],[0,.245,-.219],.005);
      rod(bass,cobalt,[k*.045,.245,-.184],[0,.245,-.148],.005);
    }
    for(const k of [-1,1]) {
      rod(p,ice,[k*.274,.28,.17],[k*.385,.017,.263],.013);
      ball(p,black,k*.385,.017,.263,.022);
      rod(p,steel,[0,.607,-.045],[k*.187,.719,-.045],.019);
      rod(p,sky,[k*.187,.719,-.045],[k*.187,.847,-.045],.014);
    }
    drum(p,-.21,.868,-.045,.165,.212,-.24,-.18,sky);
    drum(p,.19,.846,-.036,.177,.23,-.21,.23,teal);
    drum(p,.46,.572,-.368,.185,.128,-.13,.1,steel,10);
    tripod(p,.46,-.368,.51,.17);
    drum(p,-.544,.438,-.47,.224,.342,0,0,teal);
    for(const a of [.2,2.3,4.4]) {
      const dx=cos(a)*.23,dz=sin(a)*.23;
      rod(p,ice,[-.544+dx,.48,-.47+dz],[-.544+1.3*dx,.009,-.47+1.3*dz],.009);
    }
    const hat=tripod(p,.802,-.45,.938);
    cymbal(hat,.91,.189,-.034); cymbal(hat,.937,.193,-.025);
    box(hat,navy,.015,.028,-.107,.085,.019,.18,-.2);
    const ride=tripod(p,-.81,-.008,1.036);
    rod(ride,white,[-.22,.897,.14],[.288,1.215,-.18],.009);
    ball(ride,navy,0,1.036,0,.027);
    cymbal(group(ride,.288,0,-.18),1.215,.296,-.25);
    cymbal(tripod(p,.595,.005,1.327),1.327,.246,-.30);
    const stool=tripod(p,0,-.91,.464,.20);
    cyl(stool,cobalt,0,.5,0,.185,.074); hoop(stool,ice,0,.517,0,.183,.003);
    for(const side of [-1,1]) rod(p,white,[.37,.663,-.37+side*.081],[.595,.674,-.37-side*.085],.006);
    // Boom stand, pedal and trailing lead.
    const boom=tripod(p,-1.18,.31,1.315,.232);
    rod(boom,steel,[-.22,1.175,.082],[.397,1.57,-.12],.011);
    rod(boom,navy,[.379,1.574,-.115],[.464,1.524,-.131],.022);
    ball(boom,ice,.478,1.516,-.14,.026);
    wire(boom,navy,[[.364,1.58,-.12],[.225,1.45,-.03],[-.016,1.29,.02],[-.03,.47,.007],[.064,.01,.012],[.45,.007,-.378],[.183,.007,-.74],[-.928,.007,-.956],[-1.28,.007,-1.73]],.004);
    wire(p,navy,[[.81,.02,-.5],[1.09,.008,-.31],[.98,.006,.1],[1.31,.006,.13],[1.45,.006,-.1],[1.64,.006,-.48],[1.997,.006,-.633],[2.311,.02,-.731]],.005);
  }
  function furniture() {
    // Tufted backrest with staggered dimples and folds.
    const p = group(parts,-4.91,0,1.1,.18);
    for(const side of [-1,1])for(const z of [-.3,.34]){
      const foot=p.localToWorld(V(side*.96,0,z));
      pool(foot.x,foot.z,.168,.139,.94);
    }
    pool(-4.91,1.1,1.53,.82,.95,.18); pool(-4.91,1.1,1.19,.67,.97,.18);
    soft(p,steel,0,.18,0,2.15,.25,.86,.058);
    soft(p,teal,0,.598,-.304,1.94,.72,.252,.102,-.17);
    const leather=new T.PlaneGeometry(1.885,.62,154,52);
    const attr=leather.attributes.position;
    for(let i=0;i<attr.count;i++) {
      const x=attr.getX(i), y=attr.getY(i);
      const a=cos(pi*(x/.198+y/.145)), b=cos(pi*(x/.198-y/.145));
      const k=(a+b)*.49;
      attr.setZ(i,.065-.082*Math.exp(-4*(1-k))+.012*k-.006*(a**14+b**14));
    }
    leather.computeVertexNormals();
    put(p,leather,sky,0,.646,-.184,-.17,0,0,.15);
    for(let i=-4;i<=4;i++) for(let j=-1;j<=1;j++) {
      if((i+j)%2===0)ball(p,steel,i*.198,.648+j*.143,-.192-j*.024,.022,.022,.017);
    }
    for(const k of [-1,1]) {
      soft(p,sky,k*.44,.37,.12,.869,.198,.693,.067);
      rod(p,ice,[k*.01,.425,.466],[k*.864,.425,.466],.003);
      soft(p,teal,k*.987,.445,0,.24,.61,.85,.065);
      cyl(p,sky,k*.994,.74,0,.138,.848,half,.138,32,.2);
      hoop(p,ice,k*.994,.74,.427,.124,.004,0);
      for(let i=0;i<14;i++)ball(p,ice,k*(.994+.105*sin(i*.31-1.7)),.74+.105*cos(i*.31-1.7),.428,.008);
      for(let i=0;i<8;i++)ball(p,ice,k*1.096,.64-.061*i,.424,.008);
      for(const z of [-.3,.34])cyl(p,navy,k*.96,.054,z,.049,.11,0,.035);
    }
    for(let i=-4;i<=4;i++)ball(p,sky,i*.19,.18,.432,.018,.018,.012);
    for(const k of [-1,1]) {
      const pillow=group(p,k*.595,.652,.037,k*.314,-.264,k*.136);
      const fabric=new T.SphereGeometry(1,44,28);
      const pos=fabric.attributes.position;
      const pow=(v,m)=>Math.sign(v)*Math.abs(v)**m;
      for(let i=0;i<pos.count;i++) {
        const x=pow(pos.getX(i),.48),y=pow(pos.getY(i),.48),z=pow(pos.getZ(i),.79);
        const b=1.-.21*(x*x+y*y)+.074*Math.sin(24*x+3*y)*Math.pow(Math.abs(y),4);
        pos.setXYZ(i,.243*x*(1.+y*y*.099),.242*y*(1.+x*x*.084),.129*z*b);
      }
      fabric.computeVertexNormals();
      put(pillow,fabric,k<0?ice:steel,0,0,0);
      const seam=[];
      for(let i=0;i<=68;i++){
        const a=2*pi*i/68,x=pow(cos(a),.48),y=pow(sin(a),.48);
        seam.push([.243*x*(1.+y*y*.099),.242*y*(1.+x*x*.084),0]);
      }
      wire(pillow,teal,seam,.004,.28,84);
    }
    // Right-side quilted lounge seat on crossed polished supports.
    const b=group(parts,3.58,0,1.11,-.39);
    const width=1.67;
    pool(3.58,1.11,1.2,.8,.76,-.39);
    for(const s of [-1,1]) {
      const v=s*.704;
      wire(b,ice,[[v,.015,.39],[v,.28,-.04],[v,.52,-.335],[v,.87,-.483]],.014,.93);
      wire(b,steel,[[v,.015,-.445],[v,.19,-.248],[v,.28,.041],[v,.354,.411]],.016,.94);
      for(const z of [.39,-.445]) {
        const pt=b.localToWorld(V(v,0,z)); pool(pt.x,pt.z,.12,.08,.84);
      }
    }
    for(const back of [false,true]) {
      const pad=back?group(b,0,.681,-.31,0,-.35):group(b,0,.354,.083,0,-half-.145);
      soft(pad,steel,0,0,-.035,width,.721,.112,.045);
      const w=width/7,h=.748/3;
      for(let j=0;j<3;j++) for(let i=0;i<7;i++) {
        const panel=soft(pad,(i+j)%2?0x2fc6ed:0x2fc0ea,(i-3)*w,(j-1)*h,.016,w+.009,h+.008,.15,.06);
        const pp=panel.geo.attributes.position;
        for(let m=0;m<pp.count;m++){
          const x=pp.getX(m)/w,y=pp.getY(m)/h;
          const sink=.035*(x*x+y*y)+.027*Math.exp(-20*(.5-x*x-y*y));
          pp.setZ(m,pp.getZ(m)-sink);
        }
        panel.geo.computeVertexNormals();
        if(i<6&&j<2)ball(pad,steel,(i-2.5)*w,(j-.5)*h,.046,.013,.013,.008);
      }
    }
    // Amp and four drivers.
    const cab=group(parts,-6.47,0,-.95,.36);
    pool(-6.47,-.95,.91,.53,.93,.36);
    soft(cab,steel,0,.676,0,1.15,1.23,.48,.05);
    box(cab,navy,0,.672,.246,1.056,1.13,.014);
    for(const x of [-.256,.256]) for (const y of [.414,.932]){
      cyl(cab,teal,x,y,.256,.238,.02,half,.238,36);
      hoop(cab,cobalt,x,y,.281,.196,.022,0);
      cyl(cab,steel,x,y,.273,.173,.014,half,.197,32);
      ball(cab,navy,x,y,.284,.069,.069,.037);
      for(const r of [.101,.116,.131,.146])hoop(cab,cobalt,x,y,.28,r,.002,0);
    }
    for(const k of [-1,1]) for(const z of [.16,-.16])cyl(cab,black,k*.483,.04,z,.043,.08);
    soft(cab,cobalt,0,1.422,0,1.05,.235,.417,.04);
    box(cab,teal,0,1.409,.209,.967,.13,.02);
    for(let i=0;i<10;i++)cyl(cab,ice,-.383+i*.079,1.404,.236,.024,.035,half,.024,12);
    // Stage piano and its folding frame.
    const keys=group(parts,-3.21,0,.11,-.32);
    pool(-3.21,.11,.785,.465,.48,-.32);
    for(const s of [-1,1]) {
      box(keys,cobalt,0,.399,s*.036,.039,1.00,.035,0,0,s*.681);
      for(const y of [.024,.776]) rod(keys,steel,[s*.314,y,-.216],[s*.314,y,.215],.019);
    }
    soft(keys,teal,0,.832,0,1.26,.102,.403,.025);
    box(keys,cobalt,0,.888,.066,1.157,.026,.251);
    for(let i=0;i<49;i++) {
      const x=(i-24)*.0235;
      box(keys,ice,x,.908,.08,.022,.021,.204);
      if(i%7!==2&&i%7!==6)box(keys,navy,x+.0118,.925,.044,.012,.016,.132);
    }
    for(let i=0;i<9;i++)cyl(keys,sky,-.5+i*.049,.899,-.119,.015,.035,0,.015,12);
    wire(keys,navy,[[-.503,.818,-.2],[-.42,.5,-.223],[-.43,.007,-.234],[-.875,.007,-.353],[-1.62,.007,-.71],[-2.05,.007,-.81],[-2.55,.007,-1.22]],.005);
    // Two lamps at different depths.
    const lamp=group(parts,-6.89,0,.71);
    pool(-6.89,.71,.35,.32,.84);
    pool(-6.672,-.412,.28,.229,.88);
    cyl(lamp,cobalt,0,.157,0,.072,.314,0,.122);
    put(lamp,new T.SphereGeometry(.236,36,18,0,pi*2,0,half),sky,0,.306,0);
    hoop(lamp,ice,0,.31,0,.235,.005);
    cyl(lamp,sky,.218,.503,-1.123,.013,1.006);
    cyl(lamp,steel,.218,.038,-1.123,.167,.072);
    cyl(lamp,ice,.218,1.114,-1.123,.138,.269,0,.205);
  }

  function guitar(parent,x,y,z,angle,solid) {
    const p=group(parent,x,y,z,angle,-.147,-.109), shape = new T.Shape();
    shape.moveTo(0,0);
    shape.bezierCurveTo(-.154,-.007,-.238,.109,-.141,.244);
    shape.bezierCurveTo(-.08,.33,-.166,.35,-.12,.42);
    shape.bezierCurveTo(-.095,.467,-.038,.475,0,.475);
    if(solid){
      shape.bezierCurveTo(.048,.41,.076,.371,.131,.434);
      shape.bezierCurveTo(.201,.452,.086,.339,.126,.266);
    } else {
      shape.bezierCurveTo(.117,.475,.161,.402,.119,.348);
      shape.bezierCurveTo(.082,.29,.119,.283,.141,.244);
    }
    shape.bezierCurveTo(.232,.111,.16,-.007,0,0);
    const d=solid ? .054 : .108;
    const geo=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:true,bevelSegments:3,bevelSize:.007,bevelThickness:.007,curveSegments:12});
    put(p,geo,solid?sky:teal,0,0,0,0,0,0,.34);
    const top=shape.getPoints(12).map(q=>[q.x,q.y,d+.004]);
    wire(p,ice,top,.0035,.46,87);
    box(p,cobalt,0,.677,d,.057,.609,.03);
    soft(p,steel,0,1.02,d,.077,.16,.024,.008,0,0,-.068);
    for(let i=0;i<18;i++) {
      const h=.941-(1-Math.pow(.944,i))*.829;
      rod(p,ice,[-.028,h,d+.016],[.028,h,d+.016],.0018);
      if([3,5,7,9,12,15].includes(i))ball(p,white,0,h+.014,d+.017,.004);
    }
    for(const k of [-1,1]) for(let i=0;i<3;i++) {
      const h=.985+i*.039;
      rod(p,ice,[k*.025,h,d],[k*.055,h,d],.005);
      ball(p,white,k*.054,h,d,.006,.012,.008);
    }
    box(p,navy,0,.133,d+.012,.131,.029,.022);
    if(solid){
      for(const h of [.229,.338])box(p,white,0,h,d+.011,.093,.036,.023);
      for(const x of [.091,.13])for(const h of [.10,.151])cyl(p,steel,x,h,d+.016,.012,.015,half,.012,12);
    } else {
      cyl(p,black,0,.279,d+.008,.052,.003,half,.052,32);
      hoop(p,white,0,.279,d+.01,.056,.002,0);
    }
    for(let i=0;i<6;i++)rod(p,ice,[(i-2.5)*.011,.13,d+.024],[(i-2.5)*.007,.963,d+.021],.00068);
  }
  function guitars() {
    const rack=group(parts,6.201,0,.133,-.41);
    pool(6.201,.133,1.12,.537,.83,-.41);
    for(const x of [-.663,.663]){
      for(const z of [-.317,.317])rod(rack,ice,[x,.016,z],[x,.975,0],.013);
      rod(rack,steel,[x,.068,-.317],[x,.068,.317],.013);
    }
    rod(rack,ice,[-.67,.975,0],[.67,.975,0],.014);
    for(const z of [-.079,.1])rod(rack,steel,[-.66,.112,z],[.66,.112,z],.013);
    for(const x of [-.304,.225]){
      for(const s of [-1,1]) {
        const u=x+s*.068-.01;
        rod(rack,navy,[u,.111,-.087],[u,.111,.109],.028,.19);
        rod(rack,navy,[u,.11,.119],[u,.174,.126],.016,.19);
        rod(rack,steel,[u+.11,.975,0],[u+.11,.975,-.155],.012,.22);
        ball(rack,navy,u+.11,.975,-.14,.019);
      }
      const foot=rack.localToWorld(V(x,.0,.05));
      pool(foot.x,foot.z,.304,.235,.82,-.47);
    }
    guitar(rack,-.304,.134,.025,-.29,false);
    guitar(rack,.225,.134,.014,-.21,false);
    const single=group(parts,4.823,0,-.923,-.28);
    pool(4.823,-.923,.453,.353,.88);
    guitar(single,0,.073,.03,-.18,true);
    for(const s of [-1,1]) {
      rod(single,navy,[s*.182,.009,.164],[0,.462,-.043],.012);
      rod(single,steel,[s*.117,.114,.112],[s*.117,.114,-.083],.013);
      rod(single,navy,[s*.117,.114,.112],[s*.117,.143,.112],.011);
    }
    rod(single,steel,[0,.009,-.268],[0,.577,-.039],.013);
    const fx=group(parts,2.488,0,.919,-.154);
    pool(2.488,.919,.39,.192,.86);
    box(fx,steel,0,.019,0,.381,.039,.19);
    for(let i=0;i<3;i++){
      soft(fx,i===1?sky:teal,(i-1)*.116,.064,0,.102,.049,.156,.009);
      cyl(fx,ice,(i-1)*.116,.094,.03,.018,.025,0,.018,14);
    }
  }
  const {aim,path} = StageKit;
  // Lens marks are [time, eye xyz, focus xyz, vertical angle, roll].
  const marks=[
    [
      [57.70,3.971,1.884,5.923,2.688,.639,.55,33.2,-.005],
      [59.22,2.886,1.894,5.837,1.514,.662,.53,33.1,0],
      [61.18,.041,1.88,5.795,-.951,.72,.53,33,.006],
      [63.64,-4.38,1.655,5.67,-4.765,.748,.526,33,0],
      [64.18,-4.375,1.61,5.69,-4.767,.751,.52,33,0],
      [65.46,-2.94,1.29,6.88,-3.22,.84,.4,36,-.009],
      [67.2,-.146,1.55,10.66,-.21,1.096,.34,40,-.003],
      [67.73,0,1.64,11.12,0,1.12,.325,40,0],
      [67.92,0,1.64,11.13,0,1.12,.325,40,0]
    ],[
      [69.08,4.964,.884,4.816,4.49,.576,.35,31.4,.012],
      [69.86,5.081,1.291,4.617,4.545,.594,.32,31.05,.004],
      [71.63,5.943,2.875,3.877,4.89,.481,.131,30.5,-.003],
      [72.27,5.98,3.028,3.855,4.916,.486,.13,30.5,0],
      [72.46,5.982,3.029,3.855,4.919,.486,.13,30.5,0]
    ],[
      [73.48,-4.684,.695,5.11,-5.142,.56,.67,31.2,-.018],
      [74.02,-4.286,.827,5.027,-5.091,.597,.63,31.2,-.011],
      [75.44,-3.067,1.831,4.75,-4.985,.693,.67,31.2,.01],
      [76.92,-2.708,2.625,4.41,-4.941,.72,.67,31.2,0],
      [77.32,-2.696,2.645,4.406,-4.94,.72,.67,31.2,0]
    ],[
      [78.42,6.371,1.707,4.773,4.79,.693,.23,31.34,.023],
      [79.65,5.559,1.24,4.953,4.881,.675,.28,31.2,.012],
      [81.69,4.207,.622,5.486,4.793,.688,.35,32.1,0],
      [82.39,4.192,.611,5.491,4.789,.688,.35,32.1,0],
    ],[
      [83.39,1.477,1.41,4.507,.51,.72,.85,31.2,.026],
      [83.96,1.01,1.446,4.49,.165,.726,.888,31.2,.016],
      [84.76,.637,1.273,4.789,.071,.742,.909,31.4,.003],
      [86.57,.11,.992,5.194,0,.76,.931,30.95,0],
      [86.8,.11,.992,5.194,0,.76,.931,30.95,0]
    ]
  ];

  const projects=marks.map(track=>{
    const projector=camera.clone();
    aim(projector,...track[track.length-1].slice(1));
    projector.updateMatrixWorld(true);
    return new T.Matrix4().multiplyMatrices(projector.projectionMatrix,projector.matrixWorldInverse);
  });
  const size=[
    new T.Vector2(.924,.274), new T.Vector2(.887,.321),
    new T.Vector2(.858,.290), new T.Vector2(.716,.350),
    new T.Vector2(.860,.296)
  ];
  // Five wedges share their side edges and a common centre. The big opening
  // room spans a wider chord of this same circle. All the paint is permanent.
  const spans=[9.68,5.12,5.92,5.12,5.12];
  const centres=[0,4.78,-4.95,4.78,0];
  const rows=[1,5,13,6,15];
  const radius=Math.hypot(15.4,spans[0]);
  const bays=spans.map((span,i)=>{
    const r=Math.sqrt(radius*radius-span*span);
    return {r,origin:centres[i],span,half:Math.atan2(span,r),angle:0};
  });
  for(let i=1;i<bays.length;i++){
    const a=bays[i-1], b=bays[i];
    b.angle=a.angle+a.half+b.half;
  }
  // Rail and focus travel on separate polar splines. They coast around the
  // corners without cutting the lens or swapping the stencils.
  const rail=[];
  const turns=[68.50,72.97,77.87,82.89];
  for(let i=0;i<bays.length;i++){
    const {r,origin,angle,half}=bays[i];
    for(const [t,x,y,z,X,Y,Z,fov,roll] of marks[i]){
      const u=x-origin,v=r-3.4-z,a=X-origin,b=r-3.4-Z;
      rail.push([t,Math.hypot(u,v),angle+Math.atan2(u,v),y,
        Math.hypot(a,b),angle+Math.atan2(a,b),Y,fov,roll]);
    }
    if(i<turns.length){
      const middle=angle+half;
      const pan=[
        [5.34,-.033,1.397,12.58,.03,.719,41.8,-.037],
        [9.16,.06,1.863,14.031,.005,.551,36.7,.049],
        [9.31,.193,2.074,13.872,-.015,.732,37.5,-.046],
        [9.04,.051,1.01,13.813,.026,.62,35.5,.035]
      ][i];
      rail.push([turns[i],pan[0],middle+pan[1],pan[2],pan[3],middle+pan[4],...pan.slice(5)]);
    }
  }
  function bake(root,material) {
    root.updateMatrixWorld(true);
    let nv=0,ni=0;
    root.traverse(o=>{
      if(!o.geo)return;
      nv+=o.geo.attributes.position.count;
      ni+=o.geo.index?.count ?? o.geo.attributes.position.count;
    });
    const geo=new T.BufferGeometry(), normalMatrix=new T.Matrix3(), v=V();
    const xyz=new Float32Array(nv*3), normals=new Float32Array(nv*3);
    const rgb=new Float32Array(nv*3), surface=new Float32Array(nv), indices=new Uint32Array(ni);
    let off=0,idx=0;
    root.traverse(o=>{
      if(!o.geo)return;
      const {position,normal}=o.geo.attributes;
      normalMatrix.getNormalMatrix(o.matrixWorld); darken.setHex(o.c);
      for(let i=0;i<position.count;i++){
        const k=(off+i)*3;
        v.fromBufferAttribute(position,i).applyMatrix4(o.matrixWorld).toArray(xyz,k);
        v.fromBufferAttribute(normal,i).applyNormalMatrix(normalMatrix).toArray(normals,k);
        darken.toArray(rgb,k);
        surface[off+i]=o.gloss;
      }
      const index=o.geo.index?.array;
      for(let i=0;i<(index?.length??position.count);++i)indices[idx++]=off+(index?index[i]:i);
      off+=position.count;
    });
    for(const [name,array,stride] of [['position',xyz,3],['normal',normals,3],['color',rgb,3],['shine',surface,1]])
      geo.setAttribute(name,new T.BufferAttribute(array,stride));
    geo.setIndex(new T.BufferAttribute(indices,1));
    const mesh=new T.Mesh(geo,material);
    mesh.receiveShadow=true;
    scene.add(mesh); root.clear();
    return mesh;
  }
  // One overhead light and a fixed shadow pass for the entire crescent.
  const key=new T.DirectionalLight(0xe3fcff,2.2);
  key.position.set(11,29,6); key.target.position.set(8,0,0);
  key.castShadow=true;
  Object.assign(key.shadow.camera,{near:.1,far:53,left:-20,right:20,top:18,bottom:-18});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(3072,3072);
  key.shadow.normalBias=.008; key.shadow.bias=-.00014;
  key.shadow.autoUpdate=false; key.shadow.needsUpdate=true;
  const rim=new T.DirectionalLight(0x51dfff,1.25);
  rim.position.set(-4,2,-3);
  const fill=new T.HemisphereLight(0xc9e8ff,0x3d87fd,1.078);
  scene.add(key,key.target,rim,fill);

  const feet=new T.CanvasTexture(shadow); feet.flipY=false;
  const vars={
    uGrain:{value:StageKit.grain}, uTime:{value:0},
    uMap:{value:StageKit.sheet}, uMask:{value:feet}, uHit:{value:0}
  };
  function paintBay(i) {
    const material=new T.MeshPhongMaterial({vertexColors:true,shininess:47,specular:0xb4e6ff});
    material.onBeforeCompile=program=>{
    Object.assign(program.uniforms,vars,{
      uProject:{value:projects[i]}, uSize:{value:size[i]}, uRow:{value:rows[i]},
      uBay:{value:new T.Vector3(centres[i],spans[i],bays[i].r)}
    });
    program.vertexShader='attribute float shine; varying float vShine; varying vec3 vReal, vStage;\n'+program.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n vShine=shine; vReal=position; vStage=(modelMatrix*vec4(position,1.)).xyz;');
    program.fragmentShader=`
      varying float vShine;
      varying vec3 vReal, vStage;
      uniform sampler2D uMap, uMask, uGrain;
      uniform mat4 uProject;
      uniform vec2 uSize; uniform vec3 uBay;
      uniform float uRow, uHit, uTime;
    `+program.fragmentShader.replace('#include <specularmap_fragment>',
        '#include <specularmap_fragment>\n specularStrength *= max(0.006,vShine*.83);'
      ).replace('#include <opaque_fragment>',`
      vec3 p=vReal;
      float h=max(p.y,0.);
      float fromBack=max(0.,p.z+3.4);
      float toWall=uBay.y-abs(p.x-uBay.x);
      float seam=smoothstep(.0,1.24,toWall-uBay.y*fromBack/uBay.z);
      float t=uTime*.49;
      float band=cos(p.x*1.26+sin(t+p.z*.4)*.38);
      float bright=max(.0,cos(p.z*1.04+.84*sin(.4*p.x+t)));
      vec3 worldN=abs(inverseTransformDirection(normal,viewMatrix));
      vec2 plane=worldN.y>.65?p.xz:(worldN.x>.65?p.zy:p.xy);
      vec2 pulp=texture2D(uGrain,plane*.34).xy-.5;
      float fabric=pulp.x*.093+pulp.y*.051;
      float local=0.;
      float ao=1.;
      if(vShine<-.5){
        float edge=max(min(h,fromBack),max(h,fromBack)*.03);
        float lit=1.-smoothstep(2.4,6.,h);
        ao=(.71+.29*smoothstep(.0,.28,edge))*lit;
        if(vShine<-1.5) {
          ao=mix(.26,1.,texture2D(uMask,(p.xz+vec2(10.,4.))/vec2(20.,10.)).r);
          float liveMask=1.-smoothstep(2.26,2.87,abs(p.x-uBay.x));
          if(uBay.y<8.)ao=mix(1.,ao,liveMask);
          ao*=.46+.54*smoothstep(.0,.93,min(fromBack,toWall));
          vec2 underChair=p.xz-vec2(3.56,1.2);
          ao*=.77+.23*smoothstep(0.,1.63,dot(underChair,underChair));
          ao*=.59+.41*smoothstep(.0,1.2,abs(p.x-3.3)+abs(p.z-.97));
          ao*=.87+.13*band;
          outgoingLight*=vec3(.55,.98,.93)*(.94+.24*bright);
          outgoingLight+=vec3(.004,.075,.12)*bright*(.5+.5*cos(p.x*.84-t));
        }else{
          ao*=.58+.42*smoothstep(.0,.87,h);
          float spill=.2+.8*smoothstep(0.,1.65,h);
          float warm=.5+.5*cos(.69*p.x+.84*t);
          outgoingLight*=vec3(.9,1.3,1.4);
          outgoingLight+=vec3(.00,.175,.213)*spill*(.52+warm*.56);
          outgoingLight+=vec3(.00,.14,.19)*(1.-smoothstep(.0,2.2,h))*(.55+.25*band+.2*warm);
          outgoingLight*=.67+.33*smoothstep(0.,1.5,toWall);
        }
        outgoingLight*=.82+.18*cos(p.x*1.58+p.z*.48);
        outgoingLight*=1.+.28*fabric;
      }else{
        ao=.29+.71*smoothstep(.0,.26,h);
        outgoingLight*=.85+.1*band+fabric*.81;
        outgoingLight+=vec3(.00,.076,.11)*bright*max(.0,p.y)*max(.0,worldN.z-.3);
        local=1.;
        float fres=1.-abs(dot(normal,normalize(vViewPosition)));
        outgoingLight+=vec3(.035,.28,.34)*pow(max(fres,.0),3.)*(.55+vShine);
      }
      outgoingLight*=ao*(.83+.17*smoothstep(0.,2.3,toWall));
      outgoingLight*=1.+.062*uHit;
      if(vShine<-1.5){
        // Blend illumination in world coordinates across the floor joints.
        float pool=.5+.5*cos(dot(vStage.xz,vec2(.787,.63))+t*.54);
        float edgeLight=1.-.59*smoothstep(16.54,18.24,length(vStage.xz));
        vec3 sharedFloor=vec3(.003,.284,.584)*(.88+.32*pool)*edgeLight;
        outgoingLight=mix(sharedFloor,outgoingLight,seam);
      }
      vec4 projection=uProject*vec4(p,1.);
      vec2 q=projection.xy/max(projection.w,.003)*.5/uSize;
      vec2 st=vec2(.5+q.x*.9375,(uRow+.5-q.y*.84375)/16.);
      float paint=texture2D(uMap,st).r;
      if(max(abs(q.x)*.9375,abs(q.y)*.84375)>.497)paint=0.;
      float brightness=dot(outgoingLight,vec3(.24,.55,.21));
      vec3 white=vec3(1.,.919,.963)*(.485+.612*sqrt(max(.0,brightness)));
      float contours=1.-abs(dot(normal,normalize(vViewPosition)));
      white*=1.+fabric*.23-(.045+.21*contours*contours)*local;
      white+=vec3(.034,.006,.008)*sin(p.z*.37+h*.24);
      outgoingLight=mix(outgoingLight,white*(1.+uHit*.043),paint*(.972-.063*local));
      #include <opaque_fragment>`);
    };
    return material;
  }
  // Reuse the real instrument geometry in matching bays. Their transforms and
  // projector coordinates stay fixed even when two sets share the same frame.
  drums(); furniture(); guitars();
  const bins=[new T.Group(),new T.Group(),new T.Group()];
  for(const o of [...parts.children])bins[o.position.x<-2?0:o.position.x>2?2:1].add(o);
  const stock=bins.map(bin=>{
    const mesh=bake(bin,null);
    scene.remove(mesh);
    return mesh.geometry;
  });
  const kits=[[0,1,2],[2],[0],[2],[1]];
  for(let i=0;i<bays.length;i++){
    const {origin,angle,span,r}=bays[i];
    const bay=group(scene,0,0,0,-angle);
    const layout=group(bay,-origin,0,3.4-r);
    const paint=paintBay(i);
    for(const k of kits[i]){
      const props=new T.Mesh(stock[k],paint);
      props.castShadow=props.receiveShadow=true;
      layout.add(props);
    }
    function face(points,color,ceiling=false) {
      const geom=new T.BufferGeometry();
      geom.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));
      geom.setIndex(ceiling?[2,1,0]:[0,1,2]);
      geom.computeVertexNormals();
      put(parts,geom,color,0,0,0,0,0,0,ceiling?-1:-2);
    }
    for(const y of [0,4.6]){
      const left=[origin-span,y,-3.4],right=[origin+span,y,-3.4],apex=[origin,y,r-3.4];
      const ink=y===0?0x19ace0:0x0768a7;
      face([left,apex,right],ink,y>0);
      if(i===0)face([left,[left[0],y,r-3.4],apex],ink,y>0);
      if(i===4)face([apex,[right[0],y,r-3.4],right],ink,y>0);
    }
    box(parts,0x058ed1,origin,2.3,-3.472,2*span+.02,4.61,.144,0,0,0,-1);
    for(const s of [-1,1]){
      // A pair of shallow acoustic ribs marks each bend in the back wall.
      for(let j=0;j<3;j++){
        const x=origin+s*(span-.038-j*.096);
        box(parts,j===0?0x0471aa:0x0b92c7,x,2.3,-3.37,.048,4.6,.067,0,0,0,-1);
      }
      if(i===0){
        const ridge=[3.16*s,4.59,-3.399],eave=[span*s,2.05,-3.399];
        const tip=[3.16*s,4.59,r*(1.-3.16/span)-3.4];
        face(s>0?[ridge,tip,eave]:[ridge,eave,tip],0x19baed,true);
      }
    }
    if(i===0)box(parts,0x0567b0,-span,2.3,3.7,.16,4.6,14.2,0,0,0,-1);
    if(i===4)box(parts,0x0567b0,span,2.3,3.7,.16,4.6,14.2,0,0,0,-1);
    layout.add(bake(parts,paint));
  }
  scene.background=new T.Color(cobalt);
  function update(t,beat,hit,reduced) {
    const [r,a,y,R,A,Y,fov,roll]=path(rail,t);
    aim(camera,r*sin(a),y,-r*cos(a),R*sin(A),Y,-R*cos(A),fov,roll);
    vars.uTime.value=t;
    vars.uHit.value=reduced?0:hit;
  }
  return {scene,camera,update};
};
