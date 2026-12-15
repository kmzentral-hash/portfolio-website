import { useEffect, useImperativeHandle, useRef } from 'react'
import type { RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Euler, Matrix4, PerspectiveCamera, Quaternion, Vector3 } from 'three'
import { obstacles, room, stations } from './room-plan'
import { planRoute, stepOnFloor } from './motion.mjs'
import type { Direction, PanelId } from './panels'

export type CameraCommands = {
  stop: () => void
  glideToFloor: (x: number, z: number) => void
  glideToPanel: (id?: PanelId) => void
  glideToMainDisplay: () => void
}

const movementKeys: Partial<Record<string, Direction>> = {
  w: 'forward', ArrowUp: 'forward', s: 'back', ArrowDown: 'back',
  a: 'left', ArrowLeft: 'left', d: 'right', ArrowRight: 'right',
}

function move(position: Vector3, directions: Set<Direction>, yaw: number, distance: number) {
  const x = Number(directions.has('right')) - Number(directions.has('left'))
  const z = Number(directions.has('back')) - Number(directions.has('forward'))
  if (!x && !z) return
  const factor = distance / Math.hypot(x, z)
  const dx = (Math.cos(yaw) * x + Math.sin(yaw) * z) * factor
  const dz = (-Math.sin(yaw) * x + Math.cos(yaw) * z) * factor
  const [nextX, nextZ] = stepOnFloor(position.x, position.z, dx, dz, room.movement, obstacles)
  position.set(nextX, position.y, nextZ)
}

type Travel = {
  points: Vector3[]; lengths: number[]; total: number
  oldRotation: Quaternion; rotation: Quaternion; elapsed: number; duration: number
}

function clampToWalkable(x: number, z: number): [number, number] {
  const maxR = room.movement.radius - 0.35
  const dist = Math.hypot(x, z)
  const clampedX = dist > maxR ? x * maxR / dist : x
  const clampedZ = dist > maxR ? z * maxR / dist : z
  return [clampedX, clampedZ]
}

