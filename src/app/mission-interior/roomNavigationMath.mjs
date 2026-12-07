// Keep upstairs movement over the actual mezzanine tiles, not its open atrium.
export function clampToWalkable(position, bounds, zones = []) {
  position.clamp(bounds.min, bounds.max);
  if (!zones.length || zones.some(zone => zone.containsPoint(position))) return position;
  let best = Infinity, bestX = position.x, bestY = position.y, bestZ = position.z;
  zones.forEach(zone => {
    const x = Math.max(zone.min.x, Math.min(zone.max.x, position.x));
    const y = Math.max(zone.min.y, Math.min(zone.max.y, position.y));
    const z = Math.max(zone.min.z, Math.min(zone.max.z, position.z));
    const distance = (x - position.x) ** 2 + (y - position.y) ** 2 + (z - position.z) ** 2;
    if (distance < best) { best = distance; bestX = x; bestY = y; bestZ = z; }
  });
  return position.set(bestX, bestY, bestZ);
}
