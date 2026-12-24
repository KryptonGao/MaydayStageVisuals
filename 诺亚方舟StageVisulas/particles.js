// Reproducible trajectories. Each star has three sets of independent random attributes.
window.dustVertex = /* glsl */ `
layout(location=0) in vec4 a;
layout(location=1) in vec4 b;
layout(location=2) in vec4 c;
uniform int uLayer;
out vec3 light;
out float blur;
out float glint;
void put(vec2 p, float width, vec3 color, float defocus, float shine){
    gl_Position=vec4(p.x/AR,p.y,0.,1.);
    float diam=width*uFrame.z/1080.;
    light=color*min(1.,diam*diam);
    gl_PointSize=max(1.,diam);
    blur=defocus;
    glint=shine;
}
void sparkles(float time){
    float title=uFrame.w, t=uSpark.z;
    float z=fract(a.z+.0085*t);
    float scale=.73+z*.91;
    float f=sin(a.w*TAU+t*.22);
    float y=(fract(a.y+t*(.009+.019*b.z))-.5)*3.1;
    float x=(a.x-.5)*5.4+.091*f+.014*sin(t*.74+b.x*12.);
    vec2 p=vec2(x,y)*scale;
    float intensity=(.49+.51*sq(sin(a.w*14.+time*(.3+b.w*.87))))*uSpark.y*1.22;
    intensity*=smoothstep(.0,.13,z)*(1.-smoothstep(.867,1.,z));
    intensity*=1.-smoothstep(uSpark.x*.93,uSpark.x+.03,b.y);
    float nearness=pow(z,4.);
    float size=(2.3+5.1*sq(c.z)+22.*pow(c.y,7.)+nearness*23.);
    float focusFade=sq(1.-nearness);
    vec3 tint=mix(vec3(1.,.022,.035),vec3(1.,.33,.17),pow(c.x,3.7));
    tint=mix(tint,vec3(1.,.49,.15),uNova.x);
    float nearSea=uSea.x*(1.-smoothstep(horizon()-.34,horizon()+.05,p.y));
    intensity*=1.-.89*nearSea;
    intensity*=1.1+.4*uSound.z+uSpark.w*.35;
    float sw=uLava.x;
    if(sw>0.) {
        size*=1.-sw*.68; tint=mix(tint,vec3(1.,.44,.17),sw); intensity*=1.+sw;
    }
    if(title==1.){
        tint=mix(vec3(1.,.29,.071),vec3(1.,.69,.32),b.w);
        intensity*=.72*smoothstep(.06,1.,length(p-vec2(0.,.38)));
        size*=.72;
    }
    put(p,size,tint*intensity*(.33+2.9*focusFade),.87*nearness,smoothstep(.94,1.,c.y)*focusFade);
}
void stars(float t){
    float title=uFrame.w;
    float ocean=max(uSea.x,title);
    float m=uNova.x;
    vec2 p=(a.xy-.5)*vec2(4.58,3.42);
    // Vast tilted belt of finely resolved dust in the sky.
    if(b.w<.64){
        p.y=(a.y+b.x+b.y-1.5)*(.50+c.y*.33)+.062*sin(3.5*p.x)-.22+title*.23;
        p=rot(.36)*p;
    }
    p=rot(.0022*t)*p*(1.+.023*sin(t*.12+b.z*TAU));
    float blink=.36+.64*sq(cos(t*(.55+c.x*.97)+a.z*32.));
    float mag=pow(a.w,11.);
    float gain=.08+ocean*.79+m*.76+uDisk.x*.33;
    float star=(1.-uLava.x)*gain*(.12+.76*mag)*(.35+blink+.67*uSound.z);
    star*=1.-ocean*(1.-smoothstep(horizon()+.008,horizon()+.17,p.y));
    if(title==1.)star*=.24+.95*smoothstep(.05,.99,length(p-vec2(0.,.37)));
    vec3 tint=mix(vec3(1.,.39,.18),vec3(.96,.91,.84),c.w);
    put(p,1.28+2.8*mag+pow(b.z,25.)*6.,tint*star,0.,.87*smoothstep(.9,1.,b.z));
}
void spiral(float t){
    float r=.036+3.45*pow(a.x,1.18);
    float spread=(b.x+b.y+b.z-1.5);
    float trail=(a.y-.5);
    float arm=floor(5.*a.z);
    float group=smoothstep(.31,.96,c.w);
    float theta=twist(r)+arm*TAU/5.+spread*(.066+.88*group)+.06*trail;
    theta+=step(.74,b.w)*.351+step(.92,b.w)*a.w*TAU;
    float variance=sin(r*7.+arm*6.1)*.021+.048*sin(arm*3.8+r*3.);
    theta+=variance;
    float radius=r+spread*.056;
    vec2 xy=radius*vec2(cos(theta),sin(theta));
    float height=(c.x+c.y+c.z-1.5)*(.019+.15*group+.073*r*group);
    float bulge=exp(-r*2.9);
    height+=(b.w-.5)*bulge*.49;
    height+=.013*sin(a.w*6.28+t*.67);
    float nearZ=1./(1.+.127*xy.y);
    vec2 p=rot(uDisk.z)*vec2(xy.x,uDisk.y*xy.y+height)*nearZ*uDisk.w+vec2(0.,uOrbit.y);
    float d=pow(a.w,5.2);
    float bokeh=smoothstep(.95,1.67,nearZ)*(.4+.6*c.z)+pow(b.z,32.)*.56;
    float diam=2.1+8.3*d+2.6*b.x+24.*sq(bokeh);
    float flicker=.72+.28*sin(t*(1.+c.y*2.)+a.x*452.);
    float br=(.35+d*1.24+.31*c.z)*(.25+flicker+.35*uSound.z)*(.93+.24*uSpark.w);
    br*=mix(1.,smoothstep(horizon()-.04,horizon()+.03,p.y),uSea.x);
    br*=1.-.79*bokeh;
    br*=smoothstep(.02,.53,uDisk.x)*(.52+.48*uDisk.x)*(.68+.25*uOrbit.z);
    float white=sat(.19+.32*c.y+.45*bulge+.32*d-.17*group);
    vec3 tint=mix(vec3(1.,.138,.035),vec3(1.2,1.04,.73),white);
    tint*=mix(vec3(1.),vec3(1.,.22,.10),uOrbit.w);
    put(p,diam*nearZ,tint*br,bokeh,.8*smoothstep(.94,1.,d));
}
void supernova(float t) {
    float age=uNova.y;
    float settled=uLight.x;
    // Correlated streams of detonating matter travel in perspective.
    vec4 cloud=texelFetch(uNoise,ivec2((gl_VertexID/69)%256,(gl_VertexID/69)/256),0);
    float jet=step(.44,c.z);
    float angle=mix(cloud.x,a.x,jet)*TAU+(b.x-.5)*.138;
    float velocity=.071+.19*mix(cloud.g,c.y,jet);
    float path=fract(mix(cloud.b,a.y,jet)+velocity*(age*.49+.12*sin(age*.62))+.127*(b.y-.5));
    float z=.074+1.-path;
    float d=path*.42/z;
    float k=between(12.,17.,25.,30.,age);
    angle+=.077*sin(6.*angle+.39*age)+.47*k*log(.21+d)+.044*sin(17.*angle+.131*age)+.032*sin(9.*angle-.33*age+.82*d);
    d*=.73+.6*c.w+.1*sin(5.*angle+age*.73);
    float width=(.002+.036*d);
    vec2 offset=(vec2(a.w,b.w)-.5)*width;
    vec2 p=vec2(cos(angle),sin(angle))*d;
    p.y*=1.-.54*k;
    p=rot(k*.22)*p+focus()+offset;
    float flare=sq(sin(21.*a.z+t*(1.03+b.z*3.9)));
    float bright=.32+2.46*pow(b.z,3.7)+.49*flare;
    float alpha=uNova.x*(.69+.31*uSpark.w)*(.63+flare);
    alpha*=.79+.4*sin(2.7*angle+age*.5+3.*d+cloud.b*2.);
    alpha*=smoothstep(.009,.16,d)*(1.-.966*settled);
    alpha*=mix(1.15,.79,smoothstep(.5,1.3,z));
    float gold=sat(.19+.36*c.x+.28*flare+.12*uLight.y);
    vec3 tint=mix(vec3(1.,.108,.043),vec3(1.,.97,.82),gold);
    tint*=mix(vec3(1.,.32,.41),vec3(1.),smoothstep(1.7,6.1,age));
    float size=(1.75+6.7*pow(b.y,3.7)+2.15*a.z)/pow(z,.55);
    put(p,size,bright*tint*alpha,.15*sat(1.-z),smoothstep(.93,1.,b.z));
}
void main(){
    float t=uFrame.w==1.?uFrame.x*.28:uFrame.x;
    if(uLayer==0) stars(t);
    else if(uLayer==1) sparkles(t);
    else if(uLayer==2) spiral(t);
    else supernova(t);
}
`;
window.dustFragment = /* glsl */ `
in vec3 light;
in float blur;
in float glint;
out vec4 frag;
void main(){
    vec2 q=gl_PointCoord*2.-1.;
    float d=dot(q,q);
    if(d>1.) discard;
    float power=exp(-9.5*d)*.86+exp(-4.5*d)*.23;
    float rays=exp(-30.*min(abs(q.x),abs(q.y)))*(1.-d);
    power+=glint*rays*.53;
    power=mix(power,.42*(1.-smoothstep(.34,.67,d))+.09*exp(-24.*abs(d-.46)),blur);
    vec3 col=light*power;
    col+=max(vec3(0.),light.r-1.1)*vec3(.1,.37,.25)*exp(-36.*d);
    frag=vec4(col,1.);
}
`;

