import { useContext, useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { SCENE } from './palette'
import { ScreenContext } from './ScreenContext'

// The slide presentation on the Services room's TV: a short pitch deck that
// moves to the next slide every few seconds. It fades in and out with the
// screen, under the same teal halo, and always opens on the first slide.
// The TV is small on the page, so slides are big shapes and few words.

const W = 768 // one slide, in pixels
const H = 415
const HOLD = 3.6 // seconds each slide stays up
const MOVE = 0.6 // seconds to push to the next one

const PAPER = '#E9F3F1'
const INK = '#141C28'
const TEAL = '#14A89A'
const BLUE = '#4F7BD9'
const { accent: RED, accentAlt: YELLOW } = SCENE

function text(ctx, str, x, y, size, color, align = 'left') {
  ctx.font = `800 ${size}px "Archivo Variable", Archivo, sans-serif`
  ctx.fillStyle = color
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  ctx.fillText(str, x, y)
}

function box(ctx, x, y, w, h, color, r = 14) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
  ctx.fill()
}

function dot(ctx, x, y, r, color) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
}

// a content slide's white page, red side bar and title
function page(ctx, title) {
  box(ctx, 0, 0, W, H, PAPER, 0)
  box(ctx, 0, 0, 20, H, RED, 0)
  text(ctx, title, 60, 68, 64, INK)
}

const SLIDES = [
  function cover(ctx) {
    box(ctx, 0, 0, W, H, RED, 0)
    // the bolt and dot from logomark3.svg
    ctx.save()
    ctx.translate(88, 70)
    ctx.scale(2.3, 2.3)
    dot(ctx, 10.5, 102.8, 10.5, YELLOW)
    ctx.strokeStyle = '#FFFFFF'
    ctx.lineWidth = 20
    ctx.stroke(new Path2D('M39.3289 5.8656L18.3297 34.8611L42.7101 49.8035L19.5754 83.4241'))
    ctx.restore()
    text(ctx, 'SVNTS', 270, 180, 130, '#FFFFFF')
    text(ctx, 'Product studio', 276, 278, 54, '#FFFFFF')
  },
  function offer(ctx) {
    page(ctx, 'What we offer')
    const tiles = [
      ['Web apps', RED, '#FFFFFF'],
      ['Cloud', BLUE, '#FFFFFF'],
      ['Design', YELLOW, INK],
      ['Delivery', TEAL, '#FFFFFF'],
    ]
    tiles.forEach(([label, color, ink], i) => {
      const x = 60 + (i % 2) * 336
      const y = 126 + Math.floor(i / 2) * 134
      box(ctx, x, y, 316, 116, color)
      text(ctx, label, x + 158, y + 60, 50, ink, 'center')
    })
  },
  function process(ctx) {
    page(ctx, 'How we work')
    box(ctx, 110, 218, 560, 12, '#B4C6C6', 6)
    ;[RED, BLUE, YELLOW, TEAL, INK].forEach((color, i) => {
      const x = 110 + i * 140
      dot(ctx, x, 224, 50, color)
      text(ctx, String(i + 1), x, 227, 54, color === YELLOW ? INK : '#FFFFFF', 'center')
      box(ctx, x - 46, 302, 92, 16, '#8FA5A8', 8)
      box(ctx, x - 30, 332, 60, 16, '#B4C6C6', 8)
    })
  },
  function plan(ctx) {
    page(ctx, 'Project plan')
    for (let i = 0; i < 6; i++) box(ctx, 60 + i * 130, 122, 4, 256, '#C9D8D7', 2)
    const bars = [
      [60, 190, RED],
      [190, 200, BLUE],
      [320, 260, YELLOW],
      [530, 180, TEAL],
    ]
    bars.forEach(([x, w, color], i) => box(ctx, x, 134 + i * 62, w, 44, color, 22))
  },
  function close(ctx) {
    box(ctx, 0, 0, W, H, INK, 0)
    text(ctx, 'Let’s talk', W / 2, 185, 130, '#FFFFFF', 'center')
    box(ctx, W / 2 - 90, 282, 180, 18, YELLOW, 9)
  },
]

// All slides stacked top to bottom in one texture; showing the next one is
// just a matter of sliding the texture up.
function drawDeck(canvas) {
  const ctx = canvas.getContext('2d')
  SLIDES.forEach((draw, i) => {
    ctx.save()
    ctx.translate(0, i * H)
    ctx.beginPath()
    ctx.rect(0, 0, W, H)
    ctx.clip()
    draw(ctx)
    ctx.restore()
  })
}

export function SlideScreen({ p, w, h, still }) {
  const { level } = useContext(ScreenContext)
  const time = useRef(0)
  const invalidate = useThree((s) => s.invalidate)

  const material = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H * SLIDES.length
    drawDeck(canvas)
    const map = new THREE.CanvasTexture(canvas)
    map.colorSpace = THREE.SRGBColorSpace
    map.wrapT = THREE.RepeatWrapping
    map.anisotropy = 8
    map.repeat.y = 1 / SLIDES.length
    map.offset.y = 1 - map.repeat.y // first slide
    return new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })
  }, [])

  useEffect(() => {
    // redraw once the brand font is in, in case it wasn't at first
    let alive = true
    document.fonts
      .load('800 64px "Archivo Variable"')
      .then(() => {
        if (!alive) return
        drawDeck(material.map.image)
        material.map.needsUpdate = true
        invalidate()
      })
      .catch(() => {})
    return () => {
      alive = false
      material.map.dispose()
      material.dispose()
    }
  }, [material, invalidate])

  useFrame((_, dt) => {
    material.opacity = level.current * 0.92 // lets a little of the teal screen through
    material.visible = level.current > 0.01
    if (!material.visible) time.current = 0
    else if (!still) time.current += Math.min(dt, 0.1)
    const slide = Math.floor(time.current / HOLD)
    const move = Math.max(0, (time.current % HOLD) - (HOLD - MOVE)) / MOVE
    const at = (slide + THREE.MathUtils.smootherstep(move, 0, 1)) % SLIDES.length
    material.map.offset.y = 1 - (at + 1) / SLIDES.length
  })

  return (
    <mesh position={p} material={material} renderOrder={1}>
      <planeGeometry args={[w, h]} />
    </mesh>
  )
}
