// 坐标以 1920 × 1080 为工作平面，左上为原点。
const GLSL = (() => {
  const global = `
    precision highp float;
    uniform vec4 cue;    // clock, pulse, accent, cover
    uniform vec4 act;    // particles, light, beams, cyan
    uniform vec4 sound;  // bass, treble, paper, finale
    uniform vec2 res;
    uniform sampler2D field;
    #define T cue.x
    #define PULSE cue.y
    #define HIT cue.z
    #define AIR act.x
    #define LIGHT act.y
    #define RAYS act.z
    #define BLUE act.w
    #define COVER cue.w
    #define ENDING sound.w
    float sq(float x){return x*x;}
    float bell(vec2 p){return exp(-dot(p,p));}
    float sat(float x){return clamp(x,0.,1.);}
    vec2 clip(vec2 point){return (point/vec2(960.,540.)-1.)*vec2(1.,-1.);}
    vec3 tex(vec2 p){return texture(field,p).rgb;}
  `;
  const quad = `
    out vec2 uv;
    void main(){
      uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
      gl_Position=vec4(uv*vec2(2.,-2.)+vec2(-1.,1.),0,1);
    }
  `;
  const sky = `
    in vec2 uv;
    out vec4 pixel;
    float shaft(vec2 a,float angle,float width) {
      float scale=1.+a.x*.95;
      float z=(a.y-angle*a.x)/(scale*width);
      return exp(-z*z-abs(a.x)*1.9);
    }
    void main() {
      vec2 p=uv-.5;
      vec2 drift=vec2(-.0035,.0025)*T;
      vec2 q=uv*vec2(.86,.58)+drift;
      vec3 f=tex(q);
      vec3 m=tex(q*.84+f.rr*.045+drift.yx);
      float fog=tex(q*.46+m.rr*.046-drift*.59).r;
      float stars=pow(sat(f.r*.63+fog*.67-.09),3.);
      float wave=.225+.077*sin(5.*p.x+T*.19)+.04*sin(p.x*9.-T*.22);
      float y=p.y-wave+(m.r-.5)*.22;
      float river=exp(-y*y*19.);
      float far=exp(-sq(p.y+.27)*10.);
      vec3 c=vec3(.004,.009,.029);
      c+=vec3(.018,.072,.221)*stars*(.5+LIGHT);
      c+=vec3(.031,.148,.46)*river*(.16+stars*1.45)*(.36+.9*AIR);
      c+=vec3(.16,.35,.54)*exp(-y*y*128.)*stars*stars*.74*AIR;
      c+=vec3(.052,.06,.27)*far*stars*(.22+.61*LIGHT);
      // Suspended veils of light
      float cone=p.x/(1.22+p.y);
      float haze=tex(vec2(cone*.96+sin(T*.071)*.19,.22+.025*p.y+.007*T)).r;
      float curtain=tex(vec2(cone*2.4+T*.011,p.y*.03)).r;
      c+=vec3(.023,.126,.45)*max(0.,haze*.92+curtain*.65-.54)*exp(-uv.y*3.)*(LIGHT+COVER);
      c+=vec3(.05,.17,.4)*bell((p-vec2(.01,-.048))*vec2(3.1,3.5))*COVER*(.27+m.r*.74);
      c+=vec3(.036,.17,.54)*bell((p-vec2(-.29,.015))*vec2(5.,2.8))*LIGHT*.24;
      c*=mix(.69,.87,COVER);
      // Soft crossing beams, the instrumental break onwards.
      if(RAYS>.001){
        float b=0.;
        for(int i=0;i<4;i++){
          float a=float(i);
          float angle=.28+.34*sin(T*.514+a*.22)+a*.157;
          b+=shaft(vec2(uv.x+.035,uv.y-.07-.024*a),angle,.006+a*.0015);
          b+=shaft(vec2(1.035-uv.x,uv.y-.115-.016*a),.41+.35*cos(T*.413-a*.24)+a*.1,.008+a*.002);
        }
        c+=vec3(.14,.42,.81)*RAYS*(.56+PULSE)*b*(.42+.62*f.r);
        c+=vec3(.052,.207,.42)*RAYS*(.24+.7*PULSE)*sq(2.*abs(p.x))*f.r;
      }
      c+=vec3(.075,.137,.32)*HIT*AIR*(.24+river*.52);
      c*=1.-.51*smoothstep(.34,.72,length(p));
      pixel=vec4(c,1.);
    }
  `;
  // 闭合六面体。每一面两个三角形，共用八个顶点，局部 z 由正面指向背面。
  const stoneV=`
    uniform vec4 rect;
    uniform vec2 turn;
    uniform vec3 axis;
    out vec2 uv;
    out float along;
    flat out highp int face;
    const int corners[36]=int[36](
      0,2,1, 1,2,3,   4,5,6, 5,7,6,   // 前、后
      0,4,2, 2,4,6,   1,3,5, 3,7,5,   // 左、右
      0,1,4, 4,1,5,   2,6,3, 3,6,7    // 顶、底
    );
    void main(){
      // 前六个顶点只在石头外画一圈光晕，不参与石面的着色。
      int i=gl_VertexID-6;
      face=i<0 ? -1 : i/6;
      int n=corners[i<0 ? gl_VertexID : i];
      vec3 local=vec3(n & 1,(n>>1) & 1,(n>>2) & 1);
      uv=local.xy;
      if(face<0)uv=(uv-.5)*1.69+.5;
      along=local.z;
      vec2 q=(uv-.5)*rect.zw;
      float a=turn.x;
      vec3 offset=axis*local.z;
      q=mat2(cos(a),sin(a),-sin(a),cos(a))*q+offset.xy;
      // 正面沿用原构图的投影，背面按深度收缩。
      float w=1.+turn.y*(uv.x-.5)/.845+offset.z/2640.;
      gl_Position=vec4(clip(rect.xy+q/w)*w,w-1.,w);
    }
  `;
  const stoneF=`
    in vec2 uv;
    in float along;
    flat in highp int face;
    uniform vec3 axis;
    uniform sampler2D ink;
    uniform vec4 timing; // dark, light, type, alpha
    uniform float korean;
    uniform vec4 pen;    // point x,y, glow, stone id
    uniform vec4 rect;
    out vec4 pixel;
    float rim(float value,float width,float soft){
      return 1.-smoothstep(width,width+soft,abs(value));
    }
    // 矿物纹理固定在每个切面上。不同面的明暗由舞台顶光、侧光和正面溢光决定。
    vec4 cutFace(float seed,float small,float edgeLit,float t){
      bool wall=face==2||face==3;
      bool cap=face>=4;
      vec3 n=wall?vec3(face==2?-1.:1.,0.,0.):
             cap?vec3(0.,face==4?-1.:1.,0.):vec3(0.,0.,1.);
      float thickness=length(axis);
      vec2 size=wall?vec2(thickness,rect.w):cap?vec2(rect.z,thickness):rect.zw;
      vec2 st=wall?vec2(along,uv.y):cap?vec2(uv.x,along):uv;
      vec2 p=st*size/rect.z;
      vec2 coord=vec2(seed*.745,-seed*.86)+uv*vec2(.49,.68);
      coord+=n.xy*along*.49*thickness/rect.z;
      vec3 rock=tex(coord);
      vec2 warp=rock.rg-.5;
      vec3 grain=tex(p*vec2(2.3,1.8)+.03*warp+seed);
      vec3 beds=tex(vec2(p.y*2.7,p.x*.93)+.023*warp+seed*.34);
      vec3 coarse=tex(p*vec2(.72,.8)+warp*.046+seed);
      float cut=texture(field,coord*vec2(.9,1.5)+vec2(.003*rock.r,.0)).a;
      float fleck=tex(p*2.92+seed).b;
      float mineral=.40*rock.r+.22*coarse.g+.22*beds.g+.16*grain.r;
      float seam=smoothstep(.14,.31,abs(beds.g-.5)+.17*abs(grain.r-.5));
      float chip=pow(sat(2.1*(grain.r-.38)),3.)*smoothstep(.25,.82,fleck);
      float relief=(mineral-.5)*1.55+.18*(fleck-.5)+.19*chip-.12*seam+.3*cut;
      vec3 lamp=normalize(vec3(-.54,-.93,-.4));
      float key=max(0.,dot(n,lamp));
      float band=exp(-sq((uv.y+.32*uv.x+.09*warp.x-.64-.61*sin(t*1.02))/.31));
      float ambient=.45+.35*LIGHT+.16*PULSE+.32*band+.22*HIT;
      // 断面上的层理沿切割方向延伸，近边缘留一段高光。
      vec2 fissureUV=vec2(p.y*1.78,p.x*.7)+warp*.046+seed;
      float stratum=tex(fissureUV).g+.22*(coarse.g-.5);
      float fault=exp(-sq((stratum-.48)*31.))*smoothstep(.2,.71,grain.r);
      float vein=exp(-sq((stratum-.53)*33.))*smoothstep(.25,.85,beds.r);
      float tone=(.43+.29*key+1.18*relief+.21*vein-.11*fault)*ambient;
      tone*=1.-.24*along;
      tone+=.20*edgeLit*exp(-along*5.);
      tone+=cap?.10:0.;
      vec3 albedo=mix(vec3(.005,.011,.048),vec3(.05,.16,.46),smoothstep(.08,.60,tone));
      albedo=mix(albedo,vec3(.29,.56,.95),smoothstep(.54,1.08,tone));
      albedo+=vec3(.09,.17,.27)*(cut+.73*chip)*ambient;
      // 窄亮棱、沉暗的切槽及后棱，在转角相接。
      // 以屏幕像素计算棱线宽度，避免透视压缩后出现断线。
      vec2 edges=min(st,1.-st)/max(vec2(.00001),fwidth(st));
      float unit=max(.69,rect.z*res.x/(320.*1920.));
      float d=min(edges.x,edges.y)/unit;
      float rimLight=1.-smoothstep(.46,2.6,d);
      float groove=rim(d-3.25,.67,1.15);
      float bevel=rim(d-4.85,.17,1.15);
      albedo*=1.-.36*groove;
      albedo+=vec3(.19,.40,.68)*(rimLight+.24*bevel)*(.47+.36*edgeLit)*(.56+grain.r);
      albedo+=vec3(.023,.072,.145)*edgeLit*exp(-d*.31);
      float distant=small*step(rect.z,rect.w);
      return vec4(albedo*(1.-.37*distant),1.-.14*distant)*timing.w;
    }
    void main(){
      float id=pen.w;
      float small=step(3.5,id);
      bool landscape=rect.z>rect.w;
      float seed=id*2.723;
      vec2 p=uv-.5;
      vec2 edgeSize=(.5-abs(p))*rect.zw;
      float ed=min(edgeSize.x,edgeSize.y);
      float outside=length(min(edgeSize,vec2(0.)))/rect.z;
      float mask=smoothstep(-.88,.78,ed);
      float neon=smoothstep(-.08,.84,timing.y);
      vec2 penDist=(uv-pen.xy)*vec2(1.,1.36);
      float spark=pen.z;
      float tip=spark*bell(penDist*5.);
      float t=T*(.52+id*.019)+seed;
      float seq=sin(t+1.53*uv.x+.5*cos(T*.5)+uv.y*2.);
      float alive=LIGHT+.23*PULSE;
      vec3 c=vec3(0.);
      float edgeLit=(.57+.36*seq+.32*alive+.35*tip);
      if(face>0){
        pixel=cutFace(seed,small,edgeLit,t);
        return;
      }
      if(face<0 && ed>=0.)discard;
      // Outside halo stays additive over the star field
      c+=vec3(.035,.19,.55)*edgeLit*exp(-outside*12.)*(1.-mask)*.48;
      if(ed > -2.){
        vec2 coord=uv*vec2(.49,.68)+vec2(seed*.745,-seed*.86);
        vec3 base=tex(coord);
        vec2 warp=(vec2(base.r,base.g)-.5);
        vec2 grainUv=coord+warp*.023;
        vec3 chalk=tex(grainUv*1.9);
        vec3 rain=tex(vec2(coord.x*2.13,coord.y*.64)+.009*warp+vec2(0.,-.036*T));
        float frosted=tex(uv*vec2(1.6,.24)+.012*warp+seed).r;
        float stain=.49*base.r+.26*chalk.r+.25*frosted;
        float vein=.48*rain.g+.52*base.g;
        float detail=stain-.5+(vein-.5)*.62;
        float cut=texture(field,coord*vec2(.9,1.5)+vec2(.003*base.r,.0)).a;
        float flake=tex(coord*vec2(3.1,1.25)+vec2(0.,.007*T)).b;
        float chip=smoothstep(.46,.64,abs(rain.g-.5)+abs(chalk.r-.5)*.63);
        float silver=pow(sat(1.-abs(vein+.25*base.r-.55)*6.),4.)*sat(flake*1.3);
        float frost=smoothstep(.42,.72,base.r+.18*rain.r);
        detail+=.12*(silver-.16)+.23*chip;
        // Blue-white light travels across the stone face.
        float travel=uv.y*1.11+.31*uv.x+detail*.43;
        float caustic=sin(travel*4.3+t*1.46+sin(t*.78)*.63);
        float sweep=exp(-sq((travel-.7-.61*sin(t*1.02))/.315));
        float spot=bell((p-vec2(.36*cos(t*1.17),.52*sin(t*.93))+.25*detail)*vec2(2.2,2.62));
        float slow=.55+.45*sin(t-uv.y*1.65);
        float gleam=exp(-sq(12.*(uv.y+.54*uv.x+.15*detail-.72-.85*sin(T*.83+seed))));
        float lum=.144+.246*slow+detail*1.08+caustic*.048+alive*(.13+.39*sweep+.39*spot);
        lum+=HIT*(.04+.18*spot)+.15*gleam*frost;
        lum+=.25*cut+.104*(base.b-.5);
        lum+=.124*sound.z+.187*smoothstep(0.,.49,timing.x)*(1.-neon);
        lum*=1.-.12*small;
        lum*=1.-.44*neon;
        if(landscape)lum=mix(.74,.23,neon)+detail*.66+.07*slow+.14*cut;
        float chorus=smoothstep(211.,216.,T)*(1.-smoothstep(267.,273.,T));
        float wave=pow(sat(.5+.5*cos(2.02*T-1.45*id-uv.y*1.3)),7.);
        float flare=(.3*HIT+.67*wave)*chorus;
        lum+=neon*flare*.24;
        lum+=tip*.4;
        vec3 stone=mix(vec3(.002,.011,.057),vec3(.066,.19,.58),sat(lum*1.73));
        stone=mix(stone,vec3(.32,.59,.98),smoothstep(.41,1.,lum));
        stone=mix(stone,vec3(.85,.937,1.),smoothstep(.78,1.25,lum));
        stone+=vec3(.19,.115,.24)*(.5+.5*cos(seed+T*.2+uv.y*4.))*sat(lum);
        stone+=vec3(.11,.22,.33)*(cut+frost*silver*.41)*sat(lum)*1.48;
        stone+=vec3(.012,.045,.128)*neon*(.45+sin(t+uv.x)*.36);
        // Double silver edge and a dark recessed line inside the bevel
        float r=rect.z/330.;
        float d=ed/r;
        float border=1.-.53*rim(d-5.,2.,1.7)-.29*rim(d-12.,.68,1.);
        float line=rim(d-1.65,1.4,1.18)+.64*rim(d-8.9,.63,.96)+.29*rim(d-15.,.3,.73);
        float spine=abs(uv.x-(mod(id,2.)==0.?.112:.877))*rect.z;
        border-=.25*rim(spine,.96*r,1.25);
        line+=.24*rim(spine-3.*r,.44*r,.82);
        stone*=border;
        stone+=vec3(.49,.72,.92)*line*edgeLit*(.43+.66*chalk.r);
        stone+=vec3(.12,.28,.51)*exp(-abs(d)*.074)*edgeLit;
        stone*=1.-.12*small;
        float letterFade=timing.z;
        if(small<.5)letterFade*=1.-.82*neon*(1.-smoothstep(215.,229.,T));
        // Pressure map + calligraphic timing. A tight penumbra catches on the raised ink.
        vec2 offset=vec2(chalk.g-.5,base.r-.5)*.005;
        vec2 pt=clamp(uv+offset,.002,.998);
        vec3 strokes=texture(ink,pt).rgb;
        if(landscape){
          float fractures=strokes.g*(.27+.63*frost)*smoothstep(.22,.58,uv.x+uv.y*.37);
          stone+=vec3(.42,.8,1.)*(fractures+.22*bell((uv-vec2(.81,.62))*3.3)*stain);
        }
        float age=strokes.g/max(.001,strokes.r);
        float written=small>.5?1.:smoothstep(age-.011,age+.011,timing.x);
        float lit=small>.5?1.:smoothstep(age-.018,age+.026,timing.y);
        float a=sat(strokes.r*1.25)*written;
        vec2 labels=texture(ink,clamp(uv+offset*.22,.002,.998)).ba;
        float hangul=labels.y*korean;
        float text=sat(labels.x*letterFade+hangul);
        float inner=texture(ink,pt+vec2(.0024,.004)).r;
        stone+=vec3(.43,.63,.91)*max(0.,inner-strokes.r)*written;
        vec3 china=vec3(.007,.017,.067)+vec3(.043,.053,.122)*sq(base.r);
        vec3 jade=vec3(.074,.798,1.02)+vec3(.38,.29,.22)*sat(detail*1.7+.23+PULSE*.37+tip);
        jade+=vec3(.84,.35,.13)*flare;
        stone=mix(stone, mix(china,jade,lit),a);
        vec3 typeColor=mix(china,vec3(.59,.936,1.),neon);
        if(landscape)typeColor=mix(china,vec3(.18,.92,1.),neon);
        stone=mix(stone,typeColor,text*.96);
        // Reduce the backing for distant loose type in the final choruses.
        if(small>.5&&!landscape)stone*=mix(.24+.27*sq(cos(seed+T*.41)),1.,max(a,text));
        c+=stone*mask;
      }
      c+=tip*vec3(.09,.56,.9);
      c+=vec3(.93,1.,1.)*spark*(bell(penDist*20.)+.29*bell(penDist*vec2(3.4,176.)));
      float a=mask*(landscape?.9:mix(.94,.48,small));
      pixel=vec4(c*timing.w,a*timing.w);
    }
  `;
  const starV=`
    layout(location=0) in vec4 randA;
    layout(location=1) in vec4 randB;
    uniform float layer;
    uniform vec4 rect;
    uniform vec4 trace;
    out vec4 light;
    out vec3 shape;
    void main(){
      if(layer>1.5){
        float age=(trace.z-randA.z)*trace.w;
        float life=.38+randB.w*.94;
        if(age<0.||age>=life){gl_Position=vec4(2.,2.,0.,1.);gl_PointSize=1.;return;}
        float angle=randA.w*6.283;
        float a=trace.x;
        vec2 q=(randA.xy-.5)*rect.zw;
        q=mat2(cos(a),sin(a),-sin(a),cos(a))*q/(1.+trace.y*(randA.x-.5)/.845);
        vec2 v=vec2(cos(angle),sin(angle))*(16.+randB.x*106.);
        q+=age*v+vec2(0.,age*age*(32.+randB.y*74.));
        float tail=(1.-age/life);
        light=vec4(mix(vec3(.26,.73,1.),vec3(.9,1.,1.),randB.y),1.47*tail*tail);
        shape=vec3(0.,0.,angle);
        gl_PointSize=max(1.,(5.+24.*pow(randB.z,5.))*res.x/1920.*tail);
        gl_Position=vec4(clip(rect.xy+q),0.,1.);
        return;
      }
      float g=randB.w, near=g*g;
      float depth=.17+near*.98;
      float t=T+83.;
      float phi=randA.y*6.283;
      float angle=phi+t*(.1+.18*randB.x);
      float z=cos(angle)*.13+depth;
      float scale=1./(1.21-.36*z);
      float x=randA.x*2.72-1.36;
      float y=randA.y-.5;
      // A wide, slowly rising current, finer stardust crossing above it
      float orbit=sin(.9*x+T*.32+randB.z*3.);
      float speed=.011+.02*randB.y;
      float phase=randA.y-t*speed*(.38+depth*.7);
      float edge=fract(phase);
      float scatter=1.;
      if(layer<.5){
        y=(edge-.5)*1.31+.055*orbit;
        x+=depth*(.119*sin(angle)+.081*sin(5.*y+.2*T));
        scatter=smoothstep(0.,.1,edge)*smoothstep(0.,.14,1.-edge);
      }else{
        float center=.234+.062*sin(x*3.3+.19*T)+.04*sin(5.1*x-.22*T);
        float slip=sin(angle*1.6)*.019;
        y=center+(randA.y+randB.x+randB.y-1.5)*(.217+depth*.135)+slip+.05*orbit;
        x+=.153*depth*cos(angle*.6+y);
        y-=.13*BLUE*depth;
      }
      vec2 point=vec2(x,y)*scale;
      float flash=sin(phi*67.+t*(1.1+randA.w*2.61))*.5+.5;
      float glint=pow(flash,11.);
      float blink=.22+flash*.64+.43*glint;
      float r=(.64+2.9*pow(randA.z,5.))*(.55+1.2*near);
      float bokeh=smoothstep(.938,1.,g)*smoothstep(.59,1.,randA.z);
      float bright=step(.966,randB.z)*step(.71,randA.z);
      float amount=smoothstep(randB.y*.76-.18,randB.y*.76+.24,AIR);
      amount=mix(amount,.4+.6*amount,step(.85,randA.x));
      if(layer<.5)r*=.82;
      else r*=.74+.63*depth;
      float lumen=blink*scatter*(.41+.55*randB.x+HIT*.36+.24*PULSE)*amount;
      r*=1.+.42*glint+.26*PULSE;
      float radius=r*6.+bokeh*72.+bright*(34.+36.*glint);
      float k=randA.w;
      vec3 color=mix(vec3(.135,.42,1.),vec3(.88,.95,1.),smoothstep(.07,.89,k));
      if(randB.x<.18) color=mix(vec3(.23,.14,.93),vec3(.89,.65,.94),k);
      if(randB.x<.079) color=mix(vec3(.92,.19,.36),vec3(1.,.88,.63),k);
      color=mix(color,vec3(.12,.56,1.),bright*.84);
      light=vec4(color,lumen);
      float sf=clamp(radius*res.x/1920.,1.5,178.);
      shape=vec3(bokeh,bright,angle+randB.z*7.);
      gl_Position=vec4(point*vec2(1.125,-2.),0.,1.);
      gl_PointSize=sf;
    }
  `;
  const starF=`
    in vec4 light;
    in vec3 shape;
    out vec4 pixel;
    void main(){
      vec2 q=gl_PointCoord*2.-1.;
      float d=dot(q,q);
      if(d>1.) discard;
      float soft=shape.x;
      float shine=shape.y;
      float c=cos(shape.z),s=sin(shape.z);
      vec2 p=mat2(c,s,-s,c)*q;
      float a=abs(p.x)*.79+abs(p.y)*1.22;
      float fleck=1.-smoothstep(.17,.36,a);
      float halo=exp(-d*6.)*.34+exp(-d*2.)*.048;
      float bloom=.18*exp(-d*3.1)+.17*exp(-d*11.)+.044*exp(-sq((sqrt(d)-.54)*18.));
      float core=exp(-d*235.)+exp(-d*67.)*.79;
      float rays=bell(q*vec2(2.6,76.))+.4*bell(q*vec2(76.,3.9));
      vec3 rgb=light.rgb*mix(fleck+halo,bloom,soft);
      rgb=mix(rgb,light.rgb*(halo*1.7+rays*.52)+vec3(.69,.88,1.)*core,shine);
      pixel=vec4(rgb*light.w,0.);
    }
  `;
  const titleF=`
    in vec2 uv;
    uniform sampler2D ink;
    out vec4 pixel;
    void main(){
      vec2 p=(uv-vec2(.50,.434))*vec2(2.915,3.28)+.5;
      if(any(lessThan(p,vec2(0.)))||any(greaterThan(p,vec2(1.))))discard;
      vec3 dry=tex(p*vec2(1.28,.7));
      vec3 fibre=tex(p*vec2(2.1,1.65));
      vec2 s=p+(vec2(fibre.r,fibre.g)-.5)*.006;
      vec3 glyph=texture(ink,s).rgb;
      float edge=texture(ink,s+vec2(.001,.003)).r;
      float a=glyph.r;
      float dust=sat((1.-dry.b)*fibre.g*1.1);
      vec3 snow=mix(vec3(.5,.79,.96),vec3(1.05,1.06,1.07),sat(.88+dry.r*.61-p.y*.63-dust*.46));
      vec3 c=snow*(a*1.11)*(.9+.09*fibre.b);
      c+=vec3(.42,.77,1.)*max(0.,edge-a);
      c+=vec3(.97,.35,.23)*glyph.b;
      pixel=vec4(c*COVER,0.);
    }
  `;
  const finish=`
    in vec2 uv;
    uniform sampler2D scene;
    uniform float fade;
    out vec4 pixel;
    vec3 blur(vec2 p,float l){
      vec2 d=.61*exp2(l)/res;
      return .25*(textureLod(scene,p+d,l).rgb+textureLod(scene,p-d,l).rgb+
        textureLod(scene,p+vec2(d.x,-d.y),l).rgb+textureLod(scene,p+vec2(-d.x,d.y),l).rgb);
    }
    void main(){
      vec2 p=vec2(uv.x,1.-uv.y);
      vec2 v=p-.5;
      vec2 disp=v*(.0012+.0022*dot(v,v));
      vec3 c=texture(scene,p).rgb;
      c.rb=mix(c.rb,vec2(texture(scene,p-disp).r,texture(scene,p+disp).b),.56);
      float level=clamp(log2(res.x/720.),0.,2.2);
      vec3 b=blur(p,level+.9);
      vec3 w=blur(p,level+2.6);
      vec3 h=blur(p,level+4.7);
      vec3 glow=(b*.32+w*.44+h*.39);
      c+=glow*vec3(.5,.89,1.25)*(.21+.21*PULSE+.12*COVER)*(1.-.39*c);
      c+=(b.r*vec3(.17,.26,.32)+w.g*vec3(.056,.123,.157))*(1.-c);
      c*=1.-.36*smoothstep(.175,.51,dot(v,v));
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy+fract(T*7.1)*33.,vec2(.06711056,.00583715))));
      c=(c-.009)*1.04+(grain-.5)*.021;
      pixel=vec4(c*fade,1.);
    }
  `;
  return {global,quad,sky,stoneV,stoneF,starV,starF,titleF,finish};
})();
