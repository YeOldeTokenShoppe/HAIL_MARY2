import * as THREE from 'three';

// Twelve seconds to read, ten seconds of rocket flight, one-second dissolves.
export function seminarVisibility(time) {
  const phase = time % 24;
  if (phase < 12) return 1;
  if (phase < 13) return 1 - THREE.MathUtils.smoothstep(phase, 12, 13);
  if (phase < 23) return 0;
  return THREE.MathUtils.smoothstep(phase, 23, 24);
}

export function createSeminarTexture(aspect) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024; canvas.height = Math.round(1024 / aspect);
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  ctx.fillStyle = '#071f2b'; ctx.fillRect(0, 0, w, h);
  // Quiet orbital lines echo the rocket without competing with the title.
  ctx.strokeStyle = '#153744'; ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath(); ctx.arc(w * 1.03, h * .46, h * (.28 + i * .12), 0, Math.PI * 2); ctx.stroke();
  }
  const left = w * .075;
  ctx.fillStyle = '#79d9d0';
  ctx.font = `600 ${Math.round(h * .035)}px sans-serif`;
  ctx.fillText('MISSION CONTROL  /  SEMINAR', left, h * .14);
  ctx.fillStyle = '#f5efdf';
  ctx.font = `700 ${Math.round(Math.min(h * .14, 94))}px sans-serif`;
  ctx.fillText('Cybersecurity', left, h * .38);
  ctx.fillStyle = '#e7bb70';
  ctx.fillText('in 2027', left, h * .55);
  ctx.fillStyle = '#79d9d0'; ctx.fillRect(left, h * .63, w * .085, 4);
  ctx.fillStyle = '#f5efdf';
  ctx.font = `400 ${Math.round(h * .065)}px sans-serif`;
  ctx.fillText('What you need to know', left, h * .76);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = false;
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  return texture;
}
