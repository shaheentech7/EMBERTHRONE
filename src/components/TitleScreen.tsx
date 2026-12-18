import React from 'react';
import { EmberthroneCrest } from './Icons';

interface TitleScreenProps {
  hasSave: boolean;
  onStart: () => void;
  onReset: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({ hasSave, onStart, onReset }) => {
  return (
    <div
      className="fixed inset-0 z-30 flex flex-col justify-between py-6 sm:py-10 px-5 sm:px-12 pointer-events-none"
      style={{
        background:
          'linear-gradient(90deg, rgba(18, 12, 9, 0.86) 0%, rgba(18, 12, 9, 0.55) 45%, rgba(18, 12, 9, 0.12) 100%)',
      }}
    >
      <div className="h-2" />

      <div className="pointer-events-auto flex flex-col items-start text-left max-w-md px-7 py-7 rounded-2xl border border-[#d4a145]/45 bg-[#1e1510]/92 shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
        <EmberthroneCrest className="w-16 h-16 mb-3 drop-shadow-[0_6px_16px_rgba(224,106,50,0.45)]" />

        <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-wide text-[#f7ebd4] mb-2">
          Emberthrone
        </h1>
        <p className="text-sm sm:text-base text-[#cbb99b] mb-6 leading-relaxed">
          Forge a valley settlement from a humble hamlet, raise stone battlements, and muster an army to hold back the wilds.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="px-7 py-3 rounded-xl font-display text-lg font-bold tracking-wide text-[#1c130d] bg-[#e2a944] hover:bg-[#f0be5e] active:scale-[0.98] transition-all shadow-[0_6px_22px_rgba(226,169,68,0.4)] cursor-pointer whitespace-nowrap"
          >
            {hasSave ? 'Continue Empire' : 'Enter the Valley'}
          </button>

          {hasSave && (
            <button
              type="button"
              onClick={onReset}
              className="px-5 py-3 rounded-xl text-sm font-semibold text-[#f4ebd9] bg-[#33241b] hover:bg-[#463125] border border-[#d4a145]/35 transition-colors cursor-pointer whitespace-nowrap"
            >
              Reset Game
            </button>
          )}
        </div>
      </div>

      <p className="text-xs sm:text-sm text-[#e6d5b8]/90 tracking-wide">
        WASD or Drag to Pan · Scroll or Pinch to Zoom · Right-Drag to Orbit · Click to Build
      </p>
    </div>
  );
};
