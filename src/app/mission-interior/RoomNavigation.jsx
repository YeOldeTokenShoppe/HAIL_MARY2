'use client';

import { useCallback, useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { clampToWalkable } from './roomNavigationMath.mjs';
import { getChairSeatPose, swivelChair } from './chairMotion.mjs';

export default function RoomNavigation({ home, target, bounds, zones, enabled, seated = false, onStandUp, chair, viewMode = 'main' }) {
  const { camera, gl, scene } = useThree();
  const keys = useRef(new Set());
  const transition = useRef(null);
  const initialized = useRef(false);
  const lastDestination = useRef(null);
  const previousViewMode = useRef(viewMode);
  const standingLift = useRef(null);
  const direction = useRef(new THREE.Vector3());
  const right = useRef(new THREE.Vector3());

  useEffect(() => {
    // Ignore effect replay with the same route, including React Strict Mode.
    const route = JSON.stringify([home, target, bounds.min.toArray(), bounds.max.toArray(), viewMode, seated ? chair?.uuid : null]);
    if (lastDestination.current === route) return;
    lastDestination.current = route;
    const standingUp = previousViewMode.current === 'chair' && viewMode === 'main';
    previousViewMode.current = viewMode;
    standingLift.current = null;
    if (standingUp) {
      transition.current = null;
      keys.current.clear();
      const height = THREE.MathUtils.clamp(home[1], bounds.min.y, bounds.max.y);
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        camera.position.y = height;
      } else {
        standingLift.current = { from: camera.position.y, to: height, elapsed: 0 };
      }
      // Keep X/Z and the current look direction; walking is immediately available.
      camera.updateMatrixWorld();
      return;
    }
    const seat = seated && chair ? getChairSeatPose(chair) : null;
    const destination = seat ? seat.position : clampToWalkable(new THREE.Vector3().fromArray(home), bounds, zones);
    const pose = camera.clone();
    pose.position.copy(destination);
    pose.lookAt(...(seat ? seat.target.toArray() : target));
    keys.current.clear();
    if (!initialized.current) {
      camera.position.copy(destination);
      camera.quaternion.copy(pose.quaternion);
      initialized.current = true;
    } else {
      const start = camera.position.clone();
      transition.current = {
        elapsed: 0,
        fromPosition: start, toPosition: destination,
        fromRotation: camera.quaternion.clone(), toRotation: pose.quaternion.clone(),
      };
    }
    camera.updateMatrixWorld();
  }, [camera, home, target, bounds, zones, viewMode, seated, chair]);

  const turnChair = useCallback((angle) => {
    swivelChair(chair, camera, angle);
    if (chair && angle) scene.traverse((object) => {
      if (object.isLight && object.castShadow && object.shadow) object.shadow.needsUpdate = true;
    });
  }, [chair, camera, scene]);

  useEffect(() => {
    const canvas = gl.domElement;
    const pointers = new Map();
    const rotation = new THREE.Euler(0, 0, 0, 'YXZ');
    let travel = 0;
    let suppressClick = false;
    let pinchDistance = 0;
    const previousTouchAction = canvas.style.touchAction;
    canvas.style.touchAction = 'none';
    const dolly = (amount) => {
      if (seated) { if (amount) onStandUp?.(); return; }
      camera.getWorldDirection(direction.current);
      // Walking stays level, even when looking up at the ceiling.
      direction.current.y = 0;
      direction.current.normalize();
      camera.position.addScaledVector(direction.current, amount);
      clampToWalkable(camera.position, bounds, zones);
    };
    const interruptArrival = () => {
    };
    const down = (event) => {
      if (enabled && (event.pointerType !== 'mouse' || event.button === 0)) interruptArrival();
      if (!enabled || transition.current || (event.pointerType === 'mouse' && event.button !== 0)) return;
      if (!pointers.size) { travel = 0; suppressClick = false; }
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      canvas.setPointerCapture(event.pointerId);
      pinchDistance = 0;
    };
    const move = (event) => {
      const previous = pointers.get(event.pointerId);
      if (!enabled || transition.current || !previous) return;
      const dx = event.clientX - previous.x;
      const dy = event.clientY - previous.y;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      travel += Math.abs(dx) + Math.abs(dy);
      if (travel > 5) suppressClick = true;
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const distance = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinchDistance) dolly((distance - pinchDistance) * 0.015);
        pinchDistance = distance;
        return;
      }
      if (pointers.size !== 1) return;
      if (seated && chair) turnChair(-dx * 0.004);
      rotation.setFromQuaternion(camera.quaternion, 'YXZ');
      if (!seated || !chair) rotation.y -= dx * 0.004;
      rotation.x = THREE.MathUtils.clamp(rotation.x - dy * 0.004, -Math.PI / 2 + 0.03, Math.PI / 2 - 0.03);
      rotation.z = 0;
      camera.quaternion.setFromEuler(rotation);
    };
    const up = (event) => {
      pointers.delete(event.pointerId);
      pinchDistance = 0;
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    };
    const click = (event) => {
      // Turning past the QR cube should not accidentally open scan view.
      if (transition.current || suppressClick) { event.stopImmediatePropagation(); suppressClick = false; }
    };
    const wheel = (event) => {
      if (enabled && seated && event.deltaY) {
        event.preventDefault(); onStandUp?.(); return;
      }
      if (enabled) interruptArrival();
      if (!enabled || transition.current) return;
      event.preventDefault();
      dolly(-THREE.MathUtils.clamp(event.deltaY, -200, 200) * 0.006);
    };
    const keyDown = (event) => {
      const editable = /INPUT|TEXTAREA|SELECT/.test(event.target?.tagName) || event.target?.isContentEditable;
      if (enabled && seated && chair && !editable && !transition.current && ['KeyQ', 'KeyE'].includes(event.code)) {
        event.preventDefault(); keys.current.add(event.code); return;
      }
      if (enabled && seated && !editable &&
          ['Escape', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
        event.preventDefault(); onStandUp?.(); return;
      }
      if (enabled && !/INPUT|TEXTAREA|SELECT/.test(event.target?.tagName) && !event.target?.isContentEditable &&
          ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) interruptArrival();
      if (!enabled || transition.current || /INPUT|TEXTAREA|SELECT/.test(event.target?.tagName) || event.target?.isContentEditable) return;
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
        event.preventDefault();
        keys.current.add(event.code);
      }
    };
    const keyUp = (event) => keys.current.delete(event.code);
    const reset = () => { keys.current.clear(); pointers.clear(); pinchDistance = 0; };
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('click', click, true);
    canvas.addEventListener('wheel', wheel, { passive: false });
    window.addEventListener('keydown', keyDown);
    window.addEventListener('keyup', keyUp);
    window.addEventListener('blur', reset);
    return () => {
      reset();
      canvas.style.touchAction = previousTouchAction;
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
      canvas.removeEventListener('click', click, true);
      canvas.removeEventListener('wheel', wheel);
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      window.removeEventListener('blur', reset);
    };
  }, [camera, gl, scene, bounds, zones, enabled, seated, onStandUp, chair, turnChair]);

  useFrame((_, delta) => {
    if (!enabled) return;
    if (enabled && standingLift.current) {
      const lift = standingLift.current;
      lift.elapsed += Math.max(0, delta);
      const t = Math.min(lift.elapsed / 0.45, 1);
      camera.position.y = THREE.MathUtils.lerp(lift.from, lift.to, t * t * (3 - 2 * t));
      if (t === 1) standingLift.current = null;
    }
    if (transition.current) {
      if (!enabled) return;
      const travel = transition.current;
      travel.elapsed += Math.max(0, delta);
      const t = Math.min(1, travel.elapsed / (travel.duration || 1.6));
      const ease = t * t * (3 - 2 * t);
      // One continuous rise/dolly; no sideways or atrium waypoints.
      camera.position.lerpVectors(travel.fromPosition, travel.toPosition, ease);
      camera.quaternion.slerpQuaternions(travel.fromRotation, travel.toRotation, ease);
      if (t === 1) transition.current = null;
      camera.updateMatrixWorld();
      return;
    }
    if (seated && chair) {
      const turn = Number(keys.current.has('KeyQ')) - Number(keys.current.has('KeyE'));
      if (turn) turnChair(turn * Math.min(delta, 0.05) * 1.2);
    }
    if (enabled && !seated && keys.current.size) {
      const pressed = keys.current;
      const forward = Number(pressed.has('KeyW') || pressed.has('ArrowUp')) - Number(pressed.has('KeyS') || pressed.has('ArrowDown'));
      const sideways = Number(pressed.has('KeyD') || pressed.has('ArrowRight')) - Number(pressed.has('KeyA') || pressed.has('ArrowLeft'));
      camera.getWorldDirection(direction.current);
      direction.current.y = 0;
      direction.current.normalize();
      right.current.crossVectors(direction.current, camera.up).normalize();
      const step = 2 * Math.min(delta, 0.05) / Math.max(1, Math.hypot(forward, sideways));
      camera.position.addScaledVector(direction.current, forward * step).addScaledVector(right.current, sideways * step);
    }
    if (!seated) clampToWalkable(camera.position, bounds, zones);
    camera.updateMatrixWorld();
  }, -0.5);
  return null;
}
