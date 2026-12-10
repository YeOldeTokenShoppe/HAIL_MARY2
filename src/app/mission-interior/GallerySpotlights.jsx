'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { SpotLight } from '@react-three/drei';
import * as THREE from 'three';

const BACKDROP_STORAGE_KEY = 'mission-dj-backdrop-v1';
const STORAGE_KEY = 'mission-gallery-spotlights-v1';
const DJ_COLOR_CYCLE_SECONDS = 24;
const DJ_PRESET = {
  _presetVersion: 3, enabled: true, color: '#6108ba',
  intensity: 77, beam: 43, penumbra: 0, distance: 3.4,
  x: -0.1, y: -0.25, z: 1.35,
  aimX: -0.25, aimY: 0.8, aimZ: 0.5,
};
const FIELDS = [
  ['intensity', 'Brightness', 0, 100, 1, 28],
  ['beam', 'Beam width (°)', 10, 100, 1, 42],
  ['penumbra', 'Edge softness', 0, 1, 0.05, 0.65],
  ['distance', 'Range', 1, 15, 0.1, 8],
  ['x', 'Light X offset', -3, 3, 0.05, 0],
  ['y', 'Light height offset', -2, 3, 0.05, 0],
  ['z', 'Light Z offset', -3, 3, 0.05, 0],
  ['aimX', 'Aim X offset', -2, 2, 0.05, 0],
  ['aimY', 'Aim height offset', -2, 2, 0.05, 0],
  ['aimZ', 'Aim Z offset', -2, 2, 0.05, 0],
];
function normalize(input = {}, id) {
  input = input || {};
  // Adopt the approved DJ preset even if this browser has older trial values.
  // Subsequent helper edits carry the revision and remain editable/persistent.
  if (id === 'DJ_Turntable') {
    input = input._presetVersion === DJ_PRESET._presetVersion
      ? { ...DJ_PRESET, ...input }
      : { ...DJ_PRESET, color: /^#[0-9a-f]{6}$/i.test(input.color) ? input.color : DJ_PRESET.color };
  }
  const settings = { enabled: input.enabled !== false, color: /^#[0-9a-f]{6}$/i.test(input.color) ? input.color : '#ffe6c4' };
  FIELDS.forEach(([key, , min, max, , fallback]) => {
    settings[key] = Number.isFinite(input[key]) ? THREE.MathUtils.clamp(input[key], min, max) : fallback;
  });
  if (id === 'DJ_Turntable') settings._presetVersion = DJ_PRESET._presetVersion;
  return settings;
}
function readSaved() {
  try { const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); return data && typeof data === 'object' ? data : {}; }
  catch { return {}; }
}

function DisplaySpotlight({ display, settings, showHelper }) {
  const isDJ = display.id === 'DJ_Turntable';
  const Light = isDJ ? SpotLight : 'spotLight';
  const angle = THREE.MathUtils.degToRad(settings.beam / 2);
  const light = useRef();
  const helper = useRef();
  const colorPhase = useRef(0);
  const baseColor = useMemo(() => new THREE.Color(settings.color).getHSL({}), [settings.color]);
  const target = useMemo(() => new THREE.Object3D(), []);
  const { scene } = useThree();
  useLayoutEffect(() => {
    // The room and exhibits are static. Camera movement and emissive flicker
    // do not alter their shadow maps. Rebuild after aiming/resizing a light,
    // re-enabling it, or replacing the display/model.
    if (light.current) light.current.shadow.needsUpdate = true;
  }, [display, settings.enabled, settings.beam, settings.distance,
    settings.x, settings.y, settings.z, settings.aimX, settings.aimY, settings.aimZ]);
  useEffect(() => {
    if (!showHelper || !light.current) return;
    const guide = new THREE.SpotLightHelper(light.current, '#6ee7ff');
    guide.traverse((object) => { object.raycast = () => null; });
    helper.current = guide;
    scene.add(guide);
    return () => { helper.current = null; scene.remove(guide); guide.dispose(); };
  }, [scene, showHelper]);
  useFrame((_, delta) => {
    if (isDJ && light.current && settings.enabled) {
      // Animate the existing light directly, without React renders or new shadow maps.
      // Start from the editor's selected color and wrap smoothly through the spectrum.
      colorPhase.current = (colorPhase.current + delta / DJ_COLOR_CYCLE_SECONDS) % 1;
      light.current.color.setHSL(
        (baseColor.h + colorPhase.current) % 1, baseColor.s, baseColor.l,
      );
      // Drei's beam has its own shader color; keep it in step with the real light.
      light.current.children.forEach((child) => {
        child.material?.uniforms?.lightColor?.value.copy(light.current.color);
      });
    }
    if (helper.current) {
      light.current.updateMatrixWorld();
      target.updateMatrixWorld();
      helper.current.update();
    }
  });
  return (
    <>
      <primitive object={target} position={[
        display.aim[0] + settings.aimX, display.aim[1] + settings.aimY, display.aim[2] + settings.aimZ,
      ]} />
      <Light ref={light}
        {...(isDJ ? {
          volumetric: true,
          opacity: settings.enabled ? 0.425 * settings.intensity / 100 : 0,
          radiusTop: 0.025,
          radiusBottom: Math.tan(angle) * settings.distance,
          attenuation: settings.distance * 1.5,
          anglePower: 1.2,
        } : {})} name={`GallerySpot-${display.id}`} target={target}
        position={[display.position[0] + settings.x, display.position[1] + settings.y, display.position[2] + settings.z]}
        color={settings.color} intensity={settings.enabled ? settings.intensity : 0}
        angle={angle} penumbra={settings.penumbra}
        distance={settings.distance} decay={2} castShadow shadow-autoUpdate={false} shadow-mapSize={[512, 512]}
        shadow-bias={-0.0001} shadow-normalBias={0.025} shadow-camera-near={0.1} />
    </>
  );
}

export default function GallerySpotlights({ model, lighting, editorVisible = true }) {
  const { saved, open, selected, showHelper, setDisplays } = lighting;
  const displays = useMemo(() => {
    model.updateMatrixWorld(true);
    const floor = new THREE.Box3();
    model.traverse((object) => {
      if (object.isMesh && object.name.includes('Castle_Floor_Wood')) floor.expandByObject(object);
    });
    const roomCenter = floor.isEmpty() ? new THREE.Vector3(-1, 0, -1.5) : floor.getCenter(new THREE.Vector3());
    const floorY = floor.isEmpty() ? -0.41 : floor.max.y;
    const found = [];
    model.traverse((object) => {
      if (!/statue|patronsaint/i.test(object.name) || /plinth/i.test(object.name)) return;
      // A named parent owns its child meshes: avoid duplicate lights for a set.
      for (let parent = object.parent; parent && parent !== model; parent = parent.parent) {
        if (/statue|patronsaint/i.test(parent.name) && !/plinth/i.test(parent.name)) return;
      }
      const box = new THREE.Box3().setFromObject(object);
      if (box.isEmpty()) return;
      const center = box.getCenter(new THREE.Vector3());
      const inward = roomCenter.clone().sub(center).setY(0).normalize().multiplyScalar(0.85);
      found.push({
        id: object.name,
        label: object.name.replace(/_/g, ' '),
        aim: [center.x, box.min.y + (box.max.y - box.min.y) * 0.58, center.z],
        position: [center.x + inward.x, Math.max(floorY + 2.9, box.max.y + 0.6), center.z + inward.z],
      });
    });
    // Treat the two turntables as one DJ display; exclude their named parts.
    const turntables = new THREE.Box3();
    model.traverse((object) => {
      if (/^DJ_Turntable(?:_\d+)?$/i.test(object.name)) turntables.expandByObject(object);
    });
    if (!turntables.isEmpty()) {
      const center = turntables.getCenter(new THREE.Vector3());
      const inward = roomCenter.clone().sub(center).setY(0).normalize().multiplyScalar(0.5);
      const size = turntables.getSize(new THREE.Vector3());
      // Raise the source enough for the default 42° cone to cover both decks.
      const height = Math.max(1.8, Math.hypot(size.x, size.z) * 0.55 / Math.tan(THREE.MathUtils.degToRad(21)));
      found.push({
        id: 'DJ_Turntable',
        label: 'DJ Turntables',
        aim: [center.x, turntables.max.y - 0.08, center.z],
        position: [center.x + inward.x, turntables.max.y + height, center.z + inward.z],
      });
    }
    return found;
  }, [model]);
  useEffect(() => { setDisplays(displays); }, [displays, setDisplays]);
  const current = displays.find((display) => display.id === selected) || displays[0];
  return <>{displays.map((display) => <DisplaySpotlight key={display.id} display={display}
    settings={normalize(saved[display.id], display.id)}
    showHelper={editorVisible && open && showHelper && display.id === current?.id} />)}</>;
}

export function useGalleryLighting() {
  const [saved, setSaved] = useState(readSaved);
  const [backdrop, setBackdrop] = useState(() => {
    try { return localStorage.getItem(BACKDROP_STORAGE_KEY) === 'tunnel' ? 'tunnel' : 'glass'; }
    catch { return 'glass'; }
  });
  const [backdropStatus, setBackdropStatus] = useState('');
  useEffect(() => {
    try { localStorage.setItem(BACKDROP_STORAGE_KEY, backdrop); } catch { /* Session-only preference. */ }
  }, [backdrop]);
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState('');
  const [showHelper, setShowHelper] = useState(false);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [displays, setDisplays] = useState([]);
  useEffect(() => {
    const timer = setTimeout(() => {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saved)); setStorageAvailable(true); }
      catch { setStorageAvailable(false); }
    }, 250);
    return () => clearTimeout(timer);
  }, [saved]);
  return { backdrop, setBackdrop, backdropStatus, setBackdropStatus, saved, setSaved, open, setOpen, selected, setSelected, showHelper, setShowHelper, storageAvailable, displays, setDisplays };
}

