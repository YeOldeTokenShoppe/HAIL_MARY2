// The Time Machine's year counter: a gantry of light bulbs over the track, just
// before a station. In the dark between two stops its number runs from the year
// the rider has left to the year ahead, and locks as the next lights come up.
// Driven by where the cart is, not by a clock, so pausing and skipping hold true.
import * as THREE from 'three';

// 5 x 7 bulbs, top row first.
const DIGITS = {
  0: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  5: ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  6: ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  9: ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  '?': ['01110', '10001', '00001', '00110', '00100', '00000', '00100'],
};
const PITCH = 0.056;             // between bulbs
const STEP = PITCH * 6.4;        // between figures
const FACE = { w: PITCH * 4 + STEP * 3 + 0.2, h: PITCH * 6 + 0.22 };
const CLEAR = 0.34;              // from the rider's path up to the sign's lower edge
const RAIL = -0.36;              // and down to the beam under the rails

// `at` and `from` are lap fractions: where it hangs, and where its stretch of
// dark begins. `lap` is the track's length in world units. `years` is [from, to]:
// a `to` such as "20??" never settles. `linger` is a year it slows down for.
export function createYearSign({ scene, curve, lap, at, from, years: [before, after], linger = null, darkFor = 4.6, rail = '#7c1f16' }) {
  const owned = [];
  const own = (thing) => { owned.push(thing); return thing; };
  const sign = new THREE.Group();
  sign.name = `YearSign:${after}`;
  const point = curve.getPointAt(at), tangent = curve.getTangentAt(at);
  sign.position.copy(point);
  // Square to the track, slope and all, its face (+z) toward the oncoming cart.
  const facing = tangent.clone().negate(), across = new THREE.Vector3(0, 1, 0).cross(facing).normalize();
  sign.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(across, facing.clone().cross(across), facing));
  scene.add(sign);

  const paint = (color, glow) => own(new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: glow, roughness: 0.8, metalness: 0, fog: false }));
  const board = paint('#120c10', 0.25), steel = paint(rail, 0.22);
  const box = (w, h, d, x, y, z, material) => {
    const mesh = new THREE.Mesh(own(new THREE.BoxGeometry(w, h, d)), material);
    mesh.position.set(x, y, z);
    sign.add(mesh);
  };
  const middle = CLEAR + FACE.h / 2, side = FACE.w / 2 + 0.05;
  box(FACE.w, FACE.h, 0.05, 0, middle, -0.04, board);
  box(FACE.w + 0.06, 0.05, 0.08, 0, middle + FACE.h / 2 + 0.02, -0.04, steel);
  box(FACE.w + 0.06, 0.05, 0.08, 0, middle - FACE.h / 2 - 0.02, -0.04, steel);
  const top = middle + FACE.h / 2 + 0.045;
  for (const x of [-side, side]) box(0.055, top - RAIL, 0.08, x, (top + RAIL) / 2, -0.04, steel);
  box(side * 2 + 0.055, 0.05, 0.08, 0, RAIL, -0.04, steel);

  // The bulbs: the figures', then a chasing border.
  const bulbs = [];
  for (let d = 0; d < 4; d++) for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) {
    bulbs.push({ x: (d - 1.5) * STEP + (c - 2) * PITCH, y: middle + (3 - r) * PITCH, d, r, c, level: 0 });
  }
  const figures = bulbs.length;
  const w = FACE.w - 0.07, h = FACE.h - 0.06, round = 2 * (w + h), count = Math.round(round / 0.075);
  for (let i = 0; i < count; i++) {
    let s = (i / count) * round, x, y;
    if (s < w) { x = -w / 2 + s; y = h / 2; }
    else if ((s -= w) < h) { x = w / 2; y = h / 2 - s; }
    else if ((s -= h) < w) { x = w / 2 - s; y = -h / 2; }
    else { s -= w; x = -w / 2; y = -h / 2 + s; }
    bulbs.push({ x, y: middle + y, i, level: 0 });
  }
  const mesh = new THREE.InstancedMesh(own(new THREE.SphereGeometry(1, 8, 6)), own(new THREE.MeshBasicMaterial({ fog: false, toneMapped: false })), bulbs.length);
  mesh.frustumCulled = false;
  const matrix = new THREE.Matrix4(), colour = new THREE.Color();
  bulbs.forEach((bulb, n) => {
    mesh.setMatrixAt(n, matrix.makeScale(...(n < figures ? [0.021, 0.021, 0.016] : [0.013, 0.013, 0.01])).setPosition(bulb.x, bulb.y, -0.008));
    mesh.setColorAt(n, colour.set('#000'));
  });
  mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
  sign.add(mesh);

  const wrap = (x) => ((x % 1) + 1) % 1;
  const stretch = wrap(at - from);
  const open = typeof after === 'string';
  const last = open ? Number(after.replaceAll('?', '9')) : after;
  const between = (a, b, x) => Math.round(a + (b - a) * smooth(x));
  const yearAt = (run) => (linger === null ? between(before, last, run)
    : run < 0.55 ? between(before, linger, run / 0.55) : between(linger, last, (run - 0.7) / 0.3));
  let guess = '', guessed = 0;
  const smooth = (x) => { const c = Math.min(Math.max(x, 0), 1); return c * c * (3 - 2 * c); };
  const dim = new THREE.Color('#1c0c05'), lit = new THREE.Color('#ff9a26'), trim = new THREE.Color('#ff5a2a');
  let time = 0, locked = null;
  // A click as each year drops, no faster than the ear can follow, lower when a
  // decade goes with it; and a thud as the last one locks. "20??" never does.
  const TICK = 0.055;
  const mouth = sign.position.clone().addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(sign.quaternion), middle);
  let shown = null, sinceTick = 1;
  sign.visible = false;
  const self = {
    dim: 0, // how far the tunnel's own lights should go down for it
    // `u` is the cart's place on the lap.
    update(dt, u, sounds) {
      const done = wrap(u - from) / stretch; // 0 as the dark begins, 1 as the cart passes under
      const past = (done - 1) * stretch * lap; // world units beyond it
      // The tunnel goes dark round it, and stays so until the station's own dimming has taken over.
      self.dim = past < darkFor ? smooth((done - 0.28) / 0.24) : 0;
      const showing = past < 1.2;
      if (!showing) { sign.visible = false; locked = null; shown = null; return; }
      if (!sign.visible) for (const bulb of bulbs) bulb.level = 0;
      sign.visible = true;
      time += dt;
      // Off slowly, a blur in the middle, and the last few years one at a time.
      const run = (done - 0.1) / 0.6;
      const year = yearAt(run);
      const settled = !open && year === after && run > 0.9;
      if (settled && locked === null) { sounds?.play('thud', mouth); shown = String(year); } // no click after it
      locked = settled ? (locked ?? 0) + dt : null;
      const flash = locked === null ? 0 : Math.max(0, 1 - locked / 0.9);
      const warm = smooth(done / 0.06);
      let text = String(year);
      if (open) { // the last figures try one thing after another, and never agree
        if ((guessed -= dt) <= 0) {
          guessed = 0.1 + Math.random() * 0.16;
          guess = after.replaceAll('?', () => (Math.random() < 0.3 ? '?' : String(Math.floor(Math.random() * 10))));
        }
        if (run > 0.35) text = guess;
      }
      sinceTick += dt;
      if (shown === null) shown = text;
      else if (text !== shown && sinceTick >= TICK) {
        const decade = !open && text.slice(0, 3) !== shown.slice(0, 3);
        sounds?.play('tick', mouth, { rate: (decade ? 0.8 : 1) * (0.95 + Math.random() * 0.1) });
        shown = text;
        sinceTick = 0;
      }
      const fade = 1 - Math.exp(-dt * 16); // filaments take a moment to cool
      bulbs.forEach((bulb, n) => {
        if (n < figures) {
          const goal = DIGITS[text[bulb.d]]?.[bulb.r][bulb.c] === '1' ? warm : 0;
          bulb.level += (goal - bulb.level) * (goal > bulb.level ? Math.min(fade * 2, 1) : fade);
          colour.copy(dim).multiplyScalar(0.4 + 0.6 * warm).lerp(lit, bulb.level).multiplyScalar(1 + bulb.level * ((settled ? 1.2 : 0.7) + 0.5 * flash));
        } else {
          const chase = settled ? 1 : ((bulb.i - Math.floor(time * 11)) % 3 + 3) % 3 === 0 ? 1 : 0;
          bulb.level += (chase * warm - bulb.level) * fade;
          colour.copy(dim).lerp(trim, bulb.level).multiplyScalar(1 + bulb.level * (0.6 + 1.4 * flash));
        }
        mesh.setColorAt(n, colour);
      });
      mesh.instanceColor.needsUpdate = true;
    },
    dispose() { scene.remove(sign); mesh.dispose(); owned.forEach((thing) => thing.dispose()); },
  };
  return self;
}
