import React, { useMemo, useState } from 'react';
import { Clock, Heart, Search, Shield, Sparkles, Trash2, X } from 'lucide-react';
import { BUILDINGS, BuildingConfig, BuildingType, ResourceType } from '../game/config';
import { BuildingCategory7, getBuildingDef } from '../game/kingdomCatalog';
import { canAfford } from '../game/rules';
import { HudSnapshot } from '../game/main';
import { ResourceIcon } from './Icons';
import { Thumbnail3D } from './Thumbnail3D';
import { GameTooltip } from './GameTooltip';

interface BuildMenuProps {
  hud: HudSnapshot;
  onSelectBuildingType: (type: BuildingType) => void;
  onCancelQueuedBuild?: (queueId: string) => void;
  onClose: () => void;
}

type CategoryTab = 'all' | BuildingCategory7;

const CATEGORIES: Array<{ id: CategoryTab; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'economy', label: 'Economy' },
  { id: 'civic', label: 'Homes & Civic' },
  { id: 'military', label: 'Military' },
  { id: 'magic', label: 'Magic' },
  { id: 'storage', label: 'Storage' },
  { id: 'defense', label: 'Defenses' },
  { id: 'decoration', label: 'Decorations' },
];

export const BuildMenu: React.FC<BuildMenuProps> = ({
  hud,
  onSelectBuildingType,
  onCancelQueuedBuild,
  onClose,
}) => {
  const [tab, setTab] = useState<CategoryTab>('economy');
  const [search, setSearch] = useState('');
  const [onlyUnlocked, setOnlyUnlocked] = useState(false);

  const items = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (Object.values(BUILDINGS) as BuildingConfig[])
      .filter((b) => {
        if (b.type === 'town_hall') return false;
        const def = getBuildingDef(b.type);
        const cat7: BuildingCategory7 = def?.category ?? b.category;
        if (tab !== 'all' && cat7 !== tab) return false;
        if (onlyUnlocked && hud.townHallLevel < b.minTownHallLevel) return false;
        if (q && !b.name.toLowerCase().includes(q) && !b.description.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.minTownHallLevel - b.minTownHallLevel || a.name.localeCompare(b.name));
  }, [tab, search, onlyUnlocked, hud.townHallLevel]);

  return (
    <div
      role="dialog"
      aria-label="Build Menu"
      className="fixed bottom-20 left-1/2 -translate-x-1/2 z-20 w-[min(96vw,880px)] rounded-2xl border border-[#d4a145]/45 bg-[#211711]/95 p-3.5 shadow-[0_18px_48px_rgba(0,0,0,0.65)] pointer-events-auto"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setTab(c.id)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === c.id
                  ? 'bg-[#e2a944] text-[#1c130d]'
                  : 'bg-[#33241b] text-[#e6d5b8] hover:bg-[#422f23]'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close Build Menu"
          className="p-1.5 rounded-lg bg-[#33241b] text-[#e6d5b8] hover:bg-[#4a3527] cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Search & Filter Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div className="relative flex-1 min-w-[180px] max-w-xs">
          <Search className="w-3.5 h-3.5 text-[#cbb99b] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search buildings & decorations..."
            className="w-full pl-8 pr-3 py-1 rounded-lg bg-[#160f0b] border border-[#d4a145]/30 text-xs text-[#f4ebd9] placeholder-[#9c896d] focus:outline-none focus:border-[#f0c265]"
          />
        </div>
        <div className="flex items-center gap-2 text-[11px] text-[#cbb99b]">
          <button
            type="button"
            onClick={() => setOnlyUnlocked((v) => !v)}
            className={`px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer ${
              onlyUnlocked
                ? 'border-[#7be382]/60 bg-[#1e3320] text-[#b8f7bc]'
                : 'border-[#d4a145]/25 bg-[#291c14] text-[#cbb99b]'
            }`}
          >
            {onlyUnlocked ? 'Showing Unlocked' : 'All Tiers'}
          </button>
          <span className="tabular-nums">{items.length} shown</span>
        </div>
      </div>

      {/* Queued Builds Strip */}
      {hud.buildQueue.length > 0 && (
        <div className="mb-2.5 p-2 rounded-xl bg-[#18110c] border border-[#d4a145]/30 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold text-[#f0c265]">Build Queue ({hud.buildQueue.length}/6):</span>
          {hud.buildQueue.map((q) => (
            <span
              key={q.id}
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-[#2b1e16] border border-[#d4a145]/25 text-[11px] text-[#f4ebd9]"
            >
              {BUILDINGS[q.type]?.name ?? q.type}
              {onCancelQueuedBuild && (
                <button
                  type="button"
                  onClick={() => onCancelQueuedBuild(q.id)}
                  title="Cancel and refund"
                  className="text-[#f07662] hover:text-[#ff9b8b] cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </span>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[40vh] overflow-y-auto wood-scroll pr-1">
        {items.map((b) => {
          const locked = hud.townHallLevel < b.minTownHallLevel;
          const affordable = hud.creativeEnabled || canAfford(hud.resources, b.cost);
          const buildersFull = hud.busyBuilders >= hud.maxBuilders;
          const active = hud.placementMode === b.type;
          const def = getBuildingDef(b.type);

          return (
            <GameTooltip
              key={b.type}
              title={b.name}
              description={b.description}
              iconCategory="building"
              iconId={b.type}
              className="w-full"
            >
              <button
                type="button"
                disabled={locked}
                onClick={() => onSelectBuildingType(b.type)}
                className={`w-full text-left rounded-xl p-2.5 border transition-colors flex items-start gap-2.5 cursor-pointer ${
                  active
                    ? 'border-[#f0c265] bg-[#3f2c1f]'
                    : locked
                      ? 'border-[#d4a145]/15 bg-[#1b130e] text-[#9b8b72] cursor-not-allowed'
                      : 'border-[#d4a145]/30 bg-[#2b1e16] hover:border-[#f0c265]/70 hover:bg-[#36261c]'
                }`}
              >
                <div className="w-12 h-12 rounded-lg bg-[#1d140f] border border-[#d4a145]/30 flex items-center justify-center shrink-0 overflow-hidden">
                  <Thumbnail3D
                    target={{ kind: 'building', id: b.type, level: b.type === 'town_hall' ? 4 : 1 }}
                    fallbackCategory="building"
                    fallbackId={b.type}
                    alt={b.name}
                    className="w-11 h-11"
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-display text-sm font-bold text-[#f4ebd9] truncate">{b.name}</span>
                    <span className="inline-flex items-center gap-0.5 text-[11px] text-[#cbb99b] tabular-nums shrink-0">
                      <Clock className="w-3 h-3 text-[#f0c265]" />
                      {b.buildTime}s
                    </span>
                  </div>

                  {/* Picture & Number Chips */}
                  <div className="flex flex-wrap items-center gap-1.5 mt-1">
                    <span data-compact-chip="true" className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#18100c] text-[10px] text-[#e6d5b8] tabular-nums">
                      <Heart className="w-3 h-3 text-[#e8796b]" />
                      {b.maxHp[0]}
                    </span>
                    {b.produces && b.ratePerSec?.[0] ? (
                      <span data-compact-chip="true" className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#18100c] text-[10px] text-[#9ff29d] tabular-nums">
                        <ResourceIcon type={b.produces} className="w-3 h-3" />
                        +{Math.round(b.ratePerSec[0] * 60)}/m
                      </span>
                    ) : null}
                    {b.towerStats?.damage?.[0] ? (
                      <span data-compact-chip="true" className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#18100c] text-[10px] text-[#ffab78] tabular-nums">
                        <Shield className="w-3 h-3" />
                        {b.towerStats.damage[0]} DMG
                      </span>
                    ) : null}
                    {b.popCapBonus?.[0] ? (
                      <span data-compact-chip="true" className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#18100c] text-[10px] text-[#9be09c] tabular-nums">
                        <Sparkles className="w-3 h-3" />
                        +{b.popCapBonus[0]} Pop
                      </span>
                    ) : null}
                    {def?.stats.happinessBonus ? (
                      <span data-compact-chip="true" className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#18100c] text-[10px] text-[#ffd791] tabular-nums">
                        +{def.stats.happinessBonus} Joy
                      </span>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 mt-1.5">
                    {locked ? (
                      <span className="text-[11px] font-semibold text-[#e88a68]">
                        {b.minTownHallLevel === 4
                          ? 'Needs Castle (TH4)'
                          : `Needs TH Lv ${b.minTownHallLevel}`}
                      </span>
                    ) : (
                      (['food', 'wood', 'stone', 'gold'] as ResourceType[]).map((rk) => {
                        const amt = b.cost[rk];
                        if (!amt) return null;
                        const enough = hud.creativeEnabled || hud.resources[rk] >= amt;
                        return (
                          <span
                            key={rk}
                            className={`inline-flex items-center gap-0.5 text-[11px] font-semibold tabular-nums ${
                              enough ? 'text-[#f4ebd9]' : 'text-[#f07662]'
                            }`}
                          >
                            <ResourceIcon type={rk} className="w-3.5 h-3.5" />
                            {amt}
                          </span>
                        );
                      })
                    )}
                    {!locked && !affordable && (
                      <span className="text-[10px] text-[#f07662]">Low res</span>
                    )}
                    {!locked && buildersFull && (
                      <span className="text-[10px] text-[#f0c265]">Queueable</span>
                    )}
                  </div>
                </div>
              </button>
            </GameTooltip>
          );
        })}
      </div>
    </div>
  );
};
