// Start-to-start intervals use active playback seconds, independent of song tempo.
export function createWindowRipple(random = Math.random) {
  let elapsed = 0;
  let nextStart = 30 + random() * 30;
  return {
    update(delta) {
      elapsed += Number.isFinite(delta) ? Math.max(0, delta) : 0;
      while (elapsed >= nextStart + 4) nextStart += 30 + random() * 30;
      return elapsed < nextStart ? -1 : (elapsed - nextStart) / 4;
    },
  };
}
