// app/api/statue-checkout/confirm/route.js
//
// The patron's browser lands back with ?statue_session=cs_... and posts
// the id here. The session is read back from Stripe; only a paid
// patronage session is recorded. Idempotent with the webhook.

import { NextResponse } from 'next/server';
import { retrieveCheckoutSession, stripeConfigured } from '@/lib/stripe';
import { SESSION_ID_RE } from '@/lib/fountainCardCoin';
import { claimFromSession } from '@/lib/statuePatronage';
import { getStatueSlot } from '@/lib/statues';

export async function POST(request) {
  try {
    if (!stripeConfigured()) return NextResponse.json({ error: 'card-unavailable' }, { status: 503 });
    const { sessionId } = await request.json().catch(() => ({}));
    if (typeof sessionId !== 'string' || !SESSION_ID_RE.test(sessionId)) {
      return NextResponse.json({ error: 'invalid-session' }, { status: 400 });
    }
    let session;
    try {
      session = await retrieveCheckoutSession(sessionId);
    } catch (err) {
      if (err.status === 404) return NextResponse.json({ error: 'invalid-session' }, { status: 404 });
      throw err;
    }
    const result = await claimFromSession(session);
    if (!result.ok) {
      const retryable = result.reason === 'not-paid';
      return NextResponse.json({ error: result.reason, retryable }, { status: retryable ? 409 : 400 });
    }
    return NextResponse.json({
      success: true,
      slotId: result.slotId,
      label: getStatueSlot(result.slotId)?.label || null,
    });
  } catch (error) {
    console.error('[statue-checkout/confirm] error:', error);
    return NextResponse.json({ error: 'confirm-failed', retryable: true }, { status: 500 });
  }
}
