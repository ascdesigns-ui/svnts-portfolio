import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

// Rounded boxes give every wall and piece of furniture soft, bevelled edges
// instead of sharp low-poly corners. Geometries are cached by size, so the
// many identical chairs, desks and walls share one copy each.
const cache = new Map()

export function roundedBox([w, h, d], radius) {
  // The radius can't be more than half the thinnest side.
  const r = Math.min(radius ?? 0.04, Math.min(w, h, d) / 2 - 0.0005)
  const key = `${w}|${h}|${d}|${r.toFixed(4)}`
  let geo = cache.get(key)
  if (!geo) {
    geo = new RoundedBoxGeometry(w, h, d, 4, Math.max(r, 0.0001))
    cache.set(key, geo)
  }
  return geo
}
