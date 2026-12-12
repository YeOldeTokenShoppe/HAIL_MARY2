import * as THREE from 'three';

// A closed ride track whose plan (x, z) follows a Catmull-Rom loop and whose
// height is a shelf profile along that loop: level shelves for the dioramas,
// joined by smoothstep ramps. Every shelf is exactly flat and every ramp eases
// in and out, so the car never pitches on a shelf and never kinks off one.
// It is a THREE.Curve, so TubeGeometry, getPointAt/getTangentAt/getLength
// and the rail builder use it unchanged.
export class ShelfTrack extends THREE.Curve {
  // `fixed` pins one shelf to a run of the plan's control points instead of
  // the even spacing: { shelf (0-based), from, to } (point indices, from <
  // to, both in the loop). Its length is whatever those points span; the
  // other shelves keep `shelfLength` and share the rest of the loop evenly.
  // `type` is the Catmull-Rom flavour ('centripetal' copes with a mix of
  // close and far points, which a spliced-in street makes).
  constructor(planPoints, { shelfLength, heights, tension = 0.7, type = 'catmullrom', fixed = null }) {
    super();
    this.plan = new THREE.CatmullRomCurve3(
      planPoints.map((p) => new THREE.Vector3(p.x, 0, p.z)), true, type, tension);
    this.plan.arcLengthDivisions = 4096;
    this.plan.updateArcLengths();
    this.arcLengthDivisions = 4096;
    const planLength = this.plan.getLength();
    this.count = heights.length;
    this.heights = heights.slice();
    // Fractions of the plan loop: shelf, then ramp, repeated once per shelf.
    this.shelf = shelfLength / planLength;
    // Each shelf as { start, length } in plan fractions (start may wrap).
    this.spans = [];
    if (fixed) {
      const lengths = this.plan.getLengths();
      const div = lengths.length - 1;
      const n = planPoints.length;
      const at = (k) => {
        const f = (k / n) * div, i = Math.floor(f), w = f - i;
        return (lengths[i] + (lengths[Math.min(i + 1, div)] - lengths[i]) * w) / planLength;
      };
      const a = at(fixed.from), b = at(fixed.to);
      const fixedLength = b - a;
      this.ramp = (1 - fixedLength - (this.count - 1) * this.shelf) / this.count;
      this.spans[fixed.shelf] = { start: a, length: fixedLength };
      for (let j = 1; j < this.count; j++) {
        const i = (fixed.shelf + j) % this.count;
        this.spans[i] = { start: (b + j * this.ramp + (j - 1) * this.shelf) % 1, length: this.shelf };
      }
    } else {
      this.ramp = 1 / this.count - this.shelf;
      for (let i = 0; i < this.count; i++) this.spans.push({ start: i * (this.shelf + this.ramp), length: this.shelf });
    }
    if (this.ramp <= 0) throw new Error('ShelfTrack: shelves longer than the loop.');
    this.updateArcLengths();
  }

  // Height at plan fraction t (not arc fraction of this 3D curve).
  heightAt(t) {
    t = ((t % 1) + 1) % 1;
    const wrap = (x) => ((x % 1) + 1) % 1;
    for (let i = 0; i < this.count; i++) {
      const { start, length } = this.spans[i];
      const d = wrap(t - start);
      if (d <= length) return this.heights[i];
      const next = this.spans[(i + 1) % this.count];
      const gap = wrap(next.start - start - length);
      const into = d - length;
      if (into < gap) {
        const a = this.heights[i];
        const b = this.heights[(i + 1) % this.count];
        const x = Math.min(into / gap, 1);
        return a + (b - a) * x * x * (3 - 2 * x);
      }
    }
    return this.heights[0];
  }

  getPoint(t, target = new THREE.Vector3()) {
    this.plan.getPointAt(((t % 1) + 1) % 1, target);
    target.y = this.heightAt(t);
    return target;
  }

  // Each shelf as arc fractions of this curve (what curvePosition uses).
  shelfSpans() {
    const lengths = this.getLengths();
    const total = lengths[lengths.length - 1];
    const u = (t) => lengths[Math.round((((t % 1) + 1) % 1) * (lengths.length - 1))] / total;
    return this.heights.map((height, i) => {
      const { start, length } = this.spans[i];
      const a = u(start), b = u(start + length);
      return { index: i, start: a, end: b, mid: u(start + length / 2), height };
    });
  }
}
