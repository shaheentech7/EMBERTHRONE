import React, { useMemo, useState } from 'react';
import { Bookmark, Heart, Shield, Sparkles, Swords, Trash2, X } from 'lucide-react';
import {
  BUILDINGS,
  ResourceMap,
  ResourceType,
  UNIT_COUNTER_HINT,
  UNITS,
  UnitConfig,
  UnitType,
} from '../game/config';
import {
  ARMY_FORMATIONS,
  FormationId,
  getUnitDef,
  UnitCategory8,
} from '../game/kingdomCatalog';
import { canAfford } from '../game/rules';
import { HudSnapshot } from '../game/main';
import { ResourceIcon, UnitIcon } from './Icons';
import { Thumbnail3D } from './Thumbnail3D';
import { GameTooltip } from './GameTooltip';

interface ArmyPanelProps {
  hud: HudSnapshot;
  onTrainUnit: (type: UnitType) => void;
  onSetFormation?: (formation: FormationId) => void;
  onSavePreset?: (name: string) => void;
  onDeletePreset?: (presetId: string) => void;
  onUpgradeFamily?: (family: UnitCategory8) => void;
  onClose: () => void;
}

type FamilyTab = 'all' | UnitCategory8;

const FAMILY_TABS: Array<{ id: FamilyTab; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'infantry', label: 'Infantry' },
  { id: 'ranged', label: 'Ranged' },
  { id: 'cavalry', label: 'Cavalry' },
  { id: 'siege', label: 'Siege' },
  { id: 'magic', label: 'Magic' },
  { id: 'stealth', label: 'Stealth' },
  { id: 'creature', label: 'Creatures' },
  { id: 'naval', label: 'Naval' },
];

