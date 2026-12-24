import * as THREE from 'three'

// Plain surface materials, cached by look, so everything with the same color
// shares one. That lets StaticBatch draw those objects together. Don't change
// these after creation; anything that animates needs its own material.
const cache = new Map()

export function surface(color, roughness = 0.7, metalness = 0) {
  const key = `${color}|${roughness}|${metalness}`
  let material = cache.get(key)
  if (!material) {
    material = new THREE.MeshStandardMaterial({ color, roughness, metalness })
    cache.set(key, material)
  }
  return material
}
