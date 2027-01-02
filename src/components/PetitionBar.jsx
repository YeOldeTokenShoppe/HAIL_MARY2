'use client'
// The message bar on /illumin80: the visitor's side of the conversation with Our Lady.
// While She reads and lights the candle it turns into a status line.
import { useEffect, useRef, useState } from 'react'
import { useLanguage } from './LanguageProvider'
import SkewedHeading from './SkewedHeading'

export const MAX_MESSAGE = 300
const TYPES = [
  { id: 'petition', key: 'petition' },
  { id: 'confession', key: 'confession' },
  { id: 'appreciation', key: 'thanks' },
]

export default function PetitionBar({ value, onChange, type, onTypeChange, onSend, stage, notice, onDismissNotice, hasCandle, isMobile, showHeading = true }) {
  const { t } = useLanguage()
  const inputRef = useRef(null)
  const [focused, setFocused] = useState(false)
  const [keyboard, setKeyboard] = useState(0) // height the phone keyboard covers

  // iOS lays fixed elements out behind the keyboard, so lift the bar above it
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const update = () => setKeyboard(Math.max(0, window.innerHeight - vv.height - vv.offsetTop))
    vv.addEventListener('resize', update)
    vv.addEventListener('scroll', update)
    return () => {
      vv.removeEventListener('resize', update)
      vv.removeEventListener('scroll', update)
    }
  }, [])

  // Grow with the message, up to about four lines
  useEffect(() => {
    const el = inputRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 108)}px`
  }, [value, stage])

  const ready = value.trim().length > 0
  const open = focused || ready
  const send = () => {
    if (!ready || stage) return
    inputRef.current?.blur()
    onSend()
  }

  return (
    <>
      <style>{`
        @keyframes petitionFly {
          0% { transform: translate(-50%, 0) scale(1); opacity: 1; }
          25% { transform: translate(-50%, -24px) scale(1.02); opacity: 1; }
          100% { transform: translate(-50%, -34vh) scale(0.22); opacity: 0; }
        }
        .petition-input::placeholder { color: rgba(246, 245, 241, 0.6); }
        .petition-bar button:focus-visible { outline: 2px solid #7dffb0; outline-offset: 2px; }
        @media (prefers-reduced-motion: reduce) { .petition-bubble { animation-duration: 0.01s !important; } }
      `}</style>

      {stage === 'sending' && (
        <div className="petition-bubble" aria-hidden="true" style={{
          position: 'fixed', left: '50%', bottom: isMobile ? 84 : 96, zIndex: 111,
          maxWidth: 'min(420px, calc(100vw - 48px))', padding: '12px 16px', borderRadius: '20px 20px 4px 20px',
          background: '#2fbf68', color: '#04140a', fontSize: 16, lineHeight: 1.4,
          overflowWrap: 'anywhere', pointerEvents: 'none',
          animation: 'petitionFly 1s cubic-bezier(0.5, 0, 0.3, 1) forwards',
        }}>
          {value}
        </div>
      )}

      <div className="petition-bar" style={{
        position: 'fixed', left: '50%', transform: 'translateX(-50%)',
        bottom: (isMobile ? 16 : 28) + keyboard, zIndex: 110,
        width: 'min(560px, calc(100vw - 32px))',
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10,
      }}>
        {/* The invitation. Steps aside for typing, notices and Her reply */}
        <div style={{
          position: 'absolute', bottom: '100%', left: '50%', transform: 'translateX(-50%)',
          padding: '14px 56px 10px', whiteSpace: 'nowrap', pointerEvents: 'none',
          background: 'radial-gradient(closest-side, rgba(10, 10, 20, 0.92) 35%, rgba(10, 10, 20, 0.6) 70%, transparent)',
          opacity: showHeading && !open && !stage && !notice ? 1 : 0,
          transition: 'opacity 0.35s',
        }}>
          <SkewedHeading lines={[t('illumin80.watchlistTitle')]} colors={['#f0f4f0']} fontSize={isMobile ? '1.15rem' : '1.4rem'} />
        </div>

        {notice && !stage && (
          <div role={notice.kind === 'error' ? 'alert' : 'status'} style={{
            display: 'flex', alignItems: 'flex-start', gap: 12, padding: '12px 16px', borderRadius: 16,
            background: 'rgba(10, 10, 20, 0.92)', color: '#f6f5f1', fontSize: 15, lineHeight: 1.45,
            border: `1px solid ${notice.kind === 'error' ? 'rgba(255, 138, 138, 0.6)' : 'rgba(125, 255, 176, 0.45)'}`,
          }}>
            <span>
              {notice.text}
              {notice.kind === 'care' && (
                <>
                  {' '}
                  <a href="https://findahelpline.com" target="_blank" rel="noopener noreferrer" style={{ color: '#7dffb0', textDecoration: 'underline' }}>findahelpline.com</a>
                </>
              )}
            </span>
            <button onClick={onDismissNotice} aria-label={t('petitionBar.close')} style={{
              background: 'none', border: 'none', color: 'inherit', fontSize: 18, lineHeight: 1, padding: 4, cursor: 'pointer',
            }}>×</button>
          </div>
        )}

        {stage ? (
          // Still announced to screen readers while She types, but out of the keyboard's way
          <div role="status" style={{
            opacity: stage === 'replying' ? 0 : 1, transition: 'opacity 0.3s', pointerEvents: 'none',
            padding: '14px 24px', borderRadius: 28, background: 'rgba(10, 10, 20, 0.85)',
            border: '1px solid rgba(125, 255, 176, 0.4)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)',
            color: '#f6f5f1', fontSize: 16, textAlign: 'center',
          }}>
            {t(`petitionBar.${stage}`)}
          </div>
        ) : (
          <div style={{
            width: '100%', padding: 8, borderRadius: 28,
            background: 'rgba(10, 10, 20, 0.85)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)',
            border: `1px solid ${focused ? 'rgba(125, 255, 176, 0.7)' : 'rgba(212, 175, 55, 0.4)'}`,
          }}>
            {open && (
              // Keep the field focused while choosing, so the row doesn't close under the click
              <div onMouseDown={(e) => e.preventDefault()} style={{ padding: '4px 8px 8px' }}>
                <div role="radiogroup" aria-label={t('lightCandleModal.steps.step1')} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {TYPES.map(({ id, key }) => (
                    <button key={id} role="radio" aria-checked={type === id} onClick={() => onTypeChange(id)} style={{
                      padding: '7px 12px', borderRadius: 16, fontSize: 13, cursor: 'pointer',
                      border: `1px solid ${type === id ? '#7dffb0' : 'rgba(255, 255, 255, 0.25)'}`,
                      background: type === id ? 'rgba(47, 191, 104, 0.25)' : 'transparent',
                      color: type === id ? '#b9ffd3' : 'rgba(246, 245, 241, 0.8)',
                    }}>
                      {t(`lightCandleModal.offeringTypes.${key}`)}
                    </button>
                  ))}
                </div>
                <div style={{ marginTop: 8, fontSize: 13, color: 'rgba(246, 245, 241, 0.75)' }}>
                  {t('petitionBar.public')}{hasCandle && ` ${t('lightCandleModal.candleInfo.oneAtATime')}`}
                </div>
              </div>
            )}
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
              <textarea
                ref={inputRef}
                className="petition-input"
                rows={1}
                value={value}
                maxLength={MAX_MESSAGE}
                placeholder={t('petitionBar.placeholder')}
                aria-label={t('petitionBar.placeholder')}
                enterKeyHint="send"
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                onChange={(e) => onChange(e.target.value)}
                onKeyDown={(e) => {
                  e.stopPropagation() // arrow keys also browse the phone feed
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault()
                    send()
                  }
                }}
                style={{
                  flex: 1, minWidth: 0, resize: 'none', padding: '9px 12px', border: 'none', outline: 'none',
                  background: 'transparent', color: '#f6f5f1', fontFamily: 'inherit',
                  fontSize: 16, lineHeight: '24px', // 16px or iOS zooms in on focus
                }}
              />
              <button onMouseDown={(e) => e.preventDefault()} onClick={send} disabled={!ready} aria-label={t('petitionBar.send')} style={{
                flexShrink: 0, width: 42, height: 42, borderRadius: '50%', border: 'none',
                background: ready ? '#2fbf68' : 'rgba(255, 255, 255, 0.12)',
                color: ready ? '#04140a' : 'rgba(246, 245, 241, 0.5)',
                cursor: ready ? 'pointer' : 'default', display: 'grid', placeItems: 'center',
              }}>
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M10 16V4M4.5 9.5 10 4l5.5 5.5" />
                </svg>
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
