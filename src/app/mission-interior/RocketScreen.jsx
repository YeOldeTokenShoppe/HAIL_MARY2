'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { createRocketScreen } from './rocketScreen.mjs';
import { createSeminarTexture, seminarVisibility } from './seminarScreen.mjs';
import { screenGeometry } from './MissionScreenContent';
import { displayInView } from './djVisibility.mjs';

export default function RocketScreen({ model }) {
  const { gl } = useThree();
  const state = useRef(null);
  const view = useMemo(() => ({ frustum: new THREE.Frustum(), matrix: new THREE.Matrix4() }), []);
  useEffect(() => {
    const mesh = model.getObjectByName('Screen');
    if (!mesh?.isMesh) return;
    model.updateMatrixWorld(true);
    const geometry = screenGeometry(mesh);
    // UVs are projected upright; derive the physical screen aspect from them.
    const position = geometry.attributes.position, uv = geometry.attributes.uv;
    const p = new THREE.Vector3(), q = new THREE.Vector3();
    let width = 0, height = 0;
    for (let i = 0; i < position.count; i++) for (let j = i + 1; j < position.count; j++) {
      const du = Math.abs(uv.getX(i) - uv.getX(j)), dv = Math.abs(uv.getY(i) - uv.getY(j));
      p.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
      q.fromBufferAttribute(position, j).applyMatrix4(mesh.matrixWorld);
      if (du > .9 && dv < .01) width = Math.max(width, p.distanceTo(q));
      if (dv > .9 && du < .01) height = Math.max(height, p.distanceTo(q));
    }
    const aspect = width && height ? width / height : 16 / 9;
    const pass = createRocketScreen(aspect);
    const seminar = createSeminarTexture(aspect);
    const blend = { value: 1 };
    const material = new THREE.MeshBasicMaterial({ map: pass.texture, toneMapped: false, side: THREE.DoubleSide });
    material.onBeforeCompile = shader => {
      shader.uniforms.seminarMap = { value: seminar };
      shader.uniforms.seminarBlend = blend;
      shader.fragmentShader = 'uniform sampler2D seminarMap; uniform float seminarBlend;\n' + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
        #include <map_fragment>
        diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(seminarMap, vMapUv).rgb, seminarBlend);
      `);
    };
    material.customProgramCacheKey = () => 'mission-seminar-screen-v1';
    const original = { geometry: mesh.geometry, material: mesh.material, castShadow: mesh.castShadow };
    mesh.geometry = geometry; mesh.material = material; mesh.castShadow = false;
    state.current = { mesh, pass, blend, elapsed: 0, pending: 1 / 24 };
    return () => {
      state.current = null;
      if (mesh.material === material) mesh.material = original.material;
      if (mesh.geometry === geometry) mesh.geometry = original.geometry;
      mesh.castShadow = original.castShadow;
      pass.dispose(); seminar.dispose(); geometry.dispose(); material.dispose();
    };
  }, [model]);
  useFrame(({ camera }, delta) => {
    const current = state.current;
    if (!current || document.visibilityState === 'hidden') return;
    camera.updateMatrixWorld();
    view.frustum.setFromProjectionMatrix(view.matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    if (!displayInView(current.mesh, view.frustum, camera)) return;
    current.elapsed += delta; current.pending += delta;
    if (current.pending < 1 / 24) return;
    current.blend.value = seminarVisibility(current.elapsed);
    // A static title card needs no offscreen rocket rendering.
    if (current.blend.value < 1) current.pass.render(gl, current.elapsed, current.pending);
    current.pending %= 1 / 24;
  });
  return null;
}
