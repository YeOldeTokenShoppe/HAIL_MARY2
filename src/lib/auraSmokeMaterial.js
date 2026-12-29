import * as THREE from "three";

// "Aura Smoke" for the crystal ball, adapted from public/models/smokescreen.html
// ("Aura Smoke Edges", Preset 1, Ember Orchid palette).
//
// The original is a multi-pass fluid simulation on a flat canvas: smoke pours in
// from the frame, lit by a glowing aura on the edge. Here the ball's rim is the
// frame, and the smoke is a short raymarch through the sphere, so it costs no
// render targets and has real depth as the camera moves. The gradient noise, the
// OKLab palette loop and the light/shadow constants are the original's; the
// advected smoke is replaced by domain-warped noise.

export const AURA_SMOKE_PALETTES = {
  "Ember Orchid": ["#ff8a2a", "#ff3b3b", "#e0218a", "#7a1fff", "#ff5fa8"],
  "Ultraviolet": ["#6a2bff", "#b026ff", "#ff3df0", "#3a3dff", "#7fd0ff"],
};

export const AURA_SMOKE_DEFAULTS = {
  palette: "Ember Orchid",
  speed: 0.7,
  colorDrift: 0.35,
  breathing: 0.35,
  swirlScale: 1.49,
  turbulence: 1.24,
  smokeDensity: 1.05,
  auraIntensity: 1.0,
  auraWidth: 0.16,
  selfShadow: 0.6,
  saturation: 1.1,
  exposure: 1.0,
  opacity: 0.8, // how much of the wagon behind the ball the dark glass hides
  steps: 16,
};

const VERT = /* glsl */ `
  uniform vec3 uCenter;
  uniform float uRadius;
  varying vec3 vPos;
  varying vec3 vCam;
  varying vec3 vRight;
  varying vec3 vUp;
  void main() {
    // Everything in ball space: center 0, radius 1.
    mat4 inv = inverse(modelMatrix);
    // The shell is inflated so its flat facets clear the true sphere; the
    // fragment shader then cuts a round outline out of it.
    vPos = (position - uCenter) / uRadius * 1.12;
    vCam = ((inv * vec4(cameraPosition, 1.0)).xyz - uCenter) / uRadius;
    vRight = mat3(inv) * vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vUp = mat3(inv) * vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(vPos * uRadius + uCenter, 1.0);
  }
`;

