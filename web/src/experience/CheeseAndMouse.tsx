import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { BufferAttribute, MathUtils, Mesh, MeshStandardMaterial, Path, Shape, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

import { cheesePosition } from './room-plan'

function Cheese() {
  const shape = useMemo(() => {
    const wedge = new Shape()
    wedge.moveTo(-0.88, 0)
    wedge.lineTo(0.64, -0.63)
    wedge.quadraticCurveTo(0.78, 0, 0.64, 0.63)
    wedge.closePath()
    for (const [x, y, radius] of [[-0.39, 0, 0.077], [0.01, 0.15, 0.113], [0.16, -0.19, 0.099], [0.42, 0.32, 0.08], [0.41, -0.03, 0.127], [0.48, -0.39, 0.064]]) {
      const hole = new Path()
      hole.absarc(x, y, radius, 0, Math.PI * 2, true)
      wedge.holes.push(hole)
    }
    return wedge
  }, [])

  return <group>
    <mesh rotation-x={-Math.PI / 2} position-y={0.04} castShadow receiveShadow>
      <extrudeGeometry args={[shape, {
        depth: 0.60, bevelEnabled: true, bevelSize: 0.027, bevelThickness: 0.032, bevelSegments: 3, curveSegments: 14,
      }]} />
      <meshStandardMaterial attach="material-0" color="#f4c450" roughness={0.58} />
      <meshStandardMaterial attach="material-1" color="#e4a437" roughness={0.68} />
    </mesh>
    <mesh position={[0.26, 0.027, 0]} scale={[0.44, 0.49, 1]} rotation-x={-Math.PI / 2}>
      <circleGeometry args={[1, 24]} />
      <meshStandardMaterial color="#c58d29" roughness={0.92} />
    </mesh>
    {[[0.81, 0.34], [0.9, -0.33], [-0.12, -0.56], [-0.12, 0.55]].map(([x, z], index) =>
      <mesh key={index} position={[x, 0.025, z]} rotation={[0.2, index * 1.2, 0.4]} scale={[0.042, 0.034, 0.028]}>
        <dodecahedronGeometry />
        <meshStandardMaterial color="#e4a437" roughness={0.78} />
      </mesh>)}
  </group>
}

const mouseSource = '/experience/field-mouse.glb'
const mouseScale = 0.39
const mouseYaw = -Math.PI * 0.65
const mouseX = 0.98
const mouseZ = 0.85
const headTurn = 0.86
const mealDuration = 3.8

function between(low: number, high: number) {
  return MathUtils.lerp(low, high, Math.random())
}

function prepareAnimation(mesh: Mesh) {
  const { geometry } = mesh
  const positions = geometry.attributes.position
  const chew = new Float32Array(positions.count * 3)
  const lift = new Float32Array(chew.length)
  const reach = new Float32Array(chew.length)
  const lookLeft = new Float32Array(chew.length)
  const lookRight = new Float32Array(chew.length)
  for (let index = 0; index < positions.count; index++) {
    const x = positions.getX(index)
    const y = positions.getY(index)
    const z = positions.getZ(index)
    // Keep the facial deformation local to the underside of the snout.
    const jaw = MathUtils.smoothstep(z, 0.63, 0.89)
      * MathUtils.smoothstep(y, -0.02, 0.12)
      * (1 - MathUtils.smoothstep(y, 0.17, 0.25))
      * (1 - MathUtils.smoothstep(Math.abs(x - 0.22), 0.11, 0.27))
    const lean = MathUtils.smoothstep(y, -0.04, 0.32)
    const offset = index * 3
    chew[offset + 1] = -0.055 * jaw - 0.022 * lean
    chew[offset + 2] = 0.026 * lean

    const fingers = MathUtils.smoothstep(z, 0.36, 0.62)
      * MathUtils.smoothstep(y, -0.56, -0.30)
      * (1 - MathUtils.smoothstep(y, -0.17, 0.01))
    lift[offset] = (0.20 - x) * 0.29 * fingers
    lift[offset + 1] = 0.37 * fingers
    lift[offset + 2] = 0.15 * fingers
    reach[offset] = (0.10 - x) * 0.32 * fingers
    reach[offset + 1] = 0.05 * fingers
    reach[offset + 2] = 0.43 * fingers

    // Turn the whole head around the neck. Feet, tail and lower body stay planted.
    const blend = MathUtils.smoothstep(y, -0.02, 0.37)
    const headX = x - 0.12
    const headZ = z - 0.43
    const turnX = headX * (Math.cos(headTurn) - 1)
    const turnZ = headZ * (Math.cos(headTurn) - 1)
    lookLeft[offset] = blend * (turnX - headZ * Math.sin(headTurn))
    lookLeft[offset + 1] = 0.08 * Math.max(0, headZ) * blend
    lookLeft[offset + 2] = blend * (turnZ + headX * Math.sin(headTurn))
    lookRight[offset] = blend * (turnX + headZ * Math.sin(headTurn))
    lookRight[offset + 1] = lookLeft[offset + 1]
    lookRight[offset + 2] = blend * (turnZ - headX * Math.sin(headTurn))
  }
  geometry.morphAttributes.position = [chew, lift, lookLeft, lookRight, reach].map(target => new BufferAttribute(target, 3))
  geometry.morphTargetsRelative = true
  mesh.updateMorphTargets()
}

export default function CheeseAndMouse({ reducedMotion, running }: { reducedMotion: boolean; running: boolean }) {
  const [mouse, setMouse] = useState<Mesh>()
  const invalidate = useThree(state => state.invalidate)
  const gl = useThree(state => state.gl)
  const projected = useMemo(() => new Vector3(), [])
  const world = useMemo(() => new Vector3(...cheesePosition), [])
  const piece = useRef<Mesh>(null)
  const timing = useRef({ elapsed: 0, mealStart: 2.2, lookDuration: 1.5 })
  const morphWeights = useRef<number[] | undefined>(undefined)

  useEffect(() => {
    let active = true
    let asset: Mesh | undefined
    function dispose(mesh: Mesh) {
      mesh.geometry.dispose()
      if (mesh.material instanceof MeshStandardMaterial) {
        mesh.material.map?.dispose()
        mesh.material.normalMap?.dispose()
        const packedMap = mesh.material.roughnessMap
        packedMap?.dispose()
        if (mesh.material.metalnessMap !== packedMap) mesh.material.metalnessMap?.dispose()
        mesh.material.dispose()
      }
    }

    new GLTFLoader().loadAsync(mouseSource).then(({ scene }) => {
      const model = scene.children.find(child => child instanceof Mesh)
      if (!model) return
      if (!active) {
        dispose(model)
        return
      }
      asset = model
      if (model.material instanceof MeshStandardMaterial) {
        model.material.metalness = 0
        model.material.envMapIntensity = 0.55
      }
      prepareAnimation(model)
      morphWeights.current = model.morphTargetInfluences
      model.castShadow = true
      model.receiveShadow = true
      setMouse(model)
      gl.shadowMap.needsUpdate = true
      invalidate()
    }).catch(error => {
      if (active) console.error('Das 3D-Mausmodell konnte nicht geladen werden.', error)
    })
    return () => {
      active = false
      morphWeights.current = undefined
      if (asset) dispose(asset)
    }
  }, [gl, invalidate])

  useFrame(({ camera }, delta) => {
    const weights = morphWeights.current
    if (!weights || !running || reducedMotion) return
    projected.copy(world).project(camera)
    if (Math.abs(projected.x) > 1.3 || Math.abs(projected.y) > 1.3 || projected.z < -1 || projected.z > 1) return
    const cycle = timing.current
    const time = cycle.elapsed += Math.min(delta, 0.16)
    const phase = time - cycle.mealStart
    const lookDuration = cycle.lookDuration
    const lookEnd = mealDuration + 0.32 + lookDuration
    if (phase >= lookEnd) {
      cycle.mealStart = time + between(2.4, 5)
      cycle.lookDuration = between(1.25, 2.05)
    }

    const reaching = MathUtils.smoothstep(phase, 0, 0.54) * (1 - MathUtils.smoothstep(phase, 0.62, 1.22))
    const raised = MathUtils.smoothstep(phase, 0.68, 1.36) * (1 - MathUtils.smoothstep(phase, 3.12, mealDuration))
    const chew = MathUtils.smoothstep(phase, 1.28, 1.54) * (1 - MathUtils.smoothstep(phase, 2.97, 3.25))
    const bite = 0.5 + 0.5 * Math.sin(time * 23 + Math.sin(time * 4))
    weights[0] = chew * bite
    weights[1] = raised
    weights[4] = reaching

    const glance = phase - mealDuration - 0.32
    const envelope = MathUtils.smoothstep(glance, 0, 0.38)
      * (1 - MathUtils.smoothstep(glance, lookDuration - 0.38, lookDuration))
    const dx = camera.position.x - (cheesePosition[0] + mouseX)
    const dz = camera.position.z - (cheesePosition[2] + mouseZ)
    const yaw = Math.atan2(dx, dz) - mouseYaw
    const turn = MathUtils.clamp(Math.atan2(Math.sin(yaw), Math.cos(yaw)) / headTurn, -1, 1) * envelope
    weights[2] = Math.max(0, -turn)
    weights[3] = Math.max(0, turn)

    if (piece.current) {
      const remaining = 1 - MathUtils.smoothstep(phase, 1.54, 3.11)
      piece.current.visible = phase >= 0.52 && remaining > 0.02
      piece.current.position.set(
        0.20 - 0.10 * reaching,
        -0.27 + 0.05 * reaching + 0.37 * raised - chew * bite * 0.014,
        0.72 + 0.43 * reaching + 0.16 * raised,
      )
      piece.current.rotation.set(0.38 + 0.35 * raised, 0.48 - 0.18 * raised, 0.29)
      piece.current.scale.setScalar(0.13 * Math.cbrt(remaining))
    }
    invalidate()
  })

  return <group position={cheesePosition}>
    <Cheese />
    {mouse && <group position={[mouseX, 0.86735 * mouseScale, mouseZ]} rotation-y={mouseYaw} scale={mouseScale}>
      <primitive object={mouse} />
      <mesh ref={piece} visible={false}>
        <dodecahedronGeometry />
        <meshStandardMaterial color="#edb747" roughness={0.76} />
      </mesh>
    </group>}
  </group>
}
