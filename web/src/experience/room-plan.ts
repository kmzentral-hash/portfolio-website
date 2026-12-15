import layout from './furniture-layout.json'
import type { PanelId } from './panels'

export type Point = [number, number, number]

export const room = {
  radius: layout.radius,
  entrance: [0, 2.75, 11.2] as Point,
  entranceLook: [0, 2.6, -6.0] as Point,
  movement: { minX: -12.4, maxX: 12.4, minZ: -12.4, maxZ: 12.4, radius: 12.4 },
}

// Geometric center of the grand 4.40 × 3.30 m station display head (local y = +0.65 above station.position y = 1.65)
export const STATION_CENTER_Y = 2.30
// Distance 3.85 m (r = 7.55 from stationRadius 11.4) frames 100% of the 3.30 m panel cleanly inside 56° FOV
export const STATION_VIEW_RADIUS = 7.55

export const stations = layout.stations.map(({ id, angle }) => {
  const radians = angle * Math.PI / 180
  return {
    id: id as PanelId,
    position: [Math.sin(radians) * layout.stationRadius, 1.65, -Math.cos(radians) * layout.stationRadius] as Point,
    lookAt: [Math.sin(radians) * layout.stationRadius, STATION_CENTER_Y, -Math.cos(radians) * layout.stationRadius] as Point,
    yaw: -radians,
    view: [Math.sin(radians) * STATION_VIEW_RADIUS, STATION_CENTER_Y, -Math.cos(radians) * STATION_VIEW_RADIUS] as Point,
  }
})

export const cheesePosition: Point = [6.35, 0.006, -4.75]

export const obstacles = [
  { x: cheesePosition[0], z: cheesePosition[2], halfWidth: 0.93, halfDepth: 0.65 },
  { x: layout.reception.x, z: layout.reception.z, halfWidth: 3.35, halfDepth: 1.55 },
  { x: 0, z: layout.displayZ, halfWidth: 4.75, halfDepth: 0.75 },
  ...layout.seatX.map(x => ({ x, z: layout.seatZ, halfWidth: 1.55, halfDepth: 1.55 })),
  ...layout.plants.map(([x, z]) => ({ x, z, halfWidth: 0.85, halfDepth: 0.85 })),
]
