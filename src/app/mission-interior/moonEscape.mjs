import { MOON_DRIFT_SPEED } from './moonDrift.mjs';

export function createMoonEscape(position) {
  return { anchor: { ...position }, stalled: 0, remaining: 0, direction: null };
}

// Query only when stalled. Sample sphere clearance along candidate routes;
// physics remains responsible for every movement and collision.
export function chooseMoonEscape(position, blocked) {
  let best = null, bestScore = -Infinity;
  for (const y of [1, 0, -1]) for (const x of [-1, 0, 1]) for (const z of [-1, 0, 1]) {
    const length = Math.hypot(x, y, z);
    if (!length) continue;
    const direction = { x: x / length, y: y / length, z: z / length };
    let clearance = 0;
    for (let step = 1; step <= 12; step++) {
      const distance = step * 0.1;
      if (blocked({ x: position.x + direction.x * distance, y: position.y + direction.y * distance,
        z: position.z + direction.z * distance })) break;
      clearance = distance;
    }
    const score = clearance + direction.y * 0.15;
    if (clearance >= 0.2 && score > bestScore) { best = direction; bestScore = score; }
  }
  return best;
}

export function updateMoonEscape(state, position, velocity, delta, findDirection) {
  // Preserve deliberate projectile kicks.
  if (Math.hypot(velocity.x, velocity.y, velocity.z) > 0.6) {
    state.remaining = state.stalled = 0;
    state.anchor = { ...position };
    return null;
  }
  if (state.remaining > 0) {
    state.remaining = Math.max(0, state.remaining - delta);
    state.anchor = { ...position };
    return { x: state.direction.x * MOON_DRIFT_SPEED, y: state.direction.y * MOON_DRIFT_SPEED,
      z: state.direction.z * MOON_DRIFT_SPEED };
  }
  if (Math.hypot(position.x - state.anchor.x, position.y - state.anchor.y, position.z - state.anchor.z) > 0.3) {
    state.anchor = { ...position };
    state.stalled = 0;
  } else state.stalled += delta;
  if (state.stalled < 4) return null;
  state.stalled = 0;
  state.direction = findDirection();
  state.remaining = state.direction ? 3 : 0;
  return null;
}
