'use client';

import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const NO_RAYCAST = () => null;
const VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const DISC_FRAGMENT = `
  varying vec2 vUv;
  uniform float time;
  uniform float visibility;
  uniform float phase;
  void main() {
    float radius = length(vUv - 0.5) * 2.0;
    float core = exp(-radius * radius * 7.0);
    float ring = exp(-pow((radius - 0.58) * 15.0, 2.0));
    float edge = 1.0 - smoothstep(0.7, 1.0, radius);
    // Two alternating layers echo the reference's 1.5s / .75s pulses.
    float pulse = 0.7 + 0.3 * sin(time * 2.094395 * (1.0 + phase) + phase * 2.0);
    float alpha = (core * 0.65 + ring * 0.35) * edge * pulse * visibility;
    gl_FragColor = vec4(vec3(0.0, 0.988, 0.988) * 1.5, alpha);
  }
`;
const BEAM_FRAGMENT = `
  varying vec2 vUv;
  uniform float time;
  uniform float visibility;
  void main() {
    float y = vUv.y;
    float fade = smoothstep(0.0, 0.06, y) * (1.0 - smoothstep(0.65, 1.0, y));
    float pulse = 0.75 + 0.25 * sin(time * 2.094395);
    float bands = pow(0.5 + 0.5 * sin(y * 65.0 - time * 3.0), 14.0);
    float rays = pow(0.5 + 0.5 * sin(vUv.x * 100.53096 + time * 0.3), 12.0);
    float alpha = (0.07 + 0.12 * bands + 0.055 * rays) * fade * pulse * visibility;
    gl_FragColor = vec4(0.0, 1.15, 1.15, alpha);
  }
`;

export default function HolographicProjector({ position, height, radius, active = true }) {
  const layers = useMemo(() => [0, 1, 0.3].map((phase) => ({
    time: { value: 0 }, visibility: { value: 1 }, phase: { value: phase },
  })), []);
  useFrame(({ clock }, delta) => {
    layers.forEach((uniforms) => {
      uniforms.time.value = clock.elapsedTime;
      uniforms.visibility.value = THREE.MathUtils.damp(uniforms.visibility.value, active ? 1 : 0, 8, delta);
    });
  });
  const materialProps = {
    transparent: true, depthWrite: false, toneMapped: false,
    blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: VERTEX,
  };
  return (
    <group position={position} name="HolographicProjectorEffect">
      {[0, 1].map((layer) => (
        <mesh key={layer} rotation={[-Math.PI / 2, 0, 0]} position={[0, layer * 0.012, 0]} raycast={NO_RAYCAST}>
          <planeGeometry args={[radius * (layer ? 2.5 : 2), radius * (layer ? 2.5 : 2)]} />
          <shaderMaterial {...materialProps} uniforms={layers[layer]} fragmentShader={DISC_FRAGMENT} />
        </mesh>
      ))}
      <mesh position={[0, height / 2, 0]} raycast={NO_RAYCAST}>
        <cylinderGeometry args={[radius * 1.25, radius * 0.3, height, 48, 1, true]} />
        <shaderMaterial {...materialProps} uniforms={layers[2]} fragmentShader={BEAM_FRAGMENT} />
      </mesh>
    </group>
  );
}
