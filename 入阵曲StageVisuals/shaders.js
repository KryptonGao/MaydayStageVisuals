// Work in units of picture height. A unit disk in this space stays round in fullscreen.
window.stageGL = (() => {
  const vertex = `#version 300 es
  out vec2 uv;
  void main(){
    uv = vec2((gl_VertexID<<1)&2, gl_VertexID&2);
    gl_Position = vec4(uv*2.-1.,0.,1.);
  }`;
  const head = `#version 300 es
  precision highp float;
  precision highp int;
  in vec2 uv;
  out vec4 color;
  const float TAU = 6.283185307;
  float sat(float f){return clamp(f,0.,1.);}
  float sq(float f){return f*f;}
  float bell(float f){return exp2(-1.4427*f*f);}
  mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
  float hash(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  `;
  // Four periodic noise bands, evaluated once. The red and green channels
  // form a vector field. The last two carry fine convection and granulation.
  const field = head + `
  uniform sampler2D seed;
  vec4 octave(vec2 xy,float cells) {
    vec2 p=xy*cells;
    vec2 f=fract(p);
    f=f*f*(3.-2.*f);
    vec2 lo=(mod(floor(p),cells)+.5)/256.;
    vec2 hi=(mod(floor(p)+1.,cells)+.5)/256.;
    vec4 a=textureLod(seed,lo,0.);
    vec4 b=textureLod(seed,vec2(hi.x,lo.y),0.);
    vec4 c=textureLod(seed,vec2(lo.x,hi.y),0.);
    vec4 d=textureLod(seed,hi,0.);
    return mix(mix(a,b,f.x),mix(c,d,f.x),f.y)-.5;
  }
  void main(){
    vec4 sum=vec4(0.);
    vec2 x=uv;
    float freq=8.;
    vec4 amp=vec4(.79,.79,.0,.0);
    for(int i=0;i<8;i++) {
      if(i==2)amp.z=.78;
      if(i==4)amp.w=.74;
      sum+=amp*octave(x,freq);
      amp*=vec4(.62,.62,.64,.7);
      freq*=2.;
      x=x.yx*vec2(-1,1)+vec2(.047,.229);
    }
    color=vec4(.5)+sum;
  }`;
  const sky = head + window.eyeGLSL + `
  uniform sampler2D field, plate;
  uniform vec2 size;
  uniform float t, overlay, reduced;
  uniform int scene;
  uniform vec4 pulse, core, side, light, lens;
  #define bass pulse.x
  #define treble pulse.y
  #define energy pulse.z
  #define beat pulse.w
  #define blue light.x
  #define flash light.y
  #define burst light.w
  #define heat core.w

  vec4 tex(vec2 p){return textureLod(field,p,0.);}
  vec2 flow(vec2 p){return tex(p).xy-.5;}
  vec3 tint(float x) {
    // White-hot filaments transition through amber to carmine or through ice to cobalt.
    x=max(0.,x);
    vec3 hot=vec3(smoothstep(.0,.68,x),.032*smoothstep(.15,.55,x)+.96*smoothstep(.58,1.38,x),
      .072*smoothstep(.02,.63,x)+.87*smoothstep(.93,1.68,x));
    vec3 ice=vec3(.043*smoothstep(.05,.43,x)+.90*smoothstep(.73,1.48,x),
      .34*smoothstep(.11,.68,x)+.65*smoothstep(.45,1.09,x),smoothstep(0.,.81,x));
    return mix(hot,ice,blue);
  }
  vec3 primary(){return mix(vec3(1.,.025,.065),vec3(.13,.55,1.),blue);}
  vec3 warm(){return mix(vec3(1.,.53,.205),vec3(.34,.88,1.),blue);}

  // A rotating sphere sampled on three perpendicular planes avoids poles and seams.
  vec4 ballMap(vec3 n,float scale,vec2 shift) {
    vec3 w=n*n; w*=w; w/=dot(w,vec3(1.));
    vec3 p=scale*n;
    // Filter the finer octaves when convection moves across a foreshortened limb.
    return texture(field,p.yz+shift,-.55)*w.x+
      texture(field,p.zx-shift.yx,-.55)*w.y+
      texture(field,p.xy+shift.yx,-.55)*w.z;
  }
  vec3 convection(vec3 n,float clock,float id) {
    n.xz=turn(.28*clock+id+.1*n.y)*n.xz;
    n.xy=turn(.42*sin(.46*clock)+id)*n.xy;
    vec2 d=vec2(.009,-.006)*clock;
    vec4 a=ballMap(n,.237,d+id);
    vec4 b=ballMap(n,.439,d.yx+.101*(a.rg-.5));
    vec3 u=normalize(n+.24*(a.rgb-.5)+.088*(b.bgr-.5));
    vec4 c=ballMap(u,.57,d*.8);
    u+=.029*(c.gbr-.5);
    vec4 f=ballMap(u,.78,-d.yx);
    float vein = bell(10.*(f.r+c.b*.44-.74))*.22+bell(7.*(c.g-.57))*.15;
    float fire=.33*a.r+.24*b.g+.4*c.r+.24*f.b+.09*f.a+vein-.28;
    float spots=.69*a.b+.31*b.r;
    return vec3(fire,spots,vein);
  }
  vec3 sun(vec2 p,float id) {
    float r=length(p);
    vec3 n=vec3(p,sqrt(max(.0,1.-r*r)));
    vec3 plasma=convection(n,t,id);
    float flame=plasma.x;
    float edge=exp(-abs(1.-r)*31.);
    float rim=exp(-abs(1.-r)*140.);
    float grain=plasma.y;
    float limb=pow(max(0.,1.-n.z),2.);
    float v= .33 + .32*heat + (flame-.42)*(.53+heat*.78)+.12*limb;
    float strength=1.;
    if(id==0.) {
      if(scene==0){
        v+=.066*beat-.036;
        float scan = -1.1+2.2*smoothstep(8.9,11.8,t)+.1*sin(3.*p.x+t*2.);
        if(t>8.9 && t<11.8)v+=.68*exp(-abs(scan-p.y)*35.);
        v+=.41*bell((t-12.02)*2.)+.54*bell((t-6.15)*2.6);
        strength=1.-smoothstep(13.23,13.72,t);
      }
      if(scene==1) {
        float band = abs(p.x-core.z-.23*p.y+.15*(grain-.5));
        float mask=smoothstep(.16,.83,band+.26*sq(p.y+.32*sin(t*2.95)));
        v+=.115*mask+.075*energy;
        strength=.01+.99*mask;
        strength*=smoothstep(15.24,15.9,t);
      }
      if(scene==2 || scene==3){
        float shadow=smoothstep(.12,.63,mix(grain,.48,.35)+.18*sin(t*2.3+3.*p.x)-.24*p.y);
        strength=mix(.19,1.,shadow)*smoothstep(32.52,34.4,t);
        v+=.106*max(0.,-p.y)+.08*bass-.046;
      }
      if(scene==5 || scene==6 || scene==9) {
        float center=scene==5 ? 2.23*heat : 0.;
        float dr=length(p-vec2(center,.035*center));
        float cover = smoothstep(.925,1.02,dr);
        float flare = .14+.55*pow(sat(.55-.45*p.x+.16*p.y),2.);
        float night = (.02+.35*pow(r,4.1))*(.48+.86*grain+.45*(flame-.4));
        if(scene==9)night*=.65;
        if(scene==6)night*=.61;
        v=mix(night, .72+1.18*(flame-.35)+.1*limb,cover)+
          bell((1.-dr)*34.)*flare*smoothstep(.02,.21,center)+edge*flare;
      }
      if(scene==7 || scene==8) {
        v+=.022+.093*energy+.068*beat+.33*(flame-.44);
        if(t>=153.3 && t<157.4) v+=.87*smoothstep(155.57,156.56,t)*(1.-.74*reduced);
        if(t>=164.3 && t<165.4) v+=1.08*bell((t-164.78)*4.)*(1.-.8*reduced);
      }
    } else {
      vec2 q=turn(.24*id+sin(t*.48+id)*.32)*p;
      float lines=tex(vec2(q.x*.067+t*.04,q.y*1.56+flame*.061)).r;
      v=.39+.32*(flame-.25)+.26*(lines-.46)+.075*limb;
      if(scene==1 || scene==8) {
        float pass=sin(t*2.54+id*1.51+n.x)+.68*cos(t*3.8+.31*id+1.7*n.y);
        v+=.31*pass+.105*bass-.11;
      }
      if(scene==2 || scene==3){
        v+=.22*flame-.32*n.y+.11*energy-.22;
        strength*=.16+.84*side.w;
      }
      if(scene==5 || scene==6){
        float reveal=smoothstep(103.07,104.,t);
        v=mix(.016+.06*edge,.16+.54*lines+.1*flame+.14*edge,reveal);
        if(scene==6)v*=.16;
      }
      if(scene==7) v=.49+.14*lines-.22*smoothstep(152.,153.4,t);
    }
    vec3 col=tint(v)*strength;
    if(scene==7 || scene==8)col=mix(col,col*vec3(1.,.91,.76),.72);
    if(scene==2 || scene==3)col+=vec3(.049,.006,.012)*smoothstep(32.8,34.8,t);
    col+=primary()*(.052*edge+.17*rim)*(.2+.8*strength);
    col+=warm()*(.06*edge+.18*rim)*sat(v);
    return col;
  }

  // Prominences follow the local radial direction. Angular noise is sampled
  // at integer periods so that the corona closes around the disk.
  vec3 corona(vec2 p,float power,float asym) {
    float r=length(p), d=r-1.;
    float a=atan(p.y,p.x+.00001)/TAU;
    vec2 q=vec2(a*3.,d*.16-t*.095);
    vec4 n=tex(q+flow(vec2(a*2.,d*.28-t*.064))*.038);
    vec4 grain=tex(vec2(a*11.,.41*d-.13*t)+.031*n.rg);
    float fil=.45*n.g+.38*n.b+.38*grain.r+.14*grain.a;
    float sideLight=1.-asym*(.51+.49*p.x/max(.1,r));
    float dist=max(0.,d);
    float spike=.55+fil;
    float ring = exp(-dist*(5.85-1.2*fil))*(.45+1.21*fil)
      +.35*exp(-dist*1.99)*spike+.58*exp(-dist*32.);
    return tint(ring*sideLight*power)*smoothstep(-.01,.006,d);
  }
  vec3 storm(vec2 p,float which) {
    float cs=which*.17+t*.15;
    vec2 q=vec2(p.x*.24-t*.096,p.y*.46+.06*sin(cs+3.*p.x));
    vec2 a=flow(q*.59+vec2(.063*t,.16));
    vec4 b=tex(q+.15*a);
    vec4 f=tex(q*1.3+.14*b.rg+.065*a);
    float k=pow(abs(p.y-.16*sin(4.45*p.x+2.7*t)-.095*sin(6.*p.x-3.55*t)+.32*a.g),1.34);
    float shape=exp(-4.2*k);
    float v=.54*b.x+.53*f.y+.38*f.z+.45*a.x+.3*b.b;
    float fire=shape*(.17+.74*v+.14*energy+.12*bass);
    fire+=.23*(f.w-.55)+.46*(b.g-.54)+.21*bell(13.*(f.g-.45));
    fire+=.35*shape*sin(3.2*t+5.*p.x+2.*a.y);
    return tint(max(0.,fire-.19)*(which==8.?1.19:1.06))*smoothstep(0.,.62,shape+.2);
  }
  vec3 disk(vec2 p) {
    // Two shearing streams with a narrow, lens-bent equator.
    vec2 u=turn(-.285)*p;
    float s=sign(u.x);
    float x=abs(u.x);
    float y=u.y+.058*s*exp(-3.6*x)-.019*sin(7.*x+.17*t)*s;
    vec2 z=vec2(x*.113-.037*t,1.12*y+.018*sin(x*8.-t));
    vec2 v=flow(z*.7+vec2(.046*t,.2));
    vec4 g=tex(z+.065*v);
    vec4 f=tex(z*vec2(2.1,3.)+.044*g.rg);
    float smoke=.45*g.r+.5*f.g+.27*g.b+.16*f.w;
    float glow=1.18*exp(-abs(y)*(5.6+1.6*x))*(1.42-.85*x);
    float tail=glow*(.58+.61*smoke+.4*v.x)+
      .26*smoke*exp(-2.9*abs(y))+.16*exp(-4.*length(p));
    float stripe=(.96*exp(-abs(y)*193.)+.45*exp(-abs(y)*48.))*(1.05-.7*x);
    if(scene!=9) tail*=.77;
    if(scene==9) {
      tail*=.71;
      stripe*=.63;
    }
    float density=(tail+stripe)*(.84+.12*bass+.08*beat);
    return tint(density);
  }
  vec3 burstRing(vec2 p,float u) {
    float r=length(p);
    float angle=atan(p.y,p.x+.001)/TAU;
    vec4 n=tex(vec2(angle*3.,r*.14-u*.59)+.036*flow(p*.29-t*.051));
    float life=smoothstep(0.,.13,u)*(1.-smoothstep(.39,.97,u));
    float v=abs(r-(.83+2.14*u+.41*n.x+.28*sin(4.*angle*TAU+u*3.)));
    float fire=exp(-v*(.67+n.g))*(.31+1.18*n.r+.86*n.b+.19*n.w);
    return tint(fire*(.52+.46*life))*life;
  }
  vec3 matrixLights(vec2 p,float spacing) {
    vec2 q=p/spacing;
    vec2 j=floor(q+.5);
    vec2 v=q-j;
    float d=length(v);
    float intensity=.56+.31*cos(t*5.-length(j)*.87)+.27*hash(j)+.13*beat;
    return primary()*(1.33*bell(13.*d)+.41*bell(4.*d))*intensity;
  }
  vec3 arc(vec2 p,float mode) {
    // Quantize the polar angle to individual lenses. A moving shutter opens
    // clusters of LEDs and a second, narrower beam sweeps over them.
    float r=length(p), a=atan(p.y,p.x+.00001)/TAU+.5;
    float count=mode==2.?96.:80.;
    float j=floor(count*a+.5);
    float angle=j/count;
    float delta=(count*a-j)*TAU/count;
    float d=r-1.;
    float phase=angle*4.+.36*t+mode*.5;
    float white=1.-smoothstep(.034,.101,abs(fract(angle-t*.34+.17*mode)-.5));
    float gate=1.-smoothstep(.21,.27,abs(fract(phase)-.5));
    float gain=.033+.967*gate;
    if(scene==0 && t<6.7) {
      float front=abs(angle-.5);
      front=min(front,1.-front);
      gain=(1.-smoothstep(.0,.075,front-.094*t))*(.46+.53*gate);
      if(t>4.27) gain=mix(gain,1.,smoothstep(4.27,5.1,t));
      white=smoothstep(4.84,5.24,t);
    }
    if(scene==5) {
      gain=.64+.35*pow(.5+.5*cos(angle*TAU*12.+t*4.),4.);
      white*=smoothstep(95.2,95.65,t);
    } else if(scene==6 || t>6.7) {
      float flick=step(.5,fract((j+floor(4.*t))*.25));
      if(scene==6 && t<122.86)white=0.;
      if(scene==6 && t>122.86 && t<124.65)gain=flick*.74;
      if(scene==0 && t>10.6)gain+=.35;
      if(scene==0 && t>9.1 && t<10.54)gain=flick*.65;
      gain=max(gain,white);
    }
    vec3 hue=mix(primary(),vec3(1.,.96,.95),white);
    float bulb=bell(d*56.)*bell(delta*57.);
    float halo=exp(-abs(d)*10.2)*(.43+.33*bell(delta*36.));
    float ray=bell(d*6.4)*bell(delta*94.);
    vec3 lamp=hue*(1.26*bulb+.43*halo+.31*ray)+vec3(.60,.32,.24)*bulb;
    return lamp*gain*(.84+.14*treble+.24*beat);
  }
  vec3 rack(vec2 p,float fold) {
    float x=abs(p.x);
    vec2 left=vec2(x-mix(.219,.432,fold),p.y)/mix(.196,.133,fold);
    vec2 right=vec2(x-mix(.655,.742,fold),p.y)/mix(.196,.133,fold);
    return arc(left,0.)+arc(right,1.);
  }
  vec3 sparks(vec2 p,float zoom,float speed) {
    vec2 grid=p*zoom;
    grid.y-=t*speed;
    grid.x+=.2*sin(t*1.5+p.y*3.)+.43*t*speed;
    vec2 id=floor(grid);
    vec2 offset=vec2(hash(id),hash(121.9+id));
    float z=hash(-id+17.7);
    vec2 v=fract(grid)-.22-.56*offset;
    v.x+=.34*v.y;
    float blink=sq(sin(t*1.76+offset.y*11.));
    float d=length(v*vec2(1.,.44+z*.55));
    float light=(bell(d*53.)+.12*bell(d*9.))*blink*smoothstep(.48,.99,z);
    return light*mix(warm(),vec3(1.),z*.68);
  }
  vec3 ejected(vec2 p,float u) {
    float a=atan(p.y,p.x+.001)/TAU;
    vec2 v=vec2(a*192.,length(p)*1.4-9.*u);
    vec2 id=floor(v);
    float z=hash(id);
    float d=length((fract(v)-.5)*vec2(17.+9.*z,6.));
    float intensity=bell(d)*smoothstep(.57,1.,z)*smoothstep(.09,.32,u)*(1.-smoothstep(.46,.89,u));
    return mix(warm(),vec3(1.),.46)*intensity;
  }
  vec3 wind(vec2 p) {
    float a=abs(p.x);
    vec2 q=vec2(a*.32-.05*t,p.y*.54+.12);
    vec2 flow1=flow(q+.05*flow(q*.9+.09*t));
    vec4 g=tex(q*vec2(1.,2.)+.16*flow1);
    float v=(.41*g.b+.5*g.r+.33*flow1.y+.21)*bell((p.y+.12+.12*flow1.y)*4.);
    vec3 bg=tint(v*.72);
    if(t>149.) {
      float ripple=sin(9.*a-t*3.7)*.094+sin(a*17.+t)*.051;
      float y=p.y+.016+.073*flow1.y;
      vec3 ray=vec3(1.,.067,.21)*(exp(-19.*abs(y-ripple))+.72*exp(-17.*abs(y+ripple)));
      bg+=ray*(.35+.28*bass)*smoothstep(149.,150.3,t);
    }
    return bg;
  }
  vec3 camera(vec2 p,float id) {
    float pitch=.08*sin(t*3.1+id)+.1*cos(t*1.12);
    float yaw=lens.x;
    float open=lens.w;
    if(id!=0.) {
      yaw=scene==7 ? .56*sin(t*1.8+id) : .39*sin(t*2.26+id)+.44*lens.x;
      open*=id>0.?lens.y:lens.z;
    }
    vec3 eye=mechanicalEye(p,t,yaw,pitch,bass);
    float blade=(1.-abs(p.y))*.045+.055*exp(-abs(p.x)*3.);
    float w=abs(p.y)-open*1.095;
    vec3 lid=vec3(.025,.005,.008)+eye*blade;
    lid+=vec3(.52,.033,.034)*bell((w-.019)*102.)*open;
    return mix(eye,lid,smoothstep(-.009,.009,w));
  }
  void main(){
    if(light.z<.001){ color=vec4(0.,0.,0.,1.); return; }
    vec2 p=(uv-.5)*vec2(16./9.,1.);
    vec2 m=(p-vec2(0.,core.y))/core.x;
    vec2 s=(vec2(abs(p.x),p.y)-side.xy)/side.z;
    float r=length(m), sr=length(s), id=sign(p.x);
    float aa=1.13/size.y;
    float central=1.-smoothstep(1.-aa/core.x,1.+aa/core.x,r);
    float satellite=1.-smoothstep(1.-aa/side.z,1.+aa/side.z,sr);
    vec3 col=vec3(0.);
    float dust=.28;
    if(scene==0) {
      float f=smoothstep(4.92,5.84,t);
      float lineY=m.y-1.19+2.29*smoothstep(5.5,6.38,t);
      central*=smoothstep(-.035,.035,lineY);
      col+=rack(p,f)*(1.-smoothstep(13.26,13.67,t));
      dust*=.28;
    } else if(scene==1 || scene==8){
      col=storm(p,float(scene));
      col+=matrixLights(p,.055)*smoothstep(.33,.66,abs(p.x))*(1.-smoothstep(.19,.56,abs(p.y)));
      dust=1.17;
    } else if(scene==2 || scene==3) {
      vec2 e=m+vec2(.41,0.);
      col=corona(e,.99,.13)+primary()*.38*exp(-3.*abs(length(e)-1.));
      if(scene==3) {
        col+=wind(p)*.87+matrixLights(p,.059)*.36;
        col+=burstRing(s,burst)+ejected(s,burst);
        dust=.83;
      } else if(overlay>.0) col=mix(col,texture(plate,vec2(uv.x,1.-uv.y)).rgb,overlay);
    } else if(scene==4) {
      col=texture(plate,vec2(uv.x,1.-uv.y)).rgb*overlay;
      col*=1.-.63*exp(-max(0.,min(r,sr)-1.)*4.5);
      dust=0.;
    } else if(scene==5 || scene==9) {
      col=disk(p-vec2(0.,core.y));
      col+=corona(m,scene==9?1.08:1.29,.79);
      col+=warm()*.35*exp(-length((m+vec2(1.,.12))*vec2(1.15,4.)));
      if(scene==9) {
        satellite=0.;
        dust=1.47;
      } else {
        if(t<87.63) col+=tint(1.68-1.33*abs(p.x))*(1.-smoothstep(86.31,87.63,t))*(1.-.67*reduced);
        vec2 c=vec2(abs(p.x)-side.x,p.y-side.y);
        float lights=smoothstep(87.25,87.96,t)*(1.-smoothstep(102.51,103.34,t));
        col+=arc(c/.195,2.)*lights;
        if(length(c)<.174)col+=matrixLights(c,.038)*lights*smoothstep(95.07,95.57,t);
        if(t>103.)col+=burstRing(s,burst)+ejected(s,burst);
        dust=.67;
      }
    } else if(scene==6) {
      col=corona(m,.93,.88)+rack(p,1.)*.98;
      dust=.13; satellite*=side.w;
    } else {
      col=wind(p)+corona(m,1.14,.25);
      if(t>149.)col+=matrixLights(p,.058)*smoothstep(.49,.9,abs(p.x))*.62;
      if(overlay>0.) col=mix(col,texture(plate,vec2(uv.x,1.-uv.y)).rgb,overlay*smoothstep(.44,.99,1.-uv.y));
      dust=.78;
    }
    if(scene!=9) {
      float glow=scene==0?smoothstep(5.6,6.5,t)*(1.-smoothstep(13.2,13.6,t)):1.;
      col+=primary()*(.13*exp(-abs(r-1.)*7.)+.105*side.w*exp(-abs(sr-1.)*9.))*glow;
    }
    if(dust>0.) col+=dust*(sparks(p,24.,1.47)+.57*sparks(p,39.,.83)+.28*sparks(p,72.,.42));
    if(central>0.){
      vec3 body=scene==4?camera(m,0.):sun(m,0.);
      col=mix(col,body,central);
    }
    if(satellite>0.) {
      vec3 body=(scene==4 || (scene==7 && t<149.77)) ? camera(s,id) : sun(s,id);
      if(scene==7 && t>=149.55) body+=vec3(.33,.05,.05)*bell((t-149.78)*3.2);
      col=mix(col,body,satellite);
    }
    if(scene==0 && t>5.47 && t<6.48) {
      float laser=m.y-1.19+2.29*smoothstep(5.5,6.38,t);
      col+=(warm()*exp(-abs(laser)*32.)+vec3(1.)*bell(laser*117.))*(1.-smoothstep(6.32,6.48,t));
    }
    if(scene==9){
      col*=1.-.55*smoothstep(.52,.99,length(p));
      col*=.95;
    }
    // The flare blooms outward, with the silhouettes readable through the cut.
    float vf=1.-smoothstep(.48,1.17,length(p))*.68;
    vec3 wash=mix(vec3(1.,.94,.875),vec3(.86,.94,1.),blue);
    col=mix(col,wash,flash*vf*(1.-central*.55)*(1.-satellite*.47));
    if(t>=172.48)col=mix(col,vec3(1.),smoothstep(172.62,173.07,t)*(.95-.78*reduced));
    color=vec4(col*light.z,1.);
  }`;

  const composite = head + `
  uniform sampler2D frame;
  uniform float fade;
  void main() {
    vec3 c=textureLod(frame,uv,0.).rgb;
    vec3 nearGlow=textureLod(frame,uv,2.55).rgb;
    vec3 farGlow=textureLod(frame,uv,4.9).rgb;
    vec3 bloom=nearGlow*nearGlow*.29 + farGlow*.14;
    c=1.-(1.-c)*(1.-bloom);
    c+=.087*(c-nearGlow);
    c*=1.-.32*dot(uv-.5,uv-.5);
    c+=.012*fade*(hash(gl_FragCoord.xy)-.5);
    color=vec4(c,1.);
  }`;
  return { vertex, field, sky, composite };
})();
