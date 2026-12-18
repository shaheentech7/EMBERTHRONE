import React from 'react';
import { ArrowUpCircle, Hammer, Heart, Move, PackageCheck, Scale, Shield, Sparkles, Wrench, X, Zap } from 'lucide-react';
import { BUILDINGS, ResourceType } from '../game/config';
import { canAfford, getBuildingDisplayName, getUpgradeCost } from '../game/rules';
import { HudSnapshot } from '../game/main';
import { BuildingIcon, ResourceIcon } from './Icons';
import { GameTooltip } from './GameTooltip';

interface BuildingInfoCardProps {
  hud: HudSnapshot;
  onUpgrade: (id: string) => void;
  onEmpower: (id: string) => void;
  onSpeedUp: (id: string) => void;
  onMove: (id: string) => void;
  onCollect: (id: string) => void;
  onRepair: (id: string) => void;
  onOpenBuildingModal?: (modal: 'hero_hall' | 'blacksmith' | 'market') => void;
  onClose: () => void;
}

export const BuildingInfoCard: React.FC<BuildingInfoCardProps> = ({
  hud,
  onUpgrade,
  onEmpower,
  onSpeedUp,
  onMove,
  onCollect,
  onRepair,
  onOpenBuildingModal,
  onClose,
}) => {
  const b = hud.selectedBuilding;
  if (!b) return null;

  const cfg = BUILDINGS[b.type];
  const displayName = getBuildingDisplayName(b.type, b.level);
  const isTimerActive = b.status === 'constructing' || b.status === 'upgrading';
  const upInfo = getUpgradeCost(b);
  const thBlocked = b.type !== 'town_hall' && b.level >= hud.townHallLevel;
  const needsCore = upInfo?.cores ?? 0;
  const hasCores = hud.monsterCores >= needsCore;
  const canUp = upInfo && !isTimerActive && b.status === 'active' && !thBlocked && canAfford(hud.resources, upInfo.cost) && hasCores;
  const ironholdWallBonus =
    b.type === 'wall' &&
    hud.world.vassals.ironhold.conquered &&
    !hud.world.vassals.ironhold.rebelled;

  const hpPct = Math.round((b.hp / Math.max(1, b.maxHp)) * 100);
  const buffered = Math.floor(b.storedResource);

  return (
    <div
      role="region"
      aria-label={`${displayName} Info`}
      className="fixed bottom-20 right-3 sm:right-5 z-20 w-[min(92vw,340px)] rounded-2xl border border-[#d4a145]/45 bg-[#211711]/95 p-3.5 shadow-[0_16px_42px_rgba(0,0,0,0.6)] pointer-events-auto"
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-lg bg-[#1b130e] border border-[#d4a145]/35 flex items-center justify-center shrink-0">
            <BuildingIcon type={b.type} className="w-7 h-7" />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-[#f4ebd9] leading-tight">
              {displayName}
              {b.coreEmpowered && <span className="ml-1.5 text-[11px] text-[#6cf0de]">★ Core</span>}
            </h3>
            <div className="text-xs text-[#f0c265] tabular-nums">
              Level {b.level}/{cfg.maxLevel} · HP {Math.round(b.hp)}/{b.maxHp} ({hpPct}%)
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Building Info"
          className="p-1.5 rounded-lg bg-[#33241b] text-[#e6d5b8] hover:bg-[#4a3527] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <GameTooltip
        title={displayName}
        description={cfg.description}
        iconCategory="building"
        iconId={b.type}
        className="w-full mb-3"
      >
        <div className="w-full flex flex-wrap items-center gap-1.5 p-2 rounded-xl bg-[#18100c] border border-[#d4a145]/20">
          <span data-compact-chip="true" className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#271b14] text-[11px] text-[#f4ebd9] tabular-nums">
            <Heart className="w-3 h-3 text-[#e8796b]" />
            {Math.round(b.hp)}/{b.maxHp}
          </span>
          <span data-compact-chip="true" className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#271b14] text-[11px] text-[#f0c265] tabular-nums">
            Lv {b.level}/{cfg.maxLevel}
          </span>
          {cfg.produces && cfg.ratePerSec ? (
            <span data-compact-chip="true" className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#271b14] text-[11px] text-[#9ff29d] tabular-nums">
              <ResourceIcon type={cfg.produces} className="w-3.5 h-3.5" />
              +{Math.round((cfg.ratePerSec[Math.min(cfg.ratePerSec.length - 1, b.level - 1)] ?? cfg.ratePerSec[0]) * 60)}/m
            </span>
          ) : null}
          {cfg.towerStats ? (
            <span data-compact-chip="true" className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#271b14] text-[11px] text-[#ffab78] tabular-nums">
              <Shield className="w-3.5 h-3.5" />
              {cfg.towerStats.damage[Math.min(cfg.towerStats.damage.length - 1, b.level - 1)] ?? cfg.towerStats.damage[0]} DMG
            </span>
          ) : null}
          {ironholdWallBonus && (
            <span className="text-[11px] text-[#9ff2c8] font-semibold">
              +15% Vassal Wall HP
            </span>
          )}
        </div>
      </GameTooltip>

      {/* Active Construction / Upgrade Progress + Free Speed up */}
      {isTimerActive && (
        <div className="mb-3 p-2.5 rounded-xl bg-[#1a120d] border border-[#d4a145]/30">
          <div className="flex items-center justify-between text-xs text-[#f4ebd9] mb-1.5">
            <span>{b.status === 'constructing' ? 'Constructing...' : `Upgrading to Lv ${b.level + 1}...`}</span>
            <span className="tabular-nums font-semibold text-[#f0c265]">{Math.ceil(b.timerRemaining)}s</span>
          </div>
          <div className="h-1.5 rounded bg-[#36261b] overflow-hidden mb-2.5">
            <div
              className="h-full bg-[#e2a944]"
              style={{ width: `${Math.max(5, Math.min(100, ((b.timerTotal - b.timerRemaining) / Math.max(1, b.timerTotal)) * 100))}%` }}
            />
          </div>
          <button
            type="button"
            onClick={() => onSpeedUp(b.id)}
            className="w-full py-2 px-3 rounded-lg bg-[#e2a944] hover:bg-[#f0be5e] text-[#1c130d] font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5" />
            Speed Up (Free)
          </button>
        </div>
      )}

      {/* Rubble repair */}
      {b.status === 'rubble' && (
        <button
          type="button"
          onClick={() => onRepair(b.id)}
          className="w-full mb-2.5 py-2 px-3 rounded-lg bg-[#e2a944] hover:bg-[#f0be5e] text-[#1c130d] font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Wrench className="w-3.5 h-3.5" />
          Rebuild from Rubble (Free)
        </button>
      )}

      {/* Part 5 Specialty Building Actions */}
      {b.status === 'active' && onOpenBuildingModal && (b.type === 'hero_hall' || b.type === 'blacksmith' || b.type === 'market') && (
        <button
          type="button"
          onClick={() => onOpenBuildingModal(b.type as 'hero_hall' | 'blacksmith' | 'market')}
          className="w-full mb-2.5 py-2 px-3 rounded-lg bg-[#e2a944] hover:bg-[#f0be5e] text-[#1c130d] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
        >
          {b.type === 'hero_hall' && (
            <>
              <Sparkles className="w-3.5 h-3.5" />
              Open Hero Hall
            </>
          )}
          {b.type === 'blacksmith' && (
            <>
              <Hammer className="w-3.5 h-3.5" />
              Open Blacksmith Upgrades
            </>
          )}
          {b.type === 'market' && (
            <>
              <Scale className="w-3.5 h-3.5" />
              Open Market Exchange (2:1)
            </>
          )}
        </button>
      )}

      {/* Producer buffer collect */}
      {cfg.produces && b.status === 'active' && (
        <div className="mb-2.5 flex items-center justify-between p-2 rounded-xl bg-[#1a120d] border border-[#d4a145]/25">
          <div className="flex items-center gap-1.5 text-xs text-[#f4ebd9] tabular-nums">
            <ResourceIcon type={cfg.produces} className="w-4 h-4" />
            <span>Ready: {buffered}</span>
          </div>
          <button
            type="button"
            disabled={buffered <= 0}
            onClick={() => onCollect(b.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer ${
              buffered > 0
                ? 'bg-[#4f8740] hover:bg-[#5e9d4d] text-white'
                : 'bg-[#2b2019] text-[#cbb99b]/50 cursor-not-allowed'
            }`}
          >
            <PackageCheck className="w-3.5 h-3.5" />
            Collect
          </button>
        </div>
      )}

      {/* Upgrade, Empower & Move actions */}
      <div className="flex flex-col gap-2">
        {upInfo && !isTimerActive && b.status === 'active' && (
          <button
            type="button"
            onClick={() => onUpgrade(b.id)}
            className={`w-full py-2 px-3 rounded-lg border text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer ${
              canUp
                ? 'bg-[#35261c] hover:bg-[#463325] border-[#d4a145]/60 text-[#f4ebd9]'
                : 'bg-[#231912] border-[#d4a145]/20 text-[#9c8c72]'
            }`}
          >
            <span className="flex items-center gap-1.5 whitespace-nowrap">
              <ArrowUpCircle className="w-4 h-4 text-[#f0c265]" />
              {thBlocked
                ? `Needs Town Hall Lv ${b.level + 1}`
                : b.type === 'town_hall' && b.level === 3
                  ? 'Upgrade to Castle (Lv 4)'
                  : `Upgrade to Lv ${b.level + 1}`}
            </span>
            {!thBlocked && (
              <span className="flex items-center gap-1.5 tabular-nums flex-wrap justify-end">
                {(['food', 'wood', 'stone', 'gold'] as ResourceType[]).map((rk) => {
                  const amt = upInfo.cost[rk];
                  if (!amt) return null;
                  return (
                    <span key={rk} className="inline-flex items-center gap-0.5 text-[11px]">
                      <ResourceIcon type={rk} className="w-3 h-3" />
                      {amt}
                    </span>
                  );
                })}
                {needsCore > 0 && (
                  <span className={`inline-flex items-center gap-1 text-[11px] ${hasCores ? 'text-[#6cf0de]' : 'text-[#e8796b]'}`}>
                    <span className="inline-block w-2 h-2 rotate-45 bg-[#3ee0cc]" />
                    {needsCore}
                  </span>
                )}
              </span>
            )}
          </button>
        )}

        {b.status === 'active' && !b.coreEmpowered && hud.monsterCores > 0 && (
          <button
            type="button"
            onClick={() => onEmpower(b.id)}
            className="w-full py-2 px-3 rounded-lg bg-[#183834] hover:bg-[#204c46] border border-[#3ee0cc]/50 text-xs font-semibold text-[#99f6ea] flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span className="inline-block w-2.5 h-2.5 rotate-45 bg-[#3ee0cc]" />
            Empower with Monster Core (+25% HP)
          </button>
        )}

        <button
          type="button"
          onClick={() => onMove(b.id)}
          className="w-full py-2 px-3 rounded-lg bg-[#2e2017] hover:bg-[#3f2c20] border border-[#d4a145]/30 text-xs font-semibold text-[#f4ebd9] flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Move className="w-3.5 h-3.5 text-[#f0c265]" />
          Move Building
        </button>
      </div>
    </div>
  );
};
