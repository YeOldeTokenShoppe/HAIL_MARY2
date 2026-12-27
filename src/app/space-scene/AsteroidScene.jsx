"use client";

// Asteroid scene: a present-day port of https://github.com/drcmda/learnwithjason
// (react-three-fiber v4 / three r118), showing /models/new_space_scene.glb.
// Camera, spotlight, fog, controls and the page layers follow the original.

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { PerformanceMonitor, useAnimations, useGLTF, useProgress } from "@react-three/drei";
import { FLAG_SPOTS } from "./plots";
import Astronauts from "./Astronauts";
import BeltGems from "./BeltGems";
import ClaimFlags from "./ClaimFlags";
import DebrisBelt, { DEBRIS } from "./DebrisBelt";
import GroundRocks, { BOULDERS, PEBBLES } from "./GroundRocks";
import PerfMonitor from "./PerfMonitor";
import PlotPlanet from "./PlotPlanet";
import SurveyControls from "./SurveyControls";
import styles from "./space-scene.module.css";

const DRACO_PATH = "/draco/";

// The original's light intensities (0.75 / 1 / 2.25) belong to three r118, before
// today's light units and sRGB output. These are matched by eye to its look.
const AMBIENT = 0.7;
const FILL = 0.6;
const KEY = 3.2;

// The GLB also carries Blender point lights (around the rocket and the base).
// At full strength they bleach the rocket and the ground beside it.
const MODEL_LIGHT_SCALE = 0.04;

// Turns the asteroid so the rocket starts front and centre, in the key light.
const MODEL_TURN = -2.15;

const PLANET = "PLANET_MAIN";
// The waving flag is copied onto claimed plots. The two flags standing in the
// file are hidden, so a flag on the ground always means somebody's claim.
const CLAIM_FLAG = "Flag_Empty";
// The ship's interior can't be seen from here and is over half the draws, so it is
// skipped too, whether or not an export includes it.
const HIDDEN = [PLANET, CLAIM_FLAG, "FLAG2", "Landing_module_CtrlRig"];

const TURN = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), MODEL_TURN);

function find(scene, name) {
  const found = scene.getObjectByName(name);
  if (!found) throw new Error(`${name} is missing from the space scene model`);
  return found;
}

// Shadows only change when the asteroid rolls or a flag goes up, so they are
// redrawn then, and all the time in the plot view, where a waving flag's shadow is in
// sight, or while anybody is outside.
function ShadowUpdates({ light, world, live, claimed }) {
  const drawn = useRef({ roll: new THREE.Quaternion(), pending: 0 });
  useEffect(() => {
    drawn.current.pending = 3; // A few frames, while new parts reach the graphics card.
  }, [claimed]);
  useFrame(() => {
    const { shadow } = light.current;
    const d = drawn.current;
    const rolled = !d.roll.equals(world.current.quaternion);
    shadow.autoUpdate = false;
    if (!live && !rolled && d.pending === 0) return;
    d.roll.copy(world.current.quaternion);
    d.pending = Math.max(0, d.pending - 1);
    shadow.needsUpdate = true;
  });
  return null;
}

