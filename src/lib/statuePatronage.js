// lib/statuePatronage.js
//
// Patron saints: a supporter pays $100/year (Stripe subscription) to put
// their name on one statue. SERVER ONLY (admin SDK).
//
// Two collections, both closed to clients by the default-deny rules
// (nothing here needs a firestore.rules change):
//
//   statue_slots/{slotId}      one doc per statue that has ever been
//                              touched. No doc = open. The public view
//                              goes out through GET /api/statues, which
//                              only ever exposes status + the APPROVED
//                              name and dedication.
//   statue_patronages/{cs_id}  one doc per paid checkout: who paid, what
//                              they asked the statue to say, review
//                              status, Stripe ids. Never public.
//
// Life of a slot:
//   open -> held (30 min, while the buyer is in Stripe Checkout)
//        -> pending (paid; the submitted name waits for review)
//        -> claimed (approved; name is public)
//   rejected / subscription ended -> open again
//
// Nothing a buyer types is shown until it is approved in
// /api/statue-admin. Renderers must still HTML-escape name and
// dedication.

import { getAdminDb } from '@/lib/firebaseAdmin';
import { FieldValue } from 'firebase-admin/firestore';
import { sanitizeLine, SESSION_ID_RE } from '@/lib/fountainCardCoin';
import {
  STATUE_SLOTS,
  STATUE_SLOT_IDS,
  PATRON_NAME_MAX,
  PATRON_DEDICATION_MAX,
  validDesign,
} from '@/lib/statues';

export const STATUE_KIND = 'statue_patronage';
// Stripe's shortest Checkout expiry is 30 minutes; the hold outlives it
// by a minute so a session can never be paid after its hold has lapsed.
export const CHECKOUT_TTL_SEC = 30 * 60;
const HOLD_MS = (CHECKOUT_TTL_SEC + 60) * 1000;

const SLOTS = 'statue_slots';
const PATRONAGES = 'statue_patronages';

export const cleanName = (raw) => sanitizeLine(raw, PATRON_NAME_MAX);
export const cleanDedication = (raw) => sanitizeLine(raw, PATRON_DEDICATION_MAX);

function db() {
  const adb = getAdminDb();
  if (!adb) {
    const err = new Error('firestore-unavailable');
    err.code = 'firestore-unavailable';
    throw err;
  }
  return adb;
}

// What a slot doc means right now (an expired hold is just open).
function effectiveStatus(doc, now = Date.now()) {
  if (!doc) return 'open';
  if (doc.status === 'claimed' || doc.status === 'pending') return doc.status;
  if (doc.status === 'held' && doc.holdUntil > now) return 'held';
  return 'open';
}

// Public view of every statue. `reserved` covers both "someone is in
// checkout" and "paid, awaiting review": no name is exposed for either.
export async function listStatues() {
  const snap = await db().collection(SLOTS).get();
  const docs = new Map(snap.docs.map((d) => [d.id, d.data()]));
  return STATUE_SLOTS.map((slot) => {
    const doc = docs.get(slot.id);
    const status = effectiveStatus(doc);
    return {
      id: slot.id,
      location: slot.location,
      label: slot.label,
      status: status === 'claimed' ? 'claimed' : status === 'open' ? 'open' : 'reserved',
      patronName: status === 'claimed' ? doc.patronName || null : null,
      dedication: status === 'claimed' ? doc.dedication || null : null,
      // Catalog statue standing in the niche (null = the original).
      design: status === 'claimed' ? validDesign(doc.design) : null,
    };
  });
}

// Reserve a statue for one buyer while they check out. A buyer holds at
// most one statue at a time (starting a new checkout drops the old hold),
// so nobody can park all seventeen. Returns { ok, holdToken } or
// { ok:false, reason:'taken' }.
export async function holdStatue(slotId, userId) {
  if (!STATUE_SLOT_IDS.has(slotId)) return { ok: false, reason: 'unknown-statue' };
  const adb = db();
  const now = Date.now();

  const mine = await adb.collection(SLOTS).where('holdBy', '==', userId).get();
  await Promise.all(
    mine.docs
      .filter((d) => d.id !== slotId && d.data().status === 'held')
      .map((d) => d.ref.delete().catch(() => {})),
  );

  const holdToken = `${userId}:${now}:${Math.random().toString(36).slice(2, 10)}`;
  const ref = adb.collection(SLOTS).doc(slotId);
  const got = await adb.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const doc = snap.exists ? snap.data() : null;
    const status = effectiveStatus(doc, now);
    if (status === 'claimed' || status === 'pending') return false;
    if (status === 'held' && doc.holdBy !== userId) return false;
    tx.set(ref, { status: 'held', holdBy: userId, holdToken, holdUntil: now + HOLD_MS });
    return true;
  });
  return got ? { ok: true, holdToken } : { ok: false, reason: 'taken' };
}

