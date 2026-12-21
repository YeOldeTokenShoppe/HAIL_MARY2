// lib/fountainCardCoin.js
//
// Card-paid golden coins. A coin bought through Stripe Checkout lands in
// the same public `fountain_donations` feed the on-chain coins use (see
// /api/fountain-donation), so the fountain's toasts, "Total Given"
// counter, and coin inspector treat it like any other coin.
//
// Same trust model as the on-chain route: nothing is written from the
// client's word. The amount and paid status come from the Checkout
// Session as Stripe reports it; the optional name and wish were
// sanitized before they went into the session's metadata and are
// sanitized again here. Renderers must still HTML-escape them.
//
// Two callers, one writer: the return-from-checkout confirm route and
// the Stripe webhook both call logCardCoin(). The doc id is derived
// from the session id and written with create(), so whichever arrives
// second is a no-op.

import { getAdminDb } from '@/lib/firebaseAdmin';
import { FieldValue } from 'firebase-admin/firestore';
import { DEV_WALLET } from '@/lib/contracts';

export const CARD_COIN_KIND = 'fountain_coin';
// Floor keeps Stripe's fixed 30c fee from eating the coin; ceiling is a
// sanity cap, not a business rule.
export const CARD_COIN_MIN_USD = 3;
export const CARD_COIN_MAX_USD = 500;

export const SESSION_ID_RE = /^cs_(test|live)_[A-Za-z0-9]{10,200}$/;

// One short line of plain text: strip control / zero-width / bidi
// characters, collapse whitespace, cap the length.
export function sanitizeLine(raw, cap) {
  if (typeof raw !== 'string') return null;
  const cleaned = raw
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028\u2029\u202a-\u202e\ufeff]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  // Cap by whole characters, so an emoji (two UTF-16 units) is never cut in half.
  return Array.from(cleaned).slice(0, cap).join('').trim() || null;
}

// The fountain lowercases every coin key before it looks a donation up,
// and Stripe session ids are mixed-case, so the doc id is the lowercased
// session id. The exact id is kept in the doc (stripeSessionId).
export function cardCoinDocId(sessionId) {
  return `stripe_${String(sessionId).toLowerCase()}`;
}

function formatUsd(cents) {
  return cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2);
}

// What the fountain needs to put the golden coin in the giver's hand
// (same shape FountainDonationModal hands to onDonationComplete).
function coinFor(session) {
  return {
    charity: 'DEV',
    amount: formatUsd(session.amount_total),
    currency: 'USD',
    wish: sanitizeLine(session.metadata?.wish, 80),
    donorName: sanitizeLine(session.metadata?.donorName, 24),
    txHash: cardCoinDocId(session.id), // the coin's key in fountain_donations
  };
}

// Returns { ok: true, coin, alreadyLogged } or { ok: false, reason }.
export async function logCardCoin(session) {
  if (!session || !SESSION_ID_RE.test(session.id || '')) return { ok: false, reason: 'bad-session' };
  if (session.metadata?.kind !== CARD_COIN_KIND) return { ok: false, reason: 'not-a-fountain-coin' };
  if (session.mode !== 'payment') return { ok: false, reason: 'not-a-fountain-coin' };
  if (session.payment_status !== 'paid') return { ok: false, reason: 'not-paid' };
  if (session.currency !== 'usd' || !(session.amount_total > 0)) return { ok: false, reason: 'bad-amount' };

  const adb = getAdminDb();
  if (!adb) return { ok: false, reason: 'firestore-unavailable' };

  const coin = coinFor(session);
  const usd = session.amount_total / 100;
  try {
    await adb.collection('fountain_donations').doc(coin.txHash).create({
      // No wallet behind a card coin. `userName` is rendered unescaped by
      // the toast, so it is a fixed string here, never client input.
      donor: null,
      userId: null,
      userName: 'Anonymous',
      donorName: coin.donorName,
      userAvatar: null,
      charity: 'DEV',
      charityName: DEV_WALLET.name,
      charityAddress: null,
      amount: coin.amount,
      currency: 'USD',
      usdValue: usd,
      wish: coin.wish,
      // txHash stays null: the toast links any txHash to BaseScan.
      txHash: null,
      source: 'stripe',
      stripeSessionId: session.id,
      stripePaymentIntent: typeof session.payment_intent === 'string' ? session.payment_intent : null,
      livemode: !!session.livemode,
      timestamp: FieldValue.serverTimestamp(),
      network: 'card',
    });
  } catch (err) {
    if (err.code === 6 || /already exists/i.test(err.message || '')) {
      return { ok: true, coin, alreadyLogged: true };
    }
    throw err;
  }
  return { ok: true, coin, alreadyLogged: false };
}
