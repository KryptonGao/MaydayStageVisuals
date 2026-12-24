// Basalt rafts splitting over a hot flow, then layers of rising ash.
// All motion uses seconds since the beginning of this cue.
window.magmaGLSL = /* glsl */ `
const mat2 mgR = mat2(0.8,0.6,-0.6,0.8);

vec4 mgNoise(vec2 p){
    vec2 f = fract(p);
    vec2 s = floor(p) + f*f*(3.0-2.0*f);
    return 2.0 * textureLod(uNoise,(s+0.5)/256.0,0.)-1.0;
}

vec4 mgSharp(vec2 p){
    return 2.0 * textureLod(uNoise,p/256.0,0.)-1.0;
}

// Edge distance, with a small displacement of each tectonic plate.
float mgEdge(vec2 p,float t){
    vec2 h = floor(p), f = fract(p);
    vec2 d = vec2(5.);
    for(int i=-1;i<=1;++i){
        for(int j=-1;j<=1;++j){
            vec2 cell=vec2(float(i),float(j));
            vec4 r=mgSharp(h+cell+0.5);
            vec2 v=cell+0.5-f+0.405*r.xy+0.065*sin(r.zw*4.+t);
            float a=dot(v,v);
            d = vec2(min(a,d.x), min(max(a,d.x),d.y));
        }
    }
    return sqrt(d.y)-sqrt(d.x);
}

vec3 mgBasalt(vec2 p,float t,float kick,float burst){
    // Dolly through slabs. The distant current moves independently underneath.
    float a = 0.32+0.103*sin(t*0.112)+.036*burst;
    vec2 q = mat2(cos(a),sin(a),-sin(a),cos(a))*p*exp(-0.022*t - .12*burst);
    q += vec2(-0.008*t,0.018*t)+vec2(5.12,3.36);
    vec4 b0=mgNoise(q*1.83);
    vec4 b1=mgSharp(mgR*q*4.94);
    vec4 b2=mgSharp(q*11.1);
    vec4 b3=mgSharp(mgR*q*23.5);
    vec4 b4=mgSharp(q*47.2);
    vec4 b5=mgSharp(mgR*q*96.4);
    vec4 b6=mgSharp(q*182.0);
    vec4 warp=.155*b0+.09*b1+.036*b2+.016*b3+.009*b4+.004*b5+.0027*b6;
    vec2 uv = (q+warp.xy)*vec2(1.18,1.48);
    float slope=smoothstep(.19,1.04,-p.x+.24*b0.r+.16*b1.b);
    float d=mgEdge(uv,t*0.225);
    float cracks=mgEdge(2.38*mgR*(uv+warp.zw*.63)+20.,t*.122);
    float rock=.42*b1.g+.28*b2.g+.22*b3.g+.15*b4.r+.115*b5.r+.09*b6.r;
    float grit=.37*b3.b+.27*b4.b+.24*b5.b+.21*b6.b;
    vec2 opening = p-vec2(.91+.24*cos(.34*t),.37+.28*sin(.51*t));
    vec2 glow = p+vec2(1.29+.25*sin(.51*t),.39+.28*cos(.44*t));
    float pool=exp(-dot(opening,opening)*2.5)+.75*exp(-dot(glow,glow)*2.9);
    float heat=.017+.114*b0.a+.063*b1.a+.039*b2.a+.036*grit+.006*kick;
    heat+=.057*sin(q.x*3.2+t*.39+3.9*b0.b) + .145*pool + .20*burst+.050*slope;
    float groove=cracks-.12*rock-.03*grit;
    float wall=min(d-heat,.54*groove+.026-.34*heat-.033*slope);
    float rim=exp(-11.0*max(wall,0.));
    float plate=smoothstep(-.003,.015,wall);
    // Broken clinker edges and relief seen in light from below.
    float h=.33*rock+.096*grit+.78*smoothstep(-.07,.28,wall)+.09*abs(b5.g);
    vec2 grad=vec2(dFdx(h),dFdy(h))/max(.0005,fwidth(q.x)+fwidth(q.y));
    vec3 norm=normalize(vec3(-grad*.16,1.));
    float steep=1.-norm.z;
    float light=.5+.5*dot(norm,normalize(vec3(2.,-3.,-1.)));
    float firelight=smoothstep(.06,.7,slope+.36*b1.b+.24*b2.b+.45*rock);
    float illum=rim*(.48+light+rock*1.4+.21*b1.x)+.07+.28*firelight;
    vec3 rockColor=vec3(.009,.0015,.003)+vec3(1.,.049,.027)*
        (.014+steep*(.20+light*.76))*illum;
    rockColor+=vec3(.58,.012,.017)*firelight*rim*
        smoothstep(-.36,.33,rock+.33*b2.b-.22*b4.g+.16*grit);
    vec2 flow=q + vec2(.018,-.076)*t;
    vec4 plume=mgNoise(flow*3.2+vec2(.01*t,.042*t));
    flow+=.074*plume.gb;
    vec4 bubbles=mgNoise(9.*mgR*flow);
    flow+=.021*bubbles.xy;
    vec4 fine=mgNoise(24.*flow+.15*t);
    vec4 hot=mgNoise(66.*flow*mgR-.16*t);
    vec4 textureGrain=mgSharp(169.*flow+.33*t);
    float fire=.29+.56*smoothstep(-.026,.135,heat-d)+.27*plume.a+
        .16*bubbles.r+.126*fine.r+.129*hot.g+.115*kick+.39*burst+.205*pool;
    fire+=.12*textureGrain.g-(.51-.21*slope)*smoothstep(.0,.114,d-heat);
    vec3 liquid=vec3(smoothstep(-.18,.53,fire)+.19*fire,.09*smoothstep(.04,.64,fire)+1.02*smoothstep(.51,1.05,fire),
                   .055*fire+.88*smoothstep(.95,1.44,fire));
    float raft=(.31*plume.z+.35*bubbles.b+.22*fine.g+.21*hot.x+.16*textureGrain.x);
    float crust=smoothstep(.42,.55,raft-.33*max(0.,heat-d)-.08*burst);
    vec3 result=mix(max(liquid,0.),rockColor,max(plate,crust));
    result+=vec3(.18,.009,.001)*exp(-6.*d)*(1.+plume.z+.55*kick);
    result *= smoothstep(-.89,.11,heat*1.6+b0.b+.24*pool+.33*burst);
    return max(result,vec3(0.));
}

// A billowing layer has a dense base and an eroded leading edge.
vec4 mgBillow(vec2 p,float t) {
    vec4 a=mgNoise(p*1.44+vec2(.023,.012)*t);
    vec2 q=p+.18*a.zw;
    vec4 b=mgNoise(mgR*q*3.28-vec2(.085,.042)*t);
    q=p+.082*a.zw+.084*b.zw;
    vec4 c=mgNoise(q*6.58+vec2(.12,-.11)*t);
    q=p+.048*b.zw+.043*c.zw;
    vec4 d=mgNoise(mgR*q*12.72+vec2(-.08,-.16)*t);
    q=p+.036*c.zw+.024*d.zw;
    vec4 e=mgNoise(q*25.16+vec2(.18,-.18)*t);
    q=p+.014*d.zw+.012*e.zw;
    vec4 f=mgNoise(mgR*q*51.88-vec2(.21,-.21)*t);
    q=p+.007*e.zw+.005*f.zw;
    vec4 g=mgNoise(q*101.2+vec2(.24,-.24)*t);
    vec4 mainC=.63*a+.39*b+.20*c+.12*d+.076*e+.046*f+.025*g;
    vec4 puff=abs(.37*b)+abs(.26*c)+abs(.16*d)+abs(.10*e)+abs(.07*f)+abs(.05*g);
    return mainC+.74*(puff-.38);
}

vec3 mgAsh(vec2 p,float t,float kick){
    float bloom=exp(-.42*max(t,0.));
    float wave=.054*sin(1.2*t)+.166*bloom;
    vec2 drift=vec2(.11*sin(.41*t),-.16*t);
    vec2 q=p*(.86+.13*bloom);
    vec4 a=mgBillow(q*1.44+drift*.90+vec2(58.,3.),t);
    vec4 b=mgBillow(q+drift+vec2(3.,20.)+.09*a.zw,t);
    vec4 c=mgBillow(q*.68+drift*.94+vec2(1.6,7.2)+.07*b.zw,t);
    float heat=.575-.19*p.y+.17*sin(p.x*3.4+1.32*t+2.*c.g)+wave+.09*kick;
    float temp=heat+.64*a.r+.24*a.g+.52*b.b;
    vec3 core=vec3(1.12,.004,.052)*smoothstep(-.1,.93,temp)
             +vec3(.49,.99,.315)*smoothstep(.91,1.34,temp)
             +vec3(.24,.16,.52)*smoothstep(1.1,1.58,temp);
    float mask=smoothstep(-.5,.36,b.x-.23*b.y-.13*heat+.23*p.y);
    vec3 mid=vec3(.035,.0,.008)+vec3(1.12,.002,.048)*smoothstep(.15,1.42,heat+.34*c.g+.67*b.g-.28*b.x);
    float cover=smoothstep(-.27,.26,c.x+.09*p.y+.067-.41*heat-.26*bloom);
    vec3 front=vec3(.009,.001,.005)+vec3(.72,.0,.035)*smoothstep(.14,1.51,heat+.53*c.z-.65*c.x+.09*c.g);
    vec3 cloud=mix(mix(core,mid,mask),front,cover);
    vec2 f=q*2.7+drift*.36;
    vec4 m0=mgNoise(f+7.);
    vec4 m1=mgNoise(f*2.25+vec2(.14,-.22)*t);
    float edge=mgEdge(f+.28*m0.xy+.16*m1.xy+.093*b.zw+.041*a.xy+6.,t*.32);
    float line=exp(-edge*41.)+.22*exp(-edge*8.);
    float radiance=.56*smoothstep(.12,.83,.40*m1.g+.66*m0.a+.54*a.r+.27*b.w+.14*kick);
    cloud+=vec3(1.1,.076,.047)*line*radiance;
    cloud.rb+=vec2(.26,.025)*exp(-edge*11.)*smoothstep(.01,.55,b.r-.19*a.g);
    float clasts=.44*heat+.11*b.g+.36*a.r+.51*m1.g+.22*m0.a-.24*edge-.19*c.x;
    cloud+=vec3(1.09,.78,.21)*smoothstep(.68,1.06,clasts);
    cloud+=vec3(.15,.16,.32)*smoothstep(1.02,1.53,clasts+.13*a.g);
    cloud.r+=.47*sqrt(max(0.,cloud.g));
    cloud.b*=.8;
    return cloud;
}
vec3 magma(vec2 p,float t,float burst,float kick){
    vec3 col=vec3(0.);
    if(burst<1.) col=mgBasalt(p,t,kick,burst);
    if(burst>0.){
        vec3 ash=mgAsh(p,t-28.,kick);
        float w=4.*burst*(1.-burst);
        float dissolve=mgNoise(p*3. + vec2(0.,-t)).r;
        float slab=smoothstep(.10,.90,burst-.2*w*(col.g-.24)+.18*w*ash.g+.25*w*dissolve);
        vec3 lava=col;
        lava.gb*=1.-.90*smoothstep(.37,.78,burst);
        col=mix(lava,ash,slab)+w*vec3(.24,.032,.01)*(ash.r+lava.g);
        col.r+=.44*w*sqrt(max(0.,col.g));
    }
    return col;
}
`;
