import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CanvasTexture, Color, DoubleSide, MultiplyBlending, Object3D, SRGBColorSpace, TextureLoader, Vector3 } from 'three'
import type { InstancedMesh, MeshBasicMaterial, MeshStandardMaterial, Texture } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { extend, useFrame, useThree } from '@react-three/fiber'
import PremiumDetails from './PremiumDetails'
import { Exterior, Plant } from './Landscape'
import { room, stations } from './room-plan'
import type { Point } from './room-plan'
import { panels } from './panels'
import type { PanelId, Quality } from './panels'
import { getSlidesForPanel, mainDisplaySlides } from './panel-presentations'
import type { PresentationSlide } from './panel-presentations'
import { Panorama, Stone } from './RoomMaterials'
import FalconFlight from './FalconFlight'
import CheeseAndMouse from './CheeseAndMouse'
import InteriorModel from './InteriorModel'
import FloorReflection from './FloorReflection'
import furniture from './furniture-layout.json'

const RoundedBox = extend(RoundedBoxGeometry)

type Box = { position: Point; size: Point; color: string; yaw?: number }

// Coordinated with grand R = 14.5 m hall-interior.glb monolith & oval reception desk (unified R = 11.4 m circle)
const DISPLAY_Y = 3.35
const DISPLAY_FRONT_Z = furniture.displayZ + 0.23
const DISPLAY_SIZE: [number, number] = [8.16, 4.32]
const RECEPTION_RX = 2.94
const RECEPTION_RZ = 1.18

const stationSubtitles: Record<PanelId, string> = {
  web: 'Websites & Portale',
  welten: 'Virtuelle Showrooms',
  apps: 'Mobile & Web-Apps',
  ki: 'Intelligente Systeme',
  portfolio: 'Referenzen & Demos',
  preise: 'Pakete & Beratung',
  kontakt: 'Projekt starten',
}

const perimeter = Array.from({ length: 48 }, (_, index) => {
  const angle = 2 * Math.PI * index / 48
  return { angle, x: Math.sin(angle) * room.radius, z: Math.cos(angle) * room.radius }
})
const panelWidth = 2 * room.radius * Math.tan(Math.PI / 48)

const perimeterStructure: Box[] = []
for (const { angle, x, z } of perimeter) {
  perimeterStructure.push({ position: [x, 0.36, z], size: [panelWidth, 0.72, 0.20], color: '#eff5fb', yaw: angle })
  perimeterStructure.push({ position: [x, 6.72, z], size: [panelWidth, 0.96, 0.26], color: '#f4f9fd', yaw: angle })
  perimeterStructure.push({ position: [x, 3.54, z], size: [0.09, 6.12, 0.14], color: '#c4d6e6', yaw: angle })
}

function Architecture({ modelReady }: { modelReady: boolean }) {
  const mesh = useRef<InstancedMesh>(null)
  const items = useMemo(() => {
    if (modelReady) return perimeterStructure
    return [
      { position: [0, DISPLAY_Y, furniture.displayZ] as Point, size: [5.15, 2.9, 0.22] as Point, color: '#e6eff7' },
      ...perimeterStructure,
    ]
  }, [modelReady])

  useEffect(() => {
    const target = mesh.current
    if (!target) return
    const box = new Object3D()
    const color = new Color()
    for (const [index, item] of items.entries()) {
      box.position.set(...item.position)
      box.scale.set(...item.size)
      box.rotation.y = item.yaw ?? 0
      box.updateMatrix()
      target.setMatrixAt(index, box.matrix)
      target.setColorAt(index, color.set(item.color))
    }
    target.instanceMatrix.needsUpdate = true
    if (target.instanceColor) target.instanceColor.needsUpdate = true
    target.computeBoundingSphere()
  }, [items])

  return <instancedMesh key={items.length} ref={mesh} castShadow receiveShadow args={[undefined, undefined, items.length]}>
    <boxGeometry /><meshStandardMaterial roughness={0.28} metalness={0.12} envMapIntensity={1.1} />
  </instancedMesh>
}

