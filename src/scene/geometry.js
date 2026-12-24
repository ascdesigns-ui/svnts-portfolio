import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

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
    // Small bevels are about a pixel wide on screen, so two steps are plenty.
    const box = new RoundedBoxGeometry(w, h, d, r > 0.05 ? 4 : 2, Math.max(r, 0.0001))
    box.deleteAttribute('uv') // no box has a texture
    geo = mergeVertices(box) // share corners between triangles
    geo.clearGroups()
    cache.set(key, geo)
  }
  return geo
}
