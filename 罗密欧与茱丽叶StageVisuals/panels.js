/* The LED wall. These are cuts on the studio recording's beat grid.
   All coordinates refer to the new 16:9 screen. */
(() => {
"use strict";
const {floor,min,max,sin}=Math;
function smooth(x){x=min(1,max(0,x));return x*x*(3-2*x);}
window.wallCues=function(shot,b,a){
  let code=0, width=1, height=1, count=0, density=1, accent=0;
  const m=b%16,k=b%8;
  if(shot===1){
    // Opening riff. Three banks of shutters fold down to one narrow slit.
    code=1;
    if(m<2 || (m>=4&&m<4.65)){
      code=2; count=m<1?11:17;accent=.78;
    }else if(m<9){
      count=11+(floor(m*2)%3)*2;
      height=1-.67*smooth(m-8);
      accent=m<5?.75:.19;
      density=.38+.18*a.pulse;
    }else{
      height=.34;count=12;
      code=3;accent=m<10||m>13?.85:.06;
      width=1-.86*smooth((m-11.9)/(b>16?.98:2.46));
      if(m>14.73||b>29.8) {height*=1-smooth((m-14.73)*3);width=0;}
      if(b>31.48){width=smooth((b-31.48)*2.0);height=.008;accent=1;}
    }
  }
  if(shot===4||shot===12){
    if(b<16){
      code=4;count=7;accent=shot===4?.55:.27;
      if(k>=1&&k<2.5)code=5;
      if(k>=2.5) {code=3;height=.34;count=7;accent=k<3.5?.57:.05;}
      if(k>=5) {code=6;count=10;height=.35;density=1-smooth((k-5)*.67);}
    }else{
      code=7;count=7;
      density=min(1.,min((24-b)*1.4,1.)) ;
      if(b>=24)density=min(1.,(b-24.65)*2);
      accent=shot===12?.52:.79;
      if(b>28.5){code=1;count=13;density=.65;accent=.28;}
      if(b>31){height=1-smooth((b-31)*1.26);count=20;}
    }
  }
  if(shot===7||shot===11){
    let v=shot===7?b:(b+16)%32;
    count=3; code=8;accent=.92;
    if(v>=2){code=1;count=5;density=.64;accent=.34;}
    if(v>=4){code=9;count=5;accent=.15;}
    if(v>=7.5)code=0;
    if(v>=8){code=3;height=1;count=5;accent=.05;}
    if(v>=8.5){code=8;count=1;accent=.18;width=.37;}
    if(v>=11.5){code=1;count=6;density=.76;width=1;accent=.17;}
    if(v>=16){code=3;count=3;height=1;accent=.02;}
    if(v>=17.5){code=10;count=5;accent=.21;}
    if(v>=21.5){code=4;count=11;accent=.84;}
    if(v>=24){code=9;count=7;accent=.47;}
    if(v>=30){code=5;count=4;accent=.28;}
    if(v>=31.5){code=3;height=1-.966*smooth((v-31.5)*2);count=3;accent=.05;}
  }
  if(shot===8){
    // Studio-only response. Offset the shutters against the inward twist.
    code=k<2?2:k<4?8:k<6?5:1;
    count=[7,5,9,3][floor(b/8)];
    height=1-.62*smooth((k-3.6)*2)*(1-smooth((k-5.5)*2));
    density=.6;accent=.31+.25*sin(b*.7);
    if(b>28){code=4;count=9;height=1-.962*smooth((b-30.7)*.81);accent=.25;}
  }
  if(shot===9){
    // The instrumental starts on a hairline. Signal blocks grow in four phrases.
    code=11;count=24;accent=.42;
    height=.05+.14*smooth(b*.35)+.29*smooth((b-13)*.3)+.54*smooth((b-20)*.12);
    if(b>29.5){height=1-.68*smooth((b-29.5)*1.1); width=1-.66*smooth((b-29.5)*1.1);}
    if(b>31.6){height=.32+.68*smooth((b-31.6)*2.5);width=.34+.66*smooth((b-31.6)*2.5);}
  }
  if(shot===10){
    code=3;count=6;accent=.06;
    if(b>4){height=1-.66*smooth((b-4)*1.9);count=5;accent=.24;}
    if(b>16){code=5;count=6;height=1;accent=.13;}
    if(b>22){code=12;count=13; density=.53+.27*a.pulse;accent=.02;}
    if(b>30.5)height=1-smooth((b-30.5)*.8);
  }
  return {code,width,height,count,density,accent};
};
window.wallShader=`#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform float time;
uniform float code;
uniform float width;
uniform float height;
uniform float count;
uniform float density;
uniform float accent;
uniform float b;
uniform float impact;
uniform float air;
uniform float warmth;
uniform float cover;
uniform float tail;
float hash(vec2 p){
  vec3 s=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
  s+=dot(s,s.yzx+19.19);
  return fract((s.x+s.y)*s.z);
}
float rect(float x,float w){return 1.-smoothstep(w-.0013,w+.0013,abs(x));}
float gate(float x,float percent){return rect(fract(x)-.5,.5*percent);}
float sparks(vec2 p,float scale,float t){
  vec2 u=p*scale+vec2(t*.1,t*-.19);
  vec2 id=floor(u);
  float n=hash(id);
  vec2 k=fract(u)-.5-.34*cos(vec2(7.1,8.)*n*45.+t*.1);
  float q=dot(k,k);
  return (exp(-q*1350.)+.11*exp(-q*66.))*smoothstep(.85,1.,n)*(.67+.33*sin(t+n*72.));
}
void main(){
  vec2 p=(uv-.5)*vec2(3.555556,2.);
  float x=p.x*.5625,y=p.y;
  float beat=floor(b*2.);
  float r=length(vec2(x,y));
  vec3 c=vec3(.003,.001,.008);
  float field=y-.235*cover;
  float mist=exp(-field*field*4.2-x*x*1.8);
  c+=air*(mix(vec3(.048,.037,.084),vec3(.123,.001,.023),warmth)*mist);
  if(air>.02){
    float dust=sparks(p,9.,time)+.48*sparks(p.yx,17.,-time*.64);
    c+=air*dust*vec3(.9,.3,.38)*(.16+mist*.6);
  }
  if(cover>.1){
    c+=vec3(.088,.001,.009)*exp(-7.*length(vec2(x-.33,field*.7)));
    c+=vec3(.026,.018,.04)*exp(-6.*length(vec2(x+.6,field)));
  }
  if(code>.5 && height>.001 && width>.001){
    float X=x/width,Y=y/max(.0001,height);
    float row=floor(uv.y*3.);
    float col=floor(uv.x*count);
    float phase=hash(vec2(col,row+beat));
    
    float h=1.,mask=0.,pink=0.,slats=0.;
    float bars=uv.x*count;
    float band=gate(uv.y*3.,.963);

    if(code<1.5){
      float xx=bars+(row==1.?-.16:.19)*(b+.2*sin(beat))+.35*row;
      float id=floor(xx);
      float j=hash(vec2(id,row+floor(b)));
      mask=gate(xx,density*(.58+.63*j))*band;
      pink=step(.82,fract(xx*2.45+.32))*accent+step(.89,j)*.62*accent;
      slats=1.;
    }else if(code<2.5){
      float block=mod(row+step(0.,x)+floor(b*2.),2.);
      float front=step(.34,block)*step(.3,abs(x));
      float hlines=gate(uv.y*17.,.84)*gate(bars,.936);
      mask=mix(gate(bars,.71),hlines,front);
      pink=accent*(1.-front)*(.63+.37*gate(uv.x*79.,.48));
      slats=1.;
    }else if(code<3.5){
      mask=gate(bars,.95+.034*sin(beat));
      pink=accent*step(.47,hash(vec2(col,beat)))*(.41+.55*gate(uv.x*count*4.,.45));
      slats=step(.2,accent);
    }else if(code<4.5){
      mask=max(gate(uv.y*5.+.5,.72)*gate(bars,.93),gate(bars+.31,.18));
      pink=accent*step(.59,phase);
      slats=1.;
    }else if(code<5.5){
      mask=step(.334,abs(y))*gate(bars,.936);
      pink=accent*step(.49,phase);slats=1.;
    }else if(code<6.5){
      mask=gate(bars,.76)*step(1.-density,abs(x)+.07*phase)*smoothstep(.0,.32,density);
      pink=.32*phase;
    }else if(code<7.5){
      float w=abs(fract((b-16.)*.21)*2.-1.)*2.-1.;
      float pos=(b<24.?w:-w);
      float d=abs((col+.5)/count*2.-1.-pos);
      mask=gate(bars,.92)*step(d,.36+.15*impact)*smoothstep(.0,.3,density);
      pink=accent*step(.43,phase);slats=1.;
    }else if(code<8.5){
      mask=count<1.1?1.:gate(bars,.585+.092*impact);
      pink=accent*(.6+.4*gate(uv.x*48.,.38));slats=1.;
    }else if(code<9.5){
      mask=gate(bars,.94)*band*step(.39,phase);
      pink=accent*step(.73,phase);slats=1.;
    }else if(code<10.5){
      mask=max(rect(x,.21),gate(uv.y*3.+.5,.061)*rect(x,.5+impact*.5));
      pink=accent*phase;
    }else if(code<11.5){
      float shift=floor(uv.x*count+.31*sin(b*1.47));
      float z=hash(vec2(shift,beat));
      float peak=sin(shift*.47-b*.74);
      float ht=.15+.43*(peak*.5+.5)+.33*z+.14*impact;
      mask=rect(Y,ht)*step(.074,z);
      pink=accent*step(.64,z);
      slats=1.;
    }else{
      mask=step(.29,abs(y))*gate(bars,density*(.52+.69*phase));
      h=.45+.38*sin(b*3.1+x*5.)+.3*impact;
    }
    mask*=rect(x,width)*rect(y,height);
    vec3 red=vec3(1.,.001,.021);
    vec3 lit=mix(red,vec3(1.,.74,.875),clamp(pink,0.,1.));
    float thin=gate(uv.x*145.,.68);
    lit*=1.-slats*(.073+.21*pink)*(1.-thin);
    lit*=1.-(.022+.14*pink)*gate(uv.y*110.,.33);
    c+=lit*mask*h*(.89+.135*impact);
  }
  if(tail>.0){
    c+=vec3(1.,.012,.012)*tail*(.17*exp(-y*y*6.)+.68*exp(-abs(y)*120.));
  }
  color=vec4(c,1.);
}`;
})();
