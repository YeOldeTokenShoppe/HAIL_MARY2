import { createWindowRipple } from './djWindowRipple.mjs';

const smooth = x => x * x * (3 - 2 * x);
export function createWindowMotion(random = Math.random) {
  const ripple = createWindowRipple(random);
  let target = false, opacity = 0, startOpacity = 0, age = 4;
  let previousRipple = -1, colorAge = 4, from = 0, to = 0;
  const state = { opacity: 0, rippleProgress: -1, schemeFrom: 0, schemeTo: 0, schemeMix: 1 };
  return {
    state,
    setVisible(visible) {
      if (target === Boolean(visible)) return;
      target = Boolean(visible); startOpacity = opacity; age = 0;
    },
    update(delta) {
      const dt = Number.isFinite(delta) ? Math.max(0, Math.min(delta, 0.25)) : 0;
      const scheduled = target ? ripple.update(dt) : -1;
      if (scheduled >= 0 && previousRipple < 0) {
        from = to; to = (to + 1) % 4; colorAge = 0;
      }
      previousRipple = scheduled;
      colorAge = Math.min(4, colorAge + dt);
      age += dt;
      if (target) {
        opacity = startOpacity + (1 - startOpacity) * smooth(Math.min(age / 0.9, 1));
        state.rippleProgress = age < 4 ? age / 4 : scheduled;
      } else {
        // Let the departure ripple become visible before starting the fade.
        opacity = startOpacity * (1 - smooth(Math.min(Math.max((age - 0.6) / 1.4, 0), 1)));
        state.rippleProgress = age < 2 && startOpacity > 0 ? age / 2 : -1;
      }
      state.opacity = opacity;
      state.schemeFrom = from; state.schemeTo = to;
      state.schemeMix = smooth(colorAge / 4);
      return state;
    },
  };
}
