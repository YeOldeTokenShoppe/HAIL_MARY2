import { findSeatChair } from './chairMotion.mjs';

export const MAX_MOON_PROJECTILES = 12;
export const PROJECTILE_LIFETIME = 7;
export const PROJECTILE_RADIUS = 0.085;
export const PROJECTILE_SPEED = 8;

// Fixed-size pool: reuse the oldest slot and remove its physics body first.
export function launchMoonProjectile(sim, ray) {
  if (sim.elapsed - sim.lastShot < 0.14) return false;
  const { R, world } = sim;
  const index = sim.nextProjectile;
  const old = sim.projectiles[index];
  if (old) world.removeRigidBody(old.body);
  const position = {
    x: ray.origin.x + ray.direction.x * 0.18,
    y: ray.origin.y + ray.direction.y * 0.18,
    z: ray.origin.z + ray.direction.z * 0.18,
  };
  const body = world.createRigidBody(R.RigidBodyDesc.dynamic()
    .setTranslation(position.x,position.y,position.z)
    .setCcdEnabled(true).setLinearDamping(0.08).setAngularDamping(0.1));
  // A round collider keeps the tiny faceted balls stable at high speed.
  world.createCollider(R.ColliderDesc.ball(PROJECTILE_RADIUS)
    .setCollisionGroups(0x0001ffff) // Real room geometry and moons, not moon-only containment.
    .setMass(0.11).setRestitution(0.8).setFriction(0.15), body);
  body.setLinvel({ x: ray.direction.x*PROJECTILE_SPEED, y: ray.direction.y*PROJECTILE_SPEED, z: ray.direction.z*PROJECTILE_SPEED },true);
  body.setAngvel({ x: 2.5, y: 3.5, z: 1.5 },true);
  sim.projectiles[index] = { body, expires: sim.elapsed + PROJECTILE_LIFETIME };
  sim.nextProjectile = (index + 1) % MAX_MOON_PROJECTILES;
  sim.lastShot = sim.elapsed;
  return true;
}

export function expireMoonProjectiles(sim) {
  sim.projectiles.forEach((shot,index) => {
    if (shot && sim.elapsed >= shot.expires) {
      sim.world.removeRigidBody(shot.body);
      sim.projectiles[index] = null;
    }
  });
}

export function isMoonShotBlocked(object) {
  if (findSeatChair(object)) return true;
  for (let node = object; node; node = node.parent) {
    if (/^(?:(?:Inner|Outer)Door|Chair)(?:_\d+)?$/i.test(node.name) ||
        /^DJ_(?:Booth|Turntable|Deck)(?:_|$)/i.test(node.name) || node.name === 'ProjectorQRCube') return true;
  }
  return false;
}
