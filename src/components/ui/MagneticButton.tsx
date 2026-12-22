import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useSound } from '../../context/SoundContext';

interface MagneticButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  strength?: number;
  className?: string;
}

export const MagneticButton: React.FC<MagneticButtonProps> = ({
  children,
  strength = 0.28,
  className = '',
  onClick,
  onMouseEnter,
  ...rest
}) => {
  const ref = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const { playHover, playClick } = useSound();

  const handleMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const y = (e.clientY - (rect.top + rect.height / 2)) * strength;
    setPos({ x, y });
  };

  return (
    <motion.button
      ref={ref}
      animate={{ x: pos.x, y: pos.y }}
      transition={{ type: 'spring', stiffness: 280, damping: 18, mass: 0.4 }}
      onMouseMove={handleMove}
      onMouseEnter={(e) => {
        playHover();
        onMouseEnter?.(e);
      }}
      onMouseLeave={() => setPos({ x: 0, y: 0 })}
      onClick={(e) => {
        playClick();
        onClick?.(e);
      }}
      className={className}
      {...(rest as Record<string, unknown>)}
    >
      {children}
    </motion.button>
  );
};
