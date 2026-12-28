// A miniature set is built in metres. +Y is up, +Z faces the open proscenium.
// Repeated shapes are instanced per articulated object, not per colour or prop.
import * as T from '../vendor/three.module.min.js'

export const colors = {
  ink: 0x18212a, charcoal: 0x24313a, metal: 0x4c5a60, nickel: 0xb7c0bd, ivory: 0xf0dfba,
  brass: 0xb98b52, copper: 0xb66438, wood: 0x885133, oak: 0xc98954, walnut: 0x402923,
  warm: 0xffbc73, glow: 0xffedd0, red: 0x99362a, vermilion: 0xe25639, blue: 0x2b5866,
  teal: 0x4b7977, mint: 0x8bb8a0, amber: 0xd89435, ice: 0x92dce8,
}
export const PI = Math.PI
const geometry = new Map()
const textures = new Map()
const materials = new Map()

function cached(cache, name, make) {
  if (!cache.has(name)) cache.set(name, make())
  return cache.get(name)
}
const geo = (key, create) => cached(geometry, key, create)

export function group(parent, x = 0, y = 0, z = 0, yaw = 0) {
  const node = new T.Group()
  node.position.set(x, y, z)
  node.rotation.y = yaw
  parent?.add(node)
  return node
}
export function joint(...args) {
  const node = group(...args)
  node.userData.joint = true
  return node
}
export function paint(color, style) {
  if (color.isMaterial) return color
  const luminous = style === 'lit', metallic = style === 'metal'
  const key = String(color) + (style || '')
  return cached(materials, key, () => luminous
    ? new T.MeshBasicMaterial({ color, toneMapped: false })
    : new T.MeshStandardMaterial({ color, roughness: metallic ? .39 : .82, metalness: metallic ? .42 : .04 }))
}
export function lit(color) { return paint(color, 'lit') }
export function metal(color) { return paint(color, 'metal') }

function shape(parent, geo, color, x, y, z, w, h, d) {
  const obj = new T.Mesh(geo, paint(color))
  obj.position.set(x, y, z)
  obj.scale.set(w, h, d)
  obj.castShadow = obj.receiveShadow = !obj.material.isMeshBasicMaterial
  parent.add(obj)
  return obj
}
export function box(parent, x, y, z, w, h, d, color) {
  return shape(parent, geo('box', () => new T.BoxGeometry()), color, x, y, z, w, h, d)
}
export function ball(parent, x, y, z, w, h, d, color) {
  return shape(parent, geo('orb', () => new T.SphereGeometry(.5, 16, 12)), color, x, y, z, w, h, d)
}
export function cylinder(parent, x, y, z, radius, height, color, taper = 1, segments = 20) {
  const g = geo('cylinder' + taper + '-' + segments, () => new T.CylinderGeometry(taper, 1, 1, segments))
  return shape(parent, g, color, x, y, z, radius, height, radius)
}
export function disc(parent, x, y, z, radius, depth, color, taper = 1, sides = 24) {
  const node = cylinder(parent, x, y, z, radius, depth, color, taper, sides)
  node.rotation.x = PI * .5
  return node
}
export function ring(parent, x, y, z, radius, tube, color, arc = PI * 2) {
  const thickness = +(tube / radius).toFixed(2)
  const g = geo('ring' + thickness + '-' + arc, () => new T.TorusGeometry(1, thickness, 8, 32, arc))
  return shape(parent, g, color, x, y, z, radius, radius, radius)
}
export function rod(parent, a, b, radius, color, taper = 1) {
  const start = new T.Vector3(...a), delta = new T.Vector3(...b).sub(start)
  const node = cylinder(parent, ...start.addScaledVector(delta, .5).toArray(), radius, delta.length(), color, taper, 12)
  node.quaternion.setFromUnitVectors(new T.Vector3(0,1,0), delta.normalize())
  return node
}
export function sheet(parent, x, y, z, width, height, surface) {
  const obj = shape(parent, geo('plane', () => new T.PlaneGeometry()), surface, x,y,z,width,height,1)
  obj.castShadow = false
  return obj
}
export function canvasMap(width, height, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d'), width, height)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
export function mapped(key, w, h, draw, emissive = false) {
  const map = cached(textures, key, () => canvasMap(w,h,draw))
  return cached(materials, key + emissive, () => emissive
    ? new T.MeshBasicMaterial({ map, toneMapped: false })
    : new T.MeshStandardMaterial({ map, roughness: .89 }))
}
export function softShadow(parent, x, y, z, w, d) {
  const surface = cached(materials, 'contact', () => {
    const map = canvasMap(96,96, c => {
      const falloff = c.createRadialGradient(48,48,1,48,48,48)
      falloff.addColorStop(0, 'rgba(0,0,0,.78)')
      falloff.addColorStop(.48, 'rgba(0,0,0,.43)')
      falloff.addColorStop(1, 'rgba(0,0,0,0)')
      c.fillStyle = falloff
      c.fillRect(0,0,96,96)
    })
    return new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
  })
  const plane = sheet(parent, x, y + .008, z, w,d,surface)
  plane.rotation.x = -PI * .5
  return plane
}
export function glow(parent, x, y, z, size, color = 0xffad55, opacity = .42) {
  const texture = cached(textures, 'glow', () => canvasMap(128,128, c => {
    const radial = c.createRadialGradient(64,64,0,64,64,64)
    radial.addColorStop(0,'rgba(255,255,255,.95)')
    radial.addColorStop(.18,'rgba(255,255,255,.32)')
    radial.addColorStop(.52,'rgba(255,255,255,.09)')
    radial.addColorStop(1,'rgba(255,255,255,0)')
    c.fillStyle = radial
    c.fillRect(0,0,128,128)
  }))
  const material = cached(materials, `glow-${color}-${opacity}`, () => new T.SpriteMaterial({
    map: texture, color, transparent: true, opacity, depthWrite: false,
    blending: T.AdditiveBlending, toneMapped: false,
  }))
  const sprite = new T.Sprite(material)
  sprite.position.set(x,y,z)
  sprite.scale.setScalar(size)
  parent.add(sprite)
  return sprite
}
export function point(parent, x, y, z, color, power, distance) {
  const light = new T.PointLight(color, power, distance, 1.75)
  light.position.set(x,y,z)
  parent.add(light)
  return light
}

export function seeded(seed) {
  return () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296)
}

