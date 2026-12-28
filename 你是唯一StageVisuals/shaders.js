(() => {
  'use strict';
  const common = `#version 300 es
precision highp float;
precision highp int;
uniform vec4 time, scene, music;
uniform vec2 light;
uniform sampler2D chart, noiseMap;
uniform vec2 resolution;
const float aspect = 16.0/9.0;
const float tau = 6.28318531;
const vec2 screen = vec2(aspect,1.);
float sq(float x) { return x*x; }
float sat(float x) { return clamp(x,0.,1.); }
float falloff(float a,float b,float x) {return 1.-smoothstep(a,b,x);}
mat2 turn(float a) {
    float c=cos(a), s=sin(a);
    return mat2(c,s,-s,c);
}
float peak(vec3 c) { return max(max(c.r,c.g),c.b); }
vec2 coord(vec2 p) {return p/screen+.5;}
vec3 palette(vec2 p) {
    vec2 q = coord(p);
    return textureLod(chart,vec2(q.x,1.-q.y),0.).rgb;
}
// Separate colour from intensity so even the pale areas diffract into saturated lights.
vec3 tint(vec3 c) {
    float s = peak(c);
    c = max(vec3(.012), c - min(c.r,min(c.g,c.b))*.86);
    c = c/max(.1,peak(c));
    return mix(c*c*c, c, .12 + .19*s);
}
vec3 jewels(float h) {
    vec3 c = .5+.5*cos(tau*(h+vec3(0.,.67,.33)));
    return c*c*vec3(1.18,.93,1.12)+.014;
}
// The cover uses two curved ribbons that leave the centre clear for the title.
float ribbon(float x) {
    return .59*sin(x*1.91)+.054*sin(x*6.8)-.022;
}
vec3 ice(float x) {
    return mix(mix(vec3(.014,.59,1.),vec3(.18,.07,.88),smoothstep(-.65,.08,x)),
               vec3(1.,.095,.53),smoothstep(.05,.72,x));
}
`;
  const quad = common + `
out vec2 uv;
void main(){
    vec2 a=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
    uv=a;
    gl_Position=vec4(a*2.-1.,0.,1.);
}`;

  const sky = common + `
in vec2 uv;
out vec4 color;
float noise(vec2 p) {
    vec2 u=fract(p);
    u=u*u*(3.-2.*u);
    return textureLod(noiseMap,(floor(p)+u+.5)/256.,0.).r;
}
float clouds(vec2 p) {
    mat2 m=mat2(1.64,-1.19,1.19,1.64);
    float a=.5*noise(p);
    p=m*p;
    a+=.26*noise(p);
    p=m*p;
    a+=.13*noise(p);
    p=m*p;
    return a+.07*noise(p)+.04*noise(m*p);
}
void main() {
    vec2 p=(uv-.5)*screen;
    float t=time.x;
    vec3 sum=vec3(0.);
    if(scene.w>.5) {
        float ridge=ribbon(p.x);
        float taper=smoothstep(.12,.64,abs(p.x));
        float y=p.y - ridge*.66;
        vec2 c=vec2(p.x*3.8,y*6.);
        float mist=clouds(c+29.);
        float twist=clouds(c*1.86+mist*2.3);
        float filament=exp(-sq((y+.19*(mist-.5)-.11*sin(5.7*p.x))/.115));
        float cloud=exp(-sq(y/.36))*(.15+1.65*mist*mist);
        vec3 hue=ice(p.x+.36*(twist-.5));
        sum=vec3(.002,.005,.026)+vec3(.012,.018,.073)*cloud;
        sum+=hue*(.025+cloud*.18+filament*.51)*(.08+2.*taper)*pow(twist,2.3);
        sum+=vec3(.28,.035,.52)*clouds(p*3.85-18.)*pow(abs(p.y-.23*p.x),2.)*.9;
        sum+=vec3(.012,.039,.15)*exp(-sq((p.y+.27)/.115)-sq((p.x-.1)/.46));
    } else {
        float n=clouds(vec2(3.3,4.7)*p+vec2(sin(t*.26),t*.13));
        if(scene.x>0.) {
            float h=uv.y;
            float v=clouds(vec2(p.x*9.,h*1.5+t*.14)+n*.5);
            float band=exp(-sq((p.x-.11*sin(.37*time.y))/.34));
            float blue=smoothstep(-1.,3.,time.y);
            vec3 ink=vec3(.0009,.002,.007);
            ink+=vec3(.005,.081,.22)*pow(v,2.7)*h*(.35+band*1.3);
            ink+=vec3(.011,.024,.098)*(0.09+music.x*.16+music.w*.44)*blue*(1.-h);
            sum+=ink*scene.x;
        }
        if(scene.y+scene.z>0.) {
            vec2 q=p+.094*vec2(n-.5,clouds(p*6.+t*.1)-.5);
            vec3 c=palette(q);
            float lum=peak(c);
            vec3 hue=tint(c);
            float haze=pow(lum,5.05)*(.14+1.12*n*n);
            float core=exp(-sq(p.x/.31)-sq((p.y-.29)/.34));
            sum+=scene.y*(vec3(.002,.002,.012)+hue*haze*(.23+.46*uv.y)
                      +core*(vec3(.048,.032,.089)+hue*.24)*(.25+.8*n));
            vec2 w=p-vec2(0.,.08);
            vec2 v=turn(.12*sin(.54*time.z)-.27*length(w))*w;
            float u=clouds(v*5.5+vec2(.2,-.19)*time.z+1.7*n);
            float hub=exp(-sq(v.x/.31)-sq(v.y/.22));
            sum+=scene.z*(vec3(.0012,.0018,.009)+hue*haze*(.12+u*.64)
                    +hub*(.02+hue*.28)*(.36+1.3*u));
        }
    }
    color=vec4(sum,1.);
}`;

  // A quad for each grain, flare, strand or disc. Positions use screen heights.
  // Two seeds per particle and a shared seed per emitter keep the motion reversible.
  const particles = common + `
layout(location=0) in vec4 a;
layout(location=1) in vec4 b;
layout(location=2) in vec4 group;
uniform int layer;
out vec2 local;
flat out vec3 radiance;
flat out vec4 shape;
flat out float variant;
float smoothPulse(float t) {
    float p=sin(t);
    return p*p*p*p;
}
vec3 cold(float x) {
    if(x<.42) return vec3(.008,.94,1.2);
    if(x<.67) return vec3(.01,.34,1.25);
    if(x<.81) return vec3(.022,1.,.54);
    if(x<.90) return vec3(1.16,.023,.28);
    if(x<.94) return vec3(.40,.054,1.);
    return vec3(1.,.62,.55);
}
void main() {
    vec2 p=vec2(0.);
    float t=time.x;
    float bright=1., diameter=.004, softness=.3, ring=0., stretch=1., angle=0.;
    vec3 hue=vec3(1.);
    // kind 0 = grain, 1 = out-of-focus lens, 2 = diffraction, 3 = tapered thread
    float kind=0.;
    float twinkle=mix(.36,smoothPulse(t*(1.42+b.y*2.4)+b.x*13.),light.y);
    float glow=.60+.39*sin(t*(1.11+b.z*2.1)+a.z*41.);
    float flare=1.+music.y*.48;
    variant=b.x;
    if(layer<=2) {
        // The trails widen towards their source. Each diverging strand has
        // a faint continuous core and hundreds of differently focused drops.
        float fall=time.y;
        float clock=fall*(.058+group.w*.053)+group.y;
        float ph=fract(clock);
        float drift=.04*sin(fall*.39+group.y*10.);
        float center=(group.x-.5)*1.99 + drift;
        if(group.w<.37)center+=.073*sin(3.3*center+fall*.31);
        float reach=.22+.77*group.z;
        float tip=.58-reach*(.38+.75*ph);
        float fade=smoothstep(.0,.2,ph)*falloff(.69,1.,ph);
        float lean=(group.w-.5)*.19;
        float span=.21+.51*group.w;
        float width=.004+.018*sq(group.y);
        float head=(.79+.48*sin(13.*group.x+fall*.48))*(1.+2.5*exp(-sq((center-.21*sin(fall*.38))/.18)));
        hue=cold(group.w);
        if(layer==0) {
            float f=fract(a.x-fall*(.05+.12*a.w));
            float dy=f*span;
            float slant=sin(group.w*13.+dy*10.+fall*.48);
            p=vec2(center+lean*dy+.008*slant,tip+dy);
            p.x+=(a.y+a.z+b.x-1.5)*width*(.46+3.*f);
            bright=(.32+twinkle*1.8)*fade*head*falloff(.29,1.,f)*smoothstep(.0,.14,f);
            diameter=.0016+sq(b.w)*.0068;
            stretch=1.2+2.4*b.z;
            if(b.y<.12) {
                diameter*=3.4;
                bright*=.16;
            }
            if(a.w>.94) hue=mix(hue,vec3(.96,.95,1.),.59);
            angle=-lean;
        } else if(layer==1) {
            float f=b.x;
            float len=span*(.38+.56*a.w);
            p=vec2(center+lean*len*.5+(a.x-.5)*width*1.56,tip+len*.5+f*.1);
            diameter=(.0025+.031*sq(a.z))*(.57+group.w);
            stretch=len/diameter;
            angle=-lean+(b.w-.5)*.049;
            kind=3.;
            bright=fade*head*(.11+.42*sq(a.w))*falloff(.08,.98,f);
        } else {
            float f=fract(a.y-.032*fall*(.69+1.63*b.y));
            p=vec2((a.x-.5)*1.98+.021*sin(fall*.38+a.z*tau),.59-.91*f);
            diameter=.011+.068*pow(a.z,3.2);
            stretch=1.25+1.74*a.w;
            hue=cold(b.z);
            bright=(.25+glow*1.28)*smoothstep(0.,.24,f)*falloff(.37,1.,f);
            angle=.073*sin(fall*.67+a.w*40.);
        }
        bright*=scene.x*(.75+music.z*.44+music.x*.27);
    } else if(layer==3) {
        // Suspended flecks spill away from the waterfall in slow eddies.
        float z=.48+1.65*group.z+.25*a.w;
        float phase=time.y*(.021+.031*b.w);
        float f=fract(a.x+phase);
        float gx=(group.x-.5)*1.98+.13*sin(time.y*.31+tau*group.z);
        float gy=.46-.71*group.y+.11*cos(group.w*13.+time.y*.39);
        float spiral=group.x*9.+f*5.3;
        vec2 v=vec2(.055*sin(spiral)+.115*(a.y+a.z-1.),.53*(.5-f)+.094*(a.w-.5));
        p=vec2(gx,gy)+turn(.21*sin(time.y*.25+group.y*7.))*v/z;
        float pulse=sq(sin(t*.51+group.y*27.));
        bright=(.29+2.4*twinkle)*(.25+.93*pulse)*sin(f*3.14159);
        diameter=(.0015+.0055*sq(b.w))/z;
        stretch=.8+.96*b.y;
        angle=spiral+time.y*.5;
        hue=mix(vec3(.39,.54,1.),vec3(1.,.31,.52),group.w);
        hue=mix(hue,vec3(1.,.82,.64),b.z);
        if(b.w>.966) {
            kind=1.;diameter*=1.73;
            ring=.37;softness=.27+.58*a.z;bright*=.45;
        }
        bright*=scene.x*(.78+.43*music.z+music.y*.36);
    } else if(layer<=6) {
        // Refraction. The camera stays still while the droplets pass the focal plane.
        float speed=.086+.153*b.w;
        float f=fract(a.y-t*speed/1.52);
        float z=.55+1.2*a.w;
        p=vec2((a.x-.5)*2.15+.026*sin(a.z*37.+.57*t),1.52*(f-.5));
        vec3 c=palette(p);
        vec3 tintHere=tint(c);
        float lum=peak(c);
        float core=exp(-sq(p.x/.42)-sq((p.y-.34)/.5));
        float density=.14+.82*sq(lum)+.68*core;
        float flicker=1.+.23*sin(t*2.5+b.z*34.);
        float grad=smoothstep(-.63,.32,p.y);
        hue=jewels(b.x);
        if(a.z<.22) hue=vec3(1.,.64,.43);
        if(a.z>.73) hue=vec3(.98,.24,.62);
        if(a.z>.88) hue=vec3(.18,.84,1.);
        hue=mix(hue,tintHere,.17+.36*a.w);
        if(layer==4) {
            diameter=(.0025+.013*sq(b.y))/z;
            bright=(.44+1.87*twinkle+music.y*.31);
            hue=mix(hue,vec3(1.),.38*b.w);
            if(b.y>.65 && a.z>.74){kind=1.;ring=.41;softness=.26;}
        } else if(layer==5) {
            kind=1.;
            diameter=(.007+.048*pow(b.y,2.46))/z;
            softness=.037+.33*sq(a.w)+.13*sq(b.z);
            ring=.19+.73*sq(b.z);
            bright=(.34+1.74*sq(b.z))*(.6+.75*glow)*flicker;
            hue=mix(hue,jewels(b.x),.62*b.z);
            if(b.y>.955){
                diameter*=1.24;softness=.24+.74*b.x;
                bright*=.42;
            }
        } else {
            kind=2.;
            angle=b.y*3.+t*.14;
            diameter=.024+.111*sq(b.w);
            bright=pow(twinkle,3.)*flare*2.6;
            hue=mix(hue,vec3(.77,.9,1.),.34);
        }
        bright*=density*(.26+grad*.74)*scene.y*(.88+.3*music.x+.37*music.w);
    } else if(layer<=9) {
        // Free flight. Analytic depth is periodic, with zero opacity at both
        // ends, so no simulation state or warm-up is required after a seek.
        float clock=time.z;
        float f=fract(a.z-clock*(.058+.073*group.w+.013*b.z));
        float z=.11+f*3.35;
        float r=.112+sq(group.y)*1.63;
        float phi=tau*group.x+clock*.053+1.8*group.y;
        vec2 cluster=r*vec2(cos(phi)*1.22,sin(phi)*.83);
        vec2 scatter=vec2(a.x+b.w-1.,a.y+b.x-1.);
        vec2 v=cluster+turn(phi+f*4.3)*scatter*vec2(.22+.24*group.z,.096+.18*group.z);
        v=turn(.36*length(v)+.19*sin(clock*.31+f*tau))*v;
        if(layer==9) v=(a.xy-.5)*vec2(2.,1.26);
        p=v*(1.+.39*time.w)/z+vec2(.024*sin(clock*.67),.091+.046*cos(clock*.43));
        vec3 c=palette(p);
        float lum=peak(c);
        hue=tint(c);
        float gate=smoothstep(.0,.072,f)*falloff(.76,1.,f);
        float glint=pow(twinkle,2.);
        float matte=.14+1.16*sq(lum);
        if(layer==7) {
            diameter=(.002+.012*pow(b.y,3.))/z;
            hue=mix(hue,vec3(1.,.86,.92),.03+.51*a.w);
            bright=(.32+2.52*glint)*(.53+.56*b.z);
            if(b.y>.972) {
                kind=1.;diameter*=1.36;ring=b.x;
                softness=.24+b.z*.69;
                bright*=.57;
            }
        } else if(layer==8) {
            diameter=(.009+.044*sq(b.y))/z;
            hue=mix(hue,jewels(b.z),.26*a.w);
            hue=mix(hue,vec3(1.),.22*b.w);
            kind=1.;
            softness=.055+.79*pow(b.z,3.);
            ring=.35+.91*a.w;
            bright=(.14+.64*sq(glow))*mix(.64,1.,f);
        } else {
            diameter=(.023+.109*sq(b.y))/z;
            kind=2.;angle=b.z*3.+clock*.08;
            hue=mix(hue,vec3(.72,.86,1.),.47);
            bright=2.6*pow(glint,2.)*flare;
        }
        bright*=scene.z*matte*gate*(.82+music.x*.3+music.w*.43);
    } else {
        // Midnight sky on the cover. Depth, focus and colour vary along the arc.
        float x=(a.x-.5)*2.1+.013*(sin(b.y*34.+t*.24)-sin(b.y*34.));
        float scatter=a.y+a.z+group.z-1.5;
        float ridge=ribbon(x)*.66+.095*sin(5.7*x);
        float y=ridge+scatter*(.09+.35*sq(group.w));
        if(group.y<.42)y=(a.y-.5)*1.24;
        y+=.027*(sin(a.z*19.+t*(.21+b.x*.18))-sin(a.z*19.));
        p=vec2(x,y+.071*sin(x*9.+group.y*10.));
        float edge=smoothstep(.23,.82,length(p*vec2(1.,1.55)));
        float arc=exp(-sq((y-ridge)/.19));
        hue=mix(ice(x+.38*(b.x-.5)),vec3(1.,.86,.86),sq(b.y));
        if(a.w<.15)hue=vec3(1.,.39,.13);
        if(a.w>.82)hue=vec3(.15,.88,1.);
        if(layer==10){
            diameter=.0012+.0062*pow(b.z,3.);
            bright=.12+1.4*pow(b.w,3.);
        } else if(layer==11) {
            kind=1.;
            diameter=.006+.098*pow(b.z,5.);
            softness=.09+.84*sq(a.w);
            ring=.16+.63*b.x;
            bright=(.09+.74*sq(b.y))*(.29+arc*.73);
            if(b.z>.92)bright*=.48;
        } else {
            kind=2.;angle=.23*(b.x-.5);
            diameter=.03+.144*pow(b.w,3.);
            bright=.26+2.2*sq(a.w);variant=.9;
            hue=mix(hue,vec3(1.),.34);
        }
        float sparkle=sin(t*(.38+.69*b.x)+group.x*23.);
        bright*=(.07+edge*(.57+.78*arc))*(.95+sparkle*(kind==1.?.16:.47));
    }

    vec2 vertex=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.;
    float pixel=1./resolution.y;
    if(kind<.5) {
        float old=diameter;
        diameter=max(diameter,3.6*pixel);
        bright*=min(1.,sq(old/diameter));
    }
    local=vertex;
    vec2 pos=p+turn(angle)*(vertex*vec2(1.,stretch)*diameter*.5);
    gl_Position=vec4(pos*2./screen,0.,1.);
    radiance=hue*bright;
    shape=vec4(kind,softness,ring,diameter/pixel);
}`;

  const grain = common + `
in vec2 local;
flat in vec3 radiance;
flat in vec4 shape;
flat in float variant;
out vec4 color;
void main(){
    vec2 p=local;
    float r2=dot(p,p);
    float r=sqrt(r2);
    vec3 c=radiance;
    if(shape.x<.5) {
        float kernel=exp2(-6.3*r2)+1.46*exp2(-21.*r2);
        c*=kernel*falloff(.73,1.,r);
    } else if(shape.x<1.5) {
        // Lens discs. Keep a bright fine rim and a slightly separated
        // blue edge as the foreground falls out of focus.
        float blur=max(1.47/shape.w,shape.y);
        float rim=shape.z;
        float radius=.79-.12*shape.y;
        float dist=r-radius;
        float edge=exp2(-sq(dist/(.025+blur*.47)));
        float fill=falloff(-blur,blur,dist);
        float inner=exp2(-sq((dist+.15)/(.045+blur*.6)));
        float ab=.037*rim;
        vec3 edgeColor=vec3(1.+p.x*ab*5.,1.,1.-p.x*ab*6.);
        c*=((.81-rim*.46)*fill+edge*edgeColor*rim*.93+.16*rim*inner+.24*exp2(-7.*r2))
            *falloff(.87,1.,r);
    } else if(shape.x<2.5) {
        // Three-ray and four-ray pin lights have long, narrow tails.
        float line=min(abs(p.x),abs(p.y));
        if(variant<.47) {
            line=abs(p.x)*.8660254;
            line=min(abs(line+.5*p.y),p.y>0.?abs(p.x):1.);
        }
        float w=.014+.6/shape.w+.038*exp2(-18.*r);
        float rays=exp2(-line/w)*sq(1.-min(1.,r));
        float core=exp2(-130.*r2)+.22*exp2(-23.*r2);
        c*=3.8*core+1.8*rays;
    } else {
        float f=.5+.5*p.y;
        float taper=.081+.82*f;
        float d=p.x/taper;
        float v=(.29*exp2(-4.*d*d)+.82*exp2(-24.*d*d));
        c*=v*smoothstep(.0,.14,f)*falloff(.21,1.,f);
    }
    color=vec4(c,1.);
}`;
  const blur = common + `
in vec2 uv;
out vec4 color;
uniform sampler2D source;
void main() {
    vec2 k=1./vec2(textureSize(source,0));
    vec2 d=k*.93;
    vec3 c=texture(source,uv).rgb*4.;
    c+=texture(source,uv+d).rgb+texture(source,uv-d).rgb;
    c+=texture(source,uv+vec2(-d.x,d.y)).rgb+texture(source,uv+vec2(d.x,-d.y)).rgb;
    color=vec4(c*.125,1.);
}`;
  const lens = common + `
in vec2 uv;
out vec4 color;
uniform sampler2D source, bloom1, bloom2, bloom3, bloom4, bloom5;
void main() {
    vec2 p=(uv-.5)*screen;
    vec3 a=texture(source,uv).rgb;
    vec3 b=texture(bloom1,uv).rgb*.135+texture(bloom2,uv).rgb*.185;
    b+=texture(bloom3,uv).rgb*.27+texture(bloom4,uv).rgb*.42+texture(bloom5,uv).rgb*.62;
    vec3 c=a+b*(.81+.14*music.x+.23*music.w-.41*scene.y-.18*scene.z);
    if(scene.w>.5) {
        c*=.89-.57*exp(-sq(p.x/.42)-sq((p.y-.036)/.19));
    }
    float vignette=1.-.59*dot(uv-.5,uv-.5)*1.65;
    c*=vignette;
    // Compress bright overlaps, keeping the hue in the halo and a white core.
    c=max(c,vec3(0.));
    c=mix(c,vec3(peak(c)),.17*smoothstep(1.6,6.,peak(c)));
    c=1.-exp(-c*1.17);
    c=pow(c,vec3(.62+.026*scene.w+.023*scene.y));
    float luma=dot(c,vec3(.25,.58,.17));
    c=mix(vec3(luma),c,1.07+.17*scene.y+.12*scene.z);
    float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    c+=(dither-.5)*.013;
    color=vec4(c*light.x,1.);
}`;
  window.stageShaders={quad,sky,particles,grain,blur,lens};
})();
