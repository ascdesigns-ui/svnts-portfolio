import { Canvas } from './Canvas'
import { LogoMark } from './LogoMark'

// The About page's 3D logomark, in its own transparent canvas between the
// main scene and the page text.
export default function LogoOverlay({ still }) {
  return (
    <Canvas
      className="logo-overlay"
      aria-hidden="true"
      dpr={[1, 2]}
      camera={{ fov: 28, position: [0, 0, 0], near: 1, far: 100 }}
      gl={{ antialias: true, alpha: true }}
      style={{ position: 'fixed', inset: 0, zIndex: 1, pointerEvents: 'none' }}
    >
      <LogoMark show still={still} />
    </Canvas>
  )
}
