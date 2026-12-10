'use client';

import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { paintScreen } from './screenArtwork.mjs';

export function screenGeometry(mesh) {
  const geometry = mesh.geometry.clone();
  if (!geometry.attributes.normal) geometry.computeVertexNormals();
  const position = geometry.attributes.position;
  const center = new THREE.Box3().setFromObject(mesh).getCenter(new THREE.Vector3());
  const normal = new THREE.Vector3().fromBufferAttribute(geometry.attributes.normal, 0)
    .applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld));
  // Face into the room, keeping artwork upright on tilted monitor panels.
  if (normal.dot(new THREE.Vector3(-1, 1.5, -1.5).sub(center)) < 0) normal.negate();
  const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), normal).normalize();
  const up = new THREE.Vector3().crossVectors(normal, right).normalize();
  const point = new THREE.Vector3();
  const coordinates = [];
  let minU=Infinity,maxU=-Infinity,minV=Infinity,maxV=-Infinity;
  for(let i=0;i<position.count;i++) {
    point.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);
    const u=point.dot(right),v=point.dot(up);coordinates.push([u,v]);
    minU=Math.min(minU,u);maxU=Math.max(maxU,u);minV=Math.min(minV,v);maxV=Math.max(maxV,v);
  }
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(coordinates.flatMap(([u,v])=>[
    (u-minU)/Math.max(maxU-minU,1e-6),(v-minV)/Math.max(maxV-minV,1e-6),
  ]),2));
  return geometry;
}

export default function MissionScreenContent({ model }) {
  const { gl } = useThree();
  useEffect(() => {
    model.updateMatrixWorld(true);
    const replacements = [];
    model.traverse((mesh) => {
      const match = /^Screen([1-6])$/.exec(mesh.name);
      if (!mesh.isMesh || !match) return;
      const canvas = paintScreen(document.createElement('canvas'), Number(match[1])-1);
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = Math.min(4,gl.capabilities.getMaxAnisotropy());
      const material = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false,
        side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const geometry = screenGeometry(mesh);
      replacements.push({ mesh, material: mesh.material, geometry: mesh.geometry,
        castShadow: mesh.castShadow, renderOrder: mesh.renderOrder, texture, replacementMaterial: material, replacementGeometry: geometry });
      mesh.material = material;
      mesh.geometry = geometry;
      mesh.castShadow = false;
      mesh.renderOrder = 1;
    });
    return () => replacements.forEach((entry) => {
      const { mesh } = entry;
      if (mesh.material === entry.replacementMaterial) mesh.material = entry.material;
      if (mesh.geometry === entry.replacementGeometry) mesh.geometry = entry.geometry;
      mesh.castShadow = entry.castShadow;mesh.renderOrder = entry.renderOrder;
      entry.replacementMaterial.dispose();entry.replacementGeometry.dispose();entry.texture.dispose();
    });
  }, [model,gl]);
  return null;
}
