// Run with: node scripts/space-pictures.test.mjs
// Runs the picture logic against a pretend database. Touches nothing real.
import assert from "node:assert/strict";
import { createPictures } from "../src/lib/spacePicturesCore.mjs";

const later = () => new Promise((resolve) => setImmediate(resolve));

// Like Firestore: a transaction whose reads changed underneath it is run again, reads
// must come before writes, and update needs an existing document.
function fakeDb() {
  const docs = new Map();
  const versions = new Map();
  let retries = 0;
  const copy = (value) => structuredClone(value);
  const snap = (path) => ({ exists: docs.has(path), data: () => copy(docs.get(path)) });
  const write = (path, value) => {
    if (value === null) docs.delete(path);
    else docs.set(path, copy(value));
    versions.set(path, (versions.get(path) ?? 0) + 1);
  };
  return {
    docs,
    retries: () => retries,
    collection: (name) => ({
      // Like Firestore, leaves out documents without the field.
      orderBy: (field, way) => ({
        limit: (n) => ({
          get: async () => ({
            docs: [...docs]
              .filter(([path, value]) => path.startsWith(`${name}/`) && field in value)
              .sort(([, x], [, y]) => (x[field] - y[field]) * (way === "asc" ? 1 : -1))
              .slice(0, n)
              .map(([path]) => ({ ...snap(path), id: path.slice(name.length + 1) })),
          }),
        }),
      }),
      doc: (id) => {
        const path = `${name}/${id}`;
        return { path, get: async () => (await later(), snap(path)), delete: async () => write(path, null) };
      },
    }),
    async runTransaction(run) {
      for (;;) {
        const seen = new Map();
        const writes = [];
        const result = await run({
          get: async ({ path }) => {
            assert.equal(writes.length, 0, "reads must come before writes");
            await later();
            seen.set(path, versions.get(path) ?? 0);
            return snap(path);
          },
          delete: ({ path }) => writes.push([path, () => null]),
          set: ({ path }, value) => writes.push([path, () => value]),
          update: ({ path }, value) => writes.push([path, () => {
            assert.ok(docs.has(path), `update of missing ${path}`);
            return { ...docs.get(path), ...value };
          }]),
        });
        await later();
        if ([...seen].some(([path, version]) => (versions.get(path) ?? 0) !== version)) {
          retries++;
          continue;
        }
        writes.forEach(([path, value]) => write(path, value()));
        return result;
      }
    },
  };
}

const fails = (promise, code) => assert.rejects(promise, (error) => error.code === code);

const db = fakeDb();
db.docs.set("spacePlanets/p", { plots: { 3: { number: 1, block: 9, kg: 40 }, 4: { number: 2, block: 10 } } });
db.docs.set("spaceClaimants/p-ann", { plot: 3 });
let ms = 1_000_000_000;
let ids = 0;
const pictures = createPictures({
  db, planetId: "p", now: () => ++ms, randomId: () => `id${++ids}`,
  shrink: async (bytes, { width }) => {
    if (bytes === "not a picture") throw new Error("no");
    return `${bytes}@${width}`;
  },
});
const plot3 = () => db.docs.get("spacePlanets/p").plots[3];

// Waiting: the owner sees it, nobody else can
let mine = await pictures.save("ann", "face", "one");
assert.deepEqual(mine, { flag: null, face: { url: "data:image/webp;base64,one@256", status: "waiting" } });
assert.equal(await pictures.read("id1"), null);
assert.equal(await pictures.faceOf("ann"), null);

// Swapping it while it's being looked at: the old approval can't let the new one through
await pictures.save("ann", "face", "two");
await fails(pictures.approve("id1"), "gone");
assert.deepEqual((await pictures.list()).waiting.map((p) => p.id), ["id2"]);
await pictures.approve("id2");
assert.equal(await pictures.faceOf("ann"), "id2");
assert.equal(await pictures.read("id2"), "two@256");
await fails(pictures.approve("id2"), "gone");

// A replacement leaves the approved one up until it's approved itself
await pictures.save("ann", "face", "three");
assert.equal(await pictures.faceOf("ann"), "id2");
await pictures.refuse("id3");
mine = await pictures.mine("ann");
assert.deepEqual(mine.face, { url: "data:image/webp;base64,two@256", status: "refused" });
await pictures.save("ann", "face", "four");
await pictures.approve("id4");
assert.equal(await pictures.read("id2"), null, "the one it replaced is deleted");

// Taking down an approved face
await pictures.refuse("id4");
assert.equal(await pictures.faceOf("ann"), null);
assert.deepEqual((await pictures.mine("ann")).face, { url: null, status: "refused" });

// Flags need a plot, and go on that plot without disturbing the rest of its record
await fails(pictures.save("bob", "flag", "x"), "no-plot");
await pictures.save("ann", "flag", "logo");
assert.equal(plot3().flag, undefined);
await pictures.approve("id5");
assert.deepEqual(plot3(), { number: 1, block: 9, kg: 40, flag: "id5" });
await pictures.remove("ann", "flag");
assert.deepEqual(plot3(), { number: 1, block: 9, kg: 40 });
assert.equal(await pictures.read("id5"), null);

// A flag still waiting when a test planet is reset can't be approved afterwards
await pictures.save("ann", "flag", "late");
const planet = db.docs.get("spacePlanets/p");
db.docs.delete("spacePlanets/p");
await fails(pictures.approve("id6"), "gone");
await pictures.remove("ann", "flag");
db.docs.set("spacePlanets/p", planet);

// Nonsense and too many
await fails(pictures.save("ann", "hat", "x"), "bad-kind");
await fails(pictures.save("ann", "constructor", "x"), "bad-kind");
await fails(pictures.save("ann", "face", "not a picture"), "bad-picture");
for (let i = 0; i < 10; i++) await pictures.save("cat", "face", `c${i}`);
await fails(pictures.save("cat", "face", "eleven"), "too-many");
ms += 86_400_000;
await pictures.save("cat", "face", "tomorrow");
assert.equal((await pictures.list()).waiting.length, 1, "only the latest of hers is waiting");
assert.ok(!JSON.stringify(await pictures.list()).includes("cat"), "account ids stay out of the list");
console.log("space pictures: all checks passed");
