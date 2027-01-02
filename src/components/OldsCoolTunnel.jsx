'use client'

import React, { useRef, useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useLanguage } from './LanguageProvider'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { gltfEmissiveAnimation } from '@/lib/gltfEmissiveAnimation.mjs'
import { ShelfTrack } from '@/lib/shelfTrack.mjs'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
import { GEYSER_VERTEX_SHADER, GEYSER_FRAGMENT_SHADER, geyserUniforms } from '@/lib/gusherShader'
import { createLowRider, LOW_RIDER_MODEL_URL } from '@/lib/palmTreeDriveCar.mjs'
import { createCandyEmeraldPaint } from '@/lib/palmTreeDrivePaint.mjs'
import { loadHubCoaster } from '@/lib/hubCoaster.mjs'
import { placeStreet, roundedPath } from '@/lib/streetStation.mjs'
import { createTourGuide } from '@/lib/tourGuide.js'
import { createRideSounds } from '@/lib/rideSounds.mjs'
import { createYearSign } from '@/lib/yearSign.mjs'
import { connor } from '@/lib/talkingFace/characters/connor.js'

// On the /hub ride Connor gives the tour, from a television in the cart
// (2027-01-01; a trial at /hub?guide=1 before). /hub?guide=0 is the ride without him.
const TOUR_GUIDE = typeof window === 'undefined'
  || new URLSearchParams(window.location.search).get('guide') !== '0'

// The Time Machine's year counters (lib/yearSign.mjs), on the guided tour: the
// station each one leads into, and the years it runs between.
const YEAR_SIGNS = {
  ALCHEMY: { years: [2027, 1527] }, // lit at the platform, then five hundred years back
  TULIPMANIA: { years: [1527, 1637] },
  'GOLD RUSH': { years: [1637, 1849] },
  'OIL FIELD': { years: [1849, 1901] },
  'CRASH OF 1929': { years: [1901, 1929] },
  'HOUSING CRISIS': { years: [1929, 2008], linger: 2000 }, // a nod to the dot-com bubble, which has no scene
  CRYPTO: { years: [2008, '20??'] },
}
// The cart's brakes: below each speed (1 = full), how loud and how fast to play them.
const BRAKES = [[0.86, 1, 0.84], [0.36, 0.45, 0.66]]
const YEAR_SIGN_RUN = 9 // world units of dark, at most, over which a sign does its counting

// How far below the camera path the road surface sits (world units). The low
// rider is parked this far down so its tires touch the road.
const ROAD_DROP = 0.2
// Multiplies the track's control points. The tunnel width, cart, road and
// every pacing distance below are in world units, so a longer track means
// more rail between stations at the same ride speed, not a faster ride.
// 1 = the original loop (about 54 units); 2 = about 104 (six shelves).
// 7/3 (2026-12-11) adds room for a seventh shelf while keeping every ramp
// 8 units long, as it was with six: the lap grows to about 121.
// 5/2 (2026-12-31) adds the eighth shelf, the crypto finale: about 140 a lap,
// with ramps just under 8 units.
const TRACK_SCALE = 5 / 2
// Level shelves for the dioramas (ShelfTrack): each is exactly flat for this
// many world units; the ramps between them share the rest of the loop. The
// heights (world units, before VERTICAL_SCALE) set the climbs and drops.
// /hub?spothelper=1 logs each shelf's curvePosition range.
// One shelf per station, in ride order: Alchemy, Tulipmania, Gold Rush,
// Oil Field, 1929 crash, dot-com crash (no scene yet), 2008 housing crisis
// (the lowest), and crypto, climbing back toward Alchemy.
// Stations name their shelf (gallery `shelf`), so these can change freely.
const SHELF = { length: 8, heights: [0, 4, 9, 13, 3, -4, -6, -3] }
// The 2008 station is a street the ride drives down (houses.glb at full
// size, `scale` model units to the world unit) instead of a diorama beside
// the track: the cart comes up the orange van's street from the town's
// southern edge, turns right at the corner where the three characters
// stand, runs down the long street and turns left at its far end, leaving
// by the street out of the town's top edge. `path` is in the glTF's own
// (x, z), down the middle of each street, every inner point a corner of
// `radius`; `focus` is the corner the station centres on (index into
// path). The whole route is shelf 7 (see streetStation.mjs); `reverse`
// drives it backwards. `place` puts it in the loop's plan (world units),
// found by a search for the gentlest curves with no other part of the loop
// passing through the town, so re-run that search if the path changes.
const STREET = {
  shelf: 7,
  path: [
    [75.8, -112],  // the van's street, beyond the town's southern edge (z -105)
    [75.8, -5],    // the deal corner
    [-24.2, -5],   // the long street's far end, turning left
    [-24.2, 50],   // out past the town's top edge (z 44)
  ],
  // The asphalt does not reach either end of the path: it starts at z -79.7 and
  // stops at z 40. Model units of bare ground at each end, in path order; the
  // rails carry the cart across them (see streetGaps).
  unpaved: [32.3, 10],
  focus: 1,
  radius: 18,          // the turns (the streets are 20 wide)
  scale: 8 / 159.07,   // the town's size: fixed, so a longer route does not shrink it
  reverse: false,
  place: { at: [-1.5, 2], angle: 0.393, lead: 3 },
  sink: 0.01,          // the asphalt sits this far under the ride's road, so the two never flicker
}
// Full-frame bloom. Only pixels brighter than `threshold` glow: the wire
// (x10), its points (x7) and authored emissives (ore x4.8) stay well above
// it, while lit cloth under a 50-candela stage light stays below.
const BLOOM = { strength: 0.3, radius: 0, threshold: 1.8 }
// Ride speed in world units per second (0.92 was the original 0.017 of a
// 54-unit lap; the ship ran at about one and a half times that).
const RIDE_SPEED = 0.92
// Daytime stations: a gallery entry with `daylight` (true, or an object
// overriding these) is lit by a sun and a sky instead of the stage lamp
// alone, and the tunnel's black background and fog lerp toward its sky for
// the length of the pass. The lights exist from the start at
// zero (like the spotlights) so switching them on compiles no new shaders.
// /hub?day=0 disables it for comparison.
const DAYLIGHT = {
  sky: '#9fc9ef',        // background and fog colour at full day
  sun: '#fff1d6',        // DirectionalLight colour
  sunIntensity: 2.6,
  skyColor: '#bcd9f5',   // HemisphereLight sky
  groundColor: '#c9a977', // HemisphereLight ground (the diorama's sand)
  skyIntensity: 1.0,
  dawn: 2.0,             // world units after the light strikes for day to come up
  dawnDelay: 0,          // world units after the strike before the dawn begins (the cart covers ~0.92 per second at full speed)
  // Sky props around the station (world space, shown with it, fading with
  // the dawn): a gradient dome, a bloomed sun disc and drifting clouds.
  domeRadius: 14,
  zenith: '#5a9be6',     // dome colour overhead
  horizon: '#d3e7fa',    // dome colour at the horizon
  sunDisc: [0.5, 0.2, 0.6], // direction from the station: [away from track, up, along track]; the camera looks about level, so keep `up` low
  sunDistance: 10,
  sunSize: 1.3,
  clouds: 7,
  cloudDrift: 0.35,      // world units of sway
  // `pocket: { radius, soft }` keeps the day to the station: the sky is a
  // soft-edged disc of that radius (world units) behind the diorama, solid out
  // to `soft` of it and faded to nothing at the rim, with its sun and clouds
  // scaled to fit, and the tunnel round it stays night. `floor: [none, full]`
  // is where it fades out below the ground (heights from the station's centre,
  // as fractions of the radius). Unset = the whole view.
  pocket: null,
  // A station's `gloom: { at, over }` (seconds after it lights) drags the
  // day toward this overcast look over `over` seconds: the sun goes, the
  // dome and clouds darken and the clouds swell.
  storm: {
    sky: '#4f5861',      // background/fog at full gloom
    dome: '#4b525b',     // tint multiplied over the dome gradient
    cloud: '#3e434a',    // cloud sprite colour
    cloudScale: 1.7,     // clouds swell by this factor
    sun: 0.08,           // sun light left at full gloom (fraction)
    skyLight: 0.5,       // hemisphere light left (fraction)
    skyColor: '#6a737d', // hemisphere sky at full gloom
    groundColor: '#3a3733',
  },
}
const DAY_ENABLED = typeof window === 'undefined'
  || new URLSearchParams(window.location.search).get('day') !== '0'
// Debug: /hub?station=OIL%20FIELD starts the ride just before that station's
// light strikes (its `year`, case-insensitive) instead of the first one.
const START_STATION = typeof window !== 'undefined'
  ? (new URLSearchParams(window.location.search).get('station') || '').toUpperCase()
  : ''

// Canvas textures for the daylight sky props (built once per station).
// This scene renders through the composer with no OutputPass, so nothing
// tone-maps or sRGB-encodes the frame (toneMappingExposure has no effect
// here): colours reach the screen as stored. The textures are therefore
// tagged NoColorSpace (no sRGB decode) and the sky colours set as linear,
// so the painted values are what is seen.
function makeSkyDomeTexture(zenith, horizon) {
  const canvas = document.createElement('canvas')
  canvas.width = 2
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  // The horizon sits at the station's height (v = 0.5); the camera looks
  // about level, so the visible sky is the band just above it. The haze
  // gives way to the zenith colour within that band, not at the top.
  const g = ctx.createLinearGradient(0, 0, 0, 256)
  g.addColorStop(0, zenith)
  g.addColorStop(0.3, zenith)
  g.addColorStop(0.5, horizon)
  g.addColorStop(1, horizon)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 2, 256)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.NoColorSpace
  return texture
}
function makeSunTexture() {
  // Raw RGBA like the clouds (see makeCloudTexture): a hot core, a short
  // soft edge, then a long faint corona.
  const size = 128
  const data = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2) / (size / 2)
      let alpha
      if (d < 0.28) alpha = 1
      else if (d < 0.36) alpha = 1 - (d - 0.28) / 0.08 * 0.45
      else alpha = Math.max(0, 0.55 * (1 - (d - 0.36) / 0.64))
      const warm = Math.min(d / 0.36, 1) // white core shading to a warm rim
      const o = (y * size + x) * 4
      data[o] = 255
      data[o + 1] = Math.round(252 - warm * 20)
      data[o + 2] = Math.round(240 - warm * 70)
      data[o + 3] = Math.round(alpha * 255)
    }
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat)
  texture.colorSpace = THREE.NoColorSpace
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}
// A soft cumulus: overlapping white puffs on a flatter base. `seed` varies
// the shape so a sky of a few shared textures does not repeat visibly.
// Built as raw RGBA data rather than a canvas: a translucent canvas goes
// through a premultiplied-alpha round trip on upload that WebKit turns into
// coloured noise in the low-alpha texels.
function makeCloudTexture(seed) {
  let r = seed * 9301 + 49297
  const rand = () => { r = (r * 9301 + 49297) % 233280; return r / 233280 }
  const width = 256
  const height = 128
  const puffs = []
  const count = 7 + Math.floor(rand() * 4)
  for (let i = 0; i < count; i++) {
    puffs.push({ x: 50 + rand() * 156, y: 44 + rand() * 30, radius: 22 + rand() * 26 })
  }
  const data = new Uint8Array(width * height * 4)
  for (let y = 0; y < height; y++) {
    // Row 0 is the bottom of the texture (flipY is off for data textures).
    // The underside fades out over the base band so the cloud sits flat.
    const base = Math.min(Math.max((y - 10) / 34, 0), 1)
    for (let x = 0; x < width; x++) {
      let clear = 1
      for (const puff of puffs) {
        const dx = x - puff.x
        const dy = y - puff.y
        const d = Math.sqrt(dx * dx + dy * dy) / puff.radius
        if (d >= 1) continue
        const falloff = d < 0.55 ? 1 - d * 0.6 : (1 - d) / 0.45 * 0.67
        clear *= 1 - falloff * 0.95
      }
      const alpha = (1 - clear) * base
      const o = (y * width + x) * 4
      data[o] = data[o + 1] = data[o + 2] = 255
      data[o + 3] = Math.round(Math.min(alpha, 1) * 255)
    }
  }
  const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat)
  texture.colorSpace = THREE.NoColorSpace
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}
// Seconds of dark tunnel before the first station's light strikes. The ride
// starts this far (at full speed) before that strike point rather than at
// the top of the loop, so the first stage is always seen switching on.
const LEAD_IN_SECONDS = 4
// The camera looks (and the vehicle sits) this far ahead along the track.
const LOOK_AHEAD = 1.35
const WORLD_UP = new THREE.Vector3(0, 1, 0)
// Stations: gallery entries with a `model` slow the ride as the vehicle
// passes. Distances are world units along the track.
const STATION = {
  crawl: 0.07,      // speed multiplier at the station (1 = full pace)
  hold: 0.315,      // half-width of the window held at crawl (a gallery entry's `hold` overrides it)
  approach: 3.25,   // ramp length before the hold window (slowing down)
  release: 1.35,    // ramp length after it (speeding back up)
  gaze: 0.9,        // how far the camera turns toward the station (1 = straight at it; a gallery entry's `gaze` overrides it, 0 keeps looking ahead)
  spot: 50,         // spotlight intensity (candela) once the station is lit
  spotLead: 4.9,    // the light switches on this far before the slow-down begins (entry `spotLead` overrides)
  spotRise: 0.11,   // and takes this long to come up (short = a stage light snapping on)
  spotFlash: 0.4,   // ignition overshoot (fraction above full) that settles over spotFlashLen
  spotFlashLen: 0.65,
  houseLead: 2.0,   // the tunnel lights start fading out this far before the slow-down begins
  houseFade: 2.0,   // and take this long to go dark; they return with the release ramp
}
// Length of one lap in world units, set when the track is built. Ride
// positions are lap fractions, so pacing distances convert through it.
let LAP = 1
const frac = (units) => units / LAP
// Debug: /hub?spothelper=1 draws each station spotlight's cone and exposes
// the lights and STATION constants as window.__hubStation for live tuning.
const SPOT_HELPER = typeof window !== 'undefined'
  && new URLSearchParams(window.location.search).get('spothelper') === '1'

// Where a station's light strikes, relative to the station (negative =
// before it). Never before the previous stage has gone dark, so only one
// stage is ever lit; `stations` must be sorted by u.
function strikeOffset(index, stations) {
  const s = stations[index]
  const lead = -frac(s.hold + STATION.approach + s.spotLead)
  if (stations.length < 2) return lead
  const prev = stations[(index + stations.length - 1) % stations.length]
  // Measured backward from this station, so it is always in (-1, 0].
  let prevDark = prev.u + frac(prev.hold + STATION.release) - s.u
  prevDark = ((prevDark % 1) + 1) % 1 - 1
  return Math.max(lead, prevDark)
}

// Spotlight level for a station: snaps on at the strike point, holds
// through the pass, then fades with the release ramp.
function spotWeight(u, station, on = -frac(station.hold + STATION.approach + station.spotLead)) {
  let d = u - station.u
  d -= Math.round(d)
  if (d >= 0) return stationWeight(u, station)
  if (d < on) return 0
  const x = STATION.spotRise > 0 ? Math.min((d - on) / frac(STATION.spotRise), 1) : 1
  const rise = x * x * (3 - 2 * x)
  // Lamp strike: overshoot on ignition, decaying to the held level.
  const f = STATION.spotFlashLen > 0 ? Math.min((d - on) / frac(STATION.spotFlashLen), 1) : 1
  return rise * (1 + STATION.spotFlash * (1 - f))
}

// Daylight level for a daylight station: comes up over `dawn` units from
// the strike point (a sunrise, not a lamp), holds through the pass and
// fades with the release ramp, so night returns before the next station.
function daylightWeight(u, station, on) {
  let d = u - station.u
  d -= Math.round(d)
  if (d >= 0) return stationWeight(u, station)
  const dawn = station.daylight.dawn ?? DAYLIGHT.dawn
  // The dawn may start later than the strike, but always completes by the station.
  const start = Math.min(on + frac(station.daylight.dawnDelay ?? DAYLIGHT.dawnDelay), -frac(dawn))
  if (d < start) return 0
  const x = dawn > 0 ? Math.min((d - start) / frac(dawn), 1) : 1
  return x * x * (3 - 2 * x)
}

// One station's influence at ride position `u` (0..1, wrapping): 1 within
// the hold window, smoothstepped to 0 over the approach ramp before it and
// the release ramp after it.
function stationWeight(u, station) {
  return windowWeight(u, station, station.hold, STATION.approach, station.hold, STATION.release)
}
// 1 within `before`..`after` units of the station, smoothstepped to 0 over
// the ramps outside those edges (world units; the before side is approaching).
function windowWeight(u, station, before, beforeRamp, after, afterRamp) {
  let d = u - station.u
  d -= Math.round(d) // wrap to -0.5..0.5; negative = still approaching
  const edge = frac(d < 0 ? before : after)
  const ramp = frac(d < 0 ? beforeRamp : afterRamp)
  const x = Math.min(Math.max((Math.abs(d) - edge) / ramp, 0), 1)
  return 1 - x * x * (3 - 2 * x)
}
// House-light fade: like the slow-down window but opening houseLead units
// earlier (fading over houseFade) and closing with the same release ramp.
function houseWeight(u, stations) {
  const lead = STATION.approach + STATION.houseLead - STATION.houseFade
  let weight = 0
  for (const s of stations) {
    weight = Math.max(weight, windowWeight(u, s, s.hold + lead, STATION.houseFade, s.hold, STATION.release))
  }
  return weight
}

// The strongest station at `u` and its weight, for pacing and the gaze.
function stationAt(u, stations) {
  let best = null
  let weight = 0
  for (const s of stations) {
    const w = stationWeight(u, s)
    if (w > weight) { weight = w; best = s }
  }
  return { station: best, weight }
}

// Speed multiplier: 1 on open track, STATION.crawl at a station.
function rideSpeedAt(u, stations) {
  return 1 - (1 - STATION.crawl) * stationAt(u, stations).weight
}

// Candle flames for dioramas: any node named Flame_Empty* in a station's
// glTF gets a small flickering flame (the shrine's votive shader, trimmed).
// Height is in world units so it reads the same at every station scale.
const FLAME = {
  height: 0.03,     // world height of a flame (the dioramas are ~3.5 wide)
  intensity: 1.2,   // colour multiplier; the full-frame bloom adds the glow
  speed: 0.2,      // flicker rate (the shrine votives run at 3)
  prefix: /^Flame_Empty/i,
  // Flames authored in Blender (meshes named "Candle flame …") are hidden so
  // every station uses the same shader flames and the knobs above apply.
  authored: /^Candle flame/i,
}
const flameUniforms = { uTime: { value: 0 } }

// Teardrop profile, 0.6 tall with its base at y = -0.1 (the shader maps
// that range to 0..1), bulging low and tapering to a point.
function createFlameGeometry() {
  const points = []
  const steps = 10
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const r = 0.2 * Math.sin(Math.PI * Math.pow(t, 0.6)) * (1 - t * 0.35)
    points.push(new THREE.Vector2(Math.max(r, 0.0001), -0.1 + 0.6 * t))
  }
  return new THREE.LatheGeometry(points, 8)
}

function createFlameMaterial(phase) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: flameUniforms.uTime,
      uPhase: { value: phase },
      uSpeed: { value: FLAME.speed },
      uIntensity: { value: FLAME.intensity },
    },
    vertexShader: `
      uniform float uTime;
      uniform float uPhase;
      uniform float uSpeed;
      varying float vHeight;
      void main() {
        vec3 pos = position;
        vHeight = clamp((pos.y + 0.1) / 0.6, 0.0, 1.0);
        float ft = uTime * uSpeed + uPhase;
        pos.x += (sin(ft * 1.5) * 0.06 * vHeight + sin(ft * 2.3) * 0.03) * vHeight;
        pos.z += cos(ft * 1.8) * 0.02 * vHeight * vHeight;
        pos.y += (sin(ft * 2.0) * 0.02 + sin(ft * 3.7) * 0.02 * vHeight) * vHeight;
        pos.y *= 1.0 + sin(ft * 2.5) * 0.1 * vHeight;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uPhase;
      uniform float uSpeed;
      uniform float uIntensity;
      varying float vHeight;
      void main() {
        float time = uTime * uSpeed + uPhase;
        vec3 inner = vec3(1.0, 0.95, 0.8);
        vec3 mid = vec3(1.0, 0.55, 0.05);
        vec3 outer = vec3(1.0, 0.25, 0.0);
        vec3 color = vHeight < 0.3 ? mix(inner, mid, vHeight / 0.3)
                   : vHeight < 0.7 ? mix(mid, outer, (vHeight - 0.3) / 0.4)
                   : mix(outer, vec3(1.0, 0.8, 0.0), (vHeight - 0.7) / 0.3);
        float flicker = sin(time * 4.0) * 0.25 + sin(time * 9.0) * 0.15 + 1.0;
        float alpha = (1.0 - vHeight * 0.5) * (0.8 + flicker * 0.2);
        gl_FragColor = vec4(color * uIntensity * flicker, alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
    fog: false,
  })
}

// Parent a flame to every Flame_Empty under `model`, scaled so each stands
// FLAME.height tall in world units whatever the empty's own scale.
function addStationFlames(model, geometry, track) {
  const empties = []
  model.traverse((node) => { if (FLAME.prefix.test(node.name)) empties.push(node) })
  model.updateMatrixWorld(true)
  const worldScale = new THREE.Vector3()
  empties.forEach((empty, i) => {
    const material = createFlameMaterial(i * 1.7)
    const flame = new THREE.Mesh(geometry, material)
    flame.name = 'StationFlame'
    flame.frustumCulled = false
    empty.getWorldScale(worldScale)
    // The lathe profile is 0.6 tall, so this makes the flame FLAME.height
    // world units tall regardless of the empty's inherited scale.
    flame.scale.setScalar(FLAME.height / 0.6 / Math.max(worldScale.y, 1e-6))
    flame.position.y = 0.1 * flame.scale.y // base of the profile sits on the empty
    empty.add(flame)
    track.materials.push(material)
  })
  return empties.length
}
// Scales the control points' height so the climbs and drops are gentler
// for the car (1 is the original tunnel).
const VERTICAL_SCALE = 0.75
// Length of the low rider in world units; the road is about 0.48 wide.
const CAR_LENGTH = 0.42

// /hub camera defaults. Players can switch between inside and behind views.
// Distances are in scene units relative to the cart: +Y up, +Z forward.
const COASTER_POV = {
  mode: 'inside',
  eyeHeight: 0.29,
  seatOffset: 0.06, // Negative moves toward the back of the cart.
  fov: 65, // Larger values give a wider view from the seat.
}

// Custom scanline shader
const ScanlineShader = {
  uniforms: {
    tDiffuse: { value: null },
    time: { value: 0 },
    intensity: { value: 0.2 }  // Reduced from 0.5 for more subtle effect
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float time;
    uniform float intensity;
    varying vec2 vUv;
    
    void main() {
      vec4 color = texture2D(tDiffuse, vUv);
      
      // Create scanlines
      float scanline = sin(vUv.y * 98.0 * 3.14159 * 2.0 + time * 0.5);  // Increased from 72 to 144 for finer lines
      scanline = abs(scanline);
      scanline = pow(scanline, 3.0);  // Increased from 2.0 to 3.0 for sharper/thinner lines
      
      // Apply scanline effect
      color.rgb *= mix(1.0, scanline, intensity);
      
      gl_FragColor = color;
    }
  `
}

// GLTFLoader plugin: an export can list a texture whose picture was never
// written (Blender does this for images it cannot save), and one is enough to
// fail the whole model. Materials simply go without those.
function gltfSkipEmptyTextures(parser) {
  const { textures = [], materials = [] } = parser.json
  const empty = new Set()
  textures.forEach((texture, i) => {
    const sources = [texture, ...Object.values(texture.extensions ?? {})]
    if (!sources.some((s) => s?.source !== undefined)) empty.add(i)
  })
  if (empty.size) {
    const prune = (node) => {
      for (const [key, value] of Object.entries(node)) {
        if (!value || typeof value !== 'object') continue
        if (/texture$/i.test(key) && empty.has(value.index)) delete node[key]
        else prune(value)
      }
    }
    materials.forEach(prune)
    console.warn(`Model has ${empty.size} textures with no picture; skipped.`)
  }
  return { name: 'skip_empty_textures' }
}

// Drop a clip's tracks that target nodes outside `rootName`'s hierarchy
// (an NLA export can carry a second rig's bones in its rest pose).
function restrictClip(clip, model, rootName) {
  const root = model.getObjectByName(rootName)
  if (!root) { console.warn(`Clip ${clip.name}: node ${rootName} not found`); return }
  const inside = new Set()
  root.traverse((node) => { inside.add(node.name); if (node.uuid) inside.add(node.uuid) })
  clip.tracks = clip.tracks.filter((track) => {
    try {
      return inside.has(THREE.PropertyBinding.parseTrackName(track.name).nodeName)
    } catch (e) {
      return true // unparseable name: leave the track alone
    }
  })
  clip.resetDuration()
}

// Every `every` loops of `main`, cross-fade to one pass of `clip` and back.
// Both actions share the entry's mixer, so they blend on the same rig.
function attachInterlude(entry, main, clip, { every = 10, fade = 0.25 }) {
  const { mixer } = entry
  const interlude = mixer.clipAction(clip).setLoop(THREE.LoopOnce, 1)
  interlude.clampWhenFinished = true // hold the last pose while fading back
  let loops = 0
  let playing = false
  mixer.addEventListener('loop', (e) => {
    if (e.action !== main || playing || ++loops < every) return
    loops = 0
    playing = true
    interlude.reset().play()
    main.crossFadeTo(interlude, fade, false)
  })
  mixer.addEventListener('finished', (e) => {
    if (e.action !== interlude) return
    playing = false
    main.reset().play()
    interlude.crossFadeTo(main, fade, false)
  })
  // Each time the station is revealed it starts on the main loop again.
  entry.restart = () => {
    loops = 0
    playing = false
    interlude.stop()
    main.reset().play()
  }
}

const _gusherCam = new THREE.Vector3()
const _gusherPos = new THREE.Vector3()
const _gloomColor = new THREE.Color()
const _hum = new THREE.Vector3()

// The omen reveal (a gallery entry's `omens`): a lightning flash, then each
// hidden node springs up out of the ground in turn, farthest from the cart
// first, flaring red as it lands. Times in seconds.
const OMENS = {
  flashSky: 2.4,      // sky brightness at the flash's peak (over 1 blooms)
  flashLight: 3,      // extra sky/sun light at the peak
  first: 0.12,        // the first strike's length
  second: [0.2, 0.3, 0.75], // the second strike: starts, lasts, peak (0..1)
  lead: 0.15,         // the first sign starts this long into the flash
  stagger: 0.09,      // each next sign starts this much later
  rise: 0.55,         // a sign's spring up
  overshoot: 2.2,     // how far past full height the spring throws it
  glow: '#ff1a10',    // the flare's colour
  glowPeak: 4,        // its emissive intensity as the sign lands (bloom starts near 1.8)
  glowFade: 1.6,      // and how long it takes to die away
}
// Traffic round a block (a gallery entry's `traffic`). Each vehicle is
// re-parented under a pivot at the middle of its footprint (so it turns about
// its centre) and each wheel under a pivot at its hub (so it spins in place).
// The vehicles' fronts are their local -Z (the asset pack's convention).
function buildTraffic(model, cfg) {
  const loop = roundedPath(cfg.loop, cfg.radius, { closed: true })
  // Measure in the model's own space. Re-parenting (attach) refreshes the
  // world matrices of everything above, so take them fresh now and convert
  // every measurement back through the model, or later vehicles would be
  // placed in a different space from the first.
  model.updateWorldMatrix(true, true)
  const toModel = new THREE.Matrix4().copy(model.matrixWorld).invert()
  const box = new THREE.Box3(), centre = new THREE.Vector3()
  const found = []
  model.traverse((child) => { if (child.name.includes(cfg.match) && child.parent === model) found.push(child) })
  const angle = (v) => Math.atan2(-v.z, v.x) // a rotation about +Y adds to this
  const cars = found.map((node) => {
    box.setFromObject(node).applyMatrix4(toModel)
    box.getCenter(centre)
    const pivot = new THREE.Group()
    pivot.name = `${node.name}_Drive`
    model.add(pivot)
    pivot.position.set(centre.x, 0, centre.z)
    pivot.updateMatrixWorld(true)
    pivot.attach(node)
    const front = new THREE.Vector3(0, 0, -1).applyQuaternion(node.quaternion).setY(0).normalize()
    const wheels = []
    node.children.filter((c) => /wheel/i.test(c.name)).forEach((wheel) => {
      box.setFromObject(wheel)
      const hub = node.worldToLocal(box.getCenter(new THREE.Vector3())) // world to the vehicle's own space
      const size = box.applyMatrix4(toModel).getSize(new THREE.Vector3()) // model units, like the speed
      const spin = new THREE.Group()
      spin.name = `${wheel.name}_Spin`
      node.add(spin)
      spin.position.copy(hub)
      spin.updateMatrixWorld(true)
      spin.attach(wheel)
      wheels.push({ spin, radius: Math.max(size.y / 2, 0.05) })
    })
    // Where it was parked, as a distance round the block.
    let best = 0, bestD = Infinity
    for (let s = 0; s < loop.length; s += 1) {
      const d = loop.at(s).point.distanceToSquared(pivot.position)
      if (d < bestD) { bestD = d; best = s }
    }
    return { pivot, wheels, home: best, base: angle(front), front, start: 0, s: 0, rolled: 0, way: 1 }
  })
  // In the order they were parked, alternate directions (`both`), then
  // spread each direction's vehicles evenly round the block.
  cars.sort((a, b) => a.home - b.home)
  cars.forEach((car, i) => { car.way = cfg.both && i % 2 ? -1 : 1 })
  for (const way of [1, -1]) {
    const group = cars.filter((car) => car.way === way)
    group.forEach((car, i) => { car.start = group[0].home + (i * loop.length) / group.length })
  }
  const yieldAt = cfg.yield ? new THREE.Vector3(cfg.yield.at[0], 0, cfg.yield.at[1]) : null
  return {
    cfg, loop, cars, model, yieldAt,
    point: new THREE.Vector3(), dir: new THREE.Vector3(), next: new THREE.Vector3(), cart: new THREE.Vector3(),
    last: Infinity,
  }
}
// Speed factor at distance `s` round the block: down to `cornerSpeed` through
// each turn, easing over `brake` model units either side. Every vehicle
// shares it, so none can catch the one ahead.
function trafficPace(traffic, s) {
  const { cfg, loop } = traffic
  const half = (Math.PI / 4) * cfg.radius // half a quarter turn
  const brake = cfg.brake ?? 12
  let factor = 1
  for (const at of loop.cornerAt) {
    if (at == null) continue
    let d = Math.abs((((s - at) % loop.length) + loop.length) % loop.length)
    d = Math.min(d, loop.length - d)
    const x = Math.min(Math.max((d - half) / brake, 0), 1)
    factor = Math.min(factor, (cfg.cornerSpeed ?? 0.5) + (1 - (cfg.cornerSpeed ?? 0.5)) * x * x * (3 - 2 * x))
  }
  return factor
}
// Where a vehicle at `s` going `way` sits in its lane (to the right of travel).
function lanePoint(traffic, s, way, out, travel) {
  const { cfg, loop, dir } = traffic
  loop.at(s, out, dir)
  travel.copy(dir).multiplyScalar(way)
  return out.set(out.x - travel.z * cfg.lane, 0, out.z + travel.x * cfg.lane)
}
function driveTraffic(traffic, time, camera) {
  const { cfg, loop, cars, point, next, cart, yieldAt } = traffic
  const travel = traffic.travel ?? (traffic.travel = new THREE.Vector3())
  // The station's clock restarts on each pass: put everyone back.
  if (time < traffic.last) for (const car of cars) { car.s = car.start; car.rolled = 0 }
  const dt = Math.max(time - (Number.isFinite(traffic.last) ? traffic.last : time), 0)
  traffic.last = time
  // The cart, in the model's space, for the give-way at `yield`.
  const cartNear = yieldAt && camera
    && traffic.model.worldToLocal(cart.copy(camera.position)).setY(0).distanceTo(yieldAt) < cfg.yield.cart
  const L = loop.length
  const ahead = (from, to, way) => ((((to - from) * way) % L) + L) % L // distance along travel
  for (const car of cars) {
    let step = cfg.speed * trafficPace(traffic, car.s) * dt
    // Keep a gap to the next vehicle going the same way.
    for (const other of cars) {
      if (other === car || other.way !== car.way) continue
      step = Math.min(step, Math.max(ahead(car.s, other.s, car.way) - (cfg.gap ?? 16), 0))
    }
    // Give way: a vehicle that `yield.ways` applies to waits outside the
    // give-way circle while the cart is in its turn; one already in it clears.
    if (cartNear && cfg.yield.ways.includes(car.way) && step > 0) {
      const now = lanePoint(traffic, car.s, car.way, point, travel).distanceTo(yieldAt)
      const then = lanePoint(traffic, car.s + step * car.way, car.way, next, travel).distanceTo(yieldAt)
      if (now >= cfg.yield.radius && then < cfg.yield.radius) step = 0
    }
    car.s += step * car.way
    car.rolled += step
    lanePoint(traffic, car.s, car.way, point, travel)
    car.pivot.position.set(point.x, car.pivot.position.y, point.z)
    car.pivot.rotation.y = Math.atan2(-travel.z, travel.x) - car.base
    for (const { spin, radius } of car.wheels) spin.rotation.x = -car.rolled / radius
  }
}

