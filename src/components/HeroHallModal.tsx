import React, { useState } from 'react';
import { Clock, Shield, Sparkles, Swords, X } from 'lucide-react';
import { HeroId } from '../game/config';
import { getAllHeroDefs } from '../game/kingdomCatalog';
import { getHeroComputedStats, getHeroUpgradeCost } from '../game/rules';
import { HudSnapshot } from '../game/main';
import { HeroPortrait, ResourceIcon } from './Icons';

interface HeroHallModalProps {
  hud: HudSnapshot;
  onUnlockOrUpgrade: (heroId: HeroId) => void;
  onClose: () => void;
}

export const HeroHallModal: React.FC<HeroHallModalProps> = ({
  hud,
  onUnlockOrUpgrade,
  onClose,
}) => {
  const [filter, setFilter] = useState<'all' | 'unlocked'>('all');
  const hasHeroHall = hud.buildings.some((b) => b.type === 'hero_hall' && b.status === 'active');
  const allHeroes = getAllHeroDefs();
  const visibleHeroes = allHeroes.filter((h) => {
    if (filter === 'all') return true;
    return Boolean(hud.heroes[h.id]?.unlocked);
  });

  return (
    <div
      role="dialog"
      aria-label="Hero Hall"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-3 sm:p-4 pointer-events-auto"
    >
      <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#d4a145]/55 bg-[#211711] p-4 sm:p-5 shadow-[0_24px_64px_rgba(0,0,0,0.85)]">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-[#d4a145]/25">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-6 h-6 text-[#f0c265]" />
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#f4ebd9]">
                Hero Hall — 10 Champions of the Kingdom
              </h2>
              <p className="text-xs text-[#cbb99b]">
                Summon and upgrade Lv 1–5 Heroes with Gold &amp; Monster Cores. Fallen heroes rest 2 minutes.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                filter === 'all' ? 'bg-[#e2a944] text-[#1c130d]' : 'bg-[#33241b] text-[#e6d5b8]'
              }`}
            >
              All ({allHeroes.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('unlocked')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                filter === 'unlocked' ? 'bg-[#e2a944] text-[#1c130d]' : 'bg-[#33241b] text-[#e6d5b8]'
              }`}
            >
              Summoned
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Hero Hall"
              className="p-1.5 rounded-lg bg-[#33241b] text-[#e6d5b8] hover:bg-[#4a3527] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {!hasHeroHall && (
          <div className="mb-4 p-3 rounded-xl bg-[#2a1c14] border border-[#e88a68]/40 text-xs text-[#ffd2be]">
            Build and complete a <strong>Hero Hall</strong> (unlocks at Castle / Town Hall Lv 4) to summon Heroes.
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {visibleHeroes.map((cfg) => {
            const heroId = cfg.id;
            const state = hud.heroes[heroId] ?? { unlocked: false, level: 1, restRemaining: 0 };
            const stats = getHeroComputedStats(heroId, state.level);
            const cost = getHeroUpgradeCost(heroId, state.unlocked, state.level);
            const affordable =
              cost !== null && hud.resources.gold >= cost.gold && hud.monsterCores >= cost.cores;
            const resting = state.unlocked && state.restRemaining > 0;
            const primary = cfg.abilities[0];
            const secondary = cfg.abilities[1];

            return (
              <div
                key={heroId}
                className="rounded-xl border border-[#d4a145]/35 bg-[#1a120d] p-3.5 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-start gap-3 mb-2">
                    <HeroPortrait heroId={heroId} className="w-14 h-14 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <h3 className="font-display text-base font-bold text-[#f4ebd9] truncate">
                          {cfg.name}
                        </h3>
                        <span className="px-2 py-0.5 rounded bg-[#33241b] border border-[#d4a145]/40 text-[11px] font-bold text-[#f0c265] tabular-nums shrink-0">
                          {state.unlocked ? `Lv ${state.level}/5` : 'Locked'}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#cbb99b]">{cfg.title}</div>
                      <div className="text-[11px] text-[#9fb2c7] mt-0.5">{cfg.role}</div>
                    </div>
                  </div>

                  <p className="text-[11px] italic text-[#bfa888] mb-2 leading-snug">
                    &ldquo;{cfg.story}&rdquo;
                  </p>

                  {/* Stats Card */}
                  <div className="grid grid-cols-2 gap-2 p-2 rounded-lg bg-[#251a13] border border-[#d4a145]/20 mb-2 text-xs">
                    <div className="flex items-center gap-1.5 text-[#f4ebd9] tabular-nums">
                      <Shield className="w-3.5 h-3.5 text-[#78b7f5]" />
                      <span>HP: {stats.maxHp}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[#f4ebd9] tabular-nums">
                      <Swords className="w-3.5 h-3.5 text-[#ff935c]" />
                      <span>ATK: {stats.attack}</span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="p-2 rounded-lg bg-[#231912] border border-[#d4a145]/20 text-[11px] text-[#e6d5b8]">
                      <div className="font-bold text-[#f0c265]">
                        Primary: {primary.name} ({primary.cooldown}s CD)
                      </div>
                      <div>{primary.summary}</div>
                      {stats.shieldReduction > 0 && (
                        <div className="text-[#8ad0ff] mt-0.5 tabular-nums">
                          Aura: -{Math.round(stats.shieldReduction * 100)}% damage taken
                        </div>
                      )}
                      {stats.fireburstDamage > 0 && (
                        <div className="text-[#ff9c5a] mt-0.5 tabular-nums">
                          Power: {stats.fireburstDamage} dmg{stats.burnDps > 0 ? ` + ${stats.burnDps}/s burn` : ''}
                        </div>
                      )}
                      {stats.healAmount > 0 && (
                        <div className="text-[#8ef5a7] mt-0.5 tabular-nums">
                          Restore: +{stats.healAmount} HP to allies
                        </div>
                      )}
                    </div>
                    {secondary && (
                      <div className="px-2 py-1.5 rounded-lg bg-[#1d140f] border border-[#d4a145]/15 text-[10px] text-[#cbb99b]">
                        <strong className="text-[#e6d5b8]">Passive/Signature ({secondary.name}):</strong>{' '}
                        {secondary.summary}
                      </div>
                    )}
                  </div>

                  {resting && (
                    <div className="mt-2 p-2 rounded-lg bg-[#2b2014] border border-[#f0c265]/40 text-xs text-[#ffe3a8] flex items-center gap-1.5 tabular-nums">
                      <Clock className="w-3.5 h-3.5 text-[#f0c265]" />
                      Resting in Hero Hall: {Math.ceil(state.restRemaining)}s remaining
                    </div>
                  )}
                </div>

                {cost ? (
                  <button
                    type="button"
                    disabled={!hasHeroHall || !affordable}
                    onClick={() => onUnlockOrUpgrade(heroId)}
                    className={`w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-between gap-2 cursor-pointer ${
                      hasHeroHall && affordable
                        ? 'bg-[#e2a944] hover:bg-[#f0be5e] text-[#1c130d]'
                        : 'bg-[#2a1e17] text-[#9b8b72] cursor-not-allowed'
                    }`}
                  >
                    <span>
                      {state.unlocked ? `Upgrade to Lv ${state.level + 1}` : `Summon ${cfg.name}`}
                    </span>
                    <span className="flex items-center gap-2 tabular-nums">
                      <span className="inline-flex items-center gap-0.5">
                        <ResourceIcon type="gold" className="w-3.5 h-3.5" />
                        {cost.gold}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#6cf0de] bg-[#142624] px-1.5 py-0.5 rounded">
                        <span className="inline-block w-2 h-2 rotate-45 bg-[#3ee0cc]" />
                        {cost.cores}
                      </span>
                    </span>
                  </button>
                ) : (
                  <div className="w-full py-2 px-3 rounded-xl bg-[#18291d] border border-[#45b884]/40 text-xs font-bold text-[#9ff2c8] text-center">
                    Maximum Level (Lv 5)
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

