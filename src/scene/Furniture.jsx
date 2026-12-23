import { useContext, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { SCENE } from './palette'
import { roundedBox } from './geometry'
import { surface } from './materials'
import { RoomPlants } from './RoomPlants'
import { ScreenContext } from './ScreenContext'
import { CodeScreen } from './CodeScreen'
import { SlideScreen } from './SlideScreen'

// Furniture is built from simple boxes so the whole floor stays light to load.
// Local room coordinates: x in [-3.2, 3.2], z in [-2.2, 2.2].
// The door is always at +z (the corridor side), so keep x≈0, z>1 clear.

function B({ p, s, c, r = 0, rough = 0.7, shadow = true, radius = 0.035 }) {
  return (
    <mesh
      position={p}
      rotation={[0, r, 0]}
      geometry={roundedBox(s, radius)}
      material={surface(c, rough)}
      castShadow={shadow}
      receiveShadow
    />
  )
}

function Desk({ x, z, r = 0, w = 1.6, d = 0.75 }) {
  return (
    <group position={[x, 0, z]} rotation={[0, r, 0]}>
      <B p={[0, 0.74, 0]} s={[w, 0.06, d]} c={SCENE.deskTop} rough={0.6} />
      <B p={[-w / 2 + 0.06, 0.36, 0]} s={[0.06, 0.72, d - 0.1]} c={SCENE.frame} />
      <B p={[w / 2 - 0.06, 0.36, 0]} s={[0.06, 0.72, d - 0.1]} c={SCENE.frame} />
    </group>
  )
}

function Chair({ x, z, r = 0 }) {
  return (
    <group position={[x, 0, z]} rotation={[0, r, 0]}>
      <B p={[0, 0.46, 0]} s={[0.5, 0.08, 0.5]} c={SCENE.chair} />
      <B p={[0, 0.78, 0.215]} s={[0.5, 0.56, 0.07]} c={SCENE.chair} />
      <B p={[0, 0.22, 0]} s={[0.07, 0.44, 0.07]} c={SCENE.frame} />
    </group>
  )
}

// A lit screen also gets a soft teal halo just in front of it (seen only
// from the front) and, on a desk, a spill of teal light on the desk top.
function Screen({ p, s, radius = 0.035, spill }) {
  const { screen, glow } = useContext(ScreenContext)
  const [w, h] = s
  return (
    <>
      <mesh position={p} geometry={roundedBox(s, radius)} material={screen} />
      <mesh position={[p[0], p[1], p[2] + 0.01]} material={glow} renderOrder={2}>
        <planeGeometry args={[w * 3, h * 3.6]} />
      </mesh>
      {spill && (
        <mesh position={[p[0], spill.y, p[2] + spill.d / 2]} rotation={[-Math.PI / 2, 0, 0]} material={glow} renderOrder={2}>
          <planeGeometry args={[w * 2.4, spill.d]} />
        </mesh>
      )}
      {/* wider, fainter wash on the floor in front */}
      {spill?.floor !== undefined && (
        <mesh position={[p[0], spill.floor, p[2] + 0.9]} rotation={[-Math.PI / 2, 0, 0]} material={glow} renderOrder={2}>
          <planeGeometry args={[w * 4, 2.4]} />
        </mesh>
      )}
    </>
  )
}

// `code` puts scrolling code on the screen; each number is a different file.
function Monitor({ x, y = 0.77, z, r = 0, w = 0.7, code, still }) {
  return (
    <group position={[x, y, z]} rotation={[0, r, 0]}>
      <B p={[0, 0.06, 0]} s={[0.08, 0.12, 0.08]} c={SCENE.frame} shadow={false} />
      <B p={[0, 0.36, 0]} s={[w, 0.42, 0.05]} c={SCENE.device} shadow={false} />
      <Screen p={[0, 0.36, 0.028]} s={[w - 0.06, 0.36, 0.005]} spill={{ y: 0.006, d: 0.75, floor: -0.7 }} />
      {code !== undefined && <CodeScreen p={[0, 0.36, 0.034]} w={w - 0.08} h={0.34} seed={code} still={still} />}
    </group>
  )
}

// Board on the back wall (whiteboard / kanban / moodboard).
function WallBoard({ x = 0, w = 2.4, notes = [] }) {
  return (
    <group position={[x, 0, -2.16]}>
      <B p={[0, 1.15, 0]} s={[w, 0.9, 0.04]} c={SCENE.paper} rough={0.5} shadow={false} />
      {notes.map(([nx, ny, color], i) => (
        <B key={i} p={[nx, ny, 0.03]} s={[0.22, 0.18, 0.01]} c={color} shadow={false} />
      ))}
    </group>
  )
}

function Bookshelf({ x, z, r = 0 }) {
  const rows = [0.35, 0.75, 1.15]
  return (
    <group position={[x, 0, z]} rotation={[0, r, 0]}>
      <B p={[0, 0.75, 0]} s={[1.4, 1.5, 0.4]} c={SCENE.frame} />
      {rows.map((y, i) => (
        <B key={i} p={[0, y, 0.05]} s={[1.25, 0.26, 0.3]} c={i % 2 ? SCENE.pot : SCENE.sofa} shadow={false} />
      ))}
    </group>
  )
}

// Server rack with blinking status lights.
function Rack({ x, z, glow, seed = 0, still }) {
  const leds = useRef([])
  useFrame(({ clock }) => {
    if (still) return
    const t = clock.elapsedTime
    leds.current.forEach((m, i) => {
      if (!m) return
      const on = Math.sin(t * (2 + ((i + seed) % 3)) + i * 1.7 + seed) > -0.2
      m.material.emissiveIntensity = on ? 1.4 : 0.15
    })
  })
  return (
    <group position={[x, 0, z]}>
      <B p={[0, 0.85, 0]} s={[0.7, 1.7, 0.8]} c={SCENE.rack} rough={0.5} />
      {[0.4, 0.7, 1.0, 1.3, 1.55].map((y, i) => (
        <mesh
          key={i}
          position={[-0.12 + (i % 2) * 0.24, y, 0.41]}
          geometry={roundedBox([0.22, 0.04, 0.01], 0.005)}
          ref={(m) => (leds.current[i] = m)}
        >
          <meshStandardMaterial color={glow} emissive={glow} emissiveIntensity={1} />
        </mesh>
      ))}
    </group>
  )
}

function Senior({ still }) {
  return (
    <>
      <Desk x={-0.6} z={-1.6} w={2.6} />
      <Desk x={-2.3} z={-0.6} r={Math.PI / 2} w={1.4} />
      <Monitor x={-1.3} z={-1.75} code={0} still={still} />
      <Monitor x={-0.55} z={-1.8} w={0.8} code={1} still={still} />
      <Monitor x={0.2} z={-1.75} code={2} still={still} />
      <Chair x={-0.6} z={-0.75} />
      <Bookshelf x={2.4} z={-1.9} />
    </>
  )
}

function FullStackA({ still }) {
  return (
    <>
      {/* two desks side by side, centred along the back wall with a gap between */}
      <Desk x={-1.1} z={-1.5} />
      <Desk x={1.1} z={-1.5} />
      <Monitor x={-1.1} z={-1.65} code={3} still={still} />
      <Monitor x={1.1} z={-1.65} code={4} still={still} />
      <Chair x={-1.1} z={-0.7} />
      <Chair x={1.1} z={-0.7} />
      <WallBoard x={1.3} w={2.6} notes={[[-0.8, 1.3, SCENE.accentAlt], [-0.4, 1.0, SCENE.glass], [0.6, 1.25, SCENE.accent]]} />
    </>
  )
}

function Cloud({ glow, still }) {
  return (
    <>
      {[-2.6, -1.8, -1.0].map((x, i) => (
        <Rack key={`a${i}`} x={x} z={-1.7} glow={glow} seed={i} still={still} />
      ))}
      {[-2.6, -1.8].map((x, i) => (
        <Rack key={`b${i}`} x={x} z={0} glow={glow} seed={i + 4} still={still} />
      ))}
      <Desk x={1.8} z={-1.4} w={1.8} />
      <Monitor x={1.5} z={-1.55} code={5} still={still} />
      <Monitor x={2.2} z={-1.55} w={0.5} code={6} still={still} />
      <Chair x={1.8} z={-0.6} />
    </>
  )
}

function PM() {
  const chairs = [
    [-1.0, -0.95, Math.PI],
    [0, -0.95, Math.PI],
    [1.0, -0.95, Math.PI],
    [-1.0, 0.55, 0],
    [0, 0.55, 0],
    [1.0, 0.55, 0],
  ]
  return (
    <>
      <B p={[0, 0.74, -0.2]} s={[3.2, 0.07, 1.1]} c={SCENE.deskTop} rough={0.6} />
      <B p={[0, 0.36, -0.2]} s={[0.2, 0.72, 0.6]} c={SCENE.frame} />
      {chairs.map(([x, z, r], i) => (
        <Chair key={i} x={x} z={z} r={r} />
      ))}
      <WallBoard
        x={-0.6}
        w={3.0}
        notes={[
          [-1.1, 1.35, SCENE.accentAlt],
          [-1.1, 1.1, SCENE.accentAlt],
          [-1.1, 0.85, SCENE.glass],
          [-0.15, 1.35, SCENE.accent],
          [-0.15, 1.1, SCENE.accentAlt],
          [0.8, 1.35, SCENE.glass],
        ]}
      />
    </>
  )
}

// Room 05: a lounge where clients are met. Sofa and coffee table along a
// side wall, a TV across from it, and a big round rug with the
// SVNTS logo mark in the middle of the room.
function Services({ still }) {
  return (
    <>
      {/* sofa along the side wall, facing into the room */}
      <Sofa x={-2.55} z={-0.2} r={Math.PI / 2} w={2.4} />
      {/* coffee table: rounded top on two sled legs, with a book and a cup */}
      <group position={[-1.35, 0, -0.2]} rotation={[0, Math.PI / 2, 0]}>
        <B p={[0, 0.36, 0]} s={[1.3, 0.05, 0.62]} c={SCENE.deskTop} rough={0.5} radius={0.024} />
        <B p={[-0.5, 0.17, 0]} s={[0.05, 0.34, 0.5]} c={SCENE.frame} />
        <B p={[0.5, 0.17, 0]} s={[0.05, 0.34, 0.5]} c={SCENE.frame} />
        <B p={[-0.25, 0.4, 0.05]} s={[0.36, 0.03, 0.26]} c={SCENE.paper} rough={0.8} shadow={false} radius={0.01} />
        <mesh position={[0.32, 0.43, -0.05]} castShadow>
          <cylinderGeometry args={[0.045, 0.04, 0.1, 24]} />
          <meshStandardMaterial color={SCENE.paper} roughness={0.5} />
        </mesh>
      </group>
      {/* single sofa at the end of the table, turned a little toward the TV */}
      <Sofa x={-1.3} z={1.35} r={Math.PI - 0.35} w={1.05} />
      <TV x={2.95} z={-0.2} r={-Math.PI / 2} still={still} />
      <LogoMat x={0.55} z={0.2} radius={1.55} />
    </>
  )
}

function Sofa({ x, z, r = 0, w = 2.4 }) {
  const d = 0.85
  return (
    <group position={[x, 0, z]} rotation={[0, r, 0]}>
      <B p={[0, 0.2, 0]} s={[w, 0.24, d]} c={SCENE.sofa} radius={0.06} />
      {/* back and arms */}
      <B p={[0, 0.55, -d / 2 + 0.11]} s={[w, 0.5, 0.22]} c={SCENE.sofa} radius={0.08} />
      <B p={[-w / 2 + 0.11, 0.42, 0]} s={[0.22, 0.3, d]} c={SCENE.sofa} radius={0.08} />
      <B p={[w / 2 - 0.11, 0.42, 0]} s={[0.22, 0.3, d]} c={SCENE.sofa} radius={0.08} />
      {/* seat cushions: two on a full sofa, one on a single */}
      {w > 1.6
        ? [-1, 1].map((k) => (
            <B key={k} p={[k * (w / 4 - 0.06), 0.38, 0.06]} s={[w / 2 - 0.3, 0.12, d - 0.3]} c={SCENE.sofaCushion} radius={0.05} />
          ))
        : <B p={[0, 0.38, 0.06]} s={[w - 0.5, 0.12, d - 0.3]} c={SCENE.sofaCushion} radius={0.05} />}
      {/* small legs */}
      {[-1, 1].map((k) => (
        <B key={k} p={[k * (w / 2 - 0.15), 0.04, 0]} s={[0.06, 0.08, d - 0.2]} c={SCENE.frame} shadow={false} radius={0.02} />
      ))}
    </group>
  )
}

// Wall TV on a low media console, facing the sofa. Its screen switches on
// with the room's computer screens.
function TV({ x, z, r = 0, still }) {
  return (
    <group position={[x, 0, z]} rotation={[0, r, 0]}>
      {/* console */}
      <B p={[0, 0.22, 0]} s={[1.7, 0.36, 0.42]} c={SCENE.frame} radius={0.03} />
      <B p={[0, 0.41, 0]} s={[1.72, 0.03, 0.44]} c={SCENE.deskTop} rough={0.5} radius={0.012} />
      {[-1, 1].map((k) => (
        <B key={k} p={[k * 0.42, 0.22, 0.212]} s={[0.78, 0.3, 0.01]} c={SCENE.chair} shadow={false} radius={0.005} />
      ))}
      {/* screen on a thin stand */}
      <B p={[0, 0.5, -0.05]} s={[0.3, 0.03, 0.18]} c={SCENE.device} radius={0.01} />
      <B p={[0, 0.6, -0.08]} s={[0.05, 0.2, 0.03]} c={SCENE.device} shadow={false} radius={0.01} />
      <B p={[0, 1.0, -0.08]} s={[1.45, 0.82, 0.05]} c={SCENE.device} rough={0.3} radius={0.015} />
      <Screen p={[0, 1.0, -0.053]} s={[1.37, 0.74, 0.005]} radius={0.002} spill={{ y: 0.075, d: 2.6 }} />
      <SlideScreen p={[0, 1.0, -0.047]} w={1.34} h={0.724} still={still} />
    </group>
  )
}

// Round rug with the SVNTS mark (logomark3: the white bolt and yellow dot).
// The SVG is drawn onto a canvas once.
const MAT_SRC = `${import.meta.env.BASE_URL}brand/logomark3.svg`
// padded past the file's own 57 x 114 box so the thick stroke's ends aren't clipped
const MAT_VIEWBOX = '-12 -12 81 138'

function LogoMat({ x, z, radius }) {
  const ref = useRef()
  const invalidate = useThree((s) => s.invalidate)
  const texture = useMemo(() => {
    const S = 1024
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = S
    const ctx = canvas.getContext('2d')
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 8
    const paint = (img) => {
      ctx.fillStyle = SCENE.mat
      ctx.fillRect(0, 0, S, S)
      // woven edge ring just inside the rim
      ctx.strokeStyle = SCENE.matEdge
      ctx.lineWidth = 14
      ctx.beginPath()
      ctx.arc(S / 2, S / 2, S / 2 - 40, 0, Math.PI * 2)
      ctx.stroke()
      if (img) {
        // fit the mark inside a box in the middle of the rug
        const box = S * 0.5
        const k = Math.min(box / img.width, box / img.height)
        const w = img.width * k
        const h = img.height * k
        ctx.drawImage(img, (S - w) / 2, (S - h) / 2, w, h)
      }
      tex.needsUpdate = true
    }
    paint(null)
    fetch(MAT_SRC)
      .then((r) => r.text())
      .then((svg) => {
        // render big (the svg is tiny) so the texture stays sharp
        const mark = svg.replace(/width="\d+" height="\d+" viewBox="[^"]+"/, `width="810" height="1380" viewBox="${MAT_VIEWBOX}"`)
        const url = URL.createObjectURL(new Blob([mark], { type: 'image/svg+xml' }))
        const img = new Image()
        img.onload = () => {
          paint(img)
          URL.revokeObjectURL(url)
          invalidate()
        }
        img.src = url
      })
      .catch(() => {})
    return tex
  }, [invalidate])

  // Keep the mark upright from the camera whichever way the room faces:
  // undo the room's 180° turn if it has one.
  useLayoutEffect(() => {
    const parent = ref.current?.parent
    if (!parent) return
    parent.updateWorldMatrix(true, false)
    const e = new THREE.Euler().setFromQuaternion(parent.getWorldQuaternion(new THREE.Quaternion()), 'YXZ')
    ref.current.rotation.y = Math.abs(e.y) > Math.PI / 2 ? Math.PI : 0
  }, [])

  return (
    <group ref={ref} position={[x, 0.05, z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[radius, 96]} />
        <meshStandardMaterial map={texture} roughness={1} />
      </mesh>
    </group>
  )
}

function Designer() {
  return (
    <>
      {/* rug */}
      <mesh position={[0.9, 0.05, -0.6]} receiveShadow>
        <cylinderGeometry args={[1.3, 1.3, 0.02, 96]} />
        <meshStandardMaterial color={SCENE.sofa} roughness={1} />
      </mesh>
      <Desk x={-1.6} z={-1.6} w={2.4} />
      <Monitor x={-1.9} z={-1.75} w={0.9} />
      <B p={[-1.0, 0.78, -1.5]} s={[0.5, 0.02, 0.35]} c={SCENE.device} shadow={false} />
      <Chair x={-1.6} z={-0.8} />
      {/* easel */}
      <group position={[1.2, 0, -0.9]} rotation={[0, -0.5, 0]}>
        <B p={[0, 0.7, 0]} s={[0.06, 1.4, 0.06]} c={SCENE.frame} />
        <B p={[0, 1.05, 0.06]} s={[0.9, 0.7, 0.04]} c={SCENE.paper} rough={0.5} />
        <B p={[-0.15, 1.1, 0.09]} s={[0.3, 0.25, 0.005]} c={SCENE.accent} shadow={false} />
        <B p={[0.18, 0.95, 0.09]} s={[0.25, 0.2, 0.005]} c={SCENE.accentAlt} shadow={false} />
      </group>
      <WallBoard
        x={1.6}
        w={2.0}
        notes={[
          [-0.6, 1.3, SCENE.accent],
          [-0.25, 1.3, SCENE.accentAlt],
          [0.1, 1.3, SCENE.glass],
          [0.45, 1.3, SCENE.plant],
          [-0.4, 1.0, SCENE.sofa],
          [0.3, 1.0, SCENE.accent],
        ]}
      />
    </>
  )
}

// Free floor spots where a plant can stand, per room (local coordinates).
const PLANT_SPOTS = {
  senior: [[2.75, 0.5], [2.75, 1.6], [-2.75, 1.6]],
  fullstackA: [[2.85, -1.85], [2.8, 1.6], [-2.8, 1.6]],
  cloud: [[2.8, 0.9], [0.55, -1.85], [-2.8, 1.6]],
  pm: [[2.75, -1.8], [2.75, 1.5], [-2.75, 1.5]],
  services: [[2.75, -1.75], [-2.8, 1.65], [1.0, -1.85]],
  designer: [[2.8, 0.8], [-2.8, 1.5], [0.1, -1.85]],
}

export function Furniture({ kind, glow, still, seed = 0 }) {
  return (
    <>
      <RoomFurniture kind={kind} glow={glow} still={still} />
      <RoomPlants spots={PLANT_SPOTS[kind] ?? []} seed={seed + 1} />
    </>
  )
}

function RoomFurniture({ kind, glow, still }) {
  switch (kind) {
    case 'senior':
      return <Senior still={still} />
    case 'fullstackA':
      return <FullStackA still={still} />
    case 'cloud':
      return <Cloud glow={glow} still={still} />
    case 'pm':
      return <PM />
    case 'services':
      return <Services still={still} />
    case 'designer':
      return <Designer />
    default:
      return null
  }
}
