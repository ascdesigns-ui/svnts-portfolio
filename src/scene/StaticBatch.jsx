import { useLayoutEffect, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Put this on a group's userData to keep everything inside it out of the batch.
export const MOVES = { moves: true }

// Meshes that can share one draw call: same material and same render settings.
const batchKey = (m) => [m.material.uuid, m.castShadow, m.receiveShadow, m.renderOrder].join()

function collect(object, groups) {
  if (object.userData.moves) return
  if (object.isMesh && !Array.isArray(object.material)) {
    const key = batchKey(object)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(object)
  }
  object.children.forEach((child) => collect(child, groups))
}

// A copy of the mesh's geometry in the batch's own coordinates, with only the
// attributes its material reads, so different shapes can be merged.
function bake(mesh, toLocal) {
  const { geometry, material } = mesh
  const copy = new THREE.BufferGeometry()
  const names = ['position', 'normal', material.map && 'uv', material.vertexColors && 'color']
  for (const name of names.filter(Boolean)) copy.setAttribute(name, geometry.getAttribute(name).clone())
  copy.setIndex(geometry.index ? geometry.index.clone() : [...Array(copy.attributes.position.count).keys()])
  return copy.applyMatrix4(new THREE.Matrix4().multiplyMatrices(toLocal, mesh.matrixWorld))
}

// The building is hundreds of small meshes that never move on their own. Once
// they're placed, this merges the ones that share a material into a single
// mesh and hides the originals, so the GPU gets a few dozen draw calls instead
// of hundreds. Materials can still animate; positions inside can't, unless
// they're under a group marked with MOVES.
export function StaticBatch({ children }) {
  const root = useRef()

  useLayoutEffect(() => {
    const group = root.current
    group.updateWorldMatrix(true, true)
    const toLocal = group.matrixWorld.clone().invert()
    const groups = new Map()
    collect(group, groups)

    const batches = []
    for (const meshes of groups.values()) {
      if (meshes.length < 2) continue
      const parts = meshes.map((m) => bake(m, toLocal))
      const [{ material, castShadow, receiveShadow, renderOrder }] = meshes
      const batch = new THREE.Mesh(mergeGeometries(parts), material)
      Object.assign(batch, { castShadow, receiveShadow, renderOrder, raycast: () => {} })
      parts.forEach((p) => p.dispose())
      meshes.forEach((m) => (m.visible = false))
      group.add(batch)
      batches.push({ batch, meshes })
    }
    return () => {
      for (const { batch, meshes } of batches) {
        group.remove(batch)
        batch.geometry.dispose()
        meshes.forEach((m) => (m.visible = true))
      }
    }
  }, [])

  return <group ref={root}>{children}</group>
}
