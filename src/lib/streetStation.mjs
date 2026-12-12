import * as THREE from 'three';

// A drive-through station: a full-size street model the ride runs along
// instead of a diorama beside the track (the 2008 housing street). The route
// is the street's centreline in the model's own glTF coordinates (x, z): a
// straight run, a quarter turn at the corner, a straight run out. The model
// is scaled so the whole route is exactly one shelf long, and placed in the
// plan of the loop where `place` says; the route's points are then spliced
// into the loop's control points so the track runs down the street.

const Y = new THREE.Vector3(0, 1, 0);
const v = ([x, z]) => new THREE.Vector3(x, 0, z);

// A path of straight runs joined by rounded corners, through `path` (model
// x, z pairs) with every interior point a corner of `radius`. Returns points
// about `step` apart (every point on the turns), the length, the distance
// along it to the middle of each corner, and `at(s)` -> { point, dir } for
// any distance along it. `closed` joins the last point back to the first.
export function roundedPath(path, radius, { step = 8, closed = false } = {}) {
  const P = path.map(v);
  const n = P.length;
  const pieces = []; // { kind: 'line', a, b } | { kind: 'arc', c, r, from, sweep }
  const cornerAt = [];
  const corner = (i) => {
    const prev = P[(i - 1 + n) % n], here = P[i], next = P[(i + 1) % n];
    const d1 = here.clone().sub(prev).normalize(), d2 = next.clone().sub(here).normalize();
    const turn = Math.atan2(d1.x * d2.z - d1.z * d2.x, d1.dot(d2)); // signed, about -Y... see below
    const cut = radius * Math.tan(Math.abs(turn) / 2);
    const a = here.clone().addScaledVector(d1, -cut), b = here.clone().addScaledVector(d2, cut);
    // Centre: to the inside of the turn, `radius` from a along the normal.
    const normal = new THREE.Vector3(-d1.z, 0, d1.x).multiplyScalar(Math.sign(turn));
    const c = a.clone().addScaledVector(normal, radius);
    return { a, b, c, turn };
  };
  const corners = [];
  for (let i = 0; i < n; i++) {
    if (!closed && (i === 0 || i === n - 1)) corners.push(null);
    else corners.push(corner(i));
  }
  let start = closed ? corners[0].b : P[0];
  for (let i = 1; i <= (closed ? n : n - 1); i++) {
    const k = i % n;
    const cr = corners[k];
    const end = cr ? cr.a : P[k];
    pieces.push({ kind: 'line', a: start.clone(), b: end.clone() });
    if (cr) {
      const from = Math.atan2(cr.a.z - cr.c.z, cr.a.x - cr.c.x);
      pieces.push({ kind: 'arc', c: cr.c, r: radius, from, sweep: cr.turn, corner: k });
      start = cr.b;
    }
  }
  let length = 0;
  for (const piece of pieces) {
    piece.start = length;
    piece.length = piece.kind === 'line' ? piece.a.distanceTo(piece.b) : Math.abs(piece.sweep) * piece.r;
    if (piece.kind === 'arc') cornerAt[piece.corner] = length + piece.length / 2;
    length += piece.length;
  }
  const at = (s, point = new THREE.Vector3(), dir = new THREE.Vector3()) => {
    s = closed ? ((s % length) + length) % length : Math.min(Math.max(s, 0), length);
    let piece = pieces[pieces.length - 1];
    for (const p of pieces) if (s <= p.start + p.length) { piece = p; break; }
    const t = piece.length > 0 ? (s - piece.start) / piece.length : 0;
    if (piece.kind === 'line') {
      point.lerpVectors(piece.a, piece.b, t);
      dir.copy(piece.b).sub(piece.a).normalize();
    } else {
      const ang = piece.from + piece.sweep * t;
      point.set(piece.c.x + Math.cos(ang) * piece.r, 0, piece.c.z + Math.sin(ang) * piece.r);
      const sgn = Math.sign(piece.sweep);
      dir.set(-Math.sin(ang) * sgn, 0, Math.cos(ang) * sgn);
    }
    return { point, dir };
  };
  const points = [];
  for (const piece of pieces) {
    const count = piece.kind === 'line' ? Math.max(1, Math.ceil(piece.length / step)) : 8;
    for (let i = 0; i < count; i++) points.push(at(piece.start + (piece.length * i) / count).point.clone());
  }
  if (!closed) points.push(at(length).point.clone());
  return { points, length, cornerAt, at };
}

// The station's route (see placeStreet): `path` through its corners, or the
// older { enter, corner, exit }. `focus` names the corner (index into path)
// the station centres on. `reverse` drives it the other way.
export function streetRoute(street, step = 8) {
  const path = street.path ?? [street.enter, street.corner, street.exit];
  const route = roundedPath(street.reverse ? [...path].reverse() : path, street.radius, { step });
  const focus = street.reverse ? path.length - 1 - (street.focus ?? 1) : (street.focus ?? 1);
  return { points: route.points, length: route.length, cornerAt: route.cornerAt[focus] };
}

// Model-to-world matrix and the route's plan points in world units.
// `place.at` is where the middle of the route's chord goes in the loop's
// plan (x, z), `place.angle` its heading (radians about +Y), `place.lead`
// the extra control point laid on past each end so the track eases into
// and out of the street straight. `y` is the height of the model's ground.
export function placeStreet(street, { shelfLength, y = 0 }) {
  const route = streetRoute(street);
  // A fixed `scale` keeps the model's size whatever the route's length;
  // otherwise the route is fitted to one shelf.
  const scale = street.scale ?? shelfLength / route.length;
  const { at, angle, lead } = street.place;
  const first = route.points[0], last = route.points[route.points.length - 1];
  const chordMid = first.clone().add(last).multiplyScalar(0.5);
  const matrix = new THREE.Matrix4().compose(
    new THREE.Vector3(), new THREE.Quaternion().setFromAxisAngle(Y, angle), new THREE.Vector3(scale, scale, scale));
  const shift = v(at).sub(chordMid.applyMatrix4(matrix));
  matrix.premultiply(new THREE.Matrix4().makeTranslation(shift.x, y, shift.z));
  const points = route.points.map((p) => p.clone().applyMatrix4(matrix).setY(0));
  const n = points.length;
  const before = points[0].clone().sub(points[1]).normalize();
  const after = points[n - 1].clone().sub(points[n - 2]).normalize();
  return {
    matrix,
    scale,
    route,
    points, // the street itself, in order of travel
    leadIn: points[0].clone().addScaledVector(before, lead),
    leadOut: points[n - 1].clone().addScaledVector(after, lead),
    // World units from the middle of the street to the middle of the turn.
    cornerOffset: (route.cornerAt - route.length / 2) * scale,
  };
}
