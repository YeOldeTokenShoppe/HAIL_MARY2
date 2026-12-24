'use client';

import React, { useState, useEffect } from 'react';
import { useWalletAuth } from './WalletAuthProvider';
import { DEV_WALLET, USDC_ADDRESS } from '@/lib/contracts';
import './RainbowFrame.css';

// The fountain gives to ONE recipient: the site wallet (rl80.eth). The
// charity options were retired 2026-09-27. 'DEV' is the recipient key the
// API route writes to fountain_donations and the fountain iframe renders.
const RECIPIENT_KEY = 'DEV';
const recipient = DEV_WALLET;
import { useWriteContract, useSendTransaction, useBalance, useReadContract } from 'wagmi';
import { erc20Abi, parseEther, parseUnits, formatUnits } from 'viem';

// Card coin limits — mirrored (and enforced) server-side in
// lib/fountainCardCoin.js. The floor keeps Stripe's fixed fee from eating
// the coin.
const CARD_MIN_USD = 3;
const CARD_MAX_USD = 500;
const CARD_PRESETS = ['5', '10', '25'];

// Names and wishes go public without review, so say up front that one can be taken down.
const MESSAGE_NOTE = 'Some messages may be removed and the payment refunded.';

const FountainDonationModal = ({ isOpen, onClose, onDonationComplete }) => {
  const [amount, setAmount] = useState('');
  // Optional public one-liner carried by the golden coin — shown in the
  // fountain's donation feed (server sanitizes + caps it).
  const [wish, setWish] = useState('');
  // Optional self-claimed donor name shown on the coin (server sanitizes +
  // caps it; NOT chain-verified, so it's always paired with the address).
  const [name, setName] = useState('');
  const [step, setStep] = useState('amount'); // 'amount', 'confirm', 'processing', 'success', 'error'
  const [error, setError] = useState(null);
  const [txHash, setTxHash] = useState(null);
  const [isMobile, setIsMobile] = useState(false);
  const [pendingDonation, setPendingDonation] = useState(null); // Store donation info for coin toss
  // How the coin is paid for. 'card' goes through Stripe Checkout (no wallet
  // needed; /api/fountain-checkout); 'crypto' is the direct USDC/ETH send below.
  const [payMethod, setPayMethod] = useState('card');
  const [isCardRedirecting, setIsCardRedirecting] = useState(false);
  // Each bump remounts the coin's <img>, which replays its flip.
  const [flips, setFlips] = useState(0);
  const flipCoin = () => setFlips((n) => n + 1);

  const {
    walletAddress,
    tokenBalance,
    isWalletConnected,
    refreshBalance,
    connectWallet,
    connectors,
  } = useWalletAuth();

  const { writeContractAsync, isPending: isWritePending } = useWriteContract();
  const { sendTransactionAsync } = useSendTransaction();

  // Fountain support is denominated in ETH or USDC (USDC default:
  // donations are dollar amounts). RL80 donations were retired 2026-06-11: pools holding the
  // project's own token needed a conversion step before forwarding and
  // invited "team wallet dumping" optics when they sold.
  const [payCurrency, setPayCurrency] = useState('USDC');
  const { data: ethBalance } = useBalance({
    address: walletAddress || undefined,
    chainId: 8453,
    query: { enabled: !!walletAddress },
  });
  const { data: usdcBalanceRaw } = useReadContract({
    address: USDC_ADDRESS,
    abi: erc20Abi,
    functionName: 'balanceOf',
    args: walletAddress ? [walletAddress] : undefined,
    chainId: 8453,
    query: { enabled: !!walletAddress },
  });
  const usdcBalance = typeof usdcBalanceRaw === 'bigint' ? usdcBalanceRaw : 0n;
  const payBalanceDisplay =
    payCurrency === 'ETH'
      ? Number(formatUnits(ethBalance?.value ?? 0n, 18)).toFixed(4)
      : Number(formatUnits(usdcBalance, 6)).toFixed(2);

  const [isTransactionPending, setIsTransactionPending] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 640);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);




  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setAmount('');
      setWish('');
      setName('');
      setError(null);
      setTxHash(null);
      setPendingDonation(null);
      setIsCardRedirecting(false);
      setPayMethod('card');
      setStep('amount'); // single recipient — no select step
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // Close modal and trigger coin toss animation
  const handleWatchCoin = () => {
    if (pendingDonation && onDonationComplete) {
      onDonationComplete(pendingDonation);
    }
    setPendingDonation(null);
    onClose();
  };

  const switchMethod = (m) => {
    if (m === payMethod) return;
    setPayMethod(m);
    setAmount('');
    setError(null);
    setStep('amount');
  };

  // Card: the server creates a Stripe Checkout Session and we leave for
  // Stripe's hosted page. The coin is logged server-side once Stripe reports
  // it paid; the fountain page arms the golden coin when the giver lands
  // back on /fountain?coin_session=... (see app/fountain/page.js).
  const handleCardCheckout = async () => {
    const dollars = Number(amount);
    if (!Number.isFinite(dollars) || dollars < CARD_MIN_USD || dollars > CARD_MAX_USD) {
      setError(`Card coins run from $${CARD_MIN_USD} to $${CARD_MAX_USD}`);
      return;
    }
    setError(null);
    setIsCardRedirecting(true);
    try {
      const trimmedWish = wish.trim().slice(0, 80);
      const trimmedName = name.trim().slice(0, 24);
      const res = await fetch('/api/fountain-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: dollars,
          ...(trimmedWish ? { wish: trimmedWish } : {}),
          ...(trimmedName ? { donorName: trimmedName } : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) {
        throw new Error(data.message || 'Card checkout is unavailable right now.');
      }
      window.location.assign(data.url);
    } catch (err) {
      setError(err.message || 'Card checkout is unavailable right now.');
      setIsCardRedirecting(false);
    }
  };

  const handleAmountSubmit = () => {
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setError('Please enter a valid amount');
      return;
    }
    // Compare in base units to dodge float precision (USDC is 6
    // decimals, not 18).
    try {
      const units =
        payCurrency === 'ETH' ? parseEther(amount) : parseUnits(amount, 6);
      const bal =
        payCurrency === 'ETH' ? (ethBalance?.value ?? 0n) : usdcBalance;
      if (units > bal) {
        setError(`Insufficient ${payCurrency} balance`);
        return;
      }
    } catch {
      setError('Please enter a valid amount');
      return;
    }
    setError(null);
    setStep('confirm');
  };

  const handleDonate = async () => {
    if (!walletAddress || !amount) return;

    setStep('processing');
    setError(null);
    setIsTransactionPending(true);

    try {
      // Direct ETH send or USDC transfer (6 decimals) to the site wallet.
      let txHashValue;
      if (payCurrency === 'ETH') {
        txHashValue = await sendTransactionAsync({
          to: recipient.address,
          value: parseEther(amount),
          chainId: 8453,
        });
      } else {
        const units = parseUnits(amount, 6);
        txHashValue = await writeContractAsync({
          address: USDC_ADDRESS,
          abi: erc20Abi,
          functionName: 'transfer',
          args: [recipient.address, units],
          chainId: 8453,
        });
      }
      setTxHash(txHashValue);

      // Log via the server route: it waits for the receipt, verifies
      // donor/recipient/amount on-chain, computes the dollar value, and
      // writes fountain_donations with the admin SDK (the collection is
      // write:false to clients). Fire-and-forget — the donation itself
      // already succeeded, and the feed toast arrives via the fountain's
      // snapshot listener once the server confirms. Idempotent per tx
      // hash, so even a duplicate POST can't double-count.
      const trimmedWish = wish.trim().slice(0, 80);
      const trimmedName = name.trim().slice(0, 24);
      fetch('/api/fountain-donation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          txHash: txHashValue,
          ...(trimmedWish ? { wish: trimmedWish } : {}),
          ...(trimmedName ? { donorName: trimmedName } : {}),
        }),
        keepalive: true,
      }).catch((logError) => {
        console.error('Error logging donation:', logError);
      });

      // Refresh balance
      await refreshBalance();

      // Everything the fountain needs to arm the golden coin in hand
      // (tossed by the user's next water tap).
      setPendingDonation({
        charity: RECIPIENT_KEY,
        amount,
        currency: payCurrency,
        wish: trimmedWish || null,
        donorName: trimmedName || null,
        txHash: txHashValue
      });

      setStep('success');

    } catch (err) {
      console.error('Donation error:', err);
      setError(err.message || 'Transaction failed');
      setStep('error');
    } finally {
      setIsTransactionPending(false);
    }
  };

  if (!isOpen) return null;

  const displayCurrency = payCurrency;

  const presets = payCurrency === 'USDC' ? ['2', '5', '10'] : ['0.001', '0.002', '0.005'];
  const shortAddr = `${recipient.address.slice(0, 6)}…${recipient.address.slice(-4)}`;

  return (
    <>
      <style jsx>{`
        /* Same look as the fountain's Coin Guide (public/fountain.html, .cg-*): clear frosted glass
           in a spinning rainbow rim (RainbowFrame.css), the gold coin breaking the frame on top,
           headings in RL80 Blackletter, everything you read or type in Crimson Pro (layout.js).
           The dark text-shadows are what keep words readable on glass this clear. */
        @font-face {
          font-family: 'RL80 Blackletter';
          src: url('/fonts/RL80Blackletter-Bold.ttf') format('truetype');
          font-weight: 700;
          font-display: swap;
        }
        .fdm-backdrop {
          position: fixed;
          inset: 0;
          z-index: 100000;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
        }
        /* The dimmed page. Its blur lives on a pseudo-element, not on .fdm-backdrop itself:
           a parent with backdrop-filter would stop the glass panel seeing the page. */
        .fdm-backdrop::before {
          content: '';
          position: absolute;
          inset: 0;
          background: radial-gradient(120% 120% at 50% 40%, rgba(40, 18, 52, 0.3) 0%, rgba(20, 8, 28, 0.62) 100%);
          backdrop-filter: blur(3px);
          -webkit-backdrop-filter: blur(3px);
        }
        /* Holds the rainbow rim; the card inside does the scrolling. */
        .fdm-frame {
          width: 100%;
          max-width: 400px;
          margin-top: 40px; /* room for the coin */
        }
        .fdm-card {
          position: relative;
          width: 100%;
          max-height: calc(100vh - 76px);
          max-height: calc(100dvh - 76px);
          overflow-y: auto;
          padding: 50px 24px 20px;
          box-sizing: border-box;
          color: rgba(255, 255, 255, 0.92);
          font: 500 16.5px/1.3 'Crimson Pro', Georgia, 'Times New Roman', serif;
          text-shadow: 0 1px 2px rgba(24, 4, 48, 0.95), 0 0 4px rgba(24, 4, 48, 0.7), 0 0 10px rgba(24, 4, 48, 0.8);
          text-align: left;
          border-radius: 18px;
        }
        .fdm-card p { text-align: inherit; margin: 0; }
        /* On the frame, not in the scrolling card, so it is always in reach. Same as .cg-close in public/fountain.html */
        .fdm-close {
          position: absolute;
          z-index: 2;
          top: 8px;
          right: 8px;
          width: 40px;
          height: 40px;
          display: grid;
          place-items: center;
          padding: 0;
          border: 1.5px solid rgba(255, 246, 232, 0.55);
          border-radius: 50%;
          background: rgba(24, 4, 48, 0.55);
          color: #fff6e8;
          cursor: pointer;
          touch-action: manipulation;
          -webkit-tap-highlight-color: transparent;
          transition: background 0.15s ease, border-color 0.15s ease;
        }
        .fdm-close svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; }
        .fdm-close:hover, .fdm-close:active { background: rgba(24, 4, 48, 0.85); border-color: #fff6e8; }
        .fdm-coin {
          position: absolute;
          z-index: 1;
          top: -46px;
          left: 50%;
          width: 88px;
          height: 88px;
          margin-left: -44px;
          padding: 0;
          border: 0;
          border-radius: 50%;
          background: none;
          cursor: pointer;
          perspective: 420px;
          filter: drop-shadow(0 8px 12px rgba(20, 4, 40, 0.55)) drop-shadow(0 0 16px rgba(255, 210, 60, 0.45));
        }
        .fdm-coin img {
          display: block;
          width: 100%;
          height: 100%;
          animation: fdmFlip 1s cubic-bezier(0.25, 0.7, 0.3, 1) backwards;
        }
        @keyframes fdmFlip {
          from { transform: translateY(0) rotateX(0); }
          45% { transform: translateY(-34px) rotateX(620deg); }
          to { transform: translateY(0) rotateX(1080deg); }
        }
        @keyframes fdmFoil {
          from { background-position: 100% 0; }
        }
        .fdm-title {
          margin: 0;
          font: 700 46px/1 'RL80 Blackletter', 'UnifrakturMaguntia', Georgia, serif;
          text-align: center;
          color: transparent;
          background: linear-gradient(100deg, #ffe9c9 0%, #fff6e8 22%, #ffc4ec 38%, #c9b6ff 50%, #a9e4ff 60%, #fff3b0 74%, #ffe9c9 100%) 22% 0 / 260% 100%;
          -webkit-background-clip: text;
          background-clip: text;
          text-shadow: none;
          filter: drop-shadow(0 2px 3px rgba(24, 4, 48, 0.75)) drop-shadow(0 0 14px rgba(24, 4, 48, 0.5));
          animation: fdmFoil 2.2s ease-out 0.3s backwards;
        }
        .fdm-card .fdm-sub {
          margin: 6px 0 0;
          color: #fff;
          font-size: 17px;
          text-align: center;
        }
        .fdm-section { margin-top: 18px; }
        .fdm-recipient {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 10px 12px;
          border-radius: 12px;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.1);
        }
        .fdm-recipient-icon { font-size: 22px; line-height: 1; }
        .fdm-recipient-name {
          color: #ffe14d;
          font: 700 22px/1 'RL80 Blackletter', 'UnifrakturMaguntia', Georgia, serif;
          text-shadow: 0 2px 3px rgba(24, 4, 48, 0.8), 0 0 14px rgba(24, 4, 48, 0.55);
        }
        .fdm-recipient-desc {
          color: rgba(255, 255, 255, 0.92);
          font-size: 15px;
          margin-top: 3px;
        }
        .fdm-label {
          display: block;
          margin: 0 0 6px;
          font: 700 26px/1 'RL80 Blackletter', 'UnifrakturMaguntia', Georgia, serif;
          text-shadow: 0 2px 3px rgba(24, 4, 48, 0.8), 0 0 14px rgba(24, 4, 48, 0.55);
        }
        /* The Coin Guide's command colours. Amount is gold because the coin is. */
        .fdm-gold { color: #ffe14d; }
        .fdm-sky { color: #a5e3ff; }
        .fdm-rose { color: #ffb3e6; }
        .fdm-label small { margin-left: 4px; color: rgba(255, 255, 255, 0.92); font: 500 15px/1 'Crimson Pro', Georgia, 'Times New Roman', serif; text-shadow: 0 1px 2px rgba(24, 4, 48, 0.95), 0 0 4px rgba(24, 4, 48, 0.7), 0 0 10px rgba(24, 4, 48, 0.8); }
        /* The amount field is the one big element: a wide gold-rimmed well with
           the currency choice living inside it. */
        .fdm-amount {
          display: flex;
          align-items: stretch;
          border-radius: 14px;
          border: 1.5px solid rgba(255, 225, 77, 0.6);
          background: rgba(24, 4, 48, 0.55);
          overflow: hidden;
          transition: border-color 0.15s, box-shadow 0.15s;
        }
        .fdm-amount:focus-within {
          border-color: #ffe93d;
          box-shadow: 0 0 0 3px rgba(255, 233, 61, 0.18);
        }
        .fdm-amount input {
          flex: 1;
          min-width: 0;
          padding: 12px 14px;
          border: 0;
          background: transparent;
          color: #fff;
          font: inherit;
          font-size: 34px;
          font-weight: 600;
          font-variant-numeric: tabular-nums;
          outline: none;
          -moz-appearance: textfield;
        }
        .fdm-amount input::-webkit-outer-spin-button,
        .fdm-amount input::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
        .fdm-amount input::placeholder { color: rgba(255, 255, 255, 0.5); }
        .fdm-currency {
          display: flex;
          flex-direction: column;
          justify-content: center;
          gap: 4px;
          padding: 6px;
          border-left: 1px solid rgba(255, 255, 255, 0.1);
          background: rgba(255, 255, 255, 0.03);
        }
        .fdm-currency button {
          padding: 5px 10px;
          border-radius: 8px;
          text-shadow: none;
          border: 1px solid transparent;
          background: transparent;
          color: rgba(255, 255, 255, 0.78);
          font: inherit;
          font-size: 15px;
          font-weight: 600;
          cursor: pointer;
        }
        .fdm-currency button[aria-pressed='true'] {
          color: #3a2c00;
          background: linear-gradient(135deg, #ffd700, #ffb700);
        }
        .fdm-presets { display: flex; gap: 8px; margin-top: 10px; }
        .fdm-methods { display: flex; gap: 8px; margin-top: 14px; }
        .fdm-usd {
          align-self: center;
          padding: 5px 10px;
          border-radius: 8px;
          text-shadow: none;
          color: #3a2c00;
          background: linear-gradient(135deg, #ffd700, #ffb700);
          font-size: 15px;
          font-weight: 600;
        }
        .fdm-chip {
          flex: 1;
          padding: 8px 0;
          border-radius: 999px;
          border: 1px solid rgba(255, 225, 77, 0.6);
          background: rgba(24, 4, 48, 0.5);
          color: #ffe97a;
          font: inherit;
          font-size: 17px;
          font-weight: 600;
          font-variant-numeric: tabular-nums;
          cursor: pointer;
        }
        .fdm-chip:hover { border-color: #ffe14d; background: rgba(70, 40, 30, 0.7); }
        .fdm-chip[aria-pressed='true'] { color: #3a2400; border-color: #fff0a0; background: linear-gradient(135deg, #ffe770, #ffbf1f); text-shadow: none; }
        .fdm-balance {
          margin-top: 8px;
          color: rgba(255, 255, 255, 0.92);
          font-size: 15px;
          text-align: right;
          font-variant-numeric: tabular-nums;
        }
        .fdm-input {
          width: 100%;
          box-sizing: border-box;
          padding: 10px 12px;
          border-radius: 10px;
          border: 1px solid rgba(255, 255, 255, 0.32);
          background: rgba(24, 4, 48, 0.55);
          color: #fff;
          font: inherit;
          font-size: 17px;
          outline: none;
        }
        .fdm-input:focus { border-color: #ffe93d; box-shadow: 0 0 0 3px rgba(255, 233, 61, 0.15); }
        .fdm-input::placeholder { color: rgba(255, 255, 255, 0.72); }
        .fdm-error {
          margin-top: 12px;
          padding: 9px 12px;
          border-radius: 10px;
          background: rgba(84, 6, 24, 0.72);
          border: 1px solid rgba(255, 138, 128, 0.4);
          color: #ffd0ca;
          font-size: 15px;
        }
        .fdm-primary {
          display: block;
          width: 100%;
          margin-top: 18px;
          padding: 13px 16px;
          border: 0;
          border-radius: 12px;
          background: linear-gradient(135deg, #ffe770, #ffbf1f);
          color: #3a2400;
          font: inherit;
          font-size: 19px;
          font-weight: 600;
          text-shadow: none;
          cursor: pointer;
          box-shadow: 0 6px 18px rgba(255, 183, 0, 0.25);
          transition: transform 0.12s, box-shadow 0.12s, filter 0.12s;
        }
        .fdm-primary:hover:not(:disabled) { filter: brightness(1.05); box-shadow: 0 8px 24px rgba(255, 183, 0, 0.35); }
        .fdm-primary:active:not(:disabled) { transform: translateY(1px); }
        .fdm-primary:disabled { background: rgba(24, 4, 48, 0.5); color: rgba(255, 233, 150, 0.85); box-shadow: inset 0 0 0 1px rgba(255, 225, 77, 0.35); cursor: not-allowed; }
        .fdm-primary:focus-visible, .fdm-chip:focus-visible, .fdm-close:focus-visible,
        .fdm-ghost:focus-visible, .fdm-coin:focus-visible, .fdm-currency button:focus-visible {
          outline: 2px solid #ffe93d;
          outline-offset: 2px;
        }
        .fdm-ghost {
          padding: 9px 16px;
          border-radius: 10px;
          border: 1px solid rgba(255, 255, 255, 0.22);
          background: transparent;
          color: rgba(255, 255, 255, 0.92);
          font: inherit;
          font-size: 15px;
          font-weight: 600;
          cursor: pointer;
        }
        .fdm-ghost:hover { border-color: rgba(255, 255, 255, 0.5); color: #fff; }
        .fdm-back {
          display: inline-block;
          margin-bottom: 4px;
          padding: 0;
          border: 0;
          background: none;
          color: rgba(255, 255, 255, 0.92);
          font: inherit;
          font-size: 15px;
          cursor: pointer;
        }
        .fdm-back:hover { color: #ffe93d; }
        .fdm-summary {
          display: grid;
          grid-template-columns: auto 1fr;
          gap: 8px 16px;
          padding: 12px 14px;
          border-radius: 12px;
          background: rgba(24, 4, 48, 0.5);
          border: 1px solid rgba(255, 255, 255, 0.1);
          font-size: 16.5px;
        }
        .fdm-summary dt { color: rgba(255, 255, 255, 0.85); margin: 0; }
        .fdm-summary dd { margin: 0; text-align: right; color: #fff; overflow-wrap: anywhere; }
        .fdm-summary dd.gold { color: #ffe93d; font-weight: 800; font-variant-numeric: tabular-nums; }
        .fdm-summary dd.addr { font-family: ui-monospace, Menlo, monospace; font-size: 12px; color: rgba(255, 255, 255, 0.8); }
        .fdm-card .fdm-fine { margin-top: 6px; color: rgba(255, 255, 255, 0.85); font-size: 14px; }
        .fdm-card .fdm-note { margin-top: 12px; color: rgba(255, 255, 255, 0.92); font-size: 15px; }
        .fdm-center { text-align: center; }
        .fdm-center p { text-align: center; }
        .fdm-heading {
          margin: 0 0 8px;
          color: #ffe14d;
          font: 700 32px/1.05 'RL80 Blackletter', 'UnifrakturMaguntia', Georgia, serif;
          text-align: center;
          text-shadow: 0 2px 3px rgba(24, 4, 48, 0.8), 0 0 14px rgba(24, 4, 48, 0.55);
        }
        .fdm-link { color: #ffe93d; font-weight: 700; text-decoration: underline; text-underline-offset: 3px; }
        .fdm-card .fdm-foot {
          margin-top: 18px;
          padding-top: 12px;
          border-top: 1px solid rgba(255, 255, 255, 0.14);
          color: rgba(255, 255, 255, 0.92);
          font-size: 15px;
          line-height: 1.35;
        }
        .fdm-spinner {
          width: 34px;
          height: 34px;
          margin: 0 auto 14px;
          border-radius: 50%;
          border: 3px solid rgba(255, 233, 61, 0.2);
          border-top-color: #ffe93d;
          animation: fdmSpin 0.9s linear infinite;
        }
        @keyframes fdmSpin { to { transform: rotate(360deg); } }
        @media (prefers-reduced-motion: reduce) {
          .fdm-spinner, .fdm-coin img, .fdm-title { animation: none; }
          .fdm-primary { transition: none; }
        }
        @media (max-width: 420px) {
          .fdm-card { padding: 46px 18px 16px; }
          .fdm-title { font-size: 42px; }
          .fdm-label { font-size: 24px; }
        }
      `}</style>

      <div className="fdm-backdrop" onClick={onClose}>
        <div className="fdm-frame rainbow-frame" role="dialog" aria-modal="true" aria-labelledby="fdm-title">
        <button type="button" className="fdm-close" onClick={(e) => { e.stopPropagation(); onClose(); }} aria-label="Close">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
        <button
          type="button"
          className="fdm-coin"
          onClick={(e) => { e.stopPropagation(); flipCoin(); }}
          aria-label="Flip the coin"
        >
          <img key={flips} src="/GoldCoin.png" alt="" draggable="false" />
        </button>
        <div
          className="fdm-card"
          onClick={(e) => e.stopPropagation()}
        >
          <h2 id="fdm-title" className="fdm-title">Toss a coin</h2>
          <p className="fdm-sub">A golden coin for the fountain.</p>

          {/* How to pay */}
          {step === 'amount' && (
            <div className="fdm-methods" role="group" aria-label="How to pay">
              {[['card', 'Card'], ['crypto', 'Crypto']].map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  className="fdm-chip"
                  aria-pressed={payMethod === m}
                  onClick={() => switchMethod(m)}
                  disabled={isCardRedirecting}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          {/* Card: amount, name and wish on one step, then off to Stripe */}
          {payMethod === 'card' && step === 'amount' && (
            <div>
              <div className="fdm-section">
                <label className="fdm-label fdm-gold" htmlFor="fdm-card-amount">Amount</label>
                <div className="fdm-amount">
                  <input
                    id="fdm-card-amount"
                    type="number"
                    inputMode="decimal"
                    value={amount}
                    onChange={(e) => { setAmount(e.target.value); setError(null); }}
                    placeholder="0"
                    min={CARD_MIN_USD}
                    max={CARD_MAX_USD}
                    step="any"
                  />
                  <div className="fdm-currency">
                    <span className="fdm-usd">USD</span>
                  </div>
                </div>
                <div className="fdm-presets">
                  {CARD_PRESETS.map((v) => (
                    <button
                      key={v}
                      type="button"
                      className="fdm-chip"
                      aria-pressed={amount === v}
                      onClick={() => { setAmount(v); setError(null); flipCoin(); }}
                    >
                      ${v}
                    </button>
                  ))}
                </div>
              </div>

              <div className="fdm-section">
                <label className="fdm-label fdm-sky" htmlFor="fdm-card-name">
                  Your name <small>(optional, shown on your coin)</small>
                </label>
                <input
                  id="fdm-card-name"
                  type="text"
                  className="fdm-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={24}
                  placeholder="How you'd like to be credited"
                />
              </div>
              <div className="fdm-section" style={{ marginTop: 12 }}>
                <label className="fdm-label fdm-rose" htmlFor="fdm-card-wish">
                  A wish <small>(optional, shown publicly)</small>
                </label>
                <input
                  id="fdm-card-wish"
                  aria-describedby="fdm-card-wish-note"
                  type="text"
                  className="fdm-input"
                  value={wish}
                  onChange={(e) => setWish(e.target.value)}
                  maxLength={80}
                  placeholder="Carried in by your golden coin"
                />
                <p id="fdm-card-wish-note" className="fdm-fine">{MESSAGE_NOTE}</p>
              </div>

              {error && <div className="fdm-error" role="alert">{error}</div>}

              <button
                type="button"
                className="fdm-primary"
                onClick={handleCardCheckout}
                disabled={isCardRedirecting || !amount || parseFloat(amount) <= 0}
              >
                {isCardRedirecting
                  ? 'Opening secure checkout…'
                  : amount && parseFloat(amount) > 0 ? `Pay $${amount} by card` : 'Pay by card'}
              </button>
              <p className="fdm-foot">
                Card payments are handled by Stripe. A voluntary contribution to the site: no perks,
                no promises, just thanks. Not a charitable donation.
              </p>
            </div>
          )}

          {/* Not connected */}
          {payMethod === 'crypto' && !isWalletConnected && (
            <div className="fdm-section fdm-center">
              <p style={{ color: 'rgba(255,255,255,0.8)' }}>
                Connect a wallet to send a golden coin.
              </p>
              <button type="button" className="fdm-primary" onClick={() => connectWallet()}>
                Connect wallet
              </button>
            </div>
          )}

          {/* Step: amount */}
          {payMethod === 'crypto' && isWalletConnected && step === 'amount' && (
            <div>
              <div className="fdm-section fdm-recipient">
                <span className="fdm-recipient-icon" aria-hidden="true">{recipient.icon}</span>
                <div>
                  <div className="fdm-recipient-name">{recipient.shortName}</div>
                  <div className="fdm-recipient-desc">{recipient.description}</div>
                </div>
              </div>

              <div className="fdm-section">
                <label className="fdm-label fdm-gold" htmlFor="fdm-amount">Amount</label>
                <div className="fdm-amount">
                  <input
                    id="fdm-amount"
                    type="number"
                    inputMode="decimal"
                    value={amount}
                    onChange={(e) => { setAmount(e.target.value); setError(null); }}
                    placeholder="0"
                    min="0"
                    step="any"
                  />
                  <div className="fdm-currency" role="group" aria-label="Currency">
                    {['USDC', 'ETH'].map((c) => (
                      <button
                        key={c}
                        type="button"
                        aria-pressed={payCurrency === c}
                        onClick={() => { setPayCurrency(c); setAmount(''); setError(null); }}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="fdm-presets">
                  {presets.map((v) => (
                    <button
                      key={v}
                      type="button"
                      className="fdm-chip"
                      aria-pressed={amount === v}
                      onClick={() => { setAmount(v); setError(null); flipCoin(); }}
                    >
                      {v} {payCurrency}
                    </button>
                  ))}
                </div>
                <div className="fdm-balance">Available: {payBalanceDisplay} {payCurrency}</div>
              </div>

              {error && <div className="fdm-error" role="alert">{error}</div>}

              <button
                type="button"
                className="fdm-primary"
                onClick={handleAmountSubmit}
                disabled={!amount || parseFloat(amount) <= 0}
              >
                Continue
              </button>
            </div>
          )}

          {/* Step: confirm */}
          {isWalletConnected && step === 'confirm' && (
            <div className="fdm-section">
              <button type="button" className="fdm-back" onClick={() => setStep('amount')}>← Change amount</button>

              <dl className="fdm-summary">
                <dt>Sending</dt>
                <dd className="gold">{amount} {displayCurrency}</dd>
                <dt>To</dt>
                <dd>{recipient.shortName}</dd>
                <dt>Wallet</dt>
                <dd className="addr">{recipient.ens} · {shortAddr}</dd>
              </dl>
              <p className="fdm-note">
                Goes straight to the site wallet. A voluntary contribution: no perks, no promises, just thanks.
              </p>

              <div className="fdm-section">
                <label className="fdm-label fdm-sky" htmlFor="fdm-name">
                  Your name <small>(optional, shown on your coin)</small>
                </label>
                <input
                  id="fdm-name"
                  type="text"
                  className="fdm-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={24}
                  placeholder="How you'd like to be credited"
                />
              </div>
              <div className="fdm-section" style={{ marginTop: 12 }}>
                <label className="fdm-label fdm-rose" htmlFor="fdm-wish">
                  A wish <small>(optional, shown publicly)</small>
                </label>
                <input
                  id="fdm-wish"
                  aria-describedby="fdm-wish-note"
                  type="text"
                  className="fdm-input"
                  value={wish}
                  onChange={(e) => setWish(e.target.value)}
                  maxLength={80}
                  placeholder="Carried in by your golden coin"
                />
                <p id="fdm-wish-note" className="fdm-fine">{MESSAGE_NOTE}</p>
              </div>

              <button
                type="button"
                className="fdm-primary"
                onClick={handleDonate}
                disabled={isTransactionPending}
              >
                {isTransactionPending ? 'Waiting for your wallet…' : `Send ${amount} ${displayCurrency}`}
              </button>
            </div>
          )}

          {/* Step: processing */}
          {step === 'processing' && (
            <div className="fdm-section fdm-center">
              <div className="fdm-spinner" aria-hidden="true" />
              <p style={{ color: 'rgba(255,255,255,0.85)' }}>Confirm the transaction in your wallet.</p>
            </div>
          )}

          {/* Step: success */}
          {step === 'success' && (
            <div className="fdm-section fdm-center">
              <h3 className="fdm-heading">Thank you</h3>
              <p style={{ color: 'rgba(255,255,255,0.85)' }}>
                Your <strong style={{ color: '#ffe93d' }}>{amount} {payCurrency}</strong> is on its way to the site.
                A golden coin is waiting in your hand. Tap the water to toss it in.
              </p>
              {txHash && (
                <p style={{ marginTop: 10, fontSize: 13 }}>
                  <a
                    className="fdm-link"
                    href={`https://basescan.org/tx/${txHash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    View the transaction on BaseScan
                  </a>
                </p>
              )}
              <button type="button" className="fdm-primary" onClick={handleWatchCoin}>
                Take your golden coin
              </button>
            </div>
          )}

          {/* Step: error */}
          {step === 'error' && (
            <div className="fdm-section fdm-center">
              <h3 className="fdm-heading">That didn’t go through</h3>
              <div className="fdm-error" style={{ textAlign: 'left' }}>
                {error || 'The transaction failed. Nothing was sent.'}
              </div>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 16 }}>
                <button type="button" className="fdm-ghost" onClick={() => setStep('confirm')}>Try again</button>
                <button type="button" className="fdm-ghost" onClick={onClose}>Close</button>
              </div>
            </div>
          )}

          {/* Footer */}
          {payMethod === 'crypto' && isWalletConnected && ['amount', 'confirm'].includes(step) && (
            <p className="fdm-foot">
              Sent directly to {recipient.ens} on Base. Every transaction is public and verifiable.
            </p>
          )}
        </div>
        </div>
      </div>
    </>
  );
};

export default FountainDonationModal;
