"use client";

// Plants growing all over the planet, made from the few standing by the rocket. Any mesh
// in the model with "Plant" in its name can grow; LOOKS says how each kind is used.
//
// Fields are wide drifts of one light plant. Patches are small mixed beds. Clumps are one
// showpiece with a little company. The layout is the same for everyone, every time.

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { makeView, seededRandom } from "./DebrisBelt";
import { FLAG_SPOTS } from "./plots";

export const PLANT = /Plant/;

// size: how much bigger than the ones by the rocket. reach: how near the camera has to be
// before it's drawn, so that the detailed ones cost nothing from far away.
const ALWAYS = 99;
const NEAR = 7.5;
const CLOSE = 6;
const BRIGHTEN = 1.7; // They were made for a lighter place than this.
const LOOKS = {
  Plant_Grass_Flower_03: { size: 2.7, reach: ALWAYS },
  Plant_Tall_01: { size: 1.7, reach: ALWAYS },
  Plant_Kelp_06: { size: 3.6, reach: NEAR },
  Plant_Grass_Flower_02: { size: 2, reach: NEAR },
  Plant_Tall_03: { size: 1.6, reach: NEAR },
  Plant_Grass_Flower_01: { size: 2.2, reach: CLOSE },
  Plant_Kelp_04: { size: 2.6, reach: CLOSE },
  Plant_Flower_01: { size: 2.2, reach: CLOSE },
  Plant_Bulb_01: { size: 1.6, reach: CLOSE },
  Plant_Bulb_02: { size: 1.7, reach: CLOSE },
  Plant_Flower_Large_Pod_01: { size: 2.2, reach: CLOSE },
  Plant_Flower_Large_Pod_02: { size: 2.6, reach: CLOSE },
  Plant_Spikey_01: { size: 1.4, reach: CLOSE },
  Plant_Spikey_02: { size: 1.1, reach: CLOSE },
  Plant_Succulent_Large_01: { size: 3.6, reach: CLOSE },
  SM_Env_Plant_Flower_Large_02: { size: 1.7, reach: CLOSE },
};
// main: most of a field. extra: dotted through it.
const FIELDS = [
  { main: "Plant_Grass_Flower_03", extra: "Plant_Grass_Flower_02" },
  { main: "Plant_Tall_01", extra: "Plant_Tall_03" },
  { main: "Plant_Grass_Flower_03", extra: "Plant_Kelp_06" },
  { main: "Plant_Tall_01", extra: "Plant_Flower_01" },
];
const PATCHES = [
  ["Plant_Bulb_01", "Plant_Bulb_02", "Plant_Tall_01"],
  ["Plant_Flower_01", "Plant_Grass_Flower_02", "Plant_Grass_Flower_03"],
  ["Plant_Kelp_04", "Plant_Kelp_06", "Plant_Tall_03"],
  ["Plant_Flower_Large_Pod_01", "Plant_Grass_Flower_01", "Plant_Grass_Flower_03"],
];
const CLUMPS = [
  ["Plant_Spikey_01", "Plant_Grass_Flower_03"],
  ["Plant_Flower_Large_Pod_02", "Plant_Tall_01"],
  ["Plant_Spikey_02", "Plant_Tall_01"],
  ["Plant_Succulent_Large_01", "Plant_Grass_Flower_03"],
  ["SM_Env_Plant_Flower_Large_02", "Plant_Tall_01"],
  ["Plant_Bulb_01", "Plant_Grass_Flower_03"],
];
const FIELD_COUNT = 11;
const FIELD_PLANTS = 62;
const PATCH_COUNT = 18;
const PATCH_PLANTS = 11;
const CLUMP_COUNT = 40;

const CAMP = 3.1; // Leaves the rocket and base, and the plants placed there by hand, alone.
const FLAG_ROOM = 0.42; // And a clear circle around where each plot's flag stands.
const LOWEST = 6.55; // The planet's radius at its flattest.
const TALLEST = 0.4;

