// app/api/stripe-webhook/route.js
//
// Stripe's server-to-server notice that a payment finished. It is the
// safety net for the return-from-checkout confirm: a giver who pays and
// closes the tab before landing back on /fountain still gets their coin
// logged. Every event is signature-checked against
// STRIPE_WEBHOOK_SECRET; an unsigned or mismatched body is rejected.
//
// One endpoint for the whole site, branching on the session's
// metadata.kind: fountain coins and statue patronages so far.
//
// Events to send here (Stripe Dashboard -> Webhooks):
//   checkout.session.completed
//   checkout.session.async_payment_succeeded
//   checkout.session.expired
//   customer.subscription.deleted
//   invoice.paid

import { NextResponse } from 'next/server';
import { verifyWebhook } from '@/lib/stripe';
import { logCardCoin, CARD_COIN_KIND } from '@/lib/fountainCardCoin';
import {
  STATUE_KIND,
  claimFromSession,
  releaseHoldForSession,
  endBySubscription,
  markPaidThrough,
} from '@/lib/statuePatronage';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  const secret = (process.env.STRIPE_WEBHOOK_SECRET || '').trim();
  if (!secret) {
    return NextResponse.json({ error: 'webhook-not-configured' }, { status: 503 });
  }

  // Signature covers the exact bytes, so read the body as text.
  const rawBody = await request.text();
  let event;
  try {
    event = verifyWebhook(rawBody, request.headers.get('stripe-signature'), secret);
  } catch (err) {
    return NextResponse.json({ error: 'bad-signature', message: err.message }, { status: 400 });
  }

  try {
    if (
      event.type === 'checkout.session.completed' ||
      event.type === 'checkout.session.async_payment_succeeded'
    ) {
      const session = event.data?.object;
      if (session?.metadata?.kind === CARD_COIN_KIND) {
        const result = await logCardCoin(session);
        // 'not-paid' on .completed is normal for delayed payment methods;
        // async_payment_succeeded follows. Anything else is worth a log.
        if (!result.ok && result.reason !== 'not-paid') {
          console.warn('[stripe-webhook] fountain coin not logged:', result.reason, session.id);
          if (result.reason === 'firestore-unavailable') {
            return NextResponse.json({ error: result.reason }, { status: 503 }); // Stripe retries
          }
        }
      } else if (session?.metadata?.kind === STATUE_KIND) {
        const result = await claimFromSession(session);
        if (!result.ok && result.reason !== 'not-paid') {
          // 'statue-taken' leaves a `conflict` record that needs a refund.
          console.warn('[stripe-webhook] statue patronage not recorded:', result.reason, session.id);
        }
      }
    } else if (event.type === 'checkout.session.expired') {
      // Buyer walked away from checkout: put the statue back on offer.
      const session = event.data?.object;
      if (session?.metadata?.kind === STATUE_KIND) await releaseHoldForSession(session);
    } else if (event.type === 'customer.subscription.deleted') {
      // Cancelled or lapsed (ours carry the statue metadata).
      const sub = event.data?.object;
      if (sub?.metadata?.kind === STATUE_KIND) await endBySubscription(sub.id);
    } else if (event.type === 'invoice.paid') {
      // Yearly renewal paid. The subscription id moved between API
      // versions, so look in both places.
      const inv = event.data?.object;
      const subId =
        (typeof inv?.subscription === 'string' && inv.subscription) ||
        inv?.parent?.subscription_details?.subscription ||
        null;
      const periodEnd = inv?.lines?.data?.[0]?.period?.end;
      if (subId && periodEnd) await markPaidThrough(subId, periodEnd);
    }
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('[stripe-webhook] error:', error);
    return NextResponse.json({ error: 'handler-failed' }, { status: 500 }); // Stripe retries
  }
}