// House lights `time` seconds after the station lit: off by day, up warm
// with the storm, then each house flickers and goes dark at its offAt.
function setHouseLights({ cfg, houses }, time) {
  const x = Math.min(Math.max((time - cfg.on.at) / Math.max(cfg.on.over, 0.01), 0), 1)
  const up = x * x * (3 - 2 * x)
  for (const house of houses) {
    let level = up
    const toOff = house.offAt - time
    if (toOff <= 0) level = 0
    else if (toOff < cfg.off.flicker) {
      // Stutter in 60 ms steps, dropping out more often near the end.
      const step = Math.floor((time + house.seed) / 0.06)
      const noise = (Math.sin(step * 12.9898 + house.seed * 78.233) * 43758.5453) % 1
      level *= Math.abs(noise) > toOff / cfg.off.flicker * 0.9 ? 0.05 : 1
    }
    for (const m of house.materials) m.emissiveIntensity = cfg.intensity * level
  }
}
function hideOmens(omens) {
  omens.start = null
  for (const sign of omens.signs) {
    sign.pivot.visible = false
    sign.pivot.scale.set(1, 1, 1)
    for (const m of sign.materials) m.emissiveIntensity = 0
  }
}
// Order the wave from the far end of the street toward the cart.
function startOmens(omens, time, camera) {
  omens.start = time
  const at = new THREE.Vector3()
  const order = omens.signs.map((sign) => ({ sign, d: camera ? sign.pivot.getWorldPosition(at).distanceTo(camera.position) : 0 }))
  order.sort((a, b) => b.d - a.d)
  order.forEach(({ sign }, i) => { sign.delay = OMENS.lead + i * OMENS.stagger })
}
// Pose the signs `elapsed` seconds into the reveal; returns the flash (0..1).
function revealOmens(omens, elapsed) {
  const c1 = OMENS.overshoot, c3 = c1 + 1
  for (const sign of omens.signs) {
    const p = (elapsed - sign.delay) / OMENS.rise
    sign.pivot.visible = p > 0
    if (p <= 0) continue
    const x = Math.min(p, 1) - 1 // ease-out-back: past full height, then back
    sign.pivot.scale.set(1, Math.max(1 + c3 * x * x * x + c1 * x * x, 0.001), 1)
    const q = Math.min((elapsed - sign.delay - OMENS.rise * 0.6) / OMENS.glowFade, 1)
    const glow = q < 0 ? Math.min(p / 0.6, 1) : (1 - q) * (1 - q)
    for (const m of sign.materials) m.emissiveIntensity = OMENS.glowPeak * glow
  }
  const pulse = (t, start, len, peak) => {
    const x = (t - start) / len
    return x < 0 || x > 1 ? 0 : peak * (1 - x) * (1 - x)
  }
  const [s2, l2, k2] = OMENS.second
  return Math.max(pulse(elapsed, 0, OMENS.first, 1), pulse(elapsed, s2, l2, k2))
}

// A scripted station (entry `sequence`), timed in seconds after the station
// lights, advanced like the mixers (a paused ride still plays it out):
//   idle                 the rig's looping clip from the reveal
//   tremor: { at, for }  the diorama shivers in place, building over `for` seconds
//   shake: { at, for }   the camera trembles, building over `for` seconds
//   erupt: { at, rise, delay }  the gusher column rises over `rise`; `delay`
//                        later the celebration starts
//   then: [steps]        each a clip name or { name, times, reverse, for }:
//                        played `times` through (default once), backwards
//                        with `reverse`, or for `for` seconds (a timed idle);
//                        crossfaded in turn, then back to idle
// Returns a mixer entry for FloatingGallery.mixers: `restart` resets it on
// each reveal, `tick` runs the timeline, `shake` is read by the frame loop.
// A cast: several characters in one export, each with its own clips (an
// NLA track per character), played as a list of beats. A beat names the
// clip each character plays; it lasts `times` loops of its first clip (or
// `for` seconds), and the last beat holds until the station goes dark. A
// clip named in two beats in a row keeps playing through the change; the
// rest cross-fade over `fade` seconds. Everything runs on one mixer, so
// clips that start in the same beat stay frame-locked: give a partner clip
// `syncTo` and it is stretched to the other's length so their loops line up
// (a handshake). Clips missing from the export are skipped with a warning.
// Characters who do not act together can each have their own list instead:
// `parts: [{ beats, loop }, …]`, run side by side; `loop` starts a list over
// after its last beat rather than holding it.
function buildCast(info, model, animations, root) {
  const cast = info.cast
  const byName = (name) => animations.find((clip) => clip.name === name)
  const mixer = new THREE.AnimationMixer(model)
  mixer.timeScale = info.animationSpeed ?? 1
  const fade = cast.fade ?? 0.4
  const buildBeats = (list) => list.map((beat) => {
    const actions = []
    for (const item of beat.play) {
      const { name, syncTo } = typeof item === 'string' ? { name: item } : item
      const clip = byName(name)
      if (!clip) { console.warn(`Station ${info.year}: cast clip not found: ${name} (shipped: ${animations.map((c) => c.name).join(', ')})`); continue }
      if (syncTo) {
        const other = byName(syncTo)
        if (other) clip.duration = other.duration
      }
      actions.push(mixer.clipAction(clip).setLoop(THREE.LoopRepeat, Infinity))
    }
    const lead = actions[0]
    const length = beat.for ?? (lead ? (beat.times ?? 1) * lead.getClip().duration : 0)
    return { actions, length }
  }).filter((beat) => beat.actions.length)
  const parts = (cast.parts ?? [{ beats: cast.beats }]).map((part) => ({
    beats: buildBeats(part.beats), loop: Boolean(part.loop), index: -1, endsAt: Infinity,
  }))
  const entry = { mixer, root, delay: 0, delayRemaining: 0, wasVisible: false, restart: null, tick: null, shake: 0 }
  let time = 0 // clip seconds (mixer time), as is each part's `endsAt`
  const enter = (part, i) => {
    const { beats, index } = part
    const prev = beats[index]?.actions ?? []
    const next = beats[i].actions
    for (const action of prev) if (!next.includes(action)) action.fadeOut(fade)
    for (const action of next) {
      if (prev.includes(action)) continue
      action.reset().play()
      if (index >= 0) action.fadeIn(fade)
    }
    part.index = i
    const holds = beats.length < 2 || (!part.loop && i === beats.length - 1)
    part.endsAt = holds || !(beats[i].length > 0) ? Infinity : time + beats[i].length
  }
  entry.restart = () => {
    mixer.stopAllAction()
    time = 0
    for (const part of parts) {
      part.index = -1
      part.endsAt = Infinity
      if (part.beats.length) enter(part, 0)
    }
  }
  entry.tick = (dt) => {
    time += dt * mixer.timeScale
    for (const part of parts) {
      while (time >= part.endsAt) enter(part, (part.index + 1) % part.beats.length)
    }
  }
  return entry
}

// Oil splats round a gusher (`gusher.splats`): glossy black blobs laid on
// the named ground mesh, each dropped onto its surface and tilted to its
// slope, then shown one by one after the eruption (see setSplats). Sizes and
// distances are model units. `sink` collects geometries, materials and
// textures for disposal.
function makeSplatTexture(seed) {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const g = canvas.getContext('2d')
  let r = seed
  const rand = () => { r = (r * 9301 + 49297) % 233280; return r / 233280 }
  g.fillStyle = '#fff'
  const blob = (x, y, radius) => { g.beginPath(); g.arc(x, y, radius, 0, Math.PI * 2); g.fill() }
  blob(64, 64, 26 + rand() * 8)                     // the pool
  for (let i = 0; i < 7; i++) {                      // lobes
    const a = rand() * Math.PI * 2, d = 14 + rand() * 18
    blob(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 8 + rand() * 12)
  }
  for (let i = 0; i < 9; i++) {                      // flung drops
    const a = rand() * Math.PI * 2, d = 40 + rand() * 20
    blob(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 1.5 + rand() * 3.5)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.NoColorSpace
  return texture
}
function buildSplats(model, centre, cfg, sink) {
  const ground = model.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(cfg.ground))
  if (!ground) { console.warn(`Oil splats: ground mesh not found: ${cfg.ground}`); return null }
  model.updateWorldMatrix(true, true)
  const textures = [11, 29, 47].map(makeSplatTexture)
  const materials = textures.map((alphaMap) => new THREE.MeshStandardMaterial({
    color: 0x050403, roughness: 0.12, metalness: 0.1, alphaMap, transparent: true,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: false,
  }))
  const geometry = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2) // lies flat, facing +Y
  sink.geometries.push(geometry)
  sink.materials.push(...materials)
  sink.textures.push(...textures)
  const raycaster = new THREE.Raycaster()
  const down = new THREE.Vector3(0, -1, 0)
  const toModel = new THREE.Matrix4().copy(model.matrixWorld).invert()
  const keepOut = cfg.keepOut // [minX, minZ, maxX, maxZ]: under the derrick's deck
  let r = cfg.seed ?? 5
  const rand = () => { r = (r * 9301 + 49297) % 233280; return r / 233280 }
  const items = []
  for (let tries = 0; items.length < cfg.count && tries < cfg.count * 20; tries++) {
    // Denser near the well: distance eased toward `near`.
    const a = rand() * Math.PI * 2
    const d = cfg.near + (cfg.far - cfg.near) * rand() * rand()
    const x = centre.x + Math.cos(a) * d, z = centre.z + Math.sin(a) * d
    if (keepOut && x > keepOut[0] && x < keepOut[2] && z > keepOut[1] && z < keepOut[3]) continue
    const from = new THREE.Vector3(x, 5, z).applyMatrix4(model.matrixWorld)
    raycaster.set(from, down.clone().transformDirection(model.matrixWorld))
    const hit = raycaster.intersectObject(ground, false)[0]
    if (!hit) continue
    const point = hit.point.clone().applyMatrix4(toModel)
    const normal = hit.face.normal.clone().transformDirection(ground.matrixWorld).transformDirection(toModel)
    if (normal.y < 0.6) continue // too steep: the dune's side
    const mesh = new THREE.Mesh(geometry, materials[items.length % materials.length])
    mesh.name = 'OilSplat'
    mesh.position.copy(point).addScaledVector(normal, 0.002)
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal)
    mesh.rotateY(rand() * Math.PI * 2)
    mesh.renderOrder = 5
    mesh.visible = false
    model.add(mesh)
    const size = cfg.size[0] + (cfg.size[1] - cfg.size[0]) * rand()
    items.push({ mesh, size, at: cfg.start + items.length * cfg.every + rand() * cfg.every })
  }
  return { items, grow: cfg.grow ?? 0.35 }
}
// Pose the splats `elapsed` seconds after the eruption (negative hides them).
function setSplats(splats, elapsed) {
  for (const { mesh, size, at } of splats.items) {
    const p = (elapsed - at) / splats.grow
    mesh.visible = p > 0
    if (p <= 0) continue
    const x = Math.min(p, 1)
    const spread = 1 - (1 - x) * (1 - x) * (1 - x) // lands fast, spreads out
    mesh.scale.setScalar(size * Math.max(spread, 0.01))
  }
}

// Living eyes (entry `eyes`): eye bones that dart about and a lid shape key
// that blinks, at random, over whatever clip is playing. The bones point
// forward (+Y) with +Z up, so Z turns them side to side and X up and down.
// The lids rest at the shape key's exported value. Applied after the mixers,
// from the bones' rest pose, because the clips carry (still) eye tracks too.
const _eyeTurn = new THREE.Quaternion()
const _eyeEuler = new THREE.Euler()
function buildEyes(info, model, root) {
  const cfg = info.eyes
  const bones = []
  for (const name of cfg.bones) {
    const bone = model.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(name))
    if (bone) bones.push({ bone, rest: bone.quaternion.clone() })
    else console.warn(`Station ${info.year}: eye bone not found: ${name}`)
  }
  const lids = []
  model.traverse((child) => {
    const index = child.morphTargetDictionary?.[cfg.morph]
    if (index !== undefined) lids.push({ mesh: child, index, rest: child.morphTargetInfluences[index] })
  })
  if (!lids.length) console.warn(`Station ${info.year}: lid shape key not found: ${cfg.morph}`)
  const between = ([a, b]) => a + Math.random() * (b - a)
  const CLOSE = 0.07, SHUT = 0.04, OPEN = 0.13 // one blink, in seconds
  let yaw = 0, pitch = 0, toYaw = 0, toPitch = 0
  let nextGlance = between(cfg.glance)
  let nextBlink = between(cfg.blink)
  let blinkTime = Infinity // seconds into the current blink
  const update = (dt) => {
    nextGlance -= dt
    if (nextGlance <= 0) {
      nextGlance = between(cfg.glance)
      const home = Math.random() < 0.3 // now and then, straight ahead again
      toYaw = home ? 0 : (Math.random() * 2 - 1) * cfg.yaw
      toPitch = home ? 0 : -cfg.down + Math.random() * (cfg.up + cfg.down)
    }
    // Eyes flick to a new target rather than drift.
    const k = 1 - Math.exp(-dt * 28)
    yaw += (toYaw - yaw) * k
    pitch += (toPitch - pitch) * k
    _eyeTurn.setFromEuler(_eyeEuler.set(THREE.MathUtils.degToRad(pitch), 0, THREE.MathUtils.degToRad(yaw)))
    for (const { bone, rest } of bones) bone.quaternion.copy(rest).multiply(_eyeTurn)

    nextBlink -= dt
    blinkTime += dt
    if (nextBlink <= 0) {
      blinkTime = 0
      nextBlink = Math.random() < 0.2 ? 0.32 : between(cfg.blink) // one in five is a double
    }
    const shut = blinkTime < CLOSE ? blinkTime / CLOSE
      : blinkTime < CLOSE + SHUT ? 1
        : Math.max(1 - (blinkTime - CLOSE - SHUT) / OPEN, 0)
    for (const { mesh, index, rest } of lids) {
      const open = rest + (pitch < 0 ? 0.12 * (-pitch / cfg.down) : 0) // lids follow a downward look
      mesh.morphTargetInfluences[index] = open + (1 - open) * shut
    }
  }
  return { root, update }
}

// Ticker tape print: symbols on the upper line, falling prices on the lower,
// as the real machines set them. Tiles along its length.
function makeTickerTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 64
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#efe3c6'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = '#1d1a16'
  ctx.textBaseline = 'middle'
  ctx.font = 'bold 30px "Courier New", monospace'
  const quotes = [
    ['X', '205 1/2'], ['GE', '315'], ['R', '68 3/4'], ['T', '272'], ['GM', '57 1/2'], ['MW', '83'],
    ['X', '202'], ['A', '262 1/4'], ['R', '58'], ['GE', '308'], ['T', '265 1/2'], ['MW', '65'],
    ['GM', '53'], ['X', '193 1/2'], ['R', '44 1/2'], ['GE', '283'],
  ]
  let x = 8
  for (const [symbol, price] of quotes) {
    ctx.fillText(symbol, x, 18)
    x += ctx.measureText(symbol).width + 2
    ctx.fillText(price, x, 47)
    x += ctx.measureText(price).width + 10
    if (x > canvas.width - 130) break
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = THREE.RepeatWrapping
  texture.anisotropy = 8
  return texture
}

// A working stock ticker (entry `ticker`). The modelled strip of paper gives
// the curve out of the machine; it is replaced by a ribbon that starts at the
// same length and grows as it prints, in chattering bursts: down to the floor,
// then out across it in loose folds. The print is fixed to the paper, so it
// travels with it. Mesh axes: x across the tape, +y out of the machine, -z up,
// with the floor at z = 0. Each reveal starts from the modelled length again.
function buildTicker(info, node, model, root, sink) {
  const cfg = info.ticker
  const source = model.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(node))
  if (!source?.isMesh) { console.warn(`Station ${info.year}: ticker paper not found: ${node}`); return null }
  // The strip's cross-sections, in order from the machine's mouth (its
  // highest end) by nearest neighbour; UV seams repeat some of them.
  const position = source.geometry.attributes.position
  const left = []
  let halfWidth = 0
  for (let i = 0; i < position.count; i++) {
    const [y, z] = [position.getY(i), position.getZ(i)]
    halfWidth = Math.max(halfWidth, Math.abs(position.getX(i)))
    if (!left.some((p) => Math.hypot(p.y - y, p.z - z) < 0.05)) left.push({ x: 0, y, z, wx: 1, wy: 0 })
  }
  left.sort((a, b) => a.z - b.z || a.y - b.y)
  const path = [left.shift()]
  while (left.length) {
    const at = path[path.length - 1]
    left.sort((a, b) => Math.hypot(a.y - at.y, a.z - at.z) - Math.hypot(b.y - at.y, b.z - at.z))
    path.push(left.shift())
  }
  for (let i = 0; i < path.length; i++) {
    path[i].s = i ? path[i - 1].s + Math.hypot(path[i].y - path[i - 1].y, path[i].z - path[i - 1].z) : 0
  }
  const tip = path[path.length - 1]
  const startLength = tip.s
  // Carry the path on: straight down, a bend, then folds along the floor.
  const BEND = 4
  const LIFT = 1.2 // clear of the floor and the loose notes on it
  const add = (x, y, z, wx = 1, wy = 0) => {
    const last = path[path.length - 1]
    path.push({ x, y, z, wx, wy, s: last.s + Math.hypot(x - last.x, y - last.y, z - last.z) })
  }
  add(0, tip.y, -LIFT - BEND)
  const floorAt = path[path.length - 1].s
  for (let i = 1; i <= 6; i++) {
    const a = (i / 6) * Math.PI / 2
    add(0, tip.y + BEND * (1 - Math.cos(a)), -LIFT - BEND * (1 - Math.sin(a)))
  }
  let fx = 0
  let fy = tip.y + BEND
  for (let d = 1; d <= 170; d++) {
    const heading = 1.9 * Math.sin(d / 11)
    fx += Math.sin(heading)
    fy += Math.cos(heading)
    const hump = 2.4 * Math.sin(d / 5.3) ** 2 * Math.min(d / 8, 1)
    add(fx, fy, -LIFT - hump, Math.cos(heading), -Math.sin(heading))
  }
  const fullLength = path[path.length - 1].s

  const ROWS = 180
  const TILE = 2048 / 64 * halfWidth * 2 // paper length of one texture tile
  const geometry = new THREE.BufferGeometry()
  const points = new THREE.Float32BufferAttribute(new Float32Array(ROWS * 6), 3).setUsage(THREE.DynamicDrawUsage)
  const uvs = new THREE.Float32BufferAttribute(new Float32Array(ROWS * 4), 2).setUsage(THREE.DynamicDrawUsage)
  geometry.setAttribute('position', points)
  geometry.setAttribute('uv', uvs)
  const index = []
  for (let i = 0; i < ROWS - 1; i++) {
    const a = i * 2
    index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3)
  }
  geometry.setIndex(index)
  const texture = makeTickerTexture()
  const material = new THREE.MeshStandardMaterial({ map: texture, side: THREE.DoubleSide, roughness: 1, metalness: 0, fog: false })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.name = 'TickerTape'
  mesh.frustumCulled = false
  mesh.position.copy(source.position)
  mesh.quaternion.copy(source.quaternion)
  mesh.scale.copy(source.scale)
  source.parent.add(mesh)
  source.visible = false
  sink.geometries.push(geometry)
  sink.materials.push(material)
  sink.textures.push(texture)

  const between = ([a, b]) => a + Math.random() * (b - a)
  const smooth = (x) => { const c = Math.min(Math.max(x, 0), 1); return c * c * (3 - 2 * c) }
  const TICK = 1 / 9 // seconds between the print wheel's strikes
  let time = 0, fed = 0, shown = 0, printing = true, phaseLeft = 0, tick = 0, jolt = 0
  const reset = () => { time = 0; fed = 0; shown = 0; printing = true; phaseLeft = between(cfg.print); tick = 0; jolt = 0 }
  const update = (dt) => {
    time += dt
    phaseLeft -= dt
    if (entry.rush > 1) { printing = true; phaseLeft = Math.max(phaseLeft, 0.1) } // no pauses in a panic
    if (phaseLeft <= 0) { printing = !printing; phaseLeft = between(printing ? cfg.print : cfg.rest) }
    if (printing) {
      tick += dt
      while (tick >= TICK) { tick -= TICK; fed += cfg.speed * TICK * entry.rush; jolt = Math.min(jolt + 0.35, 1) }
    }
    shown += (fed - shown) * (1 - Math.exp(-dt * 40)) // each strike is a quick jerk, not a jump
    jolt *= Math.exp(-dt * 3)
    const length = Math.min(startLength + shown, fullLength)
    const landed = smooth((length - floorAt) / 6)
    let k = 0
    for (let i = 0; i < ROWS; i++) {
      const s = (i / (ROWS - 1)) * length
      while (k < path.length - 2 && path[k + 1].s < s) k++
      const a = path[k], b = path[k + 1]
      const f = Math.min(Math.max((s - a.s) / Math.max(b.s - a.s, 1e-6), 0), 1)
      let x = a.x + (b.x - a.x) * f
      let y = a.y + (b.y - a.y) * f
      const z = a.z + (b.z - a.z) * f
      const wx = a.wx + (b.wx - a.wx) * f
      const wy = a.wy + (b.wy - a.wy) * f
      // Sway: held at the mouth, free at the tip until it lands, then a
      // belly between the two. Each strike sends a shiver down the tape.
      const loose = smooth((s - 12) / 35) * (1 - landed * smooth((s - floorAt + 26) / 26)) * (s < floorAt + 7 ? 1 : 1 - landed)
      y += loose * (cfg.sway * Math.sin(time * 1.7 - s * 0.05) + 0.5 * jolt * Math.sin(time * 26 - s * 0.45))
      x += loose * cfg.sway * 0.8 * Math.sin(time * 1.1 - s * 0.03 + 1)
      const o = i * 2
      points.setXYZ(o, x - wx * halfWidth, y - wy * halfWidth, z)
      points.setXYZ(o + 1, x + wx * halfWidth, y + wy * halfWidth, z)
      const u = (shown - s) / TILE
      uvs.setXY(o, u, 1)
      uvs.setXY(o + 1, u, 0)
    }
    points.needsUpdate = true
    uvs.needsUpdate = true
    geometry.computeVertexNormals()
  }
  const entry = { root, reset, update, wasVisible: false, rush: 1, mouth: source.getWorldPosition(new THREE.Vector3()), get printing() { return printing } } // `rush`: feed speed multiplier
  reset()
  update(0)
  return entry
}

// A station lit by a lamp in the model (entry `lamp`): its stage light is moved
// to the named node and aimed at `at` (model space), with a faint visible beam.
function moveSpotToLamp(info, model, root, sink) {
  const cfg = info.lamp
  const node = model.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(cfg.node))
  if (!node) { console.warn(`Station ${info.year}: lamp not found: ${cfg.node}`); return }
  const spot = root.userData.spot
  model.updateWorldMatrix(true, true)
  const from = new THREE.Box3().setFromObject(node).getCenter(new THREE.Vector3())
  const to = model.localToWorld(new THREE.Vector3().fromArray(cfg.at))
  spot.position.copy(from)
  spot.target.position.copy(to)
  spot.angle = cfg.angle ?? spot.angle
  spot.penumbra = cfg.soft ?? spot.penumbra
  // The beam, in model space: brightest at the lamp, gone before the ground,
  // soft at its sides.
  const a = model.worldToLocal(from.clone())
  const length = a.y * 0.95
  const geometry = new THREE.CylinderGeometry(0.1, length * 0.55, length, 32, 1, true).translate(0, -length / 2, 0)
  const material = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(info.spotColor ?? '#ffffff') }, uLength: { value: length } },
    vertexShader: `
      varying float vDown; varying vec3 vN; varying vec3 vV; uniform float uLength;
      void main() {
        vDown = -position.y / uLength;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying float vDown; varying vec3 vN; varying vec3 vV; uniform vec3 uColor;
      void main() {
        float side = pow(abs(dot(normalize(vN), normalize(vV))), 2.0);
        float down = pow(1.0 - clamp(vDown, 0.0, 1.0), 1.6);
        gl_FragColor = vec4(uColor * side * down * 0.16, 1.0);
      }`,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  })
  const beam = new THREE.Mesh(geometry, material)
  beam.name = 'LampBeam'
  beam.position.copy(a)
  beam.renderOrder = 8
  beam.frustumCulled = false
  // Lean a little the way the light is aimed.
  const aim = new THREE.Vector3().fromArray(cfg.at).sub(a).setY(0).normalize()
  beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3(aim.x * 0.25, -1, aim.z * 0.25).normalize())
  model.add(beam)
  sink.geometries.push(geometry)
  sink.materials.push(material)
}

