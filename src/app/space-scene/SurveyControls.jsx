"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { flagAxes } from "./ClaimFlags";

const LEVEL = Math.PI / 2;
const POLE_GAP = 0.12;
const ORIGIN = new THREE.Vector3(0, 0, 0);
const UP = new THREE.Vector3(0, 1, 0);
const UPRIGHT = new THREE.Quaternion();

// orbit:  the opening view, circling level with the horizon like the original.
// survey: circling the planet itself, so every side can be reached.
// plot:   standing off one plot. The asteroid rolls to bring it to the top, so
//         its flag stands upright and the key light is always on it.
// face:   close in on somebody's helmet, following them as they drift. Goes to their
//         plot first, so the way there never cuts through the planet.
// walk:   behind your own astronaut, while the asteroid rolls under their feet. In front
//         of anybody else's, to see their face.
const VIEWS = {
  orbit: { distance: 15, polar: [LEVEL, LEVEL] },
  survey: { distance: 15, polar: [POLE_GAP, Math.PI - POLE_GAP] },
  plot: { distance: 3, polar: [0.35, 1.45] },
};
// Portrait screens are narrow, so they stand further back to fit the plot.
const PORTRAIT_PLOT_DISTANCE = 5.2;
const PLOT_ANGLE = 1.12;
const PLOT_SIDE = 0.3; // Slightly off square-on, so the waving shows.
const FACE_DISTANCE = 0.42;
const DANCE_DISTANCE = 1.25;
const WALK_DISTANCE = 2;
const WALK_ANGLE = 1.12;
const WALK_AHEAD = 0.25; // Aim past them a little, to see where they're going.
const WALK_LOW = 0.38; // Aim below them, clear of the buttons.
const FRONT_DISTANCE = 1.3;
const FACE_LOW = 0.09; // Aim below the helmet, so it clears the panel underneath.
const PLOT_LIFT = 0.3; // Aim above the ground, towards the flag.

