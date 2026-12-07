'use client';

import { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import SunsetDoor from './SunsetDoor';
import { Canvas, useFrame } from '@react-three/fiber';
import { Billboard, Html, useGLTF, useCursor } from '@react-three/drei';
import * as THREE from 'three';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import MissionScreenContent from './MissionScreenContent';
import Playtest3Chrome from '../playtest3/Chrome';
import DJAnimation from './DJAnimation';
import GallerySpotlights, { GalleryLightingPanel, useGalleryLighting } from './GallerySpotlights';
import GroupedCandleLights from './GroupedCandleLights';
import { candleFlicker } from './candleLightGroups.mjs';
import ServerActivity from './ServerActivity';
import RoomNavigation from './RoomNavigation';
import HolographicProjector from './HolographicProjector';
import QRProjectionCube, { QR_CUBE_SIZE } from './QRProjectionCube';


class SceneErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (this.state.failed) return (
      <div role="alert" style={{ position: 'absolute', inset: 0, display: 'grid', placeContent: 'center', color: '#fff' }}>
        <p>The mission scene could not load.</p>
        <button onClick={() => window.location.reload()}>Try again</button>
      </div>
    );
    return this.props.children;
  }
}

function FlickeringFlame({ position, index }) {
  const material = useRef();
  const uniforms = useMemo(() => ({ time: { value: 0 }, strength: { value: 1 } }), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime + index * 2.399;
    const flicker = candleFlicker(clock.elapsedTime, index);
    if (material.current) {
      material.current.uniforms.time.value = t;
      material.current.uniforms.strength.value = flicker;
    }
  });
  return (
    <group position={position} name={`MissionFlame-${index}`}>
      <Billboard follow lockX lockZ position={[0, 0.05, 0]}>
        <mesh>
          <planeGeometry args={[0.085, 0.10]} />
          <shaderMaterial ref={material} uniforms={uniforms} transparent depthWrite={false}
            toneMapped={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide}
            vertexShader={`
              varying vec2 vUv;
              void main() {
                vUv = uv;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
              }
            `}
            fragmentShader={`
              varying vec2 vUv;
              uniform float time;
              uniform float strength;
              void main() {
                float y = vUv.y;
                float sway = sin(time * 7.0 + y * 9.0) * 0.09 * y * y;
                float x = abs(vUv.x - 0.5 - sway);
                float width = max(0.008, 0.36 * pow(1.0 - y, 0.8) * strength);
                float alpha = (1.0 - smoothstep(width * 0.25, width, x))
                  * smoothstep(0.0, 0.08, y) * (1.0 - smoothstep(0.72, 1.0, y));
                vec3 color = mix(vec3(1.0, 0.18, 0.015), vec3(1.0, 0.85, 0.35),
                  (1.0 - smoothstep(0.0, width, x)) * (1.0 - y));
                gl_FragColor = vec4(color * 1.8, alpha * strength);
              }
            `}
          />
        </mesh>
      </Billboard>
    </group>
  );
}

function isExitDoor(object) {
  for (let node = object; node; node = node.parent) {
    if (/^OuterDoor(?:_\d+)?$/i.test(node.name)) return true;
  }
  return false;
}

function isChair(object) {
  for (let node = object; node; node = node.parent) {
    if (/^Chair(?:_\d+)?$/i.test(node.name)) return true;
  }
  return false;
}

