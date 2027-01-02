'use client';

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, useCursor, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import HolographicStatue3 from '@/components/HolographicStatue3';
import { createFlameMaterial, flameUniforms } from '@/components/MobileCandleOrbital';
import Chrome from '../tcg/Chrome';
import { FlickeringFlame, isExitDoor } from '../mission-interior/MissionInteriorScene';
import { isStatue } from '../mission-interior/statueDisplays.mjs';
import DJAnimation from '../mission-interior/DJAnimation';
import DJBackdrops from '../mission-interior/DJBackdrops';
import GroupedCandleLights from '../mission-interior/GroupedCandleLights';
import HolographicProjector from '../mission-interior/HolographicProjector';
import RoomNavigation from '../mission-interior/RoomNavigation';
import ServerActivity from '../mission-interior/ServerActivity';
import StationActivity from '../mission-interior/StationActivity';
import SunsetDoor from '../mission-interior/SunsetDoor';
import useDJMusicPlaying from '../mission-interior/useDJMusicPlaying';

const FOUNTAIN = '/fountain?from=mission-interior'; // lands at the mission door

// The look, in one place
const TUNING = {
  statueScale: 2.7,
  lift: 0.3,          // gap between the floor and Her feet
  facing: 0,           // extra turn, radians, if Her front isn't toward you
  turnSpeed: 1.2,      // how quickly She turns to face the visitor
  ambient: 0.035,
  sky: 0.04,
  cyan: 7,
  pink: 7,
  candles: 14,
  candleHeight: 0.34,
  candleRadius: 2.1,
};

function readRoom(source) {
  const scene = cloneSkeleton(source);
  scene.updateMatrixWorld(true);
  const floor = new THREE.Box3();
  const flames = [];
  scene.traverse((object) => {
    if (object.isMesh && object.name.includes('Castle_Floor_Wood')) floor.expandByObject(object);
    // The gallery statues live on /fountain; the seminar screen would sit behind Her head
    if (isStatue(object.name) || /plinth|Kitchen_Menu_Screen/i.test(object.name)) object.visible = false;
    if (object.name.startsWith('Flame') && (object.type === 'Object3D' || object.isGroup)) {
      let fixture = object.parent;
      while (fixture && fixture !== scene && !/candlestick|chandelier/i.test(fixture.name)) fixture = fixture.parent;
      flames.push({
        key: object.uuid,
        fixtureId: fixture && fixture !== scene ? fixture.uuid : object.uuid,
        position: object.getWorldPosition(new THREE.Vector3()).toArray(),
      });
    }
  });
  if (floor.isEmpty()) floor.setFromObject(scene);
  const center = floor.getCenter(new THREE.Vector3());
  const floorY = floor.max.y;
  const bounds = new THREE.Box3(
    new THREE.Vector3(floor.min.x + 0.85, floorY + 0.5, floor.min.z + 0.85),
    new THREE.Vector3(floor.max.x - 0.85, floorY + 3.2, floor.max.z - 0.85),
  );
  return {
    scene, flames, bounds, floorY,
    center: [center.x, floorY, center.z],
    home: [center.x, floorY + 1.7, bounds.max.z - 0.1],
    target: [center.x, floorY + 1.5, center.z],
  };
}

// Our Lady, turning to keep facing whoever is in the room
function OurLady({ center, onText }) {
  const { scene } = useThree();
  const [height, setHeight] = useState(0);
  const [hovered, setHovered] = useState(false);
  useCursor(hovered);
  const { scene: model } = useGLTF('/models/CyberpunkMaryHeartRed2.glb', '/draco/');
  const size = useMemo(() => new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3())
    .multiplyScalar(TUNING.statueScale), [model]);
  const position = useMemo(() => [center[0], center[1] + TUNING.lift + size.y / 2, center[2]], [center, size]);
  const statueProps = useMemo(() => ({ scale: Array(3).fill(TUNING.statueScale), rotation: [0, 0, 0] }), []);

  useFrame(({ camera }, delta) => {
    const turning = scene.getObjectByName('HologramAnchor')?.children[0];
    if (!turning) return;
    const wanted = Math.atan2(camera.position.x - center[0], camera.position.z - center[2]) + TUNING.facing;
    const gap = Math.atan2(Math.sin(wanted - turning.rotation.y), Math.cos(wanted - turning.rotation.y));
    turning.rotation.y += height ? gap * (1 - Math.exp(-delta * TUNING.turnSpeed)) : gap;
    if (!height) setHeight(size.y);
  });

  return (
    <>
      <HolographicStatue3 position={position} {...statueProps} rotate={false} />
      <HolographicProjector position={[center[0], center[1] + 0.02, center[2]]}
        height={TUNING.lift + size.y * 0.8} radius={Math.max(size.x, size.z) * 0.62} />
      <pointLight position={[center[0], center[1] + 2.4, center[2] + 0.9]} color="#35e6ff" intensity={TUNING.cyan} distance={6} decay={1.6} />
      <pointLight position={[center[0], center[1] + 1.2, center[2] - 1]} color="#ff2f9e" intensity={TUNING.pink} distance={6} decay={1.6} />
      <mesh position={position} visible={false}
        onPointerOver={(event) => { event.stopPropagation(); setHovered(true); }}
        onPointerOut={() => setHovered(false)}
        onClick={(event) => { event.stopPropagation(); onText(); }}>
        <cylinderGeometry args={[size.x * 0.35, size.x * 0.45, size.y, 12]} />
      </mesh>
    </>
  );
}

