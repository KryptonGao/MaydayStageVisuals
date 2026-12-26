// Work in 1920 × 1080 stage coordinates, in linear light until the final exposure.
// All elements share an instanced quad. Even subpixel threads retain their energy.
(() => {
  'use strict';
  const spriteVert = `
    layout(location=0) in vec4 ends;
    layout(location=1) in vec4 params;
    uniform float pixel;
    out vec2 coord;
    flat out vec4 attr;
    flat out vec3 emission;

    vec3 colour(float t) {
      vec3 ruby = vec3(1., .012, .048);
      vec3 coals = vec3(1., .052, .0055);
      vec3 amber = vec3(1., .255, .021);
      vec3 gold = vec3(1., .51, .12);
      vec3 light = vec3(1., .86, .66);
      vec3 c = mix(ruby, coals, clamp(t+1.,0.,1.));
      c = mix(c, amber, clamp(t*2.5,0.,1.));
      c = mix(c, gold, clamp((t-.4)/.3,0.,1.));
      return mix(c, light, clamp((t-.7)/.3,0.,1.));
    }

    void main(){
      vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
      vec2 p;
      float k = params.w;
      emission = colour(params.z)*params.y;
      if (k==2. || k==3.) {
        vec2 radius = max(ends.zw,vec2(.75*pixel));
        emission *= min(1.,ends.z/radius.x)*min(1.,ends.w/radius.y);
        coord = (2.*corner-1.) * (k==2. ? 2.75 : 1.35);
        p = ends.xy+radius*coord;
        attr = vec4(k,0.,0.,0.);
      } else {
        vec2 v = ends.zw-ends.xy;
        float len=max(.001,length(v));
        v /= len;
        float r = .5*params.x;
        float aa = max(pixel*.67, r*.78);
        float pad = k==0. ? 0. : aa+r;
        coord = vec2(mix(-pad,len+pad,corner.x),(r+aa)*(corner.y*2.-1.));
        p = ends.xy + mat2(v,vec2(-v.y,v.x))*coord;
        attr = vec4(k,len,r,aa);
      }
      gl_Position=vec4(p*vec2(1./960.,-1./540.)+vec2(-1.,1.),0.,1.);
    }`;
  const spriteFrag = `
    in vec2 coord;
    flat in vec4 attr;
    flat in vec3 emission;
    out vec4 result;
    void main() {
      float k=attr.x;
      float a;
      if (k==2. || k==3.) {
        float r = dot(coord,coord);
        a = k==2. ? exp(-r) : (1.-smoothstep(.55,1.22,r))*(.6+.46*r);
      } else {
        float u=clamp(coord.x/attr.y,0.,1.);
        float r=attr.z;
        float w=attr.w;
        float d=length(vec2(coord.x-u*attr.y,coord.y));
        if (k==1.) r *= .26+.74*u;
        a = smoothstep(-w,w,r-d) - smoothstep(-w,w,-r-d);
        if (k==1.) a *= u*u*(1.7-.7*u);
        if (k==4.) a *= 1.-.73*u;
      }
      result=vec4(emission*a,1.);
    }`;
  const screenVert = `
    out vec2 uv;
    void main(){
      uv=vec2((gl_VertexID << 1)&2, gl_VertexID & 2);
      gl_Position=vec4(2.*uv-1.,0.,1.);
    }`;
  // Successive 2× low-pass filters. The reverse pass scatters the light over
  // multiple scales, keeping a sharp centre even in very bright passages.
  const filterFrag = `
    uniform sampler2D src;
    uniform float spread;
    in vec2 uv;
    out vec4 result;
    void main(){
      vec2 o = vec2(spread)/vec2(textureSize(src,0));
      vec3 c = texture(src,uv+o).rgb + texture(src,uv-o).rgb
             + texture(src,uv+vec2(o.x,-o.y)).rgb + texture(src,uv+vec2(-o.x,o.y)).rgb;
      result = vec4(.25*c,1.);
    }`;
  const compositeFrag = `
    uniform sampler2D src, halo;
    uniform float fade, poster, grain, rose, wash;
    in vec2 uv;
    out vec4 result;

    void main(){
      vec2 p=2.*uv-1.;
      vec3 raw = texture(src,uv).rgb;
      vec3 glow = texture(halo,uv).rgb;
      vec3 light = raw + glow*vec3(.28,.139,.10);
      light.g *= 1.-rose*.39;
      light.b += (light.r*.041+light.g*.11)*rose;
      vec2 title = (p-vec2(0.,.31)) * vec2(2.2,2.65);
      float cut = poster * exp(-dot(title,title)*1.45);
      light *= (1.-.98*cut)*(1.-.27*dot(p,p));
      vec3 c=1.-exp(-pow(max(vec3(0.),light), vec3(.82)));
      // Let the pinpricks burn through to a cooler white, like the LED wall.
      float hot=smoothstep(.8,3.7,light.b);
      c.b=mix(c.b,1.,hot*.75);
      c=mix(c,vec3(.918,.938,1.),hot*hot*(.39+.36*wash));
      c.b+=wash*(1.-c.b)*smoothstep(.32,.97,c.g)*.71;
      // A hint of emulsion in the shadows, and halation in the red channel.
      vec3 velvet = vec3(.015,.008,.021) + vec3(.016,.009,.013)*max(0.,1.-.73*dot(p,p));
      c += velvet*(1.-c);
      float noise=fract(52.982*fract(dot(gl_FragCoord.xy+grain,vec2(.06711056,.00583715))))-.5;
      c += (.009+.015*c.g)*noise;
      result=vec4(c*fade,1.);
    }`;

  window.GBLight = function(canvas) {
    const gl = canvas.getContext('webgl2', {
      alpha:false, depth:false, stencil:false, antialias:false, powerPreference:'high-performance'
    });
    if (!gl) return window.GBCanvas(canvas);
    const hdr = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');

    function program(vs,fs) {
      const p=gl.createProgram();
      for (const [type,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]) {
        const sh=gl.createShader(type);
        gl.shaderSource(sh,'#version 300 es\nprecision highp float;\n'+source);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
        gl.attachShader(p,sh);
        gl.deleteShader(sh);
      }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
      const u={};
      gl.useProgram(p);
      for (let i=0;i<gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);i++) {
        const n=gl.getActiveUniform(p,i).name;
        u[n] = gl.getUniformLocation(p,n);
      }
      if (u.src) gl.uniform1i(u.src,0);
      if (u.halo) gl.uniform1i(u.halo,1);
      return {p,u};
    }
    const particles=program(spriteVert,spriteFrag), filter=program(screenVert,filterFrag);
    const finish=program(screenVert,compositeFrag);
    const batch=gl.createVertexArray(), vertices=gl.createBuffer();
    gl.bindVertexArray(batch);
    gl.bindBuffer(gl.ARRAY_BUFFER,vertices);
    for (let a=0;a<2;a++) {
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a,4,gl.FLOAT,false,32,a*16);
      gl.vertexAttribDivisor(a,1);
    }
    gl.bindVertexArray(null);
    const layers=[];
    function buffer(w,h) {
      const tex=gl.createTexture(), fb=gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texStorage2D(gl.TEXTURE_2D,1,hdr ? gl.RGBA16F : gl.RGBA8,w,h);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
      return {w,h,tex,fb};
    }
    function resize(w,h) {
      if (layers.length && canvas.width===w && canvas.height===h) return;
      canvas.width=w; canvas.height=h;
      for(const layer of layers) {
        gl.deleteFramebuffer(layer.fb);
        gl.deleteTexture(layer.tex);
      }
      layers.length=0;
      for(let i=0;i<7;i++) layers.push(buffer(w>>i,h>>i));
    }
    function target(layer) {
      gl.bindFramebuffer(gl.FRAMEBUFFER,layer.fb);
      gl.viewport(0,0,layer.w,layer.h);
    }
    function blur(i,j) {
      target(layers[j]);
      gl.bindTexture(gl.TEXTURE_2D,layers[i].tex);
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
    function draw(data,count,w,h,state) {
      if (gl.isContextLost()) return;
      gl.activeTexture(gl.TEXTURE0);
      resize(w,h);
      target(layers[0]);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE,gl.ONE);
      gl.useProgram(particles.p);
      gl.uniform1f(particles.u.pixel,1920/w);
      gl.bindVertexArray(batch);
      gl.bindBuffer(gl.ARRAY_BUFFER,vertices);
      gl.bufferData(gl.ARRAY_BUFFER,data,gl.STREAM_DRAW,0,count*8);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,count);
      gl.bindVertexArray(null);

      gl.disable(gl.BLEND);
      gl.useProgram(filter.p);
      gl.uniform1f(filter.u.spread,.75);
      for (let i=1;i<layers.length;i++) blur(i-1,i);
      gl.enable(gl.BLEND);
      gl.uniform1f(filter.u.spread,.64);
      for (let i=layers.length-1;i>1;i--) blur(i,i-1);

      gl.disable(gl.BLEND);
      gl.useProgram(finish.p);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.viewport(0,0,w,h);
      gl.bindTexture(gl.TEXTURE_2D,layers[0].tex);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D,layers[1].tex);
      gl.uniform1f(finish.u.fade,state.fade);
      gl.uniform1f(finish.u.poster,state.poster ? 1 : 0);
      gl.uniform1f(finish.u.rose,state.poster ? 0 : state.rose);
      gl.uniform1f(finish.u.wash,state.wash);
      gl.uniform1f(finish.u.grain,Math.floor(state.time*24)%97);
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
    return {draw};
  };
})();