function Interior({ cubeFocused, onFocusCube, lighting, level, onLevelChange }) {
  const router = useRouter();
  const [exitHovered, setExitHovered] = useState(false);
  useCursor(exitHovered && !cubeFocused);
  useEffect(() => { router.prefetch('/fountain'); }, [router]);
  const { scene: source, animations } = useGLTF('/models/mission_interior.glb', '/draco/');
  const { scene, flames, cubePosition, projectorPosition, target, home, arrivalStart, seatHome, seatTarget, cameraBounds, djHome, djTarget, djBounds } = useMemo(() => {
    const scene = cloneSkeleton(source);
    scene.updateMatrixWorld(true);
    const flames = [];
    const floorBounds = new THREE.Box3();
    const upperTiles = [];
    let booth;
    let projector = scene.getObjectByName('Projector');
    scene.traverse((object) => {
      if (object.isMesh) { object.castShadow = true; object.receiveShadow = true; }
      if (object.isMesh && object.name.includes('Castle_Floor_Wood')) {
        floorBounds.expandByObject(object);
      }
      if (/^DJ_Booth(?:_\d+)?$/i.test(object.name)) booth = object;
      if (object.isMesh && object.name.includes('Floor_Combined')) upperTiles.push(new THREE.Box3().setFromObject(object));
      if (!projector && /projector/i.test(object.name)) projector = object;
      // Blender empties import as Object3D/Group, including ones with children.
      if (object.name.startsWith('Flame') && (object.type === 'Object3D' || object.isGroup)) {
        let fixture = object.parent;
        while (fixture && fixture !== scene && !/candlestick|chandelier/i.test(fixture.name)) fixture = fixture.parent;
        flames.push({ key: object.uuid, fixtureId: fixture && fixture !== scene ? fixture.uuid : object.uuid,
          position: object.getWorldPosition(new THREE.Vector3()).toArray() });
      }
    });
    if (!projector) throw new Error('The mission model is missing its Projector object.');
    const bounds = new THREE.Box3().setFromObject(projector);
    const center = bounds.isEmpty()
      ? projector.getWorldPosition(new THREE.Vector3())
      : bounds.getCenter(new THREE.Vector3());
    const top = bounds.isEmpty() ? center.y : bounds.max.y;
    // Stay within the ground-floor footprint, clear of the thick perimeter
    // walls, and below the mezzanine. Recompute if the loaded model changes.
    if (floorBounds.isEmpty()) floorBounds.setFromObject(scene);
    const floorY = floorBounds.max.y;
    const cameraBounds = new THREE.Box3(
      new THREE.Vector3(floorBounds.min.x + 0.85, floorY + 0.5, floorBounds.min.z + 0.85),
      new THREE.Vector3(floorBounds.max.x - 0.85, floorY + 3.2, floorBounds.max.z - 0.85),
    );
    const chair = scene.getObjectByName('Chair');
    const chairCenter = chair
      ? new THREE.Box3().setFromObject(chair).getCenter(new THREE.Vector3())
      : floorBounds.getCenter(new THREE.Vector3());
    // The chair's local +Z points out from its backrest. Keep eyes slightly
    // forward of the backrest and below standing height.
    const seatPosition = chair
      ? chair.localToWorld(new THREE.Vector3(0, 1.15, 0.08))
      : new THREE.Vector3(chairCenter.x, floorY + 1.15, chairCenter.z);
    const seatForward = new THREE.Vector3(0, 0, 1);
    if (chair) seatForward.transformDirection(chair.matrixWorld);
    seatForward.y = 0;
    seatForward.normalize();
    const seatLook = seatPosition.clone().addScaledVector(seatForward, 3);
    const boothBox = booth ? new THREE.Box3().setFromObject(booth) : new THREE.Box3();
    const boothCenter = boothBox.isEmpty() ? chairCenter.clone() : boothBox.getCenter(new THREE.Vector3());
    const upperY = upperTiles.length ? Math.max(...upperTiles.map(box => box.max.y)) : floorY + 4;
    const upperBounds = upperTiles.reduce((box, tile) => box.union(tile), new THREE.Box3());
    if (upperBounds.isEmpty()) upperBounds.copy(floorBounds);
    const djBounds = new THREE.Box3(
      new THREE.Vector3(upperBounds.min.x + 0.2, upperY + 0.5, upperBounds.min.z + 0.2),
      new THREE.Vector3(upperBounds.max.x - 0.2, upperY + 2.4, upperBounds.max.z - 0.2),
    );
    const innerDoor = scene.getObjectByName('InnerDoor');
    let arrivalStart = null;
    if (innerDoor) {
      const doorBox = new THREE.Box3().setFromObject(innerDoor);
      const doorCenter = doorBox.isEmpty() ? innerDoor.getWorldPosition(new THREE.Vector3()) : doorBox.getCenter(new THREE.Vector3());
      const inward = new THREE.Vector3(chairCenter.x - doorCenter.x, 0, chairCenter.z + 2.2 - doorCenter.z).normalize();
      doorCenter.addScaledVector(inward, 0.65);
      doorCenter.y = floorY + 1.7;
      arrivalStart = doorCenter.toArray();
    }
    return {
      scene, flames, cameraBounds, djBounds, arrivalStart,
      seatHome: seatPosition.toArray(), seatTarget: seatLook.toArray(),
      djHome: [boothCenter.x, upperY + 1.65, boothBox.isEmpty() ? boothCenter.z + 1.4 : boothBox.max.z + 1.4],
      djTarget: [boothCenter.x, upperY + 1.5, boothCenter.z - 0.35],
      home: [chairCenter.x, floorY + 1.7, chairCenter.z + 2.2],
      projectorPosition: [center.x, top + 0.012, center.z],
      cubePosition: [center.x, top + QR_CUBE_SIZE / 2 + 0.55, center.z],
      target: [chairCenter.x, floorY + 1.2, chairCenter.z],
    };
  }, [source]);

  return (
    <>
      <primitive object={scene} dispose={null}
        onPointerOver={(event) => { if (isExitDoor(event.object) || isChair(event.object)) setExitHovered(true); }}
        onPointerOut={(event) => { if (isExitDoor(event.object) || isChair(event.object)) setExitHovered(false); }}
        onClick={(event) => {
        if (!cubeFocused && isExitDoor(event.object)) {
          event.stopPropagation();
          router.push('/fountain');
          return;
        }
        if (!cubeFocused && isChair(event.object)) {
          event.stopPropagation(); onLevelChange('chair'); return;
        }
        let object = event.object;
        while (object && object !== scene) {
          if (/^DJ_(?:Booth|Turntable|Deck)(?:_|$)/i.test(object.name)) {
            event.stopPropagation(); onLevelChange(level === 'dj' ? 'main' : 'dj'); return;
          }
          object = object.parent;
        }
      }} />
      <SunsetDoor model={scene} />
      <MissionScreenContent model={scene} />
      <DJAnimation model={scene} animations={animations} />
      <ServerActivity model={scene} />
      <GallerySpotlights model={scene} lighting={lighting} editorVisible={!cubeFocused} />
      <GroupedCandleLights flames={flames} />
      {flames.map((flame, index) => <FlickeringFlame key={flame.key} position={flame.position} index={index} />)}
      <HolographicProjector position={projectorPosition}
        height={cubePosition[1] - QR_CUBE_SIZE / 2 - projectorPosition[1]}
        radius={QR_CUBE_SIZE * 0.6} active={!cubeFocused} />
      <QRProjectionCube position={cubePosition} focused={cubeFocused} onFocus={onFocusCube} />
      <pointLight position={cubePosition} color="#78eaff" intensity={2} distance={5} />
      <RoomNavigation arrivalStart={arrivalStart} seated={level === 'chair'} enabled={!cubeFocused} home={level === 'dj' ? djHome : level === 'chair' ? seatHome : home}
        target={level === 'dj' ? djTarget : level === 'chair' ? seatTarget : target} bounds={level === 'dj' ? djBounds : cameraBounds} />
    </>
  );
}

