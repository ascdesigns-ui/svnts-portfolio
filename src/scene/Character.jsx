import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import {
  Activity,
  Braces,
  Bug,
  CalendarCheck,
  Cloud,
  Container,
  Database,
  FileText,
  GitBranch,
  Handshake,
  Layers,
  Lightbulb,
  ListChecks,
  MessageCircleQuestion,
  MousePointer2,
  Palette,
  PenTool,
  Rocket,
  Server,
  SquareKanban,
  Target,
} from 'lucide-react'
import * as THREE from 'three'
import { TEAM } from '../data/rooms'
import { roundedBox } from './geometry'
import { useMarkGeometry } from './LogoMark'

// The SVNTS mascot: the logomark itself, made into a chunky little creature
// (white eyes, the body in its member's color, or brand red) with stubby arms and legs, sitting on a room's chair.
// Shown in a room only while that room is selected: it hops onto the chair,
// bobs, sways and waves, with a thought bubble that cycles through icons for
// its job. One per team room; in the Services room the SVNTS mascot sits
// across the coffee table from a client, who is a person (see Person).

// Where the mascot sits in each room: the chair's position (in the room's
// own coordinates) and how far it turns to face its monitor or table
// (0 faces -z, straight at the desk in front of a chair with no rotation).
// `thinks` is what its thought bubble cycles through. A room can list more
// than one; `y` is the seat height (chairs are 0.5), `color` is its body color, and
// `phase` puts its animation out of step with the others in the room, and
// `person: true` seats a person instead of the mascot.

export const SEATS = {
  senior: { x: -0.6, z: -0.75, turn: 0, thinks: [Braces, GitBranch, Bug] },
  fullstackA: { x: -1.1, z: -0.7, turn: 0, thinks: [Layers, Database, Server] },
  cloud: { x: 1.8, z: -0.6, turn: 0, thinks: [Cloud, Container, Activity] },
  // the whole team around the table, each in their own color
  pm: [
    { x: -1, z: -0.95, turn: Math.PI, thinks: [SquareKanban, GitBranch], color: TEAM.ronnel },
    { x: 1, z: -0.95, turn: Math.PI, thinks: [ListChecks, Layers], color: TEAM.kurt, phase: 1.3 },
    { x: -1, z: 0.55, turn: 0, thinks: [CalendarCheck, Cloud], color: TEAM.ricardo, phase: 2.6 },
    { x: 1, z: 0.55, turn: 0, thinks: [Lightbulb, PenTool], color: TEAM.alyssa, phase: 3.9 },
  ],
  designer: { x: -1.6, z: -0.8, turn: 0.3, thinks: [PenTool, Palette, MousePointer2] }, // monitor a little to its left
  services: [
    // SVNTS on the long sofa, facing into the room
    { x: -2.45, z: -0.2, y: 0.46, turn: -Math.PI / 2, thinks: [Handshake, FileText, Rocket] },
    // the client, a person, in the single sofa at the end of the table
    // (sat back in it, facing the way the sofa faces)
    { x: -1.31, z: 1.38, y: 0.44, turn: -0.35, thinks: [Lightbulb, Target, MessageCircleQuestion], person: true, phase: 1.7 },
  ],
}

const THINK_MS = 2400 // how long each thought shows

// A frosted-glass thought bubble over the mascot's head: a rounded cloud with
// two small dots trailing down to the head, showing one job icon at a time.
function ThoughtBubble({ icons, still, crowded }) {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (still || icons.length < 2) return
    const id = setInterval(() => setI((n) => (n + 1) % icons.length), THINK_MS)
    return () => clearInterval(id)
  }, [icons, still])
  const Icon = icons[i]
  return (
    <div className={crowded ? 'thought thought--crowded' : 'thought'} aria-hidden="true">
      <div className="thought__cloud">
        <Icon key={i} className="thought__icon" size={20} strokeWidth={2} />
      </div>
      <span className="thought__dot thought__dot--1" />
      <span className="thought__dot thought__dot--2" />
    </div>
  )
}

