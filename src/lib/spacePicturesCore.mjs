// Pictures people add on /space-scene: one for the flag on their plot, one for the
// face in their astronaut's helmet. Tested offline by scripts/space-pictures.test.mjs.
//
// Flags go up straight away. Faces wait to be approved on /space-scene/admin, since a
// photo could be of somebody who never agreed to it. Anyone who has had a picture
// refused or taken down has everything checked first from then on.
//
//   spacePictures/{id}      one picture. waitingSince or approvedAt says which it is.
//   spacePictureOwners/{…}  per person and kind: their waiting and approved ids
//
// A new id for every upload means an approval can only ever apply to the picture that
// was on screen, never to one swapped in afterwards.

export const KINDS = {
  flag: { width: 384, height: 262, checkFirst: false },
  face: { width: 256, height: 256, checkFirst: true },
};
const PER_DAY = 10; // Uploads for each person and kind.
const HIDE_AFTER = 3; // Different people reporting a picture hides it until it's checked.
const DAY_MS = 86_400_000;
const NOTHING = { waiting: null, approved: null, refused: false, day: 0, count: 0, checkFirst: false };

export class PictureError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

// shrink(bytes, { width, height }) returns a clean WebP as base64, or throws.
export function createPictures({ db, planetId, randomId, shrink, now = Date.now }) {
  const planetRef = db.collection("spacePlanets").doc(planetId);
  const pictureRef = (id) => db.collection("spacePictures").doc(id);
  // A flag belongs to one planet. A face goes wherever the person does.
  const ownerRef = (userId, kind) =>
    db.collection("spacePictureOwners").doc(kind === "flag" ? `${planetId}-flag-${userId}` : `face-${userId}`);
  const check = (kind) => {
    if (!Object.hasOwn(KINDS, kind ?? "")) throw new PictureError("bad-kind");
  };
  const ownerOf = (snap) => (snap.exists ? snap.data() : NOTHING);

  // The planet with this plot's flag set, or taken away when id is null.
  function withFlag(planet, plot, id) {
    const { flag, ...rest } = planet.plots[plot];
    return { plots: { ...planet.plots, [plot]: id ? { ...rest, flag: id } : rest } };
  }

  async function save(userId, kind, bytes) {
    check(kind);
    let plot = null;
    if (kind === "flag") {
      const claimant = await db.collection("spaceClaimants").doc(`${planetId}-${userId}`).get();
      if (!claimant.exists) throw new PictureError("no-plot");
      plot = claimant.data().plot;
    }
    let data;
    try {
      data = await shrink(bytes, KINDS[kind]);
    } catch {
      throw new PictureError("bad-picture");
    }
    const id = randomId();
    const day = Math.floor(now() / DAY_MS);
    await db.runTransaction(async (tx) => {
      const owner = ownerOf(await tx.get(ownerRef(userId, kind)));
      const count = owner.day === day ? owner.count : 0;
      if (count >= PER_DAY) throw new PictureError("too-many");
      const wait = KINDS[kind].checkFirst || Boolean(owner.checkFirst);
      const planet = !wait && kind === "flag" ? await tx.get(planetRef) : null;
      if (planet && !planet.data()?.plots[plot]) throw new PictureError("no-plot");
      if (owner.waiting) tx.delete(pictureRef(owner.waiting));
      if (!wait && owner.approved) tx.delete(pictureRef(owner.approved));
      const picture = { planetId, kind, userId, plot, data };
      tx.set(pictureRef(id), { ...picture, [wait ? "waitingSince" : "approvedAt"]: now() });
      tx.set(ownerRef(userId, kind), {
        ...owner, waiting: wait ? id : null, approved: wait ? owner.approved : id, refused: false, day, count: count + 1,
      });
      if (planet) tx.update(planetRef, withFlag(planet.data(), plot, id));
    });
    return mine(userId);
  }

  // The person's own pictures, waiting ones included.
  async function mine(userId) {
    const entries = await Promise.all(
      Object.keys(KINDS).map(async (kind) => {
        const owner = ownerOf(await ownerRef(userId, kind).get());
        const id = owner.waiting ?? owner.approved;
        const picture = id ? await pictureRef(id).get() : null;
        const url = picture?.exists ? `data:image/webp;base64,${picture.data().data}` : null;
        if (!url && !owner.refused) return [kind, null];
        return [kind, { url, status: owner.waiting ? "waiting" : owner.refused ? "refused" : "approved" }];
      }),
    );
    return Object.fromEntries(entries);
  }

  const faceOf = async (userId) => ownerOf(await ownerRef(userId, "face").get()).approved;

  // For everyone else: approved pictures only, as base64, or null.
  async function read(id) {
    const snap = await pictureRef(id).get();
    return snap.exists && snap.data().approvedAt ? snap.data().data : null;
  }

  async function list() {
    const pictures = db.collection("spacePictures");
    const [waiting, reported, approved] = await Promise.all([
      // Each query only finds pictures that have the field it sorts by.
      pictures.orderBy("waitingSince", "asc").limit(30).get(),
      pictures.orderBy("reportedAt", "desc").limit(30).get(),
      pictures.orderBy("approvedAt", "desc").limit(60).get(),
    ]);
    const show = (doc) => {
      const { kind, plot, data, reporters = [] } = doc.data();
      return { id: doc.id, kind, plot, data, reports: reporters.length };
    };
    return { waiting: waiting.docs.map(show), reported: reported.docs.map(show), approved: approved.docs.map(show) };
  }

  // Lets a waiting picture through. Once somebody has looked at it, reports can't hide it.
  async function approve(id) {
    await db.runTransaction(async (tx) => {
      const snap = await tx.get(pictureRef(id));
      if (!snap.exists || !snap.data().waitingSince) throw new PictureError("gone");
      const { waitingSince, reporters, ...picture } = snap.data();
      const ref = ownerRef(picture.userId, picture.kind);
      const owner = ownerOf(await tx.get(ref));
      const planet = picture.kind === "flag" ? await tx.get(planetRef) : null;
      if (owner.waiting !== id || (planet && !planet.data()?.plots[picture.plot])) throw new PictureError("gone");
      if (owner.approved) tx.delete(pictureRef(owner.approved));
      tx.set(pictureRef(id), { ...picture, approvedAt: now(), checked: true });
      tx.set(ref, { ...owner, waiting: null, approved: id, refused: false });
      if (planet) tx.update(planetRef, withFlag(planet.data(), picture.plot, id));
    });
  }

  // Keeps a reported picture up.
  async function keep(id) {
    await db.runTransaction(async (tx) => {
      const snap = await tx.get(pictureRef(id));
      if (!snap.exists || !snap.data().approvedAt) throw new PictureError("gone");
      const { reportedAt, reporters, ...picture } = snap.data();
      tx.set(pictureRef(id), { ...picture, checked: true });
    });
  }

  // Someone objects to a picture. It goes to the top of the admin page, and enough
  // different people take it down until it's been looked at.
  async function report(id, reporterId) {
    await db.runTransaction(async (tx) => {
      const snap = await tx.get(pictureRef(id));
      if (!snap.exists || !snap.data().approvedAt) throw new PictureError("gone");
      const { approvedAt, reportedAt, ...picture } = snap.data();
      const before = picture.reporters ?? [];
      if (picture.checked || picture.userId === reporterId || before.includes(reporterId)) return;
      const reporters = [...before, reporterId];
      if (reporters.length < HIDE_AFTER) {
        tx.update(pictureRef(id), { reporters, reportedAt: now() });
        return;
      }
      const ref = ownerRef(picture.userId, picture.kind);
      const owner = ownerOf(await tx.get(ref));
      const planet = picture.kind === "flag" ? await tx.get(planetRef) : null;
      // A newer one may already be waiting, and only one can.
      if (owner.waiting) tx.delete(pictureRef(id));
      else tx.set(pictureRef(id), { ...picture, reporters, waitingSince: now() });
      tx.set(ref, { ...owner, approved: null, waiting: owner.waiting ?? id });
      if (planet?.data()?.plots[picture.plot]?.flag === id) {
        tx.update(planetRef, withFlag(planet.data(), picture.plot, null));
      }
    });
  }

  // Takes away some of a person's pictures, on the flag too.
  function takeAway(userId, kind, choose) {
    return db.runTransaction(async (tx) => {
      const ref = ownerRef(userId, kind);
      const owner = ownerOf(await tx.get(ref));
      const { ids, refused, checkFirst = owner.checkFirst ?? false } = choose(owner);
      const planet = kind === "flag" ? await tx.get(planetRef) : null;
      ids.forEach((id) => tx.delete(pictureRef(id)));
      const left = (id) => (ids.includes(id) ? null : id);
      tx.set(ref, { ...owner, waiting: left(owner.waiting), approved: left(owner.approved), refused, checkFirst });
      const plot = Object.entries(planet?.data()?.plots ?? {}).find(([, p]) => p.flag && ids.includes(p.flag))?.[0];
      if (plot) tx.update(planetRef, withFlag(planet.data(), plot, null));
    });
  }

  // Turns down a waiting picture, or takes down an approved one.
  async function refuse(id) {
    const snap = await pictureRef(id).get();
    if (!snap.exists) throw new PictureError("gone");
    const { userId, kind } = snap.data();
    await takeAway(userId, kind, (owner) => {
      if (owner.waiting !== id && owner.approved !== id) throw new PictureError("gone");
      return { ids: [id], refused: true, checkFirst: true };
    });
  }

  async function remove(userId, kind) {
    check(kind);
    await takeAway(userId, kind, ({ waiting, approved }) => ({
      ids: [waiting, approved].filter(Boolean),
      refused: false,
    }));
    return mine(userId);
  }

  return { save, mine, faceOf, read, list, approve, keep, report, refuse, remove };
}
