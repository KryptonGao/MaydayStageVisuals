// Run from the project root with node tools/check-framing.mjs.
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {build} from 'esbuild'
import * as T from 'three'

// Keep Three's real scene, camera and transforms. Only texture creation needs a browser.
const bundle = await build({
  stdin: {contents: "export * from './js/camera.js'; export * from './js/score.js'", resolveDir: process.cwd()},
  bundle: true, platform: 'node', format: 'cjs', external: ['three'], write: false
})
const module = {exports: {}}
class TextureStub { fromEquirectangular() {return {texture: null}} dispose() {} }
const context = {createRadialGradient: () => ({addColorStop() {}}), fillRect() {}}
runInNewContext(bundle.outputFiles[0].text, {
  module, document: {createElement: () => ({getContext: () => context})},
  require(name) {assert.equal(name, 'three'); return {...T, PMREMGenerator: TextureStub}}
})
const {setupJet, score, CUT, END} = module.exports
const camera = new T.PerspectiveCamera(32, 16/9, .7, 320)
const group = new T.Group(), stencil = new T.Object3D()
stencil.name = 'Belly stencil'
group.add(stencil)
let hatch
const scene = new T.Scene()
const draw = setupJet(scene, camera, null, {
  group, update(time, power, opening) {hatch=opening}
})
const shadows = scene.getObjectByName('Ground shadows')
const project = (x, y, z) => group.localToWorld(new T.Vector3(x, y, z)).project(camera)
const xFraction = p => (p.x+1)/2
const checkpoints = new Map()
function locked(id, matrix, t) {
  if (!checkpoints.has(id)) checkpoints.set(id, matrix.clone())
  assert(matrix.equals(checkpoints.get(id)), id + ' moved at ' + t + 's')
}

