import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { ROOM_W, ROOM_D } from '../data/rooms'
import { SCENE } from './palette'
import { Furniture } from './Furniture'
import { ScreenContext } from './ScreenContext'
import { roundedBox } from './geometry'
import { surface } from './materials'
import { MOVES } from './StaticBatch'
import { RoomLights } from './RoomLights'
import { Character } from './Character'
import { poolTexture } from './CorridorLights'

const T = 0.3 // wall thickness
const H = 1.4 // wall height (cut away so the inside is visible)
const DOOR = 1.8 // door gap on the corridor side

// Walls have softly rounded edges; the rounded top catches the rim light,
// which outlines each room without needing a separate cap.
function Wall({ p, s }) {
  return (
    <mesh position={[p[0], p[1] + s[1] / 2, p[2]]} geometry={roundedBox(s, 0.09)} material={surface(SCENE.wall, 0.6)} castShadow receiveShadow />
  )
}

// Thin matte trim along the bottom of the walls, a shade lighter than the
// floor. It lightens on hover and turns a deep red when the room is selected.
function Trim({ material }) {
  const w = ROOM_W - 2 * T - 0.05
  const d = ROOM_D - 2 * T - 0.05
  const y = 0.06
  const seg = (ROOM_W - DOOR) / 2 - T
  return (
    <group>
      <mesh position={[0, y, -d / 2]} material={material} geometry={roundedBox([w, 0.04, 0.04], 0.018)} />
      <mesh position={[-w / 2, y, 0]} material={material} geometry={roundedBox([0.04, 0.04, d], 0.018)} />
      <mesh position={[w / 2, y, 0]} material={material} geometry={roundedBox([0.04, 0.04, d], 0.018)} />
      <mesh position={[-(DOOR / 2 + seg / 2), y, d / 2]} material={material} geometry={roundedBox([seg, 0.04, 0.04], 0.018)} />
      <mesh position={[DOOR / 2 + seg / 2, y, d / 2]} material={material} geometry={roundedBox([seg, 0.04, 0.04], 0.018)} />
    </group>
  )
}

export function Room({ room, index, hovered, selected, onHover, onSelect, still, lamps }) {
  const [cx, , cz] = room.position
  // Back-row rooms face +z toward the corridor; front-row rooms are turned
  // around so their door (local +z) also faces the corridor.
  const facing = cz < 0 ? 0 : Math.PI

  const glow = room.light

  const trimMat = useMemo(() => new THREE.MeshStandardMaterial({ color: SCENE.trim, roughness: 0.8 }), [])
  // One material for every screen in the room: off at rest, teal when the
  // room is hovered (dimmer) or selected (full).
  const screenMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: SCENE.screenOff, emissive: SCENE.screenOn, emissiveIntensity: 0, roughness: 0.25 }),
    []
  )
  // soft additive halo shared by every screen's glow and desk spill
  const screenGlow = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: poolTexture(),
        color: SCENE.screenOn,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    []
  )
  const screenLevel = useRef(0)
  const screens = useMemo(() => ({ screen: screenMat, glow: screenGlow, level: screenLevel }), [screenMat, screenGlow])
  const screenColors = useMemo(() => ({ off: new THREE.Color(SCENE.screenOff), on: new THREE.Color(SCENE.screenOn) }), [])
  const floorMat = useRef()
  const light = useRef()
  const level = useRef(still ? 0.35 : 0)
  const trimColors = useMemo(
    () => ({
      rest: new THREE.Color(SCENE.trim),
      hover: new THREE.Color(SCENE.trimHover),
      selected: new THREE.Color(SCENE.trimSelected),
    }),
    []
  )

  useFrame(({ clock }, dt) => {
    // Rooms switch on one after another when the page loads.
    const boot = still ? 1 : THREE.MathUtils.clamp((clock.elapsedTime - 0.3 - index * 0.18) / 0.5, 0, 1)
    const target = (selected ? 1 : hovered ? 0.75 : 0.45) * boot
    level.current = still ? target : THREE.MathUtils.damp(level.current, target, 8, dt)
    const k = level.current

    const trimTarget = selected ? trimColors.selected : hovered ? trimColors.hover : trimColors.rest
    if (still) trimMat.color.copy(trimTarget)
    else trimMat.color.lerp(trimTarget, 1 - Math.exp(-10 * dt))
    const screenTarget = selected ? 1 : hovered ? 0.7 : 0
    screenLevel.current = still ? screenTarget : THREE.MathUtils.damp(screenLevel.current, screenTarget, 10, dt)
    const sk = screenLevel.current
    screenMat.emissiveIntensity = sk * 1.1
    screenMat.color.lerpColors(screenColors.off, screenColors.on, sk * 0.6)
    screenGlow.opacity = sk * 0.35
    screenGlow.visible = screenGlow.opacity > 0.001

    if (floorMat.current) floorMat.current.emissiveIntensity = k * 0.06
    if (light.current) light.current.intensity = 0.6 + k * 3
  })

  const half = (ROOM_W - DOOR) / 2

  return (
    <group position={[cx, 0, cz]}>
      <group rotation={[0, facing, 0]}>
        {/* floor */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} receiveShadow>
          <planeGeometry args={[ROOM_W - 0.1, ROOM_D - 0.1]} />
          <meshStandardMaterial ref={floorMat} color={SCENE.floor} emissive={glow} emissiveIntensity={0} roughness={0.95} />
        </mesh>

        {/* walls: back, left, right, and corridor side split around the door */}
        <Wall p={[0, 0, -ROOM_D / 2 + T / 2]} s={[ROOM_W, H, T]} />
        <Wall p={[-ROOM_W / 2 + T / 2, 0, 0]} s={[T, H, ROOM_D - 2 * T]} />
        <Wall p={[ROOM_W / 2 - T / 2, 0, 0]} s={[T, H, ROOM_D - 2 * T]} />
        <Wall p={[-(DOOR / 2 + half / 2), 0, ROOM_D / 2 - T / 2]} s={[half, H * 0.55, T]} />
        <Wall p={[DOOR / 2 + half / 2, 0, ROOM_D / 2 - T / 2]} s={[half, H * 0.55, T]} />

        <Trim material={trimMat} />
        <ScreenContext.Provider value={screens}>
          <Furniture kind={room.furniture} glow={glow} still={still} seed={index} />
        </ScreenContext.Provider>
        <RoomLights room={room} facing={facing} hovered={hovered} selected={selected} still={still} lamps={lamps} />
        <group userData={MOVES}>
          <Character kind={room.furniture} color={room.color} selected={selected} still={still} />
        </group>
      </group>

      <pointLight ref={light} position={[0, 2.4, 0]} color={glow} intensity={0} distance={7} decay={1.6} />

      {/* invisible hit area covering the whole room */}
      <mesh
        userData={MOVES}
        position={[0, H / 2, 0]}
        onPointerOver={(e) => {
          e.stopPropagation()
          onHover(room.id)
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          onHover(null)
          document.body.style.cursor = ''
        }}
        onClick={(e) => {
          e.stopPropagation()
          onSelect(room.id)
        }}
      >
        <boxGeometry args={[ROOM_W - 0.2, H, ROOM_D - 0.2]} />
        <meshBasicMaterial colorWrite={false} depthWrite={false} />
      </mesh>

    </group>
  )
}
