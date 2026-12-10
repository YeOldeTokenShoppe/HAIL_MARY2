import * as THREE from 'three';
import { displayInView } from './djVisibility.mjs';
import { createWindowMotion } from './djWindowMotion.mjs';
import { withGothicWindow } from './djGothicWindow.mjs';
import { stainedGlassFragmentShader } from './djStainedGlass.mjs';
import { songProfile } from './djMusicVisuals.mjs';
import { createVoxelPass, voxelFragmentShader, textureFragmentShader } from './djVoxelTunnel.mjs';

const glassWindowShader = withGothicWindow(stainedGlassFragmentShader);
const windowTextureShader = withGothicWindow(textureFragmentShader);

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
// Generate screen coordinates from its plane, rather than relying on an atlas
// UV layout exported from Blender. World-up keeps tilted panels upright.
export function backdropGeometry(mesh) {
  mesh.updateWorldMatrix(true, false);
  const geometry = mesh.geometry.clone();
  if (!geometry.attributes.normal) geometry.computeVertexNormals();
  const normal = new THREE.Vector3().fromBufferAttribute(geometry.attributes.normal, 0)
    .applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld));
  const worldUp = Math.abs(normal.y) > 0.98 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
  const up = new THREE.Vector3();
  let alignment = -1;
  for (const axis of [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)]) {
    axis.transformDirection(mesh.matrixWorld);
    axis.addScaledVector(normal, -axis.dot(normal));
    if (axis.lengthSq() < 1e-8) continue;
    axis.normalize();
    const score = Math.abs(axis.dot(worldUp));
    if (score > alignment) {
      alignment = score;
      up.copy(axis).multiplyScalar(axis.dot(worldUp) < 0 ? -1 : 1);
    }
  }
  const right = new THREE.Vector3().crossVectors(up, normal).normalize();
  up.crossVectors(normal, right).normalize();
  const positions = geometry.attributes.position;
  const point = new THREE.Vector3();
  const uv = new Float32Array(positions.count * 2);
  let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
  for (let i = 0; i < positions.count; i++) {
    point.fromBufferAttribute(positions, i).applyMatrix4(mesh.matrixWorld);
    const u = point.dot(right), v = point.dot(up);
    uv[i * 2] = u; uv[i * 2 + 1] = v;
    minU = Math.min(minU, u); maxU = Math.max(maxU, u);
    minV = Math.min(minV, v); maxV = Math.max(maxV, v);
  }
  const width = Math.max(maxU - minU, 1e-6), height = Math.max(maxV - minV, 1e-6);
  for (let i = 0; i < positions.count; i++) {
    uv[i * 2] = (uv[i * 2] - minU) / width;
    uv[i * 2 + 1] = (uv[i * 2 + 1] - minV) / height;
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return { geometry, aspect: width / height };
}

