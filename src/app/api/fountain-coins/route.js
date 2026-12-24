// app/api/fountain-coins/route.js
//
// Permanent coins: where each supporter's golden coin came to rest.
//
// A coin's place is stored on its own donation record
// (fountain_donations/{key}.coin). That collection is closed to client
// writes and its records only exist for payments the server verified
// (/api/fountain-donation on-chain, lib/fountainCardCoin.js for cards),
// so a coin can't be faked, moved or removed from a browser.
//
// GET  -> { coins: [{ x, y, z, rx, ry, rz, scale, gift }] }, newest first.
//         gift: { donorName, wish, amount, currency, givenAt }, what a tap on the
//         coin shows. Name and wish are the giver's own words: escape on render.
//         No wallet addresses, payment ids or coin keys.
// POST { key, position, rotation, scale } -> sets the place, once. The
//         first place sticks; a repeat is answered with success.

import { NextResponse } from 'next/server';
import { FieldValue } from 'firebase-admin/firestore';
import { getAdminDb } from '@/lib/firebaseAdmin';

export const dynamic = 'force-dynamic';

const MAX_COINS = 400;
// An on-chain tx hash, or a card coin's key (cardCoinDocId in lib/fountainCardCoin.js).
const KEY_RE = /^(0x[0-9a-f]{64}|stripe_cs_(test|live)_[a-z0-9]{10,200})$/;

const num = (v, min, max) => (typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : null);

// Inside the fountain's basins (scene units, centred on the fountain), or null.
function readPlace(body) {
  const place = {
    x: num(body?.position?.x, -1.7, 1.7),
    y: num(body?.position?.y, -1, 0.7),
    z: num(body?.position?.z, -1.7, 1.7),
    rx: num(body?.rotation?.x, -7, 7),
    ry: num(body?.rotation?.y, -7, 7),
    rz: num(body?.rotation?.z, -7, 7),
    scale: num(body?.scale, 0.3, 1.5),
  };
  return Object.values(place).includes(null) ? null : place;
}

export async function GET() {
  try {
    const snap = await getAdminDb().collection('fountain_donations')
      .orderBy('coin.placedAt', 'desc').limit(MAX_COINS).select('coin', 'donorName', 'wish', 'amount', 'currency', 'timestamp').get();
    const coins = snap.docs.map((d) => {
      const { x, y, z, rx, ry, rz, scale } = d.get('coin');
      const gift = {
        donorName: d.get('donorName') || null,
        wish: d.get('wish') || null,
        amount: d.get('amount') ?? null,
        currency: d.get('currency') || null,
        givenAt: d.get('timestamp')?.toMillis?.() ?? null,
      };
      return { x, y, z, rx, ry, rz, scale, gift };
    });
    return NextResponse.json({ coins }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('[fountain-coins] list failed:', error);
    return NextResponse.json({ error: 'unavailable' }, { status: 503 });
  }
}

export async function POST(request) {
  const body = await request.json().catch(() => null);
  const key = typeof body?.key === 'string' ? body.key.toLowerCase() : '';
  const place = readPlace(body);
  if (!KEY_RE.test(key) || !place) return NextResponse.json({ error: 'invalid-coin' }, { status: 400 });

  try {
    const db = getAdminDb();
    const ref = db.collection('fountain_donations').doc(key);
    const found = await db.runTransaction(async (tx) => {
      const doc = await tx.get(ref);
      if (!doc.exists) return false;
      if (!doc.get('coin')) tx.update(ref, { coin: { ...place, placedAt: FieldValue.serverTimestamp() } });
      return true;
    });
    // An on-chain gift is recorded only once its transaction confirms, so the coin can land first.
    if (!found) return NextResponse.json({ error: 'donation-not-found', retryable: true }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[fountain-coins] save failed:', error);
    return NextResponse.json({ error: 'unavailable', retryable: true }, { status: 503 });
  }
}
