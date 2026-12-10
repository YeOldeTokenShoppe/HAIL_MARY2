// Slow, continuous motion; collisions keep control of the direction.
export const MOON_DRIFT_SPEED = 0.24;

export function initialMoonVelocity(index) {
  const angle = index * 2.399963229728653;
  const y = (index % 2 ? -1 : 1) * (0.12 + (index % 3) * 0.015);
  const horizontal = Math.sqrt(MOON_DRIFT_SPEED ** 2 - y ** 2);
  return { x: Math.cos(angle) * horizontal, y, z: Math.sin(angle) * horizontal };
}

export function maintainMoonDrift(velocity, index, delta) {
  const speed = Math.hypot(velocity.x, velocity.y, velocity.z);
  if (speed < 0.005) return initialMoonVelocity(index);
  const dt = Math.max(0, delta);
  const nextSpeed = speed + (MOON_DRIFT_SPEED - speed) * (1 - Math.exp(-0.28 * dt));
  let y = velocity.y * nextSpeed / speed;
  // Collisions can flatten a trajectory. Gently recover vertical travel without
  // reversing a rebound or snapping away from projectile impulses.
  const minimumY = nextSpeed * 0.5;
  if (Math.abs(y) < minimumY) {
    const direction = Math.abs(y) > 0.0001 ? Math.sign(y) : (index % 2 ? -1 : 1);
    y += (direction * minimumY - y) * (1 - Math.exp(-0.45 * dt));
  }
  const horizontal = Math.hypot(velocity.x, velocity.z);
  const scale = horizontal > 0 ? Math.sqrt(Math.max(0, nextSpeed ** 2 - y ** 2)) / horizontal : 0;
  return { x: velocity.x * scale, y, z: velocity.z * scale };
}
