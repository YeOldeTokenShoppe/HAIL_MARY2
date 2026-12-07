'use client';

import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export default function SunsetDoor({ model }) {
  const time = useRef({ value: 0 });
  useFrame((_, delta) => { time.current.value += Math.min(delta, 0.05); });

  useEffect(() => {
    const replacements = [];
    model.traverse((door) => {
      if (!/^OuterDoor(?:_\d+)?$/i.test(door.name)) return;
      door.traverse((mesh) => {
        if (!mesh.isMesh) return;
        mesh.geometry.computeBoundingBox();
        const box = mesh.geometry.boundingBox;
        const material = new THREE.ShaderMaterial({
          side: THREE.DoubleSide,
          toneMapped: false,
          uniforms: {
            uTime: time.current,
            uMin: { value: box.min.clone() },
            uSize: { value: box.getSize(new THREE.Vector3()) },
          },
          vertexShader: `
            varying vec2 vSky;
            uniform vec3 uMin;
            uniform vec3 uSize;
            void main() {
              vSky = (position.xy - uMin.xy) / max(uSize.xy, vec2(.001));
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `,
          fragmentShader: `
            varying vec2 vSky;
            uniform float uTime;
            void main() {
              vec2 uv = vSky;
              vec3 sky = mix(vec3(1.,.65,.62), vec3(.64,.39,.57), smoothstep(.15,1.,uv.y));
              sky = mix(vec3(.66,.46,.54), sky, smoothstep(0.,.22,uv.y));
              vec2 sun = (uv - vec2(.5,.32)) * vec2(1.,2.15);
              float r = length(sun);
              sky += vec3(.32,.22,.12) * exp(-r*4.);
              sky = mix(sky, vec3(1.,.91,.65), (1.-smoothstep(.105,.112,r))*.92);
              float cloud = sin(uv.x*9. + uv.y*23. + uTime*.035)
                + .45*sin(uv.x*21. - uv.y*37. - uTime*.025);
              float ribbons = smoothstep(.55,1.3,cloud) * smoothstep(.35,.65,uv.y);
              sky = mix(sky,vec3(1.,.81,.87),ribbons*.28);
              float hills = .09 + .025*sin(uv.x*8.) + .015*sin(uv.x*19.);
              sky = mix(vec3(.43,.32,.44),sky,smoothstep(hills,hills+.008,uv.y));
              gl_FragColor = vec4(sky,1.);
            }
          `,
        });
        replacements.push({ mesh, original: mesh.material, castShadow: mesh.castShadow, material });
        mesh.material = material;
        mesh.castShadow = false;
      });
    });
    return () => replacements.forEach(({ mesh, original, castShadow, material }) => {
      if (mesh.material === material) mesh.material = original;
      mesh.castShadow = castShadow;
      material.dispose();
    });
  }, [model]);
  return null;
}
