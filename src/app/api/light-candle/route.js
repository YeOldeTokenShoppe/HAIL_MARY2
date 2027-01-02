// app/api/light-candle/route.js
//
// Lights a candle on /illumin80. Free: no wallet and no tokens, just a Clerk
// sign-in. Saved with the admin SDK because firestore.rules only let a Firebase
// Auth user write to `offerings`, and the site signs people in with Clerk.
// Who lit it comes from the Clerk session, never from the request body.
//
// One candle per person: lighting a new one replaces the old one.

import { NextResponse } from 'next/server';
import { currentUser } from '@clerk/nextjs/server';
import { getAdminDb, FieldValue } from '@/lib/firebaseAdmin';
import { screenMessage } from '@/lib/screenMessage';
import { generateCandlePosition, generateCandleRotation, generateCandleScale } from '@/utils/candlePositions';

const TYPES = ['petition', 'confession', 'appreciation'];
const COOLDOWN_MS = 30 * 1000;

const text = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

export async function POST(request) {
  try {
    const user = await currentUser();
    if (!user) {
      return NextResponse.json({ error: 'sign-in-required', message: 'Please sign in to light a candle.' }, { status: 401 });
    }

    const body = (await request.json().catch(() => null)) || {};
    if (!TYPES.includes(body.type)) {
      return NextResponse.json({ error: 'bad-type', message: 'Please choose an intent.' }, { status: 400 });
    }
    const forOther = body.prayerFor === 'other';
    const recipient = text(body.recipientName, 50);
    if (forOther && !recipient) {
      return NextResponse.json({ error: 'name-required', message: 'Please enter a name for the recipient.' }, { status: 400 });
    }

    const message = text(body.message, 300);
    if (!message) {
      return NextResponse.json({ error: 'message-required', message: 'Please write a message first.' }, { status: 400 });
    }
    // These go on public display, so check them first. Nothing is saved unless it passes.
    const verdict = await screenMessage(message);
    if (verdict !== 'ok') {
      return NextResponse.json({ error: verdict, message: 'This message can’t be posted.' }, { status: 422 });
    }

    const name = user.username || user.firstName || 'Anonymous';
    const now = Date.now();
    const seed = `${user.id}-${now}`;
    const offering = {
      name,
      type: body.type,
      message,
      tokensBurned: 0,
      userId: user.id,
      walletAddress: null,
      userImageUrl: user.imageUrl || null,
      prayerFor: forOther ? 'other' : 'self',
      recipientName: forOther ? recipient : name,
      timestamp: new Date(now).toISOString(),
      litAt: now,
      position: generateCandlePosition(seed, 0), // 0 = the front zone, where new candles land
      rotation: generateCandleRotation(seed),
      scale: generateCandleScale(seed),
    };

    const db = getAdminDb();
    const offerings = db.collection('offerings');
    const ref = offerings.doc();

    // All in one transaction, so the shrine never shows a gap or two candles
    const lit = await db.runTransaction(async (tx) => {
      const previous = await tx.get(offerings.where('userId', '==', user.id));
      if (previous.docs.some((d) => now - (d.get('litAt') || 0) < COOLDOWN_MS)) return false;
      previous.docs.forEach((d) => tx.delete(d.ref));
      tx.set(ref, { ...offering, createdAt: FieldValue.serverTimestamp() });
      tx.set(db.collection('userStats').doc(user.id), {
        userId: user.id,
        username: name,
        userImageUrl: offering.userImageUrl,
        candlesLit: FieldValue.increment(1),
        lastCandle: FieldValue.serverTimestamp(),
      }, { merge: true });
      return true;
    });
    if (!lit) {
      return NextResponse.json({ error: 'too-soon', message: 'You just lit a candle. Please wait a moment before lighting another.' }, { status: 429 });
    }

    return NextResponse.json({ offering: { id: ref.id, ...offering } });
  } catch (error) {
    console.error('[light-candle] error:', error);
    return NextResponse.json({ error: 'save-failed', message: 'Your candle could not be saved. Please try again.' }, { status: 500 });
  }
}
