'use client'

import React, { useState, useEffect, useImperativeHandle, forwardRef } from 'react'
import Link from 'next/link'
import SkewedHeading from './SkewedHeading'
import { useLanguage } from './LanguageProvider'

/**
 * Consolidated left-side panel for the shrine page
 * The title and the "Get on her watchlist" heading
 */
const ShrineLeftPanel = forwardRef(({
  is80sMode = false,
  isMobile = false,
  router,
  onFindCandle,
  onResetView,
  isHighlighting = false,
  hasActiveCandle = false
}, ref) => {
  const { t } = useLanguage()
  const [isLit, setIsLit] = useState(false)
  const [hasLitCandleThisSession, setHasLitCandleThisSession] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [isConstrainedHeight, setIsConstrainedHeight] = useState(() => typeof window !== 'undefined' ? window.innerHeight < 900 : false)

  // Set mounted state after component mounts
  useEffect(() => {
    setMounted(true)
  }, [])

  // Detect constrained viewport heights
  useEffect(() => {
    const checkHeight = () => {
      setIsConstrainedHeight(window.innerHeight < 900)
    }
    checkHeight()
    window.addEventListener('resize', checkHeight)
    return () => window.removeEventListener('resize', checkHeight)
  }, [])
  
  // Expose methods via ref
  useImperativeHandle(ref, () => ({
    resetMatchstick: () => {
      // Don't reset if user has lit a candle this session
      if (!hasLitCandleThisSession) {
        setIsLit(false)
      }
    },
    lightMatchstick: () => {
      // Light the matchstick and mark session as having lit a candle
      setIsLit(true)
      setHasLitCandleThisSession(true)
    }
  }), [hasLitCandleThisSession])
  
  // Don't render on mobile (phones), but keep for tablets and desktop
  if (isMobile) {
    return null
  }

  return (
    <>
      {/* CSS animations for the matchstick button */}
      <style jsx>{`
        @keyframes buttonPulse {
          0%, 100% {
            box-shadow:
              0 0 0 0 ${is80sMode ? 'rgba(255, 0, 255, 0.4)' : 'rgba(212, 175, 55, 0.4)'},
              0 0 10px 2px ${is80sMode ? 'rgba(255, 0, 255, 0.2)' : 'rgba(212, 175, 55, 0.2)'};
            border-color: ${is80sMode ? 'rgba(255, 0, 255, 0.2)' : 'rgba(212, 175, 55, 0.15)'};
          }
          50% {
            box-shadow:
              0 0 0 6px ${is80sMode ? 'rgba(255, 0, 255, 0)' : 'rgba(212, 175, 55, 0)'},
              0 0 20px 4px ${is80sMode ? 'rgba(255, 0, 255, 0.4)' : 'rgba(212, 175, 55, 0.3)'};
            border-color: ${is80sMode ? 'rgba(255, 0, 255, 0.4)' : 'rgba(212, 175, 55, 0.3)'};
          }
        }

        @keyframes pulse {
          0% { transform: scale(1); opacity: 0.6; }
          50% { transform: scale(1.2); opacity: 0; }
          100% { transform: scale(1.4); opacity: 0; }
        }

        @keyframes inviteGlow {
          0%, 100% {
            box-shadow:
              0 0 0 0 ${is80sMode ? 'rgba(255, 0, 255, 0)' : 'rgba(212, 175, 55, 0)'},
              0 0 10px 2px ${is80sMode ? 'rgba(255, 0, 255, 0.2)' : 'rgba(212, 175, 55, 0.2)'};
          }
          50% {
            box-shadow:
              0 0 0 8px ${is80sMode ? 'rgba(255, 0, 255, 0)' : 'rgba(212, 175, 55, 0)'},
              0 0 20px 4px ${is80sMode ? 'rgba(255, 0, 255, 0.4)' : 'rgba(212, 175, 55, 0.3)'};
          }
        }

        @keyframes slideIn {
          from {
            transform: translateY(-50%) translateX(-20px);
            opacity: 0;
          }
          to {
            transform: translateY(-50%) translateX(0);
            opacity: 1;
          }
        }
      `}</style>
      
      {/* Vignette overlay - creates breathing room on the left */}
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '45%',
        height: '100%',
        background: 'linear-gradient(90deg, rgba(10,10,20,0.85) 0%, rgba(10,10,20,0.6) 40%, rgba(10,10,20,0.2) 70%, transparent 100%)',
        pointerEvents: 'none',
        zIndex: 3,
      }} />
   <h1 className='custom-title'
          id="main-title"
          style={{
            position: 'fixed',
            left:  '40px',
            top:  '40px',
            pointerEvents: 'auto',
            color: is80sMode ? "#ffffff" : "#d4af37",
            fontFamily: 'UnifrakturCook, serif',
            textShadow: is80sMode
              ? `
                0 0 20px rgba(201, 55, 255, 0.9),
                0 0 40px rgba(201, 55, 255, 0.8),
                0 0 60px rgba(201, 55, 255, 0.7),
                4px 4px 12px rgba(201, 55, 255, 1),
                -2px -2px 8px rgba(255, 0, 255, 0.8),
                0 0 100px rgba(201, 55, 255, 0.5)
              `
              : `
                rgba(83, 61, 74, 0.9) 1px 1px,
                rgba(83, 61, 74, 0.9) 2px 2px,
                rgba(83, 61, 74, 0.8) 3px 3px,
                rgba(83, 61, 74, 0.8) 4px 4px,
                rgba(83, 61, 74, 0.7) 5px 5px,
                rgba(83, 61, 74, 0.7) 6px 6px,
                rgba(83, 61, 74, 0.6) 7px 7px,
                rgba(83, 61, 74, 0.6) 8px 8px,
                rgba(255, 192, 203, 0.4) -1px -1px 5px,
                rgba(0, 0, 0, 0.8) 10px 10px 15px
              `,
            fontSize: isConstrainedHeight ? "2.4rem" : "3rem",
            fontWeight: 900,
            lineHeight: 0.75,
            transform: "rotate(-8deg) skew(-15deg)",
            cursor: 'pointer',
            margin: 0,
            zIndex: 100,
          }}
          onClick={() => router?.push('/about')}
        >
          <span className="title-line" style={{ display: 'block', position: 'relative' }}>Our Lady</span>
          <span className="title-line" style={{ display: 'block', position: 'relative' }}>
            <span style={{ fontSize: isConstrainedHeight ? "1.3rem" : "1.6rem" }}>of    </span>
            Perpetual
          </span>
          <span className="title-line" style={{ display: 'block', marginLeft: isConstrainedHeight ? "2.4rem" : "3rem", position: 'relative' }}>Profit</span>
        </h1>
     

      {/* Main content container - centered elements */}
      <div style={{
        position: 'fixed',
        left: '40px',
        top: isConstrainedHeight ? '55%' : '60%',
        transform: isConstrainedHeight ? 'translateY(-40%)' : 'translateY(-50%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: isConstrainedHeight ? '10px' : '15px',
        zIndex: 100,
        pointerEvents: 'none',  // Allow clicks to pass through to canvas
        maxHeight: '90vh',  // Ensure it doesn't overflow viewport
      }}>
               {mounted && (
              <SkewedHeading 
                lines={[t('illumin80.watchlistLine1'), t('illumin80.watchlistLine2')]}
                // colors={["#d4af37", "#f4e4c1", "#ffd700"]}
                colors={["#f0f4f0ff"]}
                fontSize="1.5rem" 
                // isMobile={isMobile}
              />
            )}

        {/* Find My Candle button - only visible when user has an active lit candle */}
        {onFindCandle && !isHighlighting && hasActiveCandle && (
          <button
            onClick={() => onFindCandle?.()}
            style={{
              background: 'rgba(0, 20, 20, 0.7)',
              border: '1px solid rgba(0, 255, 136, 0.4)',
              borderRadius: '8px',
              padding: '10px 16px',
              color: '#00ff88',
              fontFamily: 'system-ui, -apple-system, sans-serif',
              fontSize: '13px',
              fontWeight: '600',
              cursor: 'pointer',
              boxShadow: '0 2px 10px rgba(0, 0, 0, 0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              transition: 'all 0.3s ease',
              marginTop: '1rem',
              pointerEvents: 'auto',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'scale(1.02)'
              e.currentTarget.style.borderColor = 'rgba(0, 255, 136, 0.7)'
              e.currentTarget.style.boxShadow = '0 4px 15px rgba(0, 255, 136, 0.2)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'scale(1)'
              e.currentTarget.style.borderColor = 'rgba(0, 255, 136, 0.4)'
              e.currentTarget.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.3)'
            }}
          >
            🔍 {t('illumin80.findMyCandle')}
          </button>
        )}

      </div>
    </>
  )
})

ShrineLeftPanel.displayName = 'ShrineLeftPanel'
export default ShrineLeftPanel