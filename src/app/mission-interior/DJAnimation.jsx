'use client';

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

export default function DJAnimation({ model, animations }) {
  const controller = useRef(null);
  const { scene } = useThree();
  useEffect(() => {
    const dj = model.getObjectByName('DJ');
    const clip = THREE.AnimationClip.findByName(animations, 'ListenToMusic');
    if (!dj || !clip) return;
    const originalCulling = dj.frustumCulled;
    dj.frustumCulled = false;
    const mixer = new THREE.AnimationMixer(model);
    const action = mixer.clipAction(clip);
    action.setLoop(THREE.LoopRepeat, Infinity);
    action.clampWhenFinished = false;
    action.reset().play();
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(dj);
    const size = box.getSize(new THREE.Vector3());
    const bones = dj.isSkinnedMesh ? dj.skeleton.bones : [];
    const lights = [];
    scene.traverse((object) => { if (object.isSpotLight && object.castShadow) lights.push(object); });
    controller.current = { mixer, bones, dj, lights, previous: new Set(),
      box: new THREE.Box3(), sphere: new THREE.Sphere(), point: new THREE.Vector3(),
      offset: new THREE.Vector3(), lightPosition: new THREE.Vector3(), aim: new THREE.Vector3(),
      margin: Math.max(0.2, Math.min(size.length() * 0.1, 0.5)) };
    return () => {
      lights.forEach((light) => { light.shadow.needsUpdate = true; });
      dj.frustumCulled = originalCulling;
      controller.current = null;
      mixer.stopAllAction();
      mixer.uncacheRoot(model);
    };
  }, [model, animations, scene]);

  useFrame((_, delta) => {
    const c = controller.current;
    if (!c) return;
    c.mixer.update(Math.max(0, delta));
    model.updateMatrixWorld(true);
    // Bone bounds are cheap and follow the dancer without evaluating every
    // skinned vertex. Padding covers the skin around the skeleton.
    c.box.makeEmpty();
    if (c.bones.length) c.bones.forEach((bone) => c.box.expandByPoint(bone.getWorldPosition(c.point)));
    else c.box.setFromObject(c.dj);
    c.box.expandByScalar(c.margin).getBoundingSphere(c.sphere);
    c.lights.forEach((light) => {
      light.getWorldPosition(c.lightPosition);
      light.target.getWorldPosition(c.aim).sub(c.lightPosition).normalize();
      c.offset.copy(c.sphere.center).sub(c.lightPosition);
      const along = c.offset.dot(c.aim);
      const across = Math.sqrt(Math.max(0, c.offset.lengthSq() - along * along));
      const radius = c.sphere.radius;
      const intersects = along + radius > 0 && (light.distance === 0 || along - radius < light.distance)
        && across < Math.max(0, along) * Math.tan(light.angle) + radius / Math.cos(light.angle);
      // Refresh on exit too, so a cached map cannot retain the dancer's shadow.
      if (intersects || c.previous.has(light)) light.shadow.needsUpdate = true;
      if (intersects) c.previous.add(light); else c.previous.delete(light);
    });
  }, -0.25);
  return null;
}
