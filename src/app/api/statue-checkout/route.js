// app/api/statue-checkout/route.js
//
// Starts a statue patronage: reserves the statue for 30 minutes and
// returns a Stripe Checkout URL for the $100/year subscription. Needs a
// signed-in (Clerk) user, so a hold always belongs to someone.
// Nothing becomes public here: after payment the submitted name waits
// for review (see lib/statuePatronage.js).

import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { createCheckoutSession, stripeConfigured } from '@/lib/stripe';
import { getStatueSlot, STATUE_PRICE_USD, validDesign } from '@/lib/statues';
import {
  STATUE_KIND,
  CHECKOUT_TTL_SEC,
  cleanName,
  cleanDedication,
  holdStatue,
  releaseHold,
} from '@/lib/statuePatronage';

function siteOrigin(request) {
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  if (!host || !/^[a-z0-9.\-:]+$/i.test(host)) return null;
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host);
  return `${local ? 'http' : 'https'}://${host}`;
}

export async function POST(request) {
  let held = null;
  try {
    if (!stripeConfigured()) {
      return NextResponse.json({ error: 'card-unavailable', message: 'Card payments are not set up yet.' }, { status: 503 });
    }
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'sign-in-required', message: 'Sign in to become a patron.' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const slot = getStatueSlot(body?.slotId);
    if (!slot) return NextResponse.json({ error: 'unknown-statue' }, { status: 400 });
    const patronName = cleanName(body?.patronName);
    const dedication = cleanDedication(body?.dedication);
    const design = validDesign(body?.design); // catalog statue, or null = keep the original
    if (!patronName) {
      return NextResponse.json({ error: 'name-required', message: 'Add the name to put on the statue.' }, { status: 400 });
    }
    const origin = siteOrigin(request);
    if (!origin) return NextResponse.json({ error: 'bad-origin' }, { status: 400 });

    const hold = await holdStatue(slot.id, userId);
    if (!hold.ok) {
      return NextResponse.json(
        { error: 'statue-taken', message: 'Someone else has this statue. Try another.' },
        { status: 409 },
      );
    }
    held = { slotId: slot.id, holdToken: hold.holdToken };

    const metadata = {
      kind: STATUE_KIND,
      slotId: slot.id,
      userId,
      holdToken: hold.holdToken,
      patronName,
      ...(dedication ? { dedication } : {}),
      ...(design ? { design } : {}),
    };
    const returnPath = slot.location === 'mission-interior' ? '/mission-interior' : '/fountain';
    const session = await createCheckoutSession({
      mode: 'subscription',
      client_reference_id: userId,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: 'usd',
            unit_amount: STATUE_PRICE_USD * 100,
            recurring: { interval: 'year' },
            product_data: {
              name: `Patron saint of ${slot.label}`,
              description: 'Your name on the statue for one year, renewed yearly until cancelled. Names are reviewed before they appear.',
            },
          },
        },
      ],
      metadata,
      subscription_data: { metadata },
      expires_at: Math.floor(Date.now() / 1000) + CHECKOUT_TTL_SEC + 30,
      success_url: `${origin}${returnPath}?statue_session={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}${returnPath}`,
    });

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error('[statue-checkout] error:', error);
    if (held) await releaseHold(held.slotId, held.holdToken).catch(() => {});
    return NextResponse.json(
      { error: 'checkout-failed', message: 'Checkout is unavailable right now.' },
      { status: error.code === 'firestore-unavailable' ? 503 : 500 },
    );
  }
}
