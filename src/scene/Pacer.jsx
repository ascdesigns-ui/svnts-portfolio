import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'

const SETTLE = 3000 // ms of full-rate frames after something changes
const INTRO = 5000 // ms for the lights to come on after loading
const IDLE = 125 // ms between frames at rest: enough for the server lights to blink

// Decides when the scene is drawn (the Canvas uses frameloop="demand"). It runs
// at full rate while something moves, slows down when only the server lights
// blink, and stops when nothing on screen changes. Shadows are redrawn only
// while something that casts one moves.
export function Pacer({ hovered, selected, about, still }) {
  const { gl, clock, invalidate } = useThree()
  const awake = useRef(0)
  const shadows = useRef(0)
  const timer = useRef()

  const wake = useCallback(
    (ms) => {
      const now = performance.now()
      // forget the time spent resting, so animations don't jump ahead
      if (now > awake.current) clock.getDelta()
      awake.current = Math.max(awake.current, now + ms)
      clearTimeout(timer.current)
      invalidate()
    },
    [clock, invalidate]
  )

  useLayoutEffect(() => {
    gl.shadowMap.autoUpdate = false
    shadows.current = performance.now() + INTRO
    wake(INTRO)
    return () => clearTimeout(timer.current)
  }, [gl, wake])

  useLayoutEffect(() => {
    shadows.current = Math.max(shadows.current, performance.now() + SETTLE)
    wake(SETTLE)
  }, [selected, about, wake])

  useLayoutEffect(() => wake(SETTLE), [hovered, wake])

  // the camera drifts with the pointer
  useEffect(() => {
    if (still) return
    const onMove = () => wake(SETTLE)
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [still, wake])

  useFrame(() => {
    const now = performance.now()
    if (still || selected || now < shadows.current) gl.shadowMap.needsUpdate = true
    if (still) return
    clearTimeout(timer.current)
    if (selected || now < awake.current) invalidate()
    else if (!about) timer.current = setTimeout(invalidate, IDLE)
  })

  return null
}
