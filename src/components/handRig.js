'use client'
// Our Lady's hands on /illumin80. They move on their own: She scrolls Her feed, reads
// a visitor's message when it arrives, then lights their candle. The phone floats and
// leans toward the cursor, so She still seems to notice you. Started from the pmndrs demo
// (github.com/pmndrs/examples → interactive-spline-scene-live-html).
// Every dial is in HAND_TUNING.
import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useGLTF } from '@react-three/drei'
import { requestUserScroll, getPhoneScroll, requestPhoneScrollFlick, setPhoneScrollExternalDrive } from '@/utils/phoneScrollSync'
import { currentPress } from '@/utils/ladyKeyboard'
import { createMatchRitual } from './matchRitual'

export const HAND_TUNING = {
  // Right hand. Distances are the model's own units (the phone is ~265 wide, ~585 tall)
  speed: 3,              // how quickly She moves to read or light (higher = snappier)
  typeAt: [60, -170],    // ...and where it waits over the keyboard
  readAt: [70, -150],    // where Her finger rests while reading a message
  scrollEvery: 5,        // seconds between Her own swipes through the feed
  swipeFeed: 260,        // how far each swipe moves the feed (phone pixels)
  swipeReach: 62,        // how far Her finger travels up the glass
  reachX: [-300, 620],   // how far left / right of centre the fingertip can go
  reachY: [-330, 250],   // how low / high. Too high and the cut wrist shows
  roll: 0.0007,          // how much the wrist turns as it reaches sideways
  sway: 0.00016,         // how much it swings when moving fast
  pressTilt: -0.22,      // finger dips forward when She taps (radians)
  pressPush: 26,         // ...and moves toward the glass
  hover: 34,             // rides this far off the glass while lighting
  wheelFlick: 0.55,      // how far a scroll throws the hand
  // Left hand + phone
  leanX: 0.13, leanY: 0.24, // lean toward the cursor (radians)
  floatHeight: 0.035, floatTilt: 0.025, floatSpeed: 0.9,
  // Camera shift, used by CameraAnimator in UnifiedShrine
  cameraX: 0.9, cameraY: 0.45,
}

// Is someone pointing at the canvas right now, and what did they scroll?
export function usePointerPresence() {
  const gl = useThree((s) => s.gl)
  const presence = useRef({ active: false, touch: false, wheel: 0, calm: false })
  useEffect(() => {
    const el = gl.domElement
    const p = presence.current
    p.calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    const move = (e) => { p.active = true; p.touch = e.pointerType === 'touch' }
    const up = (e) => { if (e.pointerType === 'touch') p.active = false }
    const leave = () => { p.active = false }
    const wheel = (e) => { p.wheel = THREE.MathUtils.clamp(e.deltaY, -220, 220) }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerdown', move)
    el.addEventListener('pointerleave', leave)
    el.addEventListener('wheel', wheel, { passive: true })
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerdown', move)
      el.removeEventListener('pointerleave', leave)
      el.removeEventListener('wheel', wheel)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
  }, [gl])
  return presence
}

// Where the index fingertip is: the nail that reaches furthest left, top of it.
function findFingertip(hand) {
  const toParent = new THREE.Matrix4()
  const v = new THREE.Vector3()
  const points = []
  hand.updateWorldMatrix(true, true)
  const parentInverse = hand.parent.matrixWorld.clone().invert()
  hand.traverse((o) => {
    if (!o.isMesh || !/nail/i.test(o.material?.name || '')) return
    toParent.multiplyMatrices(parentInverse, o.matrixWorld)
    const pos = o.geometry.attributes.position
    for (let i = 0; i < pos.count; i += 2) points.push(v.fromBufferAttribute(pos, i).applyMatrix4(toParent).clone())
  })
  if (!points.length) return hand.position.clone()
  const left = points.reduce((a, b) => (b.x < a.x ? b : a))
  return points.filter((p) => p.distanceTo(left) < 60).reduce((a, b) => (b.y > a.y ? b : a)).clone()
}

// One swipe, in seconds: settle onto the glass, pull up, lift off and drift home.
// Eased at every step, so the hand never jumps.
const SWIPE = { down: 0.45, up: 0.85, end: 2.1 }
function swipeOffset(s, reach) {
  const ease = THREE.MathUtils.smootherstep
  const low = -reach * 0.55
  if (s < SWIPE.down) return low * ease(s, 0, SWIPE.down)
  if (s < SWIPE.up) return low + (reach - low) * ease(s, SWIPE.down, SWIPE.up)
  return reach * (1 - ease(s, SWIPE.up, SWIPE.end))
}

