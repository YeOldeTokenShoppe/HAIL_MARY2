'use client';

import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { attachServerActivity } from './serverActivity.mjs';

export default function ServerActivity({ model }) {
  const activity = useRef(null);
  useEffect(() => {
    const controller = attachServerActivity(model);
    activity.current = controller;
    return () => { activity.current = null; controller.dispose(); };
  }, [model]);
  useFrame(({ clock }, delta) => activity.current?.update(clock.elapsedTime, delta));
  return null;
}
