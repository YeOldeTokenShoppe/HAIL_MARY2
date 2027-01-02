'use client'
// Our Lady lights a visitor's candle on /illumin80. Her right hand holds a burning
// match, an unlit candle appears nearby, and it lights when the flame reaches the wick.
// Built inside the hands GLB so it floats along with the phone; driven every frame by
// useHandRig in handRig.js.
import * as THREE from 'three'

export const RITUAL_TUNING = {
  // Where the waiting wick is, in the model's units (0,0 is just above the phone's middle)
  wick: { desktop: [265, 130], mobile: [60, 300] },
  candleScale: 0.6,      // world size; the flight effect takes over at this size
  matchLength: 100,      // how far the match sticks out past the fingertip
  catchDistance: 40,     // flame this close to the wick starts heating it
  catchSeconds: 0.7,     // ...for this long before it lights
}

const WICK_TOP = 2.26 // height of the wick's tip inside tinyJapCanOnly.glb
const ALONG_FINGER = new THREE.Vector3(-0.5, 0.86, 0.05).normalize()

function makeFlame(geometry) {
  const group = new THREE.Group()
  const layer = (color, scale, opacity, order) => {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
      color, transparent: true, opacity, depthWrite: false, toneMapped: false,
    }))
    mesh.scale.setScalar(scale)
    mesh.position.y = 0.086 * scale // the geometry's base sits below its origin
    mesh.renderOrder = order
    mesh.raycast = () => {}
    group.add(mesh)
  }
  layer(new THREE.Color(1.6, 0.55, 0.1), 1, 0.85, 15)
  layer(new THREE.Color(2.4, 1.9, 0.9), 0.55, 0.95, 16)
  return group
}

// `stageScale`: how big the hands are staged, compared with /illumin80
export function createMatchRitual(parent, candleScene, stageScale = 1) {
  const T = RITUAL_TUNING
  const root = new THREE.Group()
  root.visible = false
  parent.add(root)

  // The match: a stick running along the finger, and a charred head
  const match = new THREE.Group()
  const back = 50 // the part hidden behind the finger
  const stick = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 3.2, T.matchLength + back, 8),
    new THREE.MeshStandardMaterial({ color: '#d9a866', roughness: 0.8 }),
  )
  stick.position.y = (T.matchLength - back) / 2
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(5.5, 12, 10),
    new THREE.MeshStandardMaterial({ color: '#3a1a12', emissive: '#ff4a10', emissiveIntensity: 0.9 }),
  )
  head.scale.y = 1.5
  head.position.y = T.matchLength
  const lean = new THREE.Group()
  lean.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), ALONG_FINGER)
  lean.position.z = -8
  lean.add(stick, head)
  match.add(lean)
  root.add(match)

  // The candle, not lit yet
  const candle = candleScene.clone(true)
  const part = {}
  candle.traverse((o) => {
    if (!o.isMesh) return
    o.raycast = () => {}
    o.material = o.material.clone()
    part[o.name] = o
  })
  const flameGeometry = part.Flame.geometry
  part.Flame.visible = false
  part.Wax.material.color.set('#2f9e52')
  part.Wax.material.emissive.set('#19ff6a')
  // The model's wick runs right through the wax and out of the bottom: keep the top half
  part.Wick.scale.y *= 0.5
  part.Wick.position.y += 0.6
  part.Wick.material.color.set('#4a3a2c')
  part.Wick.material.emissive.set('#ff6a1a')
  const candleFlame = makeFlame(flameGeometry)
  candleFlame.position.y = WICK_TOP
  candle.add(candleFlame)
  root.add(candle)

  const matchFlame = makeFlame(flameGeometry)
  root.add(matchFlame)

  // Always in the scene at zero, so switching it on doesn't recompile every material
  const light = new THREE.PointLight('#ff9a3c', 0, 5 * stageScale, 1.5)
  parent.add(light)

  const s = {
    on: false, lit: false, heat: 0, grow: 0, glow: 0, burn: 0,
    wick: new THREE.Vector3(), flame: new THREE.Vector3(),
    toFlame: ALONG_FINGER.clone().multiplyScalar(T.matchLength + 6).add(new THREE.Vector3(0, 0, -8)),
    world: new THREE.Vector3(),
  }

  return {
    state: s,

    begin(mobile, planeZ) {
      const [x, y] = T.wick[mobile ? 'mobile' : 'desktop']
      s.wick.set(x, y, planeZ)
      Object.assign(s, { on: true, lit: false, heat: 0, grow: 0, glow: 0, burn: 0 })
      root.visible = true
    },

    end() {
      s.on = false
      root.visible = false
      light.intensity = 0
    },

    // tip: where the fingertip is now, q: how far the hand has turned from rest.
    // Returns the candle's world position on the frame it catches, otherwise null.
    update(tip, q, dt, time) {
      if (!s.on) return null
      const unit = T.candleScale * stageScale / parent.getWorldScale(s.world).x // model units per candle unit
      const ease = (to, from, speed) => from + (to - from) * (1 - Math.exp(-speed * dt))

      match.position.copy(tip)
      match.quaternion.copy(q)
      s.flame.copy(s.toFlame).applyQuaternion(q).add(tip)
      const flicker = 1 + Math.sin(time * 17) * 0.07 + Math.sin(time * 29) * 0.05
      s.burn = ease(s.lit ? 0 : 1, s.burn, s.lit ? 3 : 6)
      matchFlame.position.copy(s.flame)
      matchFlame.rotation.z = Math.sin(time * 9) * 0.08
      matchFlame.scale.set(unit * 1.5 * s.burn, unit * 1.9 * s.burn * flicker, unit * 1.5 * s.burn)
      head.material.emissiveIntensity = 0.1 + s.burn

      const distance = Math.hypot(s.flame.x - s.wick.x, s.flame.y - s.wick.y)
      const touching = !s.lit && s.grow > 0.9 && distance < T.catchDistance
      let caught = false
      if (!s.lit) {
        s.heat = THREE.MathUtils.clamp(s.heat + (touching ? dt / T.catchSeconds : -dt * 1.5), 0, 1)
        if (s.heat >= 1) caught = s.lit = true
      }

      s.grow = ease(1, s.grow, 5)
      s.glow = ease(s.lit ? 1 : 0, s.glow, 5)
      candle.scale.setScalar(unit * s.grow)
      candle.position.set(s.wick.x, s.wick.y - WICK_TOP * unit * s.grow, s.wick.z)
      part.Wax.material.emissiveIntensity = 0.14 + s.heat * 0.15 + s.glow * 0.6
      part.Wick.material.emissiveIntensity = (s.lit ? 0 : 0.5 + Math.sin(time * 4) * 0.3) + s.heat * 3
      candleFlame.scale.set(1.3 * s.glow, 1.3 * s.glow * flicker, 1.3 * s.glow)
      candleFlame.visible = s.glow > 0.02

      light.position.copy(s.flame).lerp(s.wick, s.glow)
      light.position.z += 30
      light.intensity = (3 * s.burn + 5 * s.glow) * flicker * stageScale ** 1.5

      return caught ? candle.getWorldPosition(s.world).toArray() : null
    },

    dispose() {
      parent.remove(root, light)
      root.traverse((o) => { if (o.isMesh) o.material.dispose() })
      stick.geometry.dispose()
      head.geometry.dispose()
    },
  }
}