function drawOrbitalWordmark(ctx: CanvasRenderingContext2D, centerX: number, baselineY: number, fontSize: number, glow: boolean) {
  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.font = `600 ${fontSize}px 'Segoe UI', system-ui, -apple-system, sans-serif`

  if (glow) {
    ctx.shadowColor = 'rgba(0, 217, 255, 0.72)'
    ctx.shadowBlur = fontSize * 0.24
  }
  ctx.fillStyle = '#ffffff'
  ctx.fillText('MausOrbit', centerX, baselineY)

  // Orbital swoosh arc sweeping from lower-left under wordmark up to right dot
  const textWidth = ctx.measureText('MausOrbit').width
  const swoopGrad = ctx.createLinearGradient(centerX - textWidth * 0.45, baselineY, centerX + textWidth * 0.58, baselineY - fontSize * 0.8)
  swoopGrad.addColorStop(0, 'rgba(0, 217, 255, 0.15)')
  swoopGrad.addColorStop(0.5, '#4ee8ff')
  swoopGrad.addColorStop(1, '#ffffff')

  ctx.strokeStyle = swoopGrad
  ctx.lineWidth = Math.max(2.5, fontSize * 0.055)
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(centerX - textWidth * 0.14, baselineY + fontSize * 0.24)
  ctx.quadraticCurveTo(
    centerX + textWidth * 0.46,
    baselineY + fontSize * 0.14,
    centerX + textWidth * 0.56,
    baselineY - fontSize * 0.62,
  )
  ctx.stroke()

  // Orbiting cyan-white dot
  const dotX = centerX + textWidth * 0.56
  const dotY = baselineY - fontSize * 0.68
  ctx.fillStyle = '#a8f4ff'
  ctx.beginPath()
  ctx.arc(dotX, dotY, Math.max(3.5, fontSize * 0.075), 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  startY: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number,
) {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let current = ''
  let truncated = false
  for (let i = 0; i < words.length; i++) {
    const word = words[i]
    const candidate = current ? `${current} ${word}` : word
    if (ctx.measureText(candidate).width <= maxWidth || !current) {
      current = candidate
    } else if (lines.length < maxLines - 1) {
      lines.push(current)
      current = word
    } else {
      truncated = true
      break
    }
  }
  if (current) lines.push(current)
  const lastIdx = lines.length - 1
  if (lastIdx >= 0 && (truncated || ctx.measureText(lines[lastIdx]).width > maxWidth)) {
    let trimmed = lines[lastIdx].replace(/[,;:\-–\s]+$/, '')
    while (trimmed.length > 4 && ctx.measureText(trimmed + '…').width > maxWidth) {
      trimmed = trimmed.slice(0, -1).replace(/[,;:\-–\s]+$/, '')
    }
    lines[lastIdx] = trimmed + '…'
  }
  let y = startY
  for (const line of lines) {
    ctx.fillText(line, x, y)
    y += lineHeight
  }
  return y
}

function HeroDisplay({ compact, reducedMotion, onClick }: {
  compact: boolean; reducedMotion: boolean; onClick?: () => void
}) {
  const [hovering, setHovering] = useState(false)
  const target = useRef<MeshStandardMaterial>(null)
  const invalidate = useThree(state => state.invalidate)

  useEffect(() => {
    if (!hovering) return
    document.body.style.cursor = 'pointer'
    return () => { document.body.style.cursor = '' }
  }, [hovering])

  useEffect(() => {
    const surface = target.current
    if (!surface) return
    const scale = compact ? 0.5 : 1
    const w = 1600
    const h = 880
    const canvas = document.createElement('canvas')
    canvas.width = w * scale
    canvas.height = h * scale
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.scale(scale, scale)

    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = compact ? 1 : 4
    surface.map = texture
    surface.emissiveMap = texture
    surface.needsUpdate = true

    const slideDuration = 11000
    const startTime = performance.now()

    function draw(now: number) {
      if (!ctx || !surface) return
      const elapsed = reducedMotion ? 0 : now - startTime
      const totalSlides = mainDisplaySlides.length
      const slideIdx = Math.floor(elapsed / slideDuration) % totalSlides
      const slideProgress = reducedMotion ? 0 : (elapsed % slideDuration) / slideDuration
      const fadeIn = reducedMotion ? 1 : Math.min(1, slideProgress / 0.1)
      const slide = mainDisplaySlides[slideIdx]
      const waveShift = reducedMotion ? 0 : Math.sin(elapsed * 0.0008) * 26

      // Rich Deep-Ocean gradient
      const bg = ctx.createLinearGradient(0, 0, w, h)
      bg.addColorStop(0, '#05162b')
      bg.addColorStop(0.55, '#0b2646')
      bg.addColorStop(1, '#152d46')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, w, h)

      // Subtle ambient radial glow
      const glow = ctx.createRadialGradient(w * 0.5 + waveShift * 2, h * 0.36, 40, w * 0.5, h * 0.45, w * 0.52)
      glow.addColorStop(0, 'rgba(0, 180, 255, 0.17)')
      glow.addColorStop(1, 'rgba(6, 24, 46, 0)')
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, w, h)

      // Animated luminous cyan orbital light waves
      ctx.save()
      for (let i = 0; i < 5; i++) {
        const waveGrad = ctx.createLinearGradient(w * 0.28, h, w, h * 0.38)
        waveGrad.addColorStop(0, 'rgba(0, 140, 255, 0)')
        waveGrad.addColorStop(0.45, i === 2 ? 'rgba(0, 217, 255, 0.9)' : 'rgba(0, 185, 255, 0.42)')
        waveGrad.addColorStop(1, 'rgba(155, 238, 255, 0.82)')
        ctx.strokeStyle = waveGrad
        ctx.lineWidth = i === 2 ? 6 : 2.5
        ctx.shadowColor = '#00d9ff'
        ctx.shadowBlur = i === 2 ? 20 : 8
        ctx.beginPath()
        ctx.moveTo(w * (0.28 + i * 0.055), h + 16)
        ctx.bezierCurveTo(
          w * (0.58 + i * 0.03), h * (0.94 - i * 0.025) + waveShift * 0.4,
          w * (0.80 + i * 0.02), h * (0.78 - i * 0.045) - waveShift * 0.6,
          w + 20, h * (0.42 + i * 0.06) + waveShift * 0.3,
        )
        ctx.stroke()
      }
      ctx.restore()

      ctx.save()
      ctx.globalAlpha = fadeIn
      const yOffset = (1 - fadeIn) * 18

      if (slide.kind === 'brand') {
        drawOrbitalWordmark(ctx, w * 0.5, h * 0.35 + yOffset, 168, true)
        ctx.textAlign = 'center'
        ctx.fillStyle = '#ffffff'
        ctx.font = "500 70px 'Segoe UI', system-ui, -apple-system, sans-serif"
        ctx.fillText(slide.tagline, w * 0.5, h * 0.55 + yOffset)
        ctx.fillText(slide.tagline2, w * 0.5, h * 0.66 + yOffset)
        ctx.fillStyle = '#92e6ff'
        ctx.font = "400 46px 'Segoe UI', system-ui, -apple-system, sans-serif"
        ctx.fillText(slide.subline, w * 0.5, h * 0.79 + yOffset)
      } else {
        ctx.textAlign = 'left'
        ctx.fillStyle = '#00d9ff'
        ctx.fillRect(108, 108 + yOffset, 118, 6)
        ctx.fillStyle = '#84e0ff'
        ctx.font = "500 34px 'Segoe UI', system-ui, -apple-system, sans-serif"
        ctx.fillText(slide.eyebrow, 108, 178 + yOffset)

        ctx.fillStyle = '#ffffff'
        ctx.font = "500 88px 'Segoe UI', system-ui, -apple-system, sans-serif"
        ctx.fillText(slide.heading, 108, 304 + yOffset, w - 216)

        let by = 430 + yOffset
        for (const bullet of slide.bullets) {
          ctx.fillStyle = '#00d9ff'
          ctx.beginPath()
          ctx.arc(124, by - 16, 11, 0, Math.PI * 2)
          ctx.fill()
          ctx.fillStyle = '#eef8ff'
          ctx.font = "400 54px 'Segoe UI', system-ui, -apple-system, sans-serif"
          ctx.fillText(bullet, 162, by, w - 270)
          by += 98
        }
      }
      ctx.restore()

      // Slide progress bar + indicator dots at bottom
      const barW = w - 220
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)'
      ctx.fillRect(110, h - 52, barW, 4)
      ctx.fillStyle = '#00d9ff'
      ctx.fillRect(110, h - 52, barW * (reducedMotion ? 0.33 : slideProgress), 4)

      for (let i = 0; i < totalSlides; i++) {
        ctx.fillStyle = i === slideIdx ? '#38eeff' : 'rgba(255, 255, 255, 0.28)'
        ctx.beginPath()
        ctx.arc(w - 110 - (totalSlides - 1 - i) * 26, h - 82, i === slideIdx ? 7 : 5, 0, Math.PI * 2)
        ctx.fill()
      }

      // Crisp inner bezel hairline
      ctx.strokeStyle = 'rgba(0, 217, 255, 0.3)'
      ctx.lineWidth = 4
      ctx.strokeRect(6, 6, w - 12, h - 12)

      texture.needsUpdate = true
      invalidate()
    }

    draw(startTime)
    if (reducedMotion) {
      return () => {
        surface.map = null
        surface.emissiveMap = null
        texture.dispose()
      }
    }

    const timer = window.setInterval(() => {
      if (!document.hidden) draw(performance.now())
    }, 180)
    return () => {
      window.clearInterval(timer)
      surface.map = null
      surface.emissiveMap = null
      texture.dispose()
    }
  }, [compact, reducedMotion, invalidate])

  return <mesh position={[0, DISPLAY_Y, DISPLAY_FRONT_Z]}
    onPointerOver={onClick ? event => { event.stopPropagation(); setHovering(true) } : undefined}
    onPointerOut={onClick ? () => setHovering(false) : undefined}
    onClick={onClick ? event => {
      if (event.delta > 14) return
      event.stopPropagation()
      onClick()
    } : undefined}>
    <planeGeometry args={DISPLAY_SIZE} />
    <meshStandardMaterial ref={target} roughness={0.26} metalness={0} envMapIntensity={0.38}
      emissive="#ffffff" emissiveIntensity={0.44} toneMapped={false} />
  </mesh>
}

