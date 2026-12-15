import { useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { AnimationMixer, LoopRepeat, MathUtils, Vector3 } from 'three'
import type { AnimationAction, Group, Mesh, MeshBasicMaterial, Object3D, PointLight } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import envelope from './cybermouse-envelope.json'
import furniture from './furniture-layout.json'

const VISEME_CYCLE = ['viseme_aa', 'viseme_E', 'viseme_O', 'viseme_I', 'viseme_U'] as const
const ALL_VISEMES = [
  'viseme_sil', 'viseme_PP', 'viseme_FF', 'viseme_TH', 'viseme_DD',
  'viseme_kk', 'viseme_CH', 'viseme_SS', 'viseme_nn', 'viseme_RR',
  'viseme_aa', 'viseme_E', 'viseme_I', 'viseme_O', 'viseme_U',
] as const

type LoadedAvatar = {
  scene: Group
  mixer: AnimationMixer
  actions: Map<string, AnimationAction>
  morphMeshes: Mesh[]
  headBone: Object3D | null
}

function applyAvatarMorphs(
  avatar: LoadedAvatar,
  activeViseme: string | null,
  spokenLevel: number,
  talking: boolean,
  blink: number,
  dt: number,
) {
  for (const mesh of avatar.morphMeshes) {
    const dict = mesh.morphTargetDictionary
    const inf = mesh.morphTargetInfluences
    if (!dict || !inf) continue
    for (const vname of ALL_VISEMES) {
      const idx = dict[vname]
      if (idx === undefined) continue
      const goal = vname === activeViseme ? Math.min(1, spokenLevel * 0.95) : 0
      inf[idx] = MathUtils.damp(inf[idx], goal, 20, dt)
    }
    if (dict.mouth_open !== undefined) {
      inf[dict.mouth_open] = MathUtils.damp(inf[dict.mouth_open], spokenLevel * 0.45, 20, dt)
    }
    if (dict.smile !== undefined) {
      inf[dict.smile] = MathUtils.damp(inf[dict.smile], talking ? 0.35 : 0.22, 10, dt)
    }
    if (dict.blink_L !== undefined) inf[dict.blink_L] = blink
    if (dict.blink_R !== undefined) inf[dict.blink_R] = blink
  }
}

export default function Cybermouse({ audio, active, reducedMotion, onOpen }: {
  audio: RefObject<HTMLAudioElement | null>; active: boolean; reducedMotion: boolean; onOpen: () => void
}) {
  const [sceneRoot, setSceneRoot] = useState<Group | null>(null)
  const runtimeRef = useRef<LoadedAvatar | null>(null)
  const haloLightRef = useRef<PointLight>(null)
  const rimLightRef = useRef<PointLight>(null)
  const glowDiscRef = useRef<MeshBasicMaterial>(null)
  const pulseTime = useRef(0)
  const activeClip = useRef<string>('Idle')
  const spoken = useRef(0)
  const blinkTimer = useRef(2.4)
  const blinkPhase = useRef(0)
  const localLook = useRef(new Vector3())
  const invalidate = useThree(state => state.invalidate)
  const size = useThree(state => state.size)
  const compact = size.width < 850

  useEffect(() => {
    let active = true
    const loader = new GLTFLoader()
    const url = compact ? '/experience/mausorbit-avatar-medium.glb' : '/experience/mausorbit-avatar-high.glb'
    loader.load(
      url,
      gltf => {
        if (!active) return
        const root = gltf.scene
        const morphMeshes: Mesh[] = []
        root.traverse(node => {
          if ((node as Mesh).isMesh) {
            const mesh = node as Mesh
            mesh.castShadow = true
            mesh.receiveShadow = true
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
            for (const mat of mats) {
              if (mat && 'envMapIntensity' in mat) {
                (mat as { envMapIntensity: number }).envMapIntensity = 1.25
                mat.needsUpdate = true
              }
            }
            if (mesh.morphTargetDictionary && mesh.morphTargetInfluences) {
              morphMeshes.push(mesh)
            }
          }
        })
        const mixer = new AnimationMixer(root)
        const actions = new Map<string, AnimationAction>()
        for (const clip of gltf.animations) {
          const action = mixer.clipAction(clip)
          action.setLoop(LoopRepeat, Infinity)
          actions.set(clip.name, action)
        }
        const idle = actions.get('Idle')
        if (idle) {
          idle.play()
          idle.paused = reducedMotion
        }
        activeClip.current = 'Idle'
        const prev = runtimeRef.current
        if (prev) {
          prev.mixer.stopAllAction()
          prev.mixer.uncacheRoot(prev.scene)
        }
        runtimeRef.current = {
          scene: root,
          mixer,
          actions,
          morphMeshes,
          headBone: root.getObjectByName('Head') ?? null,
        }
        setSceneRoot(root)
        invalidate()
      },
      undefined,
      () => {
        // Silent fallback if GLB is unavailable in isolated test environments
      },
    )
    return () => {
      active = false
      const current = runtimeRef.current
      if (current) {
        current.mixer.stopAllAction()
        current.mixer.uncacheRoot(current.scene)
        runtimeRef.current = null
      }
    }
  }, [compact, invalidate, reducedMotion])

  useEffect(() => {
    const player = audio.current
    if (!player) return
    const refresh = () => invalidate()
    player.addEventListener('playing', refresh)
    player.addEventListener('pause', refresh)
    player.addEventListener('ended', refresh)
    return () => {
      player.removeEventListener('playing', refresh)
      player.removeEventListener('pause', refresh)
      player.removeEventListener('ended', refresh)
    }
  }, [audio, invalidate])

  useFrame(({ camera }, delta) => {
    const avatar = runtimeRef.current
    if (!avatar) return
    const dt = Math.min(delta, 0.05)
    const player = audio.current
    const talking = Boolean(player && !player.paused && !player.ended && player.readyState >= 2)

    // Switch seamlessly between Speaking and Idle animation clips
    const desiredClip = talking ? 'Speaking' : 'Idle'
    if (desiredClip !== activeClip.current) {
      const prev = avatar.actions.get(activeClip.current)
      const next = avatar.actions.get(desiredClip)
      if (next) {
        next.reset().play()
        next.paused = reducedMotion
        if (prev && prev !== next) prev.crossFadeTo(next, 0.28, true)
        activeClip.current = desiredClip
      }
    }

    if (!reducedMotion) {
      avatar.mixer.update(dt)
    }

    // Audio-envelope driven viseme lip-sync + natural eye blink
    const sample = talking && player
      ? envelope[player.dataset.language === 'en' ? 'en' : 'de'][Math.floor(player.currentTime * 25)] ?? 0
      : 0
    const target = reducedMotion ? 0 : sample / 100
    spoken.current = MathUtils.damp(spoken.current, target, 20, dt)

    let blink = 0
    if (!reducedMotion) {
      blinkTimer.current -= dt
      if (blinkTimer.current <= 0) {
        blinkPhase.current += dt * 11
        blink = Math.sin(Math.min(Math.PI, blinkPhase.current))
        if (blinkPhase.current >= Math.PI) {
          blinkPhase.current = 0
          blinkTimer.current = 3.0 + Math.random() * 2.5
        }
      }
    }

    const activeViseme = talking && player
      ? VISEME_CYCLE[Math.floor(player.currentTime * 8) % VISEME_CYCLE.length]
      : null

    applyAvatarMorphs(avatar, activeViseme, spoken.current, talking, blink, dt)

    // Subtle visitor head look-at toward active camera
    if (avatar.headBone && !reducedMotion) {
      localLook.current.copy(camera.position)
      avatar.scene.worldToLocal(localLook.current)
      const yaw = MathUtils.clamp(Math.atan2(localLook.current.x, localLook.current.z), -0.4, 0.4)
      avatar.headBone.rotation.y = MathUtils.damp(avatar.headBone.rotation.y, yaw, 5, dt)
    }

    // Subtle slow pulsing indirect lighting to draw attention to Cybermouse
    if (!reducedMotion) {
      pulseTime.current += dt
      const wave = 0.5 + 0.5 * Math.sin(pulseTime.current * 1.45)
      if (haloLightRef.current) {
        haloLightRef.current.intensity = active ? 2.2 + wave * 0.9 : 1.1 + wave * 1.25
      }
      if (rimLightRef.current) {
        rimLightRef.current.intensity = active ? 1.5 + wave * 0.6 : 0.7 + wave * 0.85
      }
      if (glowDiscRef.current) {
        glowDiscRef.current.opacity = active ? 0.24 + wave * 0.1 : 0.1 + wave * 0.16
      }
    }

    // Keep demand-rendered frames smooth while talking or pulsing gently
    if (!reducedMotion) invalidate()
  })

  if (!sceneRoot) return null

  return (
    <group
      position={[furniture.reception.x, 0, -5.35]}
      rotation-y={0}
      scale={1.18}
      onPointerOver={() => { document.body.style.cursor = 'pointer' }}
      onPointerOut={() => { document.body.style.cursor = '' }}
      onClick={event => {
        if (event.delta > 14) return
        event.stopPropagation()
        onOpen()
      }}
    >
      {/* Soft front key light so semi-realistic fur, eyes, and armor details read crisply */}
      <pointLight
        position={[0.6, 1.85, 1.35]}
        color="#f8fcff"
        intensity={1.35}
        distance={4.5}
        decay={2}
      />
      {/* Indirect pulsing back/rim illumination behind Cybermouse */}
      <pointLight
        ref={haloLightRef}
        position={[0, 1.45, -0.55]}
        color="#38bdf8"
        intensity={1.6}
        distance={4.8}
        decay={2}
      />
      <pointLight
        ref={rimLightRef}
        position={[0, 0.55, -0.35]}
        color="#7dd3fc"
        intensity={1.0}
        distance={3.4}
        decay={2}
      />
      <mesh position={[0, 1.05, -0.45]}>
        <circleGeometry args={[0.82, 32]} />
        <meshBasicMaterial
          ref={glowDiscRef}
          color="#38bdf8"
          transparent
          opacity={0.18}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <primitive object={sceneRoot} />
    </group>
  )
}
