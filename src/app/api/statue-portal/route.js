// app/api/statue-portal/route.js
//
// Sends a patron to Stripe's customer portal for their own statue's
// subscription: update the card, see invoices, cancel. Only the Stripe
// customer recorded on the caller's own patronage is ever used.

import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { createPortalSession, stripeConfigured } from '@/lib/stripe';
import { stripeCustomerFor } from '@/lib/statuePatronage';

export async function POST(request) {
  try {
    if (!stripeConfigured()) return NextResponse.json({ error: 'card-unavailable' }, { status: 503 });
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: 'sign-in-required' }, { status: 401 });
    const body = await request.json().catch(() => ({}));
    const customerId = await stripeCustomerFor(userId, body?.slotId);
    if (!customerId) {
      return NextResponse.json({ error: 'not-your-statue', message: 'No subscription found for this statue.' }, { status: 403 });
    }
    const host = request.headers.get('x-forwarded-host') || request.headers.get('host') || '';
    if (!/^[a-z0-9.\-:]+$/i.test(host)) return NextResponse.json({ error: 'bad-origin' }, { status: 400 });
    const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host);
    const session = await createPortalSession(customerId, `${local ? 'http' : 'https'}://${host}/fountain`);
    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error('[statue-portal] error:', error);
    return NextResponse.json(
      { error: 'portal-unavailable', message: 'Billing management is not available right now.' },
      { status: 500 },
    );
  }
}