function drawReceptionWordmark(ctx: CanvasRenderingContext2D, centerX: number, baselineY: number, fontSize: number) {
  ctx.save()
  ctx.textBaseline = 'alphabetic'
  ctx.font = `800 ${fontSize}px system-ui, -apple-system, sans-serif`

  const leftText = 'Maus'
  const rightText = 'Orbit'
  const leftWidth = ctx.measureText(leftText).width
  const rightWidth = ctx.measureText(rightText).width
  const totalWidth = leftWidth + rightWidth
  const startX = centerX - totalWidth * 0.5

  // Subtle architectural drop shadow for crisp readability on white reception front
  ctx.shadowColor = 'rgba(18, 43, 70, 0.24)'
  ctx.shadowBlur = fontSize * 0.14
  ctx.shadowOffsetY = fontSize * 0.04

  ctx.textAlign = 'left'
  ctx.fillStyle = '#122b46'
  ctx.fillText(leftText, startX, baselineY)

  ctx.fillStyle = '#007ae6'
  ctx.fillText(rightText, startX + leftWidth, baselineY)

  // Clean cyan-to-electric-blue orbital swoosh arc
  ctx.shadowColor = 'rgba(0, 184, 235, 0.35)'
  ctx.shadowBlur = fontSize * 0.12
  ctx.shadowOffsetY = 0
  const swoopGrad = ctx.createLinearGradient(startX + totalWidth * 0.35, baselineY, startX + totalWidth * 1.08, baselineY - fontSize * 0.78)
  swoopGrad.addColorStop(0, '#007ae6')
  swoopGrad.addColorStop(0.65, '#00b8eb')
  swoopGrad.addColorStop(1, '#38dcff')

  ctx.strokeStyle = swoopGrad
  ctx.lineWidth = Math.max(4, fontSize * 0.065)
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(startX + totalWidth * 0.34, baselineY + fontSize * 0.22)
  ctx.quadraticCurveTo(
    startX + totalWidth * 0.94,
    baselineY + fontSize * 0.14,
    startX + totalWidth * 1.05,
    baselineY - fontSize * 0.60,
  )
  ctx.stroke()

  // Crisp cyan orbital dot
  ctx.fillStyle = '#00b8eb'
  ctx.beginPath()
  ctx.arc(startX + totalWidth * 1.06, baselineY - fontSize * 0.68, Math.max(5, fontSize * 0.085), 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function ReceptionLogo({ compact, reducedMotion, running }: {
  compact: boolean; reducedMotion: boolean; running: boolean
}) {
  const material = useRef<MeshBasicMaterial>(null)
  const render = useRef<((elapsed: number) => void) | null>(null)
  const elapsed = useRef(0)
  const lastFrame = useRef(0)
  const invalidate = useThree(state => state.invalidate)
  const screenPosition = useMemo(() => new Vector3(), [])

  useEffect(() => {
    const surface = material.current
    if (!surface) return
    const scale = compact ? 0.5 : 1
    const width = 1024
    const height = 256
    const fontSize = 122
    const baseline = height * 0.66
    const canvas = document.createElement('canvas')
    canvas.width = width * scale
    canvas.height = height * scale
    const logo = document.createElement('canvas')
    logo.width = canvas.width
    logo.height = canvas.height
    const ctx = canvas.getContext('2d')
    const stamp = logo.getContext('2d')
    if (!ctx || !stamp) return

    ctx.scale(scale, scale)
    stamp.scale(scale, scale)
    drawReceptionWordmark(stamp, width / 2, baseline, fontSize)
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = compact ? 1 : 4
    surface.map = texture
    surface.needsUpdate = true

    const text = 'MausOrbit'
    ctx.font = `800 ${fontSize}px system-ui, -apple-system, sans-serif`
    const left = (width - ctx.measureText(text).width) * 0.5
    const letters = Array.from(text, (letter, index) => ({
      letter,
      x: left + ctx.measureText(text.slice(0, index)).width,
      color: index < 4 ? '#122b46' : '#007ae6',
    }))
    const fade = ctx.createLinearGradient(0, 0, width, 0)
    fade.addColorStop(0, 'transparent')
    fade.addColorStop(0.13, 'black')
    fade.addColorStop(0.87, 'black')
    fade.addColorStop(1, 'transparent')

    function draw(time: number) {
      if (!ctx) return
      ctx.clearRect(0, 0, width, height)
      const phase = time % 12.4
      if (reducedMotion || (phase >= 1.65 && phase < 4)) {
        ctx.drawImage(logo, 0, 0, width, height)
      } else if (phase < 1.65) {
        const reveal = Math.min(1, Math.max(0, (phase - 1.39) / 0.26))
        ctx.globalAlpha = reveal
        ctx.drawImage(logo, 0, 0, width, height)
        letters.forEach(({ letter, x, color }, index) => {
          const progress = Math.min(1, Math.max(0, (phase - index * 0.095) / 0.62))
          const shift = (1 - progress) ** 3
          ctx.globalAlpha = progress * (1 - reveal)
          ctx.fillStyle = color
          ctx.fillText(letter, x + (100 + index * 13) * shift, baseline - (index % 2 ? -92 : 108) * shift)
        })
        ctx.globalAlpha = 1
      } else {
        const scroll = phase - 4
        const stride = 855
        const distance = (scroll * 213) % stride
        ctx.globalAlpha = Math.min(1, (12.4 - phase) / 0.55)
        ctx.drawImage(logo, -distance, 0, width, height)
        ctx.drawImage(logo, stride - distance, 0, width, height)
        ctx.globalAlpha = 1
        ctx.globalCompositeOperation = 'destination-in'
        ctx.fillStyle = fade
        ctx.fillRect(0, 0, width, height)
        ctx.globalCompositeOperation = 'source-over'
      }
      texture.needsUpdate = true
    }

    elapsed.current = 0
    lastFrame.current = 0
    render.current = draw
    draw(1.65)
    invalidate()
    return () => {
      render.current = null
      surface.map = null
      texture.dispose()
    }
  }, [compact, invalidate, reducedMotion])

  useFrame(({ camera }, delta) => {
    if (!running || reducedMotion || !render.current) return
    screenPosition.set(furniture.reception.x, 0.62, furniture.reception.z + RECEPTION_RZ).project(camera)
    if (screenPosition.z < -1 || screenPosition.z > 1 || Math.abs(screenPosition.x) > 1.3 || Math.abs(screenPosition.y) > 1.3) return
    elapsed.current += Math.min(delta, 0.18)
    if (elapsed.current - lastFrame.current >= 1 / 24) {
      render.current(elapsed.current)
      lastFrame.current = elapsed.current
    }
    invalidate()
  })

  const arc = Math.PI * 0.22
  return <mesh position={[furniture.reception.x, 0.62, furniture.reception.z]} scale={[RECEPTION_RX, 1, RECEPTION_RZ]}>
    <cylinderGeometry args={[1, 1, 0.48, 36, 1, true, -arc / 2, arc]} />
    <meshBasicMaterial ref={material} transparent depthWrite={false} toneMapped={false}
      polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
  </mesh>
}

function KioskScreen({ panelId, title, subtitle, active, detailed, overlayOpen, hovering, compact, reducedMotion, staggerIndex }: {
  panelId: PanelId; title: string; subtitle: string; active: boolean; detailed: boolean; overlayOpen: boolean; hovering: boolean
  compact: boolean; reducedMotion: boolean; staggerIndex: number
}) {
  const target = useRef<MeshStandardMaterial>(null)
  const invalidate = useThree(state => state.invalidate)

  useEffect(() => {
    const surface = target.current
    if (!surface) return
    const slides: PresentationSlide[] = getSlidesForPanel(panelId)
    const scale = compact ? 0.5 : 1
    const w = 1280
    const h = 1000
    const canvas = document.createElement('canvas')
    canvas.width = w * scale
    canvas.height = h * scale
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.scale(scale, scale)

    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = compact ? 1 : 4
    surface.map = texture
    surface.emissiveMap = texture
    surface.needsUpdate = true

    // Preload synchronized SVG illustrations only when entering detailed mode
    const images = new Map<string, HTMLImageElement>()
    let disposed = false
    if (detailed) {
      const visualUrls = [...new Set(slides.map(s => s.visual).filter((v): v is string => Boolean(v)))]
      for (const url of visualUrls) {
        const img = new Image()
        img.onload = () => {
          if (disposed) return
          images.set(url, img)
          draw(performance.now())
        }
        img.src = url
      }
    }

    const slideDuration = 11500
    const startTime = performance.now() - (detailed ? 0 : staggerIndex * 1150)

    function draw(now: number) {
      if (!ctx || !surface) return
      const pad = 74

      // Deep-Ocean gradient backdrop
      const bg = ctx.createLinearGradient(0, 0, w, h)
      bg.addColorStop(0, '#05162b')
      bg.addColorStop(0.58, '#0c294b')
      bg.addColorStop(1, '#16385b')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, w, h)

      // Subtle radial glow
      const glow = ctx.createRadialGradient(w * 0.78, h * 0.2, 40, w * 0.7, h * 0.25, w * 0.65)
      glow.addColorStop(0, detailed ? 'rgba(0, 217, 255, 0.24)' : hovering ? 'rgba(0, 200, 255, 0.18)' : 'rgba(0, 180, 255, 0.12)')
      glow.addColorStop(1, 'rgba(6, 24, 46, 0)')
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, w, h)

      if (!detailed) {
        // Calm, minimalist INACTIVE mode: only Title + short Kurzinfo + subtle orbital wave
        ctx.fillStyle = hovering ? '#6ee8ff' : '#00d2ff'
        ctx.fillRect(pad, 130, 112, 6)
        ctx.textAlign = 'left'
        ctx.fillStyle = '#7cd8f7'
        ctx.font = "500 28px 'Segoe UI', system-ui, -apple-system, sans-serif"
        ctx.fillText('MAUSORBIT  ·  EXPERIENCE', pad, 198)

        ctx.fillStyle = '#ffffff'
        ctx.font = "500 112px 'Segoe UI', system-ui, -apple-system, sans-serif"
        ctx.fillText(title, pad, 412, w - pad * 2)

        ctx.fillStyle = '#b4e7ff'
        ctx.font = "300 50px 'Segoe UI', system-ui, -apple-system, sans-serif"
        ctx.fillText(subtitle, pad, 502, w - pad * 2)

        // Delicate luminous cyan orbital wave
        const waveGrad = ctx.createLinearGradient(pad, h - 140, w - pad, h - 290)
        waveGrad.addColorStop(0, 'rgba(0, 217, 255, 0.12)')
        waveGrad.addColorStop(0.55, 'rgba(0, 217, 255, 0.76)')
        waveGrad.addColorStop(1, 'rgba(185, 246, 255, 0.9)')
        ctx.strokeStyle = waveGrad
        ctx.lineWidth = 4.5
        ctx.beginPath()
        ctx.moveTo(pad, h - 175)
        ctx.bezierCurveTo(420, h - 145, 760, h - 235, w - pad, h - 330)
        ctx.stroke()

        ctx.fillStyle = '#8ec6e3'
        ctx.font = "400 32px 'Segoe UI', system-ui, -apple-system, sans-serif"
        ctx.fillText('Klicken zum Hinschweben', pad, h - 84)

        ctx.strokeStyle = hovering ? 'rgba(110, 232, 255, 0.45)' : 'rgba(0, 217, 255, 0.24)'
        ctx.lineWidth = 3
        ctx.strokeRect(12, 12, w - 24, h - 24)

        texture.needsUpdate = true
        invalidate()
        return
      }

      // DETAILED ACTIVE mode (camera arrived at panel): synchronized 3-slide multimedia presentation
      const elapsed = reducedMotion ? 0 : Math.max(0, now - startTime)
      const slideIdx = Math.floor(elapsed / slideDuration) % slides.length
      const progress = reducedMotion ? 0 : (elapsed % slideDuration) / slideDuration
      const fadeIn = reducedMotion ? 1 : Math.min(1, progress / 0.11)
      const slide = slides[slideIdx]
      const yShift = (1 - fadeIn) * 14

      ctx.fillStyle = '#38eeff'
      ctx.fillRect(pad, 62, 108, 6)
      ctx.textAlign = 'left'
      ctx.fillStyle = '#84e0ff'
      ctx.font = "500 28px 'Segoe UI', system-ui, -apple-system, sans-serif"
      ctx.fillText(slide.eyebrow, pad, 120, w - pad * 2)

      ctx.fillStyle = '#ffffff'
      ctx.font = "500 84px 'Segoe UI', system-ui, -apple-system, sans-serif"
      ctx.fillText(title, pad, 224, w - pad * 2)

      ctx.fillStyle = '#a8e6ff'
      ctx.font = "400 38px 'Segoe UI', system-ui, -apple-system, sans-serif"
      ctx.fillText(subtitle, pad, 278, w - pad * 2)

      ctx.fillStyle = 'rgba(0, 217, 255, 0.26)'
      ctx.fillRect(pad, 310, w - pad * 2, 2.5)

      ctx.save()
      ctx.globalAlpha = fadeIn

      const img = slide.visual ? images.get(slide.visual) : undefined
      const contentTop = 382 + yShift
      const textMaxW = img ? 670 : w - pad * 2

      ctx.fillStyle = '#f2f9ff'
      ctx.font = "500 52px 'Segoe UI', system-ui, -apple-system, sans-serif"
      const afterHeading = drawWrappedText(ctx, slide.heading, pad, contentTop, textMaxW, 64, 2) + 24

      if (img) {
        const cardW = 420
        const cardH = 380
        const cardX = w - pad - cardW
        const cardY = 356 + yShift
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)'
        ctx.fillRect(cardX, cardY, cardW, cardH)
        ctx.strokeStyle = 'rgba(0, 217, 255, 0.28)'
        ctx.lineWidth = 2.5
        ctx.strokeRect(cardX, cardY, cardW, cardH)

        const ratio = img.naturalWidth / Math.max(1, img.naturalHeight)
        const drawW = Math.min(cardW - 40, (cardH - 40) * ratio)
        const drawH = drawW / ratio
        ctx.drawImage(img, cardX + (cardW - drawW) / 2, cardY + (cardH - drawH) / 2, drawW, drawH)
      }

      if (slide.body) {
        ctx.fillStyle = '#e8f6ff'
        ctx.font = "400 42px 'Segoe UI', system-ui, -apple-system, sans-serif"
        drawWrappedText(ctx, slide.body, pad, afterHeading, textMaxW, 56, 5)
      }

      if (slide.bullets) {
        let by = afterHeading + 6
        for (const bullet of slide.bullets) {
          ctx.fillStyle = '#00d9ff'
          ctx.beginPath()
          ctx.arc(pad + 14, by - 13, 9, 0, Math.PI * 2)
          ctx.fill()
          ctx.fillStyle = '#eef8ff'
          ctx.font = "400 43px 'Segoe UI', system-ui, -apple-system, sans-serif"
          by = drawWrappedText(ctx, bullet, pad + 44, by, w - pad * 2 - 44, 56, 2) + 28
        }
      }
      ctx.restore()

      // Footer interactive CTA button pill + animated autoplay progress bar + slide dots
      const ctaLabel = panelId === 'kontakt'
        ? (overlayOpen ? '✕ Formular schließen' : '✦ Kontaktformular öffnen')
        : (overlayOpen ? '✕ Ansicht schließen' : '✦ Details & Funktionen öffnen')
      ctx.font = "500 30px 'Segoe UI', system-ui, -apple-system, sans-serif"
      const pillW = Math.min(w - 280, ctx.measureText(ctaLabel).width + 56)
      ctx.fillStyle = overlayOpen ? 'rgba(255, 255, 255, 0.16)' : 'rgba(0, 217, 255, 0.22)'
      ctx.fillRect(pad, h - 122, pillW, 54)
      ctx.strokeStyle = '#38eeff'
      ctx.lineWidth = 2.5
      ctx.strokeRect(pad, h - 122, pillW, 54)
      ctx.fillStyle = '#ffffff'
      ctx.fillText(ctaLabel, pad + 28, h - 85)

      for (let i = 0; i < slides.length; i++) {
        ctx.fillStyle = i === slideIdx ? '#38eeff' : 'rgba(255, 255, 255, 0.3)'
        ctx.beginPath()
        ctx.arc(w - pad - (slides.length - 1 - i) * 30, h - 94, i === slideIdx ? 8 : 5.5, 0, Math.PI * 2)
        ctx.fill()
      }

      const barW = w - pad * 2
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)'
      ctx.fillRect(pad, h - 48, barW, 5)
      ctx.fillStyle = '#00d9ff'
      ctx.fillRect(pad, h - 48, barW * (reducedMotion ? 0.33 : progress), 5)

      ctx.strokeStyle = 'rgba(56, 238, 255, 0.5)'
      ctx.lineWidth = 3
      ctx.strokeRect(12, 12, w - 24, h - 24)

      texture.needsUpdate = true
      invalidate()
    }

    draw(performance.now())
    if (!detailed || reducedMotion) {
      return () => {
        disposed = true
        surface.map = null
        surface.emissiveMap = null
        texture.dispose()
      }
    }

    const timer = window.setInterval(() => {
      if (!document.hidden) draw(performance.now())
    }, 220)
    return () => {
      disposed = true
      window.clearInterval(timer)
      surface.map = null
      surface.emissiveMap = null
      texture.dispose()
    }
  }, [panelId, title, subtitle, active, detailed, overlayOpen, hovering, compact, reducedMotion, staggerIndex, invalidate])

  return <mesh position={[0, 0.65, 0.174]}>
    <planeGeometry args={[4.18, 3.06]} />
    <meshStandardMaterial ref={target} roughness={0.26} metalness={0} envMapIntensity={0.38}
      emissive="#ffffff" emissiveIntensity={detailed ? 0.62 : hovering ? 0.52 : 0.42} toneMapped={false} />
  </mesh>
}

