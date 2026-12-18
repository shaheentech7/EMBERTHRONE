import React from 'react';
import { ArrowLeft, Compass, Eye, Flag, MapPin, PackageCheck, ShieldAlert, Swords, X } from 'lucide-react';
import {
  IRONHOLD_WEAK_POINTS,
  SUNREACH_WEAK_POINTS,
  WAR_STRATEGIES,
  WORLD_NODES,
  WorldNodeId,
} from '../game/config';
import { isWorldNodeRevealed } from '../game/rules';
import { HudSnapshot } from '../game/main';

interface WorldMapOverlayProps {
  hud: HudSnapshot;
  onReturnToBase: () => void;
  onSelectNode: (id: WorldNodeId | null) => void;
  onScoutNode: (id: WorldNodeId) => void;
  onLootRuins: (id: WorldNodeId) => void;
  onMarchToNode: (id: WorldNodeId, viaBypass: boolean) => void;
  onOpenWarCouncil: (target: 'ironhold' | 'sunreach') => void;
}

const NODE_LIST: WorldNodeId[] = [
  'ruins_west',
  'lair_goblin',
  'ruins_north',
  'lair_frost_wolves',
  'lair_troll',
  'ironhold',
  'lair_sand_wyrm',
  'sunreach',
  'next_empire',
];

