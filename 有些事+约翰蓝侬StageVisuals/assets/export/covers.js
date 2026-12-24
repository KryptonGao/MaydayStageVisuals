// Print artwork for the two aspect ratios, composed with the actual show models.
window.posterArt = function(vertical,wordmark){
  const W=vertical?1080:1920, H=vertical?1920:1080;
  const art=document.createElement('canvas');
  art.width=W*2; art.height=H*2;
  const c=art.getContext('2d',{alpha:false,willReadFrequently:true});
  c.scale(2,2);
  const {PI,sin,cos}=Math, tau=2*PI, {hash}=Dir;
  const ink=['#ff3c51','#ffce31','#1ef298','#0fcaff','#ff2cbd'];
  function radial(x,y,w,h,rgb,opacity=1,angle=0){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(w,h);
    c.globalAlpha*=opacity;
    let g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,rgb);g.addColorStop(.46,rgb+'8c');g.addColorStop(1,rgb+'00');
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  function dot(x,y,r,color){
    c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill();
  }
  function star(x,y,r,col,rot=0){
    c.save();c.translate(x,y);c.rotate(rot);
    radial(0,0,2.6*r,2.6*r,col,.32);
    c.scale(r,r*1.29);c.beginPath();c.moveTo(0,-1);
    for(let i=0;i<4;i++){
      c.bezierCurveTo(.08,-.22,.18,-.07,1,0);c.rotate(PI/2);
    }
    c.closePath();c.fillStyle=col;c.fill();
    c.restore();
  }
  function sky(){
    c.fillStyle='#080621';c.fillRect(0,0,W,H);
    const x=vertical?555:1420, y=vertical?1250:537;
    radial(x,y,981,943,'#3021c6',.94);
    radial(x-133,y+90,690,727,'#8f38ec',.76);
    radial(x+277,y-229,666,714,'#0051bf',.81);
    radial(x-55,y+411,994,452,'#101055',.61,-.31);
    radial(W*.25,H*.22,760,657,'#342388',.43,-.4);
    radial(0,0,771,486,'#481451',.28);
    c.save();c.globalCompositeOperation='screen';
    for(let j=1;j<=1000;j++){
      let x=hash(j+33)*W,y=hash(j+1323)*H,s=hash(j+.1)**4;
      c.globalAlpha=(.18+.62*s)*((vertical?y<810:x<950)?.55:1);
      dot(x,y,.4+1.55*s,j%3?'#fff1f3':'#afa4ff');
      if(s>.95)radial(x,y,8,8,'#c28fff',.65);
    }
    c.restore();
    // Fine arcs like the grooves of a record behind the floating cast.
    c.save();c.translate(x,y);
    for(let i=0;i<22;i++){
      const r=290+i*17.5;
      c.beginPath();c.arc(0,0,r,-2.55+i*.024,.6+i*.065);
      c.lineWidth=i%6?.95:3.25;
      c.strokeStyle=i%6?'#c7dcff1a':'#bcd4ff29';c.stroke();
    }
    c.restore();
  }
  function ribbons(){
    c.save();
    for(let i=0;i<5;i++){
      let o=(i-2)*31;
      c.beginPath();
      if(vertical){
        c.moveTo(-100,1040+o);c.bezierCurveTo(110,2010+o*1.7,904,1780-o*.05,1220,932+o*2);
      }else{
        c.moveTo(-65,923+o*1.25);c.bezierCurveTo(873,1201+o*.37,1836,826+o*.9,2000,71+o*1.75);
      }
      c.lineWidth=25;
      const g=c.createLinearGradient(0,H,vertical?970:W,vertical?H-40:H-550);
      const col=ink[i];
      g.addColorStop(0,col+(vertical?'ed':'23'));g.addColorStop(.28,col+'93');
      g.addColorStop(.53,col);g.addColorStop(.84,col+'fa');g.addColorStop(1,col+'9d');
      c.strokeStyle=g;c.shadowBlur=49;c.shadowColor=col+'55';c.stroke();
      c.lineWidth=1.8;c.strokeStyle='#ffffff75';c.shadowBlur=0;c.stroke();
    }
    c.restore();
  }
  function crew(){
    // Different spacing and silhouette for the tall print.
    const actors=vertical?[
      [3,258,1036,205,-.14,-.169,-.29,1],
      [2,752,999,222,.14,-.147,.27,1],
      [1,226,1465,177,-.09,.085,-.21,0],
      [4,841,1446,192,.174,.126,.32,0],
      [0,525,1258,277,-.083,-.141,-.125,1],
    ]:[
      [3,1163,294,195,-.187,-.169,-.279,1],
      [2,1610,280,217,.099,-.141,.25,1],
      [1,1106,722,176,-.077,.086,-.23,0],
      [4,1681,717,196,.205,.104,.27,0],
      [0,1375,552,260,-.092,-.095,-.104,1],
    ];
    for(const [k,x,y,r,yaw,pitch,roll,open] of actors){
      const col=Balls.palette[k];
      radial(x,y,1.52*r,1.49*r,col,.24);
      radial(x+17,y+43,1.17*r,1.18*r,'#05032a',.96);
      c.save();
      c.shadowColor='#03012b88';c.shadowOffsetY=26;c.shadowBlur=55;
      dot(x,y,r-2,'#111133');c.restore();
      Balls.ball(c,k,x,y,r,{yaw,pitch,roll,open,tooth:true,large:k===2,look:vertical?-.28:-.62});
    }
  }
  function mast(x,y,z){
    c.save();c.translate(x,y);c.scale(z,z);
    c.save();c.transform(1,0,-.165,1,0,0);
    c.fillStyle='#fffef6';c.fill(new Path2D(wordmark),'evenodd');c.restore();
    ink.forEach((col,i)=>dot(280+23*i,18,8.5,col));
    c.restore();
  }
  function headline(text,x,y,sz,tracking,accent=false){
    c.save();c.translate(x,y);c.transform(1,0,-.105,1,0,0);
    c.font='700 '+sz+'px LyricHan';
    c.textBaseline='alphabetic';c.lineJoin='round';
    const step=sz+tracking;
    function print(col,dy,weight){
      c.lineWidth=weight;c.strokeStyle=c.fillStyle=col;
      for(let i=0;i<text.length;i++){
        const x=step*i;
        if(text[i]==='+'){
          c.fillRect(x+sz*.064,-sz*.462+dy,sz*.71,sz*.184);
          c.fillRect(x+sz*.327,-sz*.725+dy,sz*.184,sz*.71);
        }else{
          c.strokeText(text[i],x,dy);c.fillText(text[i],x,dy);
        }
      }
    }
    c.shadowColor='#020120ba';c.shadowBlur=38;c.shadowOffsetY=25;
    print('#0d0736',6,sz*.034);
    c.shadowColor='transparent';
    for(let d=4.5;d>=1;d-=.7)print(accent?'#e36a18':'#8670e0',d,sz*.019);
    const face=c.createLinearGradient(0,-sz*.82,0,sz*.05);
    face.addColorStop(0,accent?'#fff67b':'#ffffff');
    face.addColorStop(.59,accent?'#ffda27':'#fffefa');
    face.addColorStop(1,accent?'#ffb91e':'#dedfff');
    print(face,0,sz*.019);
    c.restore();
  }
  function titles(){
    c.save();
    if(vertical){
      c.translate(532,440);c.rotate(-.067);
      mast(-214,-285,1.12);
      headline('有些事现在不做',-445,-76,126,1);
      headline('一辈子都不会做了',-449,62,112,1);
      headline('+约翰蓝侬',-361,241,140,2,true);
    }else{
      c.translate(490,531);c.rotate(-.070);
      mast(-333,-295,1.06);
      headline('有些事现在不做',-354,-82,113,.7);
      headline('一辈子都不会做了',-365,46,101,.75);
      headline('+约翰蓝侬',-395,216,133,1,true);
    }
    c.restore();
  }
  function sparkle(){
    const stars=vertical?[
      [80,179,18,4],[861,173,24,1],[993,542,13,3],[117,704,19,3],
      [417,806,28,5],[866,772,11,4],[991,1143,24,1],[54,1260,15,5],
      [856,1696,19,3],[131,1693,22,1],[616,1805,10,5],[390,1605,16,4]
    ]:[
      [98,169,19,4],[704,181,13,3],[936,270,25,1],[829,693,15,4],
      [1323,88,21,5],[1853,247,22,1],[945,877,16,5],[1411,919,33,5],
      [663,907,28,1],[1678,990,13,4],[228,834,11,3],[1843,921,12,2]
    ];
    for(const [x,y,r,k] of stars)star(x,y,r,ink[k]||'#fffede',(hash(x)-.5)*.61);
  }
  sky();ribbons();crew();titles();sparkle();
  const output=document.createElement('canvas');
  output.width=W;output.height=H;
  const pen=output.getContext('2d',{alpha:false});
  pen.imageSmoothingQuality='high';pen.drawImage(art,0,0,W,H);
  return output.toDataURL('image/png').split(',')[1];
};