// Neon under a vehicle (entry `underglow`): a small point light inside the body
// (its own sides face away from it, so mostly the road and kerb catch it) and a
// soft pool of colour on the ground in the vehicle's outline.
function buildUnderglow(info, model, root, sink) {
  const cfg = info.underglow
  const node = model.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(cfg.node))
  const body = node?.isMesh ? node : node?.getObjectByProperty('isMesh', true)
  if (!body) { console.warn(`Station ${info.year}: underglow vehicle not found: ${cfg.node}`); return null }
  model.updateWorldMatrix(true, true)
  const toModel = new THREE.Matrix4().copy(model.matrixWorld).invert().multiply(body.matrixWorld)
  body.geometry.computeBoundingBox()
  const box = body.geometry.boundingBox
  const size = box.getSize(new THREE.Vector3())
  const centre = box.getCenter(new THREE.Vector3()).applyMatrix4(toModel)
  // The body's own axes, sized, in model space: the upright one, then the two across the road.
  const axes = [0, 1, 2].map((i) => new THREE.Vector3().setFromMatrixColumn(toModel, i).multiplyScalar(size.getComponent(i)))
  axes.sort((a, b) => Math.abs(b.y) / b.length() - Math.abs(a.y) / a.length())
  const [upright, across, along] = axes
  const floor = new THREE.Box3().setFromObject(node, true).min // vertex by vertex: the doors' rotated boxes reach below the road
  const floorY = model.worldToLocal(floor.clone()).y
  const light = root.userData.underglow
  light.position.copy(model.localToWorld(centre.clone().setY(floorY + Math.abs(upright.y) * 0.42)))

  const geometry = new THREE.PlaneGeometry(1, 1)
  const material = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(cfg.color).multiplyScalar(cfg.pool) } },
    vertexShader: 'varying vec2 vAt; void main() { vAt = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      varying vec2 vAt; uniform vec3 uColor;
      void main() {
        vec2 edge = max(abs(vAt) - vec2(0.5, 0.62), 0.0) / vec2(0.5, 0.38); // a soft-cornered oblong
        float glow = 1.0 - smoothstep(0.0, 1.0, length(edge));
        gl_FragColor = vec4(uColor * glow * glow, 1.0);
      }`,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
  })
  const pool = new THREE.Mesh(geometry, material)
  pool.name = 'UnderglowPool'
  const x = across.clone().setY(0), z = along.clone().setY(0)
  const [short, long] = x.length() < z.length() ? [x, z] : [z, x]
  const up = new THREE.Vector3(0, 1, 0)
  const longDir = long.clone().normalize()
  const shortDir = new THREE.Vector3().crossVectors(longDir, up)
  pool.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(shortDir, longDir, new THREE.Vector3().crossVectors(shortDir, longDir)))
  pool.scale.set(short.length() * 1.75, long.length() * 1.35, 1)
  pool.position.copy(centre).setY(floorY + 0.02)
  pool.renderOrder = 7
  model.add(pool)
  sink.geometries.push(geometry)
  sink.materials.push(material)
  const colour = new THREE.Color(cfg.color).multiplyScalar(cfg.pool)
  return {
    root,
    light, pool, centre: model.worldToLocal(light.position.clone()), // for buildGetaway
    level: 1, // brightness, driven by buildPump
    update() {
      light.intensity = root.visible ? cfg.intensity * this.level : 0
      material.uniforms.uColor.value.copy(colour).multiplyScalar(this.level)
    },
  }
}

// Flat figures that walk about like avatars (entry `walkers`): each glides
// between the points of its beat with a waddle, stops, looks around, and now
// and then spins like a coin. They keep mostly face-on to the cart, leaning
// toward where they are going, since edge-on they would disappear.
function buildWalkers(info, model, root, sink) {
  const cfg = info.walkers
  const rnd = (a, b) => a + Math.random() * (b - a)
  const smooth = (x) => { const c = Math.min(Math.max(x, 0), 1); return c * c * (3 - 2 * c) }
  model.updateWorldMatrix(true, true)
  const ray = new THREE.Raycaster()
  const down = new THREE.Vector3(0, -1, 0)
  const nodes = Object.keys(cfg.beats).map((name) => [name, model.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(name))])
  const own = new Set()
  nodes.forEach(([name, node]) => {
    if (node) node.traverse((child) => own.add(child))
    else console.warn(`Station ${info.year}: walker not found: ${name}`)
  })
  const ground = []
  model.traverse((child) => { if (child.isMesh && !child.isSkinnedMesh && !own.has(child) && child.visible && !child.material.isShaderMaterial) ground.push(child) })
  const heightAt = (x, z) => {
    ray.set(model.localToWorld(new THREE.Vector3(x, 0.45, z)), down)
    const hit = ray.intersectObjects(ground, false)[0]
    return hit ? Math.max(model.worldToLocal(hit.point.clone()).y, 0) : 0.14
  }
  const glowTexture = makeSunTexture()
  sink.textures.push(glowTexture)
  const glowGeometry = new THREE.PlaneGeometry(0.5, 0.5).rotateX(-Math.PI / 2)
  sink.geometries.push(glowGeometry)

  const tints = ['#58e0ff', '#ff6ad5', '#8dff8a', '#ffd166']
  const walkers = nodes.filter(([, node]) => node).map(([name, node], n) => {
    // Its middle, its height, and which way it faces: the thin direction of
    // its points seen from above, on the side toward the open street (+x, +z).
    const points = []
    const at = new THREE.Vector3()
    node.traverse((child) => {
      const position = child.isMesh && child.geometry.attributes.position
      if (!position) return
      const step = Math.max(1, Math.floor(position.count / 400))
      for (let i = 0; i < position.count; i += step) points.push(model.worldToLocal(child.localToWorld(at.fromBufferAttribute(position, i))).clone())
    })
    const box = new THREE.Box3().setFromPoints(points)
    const centre = box.getCenter(new THREE.Vector3())
    let xx = 0, zz = 0, xz = 0
    for (const q of points) { const x = q.x - centre.x, z = q.z - centre.z; xx += x * x; zz += z * z; xz += x * z }
    const wide = 0.5 * Math.atan2(2 * xz, xx - zz) // direction of its width, in x-z
    const facing = new THREE.Vector3(-Math.sin(wide), 0, Math.cos(wide))
    if (facing.x + facing.z < 0) facing.negate()
    // A pivot at its middle whose +z is its face.
    const pivot = new THREE.Group()
    pivot.name = `Walker:${name}`
    pivot.position.copy(centre)
    pivot.rotation.order = 'YXZ'
    pivot.rotation.y = Math.atan2(facing.x, facing.z)
    model.add(pivot)
    pivot.updateWorldMatrix(true, false)
    pivot.attach(node)
    pivot.scale.setScalar(cfg.size)
    const beat = cfg.beats[name].map(([x, z]) => new THREE.Vector3(x, heightAt(x, z), z))
    const glowMaterial = new THREE.MeshBasicMaterial({ map: glowTexture, color: tints[n % tints.length], transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
    sink.materials.push(glowMaterial)
    const glow = new THREE.Mesh(glowGeometry, glowMaterial)
    glow.renderOrder = 7
    model.add(glow)
    return {
      pivot, glow, beat, a: beat[0].clone(), b: beat[0].clone(), // walking from a to b
      // Where it stands to watch the pump, and the point of its beat nearest to that.
      post: cfg.gather?.[name] && new THREE.Vector3(cfg.gather[name][0], heightAt(...cfg.gather[name]), cfg.gather[name][1]),
      posted: false, thrill: 0,
      lift: cfg.float + (box.max.y - box.min.y) * cfg.size / 2,
      at: beat[0].clone(), from: 0, to: 0, progress: 1, duration: 1,
      wait: rnd(0, 2), yaw: 0, lean: 0, spin: 0, stride: rnd(0, 6), look: rnd(0, 6), pace: rnd(...cfg.speed),
    }
  })

  const eye = new THREE.Vector3()
  const travel = new THREE.Vector3()
  for (const w of walkers) if (w.post) {
    w.gate = w.beat.reduce((best, q, i) => (q.distanceTo(w.post) < w.beat[best].distanceTo(w.post) ? i : best), 0)
  }
  const send = (w, to, pace) => {
    w.a.copy(w.at)
    w.b.copy(to)
    w.progress = 0
    w.duration = Math.max(w.a.distanceTo(w.b) / pace, 0.01)
  }
  // `mood` (driven by buildPump): stroll, gather round `centre`, or stand stunned.
  const api = { root, mood: 'stroll', centre: new THREE.Vector3() }
  api.update = (dt, camera) => {
    if (!camera) return
    model.worldToLocal(camera.getWorldPosition(eye))
    for (const w of walkers) {
      const gathering = api.mood === 'gather' && w.post
      const stunned = api.mood === 'stunned'
      w.thrill += ((gathering && w.posted ? 1 : 0) - w.thrill) * (1 - Math.exp(-dt * (stunned ? 8 : 2)))
      let moving = 0
      if (w.progress < 1) {
        // Word gets round: they hurry to the coins.
        w.progress = Math.min(w.progress + dt * (gathering ? 3.2 : 1) / w.duration, 1)
        w.at.lerpVectors(w.a, w.b, smooth(w.progress))
        moving = Math.sin(Math.PI * w.progress) ** 0.5 // eases in and out of its step
        if (w.progress >= 1) {
          w.wait = rnd(...cfg.pause)
          if (Math.random() < 0.35 && !stunned) w.spin = 1
        }
      } else if (stunned) {
        w.wait = rnd(0.5, 2.5)
      } else if (gathering) {
        if (w.posted) { if (w.spin <= 0 && Math.random() < dt * 0.25) w.spin = 1 }
        else if (w.to === w.gate) { w.posted = true; send(w, w.post, w.pace) }
        else { w.from = w.to; w.to += Math.sign(w.gate - w.to); send(w, w.beat[w.to], w.pace) }
      } else if ((w.wait -= dt) <= 0) {
        if (w.posted) { w.posted = false; send(w, w.beat[w.to], w.pace); continue }
        w.from = w.to
        do w.to = Math.floor(Math.random() * w.beat.length); while (w.to === w.from)
        // Neighbouring points only, so a beat is walked in order and its corners hold.
        if (Math.abs(w.to - w.from) > 1) w.to = w.from + Math.sign(w.to - w.from)
        send(w, w.beat[w.to], w.pace)
      }
      // Toward the cart, leaning into the walk; looking about when stopped.
      const toEye = Math.atan2(eye.x - w.at.x, eye.z - w.at.z)
      travel.subVectors(w.b, w.a)
      const going = Math.atan2(travel.x, travel.z) - toEye
      w.look += dt
      const glance = 0.45 * Math.sin(w.look * 0.9) * Math.sin(w.look * 0.37 + 1)
      const toCoins = Math.atan2(api.centre.x - w.at.x, api.centre.z - w.at.z) - toEye
      const idle = w.posted ? 0.6 * Math.sin(toCoins) : stunned ? 0 : glance
      const lean = moving * 0.75 * Math.sin(going) + (1 - moving) * idle
      w.lean += (lean - w.lean) * (1 - Math.exp(-dt * 4))
      const turn = Math.atan2(Math.sin(toEye - w.yaw), Math.cos(toEye - w.yaw))
      w.yaw += turn * (1 - Math.exp(-dt * 3))
      if (w.spin > 0) w.spin = Math.max(w.spin - dt / 1.1, 0)
      w.stride += dt * 7.5 * moving
      const step = Math.abs(Math.sin(w.stride)) * 0.035 * moving + 0.012 * Math.sin(w.look * 1.7)
        + 0.11 * w.thrill * Math.abs(Math.sin(w.look * 5 + w.pace * 40))
      w.pivot.position.set(w.at.x, w.at.y + w.lift + step, w.at.z)
      w.pivot.rotation.set(0.05 * moving, w.yaw + w.lean + Math.PI * 2 * smooth(1 - w.spin) * (w.spin > 0 ? 1 : 0), 0.09 * moving * Math.sin(w.stride))
      w.glow.position.set(w.at.x, w.at.y + 0.02, w.at.z)
    }
  }
  return api
}

// The insider's car (entry `getaway`, driven by buildPump): a lowrider while
// the coins fly, then lights on, tyres smoking, and away in reverse into the
// dark as everyone else is left holding nothing. It rolls back in, innocent,
// as the lights return. Times are seconds into the pump's loop.
function buildGetaway(info, model, root, underglow, sink) {
  const cfg = info.getaway
  const T = cfg.times
  const find = (name) => model.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(name))
  const car = find(cfg.car)
  const wheels = cfg.wheels.map(find) // front pair, then rear pair
  if (!car || wheels.some((w) => !w)) { console.warn(`Station ${info.year}: getaway car or wheels not found`); return null }
  const rnd = (a, b) => a + Math.random() * (b - a)
  const clamp = (x) => Math.min(Math.max(x, 0), 1)
  const smooth = (x) => { const c = clamp(x); return c * c * (3 - 2 * c) }
  const between = (a, b, t) => smooth((t - a) / (b - a))
  model.updateWorldMatrix(true, true)
  const at = new THREE.Vector3()
  // Bounds of a node's own points, in another node's space.
  const boundsIn = (node, space) => {
    const box = new THREE.Box3()
    node.traverse((child) => {
      const position = child.isMesh && child.geometry.attributes.position
      for (let i = 0; position && i < position.count; i++) box.expandByPoint(space.worldToLocal(child.localToWorld(at.fromBufferAttribute(position, i))))
    })
    return box
  }
  const hubs = wheels.map((wheel) => boundsIn(wheel, model).getCenter(new THREE.Vector3()))
  const front = hubs[0].clone().add(hubs[1]).multiplyScalar(0.5)
  const rear = hubs[2].clone().add(hubs[3]).multiplyScalar(0.5)
  const ahead = front.clone().sub(rear).setY(0).normalize()
  const floor = Math.min(...wheels.map((wheel) => boundsIn(wheel, model).min.y))

  // The car on a pivot at road level between its wheels, +z the way it faces.
  const pivot = new THREE.Group()
  pivot.name = 'GetawayCar'
  const home = front.clone().add(rear).multiplyScalar(0.5).setY(floor)
  const homeYaw = Math.atan2(ahead.x, ahead.z)
  pivot.position.copy(home)
  pivot.rotation.y = homeYaw
  const chassis = new THREE.Group()
  pivot.add(chassis)
  model.add(pivot)
  pivot.updateWorldMatrix(true, true)
  const axles = wheels.map((wheel, i) => {
    const axle = new THREE.Group()
    axle.position.copy(pivot.worldToLocal(model.localToWorld(hubs[i].clone())))
    pivot.add(axle)
    axle.updateWorldMatrix(true, false)
    axle.attach(wheel)
    return axle
  })
  const tyre = Math.max(axles[0].position.y, 0.05) // the radius
  chassis.attach(car)
  const box = boundsIn(car, pivot)
  if (underglow) pivot.attach(underglow.pool)
  const lightSeat = underglow && pivot.worldToLocal(model.localToWorld(underglow.centre.clone()))

  // Its own materials, so that it can fade into the dark alone.
  const paints = new Map()
  pivot.traverse((child) => {
    if (!child.isMesh || child === underglow?.pool) return
    const own = (m) => {
      if (!paints.has(m)) {
        const c = m.clone()
        sink.materials.push(c)
        paints.set(m, { m: c, colour: c.color.clone(), glow: c.emissiveIntensity })
      }
      return paints.get(m).m
    }
    child.material = Array.isArray(child.material) ? child.material.map(own) : own(child.material)
  })

  // Lamps: a flare at each, and the headlights' pool on the road.
  const flareTexture = makeSunTexture()
  const flare = (color, x, y, z, size) => {
    const material = new THREE.SpriteMaterial({ map: flareTexture, color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
    const sprite = new THREE.Sprite(material)
    sprite.position.set(x, y, z)
    sprite.scale.setScalar(size)
    sprite.renderOrder = 9
    chassis.add(sprite)
    sink.materials.push(material)
    return material
  }
  const half = box.max.x * 0.72, tall = box.max.y
  const headlights = [-1, 1].map((side) => flare('#dfe8ff', side * half, tall * 0.5, box.max.z - 0.05, 0.62))
  const tails = [-1, 1].map((side) => flare('#ff2a1a', side * half, tall * 0.62, box.min.z - 0.02, 0.42))
  const beamGeometry = new THREE.PlaneGeometry(1.5, 2.6).rotateX(-Math.PI / 2)
  const beamMaterial = new THREE.MeshBasicMaterial({ map: flareTexture, color: '#b9c8ff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })
  const beam = new THREE.Mesh(beamGeometry, beamMaterial)
  beam.position.set(0, 0.03, box.max.z + 1)
  beam.renderOrder = 7
  pivot.add(beam)
  sink.geometries.push(beamGeometry)
  sink.materials.push(beamMaterial)
  sink.textures.push(flareTexture)

  // Tyre smoke.
  const smokeTextures = [makeCloudTexture(7), makeCloudTexture(8)]
  sink.textures.push(...smokeTextures)
  const smoke = Array.from({ length: 30 }, (_, i) => {
    const material = new THREE.SpriteMaterial({ map: smokeTextures[i % 2], color: '#bdb6d8', transparent: true, opacity: 0, depthWrite: false, fog: false })
    const sprite = new THREE.Sprite(material)
    sprite.visible = false
    sprite.renderOrder = 8
    model.add(sprite)
    sink.materials.push(material)
    return { sprite, age: 1, life: 1, size: 1, v: new THREE.Vector3() }
  })
  let nextPuff = 0, owed = 0
  const puff = () => {
    const d = smoke[nextPuff++ % smoke.length]
    const axle = axles[2 + (nextPuff % 2)]
    model.worldToLocal(pivot.localToWorld(d.sprite.position.copy(axle.position).setY(0.06)))
    d.age = 0
    d.life = rnd(1, 1.9)
    d.size = rnd(0.8, 1.4)
    d.v.set(ahead.x * rnd(0.3, 1.1) + rnd(-0.15, 0.15), rnd(0.25, 0.55), ahead.z * rnd(0.3, 1.1) + rnd(-0.15, 0.15))
  }

  // The way out, driven backwards; the same way back in.
  const road = new THREE.CatmullRomCurve3([home, ...cfg.road.map(([x, z]) => new THREE.Vector3(x, floor, z))])
  const length = road.getLength()
  const tangent = new THREE.Vector3()
  const self = { position: new THREE.Vector3(), paints, reset: null, update: null }
  let along = 0, turned = 0
  self.reset = () => { along = turned = owed = 0; for (const d of smoke) d.age = d.life }
  // `away`: it left in the last loop, and sits this one out until the lights return.
  self.update = (dt, t, surge, away) => {
    const before = along
    const out = away ? 1 : clamp((t - T.go) / (T.gone - T.go))
    const back = away ? clamp((t - T.back) / (T.parked - T.back)) : 0
    along = back > 0 ? (1 - back) ** 2.4 : out * out * (1.35 - 0.35 * out) // floors it; coasts in
    const u = clamp(along)
    road.getPointAt(u, pivot.position)
    road.getTangentAt(Math.max(u, 0.0001), tangent)
    // Steer in gently from the way it was parked.
    const yaw = Math.atan2(-tangent.x, -tangent.z)
    const swing = Math.atan2(Math.sin(yaw - homeYaw), Math.cos(yaw - homeYaw))
    pivot.rotation.y = homeYaw + swing * smooth(u / 0.18)
    const burnout = !away && t >= T.lights + 0.25 && t < T.go + 0.45 ? 1 : 0
    turned += ((before - along) * length) / tyre
    const slip = burnout * dt * 34
    axles.forEach((axle, i) => { if (i > 1) axle.userData.slip = (axle.userData.slip ?? 0) - slip; axle.rotation.x = turned + (axle.userData.slip ?? 0) })

    // Lowrider hops to the pump; squats as it digs in; dips as it pulls up.
    const party = surge * (t < T.lights ? 1 : 0) * (1 - between(T.lights - 0.35, T.lights, t))
    const beat = t * 5.2
    const dig = between(T.lights + 0.2, T.go, t) * (1 - between(T.go + 0.2, T.gone, t))
    const brake = back > 0.75 ? Math.sin(Math.PI * Math.min((back - 0.75) * 4, 1)) : 0
    chassis.position.y = party * 0.075 * Math.abs(Math.sin(beat)) + burnout * 0.006 * Math.sin(t * 70)
    chassis.rotation.x = party * 0.075 * Math.sin(beat * 0.5) * Math.abs(Math.sin(beat)) + 0.045 * dig - 0.03 * brake
    chassis.rotation.z = party * 0.03 * Math.sin(beat * 0.25)

    // Lamps: a slow pulse in time with the hops, then full on.
    const pulse = party * (0.25 + 0.5 * Math.abs(Math.sin(beat * 0.5)))
    const on = between(T.lights, T.lights + 0.12, t) * (1 - between(T.parked, T.parked + 0.6, t))
    const gone = smooth((u - cfg.fade[0]) / (cfg.fade[1] - cfg.fade[0])) // swallowed by the dark
    const lamps = Math.max(pulse, on) * (1 - smooth((u - 0.82) / 0.18))
    for (const m of headlights) m.opacity = 0.95 * lamps
    for (const m of tails) m.opacity = 0.7 * lamps
    beamMaterial.opacity = 0.34 * lamps * (1 - gone)
    for (const { m, colour, glow } of paints.values()) {
      m.color.copy(colour).multiplyScalar(1 - gone)
      if (m.emissive) m.emissiveIntensity = glow * (1 - gone)
    }
    pivot.visible = u < 0.999
    if (underglow) {
      underglow.level = (1 + 0.9 * party) * (1 - gone)
      pivot.updateWorldMatrix(true, false)
      underglow.light.position.copy(pivot.localToWorld(at.copy(lightSeat)))
    }

    if (burnout) for (owed += dt * 24; owed >= 1; owed--) puff()
    for (const d of smoke) {
      d.age += dt
      const x = d.age / d.life
      d.sprite.visible = x < 1
      if (x >= 1) continue
      d.sprite.position.addScaledVector(d.v, dt)
      d.v.multiplyScalar(Math.exp(-dt * 1.2))
      d.sprite.scale.setScalar(d.size * (0.45 + 1.1 * Math.sqrt(x)))
      d.sprite.material.opacity = 0.7 * Math.min(x * 7, 1) * (1 - x) ** 1.3
    }
    self.position.copy(pivot.position)
  }
  return self
}

// A pump and dump (entry `pump`), looping while the station shows: coins burst
// out of a manhole and build to a fountain while the walkers crowd round and
// the neon swells; then the rug: everything drains back down the hole, the
// lights go out one by one, and the street lamp narrows onto the dog, still
// waiting for its owner. `times` are seconds into the loop.
// Runs after the walkers, the underglow and the screen are built.
function buildPump(info, model, root, { walkers, underglow, screen }, sink) {
  const cfg = info.pump
  const T = cfg.times
  const find = (name) => model.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(name))
  const lidNode = find(cfg.lid)
  if (!lidNode) { console.warn(`Station ${info.year}: pump lid not found: ${cfg.lid}`); return null }
  const rnd = (a, b) => a + Math.random() * (b - a)
  const smooth = (x) => { const c = Math.min(Math.max(x, 0), 1); return c * c * (3 - 2 * c) }
  const between = (a, b, t) => smooth((t - a) / (b - a))
  model.updateWorldMatrix(true, true)

  const getaway = info.getaway ? buildGetaway(info, model, root, underglow, sink) : null
  const itsOwn = new Set([...(getaway?.paints.values() ?? [])].map((p) => p.m))

  // Everything in the scene that glows (but the getaway car), each with its own moment to fail.
  const glowing = new Map()
  model.traverse((child) => {
    for (const m of child.isMesh ? [child.material].flat() : []) {
      if (m?.emissive && m.emissiveIntensity > 0 && m.emissive.getHex() && !itsOwn.has(m) && !glowing.has(m)) glowing.set(m, { base: m.emissiveIntensity, fail: rnd(0, 1.1), wake: rnd(0, 1.2) })
    }
  })

  const ground = cfg.ground.map(find).filter(Boolean)
  const ray = new THREE.Raycaster()
  const down = new THREE.Vector3(0, -1, 0)
  const heightAt = (x, z) => {
    ray.set(model.localToWorld(new THREE.Vector3(x, 0.45, z)), down)
    const hit = ray.intersectObjects(ground, true)[0]
    return hit ? Math.max(model.worldToLocal(hit.point.clone()).y, 0) : 0.14
  }

  // The lid, on a pivot at its middle.
  const lidBox = new THREE.Box3()
  lidNode.traverse((child) => {
    const position = child.isMesh && child.geometry.attributes.position
    const at = new THREE.Vector3()
    for (let i = 0; position && i < position.count; i++) lidBox.expandByPoint(model.worldToLocal(child.localToWorld(at.fromBufferAttribute(position, i))))
  })
  const hole = lidBox.getCenter(new THREE.Vector3())
  const radius = (lidBox.max.x - lidBox.min.x) / 2
  const lid = new THREE.Group()
  lid.name = 'PumpLid'
  lid.position.copy(hole)
  model.add(lid)
  lid.updateWorldMatrix(true, false)
  lid.attach(lidNode)
  const aside = new THREE.Vector3(hole.x + cfg.aside[0], 0, hole.z + cfg.aside[1])
  aside.y = heightAt(aside.x, aside.z) + (lidBox.max.y - lidBox.min.y) / 2 + 0.012

  // The open hole: dark, with gold light welling up in it.
  const holeGeometry = new THREE.CircleGeometry(radius * 0.93, 40).rotateX(-Math.PI / 2)
  const holeMaterial = new THREE.ShaderMaterial({
    uniforms: { uHeat: { value: 0 } },
    vertexShader: 'varying vec2 vAt; void main() { vAt = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      varying vec2 vAt; uniform float uHeat;
      void main() {
        float r = length(vAt);
        vec3 gold = mix(vec3(1.5, 1.05, 0.4), vec3(0.7, 0.3, 0.04), smoothstep(0.0, 0.9, r));
        gl_FragColor = vec4(vec3(0.006, 0.005, 0.01) + gold * uHeat * (1.0 - smoothstep(0.55, 1.0, r)), 1.0);
      }`,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  })
  const pit = new THREE.Mesh(holeGeometry, holeMaterial)
  pit.name = 'PumpHole'
  pit.position.set(hole.x, lidBox.max.y - 0.006, hole.z)
  model.add(pit)
  const glowTexture = makeSunTexture()
  const haloMaterial = new THREE.MeshBasicMaterial({ map: glowTexture, color: '#ffb52e', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })
  const haloGeometry = new THREE.PlaneGeometry(3.4, 3.4).rotateX(-Math.PI / 2)
  const halo = new THREE.Mesh(haloGeometry, haloMaterial)
  halo.position.set(hole.x, lidBox.max.y + 0.02, hole.z)
  halo.renderOrder = 7
  const shaftMaterial = new THREE.SpriteMaterial({ map: glowTexture, color: '#ffab1f', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
  const shaft = new THREE.Sprite(shaftMaterial)
  shaft.renderOrder = 8
  model.add(halo, shaft)

  // The coins: struck with a halo and "80".
  const face = document.createElement('canvas')
  face.width = face.height = 128
  const pen = face.getContext('2d')
  pen.fillStyle = '#f2b01e'; pen.fillRect(0, 0, 128, 128)
  pen.strokeStyle = '#8f5606'; pen.lineWidth = 5
  pen.beginPath(); pen.arc(64, 64, 53, 0, Math.PI * 2); pen.stroke()
  pen.strokeStyle = '#ffe28a'; pen.lineWidth = 6
  pen.beginPath(); pen.arc(64, 64, 60, 0, Math.PI * 2); pen.stroke()
  pen.strokeStyle = '#7d4a04'; pen.lineWidth = 5
  pen.beginPath(); pen.ellipse(64, 32, 21, 7, 0, 0, Math.PI * 2); pen.stroke()
  pen.fillStyle = '#7d4a04'; pen.font = 'bold 56px Georgia, serif'; pen.textAlign = 'center'; pen.textBaseline = 'middle'
  pen.fillText('80', 64, 74)
  const faceTexture = new THREE.CanvasTexture(face)
  faceTexture.colorSpace = THREE.SRGBColorSpace
  faceTexture.anisotropy = 4
  const SIZE = cfg.size, THICK = cfg.size * 0.24
  const coinGeometry = new THREE.CylinderGeometry(SIZE, SIZE, THICK, 20)
  const faceMaterial = new THREE.MeshStandardMaterial({ map: faceTexture, color: '#b0b0b0', emissiveMap: faceTexture, emissive: '#ffffff', emissiveIntensity: 0.55, roughness: 0.75, metalness: 0, fog: false })
  const rimMaterial = new THREE.MeshStandardMaterial({ color: '#9a6a10', emissive: '#c07a08', emissiveIntensity: 0.5, roughness: 0.75, metalness: 0, fog: false })
  const mesh = new THREE.InstancedMesh(coinGeometry, [rimMaterial, faceMaterial, faceMaterial], cfg.count + cfg.hoard)
  mesh.name = 'PumpCoins'
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  model.add(mesh)
  sink.geometries.push(holeGeometry, haloGeometry, coinGeometry)
  sink.materials.push(holeMaterial, haloMaterial, shaftMaterial, faceMaterial, rimMaterial)
  sink.textures.push(glowTexture, faceTexture)

  // Where they come to rest: round the hole, clear of cfg.keepOut (x0, x1, z0, z1).
  const landings = []
  for (let tries = 0; landings.length < 140 && tries < 2000; tries++) {
    const a = rnd(0, Math.PI * 2), r = rnd(radius + 0.12, cfg.reach)
    const x = hole.x + Math.cos(a) * r, z = hole.z + Math.sin(a) * r
    if (cfg.keepOut.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1)) continue
    landings.push(new THREE.Vector3(x, heightAt(x, z), z))
  }
  // The dog's savings: neat little stacks, topped up in turn.
  const heapFloor = heightAt(...cfg.heap)
  const stacks = [[0, 0], [1.15, 1.75], [-1.2, 1.7], [0.1, 3.5]]
  const heap = Array.from({ length: cfg.hoard }, (_, n) => {
    const [x, z] = stacks[n % stacks.length]
    return new THREE.Vector3(cfg.heap[0] + x * SIZE + rnd(-0.008, 0.008), heapFloor + THICK * (Math.floor(n / stacks.length) + 0.55), cfg.heap[1] + (z - 1.75) * SIZE + rnd(-0.008, 0.008))
  })

  const up = new THREE.Vector3(0, 1, 0)
  const coins = Array.from({ length: cfg.count + cfg.hoard }, () => ({
    state: 'hidden', // hidden | flying | resting | draining
    p: new THREE.Vector3(), q: new THREE.Quaternion(), a: new THREE.Vector3(), b: new THREE.Vector3(), end: new THREE.Vector3(),
    flat: new THREE.Quaternion(), axis: new THREE.Vector3(), t: 0, over: 1, high: 0, hops: 0, spin: 0, wait: 0,
  }))
  const quat = new THREE.Quaternion(), scale = new THREE.Vector3(), matrix = new THREE.Matrix4(), v = new THREE.Vector3()
  const GRAVITY = 5
  const hop = (c, to, high) => {
    c.a.copy(c.p)
    c.b.copy(to)
    c.high = high
    // Up to `high` above the start, then down to where it lands.
    const drop = Math.max(c.a.y + high - to.y, 0.01)
    c.over = Math.sqrt((2 * high) / GRAVITY) + Math.sqrt((2 * drop) / GRAVITY)
    c.t = 0
  }
  const toss = (c, end, high, hops) => {
    c.state = 'flying'
    c.end.copy(end)
    c.hops = hops
    c.p.set(hole.x + rnd(-0.12, 0.12), lidBox.max.y - 0.05, hole.z + rnd(-0.12, 0.12))
    c.axis.set(rnd(-1, 1), rnd(-0.2, 0.2), rnd(-1, 1)).normalize()
    c.spin = rnd(7, 15)
    c.q.random()
    c.flat.setFromAxisAngle(up, rnd(0, 6.28)).premultiply(quat.setFromAxisAngle(v.set(rnd(-1, 1), 0, rnd(-1, 1)).normalize(), rnd(0, 0.13)))
    hop(c, hops ? v.lerpVectors(hole, end, rnd(0.66, 0.85)).setY(end.y).clone() : end, high)
  }
  let next = 0
  const spout = (high) => {
    for (let n = 0; n < cfg.count; n++) {
      const c = coins[next++ % cfg.count]
      if (c.state !== 'hidden') continue
      const spot = landings[Math.floor(Math.random() * landings.length)]
      toss(c, v.copy(spot).setY(spot.y + THICK * rnd(0.55, 1.6)).clone(), high, 1)
      return
    }
  }

  const spot = root.userData.spot
  const beam = model.getObjectByName('LampBeam')
  const wide = { angle: spot.angle, soft: spot.penumbra, target: spot.target.position.clone(), beam: beam?.quaternion.clone() }
  const dog = new THREE.Vector3(cfg.dog[0], heapFloor + 0.2, cfg.dog[1])
  const dogWorld = model.localToWorld(dog.clone())
  const onDog = beam && new THREE.Quaternion().setFromUnitVectors(down, dog.clone().sub(beam.position).normalize())

  let time = 0, owed = 0, given = 0, saved = cfg.savings, popped = false, rugged = false
  let away = false // the getaway car leaves in one loop, misses the next, and is back for the one after
  const start = () => { time = 0; owed = given = 0; popped = rugged = false; away = !away }
  const reset = () => {
    start()
    away = false
    time = -cfg.lead
    getaway?.reset()
    for (let i = 0; i < cfg.count; i++) coins[i].state = 'hidden'
    // A toss to the dog cut short by leaving still counts.
    for (let i = 0; i < saved; i++) { const c = coins[cfg.count + i]; c.state = 'resting'; c.p.copy(heap[i]); c.q.copy(c.flat) }
  }

  const heard = new THREE.Vector3() // where a sound comes from
  const update = (dt, sounds) => {
    time += dt
    if (time >= T.loop) start()
    const t = time
    const surge = between(T.burst, T.top, t)               // the pump, 0..1
    const flowing = t >= T.burst && t < T.rug
    const dark = between(T.rug + 0.2, T.rug + 2.2, t) * (1 - between(T.wake, T.wake + 2, t))

    // Heard: a trickle that builds to a downpour, then runs away down the hole,
    // slower and lower, as the power fails.
    const drained = Math.max(t - T.rug, 0) / 1.8
    if (t >= T.burst + 0.3 && drained < 1) {
      sounds?.loop('coins', 'coins', model.localToWorld(heard.copy(hole)), {
        gain: (0.2 + 0.8 * surge) * Math.min((t - T.burst - 0.3) / 0.6, 1) * (1 - drained) ** 1.5,
        rate: 0.9 + 0.15 * surge - 0.45 * drained,
      })
    }

    // Coins out.
    if (flowing) {
      owed += dt * (cfg.rate[0] + (cfg.rate[1] - cfg.rate[0]) * surge * surge)
      while (owed >= 1) { owed--; spout((cfg.high[0] + (cfg.high[1] - cfg.high[0]) * surge) * rnd(0.7, 1.05)) }
      // Now and then one flies to the dog.
      const due = Math.floor(cfg.perLoop * Math.min((t - T.burst) / (T.rug - T.burst - 1), 1))
      if (given < due && saved < cfg.hoard) { given++; toss(coins[cfg.count + saved], heap[saved], rnd(1, 1.5), 0); saved++ }
    }
    if (!popped && t >= T.pop) { popped = true; spout(0.75) }
    if (!rugged && t >= T.rug) {
      rugged = true
      sounds?.play('powerDown', null)
      for (let i = 0; i < cfg.count; i++) {
        const c = coins[i]
        if (c.state === 'hidden') continue
        c.state = 'draining'
        c.a.copy(c.p)
        c.t = 0
        const far = Math.hypot(c.p.x - hole.x, c.p.z - hole.z)
        c.wait = rnd(0, 0.9) + far * 0.35
        c.over = 0.5 + far * 0.4
      }
    }
    coins.forEach((c, i) => {
      let size = 1
      if (c.state === 'flying') {
        c.t += dt
        const s = Math.min(c.t / c.over, 1)
        const rise = Math.sqrt(2 * GRAVITY * c.high)
        c.p.lerpVectors(c.a, c.b, s)
        c.p.y = Math.max(c.a.y + rise * c.t - 0.5 * GRAVITY * c.t * c.t, s > 0.5 ? c.b.y : -1)
        c.q.premultiply(quat.setFromAxisAngle(c.axis, c.spin * dt))
        if (!c.hops && s > 0.55) c.q.slerp(c.flat, 1 - Math.exp(-dt * 14))
        if (s >= 1) {
          c.p.copy(c.b)
          // The one that gets out afterwards is alone, so it is heard to land.
          if (popped) sounds?.play('coin', model.localToWorld(heard.copy(c.p)), { gain: c.hops > 0 ? 1 : 0.45, rate: c.hops > 0 ? 1 : 1.08 })
          if (c.hops-- > 0) { c.spin *= 0.6; hop(c, c.end, rnd(0.06, 0.16)) }
          else { c.state = 'resting'; c.q.copy(c.flat) }
        }
      } else if (c.state === 'draining') {
        c.t += dt
        // In the air: it drops first. Then it slides in, round and down.
        const fall = 0.5 * GRAVITY * c.t * c.t * 1.4
        const s = Math.min(Math.max((c.t - c.wait) / c.over, 0), 1)
        const k = 1 - s * s
        const a = 1.3 * s * s, x = c.a.x - hole.x, z = c.a.z - hole.z
        const floor = lidBox.max.y + THICK * 0.6
        c.p.set(hole.x + (x * Math.cos(a) - z * Math.sin(a)) * k, Math.max(c.a.y - fall, Math.min(c.a.y, floor)), hole.z + (x * Math.sin(a) + z * Math.cos(a)) * k)
        if (s > 0.85) c.p.y -= (s - 0.85) * 1.6
        c.q.slerp(c.flat, 1 - Math.exp(-dt * 8))
        if (s > 0) c.q.premultiply(quat.setFromAxisAngle(up, -dt * 5 * s))
        if (s >= 1) c.state = 'hidden'
      }
      if (c.state === 'hidden') size = 0
      mesh.setMatrixAt(i, matrix.compose(c.p, c.q, scale.setScalar(size)))
    })
    mesh.instanceMatrix.needsUpdate = true

    // The lid: rattles, is thrown off, slides home, and lifts once to let one out.
    const rattle = between(T.rattle, T.burst, t) * (t < T.burst ? 1 : 0)
    const off = Math.min(Math.max((t - T.burst) / 0.75, 0), 1)
    const home = between(T.close, T.close + 0.8, t)
    const peek = Math.sin(Math.PI * Math.min(Math.max((t - T.pop + 0.25) / 0.8, 0), 1))
    lid.position.lerpVectors(hole, aside, off * (1 - home))
    lid.position.y += 2.6 * off * (1 - off) + 0.03 * rattle * Math.abs(Math.sin(t * 23)) + 0.1 * peek + 0.05 * Math.sin(Math.PI * home)
    lid.rotation.set(0.07 * rattle * Math.sin(t * 31) + Math.PI * 2 * smooth(off) * (off < 1 ? 1 : 0) - 0.35 * peek, 0, 0.07 * rattle * Math.sin(t * 27))

    const heat = (0.25 * rattle + (t >= T.burst ? 0.35 + 0.65 * surge : 0)) * (1 - between(T.rug + 0.3, T.close, t)) + 0.3 * peek
    holeMaterial.uniforms.uHeat.value = heat
    haloMaterial.opacity = 0.42 * heat
    shaftMaterial.opacity = 0.34 * heat * surge
    const tall = 0.8 + cfg.high[1] * 1.3 * surge
    shaft.scale.set(1.1 + 0.5 * surge, tall, 1)
    shaft.position.set(hole.x, lidBox.max.y + tall * 0.34, hole.z)

    // The power: swells a little with the pump, fails light by light, comes back.
    for (const [m, g] of glowing) {
      const out = between(T.rug + 0.2 + g.fail, T.rug + 0.9 + g.fail, t) * (1 - between(T.wake + g.wake, T.wake + 0.8 + g.wake, t))
      m.emissiveIntensity = g.base * (1 + 0.25 * surge * (1 - dark)) * (1 - 0.97 * out)
    }
    if (getaway) getaway.update(dt, t, surge, away)
    else if (underglow) underglow.level = (1 + 0.9 * surge * (t < T.rug ? 1 : 0)) * (1 - dark)
    if (screen) {
      const red = between(T.rug, T.rug + 0.35, t) * (1 - between(T.wake, T.wake + 0.5, t))
      const lit = 1.15 * (1 - 0.97 * between(T.rug + 1.3, T.rug + 2.3, t) * (1 - between(T.wake + 0.4, T.wake + 1.6, t)))
      screen.material.color.setRGB(lit, lit * (1 - 0.88 * red), lit * (1 - 0.85 * red))
    }
    if (walkers) walkers.mood = t < T.burst + 1 ? 'stroll' : t < T.rug ? 'gather' : t < T.wake ? 'stunned' : 'stroll'

    // Left behind, they watch it go.
    if (walkers) walkers.centre.copy(getaway && !away && t >= T.rug + 0.3 && t < T.wake ? getaway.position : hole)

    // The lamp finds the dog. (setRide has just set the intensity.)
    spot.angle = wide.angle + (cfg.dogAngle - wide.angle) * dark
    spot.penumbra = wide.soft
    spot.target.position.lerpVectors(wide.target, dogWorld, dark)
    spot.intensity *= 1 - 0.25 * dark
    if (beam) {
      beam.quaternion.slerpQuaternions(wide.beam, onDog, dark)
      beam.scale.set(1 - 0.6 * dark, 1, 1 - 0.6 * dark)
    }
  }
  return { root, reset, update, walkers, hole }
}

