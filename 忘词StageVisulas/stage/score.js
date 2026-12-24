// Cue times follow the supplied album take. Fast syllables use the sixteenth-note grid.
window.createScore = function createScore(canvas) {
  const ctx=canvas.getContext('2d');
  const {line,signature,glyph,smooth}=window.Ink;
  const scenes=[];
  const unit=3/14, measure=unit*16;
  function page(start,end,compose,options={}){
    const events=[];
    const id=scenes.length+1;
    function write(text,x,y,size,at=0,step=unit,style={}){
      const chars=[...text], n=chars.length;
      const {gap=1,slope=-.07,angle=0,delay=0}=style;
      let pos=0;
      const letters=chars.map((ch,j)=>{
        Ink.prepare(ch);
        const noise=Math.sin((events.length*13.3+j*5.66+id*15)*17.07);
        const s=size*(1+.057*noise)*(style.scales?.[j]??1)*(ch==='一'?.66:1);
        const dx=size*(ch==='一'?.66:ch==='了'?.67:ch==='的'?.82:ch==='個'?.86:ch==='做'?1.2:ch==='豁'?1.2:ch==='這'?.76:1)*gap;
        const off=pos+dx*.5;
        pos+=dx;
        return {ch,s,off,
          time:at+(Array.isArray(step)?step[j]:j*step),
          dy:(style.ys?.[j]??0)+size*.063*Math.sin(j*3.91+id*14.7+events.length*.98),
          tilt:angle+noise*.057+.047*Math.cos(j*4.31+id),
          skew:.035*Math.cos(j*17.1+id*2.18),
          duration:style.duration||Math.min(.355, (Array.isArray(step) ? .23 : step)*1.02)
        };
      });
      events.push((local)=>{
        for(const l of letters){
          const f=(local-l.time-delay)/l.duration;
          if(f<=0)continue;
          const dx=l.off-pos*.5;
          ctx.save();
          const v=1-smooth(f*.89);
          ctx.translate(x+dx+v*4,y+l.dy+slope*dx+v*8);
          ctx.rotate(l.tilt+v*.045);
          ctx.scale(l.s*.01,l.s*.01);
          ctx.transform(1,0,l.skew,1,-50,-50);
          glyph(ctx,l.ch,f);
          ctx.restore();
        }
      });
    }
    function mark(d,at,duration=.38,width=3.4,opacity=.96){
      events.push(local=>{
        if(local<=at)return;
        ctx.save();
        ctx.globalAlpha*=opacity;
        line(ctx,d,width,(local-at)/duration,true);
        ctx.restore();
      });
    }
    function ring(x,y,w,h,at,spin=-.215,count=1.06,duration=.51){
      const pts=[];
      const m=Math.ceil(69*count);
      for(let j=0;j<=m;j++){
        const a=1.79+j/m*count*Math.PI*2;
        const r=1.035-.062*j/m+.016*Math.cos(a*3+id)-.012*Math.sin(a*4.5);
        const dx=w*.5*r*Math.cos(a)+10*j/m,dy=h*.5*r*Math.sin(a)+8*j/m;
        pts.push([x+dx*Math.cos(spin)-dy*Math.sin(spin),y+dx*Math.sin(spin)+dy*Math.cos(spin)]);
      }
      mark('M'+pts.map(p=>p.map(x=>x.toFixed(1)).join(' ')).join(' L'),at,duration,count>1.7?3.4:3.8);
    }
    function cross(x,y,s,at,a=.4){
      mark('M'+(x-s*.63)+' '+(y-s*a)+' Q'+x+' '+(y+4)+' '+(x+s*.61)+' '+(y+s*a),at,.14,4.1);
      mark('M'+(x-s*.41)+' '+(y+s*.55)+' L'+(x+s*.44)+' '+(y-s*.59),at+.14,.13,3.6);
    }
    function underline(x,y,w,at,dy=-18){
      mark('M'+x+' '+y+' Q'+(x+w*.56)+' '+(y+dy-18)+' '+(x+w)+' '+(y+dy),at,.34,3.65);
    }
    function scratch(x,y,w,h,at,turns=11,dt=.77){
      let d='M'+x+' '+(y+h*.4);
      for(let j=0;j<turns;j++){
        const dir=j%2===0?1:-1;
        const ex=x+w*((j+1)/turns*.72+.14+.19*dir)+Math.sin(j*91)*24;
        const ey=y-dir*h*(.53+.19*Math.sin(j*4.6))+18*Math.cos(j*11);
        d+=' Q'+(ex+dir*32)+' '+(ey+dir*7)+' '+ex+' '+ey;
      }
      mark(d,at,dt,3.9,.88);
    }
    compose({write,mark,ring,cross,underline,scratch});
    scenes.push({start:start-.095,end,events,options,id});
  }
  function hum(t,end,variant){
    page(t,end,({write,mark,cross})=>{
      write('嗯',531,500,variant?190:207,0,.35);
      write('嗯',771,534,variant?131:174,.43,.32);
      write('搭',1108,variant?492:551,165,1.69,.315);
      write('啦',1337,variant?570:517,173,2.13,.32);
      if(variant===1) {
        mark('M943 657 Q1213 484 1547 438',2.29,.38,2.7,.75);
        mark('M953 687 L1500 448',2.45,.47,2.4,.57);
      }else if(variant===2) {
        cross(1336,302,74,2.08);
        cross(1478,382,49,2.46);
      }
    });
  }
  function remember(t,end,lapse=false){
    page(t,end,({write,mark})=>{
      write(lapse?'我又':'想起',652,570,194,0,.42,{gap:1.08,ys:[3,-9],scales:[1.03,1.06]});
      if(lapse)mark('M624 679 Q1087 617 1577 689',.61,.56,4.25);
      write(lapse?'忘':'來',1195,486,184,1.31,.32);
      write('了',1384,519,235,1.74,.24);
    });
  }
  hum(28.64,31.97,0);
  remember(32.07,34.40,true);
  page(34.44,37.79,({write,scratch,ring})=>{
    write('我應該',388,561,136,0,unit,{gap:.98});
    write('應該',702,498,163,unit*3,unit,{gap:.88,ys:[6,-14]});
    write('應該',926,572,109,unit*5,unit);
    write('應該',1145,533,101,unit*7,unit);
    write('唱什麼',1520,488,136,unit*9,unit);
    scratch(321,545,767,174,.95,14,1.31);
    ring(1518,475,565,238,2.49,-.37,1.07,.58);
  });
  page(37.87,42.19,({write,mark})=>{
    write('我應該',379,566,138,0,unit,{gap:.94});
    write('應該',687,540,122,unit*3,unit);
    write('應該',922,530,107,unit*5,unit);
    write('應該',1167,444,106,unit*7,unit);
    write('怎麼做',1521,546,143,unit*9,unit,{gap:1.06,scales:[1,1,1.3]});
    mark('M1282 667 Q1589 630 1799 637 Q1562 624 1301 700',2.49,.53,4.2);
  });
  hum(42.35,45.68,1);
  remember(45.78,48.08);

  function insist(t,repeat){
    page(t,t+measure-.05,({write,ring})=>{
      write('我好像',356,545,138,0,unit,{gap:1.055});
      write('好像',711,565,124,unit*3,unit);
      write('好像',948,557,110,unit*5,unit);
      write('好像',1158,538,93,unit*7,unit);
      write('應該說',1513,513,141,unit*9,unit,{gap:1.04});
      if(repeat)ring(486,528,147,196,1.16,.29,1.72);
      else ring(483,524,158,210,1.36,.27,.93);
    });
    page(t+measure,t+measure*2-.055,({write,scratch})=>{
      write('我好想',369,526,135,0,unit,{gap:1.054});
      write('好想',705,571,107,unit*3,unit);
      write('好想',923,552,115,unit*5,unit);
      write('好想',1168,526,120,unit*7,unit);
      write('對你說',1535,524,137,unit*9,unit,{gap:1.09});
      scratch(567,542,730,134,.81,16,1.45);
    });
  }
  function face(t,repeat){
    page(t,t+measure-.045,({write,mark})=>{
      write('在你的面前我就',574,557,116,0,unit,{gap:1.03,slope:-.034});
      write('變得',1113,433,113,unit*7,unit);
      write('很笨拙',1491,577,125,unit*9,unit,{gap:1.09});
      if(!repeat)mark('M284 621 Q295 513 313 470 Q517 405 763 423 L749 606 Q569 602 291 643 L316 458',1.01,.61,3.8);
      mark('M1193 539 Q1464 579 1787 635',2.43,.26,3.15);
      mark('M1253 642 Q1422 573 1705 513',2.7,.27,3.3);
    });
    page(t+measure,t+2*measure+.38,({write,mark})=>{
      write('就像是一個',472,555,122,0,unit,{gap:1.11,slope:.025});
      write('不斷忘詞',1038,528,118,unit*5,unit,{slope:-.096});
      write('的歌手',1493,555,128,unit*9,unit,{gap:1.13});
      if(repeat)mark('M991 658 Q1124 615 1269 605 L1063 620',2.11,.47,3.6);
    });
  }
  function rehearse(t,v){
    page(t,t+1.88,({write,ring})=>{
      write('我練習過',613,589,165,0,[0,.21,.44,.66],{slope:-.12});
      write('彩排過',1324,459,167,.89,[0,.22,.45]);
      ring(690,570,579,236,.56,-.28,1,.37);
      ring(1325,452,611,254,1.4,-.21,1,.36);
    });
    page(t+1.93,t+6.22,({write,underline,ring,mark})=>{
      write('這個時候',609,456,158,0,[0,.23,.44,.65],{gap:1.11,slope:-.045});
      if(v===0)underline(225,587,741,.76,-25);
      if(v===1)mark('M269 607 L284 380 Q454 331 613 337 L604 558 L291 597 L308 391',.89,.48,4.25);
      if(v===2)ring(659,437,660,299,.79,-.27,1.1,.69);
      write('卻又',1006,627,133,1.64,.22);
      write('說不出口',1430,596,146,2.06,[0,.25,.44,.65],{slope:-.11});
      if(v===2)underline(1136,705,597,2.86,-43);
    });
  }
  function you(t,v,pickup=true){
    page(t-.44,t+measure-.07,({write,cross,ring,mark})=>{
      if(pickup)write('喔你',383,566,156,0,.44,{gap:1.02});
      else write('你',385,546,169,.44,.35);
      write('你的溫柔',893,472,140,1.27,unit,{gap:1.12});
      write('感動了我',1470,568,134,2.13,unit,{gap:1.04,slope:-.04});
      if(v===0){
        cross(520,314,113,.85,.32);cross(743,360,84,1.28,.32);
      }else if(v===1){
        mark('M485 669 C514 523 691 533 609 658 C569 709 474 747 539 676 Q640 569 582 693 L541 745',.93,.59,3.55);
        mark('M887 599 L1190 532 L975 602',2.08,.44,3.5);
      }else if(v===3){
        ring(924,481,664,260,1.99,-.18,1.81,.73);
        cross(1698,348,84,2.72);cross(1738,510,58,3.03);cross(1516,721,54,3.24);
      }
    });
    page(t+measure,t+measure*2-.04,({write,mark})=>{
      write('我',369,543,168,0,.31);
      write('忍耐太久',859,v===3?584:494,133,.8,unit,{gap:1.022,slope:v===3?.05:-.081});
      write('內傷太重',1419,v===3?437:568,143,1.68,unit,{gap:.99,slope:.12,ys:[-10,2,6,21]});
      if(v!==3)mark('M1138 605 Q1432 550 1733 592 L1288 634 Q1511 592 1683 649 L1282 660 Q1510 628 1760 681',2.41,.69,3.4,.93);
      else mark('M565 534 Q831 575 1156 648 L864 587',1.48,.44,6.2);
    });
  }
  function vow(t,final){
    page(t,t+measure-.04,({write,mark,ring})=>{
      write('在',329,538,187,0,.35);
      write('這一秒',821,403,153,.82,unit,{gap:1.12,slope:-.142});
      write('我一定要說',1343,625,141,1.49,unit,{slope:-.13,gap:1.04});
      if(final){
        mark('M542 542 L550 328 Q758 252 1083 253 L1068 468 L545 549 L568 345',1.41,.54,4.7);
        ring(1596,591,192,231,2.42,.26,1.68,.55);
      }else {
        ring(691,428,162,213,1.16,.035,1.95,.6);
        mark('M1196 727 Q1616 602 1760 653 Q1523 634 1372 681',2.44,.51,3.6);
      }
    });
    page(t+measure,final?213.36:t+2*measure-.08,({write,scratch,mark})=>{
      const x=final?-111:0;
      write('就算失敗',588+x,581,151,0,[0,.43,.84,1.07],{gap:1.04,slope:-.084});
      write('也不沉默',1316+x,491,156,1.66,[0,.42,.66,.88],{gap:1.045,slope:-.095});
      if(final){
        scratch(1179,491,326,130,2.55,12,.76);
        write('哦',1635,442,180,3.24,.34);
        mark('M1533 562 Q1691 511 1798 547',3.64,.46,3.4);
      }
    },{fade:final?.9:.11});
  }
  function lapse(t,v){
    page(t,t+measure-.05,({write,ring,underline})=>{
      write('在',317,570,184,0,.32);
      write('豁出去的',834,534,136,.81,unit,{gap:1.04,slope:-.05});
      write('那一秒鐘',1444,474,152,1.66,unit,{gap:1.04});
      underline(1107,612,657,2.36,-34);
      if(v===2)ring(612,536,184,231,1.33,.14,1.85,.58);
    });
    const start=t+measure;
    page(start,[96.79,158.03,195.69][v],({write,mark,ring})=>{
      const offset=v===1?-73:35;
      write('卻又忘詞',618+offset,565,156,0,[0,.43,.855,1.068],{gap:1.016});
      if(v===2)ring(639,545,787,311,.98,-.16,1.08,.65);
      else {
        mark('M'+(221+offset)+' 419 Q'+(611+offset)+' 521 '+(1060+offset)+' 687',1.05,.28,4.45);
        mark('M'+(305+offset)+' 709 L'+(958+offset)+' 380',1.33,.24,3.6);
      }
      write('喔噢喔噢',1355+offset,493,135,1.68,[0,.43,.87,1.28],{slope:-.129,scales:[.92,.94,1,1.14]});
      if(v===1){
        write('噢',1686,434,170,3.39,.29);
        mark('M1598 550 L1809 519',3.74,.35);
      }
    });
  }
  insist(48.18,false);
  face(55.01,false);
  rehearse(62.31,0);
  you(68.96,0);
  vow(75.82,false);
  you(82.68,0,false);
  lapse(89.54,0);
  hum(100.71,104.0,2);
  remember(104.09,106.33);
  insist(106.4,true);
  page(113.29,116.65,({write,ring,mark})=>{
    write('上一句',379,587,129,0,unit,{gap:1.11});
    write('好像是有關',919,541,123,unit*3,unit,{gap:1.013});
    write('你的形容',1493,457,130,unit*8,unit,{gap:1.05});
    mark('M543 666 L1240 473',1.38,.32,3.35);
    mark('M630 512 Q914 537 1204 578',1.65,.27,3.5);
    ring(1691,431,185,265,2.5,.32,1.98,.67);
  });
  page(116.72,120.56,({write,mark})=>{
    write('下一句',408,472,136,0,unit,{gap:1.16});
    write('好像希望',946,575,119,unit*3,unit,{slope:-.04});
    write('你能答應我',1495,494,119,unit*7,unit,{slope:-.064});
    mark('M516 358 C521 174 781 194 760 414 L733 351',.72,.47,3.8);
    mark('M761 414 L795 369',1.19,.13,3.7);
  });
  rehearse(120.61,1);
  you(127.24,1);
  vow(134.08,false);
  you(140.96,1,false);
  lapse(147.79,1);
  face(168.23,true);
  rehearse(175.49,2);
  you(182.10,2);
  lapse(188.94,2);
  you(195.81,3,false);
  vow(202.66,true);
  page(213.46,219.99,({write})=>{
    write('哦',586,571,159,0,.35);
    write('哦',940,519,145,3.32,.35);
    write('哦',1283,476,121,4.62,.35);
  },{fade:1.26});

  // Instrumental sections keep the screen free of lettering.
  let key='';
  return function draw(t){
    const scene=scenes.find(s=>t>=s.start&&t<s.end);
    const next=t<13.6?'title':scene?.id||'clear';
    if(key==='clear'&&next==='clear')return;
    key=next;
    ctx.setTransform(canvas.width/1920,0,0,canvas.height/1080,0,0);
    ctx.clearRect(0,0,1920,1080);
    ctx.fillStyle='#ffe9e7';
    if(t<13.6)signature(ctx,t);
    if(!scene)return;
    ctx.save();
    const u=t-scene.start;
    const progress=u/(scene.end-scene.start);
    const scale=1+progress*.019;
    ctx.globalAlpha=smooth(u/.063)*smooth((scene.end-t)/(scene.options.fade||.111));
    ctx.translate(960,540-5*progress);
    ctx.scale(scale,scale);
    ctx.translate(-960,-540);
    for(const event of scene.events)event(u);
    ctx.restore();
  };
};
