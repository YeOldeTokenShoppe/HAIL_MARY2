import * as THREE from 'three';
import { displayInView } from './djVisibility.mjs';
import { backdropGeometry } from './djBackdrops.mjs';

// One small canvas: up to 10 fps in view, with unchanged standby frames cached.
export function createDJLaptop(model, documentRef = globalThis.document) {
  const entries = [];
  const meshes = new Set();
  model.traverse(root => {
    if (/^DJ_Screen$/i.test(root.name)) root.traverse(mesh => {
      if (mesh.isMesh && mesh.geometry?.attributes.position) meshes.add(mesh);
    });
  });
  if (!meshes.size || !documentRef) return { isInView() { return false; }, update() {}, dispose() {} };
  const canvas = documentRef.createElement('canvas'); canvas.width = 768; canvas.height = 480;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { isInView() { return false; }, update() {}, dispose() {} };
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide, toneMapped: false });
  meshes.forEach(mesh => {
    const { geometry } = backdropGeometry(mesh);
    entries.push({ mesh, material: mesh.material, geometry: mesh.geometry, castShadow: mesh.castShadow, replacement: geometry });
    mesh.material = material; mesh.geometry = geometry; mesh.castShadow = false;
  });
  let elapsed = 1;
  let lastSignature = '', wasVisible = false;
  const text = (value, x, y, size = 16, color = '#9caec6') => {
    ctx.fillStyle = color; ctx.font = `${size}px monospace`; ctx.fillText(String(value).slice(0, 46), x, y);
  };
  return {
    isInView(frustum, camera) {
      return entries.some(({ mesh }) => displayInView(mesh, frustum, camera));
    },
    update(delta, { track, tracks = [], bpm, audio, playing, levels = {}, visible = true } = {}) {
      if (!visible) { wasVisible = false; elapsed = 1; return; }
      const returning = !wasVisible;
      wasVisible = true;
      elapsed += delta; if (elapsed < .1) return; elapsed = 0;
      const time = audio?.currentTime || 0;
      const progress = Number.isFinite(audio?.duration) && audio.duration > 0 ? Math.min(1, time / audio.duration) : 0;
      const key = t => t?.path || t?.name;
      const index = tracks.findIndex(t => key(t) === key(track));
      const rows = tracks.length ? tracks.slice(Math.max(0, index), Math.max(0, index) + 5) : (track ? [track] : []);
      const signature = JSON.stringify([Boolean(playing), track?.name, key(track), bpm, time, audio?.duration,
        rows.map(item => [key(item), item.name, item.bpm])]);
      if (!playing && !returning && signature === lastSignature) return;
      lastSignature = signature;
      ctx.fillStyle = '#080e1b'; ctx.fillRect(0, 0, 768, 480);
      text('MISSION / MIX CONSOLE', 24, 32, 20, '#e4f6ff');
      text(playing ? 'LIVE' : 'STANDBY', 620, 32, 18, playing ? '#5fffd6' : '#768499');
      text(track?.name || 'SELECT A TRACK', 24, 78, 24, '#ffffff');
      text(`${Math.round(Number(bpm) || 100)} BPM`, 600, 78, 18, '#5fffd6');
      // Stylized waveform, with playhead aligned to actual playback progress.
      for (let x = 0; x < 684; x += 4) {
        const h = 6 + 23 * Math.abs(Math.sin(x * .037) * Math.cos(x * .113));
        ctx.fillStyle = x / 684 < progress ? '#5fffd6' : '#30445f';
        ctx.fillRect(24 + x, 128 - h, 2, h * 2);
      }
      ctx.fillStyle = '#ffbb65'; ctx.fillRect(24 + 684 * progress, 95, 2, 66);
      text(`${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, '0')}`, 24, 183, 14);
      text('LIBRARY                              TEMPO', 24, 221, 14);
      rows.forEach((item, i) => {
        const y = 253 + i * 37;
        const active = key(item) === key(track);
        if (active) { ctx.fillStyle = '#153c40'; ctx.fillRect(18, y - 21, 590, 32); }
        text(`${active ? '>' : ' '} ${item.name || 'Untitled'}`, 26, y, 16, active ? '#8bffe0' : '#a8b8d0');
        text(item.bpm || '—', 540, y, 14);
      });
      text('LEVEL', 650, 220, 14);
      [levels.bass || 0, levels.mid || 0, levels.treble || 0].forEach((level, i) => {
        for (let j = 0; j < 15; j++) {
          ctx.fillStyle = playing && j < level * 18 ? (j > 11 ? '#ffbb65' : '#5fffd6') : '#1c293a';
          ctx.fillRect(650 + i * 25, 418 - j * 11, 17, 7);
        }
      });
      text('DECK A     /     AUTO MIX', 24, 461, 14, '#58758b');
      texture.needsUpdate = true;
    },
    dispose() {
      entries.forEach(entry => {
        if (entry.mesh.material === material) entry.mesh.material = entry.material;
        if (entry.mesh.geometry === entry.replacement) entry.mesh.geometry = entry.geometry;
        entry.mesh.castShadow = entry.castShadow; entry.replacement.dispose();
      });
      material.dispose(); texture.dispose();
    },
  };
}
