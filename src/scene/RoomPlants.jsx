import { useMemo } from 'react'
import * as THREE from 'three'
import { PLANT_KINDS, plantGeometry, rng } from './plantGeometry'

// Pot styles from the reference: pale concrete, or charcoal on a pale base.
const POTS = [
  { body: '#B9B09E', base: '#2A2E35' },
  { body: '#A9A091', base: '#2A2E35' },
  { body: '#2C3139', base: '#B9B09E' },
]
const SOIL = '#2A231C'
const STEM = '#4F6340'

// Shared materials: every leaf uses its own vertex colors.
const leafMaterial = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.55,
  side: THREE.DoubleSide,
})
const stemMaterial = new THREE.MeshStandardMaterial({ color: STEM, roughness: 0.8 })

// How big each plant is relative to its pot, so tall plants get bigger pots.
const POT_FOR = {
  palm: { r: 0.22, h: 0.42 },
  monstera: { r: 0.2, h: 0.36 },
  paradise: { r: 0.2, h: 0.4 },
  ficus: { r: 0.19, h: 0.4 },
  grass: { r: 0.21, h: 0.34 },
}

function Pot({ r, h, style }) {
  return (
    <group>
      {/* recessed base ring */}
      <mesh position={[0, 0.025, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[r * 0.88, r * 0.88, 0.05, 48]} />
        <meshStandardMaterial color={style.base} roughness={0.7} />
      </mesh>
      {/* body */}
      <mesh position={[0, 0.05 + (h - 0.05) / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[r, r * 0.97, h - 0.05, 48]} />
        <meshStandardMaterial color={style.body} roughness={0.9} />
      </mesh>
      {/* soil, just below the rim */}
      <mesh position={[0, h + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[r * 0.9, 40]} />
        <meshStandardMaterial color={SOIL} roughness={1} />
      </mesh>
    </group>
  )
}

export function PottedPlant({ kind, seed, x, z, scale = 1, potStyle = 0, yaw = 0 }) {
  const geo = plantGeometry(kind, seed)
  const pot = POT_FOR[kind]
  return (
    <group position={[x, 0, z]} rotation={[0, yaw, 0]} scale={scale}>
      <Pot r={pot.r} h={pot.h} style={POTS[potStyle]} />
      <group position={[0, pot.h, 0]}>
        <mesh geometry={geo.leaves} material={leafMaterial} castShadow receiveShadow />
        {geo.stems && <mesh geometry={geo.stems} material={stemMaterial} castShadow />}
      </group>
    </group>
  )
}

/**
 * Fills some of a room's free floor spots with plants. Which spots, which
 * plant types, pot styles, sizes and turns are picked at random per room,
 * from a seed, so each room gets its own mix and keeps it on every visit.
 */
export function RoomPlants({ spots, seed }) {
  const picks = useMemo(() => {
    const rand = rng(seed * 9973 + 17)
    // shuffle the spots and keep 2 (sometimes 3, if the room has room)
    const order = spots.map((s) => [rand(), s]).sort((a, b) => a[0] - b[0]).map(([, s]) => s)
    const count = Math.min(spots.length, rand() < 0.35 ? 3 : 2)
    // shuffle plant kinds so a room doesn't repeat one
    const kinds = PLANT_KINDS.map((k) => [rand(), k]).sort((a, b) => a[0] - b[0]).map(([, k]) => k)
    return order.slice(0, count).map(([x, z], i) => ({
      x,
      z,
      kind: kinds[i],
      seed: seed * 101 + i * 7 + 1,
      scale: 0.9 + rand() * 0.25,
      potStyle: Math.floor(rand() * POTS.length),
      yaw: rand() * Math.PI * 2,
    }))
  }, [spots, seed])

  return picks.map((p, i) => <PottedPlant key={i} {...p} />)
}
