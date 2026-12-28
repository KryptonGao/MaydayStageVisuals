// Five memories. The drawings share hip-centred coordinates, with Y down.
// A single atlas and jointed mesh per figure keep all the painted layers in
// back-to-front order even as the camera crosses the room.
(() => {
  'use strict';
  window.makeKid = function makeKid(index) {
    const seat = index === 1 || index === 3;
    const object = new THREE.Group();
    const parts = [];
    let c;
    const ink = '#422335', edge = '#ffd79b', skinLine = '#a0493b';
    function grad(x, y, u, v, ...colors) {
      const g = c.createLinearGradient(x,y,u,v);
      colors.forEach((col,i) => g.addColorStop(i/(colors.length-1),col));
      return g;
    }
    function draw(path, fill, stroke, w = 1.3) {
      if (fill) { c.fillStyle = fill; c.fill(path); }
      if (stroke) { c.strokeStyle = stroke; c.lineWidth = w; c.stroke(path); }
    }
    function p(d, ...style) { draw(new Path2D(d), ...style); }
    function s(d, color, w) { p(d, null, color, w); }
    function o(x,y,a,b,fill,stroke,w,angle=0) {
      const shape = new Path2D();
      shape.ellipse(x,y,a,b,angle,0,Math.PI*2);
      draw(shape,fill,stroke,w);
    }
    function flesh(x,y,u,v) { return grad(x,y,u,v,'#c65749','#ff9765','#ffcf92','#ffefc2'); }
    function part(joint, x, y, w, h, paint) {
      parts.push({joint,x,y,w,h,paint});
    }

    // Cuffed trousers, canvas sneakers, and the two loose, swinging pairs of feet.
    function legs() {
      for (let k=0; k<2; k++) {
        const side = k ? -1 : 1, sock = index === 1;
        part(k ? 'nearLeg' : 'farLeg', -32, -22, 92, seat ? 153 : 208, () => {
          const shoe = seat ? 98 : 153;
          const fabric = grad(-19,0,18,0,'#cb6649','#433043','#252039','#37324b','#895055');
          if (seat) {
            p('M-17 2L-11 93L11 99L16 3Z',sock?flesh(-15,0,12,0):fabric,ink);
            if (sock) {
              p('M-15 52Q1 58 14 56L10 99L-11 100Z',grad(-12,0,12,0,'#e69973','#e2d5cc','#fff6d3'));
              s('M-14 60L13 61M-13 64L13 65','#283047',2);
            } else {
              s('M-12 25L-8 77M10 28L10 86','#895866',1.2);
              p('M-12 77L6 83L-10 81M11 66L-5 72L11 70','#131a31');
              p('M-13 87L13 88L12 95L-12 95Z','#535274',ink);
            }
          } else {
            p('M-18 -13L15 -13Q24 9 18 31L17 77L13 86L16 92L11 147L-13 149L-17 96L-15 84L-18 77L-20 27Z',fabric,ink);
            p('M-17 6L10 19L-8 18L6 68L-14 42L-2 80L-17 72Z','#1919348a');
            p('M16 54L6 77L14 73L-14 86L5 84L-6 99L14 87L11 83','#10172d');
            p('M-12 111L-8 136L7 129L-9 138L-13 136M13 98L10 124L2 117','#6a4557');
            p('M-13 144L11 144L10 158L-12 157Z','#e7bda5');
            p('M-16 138L12 140L13 149L-14 147Z','#5a5368',ink);
            s('M17 15L14 67M13 92L10 131M-13 140L9 142','#ae766c',1);
            s('M-19 20L-16 73M-14 94L-11 128',edge,.8);
          }
          c.save();
          c.translate(0,shoe);
          if (!seat && k) c.scale(-.8,1);
          if (seat) { c.rotate(.24*side); c.scale(k ? .85 : 1,1); }
          const upper = index === 3 || index === 0 ? '#8b3637' : '#252134';
          p('M-12 -1Q-7 4 3 2L7 -5L12 -4Q16 4 26 6Q37 8 35 18L31 20L-14 18Z',upper,ink);
          p('M-14 12Q6 16 21 13Q22 6 28 7Q38 9 35 19Q16 22 -14 18Z',
            grad(0,9,0,21,'#fffbd7','#f6d2ab','#c37662'),ink,.8);
          p('M-11 1L-9 12L-14 12Z','#e68c5e');
          s('M9 2L16 0M12 5L19 3M16 7L21 6','#ffddb2',1.7);
          s('M-14 16L25 18Q34 18 34 16','#753638',1);
          o(-4,7,2.5,2.5,'#ecb089');
          c.restore();
        });
      }
      part('root',-50,-27,100,seat?41:50,()=>{
        p('M-37 -23L33 -23Q44 -11 35 6Q21 13 -30 8Q-40 7 -37 -23Z','#272037',ink);
        s('M4 -13L7 5M-28 -8L-36 3','#6d5158',1);
      });
    }

    function knees() {
      part('root',-47,-32,110,67,()=>{
        for(const side of [1,-1]){
          c.save();c.translate(21*side,0);
          const denim=grad(0,-19,0,24,'#c98064','#674764','#2d2b49','#16172a');
          p('M-21 -13Q-2 -9 7 -17Q25 -20 27 -4L24 16Q23 25 -7 19L-19 8Z',denim,ink,1.2);
          p('M-17 -3Q-8 1 13 -7L-2 3L7 3Q0 7 -7 6Z','#231b30');
          s('M-17 -10Q-5 -7 10 -15M12 -15Q22 -15 25 -7','#ec9a6b',1.1);
          if(index===1){
            p('M-11 11Q7 15 26 11L24 19Q12 25 -9 19Z','#3d3852',ink,1);
            s('M-9 13Q9 17 24 13','#a77668',1);
          }else{
            s('M-4 8L19 6L12 10L24 9','#665070',1);
            s('M22 1L21 15','#ec9a6b',1.6);
          }
          c.restore();
        }
      });
    }

    const whites = ['#c75d52','#e6a681','#f7debe','#fff6dc','#f9c894'];
    const coats = [
      whites, whites, ['#b2442c','#e77a39','#f5b150','#ffdc76','#fff0ab'],
      ['#86253d','#681f35','#af2c36','#e04836','#f57141'],
      ['#ae5169','#3e4b88','#426cc1','#729ed5','#e5c19e']
    ];
    const shirt = (a,b) => grad(a,0,b,0,...coats[index]);
    function body() {
      part('chest',-58,-161,117,172,()=>{
        const d='M-13 -134L-40 -123Q-47 -121 -44 -98L-37 -60L-41 -34L-39 -29L-43 -15Q-42 -9 -38 -8L-42 -1Q-18 5 6 2Q26 5 42 -2L39 -12L42 -18L37 -37L41 -70Q49 -112 38 -124L14 -134Z';
        p(d,shirt(-45,44),ink);
        if (index === 3) {
          c.save(); c.clip(new Path2D(d));
          for(let i=-3;i<4;i++) {
            const x=i*18, y=-65+x;
            s('M'+x+' -143l3 153M-53 '+y+'l104 -2','#3a1a2a9c',8);
            s('M'+(x+6)+' -143l3 153M-53 '+(y+6)+'l104 -2','#ffd77c99',.7);
          }
          c.restore();
        }
        // A few deeper and lighter creases around the tucked waist and sleeves.
        p('M-39 -118Q-42 -77 -10 -60L-36 -69L-7 -33L-36 -48L-26 -25L-40 -32L-36 -64Z','#59253d54');
        p('M-41 -16Q-20 -10 4 -29L-26 -13L-7 -10L-38 -8M36 -63L24 -35L35 -40L25 -32L39 -30M-40 -2L19 0L39 -10L41 -2Q-1 7 -40 -2','#631c393e');
        s('M-41 -3Q-15 2 11 -1L39 -5M-40 -13L-35 -21M29 -24L38 -16','#76333b75',1);
        s('M-38 -124L-21 -129M-40 -14L-36 -30M37 -63L38 -33M5 -3L20 -5',edge,1.1);
        if (index===1 || index===2 || index===3) {
          p('M-20 -130L6 -96L22 -129Z','#f4e5cb',ink,1);
          s('M4 -94L6 -2','#6e3044',1.1);
          for(let i=0;i<5;i++) o(7,-87+18*i,1.6,1.6,'#fce3aa',ink,.6);
        }
        if (index===1) {
          p('M0 -119L15 -118L11 -106L17 -65L7 -52L-1 -65L5 -106Z','#353252',ink);
          s('M2 -84L13 -91M1 -78L14 -85','#d75144',3);
          p('M19 -98L35 -99L34 -81L26 -78L20 -81Z','#fff5d3','#c2836d',.8);
          p('M24 -94L31 -94L31 -87L28 -84L24 -87Z','#283551');
          s('M25 -91L30 -91','#ffb655',1.5);
        }
        if (index===2) {
          s('M-40 -16Q0 -11 39 -16M-41 -11Q1 -6 40 -11','#a53828',2.4);
          p('M-34 -49L-15 -46L-21 -31L-34 -29Z','#de762c','#a9432b');
          s('M-34 -48L-17 -46','#ffd97c',2);
        }
        if (index===4) {
          c.save();c.translate(13,-71);c.transform(-.9,.06,0,1,0,0);
          p('M-18 -15H-5L-1 -11V12L-5 16H-18L-22 12V-11ZM-15 -9V10H-8V-9ZM3 -15H22V-9H10V-4H18L22 0V12L18 16H3V10H15V2H3Z','#fff4cd','#354671',1.3);
          c.restore();
          s('M-41 -13Q8 -7 39 -14M-40 -7Q8 -1 39 -8','#ffdfb4',3);
        }
        p('M-10 -150L-13 -130Q3 -112 16 -127L12 -150Z',grad(0,-143,0,-122,'#7d2434','#eb794c','#ffc482'),skinLine);
        if(index === 1 || index === 3 || index===2) {
          const collar = index === 3 ? '#942738' : '#fff0c8';
          p('M-13 -136L6 -120L-5 -108L-24 -128Z M14 -135L6 -120L19 -110L23 -129Z',collar,ink,.9);
        } else {
          s('M-15 -132Q1 -108 18 -131',index===4?'#293150':'#ae756b',6);
          s('M-15 -132Q1 -108 18 -131','#ffe6b5',3);
        }
      });
    }

    // Pencil-brush locks and a lit cheek. Eyes are separate strips that close
    // about their own centre line, without moving the eyebrows.
    const cuts = [
      'M-40 -1Q-61 -42 -19 -48L-25 -53Q-6 -56 4 -51L3 -57Q30 -56 42 -33L53 -32L44 -24Q50 -11 45 -6L34 -23L34 -12L15 -27Q21 -17 19 -12L-3 -26L3 -17Q-8 -16 -15 -26L-25 -3L-30 -10L-30 10L-35 6Z',
      'M-41 4Q-56 -28 -33 -44Q-12 -59 12 -50Q32 -51 41 -32Q48 -19 45 -5L31 -29L34 -15Q23 -20 17 -30Q14 -20 -7 -15L-3 -24Q-10 -19 -22 -18Q-25 -6 -29 -3L-31 11L-35 3Z',
      'M-42 2Q-47 -12 -44 -23L-51 -20Q-49 -40 -25 -46L-32 -53L-9 -50Q-1 -60 17 -55L12 -51Q43 -50 48 -24L42 -27L49 -10L37 -16L38 -9L18 -24L24 -11Q8 -16 3 -26Q5 -16 0 -12L-13 -22L-21 -8L-25 -11L-29 8L-37 0Z',
      'M-42 1Q-51 -20 -38 -36Q-43 -43 -31 -41Q-18 -58 8 -50Q24 -56 36 -38Q52 -34 43 -20L48 -10L31 -18L28 -14L21 -25L12 -16L11 -23L-8 -15L-10 -22L-24 -16L-29 9L-36 2Z',
      'M-46 -2L-42 -19L-51 -14Q-49 -36 -29 -41L-38 -47L-14 -47L-14 -57L0 -50Q20 -64 32 -49L27 -47L48 -36L41 -34Q51 -24 44 -11L35 -21L35 -15L22 -24L22 -15Q9 -18 9 -30L1 -16L2 -24L-17 -12L-13 -20L-24 -13L-30 8Z'
    ];
    function face() {
      part('head',-61,-61,125,119,()=>{
        p('M-42 -9L-38 28L-34 24L-29 33L-26 27L-17 35L-2 18L46 6L35 -30L-26 -39Z','#271729',ink);
        o(41,10,6,9,'#fa8656',skinLine);
        const cheek = c.createRadialGradient(23,-5,1,13,0,56);
        ['#fff4c5','#ffcd8b','#ff905d','#c9534e'].forEach((color,i)=>cheek.addColorStop(i/3,color));
        p('M-33 -19Q-35 -41 -8 -43Q49 -49 43 4L44 15Q42 33 21 42Q10 47 -5 40Q-21 35 -27 20L-39 13Z',cheek,'#913642',1.2);
        p('M-33 -15Q-32 28 0 39L20 42Q7 50 -21 31L-33 16Z','#ce555974');
        p('M-28 -2L-16 -20L3 -12L5 -18L21 -6L20 -15L36 -8L36 -15L43 -4L42 -28L-32 -31Z','#ce615368');
        o(-34,11,9,12,flesh(-43,10,-29,5),'#a45045',1.2,-.36);
        s('M-39 11Q-37 2 -31 12L-35 15','#d45749',1.8);
        s('M-41 8Q-40 2 -36 2M24 40Q43 31 43 11','#ffebad',2);
        for(const x of [-12,36]) {
          const blush=c.createRadialGradient(x,14,1,x,14,11);
          blush.addColorStop(0,'#fe5a529c');blush.addColorStop(1,'#ff605700');
          o(x,14,11,10,blush);
          s('M'+(x-5)+' 17l2 -4m2 4l2 -4m2 4l2 -4','#f17153',1);
        }
        p('M19 6Q19 12 24 13L17 15Z','#e57751');
        s('M22 11L24 12','#fff5c5',2);
        if(index===0 || index===2) {
          p('M11 23Q18 24 27 20Q23 33 16 29Z','#872f33','#a33d3b',1);
          p('M16 28Q19 24 24 26Q22 30 16 28','#ff8070');
        } else {
          s('M9 23Q19 30 27 22','#8e3531',2);
        }
        s('M16 32L21 32','#ffdb98',1.5);
        s(index===2?'M-12 -8Q-9 -13 3 -11M24 -12Q36 -17 38 -12':'M-13 -9Q-5 -13 3 -10M24 -11Q32 -15 38 -11','#65343b',2.8);
        if(index===4) s('M-14 -7L1 -11M25 -12L36 -10','#452130',2.5);
        p(cuts[index],grad(-17,-56,-2,3,'#ba5940','#643035','#331c28','#231728'),ink);
        p('M-43 -22Q-30 -51 -1 -45Q-20 -39 -31 -22L-27 -34Z M-26 -26Q-9 -47 9 -44L-4 -39L-1 -39L-18 -31L-12 -39Z M17 -47Q33 -41 39 -28L32 -32L36 -26Z','#dc7a4d54');
        s('M-41 -24Q-33 -43 -10 -48M-29 -27Q-17 -44 -4 -43M24 -44Q38 -36 40 -29','#f29555',1.6);
        s('M-39 -13Q-31 -33 -18 -36M-14 -21L-6 -33M3 -41Q23 -38 25 -26M-35 -5L-31 -19','#915042',1);
        s('M-43 -28Q-40 -36 -33 -39M-28 -37L-22 -42M-17 -45L-12 -46M32 -41L39 -35','#ffdb8c',2.4);
        if(index === 4) {
          p('M-44 -16Q-21 -28 43 -23L44 -13Q-8 -18 -42 -5Z','#fff0c9',ink,.8);
          s('M-43 -13Q-19 -24 43 -19','#eb4833',2.5);
        }
      });
      if(index!==1 && index!==3) part('lock',-26,-17,49,24,()=>{
        p('M-21 -1Q-17 -17 -2 -12Q-13 -11 -17 -5Q3 -19 17 -4Q-1 -11 -13 4Z',grad(-12,-13,1,3,'#e98c4e','#703039','#512131'));
        s('M-18 -5Q-10 -11 -7 -11M-2 -9Q5 -10 10 -7','#ffbf68',1.3);
      });
      part('eyes',-19,-9,61,23,()=>{
        for(const x of [-3,30]) {
          c.save(); c.translate(x,1); if(x>0) c.scale(.8,1);
          p('M-10 2Q-4 -9 6 -4Q10 -1 8 4Q-1 11 -10 2Z','#fff3d5');
          const ox=index===2?-1:index===3?(x>0?-2:1):2, oy=index===3?4:index===2?-1:1;
          o(ox,oy,5.6,6.8,grad(0,-4,0,8,'#1a1422','#34212b','#984633'));
          o(ox,oy-1,3.6,4.9,'#241725');
          o(ox+2.2,oy-2,1.7,1.7,'#fff6ca');
          o(ox-2,oy+3,.9,.9,'#ffbd74');
          s('M-10 1Q0 -11 8 -2','#3e1d29',2.1);
          c.restore();
        }
      });
      if (index===3) part('head',-47,-16,105,39,()=>{
        o(-3,3,15,14,'#f9db9436','#422938',2.8);
        o(32,2,13,13,'#ffc48539','#422938',2.8);
        s('M12 1Q16 -1 19 1M-18 1L-32 5','#422938',3);
        s('M-15 0Q-13 -8 -7 -8M22 -2Q23 -7 30 -8','#fff0c8',2);
      });
    }

    // Arms hinge at the elbow and follow the hands on each prop.
    function upper(side) {
      part(side+'Upper',-24,-21,48,94,()=>{
        const long = index===2 || index===3 || index===4;
        p('M-12 24L-11 60Q-10 72 1 71Q12 70 11 58L13 24Z',flesh(-13,0,13,0),skinLine,1);
        c.save(); if(long)c.scale(.98,1.45);
        const d='M-15 -3Q-8 -20 9 -13Q17 -9 16 6L18 34Q-1 40 -18 34L-16 16L-18 10Z';
        p(d,shirt(-18,18),ink);
        if(index===3) {
          c.save(); c.clip(new Path2D(d));
          s('M-4 -20L-4 37M12 -20L12 37M-20 5L18 5M-20 20L18 20','#27142f8f',8);
          s('M2 -19L2 37M-19 11L18 11','#ff9e6896',.85);
          c.restore();
        }
        p('M-14 -5Q-18 5 -1 18L-13 14L-6 25L-17 29Z','#44183752');
        s('M-17 30Q0 35 18 30','#8a3645',.9);
        s('M-13 -7Q-8 -14 2 -14M13 4L13 23',edge,1.7);
        if(long) {
          p('M-18 30Q-3 34 18 30L19 40Q0 44 -19 41Z',shirt(-19,18),ink,1);
          s('M-14 33L15 33M-15 38L15 38',index===4?'#ffdfbc':'#6d24368c',1.7);
        }
        c.restore();
      });
    }
    function forearm(side) {
      part(side+'Lower',-19,-16,38,85,()=>{
        p('M-11 -1Q-9 -13 0 -11Q13 -10 12 6L8 59L-8 59Z',flesh(-12,0,13,0),skinLine,1);
        if (index===2 || index===4) {
          p('M-15 -3Q-12 -14 -3 -13Q15 -13 15 1L12 46L-11 46L-16 16L-13 9Z',shirt(-14,14),ink);
          p('M-14 3L8 15L-13 10L-2 21L-11 22Z','#47194041');
          p('M-13 38L13 38L10 50L-10 51Z',shirt(-12,12),ink);
          s('M-10 41L11 41M-10 46L11 46',index===2?'#a3412b':'#fff1c7',2);
        }
        if (index===3 || (index===1 && side==='near')) {
          p('M-9 38L10 39L10 48L-10 48Z','#342737',ink,.7);
          o(2,43,6,6,'#efc081',ink,1.5);
          s('M2 40L2 43L5 43',ink,1);
        }
        s('M-10 3L-8 29',edge,1.4);
      });
    }
    function fingers(side) {
      part(side+'Palm',-18,-16,36,34,()=>{
        p('M-9 -6Q-6 -11 -1 -12L9 -12Q12 -11 11 -7Q16 -7 13 -2Q16 1 12 4Q14 8 9 9L-1 11Q-13 13 -10 1Z',flesh(-4,10,2,-13),skinLine,1);
        s('M12 -7L4 -6M13 -2L6 -1M12 4L6 4','#b95644',1.2);
        s('M-8 -2Q-10 -13 3 -10L6 -9Q9 -6 2 -5L-3 -3','#ffd198',3.8);
        s('M-7 -8Q-4 -12 6 -11M7 -5L11 -6',edge,1.45);
      });
    }
    function scope() {
      part('prop',-8,-24,135,49,()=>{
        p('M1 -9L116 -16L116 16L1 9Z',grad(0,-16,0,16,'#ffeec7','#ffffed','#f7eacb','#c19f9c','#a76868'),ink);
        p('M9 -10L17 -11L17 11L9 10M89 -15L94 -15L94 15L89 15','#b76741');
        s('M46 -11L66 12M1 6L112 10','#b57964',.8);
        o(115,0,6.5,16.5,'#f9c08b','#fff7d0',2);
        o(115,0,4.5,13.5,grad(115,-12,115,14,'#103451','#377286','#ffd182'));
        o(116,-6,1.7,4,'#fffad6');
        s('M24 -8L102 -11','#fffde2',3);
      });
    }
    function guitar() {
      part('prop',-79,-55,226,111,()=>{
        p('M12 -8L100 -8L105 -14L133 -13L138 -5L136 11L101 14L96 7L14 8Z','#9a462a',ink);
        const shape='M-68 0Q-68 -45 -35 -46C-20 -47 -12 -32 0 -33C14 -34 15 -41 32 -36Q51 -27 49 -4Q54 34 30 37Q21 41 7 35Q-4 32 -17 41Q-36 54 -56 36Q-68 25 -68 0';
        c.save(); c.translate(-4,5);p(shape,'#62222a',ink);c.restore();
        const burst=c.createRadialGradient(-11,-3,2,-11,-3,62);
        ['#ffeab2','#ffc162','#ed6827','#921f22','#4c1a27'].forEach((color,i)=>burst.addColorStop(i/4,color));
        p(shape,burst,'#ffda88',2.6);
        p('M-7 16Q8 13 16 5L25 8L20 28L6 27Z','#4c2431');
        o(-1,0,16,16,'#f4c36d',ink,2);
        o(-1,0,12,12,'#211529',ink);
        p('M-40 -16H-32V16H-40Z M13 -10L100 -7L100 7L13 10Z','#502b29',ink);
        for(let x=17;x<98;x+=4+x*.06) s('M'+x+' -8v16','#d88c55',1);
        for(let y=-5;y<=5;y+=2) s('M-36 '+y+'L122 '+y,'#ffe3a2',.64);
        for(let j=0;j<3;j++) for(let i of [-1,1]) {
          const x=106+j*10;
          s('M'+x+' 0v'+i*16,'#ffd077',1.4);
          o(x,i*16,3.2,2.7,'#fff0bb',ink,.9);
        }
        s('M-63 -14Q-56 -42 -39 -42M8 -32Q24 -41 37 -30','#fff0b4',2);
      });
    }
    function glider() {
      part('prop',-70,-24,153,67,()=>{
        p('M-59 -19L76 0L-27 35L-22 8Z','#ff6440','#ac392d');
        p('M-59 -19L76 0L-21 5Z','#ffbb79');
        p('M-21 5L76 0L-27 35Z','#a02225');
        p('M-21 5L76 0L-63 20Z',grad(-32,4,-14,31,'#fff09f','#ff6934','#d33424'),'#ffad6c');
        s('M-61 19L-21 5L69 0','#ffe4a0',1.8);
      });
    }
    function book() {
      part('prop',-61,-66,123,76,()=>{
        for(let j of [-1,1]) {
          c.save();c.scale(j,1);
          p('M0 -43Q22 -60 42 -57L53 -52L48 -5L0 6Z','#f2e0b2',ink);
          s('M4 -44Q13 -52 47 -55M6 -44Q20 -50 48 -53','#c67853',1);
          p('M0 -43L55 -54L48 -6L0 6Z',grad(0,-56,21,0,'#88af74','#35897b','#124151'),ink);
          p('M-4 -43H4V5H-4Z','#17454b',ink,.8);
          s('M6 -41L52 -50L45 -9L5 2Z','#e5b965',1);
          if(j<0){
            p('M28 -40L31 -31L38 -29L31 -25L28 -17L25 -24L20 -25L25 -30Z','#ffcd6e');
            s('M19 -15L37 -19','#edca83',1.7);
          }
          c.restore();
        }
      });
      part('page',-50,-70,58,32,()=>{
        p('M0 -43Q-28 -49 -43 -54L-33 -65Q-12 -60 0 -43Z','#fff1c4','#bb7445',1);
        s('M-28 -60L-14 -53M-31 -58L-11 -50','#ae6e49',.9);
      });
    }
    function ball() {
      part('prop',-45,-45,90,90,()=>{
        const light=c.createRadialGradient(-12,-22,2,1,-3,45);
        ['#ffd07d','#ff8b36','#d74726','#79212a','#3e1a29'].forEach((color,i)=>light.addColorStop(i/4,color));
        o(0,0,40,40,light,ink,2);
        s('M-40 0L40 0M0 -40Q-16 -6 0 40M-30 -26Q-5 -2 -27 29M26 -30Q-10 -9 28 28','#4d2331',2.7);
        s('M-37 -12Q-27 -38 -3 -39','#ffe5a4',2);
        for(let x=-30;x<=30;x+=4)for(let y=-30;y<=30;y+=4)if(x*x+y*y<1296)o(x,y,.8,.8,'#451a2433');
      });
    }

    legs();
    if(index!==1) upper('far');
    body();
    if(index===1) upper('far');
    if(seat) knees();
    face();
    upper('near');
    forearm('far');
    if(index===0 || index===3)forearm('near');
    [scope,guitar,glider,book,ball][index]();
    if(index===1 || index===2 || index===4)forearm('near');
    fingers('far'); fingers('near');

    // Rasterise once, leaving clear gutters between art pieces for mipmaps.
    const canvas = document.createElement('canvas');
    const density = 2, gutter = 10;
    canvas.width = 1024;
    let u=0,v=0,h=0;
    for(const part of [...parts].sort((a,b)=>b.h-a.h)) {
      const width=part.w*density+2*gutter, height=part.h*density+2*gutter;
      if (u+width>canvas.width) { v+=h; u=h=0; }
      part.u=u+gutter;part.v=v+gutter;
      u+=width; h=Math.max(h,height);
    }
    canvas.height=v+h;
    c=canvas.getContext('2d');
    const geom = new THREE.BufferGeometry();
    const pos = new THREE.BufferAttribute(new Float32Array(parts.length*12),3);
    const uv=[], tris=[];
    for(const [i,part] of parts.entries()) {
      c.save();
      c.translate(part.u,part.v);
      c.scale(density,density);
      c.translate(-part.x,-part.y);
      c.lineCap=c.lineJoin='round';
      part.paint(); c.restore();
      const x=part.u/canvas.width,y=part.v/canvas.height;
      const right=x+part.w*density/canvas.width,bottom=y+part.h*density/canvas.height;
      uv.push(x,y, x,bottom, right,bottom, right,y);
      const j=i*4;tris.push(j,j+1,j+2,j,j+2,j+3);
    }
    geom.setIndex(tris);
    geom.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geom.setAttribute('position',pos.setUsage(THREE.DynamicDrawUsage));
    const map=new THREE.CanvasTexture(canvas);
    map.flipY=false;
    const mat=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,depthTest:false,side:THREE.DoubleSide});
    mat.forceSinglePass = true;
    const mesh=new THREE.Mesh(geom,mat);
    mesh.frustumCulled=false;mesh.renderOrder=8;
    object.add(mesh);

    // A compact 2D transform hierarchy. Rigid parts keep their lines sharp as
    // the boy tilts his head, looks through the telescope or picks the strings.
    const {sin,cos,PI,hypot}=Math;
    const bind=[1,0,0,1,0,0];
    function pose([a,b,c,d,e,f],x,y,r=0,sx=1,sy=1) {
      const co=cos(r),si=sin(r);
      return [(a*co+c*si)*sx,(b*co+d*si)*sx,(c*co-a*si)*sy,(d*co-b*si)*sy,a*x+c*y+e,b*x+d*y+f];
    }
    function update(t,beat) {
      const time=t+index*1.21, swing=sin(beat*PI+index*1.7), breath=sin(time*2.24);
      const nod=sin(beat*PI*.5+index);
      const root=bind, chest=pose(root,0,0,.02*sin(time*1.3),1,1+.009*breath);
      const rig={root,chest};
      rig.nearLeg=seat?pose(root,-14,6,.14+.21*swing,1,.91+.06*nod):pose(root,-18,0,.065+index*.013);
      rig.farLeg=seat?pose(root,29,5,-.09-.19*swing,1,.9-.06*nod):pose(root,19,0,-.08-index*.01);
      const look=[-.31+.125*sin(time*.92),.13+.076*nod,-.08+.08*nod,.21+.045*nod,-.025+.065*nod][index];
      const neck=pose(chest,1,-133,look+.013*swing);
      const head=rig.head=pose(neck,0,-43);
      rig.lock=pose(head,-8,-47,.22*sin(time*3.3)+.1*nod);
      const blink=(time+.17*sin(time))%(3.2+index*.38);
      rig.eyes=pose(head,0,0,0,1,Math.min(1,Math.max(.058,Math.abs(blink-.12)*9)));
      let near,far;
      switch(index){
        case 0:
          rig.prop=pose(head,-1,1,-.13);
          near=[30,4,1.38]; far=[84,5,1.3];
          break;
        case 1:
          rig.prop=pose(chest,-5,-46,-.16+.024*nod);
          near=[-10+3*swing,15*sin(beat*PI*2),-.08]; far=[75+6*nod,4,1.5];
          break;
        case 2:
          rig.prop=pose(chest,13,-86+6*breath,-.24+.10*sin(time*1.42));
          near=[-26,21,-.32]; far=[15,13,1.35];
          break;
        case 3:
          rig.prop=pose(chest,12,-23+.9*nod,.058*breath);
          rig.page=pose(rig.prop,0,0,0,Math.max(.05,Math.abs(sin(time*.76))),1);
          near=[-44,-18,-.1];far=[43,-27,.35];
          break;
        case 4:
          rig.prop=pose(chest,-40,-41+2*breath,-.35+.06*nod);
          near=[14,17,-.28];far=[20,-5,-1.3];
          break;
      }
      // Two-bone IK in the plane, choosing the elbow facing away from the chest.
      function reach(side, [x,y,r], parent, bend) {
        const src=pose(chest,side==='near'?-37:36,-111);
        const dst=pose(parent,x,y,r,side==='near'?1:-1,1);
        const dx=dst[4]-src[4],dy=dst[5]-src[5],len=hypot(dx,dy);
        const armLength=[59.5,55,45,44,56][index];
        const a=Math.atan2(-dx,dy)+bend*Math.acos(Math.min(1,len/(2*armLength)));
        const L=Math.max(len/2,armLength);
        // The fretting arm projects out of the picture plane towards us.
        const fretting=index===1 && side==='far';
        const elbow=fretting ? pose(src,0,0,-.24+.035*nod,1,.97)
                              : pose(src,0,0,a-Math.atan2(src[1],src[0]),1,L/60);
        const joint=pose(elbow,0,60);
        const angle=Math.atan2(joint[4]-dst[4],dst[5]-joint[5]);
        rig[side+'Upper']=elbow;
        const foreLength=fretting?hypot(joint[4]-dst[4],joint[5]-dst[5]):L;
        rig[side+'Lower']=pose(bind,joint[4],joint[5],angle,1,foreLength/59);
        rig[side+'Palm']=dst;
      }
      reach('near',near,rig.prop,1);
      reach('far',far,index===4?chest:rig.prop,index<=1?1:-1);
      let i=0;
      const flip=index>=3?-1:1;
      for(const {joint,x,y,w,h} of parts){
        const [a,b,c,d,e,f]=rig[joint];
        for(let j=0;j<4;j++){
          const u=x+(j>=2?w:0),v=y+(j===1||j===2?h:0);
          pos.setXYZ(i++,flip*(a*u+c*v+e)/410,((seat?0:174)-b*u-d*v-f)/410,0);
        }
      }
      pos.needsUpdate=true;
    }
    update(0,0);
    return {object,update};
  };
})();
