// Shared geometry for the fragment layers and the moving star field.
window.universe = /* glsl */ `
precision highp float;
precision highp int;
uniform vec4 uFrame,uSound,uSea,uArk,uDisk,uOrbit,uSpark,uLava,uNova,uLight;
uniform highp sampler2D uNoise;
const float PI=3.141592654;
const float TAU=6.283185307;
const float AR=16./9.;
float sat(float x){ return clamp(x,0.,1.); }
float sq(float x){ return x*x; }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,s,-s,c); }
float between(float a,float b,float c,float d,float t){return smoothstep(a,b,t)*(1.-smoothstep(c,d,t));}
vec4 noise4(vec2 p){
    vec2 a=floor(p),f=fract(p);
    return textureLod(uNoise,(a+.5+f*f*(3.-2.*f))/256.,0.);
}
float field(vec2 p){
    float z=0.; float k=.53;
    for(int i=0;i<6;i++){
        z+=k*noise4(p).r;
        p=mat2(1.72,1.196,-1.196,1.72)*p+3.23;
        k*=.515;
    }
    return z;
}
float n4(vec2 p){
    return dot(vec4(noise4(p).g,noise4(p*2.2).a,noise4(p*4.63).b,noise4(p*10.2).r),vec4(.55,.262,.125,.063));
}
float twist(float r) {
    return uOrbit.x+3.01*log(.28+r)+.18*sin(r*3.1)+.26*sin(uOrbit.x*1.1+r*2.);
}
float horizon(){return uSea.z+.045;}
vec2 focus(){
    float shift=smoothstep(321.,332.,uFrame.x);
    return vec2(0.,.042+.14*smoothstep(306.,320.,uFrame.x)-.36*shift);
}
`;