// A video wall (entry `screen`): a smooth ribbon through the corners of the
// `on` mesh (an upright display that may bend round a corner), so the picture
// runs across it undistorted. It plays, silently, only while the station shows.
function buildScreen(info, model, root, sink) {
  const cfg = info.screen
  const find = (name) => model.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(name))
  const source = find(cfg.on)
  if (!source?.isMesh) { console.warn(`Station ${info.year}: screen not found: ${cfg.on}`); return null }
  const { position, uv } = source.geometry.attributes
  // Columns in reading order (the mesh's own u), and the height range.
  const columns = []
  let low = Infinity, high = -Infinity
  const point = new THREE.Vector3()
  model.updateWorldMatrix(true, true)
  for (let i = 0; i < position.count; i++) {
    model.worldToLocal(source.localToWorld(point.fromBufferAttribute(position, i)))
    low = Math.min(low, point.y)
    high = Math.max(high, point.y)
    if (!columns.some((c) => Math.hypot(c.x - point.x, c.z - point.z) < 0.02)) columns.push({ x: point.x, z: point.z, u: uv.getX(i) })
  }
  columns.sort((a, b) => a.u - b.u)
  let run = 0
  columns.forEach((c, i) => {
    if (i) run += Math.hypot(c.x - columns[i - 1].x, c.z - columns[i - 1].z)
    c.s = run
  })
  const vertices = [], uvs = [], index = []
  columns.forEach((c, i) => {
    vertices.push(c.x, low, c.z, c.x, high, c.z)
    uvs.push(c.s / run, 0, c.s / run, 1)
    if (i) index.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1)
  })
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(index)
  const video = document.createElement('video')
  video.muted = true
  video.loop = true
  video.playsInline = true
  video.preload = 'auto'
  video.src = cfg.video
  const texture = new THREE.VideoTexture(video)
  texture.colorSpace = THREE.NoColorSpace // nothing encodes the frame later, so show it as filmed
  const material = new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide, fog: false })
  material.color.setScalar(1.15)
  const mesh = new THREE.Mesh(geometry, material)
  mesh.name = 'VideoWall'
  mesh.frustumCulled = false
  model.add(mesh)
  source.visible = false
  for (const name of cfg.hide ?? []) { const node = find(name); if (node) node.visible = false }
  sink.geometries.push(geometry)
  sink.materials.push(material)
  sink.textures.push(texture)
  let playing = false
  return {
    root,
    material,
    update() {
      if (root.visible === playing) return
      playing = root.visible
      if (playing) video.play().catch(() => {})
      else video.pause()
    },
    dispose() {
      video.pause()
      video.removeAttribute('src')
      video.load()
    },
  }
}

// The crash (entry `crash`): a scripted panic over the 1929 hall, in seconds
// after its lights come up. The Dow draws itself across the boards, slides,
// then goes over a cliff; the phones ring, the tickers race and the lights
// sag; paper comes down; then it is over, and one lamp has gone out.
// Starts again on every reveal.
const _crashPoint = new THREE.Vector3()
function buildCrash(info, model, root, tickers, sink) {
  const cfg = info.crash
  const find = (name) => model.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(name))
  const clamp01 = (x) => Math.min(Math.max(x, 0), 1)
  const smooth = (x) => { const c = clamp01(x); return c * c * (3 - 2 * c) }
  let seed = 29
  const rand = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280 }

  // --- The boards: the chalkboard picture with the line drawn over its grid.
  // Coordinates are the picture's own, at 1000 x 685.
  const board = find(cfg.board)
  const source = board?.material?.map?.image
  let drawBoard = () => {}
  if (!source) console.warn(`Station ${info.year}: blackboard not found: ${cfg.board}`)
  else {
    const W = 1000, H = 685
    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext('2d')
    const old = board.material.map
    const texture = new THREE.CanvasTexture(canvas)
    texture.flipY = old.flipY
    texture.colorSpace = old.colorSpace
    texture.wrapS = old.wrapS
    texture.wrapT = old.wrapT
    texture.anisotropy = 8
    board.material.map = texture
    board.material.needsUpdate = true
    sink.textures.push(texture)
    const X0 = 133, X1 = 668
    const yOf = (v) => 232 + (300 - v) * 3.817
    // The day: anchors (fraction of the session, index), roughened between.
    const day = [[0, 298.9], [0.1, 294], [0.2, 287], [0.27, 283], [0.33, 288], [0.42, 280], [0.5, 276], [0.56, 268], [0.63, 275], [0.7, 281],
      [0.76, 274], [0.8, 270], [0.84, 259], [0.88, 250], [0.92, 249], [0.96, 257], [1, 260.64]]
    const line = []
    for (let i = 0; i < day.length - 1; i++) {
      const [a, va] = day[i], [b, vb] = day[i + 1]
      const steps = Math.max(2, Math.round((b - a) * 90))
      for (let k = 0; k < steps; k++) {
        const f = k / steps
        line.push([a + (b - a) * f, va + (vb - va) * f + (k ? (rand() - 0.5) * 4 : 0)])
      }
    }
    line.push([1, 260.64])
    const valueAt = (u) => {
      let i = 0
      while (i < line.length - 2 && line[i + 1][0] < u) i++
      const [a, va] = line[i], [b, vb] = line[i + 1]
      return va + (vb - va) * clamp01((u - a) / Math.max(b - a, 1e-6))
    }
    const slate = (x, y, w, h) => ctx.drawImage(source, 140 / W * source.width, 236 / H * source.height, 110 / W * source.width, 68 / H * source.height, x, y, w, h)
    let drawn = -1
    drawBoard = (time) => {
      // Most of the day goes by on the way in; the cliff takes the rest.
      const [edge, end] = cfg.cliff
      const u = time < edge ? 0.02 + 0.72 * clamp01(time / cfg.slide) : 0.74 + 0.26 * clamp01((time - edge) / (end - edge))
      const frame = time >= end + 0.1 ? 1e6 : Math.floor(time * 12)
      if (frame === drawn) return
      drawn = frame
      ctx.drawImage(source, 0, 0, W, H)
      if (u < 1) {
        // The index counts down with the line; at the close the board's own
        // chalked figures are left to show.
        const value = valueAt(u), change = value - 298.97
        slate(78, 146, 220, 70)
        slate(304, 136, 172, 84)
        ctx.textBaseline = 'middle'
        ctx.fillStyle = '#f1efe9'
        ctx.font = 'italic bold 66px "Trebuchet MS", "Gill Sans", sans-serif'
        ctx.fillText(value.toFixed(2), 84, 182, 208)
        ctx.fillStyle = '#ff5a52'
        ctx.font = 'italic bold 36px "Trebuchet MS", "Gill Sans", sans-serif'
        ctx.fillText(`\u25BC${change.toFixed(2)}`, 310, 160, 158)
        ctx.font = 'italic bold 30px "Trebuchet MS", "Gill Sans", sans-serif'
        ctx.fillText(`(${(change / 298.97 * 100).toFixed(1)}%)`, 350, 199, 116)
      }
      ctx.beginPath()
      for (const [at, v] of line) {
        if (at > u) break
        ctx.lineTo(X0 + (X1 - X0) * at, yOf(v))
      }
      const hx = X0 + (X1 - X0) * u, hy = yOf(valueAt(u))
      ctx.lineTo(hx, hy)
      ctx.lineJoin = ctx.lineCap = 'round'
      ctx.strokeStyle = '#ff4b43'
      ctx.lineWidth = 6.5
      ctx.stroke()
      if (u < 1) {
        ctx.fillStyle = '#ffd0c8'
        ctx.beginPath()
        ctx.arc(hx, hy, 8, 0, Math.PI * 2)
        ctx.fill()
      }
      texture.needsUpdate = true
    }
  }

  // --- Windows: a cold evening outside.
  const windows = []
  find(cfg.windows)?.traverse((child) => {
    if (!child.isMesh) return
    const own = child.material.clone()
    own.color.set('#31465f')
    own.emissive.set('#4d6f99')
    own.emissiveMap = null
    own.emissiveIntensity = 0.55
    child.material = own
    sink.materials.push(own)
    windows.push(own)
  })
  if (!windows.length) console.warn(`Station ${info.year}: windows not found: ${cfg.windows}`)

  // --- Desk lamps: the modelled bulb glows, a light hangs just under it.
  const glowTexture = makeSunTexture()
  sink.textures.push(glowTexture)
  const lamps = cfg.lamps.map((name, i) => {
    const bulb = find(name)
    const light = root.userData.lamps[i]
    if (!bulb) { console.warn(`Station ${info.year}: lamp not found: ${name}`); return null }
    const material = new THREE.MeshBasicMaterial({ color: '#ffd9a0', fog: false })
    bulb.traverse((child) => { if (child.isMesh) child.material = material })
    bulb.scale.multiplyScalar(2.2) // modelled 1 cm across
    const glowMaterial = new THREE.SpriteMaterial({ map: glowTexture, color: '#ffb35c', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0 })
    const glow = new THREE.Sprite(glowMaterial)
    bulb.getWorldPosition(light.position)
    light.position.y -= 0.02
    model.add(glow)
    glow.position.copy(model.worldToLocal(bulb.getWorldPosition(_crashPoint)))
    glow.scale.setScalar(0.3)
    sink.materials.push(material, glowMaterial)
    return { light, material, glowMaterial }
  }).filter(Boolean)

  // --- Phones: the handsets jump in their cradles.
  const phones = cfg.phones.map((name, i) => {
    const node = find(name)
    if (!node) console.warn(`Station ${info.year}: phone not found: ${name}`)
    return node && { node, at: node.position.clone(), turn: node.rotation.clone(), delay: i * 0.9 }
  }).filter(Boolean)

  // --- Paper: sheets let go from above, each already knowing where it will
  // lie (on the floor, or on whatever is under it).
  const sheetCanvas = document.createElement('canvas')
  sheetCanvas.width = 64
  sheetCanvas.height = 84
  const ink = sheetCanvas.getContext('2d')
  ink.fillStyle = '#d9cfb8'
  ink.fillRect(0, 0, 64, 84)
  ink.fillStyle = '#6a6255'
  ink.fillRect(8, 8, 34, 4)
  for (let y = 18; y < 76; y += 6) ink.fillRect(8, y, 30 + ((y * 7) % 19), 1.6)
  const sheetTexture = new THREE.CanvasTexture(sheetCanvas)
  sheetTexture.colorSpace = THREE.SRGBColorSpace
  const sheetGeometry = new THREE.PlaneGeometry(0.085, 0.112).rotateX(-Math.PI / 2)
  const sheetMaterial = new THREE.MeshStandardMaterial({ map: sheetTexture, side: THREE.DoubleSide, roughness: 1, metalness: 0, fog: false })
  const paper = new THREE.InstancedMesh(sheetGeometry, sheetMaterial, cfg.sheets)
  paper.name = 'CrashPaper'
  paper.frustumCulled = false
  paper.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  sink.geometries.push(sheetGeometry)
  sink.materials.push(sheetMaterial)
  sink.textures.push(sheetTexture)
  const inside = (x, z) => {
    let hit = false
    for (let i = 0, j = cfg.floor.length - 1; i < cfg.floor.length; j = i++) {
      const [xi, zi] = cfg.floor[i], [xj, zj] = cfg.floor[j]
      if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) hit = !hit
    }
    return hit
  }
  const solid = []
  model.updateWorldMatrix(true, true)
  model.traverse((child) => { if (child.isMesh && !child.isSkinnedMesh && !/^Ticker|Blackboard/.test(child.name)) solid.push(child) })
  const ray = new THREE.Raycaster()
  const down = new THREE.Vector3(0, -1, 0)
  const sheets = []
  for (let tries = 0; sheets.length < cfg.sheets && tries < cfg.sheets * 8; tries++) {
    const x = -1.4 + rand() * 3.7, z = -0.8 + rand() * 3.7
    if (!inside(x, z)) continue
    ray.set(model.localToWorld(_crashPoint.set(x, 1.9, z)), down)
    const hit = ray.intersectObjects(solid, false)[0]
    const y = hit ? model.worldToLocal(hit.point.clone()).y : 0
    if (y > 0.45) continue // not on lamps, chair backs or cabinets
    sheets.push({
      x, y: Math.max(y, 0) + 0.004 + sheets.length * 0.00008, z,
      start: cfg.rain[0] + (cfg.rain[1] - cfg.rain[0]) * rand() ** 1.4, // thickest at first
      speed: 0.42 + rand() * 0.3, swing: 0.1 + rand() * 0.16, rate: 1.6 + rand() * 1.6, phase: rand() * 6.28,
      yaw: rand() * 6.28, spin: (rand() - 0.5) * 2, tilt: (rand() - 0.5) * 0.08,
    })
  }
  model.add(paper)
  const pose = new THREE.Object3D()
  pose.rotation.order = 'YXZ'

  const spot = root.userData.spot
  const [cliffStart, cliffEnd] = cfg.cliff
  // Brownouts: [when, depth, half-width], seconds from the cliff's edge. Few,
  // slow and soft on purpose: never a strobe (well under three flashes a second).
  const SAGS = [[1.5, 0.35, 0.5], [6, 0.4, 0.7], [9.5, 0.55, 0.8]]
  const sag = (t) => SAGS.reduce((level, [at, depth, half]) => level * (1 - depth * (1 - smooth(Math.abs(t - at) / half))), 1)
  let time = 0
  const entry = { root, wasVisible: false, reset() { time = 0 }, update: null }
  entry.update = (dt, sounds) => {
    const was = time
    time += dt
    drawBoard(time)
    if (was < cfg.bell && time >= cfg.bell) sounds?.play('bell', board.getWorldPosition(_crashPoint))
    const panic = smooth((time - cliffStart) / 1.2) * (1 - smooth((time - cliffEnd - 5) / 5)) // 0..1..0
    const over = smooth((time - cliffEnd - 4) / 6) // the quiet after
    tickers.forEach((ticker, i) => {
      ticker.rush = 1 + 2.2 * panic
      if (ticker.printing) sounds?.loop(`ticker${i}`, 'ticker', ticker.mouth, { gain: (0.6 + 0.4 * panic) * (1 - 0.55 * over), rate: 1 + 0.22 * panic })
    })
    // The stage light sags with the market and settles lower.
    spot.intensity *= (1 - 0.3 * over) * sag(time - cliffStart)
    lamps.forEach(({ light, material, glowMaterial }, i) => {
      let level = smooth((time - 0.6 - i * 0.5) / 0.25) * sag(time - cliffStart - 0.12)
      if (i === 1 && time > cfg.lampOut) { // dims, rallies, then goes
        const t = time - cfg.lampOut
        level *= (1 - 0.7 * (1 - smooth(Math.abs(t - 0.5) / 0.5))) * (1 - smooth((t - 1.3) / 0.9))
      }
      light.intensity = 0.42 * level
      material.color.setRGB(0.12 + 4 * level, 0.1 + 2.7 * level, 0.08 + 1.3 * level)
      glowMaterial.opacity = 0.4 * level
    })
    for (const phone of phones) {
      const { node, at, turn, delay } = phone
      const t = time - delay
      const ringing = t > cfg.ring[0] && time < cfg.ring[1] - 0.3 && (t - cfg.ring[0]) % 2.1 < 1.25
      if (ringing && !phone.ringing) sounds?.play('phone', node.getWorldPosition(_crashPoint), { rate: 1 - delay * 0.06 }) // no two phones quite alike
      phone.ringing = ringing
      const k = ringing ? 1 : 0
      node.position.set(at.x + k * 0.35 * Math.sin(t * 71), at.y, at.z - k * (0.9 + 0.9 * Math.abs(Math.sin(t * 62)))) // its own -z is up
      node.rotation.set(turn.x, turn.y + k * 0.05 * Math.sin(t * 66), turn.z + k * 0.04 * Math.sin(t * 58))
    }
    sheets.forEach((sheet, i) => {
      const t = time - sheet.start
      const fall = (cfg.top - sheet.y) / sheet.speed
      if (t <= 0) pose.scale.setScalar(0)
      else {
        pose.scale.setScalar(1)
        const left = Math.max(fall - t, 0) // seconds still to fall
        const loose = Math.min(left / 0.5, 1) // flattens out as it lands
        const a = left * sheet.rate + sheet.phase
        // Side to side like a falling leaf, highest at the ends of each swing.
        const swing = sheet.swing * loose
        pose.position.set(
          sheet.x + Math.cos(sheet.yaw) * Math.sin(a) * swing * 1.6,
          sheet.y + left * sheet.speed + loose * swing * 0.35 * Math.sin(a) ** 2,
          sheet.z - Math.sin(sheet.yaw) * Math.sin(a) * swing * 1.6)
        pose.rotation.set(sheet.tilt * loose * 6, sheet.yaw + sheet.spin * left, loose * 0.9 * Math.cos(a) * Math.sign(sheet.rate))
      }
      pose.updateMatrix()
      paper.setMatrixAt(i, pose.matrix)
    })
    paper.count = sheets.length
    paper.instanceMatrix.needsUpdate = true
  }
  return entry
}

// Sparks struck by a clip (entry `sparks`): each time `action` passes `at` a
// flash pops at `point` and a handful of hot streaks fly off, fall, and skip
// once or twice off the `floor`, cooling from white to red. Model units.
const _sparkEye = new THREE.Vector3()
const _sparkSide = new THREE.Vector3()
const _sparkView = new THREE.Vector3()
const _sparkTail = new THREE.Vector3()
function buildSparks(info, model, action, root, sink) {
  const cfg = info.sparks
  const MAX = cfg.count[1]
  const GRAVITY = 6
  const origin = new THREE.Vector3().fromArray(cfg.point)
  const sparks = Array.from({ length: MAX }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), age: 1, life: 0 }))
  // One camera-facing streak per spark, two triangles each.
  const geometry = new THREE.BufferGeometry()
  const points = new THREE.Float32BufferAttribute(new Float32Array(MAX * 12), 3).setUsage(THREE.DynamicDrawUsage)
  const colors = new THREE.Float32BufferAttribute(new Float32Array(MAX * 12), 3).setUsage(THREE.DynamicDrawUsage)
  geometry.setAttribute('position', points)
  geometry.setAttribute('color', colors)
  const index = []
  for (let i = 0; i < MAX; i++) index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3)
  geometry.setIndex(index)
  const glow = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }
  const material = new THREE.MeshBasicMaterial({ ...glow, vertexColors: true, side: THREE.DoubleSide })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.name = 'PickaxeSparks'
  mesh.frustumCulled = false
  mesh.renderOrder = 11
  const flashTexture = makeSunTexture()
  const flashMaterial = new THREE.SpriteMaterial({ ...glow, map: flashTexture })
  const flash = new THREE.Sprite(flashMaterial)
  flash.name = 'PickaxeFlash'
  flash.position.copy(origin)
  flash.renderOrder = 11
  mesh.visible = flash.visible = false
  model.add(mesh, flash)
  sink.geometries.push(geometry)
  sink.materials.push(material, flashMaterial)
  sink.textures.push(flashTexture)

  const FLASH = 0.12 // seconds
  let last = 0
  let flashAge = Infinity
  let power = 1
  const heard = new THREE.Vector3()
  const strike = (sounds) => {
    power = 0.7 + Math.random() * 0.5
    // The harder it lands, the more sparks and the louder it rings.
    sounds?.play('pickaxe', model.localToWorld(heard.copy(origin)), { gain: 0.35 + 0.65 * power, rate: 0.95 + Math.random() * 0.1 })
    flashAge = 0
    const count = Math.round(cfg.count[0] + Math.random() * (MAX - cfg.count[0]))
    sparks.forEach((spark, i) => {
      if (i >= count) { spark.life = 0; return }
      const around = Math.random() * Math.PI * 2
      const lift = 0.25 + Math.random() * 0.75 // out low across the rock, or up
      const out = Math.sqrt(1 - Math.min(lift * lift, 0.95))
      const speed = (1.2 + Math.random() * 2.4) * power
      spark.p.copy(origin)
      spark.v.set(Math.cos(around) * out, lift, Math.sin(around) * out).multiplyScalar(speed)
      spark.age = 0
      spark.life = 0.25 + Math.random() * 0.5
    })
  }
  const update = (dt, camera, sounds) => {
    const now = action.time
    const playing = action.isRunning() && action.getEffectiveWeight() > 0.5
    if (playing && now !== last && (last <= now ? last < cfg.at && now >= cfg.at : now >= cfg.at)) strike(sounds)
    last = now
    flashAge += dt
    const f = 1 - flashAge / FLASH
    flash.visible = f > 0
    if (f > 0) {
      flash.scale.setScalar((0.22 + 0.3 * (1 - f)) * power)
      flashMaterial.color.setRGB(5 * f, 3.6 * f, 1.8 * f)
    }
    if (!camera) return
    model.worldToLocal(camera.getWorldPosition(_sparkEye))
    let alive = false
    sparks.forEach((spark, i) => {
      const o = i * 4
      spark.age += dt
      if (spark.age >= spark.life) {
        for (let k = 0; k < 4; k++) points.setXYZ(o + k, 0, 0, 0) // no area, not drawn
        return
      }
      alive = true
      spark.v.y -= GRAVITY * dt
      spark.p.addScaledVector(spark.v, dt)
      if (spark.p.y < cfg.floor && spark.v.y < 0) {
        spark.p.y = cfg.floor
        spark.v.set(spark.v.x * 0.6, -spark.v.y * 0.4, spark.v.z * 0.6)
      }
      const cool = spark.age / spark.life
      _sparkTail.copy(spark.p).addScaledVector(spark.v, -Math.min(0.045, spark.age))
      _sparkView.subVectors(_sparkEye, spark.p)
      _sparkSide.crossVectors(spark.v, _sparkView).normalize().multiplyScalar(0.012 * (1 - 0.5 * cool))
      points.setXYZ(o, spark.p.x - _sparkSide.x, spark.p.y - _sparkSide.y, spark.p.z - _sparkSide.z)
      points.setXYZ(o + 1, spark.p.x + _sparkSide.x, spark.p.y + _sparkSide.y, spark.p.z + _sparkSide.z)
      points.setXYZ(o + 2, _sparkTail.x - _sparkSide.x * 0.3, _sparkTail.y - _sparkSide.y * 0.3, _sparkTail.z - _sparkSide.z * 0.3)
      points.setXYZ(o + 3, _sparkTail.x + _sparkSide.x * 0.3, _sparkTail.y + _sparkSide.y * 0.3, _sparkTail.z + _sparkSide.z * 0.3)
      const heat = 1 - cool
      const r = 6 * heat + 0.4, g = 4.2 * heat * heat, b = 2.2 * heat * heat * heat
      colors.setXYZ(o, r, g, b)
      colors.setXYZ(o + 1, r, g, b)
      colors.setXYZ(o + 2, r * 0.15, g * 0.08, 0)
      colors.setXYZ(o + 3, r * 0.15, g * 0.08, 0)
    })
    mesh.visible = alive
    points.needsUpdate = true
    colors.needsUpdate = true
  }
  return { root, update }
}

// A shovelful of dirt (entry `dirt`), following a shoveling clip: clods heap up
// on the blade while it is in the soil, ride it, and are thrown onto a pile,
// where they sink in; crumbs fly from the dig and fall off on the way up, with
// a puff of dust at the dig and the landing. Positions are in model space.
const _dirtTool = new THREE.Matrix4()
const _dirtPoint = new THREE.Vector3()
const _dirtScale = new THREE.Vector3()
const _dirtMatrix = new THREE.Matrix4()
const _dirtSpin = new THREE.Quaternion()
function buildDirt(info, model, action, root, sink) {
  const cfg = info.dirt
  const find = (name) => model.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(name))
  const tool = find(cfg.tool)
  if (!tool) { console.warn(`Station ${info.year}: dirt tool not found: ${cfg.tool}`); return null }
  const rnd = (a, b) => a + Math.random() * (b - a)
  const LOAD = 46, SHED = 12, DIG = 16
  const GRAVITY = 6
  // Where clods land: points on the pile's own surface, found once.
  const pile = find(cfg.pile)
  const landings = []
  if (pile) {
    const ray = new THREE.Raycaster()
    const down = new THREE.Vector3(0, -1, 0)
    model.updateWorldMatrix(true, true)
    for (let i = 0; i < 60; i++) {
      const at = new THREE.Vector3(rnd(...cfg.land.x), 0, rnd(...cfg.land.z))
      ray.set(model.localToWorld(at.clone().setY(2)), down)
      const hit = ray.intersectObject(pile, true)[0]
      landings.push(hit ? model.worldToLocal(hit.point.clone()) : at.setY(cfg.ground))
    }
  } else console.warn(`Station ${info.year}: dirt pile not found: ${cfg.pile}`)
  if (!landings.length) landings.push(new THREE.Vector3(rnd(...cfg.land.x), cfg.ground, rnd(...cfg.land.z)))

  const geometry = new THREE.IcosahedronGeometry(1, 0)
  const material = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, flatShading: true, fog: false })
  const mesh = new THREE.InstancedMesh(geometry, material, LOAD + SHED + DIG)
  mesh.name = 'ShovelDirt'
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  model.add(mesh)
  const tint = new THREE.Color()
  const bits = Array.from({ length: LOAD + SHED + DIG }, (_, i) => {
    const load = i < LOAD
    // Heaped on the blade: a low dome, 24 cm across and 30 long.
    const r = Math.sqrt(Math.random()), a = Math.random() * Math.PI * 2
    const size = load ? rnd(0.026, 0.056) : rnd(0.012, 0.026)
    mesh.setColorAt(i, tint.set(cfg.color).multiplyScalar(rnd(0.65, 1.15)))
    return {
      kind: load ? 'load' : i < LOAD + SHED ? 'shed' : 'dig',
      seat: new THREE.Vector3(cfg.blade[0] + Math.cos(a) * r * 12, cfg.blade[1] + (1 - r * r) * rnd(2, 11), cfg.blade[2] + Math.sin(a) * r * 15),
      shape: new THREE.Vector3(rnd(0.8, 1.25), rnd(0.65, 1), rnd(0.8, 1.25)).multiplyScalar(size),
      turn: new THREE.Quaternion().random(),
      axis: new THREE.Vector3().randomDirection(),
      spin: rnd(3, 10),
      order: Math.random(), // when it joins the load, falls off, or leaves the blade
      state: 'hidden',      // hidden | riding | flying | resting
      p: new THREE.Vector3(), v: new THREE.Vector3(), ground: cfg.ground, rest: 0,
    }
  })
  mesh.instanceColor.needsUpdate = true

  const dustTextures = [makeCloudTexture(5), makeCloudTexture(6)]
  const dust = Array.from({ length: 10 }, (_, i) => {
    const dustMaterial = new THREE.SpriteMaterial({ map: dustTextures[i % 2], color: cfg.dust, transparent: true, opacity: 0, depthWrite: false, fog: false })
    const sprite = new THREE.Sprite(dustMaterial)
    sprite.visible = false
    sprite.renderOrder = 9
    model.add(sprite)
    sink.materials.push(dustMaterial)
    return { sprite, age: 1, life: 0, size: 1, v: new THREE.Vector3() }
  })
  sink.geometries.push(geometry)
  sink.materials.push(material)
  sink.textures.push(...dustTextures)
  let nextDust = 0
  const puff = (at, count, size, strength) => {
    for (let i = 0; i < count; i++) {
      const d = dust[nextDust++ % dust.length]
      d.age = 0
      d.life = rnd(0.7, 1.3)
      d.size = size * rnd(0.7, 1.2)
      d.strength = strength
      d.sprite.position.copy(at).add(_dirtPoint.set(rnd(-0.12, 0.12), rnd(0, 0.08), rnd(-0.12, 0.12)))
      d.v.set(rnd(-0.12, 0.12), rnd(0.08, 0.2), rnd(-0.12, 0.12))
    }
  }
  const fly = (bit, vx, vy, vz, ground) => {
    bit.state = 'flying'
    bit.v.set(vx, vy, vz)
    bit.ground = ground
    bit.rest = 0
  }

  let last = action.time
  let landed = true
  const heard = new THREE.Vector3()
  const update = (dt, sounds) => {
    const now = action.time
    if (now < last) { // a new cycle: anything still about has had its time
      for (const bit of bits) if (bit.state === 'riding') bit.state = 'hidden'
      last = -1
    }
    const passed = (at) => last < at && now >= at
    // The blade, in model space, after this frame's animation.
    model.updateWorldMatrix(true, false)
    tool.updateWorldMatrix(true, false)
    _dirtTool.copy(model.matrixWorld).invert().multiply(tool.matrixWorld)

    if (passed(cfg.dig)) puff(_dirtPoint.set(cfg.blade[0], 0, cfg.blade[2] + 14).applyMatrix4(_dirtTool).setY(cfg.ground).clone(), 3, 0.4, 0.3)
    if (passed(cfg.toss)) landed = false
    const vary = () => 0.93 + Math.random() * 0.14
    if (passed(cfg.dig)) sounds?.play('dig', model.localToWorld(heard.set(cfg.blade[0], 0, cfg.blade[2] + 14).applyMatrix4(_dirtTool)), { rate: vary() })
    if (passed(cfg.toss + 0.5)) sounds?.play('dirt', model.localToWorld(heard.copy(landings[0])), { rate: vary() })
    bits.forEach((bit, i) => {
      if (bit.kind === 'load') {
        if (passed(cfg.fill[0] + bit.order * (cfg.fill[1] - cfg.fill[0]))) bit.state = 'riding'
        if (bit.state === 'riding' && now >= cfg.toss + bit.order * 0.16) {
          // Thrown: whatever arc lands it on its spot on the pile.
          bit.p.copy(bit.seat).applyMatrix4(_dirtTool)
          const spot = landings[Math.floor(Math.random() * landings.length)]
          const time = rnd(0.42, 0.66)
          fly(bit, (spot.x - bit.p.x) / time, (spot.y - bit.p.y) / time + 0.5 * GRAVITY * time, (spot.z - bit.p.z) / time, spot.y)
        }
      } else if (bit.kind === 'shed') {
        if (passed(cfg.shed[0] + bit.order * (cfg.shed[1] - cfg.shed[0]))) {
          bit.p.set(cfg.blade[0] + (Math.random() < 0.5 ? -13 : 13), cfg.blade[1], cfg.blade[2] + rnd(-10, 16)).applyMatrix4(_dirtTool)
          fly(bit, rnd(-0.15, 0.15), rnd(-0.1, 0.2), rnd(-0.1, 0.2), cfg.ground)
        }
      } else if (passed(cfg.dig + (i % 2) * 0.35 + bit.order * 0.08)) {
        bit.p.set(cfg.blade[0] + rnd(-10, 10), 0, cfg.blade[2] + 14).applyMatrix4(_dirtTool)
        bit.p.y = cfg.ground
        fly(bit, rnd(-0.7, 0.7), rnd(0.8, 1.7), rnd(-0.2, 0.9), cfg.ground)
      }

      let scale = 1
      if (bit.state === 'riding') {
        bit.p.copy(bit.seat).applyMatrix4(_dirtTool)
      } else if (bit.state === 'flying') {
        bit.v.y -= GRAVITY * dt
        bit.p.addScaledVector(bit.v, dt)
        bit.turn.premultiply(_dirtSpin.setFromAxisAngle(bit.axis, bit.spin * dt))
        if (bit.v.y < 0 && bit.p.y <= bit.ground) {
          bit.p.y = bit.ground
          bit.state = 'resting'
          if (bit.kind === 'load' && !landed) { landed = true; puff(bit.p, 5, 0.55, 0.38) }
        }
      } else if (bit.state === 'resting') {
        // Lies a moment, then settles into the pile.
        bit.rest += dt
        scale = 1 - Math.min(Math.max((bit.rest - 0.9) / 0.9, 0), 1)
        if (scale <= 0) bit.state = 'hidden'
      }
      if (bit.state === 'hidden') scale = 0
      _dirtScale.copy(bit.shape).multiplyScalar(scale)
      mesh.setMatrixAt(i, _dirtMatrix.compose(bit.p, bit.turn, _dirtScale))
    })
    mesh.instanceMatrix.needsUpdate = true
    for (const d of dust) {
      d.age += dt
      const x = d.life > 0 ? d.age / d.life : 1
      d.sprite.visible = x < 1
      if (x >= 1) continue
      d.sprite.position.addScaledVector(d.v, dt)
      d.sprite.scale.setScalar(d.size * (0.5 + 0.8 * Math.sqrt(x)))
      d.sprite.material.opacity = d.strength * Math.min(x * 8, 1) * (1 - x) * (1 - x)
    }
    last = now
  }
  return { root, update }
}

