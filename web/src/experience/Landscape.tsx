import { useLayoutEffect, useRef } from 'react'
import { Color, Object3D } from 'three'
import type { InstancedMesh } from 'three'
import type { Point } from './room-plan'

function Forest({ compact }: { compact: boolean }) {
  const mesh = useRef<InstancedMesh>(null)
  const count = compact ? 48 : 144
  useLayoutEffect(() => {
    const target = mesh.current
    if (!target) return
    const obj = new Object3D()
    const color = new Color()
    for (let i = 0; i < count; i++) {
      const side = i % 2 ? 1 : -1
      const x = side * (11 + (i * 7.31) % 13)
      const z = (i * 11.73) % 54 - 27
      const h = 1.8 + (i * 0.73) % 3
      obj.position.set(x, h / 2 - 0.3, z)
      obj.scale.set(h * 0.26, h, h * 0.26)
      obj.updateMatrix()
      target.setMatrixAt(i, obj.matrix)
      target.setColorAt(i, color.set(i % 3 ? '#456c50' : '#73936b'))
    }
    target.instanceMatrix.needsUpdate = true
    if (target.instanceColor) target.instanceColor.needsUpdate = true
    target.computeBoundingSphere()
  }, [count])
  return <instancedMesh ref={mesh} args={[undefined, undefined, count]}>
    <coneGeometry args={[1, 1, 7]} /><meshStandardMaterial roughness={1} />
  </instancedMesh>
}

export function Exterior({ compact }: { compact: boolean }) {
  return <>
    <mesh position={[0, -0.34, 0]} rotation-x={-Math.PI / 2}>
      <planeGeometry args={[140, 140]} /><meshStandardMaterial color="#9ebd88" roughness={1} />
    </mesh>
    {[-1, 1].map(side => <group key={side}>
      <mesh position={[side * 30, -0.29, 0]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[13, 48]} /><meshStandardMaterial color="#529db7" roughness={0.32} metalness={0.1} />
      </mesh>
      {Array.from({ length: compact ? 5 : 9 }, (_, i) => {
        const h = 12 + (i * 3.7) % 11
        const x = side * (43 + i % 3 * 6)
        const z = -36 + i * 9
        return <group key={i} position={[x, 0, z]}>
          <mesh position-y={h / 2 - 0.3} rotation-y={i * 0.7}>
            <coneGeometry args={[10 + i % 3, h, 7]} /><meshStandardMaterial color={i % 2 ? '#829ba8' : '#a2b3bc'} roughness={1} flatShading />
          </mesh>
          <mesh position-y={h * 0.84 - 0.29} rotation-y={i * 0.7}>
            <coneGeometry args={[(10 + i % 3) * 0.32, h * 0.32, 7]} /><meshStandardMaterial color="#e7f0f3" roughness={1} flatShading />
          </mesh>
        </group>
      })}
    </group>)}
    <Forest compact={compact} />
  </>
}

export function Plant({ position }: { position: Point }) {
  return <group position={position}>
    <mesh position-y={0.31}><cylinderGeometry args={[0.39, 0.29, 0.62, 16]} /><meshStandardMaterial color="#f3f8fc" roughness={0.35} /></mesh>
    <mesh position-y={0.62}><cylinderGeometry args={[0.35, 0.35, 0.035, 16]} /><meshStandardMaterial color="#594b39" roughness={1} /></mesh>
    {Array.from({ length: 9 }, (_, i) => {
      const angle = i * 2.39996
      return <group key={i} rotation-y={angle}>
        <mesh position={[0.18, 0.96 + i % 3 * 0.13, 0]} rotation-z={-0.65} scale={[0.48, 0.85, 0.12]}>
          <sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial color={i % 2 ? '#47835a' : '#77a65e'} roughness={0.72} />
        </mesh>
      </group>
    }).map((leaf, i) => <group key={i} scale={[0.38, 0.7, 0.38]} position-y={0.35}>{leaf}</group>)}
  </group>
}
