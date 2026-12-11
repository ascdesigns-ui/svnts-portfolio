import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { ROOM_W, ROOM_D, CORRIDOR } from '../data/rooms'
import { SCENE } from './palette'

// A flat, blueprint-style floor plan drawn on the ground around the 3D
// building: more empty rooms, corridors, doors with swing arcs, a faint grid
// and dimension lines. Lines only, no walls or height. It continues the same
// room grid as the 3D floor, so the building reads as the one finished part
// of a larger plan. Lines under the building are hidden by its base.

const Y = -0.69 // ground level, just under the 3D building's base
const COLS = 11 // room columns across (the middle 3 are the 3D rooms)
const HALF_W = (COLS * ROOM_W) / 2 // 38.5
const WALL = 0.3 // drawn wall thickness (two parallel lines)
const DOOR = 1.2

// Rows of rooms, from the main corridor outward, mirrored on both sides.
// Each row has a near and far edge (distance from the centre line) and the
// side its doors open onto.
const C1 = CORRIDOR / 2 // main corridor edge: 1.5
const ROWS = [
  { near: C1, far: C1 + ROOM_D, door: 'near' }, // rooms on the main corridor
  { near: C1 + ROOM_D, far: C1 + 2 * ROOM_D, door: 'far' }, // back-to-back row
  // second corridor between far + CORRIDOR
  { near: C1 + 2 * ROOM_D + CORRIDOR, far: C1 + 3 * ROOM_D + CORRIDOR, door: 'near' },
]
const EDGE_Z = ROWS[2].far // outer edge of the plan: 19.5

// Is this room one of the six real 3D rooms? Those are skipped.
const isBuiltRoom = (col, row) => row === 0 && Math.abs(col) <= 1

function buildLines() {
  const walls = [] // main linework
  const built = [] // the six 3D rooms, only drawn when the building is hidden (About)
  const grid = [] // faint background grid
  const seg = (arr, x1, z1, x2, z2) => arr.push(x1, Y, z1, x2, Y, z2)

  // a rectangle drawn as two parallel outlines, i.e. a wall with thickness
  const rect = (x1, z1, x2, z2) => {
    seg(walls, x1, z1, x2, z1)
    seg(walls, x2, z1, x2, z2)
    seg(walls, x2, z2, x1, z2)
    seg(walls, x1, z2, x1, z1)
  }

  // ---- rooms ----
  for (let col = -(COLS - 1) / 2; col <= (COLS - 1) / 2; col++) {
    const cx = col * ROOM_W
    ROWS.forEach((row, r) => {
      const out = isBuiltRoom(col, r) ? built : walls
      for (const side of [-1, 1]) {
        const zNear = side * row.near
        const zFar = side * row.far
        const x1 = cx - ROOM_W / 2 + WALL / 2
        const x2 = cx + ROOM_W / 2 - WALL / 2
        const zA = Math.min(zNear, zFar) + WALL / 2
        const zB = Math.max(zNear, zFar) - WALL / 2

        // door position along the wall varies a little from room to room
        const doorZ = row.door === 'near' ? zNear : zFar
        const wallZ = doorZ === zA - WALL / 2 ? zA : zB
        const shift = ((col * 3 + r * 5 + (side > 0 ? 1 : 0)) % 3) - 1 // -1, 0 or 1
        const dx1 = cx + shift * 1.6 - DOOR / 2
        const dx2 = dx1 + DOOR

        // walls: room outline with a gap for the door
        const into = Math.sign((zA + zB) / 2 - wallZ) // direction into the room
        seg(out, x1, zA, x1, zB)
        seg(out, x2, zA, x2, zB)
        const otherZ = wallZ === zA ? zB : zA
        seg(out, x1, otherZ, x2, otherZ)
        seg(out, x1, wallZ, dx1, wallZ)
        seg(out, dx2, wallZ, x2, wallZ)

        // door leaf, standing open, and its swing arc
        seg(out, dx1, wallZ, dx1, wallZ + into * DOOR)
        const steps = 10
        for (let i = 0; i < steps; i++) {
          const a1 = (i / steps) * (Math.PI / 2)
          const a2 = ((i + 1) / steps) * (Math.PI / 2)
          seg(
            out,
            dx1 + Math.sin(a1) * DOOR,
            wallZ + into * Math.cos(a1) * DOOR,
            dx1 + Math.sin(a2) * DOOR,
            wallZ + into * Math.cos(a2) * DOOR
          )
        }
      }
    })
  }

  // ---- outer wall of the whole floor ----
  const ox = HALF_W + 0.4
  const oz = EDGE_Z + 0.4
  rect(-ox, -oz, ox, oz)
  rect(-ox + WALL, -oz + WALL, ox - WALL, oz - WALL)

  // ---- dimension lines along the top and left edges, with tick marks ----
  const dz = -oz - 1.6
  seg(walls, -HALF_W, dz, HALF_W, dz)
  for (let i = 0; i <= COLS; i++) {
    const x = -HALF_W + i * ROOM_W
    seg(walls, x - 0.25, dz + 0.25, x + 0.25, dz - 0.25) // architectural tick
    seg(walls, x, dz - 0.4, x, dz + 0.9) // extension line toward the plan
  }
  const dx = -ox - 1.6
  const zStops = [-EDGE_Z, ...ROWS.flatMap((r) => [-r.far, -r.near]).reverse(), ...ROWS.flatMap((r) => [r.near, r.far]), EDGE_Z]
  const uniqueZ = [...new Set(zStops.map((z) => +z.toFixed(2)))].sort((a, b) => a - b)
  seg(walls, dx, uniqueZ[0], dx, uniqueZ[uniqueZ.length - 1])
  uniqueZ.forEach((z) => {
    seg(walls, dx - 0.25, z + 0.25, dx + 0.25, z - 0.25)
    seg(walls, dx - 0.4, z, dx + 0.9, z)
  })

  // ---- faint grid, every 1 unit, a bit beyond the plan ----
  const GX = Math.ceil(HALF_W + 6)
  const GZ = Math.ceil(EDGE_Z + 6)
  for (let x = -GX; x <= GX; x++) seg(grid, x, -GZ, x, GZ)
  for (let z = -GZ; z <= GZ; z++) seg(grid, -GX, z, GX, z)

  // footprint of the 3D building's base
  const bw = (ROOM_W * 3 + 2) / 2
  const bd = (ROOM_D * 2 + CORRIDOR + 2) / 2
  seg(built, -bw, -bd, bw, -bd)
  seg(built, bw, -bd, bw, bd)
  seg(built, bw, bd, -bw, bd)
  seg(built, -bw, bd, -bw, -bd)

  return { walls, grid, built }
}

