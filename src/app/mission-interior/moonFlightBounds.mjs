import * as THREE from 'three';

export function moonFlightBounds(model, cameraBounds) {
  model.updateWorldMatrix(true, true);
  const bounds = cameraBounds.clone();
  const floorY = cameraBounds.min.y - 0.5;
  // This is the underside of the flight volume; sphere colliders keep each
  // moon's entire surface above it, including the largest moon.
  let minimumHeight = floorY + 0.7;
  let ceiling = cameraBounds.max.y;
  const box = new THREE.Box3(), size = new THREE.Vector3();
  model.traverse(mesh => {
    // Use full-height architectural wall sections, not small exported fragments
    // or decorative roof peaks above the usable interior.
    // Stations may be a single mesh or a group of desk, screen, and buttons.
    // Keep recognizing the original exported names as well.
    if (/ControlDesk/i.test(mesh.name) || /^Station[1-8]$/i.test(mesh.name)) {
      box.setFromObject(mesh);
      if (!box.isEmpty()) minimumHeight = Math.max(minimumHeight, box.max.y + 0.15);
    }
    if (!mesh.isMesh || !/^SM_Bld_Cuba_Hall_Room/i.test(mesh.name)) return;
    box.setFromObject(mesh); box.getSize(size);
    if (size.y < 2 || Math.max(size.x, size.z) < 1) return;
    ceiling = Math.max(ceiling, box.max.y - 0.25);
  });
  bounds.min.y = minimumHeight;
  bounds.max.y = ceiling;
  return bounds;
}
