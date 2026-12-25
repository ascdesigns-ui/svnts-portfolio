import { lazy, Suspense, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import * as THREE from 'three'
import { ROOMS, ROOM_W, ROOM_D, CORRIDOR } from '../data/rooms'
import { SCENE } from './palette'
import { Canvas } from './Canvas'
import { Room } from './Room'
import { roundedBox } from './geometry'
import { CorridorLights } from './CorridorLights'
import { Blueprint } from './Blueprint'
import { StaticBatch } from './StaticBatch'
import { Lamps } from './Lamps'
import { Pacer } from './Pacer'

// Effects load after the building is drawn, so they don't delay it.
const Effects = lazy(() => import('./Effects'))
// Phones skip them: a third of the 3D download, for shading too fine to see there.
const isPhone = window.matchMedia('(max-width: 767px)').matches

const FLOOR_W = ROOM_W * 3 + 2 // 23
const FLOOR_D = ROOM_D * 2 + CORRIDOR + 2 // 15
const ENTRANCE = [-FLOOR_W / 2 + 0.4, 0.06, 0]
// pendant lights along the corridor: one over each room's door, plus one between each pair
const CORRIDOR_LIGHTS = [-7, -3.5, 0, 3.5, 7]

function Slab() {
  return (
    <group>
      <mesh position={[0, -0.35, 0]} geometry={roundedBox([FLOOR_W, 0.7, FLOOR_D], 0.3)} receiveShadow>
        <meshStandardMaterial color={SCENE.slab} roughness={0.8} />
      </mesh>
      {/* corridor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
        <planeGeometry args={[FLOOR_W, CORRIDOR]} />
        <meshStandardMaterial color={SCENE.corridor} roughness={0.95} />
      </mesh>
      {/* entrance marker at the west end of the corridor */}
      <mesh position={[ENTRANCE[0], 0.03, 0]} geometry={roundedBox([0.12, 0.06, 1.8], 0.03)}>
        <meshStandardMaterial color={SCENE.accent} emissive={SCENE.accent} emissiveIntensity={2} />
      </mesh>
    </group>
  )
}

// Dashed path from the entrance, along the corridor, into the selected room.
function Route({ room, still }) {
  const ref = useRef()
  const points = useMemo(() => {
    if (!room) return null
    const [x, , z] = room.position
    const y = 0.07
    const doorZ = Math.sign(z) * (CORRIDOR / 2)
    return [
      [ENTRANCE[0], y, 0],
      [x, y, 0],
      [x, y, doorZ],
      [x, y, z * 0.75],
    ]
  }, [room])

  useFrame((_, dt) => {
    if (!still && ref.current) ref.current.material.dashOffset -= dt * 1.6
  })

  if (!points) return null
  return (
    <Line
      ref={ref}
      points={points}
      color={SCENE.accent}
      lineWidth={3}
      dashed
      dashSize={0.45}
      gapSize={0.25}
      toneMapped={false}
    />
  )
}

// The 3D building. In the About view it folds flat into the blueprint
// (squashes down onto the plan's ground level), then hides.
const GROUND = -0.69
function Building({ about, still, children }) {
  const ref = useRef()
  const k = useRef(1)
  useFrame((_, dt) => {
    const g = ref.current
    if (!g) return
    const goal = about ? 0 : 1
    k.current = still ? goal : THREE.MathUtils.damp(k.current, goal, 5, dt)
    if (Math.abs(k.current - goal) < 0.001) k.current = goal
    const s = Math.max(k.current, 0.001)
    g.scale.y = s
    g.position.y = GROUND * (1 - s) // scale about the ground, not the origin
    g.visible = k.current > 0.01
  })
  return <group ref={ref}>{children}</group>
}

// Places the camera at an isometric-style angle. Eases toward the selected
// room and drifts slightly with the pointer (off under reduced motion).
function CameraRig({ selectedRoom, about, still }) {
  const { camera, size, pointer } = useThree()
  const target = useRef(new THREE.Vector3())
  const goal = useMemo(() => new THREE.Vector3(), [])
  const offset = useMemo(() => new THREE.Vector3(9, 24, 21).normalize(), [])
  // About: a steeper, more top-down view, so the plan reads like a drawing sheet
  const offsetRooms = useMemo(() => offset.clone(), [offset])
  const offsetAbout = useMemo(() => new THREE.Vector3(3, 24, 11).normalize(), [])
  const dir = useRef(offset.clone())
  const desired = useMemo(() => new THREE.Vector3(), [])

  useFrame((_, dt) => {
    const wide = size.width >= 1024
    const aspect = size.width / size.height

    // Fit the building: pull back further on narrow / portrait screens.
    let dist = wide ? 42 : 38 / Math.min(aspect, 1.3) + 15
    // Centered when nothing is picked. On desktop the profile card opens on
    // the right, so then aim right of center to slide the building left of it.
    goal.set(wide && selectedRoom ? 6.5 : 0, 0, wide ? 1.5 : 0)

    // Zoom in on the selected room: move most of the way toward it and pull
    // the camera in, keeping the neighbours in view (blurred, see FocusBlur).
    if (about) {
      goal.set(0, 0, 0)
      dist = wide ? 46 : 38 / Math.min(aspect, 1.3) + 18
    } else if (selectedRoom) {
      const [x, , z] = selectedRoom.position
      goal.x = x * 0.8 + (wide ? 4.2 : 0)
      goal.z = z * 0.8 + (wide ? 0.6 : 0)
      dist *= 0.72
    }

    if (still) target.current.copy(goal)
    else {
      target.current.x = THREE.MathUtils.damp(target.current.x, goal.x, 3, dt)
      target.current.z = THREE.MathUtils.damp(target.current.z, goal.z, 3, dt)
    }

    const px = still ? 0 : pointer.x * 1.4
    const py = still ? 0 : pointer.y * 0.8
    const want = about ? offsetAbout : offsetRooms
    if (still) dir.current.copy(want)
    else dir.current.lerp(want, 1 - Math.exp(-3 * dt)).normalize()
    desired.copy(dir.current).multiplyScalar(dist).add(target.current)
    desired.x += px
    desired.y += py
    if (still) camera.position.copy(desired)
    else camera.position.lerp(desired, 1 - Math.exp(-4 * dt))
    camera.lookAt(target.current)
  })
  return null
}

// Keeps each room's label pinned above its room: every frame, projects the
// room's position to screen pixels and moves the matching DOM label there.
const LABEL_HEIGHT = 2.5
function LabelTracker({ labels }) {
  const { camera, size } = useThree()
  const v = useMemo(() => new THREE.Vector3(), [])
  const last = useRef([])
  useFrame(() => {
    ROOMS.forEach((room, i) => {
      const el = labels.current[i]
      if (!el) return
      const [x, , z] = room.position
      v.set(x, LABEL_HEIGHT, z).project(camera)
      const px = (v.x * 0.5 + 0.5) * size.width
      const py = (-v.y * 0.5 + 0.5) * size.height
      const at = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -50%)`
      const before = last.current[i]
      if (before?.el === el && before.at === at) return // hasn't moved: leave the page alone
      el.style.transform = at
      last.current[i] = { el, at }
    })
  })
  return null
}

export default function Scene({ hovered, selected, onHover, onSelect, still, about = false, onReady }) {
  const selectedRoom = ROOMS.find((r) => r.id === selected)
  const labels = useRef([])
  const [lamps] = useState(() => new Map()) // how lit each room is, see Lamps.jsx
  return (
    <>
    <Canvas
      shadows="percentage"
      frameloop="demand" // Pacer decides when to draw
      dpr={[1, 1.5]}
      camera={{ fov: 28, position: [20, 23, 25], near: 8, far: 160 }}
      gl={{ antialias: true, alpha: true }}
      onPointerMissed={() => onSelect(null)}
      onCreated={() => onReady?.()}
      fallback={<p className="scene-fallback">The 3D floor plan needs WebGL. Use the room list to explore.</p>}
    >
      {/* Fog only touches the far edge, so the building itself stays crisp. */}
      <fog attach="fog" args={[SCENE.bg, 70, 140]} />

      {/* Lighting: a cool, low base so the scene stays dark, a key light for
          shape and shadows, a blue fill so the shadow side isn't black, and a
          rim light from behind to separate wall edges from the background. */}
      <ambientLight color="#8FA6CC" intensity={0.18} />
      <hemisphereLight args={['#8FA6CC', '#0B0E14', 0.55]} />
      <directionalLight
        position={[14, 26, 12]}
        color="#DCE6F7"
        intensity={2.0}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-radius={6}
        shadow-blurSamples={8}
      />
      <directionalLight position={[-18, 12, 14]} color="#5F7FB8" intensity={0.7} />
      <directionalLight position={[-10, 14, -20]} color="#7FA0D9" intensity={0.9} />

      <Blueprint about={about} still={still} />
      <Building about={about} still={still}>
      <StaticBatch>
      <Slab />
      {ROOMS.map((room, i) => (
        <Room
          key={room.id}
          room={room}
          index={i}
          hovered={hovered === room.id}
          selected={selected === room.id}
          onHover={onHover}
          onSelect={onSelect}
          still={still}
          lamps={lamps}
        />
      ))}
      <CorridorLights xs={CORRIDOR_LIGHTS} still={still} />
      </StaticBatch>
      <Lamps levels={lamps} />
      <Route room={selectedRoom} still={still} />
      </Building>
      <CameraRig selectedRoom={selectedRoom} about={about} still={still} />
      <LabelTracker labels={labels} />
      <Pacer hovered={hovered} selected={selected} about={about} still={still} />

      {/* soft shading and the focus blur, see Effects.jsx */}
      <Suspense fallback={null}>
        {!isPhone && <Effects room={selectedRoom} still={still} />}
      </Suspense>
    </Canvas>

    {/* Room labels. The side panel is the accessible version of these. */}
    <div className={`pins ${about ? 'pins--off' : ''}`} aria-hidden="true">
      {ROOMS.map((room, i) => {
        const isSelected = selected === room.id
        const on = isSelected || hovered === room.id
        return (
          <div
            key={room.id}
            className="pins__anchor"
            ref={(el) => (labels.current[i] = el)}
          >
            <div className={`pin ${on ? 'pin--on' : ''} ${isSelected ? 'pin--selected' : ''}`}>
              <span className="pin__role">{room.role}</span>
            </div>
          </div>
        )
      })}
    </div>
    </>
  )
}
