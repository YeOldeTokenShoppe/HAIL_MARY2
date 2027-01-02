'use client';

// Inside the mission: Our Lady as a hologram. Scrolling rides down past Her to Her hands
// and phone, where visitors text Her and She lights their candle. The fountain's mission
// door opens this at the top; "Text Our Lady" on the home page opens it at #phone.
import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import Chrome from '../tcg/Chrome';
import PetitionBar from '@/components/PetitionBar';
import OurLadyLogo from '@/components/OurLadyLogo';
import controls from '../fountain/controls.module.css';
import useTextOurLady from './useTextOurLady';

const StarfieldStatueScene = dynamic(() => import('@/components/StarfieldStatueScene'), { ssr: false });
const HerHands = dynamic(() => import('./HerHands'), { ssr: false });

const FOUNTAIN = '/fountain?from=mission-interior'; // lands at the mission door
const SCREENS = 3.2;  // page length
const PARK = 0.2;     // the camera has settled this many screens before the end
const STATUE = { scale: [3, 3, 3], rotation: [0, -0.9, 0] }; // turned so She faces you as you arrive

const toPhone = (behavior) => window.scrollTo({ top: document.documentElement.scrollHeight, behavior });

export default function MissionPage() {
  const lady = useTextOurLady();
  const { stage, restored } = lady;
  const [tall, setTall] = useState(false);
  const [place, setPlace] = useState('top'); // top | between | phone
  const [handsNeeded, setHandsNeeded] = useState(false);
  const [zoomed, setZoomed] = useState(false); // the visitor tapped the phone to read it
  const busy = useRef(false);
  busy.current = !!stage;

  useEffect(() => {
    const ratio = window.matchMedia('(max-aspect-ratio: 1/1)');
    const updateRatio = () => setTall(ratio.matches);
    const onScroll = () => {
      const along = window.scrollY / Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      setPlace(along < 0.08 ? 'top' : along > 0.85 ? 'phone' : 'between');
      if (along > 0.08) setHandsNeeded(true); // loads once, on the way down
      if (along < 0.85) setZoomed(false);
    };
    updateRatio();
    if (window.location.hash === '#phone') toPhone('instant');
    onScroll();
    ratio.addEventListener('change', updateRatio);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      ratio.removeEventListener('change', updateRatio);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  // Back from signing in, with a message waiting to be sent
  useEffect(() => { if (restored) toPhone('instant'); }, [restored]);

  const onPhone = useCallback(() => { if (!busy.current) setZoomed((z) => !z); }, []);
  const send = () => { setZoomed(false); toPhone('instant'); lady.send(); };
  const closeUp = stage ? stage !== 'lighting' : zoomed;

  const fade = (shown) => ({ opacity: shown ? 1 : 0, visibility: shown ? 'visible' : 'hidden', transition: 'opacity .6s, visibility .6s' });

  return (
    <main data-descent={stage ? 'held' : 'free'} style={{ height: `${SCREENS * 100}vh`, background: '#000' }}>
      {/* The site makes <body> the scroller; the camera's descent reads the window's scroll.
          Scrolling waits while She is busy with a message. */}
      <style>{`
        html:has([data-descent]), html:has([data-descent]) body { height: auto; overflow: visible; }
        html:has([data-descent='held']) { overflow: hidden; scrollbar-gutter: stable; }
        #home-logo { transition: filter .3s ease; }
        #home-logo:hover, #home-logo:focus-visible { filter: drop-shadow(0 0 10px rgba(212, 175, 55, 0.75)); }
        #home-logo:focus-visible { outline: 2px solid rgba(212, 175, 55, 0.9) !important; outline-offset: 6px; border-radius: 6px; }
      `}</style>
      <div style={{ position: 'fixed', inset: 0 }}>
        <StarfieldStatueScene framed={false} scrollDepth cameraParkScreens={PARK}
          cameraRadius={tall ? 3.5 : 2.4} cameraEndRadius={tall ? 2.6 : 2.2} statueProps={STATUE}
          clearFrontBelow={tall ? -6.8 : null /* on a narrow screen they'd cover Her phone */}>
          {handsNeeded && (
            <HerHands offerings={lady.offerings} justLit={lady.justLit} stage={stage} conversation={lady.conversation}
              closeUp={closeUp} tall={tall} onPhone={onPhone} onIgnite={lady.ignite} />
          )}
        </StarfieldStatueScene>
      </div>
      <div style={{ position: 'fixed', inset: 0, zIndex: 20, pointerEvents: 'none', ...fade(!stage && !(zoomed && tall)) }}>
        <Chrome overlay stacked fountainHref={FOUNTAIN} />
        {/* Same logo, size and corner as /fountain */}
        <div className={controls.logo}>
          <Link href="/" id="home-logo" aria-label="Our Lady of Perpetual Profit. Return to home"
            style={{ display: 'inline-block', textDecoration: 'none', pointerEvents: 'auto' }}>
            <OurLadyLogo fontSize="inherit" />
          </Link>
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 'max(36px, env(safe-area-inset-bottom))', textAlign: 'center', ...fade(place === 'top' && !stage) }}>
          <button onClick={() => toPhone('smooth')}
            style={{ pointerEvents: 'auto', padding: '14px 24px', border: 0, borderRadius: 28, background: 'rgba(10, 10, 20, 0.75)', color: '#f6e3a8', font: 'inherit', fontSize: 17, cursor: 'pointer' }}>
            Scroll down to Her phone ↓
          </button>
        </div>
      </div>
      <div style={{ position: 'relative', zIndex: 30, ...fade(place === 'phone' || !!stage) }}>
        <PetitionBar value={lady.draft} onChange={lady.setDraft} type={lady.type} onTypeChange={lady.setType}
          onSend={send} stage={stage} notice={lady.notice} onDismissNotice={lady.dismissNotice}
          hasCandle={lady.hasCandle} isMobile={tall} showHeading={!zoomed} />
      </div>
    </main>
  );
}
