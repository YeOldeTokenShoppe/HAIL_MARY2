// Draws a character's picture with its mouth, eyes and brow moved.
//   view "picture": the whole picture, with a little head movement. For flat panels.
//   view "mesh":    only the face, laid out to fit the 3D head's face mesh.

const VERTEX = `
attribute vec2 at; attribute vec2 from; varying vec2 vP;
void main(){ vP = from; gl_Position = vec4(at, 0., 1.); }`;

const FRAGMENT = `
precision highp float;
varying vec2 vP;
uniform sampler2D picture;
uniform vec2 size;
uniform float px, moves;                    // picture pixels per screen pixel; head movement on or off
uniform float open, wide, blink, curve, brow, tilt, rot, nod, breath;
uniform vec4 mouth, mouth2;                 // center x, y, half width, corner | lip drop, lip lift, jaw drop, jaw blend
uniform vec4 eyes[2], browY; uniform vec2 lidSlope;
uniform vec4 browX;                         // center, half width, travel, tilt
uniform vec3 smile; uniform float bow, hook, slant, lips, liftBlend;
uniform sampler2D front; uniform float hasFront;   // painted things that stay in front of the mouth, such as tusks
uniform vec4 head; uniform vec2 pivot;
uniform vec4 purse;                         // how far above and below the mouth it draws in: fade start and end
uniform vec4 line;                          // colour and width of a mouth line, if the art has none
uniform vec3 throat, tongue, teeth, tint; uniform float glowing;
vec3 tx(vec2 p){ return texture2D(picture, clamp(p, vec2(.5), size - .5) / size).rgb; }
float infront(vec2 p){ return texture2D(front, clamp(p / size, 0., 1.)).r; }
// The skin behind them, taken from the plain part of the face between them.
vec3 skinAt(vec2 p){
  if (hasFront < .5) return tx(p);
  float k = max(infront(p), max(infront(p + vec2(7., 0.)), infront(p - vec2(7., 0.))));
  k = max(k, max(infront(p + vec2(0., 7.)), infront(p - vec2(0., 7.))));
  return mix(tx(p), tx(vec2(mouth.x + (p.x < mouth.x ? -140. : 140.), p.y)), smoothstep(0., .3, k));
}
void main(){
  vec2 p = vP;
  float hw = moves * (1. - smoothstep(.75, 1.35, length((p - head.xy) / head.zw)));
  float a = rot * hw;
  vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * (p - pivot) * (1. - breath * hw);
  p = q + pivot; p.y -= nod * hw;

  vec2 still = p;
  float dx = p.x - mouth.x, M = mouth.y, half_ = mouth.z, y = p.y;
  // Round sounds draw the corners of the mouth in; wide ones push them out.
  // Never looks further out than the plain skin just past the mouth, so nothing smears.
  float near = y < M ? 1. - smoothstep(purse.x, purse.y, M - y) : 1. - smoothstep(purse.z, purse.w, y - M);
  float spread = wide < 0. ? .38 : .12 * (1. - smoothstep(.9, 1.35, abs(dx / half_)));
  float reach = abs(dx) / (1. + near * wide * spread);
  dx = sign(dx) * min(reach, max(abs(dx), half_ * lips));
  p.x = mouth.x + dx;
  float n0 = dx / half_;
  M += slant * clamp(n0, -1., 1.) - bow * min(n0 * n0, 1.) - hook * min(n0 * n0 * n0 * n0, 1.);   // the closed mouth may be drawn tilted or curved
  y += curve * smile.x * (min(n0 * n0, 1.5) - .35)
     * (1. - smoothstep(smile.y, smile.z, abs(p.y - M))) * (1. - smoothstep(1.15, 1.6, abs(n0)));
  float band = smoothstep(browY.x, browY.y, p.y) * (1. - smoothstep(browY.z, browY.w, p.y));
  float side = min(abs(p.x - browX.x) / browX.y, 1.2);
  y += band * (brow * browX.z + tilt * browX.w * (1. - 2. * side));

  float n = n0;
  float shape = clamp((1. - abs(n)) / mouth.w, 0., 1.);
  float drop = mouth2.x * (1. - .22 * wide), lift = mouth2.y;
  float lat = 1. - smoothstep(1.2, 2.3, abs(n0));
  float down = open * mix(drop * shape, mouth2.z * lat, smoothstep(0., mouth2.w, y - M));
  float up = open * lift * shape * smoothstep(M - liftBlend, M, y);
  float sy = y > M ? max(y - down, M) : min(y + up, M);
  vec3 col = skinAt(vec2(p.x, sy));

  float top = M - open * lift * shape, bottom = M + open * drop * shape, gap = bottom - top;
  float edge = line.w * .5 * sqrt(max(0., 1. - abs(n)));
  col = mix(col, line.rgb, step(.5, line.w) * step(abs(n), 1.) * (1. - smoothstep(edge - px, edge, max(top - y, y - bottom))));
  if (gap > .01) {
    float t = (y - top) / gap;
    vec3 inside = mix(throat, tongue, smoothstep(-px, px, y - (bottom - gap * .34 * (1. - .5 * abs(n)))));
    float row = (1. - smoothstep(-px, px, y - (top + min(gap * .3, 17.)))) * (1. - smoothstep(.7, .7 + px / half_, abs(n))) * smoothstep(.1, .25, open);
    inside = mix(inside, teeth, row);
    float cover = clamp(min(y - top, bottom - y) / px + .5, 0., 1.) * min(1., gap / (2. * px)) * step(abs(n), 1.);
    col = mix(col, inside, cover);
  }

  if (hasFront > .5) col = mix(col, tx(still), infront(still));

  float glow = 0.;   // stays 0 unless the eyes glow
  for (int i = 0; i < 2; i++) {
    vec4 e = eyes[i];
    // Shut the eye from the top, showing what is painted either side of it. A thin line stays.
    float inX = smoothstep(e.x - px, e.x, p.x) * (1. - smoothstep(e.y, e.y + px, p.x));
    float lid = smoothstep(-px, 0., y - e.z) * (1. - smoothstep(-px, px, y - (e.z + blink * (e.w - 13.)))) * step(.01, blink);
    // Slanted to match the brow above, so its edge carries on across the shut eye.
    float slope = i == 0 ? lidSlope.x : lidSlope.y;
    vec3 skin = mix(tx(vec2(e.x - 9., y - slope * (p.x - e.x + 9.))), tx(vec2(e.y + 9., y + slope * (e.y + 9. - p.x))), clamp((p.x - e.x) / max(e.y - e.x, 1.), 0., 1.));
    col = mix(col, skin, inX * lid);
    glow = max(glow, inX * step(e.z, y) * step(y, e.z + e.w) * max(smoothstep(0., .06, col.g - col.r), smoothstep(.68, .8, min(col.r, col.g))) * glowing);
  }
  col = mix(pow(pow(col, vec3(2.2)) * tint, vec3(1. / 2.2)), col, glow);   // glowing eyes keep their light
  gl_FragColor = vec4(col, 1.);
}`;

