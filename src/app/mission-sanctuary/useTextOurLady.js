'use client';

// One visitor's message, from the bar to the chart: it is checked and saved, She reads
// it, writes back, and lights their candle. Same steps and same APIs as /illumin80.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useClerk, useUser } from '@clerk/nextjs';
import { useLanguage } from '@/components/LanguageProvider';
import { db, collection, query, where, orderBy, limit, onSnapshot } from '@/lib/firebaseClient';
import { CANDLE_LIFE_SECONDS } from '@/utils/candleLife';
import { TYPING_PER_SECOND, TYPING_DELAY } from '@/utils/ladyKeyboard';
import useChoir from './useChoir';

const DRAFT = 'sanctuary_draft';

export default function useTextOurLady() {
  const { t } = useLanguage();
  const { user, isSignedIn } = useUser();
  const { openSignIn } = useClerk();
  const choir = useChoir();
  const [draft, setDraft] = useState('');
  const [type, setType] = useState('petition');
  const [stage, setStage] = useState(null); // null | 'sending' | 'reading' | 'replying' | 'lighting'
  const [conversation, setConversation] = useState(null); // { offering, typing, reply } on Her phone
  const [notice, setNotice] = useState(null); // { kind: 'lit' | 'error' | 'care', text }
  const [burning, setBurning] = useState([]);
  const [unlitId, setUnlitId] = useState(null); // saved, but She hasn't lit it yet
  const [justLit, setJustLit] = useState(null); // { offering, from }: its candle flies from Her hand
  const [restored, setRestored] = useState(false);
  const finish = useRef(null); // finishes the visit in progress; called once, by whoever gets there first
  const timers = useRef([]);
  const later = (fn, ms) => { timers.current.push(setTimeout(fn, ms)); };

  // Everyone's burning candles, kept up to date
  useEffect(() => onSnapshot(query(
    collection(db, 'offerings'),
    where('litAt', '>', Date.now() - CANDLE_LIFE_SECONDS * 1000),
    orderBy('litAt', 'desc'),
    limit(40),
  ), (snapshot) => setBurning(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))),
  (error) => console.error('[mission-sanctuary] candles:', error)), []);

  // Signing in can reload the page, so the message waits in sessionStorage
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(DRAFT) || 'null');
      if (saved?.text) {
        setDraft(saved.text);
        setType(saved.type || 'petition');
        setRestored(true);
      }
      sessionStorage.removeItem(DRAFT);
    } catch {}
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  const send = async () => {
    if (stage) return;
    choir.wake();
    if (!isSignedIn) {
      try { sessionStorage.setItem(DRAFT, JSON.stringify({ text: draft, type })); } catch {}
      openSignIn({ forceRedirectUrl: window.location.href, signUpForceRedirectUrl: window.location.href });
      return;
    }
    try { sessionStorage.removeItem(DRAFT); } catch {}

    setNotice(null);
    setStage('sending');
    setUnlitId('next'); // the live list may hear of it first; hold back this visitor's newest until She lights it
    let offering;
    try {
      const [data] = await Promise.all([
        fetch('/api/light-candle', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: draft, type }),
        }).then(async (response) => {
          const body = await response.json().catch(() => ({}));
          if (response.ok && body.offering) return body;
          throw Object.assign(new Error(body.message || 'Your message could not be sent. Please try again.'), { code: body.error });
        }),
        new Promise((resolve) => setTimeout(resolve, 1000)), // let the bubble finish flying
      ]);
      offering = data.offering;
    } catch (error) {
      setUnlitId(null);
      setStage(null); // the message is still in the bar
      setNotice(error.code === 'care' ? { kind: 'care', text: t('petitionBar.care') }
        : { kind: 'error', text: error.code === 'blocked' ? t('petitionBar.blocked') : error.message });
      return;
    }

    setDraft('');
    setUnlitId(offering.id);
    setStage('reading');
    setConversation({ offering, typing: false, reply: '' });
    choir.note(1.189);

    let reply = '';
    finish.current = (from) => {
      finish.current = null;
      const show = () => {
        setStage(null);
        setConversation(null);
        setUnlitId(null);
        setJustLit({ offering: { ...offering, reply }, from });
        setNotice({ kind: 'lit', text: t('petitionBar.lit') });
        later(() => setNotice((n) => (n?.kind === 'lit' ? null : n)), 14000);
        later(choir.swell, 2000); // as it reaches the chart
      };
      // If they're in another tab, save the show for when they come back
      if (!document.hidden) return show();
      const onReturn = () => {
        if (document.hidden) return;
        document.removeEventListener('visibilitychange', onReturn);
        later(show, 600);
      };
      document.addEventListener('visibilitychange', onReturn);
    };

    // She reads for a few seconds while Her reply is being written
    const wait = (ms) => new Promise((resolve) => later(resolve, ms));
    [reply] = await Promise.all([
      fetch('/api/our-lady-reply', { method: 'POST', keepalive: true, signal: AbortSignal.timeout(25000) })
        .then((response) => (response.ok ? response.json() : {}))
        .then((body) => body.reply || '')
        .catch(() => ''), // no reply this time; She still lights the candle
      wait(3200).then(() => setConversation((c) => c && { ...c, typing: true })),
    ]);
    if (reply) {
      setStage('replying');
      setConversation((c) => c && { ...c, reply });
      await wait((reply.length / TYPING_PER_SECOND) * 1000 + TYPING_DELAY + 3200); // typed, then time to read it
    }
    setConversation(null);
    setStage('lighting');
    later(() => finish.current?.(null), 12000); // never leave someone waiting if the scene is stuck
  };

  const ignite = useCallback((from) => {
    choir.note(1.498);
    timers.current.push(setTimeout(() => finish.current?.(from), 700)); // a beat to see it burning
  }, [choir]);

  const offerings = useMemo(() => {
    const hidden = (o) => o.id === unlitId || (unlitId === 'next' && o.userId === user?.id);
    const listed = burning.filter((o) => !hidden(o));
    const mine = justLit?.offering;
    if (!mine || unlitId || listed.some((o) => o.id === mine.id)) return listed;
    return [mine, ...listed.filter((o) => o.userId !== mine.userId)]; // lit, but the live list hasn't caught up
  }, [burning, unlitId, justLit, user?.id]);

  return {
    draft, setDraft, type, setType, stage, conversation, notice, offerings, justLit, restored,
    dismissNotice: () => setNotice(null), send, ignite,
    hasCandle: !!user && burning.some((o) => o.userId === user.id),
  };
}
