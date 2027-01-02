'use client'

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useUser, SignInButton } from '@clerk/nextjs'
import PetitionBar from '@/components/PetitionBar'
import { useRouter, usePathname } from 'next/navigation'
import { useLanguage } from '@/components/LanguageProvider'
import ShrineLeftPanel from '@/components/ShrineLeftPanel'
import { db, collection, getDocs, query, where, orderBy, limit, onSnapshot } from '@/lib/firebaseClient'
import UnifiedShrine from '@/components/UnifiedShrine'
import CoinLoader from '@/components/CoinLoader'
import { CANDLE_LIFE_SECONDS } from '@/utils/candleLife'
import { TYPING_PER_SECOND, TYPING_DELAY } from '@/utils/ladyKeyboard'


export default function ShrinePage() {
  const router = useRouter()
  const { t } = useLanguage()
  const pathname = usePathname()
  const { user, isLoaded: userLoaded, isSignedIn } = useUser()
  const unifiedShrineRef = useRef()
  const pendingCandleEffectRef = useRef(null) // Queue candle effects when page is hidden (e.g. user switched tabs)
  const localCandleEffectActiveRef = useRef(false) // Flag: this client just triggered a candle effect locally
  const is80sMode = false // the 80s toggle lived in NavControlsHome, which this page no longer has
  const [isMobileView, setIsMobileView] = useState(false)
  const [isMobileDevice, setIsMobileDevice] = useState(false)
  const [fontLoaded, setFontLoaded] = useState(false)
  // A message to Our Lady, from the bar to the chart
  const [draft, setDraft] = useState('')
  const [draftType, setDraftType] = useState('petition')
  const [stage, setStage] = useState(null) // null | 'sending' | 'reading' | 'replying' | 'lighting'
  const [conversation, setConversation] = useState(null) // { offering, typing, reply } on Her phone
  const [notice, setNotice] = useState(null) // { kind: 'lit' | 'error' | 'care', text }
  const [unlitId, setUnlitId] = useState(null) // saved, but She hasn't lit it yet
  const finishRef = useRef(null) // finishes the visit in progress; called once, by whoever gets there first
  const visitTimers = useRef([])
  const [showAuthMessage, setShowAuthMessage] = useState(null)
  const [showHelpOverlay, setShowHelpOverlay] = useState(false) // Help/onboarding overlay - set on mount from localStorage
  const [currentView, setCurrentView] = useState('shrine')
  const [mounted, setMounted] = useState(false)
  const [remountKey, setRemountKey] = useState(0)
  
  // State for offerings data
  const [hoveredOffering, setHoveredOffering] = useState(null)
  const [justLitOffering, setJustLitOfferingOriginal] = useState(null)
  
  // Wrap setJustLitOffering to log ALL calls
  const setJustLitOffering = (offering) => {

    setJustLitOfferingOriginal(offering)
  }
  const [priceChange, setPriceChange] = useState(0)
  const [offerings, setOfferings] = useState([])
  const [totalOfferingsCount, setTotalOfferingsCount] = useState(0)
  const [isLoadingOfferings, setIsLoadingOfferings] = useState(true)
  const [sortOption, setSortOption] = useState('recent') // 'topBurners' or 'recent'
  const [selectedCandle, setSelectedCandle] = useState(null) // Currently selected candle from 3D scene

  // Choir audio for candle lighting ceremony
  const choirContextRef = useRef(null)
  const choirBufferRef = useRef(null)

  const [isClient, setIsClient] = useState(false)
  const [delayedMount, setDelayedMount] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [mountKey, setMountKey] = useState(0)

useEffect(() => {
  setIsClient(true)
}, [])

// Preload choir audio buffer for candle lighting ceremony
useEffect(() => {
  const loadChoir = async () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext
      if (!AudioCtx) return
      const ctx = new AudioCtx()
      choirContextRef.current = ctx

      const response = await fetch('/choir.mp3')
      const arrayBuffer = await response.arrayBuffer()
      const audioBuffer = await ctx.decodeAudioData(arrayBuffer)
      choirBufferRef.current = audioBuffer
    } catch (e) {
      console.warn('Failed to load choir audio:', e)
    }
  }
  loadChoir()
  return () => {
    if (choirContextRef.current) {
      choirContextRef.current.close().catch(() => {})
    }
  }
}, [])

