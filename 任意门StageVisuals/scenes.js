// All moves are functions of the MP3 clock. A seek never depends on a previous frame.
window.makeShow = function(scene, textures) {
  'use strict';
  const {sin,cos,PI,max,min,abs}=Math, TAU=2*PI;
  const smooth=(a,b,t)=>{const x=min(1,max(0,(t-a)/(b-a)));return x*x*(3-2*x)};
  const mix=(a,b,f)=>a+(b-a)*f;
  const range=(n,f)=>Array.from({length:n},(_,i)=>f(i));
  const box=makeBuildings(scene,textures);
  const walls=range(9,i=>box.module(i,(i+4)%9));
  const rooms=range(10,i=>box.module(i===9?27:i+9,[8,2,5,0,7,8,4,3,6,5][i]));
  const small=range(18,i=>box.module(i,(i+3)%9,{simple:true}));
  const views=range(9,i=>box.module(i+18,(i+5)%9));
  const shop=range(12,i=>box.module([0,4,7,9,5,11,6,8,7,13,0,4][i],(i+4)%9,{neon:true,seed:i}));
  const signs=range(18,i=>box.module(0,0,{sign:i,seed:i+13}));
  const leaves=range(3,i=>box.module(46+i,0,{leaf:true}));
  const palms=range(2,()=>makePalms());
  for(const palm of palms)scene.add(palm.object);
  const people=range(5,i=>makeKid(i));
  people.forEach(k=>scene.add(k.object));
  let seed=19970329;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const street=range(84,i=>{
    const side=i%2===0?-1:1;
    const row=(i>>1)%3;
    return {side,i,x:side*(5.5+rnd()*4.2),y:3.76*(row-1)+rnd()*1.14-.28,
      d:(Math.floor(i/6)+rnd()*.51)*6.7+side*.62, w:2.85+rnd()*1.12,
      h:2.42+rnd()*.91, a:rnd()*.48-.24,model:shop[~~(rnd()*12)],
      v:signs[9+~~(rnd()*9)],horiz:signs[~~(rnd()*9)],style:rnd() };
  });
  const cloud=range(84,i=>{
    const a=(i*.61803399%1)*TAU;
    return {x:cos(a),y:sin(a),r:rnd(),s:.55+rnd()*.8,k:rnd()*TAU,
      spin:(rnd()-.5)*.138, model:small[~~(rnd()*18)]};
  });

  // Street facades emerge from the sun. Rows travel along real perspective lanes.
  function neon(t,amount) {
    const age=t-57, distance=age*4.62;
    const disperse=smooth(79.8,88.9,t), enter=1-smooth(55.8,59.6,t);
    for(const p of street){
      const z=8.1-((p.d-distance+282)%93.8);
      const x=p.x+p.side*(enter*11+disperse*23+.88*sin(p.d*.61));
      const y=p.y+enter*4.1*(p.i%3-1);
      const f=amount*(1-smooth(5,8.1,z));
      if(z>7.9||f<.005)continue;
      const angle=p.a-p.side*.23;
      const b=f*(.96+.04*sin(t*1.1+p.i*2));
      p.model(x,y,z,p.w,p.h,2.35,angle,b);
      if(p.style<.71) p.v(x-p.w*.51*p.side,y-.02,z+1.12,.57,p.h*1.11,.8,angle,b);
      if(p.style>.61)p.horiz(x,y-p.h*.45,z+1.51,p.w*.8,p.w*.26,1.4,angle,b*.94);
    }
    // Lyric-specific shop signs swing through the foreground.
    const markers=[[60.85,2,1],[64.03,7,-1],[66.35,1,1],[70.48,0,-1],[73.05,0,1],[76.35,6,-1],[79.8,8,1],[82.45,3,-1]];
    for(const [cue,index,side] of markers){
      const dt=t-cue, f=smooth(-3,-1,dt)*(1-smooth(1.4,2.7,dt))*amount;
      if(!f)continue;
      const z=dt*3.9-1.6;
      signs[index](side*(4.7+.52*dt),1.2*cos(index*3.1)-dt*.48+.5,z,
          3.48,1.16,2.8,-side*(.17+.23*cos(dt)),f*1.12);
    }
  }

  const stops=[[87.3,0],[98.63,1],[104.34,2],[110.15,8],[116.18,3],[121.68,4],
    [124.4,5],[127.37,8],[133.36,6],[139.81,0],[145.36,2],[149.72,7],[156.7,6],[162.65,8]];
  function suburb(t,amount){
    const arrive=1-smooth(85.3,92.15,t), leave=smooth(161.3,167.1,t);
    const drop=(arrive*1.05+leave)*9.7;
    // Three motorised levels turn at different speeds. The middle level indexes
    // into position a little before the vocal that names the next stop.
    let a=0;
    for(let i=1;i<stops.length;i++)a+=smooth(stops[i][0]-1.22,stops[i][0]+.44,t);
    const rootY=-drop;
    const light=amount*(1-.38*smooth(134.7,137.9,t)*(1-smooth(138.3,139.81,t)));
    for(let tier=0;tier<3;tier++){
      for(let i=0;i<16;i++){
        const theta=TAU*i/16+(tier===0?.23:tier===1?-.14:.079)*t;
        const x=sin(theta)*(tier===0?6.45:5.22);
        const z=cos(theta)*(tier===0?5.48:4.44)-(tier===0?5.95:8.2);
        const y=rootY+[-2.15,.23,2.52][tier];
        let f=light*(.63+.32*cos(theta));
        if(tier===2){
          f*=.68;
          if(i%3===0)continue;
        }
        const mod=walls[(i+3*tier)%9];
        mod(x,y,z,tier===0?2.44:2,2.16,1.97,theta,f);
      }
    }
    for(let i=0;i<stops.length;i++){
      const angle=(i-a)*.712;
      if(abs(angle)>2.37) continue;
      const x=sin(angle)*5.15, z=cos(angle)*4.9-4.85;
      const amt=light*(1-smooth(1.34,2.37,abs(angle)));
      const focus=1-smooth(0,.72,abs(angle));
      const h=3.51, y=rootY+1.04;
      views[stops[i][1]](x,y,z,3.38,h,2.19,angle,amt*(.58+.51*focus));
      if(stops[i][1]===2){
        const palm=palms[i===2?0:1];
        const obj=palm.object;obj.visible=true;
        obj.rotation.y=angle;
        obj.position.set(x+1.2*sin(angle),y,z+1.2*cos(angle));
        obj.scale.set(1.7,h*.5,1.65);
        palm.update(t,amt*(.68+.26*focus));
      }
    }
    // The side apartments hold their marks while the centre revolves.
    for(let i=0;i<16;i++) {
      const sign=i%2===0?-1:1, k=i>>1, phase=i*1.374;
      const x=sign*(7.31+1.62*(k%3)+sin(phase)*.66+arrive*9+leave*12);
      const y=(k%4-1.35)*2.25+.38*sin(phase)+sign*.39;
      const z=k>=4?-5.-cos(k)*1.8:1.19*cos(k);
      const wh=1.49+.36*cos(i*.77);
      small[(3*i+1)%9](x,y,z,wh,wh*.96,wh,-sign*.24+.55*sin(i),light*(.73+.19*sin(phase)));
    }
  }

  function memories(t,s,amount){
    const coda=smooth(218.6,222.3,t), quiet=smooth(232,239,t);
    const appear=1-smooth(162.4,174.45,t);
    const glow=amount*1.025;
    // Smaller set pieces hang many metres behind the five front rooms.
    for(let i=0;i<cloud.length;i++) {
      const p=cloud[i], m=(1-quiet)*(1-coda*.8)*smooth(163+i%5,171.1+i%6,t);
      if(m<.01) continue;
      const cycle=(p.r+t*.032)%1;
      const radius=4.8+cycle*10.9;
      const z=-27+cycle*24;
      const k=p.spin*t, x=(p.x*cos(k)-p.y*sin(k))*radius*1.38;
      const y=(p.x*sin(k)+p.y*cos(k))*radius*.84+1.1+7*appear;
      const fade=m*smooth(0,.24,cycle)*(1-smooth(.78,1,cycle));
      const f=Math.sqrt(fade)*glow*(.42+.47*cycle);
      const scale=p.s*1.42*min(1,fade*2.2);
      p.model(x,y,z,scale,scale,scale,.63*sin(.51*t+p.k),f,.12*cos(i+t*.29));
    }
    const fall=smooth(236.18,247,t), vanish=smooth(246.4,251.63,t);
    const approach=smooth(249,257.35,t);
    const pull=smooth(257.67,260.34,t);
    // Fold the outboard rooms behind the inner pair to free each side for type.
    const wings=smooth(218.55,221.25,t)*(1-smooth(235.37,239.95,t));
    // Two pairs of rooms turn, change places and settle into a street.
    const seats=[];
    for(let j=0;j<4;j++){
      const sign=j<2?-1:1, inner=j===1||j===2;
      const base=inner?3.74:6.95;
      const open=smooth(166+j*.87,174.5+j*.16,t);
      const x=sign*(base+(1-open)*(2+j*.5)+vanish*8+fall*.63-wings*(inner?.16:3.19));
      const y=mix((inner?-.16:1.55)+.21*sign,
        inner?-.24:.04,coda)+5*(1-open)+fall*(inner?-1.32:.76);
      const z=mix(inner?-.6:-1.68,inner?.18:-1.3,coda)-wings*(inner?1.58:3.22);
      const yaw=-sign*(.4+.48*(1-open)+coda*.22);
      const turn=smooth(186+j*1.55,189.45+j*1.55,t)+smooth(208+j*1.62,211.42+j*1.62,t)+smooth(221+j*1.33,224.56+j*1.33,t);
      const idx=[[3,5,8,6],[0,6,0,4],[1,8,7,7],[4,3,5,1]][j][Math.round(turn)];
      const wh=(inner?2.72:2.34)+.31*coda-.36*wings;
      const f=glow*open*(1-vanish)*(.93-.1*fall);
      const spin=TAU*turn;
      rooms[idx](x,y,z,wh,wh,wh*.85,yaw+sign*spin,f);
      seats.push([x,y,z,wh,yaw]);
    }

    // After the last chorus the facade closes, then hinges open on the last line.
    const mid=smooth(162.93,170.65,t);
    const cx=0, yaw=0;
    const cy=.41+5.36*(1-mid)-.32*approach+.32*pull;
    const cz=.27+.41*coda+approach*3.33-pull*3.33;
    const w=3.46+.32*coda+.96*approach-.96*pull;
    const openDoor=1-smooth(244.7,247.57,t)+smooth(252.73,255.97,t);
    const light=glow*mid;
    rooms[9](cx,cy,cz,w,w,w*.82,yaw,light*(1+.28*(approach-pull)));
    if (openDoor<1){
      const theta=-2.12*openDoor;
      const f=light*(1-smooth(.982,1,openDoor));
      const spread=smooth(.47,1,openDoor);
      const leaf=.191*(1-smooth(.72,1,openDoor));
      const dx=w*(leaf*cos(theta)-.191-.309*spread), dz=w*(.445-leaf*sin(theta));
      leaves[0](cx+dx*cos(yaw)+dz*sin(yaw),cy,cz-dx*sin(yaw)+dz*cos(yaw),w*leaf*2,w*.992,w*.72*(1-spread),yaw+theta,f);
      // The side walls slide away after the central leaf opens.
      for(const sign of [-1,1]) {
        const dx=sign*w*(.3455+.1545*spread), dz=w*.445;
        leaves[sign<0?1:2](cx+dx*cos(yaw)+dz*sin(yaw),cy,cz-dx*sin(yaw)+dz*cos(yaw),
                            w*.309*(1-spread),w*.992,w*.72,yaw,f);
      }
    }

    // Match the miniature figures to the ledges. Leave the centre and the lyrics clear.
    for(let i=0;i<people.length;i++){
      const {object,update}=people[i];
      const f=smooth(200.18+(i%3)*.78,202.54+(i%3)*.78,t)*(1-smooth(245.9+i*.26,248.35+i*.19,t));
      if(f<.001) continue;
      object.visible=true;
      let px,py,pz,h;
      if(i===1||i===3){
        const [x,y,z,w,yaw]=seats[i===1?1:2];
        const front=w*.46;
        const edge=i===1?-1:1;
        px=x+front*sin(yaw)+edge*.71;py=y+w*.535;pz=z+front*cos(yaw)+.14+edge*.71*(-sin(yaw));h=2.06;
        // Lift the seated figures slightly when the facade turns under them.
        const j=i===1?1:2;
        py+=.14*(1-cos(TAU*(smooth(208+j*1.62,211.42+j*1.62,t)+smooth(221+j*1.33,224.56+j*1.33,t))));
      }else{
        px=(i===0?-5.52:i===4?5.52:-1.88)+Math.sign(i-2)*(fall*.37+wings*1.08);
        py=(i===2?-2.52:-2.59)-.072*fall;
        pz=i===2?3.54:2.22;h=i===2?1.93:2.16;
      }
      object.position.set(px,py-(1-f)*.62,pz);
      object.scale.setScalar(h*(.79+.21*f));
      object.children[0].material.opacity=f;
      update(t,s.beat);
    }
  }

  function poster(t) {
    // The open central space is reserved for the title artwork.
    for(const d of [-1,1]){
      for(let i=0;i<3;i++){
        const a=t*.25+d*1.16+i;
        const x=d*[6.46,8.13,6.15][i], y=[.48,3.44,3.63][i]+sin(a)*.105;
        const w=[2.35,1.31,.71][i];
        const mod=(i===0?rooms[d===-1?0:9]:walls[d===1?i*2:i*3]);
        mod(x,y,-.61+cos(a)*.18,w,w,.9*w,-d*.37+.14*sin(a),i===0?.96:.63);
      }
    }
  }

  return s=>{
    box.begin(s.time);
    for(const k of people) k.object.visible=false;
    for(const p of palms)p.object.visible=false;
    if(s.poster)poster(s.time);
    else {
      const t=s.time;
      if(t>55.8&&t<89) neon(t,smooth(55.8,58.75,t)*(1-smooth(82,88.9,t)));
      if(t>85.3&&t<167.1)suburb(t,smooth(85.3,91.65,t)*(1-smooth(161.4,167.1,t)));
      if(t>162.4)memories(t,s,smooth(162.4,168.96,t));
    }
    box.end();
  };
};
