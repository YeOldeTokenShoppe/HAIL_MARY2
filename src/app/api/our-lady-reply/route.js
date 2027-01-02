// app/api/our-lady-reply/route.js
//
// Our Lady writes back to the signed-in visitor's own current message on /illumin80.
// The message is read from the database, not the request, so She only ever answers what
// was screened and posted. One reply per message.
//
// In development only, { preview: "text", type } returns a reply without saving anything,
// for trying out Her voice.

import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { getAdminDb, FieldValue } from '@/lib/firebaseAdmin';
import { writeReply, spareReply } from '@/lib/ourLadyReply';

export const maxDuration = 30;

// After this many in a day one person gets the handwritten lines, so nobody can run up a bill
const DAILY_REPLIES = 12;

export async function POST(request) {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: 'sign-in-required' }, { status: 401 });

    if (process.env.NODE_ENV === 'development') {
      const body = await request.json().catch(() => null);
      if (body?.preview) return NextResponse.json({ reply: await writeReply(String(body.preview).slice(0, 300), body.type) });
    }

    const db = getAdminDb();
    const found = await db.collection('offerings').where('userId', '==', userId).limit(1).get();
    if (found.empty || !found.docs[0].get('message')) return NextResponse.json({ error: 'no-message' }, { status: 404 });
    const ref = found.docs[0].ref;
    const statsRef = db.collection('userStats').doc(userId);
    const today = new Date().toISOString().slice(0, 10);

    // Claim it first, so two tabs can't pay for two replies
    const claim = await db.runTransaction(async (tx) => {
      const [snap, stats] = await Promise.all([tx.get(ref), tx.get(statsRef)]);
      if (!snap.exists) return { gone: true };
      if (snap.get('reply')) return { reply: snap.get('reply') };
      if (Date.now() - (snap.get('replyClaimedAt') || 0) < 60_000) return { busy: true };
      const used = stats.get('replyDay') === today ? stats.get('replyCount') || 0 : 0;
      tx.update(ref, { replyClaimedAt: Date.now() });
      tx.set(statsRef, { replyDay: today, replyCount: used + 1 }, { merge: true });
      return { message: snap.get('message'), type: snap.get('type'), spare: used >= DAILY_REPLIES };
    });
    if (claim.reply) return NextResponse.json({ reply: claim.reply });
    if (claim.gone || claim.busy) return NextResponse.json({ error: 'not-now' }, { status: 409 });

    const reply = claim.spare ? spareReply(claim.type) : await writeReply(claim.message, claim.type);
    await ref.update({ reply, repliedAt: FieldValue.serverTimestamp() });
    return NextResponse.json({ reply });
  } catch (error) {
    console.error('[our-lady-reply] error:', error);
    return NextResponse.json({ error: 'reply-failed' }, { status: 500 });
  }
}