export const ArmyPanel: React.FC<ArmyPanelProps> = ({
  hud,
  onTrainUnit,
  onSetFormation,
  onSavePreset,
  onDeletePreset,
  onUpgradeFamily,
  onClose,
}) => {
  const [familyTab, setFamilyTab] = useState<FamilyTab>('all');
  const [presetName, setPresetName] = useState('');

  const unitList = useMemo(() => {
    return (Object.values(UNITS) as UnitConfig[]).filter((u) => {
      if (familyTab === 'all') return true;
      const def = getUnitDef(u.type);
      return (def?.category ?? 'infantry') === familyTab;
    });
  }, [familyTab]);

  const hasCamp = hud.buildings.some((b) => b.type === 'army_camp' && b.status === 'active');
  const sunreachLoyal =
    hud.world.vassals.sunreach.conquered && !hud.world.vassals.sunreach.rebelled;

  const getCostForUnit = (u: UnitConfig): Partial<ResourceMap> => {
    if (u.type === 'cavalry' && sunreachLoyal) {
      const disc: Partial<ResourceMap> = {};
      for (const k of ['food', 'wood', 'stone', 'gold'] as ResourceType[]) {
        if (u.cost[k]) disc[k] = Math.round(u.cost[k]! * 0.8);
      }
      return disc;
    }
    return u.cost;
  };

  const blacksmithSum =
    hud.blacksmith.blades + hud.blacksmith.armor + hud.blacksmith.fletching + hud.blacksmith.saddle;
  const activeFamTier = familyTab !== 'all' ? (hud.unitUpgrades[familyTab] ?? 0) : null;

  return (
    <div
      role="dialog"
      aria-label="Army & Training"
      className="fixed bottom-20 left-1/2 -translate-x-1/2 z-20 w-[min(96vw,900px)] rounded-2xl border border-[#d4a145]/45 bg-[#211711]/95 p-3.5 shadow-[0_18px_48px_rgba(0,0,0,0.65)] pointer-events-auto"
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <div>
          <h2 className="font-display text-base font-bold text-[#f4ebd9]">Army &amp; Tactics</h2>
          <div className="text-xs text-[#cbb99b] tabular-nums">
            Army Camp: {hud.armyCount}/{hud.armyCap} troops · Population: {hud.popUsed}/{hud.popCap}
            {blacksmithSum > 0 && ` · Blacksmith Tiers: ${blacksmithSum}/12`}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Army Panel"
          className="p-1.5 rounded-lg bg-[#33241b] text-[#e6d5b8] hover:bg-[#4a3527] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Formations & Presets Bar */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mb-2.5">
        <div className="p-2 rounded-xl bg-[#18110c] border border-[#d4a145]/25">
          <div className="text-[10px] uppercase tracking-wider text-[#f0c265] font-semibold mb-1.5 flex items-center gap-1">
            <Shield className="w-3 h-3" /> Battle Formation
          </div>
          <div className="grid grid-cols-4 gap-1">
            {(Object.keys(ARMY_FORMATIONS) as FormationId[]).map((fid) => {
              const f = ARMY_FORMATIONS[fid];
              const active = hud.formation === fid;
              return (
                <button
                  key={fid}
                  type="button"
                  title={f.summary}
                  onClick={() => onSetFormation?.(fid)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#e2a944] text-[#1c130d] border-[#ffd88a]'
                      : 'bg-[#2a1d15] text-[#e6d5b8] border-[#d4a145]/25 hover:bg-[#3a281d]'
                  }`}
                >
                  {f.name}
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-2 rounded-xl bg-[#18110c] border border-[#d4a145]/25 flex flex-col justify-between gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] uppercase tracking-wider text-[#f0c265] font-semibold flex items-center gap-1">
              <Bookmark className="w-3 h-3" /> Army Presets ({hud.armyPresets.length}/8)
            </span>
            {onSavePreset && (
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  placeholder="Preset name..."
                  className="w-24 px-2 py-0.5 rounded bg-[#241913] border border-[#d4a145]/30 text-[11px] text-[#f4ebd9] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    onSavePreset(presetName || `Preset ${hud.armyPresets.length + 1}`);
                    setPresetName('');
                  }}
                  className="px-2 py-0.5 rounded bg-[#e2a944] text-[#1c130d] text-[11px] font-bold cursor-pointer"
                >
                  Save
                </button>
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-1">
            {hud.armyPresets.length === 0 ? (
              <span className="text-[11px] text-[#9b8b72]">Save your current garrison + formation for quick reference.</span>
            ) : (
              hud.armyPresets.map((p) => (
                <span
                  key={p.id}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#2b1e16] border border-[#d4a145]/25 text-[10px] text-[#f4ebd9]"
                >
                  <strong>{p.name}</strong> ({ARMY_FORMATIONS[p.formation].name})
                  {onDeletePreset && (
                    <button
                      type="button"
                      onClick={() => onDeletePreset(p.id)}
                      className="text-[#f07662] cursor-pointer"
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                    </button>
                  )}
                </span>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Category Tabs + Upgrade Family Button */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          {FAMILY_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFamilyTab(t.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                familyTab === t.id
                  ? 'bg-[#e2a944] text-[#1c130d]'
                  : 'bg-[#33241b] text-[#e6d5b8] hover:bg-[#422f23]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {familyTab !== 'all' && onUpgradeFamily && (
          <button
            type="button"
            onClick={() => onUpgradeFamily(familyTab)}
            className="px-2.5 py-1 rounded-lg bg-[#2e3c24] border border-[#7be382]/50 text-[11px] font-bold text-[#c9f7b8] flex items-center gap-1 cursor-pointer hover:bg-[#384a2c]"
          >
            <Sparkles className="w-3 h-3" />
            Upgrade {familyTab} ({activeFamTier}/3)
          </button>
        )}
      </div>

      <div className="mb-2 px-2.5 py-1 rounded-lg bg-[#17100b] border border-[#d4a145]/25 text-[11px] text-[#e8cf9b]">
        <strong className="text-[#f0c265]">Counter Wheel:</strong> {UNIT_COUNTER_HINT}
      </div>

      {/* Stationed Army Roster */}
      <div className="mb-2.5 p-2 rounded-xl bg-[#1a120d] border border-[#d4a145]/25">
        <div className="text-[11px] uppercase tracking-wider text-[#cbb99b] mb-1">Stationed Garrison</div>
        {hud.units.length === 0 ? (
          <div className="text-xs text-[#cbb99b]/80">
            {hasCamp
              ? 'No soldiers stationed yet. Queue troops below to defend against raids.'
              : 'Build an Army Camp first to muster and house your army.'}
          </div>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {hud.units.map((u) => (
              <div
                key={u.type}
                className="flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-[#2b1e16] border border-[#d4a145]/25"
              >
                <UnitIcon type={u.type} className="w-4 h-4" />
                <span className="text-xs font-semibold text-[#f4ebd9]">{UNITS[u.type]?.name ?? u.type}</span>
                <span className="text-xs font-bold text-[#f0c265] tabular-nums">×{u.count}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Training Queue */}
      {hud.trainingQueue.length > 0 && (
        <div className="mb-2.5 p-2 rounded-xl bg-[#271b14] border border-[#d4a145]/30">
          <div className="text-[11px] uppercase tracking-wider text-[#f0c265] mb-1">
            Training Queue ({hud.trainingQueue.length})
          </div>
          <div className="flex flex-wrap gap-2">
            {hud.trainingQueue.map((item, idx) => {
              const pct = Math.max(0, Math.min(100, ((item.total - item.remaining) / item.total) * 100));
              return (
                <div
                  key={item.id}
                  className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#1c130e] border border-[#d4a145]/25 min-w-[130px]"
                >
                  <UnitIcon type={item.unitType} className="w-4 h-4 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between text-[11px] text-[#f4ebd9] gap-2">
                      <span className="truncate">{UNITS[item.unitType]?.name ?? item.unitType}</span>
                      <span className="tabular-nums text-[#f0c265]">{Math.ceil(item.remaining)}s</span>
                    </div>
                    {idx === 0 && (
                      <div className="h-1 mt-1 rounded bg-[#3a2a1f] overflow-hidden">
                        <div className="h-full bg-[#e2a944]" style={{ width: `${pct}%` }} />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Unit Recruitment Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-[30vh] overflow-y-auto wood-scroll pr-1">
        {unitList.map((u) => {
          const trainerCfg = BUILDINGS[u.trainedAt];
          const trainerBuilt = hud.creativeEnabled || hud.buildings.some((b) => b.type === u.trainedAt && b.status === 'active');
          const effCost = getCostForUnit(u);
          const affordable = hud.creativeEnabled || canAfford(hud.resources, effCost);
          const campFull = !hasCamp || hud.armyCount >= hud.armyCap;
          const popFull = hud.popUsed + u.popUse > hud.popCap;
          const disabled = !trainerBuilt || !affordable || campFull || popFull;

          return (
            <GameTooltip
              key={u.type}
              title={u.name}
              description={u.role}
              iconCategory="unit"
              iconId={u.type}
              className="w-full"
            >
              <button
                type="button"
                onClick={() => onTrainUnit(u.type)}
                className={`w-full text-left rounded-xl p-2 border transition-colors flex items-start gap-2 cursor-pointer ${
                  disabled
                    ? 'border-[#d4a145]/15 bg-[#1b130e] text-[#9b8b72] hover:bg-[#241913]'
                    : 'border-[#d4a145]/35 bg-[#2b1e16] hover:border-[#f0c265]/80 hover:bg-[#38271d]'
                }`}
              >
                <div className="w-11 h-11 rounded-lg bg-[#160f0b] border border-[#d4a145]/25 flex items-center justify-center shrink-0 overflow-hidden">
                  <Thumbnail3D
                    target={{ kind: 'unit', id: u.type }}
                    fallbackCategory="unit"
                    fallbackId={u.type}
                    alt={u.name}
                    className="w-10 h-10"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-display text-sm font-bold text-[#f4ebd9] truncate">
                      {u.name}
                      {u.type === 'cavalry' && sunreachLoyal && (
                        <span className="ml-1 text-[10px] font-sans text-[#9ff2c8]">-20%</span>
                      )}
                    </span>
                    <span className="text-[11px] text-[#cbb99b] tabular-nums shrink-0">
                      {u.trainTime}s · {u.popUse}P
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1">
                    <span data-compact-chip="true" className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#18100c] text-[10px] text-[#e6d5b8] tabular-nums">
                      <Heart className="w-3 h-3 text-[#e8796b]" />
                      {u.hp}
                    </span>
                    <span data-compact-chip="true" className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#18100c] text-[10px] text-[#ffab78] tabular-nums">
                      <Swords className="w-3 h-3" />
                      {u.attack}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    {(['food', 'wood', 'stone', 'gold'] as ResourceType[]).map((rk) => {
                      const amt = effCost[rk];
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
                    })}
                    {!trainerBuilt && (
                      <span className="text-[10px] text-[#e88a68]">Needs {trainerCfg?.name ?? u.trainedAt}</span>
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
