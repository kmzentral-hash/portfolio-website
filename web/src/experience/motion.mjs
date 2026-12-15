/** @typedef {{ minX: number, maxX: number, minZ: number, maxZ: number, radius?: number }} Bounds */
/** @typedef {{ x: number, z: number, halfWidth: number, halfDepth: number }} Obstacle */

/**
 * Apply one small movement step and preserve sliding along obstacles.
 * @param {number} x
 * @param {number} z
 * @param {number} dx
 * @param {number} dz
 * @param {Bounds} bounds
 * @param {readonly Obstacle[]} obstacles
 * @returns {[number, number]}
 */
export function stepOnFloor(x, z, dx, dz, bounds, obstacles) {
  const nextX = Math.max(bounds.minX, Math.min(bounds.maxX, x + dx))
  const nextZ = Math.max(bounds.minZ, Math.min(bounds.maxZ, z + dz))
  const safeX = clearSegment([x, z], [nextX, z], bounds, obstacles) ? nextX : x
  return [safeX, clearSegment([safeX, z], [safeX, nextZ], bounds, obstacles) ? nextZ : z]
}

/** @typedef {[number, number]} FloorPoint */

/**
 * @param {FloorPoint} from
 * @param {FloorPoint} to
 * @param {Bounds} bounds
 * @param {readonly Obstacle[]} obstacles
 */
export function clearSegment(from, to, bounds, obstacles) {
  if ([from, to].some(([x, z]) => x < bounds.minX || x > bounds.maxX ||
      z < bounds.minZ || z > bounds.maxZ || Math.hypot(x, z) > (bounds.radius ?? Infinity))) return false

  return obstacles.every(({ x, z, halfWidth, halfDepth }) => {
    let entry = 0
    let exit = 1
    for (const [axis, center, half] of [[0, x, halfWidth], [1, z, halfDepth]]) {
      const start = from[axis]
      const delta = to[axis] - start
      if (Math.abs(delta) < 1e-9) {
        if (Math.abs(start - center) > half) return true
        continue
      }
      const a = (center - half - start) / delta
      const b = (center + half - start) / delta
      entry = Math.max(entry, Math.min(a, b))
      exit = Math.min(exit, Math.max(a, b))
      if (entry > exit) return true
    }
    return false
  })
}

/**
 * Find the shortest route through clear lines of sight around furniture.
 * @param {FloorPoint} from
 * @param {FloorPoint} to
 * @param {Bounds} bounds
 * @param {readonly Obstacle[]} obstacles
 * @returns {FloorPoint[] | null}
 */
export function planRoute(from, to, bounds, obstacles) {
  if (clearSegment(from, to, bounds, obstacles)) return [from, to]
  const clearance = 0.16
  /** @type {FloorPoint[]} */
  const points = [from, to]
  for (const { x, z, halfWidth, halfDepth } of obstacles) {
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) {
      /** @type {FloorPoint} */
      const corner = [x + dx * (halfWidth + clearance), z + dz * (halfDepth + clearance)]
      if (clearSegment(corner, corner, bounds, obstacles)) points.push(corner)
    }
  }

  const distances = points.map(() => Infinity)
  const previous = points.map(() => -1)
  const pending = new Set(points.keys())
  distances[0] = 0
  while (pending.size) {
    let current = -1
    for (const index of pending) {
      if (current === -1 || distances[index] < distances[current]) current = index
    }
    if (!Number.isFinite(distances[current])) return null
    if (current === 1) {
      const route = []
      for (let index = 1; index !== -1; index = previous[index]) route.unshift(points[index])
      return route
    }
    pending.delete(current)
    for (const index of pending) {
      const a = points[current]
      const b = points[index]
      const distance = distances[current] + Math.hypot(b[0] - a[0], b[1] - a[1])
      if (distance < distances[index] && clearSegment(a, b, bounds, obstacles)) {
        distances[index] = distance
        previous[index] = current
      }
    }
  }
  return null
}