const FRAG = /* glsl */ `
  precision highp float;
  precision highp int;
  uniform float uTime;
  uniform vec3 uPalette[5]; // OKLab
  uniform float uColorDrift;
  uniform float uBreathing;
  uniform float uSwirlScale;
  uniform float uTurbulence;
  uniform float uDensity;
  uniform float uAura;
  uniform float uAuraWidth;
  uniform float uSelfShadow;
  uniform float uSaturation;
  uniform float uExposure;
  uniform float uOpacity;
  varying vec3 vPos;
  varying vec3 vCam;
  varying vec3 vRight;
  varying vec3 vUp;

  uvec3 pcg3d(uvec3 v) {
    v = v * 1664525u + 1013904223u;
    v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
    v ^= v >> 16u;
    v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
    return v;
  }
  vec3 gradient3(ivec3 c) {
    return vec3(pcg3d(uvec3(c + 4096)) >> 8u) * (2.0 / 16777215.0) - 1.0;
  }
  float noise3(vec3 x) {
    vec3 fl = floor(x);
    ivec3 i = ivec3(fl);
    vec3 f = x - fl;
    vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    float a = mix(mix(mix(dot(gradient3(i), f),
                          dot(gradient3(i + ivec3(1,0,0)), f - vec3(1,0,0)), u.x),
                      mix(dot(gradient3(i + ivec3(0,1,0)), f - vec3(0,1,0)),
                          dot(gradient3(i + ivec3(1,1,0)), f - vec3(1,1,0)), u.x), u.y),
                  mix(mix(dot(gradient3(i + ivec3(0,0,1)), f - vec3(0,0,1)),
                          dot(gradient3(i + ivec3(1,0,1)), f - vec3(1,0,1)), u.x),
                      mix(dot(gradient3(i + ivec3(0,1,1)), f - vec3(0,1,1)),
                          dot(gradient3(i + ivec3(1,1,1)), f - vec3(1,1,1)), u.x), u.y), u.z);
    return a * 1.25;
  }

  // Runs 1-2-3-4-5-4-3-2, so the loop closes without a seam.
  vec3 paletteColor(float t) {
    float x = 4.0 - abs(fract(t) * 8.0 - 4.0);
    int i = int(min(3.0, floor(x)));
    vec3 c = mix(uPalette[i], uPalette[i + 1], smoothstep(0.0, 1.0, x - float(i)));
    vec3 lms = vec3(c.x + 0.3963377774 * c.y + 0.2158037573 * c.z,
                    c.x - 0.1055613458 * c.y - 0.0638541728 * c.z,
                    c.x - 0.0894841775 * c.y - 1.2914855480 * c.z);
    lms = lms * lms * lms;
    return max(vec3(dot(lms, vec3(4.0767416621, -3.3077115913, 0.2309699292)),
                    dot(lms, vec3(-1.2684380046, 2.6097574011, -0.3413193965)),
                    dot(lms, vec3(-0.0041960863, -0.7034186147, 1.7076147010))), 0.0);
  }

  float smokeAt(vec3 q, float rim) {
    vec3 p = q * uSwirlScale;
    // Two folds of warping stand in for the simulated curl flow.
    vec3 w = vec3(noise3(p * 1.1 + vec3(0.0, uTime * 0.16, 17.3)),
                  noise3(p * 1.1 + vec3(31.7, -uTime * 0.13, 5.1)),
                  noise3(p * 1.1 + vec3(-11.0, 47.0, uTime * 0.15)));
    p += w * uTurbulence * 1.1;
    float n = noise3(p * 1.7 + vec3(0.0, 0.0, uTime * 0.2)) * 0.9
            + noise3(p * 3.9 + w * 1.5 - uTime * 0.12) * 0.55;
    // Thick at the visible edge, torn into wisps toward the middle.
    return smoothstep(0.0, 0.7, n + 0.75 * smoothstep(0.15, 1.0, rim) - 0.3);
  }

  void main() {
    vec3 rd = normalize(vPos - vCam);
    // Exact sphere, not the low-poly shell, so no facets show in the rim.
    float b = dot(vPos, rd);
    vec3 closest = vPos - rd * b;
    float dist = length(closest);
    float aa = fwidth(dist);
    float mask = 1.0 - smoothstep(1.0 - 1.5 * aa, 1.0, dist);
    if (mask <= 0.0) discard;
    float rim = min(dist, 0.999);
    float h = sqrt(1.0 - rim * rim);

    // Palette position travels around the visible edge, as around the canvas.
    // Bent by noise so the hues curl instead of meeting in a pinwheel.
    float bend = noise3(closest * 2.2 + vec3(0.0, 9.0, uTime * 0.12)) * 0.3 * (1.0 - rim);
    float coord = atan(dot(closest, normalize(vUp)), dot(closest, normalize(vRight))) * 0.15915494 + bend
                + uTime * uColorDrift * 0.06;
    float wave = noise3(closest * 1.3 + vec3(53.0, uTime * 0.17, 0.0));
    float width = uAuraWidth * (1.0 + 0.9 * wave * uBreathing);
    float power = max(1.0 + uBreathing * (1.7 * wave + 0.2 * sin(uTime * 0.7)), 0.0) * uAura;

    // Half the radius: the original measures depth with the short side = 1.
    float edge = (1.0 - rim) * 0.5;
    float core = exp(-edge / (width * 0.14));
    float halo = exp(-edge / (width * 0.6));

    float dt = 2.0 * h / float(STEPS);
    float jitter = 0.42 + 0.16 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    float through = 1.0;
    vec3 color = vec3(0.0);
    for (int i = 0; i < STEPS; ++i) {
      vec3 q = closest + rd * (-h + (float(i) + jitter) * dt);
      float density = smokeAt(q, rim);
      if (density < 0.004) continue;
      // Lit from the visible edge, so the heart of the ball stays dark.
      float depth = edge + 0.12 * (1.0 - length(q));
      float glow = power * (0.95 * exp(-depth / (width * 0.6))
                          + 0.75 * exp(-depth * depth / (width * width * 2.4)) + 0.05);
      float lit = exp(-density * depth * 7.0 * uSelfShadow * uDensity);
      float scatter = 1.0 + 0.9 * exp(-density * 3.5);
      vec3 tone = paletteColor(coord + 0.15 * (1.0 - density) + 0.12 * q.z);
      float cover = 1.0 - exp(-pow(density, 1.4) * 2.6 * uDensity * dt);
      color += through * cover * tone * (glow * (0.16 + 0.84 * lit) * scatter + 0.03);
      through *= 1.0 - cover * 0.72;
    }
    color += power * paletteColor(coord + 0.04 * wave)
           * (0.75 * core + 0.2 * halo * (0.35 + 0.65 * through));

    float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));
    color = max(mix(vec3(luma), color, uSaturation), 0.0) * uExposure;
    // Soft shoulder that keeps the hue; only the hottest parts go pale.
    float peak = max(color.r, max(color.g, color.b));
    float mapped = 1.0 - exp(-peak * 1.2);
    color *= mapped / max(peak, 1e-4);
    color = mix(color, vec3(mapped), 0.24 * pow(mapped, 6.0));

    gl_FragColor = vec4(color, max(mapped, uOpacity));
    #include <colorspace_fragment>
    gl_FragColor *= mask; // premultiplied
  }
`;

