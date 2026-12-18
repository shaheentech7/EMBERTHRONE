import React, { useState } from 'react';
import { ArrowRightLeft, Scale, X } from 'lucide-react';
import { ResourceType } from '../game/config';
import { HudSnapshot } from '../game/main';
import { ResourceIcon } from './Icons';

interface MarketModalProps {
  hud: HudSnapshot;
  onTrade: (from: ResourceType, to: ResourceType, amountIn: number) => void;
  onClose: () => void;
}

const RES_OPTIONS: Array<{ id: ResourceType; label: string }> = [
  { id: 'food', label: 'Food' },
  { id: 'wood', label: 'Wood' },
  { id: 'stone', label: 'Stone' },
  { id: 'gold', label: 'Gold' },
];

export const MarketModal: React.FC<MarketModalProps> = ({ hud, onTrade, onClose }) => {
  const [fromRes, setFromRes] = useState<ResourceType>('food');
  const [toRes, setToRes] = useState<ResourceType>('gold');
  const hasMarket = hud.buildings.some((b) => b.type === 'market' && b.status === 'active');

  const handleSelectFrom = (rk: ResourceType) => {
    setFromRes(rk);
    if (rk === toRes) {
      setToRes(rk === 'gold' ? 'wood' : 'gold');
    }
  };

  const handleSelectTo = (rk: ResourceType) => {
    setToRes(rk);
    if (rk === fromRes) {
      setFromRes(rk === 'food' ? 'wood' : 'food');
    }
  };

  return (
    <div
      role="dialog"
      aria-label="Royal Market"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-3 sm:p-4 pointer-events-auto"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#d4a145]/55 bg-[#211711] p-4 sm:p-5 shadow-[0_24px_64px_rgba(0,0,0,0.85)]">
        <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-[#d4a145]/25">
          <div className="flex items-center gap-2.5">
            <Scale className="w-6 h-6 text-[#f0c265]" />
            <div>
              <h2 className="font-display text-lg font-bold text-[#f4ebd9]">
                Royal Market — 2:1 Caravan Exchange
              </h2>
              <p className="text-xs text-[#cbb99b]">
                Trade any surplus resource for another at a 2:1 rate (Storage cap: {hud.storageCap}).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Market"
            className="p-1.5 rounded-lg bg-[#33241b] text-[#e6d5b8] hover:bg-[#4a3527] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!hasMarket && (
          <div className="mb-4 p-3 rounded-xl bg-[#2a1c14] border border-[#e88a68]/40 text-xs text-[#ffd2be]">
            Build an active <strong>Market</strong> (Castle Lv 4) to trade resources.
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
          <div className="p-3 rounded-xl bg-[#1a120d] border border-[#d4a145]/25">
            <div className="text-[11px] uppercase tracking-wider text-[#cbb99b] mb-2">Give (2×)</div>
            <div className="grid grid-cols-2 gap-1.5">
              {RES_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectFrom(opt.id)}
                  className={`px-2.5 py-2 rounded-lg text-xs font-semibold flex items-center justify-between cursor-pointer ${
                    fromRes === opt.id
                      ? 'bg-[#e2a944] text-[#1c130d]'
                      : 'bg-[#2a1d15] hover:bg-[#38271c] text-[#f4ebd9]'
                  }`}
                >
                  <span className="flex items-center gap-1">
                    <ResourceIcon type={opt.id} className="w-3.5 h-3.5" />
                    {opt.label}
                  </span>
                  <span className="tabular-nums opacity-85">{Math.floor(hud.resources[opt.id])}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#1a120d] border border-[#d4a145]/25">
            <div className="text-[11px] uppercase tracking-wider text-[#cbb99b] mb-2">Receive (1×)</div>
            <div className="grid grid-cols-2 gap-1.5">
              {RES_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectTo(opt.id)}
                  className={`px-2.5 py-2 rounded-lg text-xs font-semibold flex items-center justify-between cursor-pointer ${
                    toRes === opt.id
                      ? 'bg-[#4f8740] text-white'
                      : 'bg-[#2a1d15] hover:bg-[#38271c] text-[#f4ebd9]'
                  }`}
                >
                  <span className="flex items-center gap-1">
                    <ResourceIcon type={opt.id} className="w-3.5 h-3.5" />
                    {opt.label}
                  </span>
                  <span className="tabular-nums opacity-85">{Math.floor(hud.resources[opt.id])}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          {[50, 100, 200].map((amtIn) => {
            const out = amtIn / 2;
            const canDo =
              hasMarket &&
              fromRes !== toRes &&
              hud.resources[fromRes] >= amtIn &&
              hud.resources[toRes] < hud.storageCap;

            return (
              <button
                key={amtIn}
                type="button"
                disabled={!canDo}
                onClick={() => onTrade(fromRes, toRes, amtIn)}
                className={`w-full py-2.5 px-3.5 rounded-xl text-xs font-bold flex items-center justify-between cursor-pointer ${
                  canDo
                    ? 'bg-[#35261c] hover:bg-[#493426] border border-[#d4a145]/55 text-[#f4ebd9]'
                    : 'bg-[#251a13] border border-[#d4a145]/15 text-[#8f7f67] cursor-not-allowed'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  Spend {amtIn} <ResourceIcon type={fromRes} className="w-3.5 h-3.5" />
                </span>
                <ArrowRightLeft className="w-4 h-4 text-[#f0c265]" />
                <span className="inline-flex items-center gap-1.5 text-[#9ff2c8] tabular-nums">
                  Gain +{out} <ResourceIcon type={toRes} className="w-3.5 h-3.5" />
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
