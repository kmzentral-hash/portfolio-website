import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { AnimationMixer, MathUtils, Mesh, MeshStandardMaterial, Texture, Vector3 } from 'three'
import type { AnimationAction, Group } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const assetUrl = '/experience/peregrine-falcon.glb'
const position = new Vector3()
const ahead = new Vector3()

function range(low: number, high: number) {
  return MathUtils.lerp(low, high, Math.random())
}

function makeFlight() {
  const direction = Math.random() > 0.5 ? 1 : -1
  return {
    age: 0,
    duration: range(20, 26),
    direction,
    startAngle: -direction * 0.89 + range(-0.25, 0.25),
    speed: range(0.31, 0.41),
    near: range(10, 15),
    far: range(23, 34),
    height: range(10.85, 12.5),
    flapPhase: range(0, 3),
  }
}

function flightPosition(flight: ReturnType<typeof makeFlight>, time: number, target: Vector3) {
  const angle = flight.startAngle + time * flight.speed * flight.direction
  const approach = 1 - MathUtils.smoothstep(time, 0, 5.3)
  const departure = MathUtils.smoothstep(time, flight.duration - 5.4, flight.duration)
  const distance = MathUtils.lerp(flight.near, flight.far, 0.5 - 0.5 * Math.cos((time - 5.3) * 0.39))
  const radius = MathUtils.lerp(distance, 96, Math.max(approach, departure))
  const altitude = flight.height + (radius - flight.near) * 0.16 + 0.67 * Math.sin(time * 0.76)
  return target.set(Math.sin(angle) * radius, altitude, -Math.cos(angle) * radius)
}

function disposeBird(scene: Group) {
  const textures = new Set<Texture>()
  const materials = new Set<MeshStandardMaterial>()
  scene.traverse(object => {
    if (!(object instanceof Mesh)) return
    object.geometry.dispose()
    if (object.material instanceof MeshStandardMaterial) materials.add(object.material)
  })
  for (const material of materials) {
    for (const value of Object.values(material)) {
      if (value instanceof Texture) textures.add(value)
    }
    material.dispose()
  }
  for (const texture of textures) texture.dispose()
}

export default function FalconFlight({ running }: { running: boolean }) {
  const bird = useRef<Group>(null)
  const animation = useRef<{ mixer: AnimationMixer; glide: AnimationAction; fly: AnimationAction } | undefined>(undefined)
  const flight = useRef<ReturnType<typeof makeFlight> | undefined>(undefined)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const invalidate = useThree(state => state.invalidate)

  function schedule(milliseconds: number) {
    timer.current = setTimeout(() => {
      flight.current = makeFlight()
      invalidate()
    }, milliseconds)
  }

  useEffect(() => {
    const root = bird.current
    if (!root) return
    let cancelled = false
    let model: Group | undefined
    new GLTFLoader().loadAsync(assetUrl).then(({ scene, animations }) => {
      if (cancelled) {
        disposeBird(scene)
        return
      }
      const glide = animations.find(clip => clip.name === 'Glide')
      const fly = animations.find(clip => clip.name === 'Fly')
      if (!glide || !fly) {
        disposeBird(scene)
        return
      }
      model = scene
      root.add(scene)
      const mixer = new AnimationMixer(scene)
      animation.current = {
        mixer,
        glide: mixer.clipAction(glide).play(),
        fly: mixer.clipAction(fly).setEffectiveWeight(0).play(),
      }
      timer.current = setTimeout(() => {
        flight.current = makeFlight()
        invalidate()
      }, range(3800, 7800))
    }).catch(error => {
      if (!cancelled) console.error('Das Falkenmodell konnte nicht geladen werden.', error)
    })
    return () => {
      cancelled = true
      clearTimeout(timer.current)
      flight.current = undefined
      animation.current?.mixer.stopAllAction()
      animation.current = undefined
      if (model) {
        root.remove(model)
        disposeBird(model)
      }
    }
  }, [invalidate])

  useFrame((_, delta) => {
    const root = bird.current
    const action = animation.current
    const current = flight.current
    if (!root || !action || !current || !running) return

    const step = Math.min(delta, 0.16)
    current.age += step
    if (current.age >= current.duration) {
      root.visible = false
      flight.current = undefined
      schedule(range(18000, 43000))
      return
    }

    flightPosition(current, current.age, position)
    flightPosition(current, current.age + 0.045, ahead).sub(position)
    root.position.copy(position)
    root.rotation.set(
      -Math.atan2(ahead.y, Math.hypot(ahead.x, ahead.z)),
      Math.atan2(ahead.x, ahead.z),
      -current.direction * (0.25 + 0.095 * Math.sin(current.age * 0.9)),
      'YXZ',
    )
    root.visible = true
    const burst = (current.age + current.flapPhase) % 4.7
    const flapping = MathUtils.smoothstep(burst, 0, 0.22) * (1 - MathUtils.smoothstep(burst, 0.81, 1.24))
    action.fly.setEffectiveWeight(flapping)
    action.glide.setEffectiveWeight(1 - flapping)
    action.mixer.update(step)
    invalidate()
  })

  return <group ref={bird} scale={1.75} visible={false} />
}
