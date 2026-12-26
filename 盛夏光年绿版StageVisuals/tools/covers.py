"""Render the two cover layouts with Chrome, Python 3 and Playwright."""
from pathlib import Path
from base64 import b64decode
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / '导出'

def source(name):
    return (ROOT / (name + '.js')).read_text(encoding='utf-8')

# Retain the brush strokes and ink flecks of the original title. Reposition
# each pair of characters independently so no long stroke has to be clipped.
def title(portrait):
    code = source('title')
    if portrait:
        code = code.replace('canvas.width/1200, canvas.height/400', 'canvas.width/810, canvas.height/780')
        code = code.replace('pen.translate(letter.x,letter.y);', '''
        if (letter.x>=555) pen.translate(-403,379);
        else pen.translate(25,0);
        pen.translate(letter.x,letter.y);''')
        code = code.replace('for (let i=0; i<22; ++i) {', '''
        pen.setTransform(canvas.width/810,0,0,canvas.height/780,0,0);
        if (x>550) pen.translate(-403,379);
        else pen.translate(25,0);
        for (let i=0; i<22; ++i) {''')
    return code

DRAW = """portrait => {
  const stage=document.getElementById('stage'), lettering=document.getElementById('lettering');
  const W=portrait?1080:1920, H=portrait?1920:1080;
  const canvas=document.createElement('canvas');canvas.width=W*2; canvas.height=H*2;
  const c=canvas.getContext('2d',{alpha:false});c.scale(2,2);
  c.imageSmoothingQuality='high';
  const score=SummerScore(-1,false);
  score.detail[2]=portrait?-.23:.25;
  score.clock[0]=portrait?45.4:28.95;
  score.field[2]=portrait?.62:.52;
  score.space[2]=portrait?.25:.29;
  score.core[0]=portrait?.414:.358;
  score.field[0]=1.6;
  window.SummerScore=()=>score;
  SummerStage.render(-1);
  const gl=stage.getContext('webgl2');
  if (gl.isContextLost() || gl.getError()!==gl.NO_ERROR || stage.width!==3840)
    throw new Error('WebGL cover render failed');
  c.save(); c.translate(W/2,H/2); if(portrait)c.rotate(Math.PI/2);
  c.drawImage(stage,-960,-540,1920,1080);
  c.restore();
  // A small diffraction spike at the point of maximum rim light.
  function glint(x,y,size,tilt) {
    c.save(); c.translate(x,y); c.rotate(tilt); c.scale(size,size);
    c.globalCompositeOperation='lighter';
    function light(w,h,rgb,alpha) {
      c.save(); c.scale(w,h);
      const g=c.createRadialGradient(0,0,0,0,0,1);
      for(const [at,k] of [[0,1],[.056,.71],[.19,.38],[.57,.1],[1,0]])
        g.addColorStop(at,'rgba('+rgb+','+alpha*k+')');
      c.fillStyle=g;c.fillRect(-1,-1,2,2); c.restore();
    }
    light(120,97,'255,235,109',.58);light(310,4.3,'255,237,130',.62);
    light(240,1.2,'255,249,209',.97);light(1.5,90,'255,248,189',.67);
    light(36,26,'255,255,238',.93);
    c.restore();
  }
  if(portrait) glint(221,667,.87,-.15);
  else glint(675,260,1,-.18);
  const x=W/2+(portrait?18:0),y=H/2+(portrait?-1:-18);
  c.save();
  c.translate(x,y);c.rotate(portrait?-.042:-.025);
  const w=portrait?690:1110,h=portrait?w*780/810:w/3;
  c.shadowColor='#031104';c.shadowBlur=60;c.shadowOffsetY=5;
  c.drawImage(lettering,-w/2,-h/2,w,h);
  c.shadowBlur=18;c.shadowOffsetY=4;
  c.drawImage(lettering,-w/2,-h/2,w,h);c.restore();
  c.save();
  c.translate(x,portrait?606:268);
  c.fillStyle='#ffffee';c.textAlign='center';c.textBaseline='middle';
  c.font='bold italic 30px "Helvetica Neue",Arial,sans-serif';
  c.shadowBlur=19;c.shadowColor='#020e01';
  [...'MAYDAY'].forEach((ch,i)=>c.fillText(ch,(i-2.5)*39,0));
  c.restore();
  const print=document.createElement('canvas');print.width=W;print.height=H;
  const out=print.getContext('2d',{alpha:false});out.imageSmoothingQuality='high';
  out.drawImage(canvas,0,0,W,H);
  return print.toDataURL().split(',')[1];
}"""

def render(browser, portrait):
    page = browser.new_page(viewport={'width': 3840, 'height': 2160})
    errors = []
    page.on('pageerror', lambda error: errors.append(error))
    w, h = (1620, 1560) if portrait else (2400, 800)
    page.set_content(
        '<!DOCTYPE html><div id="screen"><canvas id="stage" width="3840" height="2160"></canvas>'
        f'<canvas id="lettering" width="{w}" height="{h}"></canvas></div>'
    )
    # Local overrides apply to the print render only. Supersample at 2x
    # and use the unused satellite height to set the particle jet angle.
    renderer = source('renderer').replace('Math.min(120,', 'Math.min(240,')
    renderer = renderer.replace('scatter(1,4700)', 'scatter(1,9200)')
    shaders = source('shaders').replace('p.x*=side;', 'p.x*=side; p=rot(detail.z)*p;', 1)
    for name in ('envelopes', 'score', 'earth', 'feed'):
        page.add_script_tag(content=source(name))
    for js in (shaders, renderer, title(portrait)):
        page.add_script_tag(content=js)
    if errors:
        raise errors[0]
    data = page.evaluate(DRAW, portrait)
    page.close()
    path = OUTPUT / ('盛夏光年-竖版封面.png' if portrait else '盛夏光年-横版封面.png')
    path.write_bytes(b64decode(data))
    print(path)


if __name__ == '__main__':
    OUTPUT.mkdir(exist_ok=True)
    with sync_playwright() as playwright:
        chrome = playwright.chromium.launch(channel='chrome', args=['--enable-gpu'])
        for portrait in (False, True):
            render(chrome, portrait)
        chrome.close()
