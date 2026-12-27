"use client";

// Carries the rocks round the rocket on over the rest of the planet. Pebbles
// (SM_Env_Rocks_03 in the model) lie in loose gatherings with strays between them.
// Boulders (Rock_01 and on, Rock_Chunk_01 and on) stand alone or in twos and threes, and
// walkers have to go round them. The layout is the same for everyone, every time.

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { makeView, seededRandom } from "./DebrisBelt";
import { FLAG_SPOTS } from "./plots";

export const PEBBLES = /^SM_Env_Rocks_03/;
export const BOULDERS = /^Rock_(Chunk_)?\d+$/;

// Turn and turn about, for both sizes, the ones by the rocket included.
const TINTS = ["#e2c8a4", "#c9c9d1"].map((tint) => new THREE.Color(tint)); // Light tan, light grey.

const GATHERINGS = 90;
const PER_GATHERING = 5; // On average.
const STRAYS = 260;
const SPREAD = 0.075; // How far a gathering reaches, in radians.
// How much bigger than the ones by the rocket, which are too small to see from orbit.
const SMALL = [1, 2.2];
const BIG = [2.4, 3.6];
const BIG_SHARE = 0.14;

const BOULDER_SPOTS = 144;
const BOULDER_SIZE = [0.9, 2.5]; // Next to the ones by the rocket.
const BOULDER_FLAG_ROOM = 1.1; // Room for the astronauts beside a flag, too.
const BOULDER_GAP = 0.55;
const BOULDER_CAMP = 3.4;

const CAMP = 2.7; // The rocket and base have their own.
const FLAG_ROOM = 0.3;
const LOWEST = 6.55; // The planet's radius at its flattest.
const TALLEST = 0.4;

const UP = new THREE.Vector3(0, 1, 0);

// The ground straight below (or above) a direction from the planet's centre.
function makeGround(planet, matrix) {
  const center = new THREE.Vector3().setFromMatrixPosition(matrix);
  const ground = new THREE.Mesh(planet.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  ground.matrixWorld.copy(matrix);
  const flags = FLAG_SPOTS.map((spot) => new THREE.Vector3(...spot).applyMatrix4(matrix));
  const ray = new THREE.Raycaster();
  return {
    center,
    nearFlag: (at, room) => flags.some((flag) => flag.distanceTo(at) < room),
    under(way) {
      ray.set(center.clone().addScaledVector(way, 12), way.clone().negate());
      const [hit] = ray.intersectObject(ground);
      if (!hit) return null;
      const slope = hit.face.normal.clone().transformDirection(matrix);
      if (slope.dot(way) < 0) slope.negate();
      return { at: hit.point, slope };
    },
  };
}

function anyDirection(random) {
  const y = random() * 2 - 1;
  const angle = random() * 2 * Math.PI;
  const flat = Math.sqrt(1 - y * y);
  return new THREE.Vector3(Math.cos(angle) * flat, y, Math.sin(angle) * flat);
}

const standing = (slope, turned) =>
  new THREE.Quaternion().setFromUnitVectors(UP, slope).multiply(new THREE.Quaternion().setFromAxisAngle(UP, turned));

function layPebbles(ground) {
  const random = seededRandom(80);
  const anywhere = () => anyDirection(random);
  const list = [];

  const drop = (way, big) => {
    const hit = ground.under(way);
    if (!hit || hit.at.length() < CAMP) return; // The camp is at the file's own origin.
    if (ground.nearFlag(hit.at, FLAG_ROOM)) return;
    const [least, most] = big ? BIG : SMALL;
    list.push({
      at: hit.at,
      way,
      turn: standing(hit.slope, random() * 2 * Math.PI),
      size: least + random() * (most - least),
      tint: TINTS[list.length % 2],
    });
  };

  for (let i = 0; i < STRAYS; i++) drop(anywhere(), random() < BIG_SHARE);
  for (let i = 0; i < GATHERINGS; i++) {
    const middle = anywhere();
    const many = 2 + Math.floor(random() * (PER_GATHERING * 2 - 3));
    for (let n = 0; n < many; n++) {
      // Thickest in the middle, with at most one big one there.
      const away = anywhere().multiplyScalar(SPREAD * random());
      drop(n === 0 ? middle : middle.clone().add(away).normalize(), n === 0 && random() < 0.4);
    }
  }
  return list;
}

// One list for each kind of boulder.
function layBoulders(ground, kinds, taken) {
  const random = seededRandom(1980);
  const lists = Array.from({ length: kinds }, () => []);
  const placed = [...taken];
  let next = 0;
  const stand = (way, scale) => {
    const hit = ground.under(way);
    if (!hit || hit.at.length() < BOULDER_CAMP || ground.nearFlag(hit.at, BOULDER_FLAG_ROOM)) return false;
    if (placed.some((other) => other.distanceTo(hit.at) < BOULDER_GAP)) return false;
    placed.push(hit.at);
    const [least, most] = BOULDER_SIZE;
    lists[next % kinds].push({
      at: hit.at,
      way,
      turn: standing(hit.slope, random() * 2 * Math.PI),
      size: (least + random() ** 1.6 * (most - least)) * scale,
      tint: TINTS[(next + Math.floor(next / kinds)) % 2], // So each shape comes in both.
    });
    next += 1;
    return true;
  };
  for (let spot = 0, tries = 0; spot < BOULDER_SPOTS && tries < 2000; tries++) {
    const middle = anyDirection(random);
    if (!stand(middle, 1)) continue;
    spot += 1;
    const company = random() < 0.35 ? 1 + Math.floor(random() * 2) : 0;
    for (let n = 0; n < company; n++) {
      stand(middle.clone().add(anyDirection(random).multiplyScalar(0.13)).normalize(), 0.7);
    }
  }
  return lists;
}

// Where something in the model is, in the file's space.
function poseOf(o) {
  const pose = new THREE.Matrix4();
  for (; o.parent; o = o.parent) {
    o.updateMatrix();
    pose.premultiply(o.matrix);
  }
  return pose;
}

// A boulder as it sits in the model, sunk in just as deep, but on level ground.
function levelled(source, ground) {
  const pose = poseOf(source);
  const middle = new THREE.Vector3().setFromMatrixPosition(pose);
  const { at, slope } = ground.under(middle.clone().sub(ground.center).normalize());
  const shape = source.geometry.clone().applyMatrix4(pose);
  shape.translate(-at.x, -at.y, -at.z);
  shape.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(slope, UP));
  if (pose.determinant() < 0 && shape.index) {
    // Mirrored in the file, which turns it inside out.
    const corners = shape.index.array;
    for (let i = 0; i < corners.length; i += 3) [corners[i], corners[i + 1]] = [corners[i + 1], corners[i]];
  }
  return { shape, at };
}

