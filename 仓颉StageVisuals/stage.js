// All assets are generated locally. No fetch, server, or wall clock dependency during playback.
class Stage {
  constructor(canvas) {
    const gl=this.gl=canvas.getContext("webgl2",{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:"high-performance"});
    if(!gl) throw Error("当前浏览器未启用 WebGL 2，请用启用硬件加速的 Safari 或 Chrome 打开。");
    const compile=(src,kind)=>{
      const s=gl.createShader(kind);
      gl.shaderSource(s,'#version 300 es\n'+GLSL.global+src);
      gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      return s;
    };
    const program=(vert,frag)=>{
      const p=gl.createProgram();
      gl.attachShader(p,compile(vert,gl.VERTEX_SHADER));
      gl.attachShader(p,compile(frag,gl.FRAGMENT_SHADER));
      gl.linkProgram(p);
      if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
      const u={};
      for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
        const key=gl.getActiveUniform(p,i).name;u[key]=gl.getUniformLocation(p,key);
      }
      gl.useProgram(p);
      if(u.field)gl.uniform1i(u.field,0);
      if(u.ink)gl.uniform1i(u.ink,1);
      if(u.scene)gl.uniform1i(u.scene,2);
      return {p,u};
    };
    this.sky=program(GLSL.quad,GLSL.sky);
    this.stars=program(GLSL.starV,GLSL.starF);
    this.stone=program(GLSL.stoneV,GLSL.stoneF);
    this.title=program(GLSL.quad,GLSL.titleF);
    this.post=program(GLSL.quad,GLSL.finish);
    const texture=(repeat=false)=>{
      const tex=gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);
      return tex;
    };
    let state=7301;
    const rnd=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
    gl.activeTexture(gl.TEXTURE0);texture(true);
    const size=1024;
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,this.field(size,rnd));
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.activeTexture(gl.TEXTURE1);
    const ink=({source,moves,width,height,rgba})=>{
      const tex=texture();
      if(rgba)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
      else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
      gl.generateMipmap(gl.TEXTURE_2D);
      return {tex,moves};
    };
    this.words=Score.stones.map((_,i)=>ink(ScriptArt.main(i)));
    this.minis=Score.other.map((v,i)=>ink(ScriptArt.mini(v,i)));
    this.poster=ink(ScriptArt.poster());
    gl.activeTexture(gl.TEXTURE2);
    this.scene=texture();
    this.buffer=gl.createFramebuffer();
    const points=data=>{
      const array=gl.createVertexArray();
      gl.bindVertexArray(array);
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
      for(let i=0;i<2;i++){
        gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16);
      }
      gl.bindVertexArray(null);
      return array;
    };
    this.count=13100;
    this.points=points(Float32Array.from({length:this.count*8},rnd));
    for(const word of this.words){
      const trail=word.moves.flatMap(([time,x,y])=>[x,y,time,rnd(),rnd(),rnd(),rnd(),rnd()]);
      word.points=points(new Float32Array(trail));
    }
    this.resize();
  }
  // Seamless multiscale value noise, vertical fibres, grain and the occasional hairline scratch.
  field(n,random){
    const rgba=new Uint8ClampedArray(n*n*4),values=new Float32Array(n*n);
    const octave=(w,h,strength)=>{
      const knot=Float32Array.from({length:w*h},()=>random()-.5);
      for(let j=0;j<n;j++){
        const y=j*h/n,ya=(y|0)*w,yb=((y|0)+1)%h*w;
        let v=y%1; v=v*v*(3-2*v);
        for(let i=0;i<n;i++){
          const x=i*w/n,xa=x|0,xb=(xa+1)%w;
          let u=x%1; u=u*u*(3-2*u);
          const a=knot[ya+xa]*(1-u)+knot[ya+xb]*u,b=knot[yb+xa]*(1-u)+knot[yb+xb]*u;
          values[j*n+i]+=(a*(1-v)+b*v)*strength;
        }
      }
    };
    for(let i=0;i<=7;i++)octave(8<<i,8<<i,147*Math.pow(.75,i));
    for(let i=0;i<values.length;i++)rgba[4*i]=128+values[i];
    values.fill(0);
    for(let i=0;i<6;i++)octave(32<<i,4<<i,109*Math.pow(.83,i));
    for(let i=0;i<values.length;i++){rgba[4*i+1]=128+values[i];rgba[4*i+2]=random()*256;}
    for(let j=0;j<3600;j++){
      const x0=random()*n,y0=random()*n,len=2+random()**4*180;
      const bend=(random()-.5)*.05,theta=random()*6,dx=j%5===0?Math.cos(theta):bend;
      const dy=j%5===0?Math.sin(theta):1,alpha=random()**2;
      for(let i=0;i<len;i++){
        const x=(x0+dx*i+n)%n|0,y=(y0+i*dy+n)%n|0;
        rgba[4*(y*n+x)+3]=alpha*(.5+.5*random())*255*Math.sin(i*Math.PI/len);
      }
    }
    return new Uint8Array(rgba.buffer);
  }
  resize(limit=2560) {
    const gl=this.gl,c=gl.canvas;
    const w=Math.min(limit,Math.max(640,Math.round(c.clientWidth*devicePixelRatio/16)*16)),h=w/16*9;
    if(this.w===w&&this.h===h)return;
    c.width=this.w=w;c.height=this.h=h;
    gl.viewport(0,0,w,h);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D,this.scene);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,this.scene,0);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  }
  use({p,u},f){
    const g=this.gl;
    g.useProgram(p);
    if(u.cue)g.uniform4f(u.cue,f.t,f.pulse,f.strike,f.cover);
    if(u.act)g.uniform4f(u.act,f.air,f.light,f.rays,f.rise);
    if(u.sound)g.uniform4f(u.sound,f.bass,f.hi,f.bright,0);
    if(u.res)g.uniform2f(u.res,this.w,this.h);
    return u;
  }
  stones(f) {
    const gl=this.gl,u=this.use(this.stone,f),{t,cover}=f;
    const {sin}=Math,{ease,clamp}=Score;
    const trails=[];
    const draw=(image,id,[x,y,w,h,angle,turn],ink,lit,type,alpha)=>{
      if(alpha<.001)return;
      gl.bindTexture(gl.TEXTURE_2D,image.tex);
      gl.uniform4f(u.rect,x,y,w,h);
      gl.uniform2f(u.turn,angle,turn);
      // 用固定的退深方向投影八个角。小石按初始位置朝向舞台中央。
      const main=id<4;
      const side=x<960?1:-1;
      const pitch=main ? -.212 : (Score.other[id-4][4][1]<540 ? .24 : -.24);
      const yaw=side*(main ? (id===0||id===3 ? .315 : .265) : .39);
      const depth=Math.min(w,h)*(main ? .51 : .57);
      gl.uniform3f(u.axis,yaw*depth,pitch*depth,Math.sqrt(1-yaw*yaw-pitch*pitch)*depth);
      gl.uniform4f(u.timing,ink,lit,type,alpha);
      gl.uniform1f(u.korean,id<4 ? (cover?0:ease((t-Score.stones[id].ko)/2.4)) : ease((t-189.84)/6.4));
      let px=0,py=0,power=0;
      const clock=lit>-.12?lit:ink;
      if(image.moves&&clock>0&&clock<1.3){
        const range=lit>-.12?Score.stones[id].lit:Score.stones[id].ink;
        trails.push({image,x,y,w,h,angle,turn,clock,duration:range[1]-range[0]});
      }
      if(image.moves && clock>-.05&&clock<1.08) {
        const list=image.moves;
        let b=list.findIndex(p=>p[0]>=clock);
        if(b<0)b=list.length-1;
        const v=list[b],a=list[Math.max(0,b-1)];
        const m=clamp((clock-a[0])/(v[0]-a[0]||.001));
        px=a[1]+m*(v[1]-a[1]);py=a[2]+m*(v[2]-a[2]);
        power=ease((clock+.05)/.064)*(1-ease((clock-.978)/.10))*(.97+.19*sin(28*t));
      }
      gl.uniform4f(u.pen,px,py,power,id);
      gl.drawArrays(gl.TRIANGLES,0,6+36);
    };
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    if(cover){
      Score.titleStones.forEach((pose,i)=>{
        draw(this.words[i],i,pose,-1,-1,0,(i===0||i===3) ? .31 : .24);
      });
      return;
    }
    for(let j=0;j<Score.other.length;j++){
      const entry=Score.other[j];
      const pose=Score.smallPose(entry,t);
      if(!pose)continue;
      const [word,,start,brightness]=entry;
      const arrived=ease((t-start)/(j<16?3.5:1.35));
      if(word==='놓치다'){
        draw(this.minis[j],4+j,pose,2,ease((t-186.64)/2.1),1,arrived*(.9+.08*sin(.71*t)));
        continue;
      }
      const opacity=arrived*brightness*((j<16?.63:.8)+.135*sin(.79*t+j)+.21*f.pulse);
      draw(this.minis[j],4+j,pose,2,2,1,opacity);
    }
    Score.stones.forEach((p,i)=>{
      const intro=ease((t-.84-i*.255)/3.85);
      const pen=([a,b])=>Math.max(-1,Math.min(2,(t-a)/(b-a)));
      const alpha=intro*(.916+.08*sin(t*.44+i));
      draw(this.words[i],i,p.pose,pen(p.ink),pen(p.lit),ease((t-p.type)/6)*(.61+f.rise*.39),alpha);
    });
    // Each particle carries the exact contact time of the brush at its point of origin.
    for(const v of trails){
      gl.blendFunc(gl.ONE,gl.ONE);
      const a=this.use(this.stars,f);
      gl.uniform1f(a.layer,2);
      gl.uniform4f(a.rect,v.x,v.y,v.w,v.h);
      gl.uniform4f(a.trace,v.angle,v.turn,v.clock,v.duration);
      gl.bindVertexArray(v.image.points);
      gl.drawArrays(gl.POINTS,0,v.image.moves.length);
      gl.bindVertexArray(null);
    }
  }
  render(time,poster=false,gain=1) {
    const g=this.gl;
    const f=Score.frame(time,poster?1:0);
    if(poster)Object.assign(f,{light:.67,air:.88,strike:0,fade:1,pulse:.27,bass:.27,hi:0,rays:0,rise:0,bright:0});
    g.bindFramebuffer(g.FRAMEBUFFER,this.buffer);
    g.disable(g.BLEND);
    this.use(this.sky,f);g.drawArrays(g.TRIANGLES,0,3);
    g.enable(g.BLEND);
    const particles=(layer,offset,count)=>{
      g.blendFunc(g.ONE,g.ONE);
      const u=this.use(this.stars,f);
      g.uniform1f(u.layer,layer);
      g.bindVertexArray(this.points);g.drawArrays(g.POINTS,offset,count);g.bindVertexArray(null);
    };
    particles(0,0,6800);particles(1,6800,5210);
    g.activeTexture(g.TEXTURE1);
    // 凸体的可见面互不覆盖，背面剔除避免背光透过石面。
    g.enable(g.CULL_FACE);
    this.stones(f);
    g.disable(g.CULL_FACE);
    particles(0,12010,this.count-12010);
    if(poster) {
      this.use(this.title,f);
      g.bindTexture(g.TEXTURE_2D,this.poster.tex);
      g.drawArrays(g.TRIANGLES,0,3);
    }
    g.disable(g.BLEND);
    g.bindFramebuffer(g.FRAMEBUFFER,null);
    g.activeTexture(g.TEXTURE2);
    g.generateMipmap(g.TEXTURE_2D);
    const u=this.use(this.post,f);
    g.uniform1f(u.fade,f.fade*gain);
    g.drawArrays(g.TRIANGLES,0,3);
  }
}