// Lock viewport scale for this page — prevents iOS Safari from auto-zooming when modals appear
useEffect(() => {
  const meta = document.querySelector('meta[name="viewport"]')
  const originalContent = meta?.getAttribute('content') || ''
  if (meta) {
    meta.setAttribute('content', 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no')
  }
  return () => {
    if (meta && originalContent) meta.setAttribute('content', originalContent)
  }
}, [])

// When user returns to the page from the background, play any queued candle effects
// and aggressively reset the viewport
useEffect(() => {
  const handleVisibilityChange = () => {
    if (!document.hidden) {
      // Force viewport reset — iOS Safari can leave viewport offset/zoomed after app-switch
      window.scrollTo(0, 0)
      // Re-clamp any zoom that iOS applied while backgrounded
      const meta = document.querySelector('meta[name="viewport"]')
      if (meta) {
        meta.setAttribute('content', 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no')
      }

      if (pendingCandleEffectRef.current) {
        const pending = pendingCandleEffectRef.current
        pendingCandleEffectRef.current = null
        // Small delay so the page is fully visible before effects fire
        setTimeout(() => {
          pending()
        }, 600)
      }
    }
  }
  document.addEventListener('visibilitychange', handleVisibilityChange)
  return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
}, [])

// Play layered choir swell — Dm chord (root, minor 3rd, 5th)
const playChoirSwell = useCallback(() => {
  const ctx = choirContextRef.current
  const buffer = choirBufferRef.current
  if (!ctx || !buffer) return

  if (ctx.state === 'suspended') ctx.resume()

  const pitches = [1.0, 1.189, 1.498] // D, F, A — Dm chord
  const now = ctx.currentTime

  pitches.forEach((rate, i) => {
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = rate

    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(0.15, now + 1.5 + i * 0.3) // Staggered fade in
    gain.gain.linearRampToValueAtTime(0, now + 7)                 // Fade out

    source.connect(gain)
    gain.connect(ctx.destination)

    source.start(now + i * 0.4) // Stagger each voice
    source.stop(now + 8)
  })
}, [])

// Play a single short choir note pitched by candle index (D minor pentatonic)
const playCandleNote = useCallback((candleIndex) => {
  const ctx = choirContextRef.current
  const buffer = choirBufferRef.current
  if (!ctx || !buffer) return

  if (ctx.state === 'suspended') ctx.resume()

  // D minor pentatonic — always sounds harmonious
  const pentatonic = [0.75, 1.0, 1.189, 1.335, 1.498, 1.782, 2.0]

  // Each candle gets a unique note by cycling through the scale
  const idx = candleIndex ?? 0
  const noteIndex = idx % pentatonic.length
  const rate = pentatonic[noteIndex]

  const now = ctx.currentTime
  const source = ctx.createBufferSource()
  source.buffer = buffer
  source.playbackRate.value = rate

  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0, now)
  gain.gain.linearRampToValueAtTime(0.09, now + 0.15)  // Quick attack
  gain.gain.linearRampToValueAtTime(0.06, now + 0.5)   // Gentle sustain
  gain.gain.linearRampToValueAtTime(0, now + 1.5)      // Fade out

  source.connect(gain)
  gain.connect(ctx.destination)

  source.start(now)
  source.stop(now + 2)
}, [])

// Soft distant note when another user's candle arrives
const playArrivalNote = useCallback((posY) => {
  const ctx = choirContextRef.current
  const buffer = choirBufferRef.current
  if (!ctx || !buffer) return

  if (ctx.state === 'suspended') ctx.resume()

  const pentatonic = [0.75, 1.0, 1.189, 1.335, 1.498, 1.782, 2.0]
  const y = posY ?? 0
  const normalized = Math.max(0, Math.min(1, (y + 5) / 17))
  const noteIndex = Math.floor(normalized * (pentatonic.length - 1))
  const rate = pentatonic[noteIndex]

  const now = ctx.currentTime
  const source = ctx.createBufferSource()
  source.buffer = buffer
  source.playbackRate.value = rate

  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0, now)
  gain.gain.linearRampToValueAtTime(0.045, now + 0.6)  // Slow, soft attack
  gain.gain.linearRampToValueAtTime(0.03, now + 1.5)   // Gentle sustain
  gain.gain.linearRampToValueAtTime(0, now + 3.5)      // Long ethereal fade

  source.connect(gain)
  gain.connect(ctx.destination)

  source.start(now)
  source.stop(now + 4)
}, [])

