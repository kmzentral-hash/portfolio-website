import { useEffect, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import { EquirectangularReflectionMapping, RepeatWrapping, SRGBColorSpace, TextureLoader } from 'three'
import type { MeshStandardMaterial, Texture } from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import type { Quality } from './panels'

export function Panorama({ onReady }: { onReady: (available: boolean) => void }) {
  const { scene, invalidate } = useThree()
  useEffect(() => {
    let active = true
    let visible = false
    const textures: Texture[] = []
    const originalBackground = scene.background
    const originalEnvironment = scene.environment

    function own(texture: Texture) {
      if (!active) {
        texture.dispose()
        return false
      }
      texture.mapping = EquirectangularReflectionMapping
      textures.push(texture)
      return true
    }

    const light = new HDRLoader().loadAsync('/experience/radkow_lake_1k.hdr').then(texture => {
      if (!own(texture)) return
      scene.environment = texture
      scene.environmentIntensity = 0.62
      scene.environmentRotation.y = 4.02
      invalidate()
    })
    const background = new TextureLoader().loadAsync('/experience/alpine-view.webp').then(texture => {
      if (!own(texture)) return
      visible = true
      texture.colorSpace = SRGBColorSpace
      scene.background = texture
      scene.backgroundIntensity = 1.05
      scene.backgroundRotation.y = 0
      invalidate()
    })
    void Promise.allSettled([light, background]).then(() => { if (active) onReady(visible) })

    return () => {
      active = false
      for (const texture of textures) {
        if (scene.environment === texture) scene.environment = originalEnvironment
        if (scene.background === texture) scene.background = originalBackground
        texture.dispose()
      }
    }
  }, [invalidate, onReady, scene])
  return null
}

export function Stone({ kind, quality, repeat, color, roughness, envMapIntensity = 1, metalness = 0.05 }: {
  kind: 'marble' | 'onyx'; quality: Quality; repeat: [number, number]; color: string; roughness: number
  envMapIntensity?: number; metalness?: number
}) {
  const material = useRef<MeshStandardMaterial>(null)
  const invalidate = useThree(state => state.invalidate)
  const [repeatX, repeatY] = repeat
  useEffect(() => {
    const target = material.current
    if (!target) return
    const textures: Texture[] = []
    let active = true
    const loader = new TextureLoader()
    const names = quality === 'compact' ? ['color', 'roughness'] : ['color', 'roughness', 'normal']
    const pending = names.map(name => loader.loadAsync('/experience/' + kind + '-' + quality + '-' + name + '.webp')
      .then(texture => {
        if (!active) {
          texture.dispose()
          return
        }
        textures.push(texture)
        texture.wrapS = texture.wrapT = RepeatWrapping
        texture.repeat.set(repeatX, repeatY)
        texture.anisotropy = quality === 'full' ? 8 : 1
        if (name === 'color') {
          texture.colorSpace = SRGBColorSpace
          target.map = texture
          target.color.set('#ffffff')
        }
        if (name === 'roughness') target.roughnessMap = texture
        if (name === 'normal') target.normalMap = texture
        target.needsUpdate = true
        invalidate()
      }))
    void Promise.allSettled(pending)
    return () => {
      active = false
      target.map = target.roughnessMap = target.normalMap = null
      target.color.set(color)
      target.needsUpdate = true
      for (const texture of textures) texture.dispose()
    }
  }, [color, invalidate, kind, quality, repeatX, repeatY])
  return <meshStandardMaterial ref={material} color={color} roughness={roughness} metalness={metalness}
    envMapIntensity={envMapIntensity} normalScale={[0.3, 0.3]} />
}
