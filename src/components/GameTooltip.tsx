import React, { useEffect, useRef, useState } from 'react';
import { GameIcon, GameIconCategory } from '../game/iconSet';

interface GameTooltipProps {
  title: string;
  description: string;
  iconCategory?: GameIconCategory;
  iconId?: string;
  position?: 'top' | 'bottom';
  children: React.ReactNode;
  className?: string;
}

export const GameTooltip: React.FC<GameTooltipProps> = ({
  title,
  description,
  iconCategory,
  iconId,
  position = 'top',
  children,
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const longPressTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current !== null) {
        window.clearTimeout(longPressTimerRef.current);
      }
    };
  }, []);

  const clearTimer = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  return (
    <div
      className={`relative inline-flex ${className}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
      onTouchStart={() => {
        clearTimer();
        longPressTimerRef.current = window.setTimeout(() => {
          setOpen(true);
        }, 420);
      }}
      onTouchEnd={() => {
        clearTimer();
        if (open) {
          window.setTimeout(() => setOpen(false), 1800);
        }
      }}
      onTouchCancel={() => {
        clearTimer();
        setOpen(false);
      }}
    >
      {children}

      {open && (
        <div
          role="tooltip"
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-50 w-56 rounded-xl border border-[#f0c265]/65 bg-[#1a110c]/98 p-2.5 shadow-[0_12px_32px_rgba(0,0,0,0.85)] ${
            position === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'
          }`}
        >
          <div className="flex items-start gap-2">
            {iconCategory && iconId && (
              <div className="w-7 h-7 rounded-lg bg-[#2a1d14] border border-[#d4a145]/40 flex items-center justify-center shrink-0">
                <GameIcon category={iconCategory} id={iconId} className="w-5 h-5" />
              </div>
            )}
            <div className="min-w-0">
              <div className="font-display text-xs font-bold text-[#f7ebd4] leading-tight">{title}</div>
              <div className="text-[11px] text-[#cbb99b] leading-snug mt-0.5">{description}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