useEffect(() => {
  let mounted = true

  // Enhanced preload for navigation issues
  const handleMount = async () => {
    try {
      
      // Import and preload the model
      const { useGLTF } = await import('@react-three/drei')
      
      // Clear the GLTF cache completely to ensure fresh load
      if (useGLTF.clear) {
        useGLTF.clear()  // Clear all cached models
      }
      
      // Force fresh preload of the model
      useGLTF.preload('/models/tinyJapCanOnly.glb')
      
      // Reset any existing Three.js state that might interfere
      if (typeof window !== 'undefined') {
        // Reset shared uniforms if they exist
        if (window.sharedUniforms) {
          window.sharedUniforms.uTime.value = 0
          window.sharedUniforms.uClickedId.value = -1
          window.sharedUniforms.uPriceDirection.value = 0
          window.sharedUniforms.uContinuousOffset.value = 0
          window.sharedUniforms.uShortTermPrice.value = 0
          window.sharedUniforms.uPulseTime.value = -1
          window.sharedUniforms.uHighlightedId.value = -1
        }
        
        // Clear any Three.js renderer cache that might exist
        if (window.__THREE_DEVTOOLS__) {
        }
        
        // Force garbage collection if available (for debugging)
        if (window.gc && typeof window.gc === 'function') {
          try {
            window.gc()
          } catch (e) {
            // GC not available, ignore
          }
        }
      }
      
      // Delay mounting to ensure everything is ready
      setTimeout(() => {
        if (mounted) {
          setMountKey(Date.now()) // Ensure fresh component mount
          setDelayedMount(true)
          setIsLoading(false)
        }
      }, 800) // Reasonable delay for model preload
      
    } catch (error) {
      console.error('[Illumin80] Error in mounting process:', error)
      // Fallback - still mount even if preload fails
      if (mounted) {
        setTimeout(() => {
          if (mounted) {
            setMountKey(Date.now())
            setDelayedMount(true)
            setIsLoading(false)
          }
        }, 500)
      }
    }
  }
  
  handleMount()
  
  return () => {
    mounted = false
    setDelayedMount(false)
  }
}, [])

  // Helper to format offering data from Firestore doc
  const formatOffering = (doc) => {
    const data = doc.data()
    const offering = {
      id: doc.id,
      name: data.name || 'Anonymous',
      type: data.type || 'petition',
      message: data.message || '',
      reply: data.reply || '',
      tokensBurned: data.tokensBurned || 0,
      userId: data.userId,
      walletAddress: data.walletAddress,
      userImageUrl: data.userImageUrl,
      polaroidUrl: data.polaroidUrl,
      imageUrl: data.imageUrl,
      timestamp: data.timestamp || 'just now',
      createdAt: data.createdAt,
      litAt: data.litAt,
      // Include stored position for consistent candle placement
      position: data.position,
      rotation: data.rotation,
      scale: data.scale,
      icon: data.type === 'petition' ? '🙏' :
            data.type === 'appreciation' ? '✨' : '🖤'
    }

    // Format timestamp
    if (data.createdAt) {
      const date = data.createdAt.toDate ? data.createdAt.toDate() : new Date(data.createdAt)
      const now = new Date()
      const diff = now - date
      const minutes = Math.floor(diff / 60000)
      const hours = Math.floor(minutes / 60)
      const days = Math.floor(hours / 24)

      if (minutes < 1) {
        offering.timestamp = 'just now'
      } else if (minutes < 60) {
        offering.timestamp = `${minutes} minute${minutes > 1 ? 's' : ''} ago`
      } else if (hours < 24) {
        offering.timestamp = `${hours} hour${hours > 1 ? 's' : ''} ago`
      } else {
        offering.timestamp = `${days} day${days > 1 ? 's' : ''} ago`
      }
    }

    return offering
  }

  // Generate St. GR80 placeholder candles to fill empty slots
  const generateStGR80Candles = (startIndex, count) => {
    const placeholders = []
    for (let i = 0; i < count; i++) {
      const index = startIndex + i
      placeholders.push({
        id: `st-gr80-${index}`,
        name: 'St. GR80',
        type: 'shrine-keeper',
        message: '',
        tokensBurned: 0,
        userId: `st-gr80-${index}`,
        walletAddress: null,
        userImageUrl: '/images/GR80_headshot.webp',
        polaroidUrl: null,
        imageUrl: null,
        timestamp: 'eternal',
        createdAt: null,
        icon: '🕯️',
        isPlaceholder: true, // Flag to identify St. GR80 candles
        // First candle gets a fixed centered position for visibility (especially on mobile)
        ...(i === 0 ? { position: { x: 0, y: 1.5, z: -10 } } : {}),
      })
    }
    return placeholders
  }

  // Fetch offerings from Firestore - always 80 candles total (users + St. GR80 placeholders)
  const fetchOfferings = useCallback(async () => {
    try {
      setIsLoadingOfferings(true)

      // Candles still burning, newest first
      const snapshot = await getDocs(query(
        collection(db, 'offerings'),
        where('litAt', '>', Date.now() - CANDLE_LIFE_SECONDS * 1000),
        orderBy('litAt', 'desc'),
        limit(80)
      ))
      const fetchedOfferings = snapshot.docs.map(formatOffering)
      if (sortOption === 'topBurners') {
        fetchedOfferings.sort((a, b) => b.tokensBurned - a.tokensBurned)
      }
      setTotalOfferingsCount(fetchedOfferings.length)

      // Just one St. GR80 candle
      fetchedOfferings.push(...generateStGR80Candles(fetchedOfferings.length, 1))

      setOfferings(fetchedOfferings)
    } catch (error) {
      console.error('[fetchOfferings] Error fetching offerings:', error)
      // On error, show all St. GR80 candles
      setOfferings(generateStGR80Candles(0, 80))
    } finally {
      setIsLoadingOfferings(false)
    }
  }, [sortOption])

  // Set up real-time listener for new offerings
  useEffect(() => {
    // Initial fetch
    fetchOfferings()

    // Set up real-time listener for new offerings
    const offeringsQuery = query(
      collection(db, 'offerings'),
      orderBy('createdAt', 'desc'),
      limit(1)
    )

    let lastOfferingId = null
    const unsubscribe = onSnapshot(offeringsQuery, (snapshot) => {
      if (!snapshot.empty) {
        const latestDoc = snapshot.docs[0]
        const latestOffering = {
          id: latestDoc.id,
          ...latestDoc.data()
        }

        // Check if this is a new offering (not initial load and different from last)
        if (lastOfferingId && lastOfferingId !== latestDoc.id) {

          // Skip if THIS client already triggered the effect locally via handleLightCandle.
          // Using a local flag avoids identity-matching edge cases (null===null, same user
          // on multiple devices, etc.). Only the browser tab that lit the candle sets this flag.
          if (localCandleEffectActiveRef.current) {
          } else {
            // Trigger the full candle flight + ripple + arctic rings effect
            if (unifiedShrineRef.current) {
              unifiedShrineRef.current.triggerCandleEffect(latestOffering)
            } else {
              console.warn('[onSnapshot] unifiedShrineRef.current is null - 3D scene not ready')
            }

            // Show notification + choir swell synced with arctic rings (~3.5s into flight)
            setTimeout(() => {
              setJustLitOffering(latestOffering)
              playChoirSwell()
              // Clear notification after display duration
              setTimeout(() => {
                setJustLitOffering(null)
              }, 10000)
            }, 3500)

            // Soft choir note when candle lands (~3s into flight animation)
            setTimeout(() => {
              playArrivalNote(latestOffering.position?.y)
            }, 3000)
          }

          // Always update the offerings list regardless of who lit the candle
          // Short delay to let Firestore write propagate, then fetch permanent candle
          setTimeout(() => {
            fetchOfferings()
          }, 500)
        }

        lastOfferingId = latestDoc.id
      }
    }, (error) => {
      console.error('[onSnapshot] Listener error:', error)
    })

    // Refresh offerings every 30 seconds as backup
    const interval = setInterval(fetchOfferings, 30000)

    return () => {
      unsubscribe()
      clearInterval(interval)
    }
  }, [fetchOfferings, unifiedShrineRef])

  // Set mounted state after hydration
  useEffect(() => {
    // Check mobile status immediately before mounting
    const checkMobile = () => {
      const isMobile = window.innerWidth <= 768;
      setIsMobileView(isMobile);
      setIsMobileDevice(isMobile);
    };
    checkMobile();
    
    // Then mount
    setMounted(true);

    // Show help annotations on first visit
    const hasVisited = localStorage.getItem('illumin80_visited')
    if (!hasVisited) {
      setShowHelpOverlay(true)
      localStorage.setItem('illumin80_visited', '1')
    }
  }, []);

  // Check if font is loaded and add fonts-loaded class
  useEffect(() => {
    const checkFont = async () => {
      try {
        await document.fonts.load("1em 'UnifrakturMaguntia'");
        setFontLoaded(true);
        // Add the fonts-loaded class to make the font visible
        document.documentElement.classList.add('fonts-loaded');
      } catch (e) {
        setTimeout(() => {
          setFontLoaded(true);
          document.documentElement.classList.add('fonts-loaded');
        }, 100);
      }
    };
    checkFont();
  }, []);

  // Check if mobile view and device
  useEffect(() => {
    const checkMobile = () => {
      const isMobile = window.innerWidth <= 768;
      setIsMobileView(isMobile);
      setIsMobileDevice(isMobile);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);
  
  // Signing in can reload the page, so the message waits in sessionStorage
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem('illumin80_draft') || 'null')
      if (saved?.text) {
        setDraft(saved.text)
        setDraftType(saved.type || 'petition')
      }
      sessionStorage.removeItem('illumin80_draft')
    } catch {}
    return () => visitTimers.current.forEach(clearTimeout)
  }, [])

  useEffect(() => {
    if (isSignedIn && showAuthMessage) setShowAuthMessage(null)
  }, [isSignedIn, showAuthMessage])

  const later = (fn, ms) => { visitTimers.current.push(setTimeout(fn, ms)) }

  // The message flies to Her phone, She reads it and writes back,
  // then adds the visitor's green candle to the chart. It is saved while it flies, so She never starts on one that failed.
  const handleSend = async () => {
    if (stage) return
    if (!isSignedIn) {
      try { sessionStorage.setItem('illumin80_draft', JSON.stringify({ text: draft, type: draftType })) } catch {}
      setShowAuthMessage('sign-in')
      return
    }
    // Resume audio context while this still counts as a user gesture
    if (choirContextRef.current?.state === 'suspended') choirContextRef.current.resume()

    setNotice(null)
    setShowHelpOverlay(false)
    setStage('sending')
    // The live listener may hear about the new candle before this request returns,
    // so claim it first or the arrival effect would play twice
    localCandleEffectActiveRef.current = true

    let offering
    try {
      const [data] = await Promise.all([
        fetch('/api/light-candle', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: draft, type: draftType }),
        }).then(async (response) => {
          const body = await response.json().catch(() => ({}))
          if (response.ok && body.offering) return body
          throw Object.assign(new Error(body.message || 'Your message could not be sent. Please try again.'), { code: body.error })
        }),
        new Promise((resolve) => setTimeout(resolve, 1000)), // let the bubble finish flying
      ])
      offering = data.offering
    } catch (error) {
      localCandleEffectActiveRef.current = false
      setStage(null) // the message is still in the bar
      setNotice(
        error.code === 'care' ? { kind: 'care', text: t('petitionBar.care') }
          : { kind: 'error', text: error.code === 'blocked' ? t('petitionBar.blocked') : error.message }
      )
      return
    }

    setDraft('')
    setUnlitId(offering.id)
    setStage('reading')
    setConversation({ offering, typing: false, reply: '' })
    playCandleNote(2)

    finishRef.current = (litAtPosition) => {
      finishRef.current = null
      const playEffects = () => {
        setStage(null)
        setConversation(null)
        setUnlitId(null)
        setNotice({ kind: 'lit', text: t('petitionBar.lit') })
        later(() => setNotice((n) => (n?.kind === 'lit' ? null : n)), 14000)
        // Flag that THIS client is already playing the effect, so the listener doesn't too
        localCandleEffectActiveRef.current = true
        setTimeout(() => { localCandleEffectActiveRef.current = false }, 20000)
        unifiedShrineRef.current?.triggerCandleEffect(offering, litAtPosition)
        later(playChoirSwell, 3500) // as the rings spread
        if (isMobileView) window.navigator.vibrate?.([50, 50, 50])
        later(fetchOfferings, 3000)
      }
      // If the visitor is in another tab, save the show for when they come back
      if (document.hidden) pendingCandleEffectRef.current = playEffects
      else playEffects()
    }

    // She reads for a few seconds while Her reply is being written
    const wait = (ms) => new Promise((resolve) => later(resolve, ms))
    const [reply] = await Promise.all([
      fetch('/api/our-lady-reply', { method: 'POST', keepalive: true, signal: AbortSignal.timeout(25000) })
        .then((response) => (response.ok ? response.json() : {}))
        .then((body) => body.reply || '')
        .catch(() => ''), // no reply this time; She still lights the candle
      wait(3200).then(() => setConversation((c) => c && { ...c, typing: true })),
    ])
    if (reply) {
      setStage('replying')
      setConversation((c) => c && { ...c, reply })
      await wait((reply.length / TYPING_PER_SECOND) * 1000 + TYPING_DELAY + 3200) // typed, then time to read it
    }
    setConversation(null)
    setStage('lighting')
    // Never leave someone waiting if the 3D scene is stuck
    later(() => finishRef.current?.(null), 12000)
  }

  const handleIgnite = (litAtPosition) => {
    playCandleNote(4)
    later(() => finishRef.current?.(litAtPosition), 700) // a beat to see it burning
  }

  // A saved candle stays out of the shrine until She has lit it
  const shownOfferings = useMemo(() => offerings.filter((o) => o.id !== unlitId), [offerings, unlitId])

  // Lock body scroll on mount to prevent mobile viewport bounce/shift
  useEffect(() => {
    const html = document.documentElement
    const body = document.body
    const savedHtmlOverflow = html.style.overflow
    const savedBodyOverflow = body.style.overflow
    const savedBodyPosition = body.style.position
    const savedBodyWidth = body.style.width
    const savedBodyHeight = body.style.height
    const savedBodyTop = body.style.top

    html.style.overflow = 'hidden'
    body.style.overflow = 'hidden'
    body.style.position = 'fixed'
    body.style.width = '100%'
    body.style.height = '100%'
    body.style.top = '0'

    return () => {
      html.style.overflow = savedHtmlOverflow
      body.style.overflow = savedBodyOverflow
      body.style.position = savedBodyPosition
      body.style.width = savedBodyWidth
      body.style.height = savedBodyHeight
      body.style.top = savedBodyTop
    }
  }, [])

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100%',
      height: '100%',
      overflow: 'hidden',
      overscrollBehavior: 'none',
    }}>
      {/* CoinLoader */}
      <CoinLoader loading={isLoading} />
      
      <style dangerouslySetInnerHTML={{ __html: `
        @font-face {
          font-family: 'UnifrakturMaguntia';
          src: url('/fonts/UnifrakturMaguntia-Regular.ttf') format('truetype');
          font-weight: normal;
          font-style: normal;
          font-display: swap;
        }
        
        #text, .text__copy {
          font-family: 'UnifrakturMaguntia', serif !important;
        }
      `}} />
      
      {/* Unified Shrine Scene */}
      <div style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        zIndex: 1,
        pointerEvents: 'auto',
        touchAction: 'none',
      }}>
        {isClient && delayedMount ? (
          <UnifiedShrine
            ref={unifiedShrineRef}
            key={`shrine-scene-${pathname}-${mountKey}`} // Force complete remount when cache cleared
            offerings={shownOfferings}
            totalOfferingsCount={totalOfferingsCount}
            currentUserId={user?.id}
            onSelectOffering={(offering) => {
              setHoveredOffering(offering)
              setSelectedCandle(offering)
              playCandleNote(offering.candleIndex)
            }}
            onLightCandle={(offering) => {
              // Don't set justLitOffering here - it's already set in handleLightCandle
              // This callback happens AFTER the effect completes, which is too late
            }}
            onPriceChange={setPriceChange}
            is80sMode={is80sMode}
            hoveredOffering={hoveredOffering}
            justLitOffering={justLitOffering}
            onJustLitComplete={() => {
              setJustLitOffering(null)
            }}
            user={user}
            onViewReset={() => {
              // View reset handled internally by UnifiedShrine
            }}
            showHelpOverlay={showHelpOverlay}
            onToggleHelp={() => setShowHelpOverlay(prev => !prev)}
            sortOption={sortOption}
            onSortChange={setSortOption}
            selectedCandle={selectedCandle}
            onRefreshOfferings={fetchOfferings}
            ritualStage={stage === 'sending' ? null : stage}
            conversation={conversation}
            onIgnite={handleIgnite}
          />
        ) : null}
      </div>
      
      {/* Title - positioned at top left, desktop/tablet only */}
      {/* {!isMobileView && (
      <h1 className='custom-title'
          id="main-title"
          style={{ 
            position: 'fixed',
            left: isMobileView ? '20px' : '40px',
            top: isMobileView ? '20px' : '40px',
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
            fontSize: isMobileView ? "1.5rem" : "3rem",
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
            <span style={{ fontSize: isMobileView ? "1.2rem" : "1.6rem" }}>of    </span>
            Perpetual
          </span>
          <span className="title-line" style={{ display: 'block', marginLeft: isMobileView ? "2rem" : "3rem", position: 'relative' }}>Profit</span>
        </h1>
      )} */}
      
      {/* Only render ShrineLeftPanel on desktop/tablet after we know device type */}
      {mounted && !isMobileView && (
        <ShrineLeftPanel
          is80sMode={is80sMode}
          isMobile={false}
          router={router}
        />
      )}
      
      {/* RL80 Logo - Mobile Only */}
      {fontLoaded && isMobileView && (
        <div style={{
          position: "fixed",
          top: "20px",
          left: "0.5rem",
          borderRadius: "8px",
          padding: "10px",
          pointerEvents: "none",
          zIndex: 999,
        }}>
          <div 
            id="text"
            style={{
              position: "relative",
              fontFamily: "'UnifrakturMaguntia', serif",
              fontSize: "3rem",
              color: "#ffffff",
              cursor: "pointer",
            }}
          >
            <span style={{ textDecoration: 'none', color: 'inherit', display: 'inline-block' }}>
              RL80
            </span>
            {Array.from({length: 100}).map((_, i) => {
              const index = i + 1;
              const r80s = 201 - index * 2;
              const g80s = 55 - index * 3;
              const b80s = 256 - index * 2;
              const rNormal = 255 - index * 2;
              const gNormal = 255 - index * 3;
              const bNormal = 255 - index * 2;
              const translateX = index * 0.1;
              const translateY = index * 0.1;
              const scale = 1 + index * 0.01;
              
              const color80s = 'rgba(' + r80s + ', ' + g80s + ', ' + b80s + ')';
              const colorNormal = 'rgba(' + rNormal + ', ' + gNormal + ', ' + bNormal + ')';
              const transformStr = 'translate(' + translateX + 'rem, ' + translateY + 'rem) scale(' + scale + ')';
              
              return (
                <div
                  key={index}
                  className="text__copy"
                  style={{
                    position: "absolute",
                    pointerEvents: "none",
                    zIndex: -1,
                    top: 0,
                    left: 0,
                    color: is80sMode ? color80s : colorNormal,
                    filter: "blur(0.1rem)",
                    transform: transformStr,
                    opacity: (1 / index) * 1.5,
                  }}
                >
                  RL80
                </div>
              );
            })}
          </div>
        </div>
      )}
      
      {/* Help Button - bottom left, top right on phones */}
      {!stage && <button
        onClick={() => setShowHelpOverlay(prev => !prev)}
        title="Show help annotations"
        style={{
          position: 'fixed',
          ...(isMobileView ? { top: 24, right: 16 } : { bottom: 28, left: 28 }),
          zIndex: 50,
          width: 40,
          height: 40,
          borderRadius: 10,
          background: showHelpOverlay
            ? (is80sMode ? 'rgba(255, 0, 255, 0.15)' : 'rgba(212, 175, 55, 0.15)')
            : (is80sMode ? 'rgba(255, 0, 255, 0.05)' : 'rgba(212, 175, 55, 0.05)'),
          border: `1.5px solid ${showHelpOverlay
            ? (is80sMode ? 'rgba(255, 0, 255, 0.5)' : 'rgba(212, 175, 55, 0.5)')
            : (is80sMode ? 'rgba(255, 0, 255, 0.2)' : 'rgba(212, 175, 55, 0.2)')}`,
          color: is80sMode ? '#ff00ff' : '#d4af37',
          fontSize: '1.3rem',
          fontWeight: 'bold',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'all 0.2s ease',
          backdropFilter: 'blur(8px)',
        }}
      >
        ?
      </button>}

      <PetitionBar
        value={draft}
        onChange={setDraft}
        type={draftType}
        onTypeChange={setDraftType}
        onSend={handleSend}
        stage={stage}
        notice={notice}
        onDismissNotice={() => setNotice(null)}
        hasCandle={!!user && offerings.some((o) => o.userId === user.id)}
        isMobile={isMobileView}
      />

      {/* Sign-In Message Overlay */}
      {showAuthMessage === 'sign-in' && (
        <div 
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.85)',
            backdropFilter: 'blur(10px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
          onClick={() => setShowAuthMessage(null)}
        >
          <div 
            style={{
              background: 'rgba(20, 20, 30, 0.98)',
              border: '1px solid rgba(138, 43, 226, 0.4)',
              borderRadius: '24px',
              padding: '3rem 2.5rem',
              maxWidth: '420px',
              textAlign: 'center',
              color: '#fff',
              boxShadow: '0 0 60px rgba(138, 43, 226, 0.3)',
              position: 'relative',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close button */}
            <button
              style={{
                position: 'absolute',
                top: '1rem',
                right: '1rem',
                background: 'transparent',
                border: 'none',
                color: '#ff006e',
                fontSize: '2rem',
                fontWeight: 'bold',
                cursor: 'pointer',
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'transform 0.2s',
              }}
              onClick={() => setShowAuthMessage(null)}
              onMouseEnter={(e) => e.target.style.transform = 'scale(1.1)'}
              onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
            >
              ×
            </button>
            
            {/* Icon */}
            <div style={{ marginBottom: '1rem' }}>
              <img 
                src="/images/ILLUMIN80_TATTOO.webp" 
                alt="ILLUMIN80" 
                style={{ 
                  width: '60px', 
                  height: '60px', 
                  objectFit: 'contain',
                  filter: 'drop-shadow(0 0 20px rgba(138, 43, 226, 0.8)) drop-shadow(0 0 40px rgba(138, 43, 226, 0.5)) drop-shadow(0 0 60px rgba(138, 43, 226, 0.3))'
                }} 
              />
            </div>
            
            <h2 style={{ 
              fontSize: '1.2rem', 
              marginBottom: '0.5rem', 
              fontWeight: 'bold',
              textTransform: 'uppercase',
              letterSpacing: '2px',
              fontFamily: "'Orbitron', monospace"
            }}>
              Sign In Required
            </h2>
            <p style={{ 
              marginBottom: '2rem', 
              color: '#00f5d4',
              fontSize: '0.95rem',
              lineHeight: '1.5'
            }}>
              Please sign in to send your message. It will be waiting for you.
            </p>
            <SignInButton mode="modal" forceRedirectUrl="/illumin80">
              <button style={{
                padding: '1rem 2rem',
                background: '#fff',
                border: 'none',
                borderRadius: '50px',
                color: '#000',
                fontSize: '1rem',
                fontWeight: '600',
                cursor: 'pointer',
                width: '100%',
                fontFamily: "'Orbitron', monospace",
                letterSpacing: '1px',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => {
                e.target.style.background = 'rgba(255, 255, 255, 0.9)';
                e.target.style.transform = 'translateY(-2px)';
              }}
              onMouseLeave={(e) => {
                e.target.style.background = '#fff';
                e.target.style.transform = 'translateY(0)';
              }}
              >
                Continue →
              </button>
            </SignInButton>
          </div>
        </div>
      )}
      
    </div>
  )
}
