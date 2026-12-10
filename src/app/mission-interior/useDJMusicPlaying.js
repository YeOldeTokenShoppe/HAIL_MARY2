'use client';

import { useEffect, useState } from 'react';
import { useMusic } from '@/components/MusicContext';

export default function useDJMusicPlaying() {
  const { isPlaying, isSilenced, volume, audioElement } = useMusic();
  const [audible, setAudible] = useState(false);
  useEffect(() => {
    if (!audioElement) { setAudible(false); return; }
    const sync = () => setAudible(!audioElement.paused && !audioElement.ended &&
      !audioElement.muted && audioElement.volume > 0 && !audioElement.error);
    const events = ['playing', 'pause', 'ended', 'emptied', 'error', 'volumechange'];
    sync();
    events.forEach(event => audioElement.addEventListener(event, sync));
    return () => events.forEach(event => audioElement.removeEventListener(event, sync));
  }, [audioElement, isPlaying]);
  return Boolean(isPlaying && !isSilenced && volume > 0 && audible);
}