export function batch(root) {
  root.updateWorldMatrix(true, true)
  const sets = new Map()
  function gather(node, pivot) {
    if (node.userData.joint) pivot = node
    if (node.isMesh && !node.isInstancedMesh && !node.userData.live) {
      const m = node.material
      const surface = !m.map && !m.transparent && (m.isMeshBasicMaterial || m.isMeshStandardMaterial)
        ? paint(0xffffff, m.isMeshBasicMaterial ? 'lit' : m.metalness > .1 ? 'metal' : '')
        : m
      const key = [pivot.id, node.geometry.id, surface.id, node.castShadow].join('/')
      const set = cached(sets, key, () => ({ pivot, surface, items: [] }))
      set.items.push(node)
    }
    for (const child of node.children) gather(child, pivot)
  }
  gather(root, root)
  const local = new T.Matrix4(), matrix = new T.Matrix4()
  for (const {pivot, surface, items} of sets.values()) {
    if (items.length < 2) continue
    const first = items[0]
    const mesh = new T.InstancedMesh(first.geometry, surface, items.length)
    local.copy(pivot.matrixWorld).invert()
    items.forEach((item, i) => {
      mesh.setMatrixAt(i, matrix.multiplyMatrices(local, item.matrixWorld))
      if (item.material !== surface || !surface.map) mesh.setColorAt(i, item.material.color || new T.Color(0xffffff))
      item.removeFromParent()
    })
    mesh.userData.privateGeometry = first.userData.privateGeometry
    mesh.castShadow = first.castShadow
    mesh.receiveShadow = first.receiveShadow
    pivot.add(mesh)
  }
}

// Shared materials and primitives survive a floor change. Per-room buffers do not.
export function release(root) {
  root.traverse(node => {
    if (node.isInstancedMesh) node.dispose()
    if (node.userData.owned) {
      node.material?.map?.dispose()
      node.material?.dispose()
    }
    if (node.userData.privateGeometry) node.geometry.dispose()
  })
  root.removeFromParent()
}
export function clearLibrary() {
  for (const g of geometry.values()) g.dispose()
  for (const m of materials.values()) {
    m.map?.dispose()
    m.dispose()
  }
  for (const t of textures.values()) t.dispose()
  geometry.clear()
  materials.clear()
  textures.clear()
}
