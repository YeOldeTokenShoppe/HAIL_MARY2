// Group by the owning fixture, not distance: nearby separate candlesticks
// should remain independent, while all arms of a chandelier share a light.
export function groupCandleLights(flames) {
  const groups = new Map();
  flames.forEach((flame, index) => {
    const key = flame.fixtureId || flame.key;
    if (!groups.has(key)) groups.set(key, { key, positions: [], indices: [] });
    const group = groups.get(key);
    group.positions.push(flame.position);
    group.indices.push(index);
  });
  return [...groups.values()].map(({ key, positions, indices }) => {
    const position = [0, 0, 0];
    positions.forEach(p => p.forEach((value, axis) => { position[axis] += value / positions.length; }));
    const radius = Math.max(...positions.map(p => Math.hypot(p[0] - position[0], p[1] - position[1], p[2] - position[2])));
    position[1] += 0.045;
    return { key, position, indices, distance: 2 + Math.min(radius, 0.75) };
  });
}

export function candleFlicker(time, index) {
  const t = time + index * 2.399;
  return 0.85 + 0.1 * Math.sin(t * 17) + 0.05 * Math.sin(t * 31.7);
}