// Many copies of one shape. Only the ones on screen, this side of the horizon, are drawn.
function Scatter({ shape, material, list, center, obstacles }) {
  const mesh = useRef(null);
  const work = useRef({
    eye: new THREE.Vector3(), toEye: new THREE.Vector3(), size: new THREE.Vector3(),
    view: makeView(), placed: new THREE.Matrix4(), last: new THREE.Matrix4(),
  }).current;

  useEffect(() => {
    const it = mesh.current;
    // Copies come and go, so never rule them all out at once.
    it.boundingSphere = new THREE.Sphere(center.clone(), 12);
    it.setColorAt(0, TINTS[0]); // So that it's drawn as something with colours from the start.
    obstacles?.add(it);
    return () => obstacles?.delete(it);
  }, [center, obstacles, list]);

  useFrame(({ camera }) => {
    const { eye, toEye, size, view, placed, last } = work;
    view.aim(camera, mesh.current);
    placed.multiplyMatrices(camera.matrixWorldInverse, mesh.current.matrixWorld);
    if (placed.equals(last)) return; // Nothing has moved.
    last.copy(placed);
    mesh.current.worldToLocal(eye.copy(camera.position));
    const high = Math.max(eye.distanceTo(center), LOWEST);
    const horizon = Math.cos(Math.acos(LOWEST / high) + Math.acos(LOWEST / (LOWEST + TALLEST)));
    toEye.copy(eye).sub(center).normalize();
    let shown = 0;
    for (const rock of list) {
      if (rock.way.dot(toEye) < horizon || !view.sees(rock.at, 0.5)) continue;
      mesh.current.setMatrixAt(shown, placed.compose(rock.at, rock.turn, size.setScalar(rock.size)));
      mesh.current.setColorAt(shown, rock.tint);
      shown += 1;
    }
    mesh.current.count = shown;
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
  });

  return <instancedMesh ref={mesh} args={[shape, material, list.length]} frustumCulled={false} castShadow receiveShadow />;
}

// pebbles, boulders: the ones in the model. matrix: the planet's, in the same space. obstacles: a Set to keep what walkers can't pass through.
export default function GroundRocks({ pebbles, boulders, planet, matrix, obstacles }) {
  const { center, kinds } = useMemo(() => {
    const ground = makeGround(planet, matrix);
    const made = [];
    const [pebble] = pebbles;
    if (pebble) {
      // The size they are in the model, less this one's own scaling.
      let scale = 1;
      for (let o = pebble.parent; o; o = o.parent) scale *= o.scale.x;
      made.push({ shape: pebble.geometry.clone().scale(scale, scale, scale), list: layPebbles(ground) });
    }
    const level = boulders.map((source) => levelled(source, ground));
    const lists = layBoulders(ground, boulders.length, level.map(({ at }) => at));
    level.forEach(({ shape }, i) => made.push({ shape, list: lists[i], solid: true }));
    return { center: ground.center, kinds: made.filter(({ list }) => list.length) };
  }, [pebbles, boulders, planet, matrix]);
  useEffect(() => () => kinds.forEach(({ shape }) => shape.dispose()), [kinds]);

  const material = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 1 }), []);
  useEffect(() => () => material.dispose(), [material]);
  // The ones in the model, to match.
  useEffect(() => {
    const paints = TINTS.map((color) => new THREE.MeshStandardMaterial({ roughness: 1, color }));
    const before = [pebbles, boulders].flatMap((rocks) =>
      rocks.map((rock, i) => {
        const was = rock.material;
        rock.material = paints[i % 2];
        return () => {
          rock.material = was;
        };
      }),
    );
    return () => {
      before.forEach((restore) => restore());
      paints.forEach((paint) => paint.dispose());
    };
  }, [pebbles, boulders]);

  return kinds.map(({ shape, list, solid }) => (
    <Scatter key={shape.uuid} shape={shape} material={material} list={list} center={center} obstacles={solid ? obstacles : null} />
  ));
}
