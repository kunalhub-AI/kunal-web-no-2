import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Volume2, VolumeX, ArrowRight } from 'lucide-react';
import { useSound } from '../../context/SoundContext';
import { assetUrl } from '../../lib/api';

interface CinematicIntroProps {
  onComplete: () => void;
}

/**
 * Exact frame-accurate cutoff (2.38s) right as the 3D crystal prisms sweep
 * across the golden-hour architectural tower—completely replacing the end
 * card of the source footage with our original AURELIA gold 3D brand reveal.
 */
const VIDEO_CUTOFF_SECONDS = 2.38;
const VIDEO_PLAYBACK_RATE = 0.72; // Ultra-smooth cinematic slow-motion glide (~3.3s video phase)

export const CinematicIntro: React.FC<CinematicIntroProps> = ({ onComplete }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const completedRef = useRef(false);
  const brandTriggeredRef = useRef(false);

  const [phase, setPhase] = useState<'loading' | 'video' | 'brand' | 'exiting'>('loading');
  const [progress, setProgress] = useState(0);
  const { enabled, enableSound, toggleSound, playIntroSwell, playNavigate } = useSound();

  const finishIntro = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    playNavigate();
    setPhase('exiting');
    setTimeout(() => {
      onComplete();
    }, 780);
  }, [onComplete, playNavigate]);

  const triggerBrandReveal = useCallback(() => {
    if (brandTriggeredRef.current) return;
    brandTriggeredRef.current = true;
    if (videoRef.current) {
      videoRef.current.pause();
    }
    setPhase('brand');
    setProgress(88);
    playIntroSwell();

    setTimeout(() => {
      setProgress(100);
      finishIntro();
    }, 2400);
  }, [finishIntro, playIntroSwell]);

  // Sync video mute state with user's Sound toggle (starts muted by default for instant browser autoplay)
  useEffect(() => {
    const vid = videoRef.current;
    if (vid) {
      vid.muted = !enabled;
    }
  }, [enabled]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;

    let rafId = 0;
    let fallbackTimer: ReturnType<typeof setTimeout> | null = null;

    const startPlayback = () => {
      vid.playbackRate = VIDEO_PLAYBACK_RATE;
      vid.currentTime = 0;
      vid
        .play()
        .then(() => {
          setPhase('video');
        })
        .catch(() => {
          // If autoplay is strictly blocked, transition gracefully straight to brand reveal
          triggerBrandReveal();
        });
    };

    const onCanPlay = () => {
      if (phase === 'loading') startPlayback();
    };

    const monitorFrame = () => {
      if (brandTriggeredRef.current || completedRef.current) return;
      if (vid && !vid.paused) {
        const pct = Math.min(82, Math.round((vid.currentTime / VIDEO_CUTOFF_SECONDS) * 82));
        setProgress(pct);
        if (vid.currentTime >= VIDEO_CUTOFF_SECONDS) {
          triggerBrandReveal();
          return;
        }
      }
      rafId = requestAnimationFrame(monitorFrame);
    };

    if (vid.readyState >= 2) {
      startPlayback();
    } else {
      vid.addEventListener('canplay', onCanPlay, { once: true });
    }

    rafId = requestAnimationFrame(monitorFrame);

    // Safety fallback in case video stalls on low-bandwidth mobile
    fallbackTimer = setTimeout(() => {
      if (!brandTriggeredRef.current) triggerBrandReveal();
    }, 5200);

    return () => {
      cancelAnimationFrame(rafId);
      if (fallbackTimer) clearTimeout(fallbackTimer);
      vid.removeEventListener('canplay', onCanPlay);
    };
  }, [triggerBrandReveal]);

  const handleAudioToggle = () => {
    if (!enabled) {
      enableSound();
      if (videoRef.current) videoRef.current.muted = false;
      playIntroSwell();
    } else {
      toggleSound();
      if (videoRef.current) videoRef.current.muted = true;
    }
  };

  const letters = 'AURELIA'.split('');

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 1 }}
        animate={{ opacity: phase === 'exiting' ? 0 : 1, scale: phase === 'exiting' ? 1.03 : 1 }}
        transition={{ duration: 0.78, ease: [0.22, 1, 0.36, 1] }}
        className="fixed inset-0 z-[100] bg-[#05060D] overflow-hidden select-none"
      >
        {/* Full-Screen Cinematic Uploaded Architectural Intro Video */}
        <motion.div
          animate={{
            scale: phase === 'brand' || phase === 'exiting' ? 1.12 : 1.02,
            filter:
              phase === 'brand' || phase === 'exiting'
                ? 'blur(14px) brightness(0.28)'
                : 'blur(0px) brightness(0.92)',
          }}
          transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0 w-full h-full"
        >
          <video
            ref={videoRef}
            src={assetUrl('/videos/intro.mp4')}
            playsInline
            muted
            preload="auto"
            onEnded={triggerBrandReveal}
            className="w-full h-full object-cover"
          />
        </motion.div>

        {/* Luxury Atmospheric Vignette & Warm Golden-Obsidian Tint */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 48%, rgba(201,169,110,0.06) 0%, rgba(5,6,13,0.45) 55%, rgba(5,6,13,0.88) 100%)',
          }}
        />

        {/* Subtle Golden Flash Bridge at Prism Cutoff */}
        <AnimatePresence>
          {phase === 'brand' && (
            <motion.div
              initial={{ opacity: 0.72 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.9, ease: 'easeOut' }}
              className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#070914] via-[#E5C687]/45 to-white/60"
            />
          )}
        </AnimatePresence>

        {/* Top Bar Controls: Sound ON/OFF & Skip Intro */}
        <div className="absolute top-5 left-5 right-5 z-30 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleAudioToggle}
            className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-[11px] tracking-wider uppercase border border-[#C9A96E]/40 bg-black/50 backdrop-blur-md text-[#FAF6F0] hover:border-[#C9A96E] transition-all"
          >
            {enabled ? (
              <>
                <Volume2 className="w-3.5 h-3.5 text-[#E2C792]" />
                <span>Sound On</span>
              </>
            ) : (
              <>
                <VolumeX className="w-3.5 h-3.5 text-[#E2C792]" />
                <span>Enable Audio</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={finishIntro}
            className="group inline-flex items-center gap-2 rounded-full px-5 py-2 text-[11px] tracking-[0.2em] uppercase border border-white/20 bg-black/50 backdrop-blur-md text-white/90 hover:text-[#E2C792] hover:border-[#C9A96E]/60 transition-all"
          >
            <span>Skip Intro</span>
            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
          </button>
        </div>

        {/* Subtle Persistent Brand Watermark During Video Phase */}
        <AnimatePresence>
          {phase === 'video' && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.65 }}
              className="pointer-events-none absolute bottom-12 inset-x-0 z-20 flex flex-col items-center text-center px-6"
            >
              <span className="text-[10px] sm:text-[11px] tracking-[0.44em] uppercase text-[#F6E6C2] drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)]">
                AURELIA — Luxury Real Estate &amp; Architecture OS
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Centerpiece Website Name Reveal: AURELIA */}
        <AnimatePresence>
          {(phase === 'brand' || phase === 'exiting') && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center px-6 text-center perspective-1200"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.86, rotateX: 24, y: 20 }}
                animate={{ opacity: 1, scale: 1, rotateX: 0, y: 0 }}
                transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                className="relative px-8 sm:px-14 py-9 sm:py-11 rounded-[2rem] bg-[#070914]/65 backdrop-blur-xl border border-[#C9A96E]/40 shadow-[0_32px_110px_rgba(0,0,0,0.88)] overflow-hidden"
              >
                {/* Sweeping Champagne Gold Light Beam */}
                <div className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-[#F6E6C2]/30 to-transparent animate-gold-sweep" />

                {/* Architectural Monogram Emblem */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.6 }}
                  className="w-14 h-14 mx-auto mb-4 rounded-2xl flex items-center justify-center border border-[#C9A96E]/50 bg-gradient-to-br from-[#C9A96E]/25 to-purple-600/20"
                >
                  <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none">
                    <path
                      d="M20 5L33 32H27.2L20 16.5L12.8 32H7L20 5Z"
                      stroke="#E2C792"
                      strokeWidth="2.2"
                      strokeLinejoin="round"
                    />
                    <path d="M14 25.5H26" stroke="#E2C792" strokeWidth="1.9" strokeLinecap="round" />
                    <circle cx="20" cy="11.5" r="1.6" fill="#E2C792" />
                  </svg>
                </motion.div>

                <div className="inline-flex items-center gap-3 mb-3">
                  <span className="h-[1px] w-8 bg-gradient-to-r from-transparent to-[#C9A96E]" />
                  <span className="text-[10px] tracking-[0.4em] uppercase text-[#E2C792]">
                    Welcome To
                  </span>
                  <span className="h-[1px] w-8 bg-gradient-to-l from-transparent to-[#C9A96E]" />
                </div>

                {/* Staggered 3D Letter-by-Letter Website Name Reveal */}
                <h1
                  aria-label="AURELIA"
                  className="font-serif-editorial text-5xl sm:text-7xl md:text-8xl font-medium tracking-[0.26em] pl-[0.26em] flex items-center justify-center"
                >
                  {letters.map((ch, idx) => (
                    <motion.span
                      key={idx}
                      initial={{ opacity: 0, y: 22, filter: 'blur(6px)' }}
                      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                      transition={{ duration: 0.55, delay: 0.1 + idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
                      className="text-gold-gradient inline-block"
                    >
                      {ch}
                    </motion.span>
                  ))}
                </h1>

                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.65, delay: 0.55 }}
                  className="mt-3.5 text-[11px] sm:text-xs tracking-[0.34em] uppercase text-[#FAF6F0]/80"
                >
                  Luxury Real Estate • Architecture • Interior Atelier
                </motion.p>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Sleek Architectural Bottom Progress Line */}
        <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-[3px] bg-white/10 z-30">
          <div
            className="h-full bg-gradient-to-r from-[#A855F7] via-[#C9A96E] to-[#FAF6F0] transition-all duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
