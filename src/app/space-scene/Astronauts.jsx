"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { FLAG_SPOTS, plotAt } from "./plots";
import { flagAxes } from "./ClaimFlags";
import { CLICK_SLOP_PX } from "./PlotPlanet";
import { SUITS, TRIMS } from "@/lib/spaceCrewCore.mjs";

const HEIGHT = 0.8; // About as tall as a flag.
const MODEL_HEIGHT = 1; // In the file's own units.
const SPACING = 0.8; // Between neighbours sharing a plot.
const PER_ROW = 4;
const DRIFT = 0.18;
const EMOTE_SECONDS = 1.6;

// Emotes that play a clip from the file, found by a word in its name. times: how often
// the clip repeats. ground: done standing on the planet instead of floating. only: the
// bone whose limb the clip moves, while the rest of the body floats on.
const CLIPS = {
  wave: { find: /wav/i, times: 2, only: /^shoulder\.?R/ },
  dance: { find: /dance/i, times: 1, ground: true },
  walk: { find: /walk/i, ground: true, pace: 1.3 },
  stand: { find: /stand/i, ground: true },
};
const TRICKS = new Set(["flip", "twirl", "boost"]); // Done by moving the whole body.
const FLOAT = /float/i;
const WALK_SPEED = 0.46; // Units a second. A plot is about 1.5 across.
const BACK_SPEED = 0.35;
const TURN_SPEED = 2.2; // Radians a second.
const REACH = 0.26; // How close to a rock they can get.
const LEAN_BACK = 0.42; // The floating clip leans far forward. This lifts the face to the viewer.
// The walk bounds, as in low gravity. He's in the air for the middle of each bound, and
// there are two in the clip, the first centred on the time below. In seconds.
const BOUND = 42.5 / 30;
const BOUND_TOP = 26.25 / 30;
const HANG = 0.32; // Either side of the top, as a share of a bound.
const midAir = (time) => {
  const from = (((time - BOUND_TOP) / BOUND) % 1 + 1) % 1;
  return Math.min(from, 1 - from) < HANG;
};
const SOLES = 0.02; // How far the clips' feet hang above the model's zero.

