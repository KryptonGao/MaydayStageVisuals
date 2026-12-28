/* A swept-surface renderer for the thorn stems, with a small multiscale bloom pass.
   World space spans two units vertically. Positive Z is towards the audience. */
(() => {
  "use strict";
  const quad = `#version 300 es
  out vec2 uv;
  void main(){
    vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
    gl_Position=vec4(p*2.-1.,0.,1.);
    uv=p;
  }`;
  const vertex = `#version 300 es
  precision highp float;
  layout(location=0) in vec3 p;
  layout(location=1) in vec4 props;
  uniform float invAspect;
  uniform float perspective;
  out vec3 P;
  out vec4 a;
  void main(){
    float w=1.-perspective*p.z;
    gl_Position=vec4(p.x*invAspect,p.y,-.18*p.z,w);
    P=p; a=props;
  }`;
  const surface = `#version 300 es
  precision highp float;
  in vec3 P;
  in vec4 a;
  out vec4 color;
  uniform float time;
  uniform float light;
  uniform float cover;
  uniform float whiteGain;
  uniform float redGain;
  uniform float warmth;
  void main(){
    // Two flat inks. Depth orders overlapping shapes, with no surface lighting.
    vec3 white=mix(vec3(.815,.768,1.),vec3(1.,.86,.832),warmth);
    vec3 red=vec3(1.,.002,.047);
    if(cover>.5)white=vec3(1.,.936,.952);
    float s=a.z;
    float w=a.w;
    // Taper small dry-brush gaps and streaks along the path, including at the barbs.
    float strand=w+.058*sin(6.2*s)+.014*sin(26.*s);
    float tooth=sin(31.*s+1.2*sin(95.*s))*.009;
    float scuff=smoothstep(.91,.97,sin(53.*strand+tooth*45.+s*1.8))
               *smoothstep(.14,.98,sin(9.*s-5.*w));
    float streak=smoothstep(.81,.97,cos(21.*strand+s*2.6))
                *smoothstep(.46,.92,cos(4.*s-2.*w));
    float fibre=(.32*scuff+.24*streak)*(.77+.23*cover);
    float ink=a.y*light;
    vec3 c;
    if(a.x<1.5){
      float distanceLayer=mix(.79,1.,smoothstep(-.42,.21,P.z));
      float paint=ink*distanceLayer*(1.-fibre);
      c=a.x<.5?white*paint*whiteGain:red*paint*redGain;
    }else if(a.x<2.5){
      // Broken red brush marks on a solid black silhouette. The cutouts
      // move with the vine, independent of camera and viewing angle.
      float offset=sin(s*2.52-time*.97+P.x*.36);
      float band=abs(strand-.59*offset-.18*sin(s*6.5+.48*time)+tooth);
      float center=1.-smoothstep(.18,1.23,length(P.xy));
      float width=.115+.17*center+.162*sin(4.2*s-time*.52)+.051*cos(s*9.-1.1*time);
      float slash=1.-smoothstep(width-.019,width+.019,band);
      float trace=(1.-smoothstep(.021,.051,abs(strand+.43*offset-.26+tooth)))
                  *smoothstep(-.33,.58,sin(s*3.1+.85*time));
      c=vec3(.007,.001,.011)+red*ink*redGain*max(slash,trace)*(1.-fibre*.51);
    }else if(a.x<3.5){
      c=red*ink*redGain*(1.-fibre*.34);
    }else{
      c=vec3(.004,.001,.006);
    }
    color=vec4(c,1.);
  }`;
  const blur=`#version 300 es
  precision highp float;
  uniform sampler2D tex;
  uniform vec2 stepSize;
  in vec2 uv;
  out vec4 color;
  void main(){
    vec2 d=stepSize;
    vec3 c=texture(tex,uv).rgb*4.;
    c+=texture(tex,uv+d).rgb+texture(tex,uv-d).rgb;
    c+=texture(tex,uv+d*vec2(1,-1)).rgb+texture(tex,uv+d*vec2(-1,1)).rgb;
    c+=2.*(texture(tex,uv+vec2(d.x,0)).rgb+texture(tex,uv-vec2(d.x,0)).rgb+
           texture(tex,uv+vec2(0,d.y)).rgb+texture(tex,uv-vec2(0,d.y)).rgb);
    color=vec4(c*(1./16.),1.);
  }`;
  const finish=`#version 300 es
  precision highp float;
  uniform sampler2D tex;
  uniform sampler2D nearLight;
  uniform sampler2D midLight;
  uniform sampler2D farLight;
  uniform sampler2D haze;
  uniform float glow;
  uniform float fade;
  uniform float time;
  uniform float shift;
  in vec2 uv;
  out vec4 color;
  void main(){
    vec2 p=uv-.5;
    vec2 u=uv;
    float seed=dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715));
    float grain=fract(52.982*fract(seed+mod(time,7.3)*.021));
    vec3 c=texture(tex,u).rgb;
    if(shift>.00001){
      vec2 d=p*shift;
      c.r=texture(tex,u+d).r;
      c.b=texture(tex,u-d).b;
    }
    vec3 halo=texture(nearLight,u).rgb*.15+texture(midLight,u).rgb*.24+
              texture(farLight,u).rgb*.31+texture(haze,u).rgb*.37;
    c+=glow*halo*(vec3(1.,.77,.88)-c*.82);
    c*=1.035-.19*dot(p,p);
    c+=(grain-.5)*(.01+.032*max(c.r,c.b));
    color=vec4(c*fade,1.);
  }`;

  const {sin,cos,sqrt}=Math, tau=Math.PI*2;
  const stride=7;
  class Geometry {
    constructor(maxVerts){
      this.maxVerts=maxVerts;
      this.v=new Float32Array(maxVerts*stride);
      this.indices=new Uint32Array(maxVerts*6);
      this.path=new Float32Array(2048*5);
      this.frame=new Float32Array(2048*9);
      this.luts={};
      this.reset();
    }
    reset(){ this.n=0; this.ix=0; }
    circle(n){
      if(this.luts[n])return this.luts[n];
      let data=new Float32Array(n*2);
      for(let j=0;j<n;j++){data[j*2]=cos(tau*j/n);data[j*2+1]=sin(tau*j/n);}
      return this.luts[n]=data;
    }
    join(start,sides){
      let o=this.ix, i=this.indices;
      for(let k=0;k<sides;k++){
        let a=start+k,b=k===sides-1?start:a+1;
        i[o++]=a;i[o++]=b;i[o++]=a+sides;
        i[o++]=b;i[o++]=b+sides;i[o++]=a+sides;
      }
      this.ix=o;
    }
    // Evaluate a spine and carry its radial frame along the curve by parallel transport.
    // sample(u) returns x, y, z, radius, and illumination.
    stem(steps,sides,material,sample,thorns=0,seed=0,spikeScale=1,flat=1){
      const p=this.path,fr=this.frame,table=this.circle(sides),v=this.v;
      for(let i=0;i<=steps;i++){
        const a=sample(i/steps),j=i*5;
        p[j]=a[0];p[j+1]=a[1];p[j+2]=a[2];p[j+3]=a[3];p[j+4]=a[4]??1;
      }
      let ax=0,ay=1,az=0,dist=0;
      for(let i=0;i<=steps;i++){
        const j=i*5,lo=i?j-5:j,hi=i===steps?j:j+5;
        let dx=p[hi]-p[lo],dy=p[hi+1]-p[lo+1],dz=p[hi+2]-p[lo+2];
        const len=sqrt(dx*dx+dy*dy+dz*dz)||.00001;
        dx/=len;dy/=len;dz/=len;
        // A continuous starting normal prevents the thorns from flipping as a
        // steep wave travels past the first sample.
        if(i===0){ax=-dy;ay=dx;az=0;}
        const dot=ax*dx+ay*dy+az*dz;
        ax-=dx*dot;ay-=dy*dot;az-=dz*dot;
        const q=1/(sqrt(ax*ax+ay*ay+az*az)||1);
        ax*=q;ay*=q;az*=q;
        let bx=dy*az-dz*ay,by=dz*ax-dx*az,bz=dx*ay-dy*ax;
        const b=i*9;
        fr[b]=ax;fr[b+1]=ay;fr[b+2]=az;fr[b+3]=bx;fr[b+4]=by;
        fr[b+5]=bz;fr[b+6]=dx;fr[b+7]=dy;fr[b+8]=dz;
        const rad=p[j+3];
        if(i>0)dist+=len*.5;
        let o=this.n*stride;
        for(let k=0;k<sides;k++){
          let ca=table[k*2],sa=table[k*2+1],f=sa*flat;
          v[o++]=p[j]+(ca*ax+f*bx)*rad;
          v[o++]=p[j+1]+(ca*ay+f*by)*rad;
          v[o++]=p[j+2]+(ca*az+f*bz)*rad;
          v[o++]=material;v[o++]=p[j+4];v[o++]=dist+seed;v[o++]=ca;
        }
        if(i<steps)this.join(this.n,sides);
        this.n+=sides;
      }
      // Rose thorns grow out from broad, slightly flattened sockets and curl to a point.
      let state=(Math.floor(seed*91293)+36139)|0;
      const rnd=()=>{state=Math.imul(1664525,state)+1013904223|0;return (state>>>0)/4294967296};
      for(let i=0;i<thorns;i++){
        const u=(i+.16+.68*rnd())/thorns, id=Math.floor(u*steps), j=id*5, f=id*9;
        const angle=(i%2)*Math.PI+(rnd()-.5)*2.4+seed*.73+.77*sin(i*.65);
        const height=(1.45+2.9*rnd())*spikeScale;
        const curl=(rnd()-.59)*1.36;
        const radius=p[j+3];
        if(radius<.0012)continue;
        const ca=cos(angle),sa=sin(angle);
        let nx=ca*fr[f]+sa*fr[f+3],ny=ca*fr[f+1]+sa*fr[f+4],nz=ca*fr[f+2]+sa*fr[f+5];
        let dx=fr[f+6],dy=fr[f+7],dz=fr[f+8];
        let bx=dy*nz-dz*ny,by=dz*nx-dx*nz,bz=dx*ny-dy*nx;
        const ns=9,nr=5,tab=this.circle(ns);
        for(let h=0;h<=nr;h++){
          const t=(h/nr)**1.42;
          const off=radius*(.61+height*t), bend=radius*height*curl*(.6*t*t-.19*t);
          const rr=radius*(1.-t)*(.4+.62*(1.-t)**3);
          let cx=p[j]+nx*off+dx*bend,cy=p[j+1]+ny*off+dy*bend,cz=p[j+2]+nz*off+dz*bend;
          let o=this.n*stride;
          for(let k=0;k<ns;k++){
            let a=tab[k*2],b=tab[k*2+1];
            let D=rr*a*1.32,B=rr*b*.77;
            v[o++]=cx+D*dx+B*bx;v[o++]=cy+D*dy+B*by;v[o++]=cz+D*dz+B*bz;
            v[o++]=material;v[o++]=p[j+4];v[o++]=seed+u*dist+t*radius*height;v[o++]=a;
          }
          if(h<nr)this.join(this.n,ns);
          this.n+=ns;
        }
      }
    }
  }

  class Renderer extends Geometry {
    constructor(canvas,background,wide=false){
      super(wide?240000:150000);
      this.wide=wide;
      this.aspect=wide?8:16/9;
      this.canvas=canvas;
      let gl=this.gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance',depth:false});
      if(!gl)throw new Error('请使用支持 WebGL 2 的浏览器，并开启图形加速。');
      this.bg=this.program(quad,background);
      this.material=this.program(vertex,surface);
      this.down=this.program(quad,blur);
      this.post=this.program(quad,finish);
      this.vao=gl.createVertexArray(); gl.bindVertexArray(this.vao);
      this.vbo=gl.createBuffer();
      this.ebo=gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER,this.vbo);gl.bufferData(gl.ARRAY_BUFFER,this.v.byteLength,gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.ebo);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,this.indices.byteLength,gl.DYNAMIC_DRAW);
      for(let i=0;i<2;i++){
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i,i===1?4:3,gl.FLOAT,false,stride*4,i*12);
      }
      gl.bindVertexArray(null);
      this.samples=Math.min(4,gl.getParameter(gl.MAX_SAMPLES));
      this.targets=[];
    }
    program(v,f){
      const gl=this.gl,p=gl.createProgram();
      for (let [src,id] of [[v,gl.VERTEX_SHADER],[f,gl.FRAGMENT_SHADER]]){
        let sh=gl.createShader(id);
        gl.shaderSource(sh,src);gl.compileShader(sh);
        if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh));
        gl.attachShader(p,sh);gl.deleteShader(sh);
      }
      gl.linkProgram(p);
      if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
      const loc={};
      for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
        const key=gl.getActiveUniform(p,i).name;
        loc[key]=gl.getUniformLocation(p,key);
      }
      return (uniforms,images)=>{
        gl.useProgram(p);
        for(let key in uniforms){
          const u=uniforms[key];
          if(typeof u==='number')gl.uniform1f(loc[key],u);
          else gl.uniform2fv(loc[key],u);
        }
        let i=0;
        for(let key in images){
          gl.activeTexture(gl.TEXTURE0+i);
          gl.bindTexture(gl.TEXTURE_2D,images[key].tex);
          gl.uniform1i(loc[key],i++);
        }
      };
    }
    resize(width){
      const gl=this.gl;
      const w=Math.max(320,Math.round(width/16)*16), h=Math.round(w/this.aspect);
      if(this.w===w)return;
      this.w=this.canvas.width=w;this.h=this.canvas.height=h;
      if(this.msaa){
        gl.deleteRenderbuffer(this.depth);gl.deleteRenderbuffer(this.rgb);gl.deleteFramebuffer(this.msaa);
        for(let target of this.targets){gl.deleteTexture(target.tex);gl.deleteFramebuffer(target.fb);}
      }
      this.msaa=gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER,this.msaa);
      const attach=(type,format)=>{
        let rb=gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER,rb);
        gl.renderbufferStorageMultisample(gl.RENDERBUFFER,this.samples,format,w,h);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER,type,gl.RENDERBUFFER,rb);
        return rb;
      };
      this.depth=attach(gl.DEPTH_ATTACHMENT,gl.DEPTH_COMPONENT24);
      this.rgb=attach(gl.COLOR_ATTACHMENT0,gl.RGBA8);
      this.targets=[1,2,4,8,16,32].map(div=>{
        let x=Math.round(w/div),y=Math.round(h/div);
        let tex=gl.createTexture(),fb=gl.createFramebuffer();
        gl.bindTexture(gl.TEXTURE_2D,tex);
        gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,x,y);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        for(let wrap of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,wrap,gl.CLAMP_TO_EDGE);
        gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
        return {x,y,tex,fb};
      });
    }
    draw({time,light=1,glow=.5,fade=1,shift=0,cover=0,whiteGain=1,redGain=1,warmth=.36,panels}){
      const gl=this.gl,w=this.w,h=this.h,t=this.targets;
      gl.bindFramebuffer(gl.FRAMEBUFFER,this.msaa);
      gl.viewport(0,0,w,h);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST);
      this.bg({...panels,aspect:this.aspect});gl.drawArrays(gl.TRIANGLES,0,3);
      if(this.n>0){
        if(this.n>this.maxVerts)throw new Error('Too many vertices');
        gl.enable(gl.DEPTH_TEST);
        // A shallow projection keeps the thorns on the far wings from shearing.
        this.material({time,light,cover,whiteGain,redGain,warmth,invAspect:h/w,perspective:this.wide?.035:.19});
        gl.bindVertexArray(this.vao);gl.bindBuffer(gl.ARRAY_BUFFER,this.vbo);
        gl.bufferSubData(gl.ARRAY_BUFFER,0,this.v,0,this.n*stride);
        gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER,0,this.indices,0,this.ix);
        gl.drawElements(gl.TRIANGLES,this.ix,gl.UNSIGNED_INT,0);
        gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);
      }
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,t[0].fb);
      gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST);
      for(let i=1;i<t.length;i++){
        gl.bindFramebuffer(gl.FRAMEBUFFER,t[i].fb);
        gl.viewport(0,0,t[i].x,t[i].y);
        this.down({stepSize:[1.23/t[i-1].x,1.23/t[i-1].y]},{tex:t[i-1]});
        gl.drawArrays(gl.TRIANGLES,0,3);
      }
      // Offline exports can keep the final pass in a texture for the encoder.
      gl.bindFramebuffer(gl.FRAMEBUFFER,this.outputTarget ?? null);gl.viewport(0,0,w,h);
      this.post({glow,fade,shift,time},{tex:t[0],nearLight:t[2],midLight:t[3],farLight:t[4],haze:t[5]});
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
  }
  window.ThornRenderer=Renderer;
})();