const HEIGHT = 0.66 // body height in metres (the chair seat is at 0.5)
const BODY_DEPTH = 64 // svg units; deep enough to read as a plush toy, not a cutout
const LEAN = -0.08 // leans slightly toward the screen
const BEVEL = 7 // rounds the body's edges (multiplier on the logo's own bevel)
const MARK_H = 168 // logomark height in svg units, until the svg has loaded
const MARK_W = 219

const COLORS = {
  body: '#EE5355',
  face: '#FFFFFF',
  shoe: '#2A3242',
}

export function Character({ kind, color, selected, still }) {
  const seats = SEATS[kind]
  if (!seats) return null
  return [].concat(seats).map((seat, i) =>
    seat.person ? (
      <Person key={i} seat={seat} selected={selected} still={still} />
    ) : (
      <Mascot key={i} seat={seat} color={seat.color ?? color} crowded={seats.length > 2} selected={selected} still={still} />
    )
  )
}

// Pops a seated figure in when its room is selected and out when it isn't.
// Returns true while it's on screen.
function popIn(root, k, selected, still, dt) {
  const g = root.current
  if (!g) return false
  const goal = selected ? 1 : 0
  k.current = still ? goal : THREE.MathUtils.damp(k.current, goal, selected ? 6 : 12, dt)
  g.visible = k.current > 0.01
  if (!g.visible) return false
  g.scale.setScalar(still ? 1 : k.current * (1 + 0.14 * Math.sin(k.current * Math.PI))) // small overshoot
  return true
}

// The client: a simple seated person in the same soft rounded-block style as
// the furniture, in a blue blazer. Sits back on the sofa, talks with one hand
// and nods along. Built from the seat surface up (y = 0 is the cushion top),
// facing -z like the mascot.
const PERSON = {
  skin: '#D6A889',
  hair: '#2B2522',
  blazer: '#4F7BD9',
  shirt: '#E8E3DA',
  pants: '#2A3242',
  shoes: '#1C2230',
}

// one rounded block of the person
function P({ p, s, m, r = 0.045, rot }) {
  return <mesh position={p} rotation={rot} geometry={roundedBox(s, r)} material={m} castShadow receiveShadow />
}