window.backdrop = /* glsl */ `
in vec2 uv;
out vec4 frag;
uniform highp sampler2D uVessel;

vec3 nebula(vec2 p,float time,float title) {
    // Rippling sheets of hydrogen, nearly dark between the stars.
    vec2 q = rot(-.36)*p;
    q.y+=.24+.064*sin(3.4*q.x)-.21*title;
    q.x-=.012*time;
    q.y+=.08*sin(.091*time);
    vec2 k=q*vec2(1.52,2.55)+vec2(10.6,7.9);
    vec4 w=noise4(k*1.09);
    k+=.61*(w.bg-.5);
    float f=field(k*2.2);
    float a=field(k*5.2+f*2.-.016*time);
    float detail=field(k*19.6+w.gr);
    float band=exp(-abs(q.y+.2*(w.r-.5)+.14*(a-.5))*4.6);
    float clumps=pow(sat(.87*f+.65*a+.35*detail-.33),3.2)*band;
    float lace=smoothstep(.44,.755,a*.52+detail*.48)*band;
    float rift=smoothstep(.41,.64,field(4.2*k+2.1)+.055*detail);
    vec3 col=vec3(.74,.125,.041)*clumps*(1.-rift*.83);
    col+=vec3(.33,.135,.055)*lace*(1.-rift*.7);
    col+=vec3(.068,.011,.012)*band;
    col+=vec3(.006,.011,.026)*(.75+1.6*f);
    return col;
}

vec3 diskLight(vec2 p) {
    // Inverse projection of the moving disc, matched to the spiral particles.
    vec2 q=rot(-uDisk.z)*(p-vec2(0.,uOrbit.y))/uDisk.w;
    vec2 st=q; st.y/=max(.035,uDisk.y);
    st/=max(.26,1.-.127*st.y);
    float r=length(st);
    float angle=atan(st.y,st.x)-twist(r);
    vec2 z=rot(-uOrbit.x*.84)*st;
    float f=field(z*3.1+1.83);
    float h=field(z*13.2+f*.7);
    float j=field(z*46.1);
    float clouds=sat(f*.67+h*.49+j*.41-.32);
    float filaments=clouds*clouds*3.;
    float spiral=angle*5.+(f-.5)*1.4+(h-.5)*.91;
    float arm=pow(max(0.,cos(spiral)),8.)+.39*pow(max(0.,cos(spiral*2.+1.86)),10.);
    float dust=smoothstep(.22,.72,h*.48+j*.52);
    float bulge=length(q*vec2(1.,1.16));
    float r0=(.83+f*.27)*bulge/(.98+.12*uSpark.w);
    float gas=(.37+arm*.69)*exp(-.92*r)*filaments*(.28+1.36*dust);
    vec3 c=vec3(.77,.107,.025)*gas;
    c+=vec3(.38,.059,.012)*exp(-1.47*r)*(.31+filaments);
    c+=vec3(1.,.232,.029)*exp(-4.65*r0)*(.61+filaments)*uOrbit.z;
    c+=vec3(1.5,.92,.33)*exp(-7.3*r0)*uOrbit.z*1.48;
    c+=vec3(1.6,1.33,.91)*exp(-19.*r0*r0)*uOrbit.z;
    c*=mix(vec3(1.),vec3(1.,.18,.1),uOrbit.w);
    return c;
}

vec3 sun(vec2 p) {
    vec2 q=p-focus();
    float r=length(q);
    float t=uNova.y;
    float angle=atan(q.y,q.x);
    float still=uLight.x;
    vec2 radial=vec2(angle*5.,r*.6-t*.34);
    float ray=n4(radial+55.);
    ray=mix(ray,n4(vec2(atan(-q.y,-q.x)*5.,radial.y)+7.4),smoothstep(1.5,2.1,abs(angle)));
    vec2 adv=rot(.043*t)*q*3.5;
    float f=field(adv+2.1-.07*t);
    float wisps=field(adv*3.8+.13*t+f*1.9);
    float gas=sat(.94*f+.84*wisps-.35);
    float light=1.+.26*uSpark.w+.36*uLight.y;
    float corona=uNova.z*light;
    float h=r/max(.04,corona);
    float v=h*(1.+.23*(f-.5)+.155*(wisps-.5)+.083*(ray-.5));
    float glaze=exp(-2.33*v)*gas;
    float streak=pow(sat(ray*1.48-.15),5.)*exp(-1.8*r);
    float petal=field(q*(6./(r+.08))-.24*t);
    vec3 c=vec3(1.6,.24,.057)*glaze*4.5+vec3(.53,.17,.047)*streak*light;
    c+=vec3(1.48,.55,.14)*exp(-2.*v*v)*1.84;
    c+=vec3(1.85,1.35,.91)*exp(-2.42*v*v)*2.18;
    c+=vec3(.51,.116,.034)*exp(-1.64*r)*pow(sat(.9*gas+.6*petal+.36*ray-.27),4.)*(1.-still*.83);
    float flare=exp(-9.*abs(q.y)/(.54+corona)-1.1*abs(q.x));
    c+=vec3(.23,.057,.008)*flare*(.4+1.7*uLight.y);
    c+=vec3(.25,.026,.006)*gas*gas*exp(-1.55*r);
    return c*mix(vec3(1.,.32,.33),vec3(1.),smoothstep(1.4,5.,t));
}

void main() {
    vec2 p=(uv*2.-1.)*vec2(AR,1.);
    float t=uFrame.x,title=uFrame.w;
    vec3 col=vec3(0.);
    if(uLava.x<1. && uDisk.x<1.){
        float plane=horizon();
        float a=(title==1.)?t*.17:t;
        float base=uArk.w*(1.-uNova.x*.94);
        vec3 space=nebula(p,a,title)*(.057+base);
        if(title==1.) space*=mix(.29,1.32,smoothstep(.06,1.12,length((p-vec2(0.,.38))*vec2(1.,1.65))));
        col=space;
        if(uSea.x>0.){
            vec3 sea=ocean(p-vec2(0.,uSea.z),uSea.w,uSea.y,uSpark.w);
            float up=smoothstep(plane,plane+.26,p.y);
            sea+=space*up;
            float dh=p.y-plane;
            float scatter=exp(-max(0.,dh)*4.5-abs(p.x)*2.3);
            float sky=field(vec2(p.x*3.4,dh*9.)+vec2(-uSea.w*.016,3.42));
            sea+=vec3(.39,.095,.014)*scatter*sky*up*(.34+uSea.y);
            col=mix(space,sea,uSea.x);
        }
    }
    if(uDisk.x>0.){
        float oceanCut=mix(1.,smoothstep(horizon()-.12,horizon()+.03,p.y),uSea.x);
        vec3 galaxy=diskLight(p);
        col=col*(1.-uDisk.x)+galaxy*uDisk.x*oceanCut;
    }
    if(uLava.x>0.) {
        float lt=t-203.382;
        vec2 z=p/(1.+.012*uLava.z);
        vec3 c=magma(z,lt,uLava.y,uSpark.w);
        c*=uLava.w*(.87+.17*uSpark.w);
        c+=uLava.z*vec3(.72,.21,.075)*(.24+.84*c.r);
        col=mix(col,c,uLava.x);
    }
    if(uNova.x>0.){
        vec3 flare=sun(p);
        float cutoff=mix(1.,smoothstep(horizon()-.11,horizon()+.05,p.y),uSea.x);
        col=col*(1.-uNova.x*.60)+flare*uNova.x*cutoff;
    }
    if(uArk.x>0.){
        vec2 q=p-vec2(uArk.y,horizon()-.004);
        q=rot(.005*sin(uSea.w*1.13))*q/uArk.z;
        q.y+=.0027*sin(uSea.w*1.57);
        vec2 texCoord=vec2(q.x+.5,1.-(q.y+.043)*2.5);
        if(all(greaterThanEqual(texCoord,vec2(0.))) && all(lessThanEqual(texCoord,vec2(1.)))){
            vec2 dx=vec2(2.,-5.)/(uFrame.z*uArk.z);
            vec4 tex=textureGrad(uVessel,texCoord,vec2(dx.x,0.),vec2(0.,dx.y));
            float mask=tex.a*uArk.x*smoothstep(-.026,.006,q.y+.014*noise4(p*vec2(210.,1012.)+uSea.w).r);
            col=mix(col,tex.rgb+min(col*.022,vec3(.064,.016,.005)),mask);
        }
    }
    frag=vec4(max(vec3(0.),col),1.);
}
`;

