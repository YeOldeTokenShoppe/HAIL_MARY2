// lib/stripe.js
//
// Minimal server-side Stripe client over fetch: just the three things the
// site needs (create a Checkout Session, read one back, verify a webhook
// signature). No SDK dependency; swap in the official `stripe` package
// if the surface grows (subscriptions, invoices).
//
// SERVER ONLY. Reads STRIPE_SECRET_KEY; never import this from a client
// component.

import crypto from 'node:crypto';

const API = 'https://api.stripe.com/v1';

function secretKey() {
  const k = (process.env.STRIPE_SECRET_KEY || '').trim();
  return k || null;
}

export function stripeConfigured() {
  return !!secretKey();
}

// Stripe takes form-encoded bodies with bracketed nesting:
// { line_items: [{ quantity: 1 }] } -> line_items[0][quantity]=1
function encodeForm(value, prefix, out) {
  if (value === null || value === undefined) return out;
  if (Array.isArray(value)) {
    value.forEach((v, i) => encodeForm(v, `${prefix}[${i}]`, out));
  } else if (typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      encodeForm(v, prefix ? `${prefix}[${k}]` : k, out);
    }
  } else {
    out.append(prefix, String(value));
  }
  return out;
}

export async function stripeRequest(method, path, params) {
  const key = secretKey();
  if (!key) {
    const err = new Error('Stripe is not configured');
    err.code = 'stripe-not-configured';
    throw err;
  }
  const init = {
    method,
    headers: { Authorization: `Bearer ${key}` },
    cache: 'no-store',
  };
  if (params && method !== 'GET') {
    init.headers['Content-Type'] = 'application/x-www-form-urlencoded';
    init.body = encodeForm(params, '', new URLSearchParams()).toString();
  }
  const res = await fetch(`${API}${path}`, init);
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error(data?.error?.message || `Stripe request failed (${res.status})`);
    err.code = data?.error?.code || 'stripe-error';
    err.status = res.status;
    throw err;
  }
  return data;
}

export function createCheckoutSession(params) {
  return stripeRequest('POST', '/checkout/sessions', params);
}

export function retrieveCheckoutSession(id) {
  return stripeRequest('GET', `/checkout/sessions/${encodeURIComponent(id)}`);
}

// Stripe-hosted page where a customer manages their own subscription
// (update card, cancel). Needs the customer portal switched on once in
// the Stripe Dashboard (Settings -> Billing -> Customer portal).
export function createPortalSession(customerId, returnUrl) {
  return stripeRequest('POST', '/billing_portal/sessions', { customer: customerId, return_url: returnUrl });
}

// Webhook signature check (Stripe-Signature: t=...,v1=...). The signed
// payload is `${t}.${rawBody}`, HMAC-SHA256 with the endpoint's signing
// secret. Returns the parsed event, or throws.
export function verifyWebhook(rawBody, signatureHeader, secret, toleranceSec = 300) {
  if (!secret) throw new Error('missing-webhook-secret');
  if (typeof signatureHeader !== 'string') throw new Error('missing-signature');
  let t = null;
  const v1 = [];
  for (const part of signatureHeader.split(',')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    const k = part.slice(0, i).trim();
    const v = part.slice(i + 1).trim();
    if (k === 't') t = v;
    else if (k === 'v1') v1.push(v);
  }
  if (!t || !/^\d+$/.test(t) || v1.length === 0) throw new Error('bad-signature-header');
  if (Math.abs(Date.now() / 1000 - Number(t)) > toleranceSec) throw new Error('signature-too-old');
  const expected = crypto.createHmac('sha256', secret).update(`${t}.${rawBody}`, 'utf8').digest();
  const ok = v1.some((sig) => {
    if (!/^[0-9a-f]{64}$/i.test(sig)) return false;
    return crypto.timingSafeEqual(Buffer.from(sig, 'hex'), expected);
  });
  if (!ok) throw new Error('signature-mismatch');
  return JSON.parse(rawBody);
}