// The model is painted from one texture: eight strips, left to right. Each astronaut
// gets a tiny texture of its own with the chosen colours in the same places.
function makePaint(suit, trim) {
  const strips = [
    new THREE.Color(suit).multiplyScalar(0.8), // pack and helmet shell
    "#1a1a1a", // visor
    "#ffbf01", // boot straps and fittings
    trim, // cuffs
    suit, // upper suit
    suit, // legs
    "#333333", // hoses, gloves and boots
    trim, // soles and pack lights
  ];
  const data = new Uint8Array(strips.length * 4);
  strips.forEach((strip, i) => {
    const hex = new THREE.Color(strip).getHex();
    data.set([hex >> 16, (hex >> 8) & 255, hex & 255, 255], i * 4);
  });
  const texture = new THREE.DataTexture(data, strips.length, 1);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

// The same everywhere for the same person, from 0 to 1.
function personal(id, salt) {
  let hash = 2166136261;
  for (const letter of id + salt) hash = Math.imul(hash ^ letter.charCodeAt(0), 16777619);
  return ((hash >>> 0) % 1000) / 1000;
}

// Places beside a plot's flag: left, right, further left, further right, then a row
// behind. Side to side and front to back, in scene units.
function placeFor(rank) {
  const inRow = rank % PER_ROW;
  const step = Math.floor(inRow / 2) + 1;
  return { side: (inRow % 2 ? 1 : -1) * step * SPACING, depth: 0.4 - Math.floor(rank / PER_ROW) * SPACING };
}

// The planet underfoot. Directions are from its centre, in the space the scene is in.
function readGround(planet, planetMatrix) {
  const mesh = new THREE.Mesh(planet.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const scale = new THREE.Vector3().setFromMatrixScale(planetMatrix).x;
  const toLocal = planetMatrix.clone().invert();
  const center = new THREE.Vector3().setFromMatrixPosition(planetMatrix);
  const ray = new THREE.Raycaster();
  // The same direction in the planet's own space, which plots are kept in, and back.
  const toPlanet = (direction, out) => out.copy(direction).add(center).applyMatrix4(toLocal).normalize();
  const fromPlanet = (place, out) => out.fromArray(place).applyMatrix4(planetMatrix).sub(center).normalize();
  const height = (direction) => {
    const way = toPlanet(direction, ray.ray.direction);
    ray.ray.origin.copy(way).multiplyScalar(10);
    way.negate();
    const [hit] = ray.intersectObject(mesh);
    return hit ? hit.point.length() * scale : null;
  };
  return { height, toPlanet, fromPlanet };
}

// Whether something solid is just ahead, at knee or waist height. In world space.
const feeler = new THREE.Raycaster();
function somethingAhead(solids, feet, up, way) {
  feeler.far = REACH;
  return [0.16, 0.42].some((height) => {
    feeler.set(feeler.ray.origin.copy(feet).addScaledVector(up, height), way);
    return feeler.intersectObjects(solids, false).length > 0;
  });
}

// The part of a clip that moves one limb: a bone and everything beyond it.
function limbOnly(clip, model, start) {
  const limb = new Set();
  model.traverse((o) => {
    if (o.isBone && start.test(o.name)) o.traverse((part) => limb.add(part.name));
  });
  if (!limb.size) return clip;
  const tracks = clip.tracks.filter((track) => limb.has(THREE.PropertyBinding.parseTrackName(track.name).nodeName));
  return new THREE.AnimationClip(clip.name, clip.duration, tracks);
}

const ease = (t) => t * t * (3 - 2 * t);

// Face is the sheet behind the glass that takes a photo; Helmet_Face is the glass.
const partOf = (mesh) => ({ Face: "face", Helmet_Face: "glass" })[mesh.name] ?? "suit";

// Where the close-up camera looks: the helmet window, in the standing astronaut's space.
const WINDOW = new THREE.Vector3(0.015, 0.53, 0.09).multiplyScalar(HEIGHT / MODEL_HEIGHT);

function Astronaut({ url, person, rank, ground, solids, planetMatrix, north, still, focus, control, onPlot, onSelect }) {
  const { scene, animations } = useGLTF(url, "/draco/");
  const outer = useRef(null);
  const body = useRef(null);
  const target = useRef(null);
  const started = useRef({ seen: person.emote?.at ?? 0, at: -Infinity, name: null });

  const { model, materials, mixer, moves } = useMemo(() => {
    const copy = clone(scene);
    const made = {};
    // The file has a light in the helmet. One each would slow the whole scene down, and
    // the face is made to glow a little instead.
    copy.getObjectsByProperty("isLight", true).forEach((light) => light.removeFromParent());
    copy.traverse((o) => {
      if (!o.isMesh) return;
      const part = partOf(o);
      o.castShadow = part === "suit";
      made[part] ??= o.material.clone();
      o.material = made[part];
      if (part === "face") {
        o.visible = false; // Until there's a photo.
        Object.assign(o.material, { transparent: false, opacity: 1, depthWrite: true, roughness: 1 });
      }
      // Its outline moves with the bones, which the automatic check doesn't follow.
      o.frustumCulled = false;
    });
    const mix = new THREE.AnimationMixer(copy);
    const moves = {};
    for (const [name, { find, only }] of Object.entries(CLIPS)) {
      const clip = animations.find((c) => find.test(c.name));
      if (!clip) continue;
      // Each needs a clip of its own: stand and walk share one.
      const action = mix.clipAction(only ? limbOnly(clip, copy, only) : clip.clone());
      action.timeScale = 0; // Its time and weight are set by hand, every frame.
      action.setEffectiveWeight(0).play();
      moves[name] = { action, length: clip.duration, amount: 0, time: 0 };
    }
    // What they do the rest of the time.
    const floating = animations.find((c) => FLOAT.test(c.name)) ?? animations[0];
    if (floating) {
      const action = mix.clipAction(floating);
      action.play();
      action.time = personal(person.id, "clip") * floating.duration;
    }
    return { model: copy, materials: made, mixer: mix, moves };
  }, [scene, animations, person.id]);

  useEffect(() => {
    const paint = makePaint(SUITS[person.suit], TRIMS[person.trim]);
    for (const material of [materials.suit, materials.glass]) {
      if (!material) continue;
      material.map = paint;
      material.needsUpdate = true;
    }
    return () => paint.dispose();
  }, [materials, person.suit, person.trim]);

  // Their photo, behind the glass. Without one the glass is dark and solid.
  useEffect(() => {
    const { face, glass } = materials;
    if (!face || !glass) return undefined;
    const show = (texture) => {
      Object.assign(face, { map: texture, emissiveMap: texture, emissiveIntensity: 0.75, needsUpdate: true });
      face.color.set("#808080");
      face.emissive.set(texture ? "#ffffff" : "#000000");
      Object.assign(glass, {
        transparent: Boolean(texture), opacity: texture ? 0.16 : 1, depthWrite: !texture, needsUpdate: true,
      });
      model.traverse((o) => {
        if (o.isMesh && partOf(o) === "face") o.visible = Boolean(texture);
      });
    };
    show(null); // The file's own glass is see-through.
    let texture = null;
    let stopped = false;
    if (person.face) {
      new THREE.TextureLoader().load(person.face, (loaded) => {
        if (stopped) {
          loaded.dispose();
          return;
        }
        texture = loaded;
        texture.flipY = false; // The way .glb files count.
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 4;
        show(texture);
      }, undefined, () => {}); // Not there any more: the glass stays dark.
    }
    return () => {
      stopped = true;
      show(null);
      texture?.dispose();
    };
  }, [materials, model, person.face]);
  useEffect(
    () => () => {
      mixer.stopAllAction();
      Object.values(materials).forEach((material) => material.dispose());
      model.traverse((o) => o.isSkinnedMesh && o.skeleton.dispose());
    },
    [mixer, materials, model],
  );

  // An emote plays when it first arrives, whatever the other person's clock says.
  const emoteAt = person.emote?.at ?? 0;
  useEffect(() => {
    if (emoteAt === started.current.seen) return;
    started.current = { seen: emoteAt, at: performance.now(), name: person.emote?.name };
  }, [emoteAt, person.emote]);

  const spot = useMemo(() => {
    const { up, east, face } = flagAxes(person.plot, north);
    const scale = new THREE.Vector3().setFromMatrixScale(planetMatrix).x;
    return { ground: new THREE.Vector3(...FLAG_SPOTS[person.plot]), up, east, face, scale };
  }, [person.plot, north, planetMatrix]);
  const quirks = useMemo(
    () => ({ sway: personal(person.id, "sway") * 6, bob: personal(person.id, "bob") * 6 }),
    [person.id],
  );
  const work = useMemo(
    () => ({
      center: new THREE.Vector3().setFromMatrixPosition(planetMatrix),
      at: null, far: 0, heading: null, moving: 0, plot: null, tall: 0, world: new THREE.Vector3(), way: new THREE.Vector3(),
      axis: new THREE.Vector3(), skyward: new THREE.Vector3(), waist: new THREE.Vector3(0, HEIGHT * 0.35, 0), want: new THREE.Vector3(), up: new THREE.Vector3(), side: new THREE.Vector3(),
      front: new THREE.Vector3(), basis: new THREE.Matrix4(), turn: new THREE.Quaternion(),
    }),
    [planetMatrix],
  );

  // One step of walking: your own astronaut goes where you steer, anyone else's walks to
  // where their browser last said they were.
  const roam = (dt) => {
    const theirs = control ? null : ground.fromPlanet(person.place, work.want);
    if (!work.at) {
      // Walking from the very first moment: start by the flag.
      const start = theirs ?? work.want.copy(spot.ground).applyMatrix4(planetMatrix).sub(work.center).normalize();
      work.at = start.clone().setLength(ground.height(start) - SOLES);
      outer.current.position.copy(work.at).add(work.center);
    }
    let length = work.at.length();
    const at = work.at.normalize();
    if (!work.heading) {
      // Set off the way the camera is looking, so forward is away from you.
      const eye = outer.current.parent.worldToLocal(work.way.copy(cameraRef.current.position));
      work.heading = at.clone().setLength(length).add(work.center).sub(eye);
    }
    const { heading } = work;
    let step = 0;
    const flying = moves.walk?.amount > 0.5 && midAir(moves.walk.time);
    if (control) {
      const held = (way) => (control.held.has(way) ? 1 : 0);
      heading.applyAxisAngle(at, (held("left") - held("right")) * TURN_SPEED * dt);
      // Letting go halfway through a bound still carries them to where it lands.
      const along = held("forward") - held("back") || (flying ? work.moving : 0);
      step = along * (along > 0 ? WALK_SPEED : BACK_SPEED) * dt;
    } else {
      const gap = at.angleTo(theirs) * length;
      if (gap > 0.02) {
        heading.copy(theirs).sub(at);
        // Fast enough to be there around when the next news comes.
        step = Math.min(gap, THREE.MathUtils.clamp(gap / 3, WALK_SPEED * 0.6, 6) * dt);
      }
    }
    heading.addScaledVector(at, -heading.dot(at)).normalize();
    if (control && step) {
      const { matrixWorld } = outer.current.parent;
      const way = work.way.copy(heading).multiplyScalar(Math.sign(step)).transformDirection(matrixWorld);
      const up = work.skyward.copy(at).transformDirection(matrixWorld);
      if (somethingAhead(solids(), outer.current.getWorldPosition(work.world), up, way)) step = 0;
    }
    if (step || !flying) work.moving = Math.sign(step);
    if (step) {
      work.axis.crossVectors(at, heading).normalize();
      at.applyAxisAngle(work.axis, step / length).normalize();
      heading.applyAxisAngle(work.axis, step / length);
    }
    // Up and down with the ground, and gently down onto it at first.
    const floor = ground.height(at);
    if (floor) length = THREE.MathUtils.damp(length, floor - SOLES, 9, dt);
    if (control) {
      const here = ground.toPlanet(at, work.want);
      control.place = here.toArray().map((n) => Math.round(n * 1e4) / 1e4);
      const plot = plotAt(here);
      if (plot !== work.plot) {
        work.plot = plot;
        onPlot(plot);
      }
    }
    at.setLength(length);
  };
  const cameraRef = useRef(null);

  useFrame(({ camera }, delta) => {
    cameraRef.current = camera;
    const dt = Math.min(delta, 0.1);
    const seconds = still ? 0 : Date.now() / 1000;
    const roaming = Boolean(control || person.place);
    if (roaming) roam(dt);
    else {
      work.heading = null;
      work.moving = 0;
      work.plot = null;
    }

    const { name: emoting, at: startedAt } = started.current;
    const since = (performance.now() - startedAt) / 1000;
    const lasts = moves[emoting] ? moves[emoting].length * CLIPS[emoting].times : EMOTE_SECONDS;
    const played = since / lasts;
    // On the way somewhere, only what can be done on the move carries on.
    const busy = roaming ? work.moving !== 0 : work.far > 0.15;
    const move = played < 1 && !still && !(CLIPS[emoting]?.ground && busy) ? emoting : null;
    const footing = !roaming || move === "dance" ? null : work.moving ? "walk" : "stand";

    // Every clip fades in and out, so changing your mind halfway never jumps.
    let blend = 0;
    let landed = 0;
    for (const [name, m] of Object.entries(moves)) {
      const on = name === footing || (name === move && since < lasts - 0.4);
      if (on && m.amount < 0.02) m.time = 0;
      m.amount = THREE.MathUtils.damp(m.amount, on ? 1 : 0, name === "walk" || name === "stand" ? 10 : 7, dt);
      const backwards = name === "walk" && work.moving < 0 ? -1 : 1;
      m.time = (m.time + backwards * dt * (CLIPS[name].pace ?? 1) + m.length) % m.length;
      m.action.time = m.time;
      if (!CLIPS[name].only) blend += m.amount;
      if (CLIPS[name].ground) landed += m.amount;
    }
    landed = Math.min(1, landed);
    // The floating keeps its full weight, and the others are weighed against it. A clip
    // for one limb is weighed against all of those together.
    const against = (amount, others) => (others * amount) / Math.max(0.001, 1 - amount);
    let whole = 1;
    for (const [name, m] of Object.entries(moves)) {
      if (CLIPS[name].only) continue;
      const weight = m.amount / Math.max(0.001, 1 - blend);
      m.action.setEffectiveWeight(weight);
      whole += weight;
    }
    for (const [name, m] of Object.entries(moves)) {
      if (CLIPS[name].only) m.action.setEffectiveWeight(against(m.amount, whole));
    }
    // Held still for people who prefer less motion, but always in the floating pose.
    mixer.update(still && !roaming ? 0 : dt);

    const loose = 1 - landed; // Feet on the ground don't drift.
    if (!roaming) {
      // Where to be: a place of their own by the flag, drifting, off the ground.
      const place = placeFor(rank);
      const side = place.side + loose * DRIFT * Math.sin(seconds * 0.31 + quirks.sway);
      const depth = place.depth + loose * DRIFT * Math.cos(seconds * 0.23 + quirks.sway);
      const lift = 0.45 + 0.14 * Math.sin(seconds * 0.8 + quirks.bob);
      const { ground: foot, up, east, face, scale } = spot;
      work.want
        .copy(foot)
        .addScaledVector(east, side / scale)
        .addScaledVector(face, depth / scale)
        .addScaledVector(up, lift / scale)
        .applyMatrix4(planetMatrix)
        .sub(work.center);
      if (landed > 0.01) {
        const length = ground.height(work.want);
        if (length) work.want.setLength(THREE.MathUtils.lerp(work.want.length(), length - SOLES, landed));
      }

      // Going to another plot follows the curve of the planet, never through it.
      if (!work.at) work.at = work.want.clone();
      else {
        const k = still ? 1 : 1 - Math.exp(-(2.2 + 8 * landed) * dt);
        const far = work.at.angleTo(work.want);
        work.far = far;
        const high = THREE.MathUtils.lerp(work.at.length(), work.want.length() + Math.min(far, 1) * 1.2, k);
        work.at.normalize().lerp(work.want.normalize(), k).setLength(high);
      }
    }
    const { at } = work;
    outer.current.position.copy(at).add(work.center);

    // Easier to tap from far away.
    target.current.scale.setScalar(THREE.MathUtils.clamp(camera.position.distanceTo(outer.current.getWorldPosition(work.want)) / 5, 1, 2.5));

    // Upright on the planet, turned towards whoever is watching, or the way they're heading.
    work.up.copy(at).normalize();
    work.front.copy(camera.position);
    outer.current.parent.worldToLocal(work.front);
    work.front.sub(outer.current.position);
    if (roaming) work.front.copy(work.heading);
    work.front.addScaledVector(work.up, -work.front.dot(work.up)).normalize();
    work.side.crossVectors(work.up, work.front);
    work.turn.setFromRotationMatrix(work.basis.makeBasis(work.side, work.up, work.front));
    outer.current.quaternion.slerp(work.turn, still ? 1 : 1 - Math.exp(-(roaming ? 14 : 4) * dt));
    if (focus) {
      outer.current.updateWorldMatrix(true, false);
      focus.current ??= { at: new THREE.Vector3(), room: 0, heading: new THREE.Vector3() };
      if (roaming) focus.current.heading.copy(work.heading).transformDirection(outer.current.parent.matrixWorld);
      focus.current.room = control || !roaming ? landed : Math.abs(work.moving); // 1: moving about, so show all of them.
      focus.current.at.copy(WINDOW).lerp(work.waist, control || !roaming ? landed : 0).applyMatrix4(outer.current.matrixWorld);
    }

    const turn = ease(Math.min(played, 1)) * Math.PI * 2;
    body.current.rotation.set(
      (move === "flip" ? -turn : 0) - LEAN_BACK * loose,
      move === "twirl" ? turn * 2 : 0,
      TRICKS.has(move) ? 0 : loose * 0.1 * Math.sin(seconds * 0.5 + quirks.bob),
    );
    const hop = TRICKS.has(move) ? Math.sin(played * Math.PI) * (move === "boost" ? 1.5 : 0.35) : 0;
    body.current.position.y = HEIGHT / 2 + hop;
  });

  return (
    <group ref={outer}>
      {/* What taps land on. Never drawn, and far quicker to test than the model. */}
      <mesh
        ref={target}
        visible={false}
        position-y={HEIGHT / 2}
        onPointerMove={(e) => {
          e.stopPropagation();
          if (e.pointerType === "mouse") document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "";
        }}
        onClick={(e) => {
          e.stopPropagation();
          if (e.delta <= CLICK_SLOP_PX) onSelect(person);
        }}
      >
        <boxGeometry args={[0.7, 0.95, 0.5]} />
      </mesh>
      {/* Turns about the waist, not the feet. */}
      <group ref={body}>
        <primitive object={model} position-y={-HEIGHT / 2} scale={HEIGHT / MODEL_HEIGHT} />
      </group>
    </group>
  );
}

// closeOn: who the close-up camera is on (their key, or id). focus: a ref kept on that
// person's helmet window. onSelect: called with the person tapped. walk: from useWalk while
// you're walking, otherwise null. solids(): what gets in a walker's way. onPlot: called
// with the plot you walk onto.
export default function Astronauts({ url, crew, planet, planetMatrix, north, still, closeOn, focus, walk, solids, onPlot, onSelect }) {
  const ground = useMemo(() => readGround(planet, planetMatrix), [planet, planetMatrix]);
  // Ordered by id, so everyone sees the same people in the same places.
  const ranks = useMemo(() => {
    const byPlot = new Map();
    for (const { key, id, plot } of [...crew].sort((a, b) => (a.id < b.id ? -1 : 1))) {
      byPlot.set(plot, [...(byPlot.get(plot) ?? []), key ?? id]);
    }
    return new Map([...byPlot.values()].flatMap((keys) => keys.map((key, rank) => [key, rank])));
  }, [crew]);
  return crew.map((person) => (
    <Astronaut
      key={person.key ?? person.id}
      url={url}
      person={person}
      rank={ranks.get(person.key ?? person.id)}
      ground={ground}
      planetMatrix={planetMatrix}
      north={north}
      still={still}
      focus={(person.key ?? person.id) === (walk ? "me" : closeOn) ? focus : null}
      control={person.key === "me" ? walk : null}
      solids={solids}
      onPlot={onPlot}
      onSelect={onSelect}
    />
  ));
}
