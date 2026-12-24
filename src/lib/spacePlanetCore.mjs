// Claims, draws and surveys for one planet on /space-scene. The database and the
// chain are passed in, so scripts/space-planet.test.mjs can run all of it offline.
//
// Four kinds of document, none readable from a browser (firestore.rules denies
// anything not listed there; the API routes choose what to show):
//   spacePlanets/{planet}           what the public display is built from
//   spaceSecrets/{planet}           the master secret and the deposits left
//   spaceClaims/{planet}-{number}   one claim: who, where, which block, the result
//   spaceClaimants/{planet}-{user}  one per person, which is what limits it to one
//
// Claims are settled strictly in order, since each draw depends on the last. Anyone
// checking on their own claim also settles those ahead of it, so nobody is held up
// by a person who closed the page.

import { DECK, drawReport, sealFor } from "../app/space-scene/geology.mjs";

const PLOTS = DECK.length;
// About 5 seconds: Base mined a block every 0.2s in December 2026.
export const BLOCKS_AHEAD = 25;
// A block mined any sooner than this after the claim doesn't count as unpredictable.
const MIN_GAP_MS = 1000;

export class PlanetError extends Error {
  constructor(code, details = {}) {
    super(code);
    this.code = code;
    this.details = details;
  }
}

// chain: { latest(): number, block(n): { hash, timeMs } }. latest must not be cached.
export function createPlanet({ db, chain, randomHex, planetId, test, now = Date.now }) {
  const planetRef = db.collection("spacePlanets").doc(planetId);
  const secretRef = db.collection("spaceSecrets").doc(planetId);
  const claimRef = (number) => db.collection("spaceClaims").doc(`${planetId}-${number}`);
  const claimantRef = (userId) => db.collection("spaceClaimants").doc(`${planetId}-${userId}`);

  async function open() {
    const master = randomHex();
    await db.runTransaction(async (tx) => {
      if ((await tx.get(planetRef)).exists) throw new PlanetError("already-open");
      tx.set(secretRef, { master, left: DECK });
      tx.set(planetRef, {
        test, seal: sealFor(master), openedAt: now(), claims: 0, settled: 0, plots: {}, finds: [],
      });
    });
  }

  // What anyone may see. finds has no order or plot numbers attached.
  async function view() {
    const snap = await planetRef.get();
    if (!snap.exists) return { open: false };
    const { seal, claims, plots, finds, revealed = null } = snap.data();
    return { open: true, test: snap.data().test, seal, claims, plots, finds: [...finds].sort((a, b) => b - a), revealed };
  }

  async function claim(userId, plot) {
    if (!Number.isInteger(plot) || plot < 0 || plot >= PLOTS) throw new PlanetError("bad-plot");
    const block = (await chain.latest()) + BLOCKS_AHEAD;
    await db.runTransaction(async (tx) => {
      const [planetSnap, mine] = [await tx.get(planetRef), await tx.get(claimantRef(userId))];
      if (!planetSnap.exists) throw new PlanetError("not-open");
      const planet = planetSnap.data();
      if (mine.exists) {
        if (mine.data().plot === plot) return; // The same request sent twice.
        throw new PlanetError("one-each", { plot: mine.data().plot });
      }
      if (planet.plots[plot]) throw new PlanetError("taken");
      const number = planet.claims + 1;
      tx.set(claimRef(number), {
        planetId, number, plot, userId, block, claimedAt: now(), report: null, surveyed: false,
        public: false, collectAt: null,
      });
      tx.set(claimantRef(userId), { number, plot });
      // The plot, claim number and block are public, so the draw can be audited.
      tx.update(planetRef, { claims: number, plots: { ...planet.plots, [plot]: { number, block } } });
    });
    return mineFor(userId);
  }

  // Draws every claim that is due, in order, up to and including this one.
  async function settleThrough(number) {
    for (;;) {
      const planetSnap = await planetRef.get();
      const next = planetSnap.data().settled + 1;
      if (next > number) return;
      const claimed = (await claimRef(next).get()).data();
      const latest = await chain.latest();
      if (latest < claimed.block) return;
      const { hash, timeMs } = await chain.block(claimed.block);
      const tooSoon = timeMs < claimed.claimedAt + MIN_GAP_MS;

      const settled = await db.runTransaction(async (tx) => {
        const [planet, secret, current] = [
          await tx.get(planetRef), await tx.get(secretRef), await tx.get(claimRef(next)),
        ];
        // Someone else got here first: go round again.
        if (planet.data().settled !== next - 1 || current.data().block !== claimed.block) return true;
        if (tooSoon) {
          const block = latest + BLOCKS_AHEAD;
          tx.update(claimRef(next), { block });
          const { plots } = planet.data();
          tx.update(planetRef, { plots: { ...plots, [claimed.plot]: { ...plots[claimed.plot], block } } });
          return false;
        }
        const { master, left } = secret.data();
        const report = drawReport({
          master, claimNumber: next, plot: claimed.plot, blockNumber: claimed.block, blockHash: hash, left,
        });
        tx.update(claimRef(next), { report });
        tx.update(secretRef, { left: left.filter((kg) => kg !== report.kg) });
        tx.update(planetRef, { settled: next });
        return true;
      });
      if (!settled) return;
    }
  }

  // The signed-in person's own claim, or null.
  async function mineFor(userId) {
    const mine = await claimantRef(userId).get();
    if (!mine.exists) return null;
    const ref = claimRef(mine.data().number);
    let data = (await ref.get()).data();
    if (!data.report) {
      await settleThrough(data.number);
      data = (await ref.get()).data();
    }
    return {
      plot: data.plot, block: data.block, report: data.report, surveyed: data.surveyed,
      public: data.public, collectRequested: Boolean(data.collectAt),
    };
  }

  // change(claim, planet) returns the updates to make, or null if already done.
  async function changeMine(userId, change) {
    await db.runTransaction(async (tx) => {
      const mine = await tx.get(claimantRef(userId));
      if (!mine.exists) throw new PlanetError("no-plot");
      const ref = claimRef(mine.data().number);
      const [claimed, planet] = [await tx.get(ref), await tx.get(planetRef)];
      const updates = change(claimed.data(), planet.data());
      if (updates?.claim) tx.update(ref, updates.claim);
      if (updates?.planet) tx.update(planetRef, updates.planet);
    });
    return mineFor(userId);
  }

  // The owner has seen the result, so it now counts as found.
  const survey = (userId) =>
    changeMine(userId, (claimed, planet) => {
      if (!claimed.report) throw new PlanetError("not-drawn");
      if (claimed.surveyed) return null;
      return { claim: { surveyed: true }, planet: { finds: [...planet.finds, claimed.report.kg] } };
    });

  const disclose = (userId) =>
    changeMine(userId, (claimed, planet) => {
      if (!claimed.surveyed) throw new PlanetError("not-surveyed");
      if (claimed.public) return null;
      const plot = { ...planet.plots[claimed.plot], kg: claimed.report.kg };
      return { claim: { public: true }, planet: { plots: { ...planet.plots, [claimed.plot]: plot } } };
    });

  // Only records the request. Paying out is a separate, manual step for now.
  const collect = (userId) =>
    changeMine(userId, (claimed) => {
      if (!claimed.surveyed) throw new PlanetError("not-surveyed");
      return claimed.collectAt ? null : { claim: { collectAt: now() } };
    });

  // Once every plot is drawn, publish the secret so anyone can replay the planet.
  async function reveal() {
    await db.runTransaction(async (tx) => {
      const [planet, secret] = [await tx.get(planetRef), await tx.get(secretRef)];
      if (!planet.exists) throw new PlanetError("not-open");
      if (planet.data().settled < PLOTS) throw new PlanetError("not-finished");
      tx.update(planetRef, { revealed: secret.data().master });
    });
  }

  // Wipes a test planet and returns whose plots they were. Refuses on a real one.
  async function reset() {
    const snap = await planetRef.get();
    if (!snap.exists) throw new PlanetError("not-open");
    if (!test || !snap.data().test) throw new PlanetError("not-a-test");
    const people = [];
    for (let number = 1; number <= snap.data().claims; number++) {
      const claimed = await claimRef(number).get();
      if (!claimed.exists) continue;
      people.push(claimed.data().userId);
      await claimantRef(claimed.data().userId).delete();
      await claimRef(number).delete();
    }
    await secretRef.delete();
    await planetRef.delete();
    return people;
  }

  return { open, view, claim, mineFor, survey, disclose, collect, reveal, reset };
}