const IDLE_SLEEP_MS = 45000

function Station({ station, active, overlayOpen, select, interactive, compact, reducedMotion, index }: {
  station: (typeof stations)[number]; active: boolean; overlayOpen: boolean; select: (id: PanelId) => void
  interactive: boolean; compact: boolean; reducedMotion: boolean; index: number
}) {
  const [hovering, setHovering] = useState(false)
  const [near, setNear] = useState(false)
  const [idleSleeping, setIdleSleeping] = useState(false)
  const nearRef = useRef(false)
  const item = panels.find(candidate => candidate.id === station.id)!

  // Detect when camera arrives at this panel (wider threshold for active panel in portrait mobile)
  useFrame(({ camera, size }) => {
    const dist = Math.hypot(camera.position.x - station.position[0], camera.position.z - station.position[2])
    const portrait = size.width < size.height
    const enterDist = portrait && active ? 11.2 : 4.7
    const exitDist = portrait && active ? 12.0 : 5.3
    const isNear = nearRef.current ? dist < exitDist : dist < enterDist
    if (isNear !== nearRef.current) {
      nearRef.current = isNear
      setNear(isNear)
      if (isNear) setIdleSleeping(false)
    }
  })

  // Return to calm inactive mode after prolonged inactivity while standing at a panel
  useEffect(() => {
    if (!near || overlayOpen) return
    let timer = window.setTimeout(() => setIdleSleeping(true), IDLE_SLEEP_MS)
    function wake() {
      setIdleSleeping(false)
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setIdleSleeping(true), IDLE_SLEEP_MS)
    }
    window.addEventListener('pointerdown', wake, { passive: true })
    window.addEventListener('keydown', wake)
    window.addEventListener('wheel', wake, { passive: true })
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('pointerdown', wake)
      window.removeEventListener('keydown', wake)
      window.removeEventListener('wheel', wake)
    }
  }, [near, overlayOpen])

  const detailed = near && (!idleSleeping || overlayOpen)
  const accentColor = detailed ? '#38eeff' : interactive && hovering ? '#7af0ff' : '#00c8f2'

  useEffect(() => {
    if (!hovering) return
    document.body.style.cursor = 'pointer'
    return () => { document.body.style.cursor = '' }
  }, [hovering])

  return <group position={[...station.position]} rotation-y={station.yaw}
    onPointerOver={interactive ? event => { event.stopPropagation(); setHovering(true) } : undefined}
    onPointerOut={interactive ? () => setHovering(false) : undefined}
    onClick={interactive ? event => {
      if (event.delta > 14) return
      event.stopPropagation()
      select(item.id)
    } : undefined}>
    <mesh castShadow receiveShadow position={[0, 0.65, -0.10]}>
      <RoundedBox args={[4.56, 3.56, 0.38, 4, 0.19]} />
      <meshPhysicalMaterial color="#eeeae0" roughness={0.24} metalness={0.08}
        clearcoat={0.72} clearcoatRoughness={0.22} />
    </mesh>
    <mesh position={[0, 0.65, 0.089]}>
      <RoundedBox args={[4.31, 3.20, 0.16, 3, 0.076]} />
      <meshPhysicalMaterial color="#172631" roughness={0.29} metalness={0.58}
        clearcoat={0.52} clearcoatRoughness={0.18} />
    </mesh>
    <mesh castShadow receiveShadow position={[0, -1.32, -0.16]} rotation-x={0.14}>
      <RoundedBox args={[1.57, 0.73, 0.50, 4, 0.22]} />
      <meshPhysicalMaterial color="#ede9df" roughness={0.29} metalness={0.10} clearcoat={0.55} />
    </mesh>
    <mesh receiveShadow position={[0, -1.577, 0.005]}>
      <RoundedBox args={[2.49, 0.146, 1.10, 4, 0.071]} />
      <meshPhysicalMaterial color="#e2dfd5" roughness={0.25} metalness={0.25} clearcoat={0.48} />
    </mesh>
    <mesh position={[0, -1.562, 0.552]}>
      <RoundedBox args={[1.42, 0.022, 0.018, 2, 0.008]} />
      <meshStandardMaterial color="#123343" emissive={accentColor}
        emissiveIntensity={active || hovering ? 1.5 : 0.5} />
    </mesh>
    <KioskScreen panelId={item.id} title={item.label} subtitle={stationSubtitles[item.id]}
      active={active} detailed={detailed} overlayOpen={active && overlayOpen} hovering={hovering} compact={compact} reducedMotion={reducedMotion} staggerIndex={index} />
  </group>
}

