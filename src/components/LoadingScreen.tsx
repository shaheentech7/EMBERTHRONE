import React, { useEffect, useState } from 'react';
import { EmberthroneCrest } from './Icons';

const LOADING_TIPS = [
  'Spears stop Cavalry charges, Tower Shields deflect Arrows, and Fire burns Wooden Walls!',
  'Keep citizens Happy with Granaries, Taverns & Fountains for up to +20% resource production.',
  'Upgrade your Town Hall to unlock the Castle Builder, Heroes, Blacksmith & Sea Harbor.',
  'Scout the World Map first before marching — every valley hides ruins and Monster Cores.',
  'Build a Market to trade surplus Timber or Stone into Gold whenever your army needs supplies.',
];

export const LoadingScreen: React.FC = () => {
  const [tipIdx, setTipIdx] = useState(0);
  const [pct, setPct] = useState(24);

  useEffect(() => {
    const t1 = window.setInterval(() => {
      setTipIdx((i) => (i + 1) % LOADING_TIPS.length);
    }, 2400);
    const t2 = window.setInterval(() => {
      setPct((p) => (p < 92 ? p + 9 : 92));
    }, 220);
    return () => {
      window.clearInterval(t1);
      window.clearInterval(t2);
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-b from-[#171219] via-[#1c1512] to-[#120d0a] px-6 text-center select-none">
      <div className="w-full max-w-md rounded-3xl border border-[#d4a145]/45 bg-[#211711]/95 p-7 shadow-[0_28px_72px_rgba(0,0,0,0.8)]">
        <EmberthroneCrest className="w-20 h-20 mx-auto mb-3 drop-shadow-[0_8px_20px_rgba(224,106,50,0.5)] animate-pulse" />
        <h1 className="font-display text-3xl font-bold tracking-wider text-[#f7ebd4] mb-1">
          Emberthrone
        </h1>
        <p className="text-xs uppercase tracking-[0.22em] text-[#e2a944] font-semibold mb-5">
          Forging Your 3D Valley...
        </p>

        <div className="w-full h-3 rounded-full bg-[#120c09] border border-[#d4a145]/35 overflow-hidden mb-5">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${pct}%`,
              background: 'linear-gradient(90deg, #d4892a 0%, #f4c65c 50%, #ff9340 100%)',
            }}
          />
        </div>

        <p className="text-xs text-[#cbb99b] leading-relaxed min-h-[2.4rem]">
          {LOADING_TIPS[tipIdx]}
        </p>
      </div>
    </div>
  );
};
