// Colours are authored in display space so the offscreen and screen passes match.
(() => {
  const screen = `
    varying vec2 st;
    void main(){ st=uv; gl_Position=vec4(position.xy,0.,1.); }
  `;
  const common = `
    uniform sampler2D turbulence;
    uniform float time, fire, heat, lava, cold, flash, beat, high, bass, hit, cover, life, fade, shake;
    float sat(float v){ return clamp(v,0.,1.); }
    float n(vec2 p) {
      vec2 k=floor(p), b=fract(p);
      return texture2D(turbulence,(k+b*b*(3.-2.*b)+.5)/256.).r;
    }
    float fb(vec2 p){
      mat2 m=mat2(1.62,1.22,-1.22,1.62);
      float f=.50*n(p); p=m*p;
      f+=.27*n(p); p=m*p;
      f+=.135*n(p); p=m*p;
      f+=.065*n(p); p=m*p;
      return f+.03*n(p);
    }
    vec3 flame(float e) {
      return vec3(smoothstep(.03,.48,e)*1.1,
                  smoothstep(.24,.85,e)*1.05,
                  smoothstep(.62,1.05,e));
    }
  `;
  const sky = common+`
    varying vec2 st;
    uniform sampler2D clouds;
    uniform float intro, pitch, azimuth;
    void main(){
      vec2 v=st-.5;
      vec2 p=v*vec2(.76,.78)+vec2(.502,.33);
      p+=vec2(.08*sin(.18*time)+azimuth*.28, pitch*.33+.01*cos(time*.13));
      vec2 f=p*5.+vec2(time*.043,time*.027);
      p += .021*(vec2(fb(f),fb(f+3.))-.5);
      float layer=texture2D(clouds,p).r;
      float w=texture2D(clouds,p*1.53+vec2(.14-time*.008,.07)).r;
      float light=pow(sat(layer*(.70+.36*w)+.08*w),1.9);
      float crack=smoothstep(.5,1.,layer)*w;
      float mixCold=smoothstep(.03,.97,st.x+(.46-layer)*.6)*cold;
      vec3 storm=vec3(.01,.025,.051)+light*vec3(.012,.48,.86)+crack*vec3(.06,.51,.59);
      storm += vec3(.28,.63,.83)*smoothstep(.62,1.,light);
      vec3 red=vec3(.055,.013,.012)+light*vec3(.94,.20,.035)+vec3(.41,.19,.07)*crack;
      red+=smoothstep(.72,1.,light)*vec3(.32,.43,.31);
      vec3 col=mix(storm,red,heat*(1.-mixCold));
      col*=.91+.14*bass+.055*beat;
      col+=flash*(.12+layer*.85)*vec3(1.,.86,.69);
      float rim=smoothstep(.14,.5,st.y+.32*pitch);
      col*=.32+.68*rim;
      if(intro>.5) {
        float g=fb(vec2(st.x*4.-time*.125,st.y*2.+time*.065));
        vec3 haze=mix(vec3(.07,.032,.06),vec3(.97,.52,.51),sat(1.8*g+.48*w-.59));
        col=mix(haze,vec3(.63,.64,.9)*(.83+.32*g),smoothstep(.09,.84,st.y+(g-.5)*.64));
        col=(col+.035*layer)*.87;
      }
      gl_FragColor=vec4(col,1.);
    }
  `;
  const terrainVertex = `
    attribute float shade;
    varying vec3 P, N;
    varying vec2 tex;
    varying float tint;
    void main(){
      vec4 p=modelMatrix*vec4(position,1.);
      P=p.xyz; N=normal; tex=uv; tint=shade;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`;
  const fog = `
    varying vec3 P,N; varying vec2 tex; varying float tint;
    vec3 aerial(vec3 col,float d){
      float strength=1.-exp(-.000023*d*d);
      vec3 haze=mix(vec3(.028,.085,.149),vec3(.164,.043,.023),heat);
      haze*=.81+.22*sin(P.x*.031-.27*time)+.49*flash;
      return mix(col,haze,strength*.86);
    }
  `;
  const rock = common+fog+`
    // Sample a lattice in world space, including vertical cliffs and overhangs.
    float field(vec3 v){
      vec3 cell=floor(v), f=fract(v);
      f=f*f*(3.-2.*f);
      vec2 uv=cell.xy+vec2(19.,43.)*cell.z+f.xy+.5;
      vec2 pair=texture2D(turbulence,uv/256.).rg;
      return mix(pair.x,pair.y,f.z);
    }
    float veins(vec3 v){
      return field(v)*.51+field(v*2.07)*.27+field(v*4.23)*.14+field(v*8.7)*.08;
    }
    void main(){
      float d=length(cameraPosition-P);
      vec3 nor=normalize(N);
      vec3 st=P*vec3(.93,1.52,.91);
      float a=veins(st*.18);
      float b=veins(st*.87+.93*a);
      float c=field(P*2.34);
      float ridge=sat(.35+.52*dot(nor,normalize(vec3(-.68,.35,-.7)))+.5*(a-.5));
      float face=sat(ridge*(.45+1.05*b)+.4*(b-.5));
      vec3 shade=mix(vec3(.056,.118,.202),vec3(.205,.09,.057),heat);
      vec3 col=shade*(.117+1.26*face*face)*(.71+c*.57);
      col+=flash*vec3(.66,.32,.15)*(.11+.74*face);
      if(lava>.0){
        vec3 q=P*vec3(.066,.225,.066)+vec3(0.,time*.018,0.);
        float crust=veins(q+vec3(b,a,c)*vec3(.37,1.16,.25));
        float hot=1.-smoothstep(.008,.092,abs(crust-.49)+.105*(.56-b)+.05*(.56-c));
        hot*=smoothstep(.23,.67,a+.18*(b-.5));
        vec3 magma=vec3(1.,.145,.016)*hot*hot+vec3(.34,.014,.004)*hot;
        magma+=vec3(.56,.079,.01)*pow(b,3.);
        magma*=.87+.13*sin(P.x*.43+time*1.61)+.1*bass;
        magma*=1.-smoothstep(110.,292.,d);
        col+=magma*lava;
      }
      col=aerial(col,d);
      gl_FragColor=vec4(col,1.);
    }
  `;
  const stone=common+fog+`
    uniform sampler2D bricks;
    uniform vec4 lamps[14];
    void main(){
      vec3 dir=cameraPosition-P;
      float d=length(dir);
      vec3 nor=normalize(N);
      if(dot(dir,nor)<0.)nor=-nor;
      float up=smoothstep(.56,1.,nor.y);
      float color=texture2D(bricks,tex).g;
      float large=fb(tex*2.5+P.y*.16);
      float weather=n(tex*32.7);
      float albedo=pow(color*1.9,1.52)*(.6+large*.75+weather*.22);
      float facing=sat(dot(nor,normalize(vec3(.29,.71,-.61))));
      float s=P.z+10.;
      float portal=abs(mod(P.z+72.,144.)-72.);
      float pass=1.-smoothstep(9.86,12.,portal);
      float slit=smoothstep(.12,.46,cos((s-.42)*1.39));
      float occlusion=1.-pass*(1.-smoothstep(5.7,7.05,P.y))*(.795-.57*slit);
      float corner=1.-.42*smoothstep(1.55,2.62,abs(P.x));
      float moon= (.235+facing*.44+up*.24)*(.53+.84*large);
      float shadow=smoothstep(-.2,.24,sin((P.z+.68*P.x)*3.345));
      float shimmer=smoothstep(.31,.69,large+.12*(weather-.5));
      float sheen=pow(1.-max(dot(nor,dir/d),0.),3.)*up*shimmer;
      moon+=.68*sheen;
      moon*=1.-.22*up*shadow;
      vec3 night=mix(vec3(.37,.57,.81),vec3(.46,.317,.23),heat);
      night+=flash*vec3(.68,.48,.28);
      vec3 col=night*moon*albedo*tint;
      col*=occlusion*mix(1.,corner,pass);
      if(fire>.0){
        vec3 light=vec3(0.);
        for(int i=0;i<14;i++){
          if(lamps[i].w==0.)break;
          vec3 v=lamps[i].xyz-P;
          float f=lamps[i].w;
          v.y+=f*.5;
          float l=dot(v,v)+.01;
          float brightness=max(0.,(f*f/(l+.19*f*f))-.018);
          brightness*=.42+.94*max(0.,dot(normalize(v),nor));
          brightness*=.81+.16*cos(time*13.+float(i))+.1*sin(time*32.+float(i*7));
          light+=vec3(1.,.294,.042)*brightness;
        }
        col+=min(light*albedo*(1.+sheen*.39),vec3(1.,.9,.54))*fire;
      }
      gl_FragColor=vec4(aerial(col,d),1.);
    }
  `;
  const post = common+`
    uniform sampler2D picture,glow;
    varying vec2 st;
    uniform float thrust,smoke,crash;
    void main(){
      vec2 v=st-.5;
      float dist=length(v*vec2(1.65,1.));
      float blast=exp(-life*3.8);
      float impulse=shake*blast;
      vec2 uv=st-v*(impulse*.115+.035*crash);
      float zoom=.052*thrust+impulse*.14+.041*crash;
      vec3 col=texture2D(picture,uv).rgb;
      if(zoom>.001){
        for(int i=1;i<8;i++)col+=texture2D(picture,uv-v*(float(i)*zoom*.125)).rgb;
        col*=.125;
      }
      col+=texture2D(glow,uv).rgb*.55;
      if(smoke>.001) {
        vec2 p=vec2(v.x*3.1,st.y*1.9-time*.44);
        float a=fb(p*1.57+fb(p*3.4))+.14*n(p*8.);
        float w=smoke*(1.45-abs(v.x))+.43*(a-.51);
        vec3 f=vec3(.86,.82,.84)*pow(a,2.)*(.83+.4*st.y);
        col=mix(col,f,smoothstep(.11,.86,w));
      }
      if(life<2.65){
        float t=life;
        vec2 p=v*vec2(1.66,1.)/(.11+.84*(1.-exp(-4.4*t)));
        vec2 q=p*3.-vec2(0.,1.11*t);
        float a=fb(q+vec2(fb(q*2.64+time),fb(5.2*q-t*.6)));
        float b=fb(q*4.7+4.*a+t);
        float h=1.045-length(p)+1.43*(a-.5)+.8*(b-.5)-t*.49;
        float mask=smoothstep(-.22,.1,h)*(1.-smoothstep(1.41,2.65,t));
        vec3 explosion=flame(.075+h*1.65+.52*(b-.5));
        explosion=mix(explosion,vec3(.107,.026,.018)*b,smoothstep(.77,1.9,t));
        col=mix(col,explosion,mask*(.23+.77*shake));
        col+=vec3(1.,.49,.14)*impulse*.74;
        col*=1.-.24*smoothstep(.03,.26,t)*(1.-smoothstep(.72,1.93,t));
      }
      col+=vec3(1.,.81,.77)*crash*exp(-dist*2.5)*1.56;
      col*=1.-smoothstep(.21,1.08,dist)*(.52+cover*.21);
      col=pow(max(col,vec3(0.)),vec3(1.025));
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy+floor(time*23.),vec2(.06711056,.00583715))))-.5;
      col+=grain*.017;
      gl_FragColor=vec4(col*fade,1.);
    }`;
  const blur = `
    varying vec2 st;
    uniform sampler2D inputMap;
    uniform vec2 axis;
    uniform float threshold;
    void main(){
      vec3 col=texture2D(inputMap,st).rgb*.227;
      for(int i=1;i<=4;i++){
        vec2 offset=axis*float(i);
        col+=(texture2D(inputMap,st+offset).rgb+texture2D(inputMap,st-offset).rgb)*(.227*exp(-.158*float(i*i)));
      }
      gl_FragColor=vec4(col*smoothstep(threshold,threshold+.37,max(col.r,col.b)),1.);
    }
  `;
  Tang.shaders={screen,common,sky,post,stone,rock,terrainVertex,blur};
})();