function buildSequence(info, model, animations, root, gusher) {
  const seq = info.sequence
  const byName = (name) => animations.find((clip) => clip.name === name)
  const mixer = new THREE.AnimationMixer(model)
  mixer.timeScale = info.animationSpeed ?? 1
  const fade = seq.fade ?? 0.35
  const idleClip = byName(seq.idle || 'idle')
  if (!idleClip) console.warn(`Station ${info.year}: idle clip not found: ${seq.idle || 'idle'}`)
  const idle = idleClip ? mixer.clipAction(idleClip).setLoop(THREE.LoopRepeat, Infinity) : null
  const queue = []
  for (const item of seq.then || []) {
    const { name, times = 1, reverse = false, for: seconds = null } = typeof item === 'string' ? { name: item } : item
    const clip = byName(name)
    if (!clip) { console.warn(`Station ${info.year}: sequence clip not found: ${name}`); continue }
    // One action per clip: a repeated or reversed step reconfigures it.
    queue.push({ action: mixer.clipAction(clip), clip, times, reverse, seconds })
  }
  const shakeAt = seq.shake?.at ?? 4
  const shakeFor = Math.max(seq.shake?.for ?? 3, 0.01)
  const tremorAt = seq.tremor?.at ?? Infinity
  const tremorFor = Math.max(seq.tremor?.for ?? 3, 0.01)
  const fit = model.parent // the station's scaled group; jogged in place for the tremor
  const eruptAt = seq.erupt?.at ?? shakeAt + shakeFor
  const rise = Math.max(seq.erupt?.rise ?? 1.2, 0.01)
  const cheers = seq.cheers
  const cheerer = cheers && (model.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(cheers.from)) || model)
  const celebrateAt = eruptAt + (seq.erupt?.delay ?? 0.5)

  const entry = { mixer, root, delay: 0, delayRemaining: 0, wasVisible: false, restart: null, tick: null, shake: 0 }
  let time = 0
  let step = -1
  let current = null
  let celebrating = false
  let blown = false
  const mouth = new THREE.Vector3() // where the well is heard from
  let stepEndsAt = Infinity // a timed step advances at this sequence time
  // Start a step: its action restarts with the step's loop count and
  // direction and fades in over the one playing (the same action, as with
  // Rallying forward then back, just turns around in place).
  const play = ({ action, clip, times = 1, reverse = false, seconds = null }) => {
    if (!action) return
    const timed = seconds != null
    action.reset()
    action.setLoop(timed || times > 1 ? THREE.LoopRepeat : THREE.LoopOnce, timed ? Infinity : times)
    action.clampWhenFinished = !timed
    action.timeScale = reverse ? -1 : 1
    if (reverse) action.time = clip.duration
    action.play()
    if (current && current !== action) current.crossFadeTo(action, fade, false)
    current = action
    stepEndsAt = timed ? time + seconds : Infinity
  }
  const idleStep = { action: idle, clip: idleClip, seconds: Infinity }
  const advance = () => {
    step += 1
    play(step < queue.length ? queue[step] : idleStep)
  }
  mixer.addEventListener('finished', (e) => {
    if (e.action === current && stepEndsAt === Infinity && step < queue.length) advance()
  })
  entry.restart = () => {
    time = 0
    step = -1
    celebrating = false
    blown = false
    mixer.stopAllAction()
    current = null
    play(idleStep)
    entry.shake = 0
    fit.position.set(0, 0, 0)
    if (gusher) {
      gusher.active = false
      gusher.material.uniforms.uTime.value = 0
      gusher.material.uniforms.uOpacity.value = 0
      gusher.mesh.scale.y = gusher.height * 0.02
      if (gusher.splats) setSplats(gusher.splats, -1)
    }
  }
  entry.tick = (dt, sounds) => {
    const was = time
    time += dt
    if (cheers) {
      for (const [at, gain] of cheers.at) {
        if (was < at && time >= at) sounds?.play(cheers.sound, cheerer.getWorldPosition(mouth), { gain })
      }
    }
    // Tremor envelope: builds to the blow, spikes with it, settles in a
    // second and a half. Shared by the diorama shiver and the camera shake.
    const envelope = (at, len) => {
      if (time < at) return 0
      if (time < eruptAt) { const x = Math.min((time - at) / len, 1); return x * x * (3 - 2 * x) }
      return 1.4 * Math.max(0, 1 - (time - eruptAt) / 1.5)
    }
    entry.shake = envelope(shakeAt, shakeFor)
    // The diorama jogs in place (mostly vertical, a ground rumble) by a few
    // millimetres, from incommensurate sines.
    const trembling = envelope(tremorAt, tremorFor)
    const tremor = trembling * 0.008
    if (gusher) {
      // The ground is felt all round before the well is heard from where it
      // stands: a roar as it comes in, easing to a steady rush behind the
      // dancing. Two takes at different speeds, so no repeat is heard.
      if (trembling > 0.02) sounds?.loop('quake', 'quake', null, { gain: Math.min(trembling, 1.2) ** 1.5, rate: 0.8 + 0.15 * Math.min(trembling, 1) })
      if (time >= eruptAt) {
        gusher.mesh.getWorldPosition(mouth)
        if (!blown) sounds?.play('blow', mouth, { rate: 0.85 })
        blown = true
        const since = time - eruptAt
        const rush = Math.min(since / rise, 1) * (0.35 + 0.65 * Math.exp(-Math.max(since - 3, 0) / 3))
        sounds?.loop('gushLow', 'gush', mouth, { gain: 0.8 * rush, rate: 0.62 })
        sounds?.loop('gushHigh', 'gush', mouth, { gain: 0.5 * rush, rate: 0.87 })
      }
    }
    fit.position.set(
      Math.sin(time * 43.1) * tremor * 0.5,
      (Math.sin(time * 53.7) + 0.5 * Math.sin(time * 31.1 + 1.0)) * tremor,
      Math.sin(time * 37.3 + 2.0) * tremor * 0.5
    )
    if (gusher && time >= eruptAt) {
      const e = Math.min((time - eruptAt) / rise, 1)
      gusher.active = true
      gusher.mesh.scale.y = gusher.height * Math.max(e * e * (3 - 2 * e), 0.02)
      gusher.material.uniforms.uOpacity.value = Math.min(e * 2, 1)
      if (gusher.splats) setSplats(gusher.splats, time - eruptAt)
    }
    if (!celebrating && time >= celebrateAt) {
      celebrating = true
      advance()
    } else if (time >= stepEndsAt) {
      advance()
    }
  }
  return entry
}

class FloatingGallery extends THREE.Group {
  constructor(curve) {
    super()
    
    this.curve = curve // Store curve reference
    this.images = []
    this.textures = [] // Track textures for disposal
    this.materials = [] // Track materials for disposal
    this.geometries = [] // Track geometries for disposal
    this.imageData = [
      {
        // Test station: a glTF diorama in place of the image. `width` is
        // the fitted size of its longest side; the ride slows here.
        model: '/models/alchemyDiorama2.glb?v=potion-fx-4',
        animationSpeed: 1 / 3, // Eight-second source clip plays over 24 seconds.
        year: 'ALCHEMY',
        hum: 'lab', // heard for as long as the station shows
        description: 'The first station',
        spotLead: 1.0,        // light strikes ~3 s later than the default 4.9 (full speed: ~0.92 units/s)
        shelf: 1,             // see SHELF; ?spothelper=1 logs every shelf's range
        width: 3.5,
        height: 3.5,
        radialOffset: -2.5,      // Distance from center of tunnel (sign = side)
        ahead: 0.9,              // and set this far on up the track, so the cart pulls up short of it and never rounds its wall
        angle: -Math.PI,             // Angle around tunnel (radians)
        verticalOffset: 1.2,     // Additional vertical offset
        rotateY: Math.PI/0.7       // Rotate 180 degrees around Y-axis
      },
      {
        // Tulipmania: the merchant's speculative bubble rises and bursts.
        model: '/models/tulipmania.glb?v=tulip-fx-6',
        focusPoint: [-0.1, 1.15, 8.4], // Merchant's upper body in exported scene coordinates.
        animationSpeed: 1 / 3, // Ten-second source clip plays over 30 seconds.
        animationDelay: 3, // Real seconds holding the opening pose after the station lights up.
        once: true,        // the bubble rises and bursts once per pass, then holds (no loop)
        // The windmill: its exported clip is static, so the blade turns by script
        // about its own axle (the mesh's thin axis), slowly, while the station shows.
        spin: [{ node: 'Blade', axis: 'x', rpm: 4 }],
        year: 'TULIPMANIA',
        description: 'A fortune blooms, then the bubble bursts.',
        hold: 0.73,           // crawl half-window for this station only (STATION.hold elsewhere)
        spotLead: 1.5,        // light strikes later here: the cart climbs up to this shelf
        // A sunlit market (sun + sky lights, sky-blue tunnel; see DAYLIGHT) that
        // clouds over when the bubble pops: clip time 6.3 s at a third speed,
        // after the 3 s opening hold, is ~22 s after the station lights.
        // The day stays round the diorama; the tunnel beyond it is dark.
        // Heard: a calm day, until thunder rolls through as the bubble pops. It is
        // spent by the time the guide gets to the silence at the auction.
        weather: { calm: 'pastoral', storm: 'storm', at: 21.7 },
        daylight: { gloom: { at: 22, over: 5 }, pocket: { radius: 2.7, soft: 0.35 }, zenith: '#3f86dc', horizon: '#a3cbf0' },
        shelf: 2,
        shelfOffset: -1.9,    // world units before the shelf's middle (was curvePosition 0.180)
        width: 3.5,
        height: 3.5,
        radialOffset: 2.2,
        angle: -Math.PI,
        verticalOffset: 1.1,
        rotateY: -Math.PI /0.7
      },
      {
        // Gold rush: the miner works his claim. The export carries five
        // clips on one rig, so only the named one plays.
        model: '/models/goldRushDiorama.glb?v=4',
        // Miner 2 swings the pickaxe (first clip = the interlude's main loop);
        // miner 1 shovels at full speed. The Shoveling export also carries
        // miner 2's bones, so it is limited to miner 1's hierarchy, and the
        // shovel's own clip is stretched to the shoveling loop so they stay in step.
        clips: [
          'MiningGround2',
          { name: 'Shoveling', under: 'Miner1_Empty', speed: 1 },
          { name: 'ShovelAction', speed: 1, syncTo: 'Shoveling' },
        ],
        animationSpeed: 0.5,  // default speed for the clips above (the swing)
        interlude: { clip: 'wipe_sweat', every: 10 }, // one wipe after every ten swings
        // Sparks as the pick bites the rock (see buildSparks). Clip seconds and
        // the contact point (exported scene coordinates) were traced from the
        // pick's tip in MiningGround2; retrace both if that clip or the rocks move.
        sparks: { clip: 'MiningGround2', at: 0.545, point: [-3.42, -0.26, -1.69], floor: -0.5, count: [14, 26] },
        // Miner 1's shovelful (see buildDirt), in Shoveling clip seconds, traced
        // from the blade: it bites at `dig`, fills under the soil over `fill`,
        // rides up shedding crumbs over `shed`, and is thrown at `toss` onto the
        // `pile` ahead of him. `blade` is the middle of the blade's upper face in
        // the shovel's own units (cm); `land` the patch of pile it lands on.
        dirt: {
          clip: 'Shoveling', tool: 'Shovel', blade: [1.3, 3, 122],
          dig: 1.15, fill: [1.9, 2.5], shed: [2.8, 3.9], toss: 4.1,
          pile: 'SM_Env_Dirt_Pile_01', land: { x: [-0.55, 0.0], z: [3.95, 4.5] }, ground: -0.42,
          color: '#6f6656',     // the pile's own grey-brown, a little lighter
          dust: '#b09c80',
        },
        hide: ['Icosphere'],  // node names to hide
        // emissive: { lambert1727: 0 } would switch off the gold ore's glow
        // (material name -> emissive intensity).
        year: 'GOLD RUSH',
        description: 'Everyone digs; a few strike it rich.',
        spotLead: 2.1,        // light strikes ~3 s later than the default 4.9
        shelf: 3,
        width: 3.5,
        height: 3.5,
        radialOffset: -2.1,   // same side as Alchemy (stations alternate)
        angle: -Math.PI,
        verticalOffset: -0.2,
        rotateY: Math.PI / 0.5
      },
      {
        // Oil field: the wildcatter's gusher under a desert sun. The rig
        // ships several Mixamo clips; only the idle plays.
        model: '/models/Oil_Field_Gusher.glb?v=2',
        hold: 1.2,            // a long stop: 14 s of idle anticipation, then the strike and a ~30 s celebration
        // The strike, in seconds after the station lights (see buildSequence):
        // the wildcatter idles, the ground trembles, the well blows, and he
        // celebrates through the clips below before idling again. Rallying
        // walks him off his mark, so it is played back in reverse to return.
        sequence: {
          idle: 'idle',
          tremor: { at: 14, for: 3 },   // the diorama itself shivers first
          shake: { at: 15.5, for: 1.5 }, // the camera joins, faintly, just before the blow
          erupt: { at: 18, rise: 1.2, delay: 0.5 },
          // He whoops as it blows, and once more when the guide has called him the
          // advertisement: [seconds, loudness].
          cheers: { sound: 'woohoo', from: 'mixamorig:Head', at: [[19.9, 1], [55.8, 0.7]] },
          then: [
            { name: 'Victory', times: 2 },
            { name: 'Jumping', times: 2 },
            'Rallying',
            { name: 'Rallying', reverse: true },
            { name: 'idle', for: 3 },
            'Victory',
            'Victory',
            'Victory'
          ],
        },
        // The gusher column (the field's geyser shader): x/z from the
        // `opening` empty at the derrick's crown, floor from the derrick's own
        // origin, so it blows up through the lattice and fountains above it.
        // Sizes are model units (the derrick is about 1 tall).
        // Narrow jet up to the opening, then opens (`flare`, 1 = the field's
        // full cap). `parabolum: 0` = plain black crude, 1 = the field's opal.
        gusher: {
          anchor: 'opening', ground: 'tripo_node_fb7245ff', width: 0.6, height: 2.0, flare: 0.6, parabolum: 0,
          // Oil rains back down: black splats land round the derrick after it
          // blows, one every `every` seconds from `start` after the eruption,
          // each spreading over `grow` seconds. Model units (the derrick is
          // about 1 tall); `keepOut` is the deck's footprint [x0, z0, x1, z1].
          splats: {
            ground: 'SM_Env_Ground_Hill_Flat_03',
            count: 22, near: 0.15, far: 0.95, size: [0.05, 0.16],
            start: 1.4, every: 0.35, grow: 0.35,
            keepOut: [0.08, -0.7, 0.76, 0.06],
          },
        },
        animationSpeed: 1,
        year: 'OIL FIELD',
        description: 'Strike oil, and the desert turns to gold.',
        daylight: {           // desert noon: deep zenith, dusty horizon, a blaring sun
          sky: '#bcd8f2',
          zenith: '#3f86d6',
          horizon: '#e9e3cf',
          sun: '#fff6e0',
          sunIntensity: 1.5,  // pale sand and the white plume cross the bloom threshold above this
          skyColor: '#c7dcf2',
          groundColor: '#d9b77a',
          skyIntensity: 0.6,
          sunSize: 2.0,
          clouds: 2,
          // The day stays round the field, tall enough to stand behind the plume
          // (black oil would be lost against the dark).
          pocket: { radius: 2.4, soft: 0.3, floor: [-0.75, -0.35] },
          dawnDelay: 4.6,     // the sky stays dark for ~5 s after the light strikes, then day comes up
        },
        focusPoint: [0.45, 0.45, 0.1], // low on the derrick itself: the wildcatter lands beside the HUD, the plume's cap stays in frame
        shelf: 4,
        width: 3.5,
        height: 3.5,
        radialOffset: 1.7,    // same side as Tulipmania
        angle: -Math.PI,
        verticalOffset: 0.3,  // the sand (0.65 below the fitted centre) sits just under eye level
        rotateY: -Math.PI / 0.7 + Math.PI // turned 180° (2026-12-12) after the street station reshaped the loop
      },
      {
        // 1929: two brokers in a trading hall as the market goes. Indoors, so
        // no daylight: a cool, low stage light and the two desk lamps.
        model: '/models/1929_Crash.glb?v=9',
        // Placed by hand, not by its bounding box: this point of the hall's floor
        // (exported scene coordinates) goes at the slot, at this scale.
        anchor: [0.1, 0, 0.6],
        scale: 1,
        spotPower: 32,
        spotColor: '#cfdcff',
        // The crash itself (see buildCrash), in seconds after the lights come up.
        crash: {
          board: 'SM_Prop_Blackboard_01.001', // both boards share its material
          slide: 14,          // the line wanders down until here...
          cliff: [14, 25],    // ...then goes over the edge, slowly enough to watch
          ring: [15, 30],     // the phones, until...
          bell: 30,           // ...the closing bell, its last ring fading as the guide begins
          rain: [18, 31],     // paper comes down, each sheet starting in this window
          sheets: 130,
          lampOut: 30,        // the second desk lamp fails for good
          lamps: ['LampSphere1', 'LampSphere2'],
          phones: ['SM_Prop_Telephone_01_Handle_01', 'SM_Prop_Telephone_01_Handle_01.001'],
          windows: 'Windows',
          // The floor the paper falls on (x, z), and how high it starts.
          floor: [[-1.35, -0.7], [2.2, -0.7], [2.2, -0.1], [-0.75, 2.8], [-1.35, 2.5]],
          top: 2.5,
        },
        cast: {
          fade: 0.5,
          parts: [
            { loop: true, beats: [{ play: ['despair_seated'] }, { play: ['sit_nervous'] }, { play: ['defeat'] }] }, // seated (Armature)
            // Standing (Armature.002). He points as the line goes over the edge (14 s: see `crash`).
            { loop: true, beats: [
              { play: ['stand_idle'] }, { play: ['stand_headShake'] }, { play: ['stand_idle'], for: 3.1 },
              { play: ['stand_pointing'], times: 2 }, { play: ['stand_disappointed'] },
              { play: ['stand_headShake'] }, { play: ['stand_disappointed'] },
            ] },
          ],
        },
        // The seated man's eyes, by script over every clip (see buildEyes).
        eyes: {
          bones: ['Eye.L', 'Eye.R'], morph: 'blink',
          yaw: 12, up: 6, down: 8,  // furthest glance, degrees (tested clean in Blender to 12 / 8)
          glance: [0.5, 2.2],       // seconds between glances, shortest and longest
          blink: [1.8, 4.5],        // seconds between blinks
        },
        // The stock ticker prints for as long as the station shows (see
        // buildTicker). Lengths are the paper mesh's own units (it is 6.2 wide).
        ticker: {
          nodes: ['ticker_paper', 'ticker_paper.001'],
          speed: 7,                 // paper fed per second while it prints
          print: [1.4, 3.2],        // seconds of each burst, shortest and longest
          rest: [0.25, 0.9],        // seconds of quiet between bursts
          sway: 0.9,                // how far the hanging tape drifts
        },
        year: 'CRASH OF 1929',
        description: 'The ticker falls behind, and fortunes vanish by the closing bell.',
        focusPoint: [-0.15, 0.8, 0.2], // between the two men, in exported scene coordinates
        hold: 0.9,            // long enough for the crash and the quiet after it
        shelf: 5,
        width: 3.5,
        height: 3.5,
        radialOffset: -2.0,   // same side as Alchemy (stations alternate)
        angle: -Math.PI,
        verticalOffset: -0.75, // the hall's floor, under eye level
        rotateY: -Math.PI * 0.36 // the open corner toward the track and the oncoming cart
      },
      // Shelf 6 (right side): the dot-com crash. Model to come.
      // {
      //   model: '/models/dotcom.glb?v=1',
      //   year: 'DOT-COM',
      //   description: '',
      //   shelf: 6,
      //   width: 3.5,
      //   height: 3.5,
      //   radialOffset: 1.7,
      //   angle: -Math.PI,
      //   verticalOffset: 0.3,
      //   rotateY: -Math.PI / 0.7
      // },
      {
        // 2008 housing crisis: a suburban street. The export carries three
        // clips on its characters; only the talking loop plays for now.
        // The ride drives through it: placed by STREET, not beside the track,
        // so it has no radialOffset or rotation. The cart crawls through the
        // turn, past the characters on the corner.
        model: '/models/houses.glb?v=5',
        street: true,
        // The agent (Root) talks while the two homeowners nod; she and the
        // homeowner on Root.002 shake hands once, then all three go back to
        // the conversation until the cart is gone. shakeHands2 is stretched
        // to shakeHands' length so the two stay in step (author them over
        // the same frames in Blender).
        cast: {
          fade: 0.4,
          beats: [
            { play: ['talking', 'headNod', 'headnod2'], times: 2 }, // two of the agent's talking loops
            { play: ['shakeHands', { name: 'shakeHands2', syncTo: 'shakeHands' }, 'headNod'], times: 1 },
            { play: ['talking', 'headNod', 'headnod2'] }, // the last beat holds
          ],
        },
        year: 'HOUSING CRISIS',
        description: 'Everyone buys a house; the loans come due.',
        focusPoint: [75.4, 2.5, 2.7], // the three characters, in exported scene coordinates
        shelf: 7,             // must be STREET.shelf
        hold: 0.6,            // crawl from just before the turn to just after it
        gaze: 0,              // the camera keeps looking down the street, not at the characters
        // Every For Sale sign but the deal house's stays hidden until the
        // sky has fully turned (see the gloom below), then they strike in a
        // flash: the market has gone. `at` is seconds after the station
        // lights; leave it out to show them half way into the gloom.
        omens: { prefix: 'ForSaleSign', keep: ['ForSaleSign'], at: 35 },
        // Heard: a cheerful tune that runs down just before the sky turns, then a
        // rumble, and the crack on the flash (it comes 2.76 s into the recording).
        weather: { calm: 'suburb', winds: { at: 27.5, over: 4 }, storm: 'thunder', at: 35 - 2.76 },
        // Traffic: every vehicle (nodes named *_seperate_*) drives round the
        // block in the lane away from the cart, so they pass it like oncoming
        // traffic instead of through its turn. `loop` is the block's street
        // centrelines (model x, z) in driving order, `lane` the offset to the
        // right of travel, `speed` model units per second. Where they were
        // parked only decides their order round the block.
        traffic: {
          match: '_seperate_',
          loop: [[-24.2, -5], [75.8, -5], [75.8, -59.7], [-24.2, -59.7]],
          radius: 10,
          lane: 5,
          speed: 6,
          cornerSpeed: 0.45, // fraction of `speed` through the turns
          brake: 12,         // model units to slow into, and speed out of, a turn
          both: true,        // every other vehicle (in parked order) drives the other way
          gap: 16,           // the closest one follows another going the same way
          // Going the cart's way round the deal corner takes the inside lane,
          // across the cart's turn: those vehicles (way -1) wait outside
          // `radius` of the corner while the cart is within `cart` of it.
          yield: { at: [70.5, -10.3], radius: 20, cart: 40, ways: [-1] },
        },
        // House lights (Windows1, Windows2…; one mesh per house): they come on
        // warm as the storm rolls in, then go out house by house after the
        // signs strike, each flickering first. Seconds after the station lights.
        lights: {
          prefix: 'Windows',
          color: '#ffb35c',
          intensity: 1.6,           // over ~1.8 blooms (see BLOOM)
          on: { at: 31, over: 3 },  // with the gloom
          off: { at: 39, every: 0.7, flicker: 0.6 }, // first one out at 39 s, then every 0.7 s or so
        },
        width: 3.5,           // sizes the stage light and the sun's placement only
        height: 3.5,
        // The sun lights the street, so no stage light (it blew out the
        // fences beside the track on top of the daylight).
        spotPower: 0,
        // A sunny afternoon that clouds over once the cart is through the
        // turn: the front of the cart reaches the corner ~28 s after the
        // street lights and crawls round it until ~37 s, so the sky starts
        // to go at 31 s and is fully overcast at 35 s, as the omens strike.
        // Sun and sky are kept low so white fences and the pale trees and
        // van stay under the bloom threshold (1.8).
        daylight: { gloom: { at: 31, over: 4 }, sunIntensity: 1.0, skyIntensity: 0.7 },
      },
      {
        // Crypto, and whatever comes next: the last stop before the loop turns
        // back to Alchemy. A neon street corner, open on its +x and +z sides.
        model: '/models/cryptopia.glb?v=3',
        anchor: [0, 0, 0],    // the corner's street level, in exported scene coordinates
        scale: 0.62,
        turn: Math.PI / 2 - 0.25,    // +z toward the track, +x toward the oncoming cart
        plain: true,          // its props ship with ~100 costly speciality materials
        year: 'CRYPTO',
        description: 'Everyone is early. No one knows how it ends.',
        focusPoint: [-1.2, 1.45, 0.1],
        hold: 0.9,
        shelf: 8,
        width: 5,             // places the stage light only (see `scale`)
        height: 5,
        radialOffset: -3.4,  // the right side (the left made for an awkward approach)
        angle: -Math.PI,
        verticalOffset: -0.75,
        clips: ['sitting'],   // the Shiba
        minRoughness: 0.55,   // its polished metals flare to a point under the lamp and the neon
        // The street lamp is the scene's light: the stage light is moved to it.
        lamp: { node: 'Streetlight', at: [-0.3, 0.6, -0.6], angle: 0.9, soft: 0.85 },
        emissive: { 'Light.LED.001': 2.4, 'Light.windows': 0.55 },
        spotPower: 40,
        spotColor: '#d6ccff',
        // Purple neon under the supercar (see buildUnderglow).
        underglow: { node: 'Supercar_01', color: '#9a3dff', intensity: 0.22, range: 1.1, pool: 0.45 },
        // The CryptoPunks stroll the street like avatars (see buildWalkers). Each
        // has its own beat: points (x, z) in exported scene coordinates, kept
        // clear of the car, the Shiba, the railings and the lamp post. Where they
        // stand in Blender does not matter; `size` is relative to the model.
        walkers: {
          float: 0.34,            // height of their lower edge above the ground
          size: 1.3,
          speed: [0.22, 0.38],    // units per second
          pause: [1.2, 4],        // seconds at each point
          beats: {
            CryptoPunk: [[-0.5, 2.9], [0.4, 2.2], [0.1, 1.1], [-0.6, 1.5]],   // out in the road
            CryptoPunk2: [[-1.1, 3.6], [-1.4, 3], [-0.9, 2.8]],               // outside the Bull Club
            CryptoPunk3: [[-1.5, -1.5], [-0.7, -1.3], [-0.9, -0.5]],          // by the video wall
            CryptoPunk4: [[0.45, -0.1], [0.5, 0.95], [1.6, 1.2], [2.6, 1.2]], // admiring the car
          },
          // Where each stands to watch the coins (see `pump`).
          gather: { CryptoPunk: [-0.75, 1.9], CryptoPunk2: [-0.6, 2.75], CryptoPunk3: [-1.05, 1.15], CryptoPunk4: [-0.4, 1.3] },
        },
        // The pump and dump out of the manhole (see buildPump). Positions (x, z)
        // in exported scene coordinates; `times` in seconds into the loop.
        pump: {
          lid: 'Object_152',
          ground: ['Object_21', 'Object_23', 'Object_4', 'Object_239'],
          times: { rattle: 1.2, burst: 3, top: 11, rug: 15, close: 17.8, pop: 20.6, wake: 21, loop: 24 },
          lead: 6,              // quiet seconds first, so the cart has parked by the peak
          count: 240,           // coins in the street at most
          rate: [3, 34],        // coins per second, as it starts and at the top
          high: [0.45, 1.9],    // how high they fly, likewise
          size: 0.085,          // coin radius
          reach: 1.5,           // how far from the hole they land
          keepOut: [[-1.45, 2, -3, 0.5], [-9, -2, -9, 9]], // the car; the railings
          aside: [0.6, 0.62],   // where the lid lands, from the hole
          // The Shiba waits at the club door for its owner; the lamp finds it in the
          // dark. (`hoard` coins would stack up beside it: `savings` to start with,
          // `perLoop` more each time. None: it isn't an investor.)
          dog: [-2.6, 2.9],
          heap: [-2.35, 3.2],
          hoard: 0,
          savings: 0,
          perLoop: 0,
          dogAngle: 0.17,
        },
        // The supercar's exit scam, timed to the pump (see buildGetaway): gone in one
        // loop, missing for the whole of the next, back as that one ends.
        getaway: {
          car: 'Supercar_01',
          wheels: ['SM_Veh_Supercar_01_Wheel_FL', 'SM_Veh_Supercar_01_Wheel_FR', 'SM_Veh_Supercar_01_Wheel_RL', 'SM_Veh_Supercar_01_Wheel_RR'],
          road: [[1.3, -1.15], [3, -1.05], [5.6, -0.4]], // (x, z) points it backs along
          fade: [0.42, 0.8],     // share of the way over which the dark swallows it
          times: { lights: 15.5, go: 16.5, gone: 18.3, back: 21.7, parked: 23.8 },
        },
        // The corner display: `on` gives its shape (Object_11; the pink tiles of
        // Object_13 are the rest of the same screen, so they make way for it).
        screen: { video: '/videos/billboard.mp4', on: 'Object_11', hide: ['Object_13'] },
      },
    //   {
    //     url: '/carousel_images/img12.jpg',
    //     year: '599 CE',
    //     description: 'Our Lady shows how followers how to find their own four tunas',
    //     curvePosition: 0.26,
    //     width: 1,
    //     height: 1,
    //     radialOffset: 0.7,
    //     angle: Math.PI,
    //     verticalOffset: 0.1,
    //     rotateY: Math.PI,
    //     rotateZ: Math.PI / 8
    //   },
    //   {
    //     url: '/carousel_images/img8.jpg',
    //     year: '380 CE',
    //     description: 'Pre-meme era patronage of the arts',
    //     curvePosition: 0.34,
    //     width: 1,
    //     height: 1,
    //     radialOffset: -0.6,
    //     // angle: -Math.PI,
    //     rotateY: Math.PI,
    // rotateZ: -Math.PI * 0.02,  // Flip upside down (180 degrees)
    //     verticalOffset: 0.5
    //   },
    //   { 
    //     url: '/carousel_images/img13.jpg',
    //     year: '1100 CE',
    //   description: 'Early Carpathian staking protocol',
    //     curvePosition: 0.39,
    //     width: 1,
    //     height: 1,
    //     radialOffset: 0.7,
    //     angle: Math.PI,
    //     rotateY: Math.PI,

    //     verticalOffset: 0.2

    //   },
    //   { 
    //     url: '/carousel_images/img3.jpg',
    //     year: '1350 CE',
    //     description: 'Early clown encounter turns ugly',
    //     curvePosition: 0.47,
    //     width: 1,
    //     height: 1,
    //     radialOffset: -0.65,
    //     angle: -Math.PI,
    //     verticalOffset: 0.3,

    //     rotateY: Math.PI       // Rotate 180 degrees around Y-axis

    //   },
    //   { 
    //     url: '/carousel_images/img9.jpg',
    //     year: '1680',
    //     description: 'Monetary theory for a young privateer',
    //     curvePosition: 0.54,
    //     width: 1.3,
    //     height: 1.3,
    //     radialOffset: -0.5,
    //     // angle: -Math.PI/6,
    //     verticalOffset: 0.5,
    //     rotateY: Math.PI       // Rotate 180 degrees around Y-axis

    //   },
    //   { 
    //     url: '/carousel_images/img11.jpg',
    //     year: '1790',
    //     description: 'Heroine of Mythology',
    //     curvePosition: 0.63,
    //     width: 1.4,
    //     height: 1.4,
    //     radialOffset: 1,
    //     angle: -Math.PI,
    //     verticalOffset: 0.1,
    //     rotateY: Math.PI       // Rotate 180 degrees around Y-axis

    //   },
    //   {
    //     url: '/carousel_images/img2.jpg',
    //     year: '1991 CE',
    //     description: 'The Guardian of Good Times',
    //     curvePosition: 0.71,
    //     width: 1.1,
    //     height: 1.1,
    //     radialOffset: -0.8,
    //     angle: -Math.PI,
    //     verticalOffset: 0.3,
    //     rotateY: Math.PI
    //   },
    //   {
    //  url: '/carousel_images/img4.jpg',
    //     year: '2010',
    //     description: 'Featured in popular manga series',
    //     curvePosition: 0.78,
    //     width: 1.2,
    //     height: 1.2,
    //     radialOffset: 0.6,
    //     angle: -Math.PI,
    //     verticalOffset: 0.4,
    //     rotateY: Math.PI,
    //     rotateZ: -Math.PI / 2.25

    //   },
    //   {
    //     url: '/carousel_images/img5.jpg',
    //     year: '2031',
    //     description: 'Laying down DeFi Beats',
    //     curvePosition: 0.86,
    //     width: 1,
    //     height: 1,
    //     radialOffset: 0.75,
    //     angle: -Math.PI,
    //     verticalOffset: 0.2,
    //     rotateY: Math.PI,  // 180° + 30° to fix mirror and rotation
    //     rotateZ: 0                      // No vertical flip needed
    //   },
    //   { 
    //    url: '/carousel_images/img6.jpg', 
    //     year: '2077',
    //     description: 'A popular virtue signal among avant-garde automatons',
    //     curvePosition: 0.98,
    //     width: 1,
    //     height: 1,
    //     radialOffset: -0.5,
    //     angle: -Math.PI,
    //     verticalOffset: 0.5,
    //         rotateZ: -Math.PI/7,  // Flip upside down (180 degrees)

    //     rotateY: Math.PI       // Rotate 180 degrees around Y-axis

    //   },
     
    ]
    
    const loader = new THREE.TextureLoader()
    this.stations = [] // { u, position } for each diorama slot (ride pacing + gaze)
    this.modelLoads = [] // cancel flags for in-flight glTF loads
    this.dracoLoader = null
    this.flameGeometry = null // shared by every station flame
    this.mixers = [] // { mixer, root } per animated station
    this.gushers = [] // { mesh, material, root } geyser columns (entry `gusher`)
    this.eyes = [] // { root, update } scripted eyes (entry `eyes`)
    this.tickers = [] // { root, reset, update } printing stock tickers (entry `ticker`)
    this.sparks = [] // { root, update } struck sparks (entry `sparks`)
    this.dirt = [] // { root, update } shovelfuls of dirt (entry `dirt`)
    this.crashes = [] // { root, reset, update } the 1929 panic (entry `crash`)
    this.screens = [] // { root, update, dispose } video walls (entry `screen`)
    this.underglows = [] // { root, update } neon under vehicles (entry `underglow`)
    this.pumps = [] // { root, reset, update } pump-and-dump loops (entry `pump`)
    this.walkers = [] // { root, update } figures strolling a station (entry `walkers`)
    this.spinners = [] // { node, axis, speed, root } nodes turned by script (entry `spin`)
    this.lastT = null
    this.helpers = [] // SpotLightHelpers when ?spothelper=1
    this.daylight = 0 // 0..1, strongest daylight station at the ride position (setRide)
    this.flash = 0 // 0..1, lightning from an omen reveal (update)
    this.gloom = 0 // 0..1, that station's overcast mix (update)
    this.shake = 0 // camera shake requested by a scripted station this frame (update)
    this.daylightStation = null
    
    // A station names its shelf (`shelf`, 1-based, plus an optional
    // `shelfOffset` in world units along the track); the image planes still
    // give a raw lap fraction as `curvePosition`.
    const spans = curve.shelfSpans ? curve.shelfSpans() : []
    const rideU = (info) => {
      const span = info.shelf ? spans[info.shelf - 1] : null
      if (!span) return info.curvePosition
      // A drive-through street centres on its corner, not its middle.
      const offset = (info.street && curve.street ? curve.street.cornerOffset : 0) + (info.shelfOffset ?? 0)
      const u = span.mid + frac(offset)
      return ((u % 1) + 1) % 1
    }

    this.imageData.forEach((imageInfo, i) => {
      const u = rideU(imageInfo)
      const position = new THREE.Vector3()
      const tangent = new THREE.Vector3()
      const normal = new THREE.Vector3()
      const binormal = new THREE.Vector3()
      
      curve.getPointAt(u, position)
      curve.getTangentAt(u, tangent)
      
      normal.crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize()
      binormal.crossVectors(tangent, normal)
      
      // A drive-through street: the model is placed by STREET, and the
      // station's position (stage light, sun, the camera's gaze) is its
      // focus point; the light is pulled toward the track from there.
      if (imageInfo.street && curve.street) {
        const trackPoint = position.clone()
        position.fromArray(imageInfo.focusPoint ?? [0, 0, 0]).applyMatrix4(curve.street.matrix)
        const towardTrack = trackPoint.sub(position).setY(0)
        if (towardTrack.lengthSq() < 1e-6) towardTrack.copy(normal)
        towardTrack.normalize()
        const root = this.buildStation({ ...imageInfo, placement: curve.street.matrix }, position, tangent, towardTrack)
        root.userData = { ...root.userData, initPosition: root.position.clone(), year: imageInfo.year, floatOffset: 0, floatSpeed: 0, floatAmplitude: 0 }
        root.visible = false
        this.add(root)
        this.images.push(root)
        this.stations.push({
          u,
          hold: imageInfo.hold ?? STATION.hold,
          spotLead: imageInfo.spotLead ?? STATION.spotLead,
          gaze: imageInfo.gaze,
          street: true,
          spotPower: imageInfo.spotPower, // stage light candela (STATION.spot when unset)
          position: root.userData.focusTarget, spot: root.userData.spot, root,
          daylight: root.userData.daylight,
        })
        return
      }

      const xOffset = Math.cos(imageInfo.angle) * imageInfo.radialOffset
      const zOffset = Math.sin(imageInfo.angle) * imageInfo.radialOffset
      
      position.add(normal.clone().multiplyScalar(xOffset))
      position.add(binormal.clone().multiplyScalar(zOffset))
      position.y += imageInfo.verticalOffset
      if (imageInfo.ahead) position.addScaledVector(tangent, imageInfo.ahead)
      
      if (imageInfo.model) {
        const towardTrack = normal.clone().multiplyScalar(-xOffset)
          .add(binormal.clone().multiplyScalar(-zOffset)).normalize()
        const root = this.buildStation(imageInfo, position, tangent, towardTrack)
        root.userData = {
          ...root.userData,
          initPosition: root.position.clone(),
          year: imageInfo.year,
          floatOffset: 0,
          floatSpeed: 0,
          floatAmplitude: 0 // dioramas sit still; only the image planes hover
        }
        root.visible = false // revealed when its spotlight strikes (setRide)
        this.add(root)
        this.images.push(root)
        this.stations.push({
          u,
          hold: imageInfo.hold ?? STATION.hold,
          spotLead: imageInfo.spotLead ?? STATION.spotLead,
          spotPower: imageInfo.spotPower, // stage light candela (STATION.spot when unset)
          position: root.userData.focusTarget, spot: root.userData.spot, root,
          daylight: root.userData.daylight, // { ...DAYLIGHT overrides, sun, sky } or undefined
        })
        return
      }

      const geometry = new THREE.PlaneGeometry(imageInfo.width, imageInfo.height)
      const material = new THREE.MeshBasicMaterial({
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.95,
        fog: false
      })
      
      loader.load(imageInfo.url, (texture) => {
        // Optimize texture size
        texture.minFilter = THREE.LinearMipMapLinearFilter
        texture.magFilter = THREE.LinearFilter
        texture.generateMipmaps = true
        
        material.map = texture
        material.needsUpdate = true
        this.textures.push(texture) // Track for disposal
      })
      
      const mesh = new THREE.Mesh(geometry, material)
      mesh.position.copy(position)
      mesh.lookAt(position.clone().add(tangent))
      
      // Apply rotations - Y rotation defaults to 180 degrees to face camera
      const yRotation = imageInfo.rotateY !== undefined ? imageInfo.rotateY : Math.PI
      const xRotation = imageInfo.rotateX || 0
      const zRotation = imageInfo.rotateZ || 0
      
      // Apply rotations in order: Y, X, Z
      mesh.rotation.y += yRotation
      mesh.rotation.x += xRotation  
      mesh.rotation.z += zRotation
      


      
      const edgeGeometry = new THREE.EdgesGeometry(geometry)
      const edgeMaterial = new THREE.LineBasicMaterial({ 
        color: new THREE.Color('#41f').multiplyScalar(4)
      })
      const edges = new THREE.LineSegments(edgeGeometry, edgeMaterial)
      mesh.add(edges)
      
      const canvas = document.createElement('canvas')
      canvas.width = 256
      canvas.height = 64
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = '#fa0'
      ctx.font = 'bold 48px Tourney, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(imageInfo.year, canvas.width * 0.5, canvas.height * 0.5)
      
      const yearTexture = new THREE.CanvasTexture(canvas)
      const yearLabelWidth = imageInfo.width * 0.4
      const yearGeometry = new THREE.PlaneGeometry(yearLabelWidth, yearLabelWidth * 0.25)
      const yearMaterial = new THREE.MeshBasicMaterial({
        map: yearTexture,
        transparent: true,
        side: THREE.DoubleSide,
        fog: false
      })
      const yearMesh = new THREE.Mesh(yearGeometry, yearMaterial)
      yearMesh.position.set(0, -(imageInfo.height/2 + 0.1), 0.1)
      mesh.add(yearMesh)
      
      // Track for disposal
      this.textures.push(yearTexture)
      this.materials.push(material, yearMaterial, edgeMaterial)
      this.geometries.push(geometry, yearGeometry, edgeGeometry)
      
      mesh.userData = {
        initPosition: mesh.position.clone(),
        year: imageInfo.year,
        floatOffset: i * Math.PI / 6,
        floatSpeed: 0.5,
        floatAmplitude: 0.2
      }
      
      this.add(mesh)
      this.images.push(mesh)
    })
    
    this.stations.sort((a, b) => a.u - b.u)
    this.frustumCulled = false
  }
  
