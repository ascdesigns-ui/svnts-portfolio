import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { roundedBox } from './geometry'
import { SCENE } from './palette'

// Slim linear pendants hanging over the corridor. Each has a dark top and a
// glowing opal diffuser below it, so the glow shows from the camera's high
// angle too. Under each one, a soft warm pool of light is painted onto the
// corridor floor. The pools are a texture, not real lights, so they cost
// almost nothing to draw. The building is cut away above the walls, so the
// pendants hang from short cables into the open.

const HANG = 2.3 // height of the fixture's underside
const CABLE = 0.9 // cable length above the fixture
const LENGTH = 1.7 // fixture length, along the corridor
const WIDTH = 0.14
// Light pool size on the floor. Pools are wider than the gap between lights,
// so neighbours overlap into one soft wash, and spill a little past the corridor.
const POOL_W = 7.5 // along the corridor
const POOL_D = 4.2 // across the corridor
// above the room floors (0.03) so the spill into doorways doesn't flicker
const FLOOR_Y = 0.045

// A very soft glow with a smooth, bell-shaped falloff and no visible edge.
export function poolTexture() {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  for (let i = 0; i <= 12; i++) {
    const t = i / 12
    g.addColorStop(t, `rgba(255,255,255,${Math.exp(-2.2 * t * t) * (1 - t * t)})`)
  }
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function CorridorLights({ xs, still }) {
  const level = useRef(xs.map(() => (still ? 1 : 0)))

  const { diffusers, pools } = useMemo(() => {
    const tex = poolTexture()
    return {
      diffusers: xs.map(
        () =>
          new THREE.MeshStandardMaterial({
            color: SCENE.ceilingLight,
            emissive: SCENE.ceilingLight,
            emissiveIntensity: 0,
            toneMapped: false,
          })
      ),
      pools: xs.map(
        () =>
          new THREE.MeshBasicMaterial({
            map: tex,
            color: SCENE.ceilingLight,
            transparent: true,
            opacity: 0,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
      ),
    }
  }, [xs])

  useFrame(({ clock }, dt) => {
    xs.forEach((_, i) => {
      // switch on one after another, starting from the entrance
      const on = still || clock.elapsedTime > 0.6 + i * 0.22 ? 1 : 0
      level.current[i] = still ? on : THREE.MathUtils.damp(level.current[i], on, 10, dt)
      const k = level.current[i]
      diffusers[i].emissiveIntensity = k * 1.6
      pools[i].opacity = k * 0.1
    })
  })

  return xs.map((x, i) => (
    <group key={x} position={[x, 0, 0]}>
      {/* dark top housing */}
      <mesh position={[0, HANG + 0.065, 0]} geometry={roundedBox([LENGTH, 0.03, WIDTH], 0.012)} castShadow>
        <meshStandardMaterial color={SCENE.fixture} roughness={0.45} metalness={0.3} />
      </mesh>
      {/* glowing diffuser: visible from the side and from below */}
      <mesh
        position={[0, HANG + 0.025, 0]}
        geometry={roundedBox([LENGTH - 0.02, 0.05, WIDTH - 0.02], 0.02)}
        material={diffusers[i]}
      />
      {/* two hanging cables */}
      {[-LENGTH * 0.38, LENGTH * 0.38].map((cx) => (
        <mesh key={cx} position={[cx, HANG + 0.08 + CABLE / 2, 0]}>
          <cylinderGeometry args={[0.006, 0.006, CABLE, 6]} />
          <meshStandardMaterial color={SCENE.fixture} roughness={0.6} />
        </mesh>
      ))}
      {/* warm pool of light on the corridor floor */}
      <mesh position={[0, FLOOR_Y, 0]} rotation={[-Math.PI / 2, 0, 0]} material={pools[i]} renderOrder={1}>
        <planeGeometry args={[POOL_W, POOL_D]} />
      </mesh>
    </group>
  ))
}
