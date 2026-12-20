// app/api/fountain-checkout/route.js
//
// Starts a card payment for a golden coin: creates a Stripe Checkout
// Session and returns its hosted URL. No wallet or sign-in needed.
// Nothing is logged here; the coin is written to `fountain_donations`
// only after Stripe reports the session paid (see ./confirm and
// /api/stripe-webhook).

import { NextResponse } from 'next/server';
import { createCheckoutSession, stripeConfigured } from '@/lib/stripe';
import {
  CARD_COIN_KIND,
  CARD_COIN_MIN_USD,
  CARD_COIN_MAX_USD,
  sanitizeLine,
} from '@/lib/fountainCardCoin';

function siteOrigin(request) {
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  if (!host || !/^[a-z0-9.\-:]+$/i.test(host)) return null;
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host);
  const proto = request.headers.get('x-forwarded-proto')?.split(',')[0].trim() || (local ? 'http' : 'https');
  return `${proto === 'http' && !local ? 'https' : proto}://${host}`;
}

export async function POST(request) {
  try {
    if (!stripeConfigured()) {
      return NextResponse.json(
        { error: 'card-unavailable', message: 'Card payments are not set up yet.' },
        { status: 503 },
      );
    }

    const body = await request.json().catch(() => ({}));
    const cents = Math.round(Number(body?.amount) * 100);
    if (!Number.isFinite(cents) || cents < CARD_COIN_MIN_USD * 100 || cents > CARD_COIN_MAX_USD * 100) {
      return NextResponse.json(
        { error: 'invalid-amount', message: `Card coins run from $${CARD_COIN_MIN_USD} to $${CARD_COIN_MAX_USD}.` },
        { status: 400 },
      );
    }

    const origin = siteOrigin(request);
    if (!origin) {
      return NextResponse.json({ error: 'bad-origin' }, { status: 400 });
    }

    const wish = sanitizeLine(body?.wish, 80);
    const donorName = sanitizeLine(body?.donorName, 24);

    const session = await createCheckoutSession({
      mode: 'payment',
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: 'usd',
            unit_amount: cents,
            product_data: {
              name: 'Golden coin for the fountain',
              description: 'A voluntary contribution to RL80. Not a charitable donation.',
            },
          },
        },
      ],
      metadata: {
        kind: CARD_COIN_KIND,
        ...(wish ? { wish } : {}),
        ...(donorName ? { donorName } : {}),
      },
      payment_intent_data: { description: 'RL80 fountain coin' },
      // {CHECKOUT_SESSION_ID} is filled in by Stripe on redirect.
      success_url: `${origin}/fountain?coin_session={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/fountain`,
    });

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error('[fountain-checkout] error:', error);
    return NextResponse.json(
      { error: 'checkout-failed', message: 'Card checkout is unavailable right now.' },
      { status: error.status === 401 ? 503 : 500 },
    );
  }
}