  // A diorama slot: an empty group posed like an image plane (facing back
  // along the track), filled by the glTF once it loads. The model is centred
  // on the group and scaled so its longest side equals `width`. It stays
  // invisible until its spotlight strikes, so it never shows through the
  // canopy from another pass of the loop and appears all at once, lit.
  buildStation(info, position, tangent, towardTrack) {
    const root = new THREE.Group()
    root.name = `Station:${info.year}`
    root.position.copy(position)
    root.userData.focusTarget = position.clone()
    // Face along the track but stay level: the raw tangent carries the
    // rail's pitch, which would tilt the diorama on every hill.
    const level = tangent.clone().setY(0)
    if (level.lengthSq() < 1e-6) level.set(0, 0, 1)
    root.lookAt(position.clone().add(level.normalize()))

    // A warm spotlight above the slot, pulled toward the track so it lights
    // the diorama's facing side. Off until the cart approaches (see update).
    // Hard-edged cone (no penumbra) so it reads as a stage light; tuned
    // live via ?spothelper=1 on the alchemy station (width 1.2).
    const spot = new THREE.SpotLight(info.spotColor ?? 0xffe2b8, 0, 0, 0.7, 0, 2)
    spot.name = `StationSpot:${info.year}`
    spot.position.copy(position)
      .addScaledVector(towardTrack, info.width * 0.5)
      .add(new THREE.Vector3(0, info.width * 0.57, 0))
    spot.target.position.copy(position)
    this.add(spot, spot.target)
    root.userData.spot = spot
    if (info.underglow) { // from the start and dark, for the same reason as the lamps below
      const light = new THREE.PointLight(info.underglow.color, 0, info.underglow.range, 1)
      light.name = `Underglow:${info.year}`
      light.position.copy(position)
      this.add(light)
      root.userData.underglow = light
    }
    // Desk lamps (entry `crash`) exist from the start, dark, like the stage
    // lights, so the model arriving compiles no new shaders.
    if (info.crash) {
      root.userData.lamps = info.crash.lamps.map((name) => {
        const lamp = new THREE.PointLight('#ffb765', 0, 2.4, 1) // soft falloff: the desk top is centimetres away
        lamp.name = `DeskLamp:${name}`
        lamp.position.copy(position)
        this.add(lamp)
        return lamp
      })
    }
    if (SPOT_HELPER) {
      const helper = new THREE.SpotLightHelper(spot, 0xffe2b8)
      this.add(helper)
      this.helpers.push(helper)
    }
    if (info.daylight && DAY_ENABLED) {
      // A daytime station: a sun high over the slot, from the track side and
      // a little along it so the facing side is lit with some modelling,
      // plus a sky/ground hemisphere for the shadow side. Both start at zero
      // and are driven by daylightWeight (setRide) for this pass only.
      const cfg = { ...DAYLIGHT, ...(typeof info.daylight === 'object' ? info.daylight : {}) }
      const sun = new THREE.DirectionalLight(cfg.sun, 0)
      sun.name = `StationSun:${info.year}`
      sun.position.copy(position)
        .addScaledVector(towardTrack, info.width * 0.6)
        .addScaledVector(tangent, info.width * 0.4)
        .add(new THREE.Vector3(0, info.width * 1.2, 0))
      sun.target.position.copy(position)
      const sky = new THREE.HemisphereLight(cfg.skyColor, cfg.groundColor, 0)
      sky.name = `StationSky:${info.year}`
      sky.position.set(0, 1, 0)
      this.add(sun, sun.target, sky)

      // Sky props in world space around the station (the root is rotated to
      // face the track, so world placement is simpler). Shown with the
      // station and faded by the same dawn weight (setRide).
      const props = new THREE.Group()
      props.name = `StationSky:${info.year}`
      props.position.copy(position)
      props.visible = false
      const fading = [] // materials whose opacity follows the daylight
      const pocket = cfg.pocket
      const domeRadius = pocket ? pocket.radius : cfg.domeRadius
      const reach = domeRadius / DAYLIGHT.domeRadius // sun and clouds shrink with the sky
      const domeGeometry = new THREE.SphereGeometry(domeRadius, pocket ? 48 : 24, pocket ? 32 : 16)
      const domeMaterial = new THREE.MeshBasicMaterial({
        map: makeSkyDomeTexture(cfg.zenith, cfg.horizon),
        side: THREE.BackSide, fog: false, transparent: true, opacity: 0, depthWrite: false,
      })
      if (pocket) {
        // Fade by how close each line of sight passes to the station's centre,
        // so the pocket is round and soft from anywhere, inside it or out.
        domeMaterial.onBeforeCompile = (shader) => {
          shader.uniforms.uCentre = { value: position.clone() }
          shader.uniforms.uPocket = { value: new THREE.Vector4(pocket.radius, pocket.soft, ...(pocket.floor ?? [-0.95, -0.5])) }
          shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\n varying vec3 vSkyAt;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\n vSkyAt = (modelMatrix * vec4(position, 1.0)).xyz;')
          shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', '#include <common>\n varying vec3 vSkyAt;\n uniform vec3 uCentre;\n uniform vec4 uPocket;')
            .replace('#include <color_fragment>', `#include <color_fragment>
              vec3 skyRay = normalize(vSkyAt - cameraPosition);
              vec3 toCentre = uCentre - cameraPosition;
              float skyMiss = length(toCentre - skyRay * max(dot(toCentre, skyRay), 0.0)) / uPocket.x;
              diffuseColor.a *= 1.0 - smoothstep(uPocket.y, 1.0, skyMiss);
              // Nothing below the ground: the diorama floats in the dark.
              diffuseColor.a *= smoothstep(uPocket.z, uPocket.w, (vSkyAt.y - uCentre.y) / uPocket.x);`)
        }
        domeMaterial.customProgramCacheKey = () => 'sky-pocket'
      }
      const dome = new THREE.Mesh(domeGeometry, domeMaterial)
      dome.renderOrder = -10 // behind everything, before the stations
      props.add(dome)
      fading.push(domeMaterial)
      this.geometries.push(domeGeometry)
      this.materials.push(domeMaterial)
      this.textures.push(domeMaterial.map)

      const up = new THREE.Vector3(0, 1, 0)
      const away = towardTrack.clone().negate()
      const along = tangent.clone().setY(0).normalize()
      const sunDir = new THREE.Vector3()
        .addScaledVector(away, cfg.sunDisc[0])
        .addScaledVector(up, cfg.sunDisc[1])
        .addScaledVector(along, cfg.sunDisc[2])
        .normalize()
      const sunTexture = makeSunTexture()
      this.textures.push(sunTexture)
      // The disc itself is pushed past the bloom threshold so it glows; a
      // wider, faint halo sits behind it below the threshold.
      const discMaterial = new THREE.SpriteMaterial({ map: sunTexture, fog: false, transparent: true, opacity: 0, depthWrite: false })
      discMaterial.color.setRGB(2.2, 2.2, 2.1) // near-neutral: a warm tint fringes green once red clips
      const haloMaterial = new THREE.SpriteMaterial({ map: sunTexture, fog: false, transparent: true, opacity: 0, depthWrite: false })
      haloMaterial.color.setRGB(1.0, 0.95, 0.8)
      haloMaterial.userData.maxOpacity = 0.35
      const disc = new THREE.Sprite(discMaterial)
      const halo = new THREE.Sprite(haloMaterial)
      disc.position.copy(sunDir).multiplyScalar(cfg.sunDistance * reach)
      halo.position.copy(disc.position)
      const sunSize = cfg.sunSize * (pocket ? reach * 1.6 : 1) // a little larger than true to scale
      disc.scale.setScalar(sunSize)
      halo.scale.setScalar(sunSize * 3.2)
      disc.renderOrder = halo.renderOrder = -9
      props.add(halo, disc)
      fading.push(discMaterial, haloMaterial)
      this.materials.push(discMaterial, haloMaterial)

      // Clouds: sprites scattered through the upper sky, most of them on the
      // far side of the station where the camera looks, swaying gently.
      const cloudTextures = [0, 1, 2].map((i) => makeCloudTexture(i + 1))
      this.textures.push(...cloudTextures)
      const clouds = []
      let r = 7
      const rand = () => { r = (r * 9301 + 49297) % 233280; return r / 233280 }
      for (let i = 0; i < cfg.clouds; i++) {
        const material = new THREE.SpriteMaterial({
          map: cloudTextures[i % cloudTextures.length], fog: false, transparent: true,
          opacity: 0, depthWrite: false,
        })
        material.userData.maxOpacity = 0.75 + rand() * 0.25
        const cloud = new THREE.Sprite(material)
        const distance = pocket ? pocket.radius * (0.6 + rand() * 0.25) : 6 + rand() * 6
        const dir = new THREE.Vector3()
          .addScaledVector(away, 0.35 + rand() * 0.6)
          .addScaledVector(along, (rand() - 0.5) * 1.6)
          .addScaledVector(up, 0.1 + rand() * 0.3)
          .normalize()
        cloud.position.copy(dir).multiplyScalar(distance)
        const width = (2.2 + rand() * 2.6) * (pocket ? reach * 1.3 : 1)
        cloud.scale.set(width, width * 0.5, 1)
        cloud.renderOrder = -8
        cloud.userData = { base: cloud.position.clone(), phase: rand() * Math.PI * 2, speed: 0.08 + rand() * 0.08 }
        props.add(cloud)
        clouds.push(cloud)
        fading.push(material)
        this.materials.push(material)
      }
      this.add(props)
      for (const cloud of clouds) cloud.userData.scale = cloud.scale.clone()
      root.userData.daylight = {
        ...cfg, sun, sky, props, fading, clouds, along,
        dome: domeMaterial, sunMaterials: [discMaterial, haloMaterial],
        // Gloom state (update): seconds since the station lit, and the 0..1 mix
        // (`gloom` itself is the entry's { at, over } config, if any).
        gloomTime: 0, gloomMix: 0, wasVisible: false,
        baseSkyColor: sky.color.clone(), baseGroundColor: sky.groundColor.clone(),
      }
      if (SPOT_HELPER) {
        const helper = new THREE.DirectionalLightHelper(sun, info.width * 0.3, cfg.sun)
        this.add(helper)
        this.helpers.push(helper)
      }
    }
    if (info.placement) {
      // Placed in world space by its matrix (a drive-through street): the
      // root stays at the origin, unrotated, and the fit group carries it.
      root.position.set(0, 0, 0)
      root.rotation.set(0, 0, 0)
    } else {
      // `turn` is a true turn about the vertical from facing along the track.
      // (`rotateY` adds to an Euler angle that comes out mirrored on half the
      // loop, so its sense depends on the shelf; the older entries are tuned to it.)
      if (info.turn !== undefined) root.rotateY(info.turn)
      else root.rotation.y += info.rotateY !== undefined ? info.rotateY : Math.PI
      root.rotation.x += info.rotateX || 0
      root.rotation.z += info.rotateZ || 0
    }

    if (!this.dracoLoader) {
      this.dracoLoader = new DRACOLoader()
      this.dracoLoader.setDecoderPath('/draco/')
      this.dracoLoader.setWorkerLimit(1)
    }
    const gltfLoader = new GLTFLoader()
    gltfLoader.register(gltfEmissiveAnimation)
    gltfLoader.register(gltfSkipEmptyTextures)
    gltfLoader.setDRACOLoader(this.dracoLoader)
    const load = { cancelled: false }
    this.modelLoads.push(load)

    gltfLoader.load(info.model, (gltf) => {
      if (load.cancelled) return
      const model = gltf.scene
      // Exported lights (key/fill rigs, one point light per candle) would
      // light the whole tunnel at Blender wattages and cost a shader variant
      // each; the stage spotlight and the authored emissives carry the look.
      const lights = []
      model.traverse((child) => { if (child.isLight) lights.push(child) })
      lights.forEach((light) => light.parent?.remove(light))
      model.updateMatrixWorld(true)
      const box = new THREE.Box3().setFromObject(model)
      const size = box.getSize(new THREE.Vector3())
      // An entry's `anchor` and `scale` place the model by hand instead.
      const scale = info.scale ?? info.width / Math.max(size.x, size.y, size.z, 1e-6)
      const centre = info.anchor ? new THREE.Vector3().fromArray(info.anchor) : box.getCenter(new THREE.Vector3())
      const fit = new THREE.Group()
      fit.name = 'StationFit'
      if (info.placement) {
        fit.matrixAutoUpdate = false
        fit.matrix.copy(info.placement)
      } else {
        fit.scale.setScalar(scale)
        model.position.sub(centre)
      }
      fit.add(model)
      // `plain` swaps physical materials (a Sketchfab export's specular tints)
      // for standard ones and shares those that come out the same.
      if (info.plain) {
        const shared = new Map()
        // The CryptoPunks keep their colours in the specular map, over black
        // (or missing) base colours: there, the specular picture is the colour.
        const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
        const isBlack = (texture) => {
          if (!texture?.image) return true
          probe.clearRect(0, 0, 8, 8)
          probe.drawImage(texture.image, 0, 0, 8, 8)
          return !probe.getImageData(0, 0, 8, 8).data.some((v, i) => i % 4 !== 3 && v > 12)
        }
        const plain = (m) => {
          if (!m?.isMeshPhysicalMaterial) return m
          if (m.specularColorMap && isBlack(m.map)) {
            m.map = m.specularColorMap
            m.map.colorSpace = THREE.SRGBColorSpace
            m.color.set('#ffffff')
            m.metalness = 0
            m.metalnessMap = m.roughnessMap = null
            m.roughness = 0.6
          }
          const key = [m.map?.source?.uuid, m.color.getHex(), m.roughness, m.metalness, m.alphaTest, m.transparent, m.side, m.emissive.getHex(), m.emissiveMap?.source?.uuid, m.map?.channel, m.vertexColors].join('|')
          if (!shared.has(key)) shared.set(key, new THREE.MeshStandardMaterial().copy(m))
          const made = shared.get(key)
          m.dispose()
          return made
        }
        model.traverse((child) => {
          if (child.isMesh) child.material = Array.isArray(child.material) ? child.material.map(plain) : plain(child.material)
        })
      }
      model.traverse((child) => {
        if (!child.isMesh) return
        child.frustumCulled = false
        const materials = Array.isArray(child.material) ? child.material : [child.material]
        for (const material of materials) {
          if (!material) continue
          this.materials.push(material)
          if (material.map) this.textures.push(material.map)
          if (material.emissiveMap) this.textures.push(material.emissiveMap)
          // No fog: the station is hidden until its light strikes, then
          // shown whole, instead of fading in through the tunnel fog.
          material.fog = false
          if (info.minRoughness && material.roughness < info.minRoughness) material.roughness = info.minRoughness
          // An entry's `emissive` map overrides a material's emissive intensity.
          if (info.emissive && material.name in info.emissive) material.emissiveIntensity = info.emissive[material.name]
          // Solid things exported with alphaMode BLEND (the Tripo alchemist:
          // blended AND double-sided) render as transparent, which disables
          // depth sorting inside the mesh — far faces paint over near ones.
          // Make them opaque with an alpha cutout, so a texture that does
          // carry holes still keeps them. Real glass stays blended.
          if (material.transparent && !/glas|glass|crystal|water|swirl|bubble/i.test(material.name || '')) {
            material.transparent = false
            material.alphaTest = 0.5
            material.depthWrite = true
          }
          material.needsUpdate = true
          // Authored emissive strengths are trusted: the diorama's candle
          // flames and sparks are built to bloom (threshold 1 in this scene).
        }
        if (child.geometry) this.geometries.push(child.geometry)
      })
      root.add(fit)
      root.updateMatrixWorld(true)
      // An entry's `gusher` hangs the field's geyser column off a named empty:
      // a plane in model space, Y-locked to face the camera each frame
      // (update), scrolling while the station is visible. `ground` names a
      // node whose height is the column's floor (default: the anchor's).
      let gusherRecord = null
      if (info.gusher) {
        const anchor = model.getObjectByName(info.gusher.anchor)
        const ground = info.gusher.ground ? model.getObjectByName(info.gusher.ground) : anchor
        if (!anchor || !ground) console.warn(`Station ${info.year}: gusher node not found: ${!anchor ? info.gusher.anchor : info.gusher.ground}`)
        else {
          const { width = 0.5, height = 1.2, parabolum = 1, flare = 1 } = info.gusher
          // Column floor and the anchor's height above it (model space); the
          // anchor becomes the shader's neck when it sits above the floor.
          const anchorY = model.worldToLocal(anchor.getWorldPosition(_gusherPos)).y
          const groundY = model.worldToLocal(ground.getWorldPosition(_gusherPos)).y
          const neck = Math.min(Math.max((anchorY - groundY) / height, 0), 0.9)
          // Origin at the plane's bottom edge, so scaling y grows it upward.
          const geometry = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0)
          const material = new THREE.ShaderMaterial({
            vertexShader: GEYSER_VERTEX_SHADER,
            fragmentShader: GEYSER_FRAGMENT_SHADER,
            uniforms: geyserUniforms({ parabolum, neck, flare }),
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
          })
          const mesh = new THREE.Mesh(geometry, material)
          mesh.name = `StationGusher:${info.year}`
          mesh.renderOrder = 10
          mesh.frustumCulled = false
          // The plane's bottom edge sits at the floor, under the anchor (model space).
          model.worldToLocal(anchor.getWorldPosition(mesh.position))
          mesh.position.y = groundY
          mesh.scale.set(width, height, 1)
          model.add(mesh)
          this.geometries.push(geometry)
          this.materials.push(material)
          // `active` false parks the column (a sequence erupts it, see buildSequence).
          gusherRecord = { mesh, material, root, height, active: true }
          this.gushers.push(gusherRecord)
          if (info.gusher.splats) {
            gusherRecord.splats = buildSplats(model, mesh.position, info.gusher.splats, this)
          }
        }
      }
      // Omens: nodes hidden until a set time after the station lights, then
      // revealed in a lightning flash: each springs up out of the ground,
      // farthest from the cart first, flaring red as it lands (see
      // revealOmens and the gloom clock in update). Names as exported; the
      // loader drops the dots, so 'ForSaleSign.010' matches ForSaleSign010.
      if (info.traffic) root.userData.traffic = buildTraffic(model, info.traffic)
      // House lights (see the housing entry's `lights`): each named mesh gets
      // its own copy of its material with a plain emissive (no map), so a
      // whole house's windows glow, and fade, as one.
      if (info.lights) {
        const cfg = info.lights
        const prefix = THREE.PropertyBinding.sanitizeNodeName(cfg.prefix)
        const houses = []
        model.traverse((child) => {
          if (!child.name.startsWith(prefix) || !/^\d+$/.test(child.name.slice(prefix.length))) return
          const materials = []
          child.traverse((mesh) => {
            if (!mesh.isMesh) return
            const own = (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).map((m) => {
              const c = m.clone()
              if (c.emissive) c.emissive.set(cfg.color)
              c.emissiveMap = null
              c.emissiveIntensity = 0
              this.materials.push(c)
              materials.push(c)
              return c
            })
            mesh.material = Array.isArray(mesh.material) ? own : own[0]
          })
          houses.push({ materials })
        })
        // A fixed shuffle (the same every pass) decides which house goes first;
        // each also gets its own small delay and flicker seed.
        let r = 11
        const rand = () => { r = (r * 9301 + 49297) % 233280; return r / 233280 }
        const order = houses.map((h) => ({ h, k: rand() })).sort((a, b) => a.k - b.k)
        order.forEach(({ h }, i) => {
          h.offAt = cfg.off.at + i * cfg.off.every + rand() * cfg.off.every * 0.5
          h.seed = rand() * 100
        })
        root.userData.lights = { cfg, houses }
      }
      root.userData.weather = info.weather
      root.userData.hum = info.hum
      if (info.omens) {
        const clean = (name) => THREE.PropertyBinding.sanitizeNodeName(name)
        const prefix = clean(info.omens.prefix)
        const keep = new Set((info.omens.keep || []).map(clean))
        const found = []
        model.traverse((child) => {
          if (!child.name.startsWith(prefix) || keep.has(child.name)) return
          if (!/^\d*$/.test(child.name.slice(prefix.length))) return // ForSaleSign, ForSaleSign001… only
          found.push(child)
        })
        model.updateMatrixWorld(true)
        const box = new THREE.Box3()
        const base = new THREE.Vector3()
        const signs = found.map((node) => {
          // A pivot at the foot of the sign, so scaling it grows the sign up
          // out of the lawn instead of out of its middle.
          box.setFromObject(node)
          box.getCenter(base)
          base.y = box.min.y
          const parent = node.parent
          const pivot = new THREE.Group()
          pivot.name = `${node.name}_Pivot`
          parent.add(pivot)
          pivot.position.copy(parent.worldToLocal(base.clone()))
          pivot.updateMatrixWorld(true)
          pivot.attach(node)
          pivot.visible = false
          // Own materials, so the red flare does not light every house that
          // shares the sign's material.
          const materials = []
          node.traverse((child) => {
            if (!child.isMesh) return
            const own = (Array.isArray(child.material) ? child.material : [child.material]).map((m) => {
              const c = m.clone()
              if (c.emissive) c.emissive.set(OMENS.glow)
              c.emissiveIntensity = 0
              this.materials.push(c)
              materials.push(c)
              return c
            })
            child.material = Array.isArray(child.material) ? own : own[0]
          })
          return { pivot, materials, delay: 0 }
        })
        root.userData.omens = { signs, at: info.omens.at, start: null }
      }
      // Large sets can frame a performer instead of their bounding-box centre.
      if (info.focusPoint && info.placement) {
        root.userData.focusTarget.fromArray(info.focusPoint).applyMatrix4(info.placement)
        spot.target.position.copy(root.userData.focusTarget)
      } else if (info.focusPoint) {
        model.localToWorld(root.userData.focusTarget.fromArray(info.focusPoint))
        spot.target.position.copy(root.userData.focusTarget)
      }
      // Animation: a Blender "Scene" export merges everything into one clip
      // (the alchemist's rig, the candle flicker, the gold motes); play every
      // clip the file ships, looping. Advanced from update() while visible.
      // An entry's `interlude` names a clip played once, in place of the main
      // loop (the first of `clips`), after every N loops of it.
      const interludeClip = info.interlude
        && (gltf.animations || []).find((clip) => clip.name === info.interlude.clip)
      if (info.interlude && !interludeClip) console.warn(`Station interlude clip not found: ${info.interlude.clip}`)
      // An entry's `clips` lists the clips to play (default: all), each a
      // name or { name, speed, under, syncTo }: `speed` overrides
      // animationSpeed for that clip, `under` keeps only its tracks inside
      // that node's hierarchy, `syncTo` gives it another clip's duration.
      // A scripted station builds its own mixer (buildSequence) in place of
      // the per-clip mixers below.
      const tickers = (info.ticker?.nodes ?? []).map((node) => buildTicker(info, node, model, root, this)).filter(Boolean)
      this.tickers.push(...tickers)
      if (info.lamp) moveSpotToLamp(info, model, root, this)
      if (info.walkers) this.walkers.push(buildWalkers(info, model, root, this))
      if (info.underglow) {
        const glow = buildUnderglow(info, model, root, this)
        if (glow) this.underglows.push(glow)
      }
      if (info.screen) {
        const screen = buildScreen(info, model, root, this)
        if (screen) this.screens.push(screen)
      }
      if (info.pump) {
        const mine = (list) => list.find((item) => item.root === root)
        const pump = buildPump(info, model, root, { walkers: mine(this.walkers), underglow: mine(this.underglows), screen: mine(this.screens) }, this)
        if (pump) {
          pump.walkers?.centre.copy(pump.hole)
          this.pumps.push(pump)
        }
      }
      if (info.crash) this.crashes.push(buildCrash(info, model, root, tickers, this))
      if (info.eyes) this.eyes.push(buildEyes(info, model, root))
      const sequenced = info.sequence ? buildSequence(info, model, gltf.animations || [], root, gusherRecord)
        : info.cast ? buildCast(info, model, gltf.animations || [], root)
        : null
      if (sequenced) this.mixers.push(sequenced)
      // An entry's `spin` lists nodes turned by script ({ node, axis, rpm });
      // their own (static) Scene-export clips are skipped so they cannot
      // overwrite the rotation every frame.
      const spun = new Set()
      for (const { node: name, axis = 'y', rpm = 1 } of info.spin || []) {
        const node = model.getObjectByName(name)
        if (!node) { console.warn(`Station ${info.year}: spin node not found: ${name}`); continue }
        spun.add(name)
        this.spinners.push({ node, axis, speed: (rpm * Math.PI * 2) / 60, root })
      }
      let clipOptions = (info.clips || []).map((c) => (typeof c === 'string' ? { name: c } : c))
      const shipped = (gltf.animations || []).map((clip) => clip.name)
      const missing = clipOptions.filter((c) => !shipped.includes(c.name)).map((c) => c.name)
      if (missing.length) console.warn(`Station ${info.year}: clips not in ${info.model}: ${missing.join(', ')} (shipped: ${shipped.join(', ') || 'none'})`)
      // None of the listed clips exported: play what shipped rather than freeze.
      const useListed = clipOptions.length > missing.length
      if (!useListed) clipOptions = []
      const optionsFor = (clip) => clipOptions.find((c) => c.name === clip.name)
      for (const clip of sequenced ? [] : gltf.animations || []) {
        if (clip === interludeClip || spun.has(clip.name)) continue
        const options = optionsFor(clip)
        if (useListed && !options) continue
        if (options?.under) restrictClip(clip, model, options.under)
        if (options?.syncTo) {
          const other = gltf.animations.find((c) => c.name === options.syncTo)
          if (other) clip.duration = other.duration
        }
        const scenery = clip.name === 'WindmillBlade_SlowRotation'
        const mixer = new THREE.AnimationMixer(model)
        // The exported windmill loop has its own speed and no opening hold.
        mixer.timeScale = scenery ? 1 : (options?.speed ?? info.animationSpeed ?? 1)
        // An entry's `once` plays its clips a single time per pass and
        // holds the final pose; each reveal starts them over.
        const once = Boolean(info.once) && !scenery
        const action = mixer.clipAction(clip)
          .setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity)
          .play()
        if (once) action.clampWhenFinished = true
        mixer.update(0)
        if (info.dirt?.clip === clip.name) {
          const dirt = buildDirt(info, model, action, root, this)
          if (dirt) this.dirt.push(dirt)
        }
        if (info.sparks?.clip === clip.name) this.sparks.push(buildSparks(info, model, action, root, this))
        const entry = {
          mixer, root,
          delay: scenery ? 0 : Math.max(0, info.animationDelay ?? 0),
          delayRemaining: 0,
          wasVisible: false,
          restart: once ? () => action.reset().play() : null,
        }
        if (interludeClip && clip.name === (clipOptions[0]?.name ?? clip.name)) {
          attachInterlude(entry, action, interludeClip, info.interlude)
        }
        this.mixers.push(entry)
      }
      // Hide any flames authored in Blender (kept in the tree so the clip's
      // tracks still find their nodes) and light the Flame_Empty nodes with
      // the shared shader flames instead. An entry's `hide` lists further
      // node names to hide (props that the chosen clip does not use).
      model.traverse((child) => {
        if (child.isMesh && FLAME.authored.test(child.name)) child.visible = false
        if (info.hide?.includes(child.name)) child.visible = false
      })
      if (!this.flameGeometry) {
        this.flameGeometry = createFlameGeometry()
        this.geometries.push(this.flameGeometry)
      }
      addStationFlames(model, this.flameGeometry, this)
    }, undefined, (error) => {
      if (!load.cancelled) console.warn(`Station model could not load: ${info.model}`, error)
    })

    return root
  }

  // The gallery root an intersected mesh belongs to (planes carry label and
  // edge children; stations are whole glTF trees).
  rootOf(object) {
    let node = object
    while (node && !this.images.includes(node)) node = node.parent
    return node || null
  }

  // Called with the vehicle's ride position: each station's spotlight
  // comes up as the cart approaches and fades after it passes.
  setRide(u) {
    // Strongest daylight at this ride position, 0..1 (read by the frame
    // loop for the background and fog).
    let daylight = 0
    this.stations.forEach((s, i) => {
      const on = strikeOffset(i, this.stations)
      const w = spotWeight(u, s, on)
      if (s.spot) s.spot.intensity = (s.spotPower ?? STATION.spot) * w
      s.root.visible = w > 0
      if (s.daylight) {
        const d = daylightWeight(u, s, on)
        s.daylight.sun.intensity = s.daylight.sunIntensity * d
        s.daylight.sky.intensity = s.daylight.skyIntensity * d
        s.daylight.props.visible = d > 0
        for (const material of s.daylight.fading) material.opacity = (material.userData.maxOpacity ?? 1) * d
        if (d > daylight) { daylight = d; this.daylightStation = s }
      }
    })
    this.daylight = daylight
    this.gloom = this.daylightStation?.daylight.gloomMix ?? 0
  }

  update(t, camera) {
    flameUniforms.uTime.value = t
    // Wall-clock step for the station mixers (clamped so a background tab
    // does not lurch); hidden stations are not advanced.
    const dt = this.lastT === null ? 0 : Math.min(Math.max(t - this.lastT, 0), 0.1)
    this.lastT = t
    let shake = 0 // strongest camera shake asked for by a scripted station (0..1+)
    for (const entry of this.mixers) {
      const { mixer, root, delay } = entry
      if (!root.visible) {
        entry.wasVisible = false
        continue
      }
      if (!entry.wasVisible) {
        entry.restart?.()
        if (delay > 0) {
          mixer.setTime(0)
          entry.delayRemaining = delay
        }
      }
      entry.wasVisible = true
      // Count the hold in real seconds, independently of animationSpeed.
      const held = Math.min(entry.delayRemaining, dt)
      entry.delayRemaining -= held
      const playback = dt - held
      if (playback > 0) mixer.update(playback)
      entry.tick?.(playback, this.sounds)
      if (entry.shake > shake) shake = entry.shake
    }
    this.shake = shake
    for (const crash of this.crashes) {
      if (crash.root.visible) {
        if (!crash.wasVisible) crash.reset()
        crash.update(dt, this.sounds)
      } else if (crash.wasVisible) for (const lamp of crash.root.userData.lamps) lamp.intensity = 0
      crash.wasVisible = crash.root.visible
    }
    for (const ticker of this.tickers) {
      if (ticker.root.visible) {
        if (!ticker.wasVisible) ticker.reset()
        ticker.update(dt)
      }
      ticker.wasVisible = ticker.root.visible
    }
    for (const sparks of this.sparks) if (sparks.root.visible) sparks.update(dt, camera, this.sounds)
    for (const dirt of this.dirt) if (dirt.root.visible) dirt.update(dt, this.sounds)
    for (const pump of this.pumps) {
      if (pump.root.visible) {
        if (!pump.wasVisible) pump.reset()
        pump.update(dt, this.sounds)
      }
      pump.wasVisible = pump.root.visible
    }
    for (const screen of this.screens) screen.update()
    for (const glow of this.underglows) glow.update()
    for (const walkers of this.walkers) if (walkers.root.visible) walkers.update(dt, camera)
    for (const eyes of this.eyes) if (eyes.root.visible) eyes.update(dt)
    for (const helper of this.helpers) helper.update()
    for (const { node, axis, speed, root } of this.spinners) {
      if (!root.visible) continue
      if (axis === 'x') node.rotateX(speed * dt)
      else if (axis === 'z') node.rotateZ(speed * dt)
      else node.rotateY(speed * dt)
    }
    for (const { mesh, material, root, active } of this.gushers) {
      mesh.visible = root.visible && active
      if (!mesh.visible) continue
      material.uniforms.uTime.value += dt
      if (camera) {
        // Y-locked billboard, like the field's geyser plane.
        const cam = camera.getWorldPosition(_gusherCam)
        const at = mesh.getWorldPosition(_gusherPos)
        mesh.lookAt(cam.x, at.y, cam.z)
      }
    }
    this.flash = 0 // lightning this frame, 0..1 (omens; read by the frame loop)
    for (const s of this.stations) {
      if (s.root.userData.hum) {
        s.hummed = s.root.visible ? (s.hummed ?? 0) + dt : 0
        if (s.hummed > 0) this.sounds?.loop(s.root.userData.hum, s.root.userData.hum, s.root.getWorldPosition(_hum), { gain: Math.min(s.hummed / 2, 1) })
      }
      if (!s.daylight) continue
      const day = s.daylight
      // Gloom clock: counts from the reveal, like the mixers.
      if (!s.root.visible) {
        day.wasVisible = false
        day.gloomMix = 0
        const omens = s.root.userData.omens
        if (omens && omens.start !== null) hideOmens(omens)
        continue
      }
      if (!day.wasVisible) { day.wasVisible = true; day.gloomTime = 0 }
      const wasTime = day.gloomTime
      day.gloomTime += dt
      let g = 0
      if (day.gloom && day.gloom.at != null && typeof day.gloom === 'object') {
        const x = Math.min(Math.max((day.gloomTime - day.gloom.at) / Math.max(day.gloom.over ?? 4, 0.01), 0), 1)
        g = x * x * (3 - 2 * x)
      }
      day.gloomMix = g
      const weather = s.root.userData.weather
      if (weather) {
        // The fine day fades with the light, or (`winds`) runs down like a record
        // with its plug pulled.
        const { winds } = weather
        const x = winds ? Math.min(Math.max((day.gloomTime - winds.at) / winds.over, 0), 1) : 0
        const calm = Math.min(day.gloomTime / 2.5, 1) * (winds ? 1 - x * x : (1 - g) ** 2)
        if (calm > 0.005) this.sounds?.loop(weather.calm, weather.calm, null, { gain: calm, rate: 1 - 0.6 * x })
        if (wasTime < weather.at && day.gloomTime >= weather.at) this.sounds?.play(weather.storm, null)
      }
      // Omens arrive at their own time (seconds after the station lights),
      // or else once the sky is half way to overcast.
      const omens = s.root.userData.omens
      let flash = 0
      if (omens) {
        const due = omens.at != null ? day.gloomTime >= omens.at : g >= 0.5
        if (due && omens.start === null) startOmens(omens, day.gloomTime, camera)
        if (omens.start !== null) flash = revealOmens(omens, day.gloomTime - omens.start)
      }
      if (flash > this.flash) this.flash = flash
      const lights = s.root.userData.lights
      if (lights) setHouseLights(lights, day.gloomTime)
      const traffic = s.root.userData.traffic
      if (traffic) driveTraffic(traffic, day.gloomTime, camera)
      if (!day.props.visible) continue
      for (const cloud of day.clouds) {
        const { base, phase, speed, scale } = cloud.userData
        cloud.position.copy(base).addScaledVector(day.along, Math.sin(t * speed + phase) * day.cloudDrift * (day.pocket ? 0.4 : 1))
        cloud.scale.copy(scale).multiplyScalar(1 + (day.storm.cloudScale - 1) * g)
        cloud.material.color.set('#ffffff').lerp(_gloomColor.set(day.storm.cloud), g)
      }
      // Overcast: over the daylight values setRide just set.
      day.sun.intensity *= 1 - (1 - day.storm.sun) * g
      day.sky.intensity *= 1 - (1 - day.storm.skyLight) * g
      day.sky.color.copy(day.baseSkyColor).lerp(_gloomColor.set(day.storm.skyColor), g)
      day.sky.groundColor.copy(day.baseGroundColor).lerp(_gloomColor.set(day.storm.groundColor), g)
      day.dome.color.set('#ffffff').lerp(_gloomColor.setStyle(day.storm.dome, THREE.LinearSRGBColorSpace), g)
      // Lightning: the sky and the lights blaze for the flash.
      if (flash > 0) {
        day.dome.color.lerp(_gloomColor.setScalar(OMENS.flashSky), flash)
        day.sky.intensity += OMENS.flashLight * flash
        day.sun.intensity += OMENS.flashLight * 0.6 * flash
      }
      for (const material of day.sunMaterials) material.opacity *= 1 - g
    }
    this.images.forEach((image) => {
      const userData = image.userData
      
      const floatY = Math.sin(t * userData.floatSpeed + userData.floatOffset) * userData.floatAmplitude
      image.position.y = userData.initPosition.y + floatY
    })
  }
  
  dispose() {
    this.modelLoads.forEach(load => { load.cancelled = true })
    this.screens.forEach((screen) => screen.dispose())
    this.screens = []
    this.mixers.forEach(({ mixer }) => { mixer.stopAllAction(); mixer.uncacheRoot(mixer.getRoot()) })
    this.mixers = []
    this.helpers.forEach(helper => helper.dispose())
    this.helpers = []
    if (SPOT_HELPER && typeof window !== 'undefined') delete window.__hubStation
    this.dracoLoader?.dispose()
    this.dracoLoader = null
    // Dispose of all tracked resources
    this.textures.forEach(texture => texture.dispose())
    this.materials.forEach(material => material.dispose())
    this.geometries.forEach(geometry => geometry.dispose())
    
    // Clear arrays
    this.textures = []
    this.materials = []
    this.geometries = []
    this.images = []
  }
}

