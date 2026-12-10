// Stable identity uses the storage path, never the expiring download URL.
export function songProfile(track) {
  let hash = 2166136261;
  for (const ch of String(track?.path || track?.name || 'mission-dj')) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619) >>> 0;
  return { hue: (hash % 360) / 360, mode: (hash >>> 8) % 3 };
}
export function frequencyBands(data, sampleRate, fftSize, out = {}) {
  const band = (low, high) => {
    const start = Math.max(1, Math.ceil(low * fftSize / sampleRate));
    const end = Math.min(data.length, Math.ceil(high * fftSize / sampleRate));
    let sum = 0;
    for (let i = start; i < end; i++) sum += data[i];
    return end > start ? sum / ((end - start) * 255) : 0;
  };
  out.bass = band(40, 250); out.mid = band(250, 2500); out.treble = band(2500, 12000);
  return out;
}
// Capture a copy, leaving HTML audio playback untouched (including on iOS).
// Browsers without captureStream use the track's tempo below.
export function createMusicMeter(audio, host = globalThis) {
  let context, stream, source, analyser, data;
  let disposed = false;
  const levels = { bass: 0, mid: 0, treble: 0, beat: 0 };
  const target = { bass: 0, mid: 0, treble: 0 };
  const reconnect = () => {
    source?.disconnect(); source = null;
    if (!context || !stream?.getAudioTracks().some(t => t.readyState === 'live')) return;
    try { source = context.createMediaStreamSource(stream); source.connect(analyser); } catch { /* tempo fallback */ }
  };
  const start = () => {
    if (disposed) return;
    const capture = audio?.captureStream || audio?.mozCaptureStream;
    const Context = host.AudioContext || host.webkitAudioContext;
    if (!capture || !Context) return;
    try {
      if (!context) {
        stream = capture.call(audio);
        context = new Context(); analyser = context.createAnalyser();
        analyser.fftSize = 2048; analyser.smoothingTimeConstant = .65;
        data = new Uint8Array(analyser.frequencyBinCount);
        stream.addEventListener('addtrack', reconnect); stream.addEventListener('removetrack', reconnect);
        reconnect();
      }
      if (context.state === 'suspended') context.resume().catch(() => {});
    } catch { /* Keep normal music playback and use tempo fallback. */ }
  };
  audio?.addEventListener('playing', start);
  host.addEventListener?.('pointerdown', start);
  host.addEventListener?.('keydown', start);
  if (audio && !audio.paused) start();
  return {
    sample(delta, bpm = 100, playing = true) {
      const seconds = Number.isFinite(audio?.currentTime) ? audio.currentTime : 0;
      const tempo = Number.isFinite(Number(bpm)) && Number(bpm) > 0 ? Number(bpm) : 100;
      const phase = (seconds * tempo / 60) % 1;
      levels.beat = playing ? Math.exp(-phase * 7) : 0;
      if (!playing) target.bass = target.mid = target.treble = 0;
      else if (source && context?.state === 'running') {
        analyser.getByteFrequencyData(data);
        frequencyBands(data, context.sampleRate, analyser.fftSize, target);
      } else {
        target.bass = .16 + levels.beat * .4;
        target.mid = .2 + .18 * (.5 + .5 * Math.sin(seconds * tempo / 120));
        target.treble = .12 + levels.beat * .16;
      }
      for (const key of ['bass', 'mid', 'treble']) {
        const rate = target[key] > levels[key] ? 14 : 4;
        levels[key] += (target[key] - levels[key]) * (1 - Math.exp(-Math.min(Math.max(delta, 0), .1) * rate));
      }
      return levels;
    },
    dispose() {
      disposed = true;
      audio?.removeEventListener('playing', start);
      host.removeEventListener?.('pointerdown', start); host.removeEventListener?.('keydown', start);
      stream?.removeEventListener('addtrack', reconnect); stream?.removeEventListener('removetrack', reconnect);
      source?.disconnect(); analyser?.disconnect();
      stream?.getTracks().forEach(track => track.stop());
      context?.close().catch(() => {});
    },
  };
}
