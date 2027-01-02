import * as THREE from 'three';

// These Tripo imports are the seven statues in the mission gallery.
const IMPORTED_STATUES = new Set([
  'tripo_node_d4d2b133', 'tripo_node_c991f4c0', 'tripo_node_a3e27428',
  'tripo_node_a82f10e8', 'tripo_node_a0058be0', 'tripo_node_4da7aa7a',
  'tripo_node_d4cd4b54',
]);
const baseName = name => {
  // GLTFLoader strips periods: Blender's .001 can arrive as a bare 001.
  for (const base of [...IMPORTED_STATUES, 'patronSaint1']) {
    if (name.startsWith(base) && /^(?:[._]?\d{3})?$/.test(name.slice(base.length))) return base;
  }
  return name.replace(/[._]\d{3}$/, '');
};
export const isStatue = name => !/plinth/i.test(name)
  && (/statue|patronsaint/i.test(name) || IMPORTED_STATUES.has(baseName(name)));

export function findStatueDisplays(model, roomCenter, floorY) {
  model.updateMatrixWorld(true);
  const groups = [];
  model.traverse(object => {
    if (!isStatue(object.name)) return;
    for (let parent = object.parent; parent && parent !== model; parent = parent.parent) {
      if (isStatue(parent.name)) return;
    }
    const box = new THREE.Box3().setFromObject(object);
    if (box.isEmpty()) return;
    const base = baseName(object.name);
    const origin = object.getWorldPosition(new THREE.Vector3());
    // Exported companion meshes share the statue name and location. Keep
    // distant duplicates separate, so another copy still gets its own light.
    const existing = groups.find(group => group.base === base && group.origin.distanceTo(origin) < 0.5);
    if (existing) existing.box.union(box);
    else groups.push({ base, id: object.name, box, origin });
  });
  return groups.map(({ base, id, box }) => {
    const center = box.getCenter(new THREE.Vector3());
    const inward = roomCenter.clone().sub(center).setY(0).normalize().multiplyScalar(0.85);
    const number = [...IMPORTED_STATUES].indexOf(base) + 1;
    return {
      id,
      label: number ? `Gallery Statue ${number}` : id.replace(/_/g, ' '),
      aim: [center.x, box.min.y + (box.max.y - box.min.y) * 0.58, center.z],
      position: [center.x + inward.x, Math.max(floorY + 2.9, box.max.y + 0.6), center.z + inward.z],
    };
  });
}
