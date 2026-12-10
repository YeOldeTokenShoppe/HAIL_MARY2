import * as THREE from 'three';
import { createPanePalette } from './djPanePalette.mjs';

// Stained glass adapted from Shuichi Hayashi (2017), with Voronoi borders
// by Inigo Quilez (2013). MIT notices: dj-stained-glass.LICENSE.txt.
// The texture-gradient bump routine below is independently implemented.
export const stainedGlassFragmentShader = `
  uniform float time;
  uniform float rippleProgress;
  uniform float schemeFrom;
  uniform float schemeTo;
  uniform float schemeMix;
  uniform float aspect;
  uniform float beat;
  uniform vec3 energy;
  uniform sampler2D glassBump;
  uniform sampler2D glassPalette;
  varying vec2 vUv;
  const float TAU = 6.2831853;
  vec2 cellHash(vec2 p) {
    return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453);
  }
  vec2 cellPosition(vec2 id, float t) {
    return 0.6 + 0.4 * sin(t + TAU * cellHash(id));
  }
  vec4 cells(vec2 x, float t) {
    vec2 n = floor(x), f = fract(x);
    vec2 nearestGrid = vec2(0.0), nearestOffset = vec2(0.0);
    float nearest = 8.0, id = 0.0;
    for (int j = -1; j <= 1; ++j) {
      for (int i = -1; i <= 1; ++i) {
        vec2 grid = vec2(float(i), float(j));
        vec2 seed = cellHash(n + grid);
        vec2 offset = grid + 0.6 + 0.4 * sin(t + TAU * seed) - f;
        float distanceSq = dot(offset, offset);
        if (distanceSq < nearest) {
          nearest = distanceSq; nearestGrid = grid; nearestOffset = offset;
          id = seed.x + seed.y;
        }
      }
    }
    float border = 8.0;
    for (int j = -2; j <= 2; ++j) {
      for (int i = -2; i <= 2; ++i) {
        vec2 grid = nearestGrid + vec2(float(i), float(j));
        vec2 offset = grid + cellPosition(n + grid, t) - f;
        vec2 difference = offset - nearestOffset;
        float distanceSq = dot(difference, difference);
        if (distanceSq > 0.00001) {
          border = min(border, dot(0.5 * (nearestOffset + offset), difference * inversesqrt(distanceSq)));
        }
      }
    }
    return vec4(id, border, n + nearestGrid);
  }
  vec3 paneColor(float index, float scheme) {
    if (scheme < 0.5) { // Cathedral Jewels: sapphire, emerald, ruby, amber.
      if (index < 0.5) return vec3(0.025, 0.13, 0.85);
      if (index < 1.5) return vec3(0.015, 0.50, 0.12);
      if (index < 2.5) return vec3(0.65, 0.012, 0.045);
      return vec3(0.95, 0.38, 0.025);
    }
    if (scheme < 1.5) { // Moonlight: indigo, ice blue, lavender, pearl.
      if (index < 0.5) return vec3(0.045, 0.07, 0.50);
      if (index < 1.5) return vec3(0.16, 0.60, 0.85);
      if (index < 2.5) return vec3(0.40, 0.16, 0.65);
      return vec3(0.72, 0.78, 0.82);
    }
    if (scheme < 2.5) { // Amber: honey, copper, burgundy, cream.
      if (index < 0.5) return vec3(0.85, 0.38, 0.035);
      if (index < 1.5) return vec3(0.45, 0.10, 0.035);
      if (index < 2.5) return vec3(0.30, 0.012, 0.055);
      return vec3(0.85, 0.72, 0.40);
    }
    // Peacock: teal, cobalt, amethyst, gold.
    if (index < 0.5) return vec3(0.015, 0.42, 0.32);
    if (index < 1.5) return vec3(0.035, 0.09, 0.65);
    if (index < 2.5) return vec3(0.38, 0.035, 0.50);
    return vec3(0.80, 0.50, 0.055);
  }
  void main() {
    float t = time * 0.3;
    vec2 p = vUv * vec2(aspect, 1.0) / max(aspect, 1.0);
    // A soft band travels bottom-to-top over four seconds, then fully settles.
    // Warp only the glass coordinates; the arch mask and stone frames stay fixed.
    if (rippleProgress >= 0.0 && rippleProgress < 1.0) {
      float envelope = pow(sin(rippleProgress * 3.14159265), 2.0);
      float waveY = vUv.y - mix(-0.2, 1.2, rippleProgress);
      float band = exp(-waveY * waveY / 0.0225);
      p.x += 0.022 * envelope * band * sin(waveY * 32.0) / max(aspect, 1.0);
    }
    // Each moving pane retains its preassigned color and shade.
    vec4 cell = cells(p * 18.0, t);
    float palette = floor(texture2D(glassPalette, (cell.zw + 16.5) / 32.0).r * 3.0 + 0.5);
    vec3 tint = mix(paneColor(palette, schemeFrom), paneColor(palette, schemeTo), schemeMix);
    tint *= 0.90 + 0.18 * fract(cell.x * 7.13);
    // Even backlighting: no environment shadows, sweeping light, or music pulse.
    // A restrained surface variation keeps the colored panes from looking flat.
    float relief = texture2D(glassBump, p).r;
    float textureLight = 0.96 + relief * 0.08;
    float frame = smoothstep(0.015, 0.06, cell.y);
    float bevel = mix(0.85, 1.0, smoothstep(0.04, 0.14, cell.y));
    vec3 color = tint * 0.9 * textureLight * bevel * frame;
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

export async function loadStainedGlassTextures() {
  const base = '/textures/dj-stained-glass/';
  const bumpLoader = new THREE.TextureLoader();
  let bump;
  try {
    await new Promise((resolve, reject) => {
      bump = bumpLoader.load(`${base}stone.jpg`, resolve, undefined, reject);
    });
  } catch {
    bump?.dispose();
    throw new Error('Stained-glass texture could not load.');
  }
  bump.colorSpace = THREE.NoColorSpace;
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  const palette = createPanePalette();
  return { bump, palette, dispose() { bump.dispose(); palette.dispose(); } };
}
