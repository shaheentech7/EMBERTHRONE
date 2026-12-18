import React from 'react';
import { CheckCircle2, Crown, Flame, Moon, Shield, Swords, Users, X } from 'lucide-react';
import {
  IRONHOLD_WEAK_POINTS,
  ResourceType,
  StrategyType,
  SUNREACH_WEAK_POINTS,
  WAR_STRATEGIES,
} from '../game/config';
import { canAfford } from '../game/rules';
import { HudSnapshot } from '../game/main';
import { ResourceIcon, SultanaPortrait } from './Icons';

interface WarCouncilModalProps {
  hud: HudSnapshot;
  onSelectStrategy: (strategy: StrategyType) => void;
  onSetSabotageTarget: (target: 'granary' | 'powder_store' | 'water_cistern' | 'armoury') => void;
  onStartStarve: () => void;
  onLaunchMarch: (viaBypass: boolean) => void;
  onClose: () => void;
}

const StrategyDiagramSvg: React.FC<{ strategyId: StrategyType }> = ({ strategyId }) => {
  return (
    <svg viewBox="0 0 64 40" className="w-16 h-10 rounded-lg border border-[#d4a145]/30 bg-[#140d09] shrink-0" aria-hidden="true">
      {/* Mini fortress box */}
      <rect x="34" y="8" width="22" height="24" rx="2" fill="none" stroke="#857867" strokeWidth="2.5" />
      <rect x="32" y="16" width="5" height="8" fill={strategyId === 'bribe' ? '#58cc7b' : '#965c32'} />
      {strategyId === 'night_raid' && (
        <>
          <circle cx="14" cy="11" r="4" fill="#9bc2ff" />
          <path d="M8 31 Q22 30 33 20" fill="none" stroke="#8cb6f5" strokeWidth="2" strokeDasharray="3 2" />
          <polygon points="31,17 36,19 33,24" fill="#8cb6f5" />
        </>
      )}
      {strategyId === 'sabotage' && (
        <>
          <path d="M8 29 Q20 12 43 16" fill="none" stroke="#ff8747" strokeWidth="2" strokeDasharray="3 2" />
          <circle cx="45" cy="17" r="4.5" fill="#ff5e2b" />
        </>
      )}
      {strategyId === 'siege' && (
        <>
          <path d="M8 20h21" stroke="#e6aa5c" strokeWidth="3" />
          <polygon points="27,15 34,20 27,25" fill="#e6aa5c" />
          <path d="M34 15l5 5-5 5" fill="none" stroke="#ff835e" strokeWidth="1.8" />
        </>
      )}
      {strategyId === 'bribe' && (
        <>
          <circle cx="15" cy="20" r="5" fill="#f0c265" />
          <path d="M21 20h10" stroke="#58cc7b" strokeWidth="2.2" />
          <polygon points="29,16 35,20 29,24" fill="#58cc7b" />
        </>
      )}
      {strategyId === 'starve' && (
        <>
          <circle cx="45" cy="20" r="16" fill="none" stroke="#e2a944" strokeWidth="2" strokeDasharray="3 2" />
          <path d="M9 12l8 8m0-8l-8 8" stroke="#e8796b" strokeWidth="2" />
        </>
      )}
      {strategyId === 'alliance_strike' && (
        <>
          <path d="M8 14h22" stroke="#66d4a4" strokeWidth="2.2" />
          <path d="M8 26h22" stroke="#f0c265" strokeWidth="2.2" />
          <polygon points="28,11 33,14 28,17" fill="#66d4a4" />
          <polygon points="28,23 33,26 28,29" fill="#f0c265" />
        </>
      )}
    </svg>
  );
};