function FloorEmblem({ compact }: { compact: boolean }) {
  const target = useRef<MeshStandardMaterial>(null)
  const invalidate = useThree(state => state.invalidate)

  useEffect(() => {
    const surface = target.current
    if (!surface) return
    const scale = compact ? 0.5 : 1
    const size = 1024
    const canvas = document.createElement('canvas')
    canvas.width = size * scale
    canvas.height = size * scale
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.scale(scale, scale)

    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = compact ? 1 : 8
    surface.map = texture
    surface.needsUpdate = true

    const cx = size / 2
    const cy = size / 2

    function draw(logo?: HTMLImageElement) {
      if (!ctx) return
      ctx.clearRect(0, 0, size, size)

      // Translucent pearl-marble medallion disc
      const discGrad = ctx.createRadialGradient(cx, cy, 40, cx, cy, 470)
      discGrad.addColorStop(0, 'rgba(255, 255, 255, 0.92)')
      discGrad.addColorStop(0.74, 'rgba(240, 247, 255, 0.84)')
      discGrad.addColorStop(1, 'rgba(220, 234, 246, 0.0)')
      ctx.fillStyle = discGrad
      ctx.beginPath()
      ctx.arc(cx, cy, 470, 0, Math.PI * 2)
      ctx.fill()

      // Outer brushed-ocean & cyan inlaid double ring
      const ringGrad = ctx.createLinearGradient(cx - 430, cy - 430, cx + 430, cy + 430)
      ringGrad.addColorStop(0, '#008cff')
      ringGrad.addColorStop(0.5, '#00d9ff')
      ringGrad.addColorStop(1, '#172d45')
      ctx.strokeStyle = ringGrad
      ctx.lineWidth = 14
      ctx.beginPath()
      ctx.arc(cx, cy, 428, 0, Math.PI * 2)
      ctx.stroke()

      ctx.strokeStyle = 'rgba(23, 45, 69, 0.24)'
      ctx.lineWidth = 5
      ctx.beginPath()
      ctx.arc(cx, cy, 392, 0, Math.PI * 2)
      ctx.stroke()

      // Real MausOrbit logo centered in the upper-middle of the medallion
      if (logo) {
        const logoSize = 310
        ctx.save()
        ctx.beginPath()
        ctx.arc(cx, cy - 72, logoSize * 0.5, 0, Math.PI * 2)
        ctx.clip()
        ctx.drawImage(logo, cx - logoSize * 0.5, cy - 72 - logoSize * 0.5, logoSize, logoSize)
        ctx.restore()
      }

      // Crisp inlaid MausOrbit wordmark & Experience Hall sub-caption
      drawReceptionWordmark(ctx, cx, cy + 178, 92)
      ctx.textAlign = 'center'
      ctx.fillStyle = '#365878'
      ctx.font = "500 32px 'Segoe UI', system-ui, -apple-system, sans-serif"
      ctx.fillText('EXPERIENCE HALL', cx, cy + 242)

      texture.needsUpdate = true
      invalidate()
    }

    draw()
    const img = new Image()
    let disposed = false
    img.onload = () => { if (!disposed) draw(img) }
    img.src = '/branding/logo.webp'

    return () => {
      disposed = true
      surface.map = null
      texture.dispose()
    }
  }, [compact, invalidate])

  return <mesh position={[0, 0.009, 3.8]} rotation-x={-Math.PI / 2} receiveShadow>
    <circleGeometry args={[2.25, 64]} />
    <meshStandardMaterial ref={target} transparent roughness={0.22} metalness={0.14}
      envMapIntensity={1.1} depthWrite={false} polygonOffset polygonOffsetFactor={-3} polygonOffsetUnits={-3} />
  </mesh>
}

