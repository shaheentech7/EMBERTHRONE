import React from 'react';
import { Crown, Gift, PackageCheck, ShieldAlert, Swords, X } from 'lucide-react';
import { ENEMIES, VASSALS_CONFIG, VassalId } from '../game/config';
import { HudSnapshot } from '../game/main';
import { ResourceIcon, SultanaPortrait } from './Icons';

interface VassalsModalProps {
  hud: HudSnapshot;
  onCollectChest: () => void;
  onSendGift: (id: VassalId) => void;
  onDefendVassal: (id: VassalId) => void;
  onClose: () => void;
}

export const VassalsModal: React.FC<VassalsModalProps> = ({
  hud,
  onCollectChest,
  onSendGift,
  onDefendVassal,
  onClose,
}) => {
  const { pendingTribute } = hud;
  const pendingTotal =
    Math.floor(pendingTribute.gold) +
    Math.floor(pendingTribute.food) +
    Math.floor(pendingTribute.stone) +
    Math.floor(pendingTribute.wood);

  return (
    <div
      role="dialog"
      aria-label="Vassals & Tribute"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-3 sm:p-4 pointer-events-auto"
    >
      <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl border border-[#d4a145]/55 bg-[#211711] p-4 sm:p-5 shadow-[0_24px_64px_rgba(0,0,0,0.85)]">
        <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-[#d4a145]/25">
          <div className="flex items-center gap-2.5">
            <Crown className="w-6 h-6 text-[#f0c265]" />
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#f4ebd9]">
                Vassal Realms &amp; Tribute
              </h2>
              <p className="text-xs text-[#cbb99b]">
                Collect tribute from your Treasure Chest, keep Loyalty high, and defend vassals from monster raids.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Vassals"
            className="p-1.5 rounded-lg bg-[#33241b] text-[#e6d5b8] hover:bg-[#4a3527] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Shared Castle Tribute Chest Summary */}
        <div className="mb-4 p-3 rounded-xl bg-[#1a120d] border border-[#f0c265]/40 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-display font-bold text-[#f0c265]">Castle Tribute Chest</div>
            <div className="text-xs text-[#e6d5b8] tabular-nums mt-0.5">
              {pendingTotal > 0 ? (
                <span className="flex flex-wrap items-center gap-3">
                  <span>{Math.floor(pendingTribute.gold)} Gold</span>
                  <span>{Math.floor(pendingTribute.food)} Food</span>
                  <span>{Math.floor(pendingTribute.stone)} Stone</span>
                </span>
              ) : (
                'Chest is empty — conquered vassals deliver tribute every 2 minutes.'
              )}
            </div>
          </div>
          <button
            type="button"
            disabled={pendingTotal <= 0}
            onClick={onCollectChest}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              pendingTotal > 0
                ? 'bg-[#e2a944] hover:bg-[#f0be5e] text-[#1c130d]'
                : 'bg-[#2a1e17] text-[#9b8b72] cursor-not-allowed'
            }`}
          >
            <PackageCheck className="w-4 h-4" />
            Collect Tribute
          </button>
        </div>

        {/* Vassal Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {(['ironhold', 'sunreach'] as VassalId[]).map((vid) => {
            const cfg = VASSALS_CONFIG[vid];
            const v = hud.world.vassals[vid];
            const loyaltyPct = Math.max(0, Math.min(100, Math.round(v.loyalty)));
            const loyal = v.conquered && !v.rebelled;
            const barColor =
              loyaltyPct >= 65 ? '#48b878' : loyaltyPct >= 30 ? '#e5a83c' : '#e0533c';

            return (
              <div
                key={vid}
                className="rounded-xl border border-[#d4a145]/35 bg-[#1a120d] p-3.5 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-3 mb-2.5">
                    {vid === 'ironhold' ? (
                      <svg viewBox="0 0 64 64" className="w-12 h-12 rounded-xl border border-[#d4a145]/50 bg-[#253140] shrink-0" aria-hidden="true">
                        <path d="M12 64c2-15 10-21 20-21s18 6 20 21z" fill="#485c75" stroke="#1b2430" strokeWidth="2" />
                        <circle cx="32" cy="28" r="12" fill="#dfb391" stroke="#241913" strokeWidth="1.5" />
                        <path d="M19 23l13-11 13 11-4 4H23z" fill="#9aa4ad" stroke="#241913" strokeWidth="1.5" />
                        <path d="M23 13l4-5 5 4 5-4 4 5" fill="#e5b84b" stroke="#241913" strokeWidth="1.2" />
                      </svg>
                    ) : (
                      <SultanaPortrait className="w-12 h-12 shrink-0" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <h3 className="font-display text-base font-bold text-[#f4ebd9]">{cfg.name}</h3>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                            loyal
                              ? 'bg-[#173326] text-[#92f2c3]'
                              : v.rebelled
                                ? 'bg-[#4d1e18] text-[#ffb6aa]'
                                : 'bg-[#2a1f18] text-[#cbb99b]'
                          }`}
                        >
                          {loyal ? 'Vassal' : v.rebelled ? 'Rebelled' : 'Unconquered'}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#cbb99b]">Ruler: {cfg.ruler}</div>
                    </div>
                  </div>

                  <div className="p-2 rounded-lg bg-[#241a13] border border-[#d4a145]/20 text-[11px] text-[#e6d5b8] mb-2.5">
                    <span className="text-[#f0c265] font-semibold">Vassal Bonus:</span> {cfg.bonusLabel}
                  </div>

                  {loyal ? (
                    <>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-[#f4ebd9] font-semibold">{v.statusMessage}</span>
                        <span className="text-[#f0c265] font-bold tabular-nums">{loyaltyPct}/100</span>
                      </div>
                      <div className="h-2 rounded-full bg-[#2b1e16] overflow-hidden mb-2">
                        <div
                          className="h-full transition-all"
                          style={{ width: `${loyaltyPct}%`, backgroundColor: barColor }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-[#cbb99b] tabular-nums mb-2">
                        <span>Next tribute: {Math.ceil(v.tributeTimer)}s</span>
                        <span>+{cfg.tributeGold}G · +{cfg.tributeFood}F · +{cfg.tributeStone}S</span>
                      </div>
                    </>
                  ) : (
                    <div className="p-2.5 rounded-lg bg-[#281c15] text-xs text-[#cbb99b] leading-snug">
                      {v.rebelled
                        ? `${cfg.name} rebelled after Loyalty fell to 0! March from the World Map to reconquer them.`
                        : `Conquer ${cfg.name} from the World Map to claim regular tribute & their kingdom bonus.`}
                    </div>
                  )}
                </div>

                {loyal && (
                  <div className="flex flex-col gap-2">
                    {v.monsterThreat.active && (
                      <button
                        type="button"
                        disabled={hud.armyCount === 0}
                        onClick={() => onDefendVassal(vid)}
                        className={`w-full py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-between gap-2 cursor-pointer ${
                          hud.armyCount > 0
                            ? 'bg-[#c4422d] hover:bg-[#db4e37] text-white'
                            : 'bg-[#361c17] text-[#bfa59e] cursor-not-allowed'
                        }`}
                      >
                        <span className="flex items-center gap-1.5">
                          <ShieldAlert className="w-4 h-4" />
                          Defend vs {ENEMIES[v.monsterThreat.enemyType].name}
                        </span>
                        <span className="tabular-nums flex items-center gap-1">
                          <Swords className="w-3.5 h-3.5" />
                          {Math.ceil(v.monsterThreat.timeRemaining)}s
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={hud.resources.gold < cfg.giftGoldCost || loyaltyPct >= 100}
                      onClick={() => onSendGift(vid)}
                      className={`w-full py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-between gap-2 cursor-pointer ${
                        hud.resources.gold >= cfg.giftGoldCost && loyaltyPct < 100
                          ? 'bg-[#35261c] hover:bg-[#493426] border border-[#d4a145]/50 text-[#f4ebd9]'
                          : 'bg-[#251a13] border border-[#d4a145]/15 text-[#9b8b72] cursor-not-allowed'
                      }`}
                    >
                      <span className="flex items-center gap-1.5">
                        <Gift className="w-3.5 h-3.5 text-[#f0c265]" />
                        Send Gift (+{cfg.giftLoyaltyGain} Loyalty)
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums text-[#f0c265]">
                        <ResourceIcon type="gold" className="w-3.5 h-3.5" />
                        {cfg.giftGoldCost}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