class WireTunnel extends THREE.LineSegments {
  // canopy: keep only the part of the tunnel that arches over the road.
  // canopyFloor is the cut height, -1 (bottom) .. 1 (top), measured along the
  // camera's screen-up at each ring; 0 keeps the half above the horizon.
  constructor({ canopy = true, canopyFloor = -0.75, smoothPath = false } = {}) {
    const basePoints = [
      { x: 6.097824119373165, y: 2.962665382204997, z: 1.7433171949691226 },
      { x: 2.498887329278077, y: 1.876906878980996, z: -6.263607800877008 },
      { x: 0.405, y: 5.021, z: -3.628 },
      { x: -2.157131886014289, y: 6.643373663865348, z: 0.46083444814894103 },
      { x: -3.4743927694436687, y: -3.0277132522771772, z: 5.268922787973147 },
      { x: -5.980, y: -2.381, z: 1.233 },
      { x: -6.004952702196002, y: 0.16039311931742395, z: -3.59371911696846 }
    ]

    // The plan of the loop comes from the original points; the heights are
    // replaced by the shelf profile (the points' own y is no longer used).
    // The street station's route is spliced in after the last point (it sits
    // where the loop closes) and pins its shelf; see STREET.
    const plan = basePoints.map(p => ({ x: p.x * TRACK_SCALE, z: p.z * TRACK_SCALE }))
    const shelfHeights = SHELF.heights.map(h => h * VERTICAL_SCALE)
    let street = null
    let fixed = null
    if (STREET) {
      street = placeStreet(STREET, {
        shelfLength: SHELF.length,
        y: shelfHeights[STREET.shelf - 1] - ROAD_DROP - STREET.sink,
      })
      plan.push(street.leadIn)
      fixed = { shelf: STREET.shelf - 1, from: plan.length, to: plan.length + street.points.length - 1 }
      plan.push(...street.points, street.leadOut)
    }
    const curve = new ShelfTrack(plan, {
      shelfLength: SHELF.length, heights: shelfHeights, fixed,
      type: street ? 'centripetal' : 'catmullrom', // see ShelfTrack
    })
    curve.street = street
    if (smoothPath) curve.updateArcLengths()
    LAP = curve.getLength()
    // Rings per lap; scaled with the track so their spacing stays the same.
    const tubularSegments = Math.round(130 * TRACK_SCALE)
    const radialSegments = 7
    const tube = new THREE.TubeGeometry(curve, tubularSegments, 0.2, radialSegments, true)

    // Height of every tube vertex above its ring's centre, along the same
    // screen-up the road uses (world up projected off the curve tangent), so
    // "above the road" means the same thing here as it does for the road.
    const tubePositions = tube.attributes.position
    const heights = new Float32Array(tubePositions.count).fill(1)
    if (canopy) {
      const up = new THREE.Vector3(0, 1, 0)
      const centre = new THREE.Vector3()
      const tangent = new THREE.Vector3()
      const upDir = new THREE.Vector3()
      const offset = new THREE.Vector3()
      for (let i = 0; i <= tubularSegments; i++) {
        // The closed tube's last ring repeats ring 0.
        const u = (i % tubularSegments) / tubularSegments
        curve.getPointAt(u, centre)
        curve.getTangentAt(u, tangent)
        upDir.copy(up).addScaledVector(tangent, -up.dot(tangent)).normalize()
        for (let j = 0; j <= radialSegments; j++) {
          const k = i * (radialSegments + 1) + j
          offset.fromBufferAttribute(tubePositions, k).sub(centre)
          heights[k] = offset.dot(upDir) / offset.length()
        }
      }
      // Drop every face that touches a vertex below the cut; the wire is
      // then extracted from what remains, so the cut edge reads as a rail.
      const index = tube.index.array
      const kept = []
      for (let f = 0; f < index.length; f += 3) {
        const a = index[f], b = index[f + 1], c = index[f + 2]
        if (heights[a] > canopyFloor && heights[b] > canopyFloor && heights[c] > canopyFloor) kept.push(a, b, c)
      }
      tube.setIndex(kept)
    }
    const wire = new THREE.EdgesGeometry(tube, 1.125)

    super(
      wire, 
      new THREE.LineBasicMaterial({ 
        color: new THREE.Color('#41f').multiplyScalar(10),
        transparent: true, // fades with the house lights (setHouseLights)
      })
    )
    this.curve = curve

    // One glowing point per kept tube vertex (the duplicate seam ring and
    // seam column are skipped so no point is doubled).
    const color = new THREE.Color()
    const pointPositions = []
    const colors = []
    for (let i = 0; i < tubularSegments; i++) {
      for (let j = 0; j < radialSegments; j++) {
        const k = i * (radialSegments + 1) + j
        if (heights[k] <= canopyFloor) continue
        pointPositions.push(tubePositions.getX(k), tubePositions.getY(k), tubePositions.getZ(k))
        color.setHSL((Math.random() - 0.5) * 0.15, 1, 0.6).multiplyScalar(7)
        colors.push(color.r, color.g, color.b)
      }
    }
    
    const pointsGeometry = new THREE.BufferGeometry()
    pointsGeometry.setAttribute('position', new THREE.Float32BufferAttribute(pointPositions, 3))
    pointsGeometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    
    const pointsMaterial = new THREE.PointsMaterial({
      size: 0.05,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      sizeAttenuation: true
    })
    // House lights: the whole point cloud fades out (colour and opacity) as
    // the cart slows for a station and back in as it leaves; see setHouseLights.
    this.houseLights = { uDim: { value: 0 } }
    pointsMaterial.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.houseLights)
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\n uniform float uDim;')
        .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor *= 1.0 - uDim;')
    }
    
    const points = new THREE.Points(pointsGeometry, pointsMaterial)
    points.frustumCulled = false
    this.add(points)
    
    const gShip = new THREE.ConeGeometry(0.1, 0.05, 3).translate(0, -0.1, 0)
    const mShip = new THREE.MeshLambertMaterial({
      polygonOffset: true,
      polygonOffsetUnits: -0.001,
      polygonOffsetFactor: 1,
      color: new THREE.Color('magenta')
    })
    const ship = new THREE.Mesh(gShip, mShip)
    this.ship = ship
    this.add(ship)
    
    const shipWire = new THREE.LineSegments(
      new THREE.EdgesGeometry(gShip), 
      new THREE.LineBasicMaterial({
        color: new THREE.Color('magenta').multiplyScalar(10)
      })
    )
    ship.add(shipWire)
  }

  // weight 0..1: the active station's slow-down weight.
  setHouseLights(weight) {
    this.houseLights.uDim.value = weight
    this.material.opacity = 1 - weight // the wire itself
  }
}

// The synthwave road from the landing drive (PalmTreeDrive's ground shader),
// laid as a ribbon along the tunnel curve so it runs out from under the viewer
// into the centre of the vortex. The ribbon's "down" is the camera's screen-down
// (world up projected off the tangent), so it always sits straight below the
// fly-through camera and the ship, through every climb and bank of the curve.
// It is static in world space: the camera's motion along the curve is what
// makes the grid stream past, so pausing the tunnel pauses the road too.
class SynthwaveRoad extends THREE.Mesh {
  constructor(curve, {
    segments = 600,
    halfWidth = 0.24,   // world units; maps to 7.5 road units (the landing road's black edge)
    drop = ROAD_DROP,   // how far below the curve (camera/ship) the surface sits
    acrossScale = 7.5 / 0.24,
    alongScale = 8      // road units per world unit along the curve (sets grid pace)
  } = {}) {
    const count = (segments + 1) * 2
    const positions = new Float32Array(count * 3)
    const uvs = new Float32Array(count * 2)
    const length = curve.getLength()
    const up = new THREE.Vector3(0, 1, 0)
    const point = new THREE.Vector3()
    const tangent = new THREE.Vector3()
    const right = new THREE.Vector3(1, 0, 0)
    const down = new THREE.Vector3()
    const edge = new THREE.Vector3()

    for (let i = 0; i <= segments; i++) {
      const u = i / segments
      curve.getPointAt(u % 1, point)
      curve.getTangentAt(u % 1, tangent)
      const side = new THREE.Vector3().crossVectors(tangent, up)
      if (side.lengthSq() > 1e-6) right.copy(side.normalize())
      down.crossVectors(tangent, right).normalize()
      point.addScaledVector(down, drop)

      edge.copy(point).addScaledVector(right, -halfWidth)
      positions.set([edge.x, edge.y, edge.z], i * 6)
      edge.copy(point).addScaledVector(right, halfWidth)
      positions.set([edge.x, edge.y, edge.z], i * 6 + 3)

      // uv.x: road units across (-7.5..7.5); uv.y: road units along the curve
      const along = u * length * alongScale
      uvs.set([-halfWidth * acrossScale, along, halfWidth * acrossScale, along], i * 4)
    }

    const indices = []
    for (let i = 0; i < segments; i++) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3
      indices.push(a, b, c, b, d, c)
    }

    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
    geometry.setIndex(indices)

    const material = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([
        THREE.UniformsLib.fog,
        { glow: { value: 1.0 } }
      ]),
      vertexShader: `
        varying vec2 vRoad;
        void main() {
          vRoad = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        precision highp float;
        uniform vec3 fogColor;
        uniform float fogNear;
        uniform float fogFar;
        uniform float glow;
        varying vec2 vRoad;

        // Same grid as the landing road: magenta lines every 2 road units.
        float line(vec2 coord, float width) {
          vec2 grid = abs(fract(coord - 0.5) - 0.5) / (fwidth(coord) * width);
          return min(min(grid.x, grid.y), 1.0);
        }

        void main() {
          float l = line(vRoad / 2.0, 1.0);
          float x = abs(vRoad.x);
          // Cyan asphalt to 5 units, black shoulder by 7.5 (PalmTreeDrive's base).
          vec3 base = mix(vec3(0.0, 0.75, 1.0), vec3(0.0), smoothstep(5.0, 7.5, x));
          vec3 lineColor = vec3(1.0, 0.0, 0.933); // #ff00ee
          // Let the grid thin out at the ribbon's edge instead of cutting off.
          float edgeFade = 1.0 - smoothstep(6.5, 7.5, x);
          vec3 c = mix(lineColor * edgeFade, base, l);

          // Dashed white centre line: 3 on, 2 off, like the landing road.
          float dash = step(0.5, fract(vRoad.y / 5.0));
          float centre = 1.0 - smoothstep(0.0, 0.2, x);
          c = mix(c, vec3(1.0), centre * dash * 0.8);

          c *= glow;

          float depth = gl_FragCoord.z / gl_FragCoord.w;
          float fogFactor = smoothstep(fogNear, fogFar, depth);
          c = mix(c, fogColor, fogFactor);
          gl_FragColor = vec4(c, 1.0);
        }
      `,
      side: THREE.DoubleSide,
      fog: true
    })

    super(geometry, material)
    this.frustumCulled = false
  }
}

class FlyThrough {
  // vehicle: an Object3D kept just ahead of the camera on the curve, facing
  // along it (its +Z points forward, the Object3D.lookAt convention).
  constructor(camera, curve, vehicle, coasterRide = null, stations = []) {
    this.camera = camera
    this.curve = curve
    this.vehicle = vehicle
    this.coasterRide = coasterRide
    this.stations = stations
    this.cameraMode = COASTER_POV.mode
    this.la = new THREE.Vector3()
    this.tangent = new THREE.Vector3()
    this.laVehicle = new THREE.Vector3()
  }

  setCameraMode(mode) {
    this.cameraMode = mode
    const fov = this.coasterRide && mode === 'inside' ? COASTER_POV.fov : 45
    if (this.camera.fov !== fov) {
      this.camera.fov = fov
      this.camera.updateProjectionMatrix()
    }
  }

  // ride: position along the curve in laps (fraction, may exceed 1).
  update(ride) {
    const cameraA = ride % 1
    const lookAtA = (ride + frac(LOOK_AHEAD)) % 1

    // Turn toward a station as the vehicle passes it (same window as the
    // slow-down). The blend is on the look target, so the camera still
    // rides the track and settles back to forward on the way out.
    const { station, weight } = stationAt(lookAtA, this.stations)
    const gaze = station ? weight * (station.gaze ?? STATION.gaze) : 0

    this.curve.getPointAt(cameraA, this.camera.position)
    this.curve.getPointAt(lookAtA, this.la)
    if (gaze > 0) this.la.lerp(station.position, gaze)
    this.camera.up.set(0, 1, 0)
    this.camera.lookAt(this.la)
    
    // The vehicle sits at the camera's look-ahead point on the curve and
    // faces along the road under it (the curve tangent there), rather than
    // cutting across bends toward a point further ahead.
    this.curve.getPointAt(lookAtA, this.vehicle.position)
    this.curve.getTangentAt(lookAtA, this.tangent)
    this.laVehicle.copy(this.vehicle.position).add(this.tangent)
    this.vehicle.lookAt(this.laVehicle)
    this.coasterRide?.placeVehicle(lookAtA)

    // Apply the rider's POV after the cart's axle-based pose is finalized.
    // Both the eye and target use that pose, so the camera rides the cart
    // through turns and hills without drifting off the seat.
    if (this.coasterRide && this.cameraMode === 'inside') {
      const { eyeHeight, seatOffset } = COASTER_POV
      this.camera.position
        .set(0, eyeHeight, seatOffset)
        .applyQuaternion(this.vehicle.quaternion)
        .add(this.vehicle.position)
      this.laVehicle
        .set(0, eyeHeight, seatOffset + 1)
        .applyQuaternion(this.vehicle.quaternion)
        .add(this.vehicle.position)
      if (gaze > 0) this.laVehicle.lerp(station.position, gaze)
      // The seat's up follows the cart's pitch and bank; looking sideways
      // from a slope turns that into a rolled horizon, so level the view
      // as the gaze takes over and let it return on the way out.
      this.camera.up.set(0, 1, 0).applyQuaternion(this.vehicle.quaternion)
      if (gaze > 0) this.camera.up.lerp(WORLD_UP, gaze).normalize()
      this.camera.lookAt(this.laVehicle)
    }
  }
}

// Load the landing page's low rider and park it on the vehicle rig with its
// tires on the road, scaled from the landing scene down to the tunnel.
// Resolves to the lowRider handle (for per-frame updates and disposal).
function loadLowRider({ rig, renderer, cameraSpeed, onError }) {
  const dracoLoader = new DRACOLoader()
  dracoLoader.setDecoderPath('/draco/')
  dracoLoader.setWorkerLimit(1)
  const loader = new GLTFLoader()
  loader.setDRACOLoader(dracoLoader)

  let cancelled = false
  let lowRider = null
  let paint = null

  loader.load(LOW_RIDER_MODEL_URL, (gltf) => {
    if (cancelled) return
    // createLowRider scales the car by 2.7 and faces it down -Z; measure first
    // so the wheel roll rate can be given in the car's own units.
    const native = new THREE.Box3().setFromObject(gltf.scene).getSize(new THREE.Vector3())
    const fitScale = CAR_LENGTH / (native.z * 2.7)
    lowRider = createLowRider(gltf, { roadSpeed: cameraSpeed / fitScale })
    const carScene = lowRider.car
    carScene.updateMatrixWorld(true)

    // createLowRider parks the car in the landing page's lane; centre it on
    // the rig instead (its tires are already grounded at y = 0).
    const centre = new THREE.Box3().setFromObject(carScene).getCenter(new THREE.Vector3())
    carScene.position.x -= centre.x
    carScene.position.z -= centre.z

    paint = createCandyEmeraldPaint(renderer)
    carScene.traverse((child) => {
      if (!child.isMesh) return
      paint.apply(child)
      // The car never leaves the camera's view distance; constant fog would
      // only dim it, and a tiny skinned passenger must not be culled mid-sway.
      child.frustumCulled = false
      const materials = Array.isArray(child.material) ? child.material : [child.material]
      for (const material of materials) {
        if (!material) continue
        material.fog = false
        // The tunnel blooms the whole frame, so the export's emissive
        // passengers and trim flare out; keep only the lights at full glow.
        if (material.emissive && !/^(headlights|taillights)/i.test(child.name)) {
          material.emissiveIntensity = Math.min(material.emissiveIntensity, 0.35)
        }
      }
    })

    const fit = new THREE.Group()
    fit.name = 'LowRiderFit'
    fit.scale.setScalar(fitScale)
    fit.position.y = -ROAD_DROP
    fit.rotation.y = Math.PI // the car's front (-Z) faces the rig's forward (+Z)
    fit.add(carScene)
    rig.add(fit)
  }, undefined, (error) => {
    if (cancelled) return
    console.warn('Low rider could not load; keeping the ship.', error)
    onError?.()
  })

  return {
    update(dt) { lowRider?.update(dt) },
    dispose() {
      cancelled = true
      lowRider?.dispose()
      dracoLoader.dispose()
    }
  }
}

