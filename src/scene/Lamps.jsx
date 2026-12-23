import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { SCENE } from './palette'

const ROOMS_LIT = 3 // rooms that can be lit at once: one selected, two fading
const PER_ROOM = 2

// The real lights behind the room lamps. Every light in the scene costs time
// on every pixel, even at zero, so instead of two per room this keeps one small
// set and moves it to whichever rooms are brightest.
// `levels` maps a room to { level, lights }, filled in by RoomLights.
export function Lamps({ levels }) {
  const lamps = useRef([])

  useFrame(() => {
    const lit = [...levels.values()].sort((a, b) => b.level - a.level)
    for (let i = 0; i < ROOMS_LIT * PER_ROOM; i++) {
      const lamp = lamps.current[i]
      const room = lit[Math.floor(i / PER_ROOM)]
      const light = room?.lights[i % PER_ROOM]
      lamp.intensity = light ? room.level * light.i : 0
      if (!light) continue
      lamp.position.set(...light.world)
      lamp.distance = light.d
    }
  })

  return Array.from({ length: ROOMS_LIT * PER_ROOM }, (_, i) => (
    <pointLight key={i} ref={(n) => (lamps.current[i] = n)} color={SCENE.roomLight} intensity={0} decay={1.2} />
  ))
}
