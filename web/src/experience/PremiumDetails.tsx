import { useEffect, useMemo } from 'react'
import { AdditiveBlending, CanvasTexture, DoubleSide, LatheGeometry, SRGBColorSpace, Vector2 } from 'three'
import { room } from './room-plan'
import furniture from './furniture-layout.json'

function FloorInlay({ x = 0, z = 0, innerRadius, outerRadius, color, opacity = 0.94, scaleX = 1, scaleY = 1, bloom }: {
  x?: number; z?: number; innerRadius: number; outerRadius: number; color: string; opacity?: number; scaleX?: number; scaleY?: number; bloom?: string
}) {
  const bloomWidth = (outerRadius - innerRadius) * 4.5
  return <group position={[x, 0.006, z]} rotation-x={-Math.PI / 2} scale={[scaleX, scaleY, 1]}>
    {bloom && <mesh position-z={-0.0005}>
      <ringGeometry args={[Math.max(0.05, innerRadius - bloomWidth), outerRadius + bloomWidth, 96]} />
      <meshBasicMaterial color={bloom} transparent opacity={0.28} toneMapped={false}
        blending={AdditiveBlending} depthWrite={false} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
    </mesh>}
    <mesh>
      <ringGeometry args={[innerRadius, outerRadius, 96]} />
      <meshBasicMaterial color={color} transparent opacity={opacity} toneMapped={false}
        depthWrite={false} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
    </mesh>
  </group>
}

function ReceptionHalo({ x, z }: { x: number; z: number }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 256
    const ctx = canvas.getContext('2d')
    if (ctx) {
      const grad = ctx.createRadialGradient(128, 128, 56, 128, 128, 128)
      grad.addColorStop(0, 'rgba(0, 217, 255, 0)')
      grad.addColorStop(0.30, 'rgba(0, 217, 255, 0.56)')
      grad.addColorStop(0.52, 'rgba(40, 226, 255, 0.28)')
      grad.addColorStop(0.76, 'rgba(0, 175, 255, 0.09)')
      grad.addColorStop(1, 'rgba(0, 140, 255, 0)')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, 256, 256)
    }
    const tex = new CanvasTexture(canvas)
    tex.colorSpace = SRGBColorSpace
    return tex
  }, [])

  useEffect(() => () => texture.dispose(), [texture])

  return <mesh position={[x, 0.005, z]} rotation-x={-Math.PI / 2} scale={[4.2, 2.3, 1]}>
    <circleGeometry args={[1, 72]} />
    <meshBasicMaterial map={texture} transparent depthWrite={false} blending={AdditiveBlending}
      toneMapped={false} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
  </mesh>
}

function ContactShadows() {
  const shadowTex = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 128
    canvas.height = 128
    const ctx = canvas.getContext('2d')
    if (ctx) {
      const grad = ctx.createRadialGradient(64, 64, 14, 64, 64, 64)
      grad.addColorStop(0, 'rgba(12, 26, 44, 0.44)')
      grad.addColorStop(0.55, 'rgba(12, 26, 44, 0.18)')
      grad.addColorStop(1, 'rgba(12, 26, 44, 0)')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, 128, 128)
    }
    const tex = new CanvasTexture(canvas)
    tex.colorSpace = SRGBColorSpace
    return tex
  }, [])

  useEffect(() => () => shadowTex.dispose(), [shadowTex])

  return <>
    {/* Soft AO contact shadow under grand reception desk */}
    <mesh position={[furniture.reception.x, 0.003, furniture.reception.z]} rotation-x={-Math.PI / 2} scale={[3.5, 1.55, 1]}>
      <circleGeometry args={[1, 48]} />
      <meshBasicMaterial map={shadowTex} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
    </mesh>
    {/* Soft AO contact shadows under every planter */}
    {furniture.plants.map(([px, pz], idx) => (
      <mesh key={idx} position={[px, 0.003, pz]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[1.05, 32]} />
        <meshBasicMaterial map={shadowTex} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
      </mesh>
    ))}
  </>
}

function DomeSkylightGlass() {
  const geometry = useMemo(() => {
    const pts: Vector2[] = []
    for (let i = 0; i <= 16; i++) {
      const r = 3.1 + (14.4 - 3.1) * (i / 16)
      const y = 9.45 - 2.35 * Math.pow(r / 14.4, 1.75) + 0.05
      pts.push(new Vector2(r, y))
    }
    return new LatheGeometry(pts, 64)
  }, [])

  useEffect(() => () => geometry.dispose(), [geometry])

  return <mesh geometry={geometry}>
    <meshStandardMaterial color="#8fd4ff" transparent opacity={0.18} roughness={0.08} metalness={0.22}
      envMapIntensity={1.65} side={DoubleSide} depthWrite={false} />
  </mesh>
}

function FallbackCeiling() {
  return <group position-y={5.15}>
    <mesh rotation-x={Math.PI / 2}>
      <ringGeometry args={[2.1, 8.53, 72]} />
      <meshBasicMaterial color="#a2d4f7" side={2} transparent opacity={0.14} depthWrite={false} />
    </mesh>
    {[2.1, 4.2, 6.4].map(radius => <mesh key={radius} position={[0, -0.16, 0]} rotation-x={Math.PI / 2}>
      <torusGeometry args={[radius, 0.12, 8, 64]} />
      <meshStandardMaterial color="#f7fbff" roughness={0.28} metalness={0.18} />
    </mesh>)}
  </group>
}

export default function PremiumDetails({ compact, modelReady }: {
  compact: boolean; modelReady: boolean
}) {
  const rx = furniture.reception.x
  const rz = furniture.reception.z
  return <>
    {!modelReady ? <FallbackCeiling /> : (!compact && <DomeSkylightGlass />)}
    <ContactShadows />
    {/* Soft glare-free neon-cyan LED oval inlay + optical floor halo around grand reception desk */}
    <ReceptionHalo x={rx} z={rz} />
    <FloorInlay x={rx} z={rz} innerRadius={0.96} outerRadius={1.0} scaleX={3.08} scaleY={1.30} color="#34e6ff" bloom="#00d2ff" opacity={0.88} />
    {/* Grand concentric warm-white architectural floor light rings matching the reference hall */}
    <FloorInlay x={rx} z={rz} innerRadius={4.35} outerRadius={4.44} color="#fff2d6" bloom="#ffe2ad" opacity={0.80} />
    <FloorInlay x={0} z={3.8} innerRadius={2.65} outerRadius={2.73} color="#fff0d2" bloom="#ffe0a8" opacity={0.76} />
    <FloorInlay x={0} z={0} innerRadius={room.radius - 0.85} outerRadius={room.radius - 0.77} color="#e2f4ff" opacity={0.58} />
  </>
}