export function createDJBackdrops(model, renderer) {
  const music = [], quiet = [], replacements = [];
  const originalVisibility = new Map();
  model.traverse(object => {
    if (/^DJ_Backdrop_Music$/i.test(object.name)) music.push(object);
    if (/^DJ_Backdrop_NoMusic$/i.test(object.name)) quiet.push(object);
  });
  [...music, ...quiet].forEach(object => originalVisibility.set(object, object.visible));
  // Keep the NoMusic wall intact; draw on a coplanar child with polygon offset.
  // Older models with only the Music surface still have a usable projection.
  const surfaces = quiet.length ? quiet : music;
  const seen = new Set();
  const meshes = [];
  surfaces.forEach(root => root.traverse(mesh => {
    if (mesh.isMesh && mesh.geometry?.attributes.position && !seen.has(mesh)) {
      seen.add(mesh); meshes.push(mesh);
    }
  }));
  meshes.forEach(mesh => {
    const { geometry, aspect } = backdropGeometry(mesh);
    const material = new THREE.ShaderMaterial({
      uniforms: { windowOpacity: { value: 1 }, schemeFrom: { value: 0 }, schemeTo: { value: 0 }, schemeMix: { value: 1 }, rippleProgress: { value: -1 }, archEnabled: { value: 0 }, time: { value: 0 }, aspect: { value: aspect },
        paletteA: { value: new THREE.Color().setHSL(.5, .9, .5) },
        paletteB: { value: new THREE.Color().setHSL(.85, .9, .5) },
        styles: { value: new THREE.Vector3(1, 0, 0) },
        energy: { value: new THREE.Vector3() }, beat: { value: 0 } },
      vertexShader, fragmentShader: voxelFragmentShader, side: THREE.DoubleSide, toneMapped: false,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    });
    const voxelPass = renderer ? createVoxelPass(material.uniforms) : null;
    if (voxelPass) {
      material.uniforms.backdropTexture = { value: voxelPass.texture };
      material.fragmentShader = windowTextureShader;
    }
    const overlay = new THREE.Mesh(geometry, material);
    overlay.name = 'DJ_Backdrop_Projection';
    overlay.visible = false;
    overlay.raycast = () => null;
    overlay.renderOrder = mesh.renderOrder + 1;
    mesh.add(overlay);
    replacements.push({ voxelPass, overlay, replacementGeometry: geometry, replacementMaterial: material });
  });
  let playing = false;
  let glassActive = false;
  let motion = createWindowMotion();
  const colorA = new THREE.Color(), colorB = new THREE.Color();
  const style = new THREE.Vector3(1, 0, 0);
  function setTrack(track) {
    const profile = songProfile(track);
    colorA.setHSL(profile.hue, .9, .52);
    colorB.setHSL((profile.hue + .32) % 1, .92, .52);
    style.set(profile.mode === 0 ? 1 : 0, profile.mode === 1 ? 1 : 0, profile.mode === 2 ? 1 : 0);
  }
  setTrack(null);
  return {
    setTrack,
    isInView(frustum, camera) {
      return replacements.some(({ overlay }) => displayInView(overlay, frustum, camera));
    },
    setBackdrop(mode, textures) {
      const glass = mode === 'glass' && textures;
      if (glassActive !== Boolean(glass)) {
        motion = createWindowMotion();
        if (glass) motion.setVisible(playing);
      }
      glassActive = Boolean(glass);
      const shader = glass ? stainedGlassFragmentShader : voxelFragmentShader;
      replacements.forEach(({ replacementMaterial, voxelPass }) => {
        const uniforms = replacementMaterial.uniforms;
        uniforms.archEnabled.value = glass ? 1 : 0;
        uniforms.windowOpacity.value = glass ? motion.state.opacity : 1;
        if (replacementMaterial.transparent !== Boolean(glass)) {
          replacementMaterial.transparent = Boolean(glass);
          replacementMaterial.needsUpdate = true;
        }
        // Reuse uniform objects across switches so compiled materials stay in sync.
        uniforms.glassBump ??= { value: null };
        uniforms.glassPalette ??= { value: null };
        uniforms.glassBump.value = glass ? textures.bump : null;
        uniforms.glassPalette.value = glass ? textures.palette : null;
        if (voxelPass) voxelPass.setShader(shader);
        else if (replacementMaterial.fragmentShader !== (glass ? glassWindowShader : shader)) {
          replacementMaterial.fragmentShader = glass ? glassWindowShader : shader;
          replacementMaterial.needsUpdate = true;
        }
      });
    },
    setPlaying(value) {
      playing = Boolean(value);
      if (glassActive) motion.setVisible(playing);
      const visible = playing || (glassActive && motion.state.opacity > 0);
      music.forEach(object => { object.visible = quiet.length ? false : visible; });
      quiet.forEach(object => { object.visible = true; });
      replacements.forEach(({ overlay }) => { overlay.visible = visible; });
    },
    update(delta, levels = {}, visibility) {
      const state = glassActive ? motion.update(delta) : null;
      const visible = playing || Boolean(state && state.opacity > 0);
      replacements.forEach(({ overlay }) => { overlay.visible = visible; });
      if (!quiet.length) music.forEach(object => { object.visible = visible; });
      if (!visible) return;
      replacements.forEach(({ overlay, replacementMaterial, voxelPass }) => {
        const u = replacementMaterial.uniforms;
        u.rippleProgress.value = state?.rippleProgress ?? -1;
        u.windowOpacity.value = state?.opacity ?? 1;
        u.schemeFrom.value = state?.schemeFrom ?? 0;
        u.schemeTo.value = state?.schemeTo ?? 0;
        u.schemeMix.value = state?.schemeMix ?? 1;
        const dt = Math.max(0, Math.min(delta, 0.05));
        u.time.value += (playing ? dt : 0) * (1 + (levels.mid || 0) * .4);
        const blend = 1 - Math.exp(-dt * 1.8);
        u.paletteA.value.lerp(colorA, blend); u.paletteB.value.lerp(colorB, blend);
        u.styles.value.lerp(style, blend);
        u.energy.value.set(levels.bass || 0, levels.mid || 0, levels.treble || 0);
        u.beat.value = levels.beat || 0;
        // Keep the lightweight timeline current, but skip the GPU pass offscreen.
        if (!visibility || (visibility.pageVisible && displayInView(overlay, visibility.frustum, visibility.camera))) {
          voxelPass?.render(renderer);
        }
      });
    },
    dispose() {
      originalVisibility.forEach((visible, object) => { object.visible = visible; });
      replacements.forEach(entry => {
        entry.overlay.removeFromParent();
        entry.voxelPass?.dispose();
        entry.replacementMaterial.dispose(); entry.replacementGeometry.dispose();
      });
    },
  };
}