function Person({ seat, selected, still }) {
  const root = useRef()
  const torso = useRef()
  const head = useRef()
  const forearm = useRef()
  const k = useRef(0)

  const mats = useMemo(() => {
    const m = (color, rough = 0.75) => new THREE.MeshStandardMaterial({ color, roughness: rough })
    return {
      skin: m(PERSON.skin, 0.6),
      hair: m(PERSON.hair, 0.9),
      blazer: m(PERSON.blazer),
      shirt: m(PERSON.shirt),
      pants: m(PERSON.pants),
      shoes: m(PERSON.shoes, 0.5),
    }
  }, [])
  const headGeo = useMemo(() => new THREE.SphereGeometry(0.11, 24, 18), [])
  const hairGeo = useMemo(() => new THREE.SphereGeometry(0.117, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), [])

  useFrame(({ clock }, dt) => {
    if (!popIn(root, k, selected, still, dt) || still) return
    const t = clock.elapsedTime + (seat.phase ?? 0)
    if (torso.current) torso.current.scale.y = 1 + Math.sin(t * 1.6) * 0.012 // breathing
    if (head.current) {
      // nods along now and then
      head.current.rotation.x = Math.sin(t * 0.8) > 0.5 ? Math.sin(t * 6) * 0.08 : 0
      head.current.rotation.y = Math.sin(t * 0.35) * 0.15
    }
    if (forearm.current) {
      // raises a hand to make a point every few seconds
      const talking = Math.sin(t * 0.6 + 1) > 0.2
      const target = talking ? -0.9 + Math.sin(t * 5) * 0.12 : 0
      forearm.current.rotation.x = THREE.MathUtils.damp(forearm.current.rotation.x, target, 6, dt)
    }
  })

  return (
    <group ref={root} position={[seat.x, seat.y ?? 0.5, seat.z]} rotation={[0, seat.turn, 0]} visible={false}>
      {/* legs: thighs along the cushion, shins down past its front edge */}
      {[-0.09, 0.09].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <P p={[0, 0.07, -0.2]} s={[0.14, 0.13, 0.52]} m={mats.pants} />
          <P p={[0, -0.17, -0.46]} s={[0.12, 0.42, 0.13]} m={mats.pants} />
          <P p={[0, -0.39, -0.51]} s={[0.12, 0.08, 0.22]} m={mats.shoes} r={0.035} />
        </group>
      ))}

      {/* upper body, sitting back slightly */}
      <group ref={torso} position={[0, 0.1, 0.07]} rotation={[0.1, 0, 0]}>
        <P p={[0, 0.23, 0]} s={[0.38, 0.46, 0.22]} m={mats.blazer} r={0.07} />
        {/* shirt showing at the open collar */}
        <P p={[0, 0.37, -0.1]} s={[0.12, 0.16, 0.04]} m={mats.shirt} r={0.02} />

        {/* left arm rests on the lap */}
        <group position={[-0.23, 0.38, 0]}>
          <P p={[0, -0.13, 0]} s={[0.1, 0.28, 0.11]} m={mats.blazer} />
          <P p={[0.04, -0.27, -0.13]} s={[0.09, 0.09, 0.28]} m={mats.blazer} rot={[0, 0.3, 0]} />
          <P p={[0.08, -0.27, -0.29]} s={[0.07, 0.06, 0.09]} m={mats.skin} r={0.03} />
        </group>
        {/* right arm: forearm pivots at the elbow to gesture */}
        <group position={[0.23, 0.38, 0]}>
          <P p={[0, -0.13, 0]} s={[0.1, 0.28, 0.11]} m={mats.blazer} />
          <group ref={forearm} position={[0, -0.27, 0]}>
            <P p={[-0.03, 0, -0.13]} s={[0.09, 0.09, 0.28]} m={mats.blazer} rot={[0, -0.25, 0]} />
            <P p={[-0.06, 0, -0.29]} s={[0.07, 0.06, 0.09]} m={mats.skin} r={0.03} />
          </group>
        </group>

        {/* neck and head */}
        <P p={[0, 0.49, 0]} s={[0.08, 0.08, 0.08]} m={mats.skin} r={0.03} />
        <group ref={head} position={[0, 0.62, 0]}>
          <mesh geometry={headGeo} material={mats.skin} castShadow />
          <mesh geometry={hairGeo} material={mats.hair} rotation={[-0.35, 0, 0]} position={[0, 0.012, 0.012]} castShadow />
        </group>
      </group>

      {selected && (
        <Html position={[0, 1.3, 0]} center zIndexRange={[40, 30]} style={{ pointerEvents: 'none' }}>
          <ThoughtBubble icons={seat.thinks} still={still} />
        </Html>
      )}
    </group>
  )
}