// Drop a hold, but only the one this caller created.
export async function releaseHold(slotId, holdToken) {
  if (!STATUE_SLOT_IDS.has(slotId) || !holdToken) return;
  const adb = db();
  const ref = adb.collection(SLOTS).doc(slotId);
  await adb.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (snap.exists && snap.data().status === 'held' && snap.data().holdToken === holdToken) {
      tx.delete(ref);
    }
  });
}

// Checkout expired unpaid: drop the hold that session was created with.
export async function releaseHoldForSession(session) {
  const meta = session?.metadata || {};
  if (meta.kind !== STATUE_KIND) return;
  await releaseHold(meta.slotId, meta.holdToken);
}

// A paid Checkout Session becomes a pending patronage. Called by both the
// return-from-checkout confirm route and the webhook; the second call is
// a no-op. Returns { ok:true, slotId, alreadyLogged } or { ok:false, reason }.
export async function claimFromSession(session) {
  if (!session || !SESSION_ID_RE.test(session.id || '')) return { ok: false, reason: 'bad-session' };
  const meta = session.metadata || {};
  if (meta.kind !== STATUE_KIND || session.mode !== 'subscription') return { ok: false, reason: 'not-a-patronage' };
  if (session.payment_status !== 'paid') return { ok: false, reason: 'not-paid' };
  const slotId = meta.slotId;
  if (!STATUE_SLOT_IDS.has(slotId)) return { ok: false, reason: 'unknown-statue' };

  const adb = db();
  const slotRef = adb.collection(SLOTS).doc(slotId);
  const patronageRef = adb.collection(PATRONAGES).doc(session.id);
  const subscriptionId = typeof session.subscription === 'string' ? session.subscription : session.subscription?.id || null;

  const record = {
    slotId,
    userId: meta.userId || session.client_reference_id || null,
    email: session.customer_details?.email || null,
    submittedName: cleanName(meta.patronName),
    submittedDedication: cleanDedication(meta.dedication),
    design: validDesign(meta.design),
    stripeSessionId: session.id,
    stripeSubscriptionId: subscriptionId,
    stripeCustomerId: typeof session.customer === 'string' ? session.customer : session.customer?.id || null,
    amountUsd: (session.amount_total || 0) / 100,
    livemode: !!session.livemode,
    createdAt: FieldValue.serverTimestamp(),
  };

  return adb.runTransaction(async (tx) => {
    const [slotSnap, patronageSnap] = await Promise.all([tx.get(slotRef), tx.get(patronageRef)]);
    if (patronageSnap.exists) {
      return { ok: patronageSnap.data().status !== 'conflict', slotId, alreadyLogged: true, reason: 'statue-taken' };
    }
    const slot = slotSnap.exists ? slotSnap.data() : null;
    const status = effectiveStatus(slot);
    if (status === 'claimed' || status === 'pending') {
      // Paid for a statue someone else already has. Should be impossible
      // (the hold outlives the checkout), so keep the record for a refund.
      tx.set(patronageRef, { ...record, status: 'conflict' });
      return { ok: false, slotId, reason: 'statue-taken' };
    }
    tx.set(patronageRef, { ...record, status: 'pending_review' });
    tx.set(slotRef, {
      status: 'pending',
      patronageId: session.id,
      subscriptionId,
      pendingSince: Date.now(),
    });
    return { ok: true, slotId, alreadyLogged: false };
  });
}

// ---- Review (admin) -----------------------------------------------------

