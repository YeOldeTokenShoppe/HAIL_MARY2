// A talking face is drawn to fit the UV layout of the head's Face2 mesh. Exporting the model again
// can lose that layout, leaving Face2 a copy of the plain painted face. `mesh.layout` in the
// character's file is the camera the layout was projected from, so it can be put back.

import { BufferAttribute } from "three";

export function restoreFaceLayout(mesh, layout) {
  const uv = mesh.geometry.attributes.uv;
  const at = mesh.geometry.attributes.position;
  let low = Infinity;
  let high = -Infinity;
  for (let i = 0; i < (uv?.count ?? 0); i++) {
    low = Math.min(low, uv.getX(i));
    high = Math.max(high, uv.getX(i));
  }
  if (!layout || high - low > 0.5) return; // The layout fills the picture, so it is still there.
  const across = (row, i) => row[0] * at.getX(i) + row[1] * at.getY(i) + row[2] * at.getZ(i) + row[3];
  const flat = new Float32Array(at.count * 2);
  for (let i = 0; i < at.count; i++) {
    const depth = across(layout[2], i);
    flat[i * 2] = across(layout[0], i) / depth;
    flat[i * 2 + 1] = across(layout[1], i) / depth;
  }
  mesh.geometry = mesh.geometry.clone(); // The painted face may share it.
  mesh.geometry.setAttribute("uv", new BufferAttribute(flat, 2));
}
