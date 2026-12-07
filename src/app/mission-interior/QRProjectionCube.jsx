'use client';

// Six-face tile placement adapted from Sabo Sugi's MIT-licensed QR cube.
// See QR-CUBE-LICENSE.txt. The QR matrix is generated locally; no remote scripts.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import qrData from './qr-cube-data.json';

export const QR_CUBE_SIZE = 0.35;
const RELIEF = 0.0085;
const QUIET_ZONE = 4;

export default function QRProjectionCube({ position, focused = false, onFocus }) {
  const group = useRef();
  const tiles = useRef();
  const angle = useRef(0);
  const targetPosition = useMemo(() => new THREE.Vector3(), []);
  const targetRotation = useMemo(() => new THREE.Quaternion(), []);
  const up = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const { gl } = useThree();
  const [chromeEnvironment, setChromeEnvironment] = useState(null);
  useEffect(() => {
    // Local studio reflections keep chrome readable without a remote HDR fetch
    // or changing the lighting/environment of the mission itself.
    const room = new RoomEnvironment();
    const generator = new THREE.PMREMGenerator(gl);
    const target = generator.fromScene(room, 0.04);
    setChromeEnvironment(target.texture);
    room.dispose();
    generator.dispose();
    return () => target.dispose();
  }, [gl]);
  const { matrices, moduleSize } = useMemo(() => {
    const total = qrData.size + QUIET_ZONE * 2;
    const moduleSize = QR_CUBE_SIZE / total;
    const matrices = [];
    const tile = new THREE.Object3D();
    const surface = QR_CUBE_SIZE / 2 + RELIEF / 2;
    for (let face = 0; face < 6; face++) {
      for (let row = 0; row < total; row++) {
        for (let col = 0; col < total; col++) {
          const r = row - QUIET_ZONE;
          const c = col - QUIET_ZONE;
          const inside = r >= 0 && c >= 0 && r < qrData.size && c < qrData.size;
          if (inside && qrData.rows[r][c] === '1') continue;
          const u = (col - total / 2 + 0.5) * moduleSize;
          const v = -(row - total / 2 + 0.5) * moduleSize;
          tile.rotation.set(0, 0, 0);
          switch (face) {
            case 0: tile.position.set(u, v, surface); break;
            case 1: tile.position.set(-u, v, -surface); tile.rotation.y = Math.PI; break;
            case 2: tile.position.set(u, surface, -v); tile.rotation.x = -Math.PI / 2; break;
            case 3: tile.position.set(u, -surface, v); tile.rotation.x = Math.PI / 2; break;
            case 4: tile.position.set(surface, v, -u); tile.rotation.y = Math.PI / 2; break;
            case 5: tile.position.set(-surface, v, u); tile.rotation.y = -Math.PI / 2; break;
          }
          tile.updateMatrix();
          matrices.push(tile.matrix.clone());
        }
      }
    }
    return { matrices, moduleSize };
  }, []);

  useLayoutEffect(() => {
    matrices.forEach((matrix, index) => tiles.current.setMatrixAt(index, matrix));
    tiles.current.instanceMatrix.needsUpdate = true;
    tiles.current.computeBoundingSphere();
  }, [matrices]);

  useFrame(({ camera }, delta) => {
    if (!group.current) return;
    const blend = 1 - Math.exp(-8 * Math.min(delta, 0.1));
    if (focused) {
      // Keep the front face at 65% of the smaller viewport dimension.
      const faceDistance = QR_CUBE_SIZE / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)))
        * Math.max(1, 1 / camera.aspect) / 0.65;
      targetPosition.set(0, 0, -(faceDistance + QR_CUBE_SIZE / 2 + RELIEF))
        .applyQuaternion(camera.quaternion).add(camera.position);
      targetRotation.copy(camera.quaternion);
    } else {
      // Matches the reference OrbitControls autoRotateSpeed of 1: one turn/minute.
      angle.current += delta * Math.PI * 2 / 60;
      targetPosition.fromArray(position);
      targetRotation.setFromAxisAngle(up, angle.current);
    }
    group.current.position.lerp(targetPosition, blend);
    group.current.quaternion.slerp(targetRotation, blend);
  });

  return (
    <group ref={group} position={position} name="ProjectorQRCube"
      onClick={(event) => { event.stopPropagation(); onFocus?.(); }}>
      <mesh>
        <boxGeometry args={[QR_CUBE_SIZE, QR_CUBE_SIZE, QR_CUBE_SIZE]} />
        <meshBasicMaterial color="#030609" toneMapped={false} />
      </mesh>
      <instancedMesh ref={tiles} args={[undefined, undefined, matrices.length]}>
        <boxGeometry args={[moduleSize, moduleSize, RELIEF]} />
        {focused
          ? <meshBasicMaterial color="#ffffff" toneMapped={false} />
          : <meshStandardMaterial color="#ffffff" metalness={1} roughness={0.05}
              envMap={chromeEnvironment} envMapIntensity={1.2} />}
      </instancedMesh>
    </group>
  );
}