export async function listPatronages() {
  const snap = await db().collection(PATRONAGES).get();
  return snap.docs
    .map((d) => {
      const p = d.data();
      return {
        id: d.id,
        slotId: p.slotId,
        status: p.status,
        submittedName: p.submittedName || null,
        submittedDedication: p.submittedDedication || null,
        approvedName: p.approvedName || null,
        approvedDedication: p.approvedDedication || null,
        design: validDesign(p.design),
        pendingEdit: p.pendingEdit
          ? { patronName: p.pendingEdit.patronName || null, dedication: p.pendingEdit.dedication || null }
          : null,
        email: p.email || null,
        amountUsd: p.amountUsd || 0,
        livemode: !!p.livemode,
        stripeSubscriptionId: p.stripeSubscriptionId || null,
        createdAtMs: p.createdAt?.toMillis?.() || null,
      };
    })
    .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
}

// Approve: the (optionally edited) name goes public on the statue.
export async function approvePatronage(id, edits = {}) {
  const adb = db();
  const patronageRef = adb.collection(PATRONAGES).doc(id);
  return adb.runTransaction(async (tx) => {
    const pSnap = await tx.get(patronageRef);
    if (!pSnap.exists) return { ok: false, reason: 'not-found' };
    const p = pSnap.data();
    const slotRef = adb.collection(SLOTS).doc(p.slotId);
    const sSnap = await tx.get(slotRef);
    if (!sSnap.exists || sSnap.data().patronageId !== id) return { ok: false, reason: 'statue-not-held-by-this-patron' };
    const patronName = cleanName(edits.patronName ?? p.submittedName);
    const dedication = cleanDedication(edits.dedication ?? p.submittedDedication);
    if (!patronName) return { ok: false, reason: 'name-required' };
    tx.update(patronageRef, {
      status: 'approved',
      approvedName: patronName,
      approvedDedication: dedication,
      pendingEdit: FieldValue.delete(), // approving settles any requested change
      reviewedAt: FieldValue.serverTimestamp(),
    });
    tx.set(slotRef, {
      status: 'claimed',
      patronageId: id,
      subscriptionId: p.stripeSubscriptionId || null,
      patronName,
      dedication,
      design: validDesign(p.design),
      claimedAt: sSnap.data().claimedAt || Date.now(),
    });
    return { ok: true, slotId: p.slotId };
  });
}

// End a patronage and free its statue. `status` records why:
// 'rejected' (review) or 'ended' (subscription cancelled / lapsed).
// Does NOT touch Stripe: refunds and cancellations are done there.
export async function endPatronage(id, status = 'rejected') {
  const adb = db();
  const patronageRef = adb.collection(PATRONAGES).doc(id);
  return adb.runTransaction(async (tx) => {
    const pSnap = await tx.get(patronageRef);
    if (!pSnap.exists) return { ok: false, reason: 'not-found' };
    const p = pSnap.data();
    const slotRef = adb.collection(SLOTS).doc(p.slotId);
    const sSnap = await tx.get(slotRef);
    if (sSnap.exists && sSnap.data().patronageId === id) tx.delete(slotRef);
    tx.update(patronageRef, { status, endedAt: FieldValue.serverTimestamp() });
    return { ok: true, slotId: p.slotId };
  });
}

// ---- The patron's own statue (self-service) -----------------------------
//
// A patron can ask to change what their statue says. For a patronage
// still awaiting its first review the submitted text is simply replaced.
// For an approved one the request is parked in `pendingEdit`: the public
// name stays as approved until the change is approved too (the admin
// approve action publishes it and clears pendingEdit). A new request
// replaces an older unreviewed one, so there is at most one per statue.

const LIVE = ['pending_review', 'approved'];

async function patronagesOf(userId) {
  if (!userId) return [];
  const snap = await db().collection(PATRONAGES).where('userId', '==', userId).get();
  return snap.docs.filter((d) => LIVE.includes(d.data().status));
}

// The signed-in user's statues, for the scene and the manage modal.
export async function listMine(userId) {
  return (await patronagesOf(userId)).map((d) => {
    const p = d.data();
    const approved = p.status === 'approved';
    return {
      slotId: p.slotId,
      status: approved ? 'claimed' : 'awaiting-review',
      patronName: (approved ? p.approvedName : p.submittedName) || null,
      dedication: (approved ? p.approvedDedication : p.submittedDedication) || null,
      design: validDesign(p.design),
      pendingEdit: p.pendingEdit
        ? { patronName: p.pendingEdit.patronName || null, dedication: p.pendingEdit.dedication || null }
        : null,
    };
  });
}

