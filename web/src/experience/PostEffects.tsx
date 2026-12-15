import { useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { HalfFloatType, Vector2, WebGLRenderTarget } from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'

export default function PostEffects({ enabled }: { enabled: boolean }) {
  const { gl, scene, camera, size } = useThree()

  const composer = useMemo(() => {
    if (!enabled) return null
    const dpr = Math.min(gl.getPixelRatio(), 1.5)
    const width = Math.max(1, Math.floor(size.width * dpr))
    const height = Math.max(1, Math.floor(size.height * dpr))
    const target = new WebGLRenderTarget(width, height, { type: HalfFloatType, samples: 4 })
    const effectComposer = new EffectComposer(gl, target)
    effectComposer.setPixelRatio(dpr)
    effectComposer.setSize(size.width, size.height)

    const renderPass = new RenderPass(scene, camera)
    // Ultra-clean glare-free HDR bloom: threshold 2.1 prevents ANY specular glare on white/metallic surfaces
    const bloomPass = new UnrealBloomPass(new Vector2(width, height), 0.10, 0.25, 2.1)
    const outputPass = new OutputPass()

    effectComposer.addPass(renderPass)
    effectComposer.addPass(bloomPass)
    effectComposer.addPass(outputPass)
    return { effectComposer, target, bloomPass }
  }, [enabled, gl, scene, camera, size.width, size.height])

  useEffect(() => {
    return () => {
      composer?.bloomPass.dispose()
      composer?.effectComposer.dispose()
      composer?.target.dispose()
    }
  }, [composer])

  useFrame(() => {
    if (composer) {
      composer.effectComposer.render()
    }
  }, enabled ? 1 : 0)

  return null
}
