import { createEmissionRegionMap } from './emissionRegions.mjs';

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
  const regionMaps = new Map();
  const clock = { value: 0 };
  const assignments = [];
  model.traverse((mesh) => {
    if (!mesh.isMesh || !mesh.material) return;
    let blade = mesh;
    while (blade && blade !== model && !BLADE_NAME.test(blade.name)) blade = blade.parent;
    if (!blade || !BLADE_NAME.test(blade.name)) return;
    let entry = blades.get(blade);
    if (!entry) {
      entry = { seed: seedFor(blade.name), materials: new Map() };
      blades.set(blade, entry);
    }
    const original = mesh.material;
    const clone = (material) => {
      if (!material.emissiveMap || !material.emissive) return material;
      if (!entry.materials.has(material)) {
        if (!regionMaps.has(material.emissiveMap)) regionMaps.set(material.emissiveMap, createEmissionRegionMap(material.emissiveMap));
        const regions = regionMaps.get(material.emissiveMap).texture;
        const animated = material.clone();
        animated.onBeforeCompile = shader => {
          shader.uniforms.serverTime = clock;
          shader.uniforms.serverSeed = { value: entry.seed * 1000 };
          shader.uniforms.serverRegions = { value: regions };
          shader.fragmentShader = 'uniform float serverTime; uniform float serverSeed; uniform sampler2D serverRegions;\n' + shader.fragmentShader;
          shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
            #include <emissivemap_fragment>
            #ifdef USE_EMISSIVEMAP
              vec4 region = texture2D(serverRegions, vEmissiveMapUv);
              float id = floor(region.r * 255.0 + 0.5) + floor(region.g * 255.0 + 0.5) * 256.0;
              float seed = fract(sin(id * 127.1 + serverSeed * 311.7) * 43758.5453);
              float period = 2.0 + seed * 3.0;
              float phase = mod(serverTime + seed * 31.0, period);
              float blink = smoothstep(0.0, 0.08, phase) * (1.0 - smoothstep(0.20, 0.36, phase));
              float echo = smoothstep(0.48, 0.56, phase) * (1.0 - smoothstep(0.67, 0.82, phase)) * step(0.75, seed);
              float low = mix(0.55, 0.80, seed);
              float level = mix(1.08, low, max(blink, echo));
              totalEmissiveRadiance *= mix(1.0, level, region.a);
            #endif
          `);
        };
        animated.customProgramCacheKey = () => 'server-individual-lights-v1';
        entry.materials.set(material, { material: animated });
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
    regionCount: [...regionMaps.values()].reduce((sum, map) => sum + map.count, 0),
    update(time) { clock.value = time; },
    dispose() {
      assignments.forEach(({ mesh, original, animated }) => {
        if (mesh.material === animated) mesh.material = original;
      });
      entries.forEach((entry) => entry.materials.forEach(({ material }) => material.dispose()));
      regionMaps.forEach(({ texture }) => texture.dispose());
    },
  };
}
