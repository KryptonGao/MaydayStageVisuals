// Screen-space lightning. The foreground pass occludes the ends of the channels.
window.makeBolts = function makeBolts(scene) {
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([
    0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0
  ], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const segments = new THREE.InstancedBufferAttribute(new Float32Array(4096 * 4), 4);
  const channel = new THREE.InstancedBufferAttribute(new Float32Array(4096 * 4), 4);
  geo.setAttribute('segment', segments);
  geo.setAttribute('channel', channel);
  geo.instanceCount = 0;

  const uniforms = { energy: { value: 0 }, clock: { value: 0 } };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    vertexShader: `
      attribute vec4 segment;
      attribute vec4 channel;
      varying vec3 ray;
      varying vec3 light;
      void main() {
        vec2 axis = segment.zw - segment.xy;
        float len = max(.001, length(axis));
        vec2 dir = axis / len;
        float sigma = channel.x;
        float reach = mix(7.2, 3., channel.z) * sigma;
        vec2 local = vec2(mix(-reach, len + reach, position.x), position.y * reach);
        vec2 p = segment.xy + dir * local.x + vec2(dir.y, -dir.x) * local.y;
        ray = vec3(local, len) / sigma;
        light = channel.yzw;
        gl_Position = vec4(p * vec2(1./960., -1./540.) + vec2(-1., 1.), 0., 1.);
      }
    `,
    fragmentShader: `
      uniform float energy;
      uniform float clock;
      varying vec3 ray;
      varying vec3 light;

      // Integrate the glow along a finite line to keep adjoining segments seamless.
      float beam(float spread) {
        vec3 p = ray / spread;
        return exp2(-.72135 * p.y * p.y) *
          (smoothstep(-1.9,1.9,p.x) - smoothstep(-1.9,1.9,p.x - p.z));
      }
      void main() {
        float spark = .93 + .07 * sin(137. * clock + light.z);
        float a = light.x * spark * energy;
        vec3 rgb;
        if (light.y > .5) {
          rgb = vec3(.38,.145,.064) * beam(1.) * a * (.52 + .48 * energy);
        } else {
          vec3 heat = mix(vec3(1.75,.56,.19), vec3(1.48,1.44,1.31), sqrt(energy));
          rgb = a * (heat * beam(.69 + .31 * energy)
            + vec3(.68,.365,.164) * beam(2.7) * (.52 + .48 * energy));
        }
        gl_FragColor = vec4(rgb,1.);
      }
    `
  });
  const bolts = new THREE.Mesh(geo, material);
  bolts.name = 'Lightning';
  bolts.frustumCulled = false;
  bolts.renderOrder = 1;
  bolts.visible = false;
  scene.add(bolts);

  function build(index) {
    let state = Math.imul(index + 13, 0x1b873593), count = 0;
    const random = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296);
    const signed = () => random() * 2 - 1;

    // Coarse kinks determine the path. Finer displacements add short jagged edges.
    function split(path, lo, hi, amount) {
      if (hi - lo <= 1) return;
      const a = path[lo], b = path[hi], mid = (lo + hi) >> 1;
      const dx = b.x - a.x, dy = b.y - a.y;
      const u = .5 + signed() * .09, v = signed() * amount;
      path[mid] = { x: a.x + dx * u - dy * v, y: a.y + dy * u + dx * v };
      split(path, lo, mid, amount * 1.01);
      split(path, mid, hi, amount * 1.01);
    }

    function trace(start, end, steps, size, power, trunk = false) {
      const path = new Array(steps + 1);
      path[0] = start;
      path[steps] = end;
      split(path, 0, steps, trunk ? .245 : .167);
      const phase = random() * 6.283;
      function add(i, stride, width, ambient) {
        const a = path[i], b = path[i + stride];
        const f = i / steps;
        const tail = Math.min(1, 10 * (1 - f));
        const taper = trunk ? (1 - .15 * f) * tail : 1 - .76 * f;
        segments.setXYZW(count, a.x, a.y, b.x, b.y);
        channel.setXYZW(count++, Math.max(.48, width * taper),
          power * (trunk ? tail : 1 - .84 * f), ambient, phase + f * 2);
      }
      for (let i = 0; i < steps; i++) {
        add(i, 1, size * (1 + .13 * signed() + .11 * Math.sin(i * .54 + phase)), 0);
        if (i % 4 === 0 && steps >= 32) add(i, 4, size * 10, 1);
      }
      return path;
    }

    random(); random();
    const total = random() < .46 ? 3 : 4;
    const lead = Math.floor(random() * total);
    for (let n = 0; n < total; n++) {
      const x = (n + .5 + signed() * .17) * 1920 / total;
      const start = {x: x + 138 * signed(), y: -55};
      const end = {x: x + 154 * signed(), y: n === lead ? 807 : 555 + random() * 96};
      const size = 2.6 + random() * 1.45;
      const main = trace(start, end, 128, size, n === lead ? 1.14 : .84 + .21 * random(), true);
      for (let j = 0; j < 8; j++) {
        const root = main[8 + 12 * j + 4 * Math.floor(random() * 3)];
        const side = random() < .5 ? -1 : 1;
        const dx = side * (45 + 218 * random() ** 2);
        const dy = (28 + 130 * random()) * (random() < .12 ? -.3 : 1);
        const tip = {x: root.x + dx, y: root.y + dy};
        const fork = trace(root, tip, 32, size * (.21 + .28 * random()), .74 + .2 * random());
        for (let k = 0; k < 2; k++) {
          const node = fork[4 + Math.floor(random() * 18)];
          trace(node, {x: node.x + dx * .42 + signed() * 45, y: node.y + dy * .46 + 37 * signed()},
            16, size * .2, .53);
        }
      }
      for (let j = 0; j < 12; j++) {
        const p = main[5 + Math.floor(random() * 106)];
        trace(p, {x: p.x + signed() * 63, y: p.y + random() * 57}, 8, size * .19, .64);
      }
    }
    segments.needsUpdate = channel.needsUpdate = true;
    geo.instanceCount = count;
  }

  let previous = null;
  return function update(t, strength, seed = 0) {
    bolts.visible = strength > 0;
    if (!bolts.visible) return;
    if (seed !== previous) {
      build(seed | 0);
      previous = seed;
    }
    uniforms.clock.value = t;
    uniforms.energy.value = Math.min(1, strength);
  };
};
