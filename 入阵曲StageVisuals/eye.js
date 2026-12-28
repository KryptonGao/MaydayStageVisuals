// The glass cage, servo drum and lens share a local coordinate system on the sphere.
window.eyeGLSL = /* glsl */ `
const vec3 eyRuby = vec3(1.,.047,.081);
const vec3 eyRose = vec3(1.,.39,.42);
const vec3 eyMetal = vec3(1.,.855,.84);
const float eyTurn = 6.28318530718;
float eySq(float x) { return x*x; }
float eyGlow(float x) { return exp2(-1.45*x*x); }
float eyLine(float x, float width, float aa) {
  return 1.-smoothstep(width-aa,width+aa,abs(x));
}
float eyFold(float turns) { return abs(fract(turns+.5)-.5); }
float eySpot(vec2 p, vec2 stretch) { p *= stretch; return exp2(-1.45*dot(p,p)); }

vec3 mechanicalEye(vec2 p, float time, float yaw, float tilt, float kick) {
  float px = clamp(.55*length(fwidth(p)),.0008,.024);
  float z = sqrt(max(0.,1.-dot(p,p)));
  vec3 n = vec3(p,z);
  mat2 yawInv = mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw));
  mat2 pitchInv = mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt));
  n.xz = yawInv*n.xz;
  n.yz = pitchInv*n.yz;
  float roll = .06*sin(time*1.09)+.19*yaw;
  n.xy = mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*n.xy;
  float r = length(n.xy);
  float a = atan(n.x,n.y+.00001)/eyTurn; // 0 at twelve o'clock
  float az = abs(a);
  float aa = px/max(.25,z);
  float spec = eyGlow((a+.071)*14.)+.5*eyGlow((a-.302)*25.)+
               .56*eyGlow((a+.43)*28.)+.48*eyGlow((a-.018)*46.);
  float ribbon = sin(eyTurn*(a*4.+.06*sin(time*1.6)+.48*n.z));
  float rings = eyFold(n.z*13.);
  float ribs = eyFold(a*36.);
  float seam = max(eyLine(rings,.045,aa*9.),eyLine(ribs,.032,aa*6.));
  float tiles = fract(sin(floor(n.z*13.)*17.7+floor(a*36.)*26.2)*246.);
  float red = .031+.106*tiles+(.125+.129*kick)*max(0.,ribbon);
  vec3 col = vec3(.043,.012,.017)+red*eyRuby;
  col += eyRose*(.058*tiles+.102*seam+.089*eyGlow((rings-.081)*23.));
  col += eyMetal*(.16*spec+.04)*eyGlow((ribs-.08)*13.);

  // Four curved, inset metal plates cut by planes through the outer shell.
  vec3 mir = vec3(abs(n.xy),n.z);
  float rail = dot(mir.xy,vec2(.58,.815))-.72;
  float bevel = .26+.74*eySq(cos(n.z*9.+n.y*1.7));
  float inner = smoothstep(.00,.032,rail);
  col *= 1.-.36*inner;
  col += eyRose*(.175*eyGlow((rail+.017)*33.)+.27*eyGlow((rail-.044)*150.));
  col += eyMetal*(.26+.69*bevel)*(.81*eyLine(rail,.009,aa)+
          .52*eyLine(rail-.021,.003,aa)+.46*eyLine(rail+.027,.003,aa));
  col += eyRuby*.325*eyGlow((rail+.044)*105.);
  col += eyMetal*bevel*.33*eyGlow((rail+.004)*49.);
  // Threaded ports, tangent to the individual panels.
  float screw = length(vec2(dot(mir.xy,vec2(-.558,.83)),mir.z-.585)*vec2(1.,1.24));
  float bolt = 1.-smoothstep(.07-aa,.07+aa,screw);
  vec3 steel = eyMetal*(.18+.29*eyGlow((screw-.037)*104.)+
               .8*eyGlow((screw-.063)*201.)+.5*eyGlow((screw-.009)*320.));
  col = mix(col,steel,bolt);
  col += eyRose*.17*eyGlow((screw-.063)*30.);
  float strut = min(mir.x,abs(.49*mir.x-.87*mir.y-.05*mir.z));
  float bar = abs(strut-.021);
  col += eyMetal*(.345*eyLine(bar,.004,aa)+.19*eyGlow(bar*52.))+
         eyRose*.164*eyGlow(strut*16.);

  // The iris telescopes towards the viewer in the phone-wall section.
  float zoom = smoothstep(72.82,73.23,time)*(1.-smoothstep(84.85,85.2,time));
  float scale = 1.+zoom*.44;
  float d = r/scale;
  float width = px/scale;
  if(n.z>.1 && r<.81){
    float led = eyFold(a*22.+.5);
    float arc = 1.-smoothstep(.155,.29,az);
    float lit = eyLine(led,.315,aa*6.)*eyLine(r-.553,.025,aa);
    vec3 drum = vec3(.043,.005,.013)+eyRose*(.076*eyGlow((r-.62)*24.)+.035*tiles);
    drum += eyMetal*(spec*.14+.066*eyLine(ribs,.032,aa*6.)+.105*seam);
    drum += eyRuby*(.35*eyGlow((r-.679)*69.)+.12*eyGlow((r-.68)*18.));
    drum += eyMetal*(.12+.95*arc)*lit+eyRose*arc*(.195+.217*kick)*eyGlow((r-.55)*24.);
    col = mix(col,drum,1.-smoothstep(.672,.704,r));

    // A five-piece chrome bezel, shaded by long reflected light strips.
    float split = eyFold(a*5.+.36);
    float gap = eyLine(split,.033,aa*2.);
    float edge = .34*eyLine(d-.364,.009,width)+.7*eyLine(d-.463,.005,width)
             +.32*eyLine(d-.349,.002,width)+.25*eyLine(d-.481,.002,width);
    float shine = .92*eyGlow((d-.428)*25.)+.28*eyGlow((d-.389)*74.);
    float top = 1.53*eyGlow((a+.07)*11.)+.59*eyGlow((a-.115)*40.);
    float metal = .045+edge*(.37+.6*spec)+shine*top+
          (.27+.56*spec)*eyGlow((d-.355)*39.)+.09*eyGlow((d-.405)*99.);
    vec3 bezel = vec3(.092,.003,.012)+eyMetal*metal*(1.-gap*.84);
    bezel += eyRose*(.061+.11*spec)*eyGlow((d-.43)*13.);
    bezel += eyMetal*.18*eyLine(split-.043,.003,aa);
    bezel += eyRuby*(.25*eyGlow((d-.49)*88.)+.12*eyGlow((d-.467)*35.));
    col = mix(col,bezel,1.-smoothstep(.487,.501,d));

    // Red annulus and rivets around an aperture with overlapping blades.
    float slot = eyFold(a*14.+.1*sin(time*1.45));
    float pupil = .209-.018*kick-.007*sin(time*3.8);
    float blade = fract(a*9.+(d-pupil)*6.+time*.072);
    float ridge = fract(a*63.+(d-pupil)*14.-time*.11);
    float groove = .03*sin(a*eyTurn*92.+d*30.)+.017*sin(a*eyTurn*43.-d*72.);
    float flux = .78+groove+.09*kick+.075*spec+.09*eyGlow((d-.24)*27.);
    flux -= .09*eyLine(slot,.02,width*6.)+.1*eyGlow((d-.315)*80.);
    vec3 iris = eyRuby*flux+eyRose*(.14*eyGlow((d-.338)*90.)+
                 .23*eyGlow((d-pupil)*121.)+.10*eyGlow((d-.297)*37.));
    float pin = length(vec2(slot*.145,d-.307));
    iris += eyMetal*(.62*eyGlow(pin*177.)+.21*eyGlow(pin*76.));
    float fins = (.085+.18*blade+.091*ridge)*smoothstep(.043,.17,d);
    vec3 glass = vec3(.048,.002,.014)+eyRuby*(.046+fins+.28*eyGlow((d-pupil)*91.));
    glass *= .73+.27*eyGlow((a-.13)*7.);
    glass += eyRose*.15*eyGlow((d-pupil+.012)*121.);
    glass += eyRose*.11*eyGlow((d-.093)*140.)*eyGlow((a-.068)*6.);
    vec2 q = n.xy/scale;
    glass += eyRuby*(.11+.28*kick)*eyGlow((q.y-.044-q.x*.11)*94.)*eyGlow(q.x*6.);
    iris = mix(glass,iris,smoothstep(pupil-width,pupil+width,d));
    col = mix(col,iris,1.-smoothstep(.337-width,.344+width,d));

    // Reflections in the convex centre lens.
    q.x += yaw*.074;
    q.y += tilt*.071;
    col += eyMetal*(.86*eySpot(q-vec2(-.047,.042),vec2(108.,134.))+
                     .68*eySpot(q-vec2(-.025,.048),vec2(79.,116.))+
                     .36*eySpot(q-vec2(.027,-.018),vec2(174.)));
    col += eyRose*(.24*eySpot(q-vec2(-.025,.044),vec2(18.,29.))+
                    .19*eySpot(q-vec2(.079,.017),vec2(41.,12.)));
  }

  // Outer glass. The reflections stay in view space as the mechanism tracks.
  float stripe = p.y-.26*p.x+.24-.61*p.x*p.x;
  float glint = eySpot(p-vec2(-.416,-.783),vec2(8.,14.))+
                .77*eySpot(p-vec2(.045,.811),vec2(9.,23.));
  float fresnel = eySq(1.-z);
  col += eyMetal*(.695*glint+.238*eyGlow(stripe*18.)*smoothstep(.38,.71,length(p)));
  col += eyMetal*(.145+.24*spec)*eyGlow((n.y+.42+n.x*.34-.55*n.x*n.x)*19.)*smoothstep(.41,.57,r);
  col += eyRose*(.31*fresnel+.29*eyGlow((z-.173)*31.)+.15*eyGlow((z-.242)*48.));
  col += eyMetal*(.10+.18*max(0.,-p.x))*eyGlow((z-.355)*64.);
  return min(col,vec3(1.2));
}
`;
