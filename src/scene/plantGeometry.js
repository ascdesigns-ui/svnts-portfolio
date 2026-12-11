import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Procedural house plants, modelled on the reference photo:
//   palm      - kentia palm: arching fronds of thin drooping leaflets
//   monstera  - broad split leaves on long stems, low and wide
//   paradise  - bird of paradise: tall upright paddle leaves
//   ficus     - variegated rubber plant: a trunk with oval leaves
//   grass     - ornamental grass: a fountain of thin arching blades
//
// Every plant's leaves are merged into one mesh and its stems into another,
// so a full plant costs two draw calls. Results are cached by kind + seed.

export const PLANT_KINDS = ['palm', 'monstera', 'paradise', 'ficus', 'grass']

// Small seeded random generator, so a room always gets the same plants.
export function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const LEAF_GREENS = {
  palm: ['#2C5A34', '#3D7444'],
  monstera: ['#24543A', '#356E48'],
  paradise: ['#2F6142', '#4B8458'],
  ficus: ['#2E6438', '#4C8A4C'],
  grass: ['#6F8C58', '#A3B884'],
}
const VARIEGATION = new THREE.Color('#B9C870')
const MIDRIB = new THREE.Color('#8FB07A')

const UP = new THREE.Vector3(0, 1, 0)
const tmpColor = new THREE.Color()

/**
 * One leaf as a curved strip, built along +Y with its face toward +Z.
 *   length, width  size in world units
 *   profile(t)     width factor along the leaf, t = 0 (base) .. 1 (tip)
 *   bend           how far the tip curls forward (droops once tilted)
 *   cup            how much the sides curl up around the midrib
 *   cuts           monstera-style slits from the edges toward the midrib
 */
function leafGeometry({ length, width, profile, bend = 0.3, cup = 0.15, rows = 8, cols = 4, cuts = false, colorAt }) {
  const positions = []
  const colors = []
  const indices = []
  for (let i = 0; i <= rows; i++) {
    const t = i / rows
    const w = (width / 2) * profile(t)
    for (let j = 0; j <= cols; j++) {
      const u = (j / cols) * 2 - 1 // -1 (left edge) .. 1 (right edge)
      const x = u * w
      const y = t * length
      const z = bend * t * t * length + cup * u * u * w
      positions.push(x, y, z)
      colorAt(t, u, tmpColor)
      colors.push(tmpColor.r, tmpColor.g, tmpColor.b)
    }
  }
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      // leave thin gaps from the edges inward for split leaves
      if (cuts && i % 3 === 1 && i > 2 && i < rows - 1 && Math.abs((j + 0.5) / cols * 2 - 1) > 0.3) continue
      const a = i * (cols + 1) + j
      const b = a + cols + 1
      indices.push(a, b, a + 1, a + 1, b, b + 1)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

// Places a leaf: tilt `pitch` away from vertical toward its facing, turn by
// `yaw` around the plant, and move its base to `at`.
function place(geo, { pitch = 0, yaw = 0, roll = 0, at = [0, 0, 0], dir }) {
  const m = new THREE.Matrix4()
  if (dir) {
    const q = new THREE.Quaternion().setFromUnitVectors(UP, dir)
    const r = new THREE.Quaternion().setFromAxisAngle(UP, roll)
    m.makeRotationFromQuaternion(q.multiply(r))
  } else {
    m.makeRotationFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ'))
  }
  m.setPosition(at[0], at[1], at[2])
  geo.applyMatrix4(m)
  return geo
}

function stem(from, to, radius) {
  const a = new THREE.Vector3(...from)
  const b = new THREE.Vector3(...to)
  const len = a.distanceTo(b)
  const g = new THREE.CylinderGeometry(radius * 0.7, radius, len, 8, 1, true)
  g.translate(0, len / 2, 0)
  g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, b.clone().sub(a).normalize())))
  g.translate(a.x, a.y, a.z)
  g.deleteAttribute('uv')
  return g
}

function tube(points, radius) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)))
  const g = new THREE.TubeGeometry(curve, 12, radius, 5, false)
  g.deleteAttribute('uv')
  return g
}

function greenFn(kind, rand, variegated = false) {
  const [dark, light] = LEAF_GREENS[kind].map((c) => new THREE.Color(c))
  const base = dark.clone().lerp(light, rand())
  return (t, u, out) => {
    out.copy(base).lerp(light, t * 0.35)
    if (Math.abs(u) < 0.12) out.lerp(MIDRIB, 0.35)
    if (variegated && Math.abs(u) > 0.6) out.lerp(VARIEGATION, 0.55)
  }
}

// ---------- plant builders: each returns { leaves: [], stems: [] } ----------

