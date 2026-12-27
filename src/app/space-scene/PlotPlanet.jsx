"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { PLOTS, plotAt } from "./plots";
import { GRADES } from "./geology.mjs";

const LINE_COLOR = "#ffb35c";
const HOVER_COLOR = "#ff8a2b";
const CLAIMED_COLOR = "#ffc400";

// A drag that ends on the planet should turn the view, not pick a plot.
export const CLICK_SLOP_PX = 6;

// Checking all the plots for every pixel is slow on phones. This table covers the
// sphere in small squares and lists the four plots that can matter in each, so a
// pixel checks four. "Octahedral" is a way of unfolding a sphere onto a square.
const TABLE_SIZE = 128;

function makePlotTable() {
  const data = new Uint8Array(TABLE_SIZE * TABLE_SIZE * 4);
  const dir = new THREE.Vector3();
  for (let row = 0; row < TABLE_SIZE; row++) {
    for (let col = 0; col < TABLE_SIZE; col++) {
      const u = ((col + 0.5) / TABLE_SIZE) * 2 - 1;
      const v = ((row + 0.5) / TABLE_SIZE) * 2 - 1;
      dir.set(u, v, 1 - Math.abs(u) - Math.abs(v));
      if (dir.z < 0) {
        dir.x = (1 - Math.abs(v)) * (u < 0 ? -1 : 1);
        dir.y = (1 - Math.abs(u)) * (v < 0 ? -1 : 1);
      }
      dir.normalize();
      const nearest = PLOTS.map(([x, y, z, w], i) => [x * dir.x + y * dir.y + z * dir.z + w, i])
        .sort((a, b) => b[0] - a[0])
        .slice(0, 4);
      nearest.forEach(([, plot], k) => {
        data[(row * TABLE_SIZE + col) * 4 + k] = plot;
      });
    }
  }
  const table = new THREE.DataTexture(
    data,
    TABLE_SIZE,
    TABLE_SIZE,
    THREE.RGBAIntegerFormat,
    THREE.UnsignedByteType,
  );
  table.internalFormat = "RGBA8UI";
  table.needsUpdate = true;
  return table;
}

