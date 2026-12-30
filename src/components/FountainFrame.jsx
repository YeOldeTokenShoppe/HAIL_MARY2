import React, { useEffect, useRef, useState, useMemo, forwardRef, useImperativeHandle } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

const FountainFrame = forwardRef(({ onFullyLoaded, onDonateClick, onPatronClick, phoneScene = false }, ref) => {
  const iframeRef = useRef(null);
  const router = useRouter();
  const searchParams = useSearchParams();

  // iOS Safari caches the iframe document aggressively and there's no easy hard-
  // refresh on iOS, so a stale public/fountain.html keeps loading on phones/tablets.
  // In production, bump this ?v= when fountain.html changes. In development, use a
  // unique query per page load so every reload fetches the latest file (computed
  // once per mount so the iframe doesn't reload on every re-render).
  // Phones get the slimmed-down scene (public/fountain-mobile.html); same rule for its ?v=.
  const [frameBase] = useState(() => {
    const file = phoneScene ? '/fountain-mobile.html' : '/fountain.html';
    if (process.env.NODE_ENV === 'development') return `${file}?dev=${Date.now()}`;
    return `${file}?v=${phoneScene ? '20261230' : '20261230'}`;
  });
  const frameSrc = useMemo(() => {
    const flags = ['lights', 'fx', 'perf', 'coins', 'rainbow', 'blessing'].filter((flag) => searchParams.has(flag));
    if (searchParams.get('from') === 'mission-interior') flags.push('from=mission-interior');
    return flags.length ? `${frameBase}&${flags.join('&')}` : frameBase;
  }, [frameBase, searchParams]);

  useImperativeHandle(ref, () => iframeRef.current);

  useEffect(() => {
    // Listen for messages from the iframe
    const handleMessage = (event) => {
      if (event.data?.type === 'fountainReady') {
        // console.log('Fountain fully loaded and ready');
        if (onFullyLoaded) {
          onFullyLoaded();
        }
      }
      // Handle donation trigger from iframe (single recipient — no
      // charity key rides along any more)
      if (event.data?.type === 'openDonation') {
        if (onDonateClick) onDonateClick();
      }
      // "Become this statue's patron" was tapped in a statue close-up.
      if (event.data?.type === 'openPatronage' && event.origin === window.location.origin
        && typeof event.data.slotId === 'string' && /^statue\d\d$/.test(event.data.slotId)) {
        if (onPatronClick) onPatronClick(event.data.slotId, event.data.manage === true);
      }
      // A sign-post board was tapped inside the scene — same-origin, site-relative
      // paths only. Client-side navigation, so the music (MusicContext) plays through.
      const sitePath = (h) => typeof h === 'string' && /^\/(?!\/)[a-z0-9\-/]*$/i.test(h);
      if (event.data?.type === 'fountainNavigate' && event.origin === window.location.origin && sitePath(event.data.href)) {
        router.push(event.data.href);
      }
      // The scene names the boards' routes once the sign has loaded: warm them so a
      // tap lands at once (prefetch is a no-op in development, real in production).
      if (event.data?.type === 'fountainLinks' && event.origin === window.location.origin && Array.isArray(event.data.hrefs)) {
        event.data.hrefs.filter(sitePath).forEach((h) => router.prefetch(h));
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onFullyLoaded, onDonateClick, onPatronClick, router]);

  return (
    <div style={{
      position: 'absolute',
      top: 0,
      left: 0,
      width: '100%',
      height: '100%',
      overflow: 'hidden',
      zIndex: 1
    }}>
      <iframe
        ref={iframeRef}
        src={frameSrc}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          border: 'none',
          overflow: 'hidden'
        }}
        title="Interactive Fountain"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
      />
    </div>
  );
});

FountainFrame.displayName = 'FountainFrame';
export default FountainFrame;