import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js'

// The SVNTS logomark as a 3D object, for the About page (drawn in its own
// canvas above the page text, see LogoOverlay). It's pinned to the middle of
// the screen: every frame it's placed a fixed distance in front of the camera.
// It turns gently as the page scrolls.

const SRC = `${import.meta.env.BASE_URL}brand/logomark.svg` // red body + white details; nothing else in the file
const DIST = 20 // distance in front of the camera
const BODY_DEPTH = 22 // in svg units (the mark is about 219 x 168)
const GLYPH_DEPTH = 4

// Also used for the mascot in the rooms (see Character.jsx), which is much deeper.
// Parsed once per shape and shared, however many mascots use it.
const cache = new Map()

function loadMark(bodyDepth, glyphDepth, bevel) {
  return fetch(SRC)
    .then((r) => r.text())
    .then((text) => {
      const { paths } = new SVGLoader().parse(text)
      const body = []
      const glyphs = []
      const eyes = [] // the two tall white rectangles (same geometry as in glyphs)
      const bounds = new THREE.Box2()
      for (const p of paths) {
        const fill = p.userData?.style?.fill
        if (!fill || fill === 'none') continue
        const shapes = SVGLoader.createShapes(p)
        const isBody = fill.toLowerCase() === '#ee5355'
        if (isBody) shapes.forEach((s) => s.getPoints().forEach((pt) => bounds.expandByPoint(pt)))
        const g = new THREE.ExtrudeGeometry(shapes, {
          depth: isBody ? bodyDepth : glyphDepth,
          curveSegments: 10,
          bevelEnabled: true,
          bevelThickness: (isBody ? 2.4 : 0.6) * bevel,
          bevelSize: (isBody ? 1.6 : 0.35) * bevel,
          bevelSegments: 3,
        })
        ;(isBody ? body : glyphs).push(g)
        if (!isBody) {
          // an eye is a plain upright rectangle: one shape, four corners, taller than wide
          const pts = shapes.length === 1 && !shapes[0].holes.length ? shapes[0].getPoints() : []
          const box = new THREE.Box2().setFromPoints(pts)
          const w = box.max.x - box.min.x
          const h = box.max.y - box.min.y
          if (pts.length >= 4 && pts.length <= 5 && h > w * 1.5) eyes.push(g)
        }
      }
      const center = bounds.getCenter(new THREE.Vector2())
      const height = bounds.max.y - bounds.min.y
      return { body, glyphs, eyes, center, height }
    })
}

export function useMarkGeometry({ bodyDepth = BODY_DEPTH, glyphDepth = GLYPH_DEPTH, bevel = 1 } = {}) {
  const [geo, setGeo] = useState(null)
  useEffect(() => {
    let alive = true
    const key = `${bodyDepth}/${glyphDepth}/${bevel}`
    if (!cache.has(key)) cache.set(key, loadMark(bodyDepth, glyphDepth, bevel))
    cache
      .get(key)
      .then((g) => alive && setGeo(g))
      .catch(() => cache.delete(key)) // let the next one try again
    return () => {
      alive = false
    }
  }, [bodyDepth, glyphDepth, bevel])
  return geo
}

const flat = (color) => new THREE.MeshBasicMaterial({ color, transparent: true, toneMapped: false })

const NAV_H = 72 // matches --nav-h in styles.css