// Draws the plots inside the planet's own material. Each pixel finds its plot
// from its direction, so borders follow the faceted ground exactly and the
// planet keeps its texture, light, shadow and fog.
function makePlotMaterial(source) {
  const material = source.clone();
  const uniforms = {
    uPlots: { value: PLOTS.map((p) => new THREE.Vector4(...p)) },
    uPlotTable: { value: makePlotTable() },
    uClaimed: { value: new Float32Array(PLOTS.length) },
    // 0 unclaimed, 1 claimed, 2 and up: claimed with a public survey, by grade.
    uGradeColors: { value: GRADES.map((grade) => new THREE.Color(grade.color)) },
    uHovered: { value: -1 },
    uSelected: { value: -1 },
    uLines: { value: 0 },
    uLineColor: { value: new THREE.Color(LINE_COLOR) },
    uHoverColor: { value: new THREE.Color(HOVER_COLOR) },
    uClaimedColor: { value: new THREE.Color(CLAIMED_COLOR) },
  };
  material.userData.uniforms = uniforms;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vGround;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGround = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
        #define PLOT_COUNT ${PLOTS.length}
        varying vec3 vGround;
        uniform vec4 uPlots[PLOT_COUNT];
        uniform highp usampler2D uPlotTable;
        uniform float uClaimed[PLOT_COUNT];
        uniform vec3 uGradeColors[${GRADES.length}];
        uniform int uHovered;
        uniform int uSelected;
        uniform float uLines;
        uniform vec3 uLineColor;
        uniform vec3 uHoverColor;
        uniform vec3 uClaimedColor;`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        /* glsl */ `#include <emissivemap_fragment>
        {
          vec3 dir = normalize(vGround);
          float first = -10.0;
          float second = -10.0;
          int plot = 0;
          int neighbour = 0;
          vec3 oct = dir / (abs(dir.x) + abs(dir.y) + abs(dir.z));
          vec2 square = oct.z >= 0.0
            ? oct.xy
            : (1.0 - abs(oct.yx)) * vec2(oct.x < 0.0 ? -1.0 : 1.0, oct.y < 0.0 ? -1.0 : 1.0);
          ivec2 cell = ivec2(clamp((square * 0.5 + 0.5) * ${TABLE_SIZE}.0, 0.0, ${TABLE_SIZE - 1}.0));
          uvec4 near = texelFetch(uPlotTable, cell, 0);
          for (int n = 0; n < 4; n++) {
            int i = int(near[n]);
            float score = dot(uPlots[i].xyz, dir) + uPlots[i].w;
            if (score > first) {
              second = first; neighbour = plot;
              first = score; plot = i;
            } else if (score > second) {
              second = score; neighbour = i;
            }
          }
          // Distance to the border, as a fraction of the planet's radius.
          float edge = (first - second) / distance(uPlots[plot].xyz, uPlots[neighbour].xyz);
          float soft = max(fwidth(vGround.x) + fwidth(vGround.y) + fwidth(vGround.z), 0.0005) * 0.7;
          bool selected = plot == uSelected;
          bool hovered = plot == uHovered;

          float line = 1.0 - smoothstep(0.004, 0.004 + soft, edge);
          float frame = 1.0 - smoothstep(0.016, 0.016 + soft, edge);
          float glow = exp(-edge * 18.0);

          vec3 paint = uLineColor * line * uLines;
          float status = uClaimed[plot];
          float claimed = min(status, 1.0);
          vec3 claimColor = uClaimedColor;
          if (status > 1.5) {
            // A public survey colours the ground, more strongly the rarer it is.
            int grade = int(status + 0.5) - 2;
            claimColor = uGradeColors[grade];
            float strength = 0.16 + 0.09 * float(grade);
            diffuseColor.rgb = mix(diffuseColor.rgb, claimColor, strength);
            paint += claimColor * (0.02 + 0.04 * float(grade));
          }
          diffuseColor.rgb = mix(diffuseColor.rgb, claimColor, claimed * 0.2);
          paint += claimColor * claimed * (0.02 + 0.14 * glow);
          if (hovered) paint += uHoverColor * (0.06 + 0.16 * glow);
          if (selected) paint += uLineColor * (0.05 + 0.2 * glow + 0.9 * frame);
          totalEmissiveRadiance += paint;
        }`,
      );
  };
  return material;
}

export default function PlotPlanet({ planet, matrix, claimed, grades, selected, surveying, onSelect }) {
  const pointer = useRef(false);
  const material = useMemo(() => makePlotMaterial(planet.material), [planet]);
  useEffect(() => () => {
    material.userData.uniforms.uPlotTable.value.dispose();
    material.dispose();
  }, [material]);

  useEffect(() => {
    const { uClaimed, uSelected } = material.userData.uniforms;
    PLOTS.forEach((_, i) => {
      uClaimed.value[i] = !claimed.has(i) ? 0 : grades.has(i) ? 2 + grades.get(i) : 1;
    });
    uSelected.value = selected ?? -1;
  }, [material, claimed, grades, selected]);

  useFrame(({ events }, delta) => {
    const { uLines } = material.userData.uniforms;
    uLines.value = THREE.MathUtils.damp(uLines.value, surveying ? 0.75 : 0.3, 4, delta);
    // The view turns under a still cursor, so keep the hovered plot current.
    if (pointer.current) events.update?.();
  });

  const setHovered = (index) => {
    material.userData.uniforms.uHovered.value = index;
    document.body.style.cursor = index < 0 ? "" : "pointer";
  };
  useEffect(() => () => void (document.body.style.cursor = ""), []);

  const plotUnder = (event) => plotAt(event.object.worldToLocal(event.point.clone()).normalize());

  return (
    <mesh
      geometry={planet.geometry}
      material={material}
      matrix={matrix}
      matrixAutoUpdate={false}
      castShadow
      receiveShadow
      // Stops there, so nothing behind the planet reacts.
      onPointerMove={(e) => {
        e.stopPropagation();
        pointer.current = e.pointerType === "mouse";
        setHovered(pointer.current ? plotUnder(e) : -1);
      }}
      onPointerOut={() => {
        pointer.current = false;
        setHovered(-1);
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (e.delta <= CLICK_SLOP_PX) onSelect?.(plotUnder(e));
      }}
    />
  );
}