function SunlitFloorLightmap() {
  const [map, setMap] = useState<Texture>()
  const invalidate = useThree(state => state.invalidate)

  useEffect(() => {
    let active = true
    let loaded: Texture | undefined
    new TextureLoader().loadAsync('/experience/floor-lightmap.webp').then(tex => {
      if (!active) { tex.dispose(); return }
      tex.colorSpace = SRGBColorSpace
      loaded = tex
      setMap(tex)
      invalidate()
    }).catch(() => {})
    return () => {
      active = false
      loaded?.dispose()
    }
  }, [invalidate])

  if (!map) return null
  return <mesh position-y={0.0025} rotation-x={-Math.PI / 2}>
    <circleGeometry args={[room.radius + 0.06, 96]} />
    <meshBasicMaterial map={map} transparent premultipliedAlpha opacity={0.82} blending={MultiplyBlending}
      depthWrite={false} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
  </mesh>
}

export default function Room({ panel, panelOverlayOpen, selectPanel, selectMain, onFloorClick, floorTarget, quality, interactive, reducedMotion, onPanorama, onInterior, reflections, running }: {
  panel?: PanelId; panelOverlayOpen: boolean; selectPanel: (panel: PanelId) => void; selectMain?: () => void; onFloorClick?: (x: number, z: number) => void
  floorTarget?: [number, number] | null; quality: Quality; interactive: boolean; reducedMotion: boolean
  onPanorama: (available: boolean) => void; onInterior: (available: boolean) => void; reflections: boolean; running: boolean
}) {
  const compact = quality === 'compact'
  const [panorama, setPanorama] = useState(false)
  const [modelReady, setModelReady] = useState(false)
  const panoramaChanged = useCallback((available: boolean) => {
    setPanorama(available)
    onPanorama(available)
  }, [onPanorama])
  const interiorChanged = useCallback((available: boolean) => {
    setModelReady(available)
    onInterior(available)
  }, [onInterior])
  return <>
    <color attach="background" args={['#c8e7fb']} />
    <fog attach="fog" args={['#cde8fb', 38, 86]} />
    {/* Glare-free, balanced architectural daylight across all 360° viewing angles (no harsh pointLight hotspots) */}
    <hemisphereLight args={['#d4ebff', '#aebbc7', 0.68]} />
    <directionalLight color="#fff1d8" position={[-14, 18, 10]} intensity={1.45}
      castShadow={!compact} shadow-mapSize={[2048, 2048]} shadow-radius={4}
      shadow-bias={-0.0004} shadow-normalBias={0.03}
      shadow-camera-left={-16} shadow-camera-right={16} shadow-camera-top={16} shadow-camera-bottom={-16}
      shadow-camera-near={1} shadow-camera-far={44} />
    <directionalLight color="#c4e2ff" position={[8, 6, -4]} intensity={0.35} />
    <Architecture modelReady={modelReady} />
    <InteriorModel onReady={interiorChanged} />
    <PremiumDetails compact={compact} modelReady={modelReady} />
    <Panorama onReady={panoramaChanged} />
    {!reducedMotion && <FalconFlight running={running} />}
    {!panorama && <Exterior compact={compact} />}
    {/* Polished photorealistic Marble001 floor — click anywhere to smoothly glide there */}
    <mesh position-y={0.001} rotation-x={-Math.PI / 2} receiveShadow
      onClick={interactive && onFloorClick ? event => {
        if (event.delta > 14) return
        event.stopPropagation()
        onFloorClick(event.point.x, event.point.z)
      } : undefined}>
      <circleGeometry args={[room.radius + 0.09, 96]} />
      <Stone kind="marble" quality={quality} repeat={[7.5, 7.5]} color="#dde5ee" roughness={0.13} envMapIntensity={1.6} metalness={0.07} />
    </mesh>
    {floorTarget && <group position={[floorTarget[0], 0.012, floorTarget[1]]} rotation-x={-Math.PI / 2}>
      <mesh>
        <ringGeometry args={[0.24, 0.33, 36]} />
        <meshBasicMaterial color="#00d9ff" transparent opacity={0.92} toneMapped={false} depthWrite={false} />
      </mesh>
      <mesh>
        <circleGeometry args={[0.14, 24]} />
        <meshBasicMaterial color="#00d9ff" transparent opacity={0.35} toneMapped={false} depthWrite={false} />
      </mesh>
    </group>}
    <SunlitFloorLightmap />
    <CheeseAndMouse reducedMotion={reducedMotion} running={running} />
    {reflections && <FloorReflection />}
    <FloorEmblem compact={compact} />
    {/* Subtle panoramic glass sheen */}
    {!compact && <mesh position-y={3.54}>
      <cylinderGeometry args={[room.radius - 0.02, room.radius - 0.02, 5.8, 96, 1, true]} />
      <meshStandardMaterial color="#d4f2ff" transparent opacity={0.07} roughness={0.15} metalness={0.1}
        depthWrite={false} side={DoubleSide} />
    </mesh>}
    {!modelReady && <>
      {furniture.plants.slice(0, compact ? 4 : undefined).map(([x, z]) =>
        <Plant key={x + ':' + z} position={[x, 0, z]} />)}
      {furniture.seatX.map(x => <mesh position={[x, 0.29, furniture.seatZ]} key={x}>
        <boxGeometry args={[1.32, 0.58, 3]} /><meshStandardMaterial color="#a3bbcd" roughness={0.82} />
      </mesh>)}
    </>}
    <HeroDisplay compact={compact} reducedMotion={reducedMotion} onClick={interactive ? selectMain : undefined} />
    <ReceptionLogo compact={compact} reducedMotion={reducedMotion} running={running} />
    {stations.map((station, index) => <Station key={station.id} station={station} active={panel === station.id}
      overlayOpen={panelOverlayOpen} select={selectPanel} interactive={interactive} compact={compact} reducedMotion={reducedMotion} index={index} />)}
  </>
}