function lines(positions, color, opacity) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  const m = new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false })
  return new THREE.LineSegments(g, m)
}

// `plan` (0..1) fades in the six built rooms as linework, for the About
// view where the 3D building folds away and only the drawing is left.
export function Blueprint({ about = false, still = false }) {
  const { grid, walls, built } = useMemo(() => {
    const l = buildLines()
    return {
      grid: lines(l.grid, SCENE.blueprint, 0.04),
      walls: lines(l.walls, SCENE.blueprint, 0.22),
      built: lines(l.built, SCENE.blueprint, 0),
    }
  }, [])

  // About: a dark sheet laid just over the linework, so the page text reads
  // clearly. It sits in the 3D scene (not the page) so the logomark, which
  // floats above the plan, isn't dimmed with it.
  const dim = useMemo(() => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(400, 400),
      new THREE.MeshBasicMaterial({ color: SCENE.bg, transparent: true, opacity: 0, depthWrite: false, fog: false })
    )
    m.rotation.x = -Math.PI / 2
    m.position.y = Y + 0.02
    m.renderOrder = 1
    return m
  }, [])

  useFrame((_, dt) => {
    const k = about ? 1 : 0
    const m = built.material
    m.opacity = still ? k * 0.3 : THREE.MathUtils.damp(m.opacity, k * 0.3, 4, dt)
    built.visible = m.opacity > 0.002
    // the rest of the plan brightens a little once it's the only thing on screen
    const w = 0.22 + k * 0.06
    walls.material.opacity = still ? w : THREE.MathUtils.damp(walls.material.opacity, w, 4, dt)
    const d = k * 0.62
    dim.material.opacity = still ? d : THREE.MathUtils.damp(dim.material.opacity, d, 4, dt)
    dim.visible = dim.material.opacity > 0.002
  })

  return (
    <>
      <primitive object={grid} />
      <primitive object={walls} />
      <primitive object={built} />
      <primitive object={dim} />
    </>
  )
}