export function GalleryLightingPanel({ lighting, editorVisible = true }) {
  const { backdrop, setBackdrop, backdropStatus, saved, setSaved, open, setOpen, selected, setSelected, showHelper, setShowHelper, storageAvailable, displays } = lighting;
  const current = displays.find((display) => display.id === selected) || displays[0];
  const settings = normalize(current ? saved[current.id] : {}, current?.id);
  const update = (key, value) => setSaved((previous) => ({
    ...previous, [current.id]: { ...normalize(previous[current.id], current.id), [key]: value },
  }));
  const buttonStyle = { padding: '8px 12px', border: '1px solid #516575', borderRadius: 6, color: '#edf4f7', background: '#17212b', cursor: 'pointer' };
  const panel = editorVisible && (
    <aside aria-label="Gallery lighting controls" style={{ position: 'fixed', right: 18, top: 18, zIndex: 50, width: open ? 'min(310px, calc(100vw - 36px))' : 'auto', fontFamily: 'system-ui, sans-serif', fontSize: 12, color: '#edf4f7' }}>
      <button style={buttonStyle} aria-expanded={open} onClick={() => setOpen(!open)}>Gallery lights {open ? '−' : '+'}</button>
      {open && current && (
        <div style={{ marginTop: 8, padding: 14, background: '#101820f5', border: '1px solid #516575', borderRadius: 8, maxHeight: '75vh', overflowY: 'auto' }}>
          <label style={{ display: 'block', marginBottom: 12 }}>DJ backdrop
            <select aria-label="DJ backdrop" value={backdrop} onChange={(event) => setBackdrop(event.target.value)} style={{ display: 'block', width: '100%', marginTop: 5, color: '#fff', background: '#243240', padding: 6 }}>
              <option value="glass">Stained Glass</option>
              <option value="tunnel">Tunnel</option>
            </select>
          </label>
          {backdropStatus && <p role="status">{backdropStatus}</p>}
          <label style={{ display: 'block', marginBottom: 12 }}>Spotlight target
            <select aria-label="Spotlight target" value={current.id} onChange={(event) => setSelected(event.target.value)} style={{ display: 'block', width: '100%', marginTop: 5, color: '#fff', background: '#243240', padding: 6 }}>
              {displays.map((display) => <option key={display.id} value={display.id}>{display.label}</option>)}
            </select>
          </label>
          <label style={{ display: 'block', marginBottom: 8 }}><input type="checkbox" checked={settings.enabled} onChange={(event) => update('enabled', event.target.checked)} /> Light enabled</label>
          <label style={{ display: 'block', marginBottom: 12 }}><input type="checkbox" checked={showHelper} onChange={(event) => setShowHelper(event.target.checked)} /> Show selected beam guide</label>
          <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>Light color <input aria-label="Light color" type="color" value={settings.color} onChange={(event) => update('color', event.target.value)} /></label>
          {FIELDS.map(([key, label, min, max, step]) => (
            <label key={key} style={{ display: 'block', marginBottom: 10 }}>
              <span style={{ display: 'flex', justifyContent: 'space-between' }}>{label}<output>{Number(settings[key].toFixed(2))}</output></span>
              <input aria-label={label} type="range" min={min} max={max} step={step} value={settings[key]} onChange={(event) => update(key, Number(event.target.value))} style={{ width: '100%', accentColor: '#b9d8e6' }} />
            </label>
          ))}
          <button style={buttonStyle} onClick={() => setSaved((previous) => { const next = { ...previous }; delete next[current.id]; return next; })}>Reset this light</button>
          <p style={{ color: '#afc1ce', marginBottom: 0 }}>{storageAvailable ? 'Settings are saved in this browser.' : 'Browser storage is unavailable; settings last for this visit.'}</p>
        </div>
      )}
    </aside>
  );
  return panel;
}