export const WarCouncilModal: React.FC<WarCouncilModalProps> = ({
  hud,
  onSelectStrategy,
  onSetSabotageTarget,
  onStartStarve,
  onLaunchMarch,
  onClose,
}) => {
  const { world } = hud;
  const isSunreach = hud.activeWarCouncilTarget === 'sunreach';
  const hasSaboteur = hud.units.some((u) => u.type === 'saboteur' && u.count > 0);
  const blockerCleared = isSunreach
    ? world.clearedLairs.includes('lair_sand_wyrm')
    : world.clearedLairs.includes('lair_goblin');
  const ironholdLoyal = world.vassals.ironhold.conquered && !world.vassals.ironhold.rebelled;

  const availableStrategies = WAR_STRATEGIES.filter((s) => isSunreach || !s.sunreachOnly);
  const activeStrat =
    availableStrategies.find((s) => s.id === world.selectedStrategy) ?? availableStrategies[0];
  const weakPoints = isSunreach ? SUNREACH_WEAK_POINTS : IRONHOLD_WEAK_POINTS;

  const canLaunchSelected = (() => {
    if (hud.armyCount === 0 || world.armyMarch) return false;
    if (activeStrat.cost && !canAfford(hud.resources, activeStrat.cost)) return false;
    if (activeStrat.requiresSaboteur && !hasSaboteur) return false;
    if (activeStrat.id === 'starve' && !world.starveComplete) return false;
    if (activeStrat.id === 'alliance_strike' && !ironholdLoyal) return false;
    return true;
  })();

  return (
    <div
      role="dialog"
      aria-label="War Council"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-3 sm:p-4 pointer-events-auto"
    >
      <div className="w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-2xl border border-[#d4a145]/55 bg-[#211711] p-4 sm:p-5 shadow-[0_24px_64px_rgba(0,0,0,0.85)]">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-[#d4a145]/25">
          <div className="flex items-center gap-2.5">
            <Crown className="w-6 h-6 text-[#f0c265]" />
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#f4ebd9]">
                War Council — Siege of {isSunreach ? 'Sunreach' : 'Ironhold'}
              </h2>
              <p className="text-xs text-[#cbb99b]">
                Study the scouted layout and pick ONE battle strategy
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close War Council"
            className="p-1.5 rounded-lg bg-[#33241b] text-[#e6d5b8] hover:bg-[#4a3527] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tactical Map + Ruler Portrait & Weak Points */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
          {/* Procedural Tactical Map Table */}
          <div className="rounded-xl border border-[#b58c4b]/45 bg-[#d9c49e] p-3 text-[#2b1e14] shadow-inner">
            <div className="text-xs font-display font-bold uppercase tracking-wider text-[#54371d] mb-1.5">
              Scouted {isSunreach ? 'Sunreach' : 'Ironhold'} Blueprint
            </div>

            {isSunreach ? (
              <svg viewBox="0 0 240 160" className="w-full h-36 rounded bg-[#dfc082] border border-[#8f6c3c]/45">
                {/* Outer Desert Tents */}
                <polygon points="22,42 36,28 50,42" fill="#c75b36" stroke="#382515" />
                <polygon points="190,42 204,28 218,42" fill="#c75b36" stroke="#382515" />
                <polygon points="190,94 204,80 218,94" fill="#c75b36" stroke="#382515" />

                {/* Sandstone Courtyard Walls & South Main Gate */}
                <path d="M58 122V30h124v92" fill="none" stroke="#b08b55" strokeWidth="7" />
                <line x1="58" y1="122" x2="104" y2="122" stroke="#b08b55" strokeWidth="7" />
                <line x1="136" y1="122" x2="182" y2="122" stroke="#b08b55" strokeWidth="7" />
                <rect
                  x="105"
                  y="117"
                  width="30"
                  height="10"
                  fill={world.selectedStrategy === 'bribe' ? '#4fb565' : '#804c2b'}
                  stroke="#291a0e"
                />
                <text x="120" y="137" fontSize="7.5" textAnchor="middle" fill="#382515" fontWeight="bold">
                  Main Gate {world.selectedStrategy === 'bribe' ? '(Open)' : ''}
                </text>

                {/* Water Cistern (SW outside) */}
                <rect
                  x="14"
                  y="102"
                  width="28"
                  height="22"
                  rx="3"
                  fill={world.selectedStrategy === 'sabotage' && world.sabotageTarget === 'water_cistern' ? '#e34926' : '#3593b5'}
                  stroke="#1f2f38"
                  strokeWidth="1.5"
                />
                <text x="28" y="135" fontSize="7" textAnchor="middle" fill="#233742" fontWeight="bold">
                  Cistern
                </text>

                {/* East Wall Armoury */}
                <rect
                  x="146"
                  y="74"
                  width="26"
                  height="20"
                  rx="2"
                  fill={world.selectedStrategy === 'sabotage' && world.sabotageTarget === 'armoury' ? '#e34926' : '#a6502b'}
                  stroke="#221912"
                />
                <text x="159" y="87" fontSize="6.5" textAnchor="middle" fill="#fff">Armoury</text>

                {/* Royal Palace */}
                <circle cx="120" cy="72" r="18" fill="#e6cfa3" stroke="#d4a145" strokeWidth="2.5" />
                <circle cx="120" cy="72" r="10" fill="#e8b845" />
                <text x="120" y="75" fontSize="7.5" textAnchor="middle" fill="#291a0e" fontWeight="bold">
                  Palace
                </text>

                {/* Spike Traps */}
                <polygon points="82,138 87,130 92,138" fill="#a83424" />
                <polygon points="148,138 153,130 158,138" fill="#a83424" />
                <text x="120" y="152" fontSize="7" textAnchor="middle" fill="#8c2618" fontWeight="bold">
                  Revealed Spike Traps &amp; Hidden Archers
                </text>
              </svg>
            ) : (
              <svg viewBox="0 0 240 160" className="w-full h-36 rounded bg-[#cbb387] border border-[#8f6c3c]/45">
                <rect
                  x="14"
                  y="84"
                  width="26"
                  height="24"
                  rx="3"
                  fill={world.selectedStrategy === 'sabotage' && world.sabotageTarget === 'granary' ? '#d94d26' : '#a87d44'}
                  stroke="#382515"
                  strokeWidth="1.5"
                />
                <text x="27" y="121" fontSize="8" textAnchor="middle" fill="#382515" fontWeight="bold">
                  Granary
                </text>
                <rect x="58" y="24" width="130" height="112" fill="none" stroke="#5b5750" strokeWidth="7" />
                <rect
                  x="110"
                  y="19"
                  width="26"
                  height="10"
                  fill={world.selectedStrategy === 'bribe' ? '#4fb565' : '#804c2b'}
                  stroke="#291a0e"
                />
                <text x="123" y="14" fontSize="8" textAnchor="middle" fill="#382515" fontWeight="bold">
                  N. Gate {world.selectedStrategy === 'bribe' ? '(Open)' : ''}
                </text>
                <rect x="183" y="68" width="10" height="24" fill="#804c2b" stroke="#291a0e" />
                <text x="214" y="83" fontSize="8" textAnchor="middle" fill="#382515" fontWeight="bold">
                  E. Gate
                </text>
                <rect x="110" y="131" width="26" height="10" fill="#804c2b" stroke="#291a0e" />
                <text x="123" y="153" fontSize="8" textAnchor="middle" fill="#382515" fontWeight="bold">
                  S. Gate
                </text>
                <circle cx="82" cy="46" r="8" fill="#46688a" stroke="#1e2d3b" strokeWidth="1.5" />
                <circle cx="164" cy="112" r="8" fill="#46688a" stroke="#1e2d3b" strokeWidth="1.5" />
                <rect x="74" y="96" width="28" height="20" rx="2" fill="#496885" stroke="#221912" />
                <text x="88" y="109" fontSize="7" textAnchor="middle" fill="#f7ebd4">Barracks</text>
                <rect
                  x="150"
                  y="40"
                  width="26"
                  height="20"
                  rx="2"
                  fill={world.selectedStrategy === 'sabotage' && world.sabotageTarget === 'powder_store' ? '#e34926' : '#9c3626'}
                  stroke="#221912"
                />
                <text x="163" y="53" fontSize="7" textAnchor="middle" fill="#fff">Powder</text>
                <rect x="107" y="63" width="32" height="34" rx="3" fill="#32506e" stroke="#f0c265" strokeWidth="2" />
                <text x="123" y="83" fontSize="8" textAnchor="middle" fill="#ffe28a" fontWeight="bold">
                  Throne
                </text>
              </svg>
            )}
          </div>

          {/* Ruler Portrait & 3 Weak Points */}
          <div className="rounded-xl border border-[#d4a145]/30 bg-[#1a120d] p-3 flex flex-col justify-between gap-2">
            <div className="flex items-center gap-3">
              {isSunreach ? (
                <SultanaPortrait className="w-14 h-14 shrink-0" />
              ) : (
                <svg viewBox="0 0 64 64" className="w-14 h-14 rounded-xl border border-[#d4a145]/50 bg-[#253140] shrink-0" aria-hidden="true">
                  <path d="M12 64c2-15 10-21 20-21s18 6 20 21z" fill="#485c75" stroke="#1b2430" strokeWidth="2" />
                  <circle cx="32" cy="28" r="12" fill="#dfb391" stroke="#241913" strokeWidth="1.5" />
                  <path d="M19 23l13-11 13 11-4 4H23z" fill="#9aa4ad" stroke="#241913" strokeWidth="1.5" />
                  <path d="M23 13l4-5 5 4 5-4 4 5" fill="#e5b84b" stroke="#241913" strokeWidth="1.2" />
                  <path d="M26 27h4M34 27h4" stroke="#241913" strokeWidth="1.8" strokeLinecap="round" />
                  <path d="M24 34c4 4 12 4 16 0l-3 9H27z" fill="#594a42" />
                </svg>
              )}
              <div>
                <div className="font-display text-sm font-bold text-[#f4ebd9]">
                  {isSunreach ? 'Sultana Zahra of Sunreach' : 'Lord Cassian of Ironhold'}
                </div>
                <div className="text-[11px] text-[#9cb8d9]">
                  {isSunreach
                    ? 'Trait: Cunning & Aggressive — Traps, fast cavalry & counter-raids'
                    : 'Trait: Proud & Defensive — Thick walls, slow to adapt'}
                </div>
              </div>
            </div>

            <div className="space-y-1">
              {weakPoints.map((wp) => (
                <div key={wp.id} className="text-[11px] text-[#e6d5b8] flex items-start gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#58cc7b] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#f0c265]">{wp.title}:</strong> {wp.detail}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Battle Strategies */}
        <div className="text-xs font-display font-bold text-[#f0c265] mb-2">
          Select One Main Strategy
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4">
          {availableStrategies.map((s) => {
            const selected = activeStrat.id === s.id;
            const affordable = !s.cost || canAfford(hud.resources, s.cost);
            const sabOk = !s.requiresSaboteur || hasSaboteur;
            const allyOk = s.id !== 'alliance_strike' || ironholdLoyal;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onSelectStrategy(s.id)}
                className={`p-2.5 rounded-xl border text-left cursor-pointer flex items-center gap-2.5 ${
                  selected
                    ? 'bg-[#3b2919] border-[#f0c265] ring-1 ring-[#f0c265] shadow-md'
                    : 'bg-[#1a120d] hover:bg-[#271b13] border-[#d4a145]/25'
                }`}
              >
                <StrategyDiagramSvg strategyId={s.id} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <span className="font-display text-sm font-bold text-[#f4ebd9] flex items-center gap-1.5">
                      {s.id === 'night_raid' && <Moon className="w-3.5 h-3.5 text-[#8cb6f5]" />}
                      {s.id === 'sabotage' && <Flame className="w-3.5 h-3.5 text-[#ff8747]" />}
                      {s.id === 'siege' && <Shield className="w-3.5 h-3.5 text-[#e6aa5c]" />}
                      {s.id === 'alliance_strike' && <Users className="w-3.5 h-3.5 text-[#66d4a4]" />}
                      {s.name}
                      {selected && (
                        <span className="text-[10px] font-sans uppercase tracking-wide px-1.5 py-0.5 rounded bg-[#e2a944] text-[#1c130d]">
                          Active
                        </span>
                      )}
                    </span>
                    {s.cost && (
                      <span className={`flex items-center gap-1.5 text-[11px] tabular-nums ${affordable ? 'text-[#f0c265]' : 'text-[#e87564]'}`}>
                        {(['food', 'wood', 'stone', 'gold'] as ResourceType[]).map((rk) => {
                          const v = s.cost![rk];
                          if (!v) return null;
                          return (
                            <span key={rk} className="inline-flex items-center gap-0.5">
                              <ResourceIcon type={rk} className="w-3 h-3" />
                              {v}
                            </span>
                          );
                        })}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[#cbb99b] leading-snug">{s.effectSummary}</div>
                  {s.requiresSaboteur && !sabOk && (
                    <div className="text-[10px] text-[#ff8a78] mt-1">Requires 1 trained Saboteur (Spy Tent)</div>
                  )}
                  {s.id === 'alliance_strike' && !allyOk && (
                    <div className="text-[10px] text-[#ff8a78] mt-1">Requires Ironhold as a loyal Vassal</div>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Sub-controls for Sabotage or Starve */}
        {activeStrat.id === 'sabotage' && (
          <div className="mb-4 p-3 rounded-xl bg-[#2a1a13] border border-[#ff8747]/45 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#ffd9be]">Choose Saboteur Target:</span>
            <div className="flex flex-wrap gap-2">
              {isSunreach ? (
                <>
                  <button
                    type="button"
                    onClick={() => onSetSabotageTarget('water_cistern')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      world.sabotageTarget === 'water_cistern'
                        ? 'bg-[#e2a944] text-[#1c130d]'
                        : 'bg-[#1a120d] text-[#e6d5b8] border border-[#d4a145]/30'
                    }`}
                  >
                    Break Water Cistern (Dehydrates after 60s)
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetSabotageTarget('armoury')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      world.sabotageTarget === 'armoury'
                        ? 'bg-[#e2a944] text-[#1c130d]'
                        : 'bg-[#1a120d] text-[#e6d5b8] border border-[#d4a145]/30'
                    }`}
                  >
                    Burn East Armoury (Halts Reinforcements)
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onSetSabotageTarget('granary')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      world.sabotageTarget === 'granary'
                        ? 'bg-[#e2a944] text-[#1c130d]'
                        : 'bg-[#1a120d] text-[#e6d5b8] border border-[#d4a145]/30'
                    }`}
                  >
                    Burn Granary (-35% Guard HP)
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetSabotageTarget('powder_store')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      world.sabotageTarget === 'powder_store'
                        ? 'bg-[#e2a944] text-[#1c130d]'
                        : 'bg-[#1a120d] text-[#e6d5b8] border border-[#d4a145]/30'
                    }`}
                  >
                    Detonate Powder Store (Blasts Towers)
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {activeStrat.id === 'starve' && (
          <div className="mb-4 p-3 rounded-xl bg-[#292014] border border-[#d4a145]/45 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-[#ffe3a8]">
              {world.starveComplete
                ? 'Blockade complete! Enemy defenses & HP are slashed by 40%.'
                : world.starveRemaining > 0
                  ? `Blockade active — ${Math.ceil(world.starveRemaining)}s remaining...`
                  : `Cut ${isSunreach ? 'Sunreach' : 'Ironhold'} supply roads for 75s before marching.`}
            </span>
            {!world.starveComplete && world.starveRemaining <= 0 && (
              <button
                type="button"
                onClick={onStartStarve}
                className="px-3.5 py-1.5 rounded-lg bg-[#e2a944] hover:bg-[#f0be5e] text-xs font-bold text-[#1c130d] cursor-pointer"
              >
                Begin Blockade (75s)
              </button>
            )}
          </div>
        )}

        {/* Footer Launch Controls */}
        <div className="pt-3 border-t border-[#d4a145]/25 flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs text-[#cbb99b]">
            Army Ready: <strong className="text-[#f4ebd9] tabular-nums">{hud.armyCount}</strong> troops
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {!blockerCleared && (
              <button
                type="button"
                disabled={!canLaunchSelected}
                onClick={() => onLaunchMarch(true)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                  canLaunchSelected
                    ? 'bg-[#35261c] hover:bg-[#473326] border border-[#d4a145]/45 text-[#f4ebd9]'
                    : 'bg-[#261c16] text-[#8b7b65] cursor-not-allowed'
                }`}
              >
                {isSunreach ? 'March High Canyon Road' : 'March via Bypass Road'}
              </button>
            )}
            <button
              type="button"
              disabled={!canLaunchSelected}
              onClick={() => onLaunchMarch(false)}
              className={`px-4 py-2 rounded-xl font-display text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer ${
                canLaunchSelected
                  ? 'bg-[#b83f2e] hover:bg-[#cf4c39] text-white shadow-lg'
                  : 'bg-[#2b1d17] text-[#8b7b65] cursor-not-allowed'
              }`}
            >
              <Swords className="w-4 h-4" />
              {blockerCleared
                ? `March on ${isSunreach ? 'Sunreach' : 'Ironhold'}!`
                : 'March Direct Road'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
