import React, { useState, useRef, useEffect } from 'react';
import { Volume2, VolumeX, SlidersHorizontal } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSound } from '../../context/SoundContext';

interface SoundControlProps {
  compact?: boolean;
  tone?: 'gold' | 'purple';
}

export const SoundControl: React.FC<SoundControlProps> = ({ compact = false, tone = 'gold' }) => {
  const { enabled, volume, toggleSound, setVolume } = useSound();
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const accentColor = tone === 'purple' ? '#A855F7' : '#C9A96E';

  return (
    <div ref={wrapperRef} className="relative inline-flex items-center gap-1.5">
      <button
        type="button"
        onClick={toggleSound}
        title={enabled ? 'Mute architectural soundscape' : 'Enable architectural soundscape'}
        className="group inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium transition-all border border-white/12 bg-white/[0.04] hover:bg-white/[0.09] text-[#FAF6F0]"
      >
        {enabled ? (
          <Volume2 className="w-3.5 h-3.5" style={{ color: accentColor }} />
        ) : (
          <VolumeX className="w-3.5 h-3.5 text-white/55" />
        )}
        {!compact && (
          <span className="tracking-wider uppercase text-[10px]">
            {enabled ? 'Sound On' : 'Sound Off'}
          </span>
        )}
        {enabled && (
          <span className="flex items-end gap-[2px] h-3 ml-0.5" aria-hidden>
            {[0.6, 1, 0.45].map((h, idx) => (
              <motion.span
                key={idx}
                className="w-[2px] rounded-full"
                style={{ backgroundColor: accentColor }}
                animate={{ height: [`${h * 40}%`, `${Math.min(100, h * 100)}%`, `${h * 35}%`] }}
                transition={{ duration: 0.9 + idx * 0.2, repeat: Infinity, ease: 'easeInOut' }}
              />
            ))}
          </span>
        )}
      </button>

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Volume controls"
        className="w-7 h-7 rounded-full flex items-center justify-center border border-white/10 bg-white/[0.04] hover:bg-white/[0.1] text-white/65 hover:text-white transition-colors"
      >
        <SlidersHorizontal className="w-3.5 h-3.5" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.95 }}
            className="absolute right-0 top-10 z-50 w-56 glass-dark rounded-2xl p-4 shadow-2xl border border-white/12"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] uppercase tracking-[0.18em] text-[#E2C792]">
                Acoustic Ambience
              </span>
              <span className="font-mono-tech text-[11px] text-white/70">
                {Math.round(volume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="w-full accent-[#C9A96E] cursor-pointer"
              aria-label="Master sound volume"
            />
            <p className="text-[11px] text-white/50 mt-2 leading-relaxed">
              Silent by default. Toggle audio to unlock ambient architectural sound and UI harmonics.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
