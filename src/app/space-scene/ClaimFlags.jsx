"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { FLAG_SPOTS } from "./plots";
import { ART_HEIGHT, ART_WIDTH } from "./flagArt";

export const FLAG_SCALE = 3;
const FRAMES_PER_SECOND = 24;
// Sinks the pole slightly so its foot never floats over a facet.
const SINK = 0.05;

// The flag in the file waves with 106 shape keys, one per frame. Played as is,
// every flag needs its own animation and draw calls. Here the frames become a
// texture (one row per frame) that the graphics card reads by itself, so any
// number of flags is two draws: one for the poles, one for the cloth.
function bakeFrames(attributes) {
  const width = attributes[0].count;
  const height = attributes.length;
  const data = new Uint16Array(width * height * 4);
  attributes.forEach((frame, row) => {
    for (let i = 0; i < width; i++) {
      const at = (row * width + i) * 4;
      data[at] = THREE.DataUtils.toHalfFloat(frame.getX(i));
      data[at + 1] = THREE.DataUtils.toHalfFloat(frame.getY(i));
      data[at + 2] = THREE.DataUtils.toHalfFloat(frame.getZ(i));
    }
  });
  const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.HalfFloatType);
  texture.needsUpdate = true;
  return texture;
}

const LAYER_BYTES = ART_WIDTH * ART_HEIGHT * 4;

// Every claimant's picture is one layer of a single texture, so flags with
// different art still draw together. Memory is only taken for pictures in use.
function makeArtTexture(layers) {
  const texture = new THREE.DataArrayTexture(
    new Uint8Array(LAYER_BYTES * layers),
    ART_WIDTH,
    ART_HEIGHT,
    layers,
  );
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

// Flags on layer -1 keep the artwork from the file.
function addArt(material, uniforms, uvBox) {
  const wave = material.onBeforeCompile;
  Object.assign(uniforms, {
    uArt: { value: makeArtTexture(1) },
    // The file's art wraps past the edges of the cloth. Claimants' pictures
    // run exactly from edge to edge instead.
    uArtFrom: { value: uvBox.min },
    uArtSize: { value: uvBox.getSize(new THREE.Vector2()) },
  });
  material.onBeforeCompile = (shader, renderer) => {
    wave(shader, renderer);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        attribute float aLayer;
        uniform vec2 uArtFrom;
        uniform vec2 uArtSize;
        varying vec2 vArtUv;
        flat varying float vLayer;`,
      )
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvArtUv = (uv - uArtFrom) / uArtSize;\nvLayer = aLayer;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform mediump sampler2DArray uArt;
        varying vec2 vArtUv;
        flat varying float vLayer;`,
      )
      .replace(
        "#include <map_fragment>",
        `vec3 art = texture(uArt, vec3(vArtUv, max(vLayer, 0.0))).rgb;
        bool ownArt = vLayer > -0.5;
        if (ownArt) {
          diffuseColor.rgb *= art;
        } else {
          #include <map_fragment>
        }`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `if (ownArt) {
          totalEmissiveRadiance *= art;
        } else {
          #include <emissivemap_fragment>
        }`,
      );
  };
  return material;
}

