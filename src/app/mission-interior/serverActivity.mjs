// Animate only blade emission; leave shared textures, cabinet materials, and
// GLTF-cache materials untouched. Supports both exported blade naming patterns.
const BLADE_NAME = /^SM_Prop_Server_(?:\d+_)?Blade_/i;
function seedFor(name) {
  let hash = 2166136261;
  for (let i = 0; i < name.length; i++) hash = Math.imul(hash ^ name.charCodeAt(i), 16777619);
  return (hash >>> 0) / 4294967296;
}

export function attachServerActivity(model) {
  const blades = new Map();
  const assignments = [];
  model.traverse((mesh) => {
    if (!mesh.isMesh || !mesh.material) return;
    let blade = mesh;
    while (blade && blade !== model && !BLADE_NAME.test(blade.name)) blade = blade.parent;
    if (!blade || !BLADE_NAME.test(blade.name)) return;
    let entry = blades.get(blade);
    if (!entry) {
      entry = { seed: seedFor(blade.name), materials: new Map(), level: 1 };
      blades.set(blade, entry);
    }
    const original = mesh.material;
    const clone = (material) => {
      if (!material.emissiveMap || !material.emissive) return material;
      if (!entry.materials.has(material)) {
        const animated = material.clone();
        entry.materials.set(material, { material: animated, baseIntensity: material.emissiveIntensity });
      }
      return entry.materials.get(material).material;
    };
    const animated = Array.isArray(original) ? original.map(clone) : clone(original);
    mesh.material = animated;
    assignments.push({ mesh, original, animated });
  });
  const entries = [...blades.values()].filter((entry) => entry.materials.size);
  return {
    bladeCount: entries.length,
    update(time, delta) {
      for (const entry of entries) {
        // Seeded, irregular activity bursts, rather than synchronized blinking.
        const tick = Math.floor(time * (1.2 + entry.seed * 1.8) + entry.seed * 97);
        const noise = Math.sin(tick * 127.1 + entry.seed * 311.7) * 43758.5453;
        const activity = noise - Math.floor(noise);
        const target = activity > 0.9 ? 1.3 : activity > 0.15 ? 1.0 : 0.6;
        entry.level += (target - entry.level) * (1 - Math.exp(-14 * Math.min(delta, 0.1)));
        for (const { material, baseIntensity } of entry.materials.values()) {
          material.emissiveIntensity = baseIntensity * entry.level;
        }
      }
    },
    dispose() {
      assignments.forEach(({ mesh, original, animated }) => {
        if (mesh.material === animated) mesh.material = original;
      });
      entries.forEach((entry) => entry.materials.forEach(({ material }) => material.dispose()));
    },
  };
}
