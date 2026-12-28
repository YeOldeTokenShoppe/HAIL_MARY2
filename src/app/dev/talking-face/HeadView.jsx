"use client";

// A vendor's real 3D head from /hailmary, wearing the talking face.

import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, useAnimations, useGLTF } from "@react-three/drei";
import { layFlat } from "@/lib/talkingFace/layFlat";
import { lightEyes } from "@/lib/talkingFace/litEyes";
import { withCuts } from "@/lib/vendorClips";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";

const DISTANCE = 0.72;

// In a model shared by several characters, the loader numbers the bones with the same name.
function numberedHead(root) {
  let head;
  root.traverse((part) => { if (part.isBone && /^head_\d+$/i.test(part.name)) head ??= part; });
  return head;
}

// `from` is the side the camera looks from: most vendors face -x. `only`: his part of a shared model.
function Head({ model, only, clips, cuts, from = [-1, 0, 0], without = [], faceCanvas, mesh, tint, mustache, talking }) {
  const { scene, animations: exported } = useGLTF(model, "/draco/");
  const animations = useMemo(() => withCuts(exported, cuts), [exported, cuts]);
  const root = useMemo(() => {
    const all = clone(scene);
    return only ? all.getObjectByName(only) : all;
  }, [scene, only]);
  const { actions } = useAnimations(animations, root);
  const controls = useRef(null);
  const place = useRef({ at: new THREE.Vector3(), started: false });

  const texture = useMemo(() => {
    const t = new THREE.CanvasTexture(faceCanvas);
    t.flipY = false;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [faceCanvas]);
  const parts = useMemo(() => ({
    face: root.getObjectByName(mesh.face),
    hides: mesh.hides.map((name) => root.getObjectByName(name)).filter(Boolean), // a re-export may merge some
    mustache: mesh.mustache && root.getObjectByName(mesh.mustache),
    head: root.getObjectByName("Head") ?? root.getObjectByName("head") ?? numberedHead(root),
  }), [root, mesh]);

  useEffect(() => {
    const material = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.9, side: THREE.DoubleSide });
    material.color.setRGB(...tint);
    if (mesh.litEyes) lightEyes(material);
    if (mesh.flat) layFlat(parts.face, mesh);
    parts.face.material = material;
    parts.face.visible = true;
    parts.hides.forEach((part) => { part.visible = false; });
    root.traverse((o) => { o.frustumCulled = false; if (without.includes(o.name)) o.visible = false; });
    return () => material.dispose();
  }, [mesh, parts, root, texture, tint, without]);
  useEffect(() => { if (parts.mustache) parts.mustache.visible = mustache; }, [parts, mustache]);
  useEffect(() => {
    const action = actions[talking ? clips.talk : clips.idle] ?? Object.values(actions)[0];
    action?.reset().fadeIn(0.3).play();
    return () => { action?.fadeOut(0.3); };
  }, [actions, clips, talking]);

  // Keep the camera on his head while the body moves.
  useFrame(({ camera }, delta) => {
    texture.needsUpdate = true;
    if (!controls.current) return;
    const { at, started } = place.current;
    const next = parts.head.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(...from).multiplyScalar(0.1).setY(0.05));
    if (!started) {
      at.copy(next);
      camera.position.copy(at).add(new THREE.Vector3(...from).multiplyScalar(DISTANCE));
      place.current.started = true;
    } else {
      const step = next.sub(at).multiplyScalar(1 - Math.exp(-6 * delta));
      at.add(step);
      camera.position.add(step);
    }
    controls.current.target.copy(at);
    controls.current.update();
  });

  return (
    <>
      <primitive object={root} />
      <OrbitControls ref={controls} enablePan={false} enableZoom={false} />
    </>
  );
}

export default function HeadView(props) {
  return (
    <Canvas flat camera={{ fov: 40, near: 0.01, far: 20 }} dpr={[1, 2]}>
      <color attach="background" args={["#7f9bb3"]} />
      <hemisphereLight args={["#ffffff", "#c9b08e", 2]} />
      <directionalLight position={[-3, 3, 3]} intensity={1.4} />
      <Suspense fallback={null}>
        <Head {...props} />
      </Suspense>
    </Canvas>
  );
}
