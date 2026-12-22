import React from 'react';

interface BrandLogoProps {
  variant?: 'gold' | 'purple' | 'dark';
  compact?: boolean;
  subtitle?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'gold',
  compact = false,
  subtitle,
}) => {
  const accent =
    variant === 'purple' ? '#A855F7' : variant === 'dark' ? '#1A161D' : '#C9A96E';
  const textCol = variant === 'dark' ? 'text-[#141118]' : 'text-[#FAF6F0]';

  return (
    <div className="inline-flex items-center gap-3 select-none">
      <div
        className="relative w-10 h-10 rounded-xl flex items-center justify-center shrink-0 overflow-hidden"
        style={{
          background:
            variant === 'purple'
              ? 'linear-gradient(135deg, rgba(168,85,247,0.22), rgba(201,169,110,0.12))'
              : variant === 'dark'
              ? 'linear-gradient(135deg, rgba(20,17,24,0.08), rgba(201,169,110,0.22))'
              : 'linear-gradient(135deg, rgba(201,169,110,0.22), rgba(168,85,247,0.12))',
          border: `1px solid ${accent}4D`,
        }}
      >
        <svg viewBox="0 0 40 40" className="w-6 h-6" fill="none">
          <path
            d="M20 5L33 32H27.2L20 16.5L12.8 32H7L20 5Z"
            stroke={accent}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path d="M14 25.5H26" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="20" cy="11.5" r="1.5" fill={accent} />
        </svg>
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span
            className={`font-serif-editorial tracking-[0.26em] text-xl font-semibold ${textCol}`}
          >
            AURELIA
          </span>
          {subtitle && (
            <span
              className="text-[9px] tracking-[0.28em] uppercase mt-1 opacity-65"
              style={{ color: variant === 'dark' ? '#4A423A' : '#E2C792' }}
            >
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
