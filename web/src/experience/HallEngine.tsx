import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ACESFilmicToneMapping, PCFShadowMap, Vector3 } from 'three'
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import type { PanelId, Quality } from './panels'
import Room from './Room'
import PostEffects from './PostEffects'
import { room, stations } from './room-plan'
import CameraRig from './CameraRig'
import type { CameraCommands } from './CameraRig'

export type ScreenRect = { left: number; top: number; width: number; height: number }

type Props = {
  panel?: PanelId
  viewMode: 'home' | 'main'
  glideTick: number
  selectPanel: (panel?: PanelId, from3d?: boolean) => void
  selectMain: () => void
  panelOverlayOpen: boolean
  onScreenRectChange?: (rect: ScreenRect | null) => void
  quality: Quality
  reducedMotion: boolean
  loading: ReactNode
  fallback: ReactNode
}

function PanelScreenProjector({ panel, active, onRect }: {
  panel?: PanelId; active: boolean; onRect?: (rect: ScreenRect | null) => void
}) {
  const invalidate = useThree(state => state.invalidate)
  const lastRef = useRef<string>('')
  const tl = useRef(new Vector3())
  const br = useRef(new Vector3())

  useEffect(() => {
    lastRef.current = ''
    if (!active || !panel) {
      onRect?.(null)
    } else {
      invalidate()
      const id = requestAnimationFrame(() => invalidate())
      return () => cancelAnimationFrame(id)
    }
  }, [active, panel, onRect, invalidate])

  useFrame(({ camera, size }) => {
    if (!active || !panel || !onRect) return
    const station = stations.find(s => s.id === panel)
    if (!station) return
    const dist = Math.hypot(camera.position.x - station.position[0], camera.position.z - station.position[2])
    const maxDist = size.width < size.height ? 12.0 : 6.2
    if (dist > maxDist) {
      if (lastRef.current !== 'none') {
        lastRef.current = 'none'
        onRect(null)
      }
      return
    }
    const c = Math.cos(station.yaw)
    const s = Math.sin(station.yaw)
    const halfW = 2.09
    const localZ = 0.085
    const [sx, sy, sz] = station.position
    // Top-left (-halfW, +2.18, localZ) and bottom-right (+halfW, -0.88, localZ) of KioskScreen
    tl.current.set(sx + (-halfW) * c + localZ * s, sy + 2.18, sz - (-halfW) * s + localZ * c).project(camera)
    br.current.set(sx + halfW * c + localZ * s, sy - 0.88, sz - halfW * s + localZ * c).project(camera)

    if (tl.current.z > 1 || br.current.z > 1) {
      if (lastRef.current !== 'none') {
        lastRef.current = 'none'
        onRect(null)
      }
      return
    }

    const x1 = (tl.current.x + 1) * 0.5 * size.width
    const y1 = (1 - tl.current.y) * 0.5 * size.height
    const x2 = (br.current.x + 1) * 0.5 * size.width
    const y2 = (1 - br.current.y) * 0.5 * size.height
    const left = Math.round(Math.min(x1, x2))
    const top = Math.round(Math.min(y1, y2))
    const width = Math.round(Math.abs(x2 - x1))
    const height = Math.round(Math.abs(y2 - y1))

    if (width < 120 || height < 100) {
      if (lastRef.current !== 'none') {
        lastRef.current = 'none'
        onRect(null)
      }
      return
    }

    const key = `${left},${top},${width},${height}`
    if (key !== lastRef.current) {
      lastRef.current = key
      onRect({ left, top, width, height })
    }
  })

  return null
}

function subscribeVisibility(change: () => void) {
  document.addEventListener('visibilitychange', change)
  return () => document.removeEventListener('visibilitychange', change)
}

function FrameStatus({ ready, failed }: { ready: () => void; failed: () => void }) {
  const renderer = useThree(state => state.gl)
  const frame = useRef<number | null>(null)
  useFrame(() => {
    if (frame.current !== null) return
    frame.current = requestAnimationFrame(ready)
  })

  useEffect(() => {
    const canvas = renderer.domElement
    function onContextLost(event: Event) {
      event.preventDefault()
      failed()
    }
    canvas.addEventListener('webglcontextlost', onContextLost)
    return () => {
      canvas.removeEventListener('webglcontextlost', onContextLost)
      if (frame.current !== null) cancelAnimationFrame(frame.current)
    }
  }, [renderer, failed])
  return null
}

