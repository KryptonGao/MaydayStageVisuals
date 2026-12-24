from playwright.sync_api import sync_playwright
from pathlib import Path
from tempfile import TemporaryDirectory
import shutil
with sync_playwright() as pw, TemporaryDirectory() as directory:
  b=pw.chromium.launch(channel='chrome',args=['--enable-webgl','--mute-audio'])
  session=b.new_context(viewport={'width':1920,'height':1080},offline=True)
  p=session.new_page()
  errs=[]
  p.on("pageerror",lambda e:errs.append(str(e)))
  p.on("console",lambda e:errs.append(e.text[:240]) if e.type=='error' else None)
  f=Path(directory)/'OAOA.html'
  shutil.copy(next(Path().glob('五月天*.html')),f)
  p.goto(f.resolve().as_uri())
  p.wait_for_selector('#fromStart:enabled')
  p.wait_for_timeout(540)
  p.screenshot(path='预览.jpg',quality=95)
  p.click('#fromStart')
  p.wait_for_timeout(700)
  p.wait_for_function('intro.readyState >= 1')
  opening=p.evaluate('[intro.videoWidth,intro.videoHeight,intro.muted,intro.duration]')
  print('Opening width, height, muted, duration',opening)
  assert opening[:2]==[1920,1080], opening
  assert opening[2] is True and opening[3]>=95.48, opening
  print('Media durations and sync',p.evaluate('[live.duration,intro.duration,intro.currentTime-live.currentTime]'))
  p.evaluate('live.currentTime=94.4')
  p.wait_for_timeout(680)
  print('Transition',p.evaluate('[live.currentTime,intro.currentTime,intro.currentTime-live.currentTime,intro.style.visibility]'))
  p.wait_for_timeout(850)
  p.wait_for_function('live.currentTime >= 95.48')
  after=p.evaluate('[live.currentTime,intro.currentTime,getComputedStyle(intro).visibility,intro.paused]')
  print('Transition',after)
  assert after[2:]==['hidden',True], after
  p.keyboard.press('f')
  p.wait_for_timeout(360)
  assert p.evaluate('!!document.fullscreenElement')
  print('Fullscreen',p.evaluate('!!document.fullscreenElement'))
  p.keyboard.press('f')
  for key in [2,3,4,5,6,7,8,9]:
    p.keyboard.press(str(key))
    p.wait_for_timeout(150)
    mark=[0,0,95.48,128.72,153,197.54,228.39,271.25,325.68,387.82][key]
    assert abs(p.evaluate('live.currentTime')-mark)<1.1
    print('scene',key,p.evaluate('''async()=>{const start=performance.now();let count=0;const ac=live.currentTime;return await new Promise(ok=>{function f(now){count++;if(now-start>1550)ok([chapterName.textContent,ac,live.currentTime,(count*1000/(now-start)).toFixed(2),document.querySelector('canvas').width]);else requestAnimationFrame(f)}requestAnimationFrame(f)})}'''),flush=True)
  p.evaluate("live.currentTime=394.2")
  p.wait_for_timeout(2100)
  print('end',p.evaluate('[live.currentTime,live.paused,elapsed.textContent]'))
  assert p.evaluate('live.paused&&elapsed.textContent==="06:36"')
  print('errors',errs,flush=True)
  assert not errs
  b.close()