export default function MissionInteriorScene() {
  const lighting = useGalleryLighting();
  const [level, setLevel] = useState('main');
  const [cubeFocused, setCubeFocused] = useState(false);
  const closeButton = useRef();
  useEffect(() => {
    if (!cubeFocused) return;
    closeButton.current?.focus();
    const handleKey = (event) => {
      if (event.key === 'Escape') setCubeFocused(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [cubeFocused]);
  return (
    <main style={{ position: 'fixed', inset: 0, background: '#050914', overflow: 'hidden' }}>
      <SceneErrorBoundary>
        <Canvas shadows camera={{ position: [-0.8, 2.4, 1.5], fov: 55, near: 0.05, far: 1000 }}
          dpr={[1, 1.5]} gl={{ alpha: false, antialias: true }} style={{ position: 'absolute', inset: 0 }}>
          <color attach="background" args={['#05070b']} />
          <ambientLight intensity={0.15} color="#bccbff" />
          <hemisphereLight args={['#a7caff', '#4b3020', 0.2]} />
          <directionalLight position={[2, 8, 3]} intensity={0.8} color="#c9dcff" />
          <Suspense fallback={<Html center><span style={{ color: 'white', whiteSpace: 'nowrap' }}>Opening the mission…</span></Html>}>
            <Interior level={level} onLevelChange={setLevel} lighting={lighting} cubeFocused={cubeFocused} onFocusCube={() => setCubeFocused(true)} />
          </Suspense>
        </Canvas>
      </SceneErrorBoundary>
      <Playtest3Chrome overlay hidden={cubeFocused} />
      <GalleryLightingPanel lighting={lighting} editorVisible={!cubeFocused} />
      {cubeFocused && (
        <button aria-label="Close scan view by clicking anywhere" onClick={() => setCubeFocused(false)}
          tabIndex={-1}
          style={{ position: 'absolute', inset: 0, zIndex: 1, border: 0, padding: 0, background: 'transparent', cursor: 'pointer' }} />
      )}
      {cubeFocused && (
        <div style={{ position: 'absolute', top: 20, right: 24, zIndex: 2 }}>
          <button ref={closeButton} onClick={() => setCubeFocused(false)}
            style={{ padding: '10px 16px', borderRadius: 8, border: '1px solid #a8d8e6', background: '#07121eee', color: '#fff', cursor: 'pointer' }}>
            Close scan view ×
          </button>
        </div>
      )}
      {(level === 'dj' || level === 'chair') && !cubeFocused && (
        <button onClick={() => setLevel('main')} style={{ position: 'absolute', top: 58, left: 24, zIndex: 10, padding: '12px 16px', color: '#fff', background: '#173b4fee', border: '1px solid #8ddce8', borderRadius: 6, cursor: 'pointer' }}>
          {level === 'chair' ? '↑ Stand up' : '↓ Return to ground floor'}
        </button>
      )}
      <Link href="/hailmary" style={{ position: 'absolute', top: 20, left: 24, color: '#d1f7ff', fontSize: 14 }}>← Back</Link>
      <p style={{ position: 'absolute', bottom: 20, left: 24, right: 24, textAlign: 'center', color: '#d1f7ff', fontSize: 12, pointerEvents: 'none', textShadow: '0 1px 6px #000' }}>
        {cubeFocused ? 'Scan to visit rl80.com · Click anywhere or press Escape to return' : level === 'chair' ? 'Drag to look around · Stand up to explore the room' : 'Drag to look anywhere · Scroll/pinch or WASD/arrow keys to move · ' + (level === 'dj' ? 'Click the booth again to return to the ground floor' : 'Click the chair to sit · Click the QR cube to scan · Click the DJ booth to go upstairs')}
      </p>
    </main>
  );
}
