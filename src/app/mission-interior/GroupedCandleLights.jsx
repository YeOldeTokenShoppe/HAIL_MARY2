'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { groupCandleLights, candleFlicker } from './candleLightGroups.mjs';

export default function GroupedCandleLights({ flames }) {
  const groups = useMemo(() => groupCandleLights(flames), [flames]);
  const lights = useRef([]);
  useFrame(({ clock }) => {
    groups.forEach((group, index) => {
      const light = lights.current[index];
      if (light) light.intensity = group.indices.reduce((sum, flame) => sum + 0.5 * candleFlicker(clock.elapsedTime, flame), 0);
    });
  });
  return <>{groups.map((group, index) => (
    <pointLight key={group.key} name={`CandleFixtureLight-${index}`}
      ref={(light) => { lights.current[index] = light; }} position={group.position}
      color="#ffb35b" intensity={0.425 * group.indices.length} distance={group.distance} decay={2} />
  ))}</>;
}
