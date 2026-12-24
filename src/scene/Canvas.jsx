import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createRoot, events, extend } from '@react-three/fiber'
import {
  AmbientLight,
  BoxGeometry,
  CircleGeometry,
  CylinderGeometry,
  DirectionalLight,
  Fog,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  PointLight,
  SphereGeometry,
  TorusGeometry,
} from 'three'

// The three.js classes our JSX uses (<mesh>, <planeGeometry> and so on). A tag
// that isn't listed here throws "is not part of the THREE namespace": add it.
const PARTS = {
  AmbientLight,
  BoxGeometry,
  CircleGeometry,
  CylinderGeometry,
  DirectionalLight,
  Fog,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  PointLight,
  SphereGeometry,
  TorusGeometry,
}

// Stands in for react-three-fiber's own Canvas, which registers every class in
// three.js and so puts all of it in the download.
export function Canvas({ children, className, style, fallback, onCreated, onPointerMissed, 'aria-hidden': hidden, ...config }) {
  useMemo(() => extend(PARTS), [])
  const boxRef = useRef(null)
  const canvasRef = useRef(null)
  const root = useRef(null)
  const missed = useRef(onPointerMissed)
  const [size, setSize] = useState(null)
  const [error, setError] = useState(null)
  if (error) throw error

  useLayoutEffect(() => {
    missed.current = onPointerMissed
  })

  useLayoutEffect(() => {
    const box = boxRef.current
    const measure = () => {
      const { width, height, top, left } = box.getBoundingClientRect()
      setSize((s) => (s && s.width === width && s.height === height ? s : { width, height, top, left }))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(box)
    return () => observer.disconnect()
  }, [])

  // Runs after every render on purpose: it hands the current children to the 3D root.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    if (!size?.width || !size.height) return
    root.current ??= createRoot(canvasRef.current)
    let current = true
    root.current
      .configure({
        ...config,
        size,
        events,
        onPointerMissed: (e) => missed.current?.(e),
        onCreated: (state) => {
          state.events.connect?.(boxRef.current)
          onCreated?.(state)
        },
      })
      .then((r) => current && r.render(children))
      .catch(setError)
    return () => {
      current = false
    }
  })

  // Unmount a moment later, so React's development double-mount can reuse the root.
  const unmount = useRef()
  useEffect(() => {
    clearTimeout(unmount.current)
    return () => {
      unmount.current = setTimeout(() => root.current?.unmount())
    }
  }, [])

  return (
    <div ref={boxRef} className={className} aria-hidden={hidden} style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', ...style }}>
      <canvas ref={canvasRef} style={{ display: 'block' }}>
        {fallback}
      </canvas>
    </div>
  )
}