// The red and green candles, circling Her in two slow turns from floor to crown
function DriftingCandles({ center }) {
  const group = useRef();
  const { scene: model } = useGLTF('/models/tinyJapCanOnly.glb');
  const { candles, materials } = useMemo(() => {
    const materials = [];
    const box = new THREE.Box3().setFromObject(model);
    const scale = TUNING.candleHeight / box.getSize(new THREE.Vector3()).y;
    const middle = box.getCenter(new THREE.Vector3()).multiplyScalar(-scale);
    const candles = Array.from({ length: TUNING.candles }, (_, index) => {
      const object = model.clone(true);
      object.scale.multiplyScalar(scale);
      object.position.multiplyScalar(scale).add(middle);
      object.traverse((mesh) => {
        if (!mesh.isMesh) return;
        const name = mesh.name.toLowerCase();
        if (name.includes('flame')) mesh.material = createFlameMaterial(index * 2.4);
        else if (name === 'wax') {
          mesh.material = mesh.material.clone();
          mesh.material.color.set(index % 3 === 1 ? 0xcc2222 : 0x22cc22);
          // Enough of its own light to read as green or red from the shaded side
          mesh.material.emissive?.copy(mesh.material.color).multiplyScalar(0.22);
        } else return;
        materials.push(mesh.material);
      });
      const along = index / (TUNING.candles - 1);
      const angle = along * Math.PI * 4;
      return { object, along, position: [Math.cos(angle) * TUNING.candleRadius, 0.5 + along * 3.4, Math.sin(angle) * TUNING.candleRadius] };
    });
    return { candles, materials };
  }, [model]);
  useEffect(() => () => materials.forEach((material) => material.dispose()), [materials]);
  useFrame(({ clock }) => {
    flameUniforms.uTime.value = clock.elapsedTime;
    if (!group.current) return;
    group.current.rotation.y = clock.elapsedTime * 0.08;
    group.current.children.forEach((child, index) => {
      child.position.y = candles[index].position[1] + Math.sin(clock.elapsedTime * 0.6 + index * 1.7) * 0.07;
    });
  });
  return (
    <group ref={group} position={center}>
      {candles.map(({ object, position }, index) => (
        <group key={index} position={position}><primitive object={object} dispose={null} /></group>
      ))}
    </group>
  );
}

function Room({ musicPlaying }) {
  const router = useRouter();
  const reaction = useRef(null);
  const [doorHovered, setDoorHovered] = useState(false);
  useCursor(doorHovered);
  const { scene: source, animations } = useGLTF('/models/mission_interior4.glb?v=62e423504c61', '/draco/');
  const room = useMemo(() => readRoom(source), [source]);
  return (
    <>
      <primitive object={room.scene} dispose={null}
        onPointerOver={(event) => { if (isExitDoor(event.object)) setDoorHovered(true); }}
        onPointerOut={(event) => { if (isExitDoor(event.object)) setDoorHovered(false); }}
        onClick={(event) => { if (isExitDoor(event.object)) { event.stopPropagation(); router.push(FOUNTAIN); } }} />
      <SunsetDoor model={room.scene} />
      <DJBackdrops model={room.scene} musicPlaying={musicPlaying} backdrop="glass" onBackdropStatus={() => {}} />
      <DJAnimation model={room.scene} animations={animations} musicPlaying={musicPlaying} reactionRef={reaction} />
      <ServerActivity model={room.scene} />
      <StationActivity model={room.scene} />
      <GroupedCandleLights flames={room.flames} />
      {room.flames.map((flame, index) => <FlickeringFlame key={flame.key} position={flame.position} index={index} />)}
      <OurLady center={room.center} onText={() => router.push('/illumin80')} />
      <DriftingCandles center={room.center} />
      <RoomNavigation home={room.home} target={room.target} bounds={room.bounds} enabled />
    </>
  );
}

export default function HologramRoom() {
  const musicPlaying = useDJMusicPlaying();
  return (
    <main style={{ position: 'fixed', inset: 0, background: '#030508', overflow: 'hidden' }}>
      <Canvas camera={{ fov: 55, near: 0.05, far: 200 }} dpr={[1, 1.5]} gl={{ alpha: false, antialias: true }} style={{ position: 'absolute', inset: 0 }}>
        <color attach="background" args={['#030508']} />
        <ambientLight intensity={TUNING.ambient} color="#bccbff" />
        <hemisphereLight args={['#a7caff', '#4b3020', TUNING.sky]} />
        <Suspense fallback={<Html center><span style={{ color: 'white', whiteSpace: 'nowrap' }}>Opening the mission…</span></Html>}>
          <Room musicPlaying={musicPlaying} />
        </Suspense>
      </Canvas>
      <Chrome overlay fountainHref={FOUNTAIN} />
      <Link href={FOUNTAIN} style={{ position: 'absolute', top: 20, left: 24, zIndex: 20, padding: '10px 0', color: '#d1f7ff', fontSize: 15 }}>
        ← Back to the fountain
      </Link>
      <div style={{ position: 'absolute', bottom: 'max(24px, env(safe-area-inset-bottom))', left: 24, right: 24, zIndex: 20, display: 'grid', justifyItems: 'center', gap: 14, pointerEvents: 'none' }}>
        <Link href="/illumin80" style={{
          pointerEvents: 'auto', padding: '14px 28px', borderRadius: 4, border: '1.5px solid #d4af37',
          background: 'rgba(5, 7, 11, 0.8)', color: '#f6e3a8', fontSize: 17, textDecoration: 'none',
        }}>
          Text Our Lady
        </Link>
        <p style={{ margin: 0, color: '#d1f7ff', fontSize: 14, textAlign: 'center', textShadow: '0 1px 6px #000' }}>
          Drag to look around · Scroll or pinch to walk
        </p>
      </div>
    </main>
  );
}
