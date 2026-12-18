import React from 'react';
import { ResourceType } from '../game/config';
import { HudSnapshot } from '../game/main';
import { ResourceIcon } from './Icons';

import { Check, Cloud, CloudOff, Home, RefreshCw, Smile } from 'lucide-react';
import { BattleTopCard } from './BattleHud';

export type CloudSyncStatus = 'saved_cloud' | 'saving' | 'offline_pending' | 'saved_local';

interface ResourceBarProps {
  hud: HudSnapshot;
  savedFlash?: boolean;
  lastSavedAt?: number;
  cloudSyncStatus?: CloudSyncStatus;
  onReturnToHub?: () => void;
  onRetreatBattle?: () => void;
}

const RESOURCE_ORDER: Array<{ key: ResourceType; label: string }> = [
  { key: 'food', label: 'Food' },
  { key: 'wood', label: 'Wood' },
  { key: 'stone', label: 'Stone' },
  { key: 'gold', label: 'Gold' },
];

function getTimeLabel(t: number): string {
  if (t >= 0.18 && t < 0.34) return 'Dawn';
  if (t >= 0.34 && t < 0.68) return 'Day';
  if (t >= 0.68 && t < 0.82) return 'Dusk';
  return 'Night';
}

export const ResourceBar: React.FC<ResourceBarProps> = ({
  hud,
  savedFlash,
  lastSavedAt,
  cloudSyncStatus = 'saved_local',
  onReturnToHub,
  onRetreatBattle,
}) => {
  const timeLabel = getTimeLabel(hud.timeOfDay);

  return (
    <div className="fixed top-0 left-0 right-0 z-20 pointer-events-none flex flex-col items-center px-2 sm:px-4 pt-2 gap-1.5">
      {/* Main top wood bar */}
      <div className="pointer-events-auto w-full max-w-5xl rounded-xl border border-[#d4a145]/40 bg-[#211711]/94 px-3 py-1.5 sm:py-2 shadow-[0_8px_24px_rgba(0,0,0,0.45)] flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        {/* Empire Level & Title */}
        <div className="flex items-center gap-2 sm:pr-3 sm:border-r border-[#d4a145]/25">
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#38271c] border border-[#d4a145]/60 flex items-center justify-center font-display font-bold text-xs sm:text-sm text-[#f0c265] tabular-nums">
            {hud.townHallLevel}
          </div>
          <div className="leading-tight">
            <div className="font-display text-xs sm:text-sm font-bold text-[#f4ebd9] whitespace-nowrap">
              {hud.empireTitle}
              {hud.castleExpanded && <span className="ml-1 text-[10px] font-sans text-[#f0c265]">40×40</span>}
            </div>
            <div className="text-[10px] sm:text-[11px] text-[#cbb99b] whitespace-nowrap tabular-nums">
              {timeLabel} · Builders {hud.maxBuilders - hud.busyBuilders}/{hud.maxBuilders}
              {hud.buildQueue.length > 0 && (
                <span className="ml-1 text-[#f0c265]">· {hud.buildQueue.length} queued</span>
              )}
            </div>
          </div>
        </div>

        {/* Resources */}
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 sm:gap-5">
          {RESOURCE_ORDER.map(({ key, label }) => {
            const val = Math.floor(hud.resources[key]);
            const full = val >= hud.storageCap;
            return (
              <div key={key} className="flex items-center gap-1" title={`${label}: ${val} / ${hud.storageCap}`}>
                <ResourceIcon type={key} className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span className={`text-xs sm:text-sm font-semibold tabular-nums ${full ? 'text-[#f5c25b]' : 'text-[#f4ebd9]'}`}>
                  {val}
                </span>
                <span className="text-[10px] text-[#cbb99b]/70 hidden md:inline tabular-nums">
                  /{hud.storageCap}
                </span>
              </div>
            );
          })}

          <div className="flex items-center gap-1 pl-1.5 border-l border-[#d4a145]/25" title="Monster Cores earned from Lairs & Conquest">
            <span className="inline-block w-2 h-2 sm:w-2.5 sm:h-2.5 rotate-45 bg-[#3ee0cc] border border-[#122624]" />
            <span className="text-xs sm:text-sm font-semibold text-[#6cf0de] tabular-nums">
              {hud.monsterCores}
            </span>
          </div>

          <div className="flex items-center gap-1 pl-1.5 border-l border-[#d4a145]/25" title="Population Used / Cap">
            <span className="text-[10px] uppercase tracking-wider text-[#cbb99b]">Pop</span>
            <span className="text-xs sm:text-sm font-semibold text-[#f4ebd9] tabular-nums">
              {hud.popUsed}/{hud.popCap}
            </span>
          </div>

          <div className="flex items-center gap-1" title="Army Size / Army Camp Cap">
            <span className="text-[10px] uppercase tracking-wider text-[#cbb99b]">Army</span>
            <span className="text-xs sm:text-sm font-semibold text-[#f4ebd9] tabular-nums">
              {hud.armyCount}/{hud.armyCap}
            </span>
          </div>

          <div
            className="flex items-center gap-1 pl-1.5 border-l border-[#d4a145]/25"
            title={`Happiness: ${hud.happiness.overall}% (${hud.happiness.statusLabel}) · Housing ${hud.happiness.housingScore}/25 · Food ${hud.happiness.foodScore}/25 · Fun ${hud.happiness.entertainmentScore}/25 · Safety ${hud.happiness.safetyScore}/25`}
          >
            <Smile
              className={`w-3.5 h-3.5 ${
                hud.happiness.overall >= 70
                  ? 'text-[#7be382]'
                  : hud.happiness.overall >= 45
                    ? 'text-[#f0c265]'
                    : 'text-[#f07662]'
              }`}
            />
            <span className="text-xs sm:text-sm font-semibold text-[#f4ebd9] tabular-nums">
              {hud.happiness.overall}%
            </span>
          </div>

          {hud.viewMode !== 'battle' && onReturnToHub && (
            <div className="hidden md:flex items-center gap-1.5 pl-2 border-l border-[#d4a145]/25">
              <span
                className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold flex items-center gap-1 ${
                  cloudSyncStatus === 'saving'
                    ? 'border-[#e0a83d]/70 bg-[#362712] text-[#ffe19c]'
                    : cloudSyncStatus === 'offline_pending'
                      ? 'border-[#e08b3d]/70 bg-[#382112] text-[#ffd4a6]'
                      : cloudSyncStatus === 'saved_cloud' || savedFlash
                        ? 'border-[#5eb548]/70 bg-[#1c3419] text-[#c9f7b8]'
                        : 'border-[#d4a145]/30 bg-[#17100b] text-[#cbb99b]'
                }`}
                title={lastSavedAt ? `Last saved ${new Date(lastSavedAt).toLocaleTimeString()}` : 'Save status'}
              >
                {cloudSyncStatus === 'saving' ? (
                  <>
                    <RefreshCw className="w-3 h-3 animate-spin text-[#ffd266]" />
                    Saving...
                  </>
                ) : cloudSyncStatus === 'offline_pending' ? (
                  <>
                    <CloudOff className="w-3 h-3 text-[#ffb86c]" />
                    Offline, will sync
                  </>
                ) : cloudSyncStatus === 'saved_cloud' ? (
                  <>
                    <Cloud className="w-3 h-3 text-[#8ce072]" />
                    Saved to cloud
                  </>
                ) : (
                  <>
                    <Check className="w-3 h-3 text-[#8ce072]" />
                    Saved locally
                  </>
                )}
              </span>
              <button
                type="button"
                onClick={onReturnToHub}
                aria-label="Return to Home Hub"
                className="px-2.5 py-1 rounded-lg border border-[#d4a145]/45 bg-[#2e2016] hover:bg-[#3d2a1c] text-[11px] font-bold text-[#f0c265] flex items-center gap-1 cursor-pointer"
              >
                <Home className="w-3.5 h-3.5" />
                Hub
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Objective strip (shown in Base view always, and Desktop World view) */}
      {hud.viewMode !== 'battle' && (
        <div
          className={`rounded-lg border border-[#d4a145]/30 bg-[#261a13]/92 px-3.5 py-1 text-xs text-[#f4ebd9] shadow-md max-w-xl text-center ${
            hud.viewMode === 'world' ? 'hidden sm:block' : ''
          }`}
        >
          <span className="text-[#f0c265] font-semibold mr-1.5">Objective:</span>
          <span>{hud.objective}</span>
        </div>
      )}

      {/* Battle status strip stacked cleanly below ResourceBar */}
      {hud.viewMode === 'battle' && hud.battle && onRetreatBattle && (
        <BattleTopCard hud={hud} onRetreat={onRetreatBattle} />
      )}

      {/* Starve blockade or Vassal threat alerts */}
      {hud.world.starveRemaining > 0 && (
        <div className="rounded-lg border border-[#d4a145]/60 bg-[#2b2013]/95 px-3.5 py-1 text-xs font-semibold text-[#ffe39c] shadow-md">
          Cutting Supply Roads —{' '}
          <span className="tabular-nums">{Math.ceil(hud.world.starveRemaining)}s</span> remaining
        </div>
      )}
      {hud.viewMode !== 'battle' &&
        (hud.world.vassals.ironhold.monsterThreat.active || hud.world.vassals.sunreach.monsterThreat.active) && (
          <div className="rounded-lg border border-[#e86a42] bg-[#4a1b14]/95 px-3.5 py-1 text-xs font-semibold text-[#ffd8c7] shadow-md">
            Vassal Under Monster Attack — Open <strong>Vassals</strong> to send relief forces!
          </div>
        )}

      {/* Raid warning / active banner */}
      {hud.raid.phase === 'warning' && (
        <div
          role="status"
          className="rounded-lg border border-[#e85d3c] bg-[#4a1812]/95 px-4 py-1.5 text-xs sm:text-sm font-semibold text-[#ffe4d4] shadow-lg"
        >
          Raiders approaching from the {hud.raid.spawnEdge.toUpperCase()} in{' '}
          <span className="tabular-nums text-[#ffd27a]">{Math.ceil(hud.raid.warningRemaining)}s</span>!
        </div>
      )}
      {hud.raid.phase === 'active' && (
        <div
          role="status"
          className="rounded-lg border border-[#e85d3c] bg-[#5c1c14]/95 px-4 py-1.5 text-xs sm:text-sm font-semibold text-[#ffe4d4] shadow-lg"
        >
          Raid Wave {hud.raid.waveNumber} in progress — Watch Towers &amp; Army defending!
        </div>
      )}

      {/* Toast Feedback stacked below banners so it never overlaps */}
      {hud.toastMessage && (
        <div
          role="status"
          className="px-4 py-1.5 rounded-xl border border-[#f0c265]/50 bg-[#2b1d15]/95 text-xs sm:text-sm font-semibold text-[#f7ebd4] shadow-xl text-center"
        >
          {hud.toastMessage}
        </div>
      )}
    </div>
  );
};
