'use client';

// Adapted from Moon Lamps by Wakana Y.K. (MIT); see moon-lamps.LICENSE.txt.
// Lunar map: NASA CGI Moon Kit, https://svs.gsfc.nasa.gov/4720.
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MAX_MOON_PROJECTILES, PROJECTILE_RADIUS, launchMoonProjectile, expireMoonProjectiles, isMoonShotBlocked } from './moonProjectiles.mjs';
import { findSeatChair, isSeatChair } from './chairMotion.mjs';
import { moonFlightBounds } from './moonFlightBounds.mjs';
import { initialMoonVelocity, maintainMoonDrift } from './moonDrift.mjs';
import { createMoonEscape, chooseMoonEscape, updateMoonEscape } from './moonEscape.mjs';

let physicsModule;
function loadPhysics() {
  if (!physicsModule) physicsModule = import(/* webpackIgnore: true */ '/vendor/rapier3d-compat/rapier.mjs')
    .then(async (module) => { const physics = module.default || module; await physics.init(); return physics; });
  return physicsModule;
}

const RADII = [0.34, 0.28, 0.4, 0.3, 0.36];

export default function MoonLamps({ model, roomBounds, enabled = true, onProjectileStep }) {
  const { camera, gl, scene } = useThree();
  const projectileMeshes = useRef([]);
  const sourceMap = useTexture('/lunar_color.jpg');
  const meshes = useRef([]);
  const simulation = useRef(null);
  const light = useRef();
  const resources = useMemo(() => {
    const texture = sourceMap.clone();
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    return {
      texture,
      projectileGeometry: new THREE.IcosahedronGeometry(PROJECTILE_RADIUS, 1),
      projectileMaterials: Array.from({ length: MAX_MOON_PROJECTILES }, (_,i) => {
        const palette = ['#e9376d', '#4d80ff', '#28d5a2', '#bf6bfa', '#ffc65b', '#65e5ef'];
        const color = new THREE.Color(palette[i % palette.length]);
        return new THREE.MeshPhysicalMaterial({ color,
          metalness: 0.72, roughness: 0.065, flatShading: true,
          clearcoat: 1, clearcoatRoughness: 0.035,
          ior: 2.1, specularIntensity: 1,
          iridescence: 0.18, iridescenceIOR: 1.35,
          iridescenceThicknessRange: [100, 280], envMapIntensity: 1.8 });
      }),
      geometry: new THREE.SphereGeometry(1, 32, 24),
      surface: new THREE.MeshStandardMaterial({ map: texture, emissiveMap: texture,
        color: '#faf0e6', emissive: '#faf0e6', emissiveIntensity: 0.95, roughness: 0.9 }),
      halo: new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
        blending: THREE.AdditiveBlending, side: THREE.BackSide,
        vertexShader: `varying vec3 vNormal; varying vec3 vView;
          void main(){ vec4 p=modelViewMatrix*vec4(position,1.); vNormal=normalize(normalMatrix*normal);
            vView=normalize(-p.xyz); gl_Position=projectionMatrix*p; }`,
        fragmentShader: `varying vec3 vNormal; varying vec3 vView;
          void main(){ float rim=pow(1.-abs(dot(normalize(vNormal),normalize(vView))),2.);
            gl_FragColor=vec4(1.,.82,.61,rim*.16); }`,
      }),
    };
  }, [sourceMap]);

  useEffect(() => {
    // Bright reflected shapes make each facet sparkle without adding lights
    // or a full-scene glass transmission pass.
    const room = new RoomEnvironment();
    const generator = new THREE.PMREMGenerator(gl);
    const target = generator.fromScene(room, 0.02, 0.1, 100, { size: 64 });
    resources.projectileMaterials.forEach((material) => {
      material.envMap = target.texture;
      material.needsUpdate = true;
    });
    room.dispose();
    generator.dispose();
    return () => {
      resources.projectileMaterials.forEach((material) => { material.envMap = null; });
      target.dispose();
    };
  }, [gl, resources]);

  useEffect(() => {
    let cancelled = false;
    let world;
    loadPhysics().then((R) => {
      if (cancelled) return;
      world = new R.World({ x: 0, y: 0, z: 0 });
      // One static triangle collider follows the actual floor, furniture, walls,
      // and mezzanine. Skinned DJ geometry is deliberately not baked in place.
      model.updateMatrixWorld(true);
      const chairs = new Map();
      model.traverse(chair => {
        if (!isSeatChair(chair)) return;
        const position = chair.getWorldPosition(new THREE.Vector3());
        const rotation = chair.getWorldQuaternion(new THREE.Quaternion());
        const inverse = new THREE.Matrix4().compose(position, rotation, new THREE.Vector3(1, 1, 1)).invert();
        chairs.set(chair, { chair, position, rotation, inverse, vertices: [], indices: [], body: null });
      });
      const vertices = [], indices = [];
      const point = new THREE.Vector3();
      model.traverse((mesh) => {
        if (!mesh.isMesh || mesh.isSkinnedMesh || !mesh.geometry?.attributes.position) return;
        for (let node = mesh; node; node = node.parent) if (!node.visible) return;
        const chairEntry = chairs.get(findSeatChair(mesh));
        const targetVertices = chairEntry ? chairEntry.vertices : vertices;
        const targetIndices = chairEntry ? chairEntry.indices : indices;
        const positions = mesh.geometry.attributes.position;
        const offset = targetVertices.length / 3;
        for (let i = 0; i < positions.count; i++) {
          point.fromBufferAttribute(positions, i).applyMatrix4(mesh.matrixWorld);
          if (chairEntry) point.applyMatrix4(chairEntry.inverse);
          targetVertices.push(point.x, point.y, point.z);
        }
        const index = mesh.geometry.index;
        for (let i = 0; i < (index ? index.count : positions.count); i++) targetIndices.push(offset + (index ? index.getX(i) : i));
      });
      world.createCollider(R.ColliderDesc.trimesh(new Float32Array(vertices), new Uint32Array(indices))
        .setRestitution(0.65).setFriction(0.35));
      chairs.forEach(entry => {
        if (!entry.vertices.length) return;
        entry.body = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased()
          .setTranslation(entry.position.x, entry.position.y, entry.position.z).setRotation(entry.rotation));
        world.createCollider(R.ColliderDesc.trimesh(new Float32Array(entry.vertices), new Uint32Array(entry.indices))
          .setRestitution(0.65).setFriction(0.35), entry.body);
      });
      const flightBounds = moonFlightBounds(model, roomBounds);
      const min = flightBounds.min, max = flightBounds.max;
      const floorY = min.y;
      const center = min.clone().add(max).multiplyScalar(0.5);
      const half = max.clone().sub(min).multiplyScalar(0.5);
      // Contain the weightless moons even at open doorways and mesh seams.
      // These full-height moon boundaries must not block shots at the upstairs DJ.
      // Membership 4 / filter 2: only the moons (membership 2) collide with them.
      for (const axis of ['x', 'y', 'z']) {
        for (const sign of [-1, 1]) {
          const size = half.clone().addScalar(0.15);
          size[axis] = 0.1;
          const position = center.clone();
          position[axis] += sign * (half[axis] + 0.1);
          world.createCollider(R.ColliderDesc.cuboid(size.x,size.y,size.z)
            .setTranslation(position.x,position.y,position.z).setRestitution(0.95).setFriction(0)
            .setCollisionGroups(0x00040002));
        }
      }
      world.step(); // Populate the collision queries before choosing initial positions.
      const spawns = [];
      const bodies = RADII.map((radius, i) => {
        let spawn;
        // Deterministic distribution across the room, with clearance from furniture
        // and other moons. They begin suspended, rather than dropping in together.
        for (let attempt = 0; attempt < 120; attempt++) {
          const seed = i + attempt * 5;
          const u = (0.22 + seed * 0.61803398875) % 1;
          const v = (0.34 + seed * 0.41421356237) % 1;
          const h = (0.48 + seed * 0.27182818284) % 1;
          const margin = radius + 0.2;
          const candidate = {
            x: THREE.MathUtils.lerp(min.x+margin,max.x-margin,u),
            y: THREE.MathUtils.lerp(floorY+Math.max(0.6,margin),max.y-margin,h),
            z: THREE.MathUtils.lerp(min.z+margin,max.z-margin,v),
          };
          if (spawns.some((other,j) => Math.hypot(candidate.x-other.x,candidate.y-other.y,candidate.z-other.z) < radius+RADII[j]+0.2)) continue;
          if (world.intersectionWithShape(candidate, {x:0,y:0,z:0,w:1}, new R.Ball(radius+0.08))) continue;
          spawn = candidate;
          break;
        }
        if (!spawn) throw new Error('No clear starting position for moon '+i);
        spawns.push(spawn);
        const body = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(spawn.x,spawn.y,spawn.z)
          .setLinearDamping(0).setAngularDamping(0).setCanSleep(false).setCcdEnabled(true));
        world.createCollider(R.ColliderDesc.ball(radius).setCollisionGroups(0x0002ffff).setDensity(0.5).setRestitution(0.95).setFriction(0.05), body);
        body.setLinvel(initialMoonVelocity(i), true);
        body.setAngvel({ x: .035+i*.01, y: .055, z: .025 }, true);
        return body;
      });
      simulation.current = { R, world, bodies, chairs, accumulator: 0, floorY, min, max, spawns,
        escapes: spawns.map(createMoonEscape), escapeShapes: RADII.map(radius => new R.Ball(radius)),
        projectiles: Array(MAX_MOON_PROJECTILES).fill(null), nextProjectile: 0, elapsed: 0, lastShot: -Infinity };
      meshes.current.forEach((mesh, i) => { if (mesh) { mesh.position.copy(bodies[i].translation()); mesh.visible = true; } });
    }).catch((error) => console.error('Moon lamps could not initialize:', error));
    return () => { cancelled = true; simulation.current = null; world?.free(); };
  }, [model, roomBounds]);

  useEffect(() => {
    const canvas = gl.domElement;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const shoot = (event) => {
      const sim = simulation.current;
      if (!enabled || !sim || event.button !== 0) return;
      const rect = canvas.getBoundingClientRect();
      pointer.set((event.clientX-rect.left)/rect.width*2-1, -(event.clientY-rect.top)/rect.height*2+1);
      camera.updateMatrixWorld();
      raycaster.setFromCamera(pointer,camera);
      const hit = raycaster.intersectObjects(scene.children,true).find(({object}) => {
        for (let node = object; node; node = node.parent) if (!node.visible) return false;
        return true;
      });
      if (hit && isMoonShotBlocked(hit.object)) return;
      launchMoonProjectile(sim,raycaster.ray);
    };
    // RoomNavigation's capture-phase handler rejects drags and camera transitions
    // before this bubble-phase click handler can fire a projectile.
    canvas.addEventListener('click',shoot);
    return () => canvas.removeEventListener('click',shoot);
  }, [camera, gl, scene, enabled]);

  useEffect(() => () => {
    resources.projectileGeometry.dispose();
    resources.projectileMaterials.forEach((material) => material.dispose());
    resources.geometry.dispose(); resources.surface.dispose(); resources.halo.dispose(); resources.texture.dispose();
  }, [resources]);

  useFrame((_, delta) => {
    const sim = simulation.current;
    if (!sim) return;
    sim.accumulator += Math.min(delta, 0.05);
    while (sim.accumulator >= 1/60) {
      sim.bodies.forEach((body, i) => {
        const position = body.translation(), velocity = body.linvel();
        const escape = updateMoonEscape(sim.escapes[i], position, velocity, 1/60, () =>
          chooseMoonEscape(position, candidate => !!sim.world.intersectionWithShape(
            candidate, { x: 0, y: 0, z: 0, w: 1 }, sim.escapeShapes[i],
            undefined, 0x0002ffff, undefined, body)));
        body.setLinvel(escape || maintainMoonDrift(velocity, i, 1/60), true);
      });
      sim.chairs.forEach(({ chair, body, position, rotation }) => {
        if (!body) return;
        chair.getWorldPosition(position); chair.getWorldQuaternion(rotation);
        body.setNextKinematicTranslation(position);
        body.setNextKinematicRotation(rotation);
      });
      sim.world.timestep = 1/60;
      sim.world.step();
      // Observe actual physics velocities, including rebounds. A projectile can
      // cause only one dodge even if it remains near the DJ after the cooldown.
      if (enabled && onProjectileStep) sim.projectiles.forEach((shot) => {
        if (shot && !shot.djReacted && onProjectileStep(shot.body.translation(), shot.body.linvel(), PROJECTILE_RADIUS)) {
          shot.djReacted = true;
        }
      });
      sim.elapsed += 1/60;
      expireMoonProjectiles(sim);
      sim.accumulator -= 1/60;
    }
    let x=0,y=0,z=0;
    sim.bodies.forEach((body,i) => {
      let position = body.translation();
      if (position.y < sim.min.y - 1 || position.y > sim.max.y + 1 || position.x < sim.min.x - 1 || position.x > sim.max.x + 1 || position.z < sim.min.z - 1 || position.z > sim.max.z + 1) {
        body.setTranslation(sim.spawns[i], true);
        sim.escapes[i] = createMoonEscape(sim.spawns[i]);
        body.setLinvel(initialMoonVelocity(i), true);
        position = body.translation();
      }
      const mesh = meshes.current[i];
      if (mesh) { mesh.position.copy(position); mesh.quaternion.copy(body.rotation()); }
      x+=position.x; y+=position.y; z+=position.z;
    });
    sim.projectiles.forEach((shot,i) => {
      const mesh = projectileMeshes.current[i];
      if (!mesh) return;
      mesh.visible = !!shot;
      if (shot) { mesh.position.copy(shot.body.translation()); mesh.quaternion.copy(shot.body.rotation()); }
    });
    light.current?.position.set(x/5,y/5,z/5);
  });

  return <group name="MoonLamps" dispose={null}>
    {Array.from({ length: MAX_MOON_PROJECTILES }, (_,i) => <mesh key={'projectile-'+i}
      onClick={(event) => event.stopPropagation()} name={'MoonProjectile'+i} ref={(mesh) => { projectileMeshes.current[i]=mesh; }} visible={false}
      geometry={resources.projectileGeometry} material={resources.projectileMaterials[i]} />)}
    {RADII.map((radius,i) => <group key={i} ref={(mesh) => { meshes.current[i]=mesh; }} visible={false} onClick={(event) => event.stopPropagation()}>
      <mesh geometry={resources.geometry} material={resources.surface} scale={radius} />
      <mesh geometry={resources.geometry} material={resources.halo} scale={radius*1.08} raycast={() => null} />
    </group>)}
    <pointLight ref={light} color="#ffe5bf" intensity={0.65} distance={4} decay={2} castShadow={false} />
  </group>;
}
