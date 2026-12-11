import { Canvas } from '@react-three/fiber'
import { LogoMark } from './LogoMark'

// The About page's 3D logomark, in its own transparent canvas layered above
// the page text (the main scene sits behind the page). It ignores the
// pointer, so links and text under it stay usable.
export default function LogoOverlay({ still }) {
  return (
    <Canvas
      className="logo-overlay"
      aria-hidden="true"
      dpr={[1, 2]}
      camera={{ fov: 28, position: [0, 0, 0], near: 1, far: 100 }}
      gl={{ antialias: true, alpha: true }}
      style={{ position: 'fixed', inset: 0, zIndex: 20, pointerEvents: 'none' }}
    >
      <LogoMark show still={still} />
    </Canvas>
  )
}
