'use client';

// Become the patron saint of one statue: name + optional dedication, then
// off to Stripe Checkout for the yearly subscription (/api/statue-checkout).
// Needs a signed-in user. The name is reviewed before it appears, so the
// modal says so up front. Same visual system as FountainDonationModal.
//
// With `manage`, it is the patron's own statue instead: change what it
// says (/api/statue-edit, reviewed before it shows) or open Stripe's
// customer portal for billing and cancellation (/api/statue-portal).

import React, { useState, useEffect } from 'react';
import { useUser, SignInButton } from '@clerk/nextjs';
import {
  getStatueSlot,
  STATUE_CATALOG,
  STATUE_PRICE_USD,
  PATRON_NAME_MAX,
  PATRON_DEDICATION_MAX,
} from '@/lib/statues';

const StatuePatronModal = ({ slotId, manage = false, onClose, onChanged }) => {
  const { isSignedIn, isLoaded } = useUser();
  const [name, setName] = useState('');
  const [dedication, setDedication] = useState('');
  // Catalog statue for the niche; '' = keep the one that is there.
  const [design, setDesign] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  // manage mode: the patron's current entry (null while loading, false if
  // this statue turns out not to be theirs) and the note shown after a save
  const [mine, setMine] = useState(null);
  const [saved, setSaved] = useState(null);
  const slot = slotId ? getStatueSlot(slotId) : null;

  useEffect(() => {
    if (!slotId) return;
    setName('');
    setDedication('');
    setDesign('');
    setError(null);
    setBusy(false);
    setMine(null);
    setSaved(null);
    if (!manage) return;
    let cancelled = false;
    fetch('/api/statues/mine', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        if (cancelled) return;
        const entry = (d.statues || []).find((s) => s.slotId === slotId) || false;
        setMine(entry);
        if (entry) {
          // Start from the change they already asked for, if any.
          setName((entry.pendingEdit ? entry.pendingEdit.patronName : entry.patronName) || '');
          setDedication((entry.pendingEdit ? entry.pendingEdit.dedication : entry.dedication) || '');
          setDesign(entry.design || '');
        }
      })
      .catch(() => { if (!cancelled) setMine(false); });
    return () => { cancelled = true; };
  }, [slotId, manage]);

  if (!slot) return null;

  const handleCheckout = async () => {
    const trimmedName = name.trim().slice(0, PATRON_NAME_MAX);
    if (!trimmedName) {
      setError('Add the name to put on the statue.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const trimmedDedication = dedication.trim().slice(0, PATRON_DEDICATION_MAX);
      const res = await fetch('/api/statue-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slotId: slot.id,
          patronName: trimmedName,
          ...(trimmedDedication ? { dedication: trimmedDedication } : {}),
          ...(design ? { design } : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) {
        throw new Error(data.message || 'Checkout is unavailable right now.');
      }
      window.location.assign(data.url);
    } catch (err) {
      setError(err.message || 'Checkout is unavailable right now.');
      setBusy(false);
    }
  };

  const handleSaveEdit = async () => {
    const trimmedName = name.trim().slice(0, PATRON_NAME_MAX);
    if (!trimmedName) {
      setError('Add the name to put on the statue.');
      return;
    }
    setError(null);
    setSaved(null);
    setBusy(true);
    try {
      const res = await fetch('/api/statue-edit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slotId: slot.id,
          patronName: trimmedName,
          dedication: dedication.trim().slice(0, PATRON_DEDICATION_MAX),
          ...(STATUE_CATALOG.length ? { design: design || null } : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Could not save that right now.');
      const textNote = data.review === 'none'
        ? (data.designChanged ? '' : 'Nothing to change: that is what your statue already says.')
        : 'Your wording was sent for review and updates once approved.';
      setSaved([data.designChanged ? 'Your statue has been changed.' : '', textNote].filter(Boolean).join(' '));
      if (data.designChanged && onChanged) onChanged();
    } catch (err) {
      setError(err.message || 'Could not save that right now.');
    } finally {
      setBusy(false);
    }
  };

  const handlePortal = async () => {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch('/api/statue-portal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slotId: slot.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) throw new Error(data.message || 'Billing management is not available right now.');
      window.location.assign(data.url);
    } catch (err) {
      setError(err.message || 'Billing management is not available right now.');
      setBusy(false);
    }
  };

  // Statue picker: the niche's original plus the catalog. Hidden while the
  // catalog is empty.
  const picker = STATUE_CATALOG.length > 0 && (
    <div className="spm-picker">
      <span className="spm-picker-label" id="spm-design-label">Statue</span>
      <div className="spm-designs" role="group" aria-labelledby="spm-design-label">
        {[{ id: '', name: 'Original' }, ...STATUE_CATALOG].map((d) => (
          <button
            key={d.id || 'original'}
            type="button"
            className="spm-design"
            aria-pressed={design === d.id}
            onClick={() => { setDesign(d.id); setSaved(null); }}
            disabled={busy}
          >
            {d.thumb
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={d.thumb} alt="" loading="lazy" />
              : <span className="spm-design-blank" aria-hidden="true">{d.id ? d.name.charAt(0) : '✦'}</span>}
            <span className="spm-design-name">{d.name}</span>
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <>
      <style jsx>{`
        /* :global because the picker's JSX is built outside this tree */
        :global(.spm-designs) { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
        :global(.spm-design) {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 6px;
          padding: 8px 6px;
          border-radius: 12px;
          border: 1px solid rgba(255, 255, 255, 0.14);
          background: rgba(0, 0, 0, 0.25);
          color: rgba(255, 255, 255, 0.8);
          font: inherit;
          font-size: 12px;
          cursor: pointer;
        }
        :global(.spm-design[aria-pressed='true']) { border-color: #ffe93d; box-shadow: 0 0 0 2px rgba(255, 233, 61, 0.25); color: #ffe93d; }
        :global(.spm-design:focus-visible) { outline: 2px solid #ffe93d; outline-offset: 2px; }
        :global(.spm-design:disabled) { opacity: 0.6; cursor: not-allowed; }
        :global(.spm-design img), :global(.spm-design-blank) {
          width: 100%;
          aspect-ratio: 2 / 3; /* statues are tall */
          border-radius: 8px;
          object-fit: contain;
          background: rgba(255, 255, 255, 0.06);
        }
        :global(.spm-design-blank) { display: flex; align-items: center; justify-content: center; font-size: 22px; color: rgba(255, 233, 61, 0.7); }
        :global(.spm-design-name) { text-align: center; line-height: 1.2; overflow-wrap: anywhere; }
        :global(.spm-picker-label) { display: block; margin-bottom: 6px; color: rgba(255, 255, 255, 0.8); font-size: 13px; font-weight: 600; }
        :global(.spm-picker) { margin-top: 14px; }
        .spm-ghost {
          display: block;
          width: 100%;
          margin-top: 10px;
          padding: 11px 16px;
          border-radius: 12px;
          border: 1px solid rgba(255, 255, 255, 0.22);
          background: transparent;
          color: rgba(255, 255, 255, 0.85);
          font: inherit;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
        }
        .spm-ghost:hover:not(:disabled) { border-color: rgba(255, 255, 255, 0.5); color: #fff; }
        .spm-ghost:disabled { opacity: 0.45; cursor: not-allowed; }
        .spm-ghost:focus-visible { outline: 2px solid #ffe93d; outline-offset: 2px; }
        .spm-ok {
          margin-top: 12px;
          padding: 9px 12px;
          border-radius: 10px;
          background: rgba(255, 233, 61, 0.1);
          border: 1px solid rgba(255, 233, 61, 0.4);
          color: #ffe93d;
          font-size: 13px;
        }
        .spm-backdrop {
          position: fixed;
          inset: 0;
          z-index: 100000;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
          background: rgba(8, 4, 16, 0.72);
          backdrop-filter: blur(6px);
          -webkit-backdrop-filter: blur(6px);
        }
        .spm-card {
          position: relative;
          width: 100%;
          max-width: 420px;
          max-height: calc(100dvh - 32px);
          overflow-y: auto;
          box-sizing: border-box;
          padding: 26px 24px 22px;
          border-radius: 18px;
          border: 1px solid rgba(212, 175, 55, 0.55);
          background: linear-gradient(160deg, rgba(48, 26, 66, 0.96), rgba(22, 12, 34, 0.97));
          box-shadow: 0 18px 60px rgba(0, 0, 0, 0.6), 0 0 40px rgba(190, 90, 255, 0.18);
          color: #fff;
          font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif;
        }
        .spm-close {
          position: absolute;
          top: 12px;
          right: 12px;
          width: 32px;
          height: 32px;
          border-radius: 50%;
          border: 1px solid rgba(255, 255, 255, 0.2);
          background: transparent;
          color: rgba(255, 255, 255, 0.8);
          font-size: 14px;
          cursor: pointer;
        }
        .spm-title {
          margin: 0;
          color: #ffe93d;
          font-family: 'Grenze Gotisch', 'UnifrakturMaguntia', Georgia, serif;
          font-weight: 600;
          font-size: 36px;
          line-height: 1.05;
        }
        .spm-sub { margin: 6px 0 0; color: rgba(255, 255, 255, 0.75); font-size: 14px; }
        .spm-price {
          margin-top: 16px;
          padding: 12px 14px;
          border-radius: 12px;
          background: rgba(0, 0, 0, 0.25);
          border: 1px solid rgba(255, 255, 255, 0.1);
          display: flex;
          justify-content: space-between;
          align-items: baseline;
          font-size: 13px;
          color: rgba(255, 255, 255, 0.7);
        }
        .spm-price strong { color: #ffe93d; font-size: 20px; font-variant-numeric: tabular-nums; }
        .spm-section { margin-top: 14px; }
        .spm-label { display: block; margin-bottom: 6px; color: rgba(255, 255, 255, 0.8); font-size: 13px; font-weight: 600; }
        .spm-label small { color: rgba(255, 255, 255, 0.5); font-weight: 400; }
        .spm-input {
          width: 100%;
          box-sizing: border-box;
          padding: 10px 12px;
          border-radius: 10px;
          border: 1px solid rgba(255, 255, 255, 0.14);
          background: rgba(0, 0, 0, 0.25);
          color: #fff;
          font: inherit;
          font-size: 14px;
          outline: none;
        }
        .spm-input:focus { border-color: #ffe93d; box-shadow: 0 0 0 3px rgba(255, 233, 61, 0.15); }
        .spm-input::placeholder { color: rgba(255, 255, 255, 0.35); }
        .spm-error {
          margin-top: 12px;
          padding: 9px 12px;
          border-radius: 10px;
          background: rgba(255, 96, 96, 0.12);
          border: 1px solid rgba(255, 138, 128, 0.4);
          color: #ffb3ab;
          font-size: 13px;
        }
        .spm-primary {
          display: block;
          width: 100%;
          margin-top: 18px;
          padding: 13px 16px;
          border: 0;
          border-radius: 12px;
          background: linear-gradient(135deg, #ffd700, #ffb700);
          color: #3a2c00;
          font: inherit;
          font-size: 15px;
          font-weight: 800;
          cursor: pointer;
          box-shadow: 0 6px 18px rgba(255, 183, 0, 0.25);
        }
        .spm-primary:disabled { opacity: 0.45; cursor: not-allowed; box-shadow: none; }
        .spm-primary:focus-visible, .spm-close:focus-visible { outline: 2px solid #ffe93d; outline-offset: 2px; }
        .spm-foot {
          margin-top: 16px;
          padding-top: 12px;
          border-top: 1px solid rgba(255, 255, 255, 0.14);
          color: rgba(255, 255, 255, 0.55);
          font-size: 11.5px;
          line-height: 1.4;
        }
      `}</style>

      <div className="spm-backdrop" onClick={busy ? undefined : onClose}>
        <div
          className="spm-card"
          role="dialog"
          aria-modal="true"
          aria-labelledby="spm-title"
          onClick={(e) => e.stopPropagation()}
        >
          <button type="button" className="spm-close" onClick={onClose} aria-label="Close" disabled={busy}>✕</button>

          <h2 id="spm-title" className="spm-title">{manage ? 'Your statue' : 'Patron saint'}</h2>
          <p className="spm-sub">
            {manage ? `You are the patron saint of ${slot.label}.` : `Put your name on ${slot.label}.`}
          </p>

          {!manage && (
            <div className="spm-price">
              <span>One statue, one patron</span>
              <span><strong>${STATUE_PRICE_USD}</strong> / year</span>
            </div>
          )}

          {manage && mine === null && <p className="spm-sub" style={{ marginTop: 16 }}>Loading…</p>}
          {manage && mine === false && (
            <p className="spm-sub" style={{ marginTop: 16 }}>
              This statue is not linked to the account you are signed in with.
            </p>
          )}
          {manage && mine && (
            <div>
              {mine.status === 'awaiting-review' && (
                <p className="spm-sub" style={{ marginTop: 12 }}>Your name is awaiting its first review.</p>
              )}
              {mine.pendingEdit && !saved && (
                <p className="spm-sub" style={{ marginTop: 12 }}>
                  The change below is awaiting review. Until then the statue reads “{mine.patronName}”.
                </p>
              )}
              <div className="spm-section">
                <label className="spm-label" htmlFor="spm-edit-name">Name on the statue</label>
                <input
                  id="spm-edit-name"
                  type="text"
                  className="spm-input"
                  value={name}
                  onChange={(e) => { setName(e.target.value); setError(null); setSaved(null); }}
                  maxLength={PATRON_NAME_MAX}
                  autoComplete="off"
                />
              </div>
              <div className="spm-section">
                <label className="spm-label" htmlFor="spm-edit-dedication">
                  Dedication <small>(optional)</small>
                </label>
                <input
                  id="spm-edit-dedication"
                  type="text"
                  className="spm-input"
                  value={dedication}
                  onChange={(e) => { setDedication(e.target.value); setSaved(null); }}
                  maxLength={PATRON_DEDICATION_MAX}
                  placeholder="One line shown with the name"
                  autoComplete="off"
                />
              </div>

              {picker}

              {error && <div className="spm-error" role="alert">{error}</div>}
              {saved && <div className="spm-ok" role="status">{saved}</div>}

              <button type="button" className="spm-primary" onClick={handleSaveEdit} disabled={busy || !name.trim()}>
                {busy ? 'Working…' : 'Save changes'}
              </button>
              <button type="button" className="spm-ghost" onClick={handlePortal} disabled={busy}>
                Billing and cancellation
              </button>
            </div>
          )}

          {!manage && isLoaded && !isSignedIn && (
            <div className="spm-section">
              <p className="spm-sub">Sign in first, so the statue stays tied to your account.</p>
              <SignInButton mode="modal">
                <button type="button" className="spm-primary">Sign in to continue</button>
              </SignInButton>
            </div>
          )}

          {!manage && isSignedIn && (
            <div>
              <div className="spm-section">
                <label className="spm-label" htmlFor="spm-name">Name on the statue</label>
                <input
                  id="spm-name"
                  type="text"
                  className="spm-input"
                  value={name}
                  onChange={(e) => { setName(e.target.value); setError(null); }}
                  maxLength={PATRON_NAME_MAX}
                  placeholder="Your name, or who it honors"
                  autoComplete="off"
                />
              </div>
              <div className="spm-section">
                <label className="spm-label" htmlFor="spm-dedication">
                  Dedication <small>(optional)</small>
                </label>
                <input
                  id="spm-dedication"
                  type="text"
                  className="spm-input"
                  value={dedication}
                  onChange={(e) => setDedication(e.target.value)}
                  maxLength={PATRON_DEDICATION_MAX}
                  placeholder="One line shown with the name"
                  autoComplete="off"
                />
              </div>

              {picker}

              {error && <div className="spm-error" role="alert">{error}</div>}

              <button type="button" className="spm-primary" onClick={handleCheckout} disabled={busy || !name.trim()}>
                {busy ? 'Opening secure checkout…' : `Continue to payment · $${STATUE_PRICE_USD}/year`}
              </button>
            </div>
          )}

          <p className="spm-foot">
            {manage
              ? 'Wording changes are reviewed before they appear. Billing and cancellation open Stripe’s secure page; if you cancel, your name stays until the paid year ends.'
              : 'Names are reviewed before they appear on the statue. Paid by card through Stripe and renewed each year until cancelled; you can cancel any time from your statue. A sponsorship of the site, not a charitable donation.'}
          </p>
        </div>
      </div>
    </>
  );
};

export default StatuePatronModal;
