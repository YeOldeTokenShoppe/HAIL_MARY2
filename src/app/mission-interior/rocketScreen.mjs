// Adapted from David Lyons' Codevember Rocket (MIT). See rocket-screen.LICENSE.txt.
import * as THREE from 'three';
import * as SceneUtils from 'three/addons/utils/SceneUtils.js';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';

export function createRocketScreen(aspect = 16 / 9) {
var OutlineShader = {
  uniforms: {
    offset: { type: 'f', value: 0.3 },
    color: { type: 'v3', value: new THREE.Color('#000000') },
    alpha: { type: 'f', value: 1.0 },
  },

  vertexShader: `
    uniform float offset;

    void main() {
      vec4 pos = modelViewMatrix * vec4( position + normal * offset, 1.0 );
      gl_Position = projectionMatrix * pos;
    }
  `,

  fragmentShader: `
    uniform vec3 color;
    uniform float alpha;

    void main() {
      gl_FragColor = vec4( color, alpha );
    }
  `,
};

var scene = new THREE.Scene();
scene.background = new THREE.Color(0x00212d);
scene.fog = new THREE.Fog(0x00212d, 10, 20);

// lights
var aLight = new THREE.AmbientLight(0x555555);
scene.add(aLight);

var dLight1 = new THREE.DirectionalLight(0xffffff, 2);
dLight1.position.set(0.7, 1, 1);
scene.add(dLight1);

// var dlh1 = new THREE.DirectionalLightHelper( dLight1, 0.5 );
// scene.add( dlh1 );

// var gh = new THREE.GridHelper( 2, 10, 0x000000, 0x808080 );
// scene.add( gh );

// -------------------------------------------

var rocketGroup = new THREE.Group();
scene.add(rocketGroup);

var rocket = new THREE.Group();
rocket.position.y = -1.5; // vertically center
rocketGroup.add(rocket);

// -------------------------------------------

// body

var points = [];

points.push(new THREE.Vector2(0, 0)); // bottom

for (var i = 0; i < 11; i++) {
  var point = new THREE.Vector2(Math.cos(i * 0.227 - 0.75) * 8, i * 4.0);

  points.push(point);
}

points.push(new THREE.Vector2(0, 40)); // tip

var rocketGeo = new THREE.LatheGeometry(points, 24);

var rocketMat = new THREE.MeshToonMaterial({
  color: 0x999999,
  // shininess: 1,
});

var rocketOutlineMat = new THREE.ShaderMaterial({
  uniforms: THREE.UniformsUtils.clone(OutlineShader.uniforms),
  vertexShader: OutlineShader.vertexShader,
  fragmentShader: OutlineShader.fragmentShader,
  side: THREE.BackSide,
});

var rocketObj = SceneUtils.createMultiMaterialObject(rocketGeo, [rocketMat, rocketOutlineMat]);
rocketObj.scale.setScalar(0.1);
rocket.add(rocketObj);

// var wireframe = new THREE.WireframeGeometry( rocketGeo );
// var line = new THREE.LineSegments( wireframe );
// line.material.color.setHex( 0x000000 );
// rocketObj.add( line );

// -------------------------------------------

// window

var portalGeo = new THREE.CylinderGeometry(0.26, 0.26, 1.6, 32);
var portalMat = new THREE.MeshToonMaterial({ color: 0x016589 });
var portalOutlineMat = rocketOutlineMat.clone();
portalOutlineMat.uniforms.offset.value = 0.03;
var portal = SceneUtils.createMultiMaterialObject(portalGeo, [portalMat, portalOutlineMat]);
portal.position.y = 2;
portal.rotation.x = Math.PI / 2;
rocket.add(portal);

// ------------

var circle = new THREE.Shape();
circle.absarc(0, 0, 3.5, 0, Math.PI * 2);

var hole = new THREE.Path();
hole.absarc(0, 0, 3, 0, Math.PI * 2);
circle.holes.push(hole);

var tubeExtrudeSettings = {
  depth: 17,
  steps: 1,
  bevelEnabled: false,
};
var tubeGeo = new THREE.ExtrudeGeometry(circle, tubeExtrudeSettings);
tubeGeo.computeVertexNormals();
tubeGeo.center();

var tubeMat = new THREE.MeshToonMaterial({
  color: 0x930000,
  // shininess: 1,
});

var tubeOutlineMat = rocketOutlineMat.clone();
tubeOutlineMat.uniforms.offset.value = 0.2;
var tube = SceneUtils.createMultiMaterialObject(tubeGeo, [tubeMat, tubeOutlineMat]);
tube.position.y = 2;
tube.scale.setScalar(0.1);
rocket.add(tube);

// var wireframe = new THREE.WireframeGeometry( tubeGeo );
// var line = new THREE.LineSegments( wireframe );
// line.material.color.setHex( 0x000000 );
// tube.add( line );

// -------------------------------------------

// wing

var shape = new THREE.Shape();

shape.moveTo(3, 0);
shape.quadraticCurveTo(25, -8, 15, -37);
shape.lineTo(14.8, -37);
shape.quadraticCurveTo(13, -21, 0, -20);
shape.lineTo(3, 0);

var extrudeSettings = {
  steps: 1,
  depth: 4,
  bevelEnabled: true,
  bevelThickness: 2,
  bevelSize: 2,
  bevelSegments: 2,
};

var wingGroup = new THREE.Group();
rocket.add(wingGroup);

var wingGeo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
wingGeo.deleteAttribute('normal');
wingGeo = BufferGeometryUtils.mergeVertices(wingGeo);
wingGeo.computeVertexNormals();

var wingMat = new THREE.MeshToonMaterial({
  color: 0x930000,
  // shininess: 1,
});

wingMat.needsUpdate = true;

var wingOutlineMat = rocketOutlineMat.clone();
wingOutlineMat.uniforms.offset.value = 1;

var wing = SceneUtils.createMultiMaterialObject(wingGeo, [wingMat, wingOutlineMat]);

wing.scale.setScalar(0.03);
wing.position.set(0.6, 0.9, 0);
wingGroup.add(wing);

// var wireframe = new THREE.WireframeGeometry( wingGeo );
// var line = new THREE.LineSegments( wireframe );
// line.material.color.setHex( 0x000000 );
// wing.add( line );

var wing2 = wingGroup.clone();
wing2.rotation.y = Math.PI;
rocket.add(wing2);

var wing3 = wingGroup.clone();
wing3.rotation.y = Math.PI / 2;
rocket.add(wing3);

var wing4 = wingGroup.clone();
wing4.rotation.y = -Math.PI / 2;
rocket.add(wing4);

// -------------------------------------------

// fire

var firePoints = [];

for (var i = 0; i <= 10; i++) {
  var point = new THREE.Vector2(Math.sin(i * 0.18) * 8, (-10 + i) * 2.5);

  firePoints.push(point);
}

var fireGeo = new THREE.LatheGeometry(firePoints, 32);

var fireMat = new THREE.ShaderMaterial({
  uniforms: {
    color1: { value: new THREE.Color('yellow') },
    color2: { value: new THREE.Color(0xff7b00) }, // orange
  },
  vertexShader: `
    varying vec2 vUv;

    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
    }
  `,
  fragmentShader: `
    uniform vec3 color1;
    uniform vec3 color2;

    varying vec2 vUv;

    void main() {
      gl_FragColor = vec4(mix(color1, color2, vUv.y), 1.0);
    }
  `,
});

var fire = new THREE.Mesh(fireGeo, fireMat);
fire.scale.setScalar(0.06);
rocket.add(fire);

var fireLight = new THREE.PointLight(0xff7b00, 6, 9, 2);
fireLight.position.set(0, -1, 0);
rocket.add(fireLight);

// var fireLightHelper = new THREE.PointLightHelper(fireLight, 0.5);
// scene.add(fireLightHelper);

var fireUpdate = function () {
  fire.scale.y = THREE.MathUtils.randFloat(0.04, 0.08);
};

// -------------------------------------------

// star particles

// https://aerotwist.com/tutorials/creating-particles-with-three-js/
// https://aerotwist.com/static/tutorials/creating-particles-with-three-js/demo/

var ParticleShader = {
  uniforms: {
    color: { type: 'v3', value: new THREE.Color(0x2a4a52) },
    texture: { type: 't', value: null },
    time: { type: 'f', value: 0 },
    size: { type: 'f', value: 50.0 },

    // ShaderMaterial texture and fog: https://jsfiddle.net/2pha/h83py9gu/
    fogColor: { type: 'c', value: scene.fog.color },
    fogNear: { type: 'f', value: scene.fog.near },
    fogFar: { type: 'f', value: scene.fog.far },
  },

  vertexShader: `
    uniform float time;
    uniform float size;
    attribute float alphaOffset;
    varying float vAlpha;
    

    void main() {

      // vAlpha = 0.5 * ( 1.0 + sin( alphaOffset + time ) );
      vAlpha = 0.9;

      vec4 mvPosition = modelViewMatrix * vec4( position, 1.0 );
      float cameraDist = length(mvPosition.xyz);
      gl_PointSize = size / cameraDist;
      gl_Position = projectionMatrix * mvPosition;

    }
  `,

  fragmentShader: `
    uniform float time;
    uniform vec3 color;

    uniform vec3 fogColor;
    uniform float fogNear;
    uniform float fogFar;

    varying float vAlpha;

    void main() {
      vec2 center = gl_PointCoord - 0.5;
      float dist = length(center);
      float alpha = (1.0 - smoothstep(0.1, 0.5, dist)) * vAlpha;
      gl_FragColor = vec4( color, alpha );

      #ifdef USE_FOG
        #ifdef USE_LOGDEPTHBUF_EXT
          float depth = gl_FragDepthEXT / gl_FragCoord.w;
        #else
          float depth = gl_FragCoord.z / gl_FragCoord.w;
        #endif

        float fogFactor = smoothstep( fogNear, fogFar, depth );
        gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
      #endif
    }
  `,
};

class Particles extends THREE.Group {
  constructor(options) {
    super();

    var color = (this.color = options.color || 0x2a4a52);
    ParticleShader.uniforms.color.value.setHex(color); // light pink
    var size = (this.size = options.size || 0.4);

    var pointCount = (this.pointCount = options.pointCount || 40);
    var range = (this.range = options.range || new THREE.Vector3(2, 2, 2));
    var speed = (this.speed = this.speedTarget = options.speed || 0.0005);

    //

    ParticleShader.uniforms.size.value = size;

    var pointsMat = new THREE.ShaderMaterial({
      uniforms: ParticleShader.uniforms,
      vertexShader: ParticleShader.vertexShader,
      fragmentShader: ParticleShader.fragmentShader,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      fog: true,
    });

    var pointsGeo = new THREE.BufferGeometry();

    var positions = new Float32Array(pointCount * 3);
    var alphas = new Float32Array(pointCount);

    for (var i = 0; i < pointCount; i++) {
      positions[i * 3 + 0] = THREE.MathUtils.randFloatSpread(range.x);
      positions[i * 3 + 1] = THREE.MathUtils.randFloatSpread(range.y);
      positions[i * 3 + 2] = THREE.MathUtils.randFloatSpread(range.z);

      alphas[i] = i;
    }

    pointsGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    pointsGeo.setAttribute('alphaOffset', new THREE.BufferAttribute(alphas, 1));

    var points = (this.points = new THREE.Points(pointsGeo, pointsMat));
    points.sortParticles = true;
    points.renderOrder = 1;

    this.add(points);

    var box = new THREE.Box3();
    box.setFromCenterAndSize(points.position, range);

    // var boxHelper = new THREE.Box3Helper( box );
    // this.add( boxHelper );
  }

  update() {
    var array = this.points.geometry.attributes.position.array;

    for (var i = 0; i < this.pointCount; i++) {
      var indexY = i * 3 + 1;

      // check if we need to reset
      if (array[indexY] < -this.range.y / 2) {
        array[indexY] = this.range.y / 2;
      }

      array[indexY] -= this.speed;
    }

    this.points.geometry.attributes.position.needsUpdate = true;
  }
}

// ---------------------------------

// scale particles based on window height so they are the same size on different sized windows
function getParticleSize() {
  var size = 120 * (288 / 919);
  return Math.max(size, 25);
}

var stars = new Particles({
  color: 0xffffff,
  range: new THREE.Vector3(30, 30, 30),
  pointCount: 320,
  size: getParticleSize(),
  speed: 0.1,
});

scene.add(stars);

// -------------------------------------------


  const camera = new THREE.PerspectiveCamera(60, aspect, 0.1, 50);
  // Follow from behind and below: exhaust faces the viewer, nose heads away.
  camera.position.set(0, -6, 3);
  camera.lookAt(0, 1, 0);
  const target = new THREE.WebGLRenderTarget(512, Math.round(512 / aspect), {
    minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
    depthBuffer: true, stencilBuffer: false, generateMipmaps: false,
  });
  const viewport = new THREE.Vector4(), scissor = new THREE.Vector4();
  return {
    texture: target.texture,
    render(renderer, time, delta) {
      rocketGroup.position.set(Math.sin(time * .45) * .35, Math.sin(time * .7) * .12, 0);
      rocketGroup.rotation.y = Math.sin(time * .8) * .25;
      rocketGroup.rotation.z = Math.sin(time * .45) * -.05;
      fire.scale.y = .06 + Math.sin(time * 32) * .008;
      stars.speed = Math.min(delta, .1) * 6;
      stars.update();
      const previous = renderer.getRenderTarget();
      const cubeFace = renderer.getActiveCubeFace(), mipLevel = renderer.getActiveMipmapLevel();
      renderer.getViewport(viewport); renderer.getScissor(scissor);
      const scissorTest = renderer.getScissorTest(), xr = renderer.xr.enabled, autoClear = renderer.autoClear;
      try {
        renderer.xr.enabled = false; renderer.autoClear = true;
        renderer.setRenderTarget(target); renderer.setScissorTest(false);
        renderer.render(scene, camera);
      } finally {
        renderer.setRenderTarget(previous, cubeFace, mipLevel);
        renderer.setViewport(viewport); renderer.setScissor(scissor);
        renderer.setScissorTest(scissorTest); renderer.xr.enabled = xr; renderer.autoClear = autoClear;
      }
    },
    dispose() {
      const geometries = new Set(), materials = new Set();
      scene.traverse(object => {
        if (object.geometry) geometries.add(object.geometry);
        if (object.material) (Array.isArray(object.material) ? object.material : [object.material]).forEach(m => materials.add(m));
      });
      geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); target.dispose();
    },
  };
}