export function LogoMark({ show, still }) {
  const geo = useMarkGeometry()
  const markH = geo?.height || 168
  const { camera, size } = useThree()
  const anchor = useRef()
  const spin = useRef()
  const k = useRef(0)
  const dir = useMemo(() => new THREE.Vector3(), [])
  const mats = useMemo(
    () => ({
      // Flat, unlit brand colors (no shading). The extruded sides get a
      // darker shade of the same color so the mark still reads as 3D.
      body: flat('#EE5355'),
      bodySide: flat('#A8383B'),
      glyph: flat('#FFFFFF'),
      glyphSide: flat('#C9CDD6'),
    }),
    []
  )

  useFrame((state, dt) => {
    const a = anchor.current
    if (!a) return

    // appear once the building has folded away, shrink out when leaving
    const goal = show ? 1 : 0
    k.current = still ? goal : THREE.MathUtils.damp(k.current, goal, show ? 3 : 8, dt)
    a.visible = k.current > 0.01
    if (!a.visible) return

    // size in pixels → world units at this distance
    const wide = size.width >= 1024
    let px = wide ? Math.min(300, size.height * 0.34) : Math.min(170, size.width * 0.42)
    let drop = 0 // pixels below the screen centre
    let strength = 1
    if (!wide) {
      // On narrow screens the mark opens in the free space above the title,
      // then drifts to the centre and steps back as the text scrolls over it.
      const text = document.querySelector('.about__col--left')
      const top = text ? text.getBoundingClientRect().top + window.scrollY : 0
      const room = top - NAV_H
      const roomy = room > 130
      const gone = roomy ? Math.min(1, window.scrollY / (size.height * 0.4)) : 1
      if (roomy) px = THREE.MathUtils.lerp(Math.min(px, room * 0.7), px, gone)
      drop = (NAV_H + room / 2 - size.height / 2) * (1 - gone)
      strength = THREE.MathUtils.lerp(1, 0.22, Math.min(1, gone * 3))
    } else {
      // The big centred lines pass right over the mark: step back while they do.
      const lines = document.querySelector('.why')?.getBoundingClientRect()
      if (lines) {
        const middle = size.height / 2
        const gap = Math.max(lines.top - middle, middle - lines.bottom, 0) - px / 2
        strength = THREE.MathUtils.lerp(0.14, 1, THREE.MathUtils.clamp(gap / 120, 0, 1))
      }
    }
    const unitsPerPx = (2 * DIST * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / size.height
    const s = (px * unitsPerPx) / markH
    a.scale.setScalar(s * (0.85 + 0.15 * k.current))

    // pin to the screen centre
    camera.getWorldDirection(dir)
    a.position.copy(camera.position).addScaledVector(dir, DIST)
    a.quaternion.copy(camera.quaternion)
    a.translateY(-drop * unitsPerPx)

    const fade = strength * Math.min(1, k.current * 1.2)
    for (const m of Object.values(mats)) {
      m.opacity = fade
      m.depthWrite = fade > 0.99
    }

    if (spin.current) {
      if (still) spin.current.rotation.set(0, 0, 0)
      else {
        const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
        const progress = window.scrollY / max
        const t = state.clock.elapsedTime
        // turns from about -30° to +30° over the page, so its face stays toward you
        const targetY = (progress - 0.5) * 1.05 + Math.sin(t * 0.6) * 0.12
        const targetX = -0.12 + Math.sin(t * 0.45) * 0.06
        spin.current.rotation.y = THREE.MathUtils.damp(spin.current.rotation.y, targetY, 4, dt)
        spin.current.rotation.x = THREE.MathUtils.damp(spin.current.rotation.x, targetX, 4, dt)
      }
    }
  })

  if (!geo?.center) return null // still loading the svg
  return (
    <group ref={anchor} visible={false}>
      <group ref={spin}>
        {/* svg is y-down; flip, centre, and push half the depth back so it turns about its middle */}
        <group scale={[1, -1, 1]} position={[0, 0, -BODY_DEPTH / 2]}>
          <group position={[-geo.center.x, -geo.center.y, 0]}>
            {geo.body.map((g, i) => (
              <mesh key={`b${i}`} geometry={g} material={[mats.body, mats.bodySide]} />
            ))}
            {geo.glyphs.map((g, i) => (
              <mesh key={`g${i}`} geometry={g} material={[mats.glyph, mats.glyphSide]} position={[0, 0, BODY_DEPTH + 1]} />
            ))}
          </group>
        </group>
      </group>
    </group>
  )
}
