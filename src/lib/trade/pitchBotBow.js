import { pitcherBowMs } from "@/game/terminal-traders/press/pitchers";

// THE BOW. A bot that has one bows as the pitch begins, then says its first line, so its face is never
// hidden while it talks. The opening asks for it (PressSession, PressFlat) and whoever is drawing the
// bot plays it (CyborgTempleScene, PressBotStage). No three here: PressFlat imports this.
//
// It happens once at the start of every pitch, whatever the deal is, so it can't give one away.

const LOOP_ONCE = 2200; // three's THREE.LoopOnce.
/** How long the beam takes to build him on a computer: castDelay + castDuration in pitchBotHolo. */
export const ARRIVAL_MS = 1800;

let due = null; // When the bow that was asked for should start.

/** Asks for a bow in `waitMs`. Returns how long to hold the first line: 0 for a bot with no bow. */
export function askForBow(waitMs = 0) {
  due = null;
  const still = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const ms = still ? 0 : pitcherBowMs();
  if (!ms) return 0;
  due = performance.now() + waitMs;
  return waitMs + ms;
}

/** Called when the bot starts his turn. Plays the bow and then `talking`, or returns null if none is due. */
export function playBowIfDue(actions) {
  if (due == null || !actions?.bow || !actions.talking) return null;
  const wait = due - performance.now();
  due = null;
  if (wait < -500) return null; // The model loaded too late: he is about to speak.
  const { bow, talking } = actions;
  const others = () => new Set(Object.values(actions).filter((action) => action !== bow && action.isRunning()));
  const start = setTimeout(() => {
    others().forEach((action) => action.fadeOut(0.25));
    bow.reset().setLoop(LOOP_ONCE, 1).setEffectiveTimeScale(1).setEffectiveWeight(1).fadeIn(0.25).play();
    bow.clampWhenFinished = true;
  }, Math.max(0, wait));
  const speak = setTimeout(() => {
    bow.fadeOut(0.45);
    talking.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).fadeIn(0.45).play();
  }, Math.max(0, wait) + pitcherBowMs());
  // Cut short: the player skipped ahead.
  return () => {
    clearTimeout(start);
    clearTimeout(speak);
    if (bow.isRunning() || bow.getEffectiveWeight() > 0) bow.fadeOut(0.28);
  };
}
