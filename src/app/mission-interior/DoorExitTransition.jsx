'use client';

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

export default function DoorExitTransition({ destination, target, veil, onComplete }) {
  const { camera } = useThree();
  const trip = useRef(null);
  useEffect(() => {
    const pose = camera.clone();
    pose.position.fromArray(destination);
    pose.lookAt(...target);
    trip.current = {
      elapsed: 0, sent: false,
      reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      from: camera.position.clone(), to: pose.position.clone(),
      fromRotation: camera.quaternion.clone(), toRotation: pose.quaternion.clone(),
    };
    return () => { if (veil.current) veil.current.style.opacity = '0'; };
  }, [camera, destination, target, veil]);

  useFrame((_, delta) => {
    const travel = trip.current;
    if (!travel || travel.sent) return;
    travel.elapsed += Math.max(0, Math.min(delta, 0.1));
    const t = Math.min(travel.elapsed / (travel.reduced ? 0.3 : 1.9), 1);
    const ease = t * t * (3 - 2 * t);
    if (!travel.reduced) {
      camera.position.lerpVectors(travel.from, travel.to, ease);
      camera.quaternion.slerpQuaternions(travel.fromRotation, travel.toRotation, ease);
      camera.updateMatrixWorld();
    }
    if (veil.current) veil.current.style.opacity = String(travel.reduced ? t : Math.max(0, (t - 0.72) / 0.28));
    if (t === 1) { travel.sent = true; onComplete(); }
  });
  return null;
}
