/* The LED wall. These are cuts on the studio recording's beat grid. */
(() => {
"use strict";
const {floor,min,max,sin}=Math;
function smooth(x){x=min(1,max(0,x));return x*x*(3-2*x);}
// The live wall changes scale between the riff, the two choruses and the break.
// Each row of the large shutters is seven switches, read from left to right.
const banks=[
  [127,127,127], [99,65,99], [56,60,30], [96,96,64],
  [127,127,127], [112,112,112], [31,15,15], [0,0,1],
  [0,0,0], [96,64,64], [127,127,127], [60,28,31],
  [127,127,127], [65,65,65], [8,8,8], [0,0,0]
];
function wideWall(shot,b,a){
  const m=b%16, k=b%8, i=floor(m);
  let code=0, count=0, height=1, width=1, density=1, accent=0, switches=0;
  function blocks([top,mid,low],light,fill=.84){
    code=14;count=7;switches=(top<<14)|(mid<<7)|low;accent=light;density=fill;
  }
  if(shot===1){
    // 00:19–00:32. Three offset ranks of narrow shutters, then one solid band.
    if(m<9){
      code=13; count=31; density=m<1||i===4?.88:.44;
      accent=[.26,.82,.88,.64,.13,.78,.48,.1,.88][i];
      height=1-.66*smooth(m-8);
    }else{
      code=3; count=1; height=.34;
      accent=[.27,.8,.09,.78,.9,.05,.28][i-9];
      width=1-.86*smooth((m-(b<16?11.8:11.1))/(b<16?2.12:1.39));
      if(m>(b<16?14.8:13.15))width=0;
      if(b>31.42){width=smooth((b-31.42)*2);height=.07;accent=1;}
    }
  }else if(shot===4||shot===12){
    // 01:00 and 02:25. Top/bottom, center stripe, wings, blackout.
    if(b>=16){
      blocks(banks[i], [.15,.84,.12,.87,.26,.46,.2,.05,.05,.74,.86,.16,.61,.25,.07,0][i]);
      if(shot===12&&i<7)switches=(switches>>7)|((switches&127)<<14);
    }else if(k<1){
      code=4;count=7;accent=.32;width=.52+.48*smooth(k*2);
    }else if(k<3){
      blocks([127,0,127],k<2?.36:.06,.96);
    }else if(k<5){
      code=3;count=1;height=.34;accent=shot===4?.76:.36;
    }else if(k<6)blocks([42,119,42],.18);
    else if(k<7)blocks([99,99,99],shot===4?.9:.45);
  }else if(shot===7||shot===8||shot===11){
    // The studio recording repeats this section. Change the starting bank
    // on the extra phrases but keep the broad columns and the central opening.
    const v=(b+(shot===7?0:shot===8?8:16))%32;
    if(v<4){
      code=8;count=v<1?7:v<2?3:5;accent=v<1?.54:.98;
      height=.34+.66*smooth((v-.55)*2);
    }else if(v<7)blocks(v<5?[42,85,42]:[127,127,127],v<5?.77:.24);
    else if(v<9){code=3;count=v<8?5:1;accent=v<8?.1:.51;}
    else if(v<12)blocks([8,8,8],.04);
    else if(v<16){code=8;count=5;accent=.13;}
    else if(v<18)blocks(v<17?[62,62,62]:[119,119,119],.04,.98);
    else if(v<21){code=10;count=5;accent=v<19?.07:.76;}
    else if(v<24){code=v<23?3:4;count=3;accent=.74;}
    else {
      const patterns=[[99,127,99],[99,0,0],[0,0,99],[99,0,28],[0,119,0],[0,127,0],[0,127,0],[127,0,0]];
      blocks(patterns[floor(v)-24],v<25||v>=29&&v<31?.77:.24,.98);
    }
    if(b>31.4)height*=1-.98*smooth((b-31.4)/.6);
  }else if(shot===9){
    // 01:56–02:10. A stepped trace leaps to full height on the accents.
    code=15;count=25;accent=.47;
    height=.012+.19*smooth(b*.39);
    for(const hit of [8,16,19.5,25,28,29]){
      height=max(height,smooth((b-hit+.22)*4.8)*(1-smooth((b-hit-.12)*1.9)));
    }
    if(b>29.5)width=1-.94*smooth((b-29.5)/1.65);
    if(b>31){height=.27+.73*smooth(b-31);width=.06+.94*smooth(b-31);}
  }else if(shot===10){
    code=3;count=6;
    if(b<16)height=1-.66*smooth((b-4)*.78);
    else if(b<23)code=5;
    else if(b<30){
      code=13;count=29;density=floor(b)===24?1:.38+.1*a.pulse;
    }
    if(b>30.5)height=1-smooth((b-30.5)*2);
  }
  return {code,width,height,count,density,accent,switches};
}
window.wallCues=function(shot,b,a,wide=false){
  if(wide)return wideWall(shot,b,a);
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
precision highp int;
in vec2 uv;
out vec4 color;
uniform float time;
uniform float aspect;
uniform float code;
uniform float width;
uniform float height;
uniform float count;
uniform float density;
uniform float accent;
uniform float switches;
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
  // Keep shutters aligned across the entire wall, sparks in world space.
  vec2 p=(uv-.5)*vec2(aspect*2.,2.);
  float x=uv.x*2.-1.,y=p.y;
  float lattice=aspect>2.?3.:1.;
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
      pink=accent*(1.-front)*(.63+.37*gate(uv.x*79.*lattice,.48));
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
      pink=accent*(.6+.4*gate(uv.x*48.*lattice,.38));slats=1.;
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
    }else if(code<12.5){
      mask=step(.29,abs(y))*gate(bars,density*(.52+.69*phase));
      h=.45+.38*sin(b*3.1+x*5.)+.3*impact;
    }else if(code<13.5){
      // Narrow, staggered shutters. Alternate horizontal grilles and verticals.
      float z=hash(vec2(col+step(.5,row)*3.,beat));
      float rank=hash(vec2(floor(col/4.),row+beat));
      float on=step(1.-density,mix(phase,z,.53));
      float grille=step(.68,density)*step(.2,rank);
      mask=mix(on*gate(bars,.58+.4*z),gate(uv.y*12.,.71),grille)*band;
      if(count<30.&&b>=23.&&b<28.&&floor(b)!=24.)mask*=step(.333,abs(y));
      if(b>28.)h*=.49+.4*impact;
      pink=accent*(1.-grille)*step(.31,phase);
      slats=1.;
    }else if(code<14.5){
      int pos=int(row)*7+6-int(col);
      mask=float((int(switches)>>pos)&1)*gate(bars,density)*band;
      pink=accent*step(.5,mix(phase,hash(vec2(col,floor(b))),.61));
      slats=1.;
    }else{
      // The center column grows first; late hits spread towards the wings.
      float dist=abs((col+.5)/count*2.-1.);
      float center=1.-smoothstep(.04,.52,dist);
      float ramp=smoothstep(16.,25.,b);
      float crest=mix(.64+.34*phase,.16+.78*center+.16*phase,ramp);
      if(b>=27.&&b<30.)crest=.35+.63*dist;
      float rise=.08+.19*sin(b*2.+col*.7);
      float amp=height*crest+rise*.22*smoothstep(15.,18.,b);
      mask=rect(y,max(.008,amp))*step(.04,phase);
      pink=accent*step(.62,phase);
    }
    if(aspect>2.){
      // Stripes belong to the illuminated cells, not to the black gaps.
      float stripe=hash(vec2(floor(uv.x*79.),beat));
      if(code>2.5&&code<3.5){
        if(count==1.)mask=1.;
        pink=accent*step(.47,stripe);
      }else pink*=.62+.56*stripe;
    }
    mask*=rect(x,width)*rect(y,height);
    vec3 red=vec3(1.,.001,.021);
    vec3 lit=mix(red,vec3(1.,.74,.875),clamp(pink,0.,1.));
    float thin=gate(uv.x*145.*lattice,.68);
    lit*=1.-slats*(.073+.21*pink)*(1.-thin);
    lit*=1.-(.022+.14*pink)*gate(uv.y*110.,.33);
    c+=lit*mask*h*(.89+.135*impact);
  }
  if(tail>.0){
    float gap=aspect>2.?y+.95:y;
    c+=vec3(1.,.012,.012)*tail*(.17*exp(-gap*gap*6.)+.68*exp(-abs(gap)*120.));
  }
  color=vec4(c,1.);
}`;
})();
