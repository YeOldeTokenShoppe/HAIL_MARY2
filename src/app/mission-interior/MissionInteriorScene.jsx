'use client';

import { findSeatChair, getChairSeatPose } from './chairMotion.mjs';

import { Component, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import SunsetDoor from './SunsetDoor';
import { Canvas, useFrame } from '@react-three/fiber';
import { Billboard, Html, useGLTF, useCursor } from '@react-three/drei';
import * as THREE from 'three';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import MissionScreenContent from './MissionScreenContent';
import Playtest3Chrome from '../tcg/Chrome';
import DJAnimation from './DJAnimation';
import DJBackdrops from './DJBackdrops';
import useDJMusicPlaying from './useDJMusicPlaying';
import GallerySpotlights, { GalleryLightingPanel, useGalleryLighting } from './GallerySpotlights';
import GroupedCandleLights from './GroupedCandleLights';
import { candleFlicker } from './candleLightGroups.mjs';
import ServerActivity from './ServerActivity';
import StationActivity from './StationActivity';
import RocketScreen from './RocketScreen';
import RoomNavigation from './RoomNavigation';
import MoonLamps from './MoonLamps';
import DoorExitTransition from './DoorExitTransition';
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

export function FlickeringFlame({ position, index }) {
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
      <Billboard follow lockX lockZ position={[0, 0.055, 0]}>
        <mesh>
          <planeGeometry args={[0.12, 0.16]} />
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
                // Keep the wick anchored while the upper flame breathes and bends.
                float height = 0.67 + 0.025 * sin(time * 3.7) + 0.015 * sin(time * 8.3);
                float y = (vUv.y - 0.15) / height;
                float h = clamp(y, 0.0, 1.0);
                float bend = (sin(time * 2.3) * 0.055 + sin(time * 5.1 + h * 3.0) * 0.025) * h * h;
                float x = vUv.x - 0.5 - bend;
                // Round at the base, broad in the lower third, fine at the tip.
                float width = 0.17 * pow(max(sin(h * 3.141593), 0.0), 0.65)
                  * (1.0 - h * 0.65);
                float edge = max(fwidth(x), 0.005);
                float body = 1.0 - smoothstep(max(width - edge, 0.0), width + edge, abs(x));
                body *= smoothstep(0.0, 0.05, y) * (1.0 - smoothstep(0.96, 1.0, y));
                float core = (1.0 - smoothstep(0.015, max(width * 0.75, 0.016), abs(x)))
                  * (1.0 - smoothstep(0.28, 0.72, h));
                vec3 flame = mix(vec3(1.0, 0.22, 0.025), vec3(1.0, 0.68, 0.18),
                  1.0 - smoothstep(width * 0.35, width + 0.001, abs(x)));
                flame = mix(flame, vec3(1.0, 0.94, 0.68), core);
                float blueBase = (1.0 - smoothstep(0.05, 0.18, h)) * 0.65;
                flame = mix(flame, vec3(0.25, 0.38, 1.0), blueBase);
                vec2 haloUv = vec2((vUv.x - 0.5) * 4.5, (vUv.y - 0.40) * 3.0);
                float halo = exp(-dot(haloUv, haloUv) * 4.0) * 0.12;
                // Fade the halo before the sprite edges to avoid a visible rectangle.
                halo *= smoothstep(0.0, 0.12, vUv.y) * (1.0 - smoothstep(0.85, 1.0, vUv.y));
                float brightness = 0.94 + (strength - 0.85) * 0.35;
                vec3 radiance = flame * body * 1.65 + vec3(1.0, 0.30, 0.045) * halo;
                gl_FragColor = vec4(radiance * brightness, 1.0);
              }
            `}
          />
        </mesh>
      </Billboard>
    </group>
  );
}

export function isExitDoor(object) {
  for (let node = object; node; node = node.parent) {
    if (/^(?:OuterDoor|InnerDoor)(?:_\d+)?$/i.test(node.name)) return true;
  }
  return false;
}


function Interior({ musicPlaying, cubeFocused, onFocusCube, lighting, level, onLevelChange, exiting, onExit, exitVeil, onExitComplete }) {
  const router = useRouter();
  const djReaction = useRef(null);
  const [selectedChair, setSelectedChair] = useState(null);
  const onProjectileStep = useCallback((position, velocity, radius) =>
    djReaction.current?.observeProjectile(position, velocity, radius) || false, []);
  const standUp = useCallback(() => onLevelChange('main'), [onLevelChange]);
  const [exitHovered, setExitHovered] = useState(false);
  useCursor(exitHovered && !cubeFocused);
  useEffect(() => { router.prefetch('/fountain?from=mission-interior'); }, [router]);
  const { scene: source, animations } = useGLTF('/models/mission_interior4.glb?v=62e423504c61', '/draco/');
  const { scene, flames, cubePosition, projectorPosition, target, home, arrivalStart, seatHome, seatTarget, exitTarget, cameraBounds, djHome, djTarget, djBounds } = useMemo(() => {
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
    // Exports without the QR anchor should still load the rest of the room.
    const bounds = projector ? new THREE.Box3().setFromObject(projector) : new THREE.Box3();
    const center = bounds.isEmpty()
      ? (projector?.getWorldPosition(new THREE.Vector3()) ?? new THREE.Vector3())
      : bounds.getCenter(new THREE.Vector3());
    const top = bounds.isEmpty() ? center.y : bounds.max.y;
    // Stay within the ground-floor footprint, clear of the thick perimeter
    // walls, and below the mezzanine. Recompute if the loaded model changes.
    if (floorBounds.isEmpty()) floorBounds.setFromObject(scene);
    const floorY = floorBounds.max.y;
    const roomCenter = floorBounds.getCenter(new THREE.Vector3());
    const cameraBounds = new THREE.Box3(
      new THREE.Vector3(floorBounds.min.x + 0.85, floorY + 0.5, floorBounds.min.z + 0.85),
      new THREE.Vector3(floorBounds.max.x - 0.85, floorY + 3.2, floorBounds.max.z - 0.85),
    );
    const chair = scene.getObjectByName('Chair') || scene.getObjectByName('Chair1');
    const chairCenter = chair
      ? new THREE.Box3().setFromObject(chair).getCenter(new THREE.Vector3())
      : floorBounds.getCenter(new THREE.Vector3());
    // The chair's local +Z points out from its backrest. Keep eyes slightly
    // forward of the backrest and below standing height.
    const seatPosition = chair
      ? chair.localToWorld(new THREE.Vector3(0, 1.05, 0.08))
      : new THREE.Vector3(chairCenter.x, floorY + 1.05, chairCenter.z);
    const seatForward = new THREE.Vector3(0, 0, 1);
    if (chair) seatForward.transformDirection(chair.matrixWorld);
    seatForward.y = 0;
    seatForward.normalize();
    const seatLook = seatPosition.clone().addScaledVector(seatForward, 3);
    const boothBox = booth ? new THREE.Box3().setFromObject(booth) : new THREE.Box3();
    const boothCenter = boothBox.isEmpty() ? chairCenter.clone() : boothBox.getCenter(new THREE.Vector3());
    // Ignore stray exported floor tiles outside the room footprint. They must
    // not raise the DJ view or expand upstairs navigation beyond the building.
    const roomUpperTiles = upperTiles.filter(box =>
      box.max.x >= floorBounds.min.x && box.min.x <= floorBounds.max.x &&
      box.max.z >= floorBounds.min.z && box.min.z <= floorBounds.max.z);
    const upperY = roomUpperTiles.length ? Math.max(...roomUpperTiles.map(box => box.max.y)) : floorY + 4;
    const upperBounds = roomUpperTiles.reduce((box, tile) => box.union(tile), new THREE.Box3());
    if (upperBounds.isEmpty()) upperBounds.copy(floorBounds);
    const djBounds = new THREE.Box3(
      new THREE.Vector3(upperBounds.min.x + 0.2, upperY + 0.5, upperBounds.min.z + 0.2),
      new THREE.Vector3(upperBounds.max.x - 0.2, upperY + 2.4, upperBounds.max.z - 0.2),
    );
    const innerDoor = scene.getObjectByName('InnerDoor');
    let arrivalStart = null;
    let exitTarget = null;
    if (innerDoor) {
      const doorBox = new THREE.Box3().setFromObject(innerDoor);
      const doorCenter = doorBox.isEmpty() ? innerDoor.getWorldPosition(new THREE.Vector3()) : doorBox.getCenter(new THREE.Vector3());
      const inward = new THREE.Vector3(chairCenter.x - doorCenter.x, 0, chairCenter.z + 2.2 - doorCenter.z).normalize();
      exitTarget = [doorCenter.x, floorY + 1.7, doorCenter.z];
      doorCenter.addScaledVector(inward, 0.65);
      doorCenter.y = floorY + 1.7;
      arrivalStart = doorCenter.toArray();
    }
    return {
      scene, flames, cameraBounds, djBounds, arrivalStart, exitTarget,
      seatHome: seatPosition.toArray(), seatTarget: seatLook.toArray(),
      djHome: [boothCenter.x, upperY + 1.65, boothBox.isEmpty() ? boothCenter.z + 1.4 : boothBox.max.z + 1.4],
      djTarget: [boothCenter.x, upperY + 1.5, boothCenter.z - 0.35],
      // Start centered at the rear, looking into the room toward the DJ end.
      home: [roomCenter.x, floorY + 1.7, cameraBounds.max.z - 0.25],
      projectorPosition: projector ? [center.x, top + 0.012, center.z] : null,
      cubePosition: projector ? [center.x, top + QR_CUBE_SIZE / 2 + 0.55, center.z] : null,
      target: [roomCenter.x, floorY + 1.7, roomCenter.z],
    };
  }, [source]);
  const activeChair = selectedChair || scene.getObjectByName('Chair') || scene.getObjectByName('Chair1');
  const selectedSeat = useMemo(() => {
    if (!activeChair) return null;
    const pose = getChairSeatPose(activeChair);
    return { home: pose.position.toArray(), target: pose.target.toArray() };
  }, [activeChair]);

  return (
    <>
      <primitive object={scene} dispose={null}
        onPointerOver={(event) => { if (isExitDoor(event.object) || findSeatChair(event.object)) setExitHovered(true); }}
        onPointerOut={(event) => { if (isExitDoor(event.object) || findSeatChair(event.object)) setExitHovered(false); }}
        onClick={(event) => {
        if (exiting) { event.stopPropagation(); return; }
        if (!cubeFocused && isExitDoor(event.object)) {
          event.stopPropagation();
          let door = event.object;
          while (door && !/^InnerDoor(?:_\d+)?$/i.test(door.name)) door = door.parent;
          if (door && arrivalStart && exitTarget) onExit();
          else router.push('/fountain?from=mission-interior');
          return;
        }
        if (!cubeFocused && findSeatChair(event.object)) {
          event.stopPropagation();
          const clickedChair = findSeatChair(event.object);
          setSelectedChair(clickedChair);
          onLevelChange(level === 'chair' && clickedChair === selectedChair ? 'main' : 'chair');
          return;
        }
        let object = event.object;
        while (object && object !== scene) {
          if (/^DJ_(?:Booth|Turntable|Deck)(?:_|$)/i.test(object.name)) {
            event.stopPropagation(); onLevelChange(level === 'dj' ? 'main' : 'dj'); return;
          }
          object = object.parent;
        }
      }} />
      <MoonLamps model={scene} roomBounds={cameraBounds} onProjectileStep={onProjectileStep} enabled={!cubeFocused && !exiting} />
      <SunsetDoor model={scene} />
      <MissionScreenContent model={scene} />
      <RocketScreen model={scene} />
      <DJBackdrops model={scene} musicPlaying={musicPlaying} backdrop={lighting.backdrop} onBackdropStatus={lighting.setBackdropStatus} />
      <DJAnimation model={scene} animations={animations} musicPlaying={musicPlaying} reactionRef={djReaction} />
      <ServerActivity model={scene} />
      <StationActivity model={scene} />
      <GallerySpotlights model={scene} lighting={lighting} editorVisible={!cubeFocused} />
      <GroupedCandleLights flames={flames} />
      {flames.map((flame, index) => <FlickeringFlame key={flame.key} position={flame.position} index={index} />)}
      {projectorPosition && cubePosition && <>
      <HolographicProjector position={projectorPosition}
        height={cubePosition[1] - QR_CUBE_SIZE / 2 - projectorPosition[1]}
        radius={QR_CUBE_SIZE * 0.6} active={!cubeFocused} />
      <QRProjectionCube position={cubePosition} focused={cubeFocused} onFocus={onFocusCube} />
      <pointLight position={cubePosition} color="#78eaff" intensity={2} distance={5} />
      </>}
      {exiting && arrivalStart && exitTarget && (
        <DoorExitTransition destination={arrivalStart} target={exitTarget} veil={exitVeil} onComplete={onExitComplete} />
      )}
      <RoomNavigation chair={activeChair} viewMode={level} onStandUp={standUp} seated={level === 'chair'} enabled={!cubeFocused && !exiting} home={level === 'dj' ? djHome : level === 'chair' ? (selectedSeat?.home || seatHome) : home}
        target={level === 'dj' ? djTarget : level === 'chair' ? (selectedSeat?.target || seatTarget) : target} bounds={level === 'dj' ? djBounds : cameraBounds} />
    </>
  );
}

export default function MissionInteriorScene() {
  const musicPlaying = useDJMusicPlaying();
  const lighting = useGalleryLighting();
  const router = useRouter();
  const [exiting, setExiting] = useState(false);
  const exitVeil = useRef();
  const startExit = useCallback(() => setExiting(true), []);
  const finishExit = useCallback(() => router.push('/fountain?from=mission-interior'), [router]);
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
            <Interior musicPlaying={musicPlaying} exiting={exiting} onExit={startExit} exitVeil={exitVeil} onExitComplete={finishExit} level={level} onLevelChange={setLevel} lighting={lighting} cubeFocused={cubeFocused} onFocusCube={() => setCubeFocused(true)} />
          </Suspense>
        </Canvas>
      </SceneErrorBoundary>
      {exiting && <div ref={exitVeil} role="status" aria-label="Returning to the fountain"
        style={{ position: 'absolute', inset: 0, zIndex: 1000, background: '#08051b', opacity: 0, cursor: 'progress' }} />}
      <Playtest3Chrome overlay fountainHref="/fountain?from=mission-interior" hidden={cubeFocused || exiting} />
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
        <button onClick={() => setLevel('main')} style={{ position: 'absolute', ...(level === 'chair' ? { bottom: 84, left: '50%', transform: 'translateX(-50%)' } : { top: 58, left: 24 }), zIndex: 30, padding: '12px 16px', color: '#fff', background: '#173b4fee', border: '1px solid #8ddce8', borderRadius: 6, cursor: 'pointer' }}>
          {level === 'chair' ? '↑ Stand up' : '↓ Return to ground floor'}
        </button>
      )}
      <Link href="/hailmary" style={{ position: 'absolute', top: 20, left: 24, color: '#d1f7ff', fontSize: 14 }}>← Back</Link>
      <p style={{ position: 'absolute', bottom: 20, left: 24, right: 24, textAlign: 'center', color: '#d1f7ff', fontSize: 12, pointerEvents: 'none', textShadow: '0 1px 6px #000' }}>
        {cubeFocused ? 'Scan to visit rl80.com · Click anywhere or press Escape to return' : level === 'chair' ? 'Drag left/right or use Q/E to swivel · Drag up/down to look · Click a moon to throw a ball · Click another chair to switch · Escape to stand up' : 'Drag to look anywhere · Scroll/pinch or WASD/arrow keys to move · ' + (level === 'dj' ? 'Click the booth again to return to the ground floor' : 'Click moons to throw balls · Click any chair to sit · Click the QR cube to scan · Click the DJ booth to go upstairs')}
      </p>
    </main>
  );
}
