"use client";

// A belt of rocks around the planet. The model carries one or more loose clusters named
// Asteroid_Field…; they are pulled apart into single rocks, and those are instanced, so
// the belt is hundreds of rocks in a handful of draws, each tumbling by itself.

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";

export const DEBRIS = /^Asteroid_Field/;

// All distances are in the scene's units. The planet's radius is about 7.
const BIG = 60; // How many large rocks, and small ones.
const SMALL = 990;
const BIG_SHAPES = 4; // How many different rocks each kind is made from.
const SMALL_SHAPES = 7;
const SPECK_SHAPES = 5;
const SPECK = 0.08; // Smaller than this, a rock is only a few pixels, so the plainest shapes do.
const BIG_SIZE = [0.26, 0.6]; // Radius, smallest and largest.
const SMALL_SIZE = [0.03, 0.2];
export const MIDDLE = 12.7; // From the planet's centre to the middle of the belt.
export const WIDTH = 0.72; // How far rocks spread either side of it, typically.
export const NEAREST = 11; // Clear of anybody on the ground.
export const THICKNESS = 0.3;
// Beyond the main belt, a looser scatter reaches out to the camera's own path.
const OUTER_BIG = 50;
const OUTER_SMALL = 290;
const OUTER_BIG_SIZE = [0.28, 0.72];
const OUTER_SMALL_SIZE = [0.04, 0.26];
export const OUTER = [12.3, 17.6]; // Where it starts and stops.
// Low on the left as the page opens, high on the right. The opening view circles above
// the planet, so once a lap it passes through the raised side, in among the rocks.
const TILT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0.837, 0, -0.547), 0.42);
export const SUN = new THREE.Vector3(1, 1, 1).normalize(); // The way the scene's key light shines from.
export const LAP_SECONDS = 420; // Once round, in the middle. Inner rocks are quicker.
// Thicker stretches: where round the belt, how wide (radians), how much of it is there.
const CLUMPS = [[0.6, 0.45, 0.09], [2.5, 0.6, 0.11], [4.4, 0.4, 0.08], [5.4, 0.5, 0.07]];
// Tints over the rocks' own dark grey-green texture: colour, how often it comes up, and
// how much to brighten it.
const TINTS = [
  ["#f4f4fa", 0.36, 1], // pale grey
  ["#a9abb8", 0.34, 1], // slate
  ["#e8d2be", 0.3, 2.2], // light brown
];
// Rocks shrink away this close to the camera, or to its line of sight. On the opening
// view only just enough to stay out of the lens.
const ROOM = 1.6;
const ROOM_ORBIT = 0.7;
const ROOM_SURVEY = 8; // Choosing a plot, nothing floats between you and the planet.