export default function OldsCoolTunnel({ isFullscreen = false, road = true, canopy = true, car = true, coaster = false, onReady = null, onTourEnd = null }) {
  const { t } = useLanguage()
  // Fires once, after the first frame is on screen (the /hub curtain waits
  // for it). A ref so the loop never closes over a stale prop.
  const onReadyRef = useRef(onReady)
  onReadyRef.current = onReady
  const onTourEndRef = useRef(onTourEnd) // the guided tour is over, and the guide has said goodbye
  onTourEndRef.current = onTourEnd
  const mountRef = useRef(null)
  const sceneRef = useRef(null)
  const rendererRef = useRef(null)
  const frameIdRef = useRef(null)
  const [isPaused, setIsPaused] = React.useState(false)
  const [cameraMode, setCameraMode] = React.useState(COASTER_POV.mode)
  // Ride HUD dimming: idle a few seconds after any change while riding.
  const [hudIdle, setHudIdle] = React.useState(false)
  const [hudHover, setHudHover] = React.useState(false)
  // The guided tour: waiting for the visitor to board, and what the guide is saying.
  const [atPlatform, setAtPlatform] = React.useState(TOUR_GUIDE && coaster)
  const [guideCaption, setGuideCaption] = React.useState('')
  const guideRef = useRef(null)
  React.useEffect(() => {
    setHudIdle(false)
    if (isPaused) return undefined
    const timer = setTimeout(() => setHudIdle(true), 4000)
    return () => clearTimeout(timer)
  }, [isPaused, cameraMode])
  const cameraModeRef = useRef(COASTER_POV.mode)
  const toggleCameraRef = useRef(null)
  const [focusedImage, setFocusedImage] = React.useState(null)
  const [focusedIndex, setFocusedIndex] = React.useState(-1)
  const [focusedImageData, setFocusedImageData] = React.useState(null)
  const galleryRef = useRef(null)
  const cameraRef = useRef(null)
  const raycasterRef = useRef(new THREE.Raycaster())
  const mouseRef = useRef(new THREE.Vector2())
  const focusStateRef = useRef({ image: null, index: -1 })
  const wasManuallyPausedRef = useRef(false) // Track if pause was user-initiated

  // Get translated image data
  const getTranslatedImageData = useMemo(() => {
    const translatedImages = t('oldsCoolTunnel.images')
    return (index, baseData) => {
      if (baseData.model) return baseData
      if (translatedImages && Array.isArray(translatedImages) && translatedImages[index]) {
        return {
          ...baseData,
          year: translatedImages[index].year || baseData.year,
          description: translatedImages[index].description || baseData.description
        }
      }
      return baseData
    }
  }, [t])

  useEffect(() => {
    if (!mountRef.current) return

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#000')
    scene.fog = new THREE.Fog(scene.background, 0.1, 3)
    sceneRef.current = scene

    // Get container dimensions first
    const containerWidth = mountRef.current?.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 800)
    const containerHeight = mountRef.current?.clientHeight || (typeof window !== 'undefined' ? window.innerHeight : 600)
    
    const camera = new THREE.PerspectiveCamera(
      coaster && cameraModeRef.current === 'inside' ? COASTER_POV.fov : 45,
      containerWidth / containerHeight,
      0.01,
      1000
    )
    camera.position.set(0, 0, 1).setLength(10)
    cameraRef.current = camera
    
    const cameraPositions = {
      tunnel: camera.position.clone(),
      overview: new THREE.Vector3(0, 50, 0),
      originalPosition: null,
      originalRotation: null
    }

    const renderer = new THREE.WebGLRenderer({ 
      antialias: true,
      powerPreference: 'high-performance'
    })
    
    renderer.setPixelRatio(typeof window !== 'undefined' ? window.devicePixelRatio : 1)
    renderer.setSize(containerWidth, containerHeight)
    renderer.toneMapping = THREE.ReinhardToneMapping
    renderer.toneMappingExposure = Math.pow(0.9, 4.0)
    rendererRef.current = renderer
    
    // Ensure canvas is visible
    renderer.domElement.style.position = 'absolute'
    renderer.domElement.style.top = '0'
    renderer.domElement.style.left = '0'
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    
    mountRef.current.appendChild(renderer.domElement)
    
    // Removed OrbitControls - no longer needed

    const composer = new EffectComposer(renderer)
    const renderPass = new RenderPass(scene, camera)
    composer.addPass(renderPass)

    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(containerWidth, containerHeight),
      BLOOM.strength, BLOOM.radius, BLOOM.threshold
    )
    composer.addPass(bloomPass)
    
    // Add scanline effect
    const scanlinePass = new ShaderPass(ScanlineShader)
    composer.addPass(scanlinePass)

    // Removed "Old's cool" text - no longer needed

    // Only the vehicle is lit (the wire, points and gallery are unlit), so
    // these are tuned for the low rider under the tunnel's dim exposure: a
    // key from above-right, violet road glow from below, and a soft fill.
    // Kept modest: the full-frame bloom flares the car's white passengers
    // as soon as they go past white.
    const light = new THREE.DirectionalLight(0xffffff, Math.PI * 1.1)
    light.position.setScalar(1)
    scene.add(
      light,
      new THREE.HemisphereLight(0xffffff, 0x4411ff, Math.PI * 0.35),
      new THREE.AmbientLight(0xffffff, Math.PI * 0.2)
    )
    
    const wireTunnel = new WireTunnel({ canopy, smoothPath: coaster })
    scene.add(wireTunnel)

    if (road && !coaster) scene.add(new SynthwaveRoad(wireTunnel.curve))

    let guide = null, sounds = null
    if (TOUR_GUIDE && coaster) {
      try { sounds = createRideSounds()
        guide = createTourGuide({ scene, sharedAudio: sounds.audio, character: { ...connor, ...connor.portrait }, onCaption: setGuideCaption, onEnd: () => onTourEndRef.current?.() }) }
      catch (error) { console.warn('Tour guide could not start', error); setAtPlatform(false) }
      guideRef.current = guide
    }
    const gallery = new FloatingGallery(wireTunnel.curve)
    scene.add(gallery)
    galleryRef.current = gallery
    gallery.sounds = sounds
    // Each hangs just past the point where its station's lights strike.
    const yearSigns = TOUR_GUIDE && coaster ? gallery.stations.flatMap((s, i) => {
      const sign = YEAR_SIGNS[s.root.userData.year]
      if (!sign) return []
      const before = gallery.stations[(i + gallery.stations.length - 1) % gallery.stations.length]
      const wrap = (x) => ((x % 1) + 1) % 1
      // Where, near the strike, the track runs straightest up to it: on a bend or
      // a crest the sign swings out of view just as the cart arrives.
      const strike = s.u + strikeOffset(i, gallery.stations)
      const bend = (offset) => {
        const end = strike + frac(offset), aim = wireTunnel.curve.getTangentAt(wrap(end))
        return [1, 2, 3].reduce((sum, back) => sum + aim.angleTo(wireTunnel.curve.getTangentAt(wrap(end - frac(back)))), 0)
      }
      let offset = 0.6
      if (i > 0) for (let o = 0.4; o >= -2.4; o -= 0.2) if (bend(o) < bend(offset) - 0.04) offset = o
      const at = strike + frac(offset)
      const dark = wrap(at - (before.u + frac(before.hold + STATION.release)))
      // The first one is seen from the platform, LEAD_IN_SECONDS short of the strike.
      const run = i === 0 ? frac((LEAD_IN_SECONDS * RIDE_SPEED + 0.6) / 0.92) : Math.min(dark, frac(YEAR_SIGN_RUN))
      return [createYearSign({ scene, curve: wireTunnel.curve, lap: LAP, ...sign, darkFor: 5.2 - offset, at: wrap(at), from: wrap(at - run) })]
    }) : []
    if (SPOT_HELPER) {
      // e.g. __hubStation.STATION.spot = 24; __hubStation.spots[0].angle = 0.5;
      // __hubStation.spots[0].position.y += 0.2 (helpers follow every frame)
      // Daylight: __hubStation.stations[1].daylight.sunIntensity = 3 (live); DAYLIGHT.* needs a reload
      window.__hubStation = { STATION, DAYLIGHT, gallery, spots: gallery.stations.map(s => s.spot), stations: gallery.stations, shelves: wireTunnel.curve.shelfSpans() }
      console.table(wireTunnel.curve.shelfSpans().map(s => ({ shelf: s.index + 1, from: s.start.toFixed(3), to: s.end.toFixed(3), mid: s.mid.toFixed(3), height: s.height })))
    }
    
    // Removed position arrow - no longer needed
    
    // The vehicle rig rides the curve ahead of the camera. It carries the
    // low rider when it loads, otherwise the original wireframe ship.
    const vehicle = new THREE.Group()
    vehicle.name = 'TunnelVehicle'
    scene.add(vehicle)
    const showShip = () => { vehicle.add(wireTunnel.ship); wireTunnel.ship.visible = true }
    wireTunnel.ship.visible = false
    // The drive-through street: the rails along the asphalt hide while the town
    // shows (the cart drives the road), and the rest of the track hides while
    // the cart is on the street (no coaster looping through its sky). The rails
    // up to the asphalt, and away from it, are their own pieces and always show.
    const streetSpan = wireTunnel.curve.street ? wireTunnel.curve.shelfSpans()[STREET.shelf - 1] : null
    const streetStation = streetSpan ? gallery.stations.find((s) => s.street) : null
    const streetGaps = []
    if (streetSpan) {
      const [before, after] = STREET.reverse ? [...STREET.unpaved].reverse() : STREET.unpaved
      const paved = {
        start: streetSpan.start + frac(before * STREET.scale),
        end: streetSpan.end - frac(after * STREET.scale),
      }
      streetGaps.push(
        paved, // must be first: setTrackVisible below hides it
        { start: streetSpan.start - frac(3), end: paved.start },
        { start: paved.end, end: streetSpan.end + frac(5) },
      )
    }
    const coasterLoad = coaster
      ? loadHubCoaster({
        scene, rig: vehicle, curve: wireTunnel.curve, drop: ROAD_DROP, carLength: CAR_LENGTH,
        gaps: streetGaps,
        onError: () => {
          if (road) scene.add(new SynthwaveRoad(wireTunnel.curve))
          showShip()
        }
      })
      : null
    const lowRiderLoad = car && !coaster
      ? loadLowRider({ rig: vehicle, renderer, cameraSpeed: RIDE_SPEED, onError: showShip })
      : null
    if (!car && !coaster) showShip()

    const flyThrough = new FlyThrough(camera, wireTunnel.curve, vehicle, coasterLoad, gallery.stations)
    flyThrough.setCameraMode(cameraModeRef.current)

    let t = 0      // wall clock (seconds) for shader and float animation
    // Ride position in laps, advanced by the speed profile. Starts a lead-in
    // before the first station's strike (the vehicle rides LOOK_AHEAD ahead).
    let ride = 0
    if (gallery.stations.length) {
      const at = Math.max(0, gallery.stations.findIndex((s) => s.root.name === `Station:${START_STATION}`))
      const first = gallery.stations[at] // sorted by u; the first unless ?station= names another
      const strikeU = first.u + strikeOffset(at, gallery.stations)
      ride = strikeU - frac(LEAD_IN_SECONDS * RIDE_SPEED + LOOK_AHEAD)
      ride = ((ride % 1) + 1) % 1
    }
    let isPausedLocal = false
    let lastPace = 0 // the cart's speed in the frame before
    let firstFrameDone = false
    let lastDaylight = 0
    let lastGloom = 0
    let lastFlash = 0
    const stormSky = new THREE.Color()
    // Camera shake from a scripted station: an offset added after the camera
    // is posed and removed again before the next pose, so a paused ride
    // (no re-pose) does not accumulate it.
    const shakeOffset = new THREE.Vector3()
    let shakeRoll = 0
    const NIGHT_SKY = new THREE.Color('#000')
    const daySky = new THREE.Color().setStyle(DAYLIGHT.sky, THREE.LinearSRGBColorSpace)
    let lastTime = performance.now()
    let lastStep = lastTime // when the last frame was drawn: lastTime is the frame limiter's own, and runs behind it
    const targetFPS = 60
    const frameInterval = 1000 / targetFPS

    // Change only the camera, preserving ride progress and pause state. Apply
    // immediately so switching also works while the simulation is paused.
    const toggleCamera = () => {
      if (!coaster || focusStateRef.current.image) return
      const nextMode = cameraModeRef.current === 'inside' ? 'behind' : 'inside'
      cameraModeRef.current = nextMode
      flyThrough.setCameraMode(nextMode)
      flyThrough.update(ride)
      setCameraMode(nextMode)
    }
    toggleCameraRef.current = toggleCamera

    const animate = () => {
      frameIdRef.current = requestAnimationFrame(animate)
      
      const currentTime = performance.now()
      const elapsed = currentTime - lastTime
      
      // Throttle to target FPS
      if (elapsed > frameInterval) {
        // Seconds, capped: after a stall (loading, a hidden tab) the ride picks
        // up where it was instead of leaping down the track past a station.
        const dt = Math.min((currentTime - lastStep) / 1000, 0.1)
        lastStep = currentTime
        lastTime = currentTime - (elapsed % frameInterval)
        
        // On the tour a pause stops the scenes too, so that they stay with the guide.
        if (!(guide && isPausedLocal)) t += dt
        camera.position.sub(shakeOffset)
        if (shakeRoll) camera.rotateZ(-shakeRoll)
        let pace = 0 // the cart's speed, 0..1
        if (!isPausedLocal && !guide?.holding) {
          // Slow through stations, measured at the vehicle, not the camera.
          pace = rideSpeedAt((ride + frac(LOOK_AHEAD)) % 1, gallery.stations) * (guide?.pace ?? 1)
          ride += frac(RIDE_SPEED) * pace * dt
          flyThrough.update(ride)
          lowRiderLoad?.update(dt * pace)
        } else if (guide?.holding) {
          flyThrough.update(ride) // seated in the cart, waiting at the platform
        }
        
        // Every frame, paused or not, so spotlight tuning applies live.
        gallery.setRide((ride + frac(LOOK_AHEAD)) % 1)
        gallery.update(t, camera)
        // Camera shake: a jitter of a few millimetres plus a faint roll, from
        // incommensurate sines so it never settles into a rhythm.
        const shake = focusStateRef.current.image ? 0 : gallery.shake
        if (shake > 0) {
          const k = 0.0002 * shake
          shakeOffset.set(
            (Math.sin(t * 37.1) + 0.5 * Math.sin(t * 23.7 + 1.3)) * k,
            (Math.sin(t * 41.3 + 0.7) + 0.5 * Math.sin(t * 19.1 + 2.1)) * k,
            (Math.sin(t * 29.7 + 2.9) + 0.5 * Math.sin(t * 47.3)) * k
          )
          shakeRoll = (Math.sin(t * 31.3 + 0.4) + 0.5 * Math.sin(t * 17.9 + 1.9)) * 0.0012 * shake
        } else {
          shakeOffset.set(0, 0, 0)
          shakeRoll = 0
        }
        camera.position.add(shakeOffset)
        if (shakeRoll) camera.rotateZ(shakeRoll)
        for (const sign of yearSigns) sign.update(dt, (ride + frac(LOOK_AHEAD)) % 1, sounds)
        guide?.setPaused(isPausedLocal)
        guide?.update(dt, camera, gallery.stations.find((s) => s.root.visible)?.root.userData.year ?? null)
        // The brakes: a squeal as it starts to slow, and a lower sigh as it settles.
        for (const [at, gain, rate] of BRAKES) {
          if (!isPausedLocal && pace < at && lastPace >= at) sounds?.play('brake', null, { gain, rate: rate * (0.97 + Math.random() * 0.06) })
        }
        if (!isPausedLocal) lastPace = pace
        // The rails: a rush in the dark, a slow clatter past the scenes.
        if (pace > 0.01) sounds?.loop('cart', 'cart', null, { gain: 0.1 + 0.9 * pace ** 1.3, rate: 0.62 + 0.42 * pace })
        sounds?.update(camera, Boolean(guide?.speaking))
        wireTunnel.setHouseLights(Math.max(houseWeight((ride + frac(LOOK_AHEAD)) % 1, gallery.stations), ...yearSigns.map((sign) => sign.dim)))
        if (streetStation && coasterLoad?.setTrackVisible) {
          const cartU = (ride + frac(LOOK_AHEAD)) % 1
          const into = (((cartU - streetSpan.start) % 1) + 1) % 1
          const onStreet = into <= (((streetSpan.end - streetSpan.start) % 1) + 1) % 1
          // Once the town has faded the cart is back in the tunnel, even if
          // it is still on the street's stretch of track: show it all again.
          const inTown = streetStation.root.visible
          coasterLoad.setTrackVisible(!(onStreet && inTown), [!inTown])
        }
        // Daytime station: the black tunnel and fog lerp toward the
        // station's sky for the pass, then back to night.
        if (gallery.daylight !== lastDaylight || gallery.gloom !== lastGloom || gallery.flash !== lastFlash) {
          lastDaylight = gallery.daylight
          lastGloom = gallery.gloom
          lastFlash = gallery.flash
          const sky = gallery.daylightStation?.daylight
          if (sky) {
            daySky.setStyle(sky.sky, THREE.LinearSRGBColorSpace)
            if (lastGloom > 0) daySky.lerp(stormSky.setStyle(sky.storm.sky, THREE.LinearSRGBColorSpace), lastGloom)
          }
          // A pocket of day leaves the tunnel round it dark.
          const open = sky?.pocket ? 0 : lastDaylight
          scene.background.copy(NIGHT_SKY).lerp(daySky, open)
          if (lastFlash > 0) scene.background.lerp(stormSky.setScalar(OMENS.flashSky), lastFlash * lastDaylight)
          scene.fog.color.copy(scene.background)
        }
        
        // Update scanline shader time
        if (scanlinePass && scanlinePass.uniforms.time) {
          scanlinePass.uniforms.time.value = t
        }
        
        if (composer) {
          composer.render()
        } else {
          renderer.render(scene, camera)
        }
        if (!firstFrameDone) {
          firstFrameDone = true
          onReadyRef.current?.()
        }
      }
    }

    const handleResize = () => {
      const width = mountRef.current?.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 800)
      const height = mountRef.current?.clientHeight || (typeof window !== 'undefined' ? window.innerHeight : 600)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setSize(width, height)
      if (composer) {
        composer.setSize(width, height)
      }
    }

    const handleKeyPress = (e) => {
      // Only handle key presses in fullscreen mode
      if (!isFullscreen || e.defaultPrevented || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return
      const target = e.target
      if (target instanceof HTMLElement && target.closest('input, textarea, select, [contenteditable="true"]')) return

      if (coaster && e.code === 'KeyV' && !focusStateRef.current.image) {
        e.preventDefault()
        toggleCamera()
        return
      }

      // N: skip ahead. Inside a station's window it jumps to the end of
      // that window (release); on open track it jumps to just before the
      // next station's spotlight strikes, cutting the dark travel.
      if (coaster && e.code === 'KeyN' && gallery.stations.length) {
        e.preventDefault()
        if (guide?.ending) { guide.finish(); return }
        if (guide?.holding) return // not before the cart has left the platform
        const vehicle = (ride + frac(LOOK_AHEAD)) % 1
        const wrap = (x) => ((x % 1) + 1) % 1
        const { station: current, weight } = stationAt(vehicle, gallery.stations)
        let target
        if (weight > 0) {
          target = current.u + frac(current.hold + STATION.release)
        } else {
          let best = Infinity
          gallery.stations.forEach((s, i) => {
            const strike = wrap(s.u + strikeOffset(i, gallery.stations) - frac(0.5))
            const ahead = wrap(strike - vehicle)
            if (ahead < best) { best = ahead; target = strike }
          })
        }
        ride = wrap(target - frac(LOOK_AHEAD))
        guide?.stop()
        flyThrough.update(ride)
        return
      }

      if (e.code === 'Space') {
        // Let native button/link keyboard activation run without also
        // pausing the ride when the view button has focus.
        if (target instanceof HTMLElement && target.closest('button, a')) return
        e.preventDefault()
        isPausedLocal = !isPausedLocal
        wasManuallyPausedRef.current = isPausedLocal // Track manual pause state
        setIsPaused(isPausedLocal)
      }
      
      if (e.code === 'Escape' && focusStateRef.current.image) {
        focusStateRef.current = { image: null, index: -1 }
        setFocusedImage(null)
        setFocusedIndex(-1)
        setFocusedImageData(null)
        // Restore the pause state from before entering gallery
        isPausedLocal = wasManuallyPausedRef.current
        setIsPaused(wasManuallyPausedRef.current)
      }
      
      // Arrow keys for navigation when focused
      if (focusStateRef.current.image && galleryRef.current) {
        if (e.code === 'ArrowLeft') {
          e.preventDefault()
          const prevIndex = (focusStateRef.current.index - 1 + galleryRef.current.images.length) % galleryRef.current.images.length
          focusStateRef.current = { image: galleryRef.current.images[prevIndex], index: prevIndex }
          setFocusedImage(galleryRef.current.images[prevIndex])
          setFocusedIndex(prevIndex)
          setFocusedImageData(galleryRef.current.imageData[prevIndex])
        }
        if (e.code === 'ArrowRight') {
          e.preventDefault()
          const nextIndex = (focusStateRef.current.index + 1) % galleryRef.current.images.length
          focusStateRef.current = { image: galleryRef.current.images[nextIndex], index: nextIndex }
          setFocusedImage(galleryRef.current.images[nextIndex])
          setFocusedIndex(nextIndex)
          setFocusedImageData(galleryRef.current.imageData[nextIndex])
        }
      }
      
    }
    
    const handleTouch = (e) => {
      // In portal view, don't handle touch events - let parent handle opening fullscreen
      if (!isFullscreen) {
        return
      }
      
      e.preventDefault()
      
      // If already focused on an image, unfocus first
      if (focusStateRef.current.image) {
        focusStateRef.current = { image: null, index: -1 }
        setFocusedImage(null)
        setFocusedIndex(-1)
        setFocusedImageData(null)
        isPausedLocal = false
        setIsPaused(false)
        return
      }
      
      // If paused, check if clicking on an image
      if (isPausedLocal) {
        const rect = renderer.domElement.getBoundingClientRect()
        const x = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left
        const y = (e.touches ? e.touches[0].clientY : e.clientY) - rect.top
        
        mouseRef.current.x = (x / rect.width) * 2 - 1
        mouseRef.current.y = -(y / rect.height) * 2 + 1
        
        raycasterRef.current.setFromCamera(mouseRef.current, camera)
        
        if (galleryRef.current && galleryRef.current.images) {
          const intersects = raycasterRef.current.intersectObjects(galleryRef.current.images, true)
          
          if (intersects.length > 0) {
            const clickedImage = galleryRef.current.rootOf(intersects[0].object)
            const imageIndex = galleryRef.current.images.indexOf(clickedImage)
            
            if (imageIndex !== -1) {
              // Store original camera position
              cameraPositions.originalPosition = camera.position.clone()
              cameraPositions.originalRotation = camera.rotation.clone()
              
              // Focus on the clicked image
              focusStateRef.current = { image: clickedImage, index: imageIndex }
              setFocusedImage(clickedImage)
              setFocusedIndex(imageIndex)
              setFocusedImageData(galleryRef.current.imageData[imageIndex])
              return
            }
          }
        }
      }
      
      // Default behavior - toggle pause
      isPausedLocal = !isPausedLocal
      wasManuallyPausedRef.current = isPausedLocal // Track manual pause state
      setIsPaused(isPausedLocal)
    }
    
    const handleClick = (e) => {
      // In portal view, don't handle click events - let parent handle opening fullscreen
      if (!isFullscreen) {
        return
      }
      
      // Handle click when focused to exit focus mode
      if (focusStateRef.current.image && !e.touches) {
        // Check if clicking on UI buttons (they have stopPropagation)
        if (!e.defaultPrevented) {
          focusStateRef.current = { image: null, index: -1 }
          setFocusedImage(null)
          setFocusedIndex(-1)
          setFocusedImageData(null)
          // Restore the pause state from before entering gallery
          isPausedLocal = wasManuallyPausedRef.current
          setIsPaused(wasManuallyPausedRef.current)
        }
        return
      }
      // Same as touch but for mouse clicks when paused
      if (isPausedLocal && !e.touches) {
        handleTouch(e)
      }
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('resize', handleResize)
      window.addEventListener('keydown', handleKeyPress)
    }
    
    // Add touch and click event listeners to the renderer's canvas
    renderer.domElement.addEventListener('touchstart', handleTouch)
    renderer.domElement.addEventListener('click', handleClick)
    
    animate()

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('resize', handleResize)
        window.removeEventListener('keydown', handleKeyPress)
      }
      if (renderer.domElement) {
        renderer.domElement.removeEventListener('touchstart', handleTouch)
        renderer.domElement.removeEventListener('click', handleClick)
      }
      if (frameIdRef.current) {
        cancelAnimationFrame(frameIdRef.current)
      }

      toggleCameraRef.current = null
      lowRiderLoad?.dispose()
      coasterLoad?.dispose()
      guide?.dispose()
      sounds?.dispose()
      yearSigns.forEach((sign) => sign.dispose())
      guideRef.current = null
      
      // Dispose of gallery resources
      if (gallery && gallery.dispose) {
        gallery.dispose()
      }
      
      // Dispose of composer and passes
      if (composer) {
        composer.passes.forEach(pass => {
          if (pass.dispose) pass.dispose()
        })
      }
      
      // Traverse and dispose all scene objects
      if (sceneRef.current) {
        sceneRef.current.traverse((object) => {
          if (object.geometry) object.geometry.dispose()
          if (object.material) {
            if (Array.isArray(object.material)) {
              object.material.forEach(material => material.dispose())
            } else {
              object.material.dispose()
            }
          }
          if (object.texture) object.texture.dispose()
        })
        sceneRef.current.clear()
      }
      
      if (rendererRef.current) {
        rendererRef.current.dispose()
        rendererRef.current.forceContextLoss()
        if (mountRef.current && rendererRef.current.domElement) {
          mountRef.current.removeChild(rendererRef.current.domElement)
        }
      }
    }
  }, [isFullscreen, road, canopy, car, coaster])

  // Apply translations to focused image data when index changes
  useEffect(() => {
    if (focusedIndex >= 0 && galleryRef.current && galleryRef.current.imageData[focusedIndex]) {
      setFocusedImageData(getTranslatedImageData(focusedIndex, galleryRef.current.imageData[focusedIndex]))
    }
  }, [focusedIndex, getTranslatedImageData])

  // No camera animation needed - we'll display the image separately

  return (
    <div style={{ position: 'relative', width: '100%', height: '100vh' }}>
      <div 
        ref={mountRef} 
        style={{ 
          width: '100%', 
          height: '100vh', 
          overflow: 'hidden',
          position: 'relative',
          margin: 0
        }} 
      />
      {atPlatform && (
        <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', zIndex: 1001 }}>
          <button
            type="button"
            autoFocus
            onClick={(event) => {
              event.stopPropagation()
              guideRef.current?.board()
              setAtPlatform(false)
            }}
            style={{
              padding: '16px 44px',
              border: '1px solid #fa0',
              borderRadius: '999px',
              background: 'rgba(20, 4, 2, 0.82)',
              color: '#ffd9a0',
              fontFamily: 'Tourney, monospace',
              fontSize: '24px',
              letterSpacing: '0.08em',
              cursor: 'pointer',
              touchAction: 'manipulation',
            }}
          >
            START RIDE
          </button>
        </div>
      )}
      {guideCaption && (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            bottom: 'calc(5rem + env(safe-area-inset-bottom))',
            transform: 'translateX(-50%)',
            width: 'max-content',
            maxWidth: 'min(34rem, 46vw)',
            padding: '6px 14px',
            borderRadius: '8px',
            background: 'rgba(0, 0, 0, 0.72)',
            color: '#fff4e8',
            fontFamily: 'system-ui, sans-serif',
            fontSize: '17px',
            lineHeight: 1.35,
            textAlign: 'center',
            pointerEvents: 'none',
            zIndex: 1000,
          }}
        >
          {guideCaption}
        </div>
      )}
      {isFullscreen && !focusedImage && (
        // Ride HUD: a one-line pill in the bottom-left corner, out of the
        // dioramas' way (they sit centre-frame when the cart turns to them).
        // It dims after a few seconds of riding and returns on pause or hover.
        <div
          onMouseEnter={() => setHudHover(true)}
          onMouseLeave={() => setHudHover(false)}
          style={{
            position: 'absolute',
            left: 'max(1rem, env(safe-area-inset-left))',
            bottom: 'calc(1rem + env(safe-area-inset-bottom))',
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '6px 12px',
            maxWidth: 'calc(100vw - 2rem)',
            backgroundColor: 'rgba(0, 0, 0, 0.6)',
            color: '#fa0',
            padding: '6px 12px',
            borderRadius: '999px',
            fontFamily: 'Tourney, monospace',
            fontSize: '13px',
            lineHeight: 1.2,
            border: '1px solid #41f',
            zIndex: 1000,
            opacity: hudIdle && !hudHover && !isPaused ? 0.35 : 1,
            transition: 'opacity 0.6s ease',
            pointerEvents: 'none',
          }}
        >
          <span style={{ whiteSpace: 'nowrap' }}>{isPaused ? `⏸ ${t('oldsCoolTunnel.ui.paused') || 'PAUSED'}` : `▶ ${t('oldsCoolTunnel.ui.playing') || 'PLAYING'}`}</span>
          <span style={{ color: '#8af', whiteSpace: 'nowrap' }}>
            {isPaused ?
              (typeof window !== 'undefined' && 'ontouchstart' in window ? (t('oldsCoolTunnel.ui.tapImageFocus') || 'Tap an image to focus') : (t('oldsCoolTunnel.ui.clickImageFocus') || 'Click an image to focus')) :
              (typeof window !== 'undefined' && 'ontouchstart' in window ? (t('oldsCoolTunnel.ui.tapToPause') || 'Tap to Pause') : (t('oldsCoolTunnel.ui.pressSpacePause') || 'Press SPACE to Pause'))
            }
          </span>
          {coaster && (
            <button
              type="button"
              aria-label={`Switch to ${cameraMode === 'inside' ? 'behind-cart' : 'inside-cart'} view`}
              aria-keyshortcuts="V"
              title="Switch camera view (V)"
              onClick={(event) => {
                event.stopPropagation()
                toggleCameraRef.current?.()
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                minHeight: '32px',
                padding: '4px 10px',
                border: '1px solid #8af',
                borderRadius: '999px',
                background: 'rgba(65, 17, 255, 0.18)',
                color: '#fff4e8',
                fontFamily: 'inherit',
                fontSize: '13px',
                cursor: 'pointer',
                pointerEvents: 'auto',
                touchAction: 'manipulation',
                whiteSpace: 'nowrap',
              }}
            >
              <span>{cameraMode === 'inside' ? 'Inside cart' : 'Behind cart'}</span>
              <span aria-hidden="true" style={{ color: '#8af' }}>⇄ V</span>
            </button>
          )}
          {isPaused && (
            <span style={{ fontSize: '12px', color: '#fa0', whiteSpace: 'nowrap' }}>
              🔍 {t('oldsCoolTunnel.ui.selectImageDetail') || 'Select image for detailed view'}
            </span>
          )}
        </div>
      )}
      
      {/* Focused Image Overlay */}
      {isFullscreen && focusedImageData && (
        <div 
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.95)',
            zIndex: 2000,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            cursor: 'pointer'
          }}
          onClick={() => {
            focusStateRef.current = { image: null, index: -1 }
            setFocusedImage(null)
            setFocusedIndex(-1)
            setFocusedImageData(null)
            // Restore the pause state from before entering gallery
            setIsPaused(wasManuallyPausedRef.current)
          }}
        >
          {/* Image Display */}
          {focusedImageData.url && <img 
            src={focusedImageData.url} 
            alt={focusedImageData.year}
            style={{
              maxWidth: '90%',
              maxHeight: '60vh',
              objectFit: 'contain',
              border: '3px solid #41f',
              borderRadius: '10px',
              boxShadow: '0 0 30px rgba(65, 17, 255, 0.5)'
            }}
            onClick={(e) => e.stopPropagation()}
          />}
          
          {/* Info Panel */}
          <div 
            style={{
              marginTop: '30px',
              backgroundColor: 'rgba(0, 0, 0, 0.85)',
              color: '#fa0',
              padding: '20px 30px',
              borderRadius: '10px',
              fontFamily: 'Tourney, monospace',
              fontSize: '20px',
              // border: '2px solid #41f',
              textAlign: 'center',
              minWidth: '300px'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ fontSize: '28px', marginBottom: '10px', color: '#fff' }}>
              {focusedImageData.year}
            </div>
            {focusedImageData.description && (
              <div style={{ fontSize: '16px', color: '#fa0', marginBottom: '15px', fontStyle: 'italic' }}>
                "{focusedImageData.description}"
              </div>
            )}
            {/* <div style={{ fontSize: '14px', color: '#8af', marginTop: '15px' }}>
              {typeof window !== 'undefined' && 'ontouchstart' in window ? 'Tap outside to exit' : 'Click outside or ESC to exit'}
            </div> */}
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            marginTop: '15px',
            gap: '20px'
          }}>
            <button
              onClick={(e) => {
                e.stopPropagation()
                const prevIndex = (focusedIndex - 1 + galleryRef.current.images.length) % galleryRef.current.images.length
                focusStateRef.current = { image: galleryRef.current.images[prevIndex], index: prevIndex }
                setFocusedImage(galleryRef.current.images[prevIndex])
                setFocusedIndex(prevIndex)
                setFocusedImageData(getTranslatedImageData(prevIndex, galleryRef.current.imageData[prevIndex]))
              }}
              style={{
                background: 'transparent',
                border: '2px solid #41f',
                color: '#8af',
                padding: '5px 15px',
                borderRadius: '5px',
                cursor: 'pointer',
                fontSize: '16px'
              }}
            >
              ← {t('oldsCoolTunnel.ui.previous') || 'Previous'}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation()
                const nextIndex = (focusedIndex + 1) % galleryRef.current.images.length
                focusStateRef.current = { image: galleryRef.current.images[nextIndex], index: nextIndex }
                setFocusedImage(galleryRef.current.images[nextIndex])
                setFocusedIndex(nextIndex)
                setFocusedImageData(getTranslatedImageData(nextIndex, galleryRef.current.imageData[nextIndex]))
              }}
              style={{
                background: 'transparent',
                border: '2px solid #41f',
                color: '#8af',
                padding: '5px 15px',
                borderRadius: '5px',
                cursor: 'pointer',
                fontSize: '16px'
              }}
            >
              {t('oldsCoolTunnel.ui.next') || 'Next'} →
            </button>
          </div>
          </div>
        </div>
      )}
    </div>
  )
}