import { useEffect, useState } from 'react'
import { useThree } from '@react-three/fiber'
import { DoubleSide, Mesh, MeshStandardMaterial } from 'three'
import type { Material, Object3D, Texture } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

const foliagePattern = /leaf|leaves|foliage|calathea|plant|tree|canopy|ficus|bush|palm/i
const glassPattern = /glass|window|skylight|glazing/i
const fabricPattern = /fabric|sofa|cushion|rug|carpet|ottoman|textile|soil|dirt|bark|trunk/i

function disposeMaterial(material: Material) {
  const textures = new Set<Texture>()
  for (const value of Object.values(material)) {
    if (value && typeof value === 'object' && 'isTexture' in value && value.isTexture) {
      textures.add(value as Texture)
    }
  }
  for (const texture of textures) texture.dispose()
  material.dispose()
}

function disposeModel(scene: Object3D) {
  scene.traverse(object => {
    if (!(object instanceof Mesh)) return
    object.geometry.dispose()
    const materials = Array.isArray(object.material) ? object.material : [object.material]
    for (const material of materials) disposeMaterial(material)
  })
}

function tuneMesh(mesh: Mesh) {
  const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
  const meshName = mesh.name || ''
  let castsShadow = true

  for (const material of materials) {
    const label = `${meshName} ${material.name || ''}`
    const isGlass = glassPattern.test(label)
    const isFoliage = !isGlass && (foliagePattern.test(label) ||
      (material instanceof MeshStandardMaterial && (Boolean(material.alphaMap) || material.alphaTest > 0)))
    const isFabric = fabricPattern.test(label)

    if (isFoliage) {
      material.side = DoubleSide
      if (material instanceof MeshStandardMaterial) {
        if (material.transparent || material.alphaTest > 0 || material.alphaMap) {
          material.alphaTest = Math.max(material.alphaTest, 0.35)
          material.transparent = false
        }
        material.envMapIntensity = 0.65
      }
    } else if (isGlass) {
      castsShadow = false
      material.side = DoubleSide
      if (material instanceof MeshStandardMaterial) {
        material.envMapIntensity = 1.4
        material.depthWrite = false
      }
    } else if (material instanceof MeshStandardMaterial) {
      if (material.emissiveIntensity > 0.6) {
        castsShadow = false
      }
      material.envMapIntensity = isFabric ? 0.65 : 1.15
    }
    material.needsUpdate = true
  }

  mesh.castShadow = castsShadow
  mesh.receiveShadow = !glassPattern.test(meshName)
}

export default function InteriorModel({ onReady }: { onReady: (available: boolean) => void }) {
  const [model, setModel] = useState<Object3D>()
  const get = useThree(state => state.get)
  const invalidate = useThree(state => state.invalidate)
  useEffect(() => {
    if (!model) return
    get().gl.shadowMap.needsUpdate = true
    invalidate()
  }, [get, invalidate, model])
  useEffect(() => {
    let active = true
    let scene: Object3D | undefined
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/experience/hall-interior.glb').then(bundle => {
      if (!active) {
        disposeModel(bundle.scene)
        return
      }
      scene = bundle.scene
      scene.traverse(object => {
        if (object instanceof Mesh) tuneMesh(object)
      })
      setModel(scene)
      onReady(true)
      invalidate()
    }).catch(() => { if (active) onReady(false) })
    return () => {
      active = false
      if (scene) disposeModel(scene)
    }
  }, [invalidate, onReady])
  return model ? <primitive object={model} /> : null
}