function World({ modelUrl, astronautUrl, gemsUrl, crew, light, claimed, grades, art, selected, surveying, closeOn, walk, onSelect, onPerson, onPlot, still }) {
  const { scene, animations } = useGLTF(modelUrl, DRACO_PATH);
  const { actions } = useAnimations(animations, scene);
  const world = useRef(null);
  const focus = useRef(null);

  const planet = useMemo(() => {
    const mesh = find(scene, PLANET);
    // Where the planet sits inside the file, then once the model is turned.
    const matrix = new THREE.Matrix4();
    for (let o = mesh; o !== scene; o = o.parent) {
      o.updateMatrix();
      matrix.premultiply(o.matrix);
    }
    const center = new THREE.Vector3();
    const quaternion = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    new THREE.Matrix4()
      .makeRotationFromQuaternion(TURN)
      .multiply(matrix)
      .decompose(center, quaternion, scale);
    return {
      mesh,
      matrix,
      center,
      inFile: new THREE.Vector3().setFromMatrixPosition(matrix), // The centre, before turning.
      quaternion,
      north: new THREE.Vector3(0, 1, 0).applyQuaternion(quaternion.clone().invert()),
      groundAt: (plot) => new THREE.Vector3(...FLAG_SPOTS[plot]).length() * scale.x,
    };
  }, [scene]);

  const fields = useMemo(() => {
    const found = [];
    scene.traverse((o) => {
      if (o.isMesh && DEBRIS.test(o.name)) found.push(o);
    });
    return found;
  }, [scene]);

  const rocks = useMemo(() => {
    const found = { pebbles: [], boulders: [] };
    scene.traverse((o) => {
      if (!o.isMesh) return;
      if (PEBBLES.test(o.name)) found.pebbles.push(o);
      if (BOULDERS.test(o.name)) found.boulders.push(o);
    });
    return found;
  }, [scene]);

  useEffect(() => {
    scene.traverse((o) => {
      if (o.isLight) {
        // useGLTF caches the scene, so remember the file's own value.
        o.userData.fileIntensity ??= o.intensity;
        o.intensity = o.userData.fileIntensity * MODEL_LIGHT_SCALE;
      }
      if (!o.isMesh) return;
      o.castShadow = !o.material.transparent;
      o.receiveShadow = true;
    });
    fields.forEach((field) => {
      field.visible = false; // DebrisBelt makes the belt out of these.
    });
    HIDDEN.forEach((name) => {
      const o = scene.getObjectByName(name);
      if (o) o.visible = false;
    });
  }, [scene, fields]);

  // What a walker can't pass through: everything standing on the planet that's drawn, and
  // the boulders scattered further off.
  const [obstacles] = useState(() => new Set());
  const solids = useMemo(() => {
    let list = null;
    return () => {
      if (list) return [...list, ...obstacles];
      list = [];
      const look = (o) => {
        if (!o.visible) return;
        if (o.isMesh && !o.material.transparent) list.push(o);
        o.children.forEach(look);
      };
      look(scene);
      return [...list, ...obstacles];
    };
  }, [scene, obstacles]);

  // Any animation in the file, except the flag's own ("KeyAction"): ClaimFlags
  // does the waving.
  useEffect(() => {
    const playing = Object.values(actions).filter(
      (a) => a && !a.getClip().name.startsWith("KeyAction"),
    );
    playing.forEach((a) => a.reset().play());
    return () => playing.forEach((a) => a.stop());
  }, [actions]);

  const following = crew.some((person) => person.id === closeOn && person.place);
  const view = walk || following ? "walk" : closeOn ? "face" : selected !== null ? "plot" : surveying ? "survey" : "orbit";
  return (
    <>
      {/* Rolls about the planet's centre. */}
      <group ref={world} position={planet.center}>
        <group position={[-planet.center.x, -planet.center.y, -planet.center.z]}>
          <group quaternion={TURN}>
            {/* The file has the original's position, rotation and x7 scale baked in. */}
            <primitive object={scene} />
            {fields.length > 0 && <DebrisBelt fields={fields} center={planet.inFile} view={view} still={still} />}
            <GroundRocks {...rocks} planet={planet.mesh} matrix={planet.matrix} obstacles={obstacles} />
            {/* Arrive a moment after the scene, rather than holding it up. */}
            <Suspense fallback={null}>
              <BeltGems url={gemsUrl} center={planet.inFile} view={view} still={still} />
            </Suspense>
            <PlotPlanet
              planet={planet.mesh}
              matrix={planet.matrix}
              claimed={claimed}
              grades={grades}
              selected={selected}
              surveying={surveying}
              onSelect={onSelect}
            />
            <ClaimFlags
              template={find(scene, CLAIM_FLAG)}
              claimed={claimed}
              art={art}
              planetMatrix={planet.matrix}
              north={planet.north}
              still={still}
            />
            {/* Loads the astronaut only once somebody is outside. */}
            <Suspense fallback={null}>
              <Astronauts
                url={astronautUrl}
                crew={crew}
                planet={planet.mesh}
                planetMatrix={planet.matrix}
                north={planet.north}
                still={still}
                closeOn={closeOn}
                walk={walk}
                solids={solids}
                onPlot={onPlot}
                focus={focus}
                onSelect={onPerson}
              />
            </Suspense>
          </group>
        </group>
      </group>
      <ShadowUpdates light={light} world={world} live={selected !== null || crew.length > 0} claimed={claimed} />
      <SurveyControls view={view} plot={selected} world={world} planet={planet} still={still} focus={focus} fromFront={!walk} solids={solids} />
    </>
  );
}

function Loading() {
  const { progress, active } = useProgress();
  const finished = !active && progress === 100;
  // Only covers the first load, not things fetched later, like the astronaut.
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (finished) setDone(true);
  }, [finished]);
  return (
    <div className={`${styles.loading} ${done ? styles.loadingDone : ""}`} aria-hidden={done}>
      <div className={styles.loadingTrack}>
        <div className={styles.loadingBar} style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}

export default function AsteroidScene({ modelUrl, astronautUrl, gemsUrl, crew, claimed, grades, art, selected, surveying, closeOn, walk, onSelect, onPerson, onPlot, perf }) {
  const panel = useRef(null);
  const light = useRef(null);
  const [sharpness, setSharpness] = useState(2);
  const [reduceMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  return (
    <>
      <Canvas
        className={styles.canvas}
        shadows="percentage"
        flat
        dpr={[1, sharpness]}
        camera={{ position: [0, 0, 15], fov: 75 }}
      >
        <ambientLight intensity={AMBIENT} />
        <pointLight intensity={FILL} decay={0} position={[-10, -25, -10]} />
        {/* If a device can't keep up, draw slightly fewer pixels. */}
        <PerformanceMonitor
          bounds={() => [45, 60]}
          onDecline={() => setSharpness(1.5)}
        />
        <spotLight
          ref={light}
          castShadow
          intensity={KEY}
          decay={0}
          angle={0.2}
          penumbra={1}
          position={[25, 25, 25]}
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0001}
        />
        <fog attach="fog" args={["#cc7b32", 16, 20]} />
        <Suspense fallback={null}>
          <World
            modelUrl={modelUrl}
            astronautUrl={astronautUrl}
            gemsUrl={gemsUrl}
            crew={crew}
            light={light}
            claimed={claimed}
            grades={grades}
            art={art}
            selected={selected}
            surveying={surveying}
            closeOn={closeOn}
            walk={walk}
            onPerson={onPerson}
            onPlot={onPlot}
            onSelect={onSelect}
            still={reduceMotion}
          />
        </Suspense>
        {perf && <PerfMonitor panel={panel} />}
      </Canvas>
      <div className={styles.layer} />
      <Loading />
      {perf && <pre ref={panel} className={styles.perf} />}
    </>
  );
}
