// Both palms share one indexed mesh. The stem, each rib and its leaflets have
// progressively more freedom to bend away from their attachment point.
window.makePalms = function makePalms() {
  'use strict';
  const T=THREE, {sin,cos,PI}=Math;
  const object=new T.Group();
  const positions=[], colors=[], bend=[], faces=[];
  let seed=10434;
  const rand=()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
  const mix=(a,b,t)=>a.map((x,i)=>x*(1-t)+b[i]*t);

  function vertex(x,y,z,c,light,weight,tip=0){
    positions.push(x,y,z);
    colors.push(c[0]*light,c[1]*light,c[2]*light);
    bend.push(weight,tip);
    return positions.length/3-1;
  }
  function quad(a,b,c,d){faces.push(a,b,c,a,c,d);}
  function trunk(side,y,x){
    let previous;
    const rings=36, facets=12;
    for(let n=0;n<rings;n++){
      const scuff=.87+.22*rand();
      for(let j=0;j<3;j++){
        const start=positions.length/3;
        const f=(n+[0,.82,.96][j])/rings;
        const r=(.047-.024*Math.pow(f,.48)+.01*Math.pow(f,12))*[.96,1,1.09][j];
        for(let k=0;k<facets;k++){
          const a=PI*2*k/facets;
          const light=.14+.58*Math.max(0,.66*sin(a)-.97*cos(a)*side)+.28*Math.pow(Math.abs(cos(a)),6);
          const patina=mix([.42,.23,.18],[1.26,1.02,.56],light);
          const collar=mix(patina,[.57,.55,.13],Math.pow(f,14));
          vertex(side*.91*(1-f)+x*f+side*.026*sin(PI*f)+r*cos(a),
            (y+1)*f-1+.008*sin(3*a+n*.88),.061+r*sin(a),collar,
            scuff*[.50,.70,.86][j]*(.82+rand()*.29),f*f);
        }
        if(previous!==undefined){
          for(let k=0;k<facets;k++){
            const i=(k+1)%facets;
            quad(previous+k,previous+i,start+i,start+k);
          }
        }
        previous=start;
      }
    }
  }

  function frond(x,y,angle,tier){
    const dx=cos(angle), dz=sin(angle);
    const span=[.37,.52,.44,.23][tier]*(.85+rand()*.29);
    const lift=[.26,.48,.56,.46][tier]+rand()*.08;
    const arc=[.52,.57,.54,.29][tier]+rand()*.08;
    const shade=(.72+.36*rand())*(.89+.11*dx*Math.sign(-x));
    const low=[[.12,.33,.13],[.19,.42,.11],[.27,.51,.10],[.41,.57,.11]][tier];
    const high=[[.66,.82,.17],[.91,.97,.23],[1.16,1.18,.39],[1.43,1.28,.54]][tier];
    const reach=t=>span*t*(1.24-.24*t);
    const rise=t=>t*(lift-arc*t);
    const segments=15;
    for(let i=0;i<=segments;i++){
      const f=i/segments, r=reach(f);
      const height=y+rise(f), w=.009-.007*f;
      const p=vertex(x+r*dx,height+w,.064+r*dz,high,shade,1,f);
      vertex(x+r*dx,height-w,.064+r*dz,low,shade,1,f);
      if(i)quad(p-2,p-1,p+1,p);
    }

    // Folded, drooping pinnae. Individual tips pick up more of the breeze.
    const count=18;
    for(const side of [-1,1]){
      for(let i=0;i<count;i++){
        const f=.07+(i+.23*side+.18*rand())*.9/count;
        const size=(.27+.79*sin(PI*Math.pow(f,.72)))*(.76+.46*rand());
        const length=.14*size, width=.015*size;
        const drop=(.087+.072*rand()+.063*f)*size;
        const tint=shade*(.69+.34*rand());
        const tipLight=.48+.44*rand();
        const p=positions.length/3;
        for(let j=0;j<3;j++){
          const u=[0,.44,.76][j], r=reach(f)+length*(.65+f*.51)*u;
          const h=y+rise(f)+size*.014*sin(u*PI)-drop*u*(.50+.50*u);
          const w=width*(1-.55*u);
          const c=mix(low,high,.13+.51*sin(PI*f)+.21*u);
          for(const flank of [-1,1]){
            const ahead=r+flank*w;
            const outward=side*length*u*(1.27-.27*u);
            vertex(x+dx*ahead-dz*outward,h+flank*w*(.31-f+side*.65),.064+dz*ahead+dx*outward,
              c,tint*(flank<0?.79:1.22),1,f+u*.75);
          }
        }
        const r=reach(f)+length*(.65+f*.51);
        vertex(x+dx*r-dz*side*length,y+rise(f)-drop,.064+dz*r+dx*side*length,high,tint*tipLight,1,f+1);
        quad(p,p+1,p+3,p+2);
        quad(p+2,p+3,p+5,p+4);
        faces.push(p+4,p+5,p+6);
      }
    }
  }

  for(const side of [-1,1]){
    const x=side*(.85+.037*rand()), y=side<0?1.145:1.115;
    trunk(side,y,x);
    [4,5,4,3].forEach((n,tier)=>{
      const start=rand()*PI*2;
      for(let k=0;k<n;k++)frond(x,y,start+(k+rand()*.26)*2*PI/n,tier);
    });
  }

  const geometry=new T.BufferGeometry();
  geometry.setIndex(faces);
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('tint',new T.Float32BufferAttribute(colors,3));
  geometry.setAttribute('flex',new T.Float32BufferAttribute(bend,2));
  const uniforms={time:{value:0},gain:{value:1}};
  const material=new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,
    vertexShader:`
      attribute vec3 tint;
      attribute vec2 flex;
      uniform float time,gain;
      varying vec3 light;
      void main() {
        vec3 p=position;
        float breeze=sin(time*1.74-p.x)+.47*sin(time*2.7+p.z*4.);
        float ripple=sin(time*4.5-p.x*8.-p.z*6.);
        p.x+=breeze*(flex.x*.015+flex.y*.025);
        p.z+=ripple*.012*flex.y;
        p.y+=flex.y*(.016*ripple+.009*breeze);
        light=tint*gain*(1.+.086*ripple*flex.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 light;
      void main() {gl_FragColor=vec4(light,1.);}`
  });
  object.add(new T.Mesh(geometry,material));
  function update(t,gain=1){
    uniforms.time.value=t;
    uniforms.gain.value=gain;
  }
  return {object,update};
};
