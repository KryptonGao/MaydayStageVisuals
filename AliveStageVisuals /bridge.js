const bridgeGL=`
vec3 curtains(vec2 p){
  float distance=abs(p.x);
  float x=distance-1.79*pow(1.-A,1.5);
  float grain=hash2(gl_FragCoord.xy+floor(T*26.));
  float cloud=fbm(vec2(x*1.9+Q*.26,p.y*5.));
  float field=exp(-x*(1.7+.53*cloud));
  vec3 c=mix(RED,PINK,cloud)*(.46+cloud*.78)*field;
  c+=PINK*sq(grain)*field*.76;
  c+=vec3(.72,.47,.56)*pow(field,3.)*(cloud+.24);
  c+=vec3(.92,.85,.86)*exp(-x*46.);
  c*=ss(-.002,.001,x);
  c+=PINK*exp(-abs(x)*25.)*(grain+.13)*.34;
  c+=RED*exp(-abs(x)*4.)*.24;
  c*=1.-ss(.85,1.,A);
  c+=PINK*ss(.85,.97,A)*exp(-distance*65.)*1.9;
  return c;
}
vec3 spiral(vec2 p){
  // Rotating arms start as a ring and gradually roll up into a spiral.
  float r=length(p),theta=atan(p.y,p.x);
  float tex=hash2(gl_FragCoord.xy+floor(T*16.));
  float haze=noise(p*21.+vec2(T*.11,.0));
  float reveal=ss(0.,1.8,Q);
  float r0=.32-.22*ss(0.,36.,Q)-.073*ss(36.,61.,Q);
  float spin=theta-1.1+Q*.272;
  float winding=log(1.+max(0.,r-r0)*3.9)*mix(3.9,7.2,ss(0.,58.,Q));
  float arms=(2.*spin+winding+.58*sin(2.*theta+.1*Q));
  float d=sin(arms+.33*sin(arms+.63));
  float rift=.019+ss(.36,1.62,r)*.47;
  float mask=ss(-.12-rift,.04+rift,d+(tex-.5)*rift*3.);
  float radial=ss(r0-.022,r0+.098,r);
  float scatter=ss(.36,1.25,r);
  float inner=exp(-abs(r-r0)*21.);
  float line=exp(-abs(r-r0-.048)*53.);
  float fade=1.-ss(.63,1.89,r);
  vec3 band=mix(vec3(1.,.62,.72),PINK,ss(.2,.9,r));
  band+=vec3(.2,.09,.05)*sin(arms*3.+r*3.1);
  band*=.75+.24*power+.075*sin(arms*13.)+.08*haze;
  vec3 col=band*mask*radial;
  col+=PINK*(inner+.11*radial*fade)+vec3(1.,.81,.91)*line*.81;
  float arc=abs(fract((r-r0)*8.-.22*sin(arms)-Q*.085)-.5);
  col+=PINK*exp(-arc*14.)*radial*(1.-ss(3.,17.,Q));
  col*=mix(1.,ss(.49,.98,tex)*1.21,scatter);
  col*=fade*(.75+.17*ss(.1,.57,r)+.19*kick);
  col+=PINK*pow(sat(tex),22.)*ss(.28,1.,r)*.52;
  col+=PINK*.16*exp(-3.*r)*reveal;
  col*=1.-ss(.02+reveal*1.85,.24+reveal*1.85,r);
  if(Q>31.){
    float x=abs(p.x),m=ss(31.,37.,Q);
    float u=log(1.+1.9*x);
    float w=sin(8.9*u-Q*.83);
    float amp=.092+x*.26;
    float y=w*amp;
    float dd=abs(p.y-y);
    float stops=abs(fract(u*57.-Q*.44)-.5);
    float width=.011+.006*stops;
    float beam=exp(-dd*74.)+exp(-dd*14.)*.32;
    col+=m*ss(.04,.48,x)*vec3(1.,.52,.58)*beam*1.23;
    for(int i=1;i<=4;i++){
      float j=float(i);
      float f=sin(8.9*u-Q*.83+j*.72)*amp;
      float dist=length(vec2((p.y-f),stops*.04));
      col+=PINK*(1.-ss(.001,.009,dist))*m*.63;
    }
    float outburst=ss(51.,64.,Q);
    float jets=ss(.22,.84,noise(vec2(theta*141.,r*3.-Q*2.)));
    float wavefront=ss(.0,.2,cos(arms-.8)+.6*outburst);
    col+=outburst*wavefront*vec3(1.,.82,.91)*(.8+jets*.7)*ss(.28,1.,r);
  }
  return col;
}
void main(){
  vec2 p=coord();
  vec3 c;
  if(mode==0)c=curtains(p);
  else if(mode==1)c=spiral(p);
  else{
    float cloud=fbm(p*1.8+vec2(.1*T,.0));
    c=vec3(.094,.004,.03)*cloud*exp(-sq(p.y)*1.31)*(.47+power+.53*kick);
    c+=PINK*exp(-length(p)*1.63)*.13*ss(16.,24.,A);
  }
  frag=vec4(c,1.);
}`;
