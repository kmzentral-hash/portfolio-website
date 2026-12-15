import { test } from 'node:test'
import assert from 'node:assert/strict'
import { clearSegment, planRoute, stepOnFloor } from '../src/experience/motion.mjs'

const bounds = { minX: -5, maxX: 5, minZ: -5, maxZ: 5 }
const obstacles = [{ x: 2, z: 2, halfWidth: 0.75, halfDepth: 0.75 }]

test('Bewegungsgrenzen halten die Kamera innerhalb der Halle', () => {
  assert.deepEqual(stepOnFloor(4.9, -4.9, 0.2, -0.2, bounds, obstacles), [5, -5])
})

test('Kamera stößt an Einrichtung an und gleitet entlang der freien Achse', () => {
  assert.deepEqual(stepOnFloor(1, 2, 0.5, 0.25, bounds, obstacles), [1, 2.25])
  assert.deepEqual(stepOnFloor(2, 1, 0.25, 0.5, bounds, obstacles), [2.25, 1])
})
import layout from '../src/experience/furniture-layout.json' with { type: 'json' }

test('Kamera plant zwischen allen Stationen und Eingang freie Teilstrecken', () => {
  const limits = { minX: -12.4, maxX: 12.4, minZ: -12.4, maxZ: 12.4, radius: 12.4 }
  const furniture = [
    { x: layout.reception.x, z: layout.reception.z, halfWidth: 3.35, halfDepth: 1.55 },
    { x: 0, z: layout.displayZ, halfWidth: 4.75, halfDepth: 0.75 },
    ...layout.seatX.map(x => ({ x, z: layout.seatZ, halfWidth: 1.55, halfDepth: 1.55 })),
    ...layout.plants.map(([x, z]) => ({ x, z, halfWidth: 0.85, halfDepth: 0.85 })),
  ]
  const stops = [[0, 11.2], ...layout.stations.map(({ angle }) => {
    const rad = angle * Math.PI / 180
    return [Math.sin(rad) * 7.55, -Math.cos(rad) * 7.55]
  })]
  for (const source of stops) for (const target of stops) {
    if (source === target) continue
    const route = planRoute(source, target, limits, furniture)
    assert.ok(route, JSON.stringify([source, target]))
    assert.deepEqual(route.at(-1), target)
    assert.ok(route.slice(1).every((point, index) => clearSegment(route[index], point, limits, furniture)))
  }
  const nearReception = planRoute([4.2, -4.2], [-4.2, -4.2], limits, furniture)
  assert.ok(nearReception && nearReception.length > 2)
  assert.ok(nearReception.slice(1).every((point, index) =>
    clearSegment(nearReception[index], point, limits, furniture)))

  const blocker = { x: 0, z: 0, halfWidth: 0.2, halfDepth: 0.2 }
  assert.deepEqual(stepOnFloor(-0.3, 0, 0.65, 0, limits, [blocker]), [-0.3, 0])
})

test('Keine Pflanze verdeckt die Sichtlinie oder den Vordergrund einer Station', () => {
  function pointToSegmentDistance(px, pz, ax, az, bx, bz) {
    const dx = bx - ax
    const dz = bz - az
    const lenSq = dx * dx + dz * dz
    const t = lenSq ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq)) : 0
    return Math.hypot(px - (ax + t * dx), pz - (az + t * dz))
  }

  for (const station of layout.stations) {
    const rad = station.angle * Math.PI / 180
    const sx = Math.sin(rad) * layout.stationRadius
    const sz = -Math.cos(rad) * layout.stationRadius
    const vx = Math.sin(rad) * 7.55
    const vz = -Math.cos(rad) * 7.55
    // Verify entire 3.30 m tall panel fits inside 56° vertical FOV with >= 8% top & bottom margin
    const dist = Math.hypot(sx - vx, sz - vz)
    const visibleHeight = 2 * dist * Math.tan(28 * Math.PI / 180)
    assert.ok(visibleHeight >= 3.30 * 1.18, `Panel ${station.id} zu nah (${dist.toFixed(2)} m) für vollständige vertikale Sichtbarkeit`)
    for (const [px, pz] of layout.plants) {
      const distToSightline = pointToSegmentDistance(px, pz, vx, vz, sx, sz)
      assert.ok(
        distToSightline > 1.85,
        `Pflanze (${px}, ${pz}) liegt zu nah (${distToSightline.toFixed(2)} m) an der Sichtlinie von Station ${station.id}`,
      )
    }
  }
})
