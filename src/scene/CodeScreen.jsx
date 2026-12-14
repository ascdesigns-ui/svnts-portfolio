import { useContext, useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { SCENE } from './palette'
import { ScreenContext } from './ScreenContext'

// Code on a monitor: a slowly scrolling editor view laid just over the lit
// screen. It fades in and out with the screen, under the same teal halo.
// Monitors are only a few dozen pixels wide on the page, so each word is drawn
// as a thick bar (the way an editor's minimap does it); real text would blur.

const W = 512 // texture width in pixels, covering FULL_W metres of screen
const FULL_W = 0.74
const ROW = 36
const ROWS = 24 // lines of code before it repeats
const SCROLL = 0.55 // lines per second

const TOKENS = ['#7FF5E4', '#FFFFFF', SCENE.accentAlt, '#FF8A8C', '#8FC7FF']
const INDENTS = [0, 1, 1, 2, 2, 3, 2, 1, 1, 2, 1, 0] // blocks opening and closing

// small seeded random, so a monitor shows the same code on every visit
function random(seed) {
  let s = (seed + 1) * 9973
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}

function drawCode(seed) {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = ROW * ROWS
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#0C544F'
  ctx.fillRect(0, 0, W, canvas.height)
  const rnd = random(seed)
  for (let i = 0; i < ROWS; i++) {
    const y = i * ROW + ROW * 0.24
    const h = ROW * 0.52
    ctx.fillStyle = '#3FA59B' // line number
    ctx.fillRect(14, y, 16, h)
    if (i % 12 === 11) continue // blank line between blocks
    let x = 52 + INDENTS[(i + seed * 5) % INDENTS.length] * 34
    const words = 2 + Math.floor(rnd() * 3)
    for (let n = 0; n < words; n++) {
      const w = 32 + rnd() * 74
      if (x + w > W - 30) break
      ctx.fillStyle = TOKENS[Math.floor(rnd() * TOKENS.length)]
      ctx.beginPath()
      ctx.roundRect(x, y, w, h, 5)
      ctx.fill()
      x += w + 14
    }
  }
  return canvas
}

export function CodeScreen({ p, w, h, seed, still }) {
  const { level } = useContext(ScreenContext)
  const material = useMemo(() => {
    const map = new THREE.CanvasTexture(drawCode(seed))
    map.colorSpace = THREE.SRGBColorSpace
    map.wrapS = map.wrapT = THREE.RepeatWrapping
    map.anisotropy = 8
    // show only as much of the texture as fits, so wide and narrow monitors
    // have the same size code
    map.repeat.set(w / FULL_W, ((h / FULL_W) * W) / (ROW * ROWS))
    map.offset.y = 1 - map.repeat.y // start at the first line
    return new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })
  }, [w, h, seed])
  useEffect(
    () => () => {
      material.map.dispose()
      material.dispose()
    },
    [material]
  )

  useFrame((_, dt) => {
    material.opacity = level.current
    material.visible = level.current > 0.01
    if (!still && material.visible) material.map.offset.y -= (Math.min(dt, 0.1) * SCROLL) / ROWS
  })

  return (
    <mesh position={p} material={material} renderOrder={1}>
      <planeGeometry args={[w, h]} />
    </mesh>
  )
}