// From a key on the phone's 640 × 1280 screen to the hands model's units. The glass is
// 263 × 586 there, centred on (-3, -88). Lands just below the letter, as a fingertip does.
function keyToModel(key, out) {
  out.x = -3 + ((key.x + key.w / 2) / 640 - 0.5) * 263
  out.y = -88 + (0.5 - (key.y + key.h * 0.7) / 1280) * 586
}

const damp = (speed, dt) => 1 - Math.exp(-speed * dt)

// `scene` is the loaded GLB scene, `floatRef` the group wrapped around it.
// `paused` sends the hand home (e.g. while the camera is looking at a candle).
// `stage` is 'reading' while a message is on Her phone, 'replying' while She types back,
// 'lighting' while She lights the candle, else null;
// `onIgnite(worldPosition)` fires when the wick catches.
export function useHandRig(scene, floatRef, { paused = false, stage = null, onIgnite, mobile = false, stageScale = 1 } = {}) {
  const presence = usePointerPresence()
  const rig = useRef(null)
  const { scene: candleScene } = useGLTF('/models/tinyJapCanOnly.glb')

  useEffect(() => {
    const hand = scene?.getObjectByName('hand-r')
    if (!hand) return
    // The loaded scene is shared between mounts, so remember its true rest pose
    const rest = (hand.userData.rest ||= { position: hand.position.clone(), quaternion: hand.quaternion.clone() })
    hand.position.copy(rest.position)
    hand.quaternion.copy(rest.quaternion)
    const tip = findFingertip(hand)
    // Clicks pass through the following hand to whatever is behind it
    hand.traverse((o) => { if (o.isMesh) o.raycast = () => {} })
    rig.current = {
      hand, rest, tip,
      // from the hand's pivot to its fingertip, so it can turn without the finger leaving the cursor
      toTip: tip.clone().sub(rest.position),
      at: tip.clone(), goal: tip.clone(), last: tip.clone(),
      press: 0, flick: 0, flickTo: 0, swing: 0, inStage: 0, sinceScroll: 0, swipe: null, swiped: false,
      hit: new THREE.Vector3(), q: new THREE.Quaternion(), e: new THREE.Euler(),
      normal: new THREE.Vector3(), eye: new THREE.Vector3(), offset: new THREE.Vector3(),
    }
    const lighting = createMatchRitual(hand.parent, candleScene, stageScale)
    rig.current.lighting = lighting
    return () => {
      lighting.dispose()
      hand.position.copy(rest.position)
      hand.quaternion.copy(rest.quaternion)
      rig.current = null
    }
  }, [scene, candleScene, stageScale])

  useEffect(() => {
    const r = rig.current
    if (!r) return
    r.inStage = 0
    if (stage === 'lighting') r.lighting.begin(mobile, r.tip.z + HAND_TUNING.hover)
    else r.lighting.end()
  }, [stage, scene, candleScene, mobile])

  // The feed moves when She swipes it, instead of gliding along by itself
  useEffect(() => {
    if (presence.current.calm) return
    setPhoneScrollExternalDrive(true)
    return () => setPhoneScrollExternalDrive(false)
  }, [presence])

  useFrame((state, delta) => {
    const r = rig.current
    if (!r) return
    const T = HAND_TUNING
    const p = presence.current
    const dt = Math.min(delta, 0.05)
    const time = state.clock.elapsedTime
    const parent = r.hand.parent

    // 0 when the scene has been spun round and the phone faces away
    r.normal.set(0, 0, 1).transformDirection(parent.matrixWorld)
    r.eye.copy(state.camera.position).sub(r.hit.setFromMatrixPosition(parent.matrixWorld)).normalize()
    const facing = THREE.MathUtils.smoothstep(r.normal.dot(r.eye), 0.35, 0.75)
    const light = r.lighting.state
    r.inStage += dt

    r.goal.copy(r.tip)
    let tap = 0
    if (stage === 'lighting' && light.on) {
      // Put the match's flame on the wick
      r.goal.copy(light.wick).sub(r.offset.copy(light.toFlame).applyQuaternion(r.q))
      r.goal.x = THREE.MathUtils.clamp(r.goal.x, T.reachX[0], T.reachX[1])
      r.goal.y = THREE.MathUtils.clamp(r.goal.y, T.reachY[0], T.reachY[1])
      r.goal.z = r.tip.z + T.hover
    } else if (stage === 'reading') {
      // Tap the message open, then let the finger drift along as She reads
      r.goal.x = T.readAt[0] + (p.calm ? 0 : Math.sin(r.inStage * 1.6) * 14)
      r.goal.y = T.readAt[1] - Math.min(r.inStage, 4) * 8
      if (r.inStage > 0.9 && r.inStage < 1.15) tap = 1
    } else if (stage === 'replying') {
      const press = p.calm ? null : currentPress()
      if (press) {
        keyToModel(press.key, r.goal)
        if (press.down) tap = 0.55
      } else {
        r.goal.x = T.typeAt[0]
        r.goal.y = T.typeAt[1]
      }
    } else if (!p.calm) {
      r.goal.y += Math.sin(time * 1.3) * 9 // breathe at rest
      r.goal.x += Math.sin(time * 0.8) * 5
      r.sinceScroll += dt
      if (r.swipe === null && !paused && r.sinceScroll > T.scrollEvery && getPhoneScroll().phase === 'scrolling') {
        r.sinceScroll = 0
        r.swipe = 0
        r.swiped = false
      }
    }

    let swipeY = 0
    if (r.swipe !== null) {
      r.swipe += dt
      swipeY = swipeOffset(r.swipe, T.swipeReach)
      if (r.swipe > SWIPE.down * 0.8 && r.swipe < SWIPE.up) tap = Math.max(tap, 0.6)
      if (!r.swiped && r.swipe > SWIPE.down + 0.08) {
        r.swiped = true
        requestPhoneScrollFlick(T.swipeFeed)
      }
      if (r.swipe >= SWIPE.end) r.swipe = null
    }

    if (p.wheel) {
      requestUserScroll(p.wheel)
      r.flickTo = THREE.MathUtils.clamp(r.flickTo + p.wheel * T.wheelFlick, -130, 130)
      p.wheel = 0
    }
    r.flickTo *= Math.exp(-5 * dt)
    r.flick += (r.flickTo - r.flick) * damp(12, dt)

    r.last.copy(r.at)
    r.at.lerp(r.goal, damp(stage === 'replying' ? 17 : T.speed, dt))
    r.press += (tap - r.press) * damp(18, dt)
    const speedX = dt > 0 ? (r.at.x - r.last.x) / dt : 0
    r.swing += (THREE.MathUtils.clamp(speedX * T.sway, -0.3, 0.3) - r.swing) * damp(9, dt)

    // Turns clockwise whichever way it reaches, so the arm always comes up from below
    // the screen; the other way round, a far-left reach shows the cut end of the wrist
    const dx = r.at.x - r.tip.x
    r.e.set(
      r.press * T.pressTilt - r.flick * 0.0012,
      Math.max(dx, 0) * T.roll * 0.6,
      -(dx > 0 ? dx : -dx * 0.8) * T.roll - r.swing,
    )
    r.q.setFromEuler(r.e)
    r.hand.quaternion.copy(r.q).multiply(r.rest.quaternion)
    r.offset.copy(r.toTip).applyQuaternion(r.q)
    r.hand.position.copy(r.at).sub(r.offset)
    r.hand.position.y += r.flick + swipeY
    r.hand.position.z -= r.press * T.pressPush

    const caughtAt = r.lighting.update(r.offset.add(r.hand.position), r.q, dt, time)
    if (caughtAt) onIgnite?.(caughtAt)

    // Left hand + phone: float, and lean toward the cursor
    const g = floatRef.current
    if (!g) return
    const lean = p.active && !paused && !p.touch && !p.calm ? facing : 0
    const f = damp(5, dt)
    const wave = p.calm ? 0 : 1
    g.rotation.x += (-state.pointer.y * T.leanX * lean + Math.sin(time * T.floatSpeed) * T.floatTilt * wave - g.rotation.x) * f
    g.rotation.y += (state.pointer.x * T.leanY * lean + Math.cos(time * T.floatSpeed * 0.7) * T.floatTilt * wave - g.rotation.y) * f
    g.position.y += (Math.sin(time * T.floatSpeed * 1.2) * T.floatHeight * wave - g.position.y) * f
  })
}
