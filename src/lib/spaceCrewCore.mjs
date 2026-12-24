// Who is out on a spacewalk on /space-scene. Each person sends a small "still here"
// note while suited up. Positions aren't sent: every browser works out the same
// drifting path from the plot and the time, so there is very little to save.
// Tested offline by scripts/space-crew.test.mjs.

export const SUITS = ["#f4f4f4", "#ff8f5c", "#f2c14e", "#6fc7b8", "#8fa8ff", "#e58bc0", "#3b3f52"];
export const TRIMS = ["#3453ff", "#d6322c", "#e8a800", "#1f9d6b", "#8027db", "#1b1b22", "#ffffff"];
export const EMOTES = ["wave", "dance", "walk", "flip", "twirl", "boost"];

export const AWAY_AFTER_MS = 45_000;
export const MOST_SHOWN = 16;
const FASTEST_MS = 400; // Between one person's updates.

const PLOTS = 50;
const within = (value, count) => Number.isInteger(value) && value >= 0 && value < count;

export function createCrew({ db, planetId, publicId, now = Date.now }) {
  const crew = db.collection("spaceCrew");
  const refFor = (userId) => crew.doc(`${planetId}-${userId}`);

  // Newest first. id is a stand-in, so nobody learns another person's account id.
  async function list() {
    const snap = await crew
      .where("seen", ">", now() - AWAY_AFTER_MS)
      .orderBy("seen", "desc")
      .limit(MOST_SHOWN)
      .get();
    return snap.docs
      .map((doc) => doc.data())
      .filter((person) => person.planetId === planetId)
      .map(({ id, plot, suit, trim, emote, face = null }) => ({ id, plot, suit, trim, emote, face }));
  }

  // Returns false if the update makes no sense or comes too fast. face is the id of
  // their approved picture, looked up by the server and never taken from the browser.
  // to: the public id of somebody being waved at, if anybody.
  async function update(userId, { plot, suit, trim, emote = null, to = null }, face = null) {
    if (!within(plot, PLOTS) || !within(suit, SUITS.length) || !within(trim, TRIMS.length)) return false;
    if (emote !== null && !EMOTES.includes(emote)) return false;
    if (to !== null && (emote !== "wave" || typeof to !== "string" || to.length > 32)) return false;
    const at = now();
    return db.runTransaction(async (tx) => {
      const before = await tx.get(refFor(userId));
      const last = before.exists ? before.data() : null;
      if (last && at - last.seen < FASTEST_MS) return false;
      tx.set(refFor(userId), {
        planetId, id: publicId(userId), plot, suit, trim, face, seen: at,
        // Kept until the next one, so a browser that checks late still plays it.
        emote: emote ? { name: emote, at, to } : (last?.emote ?? null),
      });
      return true;
    });
  }

  const leave = (userId) => refFor(userId).delete();
  return { list, update, leave };
}
