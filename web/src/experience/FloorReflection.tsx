import { CircleGeometry, ShaderMaterial } from 'three'
import type { Group } from 'three'
import { useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { room } from './room-plan'

export default function FloorReflection() {
  const holder = useRef<Group>(null)
  const invalidate = useThree(state => state.invalidate)
  useEffect(() => {
    const group = holder.current
    if (!group) return
    const geometry = new CircleGeometry(room.radius - 0.02, 96)
    const reflection = new Reflector(geometry, {
      textureWidth: 1024, textureHeight: 768, multisample: 0, clipBias: 0.002,
    })
    reflection.rotation.x = -Math.PI / 2
    reflection.position.y = 0.004
    const material = reflection.material
    if (material instanceof ShaderMaterial) {
      material.fragmentShader = material.fragmentShader.replace(
        'vec4( blendOverlay( base.rgb, color ), 1.0 )', 'vec4( base.rgb, 0.42 )',
      )
      material.transparent = true
      material.depthWrite = false
      material.polygonOffset = true
      material.polygonOffsetFactor = -1
      material.polygonOffsetUnits = -1
    }
    group.add(reflection)
    invalidate()
    return () => {
      group.remove(reflection)
      geometry.dispose()
      reflection.dispose()
    }
  }, [invalidate])
  return <group ref={holder} />
}