async function myPatronage(userId, slotId) {
  return (await patronagesOf(userId)).find((d) => d.data().slotId === slotId) || null;
}

// The statue itself (a catalog pick) is different: every catalog statue is
// already vetted, so that choice applies at once, no review.
//
// Returns { ok, review: 'first' | 'change' | 'none', designChanged } or
// { ok:false, reason }.
export async function submitEdit(userId, slotId, raw) {
  const doc = await myPatronage(userId, slotId);
  if (!doc) return { ok: false, reason: 'not-your-statue' };
  const patronName = cleanName(raw?.patronName);
  const dedication = cleanDedication(raw?.dedication);
  if (!patronName) return { ok: false, reason: 'name-required' };
  const designChanged = raw?.design !== undefined && (await setDesign(doc, raw.design));
  const result = await submitText(doc, patronName, dedication);
  return { ...result, designChanged };
}

// Store the catalog pick; if the patronage is live on its statue, the
// statue changes too. Returns whether anything changed.
async function setDesign(doc, rawDesign) {
  const design = validDesign(rawDesign);
  const p = doc.data();
  if (validDesign(p.design) === design) return false;
  const adb = db();
  const slotRef = adb.collection(SLOTS).doc(p.slotId);
  await adb.runTransaction(async (tx) => {
    const sSnap = await tx.get(slotRef);
    tx.update(doc.ref, { design });
    if (sSnap.exists && sSnap.data().patronageId === doc.id && sSnap.data().status === 'claimed') {
      tx.update(slotRef, { design });
    }
  });
  return true;
}

async function submitText(doc, patronName, dedication) {
  const p = doc.data();
  if (p.status === 'pending_review') {
    await doc.ref.update({ submittedName: patronName, submittedDedication: dedication });
    return { ok: true, review: 'first' };
  }
  if (patronName === p.approvedName && (dedication || null) === (p.approvedDedication || null)) {
    await doc.ref.update({ pendingEdit: FieldValue.delete() }); // back to what is already live
    return { ok: true, review: 'none' };
  }
  await doc.ref.update({ pendingEdit: { patronName, dedication, submittedAtMs: Date.now() } });
  return { ok: true, review: 'change' };
}

// Admin: turn a requested change down; the approved text stays.
export async function declineEdit(id) {
  const ref = db().collection(PATRONAGES).doc(id);
  const snap = await ref.get();
  if (!snap.exists) return { ok: false, reason: 'not-found' };
  await ref.update({ pendingEdit: FieldValue.delete() });
  return { ok: true };
}

// The Stripe customer behind the user's statue (for the billing portal).
export async function stripeCustomerFor(userId, slotId) {
  const doc = await myPatronage(userId, slotId);
  return doc ? doc.data().stripeCustomerId || null : null;
}

// ---- Subscription lifecycle (webhook) -------------------------------------

async function patronageBySubscription(subscriptionId) {
  if (!subscriptionId) return null;
  const snap = await db().collection(PATRONAGES).where('stripeSubscriptionId', '==', subscriptionId).limit(1).get();
  return snap.empty ? null : snap.docs[0];
}

// Subscription cancelled or lapsed: the statue goes back on offer.
export async function endBySubscription(subscriptionId) {
  const doc = await patronageBySubscription(subscriptionId);
  if (!doc) return { ok: false, reason: 'not-found' };
  if (['rejected', 'ended', 'conflict'].includes(doc.data().status)) return { ok: true, alreadyEnded: true };
  return endPatronage(doc.id, 'ended');
}

// A yearly invoice was paid: remember how far the patronage is paid up.
export async function markPaidThrough(subscriptionId, periodEndSec) {
  const doc = await patronageBySubscription(subscriptionId);
  if (!doc || !(periodEndSec > 0)) return { ok: false };
  await doc.ref.update({ paidThroughMs: periodEndSec * 1000 });
  return { ok: true };
}