function detectSoftwareRendering() {
  try {
    const probe = document.createElement('canvas')
    const context = probe.getContext('webgl2') || probe.getContext('webgl')
    if (!context) return false
    const info = context.getExtension('WEBGL_debug_renderer_info')
    const renderer = info ? String(context.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ''
    context.getExtension('WEBGL_lose_context')?.loseContext()
    return /swiftshader|llvmpipe|software renderer/i.test(renderer)
  } catch {
    return false
  }
}

export default function HallEngine({
  panel, viewMode, glideTick, selectPanel, selectMain, panelOverlayOpen, onScreenRectChange, quality, reducedMotion, loading, fallback,
}: Props) {
  const [phase, setPhase] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [panorama, setPanorama] = useState<boolean | null>(null)
  const [interior, setInterior] = useState<boolean | null>(null)
  const [floorTarget, setFloorTarget] = useState<[number, number] | null>(null)
  const ready = useCallback(() => setPhase('ready'), [])
  const failed = useCallback(() => setPhase('failed'), [])
  const [softwareRendering, setSoftwareRendering] = useState(detectSoftwareRendering)
  const container = useRef<HTMLDivElement>(null)
  const surface = useRef<HTMLDivElement>(null)
  const commands = useRef<CameraCommands>(null)
  const [onScreen, setOnScreen] = useState(true)

  useEffect(() => {
    const target = container.current
    if (!target || phase === 'failed') return
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting))
    observer.observe(target)
    return () => observer.disconnect()
  }, [phase])

  const visible = useSyncExternalStore(subscribeVisibility, () => !document.hidden)
  const running = visible && onScreen
  useEffect(() => {
    if (phase !== 'loading' || !running) return
    const timer = window.setTimeout(() => setPhase('failed'), 12000)
    return () => window.clearTimeout(timer)
  }, [phase, running])

  const handleFloorClick = useCallback((x: number, z: number) => {
    setFloorTarget([x, z])
    commands.current?.glideToFloor(x, z)
  }, [])

  const handleSelectPanel = useCallback((id: PanelId) => {
    setFloorTarget(null)
    selectPanel(id, true)
  }, [selectPanel])

  const handleSelectMain = useCallback(() => {
    setFloorTarget(null)
    selectMain()
  }, [selectMain])

  const handleGlideEnd = useCallback(() => {
    setFloorTarget(null)
  }, [])

  if (phase === 'failed') return fallback

  return <div ref={container} className="hall-player">
    <div ref={surface} className="hall-view"
      tabIndex={0} role="region" aria-label="Räumliche Ansicht" data-phase={phase}
      data-interior={interior === null ? 'loading' : interior ? 'ready' : 'fallback'}
      data-panorama={panorama === null ? 'loading' : panorama ? 'ready' : 'fallback'}
      onKeyDown={event => {
        if (event.key === 'Escape') commands.current?.stop()
      }}>
      <Canvas shadows={quality === 'full' && !softwareRendering ? 'percentage' : false} fallback={fallback}
        frameloop={running ? 'demand' : 'never'}
        dpr={softwareRendering ? 0.8 : quality === 'compact' ? 1 : [1, 1.5]}
        camera={{ position: room.entrance, near: 0.12, far: 120, fov: quality === 'compact' ? 72 : 56 }}
        onCreated={({ gl }) => {
          const context = gl.getContext()
          const info = context.getExtension('WEBGL_debug_renderer_info')
          if (info) {
            const renderer = String(context.getParameter(info.UNMASKED_RENDERER_WEBGL))
            setSoftwareRendering(/swiftshader|llvmpipe|software renderer/i.test(renderer))
          }
          gl.toneMapping = ACESFilmicToneMapping
          gl.toneMappingExposure = 0.94
          gl.shadowMap.type = PCFShadowMap
          gl.shadowMap.autoUpdate = false
          gl.shadowMap.needsUpdate = true
        }}
        gl={{
          antialias: !softwareRendering,
          powerPreference: 'high-performance',
          toneMapping: ACESFilmicToneMapping,
          toneMappingExposure: 0.94,
        }}>
        <FrameStatus ready={ready} failed={failed} />
        <CameraRig panel={panel} viewMode={viewMode} reset={glideTick} reduced={reducedMotion}
          commands={commands} surface={surface} onGlideEnd={handleGlideEnd} />
        <PanelScreenProjector panel={panel} active={panelOverlayOpen} onRect={onScreenRectChange} />
        <Room panel={panel} panelOverlayOpen={panelOverlayOpen} selectPanel={handleSelectPanel} selectMain={handleSelectMain} onFloorClick={handleFloorClick}
          floorTarget={floorTarget} quality={quality} interactive={true} reducedMotion={reducedMotion}
          running={running} onPanorama={setPanorama} onInterior={setInterior} reflections={quality === 'full' && !softwareRendering} />
        <PostEffects enabled={quality === 'full' && !softwareRendering} />
      </Canvas>
      {phase === 'loading' && loading}
    </div>
  </div>
}
