// Paired two-centred pointed arches, measured in panel-height units so proportions
// and stone thickness stay consistent on wide or tilted backdrop meshes.
const gothicWindowGLSL = `
  uniform float archEnabled;
  uniform float windowOpacity;
  float stoneGrain(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  vec4 gothicWindow(vec4 glass, vec2 uv, float panelAspect) {
    if (archEnabled < 0.5) return glass;
    vec2 p = vec2((uv.x - 0.5) * panelAspect, uv.y);
    float halfWidth = min(0.23, panelAspect * 0.21);
    float gap = min(0.08, panelAspect * 0.08);
    // Fold the panel around its centre, then centre each narrower window.
    // The gap and all space outside either arch reveal the wall behind it.
    p.x = abs(p.x) - (halfWidth + gap * 0.5);
    float radius = 2.0 * halfWidth;
    float spring = 0.95 - sqrt(3.0) * halfWidth;
    vec2 arc = vec2(abs(p.x) + halfWidth, max(p.y - spring, 0.0));
    float edge = max(max(length(arc) - radius, abs(p.x) - halfWidth), 0.04 - p.y);
    // Discard prevents the original rectangular screen from occluding the wall.
    if (edge >= 0.0) discard;
    float aa = max(fwidth(edge), 0.0001);
    float thickness = min(0.038, halfWidth * 0.14);
    float frame = smoothstep(-thickness - aa, -thickness + aa, edge);
    float depth = -edge / thickness;
    float grain = stoneGrain(floor(p * 580.0));
    float mottling = stoneGrain(floor(p * 65.0));
    vec3 stone = mix(vec3(0.018, 0.022, 0.027), vec3(0.048, 0.052, 0.057), grain * 0.45 + mottling * 0.55);
    // Fine mortar joints follow the upright jambs, then fan around the arch.
    float course = p.y < spring ? p.y * 8.0 : atan(arc.y, arc.x) * 12.0;
    float jointDistance = abs(fract(course + 0.5) - 0.5);
    float joint = 1.0 - smoothstep(0.018, 0.045, jointDistance);
    stone *= 1.0 - joint * 0.55;
    // Restrained bevel highlights and a dark inner reveal give the frame depth.
    stone += vec3(0.035, 0.037, 0.039) * smoothstep(0.02, 0.15, depth) * (1.0 - smoothstep(0.20, 0.40, depth));
    stone *= 1.0 - smoothstep(0.7, 1.0, depth) * 0.65;
    float reveal = smoothstep(-thickness - 0.014, -thickness, edge);
    // Lift the windows against the visible wall while retaining dark mortar.
    glass.rgb *= 1.25 * (1.0 - reveal * 0.45);
    stone *= 1.35;
    return vec4(mix(glass.rgb, stone, frame), smoothstep(0.0, aa, -edge) * windowOpacity);
  }
`;

export function withGothicWindow(fragmentShader) {
  return gothicWindowGLSL + fragmentShader.replace(
    '#include <colorspace_fragment>',
    'gl_FragColor = gothicWindow(gl_FragColor, vUv, aspect);\n    #include <colorspace_fragment>',
  );
}
