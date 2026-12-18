import React from 'react';
import { Clock, Droplets, Flag, Flame, ShieldAlert, Trophy, Users } from 'lucide-react';
import {
  HEROES,
  HeroId,
  UNIT_COUNTER_HINT,
  UNITS,
  UnitType,
  WAR_STRATEGIES,
  WORLD_NODES,
} from '../game/config';
import { BattleTarget } from '../game/rules';
import { HudSnapshot } from '../game/main';
import { HeroPortrait, UnitIcon } from './Icons';

interface BattleHudProps {
  hud: HudSnapshot;
  onSelectDeployType: (t: UnitType) => void;
  onSelectHero: (h: HeroId) => void;
  onSelectDeployMode: () => void;
  onActivateHeroAbility: (h: HeroId) => void;
  onCallAllianceStrike: () => void;
  onRetreat: () => void;
  onFinishOverlay: () => void;
}

function getBattleTargetName(target: BattleTarget): string {
  if (target === 'defend_ironhold') return 'Ironhold Relief';
  if (target === 'defend_sunreach') return 'Sunreach Relief';
  if (target === 'eclipse_raid') return 'Ember Eclipse Vanguard';
  return WORLD_NODES[target].name;
}

export const BattleTopCard: React.FC<{
  hud: HudSnapshot;
  onRetreat: () => void;
}> = ({ hud, onRetreat }) => {
  const battle = hud.battle;
  if (!battle) return null;

  const targetName = getBattleTargetName(battle.target);
  const stratName = WAR_STRATEGIES.find((s) => s.id === battle.strategy)?.name ?? 'Direct Assault';
  const isEmpire = battle.target === 'ironhold' || battle.target === 'sunreach';
  const isVassalDefense = battle.target === 'defend_ironhold' || battle.target === 'defend_sunreach';

  const mins = Math.floor(battle.timeRemaining / 60);
  const secs = Math.floor(battle.timeRemaining % 60);
  const timeStr = `${mins}:${secs.toString().padStart(2, '0')}`;

  return (
    <div className="pointer-events-auto w-[min(95vw,690px)] rounded-2xl border border-[#d4a145]/50 bg-[#211711]/95 px-3.5 py-2 shadow-[0_14px_38px_rgba(0,0,0,0.65)] space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-display text-sm sm:text-base font-bold text-[#f4ebd9] flex items-center gap-2">
            <Flame className="w-4 h-4 text-[#ff8747]" />
            Battle of {targetName}
          </div>
          <div className="text-[11px] text-[#cbb99b]">
            Strategy: <span className="text-[#f0c265] font-semibold">{stratName}</span> · Deployed{' '}
            <span className="tabular-nums">{battle.deployedUnits.length}</span> · Defenders{' '}
            <span className="tabular-nums">{battle.defenders.filter((d) => d.state !== 'dying').length}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="px-2.5 py-1 rounded-lg bg-[#160f0b] border border-[#d4a145]/35 text-xs font-bold text-[#ffe28a] flex items-center gap-1.5 tabular-nums">
            <Clock className="w-3.5 h-3.5 text-[#f0c265]" />
            {timeStr}
          </div>
          {battle.phase === 'fighting' && (
            <button
              type="button"
              onClick={onRetreat}
              className="px-2.5 py-1 rounded-lg bg-[#4d1e18] hover:bg-[#692921] text-xs font-semibold text-[#ffd8d1] cursor-pointer"
            >
              Retreat
            </button>
          )}
        </div>
      </div>

      {/* Destruction % Meter */}
      <div className="flex items-center gap-2.5">
        <span className="text-xs font-semibold text-[#f4ebd9] whitespace-nowrap tabular-nums">
          Destruction: {battle.destructionPercent}%
        </span>
        <div className="relative flex-1 h-2.5 rounded-full bg-[#160f0b] border border-[#d4a145]/30 overflow-hidden">
          <div className="h-full bg-[#e36136]" style={{ width: `${battle.destructionPercent}%` }} />
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-[#f7d86b]"
            style={{ left: '60%' }}
            title="60% Destruction Victory Threshold"
          />
        </div>
        <span className="text-[10px] text-[#f0c265] whitespace-nowrap">
          {isEmpire
            ? battle.target === 'sunreach'
              ? '60% or Royal Palace'
              : '60% or Throne Hall'
            : isVassalDefense
              ? 'Defeat All Monsters'
              : 'Clear Lair'}
        </span>
      </div>

      {/* Sunreach Cistern & Counter-Raid Status Alerts */}
      {battle.cisternWeakTimer !== null && !battle.cisternWeakApplied && (
        <div className="px-2.5 py-1 rounded-lg bg-[#132933] border border-[#4db8e8]/50 text-[11px] text-[#9de4ff] flex items-center justify-between tabular-nums">
          <span className="flex items-center gap-1.5">
            <Droplets className="w-3.5 h-3.5 text-[#5ad0ff]" />
            Water Cistern Destroyed — Defenders weaken in
          </span>
          <span className="font-bold">{Math.ceil(battle.cisternWeakTimer)}s</span>
        </div>
      )}

      {battle.counterRaidWarningTimer > 0 && (
        <div className="px-2.5 py-1 rounded-lg bg-[#4f1b14] border border-[#ff6b47] text-[11px] font-semibold text-[#ffdcd2] flex items-center justify-between tabular-nums">
          <span>Sunreach Cavalry Counter-Raid approaching your home base! Watch Towers defending...</span>
          <span>{Math.ceil(battle.counterRaidWarningTimer)}s</span>
        </div>
      )}
    </div>
  );
};

export const BattleHud: React.FC<BattleHudProps> = ({
  hud,
  onSelectDeployType,
  onSelectHero,
  onSelectDeployMode,
  onActivateHeroAbility,
  onCallAllianceStrike,
  onFinishOverlay,
}) => {
  const battle = hud.battle;
  if (!battle) return null;

  const targetName = getBattleTargetName(battle.target);
  const isEmpire = battle.target === 'ironhold' || battle.target === 'sunreach';
  const isDefense = battle.target === 'defend_ironhold' || battle.target === 'defend_sunreach';

  // Group remaining reserve troops by type
  const reserveCounts = new Map<UnitType, number>();
  for (const r of battle.reserveRoster) {
    reserveCounts.set(r.type, (reserveCounts.get(r.type) ?? 0) + 1);
  }
  const reserveEntries = (Object.keys(UNITS) as UnitType[])
    .map((type) => ({ type, count: reserveCounts.get(type) ?? 0 }))
    .filter((e) => e.count > 0);

  return (
    <>
      {/* Hero Controls Bar (Bottom Left) when unlocked heroes are fighting */}
      {battle.phase === 'fighting' && battle.heroes.length > 0 && (
        <div
          aria-label="Hero Controls"
          className="fixed bottom-24 sm:bottom-3 left-3 z-25 flex flex-col gap-2 pointer-events-auto"
        >
          {battle.heroes.map((bh) => {
            const cfg = HEROES[bh.id];
            const isSel = battle.selectedHeroId === bh.id && hud.battleInteractionMode === 'hero';
            const cdTotal = cfg.abilityCooldown;
            const cdRem = bh.abilityCooldown;
            const cdPct = Math.max(0, Math.min(1, cdRem / cdTotal));
            const r = 14;
            const circ = 2 * Math.PI * r;
            const offset = circ * (1 - cdPct);
            const hpPct = Math.round((bh.hp / Math.max(1, bh.maxHp)) * 100);

            return (
              <div
                key={bh.id}
                className={`rounded-xl border p-2 bg-[#211711]/95 shadow-lg flex items-center gap-2 ${
                  isSel ? 'border-[#5ce8b0] ring-1 ring-[#5ce8b0]' : 'border-[#d4a145]/45'
                } ${bh.fallen ? 'opacity-60' : ''}`}
              >
                <button
                  type="button"
                  disabled={bh.fallen}
                  onClick={() => onSelectHero(bh.id)}
                  className="flex items-center gap-2 text-left cursor-pointer"
                  title="Tap Hero to command movement"
                >
                  <HeroPortrait heroId={bh.id} className="w-10 h-10 shrink-0" />
                  <div className="min-w-[82px]">
                    <div className="text-xs font-display font-bold text-[#f4ebd9] leading-tight">
                      {cfg.name}
                    </div>
                    <div className="text-[10px] text-[#f0c265] tabular-nums">
                      {bh.fallen ? 'Resting' : `Lv ${bh.level} · ${Math.round(bh.hp)} HP`}
                    </div>
                    <div className="h-1 rounded bg-[#140e0a] overflow-hidden mt-0.5">
                      <div
                        className="h-full bg-[#4fc97b]"
                        style={{ width: `${hpPct}%` }}
                      />
                    </div>
                  </div>
                </button>

                {/* Circular Ability Cooldown Button */}
                <button
                  type="button"
                  disabled={bh.fallen || cdRem > 0}
                  onClick={() => onActivateHeroAbility(bh.id)}
                  title={`${cfg.abilityName}: ${cfg.abilitySummary}`}
                  className={`relative w-11 h-11 rounded-full flex items-center justify-center border text-[10px] font-bold cursor-pointer ${
                    bh.fallen
                      ? 'bg-[#1a130e] border-[#594b3c] text-[#8f7f67] cursor-not-allowed'
                      : cdRem > 0
                        ? 'bg-[#2a1d15] border-[#d4a145]/40 text-[#f0c265]'
                        : bh.id === 'warden' || bh.id === 'sun_paladin' || bh.id === 'moon_druid'
                          ? 'bg-[#255a96] hover:bg-[#3171ba] border-[#82c6ff] text-white'
                          : 'bg-[#b83e1f] hover:bg-[#d64a27] border-[#ffae63] text-white'
                  }`}
                >
                  <svg viewBox="0 0 36 36" className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none">
                    <circle cx="18" cy="18" r={r} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="3" />
                    {cdRem > 0 && (
                      <circle
                        cx="18"
                        cy="18"
                        r={r}
                        fill="none"
                        stroke="#f0c265"
                        strokeWidth="3"
                        strokeDasharray={circ}
                        strokeDashoffset={offset}
                      />
                    )}
                  </svg>
                  <span className="relative z-10 tabular-nums">
                    {bh.fallen
                      ? 'KO'
                      : cdRem > 0
                        ? `${Math.ceil(cdRem)}s`
                        : cfg.abilityName.split(' ')[0].slice(0, 6)}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Bottom Troop Deployment Tray */}
      {battle.phase === 'fighting' && (
        <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 w-[min(96vw,600px)] rounded-2xl border border-[#d4a145]/50 bg-[#211711]/95 px-2.5 py-2 shadow-[0_14px_38px_rgba(0,0,0,0.7)] pointer-events-auto flex flex-col items-center gap-1.5">
          <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] text-[#e6d5b8]">
            {hud.battleInteractionMode === 'hero' && battle.selectedHeroId ? (
              <>
                <span className="text-[#72f5be] font-semibold">
                  Hero Command: Tap ground to move {HEROES[battle.selectedHeroId].name}
                </span>
                {reserveEntries.length > 0 && (
                  <button
                    type="button"
                    onClick={onSelectDeployMode}
                    className="px-2 py-0.5 rounded bg-[#35261c] hover:bg-[#493426] border border-[#d4a145]/40 text-[#f4ebd9] text-[10px] font-semibold cursor-pointer"
                  >
                    Switch to Deploy Troops
                  </button>
                )}
              </>
            ) : reserveEntries.length > 0 ? (
              `Tap ground ${isEmpire ? 'outside the green ring ' : ''}to deploy selected troop`
            ) : (
              'All troops deployed — select Heroes or watch your army strike!'
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {reserveEntries.map(({ type, count }) => {
              const selected = hud.battleInteractionMode === 'deploy' && hud.battleDeployType === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => onSelectDeployType(type)}
                  className={`px-2.5 py-1.5 rounded-xl border flex items-center gap-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#e2a944] text-[#1c130d] border-[#ffe39c]'
                      : 'bg-[#33241b] hover:bg-[#443024] text-[#f4ebd9] border-[#d4a145]/30'
                  }`}
                >
                  <UnitIcon type={type} className="w-5 h-5" />
                  <span>{UNITS[type].name}</span>
                  <span className="tabular-nums opacity-85">×{count}</span>
                </button>
              );
            })}

            {battle.strategy === 'alliance_strike' && !battle.allianceStrikeUsed && (
              <button
                type="button"
                onClick={onCallAllianceStrike}
                className="px-3 py-1.5 rounded-xl bg-[#276348] hover:bg-[#317d5b] border border-[#6be0ac] text-xs font-bold text-[#e6fff4] flex items-center gap-1.5 cursor-pointer"
              >
                <Users className="w-4 h-4" />
                Call Ironhold Allies
              </button>
            )}
          </div>

          <div className="text-[10px] text-[#cbb99b]/80 text-center hidden sm:block">
            {UNIT_COUNTER_HINT}
          </div>
        </div>
      )}

      {/* Slow-motion banner */}
      {battle.phase === 'slowmo' && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-30 px-5 py-2.5 rounded-2xl border border-[#f5c25b] bg-[#291a10]/95 text-sm sm:text-base font-display font-bold text-[#ffe28a] shadow-2xl pointer-events-none">
          {battle.target === 'sunreach' ? 'The Royal Palace Falls!' : 'The Throne Hall Falls!'}
        </div>
      )}

      {/* Victory / Defeat Summary Modal */}
      {(battle.phase === 'victory' || battle.phase === 'defeat') && (
        <div
          role="dialog"
          aria-label="Battle Result"
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4 pointer-events-auto"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#d4a145]/60 bg-[#211711] p-5 text-center shadow-[0_24px_64px_rgba(0,0,0,0.85)]">
            {battle.phase === 'victory' ? (
              <>
                <div className="w-14 h-14 rounded-2xl bg-[#382815] border border-[#f0c265] flex items-center justify-center mx-auto mb-3">
                  <Trophy className="w-8 h-8 text-[#f0c265]" />
                </div>
                <h2 className="font-display text-2xl font-bold text-[#ffe28a] mb-1">
                  Victory at {targetName}!
                </h2>
                <p className="text-xs text-[#cbb99b] mb-3">
                  Destruction reached {battle.destructionPercent}%
                  {battle.throneDestroyed
                    ? battle.target === 'sunreach'
                      ? ' · Royal Palace shattered!'
                      : ' · Throne Hall shattered!'
                    : ''}
                </p>

                <div className="p-3 rounded-xl bg-[#1a120d] border border-[#d4a145]/30 mb-3 text-xs text-[#f4ebd9] space-y-1">
                  <div className="font-semibold text-[#f0c265]">Spoils Earned:</div>
                  <div className="flex flex-wrap justify-center gap-3 tabular-nums">
                    <span>+{battle.rewards.gold} Gold</span>
                    <span>+{battle.rewards.food} Food</span>
                    <span>+{battle.rewards.wood} Wood</span>
                    <span>+{battle.rewards.stone} Stone</span>
                    <span className="text-[#6cf0de] font-bold">
                      +{battle.rewards.monsterCores} Monster Core{battle.rewards.monsterCores > 1 ? 's' : ''}
                    </span>
                  </div>
                </div>

                {battle.target === 'ironhold' && (
                  <div className="p-2.5 rounded-xl bg-[#162920] border border-[#45b884]/50 text-xs text-[#9ff2c8] mb-4">
                    Ironhold is now your Vassal (+15% Wall Health &amp; regular tribute)! Sunreach desert empire has appeared east on the World Map.
                  </div>
                )}
                {battle.target === 'sunreach' && (
                  <div className="p-2.5 rounded-xl bg-[#162920] border border-[#45b884]/50 text-xs text-[#9ff2c8] mb-4">
                    Sunreach is now your Vassal (-20% Cavalry cost &amp; rich tribute)! Valdris Peak has appeared on the World Map.
                  </div>
                )}
                {isDefense && (
                  <div className="p-2.5 rounded-xl bg-[#162920] border border-[#45b884]/50 text-xs text-[#9ff2c8] mb-4">
                    Vassal defended! Loyalty boosted +25 and Monster Core recovered.
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="w-14 h-14 rounded-2xl bg-[#3d1c16] border border-[#e05a47] flex items-center justify-center mx-auto mb-3">
                  <ShieldAlert className="w-8 h-8 text-[#ff8b78]" />
                </div>
                <h2 className="font-display text-2xl font-bold text-[#ffd6cf] mb-1">
                  Assault Repelled
                </h2>
                <p className="text-xs text-[#cbb99b] mb-4">
                  Surviving troops have returned to camp. Any fallen heroes rest 2 minutes in your Hero Hall before returning.
                </p>
              </>
            )}

            <button
              type="button"
              onClick={onFinishOverlay}
              className="w-full py-2.5 px-4 rounded-xl bg-[#e2a944] hover:bg-[#f0be5e] font-display text-sm font-bold text-[#1c130d] flex items-center justify-center gap-2 cursor-pointer"
            >
              <Flag className="w-4 h-4" />
              {isDefense ? 'Return to Valley' : 'Return to World Map'}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
