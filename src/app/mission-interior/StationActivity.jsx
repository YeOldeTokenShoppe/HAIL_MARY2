'use client';

import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { attachStationActivity } from './stationActivity.mjs';

export default function StationActivity({ model }) {
  const activity = useRef(null);
  useEffect(() => {
    const controller = attachStationActivity(model);
    activity.current = controller;
    return () => { activity.current = null; controller.dispose(); };
  }, [model]);
  useFrame(({ clock }, delta) => activity.current?.update(clock.elapsedTime, delta));
  return null;
}