function toOklab(hex) {
  const c = new THREE.Color(hex);
  const l = Math.cbrt(0.4122214708 * c.r + 0.5363325363 * c.g + 0.0514459929 * c.b);
  const m = Math.cbrt(0.2119034982 * c.r + 0.6806995451 * c.g + 0.1073969566 * c.b);
  const s = Math.cbrt(0.0883024619 * c.r + 0.2817188376 * c.g + 0.6299787005 * c.b);
  return new THREE.Vector3(
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  );
}

// GLTFLoader presets boundingSphere from the box diagonal, well outside a round
// mesh, which would push the rim glow off the ball. Measure the vertices instead.
function measureBall(geometry) {
  const pos = geometry.attributes.position;
  const center = new THREE.Box3().setFromBufferAttribute(pos).getCenter(new THREE.Vector3());
  const v = new THREE.Vector3();
  let r2 = 0;
  for (let i = 0; i < pos.count; i++) r2 = Math.max(r2, v.fromBufferAttribute(pos, i).distanceToSquared(center));
  return { center, radius: Math.sqrt(r2) };
}

// Advance `material.uniforms.uTime.value` with elapsed seconds * material.userData.speed.
export function makeAuraSmokeMaterial(mesh, options = {}) {
  const o = { ...AURA_SMOKE_DEFAULTS, ...options };
  const { center, radius } = measureBall(mesh.geometry);
  const palette = AURA_SMOKE_PALETTES[o.palette] || AURA_SMOKE_PALETTES["Ember Orchid"];
  const material = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    defines: { STEPS: o.steps },
    uniforms: {
      uTime: { value: 0 },
      uCenter: { value: center },
      uRadius: { value: radius },
      uPalette: { value: palette.map(toOklab) },
      uColorDrift: { value: o.colorDrift },
      uBreathing: { value: o.breathing },
      uSwirlScale: { value: o.swirlScale },
      uTurbulence: { value: o.turbulence },
      uDensity: { value: o.smokeDensity },
      uAura: { value: o.auraIntensity },
      uAuraWidth: { value: o.auraWidth },
      uSelfShadow: { value: o.selfShadow },
      uSaturation: { value: o.saturation },
      uExposure: { value: o.exposure },
      uOpacity: { value: o.opacity },
    },
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
  });
  material.userData.speed = o.speed;
  return material;
}
