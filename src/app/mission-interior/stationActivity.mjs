import * as THREE from 'three';

// Label each separate red light in the atlas so a button blinks as one piece.
function createButtonMap(source) {
  const image = source.image;
  const width = image.width, height = image.height;
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(image, 0, 0);
  const pixels = context.getImageData(0, 0, width, height).data;
  const labels = new Uint8Array(width * height);
  const output = new Uint8Array(width * height * 4);
  const queue = new Int32Array(width * height);
  const red = i => pixels[i * 4] > 20 && pixels[i * 4] > pixels[i * 4 + 1] * 1.5 && pixels[i * 4] > pixels[i * 4 + 2] * 1.5;
  let count = 0;
  for (let start = 0; start < labels.length; start++) {
    if (labels[start] || !red(start)) continue;
    let head = 0, tail = 1; queue[0] = start; labels[start] = 1;
    while (head < tail) {
      const i = queue[head++], x = i % width;
      for (const next of [x ? i - 1 : -1, x < width - 1 ? i + 1 : -1, i - width, i + width]) {
        if (next < 0 || next >= labels.length || labels[next] || !red(next)) continue;
        labels[next] = 1; queue[tail++] = next;
      }
    }
    const id = ++count;
    for (let j = 0; j < tail; j++) {
      const offset = queue[j] * 4;
      output[offset] = id % 256; output[offset + 1] = Math.floor(id / 256);
      output[offset + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(output, width, height);
  texture.flipY = source.flipY;
  texture.wrapS = source.wrapS; texture.wrapT = source.wrapT;
  texture.minFilter = texture.magFilter = THREE.NearestFilter;
  texture.generateMipmaps = false; texture.needsUpdate = true;
  return { texture, count };
}

export function attachStationActivity(model) {
  const entries = [], assignments = [], maps = new Map();
  const time = { value: 0 };
  model.traverse(mesh => {
    if (!mesh.isMesh || !mesh.material) return;
    let station = mesh;
    while (station && !/^Station[1-8]$/i.test(station.name)) station = station.parent;
    if (!station) return;
    const index = Number(station.name.slice(7));
    const original = mesh.material, materials = [];
    const clone = source => {
      if (!source.emissiveMap) return source;
      if (!maps.has(source.emissiveMap)) maps.set(source.emissiveMap, createButtonMap(source.emissiveMap));
      const buttonMap = maps.get(source.emissiveMap).texture;
      const material = source.clone();
      material.onBeforeCompile = shader => {
        shader.uniforms.stationTime = time;
        shader.uniforms.stationSeed = { value: index };
        shader.uniforms.stationButtons = { value: buttonMap };
        shader.fragmentShader = `uniform float stationTime;
          uniform float stationSeed;
          uniform sampler2D stationButtons;\n` + shader.fragmentShader;
        shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
          #include <emissivemap_fragment>
          #ifdef USE_EMISSIVEMAP
            vec4 buttonData = texture2D(stationButtons, vEmissiveMapUv);
            float buttonId = floor(buttonData.r * 255.0 + 0.5) + floor(buttonData.g * 255.0 + 0.5) * 256.0;
            // Equal brightness and blink frequency at every desk. Only phase
            // varies by station; most indicators stay lit between gentle dips.
            float seed = fract(sin(buttonId * 127.1) * 43758.5453);
            float period = 2.8 + seed * 1.6;
            float offset = fract(seed + stationSeed * 0.61803398875);
            float phase = mod(stationTime + offset * period, period);
            float blink = smoothstep(0.0, 0.10, phase) * (1.0 - smoothstep(0.22, 0.38, phase));
            float level = mix(1.15, 0.80, blink);
            totalEmissiveRadiance *= mix(1.0, level, buttonData.a);
          #endif
        `);
      };
      material.customProgramCacheKey = () => 'station-individual-indicators-v3';
      materials.push(material);
      return material;
    };
    const animated = Array.isArray(original) ? original.map(clone) : clone(original);
    if (!materials.length) return;
    mesh.material = animated;
    assignments.push({ mesh, original, animated });
    entries.push({ index, materials });
  });
  return {
    stationCount: new Set(entries.map(entry => entry.index)).size,
    buttonRegionCount: [...maps.values()].reduce((sum, map) => sum + map.count, 0),
    update(elapsed) { time.value = elapsed; },
    dispose() {
      for (const { mesh, original, animated } of assignments) if (mesh.material === animated) mesh.material = original;
      for (const { materials } of entries) for (const material of materials) material.dispose();
      for (const { texture } of maps.values()) texture.dispose();
    },
  };
}
