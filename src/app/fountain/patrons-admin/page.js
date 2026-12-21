"use client";

// Review queue for patron-saint names (/fountain/patrons-admin).
// Password-gated by /api/statue-admin (ADMIN_PASSWORD); the password is
// held in memory only. Approve publishes the name on the statue; reject
// frees the statue (refund and cancel the subscription in Stripe).

import React, { useState } from 'react';

const box = { padding: '10px 12px', borderRadius: 8, border: '1px solid #444', background: '#111', color: '#fff', font: 'inherit', fontSize: 14 };
const btn = { ...box, cursor: 'pointer', fontWeight: 700 };

export default function PatronsAdminPage() {
  const [password, setPassword] = useState('');
  const [rows, setRows] = useState(null);
  const [edits, setEdits] = useState({});
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const call = async (payload) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/statue-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password, ...payload }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Request failed');
      setRows(data.patronages || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const edit = (id, field, value) => setEdits((e) => ({ ...e, [id]: { ...e[id], [field]: value } }));

  return (
    <main style={{ minHeight: '100vh', background: '#0b0710', color: '#fff', padding: 24, fontFamily: 'ui-sans-serif, system-ui, sans-serif' }}>
      <h1 style={{ fontSize: 22, margin: '0 0 16px' }}>Patron saints: review</h1>

      <form onSubmit={(e) => { e.preventDefault(); call({ action: 'list' }); }} style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Admin password" style={box} autoComplete="current-password" />
        <button type="submit" style={btn} disabled={busy || !password}>{rows ? 'Refresh' : 'Load'}</button>
      </form>

      {error && <p style={{ color: '#ffb3ab' }}>{error === 'unauthorized' ? 'Wrong password.' : `Error: ${error}`}</p>}
      {rows && rows.length === 0 && <p style={{ color: '#aaa' }}>No patronages yet.</p>}

      {rows && rows.map((p) => {
        const e = edits[p.id] || {};
        const pending = p.status === 'pending_review';
        // A requested change pre-fills the fields, so approving publishes it.
        const change = p.status === 'approved' ? p.pendingEdit : null;
        const nameValue = e.patronName ?? change?.patronName ?? p.approvedName ?? p.submittedName ?? '';
        const dedicationValue = e.dedication ?? (change ? change.dedication || '' : null) ?? p.approvedDedication ?? p.submittedDedication ?? '';
        return (
          <section key={p.id} style={{ border: '1px solid #333', borderRadius: 12, padding: 16, marginBottom: 12, maxWidth: 640 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
              <strong>{p.label}</strong>
              <span style={{ color: pending || change ? '#ffe93d' : p.status === 'conflict' ? '#ffb3ab' : '#aaa' }}>
                {change ? 'change requested' : p.status.replace('_', ' ')}{p.livemode ? '' : ' · test'}
              </span>
            </div>
            <div style={{ color: '#aaa', fontSize: 13, margin: '6px 0 10px' }}>
              {p.email || 'no email'} · ${p.amountUsd}/yr{p.design ? ` · statue: ${p.design}` : ''}{p.createdAtMs ? ` · ${new Date(p.createdAtMs).toLocaleString()}` : ''}
            </div>
            {p.status === 'conflict' && (
              <p style={{ color: '#ffb3ab', fontSize: 13 }}>
                Paid for a statue that was already taken. Refund and cancel this subscription in Stripe.
              </p>
            )}
            {change && (
              <p style={{ color: '#ccc', fontSize: 13, margin: '0 0 10px' }}>
                On the statue now: <strong>{p.approvedName}</strong>{p.approvedDedication ? ` — ${p.approvedDedication}` : ''}.
                The patron asked for the text below.
              </p>
            )}
            {(pending || p.status === 'approved') && (
              <div style={{ display: 'grid', gap: 8 }}>
                <input value={nameValue} onChange={(ev) => edit(p.id, 'patronName', ev.target.value)} maxLength={32} style={box} aria-label="Name on the statue" />
                <input value={dedicationValue} onChange={(ev) => edit(p.id, 'dedication', ev.target.value)} maxLength={80} placeholder="(no dedication)" style={box} aria-label="Dedication" />
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button type="button" style={{ ...btn, background: '#ffd700', color: '#3a2c00', borderColor: '#ffd700' }} disabled={busy}
                    onClick={() => { setEdits((x) => ({ ...x, [p.id]: undefined })); call({ action: 'approve', id: p.id, patronName: nameValue, dedication: dedicationValue }); }}>
                    {pending ? 'Approve and publish' : change ? 'Approve change' : 'Save changes'}
                  </button>
                  {change && (
                    <button type="button" style={btn} disabled={busy}
                      onClick={() => { setEdits((x) => ({ ...x, [p.id]: undefined })); call({ action: 'decline-edit', id: p.id }); }}>
                      Decline change
                    </button>
                  )}
                  <button type="button" style={btn} disabled={busy}
                    onClick={() => {
                      if (window.confirm('Free this statue? Refund and cancel the subscription in Stripe yourself.')) {
                        call({ action: pending ? 'reject' : 'end', id: p.id });
                      }
                    }}>
                    {pending ? 'Reject' : 'End patronage'}
                  </button>
                </div>
              </div>
            )}
          </section>
        );
      })}
    </main>
  );
}