// The same numbers every time, so everyone sees the same belt.
export function seededRandom(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The scene's spotlight only reaches the planet, so the rocks get the same light by hand.
function sunlit(material) {
  const lit = material.clone();
  lit.onBeforeCompile = (shader) => {
    shader.uniforms.uSun = { value: SUN };
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uSun;")
      .replace(
        "#include <lights_fragment_end>",
        `#include <lights_fragment_end>
        float sun = max(dot(normal, normalize((viewMatrix * vec4(uSun, 0.0)).xyz)), 0.0);
        reflectedLight.directDiffuse = diffuseColor.rgb * sun * 1.15;
        reflectedLight.directSpecular = vec3(0.0);`,
      )
      // A third of the scene's haze, or the far side turns to flat orange cut-outs.
      .replace(
        "#include <fog_fragment>",
        `#ifdef USE_FOG
          gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, 0.33 * smoothstep(fogNear, fogFar, vFogDepth));
        #endif`,
      );
  };
  return lit;
}

// Splits a cluster into its separate rocks, each centred and one unit in radius.
function splitRocks({ geometry }) {
  const { position, normal, uv } = geometry.attributes;
  const index = geometry.index.array;
  // Corners in the same place belong to the same rock, even where the shading splits them.
  const places = new Map();
  const parent = [];
  const root = (i) => {
    let at = i;
    while (parent[at] !== at) {
      parent[at] = parent[parent[at]];
      at = parent[at];
    }
    return at;
  };
  geometry.computeBoundingSphere();
  const grain = 1e4 / geometry.boundingSphere.radius;
  const place = Array.from({ length: position.count }, (_, i) => {
    const key = [position.getX(i), position.getY(i), position.getZ(i)].map((n) => Math.round(n * grain)).join();
    if (!places.has(key)) {
      places.set(key, parent.length);
      parent.push(parent.length);
    }
    return places.get(key);
  });
  for (let i = 0; i < index.length; i += 3) {
    parent[root(place[index[i + 1]])] = root(place[index[i]]);
    parent[root(place[index[i + 2]])] = root(place[index[i]]);
  }
  const corners = new Map();
  index.forEach((i) => {
    const rock = root(place[i]);
    if (!corners.has(rock)) corners.set(rock, []);
    corners.get(rock).push(i);
  });
  return [...corners.values()].map((list) => {
    const part = new THREE.BufferGeometry();
    for (const [name, from] of Object.entries({ position, normal, uv })) {
      const to = new Float32Array(list.length * from.itemSize);
      list.forEach((i, n) => {
        for (let k = 0; k < from.itemSize; k++) to[n * from.itemSize + k] = from.getComponent(i, k);
      });
      part.setAttribute(name, new THREE.BufferAttribute(to, from.itemSize));
    }
    part.computeBoundingSphere();
    const { center, radius } = part.boundingSphere;
    part.translate(-center.x, -center.y, -center.z);
    part.scale(1 / radius, 1 / radius, 1 / radius);
    return part;
  });
}

function layOut(shapes) {
  const random = seededRandom(80);
  const chance = seededRandom(8);
  const tint = () => {
    let pick = chance();
    const [color, , lift] = TINTS.find(([, share]) => (pick -= share) < 0) ?? TINTS[0];
    // No two quite the same.
    return new THREE.Color(color).multiplyScalar(lift * (0.95 + chance() * 0.4));
  };
  // About -2.5 to 2.5, mostly near 0.
  const spread = () => (random() + random() + random() + random() - 2) * 1.6;
  let evenly = random();
  const angle = () => {
    let pick = random();
    for (const [at, wide, share] of CLUMPS) {
      if (pick < share) return at + spread() * wide * 0.6;
      pick -= share;
    }
    // The rest go evenly all the way round, so there are no bare patches.
    evenly = (evenly + 0.618034) % 1;
    return (evenly + (random() - 0.5) * 0.02) * 2 * Math.PI;
  };
  const between = ([low, high], power) => low + (high - low) * random() ** power;
  const make = (i, big, outer) => {
    // Thinning out towards the edge.
    const far = outer ? between(OUTER, 1.15) : Math.max(NEAREST, MIDDLE + spread() * WIDTH);
    const bigSize = outer ? OUTER_BIG_SIZE : BIG_SIZE;
    const size = big ? between(bigSize, 1.8) : between(outer ? OUTER_SMALL_SIZE : SMALL_SIZE, 2.6);
    let shape = i % shapes.big;
    if (!big) shape = shapes.big + (size < SPECK ? shapes.small + (i % shapes.specks) : i % shapes.small);
    return {
      shape,
      size,
      tint: tint(),
      stretch: new THREE.Vector3(1, 0.75 + random() * 0.45, 0.8 + random() * 0.4),
      far,
      angle: angle(),
      outer,
      high: spread() * THICKNESS * (outer ? 2 : 1),
      // As with real orbits, the closer the faster.
      speed: ((2 * Math.PI) / LAP_SECONDS) * (MIDDLE / far) ** 1.5,
      axis: new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize(),
      turn: random() * 2 * Math.PI,
      spin: (random() - 0.5) * (big ? 0.12 : 0.5),
    };
  };
  return [
    ...Array.from({ length: BIG + SMALL }, (_, i) => make(i, i < BIG, false)),
    ...Array.from({ length: OUTER_BIG + OUTER_SMALL }, (_, i) => make(i, i < OUTER_BIG, true)),
  ];
}

// Whether a ball could be on screen. aim() once a frame, then sees() for each thing, with
// places in the space of the group they're in.
export function makeView() {
  const frustum = new THREE.Frustum();
  const matrix = new THREE.Matrix4();
  const ball = new THREE.Sphere();
  return {
    aim(camera, group) {
      camera.updateMatrixWorld();
      matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(group.matrixWorld);
      frustum.setFromProjectionMatrix(matrix);
    },
    sees(at, radius) {
      ball.center.copy(at);
      ball.radius = radius;
      return frustum.intersectsSphere(ball);
    },
  };
}

// Carries things round the belt, each tumbling by itself. groups: [{ shape, material,
// list }], where each thing in a list has the fields that layOut gives its rocks.
// view: the camera's, as in SurveyControls.
export function Drifting({ groups, center, view, still }) {
  const belt = useRef(null);
  const meshes = useRef([]);
  // Before the first frame, so the tints are part of the shader from the start.
  useLayoutEffect(() => {
    groups.forEach(({ list }, i) => {
      const mesh = meshes.current[i];
      list.forEach((rock, n) => mesh.setColorAt(n, rock.tint));
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    });
  }, [groups]);

  const time = useRef(0);
  const outside = useRef(1); // How much of the outer scatter is there.
  const work = useRef({
    matrix: new THREE.Matrix4(), at: new THREE.Vector3(), turn: new THREE.Quaternion(), size: new THREE.Vector3(),
    eye: new THREE.Vector3(), sight: new THREE.Line3(), near: new THREE.Vector3(), view: makeView(),
  }).current;

  useFrame(({ camera, controls }, delta) => {
    if (!still) time.current += Math.min(delta, 0.1);
    const { matrix, at, turn, size, eye, sight, near } = work;
    belt.current.worldToLocal(eye.copy(camera.position));
    work.view.aim(camera, belt.current);
    sight.start.copy(eye);
    const orbiting = view === "orbit";
    // Out of the way while choosing a plot, or it would hide the planet.
    outside.current = THREE.MathUtils.damp(outside.current, view === "survey" ? 0 : 1, 3, Math.min(delta, 0.1));
    const room = orbiting ? ROOM_ORBIT : view === "survey" ? ROOM_SURVEY : ROOM;
    if (!orbiting && view !== "survey" && controls) belt.current.worldToLocal(sight.end.copy(controls.target));
    else sight.end.copy(eye);
    groups.forEach(({ list }, i) => {
      const mesh = meshes.current[i];
      let shown = 0;
      for (const rock of list) {
        const angle = rock.angle + rock.speed * time.current;
        at.set(Math.cos(angle) * rock.far, rock.high, Math.sin(angle) * rock.far);
        if (!work.view.sees(at, rock.size * 1.3)) continue;
        sight.closestPointToPoint(at, true, near);
        const clear = THREE.MathUtils.smoothstep(near.distanceTo(at) - rock.size, room * 0.5, room) * (rock.outer ? outside.current : 1);
        if (clear < 0.01) continue;
        turn.setFromAxisAngle(rock.axis, rock.turn + rock.spin * time.current);
        mesh.setMatrixAt(shown, matrix.compose(at, turn, size.copy(rock.stretch).multiplyScalar(rock.size * clear)));
        mesh.setColorAt(shown, rock.tint);
        shown += 1;
      }
      mesh.count = shown;
      mesh.visible = shown > 0;
      mesh.instanceColor.needsUpdate = true;
      mesh.instanceMatrix.needsUpdate = true;
    });
  });

  return (
    <group ref={belt} position={center} quaternion={TILT}>
      {groups.map(({ shape, material, list }, i) => (
        <instancedMesh
          key={i}
          ref={(mesh) => {
            meshes.current[i] = mesh;
          }}
          args={[shape, material, list.length]}
          frustumCulled={false}
        />
      ))}
    </group>
  );
}

// fields: the clusters from the model. center: the planet's, in the space this is put in.
export default function DebrisBelt({ fields, center, view, still }) {
  const { shapes, rocks, material } = useMemo(() => {
    const parts = fields.flatMap(splitRocks).sort((a, b) => b.attributes.position.count - a.attributes.position.count);
    // Detail where it shows: rich shapes for the large rocks, plainer ones for the rest.
    const facets = (part) => part.attributes.position.count / 3;
    const big = parts.filter((part) => facets(part) <= 150).slice(0, BIG_SHAPES);
    const small = parts.filter((part) => facets(part) <= 62 && !big.includes(part)).slice(0, SMALL_SHAPES);
    const specks = parts.filter((part) => facets(part) <= 32 && !small.includes(part)).slice(0, SPECK_SHAPES);
    const all = [...big, ...small, ...(specks.length ? specks : small)];
    parts.filter((part) => !all.includes(part)).forEach((part) => part.dispose());
    const placed = layOut({ big: big.length, small: small.length, specks: all.length - big.length - small.length });
    return { shapes: all, rocks: all.map((_, i) => placed.filter((rock) => rock.shape === i)), material: sunlit(fields[0].material) };
  }, [fields]);
  useEffect(() => () => {
    shapes.forEach((shape) => shape.dispose());
    material.dispose();
  }, [shapes, material]);

  const groups = useMemo(() => shapes.map((shape, i) => ({ shape, material, list: rocks[i] })), [shapes, material, rocks]);
  return <Drifting groups={groups} center={center} view={view} still={still} />;
}
