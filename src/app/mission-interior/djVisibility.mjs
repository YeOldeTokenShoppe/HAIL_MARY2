// Frustum culling only: an object behind another mesh may still be considered
// visible. Avoid expensive occlusion queries for these small display surfaces.
export function displayInView(mesh, frustum, camera) {
  for (let node = mesh; node; node = node.parent) if (!node.visible) return false;
  if (camera && !mesh.layers.test(camera.layers)) return false;
  mesh.updateWorldMatrix(true, false);
  return !frustum || frustum.intersectsObject(mesh);
}