let previous = Infinity, span, noseWidth, lastFloor=Infinity, lastOpacity=Infinity
const flyPath = []
for (let frame=Math.round(CUT*100); frame<=END*100; frame++) {
  const t=frame/100, side=t<128.72, flyover=!side && t<134.54
  const s=score(t),ground=draw(s)
  camera.updateMatrixWorld()
  group.updateWorldMatrix(true, false)
  if(s.gear===1 || s.gear===3 || s.lift>=.085) {
    assert(!shadows.visible,'Contact shadow in the air at '+t+'s')
  } else if(s.lift===0) {
    assert(shadows.visible && shadows.children.every(p=>p.material.opacity===p.userData.power),
      'Ground contact missing at '+t+'s')
  }
  if(t>=309 && t<313) {
    const pavement=.44-.493*s.lift
    const opacity=shadows.children[0].material.opacity
    assert(ground.floor<pavement && ground.floor<lastFloor,'Reflection left the moving runway at '+t+'s')
    assert(opacity<=lastOpacity,'Shadow strengthened during takeoff at '+t+'s')
    if(shadows.visible){
      shadows.updateWorldMatrix(true,true)
      for(const p of shadows.children){
        const farEdge=new T.Vector3(0,p.geometry.parameters.height/2,0).applyMatrix4(p.matrixWorld).project(camera)
        assert(farEdge.y*.5+.5<pavement,'Shadow above runway at '+t+'s')
      }
    }
    lastFloor=ground.floor
    lastOpacity=opacity
  }
  assert.equal(stencil.visible, flyover, 'Belly lettering at '+t+'s')
  if(flyover){
    const jet = group.getWorldPosition(new T.Vector3())
    const direction = camera.getWorldDirection(new T.Vector3())
    locked('flyover camera',camera.matrixWorld,t)
    locked('flyover projection',camera.projectionMatrix,t)
    assert(camera.position.y<jet.y && direction.y>.9999, 'Camera must look straight up at '+t+'s')
    assert(Math.abs(jet.x-camera.position.x)<1e-6 && jet.y===0, 'Flyover left its +Z path at '+t+'s')
    if(t===128.72) assert(project(0,-1.07,36).y < -1, 'Nose should enter from below the frame')
    if(t===134) assert(project(0,12.39,-35.8).y > 1, 'Tail must clear the frame in time for the afterimage')
    flyPath.push({t, z:jet.z})
    continue
  }
  const shot=side?'apron':'front'
  locked(shot+' camera',camera.matrixWorld,t)
  locked(shot+' projection',camera.projectionMatrix,t)
  if(t>=106) locked(shot+' aircraft',group.matrixWorld,t)

  const nose=project(0,0,36)
  if(side){
    if(t<=105.5) assert.equal(hatch,0,'Hatch opened while taxiing at '+t+'s')
    if(t===110 || t===120) assert.equal(hatch,1,'Hatch not fully open at '+t+'s')
    const x=xFraction(nose)
    if(t===CUT) assert(x>=1, 'Nose should enter from offscreen right, got x='+x)
    assert(x<=previous+1e-8,'Entry reversed at '+t+'s')
    if(t===106) {
      const tail=xFraction(project(13.1,3.67,-35.39))
      assert(x>.01 && x<.05 && tail<.99 && tail>.95, 'Parked silhouette is clipped or too small')
      assert(Math.abs(x+tail-1)<.012,'Parked silhouette is off center')
    }
    previous=x
  }else{
    // The forward edge of a swept wing can project wider than the raised wingtip.
    const left=project(-35.97,3.34,-12.04), right=project(35.97,3.34,-12.04)
    span=Math.max(xFraction(right)-xFraction(left),project(35.03,1.31,-9.19).x)
    assert(Math.abs(nose.x)<1e-6 && Math.abs(nose.y)<.28,'Nose off center at '+t+'s')
    assert(Math.abs(left.x+right.x)+Math.abs(left.y-right.y)<1e-6,'Wings not level at '+t+'s')
    assert(span>=.91 && span<1,'Wing span is '+(span*100).toFixed(2)+'% at '+t+'s')
    // The width of the forward fuselage at the first passenger door gives
    // a second scale reference, independent of how tightly the wings fit.
    noseWidth=project(3.8,0,28.5).x
    assert(noseWidth>.16 && noseWidth<.21,'Unexpected nose perspective at '+t+'s')
  }
}
// The stencil spans local Z = +18 to -18. The jet slows continuously until
// its middle crosses the frame on the beat, then accelerates clear of it.
const crossing = z => flyPath.find(p => p.z>=z).t
const readingTime = crossing(18)-crossing(-18)
assert(readingTime>=4, 'Belly lettering passed too quickly')
assert(Math.abs(crossing(0)-131.54)<.03, 'Flyover missed the beat')
// Time the visible motion, excluding the run-up below the frame and the
// overshoot above it. A high peak outside the crop would look just as slow.
const noseTime=crossing(-25)-crossing(-47)
const tailTime=crossing(48)-crossing(24)
assert(noseTime<=.28 && tailTime<=.28,'Nose or tail took too long to cross the frame')
const speeds = flyPath.slice(1).map(({z},i) => (z-flyPath[i].z)*100)
const slowest = Math.min(...speeds)
assert(Math.abs(flyPath[speeds.indexOf(slowest)].t-131.54)<.02, 'Minimum speed must coincide with the beat')
const visibleSpeed=z=>speeds[flyPath.findIndex(p=>p.z>=z)]
const entry=visibleSpeed(-36),exit=visibleSpeed(36)
assert(Math.min(entry,exit)>25*slowest, 'Expected fast approach, slow lettering and fast exit')
speeds.forEach((speed,i)=>{
  assert(speed>0, 'Flyover stopped or reversed at '+flyPath[i].t+'s')
  if(!i)return
  const delta=speed-speeds[i-1],t=flyPath[i].t
  assert(Math.abs(delta)<3.2, 'Sudden speed change at '+t+'s')
  if(t!==131.54)assert(t<131.54?delta<1e-7:delta> -1e-7, 'Wrong acceleration at '+t+'s')
})
console.log('Nose and tail across frame in '+noseTime.toFixed(2)+'s and '+tailTime.toFixed(2)+'s')
console.log('Visible speed (units/s): '+[entry,slowest,exit].map(v=>v.toFixed(2)).join(' → ')+', center at '+crossing(0)+'s, lettering across center for '+readingTime.toFixed(2)+'s')
console.log('Entry from right, parked nose at '+(previous*100).toFixed(1)+'%, hatch and flyover OK, fixed frontal wingspan '+(span*100).toFixed(1)+'%, nose '+(noseWidth*100).toFixed(1)+'% from 134.54s through '+END+'s')