function addTexture(gl, image) {
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
  for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
}

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

// The tint for the 3D head's material. Glowing eyes need it applied here instead, around them, and
// so does a head whose own material glows (`tintPicture`), because its tint doesn't reach the glow.
const tintsPicture = ({ glowingEyes, tintPicture }) => Boolean(glowingEyes || tintPicture);
export const materialTint = (character) => (tintsPicture(character) ? [1, 1, 1] : character.tint);

export function meshCanvas({ mesh }) {
  const [width, height] = mesh.canvas ?? [768, 960];
  return Object.assign(document.createElement("canvas"), { width, height });
}

export function createFaceRenderer(canvas, character, { view = "picture" } = {}) {
  // Kept after drawing so a 3D scene can copy the canvas whenever it likes.
  const gl = canvas.getContext("webgl", { alpha: false, preserveDrawingBuffer: true });
  if (!gl) throw new Error("WebGL is unavailable");
  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    return shader;
  };
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  gl.useProgram(program);

  const [w, h] = character.size;
  const corners = view === "mesh"
    ? character.mesh.points
    : [[0, 0, 0, 0], [1, 0, w, 0], [0, 1, 0, h], [1, 1, w, h]];
  const order = view === "mesh" ? character.mesh.triangles : [0, 1, 2, 2, 1, 3];
  const data = order.flatMap((i) => {
    const [u, v, x, y] = corners[i];
    return [u * 2 - 1, 1 - v * 2, x, y];
  });
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  ["at", "from"].forEach((name, i) => {
    const place = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(place);
    gl.vertexAttribPointer(place, 2, gl.FLOAT, false, 16, i * 8);
  });

  const at = (name) => gl.getUniformLocation(program, name);
  const { mouth, eyes, brow, smile, head } = character;
  gl.uniform2f(at("size"), w, h);
  gl.uniform1f(at("moves"), view === "mesh" ? 0 : 1);
  gl.uniform4f(at("mouth"), ...mouth.center, mouth.halfWidth, mouth.corner);
  gl.uniform4f(at("mouth2"), mouth.lipDrop, mouth.lipLift, mouth.jawDrop, mouth.jawBlend);
  gl.uniform4fv(at("eyes"), [...eyes[0].slice(0, 4), ...(eyes[1] ?? [-99, -98, 0, 0]).slice(0, 4)]);
  gl.uniform2f(at("lidSlope"), eyes[0][4] ?? 0, eyes[1]?.[4] ?? 0);
  gl.uniform4f(at("browY"), ...brow.y);
  gl.uniform4f(at("browX"), brow.centerX, brow.halfWidth, brow.travel, brow.tilt);
  gl.uniform1f(at("bow"), mouth.bow ?? 0);
  const { lipDrop } = mouth;
  gl.uniform4f(at("purse"), ...(mouth.purse ?? [lipDrop * 1.5, lipDrop * 2.2, lipDrop * 1.5, lipDrop * 2.2]));
  gl.uniform1f(at("hook"), mouth.hook ?? 0);
  gl.uniform1f(at("slant"), mouth.slant ?? 0);
  gl.uniform1f(at("liftBlend"), mouth.liftBlend ?? 65);
  gl.uniform1f(at("lips"), mouth.lips ?? 1.12);
  gl.uniform3f(at("smile"), smile.travel, ...smile.bandY);
  gl.uniform4f(at("head"), ...head.center, ...head.radius);
  gl.uniform2f(at("pivot"), ...head.pivot);
  gl.uniform4f(at("line"), ...rgb(mouth.line?.color ?? "#000000"), mouth.line?.width ?? 0);
  const colors = { throat: "#30141a", tongue: "#803633", teeth: "#e0d4b8", ...mouth.colors };
  for (const name in colors) gl.uniform3f(at(name), ...rgb(colors[name]));
  gl.uniform3f(at("tint"), ...(view === "mesh" && tintsPicture(character) ? character.tint : [1, 1, 1]));
  gl.uniform1f(at("glowing"), character.glowingEyes ? 1 : 0);
  const moving = Object.fromEntries(
    ["wide", "blink", "curve", "brow", "tilt", "rot", "nod", "breath"].map((name) => [name, at(name)]),
  );
  const openAt = at("open");
  const pxAt = at("px");
  gl.clearColor(...rgb(character.skin), 1);

  let loaded = false;
  if (character.front) {
    const mask = Object.assign(document.createElement("canvas"), { width: w, height: h });
    const paint = mask.getContext("2d");
    paint.fillRect(0, 0, w, h);
    paint.fillStyle = "white";
    for (const outline of character.front) {
      paint.beginPath();
      outline.forEach(([x, y]) => paint.lineTo(x, y));
      paint.fill();
    }
    gl.activeTexture(gl.TEXTURE1);
    addTexture(gl, mask);
    gl.uniform1i(at("front"), 1);
    gl.uniform1f(at("hasFront"), 1);
    gl.activeTexture(gl.TEXTURE0);
  }
  const ready = new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      addTexture(gl, image);
      loaded = true;
      resolve();
    };
    image.onerror = () => reject(new Error(`Couldn't load ${character.picture}`));
    image.src = character.picture;
  });

  return {
    ready,
    draw(pose) {
      if (!loaded) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      for (const name in moving) gl.uniform1f(moving[name], pose[name]);
      gl.uniform1f(openAt, pose.openDrawn);
      gl.uniform1f(pxAt, Math.max(1, w / canvas.width));
      gl.drawArrays(gl.TRIANGLES, 0, order.length);
    },
  };
}