function addWave(material, uniforms) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
        attribute float aFrame;
        uniform highp sampler2D uWave;
        uniform highp sampler2D uWaveNormal;
        uniform float uFrame;
        uniform float uFrameCount;
        vec3 waveAt(highp sampler2D frames) {
          float at = mod(uFrame + aFrame, uFrameCount);
          int now = int(at);
          int next = (now + 1) % int(uFrameCount);
          return mix(
            texelFetch(frames, ivec2(gl_VertexID, now), 0).xyz,
            texelFetch(frames, ivec2(gl_VertexID, next), 0).xyz,
            fract(at));
        }`,
      )
      .replace(
        "#include <beginnormal_vertex>",
        "#include <beginnormal_vertex>\nobjectNormal = normalize(objectNormal + waveAt(uWaveNormal));",
      )
      .replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed += waveAt(uWave);");
  };
  return material;
}

function useFlagParts(template) {
  const parts = useMemo(() => {
    let cloth;
    let pole;
    template.traverse((o) => {
      if (!o.isMesh) return;
      if (o.geometry.morphAttributes.position) cloth = o;
      else pole = o;
    });
    if (!cloth || !pole) throw new Error(`${template.name} needs a pole and an animated cloth`);
    cloth.updateMatrix();
    pole.updateMatrix();

    const { position, normal } = cloth.geometry.morphAttributes;
    const wave = bakeFrames(position);
    const waveNormal = bakeFrames(normal);
    const uniforms = {
      uWave: { value: wave },
      uWaveNormal: { value: waveNormal },
      uFrame: { value: 0 },
      uFrameCount: { value: position.length },
    };

    const clothGeometry = cloth.geometry.clone();
    clothGeometry.morphAttributes = {};
    // A different starting frame for each flag, so they don't wave in step.
    const offsets = new THREE.InstancedBufferAttribute(
      Float32Array.from(FLAG_SPOTS, (_, i) => (i * 41) % position.length),
      1,
    );
    clothGeometry.setAttribute("aFrame", offsets);

    const layers = new THREE.InstancedBufferAttribute(
      new Float32Array(FLAG_SPOTS.length).fill(-1),
      1,
    );
    clothGeometry.setAttribute("aLayer", layers);

    const { uv } = clothGeometry.attributes;
    const uvBox = new THREE.Box2();
    for (let i = 0; i < uv.count; i++) {
      uvBox.expandByPoint(new THREE.Vector2().fromBufferAttribute(uv, i));
    }
    const clothMaterial = addArt(addWave(cloth.material.clone(), uniforms), uniforms, uvBox);
    clothMaterial.userData.uniforms = uniforms; // Read by PerfMonitor.
    // The artwork has no see-through parts; solid cloth sorts correctly.
    clothMaterial.transparent = false;
    clothMaterial.depthWrite = true;
    const clothShadow = addWave(
      new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }),
      uniforms,
    );

    return {
      clothGeometry,
      clothMaterial,
      clothShadow,
      clothMatrix: cloth.matrix.clone(),
      poleGeometry: pole.geometry,
      poleMaterial: pole.material,
      poleMatrix: pole.matrix.clone(),
      uniforms,
      dispose() {
        [wave, waveNormal, uniforms.uArt.value, clothGeometry, clothMaterial, clothShadow].forEach(
          (x) => x.dispose(),
        );
      },
    };
  }, [template]);
  useEffect(() => () => parts.dispose(), [parts]);
  return parts;
}

// A flag's axes on the ground: pole straight up, cloth streaming east.
// "north" is the planet's upward direction, in the planet's own space.
export function flagAxes(index, north) {
  const up = new THREE.Vector3(...FLAG_SPOTS[index]).normalize();
  const east = new THREE.Vector3().crossVectors(north, up).normalize();
  return { up, east, face: new THREE.Vector3().crossVectors(east, up) };
}

// art: a Map from plot index to that flag's pixels, from paintFlag().
// planetMatrix places PLANET_MAIN inside the scene this is mounted in.
export default function ClaimFlags({ template, claimed, art, planetMatrix, north, still }) {
  const parts = useFlagParts(template);
  const poles = useRef(null);
  const cloths = useRef(null);

  useEffect(() => {
    const radius = new THREE.Vector3().setFromMatrixScale(planetMatrix).x;
    const flag = new THREE.Matrix4();
    let count = 0;
    claimed.forEach((index) => {
      const { up, east, face } = flagAxes(index, north);
      const size = FLAG_SCALE / radius;
      flag
        .makeBasis(east, up, face)
        .scale(new THREE.Vector3(size, size, size))
        .setPosition(
          new THREE.Vector3(...FLAG_SPOTS[index]).addScaledVector(up, -SINK / radius),
        )
        .premultiply(planetMatrix);
      poles.current.setMatrixAt(count, flag.clone().multiply(parts.poleMatrix));
      cloths.current.setMatrixAt(count, flag.clone().multiply(parts.clothMatrix));
      count += 1;
    });
    for (const mesh of [poles.current, cloths.current]) {
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
    }
  }, [parts, claimed, planetMatrix, north]);

  useEffect(() => {
    const { uArt } = parts.uniforms;
    const pictures = [...claimed].filter((index) => art.has(index)).map((index) => art.get(index));
    // Room is added eight pictures at a time, so most changes reuse the texture.
    const room = Math.max(1, Math.ceil(pictures.length / 8) * 8);
    if (uArt.value.image.depth !== room) {
      uArt.value.dispose();
      uArt.value = makeArtTexture(room);
    }
    pictures.forEach((pixels, layer) => uArt.value.image.data.set(pixels, layer * LAYER_BYTES));
    uArt.value.needsUpdate = true;

    const { aLayer } = parts.clothGeometry.attributes;
    let next = 0;
    [...claimed].forEach((index, flag) => {
      aLayer.array[flag] = art.has(index) ? next++ : -1;
    });
    aLayer.needsUpdate = true;
  }, [parts, claimed, art]);

  useFrame((_, delta) => {
    if (still || claimed.size === 0) return;
    const { uFrame, uFrameCount } = parts.uniforms;
    uFrame.value = (uFrame.value + Math.min(delta, 0.1) * FRAMES_PER_SECOND) % uFrameCount.value;
  });

  return (
    <>
      <instancedMesh
        ref={poles}
        args={[parts.poleGeometry, parts.poleMaterial, FLAG_SPOTS.length]}
        frustumCulled={false}
        castShadow
        receiveShadow
      />
      <instancedMesh
        ref={cloths}
        args={[parts.clothGeometry, parts.clothMaterial, FLAG_SPOTS.length]}
        customDepthMaterial={parts.clothShadow}
        frustumCulled={false}
        castShadow
        receiveShadow
      />
    </>
  );
}
