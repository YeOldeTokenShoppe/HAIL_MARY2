'use client';

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { createDJReaction, findDJClips } from './djReaction.mjs';

// The DJ's clips on their own (scripts/extract-dj-clips.py), for a room export that
// left them out, as mission_interior4.glb did; without any the DJ stands in a T-pose.
// A room that brings its own clips uses those, and this file is never fetched.
const DJ_CLIPS_URL = '/models/dj_clips.glb?v=20270101';

export default function DJAnimation(props) {
  const clips = findDJClips(props.animations);
  return clips.idle || clips.quietIdle ? <DJ {...props} /> : <DJWithSpareClips {...props} />;
}

function DJWithSpareClips(props) {
  const { animations } = useGLTF(DJ_CLIPS_URL);
  return <DJ {...props} animations={animations} />;
}

function DJ({ model, animations, reactionRef, musicPlaying = false }) {
  const controller = useRef(null);
  const playback = useRef(musicPlaying);
  playback.current = musicPlaying;
  const { scene } = useThree();
  useEffect(() => {
    const dj = model.getObjectByName('DJ');
    if (!dj) return;
    const reaction = createDJReaction(model, animations, { musicPlaying: playback.current });
    if (!reaction) return;
    if (reactionRef) reactionRef.current = reaction;
    const originalCulling = dj.frustumCulled;
    dj.frustumCulled = false;
    reaction.update(0);
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(dj);
    const size = box.getSize(new THREE.Vector3());
    const bones = dj.isSkinnedMesh ? dj.skeleton.bones : [];
    const lights = [];
    scene.traverse((object) => { if (object.isSpotLight && object.castShadow) lights.push(object); });
    controller.current = { reaction, bones, dj, lights, previous: new Set(),
      threatBox: new THREE.Box3(), box: new THREE.Box3(), sphere: new THREE.Sphere(), point: new THREE.Vector3(),
      offset: new THREE.Vector3(), lightPosition: new THREE.Vector3(), aim: new THREE.Vector3(),
      margin: Math.max(0.2, Math.min(size.length() * 0.1, 0.5)) };
    return () => {
      lights.forEach((light) => { light.shadow.needsUpdate = true; });
      dj.frustumCulled = originalCulling;
      controller.current = null;
      if (reactionRef?.current === reaction) reactionRef.current = null;
      reaction.dispose();
    };
  }, [model, animations, scene, reactionRef]);

  useEffect(() => {
    controller.current?.reaction.setMusicPlaying(musicPlaying);
  }, [musicPlaying]);

  useFrame((_, delta) => {
    const c = controller.current;
    if (!c) return;
    c.reaction.update(delta);
    model.updateMatrixWorld(true);
    // Bone bounds are cheap and follow the dancer without evaluating every
    // skinned vertex. Padding covers the skin around the skeleton.
    c.box.makeEmpty();
    if (c.bones.length) c.bones.forEach((bone) => c.box.expandByPoint(bone.getWorldPosition(c.point)));
    else c.box.setFromObject(c.dj);
    // The upper half of the standing skeleton is the dodge target: balls
    // passing below the booth should not make the DJ duck.
    c.threatBox.copy(c.box);
    c.threatBox.min.y = THREE.MathUtils.lerp(c.box.min.y, c.box.max.y, 0.55);
    c.reaction.setThreatBounds(c.threatBox.expandByScalar(0.08));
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