function palm(rand) {
  const leaves = []
  const stems = []
  const canes = 3
  for (let c = 0; c < canes; c++) {
    const top = [(rand() - 0.5) * 0.12, 0.45 + rand() * 0.25, (rand() - 0.5) * 0.12]
    stems.push(stem([top[0] * 0.3, 0, top[2] * 0.3], top, 0.018))
    const fronds = 3 + Math.floor(rand() * 2)
    for (let f = 0; f < fronds; f++) {
      const yaw = rand() * Math.PI * 2
      const L = 0.55 + rand() * 0.3
      const rise = 0.35 + rand() * 0.25
      // the frond's spine arches up and out, then droops
      const spine = []
      for (let k = 0; k <= 6; k++) {
        const s = k / 6
        spine.push([0, (rise * s - (rise + 0.25) * s * s) * L * 1.6, s * L])
      }
      const rot = new THREE.Matrix4().makeRotationY(yaw).setPosition(...top)
      const rachis = tube(spine, 0.006)
      rachis.applyMatrix4(rot)
      stems.push(rachis)
      const color = greenFn('palm', rand)
      const curve = new THREE.CatmullRomCurve3(spine.map((p) => new THREE.Vector3(...p)))
      const pairs = 11
      for (let p = 1; p <= pairs; p++) {
        const s = 0.12 + (p / pairs) * 0.85
        const base = curve.getPoint(s)
        for (const side of [-1, 1]) {
          const len = 0.26 * (1 - s * 0.55) + rand() * 0.04
          const dir = new THREE.Vector3(side, -0.9 - s * 0.6, 0.35).normalize()
          const g = leafGeometry({
            length: len,
            width: 0.03,
            profile: (t) => Math.sin(Math.PI * Math.min(t * 1.15, 1)) ** 0.7,
            bend: 0.15,
            cup: 0.3,
            rows: 4,
            cols: 2,
            colorAt: color,
          })
          place(g, { dir, roll: side * 0.4, at: [base.x, base.y, base.z] })
          g.applyMatrix4(rot)
          leaves.push(g)
        }
      }
    }
  }
  return { leaves, stems }
}

function monstera(rand) {
  const leaves = []
  const stems = []
  const n = 6 + Math.floor(rand() * 3)
  for (let i = 0; i < n; i++) {
    const yaw = (i / n) * Math.PI * 2 + rand() * 0.5
    const reach = 0.12 + rand() * 0.18
    const h = 0.35 + rand() * 0.35
    const tip = [Math.sin(yaw) * reach, h, Math.cos(yaw) * reach]
    stems.push(stem([0, 0, 0], tip, 0.012))
    const size = 0.3 + rand() * 0.12
    const g = leafGeometry({
      length: size,
      width: size * 0.95,
      profile: (t) => Math.sin(Math.PI * Math.min(0.15 + t * 0.9, 1)) ** 0.55 * (1 + 0.25 * (1 - t)),
      bend: 0.25,
      cup: 0.08,
      rows: 15,
      cols: 8,
      cuts: true,
      colorAt: greenFn('monstera', rand),
    })
    place(g, { pitch: 1.05 + rand() * 0.35, yaw, at: tip })
    leaves.push(g)
  }
  return { leaves, stems }
}

function paradise(rand) {
  const leaves = []
  const stems = []
  const n = 6 + Math.floor(rand() * 3)
  for (let i = 0; i < n; i++) {
    const yaw = (i / n) * Math.PI * 2 + rand() * 0.6
    const lean = 0.08 + rand() * 0.22
    const h = 0.45 + rand() * 0.5
    const tip = [Math.sin(yaw) * lean * h, h, Math.cos(yaw) * lean * h]
    stems.push(stem([0, 0, 0], tip, 0.012))
    const g = leafGeometry({
      length: 0.5 + rand() * 0.15,
      width: 0.2 + rand() * 0.05,
      profile: (t) => Math.sin(Math.PI * t) ** 0.5,
      bend: 0.12,
      cup: 0.22,
      rows: 10,
      cols: 4,
      colorAt: greenFn('paradise', rand),
    })
    place(g, { pitch: lean + 0.15 + rand() * 0.25, yaw, roll: (rand() - 0.5) * 0.8, at: tip })
    leaves.push(g)
  }
  return { leaves, stems }
}

function ficus(rand) {
  const leaves = []
  const stems = []
  const height = 1.1 + rand() * 0.35
  stems.push(stem([0, 0, 0], [0.03, height, -0.02], 0.022))
  const color = greenFn('ficus', rand, true)
  const n = 34
  for (let i = 0; i < n; i++) {
    const t = i / n
    const y = 0.3 + t * (height - 0.3)
    const yaw = i * 2.4 + rand() * 0.4 // golden-angle spiral
    const out = 0.04 + (1 - t) * 0.08
    const g = leafGeometry({
      length: 0.16 + rand() * 0.06,
      width: 0.09 + rand() * 0.02,
      profile: (t2) => Math.sin(Math.PI * t2) ** 0.8,
      bend: 0.25,
      cup: 0.12,
      rows: 6,
      cols: 4,
      colorAt: color,
    })
    place(g, { pitch: 0.7 + rand() * 0.6, yaw, at: [Math.sin(yaw) * out, y, Math.cos(yaw) * out] })
    leaves.push(g)
  }
  return { leaves, stems }
}

function grass(rand) {
  const leaves = []
  const n = 70
  for (let i = 0; i < n; i++) {
    const yaw = rand() * Math.PI * 2
    const r = rand() * 0.08
    const g = leafGeometry({
      length: 0.38 + rand() * 0.3,
      width: 0.018,
      profile: (t) => (1 - t) ** 0.6,
      bend: 0.5 + rand() * 0.4,
      cup: 0,
      rows: 6,
      cols: 1,
      colorAt: greenFn('grass', rand),
    })
    place(g, { pitch: 0.15 + rand() * 0.6, yaw, at: [Math.sin(yaw) * r, 0, Math.cos(yaw) * r] })
    leaves.push(g)
  }
  return { leaves, stems: [] }
}

const BUILDERS = { palm, monstera, paradise, ficus, grass }
const cache = new Map()

/** Merged leaf and stem geometry for one plant, cached by kind + seed. */
export function plantGeometry(kind, seed) {
  const key = `${kind}:${seed}`
  if (!cache.has(key)) {
    const { leaves, stems } = BUILDERS[kind](rng(seed))
    cache.set(key, {
      leaves: mergeGeometries(leaves),
      stems: stems.length ? mergeGeometries(stems) : null,
    })
  }
  return cache.get(key)
}
