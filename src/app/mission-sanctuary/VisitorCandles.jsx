'use client';

// Every visitor's burning candle, standing on the chart behind Her phone. A new one
// flies there from Her hand.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { createFlameMaterial, FLAME_BLOOM_LAYER } from '@/components/MobileCandleOrbital';
import { ArcticRingsEffect } from '@/components/NewCandleEffect';
import { CANDLE_LIFE_SECONDS } from '@/utils/candleLife';
import { hashCode, seededRandom } from '@/utils/candlePositions';

const SIZE = 0.15;      // the size She lights them at
const FLIGHT = 2.4;     // seconds from Her hand to the chart
const DEPTH = -1.7;
// Where they can stand, clear of Her phone: [left, right, bottom, top]
const AREAS = {
  wide: [[-2.5, -0.95, -9.1, -7.5], [0.95, 2.5, -9.1, -7.5]],
  tall: [[-0.72, 0.6, -7.75, -7.3], [-0.72, 0.6, -7.75, -7.3]],
};
const NOOP = () => {};

// Oldest first, so nobody's candle moves when a new one arrives
function placeCandles(offerings, tall) {
  const areas = AREAS[tall ? 'tall' : 'wide'];
  const placed = [];
  const spots = {};
  [...offerings].sort((a, b) => (a.litAt || 0) - (b.litAt || 0)).forEach((offering) => {
    const seed = hashCode(offering.id) % 100000;
    let best = null;
    for (let attempt = 0; attempt < 14; attempt++) {
      const [left, right, bottom, top] = areas[(seed + attempt) % 2];
      const spot = [seededRandom(seed + attempt * 7 + 1, left, right), seededRandom(seed + attempt * 7 + 2, bottom, top)];
      const room = Math.min(9, ...placed.map((p) => Math.hypot((p[0] - spot[0]) * 1.6, p[1] - spot[1])));
      if (!best || room > best.room) best = { spot, room };
      if (room > 0.45) break;
    }
    placed.push(best.spot);
    spots[offering.id] = [best.spot[0], best.spot[1], DEPTH + seededRandom(seed + 3, -0.3, 0.3)];
  });
  return spots;
}

function VisitorCandle({ offering, spot, from, onArrive }) {
  const group = useRef();
  const { scene: model } = useGLTF('/models/tinyJapCanOnly.glb');
  const flight = useRef(from ? 0 : 1);
  const phase = useMemo(() => hashCode(offering.id) % 60, [offering.id]);
  const { object, materials } = useMemo(() => {
    const object = model.clone(true);
    const materials = [];
    object.traverse((mesh) => {
      if (!mesh.isMesh) return;
      mesh.raycast = NOOP;
      if (mesh.name === 'Flame') {
        mesh.material = createFlameMaterial(phase);
        mesh.renderOrder = 10;
        mesh.layers.enable(FLAME_BLOOM_LAYER);
      } else {
        mesh.material = mesh.material.clone();
        // Brighter than the chart's own candles, so people's stand out
        if (mesh.name === 'Wax') { mesh.material.color.set('#2fbf68'); mesh.material.emissive.set('#19ff6a'); mesh.material.emissiveIntensity = 0.5; }
      }
      materials.push(mesh.material);
    });
    return { object, materials };
  }, [model, phase]);
  useEffect(() => () => materials.forEach((material) => material.dispose()), [materials]);

  useFrame(({ clock }, delta) => {
    const candle = group.current;
    if (!candle) return;
    const age = THREE.MathUtils.clamp((Date.now() - (offering.litAt || Date.now())) / (CANDLE_LIFE_SECONDS * 1000), 0, 1);
    const wave = Math.sin(clock.elapsedTime * 0.7 + phase) * 0.03;
    if (flight.current < 1) {
      flight.current = Math.min(1, flight.current + Math.min(delta, 0.05) / FLIGHT);
      if (flight.current === 1) onArrive?.(spot);
    }
    const t = THREE.MathUtils.smootherstep(flight.current, 0, 1);
    const start = from || spot;
    candle.position.set(
      THREE.MathUtils.lerp(start[0], spot[0], t),
      THREE.MathUtils.lerp(start[1], spot[1] + wave, t) + Math.sin(t * Math.PI) * 0.35,
      THREE.MathUtils.lerp(start[2], spot[2], t),
    );
    candle.rotation.y = phase + t * Math.PI * 2;
    candle.scale.set(SIZE, SIZE * (1 - age * 0.55), SIZE); // burns down over the week
  });
  return <group ref={group}><primitive object={object} dispose={null} /></group>;
}

export default function VisitorCandles({ offerings, justLit, tall }) {
  const spots = useMemo(() => placeCandles(offerings, tall), [offerings, tall]);
  const [rings, setRings] = useState(null);
  return (
    <>
      {offerings.map((offering) => (
        <VisitorCandle key={offering.id} offering={offering} spot={spots[offering.id]}
          from={justLit?.offering.id === offering.id ? justLit.from || [0, -8.7, 0] : null} onArrive={setRings} />
      ))}
      <group position={rings || [0, -30, 0]} scale={0.14} rotation={[0.9, 0, 0]}>
        <ArcticRingsEffect position={[0, 0, 0]} isActive={!!rings} onComplete={() => setRings(null)} />
      </group>
    </>
  );
}