// Separate quadrilaterals for motion-blurred ejecta, rather than square sprites.
window.trailVertex = /* glsl */ `
layout(location=0) in vec4 a;
layout(location=1) in vec4 b;
layout(location=2) in vec4 c;
out vec3 light;
out vec2 along;
out float hot;
void main(){
    float t=uFrame.x;
    float age=uNova.y;
    float settle=uLight.x;
    float speed=uNova.w;
    vec2 quad=vec2(float(gl_VertexID%2),float(gl_VertexID/2)*2.-1.);
    float phase=fract(a.z+age*(.16+.53*b.w));
    float theta=a.x*TAU+.03*sin(age*.62+3.4*a.y);
    float d=(.017+.31*phase)/(1.-.92*phase)*1.57;
    float size=(.004+.022*pow(b.x,3.))*(.85+.64*d);
    float length1=(.04+.46*pow(a.y,2.7))*d*(.4+.66*speed);
    vec2 axis=vec2(cos(theta),sin(theta));
    float fade=smoothstep(.048,.23,d);
    float up=smoothstep(1.4,8.,age);
    float amp=uNova.x*fade*smoothstep(b.z-.12,b.z+.04,.05+.6*speed);
    amp*=mix(1.,.72,settle)*(.39+1.89*pow(c.x,2.))*up;
    amp+=uNova.x*between(.4,1.15,2.2,3.6,age)*.86*fade;
    vec2 head=focus()+d*axis;
    vec3 tint=mix(vec3(1.,.37,.13),vec3(1.,.93,.71),b.y);
    tint*=mix(vec3(1.,.14,.15),vec3(1.),up);
    if(t<240.){
        float h=t-203.38;
        float z=fract(a.z+h*(.27+b.x*.61));
        theta=-2.31+.096*(c.x-.5);
        axis=vec2(cos(theta),sin(theta));
        head=vec2((a.x-.5)*6.,1.32)+z*3.8*axis;
        amp=between(203.65,205.,211.,216.,t)*(.26+1.13*b.z);
        size=.003+.017*pow(a.y,6.);
        length1=size*26.+.095*c.y;
        tint=vec3(1.,.5,.125);
    }
    vec2 p=head+axis*((quad.x-1.)*length1+size*.68)+vec2(-axis.y,axis.x)*quad.y*size;
    gl_Position=vec4(p.x/AR,p.y,0.,1.);
    along=quad;
    light=tint*amp*(.78+.39*uSpark.w);
    hot=b.w;
}
`;
window.trailFragment = /* glsl */ `
in vec3 light;
in vec2 along;
in float hot;
out vec4 frag;
void main(){
    float x=along.x,y=abs(along.y);
    float tip=exp(-sq((x-.934)*15.)-8.*y*y);
    float tail=(.61*x+.39)*smoothstep(.0,.27,x)*(1.-smoothstep(.87,1.,x));
    float ray=exp(-y*y*48.)+.36*exp(-y*y*4.7);
    frag=vec4(light*(tail*ray+tip*(1.+hot*1.65)*(1.-smoothstep(.93,1.,x))),1.);
}
`;
