// Lets a face's bright or blue parts shine on a 3D head: the eyes of someone whose eyes are lit.
export function lightEyes(material) {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
      vec3 lit = diffuseColor.rgb;
      totalEmissiveRadiance += .7 * lit * max(smoothstep(.03, .12, lit.b - lit.r), smoothstep(.6, .8, min(lit.r, lit.g)));`);
  };
  material.customProgramCacheKey = () => "lit-eyes";
}