function layOut({ planet, matrix, kinds }) {
  const random = seededRandom(33);
  const center = new THREE.Vector3().setFromMatrixPosition(matrix);
  const ground = new THREE.Mesh(planet.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  ground.matrixWorld.copy(matrix);
  const flags = FLAG_SPOTS.map((spot) => new THREE.Vector3(...spot).applyMatrix4(matrix));
  const ray = new THREE.Raycaster();
  const lists = Object.fromEntries(kinds.map((kind) => [kind, []]));

  const grow = (kind, way, scale = 1) => {
    if (!lists[kind]) return; // Not in this export.
    ray.set(center.clone().addScaledVector(way, 12), way.clone().negate());
    const [hit] = ray.intersectObject(ground);
    if (!hit) return;
    if (hit.point.length() < CAMP) return; // The camp is at the file's own origin.
    if (flags.some((flag) => flag.distanceTo(hit.point) < FLAG_ROOM)) return;
    // Mostly straight up, leaning a little with the slope.
    const slope = hit.face.normal.clone().transformDirection(matrix);
    if (slope.dot(way) < 0) slope.negate();
    const up = way.clone().lerp(slope, 0.4).normalize();
    const size = LOOKS[kind].size * scale * (0.75 + random() * 0.5);
    const turn = new THREE.Quaternion()
      .setFromUnitVectors(new THREE.Vector3(0, 1, 0), up)
      .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), random() * 2 * Math.PI));
    lists[kind].push({ at: hit.point, way: way.clone(), turn, size });
  };
  // Spots spread evenly over the planet, shuffled about so they don't look it.
  const spots = (count, offset) =>
    Array.from({ length: count }, (_, i) => {
      const y = 1 - (2 * (i + 0.5)) / count;
      const angle = i * 2.399963 + offset;
      const flat = Math.sqrt(1 - y * y);
      const jitter = () => (random() - 0.5) * 0.5;
      return new THREE.Vector3(Math.cos(angle) * flat + jitter(), y + jitter(), Math.sin(angle) * flat + jitter()).normalize();
    });
  // A direction this far (in radians) from another, round to one side.
  const beside = (way, away, angle) => {
    const a = new THREE.Vector3(0, 1, 0).cross(way);
    if (a.lengthSq() < 0.01) a.set(1, 0, 0);
    a.normalize();
    const b = way.clone().cross(a);
    return way.clone().addScaledVector(a, Math.cos(angle) * away).addScaledVector(b, Math.sin(angle) * away).normalize();
  };

  spots(FIELD_COUNT, 0.4).forEach((middle, f) => {
    const { main, extra } = FIELDS[f % FIELDS.length];
    const reach = 0.105 + random() * 0.05;
    const long = 1.2 + random() * 0.8; // Drifts are longer than they are wide.
    const lie = random() * Math.PI;
    for (let i = 0; i < FIELD_PLANTS; i++) {
      const out = reach * ((i + random()) / FIELD_PLANTS) ** 0.62;
      const angle = i * 2.399963 + random() * 0.7;
      const x = Math.cos(angle) * out * long;
      const z = Math.sin(angle) * out;
      const place = beside(middle, Math.hypot(x, z), Math.atan2(z, x) + lie);
      grow(i % 7 === 3 ? extra : main, place, 1.1 - (out / reach) * 0.35);
    }
  });
  spots(PATCH_COUNT, 1.9).forEach((middle, p) => {
    const mix = PATCHES[p % PATCHES.length];
    for (let i = 0; i < PATCH_PLANTS; i++) {
      grow(mix[i % mix.length], beside(middle, 0.075 * Math.sqrt((i + 0.5) / PATCH_PLANTS) + random() * 0.012, i * 2.399963));
    }
  });
  spots(CLUMP_COUNT, 4.1).forEach((middle, c) => {
    const [star, friend] = CLUMPS[c % CLUMPS.length];
    grow(star, middle, 1.15);
    const friends = 1 + Math.floor(random() * 3);
    for (let i = 0; i < friends; i++) grow(friend, beside(middle, 0.035 + random() * 0.04, random() * 2 * Math.PI), 0.8);
  });
  return lists;
}

// sources: the plants standing in the model. matrix: the planet's, in the same space.
export default function Plants({ sources, planet, matrix }) {
  const groups = useMemo(() => {
    const known = sources.filter((source) => LOOKS[source.name]);
    const lists = layOut({ planet, matrix, kinds: known.map((source) => source.name) });
    return known.map((source) => {
      // Upright and life-sized, as it stands in the model, but at its own foot.
      const shape = source.geometry.clone();
      const pose = new THREE.Matrix4();
      for (let o = source; o.parent; o = o.parent) {
        o.updateMatrix();
        pose.premultiply(o.matrix);
      }
      shape.applyMatrix4(pose.setPosition(0, 0, 0));
      const material = source.material.clone();
      material.color.multiplyScalar(BRIGHTEN);
      return { shape, material, list: lists[source.name], reach: LOOKS[source.name].reach };
    });
  }, [sources, planet, matrix]);
  useEffect(() => () => {
    groups.forEach(({ shape, material }) => {
      shape.dispose();
      material.dispose();
    });
  }, [groups]);
  const center = useMemo(() => new THREE.Vector3().setFromMatrixPosition(matrix), [matrix]);

  const group = useRef(null);
  const meshes = useRef([]);
  const work = useRef({
    eye: new THREE.Vector3(), toEye: new THREE.Vector3(), view: makeView(), last: new THREE.Matrix4(), size: new THREE.Vector3(), matrix: new THREE.Matrix4(),
  }).current;

  // Only what's this side of the horizon is drawn: a third of them from orbit, and just
  // the ones nearby from the ground.
  useFrame(({ camera }) => {
    const { eye, last, size, view, matrix: placed } = work;
    group.current.worldToLocal(eye.copy(camera.position));
    view.aim(camera, group.current);
    // Nothing to do while neither the camera nor the planet moves.
    placed.multiplyMatrices(camera.matrixWorldInverse, group.current.matrixWorld);
    if (placed.equals(last)) return;
    last.copy(placed);
    const high = Math.max(eye.distanceTo(center), LOWEST);
    const horizon = Math.cos(Math.acos(LOWEST / high) + Math.acos(LOWEST / (LOWEST + TALLEST)));
    const toEye = work.toEye.copy(eye).sub(center).normalize();
    groups.forEach(({ list, reach }, i) => {
      const mesh = meshes.current[i];
      let shown = 0;
      for (const plant of list) {
        if (plant.way.dot(toEye) < horizon || !view.sees(plant.at, 0.6)) continue;
        const near = 1 - THREE.MathUtils.smoothstep(eye.distanceTo(plant.at), reach * 0.78, reach);
        if (near < 0.01) continue;
        mesh.setMatrixAt(shown, placed.compose(plant.at, plant.turn, size.setScalar(plant.size * near)));
        shown += 1;
      }
      mesh.count = shown;
      mesh.visible = shown > 0;
      mesh.instanceMatrix.needsUpdate = true;
    });
  });

  return (
    <group ref={group}>
      {groups.map(({ shape, material, list }, i) => (
        <instancedMesh
          key={i}
          ref={(mesh) => {
            meshes.current[i] = mesh;
          }}
          args={[shape, material, Math.max(1, list.length)]}
          frustumCulled={false}
          receiveShadow
        />
      ))}
    </group>
  );
}
