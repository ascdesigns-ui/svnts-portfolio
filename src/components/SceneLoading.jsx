// Shown while the 3D scene downloads and starts up: the building's floor plan
// drawn as blueprint lines, tilted to roughly match the 3D camera, with the
// lines tracing themselves in. It costs nothing to load (inline SVG + CSS)
// and fades out once the 3D scene has drawn its first frame.

// footprint in plan units: 3 rooms of 7 x 5 either side of a 3-wide corridor
const W = 21
const D = 13
const ROOM_W = 7
const ROOM_D = 5

export function SceneLoading({ done }) {
  const walls = [
    // outer wall
    `M0 0H${W}V${D}H0Z`,
    // corridor edges
    `M0 ${ROOM_D}H${W}`,
    `M0 ${D - ROOM_D}H${W}`,
    // room dividers, back and front rows
    `M${ROOM_W} 0V${ROOM_D}M${ROOM_W * 2} 0V${ROOM_D}`,
    `M${ROOM_W} ${D - ROOM_D}V${D}M${ROOM_W * 2} ${D - ROOM_D}V${D}`,
  ]
  return (
    <div className={`scene-loading ${done ? 'is-done' : ''}`} aria-hidden="true">
      <svg className="scene-loading__plan" viewBox={`-1 -1 ${W + 2} ${D + 2}`}>
        {walls.map((d, i) => (
          <path key={i} d={d} pathLength="1" style={{ '--i': i }} />
        ))}
      </svg>
      <p className="scene-loading__label">Loading the studio</p>
    </div>
  )
}
