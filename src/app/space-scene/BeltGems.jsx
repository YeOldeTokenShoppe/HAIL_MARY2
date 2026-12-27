"use client";

// Gems scattered through the debris belt. /models/belt_gems.glb holds the shapes of the
// four gem_*.glb treasures without their large textures, which the glass doesn't use.

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useGLTF } from "@react-three/drei";
import { Drifting, LAP_SECONDS, MIDDLE, NEAREST, OUTER, SUN, THICKNESS, WIDTH, seededRandom } from "./DebrisBelt";

const COUNT = 64; // In the main belt, and in the scatter outside it.
const OUTER_COUNT = 28;
const SIZE = [0.09, 0.27]; // Radius, smallest and largest.
const COLORS = { gem_blue: "#2f8dff", gem_green: "#1fdc6a", gem_red: "#ff3048", gem_purple: "#a24dff" };

// Glass without the cost. Real refraction has to draw the whole scene a second time, so
// this bends each line of sight into the gem, bounces it off the facets at the back, and
// looks up what it would see in a simple made-up sky. Red, green and blue bend by
// slightly different amounts, which gives the edges their rainbow.
const vertexShader = /* glsl */ `
  varying vec3 vPlace;    // These three are in the gem's own space, so its facets turn with it.
  varying vec3 vNormal;
  varying vec3 vSight;
  varying vec3 vTint;
  varying mat3 vToWorld;
  #include <fog_pars_vertex>
  void main() {
    mat4 placed = modelMatrix * instanceMatrix;
    // The gem's turn alone. Its size is the same every way.
    mat3 turn = mat3(placed) / max(length(placed[0].xyz), 1e-5);
    vec4 world = placed * vec4(position, 1.0);
    vPlace = position;
    vNormal = normal;
    vSight = (world.xyz - cameraPosition) * turn;
    vToWorld = turn;
    vTint = instanceColor;
    vec4 mvPosition = viewMatrix * world;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uSun;
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec3 vSight;
  varying vec3 vTint;
  varying mat3 vToWorld;
  #include <common>
  #include <fog_pars_fragment>

  // The sky the gems catch: dark, with a big soft sun, a cool window of light opposite,
  // and the scene's red glow from below.
  float sky(vec3 dir) {
    vec3 d = normalize(vToWorld * dir);
    float sun = smoothstep(0.72, 0.93, dot(d, uSun)) * 2.4;
    float cool = smoothstep(0.7, 0.9, dot(d, normalize(vec3(-0.8, 0.45, 0.3)))) * 1.1;
    float below = smoothstep(0.1, 1.0, -d.y) * 0.45;
    return 0.05 + 0.14 * (d.y * 0.5 + 0.5) + sun + cool + below;
  }

  // One of the flat faces at the back, facing in, for a point on the far side of the gem.
  vec3 backFace(vec3 at, float cuts) {
    return -normalize(floor(at * cuts) + 0.5);
  }

  // Follows a line of sight into the gem and round two bounces off its back. The gem is
  // near enough a unit ball for finding where the ray lands.
  float through(vec3 sight, vec3 normal, float bend) {
    vec3 ray = refract(sight, normal, bend);
    vec3 at = vPlace * 0.9;
    float along = dot(at, ray);
    at += ray * (sqrt(max(along * along - dot(at, at) + 1.0, 0.0)) - along);
    ray = reflect(ray, backFace(at, 2.3));
    float first = sky(ray);
    along = dot(at, ray);
    at += ray * max(-2.0 * along, 0.0);
    ray = reflect(ray, backFace(at.yzx, 3.1));
    return first * 0.55 + sky(ray) * 0.45;
  }

  void main() {
    vec3 sight = normalize(vSight);
    vec3 normal = normalize(vNormal);
    if (dot(sight, normal) > 0.0) normal = -normal;
    float edge = pow(1.0 - max(dot(-sight, normal), 0.0), 4.0);

    vec3 inside = vec3(
      through(sight, normal, 0.60), through(sight, normal, 0.625), through(sight, normal, 0.65)
    );
    // Deep colour where it's dim, washing towards white only where light pours through.
    vec3 color = vTint * (0.06 + 1.1 * inside) + 0.12 * inside * inside;
    float shine = sky(reflect(sight, normal));
    color += (0.04 + 0.5 * edge) * shine;
    float glint = pow(max(dot(normalize(vToWorld * reflect(sight, normal)), uSun), 0.0), 60.0);
    color += glint * 1.5;

    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
    // Half the haze, so the far ones still twinkle.
    #ifdef USE_FOG
      gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, 0.5 * smoothstep(fogNear, fogFar, vFogDepth));
    #endif
  }
`;

function layOut(names) {
  const random = seededRandom(1980);
  const spread = () => (random() + random() + random() + random() - 2) * 1.6;
  const lists = names.map(() => []);
  for (let i = 0; i < COUNT + OUTER_COUNT; i++) {
    const outer = i >= COUNT;
    const far = outer
      ? OUTER[0] + (OUTER[1] - OUTER[0]) * random()
      : Math.max(NEAREST, MIDDLE + spread() * WIDTH * 0.85);
    const name = names[i % names.length];
    lists[i % names.length].push({
      size: SIZE[0] + (SIZE[1] - SIZE[0]) * random() ** 1.7,
      stretch: new THREE.Vector3(1, 1, 1),
      tint: new THREE.Color(COLORS[name] ?? "#ffffff"),
      far,
      // Even all the way round, with a little disorder.
      angle: ((i * 0.618034) % 1) * 2 * Math.PI + spread() * 0.04,
      outer,
      high: spread() * THICKNESS * (outer ? 2.4 : 0.9),
      speed: ((2 * Math.PI) / LAP_SECONDS) * (MIDDLE / far) ** 1.5,
      axis: new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize(),
      turn: random() * 2 * Math.PI,
      spin: (random() < 0.5 ? -1 : 1) * (0.25 + random() * 0.45), // Always turning, so they sparkle.
    });
  }
  return lists;
}

export const glass = () =>
  new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    fog: true,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uSun: { value: SUN } },
  });

export default function BeltGems({ url, ...belt }) {
  const { scene } = useGLTF(url);
  const material = useMemo(glass, []);
  useEffect(() => () => material.dispose(), [material]);
  const groups = useMemo(() => {
    const gems = scene.children.filter((o) => o.isMesh);
    const lists = layOut(gems.map((gem) => gem.name));
    return gems.map((gem, i) => ({ shape: gem.geometry, material, list: lists[i] }));
  }, [scene, material]);
  return <Drifting groups={groups} {...belt} />;
}