function Mascot({ seat, color, crowded, selected, still }) {
  const geo = useMarkGeometry({ bodyDepth: BODY_DEPTH, glyphDepth: 6, bevel: BEVEL })
  const root = useRef()
  const body = useRef()
  const armL = useRef()
  const armR = useRef()
  const k = useRef(0)

  const mats = useMemo(() => {
    const c = { ...COLORS, ...(color && { body: color }) }
    const m = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...extra })
    return {
      // a little self-light so the mascot stays bright in the dim room
      body: m(c.body, { emissive: c.body, emissiveIntensity: 0.18 }),
      face: m(c.face, { emissive: c.face, emissiveIntensity: 0.35, roughness: 0.4 }),
      limb: m(new THREE.Color(c.body).multiplyScalar(0.8)), // a shade darker than the body
      shoe: m(c.shoe, { roughness: 0.7 }),
    }
  }, [color])

  useFrame(({ clock }, dt) => {
    const g = root.current
    if (!g) return
    // hop on when the room is selected, shrink away when it isn't
    const goal = selected ? 1 : 0
    k.current = still ? goal : THREE.MathUtils.damp(k.current, goal, selected ? 6 : 12, dt)
    g.visible = k.current > 0.01
    if (!g.visible) return
    const s = still ? 1 : k.current * (1 + 0.14 * Math.sin(k.current * Math.PI)) // small overshoot
    g.scale.setScalar(s)
    if (still) return

    const t = clock.elapsedTime + (seat.phase ?? 0)
    if (body.current) {
      // happy bob and a slow sway on the chair
      body.current.position.y = Math.abs(Math.sin(t * 2.2)) * 0.025
      body.current.rotation.z = Math.sin(t * 1.1) * 0.06
      body.current.rotation.y = Math.sin(t * 0.5) * 0.12
    }
    // one arm waves every few seconds, the other swings gently
    // (arms are mirrored, so the same angle means the same pose on both sides)
    const waving = Math.sin(t * 0.7) > 0.3
    if (armR.current) {
      const target = waving ? 1.25 + Math.sin(t * 9) * 0.35 : -0.35
      armR.current.rotation.z = THREE.MathUtils.damp(armR.current.rotation.z, target, 8, dt)
    }
    if (armL.current) armL.current.rotation.z = -0.35 + Math.sin(t * 2.2) * 0.08
  })

  const markH = geo?.height || MARK_H
  const u = HEIGHT / markH // svg units to metres
  const halfW = (MARK_W * u) / 2

  return (
    <group ref={root} position={[seat.x, seat.y ?? 0.5, seat.z]} rotation={[0, seat.turn, 0]} visible={false}>
      {/* legs dangle over the front of the seat */}
      {[-0.12, 0.12].map((x) => (
        <group key={x} position={[x, 0, -0.2]}>
          <mesh position={[0, -0.12, 0]} geometry={roundedBox([0.1, 0.26, 0.1], 0.05)} material={mats.limb} castShadow />
          <mesh position={[0, -0.27, -0.04]} geometry={roundedBox([0.13, 0.08, 0.18], 0.04)} material={mats.shoe} castShadow />
        </group>
      ))}

      {/* thought bubble centred over the top of the head */}
      {selected && (
        <Html position={[0, HEIGHT + 0.8, 0]} center zIndexRange={[40, 30]} style={{ pointerEvents: 'none' }}>
          <ThoughtBubble icons={seat.thinks} still={still} crowded={crowded} />
        </Html>
      )}

      <group ref={body}>
        {/* the logomark body, sitting up, turned so its face looks forward (-z) */}
        {geo?.center && (
          <group position={[0, HEIGHT / 2 + 0.02, -0.08]} rotation={[LEAN, Math.PI, 0]}>
            {/* svg is y-down: flip it, centre it, and centre its depth */}
            <group scale={[u, -u, u]}>
              <group position={[-geo.center.x, -geo.center.y, -BODY_DEPTH / 2]}>
                {geo.body.map((g, i) => (
                  <mesh key={`b${i}`} geometry={g} material={mats.body} castShadow receiveShadow />
                ))}
                {/* just the eyes (no circuit lines), sitting proud of the rounded front */}
                {(geo.eyes ?? []).map((g, i) => (
                  <mesh key={`g${i}`} geometry={g} material={mats.face} position={[0, 0, BODY_DEPTH + 2.4 * BEVEL]} />
                ))}
              </group>
            </group>
          </group>
        )}

        {/* stubby arms from the sides, pivoting at the shoulder */}
        {[
          [-1, armL],
          [1, armR],
        ].map(([side, ref]) => (
          <group key={side} position={[side * (halfW - 0.04), HEIGHT * 0.5, -0.08 + 0.08 * LEAN]} scale={[side, 1, 1]}>
            <group ref={ref}>
              <mesh
                position={[0.1, 0, 0]}
                rotation={[0, 0, Math.PI / 2]}
                geometry={roundedBox([0.09, 0.2, 0.09], 0.045)}
                material={mats.limb}
                castShadow
              />
            </group>
          </group>
        ))}
      </group>
    </group>
  )
}
