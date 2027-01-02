'use client'
// One quiet line on /illumin80 telling newcomers that candles and the phone can be opened.
// Fades in after a few seconds and never returns once they've opened either one.
import { useEffect, useState } from 'react'
import { useLanguage } from './LanguageProvider'

const KEY = 'illumin80_explored'

// explored: they have just opened a candle or the phone. hidden: something else has the stage
export default function ExploreHint({ explored, hidden, isMobile }) {
  const { t } = useLanguage()
  const [ready, setReady] = useState(false)
  const [done, setDone] = useState(false)

  useEffect(() => {
    try {
      if (localStorage.getItem(KEY)) {
        setDone(true)
        return
      }
    } catch {}
    const timer = setTimeout(() => setReady(true), 5000)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (!explored) return
    setDone(true)
    try { localStorage.setItem(KEY, '1') } catch {}
  }, [explored])

  const shown = ready && !done && !hidden
  return (
    <div aria-hidden={!shown} style={{
      position: 'fixed', top: isMobile ? 96 : 32, left: '50%', transform: 'translateX(-50%)', zIndex: 90,
      width: 'max-content', maxWidth: 'calc(100vw - 48px)', padding: '9px 18px', borderRadius: 20,
      background: 'rgba(10, 10, 20, 0.6)', color: 'rgba(246, 245, 241, 0.85)',
      fontSize: 15, lineHeight: 1.4, textAlign: 'center', pointerEvents: 'none',
      opacity: shown ? 1 : 0, transition: 'opacity 1s',
    }}>
      {t('illumin80.exploreHint')}
    </div>
  )
}