export default function CameraRig({ panel, viewMode, reset, reduced, commands, surface, onGlideEnd }: {
  panel?: PanelId; viewMode?: 'home' | 'main'; reset: number; reduced: boolean
  commands: RefObject<CameraCommands | null>; surface: RefObject<HTMLDivElement | null>
  onGlideEnd?: () => void
}) {
  const camera = useThree(state => state.camera)
  const size = useThree(state => state.size)
  const renderer = useThree(state => state.gl)
  const invalidate = useThree(state => state.invalidate)
  const travel = useRef<Travel | null>(null)
  const angles = useRef(new Euler(0, 0, 0, 'YXZ'))
  const pressed = useRef(new Map<string, Direction>())
  const directionSet = useRef(new Set<Direction>())
  const initial = useRef(true)

  function computeFitDistance(panelW: number, panelH: number, minDist: number, maxDist: number) {
    const fovDeg = camera instanceof PerspectiveCamera ? camera.fov : 56
    const vFov = (fovDeg * Math.PI) / 180
    const aspect = size.width / Math.max(1, size.height)
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect)
    const dHeight = (panelH * 1.2) / (2 * Math.tan(vFov / 2))
    const dWidth = (panelW * 1.14) / (2 * Math.tan(hFov / 2))
    return Math.min(maxDist, Math.max(minDist, dHeight, dWidth))
  }

  function startGlide(destination: Vector3, rotation: Quaternion, instant: boolean) {
    const route = planRoute([camera.position.x, camera.position.z], [destination.x, destination.z], room.movement, obstacles)
    travel.current = null
    if (!route) return false
    if (instant) {
      camera.position.copy(destination)
      camera.quaternion.copy(rotation)
      camera.updateMatrixWorld()
      angles.current.setFromQuaternion(rotation, 'YXZ')
      onGlideEnd?.()
    } else {
      const fromY = camera.position.y
      const points = route.map(([x, z], index) =>
        new Vector3(x, fromY + (destination.y - fromY) * index / (route.length - 1), z))
      const lengths = points.slice(1).map((point, index) => point.distanceTo(points[index]))
      const total = lengths.reduce((sum, length) => sum + length, 0)
      travel.current = {
        points, lengths, total, oldRotation: camera.quaternion.clone(), rotation,
        duration: Math.max(0.75, total / 5.8), elapsed: 0,
      }
    }
    invalidate()
    return true
  }

  function flyToPanel(id?: PanelId, allowInstantInitial = false) {
    const station = stations.find(item => item.id === id)
    if (!station) {
      const portrait = size.width < size.height
      const destination = portrait ? new Vector3(0, 2.85, 12.1) : new Vector3(...room.entrance)
      const target = new Vector3(...room.entranceLook)
      const rotation = new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(destination, target, camera.up))
      const instant = reduced || (allowInstantInitial && initial.current)
      startGlide(destination, rotation, instant)
      return
    }
    const target = new Vector3(...station.lookAt)
    const baseDist = computeFitDistance(4.40, 3.30, 3.85, 9.6)
    const stationR = Math.hypot(station.position[0], station.position[2])
    const instant = reduced
    // Try ideal fit distance first; if blocked by reception desk in portrait, step slightly further back along the ray
    const offsets = [0, 0.7, 1.4, 2.1, -0.7, -1.4]
    for (const offset of offsets) {
      const dist = Math.min(10.6, Math.max(3.6, baseDist + offset))
      const viewR = Math.max(0.8, stationR - dist)
      const factor = viewR / stationR
      const destination = new Vector3(station.position[0] * factor, station.lookAt[1], station.position[2] * factor)
      const rotation = new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(destination, target, camera.up))
      if (startGlide(destination, rotation, instant)) return
    }
    // Final fallback: glide directly to ideal vantage point if obstacle margin was tight
    const fallbackFactor = Math.max(0.8, stationR - baseDist) / stationR
    const fallbackDest = new Vector3(station.position[0] * fallbackFactor, station.lookAt[1], station.position[2] * fallbackFactor)
    const fallbackRot = new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(fallbackDest, target, camera.up))
    camera.position.copy(fallbackDest)
    camera.quaternion.copy(fallbackRot)
    camera.updateMatrixWorld()
    angles.current.setFromQuaternion(fallbackRot, 'YXZ')
    onGlideEnd?.()
    invalidate()
  }

  function flyToMainDisplay() {
    const dist = computeFitDistance(8.16, 4.32, 9.0, 16.5)
    const targetZ = -11.18
    const destZ = Math.min(11.8, targetZ + dist)
    const destination = new Vector3(0, 3.35, destZ)
    const target = new Vector3(0, 3.35, targetZ)
    const rotation = new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(destination, target, camera.up))
    startGlide(destination, rotation, reduced)
  }

  useEffect(() => {
    if (!panel && viewMode === 'main') flyToMainDisplay()
    else flyToPanel(panel, true)
    initial.current = false
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panel, viewMode, reset, reduced, camera, invalidate, size.width, size.height])

  useImperativeHandle(commands, () => ({
    stop() {
      travel.current = null
      angles.current.setFromQuaternion(camera.quaternion, 'YXZ')
      onGlideEnd?.()
      invalidate()
    },
    glideToPanel(id) {
      flyToPanel(id, false)
    },
    glideToMainDisplay() {
      flyToMainDisplay()
    },
    glideToFloor(rawX, rawZ) {
      const [cx, cz] = clampToWalkable(rawX, rawZ)
      const dx = cx - camera.position.x
      const dz = cz - camera.position.z
      if (Math.hypot(dx, dz) < 0.25) return
      const destination = new Vector3(cx, 1.92, cz)
      // Gently orient camera along glide direction at comfortable eye-level horizon
      const lookTarget = new Vector3(cx + dx * 0.45, 1.82, cz + dz * 0.45)
      const rotation = new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(destination, lookTarget, camera.up))
      startGlide(destination, rotation, reduced)
    },
  }))

  // Always-on smooth mouse-drag look + subtle keyboard navigation when canvas is focused
  useEffect(() => {
    const container = surface.current
    const canvas = renderer.domElement
    let drag: { id: number; startX: number; startY: number; x: number; y: number; moved: boolean } | null = null

    function down(event: KeyboardEvent) {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
      const direction = movementKeys[key]
      if (!direction || event.altKey || event.ctrlKey || event.metaKey) return
      event.preventDefault()
      travel.current = null
      angles.current.setFromQuaternion(camera.quaternion, 'YXZ')
      pressed.current.set(key, direction)
      invalidate()
    }
    function up(event: KeyboardEvent) {
      pressed.current.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key)
    }
    function clear() { pressed.current.clear() }
    function start(event: PointerEvent) {
      if (event.button !== 0 || drag) return
      drag = { id: event.pointerId, startX: event.clientX, startY: event.clientY, x: event.clientX, y: event.clientY, moved: false }
    }
    function turn(event: PointerEvent) {
      if (drag?.id !== event.pointerId) return
      if (!drag.moved && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 10) {
        drag.moved = true
        travel.current = null
        angles.current.setFromQuaternion(camera.quaternion, 'YXZ')
        canvas.setPointerCapture(event.pointerId)
      }
      if (!drag.moved) return
      angles.current.y -= (event.clientX - drag.x) * 0.0038
      angles.current.x = Math.max(-0.95, Math.min(0.95, angles.current.x - (event.clientY - drag.y) * 0.0038))
      angles.current.z = 0
      camera.quaternion.setFromEuler(angles.current)
      drag.x = event.clientX
      drag.y = event.clientY
      invalidate()
    }
    function end(event: PointerEvent) {
      if (drag?.id !== event.pointerId) return
      if (drag.moved && canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId)
      }
      drag = null
    }

    container?.addEventListener('keydown', down)
    container?.addEventListener('blur', clear)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', clear)
    document.addEventListener('visibilitychange', clear)
    canvas.addEventListener('pointerdown', start)
    window.addEventListener('pointermove', turn)
    window.addEventListener('pointerup', end)
    canvas.addEventListener('lostpointercapture', end)
    return () => {
      clear()
      container?.removeEventListener('keydown', down)
      container?.removeEventListener('blur', clear)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clear)
      document.removeEventListener('visibilitychange', clear)
      canvas.removeEventListener('pointerdown', start)
      window.removeEventListener('pointermove', turn)
      window.removeEventListener('pointerup', end)
      canvas.removeEventListener('lostpointercapture', end)
    }
  }, [camera, invalidate, renderer, surface])

  useFrame((_, delta) => {
    const active = travel.current
    if (active) {
      active.elapsed += Math.min(delta, 0.05)
      const t = Math.min(1, active.elapsed / active.duration)
      // Silky quintic ease-in-out for floating hover feel
      const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
      let distance = active.total * ease
      let segment = 0
      while (segment < active.lengths.length - 1 && distance > active.lengths[segment]) {
        distance -= active.lengths[segment++]
      }
      camera.position.lerpVectors(active.points[segment], active.points[segment + 1],
        active.lengths[segment] ? Math.min(1, distance / active.lengths[segment]) : 1)
      camera.quaternion.slerpQuaternions(active.oldRotation, active.rotation, ease)
      angles.current.setFromQuaternion(camera.quaternion, 'YXZ')
      if (t === 1) {
        travel.current = null
        onGlideEnd?.()
      } else {
        invalidate()
      }
    }
    if (!pressed.current.size) return
    const directions = directionSet.current
    directions.clear()
    for (const direction of pressed.current.values()) directions.add(direction)
    move(camera.position, directions, angles.current.y, Math.min(delta, 0.05) * 2.7)
    invalidate()
  })
  return null
}
