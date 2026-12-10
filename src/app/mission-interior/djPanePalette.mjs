import * as THREE from 'three';

// Plan colors once on the CPU. Penalize matching nearby cells, including
// diagonals that can become neighbors as the Voronoi panes move. Swaps keep
// the 35/35/15/15 mix fixed and avoid recoloring panes during animation.
export function createPanePalette() {
  const size = 32, count = size * size;
  const colors = new Uint8Array(count);
  const totals = [358, 358, 154, 154];
  let offset = 0;
  totals.forEach((total, color) => { colors.fill(color, offset, offset + total); offset += total; });
  let seed = 0x51a7ed;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [colors[i], colors[j]] = [colors[j], colors[i]];
  }
  const neighbors = Array.from({ length: count }, (_, i) => {
    const x = i % size, y = Math.floor(i / size), result = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (dx || dy) result.push([((y + dy + size) % size) * size + (x + dx + size) % size, dx && dy ? 0.6 : 1]);
    }
    return result;
  });
  const conflicts = i => neighbors[i].reduce((sum, [j, weight]) => sum + (colors[i] === colors[j] ? weight : 0), 0);
  for (let step = 0; step < count * 24; step++) {
    const a = Math.floor(random() * count), b = Math.floor(random() * count);
    if (colors[a] === colors[b]) continue;
    const before = conflicts(a) + conflicts(b);
    [colors[a], colors[b]] = [colors[b], colors[a]];
    if (conflicts(a) + conflicts(b) > before) [colors[a], colors[b]] = [colors[b], colors[a]];
  }
  const data = new Uint8Array(count * 4);
  colors.forEach((color, i) => { data[i * 4] = color * 85; data[i * 4 + 3] = 255; });
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.minFilter = texture.magFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}
