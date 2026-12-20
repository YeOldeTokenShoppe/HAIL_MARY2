// app/api/fountain-checkout/confirm/route.js
//
// The giver's browser lands back on /fountain?coin_session=cs_... and
// posts that id here. The id alone proves nothing, so the session is
// read back from Stripe; only a paid fountain-coin session is logged.
// Returns the coin so the page can put it in the giver's hand.
// Idempotent with the webhook (see lib/fountainCardCoin.js).

import { NextResponse } from 'next/server';
import { retrieveCheckoutSession, stripeConfigured } from '@/lib/stripe';
import { logCardCoin, SESSION_ID_RE } from '@/lib/fountainCardCoin';

export async function POST(request) {
  try {
    if (!stripeConfigured()) {
      return NextResponse.json({ error: 'card-unavailable' }, { status: 503 });
    }
    const { sessionId } = await request.json().catch(() => ({}));
    if (typeof sessionId !== 'string' || !SESSION_ID_RE.test(sessionId)) {
      return NextResponse.json({ error: 'invalid-session' }, { status: 400 });
    }

    let session;
    try {
      session = await retrieveCheckoutSession(sessionId);
    } catch (err) {
      if (err.status === 404) {
        return NextResponse.json({ error: 'invalid-session' }, { status: 404 });
      }
      throw err;
    }

    const result = await logCardCoin(session);
    if (!result.ok) {
      const retryable = result.reason === 'not-paid' || result.reason === 'firestore-unavailable';
      return NextResponse.json(
        { error: result.reason, retryable },
        { status: result.reason === 'firestore-unavailable' ? 503 : retryable ? 409 : 400 },
      );
    }
    return NextResponse.json({ success: true, coin: result.coin, alreadyLogged: result.alreadyLogged });
  } catch (error) {
    console.error('[fountain-checkout/confirm] error:', error);
    return NextResponse.json({ error: 'confirm-failed', retryable: true }, { status: 500 });
  }
}
