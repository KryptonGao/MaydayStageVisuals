// Orbital opening. The two spherical maps use north at v=0 (see assets/earth-credits.txt).
window.earthGLSL = `
mat2 eRot(float a) {
    float c=cos(a), s=sin(a);
    return mat2(c,s,-s,c);
}
vec3 eHash(vec2 cell) {
    vec3 p=fract(vec3(cell.xyx)*vec3(.1031,.1030,.0973));
    p+=dot(p,p.yxz+33.33);
    return fract((p.xxy+p.yzz)*p.zyx);
}

// Pinpoint stars at several apparent depths. Each stays in its lattice cell
// to avoid disappearing half way through a slow camera move.
vec3 eStars(vec2 p, float frequency, float size, float drift, float density) {
    vec2 a = p * frequency + vec2(-.048,.012)*t*drift + 12.56;
    vec2 cell=floor(a);
    vec3 h=eHash(cell);
    if(h.z>density) return vec3(0.);
    vec2 d=(fract(a)-.12-.76*h.xy)*1080./frequency;
    float amp=h.z/density;
    float speck=.63+.37*sin(t*(.41+1.55*h.x)+545.*h.y);
    float r=size*(.34+.7*amp);
    float r2=dot(d,d)/(r*r);
    float glow=exp(-r2)+.063*exp(-.073*r2);
    return mix(vec3(.4,.66,1.),vec3(1.,.98,.94),h.y)*glow*speck*amp;
}

vec3 eSpace(vec2 p) {
    vec2 q=eRot(.06+.0007*t)*p;
    vec3 stars=eStars(q,56.,.68,1.,.45);
    stars+=eStars(q+11.24,24.,1.08,.43,.45);
    stars+=eStars(q+9.32,11.,2.4,.23,.74);
    stars+=eStars(q+7.82,4.6,3.35,.16,.61);
    vec2 dust = p * vec2(6.,4.) + vec2(-.063,.021)*t;
    vec3 grain=eHash(floor(dust)+.356);
    vec2 d = eRot(5.*grain.z + t*.19) * ((fract(dust)-.16-.68*grain.xy)*vec2(180.,270.));
    float shape=length(d*vec2(1.+1.3*grain.x,1.));
    float glint=.35+.19*sin(15.*grain.z+t*.38);
    stars+=vec3(.72,.88,1.)*glint*(1.-smoothstep(2.,4.+grain.y*6.,shape))*smoothstep(.38,.85,grain.z);
    vec2 a=q*vec2(1.,2.8);
    a.y+=.76*a.x;
    float clouds=textureLod(noiseTex,a*.011+.48,0.).r*.45+
                 textureLod(noiseTex,a*.029+.59,0.).g*.28+
                 textureLod(noiseTex,a*.093+.97,0.).b*.17+
                 textureLod(noiseTex,a*.304+.31,0.).r*.10;
    float band=exp(-3.1*abs(a.y-.44))*max(0.,clouds-.27);
    return stars*(1.14+3.1*band)+vec3(.001,.002,.008)+vec3(.036,.083,.162)*band;
}

// A thin plume of stardust rises from the limb, like the trace of spray.
vec3 eVeil(vec2 v) {
    vec2 a=(v-vec2(-.01,.105))*vec2(7.,6.4);
    float envelope=max(0.,1.-dot(a,a));
    if(envelope<=0.) return vec3(0.);
    vec2 q=eRot(.32)*(v*vec2(16.,12.)-vec2(-.003,.044)*t);
    vec2 n=(textureLod(noiseTex,q*.008,0.).rg-.5);
    mat2 m=mat2(.8,.6,-.6,.8);
    for(int i=0;i<4;i++) {
        q=m*q*2.07+n*.34;
        n+=exp2(-.63*float(i))*(textureLod(noiseTex,q*.009,0.).rg-.5);
    }
    vec2 fpos=(v*vec2(1.,.66)+.026*n-vec2(.0,.0038*t));
    float f=.44*textureLod(noiseTex,fpos*.21,0.).r+
            .24*textureLod(noiseTex,m*fpos*.46,0.).r+
            .16*textureLod(noiseTex,fpos*.89,0.).r+
            .10*textureLod(noiseTex,m*fpos*1.76,0.).r+
            .06*textureLod(noiseTex,fpos*3.43,0.).r;
    float x=v.x+sin(29.*v.y)*.022+(.009+v.y*.24)*n.x;
    float shaft=exp(-abs(x)/(.006+max(.0,v.y)*.18));
    float mist=smoothstep(.33,.84,f)*shaft;
    float core=pow(max(0.,1.-abs(f-.62)*6.),3.)*shaft;
    vec3 spark=eStars(v*1.54+3.81,44.,1.05,1.,.74);
    return envelope*(.5+smoothstep(.0,.12,v.y))*(vec3(.54,.71,1.)*(mist*.68+core*.17)+spark);
}

vec2 eMap(vec3 n, float spin) {
    n.xy=eRot(-.19+.04*sin(.056*t))*n.xy;
    n.yz=eRot(.15+.047*cos(.068*t))*n.yz;
    return vec2(atan(n.x,n.z)*.159154943+spin, .5-asin(clamp(n.y,-1.,1.))*.318309886);
}

vec3 earth(vec2 uv) {
    vec2 p=(uv-.5)*vec2(res.x/res.y,1.);
    float phase=clamp(t/63.,0.,1.);
    float radius=.986+.124*phase;
    float top=.155+.05*phase+.015*sin(t*.105);
    vec2 axis=vec2(-.082-.051*phase,top-radius);
    vec2 xy=(p-axis)/radius;
    float dist=length(xy)-1.;
    float aa=1./res.y;
    float daylight=smoothstep(-.31,.28,xy.x);
    float limb=daylight*(.67+.33*smoothstep(-.08,.48,xy.x));
    vec3 color=vec3(0.);
    if(dist>-.001-aa){
        color=eSpace(p);
        float outDist=max(0.,dist);
        color+=limb*(vec3(.16,.56,1.)*exp(-outDist*143.)+
                     vec3(.026,.12,.43)*exp(-outDist*38.)+
                     vec3(.003,.028,.091)*exp(-outDist*9.));
    }
    if(dist<aa){
        vec3 n=vec3(xy,sqrt(max(0.,1.-dot(xy,xy))));
        vec3 l=normalize(vec3(1.,.275+.038*sin(.081*t),-.076));
        float ndl=dot(n,l);
        float sun=smoothstep(-.14,.35,ndl)*(.67+.44*max(ndl,0.));
        float oceanLight=pow(max(0.,dot(n,normalize(l+vec3(0.,0.,1.)))),55.);
        float rotation=.887-.00248*t;
        vec2 geo=eMap(n,rotation);
        vec3 surface=texture(earthMap,geo,-.20).rgb;
        float land=1.-smoothstep(.033,.112,surface.b-surface.r);
        vec3 rock=vec3(.015,.27,.43)*pow(surface.g,.7)+surface.r*.16;
        vec3 sea=vec3(.002,.037,.228)+.22*surface*vec3(.12,.43,.72);
        sea+=vec3(.06,.39,.52)*oceanLight;
        vec3 ground=mix(sea,rock,land);
        // The lower layer casts oblique shadows; cirrus travels slightly faster.
        vec3 nc=vec3(xy,sqrt(max(0.,1.006-dot(xy,xy))))*.99701;
        vec2 high=eMap(nc,rotation-.00018*t);
        float cloud=texture(earthCloud,high,-.25).r;
        float cirrus=texture(earthCloud,high*vec2(1.7,.88)+vec2(.34-.00018*t,.04),-.32).r;
        vec2 shade=eMap(normalize(n+.0032*l/max(.20,ndl)),rotation-.00018*t);
        float shadow=texture(earthCloud,shade,.45).r;
        float billow=clamp((cloud-texture(earthCloud,high,1.72).r)*1.6+.93,.52,1.3);
        float opacity=clamp(pow(cloud,.97)*1.34+pow(cirrus,2.35)*.42,0.,1.);
        vec3 litCloud=mix(vec3(.14,.80,1.08),vec3(1.18,1.28,1.32),smoothstep(.035,.83,opacity));
        litCloud*=billow*(1.04-.24*shadow);
        ground*=1.-.81*shadow;
        vec3 planet=mix(ground,litCloud,opacity);
        float air=exp(-3.4*n.z);
        planet=mix(planet,vec3(.038,.87,1.28),.82*air);
        planet+=vec3(0.,.28,.57)*air+vec3(.04,.38,.52)*exp(-13.*n.z);
        planet*=sun*vec3(1.17,1.23,1.27);
        planet+=vec3(.003,.009,.027)*(.28+opacity);
        color=mix(color,planet,1.-smoothstep(-aa,aa,dist));
    }
    return color+eVeil(p-vec2(axis.x+.035+.032*sin(t*.095),top));
}
`;
