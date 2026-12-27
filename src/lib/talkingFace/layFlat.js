import { BufferAttribute } from "three";

// For a face mesh with no usable picture layout: lays it out as seen from the front. Most vendors
// face -x, so the picture runs along z. (Positions are the model's own, before any animation.)
// `flat: "upright"` also stands a tilted head up straight, forehead over chin, and works out which
// way it faces, so a vendor's different poses all come out the same. `facesBack`: looks along +x.
export function layFlat({ geometry }, { flat, facesBack }) {
  if (geometry.userData.laidFlat) return;
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox;
  const { position } = geometry.attributes;
  const upright = flat === "upright";
  const facesZ = upright && max.z - min.z < max.x - min.x;
  const across = (i) => (facesZ ? position.getX(i) : facesBack ? -position.getZ(i) : position.getZ(i));
  let points = Array.from({ length: position.count }, (_, i) => [across(i), -position.getY(i)]);
  if (upright) {
    const top = points.reduce((a, b) => (b[1] < a[1] ? b : a));
    const chin = points.reduce((a, b) => (b[1] > a[1] ? b : a));
    const lean = Math.atan2(chin[0] - top[0], chin[1] - top[1]);
    const c = Math.cos(lean), s = Math.sin(lean);
    points = points.map(([x, y]) => [x * c - y * s, x * s + y * c]);
  }
  const [left, up] = [0, 1].map((k) => Math.min(...points.map((p) => p[k])));
  const [right, down] = [0, 1].map((k) => Math.max(...points.map((p) => p[k])));
  const out = new Float32Array(points.flatMap(([x, y]) => [(x - left) / (right - left), (y - up) / (down - up)]));
  geometry.setAttribute("uv", new BufferAttribute(out, 2));
  geometry.userData.laidFlat = true;
  geometry.userData.hmPlanarUV = true; // CommercialStrip leaves it alone
}
