import * as THREE from 'three';

// Adapted from the voxel tunnel supplied by the user, credited to @lsdlive.
export const voxelFragmentShader = `
  uniform float time;
  uniform float aspect;
  uniform vec3 paletteA;
  uniform vec3 paletteB;
  uniform vec3 energy;
  uniform float beat;
  varying vec2 vUv;

  vec2 path(float z) {
    float phase = z * 0.2;
    float a = sin(phase + 1.5);
    return vec2(2.0 * a, a * sin(phase));
  }
  float field(vec3 p, float timeSin, float travel) {
    p.xy -= path(p.z);
    float d = 4.0 - length(p.xy);
    float wave = cos(p.z + time);
    p.xy += vec2(wave * timeSin, wave);
    p.z -= 6.0 + travel;
    // Equivalent to dot(p, normalize(sign(p))), including points on axes.
    vec3 nonzero = abs(sign(p));
    float octahedron = dot(abs(p), vec3(1.0))
      * inversesqrt(max(dot(nonzero, vec3(1.0)), 1.0)) - 1.0;
    return min(d, octahedron);
  }
  void main() {
    vec2 uv = (vUv - 0.5) * vec2(aspect, 1.0);
    float travel = time * 6.0;
    float timeSin = sin(time);
    vec3 ro = vec3(path(travel - 5.0), travel - 5.0);
    vec3 ta = vec3(path(travel), travel);
    vec3 forward = normalize(ta - ro);
    vec3 right = cross(forward, vec3(0.0, 1.0, 0.0));
    vec3 up = cross(right, forward);
    vec3 ray = normalize(forward + uv.x * right + uv.y * up);
    float roll = sin(-ro.x / 3.14) * 0.3;
    float c = cos(roll), s = sin(roll);
    ray.xy *= mat2(c, s, -s, c);

    vec3 p = floor(ro) + 0.5;
    vec3 mask = vec3(0.0);
    // Finite reciprocal avoids infinity * zero during grid traversal.
    vec3 inverseRay = 1.0 / max(abs(ray), vec3(0.000001));
    vec3 direction = sign(ray);
    vec3 side = inverseRay * (direction * (p - ro) + 0.5);
    float glow = 0.0;
    for (int i = 0; i < 100; ++i) {
      float d = field(p, timeSin, travel);
      glow += 0.015 / (0.01 + d * d);
      if (d < 0.0) break;
      mask = step(side, side.yzx) * step(side, side.zxy);
      side += inverseRay * mask;
      p += direction * mask;
    }
    vec3 offset = p - ro;
    float face = length(mask * vec3(1.0, 0.5, 0.75));
    vec3 fogColor = vec3(0.2, 0.1, 0.2);
    vec3 color = mix(vec3(0.2, 0.2, 0.7), fogColor, face);
    color += glow * 0.4;
    color.r += timeSin * 0.2 + sin(p.z * 0.5 - travel);
    color = mix(color, fogColor, 1.0 - exp(-0.001 * dot(offset, offset)));
    // Keep the supplied tunnel recognizable, with a subtle song tint and pulse.
    color *= mix(vec3(1.0), mix(paletteA, paletteB, vUv.y), 0.15);
    color *= 1.0 + beat * 0.06 + energy.x * 0.08;
    gl_FragColor = vec4(max(color, vec3(0.0)), 1.0);
    #include <colorspace_fragment>
  }
`;

export const textureFragmentShader = `
  uniform sampler2D backdropTexture;
  uniform float aspect;
  varying vec2 vUv;
  void main() {
    gl_FragColor = texture2D(backdropTexture, vUv);
    #include <colorspace_fragment>
  }
`;

// Half the drawing-buffer width and height (at most one quarter of its pixels).
// Fit the panel aspect into that budget so the tunnel is never stretched.
export function halfResolutionSize(width, height, aspect) {
  const maxWidth = Math.max(1, Math.floor(width / 2));
  const maxHeight = Math.max(1, Math.floor(height / 2));
  return aspect >= maxWidth / maxHeight
    ? [maxWidth, Math.max(1, Math.floor(maxWidth / aspect))]
    : [Math.max(1, Math.floor(maxHeight * aspect)), maxHeight];
}

export function createVoxelPass(uniforms) {
  const target = new THREE.WebGLRenderTarget(1, 1, {
    minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
    depthBuffer: false, stencilBuffer: false, generateMipmaps: false,
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const material = new THREE.ShaderMaterial({
    uniforms, fragmentShader: voxelFragmentShader,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position, 1.0); }',
    depthTest: false, depthWrite: false, toneMapped: false,
  });
  const scene = new THREE.Scene();
  const triangle = new THREE.Mesh(geometry, material);
  triangle.frustumCulled = false;
  scene.add(triangle);
  const camera = new THREE.Camera();
  const size = new THREE.Vector2();
  const viewport = new THREE.Vector4(), scissor = new THREE.Vector4();
  return {
    texture: target.texture,
    setShader(fragmentShader) {
      if (material.fragmentShader === fragmentShader) return;
      material.fragmentShader = fragmentShader;
      material.needsUpdate = true;
    },
    render(renderer) {
      renderer.getDrawingBufferSize(size);
      const [width, height] = halfResolutionSize(size.x, size.y, uniforms.aspect.value);
      if (target.width !== width || target.height !== height) target.setSize(width, height);
      const previous = renderer.getRenderTarget();
      const cubeFace = renderer.getActiveCubeFace(), mipLevel = renderer.getActiveMipmapLevel();
      renderer.getViewport(viewport); renderer.getScissor(scissor);
      const scissorTest = renderer.getScissorTest();
      const xr = renderer.xr.enabled, autoClear = renderer.autoClear;
      try {
        renderer.xr.enabled = false;
        renderer.autoClear = true;
        renderer.setRenderTarget(target);
        renderer.setScissorTest(false);
        renderer.render(scene, camera);
      } finally {
        renderer.setRenderTarget(previous, cubeFace, mipLevel);
        renderer.setViewport(viewport); renderer.setScissor(scissor);
        renderer.setScissorTest(scissorTest);
        renderer.xr.enabled = xr; renderer.autoClear = autoClear;
      }
    },
    dispose() { target.dispose(); material.dispose(); geometry.dispose(); },
  };
}
