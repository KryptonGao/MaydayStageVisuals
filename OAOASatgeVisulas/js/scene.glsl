varying vec2 v;
uniform sampler2D jet,plate,noiseMap,afterglow,shutter;
uniform float trailStrength;
uniform float t,amp,kick,open,cold,taxi,lift,pass,dir,veil,anchor,flash,floorY,rearY,beat;
uniform int mode;
uniform bool cover;
uniform vec3 tint;
#define PI 3.14159265
#define S(a,b,x) smoothstep(a,b,x)
float sat(float a){return clamp(a,0.,1.);}
float sq(float a){return a*a;}
float glow(float x,float w){return 1./(1.+sq(x/w));}
float ring(float x){return abs(fract(x+.5)-.5);}
float ramp(float a,float b){return S(a,b,t);}
float noise(vec2 u){return texture2D(noiseMap,u).r;}
float haze(vec2 u){
  return .5*noise(u)+.27*noise(2.1*u+vec2(0,t*.006))+.15*noise(u*4.3)+.08*noise(u*9.1);
}
float line(float x,float w){return 1.-S(.35*w,1.45*w,abs(x));}
vec3 shine(vec2 p,vec3 color){
  float r=length(p);
  return color*(glow(r,.004)*3.+glow(r,.029)*.15+glow(p.y,.0013)*glow(p.x,.085)*.47);
}
vec3 lamps(vec2 p,float tx,float y,float dx,vec3 color) {
  vec2 d=vec2(ring((p.x-tx)/dx)*dx,p.y-y);
  return shine(d,color);
}
vec3 runway(vec2 uv) {
  // Reflective pavement, converging guidelights and moving threshold markings.
  float h=.445-uv.y;
  float z=.36/max(.006,h);
  float x=(uv.x-.5)*z;
  float speed=max(0.,t-269.82);
  float distance=speed*.32+speed*speed*.033;
  float q=z+distance;
  vec3 emit=vec3(.26,.4,1.6);
  vec2 d=vec2(abs(x),q);
  float uvNoise=noise(vec2(d.x*.32,q*2.8));
  vec3 track=vec3(.011,.01,.029)*(.53+uvNoise);
  track += vec3(.23,.16,.36)*line(d.x-.012,.007)*(1.-S(.26,.28,ring(q*.62)));
  track += vec3(.19,.25,.46)*(line(d.x-.397,.005)+line(d.x-.423,.003));
  
  float slip=glow(ring(q*.62),.065+.046*taxi);
  track+=emit*glow(d.x-.62,.023)*(.54+slip*2.);
  track+=(vec3(1.3,.2,.44)*glow(d.x-.75,.008)+emit*glow(d.x-.47,.004))*(slip*3.+.15);
  track+=vec3(.66,.73,1.2)*line(ring(d.x*16.),.15)*S(.025,.034,d.x)*(1.-S(.31,.34,d.x))*line(ring(.075*q),.038);
  track+=emit*.4*glow(d.x-.28,.024)*glow(ring(q*.39),.053);
  track*=.53+.66*uvNoise;
  return mix(vec3(.38,.37,.83),track,S(.005,.07,h));
}
vec3 bay(vec2 uv,float d){
  // Steel shutter with a narrow illuminated window.
  float x=abs(uv.x-.5)*2.;
  float y=uv.y;
  float ripple=noise(vec2(uv.x*1.3,uv.y*22.))-.5;
  float mirrored=1.-S(.071,.074,y);
  y=.072+abs(y-.072);
  d+=mirrored*ripple*.021;
  vec3 hot=vec3(1.55,.025,.079), blue=vec3(.21,.61,1.66);
  vec3 bulb=mix(hot,blue,cold);
  float a=sin(beat*1.57+x*7.);
  float shift=.36+kick*.82+flash*.66;
  float strip=ring(d*4.22);
  float ridge=fract(d*77.);
  float glass=1.-S(.091,.094,abs(y-.643));
  float frame=ring(d*8.44);
  vec3 metal=mix(vec3(.021,.012,.031),vec3(.045,.086,.17),cold);
  metal*=.59+.46*ridge+.53*S(.4,.43,ridge)-.63*S(.69,.735,ridge);
  metal*=.28+.86*glow(y-.75,.34)+.6*glow(y-.09,.095);
  metal+=vec3(.017,.026,.048)*(.6+a*.37);
  metal+=bulb*(.025+.031*noise(vec2(x*.25,0.)))*glow(y-.655,.245);
  metal+=vec3(.13,.16,.27)*glow(y-.826,.007);
  vec3 panel=vec3(.008,.006,.021)+bulb*.046;
  panel+=bulb*glow(y-.692,.021)*glow(strip,.35)*.4;
  panel+=(bulb+vec3(.39))*glow(y-.688,.007)*(1.-S(.22,.32,abs(strip-.5)))*2.3*shift;
  panel*=.58+.35*step(.017,frame);
  panel*=.63+.37*S(.001,.004,abs(y-.635));
  metal=mix(metal,panel,glass);
  metal+=vec3(.39,.4,.51)*line(abs(y-.645)-.098,.0011);
  float joint=glow(strip,.009)+glow(strip,.045)*.15;
  metal*=.44+.56*S(.006,.031,strip);
  metal+=(bulb+vec3(.42))*joint*shift*1.13;
  metal+=bulb*.118*glow(strip,.089)*shift;
  // Lapped joints, rivets and the shadow from the horizontal crossbeam.
  float seam=ring(y*3.58+.022);
  float studs=ring(uv.y*19.);
  metal*=1.-.65*line(seam,.003);
  metal+=vec3(.118,.099,.145)*line(seam-.008,.003)*(1.-glass);
  metal=mix(metal,metal*.24+vec3(.04,.05,.08),line(strip-.046,.018)*.67);
  metal+=vec3(.53,.33,.46)*line(strip-.046,.006)*line(studs,.034);
  metal+=bulb*.47*glow(y-.939,.028)*glow(strip-.47,.16);
  metal+=vec3(.13,.14,.25)*glow(y-.913,.002);
  // Exposed vertical rails at either outer edge
  float rail=ring((x+.015)*18.);
  float end=S(.79,.799,x);
  vec3 rim=vec3(.013,.011,.026)+metal*.16+bulb*glow(rail,.057)*.53;
  rim+=vec3(.5,.5,.76)*glow(rail-.12,.018);
  rim+=bulb*glow(y-.869,.056)*glow(ring(x*6.),.14);
  metal=mix(metal,rim,end);
  metal*=1.-.69*mirrored;
  metal+=bulb*glow(y-.077,.009)*.41;
  return metal;
}
vec3 frontDoors(vec3 rgb,vec2 uv){
  float shutter=abs(uv.x-.5)*2.-(.006+open*1.78);
  float opacity=1.-ramp(193.61,196.29);
  vec3 beam=mix(vec3(1.72,.035,.09),vec3(.12,.49,1.36),cold);
  if(shutter>=0.)rgb=mix(rgb,bay(uv,shutter),opacity);
  rgb+=beam*glow(shutter,.025)*.52*opacity;
  rgb+=vec3(1.7,1.2,1.4)*line(shutter,.003)*opacity;
  rgb+=beam*(.12+kick*.16)*glow(uv.y-.08,.06)*opacity;
  return rgb;
}
// Distant airport, parallax of the terminal lights and approach markers.
vec3 approach(vec2 xy,float speed){
  float h=xy.y-.47;
  float x=abs(xy.x);
  float cityX=log(.016+x)*3.1+speed+step(xy.x,0.)*37.61;
  vec3 lamps=vec3(0.);
  for(int i=0;i<3;i++){
    float level=float(i);
    float block=cityX*(4.1+level)+33.7*level;
    float index=floor(block);
    float type=noise(vec2(index*.061,level*.02));
    float tall=(.033+.209*pow(type,4.))*(.15+x*1.75)*(1.-level*.22);
    float v=h+.008*level;
    float mask=S(.0,.007,v)*(1.-S(tall,tall+.003,v));
    float cols=fract(block)*6.;
    float rows=v*174.;
    float mask2=S(.025,.18,fract(block))*(1.-S(.89,.99,fract(block)));
    vec3 hue=mix(vec3(.12,.18,1.),vec3(1.,.44,.17),type);
    float lampGrid=glow(ring(cols),.175)*glow(ring(rows),.161);
    float light=step(.49,noise(vec2(floor(block*6.)*.024,floor(rows)*.014)));
    vec3 building=vec3(.005,.008,.034)+hue*light*lampGrid*(.5+amp);
    building+=vec3(.84,.01,.023)*glow(v-tall+.004,.002)*line(fract(block)-.5,.04);
    lamps=mix(lamps,building,mask2*mask);
  }
  return lamps;
}
vec3 skyVapor(vec2 xy,float hazeTime) {
  // Multiple cloud layers come past the nose as it climbs out.
  float side=abs(xy.x);
  float d=xy.y+.25;
  vec2 p=vec2(xy.x,xy.y*.78);
  float a=.0;
  for(int i=0;i<4;i++){
    float k=float(i);
    float z=fract(.25*k+hazeTime*.169);
    vec2 st=p*(1.-z)*.043+vec2(.074*k,.178*k)+vec2(t*.00055,0.);
    float f=haze(st);
    float w=S(.41,.84,f);
    a+=w*(.35+.43*z)*S(0.,.17,z)*(1.-S(.67,1.,z));
  }
  float mask=S(.12,.67,side+.53*abs(d))*(1.-S(-.06,.45,xy.y));
  return vec3(.28,.45,1.)*a*a*mask;
}
vec3 cityFlight(vec2 uv) {
  vec2 delta=uv-.5;
  // A small push keeps the skyline in frame. Fit by aspect, never stretch.
  vec2 dims=vec2(textureSize(plate,0));
  float ratio=(16./9.)*dims.y/dims.x;
  vec2 fit=min(vec2(1.),vec2(ratio,1./ratio));
  float margin=.012+.024*pass;
  vec2 pan=margin*vec2(dir*mix(-.64,.84,pass),anchor);
  vec2 tc=.5+fit*(delta*(1.-2.*margin)+pan);
  // Restore local contrast at the source texel scale, limiting halos on neon.
  vec3 sky=texture2D(plate,tc,-.3).rgb;
  vec3 soft=textureLod(plate,tc,1.18).rgb;
  sky+=.34*clamp(sky-soft,-.52*sky,vec3(.21));
  float dist=length(delta);
  sky*=.77+.23*kick+.21*flash;
  sky+=tint*(.006+.022*amp)*glow(uv.y-.47,.11);
  // Airborne traces. Layering uses inverse depth, never accumulated delta time.
  float z=.45/max(dist,.01);
  float theta=atan(delta.y,abs(delta.x)+.001);
  float trail=pow(noise(vec2(theta*1.13,0.)),13.)*glow(ring(z*.8+t*1.8+theta*2.),.16);
  sky+=vec3(.73,.73,1.)*trail*sat((dist-.32)*3.)*(.31+kick*.49);
  return sky;
}
void main(){
  vec2 uv=v;
  vec2 xy=(uv-.5)*vec2(1.77778,1.);
  vec4 craft=texture2D(jet,uv);
  vec3 col=vec3(.0006,.0006,.002);
  float smog=haze(xy*vec2(.034,.068)+vec2(.0041*t,.00084*t));
  float vapour=sq(smog+.01)*glow(uv.y-.255,.095);
  vec3 air=vec3(0.);
  if(mode==0){
    vec2 bg=uv*vec2(.938,.757)+vec2(.031,.002);
    col=texture2D(plate,bg).rgb*(1.22+.8*amp);
    col+=vec3(.002,.006,.03)*smog*smog;
    col+=vec3(.79,.007,.052)*vapour*.69;
    col*=1.-.8*glow(xy.x,.56)*glow(uv.y-floorY,.078);
    col+=lamps(xy,.043,-.219,.161,vec3(1.27,.02,.033))*(.65+kick*.51);
    air+=vec3(.24,.016,.36)*vapour*.14;
    float d=xy.x-.67*sin(t*.41);
    float sweep=ramp(98.,108.);
    
    float fall=.91-uv.y;
    float tilt=.17+.82*sin(t*.84)+.3*sin(t*.46);
    float leftsweep=xy.x-.78+tilt*fall;
    float ray=glow(leftsweep,.005+.01*abs(fall));
    ray+=glow(leftsweep+.065*fall,.004+.007*abs(fall));
    float axis=(xy.x+tilt*fall*.78);
    float show=ramp(124.,125.2);
    float multi=glow(ring(axis*7.),.042);
    multi*=1.-S(.79,.90,abs(axis));
    vec3 spot=vec3(.18,.45,1.26)*smog*(.56+amp*.66);
    air+=spot*(ray*.45*sweep+multi*.45*show)*S(.12,.86,uv.y);
    col+=spot*glow(leftsweep,.068)*.29*sweep;
    air+=vec3(.98,.079,.083)*glow(uv.y-.105,.027)*.034;
    col+=vec3(.5,.07,.18)*glow(uv.y-.281,.0013)*.17;
    air+=vec3(.16,.27,.93)*smog*glow(d-xy.y*.52,.042)*.13;
    air+=lamps(xy,.019,-.397,.146,vec3(1.7,.062,.135))*(.45+amp);
    air+=vec3(.72,.015,.05)*glow(xy.y+.397,.007)*.58;
  } else if(mode==1){
    col+=vec3(.001,.002,.008)*smog;
    if(trailStrength>0.){
      // The first 25 samples give a short exposure on the airframe itself.
      vec4 moving=texture2D(shutter,vec2(uv.x,uv.y/3.));
      craft=mix(craft,moving,.61*trailStrength*ramp(133.5,133.76));
      vec4 trail=texture2D(afterglow,uv);
      float light=max(trail.r,max(trail.g,trail.b));
      col+=(trail.rgb*vec3(.68,.96,1.34)*(.62+1.13*light)+vec3(.01,.023,.054)*trail.a)*trailStrength;
    }
    air+=vec3(.001,.002,.009)*smog;
  } else if(mode==2){
    float center=abs(xy.x);
    vec2 tex=(uv-.5)*.948+.5;
    float axle=clamp(rearY,.18,.55);
    float ground=uv.y*.259/axle;
    float roof=.259+(uv.y-axle)*(.696/(1.-axle));
    tex.y=mix(ground,roof,S(axle-.078,axle+.078,uv.y));
    vec3 hangar=texture2D(plate,tex).rgb;
    vec3 venue=mix(vec3(1.68,.44,.35),vec3(.49,.94,1.48),cold);
    if(t>197.4)venue=mix(vec3(.91,.68,1.32),tint+.42,ramp(222.,229.)-ramp(260.,271.));
    float back=glow(uv.y-.403,.134)*glow(center,.39);
    col=hangar*venue*(.8+amp);
    col+=tint*back*(.11+amp*.44+flash);
    col+=tint*vapour*.18;
    col*=1.-.76*glow(uv.y-floorY-.031,.062)*glow(center,.47);
    float rush=ramp(271.,277.)-ramp(392.,393.39);
    if(rush>0.){
      float d=length(xy+vec2(0.,.06));
      vec3 outSky=vec3(.004,.008,.055)+tint*smog*smog*.055;
      outSky+=vec3(.38,.096,.43)*glow(uv.y-.454,.068)*1.74;
      outSky+=tint*glow(d,.31)*.34;
      float h=uv.y+lift*.493;
      float traveled=(t-271.)*.47;
      vec3 terminal=approach(vec2(xy.x,h),-traveled);
      float opacity=step(.00001,terminal.b);
      outSky=mix(outSky,terminal,.84*opacity);
      outSky+=vec3(.05,.045,.16)*glow(h-.52,.076);
      outSky+=vec3(.09,.37,1.5)*glow(ring((uv.x+.033)*46.),.077)*glow(h-.484,.003)*.54;
      outSky+=vec3(.86,.033,.19)*glow(ring((uv.x+.02)*22.),.044)*glow(h-.47,.004)*.58;
      vec3 road=mix(runway(vec2(uv.x,h)),outSky,S(.44,.48,h));
      col=mix(col,road,rush);
      float a=atan(xy.y+.045,abs(xy.x)+.001);
      float focus=S(.22,.44,abs(xy.x));
      float speed=.21+.26*ramp(279.,312.);
      float angle=sin(.41*t)*.22;
      float ray=abs(xy.x)-.074-abs(xy.y+.04)*(.71+angle);
      float trackLight=glow(ring(ray*6.),.032);
      col+=vec3(.19,.26,1.)*focus*trackLight*smog*speed*(.2+kick);
      col+=skyVapor(xy,t-315.)*lift*1.18;
      air+=vec3(.36,.46,1.)*ramp(322.,325.64)*.38;
      float rz=.34/max(.013,d)+t*(1.+taxi*.68);
      float streak=pow(noise(vec2(a*.85,0.)),10.)*glow(ring(rz*.78+a*7.),.142);
      col+=vec3(.47,.36,.77)*streak*rush*S(.15,.6,d);
    }
    if(!cover){
      float bar=abs(xy.x)-.2-.086*cos(t*1.94)-.66*xy.y;
      float wash=glow(bar,.035)+.27*glow(bar-.09,.025);
      col+=tint*wash*(.23+amp)*smog;
      air+=vec3(.25,.37,.8)*wash*smog*.085;
      air+=vec3(.045,.06,.15)*vapour;
      if(t>193.9&&t<197.5)
        air+=vec3(.46,.64,1.)*glow(uv.y-.135,.002)*.29;
    }else{
      col*=.64;
      air+=vec3(.08,.14,.32)*vapour*.14;
    }
  } else {
    col=cityFlight(uv);
    float wisps=pow(max(0.,smog*1.8-.63),2.)*S(.14,.61,length(xy));
    air+=skyVapor(xy,t-315.)*(.025+.57*veil);
    air+=vec3(.15,.22,.41)*veil*(.16+.4*smog);
    air+=(tint*.24+.19)*wisps*.065;
  }
  // Anchor the reflection to the descending pavement and fade it at liftoff.
  float wetContact=1.-S(0.,.065,lift);
  if((mode==0||mode==2)&&uv.y<floorY && wetContact>0.){
    float height=floorY-uv.y;
    vec2 r=vec2(uv.x,2.*floorY-uv.y);
    r+=(vec2(noise(r*vec2(1.,42.)),noise(r*vec2(.65,33.)))-.5)*(.009+.16*height);
    vec4 m=texture2D(jet,r);
    col=mix(col,col*.38+m.rgb*.29,m.a*wetContact*glow(height,.154)*.42);
  }
  col=col*(1.-craft.a)+craft.rgb;
  if(mode==2 && t<196.29 && !cover)col=frontDoors(col,uv);
  col+=air;
  if(!cover && mode==2 && t>134.54 && t<194.1){
    // A narrow bank of cold inspection beams travels across the lower shutters.
    float rig=(1.-ramp(137.,140.))+ramp(177.,181.)*(1.-ramp(193.2,194.2));
    float k=abs(xy.x)+(.45+sin(t*.87))*(uv.y-.94);
    col+=vec3(.24,.44,.91)*rig*smog*(.21+.31*kick)*glow(ring(k*8.),.048)*(.18+.76*uv.y);
  }
  if(mode==2 && !cover && t>153. && t<318.){
    vec2 lamp=vec2(abs(xy.x)-.61,xy.y+.27);
    col+=shine(lamp,tint+.43)*(.36+kick*.6);
    col+=vec3(.52,.67,1.)*glow(lamp.y,.0017)*glow(lamp.x,.31)*(.42+kick*.4);
  }
  col+=vec3(.19,.23,.36)*flash*(.08+glow(xy.y,.25)+smog)*(mode==0?.36:.74);
  gl_FragColor=vec4(col,1.);
}
