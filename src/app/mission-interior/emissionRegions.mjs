import * as THREE from 'three';

// Build one compact ID atlas per emission texture, once at load time.
export function createEmissionRegionMap(source) {
  const image = source.image;
  const scale = Math.min(1, 1024 / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale)), height = Math.max(1, Math.round(image.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(image, 0, 0, width, height);
  const pixels = context.getImageData(0, 0, width, height).data;
  const labels = new Uint8Array(width * height);
  const output = new Uint8Array(width * height * 4);
  const queue = new Int32Array(width * height);
  const isLit = i => Math.max(pixels[i * 4], pixels[i * 4 + 1], pixels[i * 4 + 2]) > 32;
  let count = 0;
  for (let start = 0; start < labels.length; start++) {
    if (labels[start] || !isLit(start)) continue;
    let head = 0, tail = 1; queue[0] = start; labels[start] = 1;
    while (head < tail) {
      const i = queue[head++], x = i % width;
      for (const next of [x ? i - 1 : -1, x < width - 1 ? i + 1 : -1, i - width, i + width]) {
        if (next < 0 || next >= labels.length || labels[next] || !isLit(next)) continue;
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

