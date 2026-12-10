import * as THREE from 'three';

export const DUCK_FADE_IN = 0.1;
export const DUCK_FADE_OUT = 0.25;
export const DUCK_COOLDOWN = 0.8;
const LOOK_AHEAD = 0.4;

const normalizedName = (name) => name.toLowerCase().replace(/[^a-z0-9]/g, '');
const equipmentTrack = (track) => /(?:slider|green_?knob)/i.test(THREE.PropertyBinding.parseTrackName(track.name).nodeName || '');

export function findDJClips(animations) {
  const find = (name) => animations.find((clip) => normalizedName(clip.name) === normalizedName(name));
  return {
    idle: find('DJ_Slider_and_Green_Knob') || find('ListenToMusic'),
    duck: find('ducking'),
    quietIdle: find('idle'), bored: find('bored'), looking: find('looking'),
  };
}

// One controller owns the mixer so the pose, control motion, and transition clocks
// stay together. No React renders or timers are needed for individual projectiles.
export function createDJReaction(model, animations, { musicPlaying = true, random = Math.random } = {}) {
  const clips = findDJClips(animations);
  const idleClip = clips.idle || clips.quietIdle;
  const duckClip = clips.duck;
  if (!idleClip) return null;
  const mixer = new THREE.AnimationMixer(model);
  const makeAction = (clip, once = false) => {
    if (!clip) return null;
    const action = mixer.clipAction(new THREE.AnimationClip(`${clip.name}:body`, clip.duration,
      clip.tracks.filter((track) => !equipmentTrack(track))));
    action.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity);
    action.clampWhenFinished = once;
    action.setEffectiveWeight(0).play();
    action.paused = true;
    return action;
  };
  const idle = makeAction(idleClip);
  const quietIdle = clips.quietIdle && clips.quietIdle !== idleClip ? makeAction(clips.quietIdle) : idle;
  const duck = makeAction(duckClip, true);
  const variations = [makeAction(clips.bored, true), makeAction(clips.looking, true)].filter(Boolean);
  const actions = [...new Set([idle, quietIdle, duck, ...variations].filter(Boolean))];
  // Exporters may merge the controls into the DJ clip or export separate actions.
  // Bind each property once, preferring the selected DJ loop over older actions.
  const bound = new Set();
  const equipment = [idleClip, ...animations.filter((clip) => clip !== idleClip && ![duckClip, clips.quietIdle, clips.bored, clips.looking].includes(clip))]
    .flatMap((clip) => {
      const tracks = clip.tracks.filter((track) => {
        if (!equipmentTrack(track) || bound.has(track.name)) return false;
        bound.add(track.name);
        return true;
      });
      return tracks.length ? [mixer.clipAction(new THREE.AnimationClip(`${clip.name}:controls`, clip.duration, tracks))
        .setLoop(THREE.LoopRepeat, Infinity).play()] : [];
    });
  let state = 'idle';
  let elapsed = 0;
  let readyAt = 0;
  let transition = null;
  let lastVariation = null;
  let nextVariationAt = Infinity;
  let active = musicPlaying ? idle : quietIdle;
  active.setEffectiveWeight(1);
  active.paused = false;
  const pauseEquipment = (paused) => equipment.forEach(action => { action.paused = paused; });
  pauseEquipment(!musicPlaying);
  const scheduleVariation = () => { nextVariationAt = elapsed + 12 + random() * 12; };
  if (!musicPlaying) scheduleVariation();
  const baseAction = () => musicPlaying ? idle : quietIdle;

  // Capture all current blend weights so rapid toggles or a projectile during
  // a transition continue from the visible pose instead of snapping.
  function blendTo(target, duration, nextState, { restart = false, hold = false, afterDuck = false } = {}) {
    const weights = actions.map(action => action.getEffectiveWeight());
    actions.forEach(action => { action.paused = true; });
    if (restart) target.reset().setEffectiveTimeScale(1).play();
    target.enabled = true;
    target.paused = hold;
    pauseEquipment(true);
    active = target;
    state = nextState;
    transition = { target, weights, duration, elapsed: 0, afterDuck };
  }
  function finish(event) {
    if (event.action !== active) return;
    if (active === duck && state === 'ducking') {
      blendTo(baseAction(), DUCK_FADE_OUT, 'returning', { hold: true, afterDuck: true });
    } else if (state === 'variation') {
      blendTo(baseAction(), 0.35, 'switching', { hold: true });
    }
  }
  mixer.addEventListener('finished', finish);
  const threatBounds = new THREE.Box3();
  const expanded = new THREE.Box3();
  const direction = new THREE.Vector3();
  const hit = new THREE.Vector3();
  const ray = new THREE.Ray();

  return {
    mixer, idle, quietIdle, duck, equipment, variations,
    get state() { return state; },
    get activeAction() { return active; },
    setMusicPlaying(playing) {
      if (musicPlaying === Boolean(playing)) return;
      musicPlaying = Boolean(playing);
      nextVariationAt = Infinity;
      // Ducking has priority; its finish callback reads the latest music state.
      if (state === 'ducking') return;
      const afterDuck = state === 'returning';
      blendTo(baseAction(), 0.35, afterDuck ? 'returning' : 'switching', { hold: true, afterDuck });
    },
    setThreatBounds(box) {
      if (state !== 'ducking' && state !== 'returning') threatBounds.copy(box);
    },
    observeProjectile(position, velocity, radius = 0.085) {
      if (!duck || state === 'ducking' || state === 'returning' || elapsed < readyAt || threatBounds.isEmpty()) return false;
      direction.copy(velocity);
      const speed = direction.length();
      if (speed < 0.5) return false;
      ray.origin.copy(position);
      ray.direction.copy(direction).divideScalar(speed);
      expanded.copy(threatBounds).expandByScalar(radius + 0.12);
      const intersection = ray.intersectBox(expanded, hit);
      if (!expanded.containsPoint(ray.origin) && (!intersection || ray.origin.distanceTo(hit) > speed * LOOK_AHEAD)) return false;
      nextVariationAt = Infinity;
      blendTo(duck, DUCK_FADE_IN, 'ducking', { restart: true });
      return true;
    },
    update(delta) {
      const step = Math.max(0, delta);
      elapsed += step;
      const current = transition;
      if (current) {
        current.elapsed += step;
        const t = Math.min(1, current.elapsed / current.duration);
        actions.forEach((action, i) => action.setEffectiveWeight(
          THREE.MathUtils.lerp(current.weights[i], action === current.target ? 1 : 0, t)));
      }
      mixer.update(step);
      // A finished event can create a new transition during mixer.update.
      if (current && transition === current && current.elapsed >= current.duration) {
        transition = null;
        actions.forEach(action => { action.paused = action !== active; });
        if (state === 'returning' || state === 'switching') {
          state = 'idle';
          if (current.afterDuck) readyAt = elapsed + DUCK_COOLDOWN;
          if (!musicPlaying) scheduleVariation();
        }
        pauseEquipment(!(musicPlaying && state === 'idle' && active === idle));
      }
      if (!musicPlaying && state === 'idle' && !transition && elapsed >= nextVariationAt && variations.length) {
        const choices = variations.filter(action => action !== lastVariation);
        const candidates = choices.length ? choices : variations;
        const variation = candidates[Math.min(candidates.length - 1, Math.floor(random() * candidates.length))];
        lastVariation = variation;
        nextVariationAt = Infinity;
        blendTo(variation, 0.35, 'variation', { restart: true });
      }
    },
    dispose() {
      mixer.removeEventListener('finished', finish);
      mixer.stopAllAction();
      mixer.uncacheRoot(model);
    },
  };
}
