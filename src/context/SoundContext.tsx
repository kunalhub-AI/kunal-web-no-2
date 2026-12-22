import React, { createContext, useContext, useState, useCallback } from 'react';
import { soundEngine } from '../lib/soundEngine';

interface SoundContextValue {
  enabled: boolean;
  volume: number;
  hadPreviousOptIn: boolean;
  toggleSound: () => void;
  enableSound: () => void;
  setVolume: (v: number) => void;
  playClick: () => void;
  playHover: () => void;
  playNavigate: () => void;
  playNotification: () => void;
  playInteraction: () => void;
  playBookingConfirm: () => void;
  playIntroSwell: () => void;
}

const SoundContext = createContext<SoundContextValue | null>(null);

export const SoundProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [enabled, setEnabled] = useState(false);
  const [volume, setVolumeState] = useState(() => soundEngine.getVolume());
  const [hadPreviousOptIn] = useState(() => soundEngine.getSavedPreference());

  const toggleSound = useCallback(() => {
    setEnabled((prev) => {
      const next = !prev;
      soundEngine.setEnabled(next);
      return next;
    });
  }, []);

  const enableSound = useCallback(() => {
    setEnabled(true);
    soundEngine.setEnabled(true);
  }, []);

  const setVolume = useCallback((v: number) => {
    setVolumeState(v);
    soundEngine.setVolume(v);
  }, []);

  const value: SoundContextValue = {
    enabled,
    volume,
    hadPreviousOptIn,
    toggleSound,
    enableSound,
    setVolume,
    playClick: () => soundEngine.playClick(),
    playHover: () => soundEngine.playHover(),
    playNavigate: () => soundEngine.playNavigate(),
    playNotification: () => soundEngine.playNotification(),
    playInteraction: () => soundEngine.playInteraction(),
    playBookingConfirm: () => soundEngine.playBookingConfirm(),
    playIntroSwell: () => soundEngine.playIntroSwell(),
  };

  return <SoundContext.Provider value={value}>{children}</SoundContext.Provider>;
};

export function useSound() {
  const ctx = useContext(SoundContext);
  if (!ctx) throw new Error('useSound must be used inside SoundProvider');
  return ctx;
}
