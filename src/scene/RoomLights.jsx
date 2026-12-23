import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { roundedBox } from './geometry'
import { surface } from './materials'
import { SCENE } from './palette'
import { poolTexture } from './CorridorLights'

// Each room has its own kind of lighting: desk lamps, wall sconces, linear
// ceiling strips, dome pendants, floor lamps or a spotlight track. All of it
// is off until the room is hovered or selected, then it fades on in a warm
// color. Everything is in the room's local coordinates (door at +z).
//
// A fixture is made of three parts that all follow one level (0 = off, 1 = on):
// - glowing parts (bulbs, diffusers, shades), using shared materials
// - soft pools of light painted on the floor, desks or walls (textures, cheap)
// - at most two real lights per room, taken from a shared set (see Lamps.jsx)

const WARM = SCENE.roomLight
const GLOW_ON = new THREE.Color(WARM)
const GLOW_OFF = new THREE.Color(SCENE.fixture)

function useLightMaterials() {
  return useMemo(() => {
    const pool = () =>
      new THREE.MeshBasicMaterial({
        map: poolTexture(),
        color: WARM,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    return {
      // bulbs and diffusers: dark when off, bright warm when on
      glow: new THREE.MeshStandardMaterial({ color: SCENE.fixture, emissive: WARM, emissiveIntensity: 0, roughness: 0.4, toneMapped: false }),
      // fabric lamp shades: light up softly from inside
      shade: new THREE.MeshStandardMaterial({ color: SCENE.lampShade, emissive: WARM, emissiveIntensity: 0, roughness: 0.9, side: THREE.DoubleSide }),
      // housings, arms, cables
      body: surface(SCENE.fixture, 0.45, 0.35),
      floorPool: pool(),
      wallPool: pool(),
    }
  }, [])
}

// --- pools of light -------------------------------------------------------

// Flat pool on a floor or desk surface.
function Pool({ p, s, m }) {
  return (
    <mesh position={p} rotation={[-Math.PI / 2, 0, 0]} material={m} renderOrder={1}>
      <planeGeometry args={s} />
    </mesh>
  )
}

// Vertical wash on a wall. r turns it to face into the room.
function Wash({ p, s, r = 0, m }) {
  return (
    <mesh position={p} rotation={[0, r, 0]} material={m} renderOrder={1}>
      <planeGeometry args={s} />
    </mesh>
  )
}

// --- fixtures -------------------------------------------------------------

function Cable({ x = 0, y, z = 0, len, m }) {
  return (
    <mesh position={[x, y + len / 2, z]} material={m}>
      <cylinderGeometry args={[0.006, 0.006, len, 6]} />
    </mesh>
  )
}

// Architect desk lamp: weighted base, two-part arm, a head pointing down.
function DeskLamp({ p, r = 0, M }) {
  return (
    <group position={p} rotation={[0, r, 0]} scale={1.4}>
      <mesh position={[0, 0.015, 0]} material={M.body} castShadow>
        <cylinderGeometry args={[0.08, 0.09, 0.03, 24]} />
      </mesh>
      <mesh position={[0.06, 0.2, 0]} rotation={[0, 0, -0.35]} material={M.body}>
        <cylinderGeometry args={[0.012, 0.012, 0.38, 8]} />
      </mesh>
      <mesh position={[0.2, 0.43, 0]} rotation={[0, 0, 1.0]} material={M.body}>
        <cylinderGeometry args={[0.012, 0.012, 0.3, 8]} />
      </mesh>
      {/* head: dark cone with a glowing disc in its mouth */}
      <group position={[0.33, 0.42, 0]} rotation={[0, 0, 0.5]}>
        <mesh material={M.body} castShadow>
          <cylinderGeometry args={[0.035, 0.09, 0.13, 24, 1, true]} />
        </mesh>
        <mesh position={[0, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} material={M.glow}>
          <circleGeometry args={[0.08, 24]} />
        </mesh>
        {/* glowing rim, visible from above */}
        <mesh position={[0, -0.064, 0]} rotation={[Math.PI / 2, 0, 0]} material={M.glow}>
          <torusGeometry args={[0.09, 0.01, 8, 32]} />
        </mesh>
      </group>
    </group>
  )
}

// Wall sconce throwing light up and down the wall. Mounted on the wall's
// face; r turns its front (+z) into the room.
function Sconce({ p, r = 0, M }) {
  return (
    <group position={p} rotation={[0, r, 0]}>
      <mesh position={[0, 0, 0.04]} geometry={roundedBox([0.14, 0.3, 0.08], 0.03)} material={M.body} castShadow />
      <mesh position={[0, 0.155, 0.04]} geometry={roundedBox([0.1, 0.012, 0.05], 0.005)} material={M.glow} />
      <mesh position={[0, -0.155, 0.04]} geometry={roundedBox([0.1, 0.012, 0.05], 0.005)} material={M.glow} />
      {/* light fanning out up and down the wall */}
      {/* kept below the wall top (1.4) so nothing glows in mid-air */}
      <Wash p={[0, 0.24, 0.005]} s={[0.9, 0.56]} m={M.wallPool} />
      <Wash p={[0, -0.42, 0.005]} s={[0.8, 0.84]} m={M.wallPool} />
    </group>
  )
}

// Long slim pendant like the corridor ones, along local x.
function LinearPendant({ p, len, hang = 2.2, r = 0, M }) {
  return (
    <group position={p} rotation={[0, r, 0]}>
      <mesh position={[0, hang + 0.065, 0]} geometry={roundedBox([len, 0.03, 0.14], 0.012)} material={M.body} castShadow />
      <mesh position={[0, hang + 0.025, 0]} geometry={roundedBox([len - 0.02, 0.05, 0.12], 0.02)} material={M.glow} />
      <Cable x={-len * 0.38} y={hang + 0.08} len={0.9} m={M.body} />
      <Cable x={len * 0.38} y={hang + 0.08} len={0.9} m={M.body} />
      <Pool p={[0, 0.07, 0]} s={[len + 2.2, 2.4]} m={M.floorPool} />
    </group>
  )
}

// Dome pendant: a dark metal bowl with a glowing bulb inside.
function DomePendant({ p, hang = 1.85, M }) {
  return (
    <group position={p}>
      <Cable y={hang + 0.2} len={1.2} m={M.body} />
      <mesh position={[0, hang, 0]} material={M.body} castShadow>
        <sphereGeometry args={[0.22, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      <mesh position={[0, hang - 0.005, 0]} rotation={[Math.PI / 2, 0, 0]} material={M.glow}>
        <circleGeometry args={[0.2, 32]} />
      </mesh>
      {/* glowing lip, so the dome reads as lit from the camera's high angle */}
      <mesh position={[0, hang, 0]} rotation={[Math.PI / 2, 0, 0]} material={M.glow}>
        <torusGeometry args={[0.215, 0.012, 8, 48]} />
      </mesh>
      <mesh position={[0, hang + 0.2, 0]} material={M.body}>
        <cylinderGeometry args={[0.03, 0.03, 0.05, 12]} />
      </mesh>
    </group>
  )
}

// Floor lamp with a fabric shade that glows from inside.
function FloorLamp({ p, M }) {
  return (
    <group position={p}>
      <mesh position={[0, 0.02, 0]} material={M.body} castShadow receiveShadow>
        <cylinderGeometry args={[0.2, 0.22, 0.04, 32]} />
      </mesh>
      <mesh position={[0, 0.75, 0]} material={M.body} castShadow>
        <cylinderGeometry args={[0.018, 0.018, 1.45, 12]} />
      </mesh>
      <mesh position={[0, 1.5, 0]} material={M.shade} castShadow>
        <cylinderGeometry args={[0.17, 0.26, 0.32, 32, 1, true]} />
      </mesh>
      <mesh position={[0, 1.36, 0]} rotation={[Math.PI / 2, 0, 0]} material={M.glow}>
        <circleGeometry args={[0.1, 24]} />
      </mesh>
      <Pool p={[0, 0.07, 0]} s={[2.6, 2.6]} m={M.floorPool} />
    </group>
  )
}

// Ceiling track along local x with spot heads aimed at points in the room.
const DOWN = new THREE.Vector3(0, -1, 0)
function SpotTrack({ p, len, heads, hang = 2.3, M }) {
  const turns = useMemo(
    () =>
      heads.map(({ x, aim }) => {
        const dir = new THREE.Vector3(aim[0] - (p[0] + x), aim[1] - hang, aim[2] - p[2]).normalize()
        return new THREE.Quaternion().setFromUnitVectors(DOWN, dir)
      }),
    [heads, p, hang]
  )
  return (
    <group position={p}>
      <mesh position={[0, hang + 0.03, 0]} geometry={roundedBox([len, 0.04, 0.06], 0.015)} material={M.body} castShadow />
      <Cable x={-len * 0.4} y={hang + 0.05} len={0.9} m={M.body} />
      <Cable x={len * 0.4} y={hang + 0.05} len={0.9} m={M.body} />
      {heads.map(({ x }, i) => (
        <group key={x} position={[x, hang - 0.02, 0]} quaternion={turns[i]}>
          <mesh position={[0, -0.08, 0]} material={M.body} castShadow>
            <cylinderGeometry args={[0.055, 0.05, 0.16, 20]} />
          </mesh>
          <mesh position={[0, -0.161, 0]} rotation={[Math.PI / 2, 0, 0]} material={M.glow}>
            <circleGeometry args={[0.045, 20]} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

// --- rooms ----------------------------------------------------------------

const DESK_Y = 0.775 // desk and table tops

// Lights per room: the fixtures, the pools they cast, and up to two real
// lights ({ p: position, i: intensity when fully on, d: reach }).
const ROOMS = {
  // desk lamps over the work surfaces
  senior: {
    lights: [
      { p: [0.3, 1.3, -1.6], i: 4, d: 4.5 },
      { p: [-2.1, 1.3, -0.4], i: 3, d: 4 },
    ],
    render: (M) => (
      <>
        <DeskLamp p={[0.55, DESK_Y, -1.85]} r={Math.PI} M={M} />
        <Pool p={[0.25, DESK_Y + 0.004, -1.6]} s={[1.4, 0.8]} m={M.floorPool} />
        <DeskLamp p={[-2.55, DESK_Y, 0.0]} r={Math.PI / 2} M={M} />
        <Pool p={[-2.3, DESK_Y + 0.004, -0.25]} s={[0.8, 1.2]} m={M.floorPool} />
        <Pool p={[-0.8, 0.07, -0.8]} s={[4, 2.6]} m={M.floorPool} />
      </>
    ),
  },
  // wall sconces on the back and side walls
  fullstackA: {
    lights: [
      { p: [-1.6, 1.3, -1.5], i: 5, d: 5 },
      { p: [2.4, 1.3, 0.5], i: 4, d: 4.5 },
    ],
    render: (M) => (
      <>
        <Sconce p={[-2.6, 0.85, -2.2]} M={M} />
        <Sconce p={[-0.6, 0.85, -2.2]} M={M} />
        <Sconce p={[3.2, 0.85, 0.55]} r={-Math.PI / 2} M={M} />
        <Pool p={[-1.6, 0.07, -1.5]} s={[3.6, 1.8]} m={M.floorPool} />
        <Pool p={[2.6, 0.07, 0.55]} s={[1.6, 2.2]} m={M.floorPool} />
      </>
    ),
  },
  // linear ceiling strips over the racks and the desk
  cloud: {
    lights: [
      { p: [-1.8, 1.9, -0.85], i: 7, d: 5.5 },
      { p: [1.8, 1.9, -1.0], i: 5, d: 4.5 },
    ],
    render: (M) => (
      <>
        <LinearPendant p={[-1.8, 0, -0.85]} len={2.6} M={M} />
        <LinearPendant p={[1.8, 0, -1.0]} len={1.5} M={M} />
      </>
    ),
  },
  // a row of dome pendants over the meeting table
  pm: {
    lights: [
      { p: [-0.8, 1.6, -0.2], i: 7, d: 5.5 },
      { p: [0.8, 1.6, -0.2], i: 7, d: 5.5 },
    ],
    render: (M) => (
      <>
        {[-1.05, 0, 1.05].map((x) => (
          <DomePendant key={x} p={[x, 0, -0.2]} M={M} />
        ))}
        <Pool p={[0, DESK_Y + 0.004, -0.2]} s={[3.6, 1.3]} m={M.floorPool} />
        <Pool p={[0, 0.07, -0.2]} s={[5, 3.4]} m={M.floorPool} />
      </>
    ),
  },
  // floor lamps in two corners of the lounge
  services: {
    lights: [
      { p: [-2.7, 1.35, -1.85], i: 3.5, d: 4.5 },
      { p: [2.85, 1.35, 1.5], i: 3.5, d: 4.5 },
    ],
    render: (M) => (
      <>
        <FloorLamp p={[-2.7, 0, -1.85]} M={M} />
        <FloorLamp p={[2.85, 0, 1.5]} M={M} />
      </>
    ),
  },
  // a gallery-style spotlight track aimed at the desk, rug and easel
  designer: {
    lights: [
      { p: [-1.6, 1.8, -1.3], i: 3.5, d: 4 },
      { p: [1.0, 1.8, -0.7], i: 4.5, d: 4.5 },
    ],
    render: (M) => (
      <>
        <SpotTrack
          p={[-0.2, 0, -0.9]}
          len={3.6}
          heads={[
            { x: -1.4, aim: [-1.6, DESK_Y, -1.6] },
            { x: 0.2, aim: [0.9, 0, -0.4] },
            { x: 1.4, aim: [1.2, 1.0, -0.9] },
          ]}
          M={M}
        />
        <Pool p={[-1.6, DESK_Y + 0.004, -1.6]} s={[1.6, 1.1]} m={M.floorPool} />
        <Pool p={[0.9, 0.07, -0.5]} s={[2.4, 2.4]} m={M.floorPool} />
        <Pool p={[1.2, 0.07, -0.7]} s={[1.6, 1.6]} m={M.floorPool} />
      </>
    ),
  },
}

const HOVER = 0.75

export function RoomLights({ room, facing, hovered, selected, still, lamps }) {
  const spec = ROOMS[room.furniture]
  const M = useLightMaterials()
  const on = selected ? 1 : hovered ? HOVER : 0
  const level = useRef(still ? on : 0)

  // tell the shared lights where this room's lamps are (see Lamps.jsx)
  const entry = useMemo(() => {
    const [cx, , cz] = room.position
    const turn = facing ? -1 : 1 // front rooms are turned half way round
    const lights = (spec?.lights ?? []).map((l) => ({ ...l, world: [cx + l.p[0] * turn, l.p[1], cz + l.p[2] * turn] }))
    return { level: 0, lights }
  }, [room, facing, spec])
  useLayoutEffect(() => {
    lamps.set(room.id, entry)
    return () => lamps.delete(room.id)
  }, [lamps, room.id, entry])

  useFrame((_, dt) => {
    level.current = still ? on : THREE.MathUtils.damp(level.current, on, 9, dt)
    const k = level.current
    M.glow.emissiveIntensity = k * 2.4
    M.glow.color.copy(k > 0.02 ? GLOW_ON : GLOW_OFF)
    M.shade.emissiveIntensity = k * 0.55
    M.floorPool.opacity = k * 0.15
    M.wallPool.opacity = k * 0.14
    M.floorPool.visible = M.wallPool.visible = k > 0.005 // nothing to draw when off
    entry.level = k
  })

  return spec ? spec.render(M) : null
}