export default function SurveyControls({ view, plot, world, planet, still, focus, fromFront, solids }) {
  const controls = useRef(null);
  const flight = useRef(null);
  const lastView = useRef("orbit");
  const lastPlot = useRef(null);
  const rollGoal = useRef(null);
  const aim = useRef(new THREE.Vector3());
  const walkWork = useRef({
    up: new THREE.Vector3(), heading: new THREE.Vector3(), aim: new THREE.Vector3(), offset: new THREE.Vector3(),
    eye: new THREE.Spherical(), ray: new THREE.Raycaster(), roll: new THREE.Quaternion(), all: new THREE.Quaternion(),
    clear: null, // How much of its usual distance the camera has, from 0 to 1.
  });
  const camera = useThree((s) => s.camera);

  useEffect(() => {
    const before = lastView.current;
    const moved = plot !== lastPlot.current;
    lastView.current = view;
    lastPlot.current = plot;
    if (view === "orbit" && before === "orbit") return;
    if (view === "face" && !moved && before !== "walk") return;
    if (view === "walk") {
      flight.current = null;
      return;
    }

    const now = new THREE.Spherical().setFromVector3(
      camera.position.clone().sub(controls.current.target),
    );
    const goal = {
      theta: now.theta,
      phi: view === "orbit" ? LEVEL : 1.05,
      radius: VIEWS[view === "face" ? "plot" : view].distance,
      target: view === "orbit" ? ORIGIN : planet.center,
      roll: view === "orbit" ? UPRIGHT : world.current.quaternion.clone(),
    };
    if (view === "plot" || view === "face") {
      const axes = flagAxes(plot, planet.north);
      const place = world.current.quaternion.clone().multiply(planet.quaternion);
      const up = axes.up.clone().applyQuaternion(place);
      goal.roll = new THREE.Quaternion().setFromUnitVectors(up, UP).multiply(world.current.quaternion);
      const face = axes.face.applyQuaternion(goal.roll.clone().multiply(planet.quaternion));
      goal.theta = Math.atan2(face.x, face.z) + PLOT_SIDE;
      goal.phi = PLOT_ANGLE;
      if (camera.aspect < 1) goal.radius = PORTRAIT_PLOT_DISTANCE;
      goal.target = planet.center.clone().addScaledVector(UP, planet.groundAt(plot) + PLOT_LIFT);
    }
    rollGoal.current = goal.roll;
    // Go round the short way.
    goal.theta =
      now.theta +
      THREE.MathUtils.euclideanModulo(goal.theta - now.theta + Math.PI, 2 * Math.PI) -
      Math.PI;
    flight.current = { now, goal };
  }, [view, plot, world, camera, planet]);

  useFrame((_, delta) => {
    const c = controls.current;
    if (!c) return;
    const dt = Math.min(delta, 0.1);
    // OrbitControls turns a fixed step per frame, so a 120Hz screen would spin
    // twice as fast. Scaling by frame time keeps one orbit at 30 seconds.
    c.autoRotateSpeed = 2 * 60 * dt;

    if (view !== "walk") walkWork.current.clear = null;
    if (view === "walk") {
      c.enabled = false;
      c.autoRotate = false;
      if (!focus.current) return;
      const w = walkWork.current;
      const k = 1 - Math.exp(-6 * dt);
      // Roll whatever they're standing on towards the top.
      w.up.copy(focus.current.at).sub(planet.center).normalize();
      w.roll.identity().slerp(w.all.setFromUnitVectors(w.up, UP), k);
      world.current.quaternion.premultiply(w.roll);
      w.heading.copy(focus.current.heading).applyQuaternion(w.roll);
      w.aim.copy(focus.current.at).sub(planet.center).applyQuaternion(w.roll).add(planet.center);
      const { room } = focus.current;
      const distance = fromFront ? THREE.MathUtils.lerp(FACE_DISTANCE, FRONT_DISTANCE, room) : WALK_DISTANCE;
      if (fromFront) w.aim.addScaledVector(UP, -FACE_LOW);
      else w.aim.addScaledVector(w.heading, WALK_AHEAD).addScaledVector(UP, -WALK_LOW);
      const { eye } = w;
      if (w.clear === null) {
        eye.setFromVector3(w.offset.copy(camera.position).sub(c.target));
        w.clear = 1;
      }
      if (fromFront) w.heading.negate();
      const behind = Math.atan2(-w.heading.x, -w.heading.z);
      eye.theta += (THREE.MathUtils.euclideanModulo(behind - eye.theta + Math.PI, 2 * Math.PI) - Math.PI) * k;
      eye.phi += ((fromFront ? LEVEL : WALK_ANGLE) - eye.phi) * k;
      eye.radius += (distance - eye.radius) * k;
      c.target.lerp(w.aim, k);
      camera.position.setFromSpherical(eye).add(c.target);
      // If a rock gets between, come in front of it: at once going in, gently going out.
      const seen = w.up.copy(focus.current.at).sub(planet.center).applyQuaternion(w.roll).add(planet.center);
      w.ray.far = w.offset.copy(camera.position).sub(seen).length();
      w.ray.set(seen, w.offset.normalize());
      const [rock] = w.ray.intersectObjects(solids(), false);
      const clear = rock ? Math.max(0.15, (rock.distance - 0.12) / w.ray.far) : 1;
      w.clear = THREE.MathUtils.damp(w.clear, clear, clear < w.clear ? 25 : 3, dt);
      camera.lookAt(c.target);
      camera.position.lerpVectors(seen, camera.position, w.clear);
      return;
    }

    const f = flight.current;
    if (view === "face" && !f) {
      c.enabled = false;
      c.autoRotate = false;
      if (!focus.current) return;
      const k = still ? 1 : 1 - Math.exp(-5 * dt);
      if (rollGoal.current) world.current.quaternion.slerp(rollGoal.current, k);
      const at = new THREE.Spherical().setFromVector3(camera.position.clone().sub(c.target));
      const { at: middle, room } = focus.current;
      at.radius += (THREE.MathUtils.lerp(FACE_DISTANCE, DANCE_DISTANCE, room) - at.radius) * k;
      at.phi += (LEVEL - at.phi) * k;
      c.target.lerp(aim.current.copy(middle).addScaledVector(UP, -FACE_LOW), k);
      camera.position.setFromSpherical(at).add(c.target);
      camera.lookAt(c.target);
      return;
    }

    [c.minPolarAngle, c.maxPolarAngle] = f ? [POLE_GAP, Math.PI - POLE_GAP] : VIEWS[view].polar;
    c.autoRotate = view === "orbit" && !f && !still;
    c.enabled = !f;
    if (!f) return;

    const { now, goal } = f;
    const k = still ? 1 : 1 - Math.exp(-4 * dt);
    now.theta += (goal.theta - now.theta) * k;
    now.phi += (goal.phi - now.phi) * k;
    now.radius += (goal.radius - now.radius) * k;
    c.target.lerp(goal.target, k);
    world.current.quaternion.slerp(goal.roll, k);
    if (
      view === "face" &&
      Math.abs(goal.radius - now.radius) < 0.5 &&
      c.target.distanceTo(goal.target) < 0.4 &&
      world.current.quaternion.angleTo(goal.roll) < 0.12
    ) {
      flight.current = null; // Near enough: carry on to the helmet without stopping.
    }
    const landed =
      Math.abs(goal.theta - now.theta) + Math.abs(goal.phi - now.phi) < 0.004 &&
      Math.abs(goal.radius - now.radius) < 0.02 &&
      c.target.distanceTo(goal.target) < 0.02 &&
      world.current.quaternion.angleTo(goal.roll) < 0.004;
    if (landed && view !== "face") {
      c.target.copy(goal.target);
      world.current.quaternion.copy(goal.roll);
      flight.current = null;
    }
    camera.position.setFromSpherical(now).add(c.target);
    camera.lookAt(c.target);
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enablePan={false}
      enableZoom={false}
      enableDamping
      dampingFactor={0.5}
    />
  );
}
