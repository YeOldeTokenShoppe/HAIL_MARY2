// Pictures people choose for their flag or their astronaut's face.

// The cloth's true shape is about 1.47 : 1, so pictures aren't stretched.
export const ART_WIDTH = 384;
export const ART_HEIGHT = 262;
export const ART_TYPES = ["image/png", "image/jpeg", "image/webp"];

const MAX_FILE_MB = 10;
const CLOTH = "#efe6d2"; // Shows behind see-through logos and around whole pictures.

export async function readPicture(file) {
  if (!ART_TYPES.includes(file.type)) {
    throw new Error("Use a PNG, JPG or WebP picture.");
  }
  if (file.size > MAX_FILE_MB * 1024 * 1024) {
    throw new Error(`That picture is over ${MAX_FILE_MB} MB. Try a smaller one.`);
  }
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("That picture couldn't be opened. Try another one.");
  }
}

// A stand-in for a claimant's picture: a different colour and number for each plot.
export function testPicture(index) {
  const canvas = document.createElement("canvas");
  canvas.width = ART_WIDTH;
  canvas.height = ART_HEIGHT;
  const ctx = canvas.getContext("2d");
  const hue = (index * 137.5) % 360;
  ctx.fillStyle = `hsl(${hue} 65% 42%)`;
  ctx.fillRect(0, 0, ART_WIDTH, ART_HEIGHT);
  ctx.fillStyle = `hsl(${hue + 180} 70% 70%)`;
  ctx.beginPath();
  ctx.arc(ART_WIDTH / 2, ART_HEIGHT / 2, ART_HEIGHT * 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#171720";
  ctx.font = `bold ${ART_HEIGHT * 0.45}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(index + 1, ART_WIDTH / 2, ART_HEIGHT / 2);
  return canvas;
}

const contextFor = (width, height) => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext("2d", { willReadFrequently: true });
};

// The pixels to paint on a flag, from any picture already the right shape.
export function flagPixels(picture) {
  const ctx = contextFor(ART_WIDTH, ART_HEIGHT);
  ctx.drawImage(picture, 0, 0, ART_WIDTH, ART_HEIGHT);
  return ctx.getImageData(0, 0, ART_WIDTH, ART_HEIGHT).data;
}

export async function flagPixelsFrom(url) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return flagPixels(image);
}

// The two shapes a picture can be cut to.
export const FRAMES = {
  flag: { width: ART_WIDTH, height: ART_HEIGHT, backing: CLOTH },
  face: { width: 256, height: 256, backing: null }, // Its own colours, blurred.
};
export const MOST_ZOOM = 5;

const coverScale = (frame, picture) => Math.max(frame.width / picture.width, frame.height / picture.height);

// The smallest zoom: the whole picture at half the size of the frame.
export function leastZoom(kind, picture) {
  const frame = FRAMES[kind];
  const whole = Math.min(frame.width / picture.width, frame.height / picture.height);
  return (whole / coverScale(frame, picture)) * 0.5;
}

// Fills the frame with a heavy blur of the picture: shrunk to a few pixels, then
// stretched, since Safari can't blur a canvas by itself.
function fillWithBlur(ctx, frame, picture) {
  const tiny = contextFor(6, 6);
  tiny.drawImage(picture, 0, 0, 6, 6);
  ctx.drawImage(tiny.canvas, 0.5, 0.5, 5, 5, 0, 0, frame.width, frame.height);
}

// view: { zoom, x, y }. Zoom 1 just fills the frame; x and y shift it, in frame pixels.
// Returns the view with the shift held to what the picture allows.
export function drawFramed(canvas, kind, picture, { zoom, x, y }) {
  const frame = FRAMES[kind];
  const ctx = canvas.getContext("2d");
  const scale = coverScale(frame, picture) * zoom;
  const w = picture.width * scale;
  const h = picture.height * scale;
  const hold = (value, room) => Math.min(room, Math.max(-room, value));
  const held = {
    zoom,
    x: hold(x, Math.abs(w - frame.width) / 2),
    y: hold(y, Math.abs(h - frame.height) / 2),
  };
  ctx.imageSmoothingQuality = "high";
  if (frame.backing) {
    ctx.fillStyle = frame.backing;
    ctx.fillRect(0, 0, frame.width, frame.height);
  } else fillWithBlur(ctx, frame, picture);
  ctx.drawImage(picture, (frame.width - w) / 2 + held.x, (frame.height - h) / 2 + held.y, w, h);
  return held;
}