export const WorldMapOverlay: React.FC<WorldMapOverlayProps> = ({
  hud,
  onReturnToBase,
  onSelectNode,
  onScoutNode,
  onLootRuins,
  onMarchToNode,
  onOpenWarCouncil,
}) => {
  const { world } = hud;
  const selected = hud.selectedWorldNode ? WORLD_NODES[hud.selectedWorldNode] : null;
  const goblinCleared = world.clearedLairs.includes('lair_goblin');
  const wyrmCleared = world.clearedLairs.includes('lair_sand_wyrm');
  const activeStrat = WAR_STRATEGIES.find((s) => s.id === world.selectedStrategy);

  return (
    <>
      {/* Compact World Map Icon Legend */}
      <aside
        aria-label="World Map Legend"
        className="fixed top-20 sm:top-24 right-3 z-20 hidden md:flex items-center gap-3 px-3 py-1.5 rounded-xl border border-[#d4a145]/40 bg-[#211711]/92 text-[11px] text-[#e6d5b8] shadow-lg pointer-events-auto"
      >
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-[#e2a944] ring-1 ring-white/40" /> Base
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rotate-45 bg-[#cbb26b]" /> Ruins
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#d95340]" /> Lair
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#6289b8]" /> Empire
        </span>
        <span className="inline-flex items-center gap-1 text-[#8bf5e8]">
          <span className="w-3 h-0.5 bg-[#35d6c3]" /> Scout
        </span>
        <span className="inline-flex items-center gap-1 text-[#ffe08c]">
          <span className="w-3 h-0.5 bg-[#f5b942]" /> March
        </span>
      </aside>

      {/* Top-Left Return & Quick Map Targets */}
      <aside
        aria-label="World Map Locations"
        className="fixed top-44 sm:top-24 left-3 z-20 flex flex-col gap-2 w-[min(86vw,255px)] pointer-events-auto"
      >
        <button
          type="button"
          onClick={onReturnToBase}
          className="px-3.5 py-2 rounded-xl border border-[#d4a145]/50 bg-[#231812]/95 hover:bg-[#36251b] text-xs font-display font-bold text-[#f4ebd9] flex items-center gap-2 shadow-lg cursor-pointer w-fit"
        >
          <ArrowLeft className="w-4 h-4 text-[#f0c265]" />
          Back to Valley
        </button>

        {/* Active Expeditions Status */}
        {world.scoutMission && (
          <div className="rounded-xl border border-[#35d6c3]/55 bg-[#162624]/95 p-2.5 shadow-lg">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#8bf5e8] mb-1">
              <span className="flex items-center gap-1">
                <Compass className="w-3.5 h-3.5" />
                Scout → {WORLD_NODES[world.scoutMission.targetNodeId].name}
              </span>
              <span className="tabular-nums">
                {Math.max(1, Math.ceil((1 - world.scoutMission.progress) * world.scoutMission.duration))}s
              </span>
            </div>
            <div className="h-1.5 rounded bg-[#0e1917] overflow-hidden">
              <div
                className="h-full bg-[#35d6c3]"
                style={{ width: `${Math.round(world.scoutMission.progress * 100)}%` }}
              />
            </div>
          </div>
        )}

        {world.armyMarch && (
          <div className="rounded-xl border border-[#f5b942]/60 bg-[#291e12]/95 p-2.5 shadow-lg">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#ffe08c] mb-1">
              <span className="flex items-center gap-1">
                <Flag className="w-3.5 h-3.5" />
                Marching → {WORLD_NODES[world.armyMarch.targetNodeId].name}
              </span>
              <span className="tabular-nums">
                {Math.max(1, Math.ceil((1 - world.armyMarch.progress) * world.armyMarch.duration))}s
              </span>
            </div>
            <div className="h-1.5 rounded bg-[#1a130b] overflow-hidden">
              <div
                className="h-full bg-[#f5b942]"
                style={{ width: `${Math.round(world.armyMarch.progress * 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Quick POI Selector */}
        <div className="rounded-xl border border-[#d4a145]/35 bg-[#211711]/94 p-2 shadow-xl hidden sm:block max-h-[56vh] overflow-y-auto wood-scroll">
          <div className="text-[11px] font-display font-bold text-[#f0c265] px-1.5 mb-1.5 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5" />
            Realm Landmarks
          </div>
          <div className="flex flex-col gap-1">
            {NODE_LIST.map((id) => {
              if (id === 'next_empire' && !world.sunreachConquered) return null;
              if ((id === 'sunreach' || id === 'lair_sand_wyrm') && !world.ironholdConquered && !isWorldNodeRevealed(world, id)) {
                return null;
              }
              const n = WORLD_NODES[id];
              const isSel = hud.selectedWorldNode === id;
              const revealed = isWorldNodeRevealed(world, id);
              const cleared = world.clearedLairs.includes(id) || world.lootedRuins.includes(id);

              let statusTag = 'Fog';
              if (id === 'ironhold') {
                statusTag = world.vassals.ironhold.rebelled
                  ? 'Rebelled'
                  : world.ironholdConquered
                    ? 'Vassal'
                    : world.ironholdScouted
                      ? 'Scouted'
                      : revealed
                        ? 'Spotted'
                        : 'Fog';
              } else if (id === 'sunreach') {
                statusTag = world.vassals.sunreach.rebelled
                  ? 'Rebelled'
                  : world.sunreachConquered
                    ? 'Vassal'
                    : world.sunreachScouted
                      ? 'Scouted'
                      : revealed
                        ? 'Spotted'
                        : 'Fog';
              } else if (id === 'next_empire') {
                statusTag = 'Teaser';
              } else if (cleared) {
                statusTag = 'Cleared';
              } else if (revealed) {
                statusTag = 'Charted';
              }

              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectNode(id)}
                  className={`px-2.5 py-1.5 rounded-lg text-left text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    isSel
                      ? 'bg-[#e2a944] text-[#1c130d] font-bold'
                      : 'bg-[#2c1f17] hover:bg-[#3b291e] text-[#f4ebd9]'
                  }`}
                >
                  <span className="truncate">{n.name}</span>
                  <span
                    className={`text-[10px] shrink-0 ${
                      isSel
                        ? 'text-[#2b1c12]'
                        : statusTag === 'Rebelled'
                          ? 'text-[#ff8f7a]'
                          : cleared || statusTag === 'Vassal'
                            ? 'text-[#89d687]'
                            : revealed
                              ? 'text-[#f0c265]'
                              : 'text-[#9aa7b8]'
                    }`}
                  >
                    {statusTag}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      {/* Selected World Node Details Card */}
      {selected && (
        <section
          aria-label={`${selected.name} Details`}
          className="fixed bottom-20 right-3 sm:right-5 z-20 w-[min(92vw,365px)] rounded-2xl border border-[#d4a145]/50 bg-[#211711]/96 p-4 shadow-[0_18px_46px_rgba(0,0,0,0.7)] pointer-events-auto max-h-[50vh] sm:max-h-[65vh] overflow-y-auto wood-scroll"
        >
          <div className="flex items-start justify-between gap-2 mb-2">
            <div>
              <h3 className="font-display text-base font-bold text-[#f4ebd9] leading-tight">
                {selected.name}
              </h3>
              <div className="text-xs text-[#f0c265]">
                {selected.difficulty ?? (selected.kind === 'empire' ? 'Home Base' : 'Exploration')}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onSelectNode(null)}
              aria-label="Close Location Card"
              className="p-1.5 rounded-lg bg-[#33241b] text-[#e6d5b8] hover:bg-[#4a3527] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-[#cbb99b] leading-relaxed mb-3">{selected.description}</p>

          {/* Ruins Actions */}
          {selected.kind === 'ruins' && (
            <div className="flex flex-col gap-2">
              {!isWorldNodeRevealed(world, selected.id) ? (
                <button
                  type="button"
                  disabled={Boolean(world.scoutMission)}
                  onClick={() => onScoutNode(selected.id)}
                  className="w-full py-2 px-3 rounded-lg bg-[#245954] hover:bg-[#2d7069] text-xs font-semibold text-[#d4fff9] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Eye className="w-4 h-4" />
                  Send Scout to Explore
                </button>
              ) : world.lootedRuins.includes(selected.id) ? (
                <div className="py-2 px-3 rounded-lg bg-[#1a130e] border border-[#d4a145]/20 text-xs text-[#9c8c72] text-center">
                  Ruins already looted
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => onLootRuins(selected.id)}
                  className="w-full py-2 px-3 rounded-lg bg-[#e2a944] hover:bg-[#f0be5e] text-xs font-bold text-[#1c130d] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <PackageCheck className="w-4 h-4" />
                  Claim Free Ruins Loot
                </button>
              )}
            </div>
          )}

          {/* Monster Lair Actions */}
          {selected.kind === 'lair' && (
            <div className="flex flex-col gap-2">
              {world.clearedLairs.includes(selected.id) ? (
                <div className="py-2 px-3 rounded-lg bg-[#192b1a] border border-[#5ba857]/40 text-xs font-semibold text-[#9ff29d] text-center">
                  Lair Cleared! Road is safe.
                </div>
              ) : (
                <>
                  {!isWorldNodeRevealed(world, selected.id) && (
                    <button
                      type="button"
                      disabled={Boolean(world.scoutMission)}
                      onClick={() => onScoutNode(selected.id)}
                      className="w-full py-2 px-3 rounded-lg bg-[#245954] hover:bg-[#2d7069] text-xs font-semibold text-[#d4fff9] flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                      Send Scout (Clear Fog)
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={Boolean(world.armyMarch) || hud.armyCount === 0}
                    onClick={() => onMarchToNode(selected.id, false)}
                    className={`w-full py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      hud.armyCount > 0 && !world.armyMarch
                        ? 'bg-[#b34432] hover:bg-[#cc503c] text-white'
                        : 'bg-[#2a1d17] text-[#8f7f67] cursor-not-allowed'
                    }`}
                  >
                    <Swords className="w-4 h-4" />
                    March Army (Win Gold &amp; Monster Cores)
                  </button>
                </>
              )}
            </div>
          )}

          {/* Enemy Empire Conquest Actions (Ironhold & Sunreach) */}
          {(selected.id === 'ironhold' || selected.id === 'sunreach') && (() => {
            const isSun = selected.id === 'sunreach';
            const scouted = isSun ? world.sunreachScouted : world.ironholdScouted;
            const conquered = isSun ? world.sunreachConquered : world.ironholdConquered;
            const vassal = isSun ? world.vassals.sunreach : world.vassals.ironhold;
            const weakPoints = isSun ? SUNREACH_WEAK_POINTS : IRONHOLD_WEAK_POINTS;
            const blockerCleared = isSun ? wyrmCleared : goblinCleared;

            return (
              <div className="flex flex-col gap-2">
                {vassal.rebelled ? (
                  <div className="p-2.5 rounded-xl bg-[#3d1b16] border border-[#e05a47]/55 text-xs text-[#ffd2ca]">
                    {selected.name} has rebelled! Reconquer them to restore Vassal tribute.
                  </div>
                ) : conquered ? (
                  <div className="p-2.5 rounded-xl bg-[#162920] border border-[#45b884]/50 text-xs text-[#a5f5cc]">
                    {selected.name} is your Vassal, paying tribute every 2 minutes! You may replay the siege anytime.
                  </div>
                ) : null}

                {!scouted ? (
                  <>
                    <div className="p-2.5 rounded-xl bg-[#2a1c14] border border-[#d4a145]/30 text-[11px] text-[#e6d5b8] flex items-start gap-2">
                      <ShieldAlert className="w-4 h-4 text-[#f0c265] shrink-0 mt-0.5" />
                      <span>
                        A Scout mission is required first to reveal {selected.name}&apos;s defenses and 3 weak points.
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={Boolean(world.scoutMission)}
                      onClick={() => onScoutNode(selected.id)}
                      className="w-full py-2.5 px-3 rounded-lg bg-[#245954] hover:bg-[#2d7069] text-xs font-bold text-[#d4fff9] flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                      Send Scout to {selected.name}
                    </button>
                  </>
                ) : (
                  <>
                    <div className="p-2.5 rounded-xl bg-[#1a120d] border border-[#d4a145]/25 space-y-1">
                      <div className="text-[11px] font-bold text-[#f0c265]">Scouted Weak Points:</div>
                      {weakPoints.map((wp) => (
                        <div key={wp.id} className="text-[11px] text-[#dcd0bc] leading-snug">
                          • <strong>{wp.title}:</strong> {wp.detail}
                        </div>
                      ))}
                    </div>

                    <div className="text-[11px] text-[#cbb99b]">
                      Active Strategy: <strong className="text-[#f0c265]">{activeStrat?.name}</strong>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenWarCouncil(selected.id as 'ironhold' | 'sunreach')}
                      className="w-full py-2 px-3 rounded-lg bg-[#e2a944] hover:bg-[#f0be5e] text-xs font-bold text-[#1c130d] flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Flag className="w-4 h-4" />
                      Open War Council
                    </button>

                    <div className="grid grid-cols-1 gap-1.5">
                      <button
                        type="button"
                        disabled={Boolean(world.armyMarch) || hud.armyCount === 0}
                        onClick={() => onMarchToNode(selected.id, false)}
                        className={`w-full py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                          hud.armyCount > 0 && !world.armyMarch
                            ? 'bg-[#a63b2b] hover:bg-[#bf4735] text-white'
                            : 'bg-[#2a1d17] text-[#8f7f67] cursor-not-allowed'
                        }`}
                      >
                        <Swords className="w-3.5 h-3.5" />
                        {blockerCleared
                          ? `March Direct Road`
                          : isSun
                            ? 'Direct Desert Road (Fight Sand Wyrm)'
                            : 'Direct Road (Fight Goblin Lair)'}
                      </button>

                      {!blockerCleared && (
                        <button
                          type="button"
                          disabled={Boolean(world.armyMarch) || hud.armyCount === 0}
                          onClick={() => onMarchToNode(selected.id, true)}
                          className={`w-full py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                            hud.armyCount > 0 && !world.armyMarch
                              ? 'bg-[#35261c] hover:bg-[#473326] border border-[#d4a145]/40 text-[#f4ebd9]'
                              : 'bg-[#2a1d17] text-[#8f7f67] cursor-not-allowed'
                          }`}
                        >
                          {isSun ? 'Bypass Sand Wyrm via High Canyon Road' : 'Bypass Lair via Northern Road'}
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            );
          })()}

          {/* Next Empire Teaser */}
          {selected.kind === 'teaser' && (
            <div className="py-2 px-3 rounded-lg bg-[#291e14] border border-[#d4a145]/40 text-xs font-semibold text-[#f5cf7a] text-center">
              Coming Next — Alpine Sky-Citadel
            </div>
          )}
        </section>
      )}
    </>
  );
};
