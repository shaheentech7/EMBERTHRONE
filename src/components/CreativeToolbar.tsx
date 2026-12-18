import React from 'react';
import {
  Camera,
  CloudRain,
  Coins,
  FastForward,
  Moon,
  Mountain,
  Pause,
  Play,
  RotateCcw,
  Skull,
  Snowflake,
  Sun,
  Swords,
  Wand2,
  Zap,
} from 'lucide-react';
import type { CreativeBrushMode, CreativeTimeOverride, HudSnapshot } from '../game/main';
import type { CreativeWeather } from '../game/renderer';
import type { UnitType } from '../game/config';

interface CreativeToolbarProps {
  hud: HudSnapshot;
  onRefillResources: () => void;
  onInstantFinish: () => void;
  onSpawnUnit: (t: UnitType) => void;
  onSpawnRaid: () => void;
  onSetSpeed: (s: number) => void;
  onTogglePause: () => void;
  onSetTimeMode: (m: CreativeTimeOverride) => void;
  onSetWeather: (w: CreativeWeather) => void;
  onSetBrush: (b: CreativeBrushMode) => void;
  onTakeSnapshot: () => void;
  onRestoreSnapshot: () => void;
}

const SPEEDS = [0.25, 0.5, 1, 2, 5, 10];

export const CreativeToolbar: React.FC<CreativeToolbarProps> = ({
  hud,
  onRefillResources,
  onInstantFinish,
  onSpawnUnit,
  onSpawnRaid,
  onSetSpeed,
  onTogglePause,
  onSetTimeMode,
  onSetWeather,
  onSetBrush,
  onTakeSnapshot,
  onRestoreSnapshot,
}) => {
  return (
    <aside
      aria-label="Creative Godbar"
      className="fixed top-20 right-3 z-25 w-[min(92vw,290px)] rounded-2xl border border-[#49c9a2]/50 bg-[#14201b]/95 p-3 shadow-2xl pointer-events-auto space-y-2.5 text-xs"
    >
      <div className="flex items-center justify-between">
        <span className="font-display font-bold text-[#9ef2d8] flex items-center gap-1.5">
          <Wand2 className="w-4 h-4" /> Creative Sandbox
        </span>
        <span className="px-1.5 py-0.5 rounded bg-[#213b31] text-[10px] text-[#aef5df]">RP Off</span>
      </div>

      {/* Vault + Instant Build */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={onRefillResources}
          className="py-1.5 px-2 rounded-lg bg-[#21382f] hover:bg-[#2a4a3e] text-[#dffaf0] font-semibold flex items-center justify-center gap-1 cursor-pointer"
        >
          <Coins className="w-3.5 h-3.5 text-[#f0c265]" /> Max Vault
        </button>
        <button
          type="button"
          onClick={onInstantFinish}
          className="py-1.5 px-2 rounded-lg bg-[#21382f] hover:bg-[#2a4a3e] text-[#dffaf0] font-semibold flex items-center justify-center gap-1 cursor-pointer"
        >
          <Zap className="w-3.5 h-3.5 text-[#ffd452]" /> Finish Builds
        </button>
      </div>

      {/* Spawner */}
      <div>
        <div className="text-[10px] text-[#9ec7b9] mb-1 flex items-center gap-1">
          <Swords className="w-3 h-3" /> Spawn Units / Threat
        </div>
        <div className="grid grid-cols-3 gap-1">
          {(['shieldman', 'archer', 'spearman', 'cavalry', 'catapult'] as UnitType[]).map((u) => (
            <button
              key={u}
              type="button"
              onClick={() => onSpawnUnit(u)}
              className="py-1 px-1.5 rounded bg-[#1b2b24] hover:bg-[#274035] text-[10px] text-[#e6f7f1] capitalize cursor-pointer"
            >
              +{u.slice(0, 6)}
            </button>
          ))}
          <button
            type="button"
            onClick={onSpawnRaid}
            className="py-1 px-1.5 rounded bg-[#4d1e18] hover:bg-[#66271f] text-[10px] text-[#ffd8d1] flex items-center justify-center gap-0.5 cursor-pointer"
          >
            <Skull className="w-3 h-3" /> Raid
          </button>
        </div>
      </div>

      {/* Terrain Brush */}
      <div>
        <div className="text-[10px] text-[#9ec7b9] mb-1 flex items-center gap-1">
          <Mountain className="w-3 h-3" /> Terrain Brush
        </div>
        <div className="grid grid-cols-5 gap-1">
          {(['none', 'raise', 'lower', 'meadow', 'water'] as CreativeBrushMode[]).map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => onSetBrush(b)}
              className={`py-1 rounded text-[10px] capitalize cursor-pointer ${
                hud.creativeBrush === b
                  ? 'bg-[#49c9a2] text-[#0e211b] font-bold'
                  : 'bg-[#1b2b24] text-[#d5efe6]'
              }`}
            >
              {b}
            </button>
          ))}
        </div>
      </div>

      {/* Time & Weather */}
      <div className="grid grid-cols-2 gap-1.5">
        <div className="flex gap-1">
          {(['auto', 'day', 'night'] as CreativeTimeOverride[]).map((tm) => (
            <button
              key={tm}
              type="button"
              onClick={() => onSetTimeMode(tm)}
              className={`flex-1 py-1 rounded text-[10px] capitalize cursor-pointer ${
                hud.creativeTimeOverride === tm ? 'bg-[#49c9a2] text-[#0e211b] font-bold' : 'bg-[#1b2b24] text-[#d5efe6]'
              }`}
            >
              {tm === 'day' ? <Sun className="w-3 h-3 mx-auto" /> : tm === 'night' ? <Moon className="w-3 h-3 mx-auto" /> : 'Auto'}
            </button>
          ))}
        </div>
        <div className="flex gap-1">
          {(['clear', 'rain', 'snow', 'storm'] as CreativeWeather[]).map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => onSetWeather(w)}
              title={w}
              className={`flex-1 py-1 rounded text-[10px] cursor-pointer ${
                hud.creativeWeather === w ? 'bg-[#49c9a2] text-[#0e211b] font-bold' : 'bg-[#1b2b24] text-[#d5efe6]'
              }`}
            >
              {w === 'rain' ? <CloudRain className="w-3 h-3 mx-auto" /> : w === 'snow' ? <Snowflake className="w-3 h-3 mx-auto" /> : w.slice(0, 2).toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Speed & Snapshot */}
      <div className="flex items-center justify-between gap-1 pt-1 border-t border-[#49c9a2]/25">
        <button
          type="button"
          onClick={onTogglePause}
          className="p-1.5 rounded bg-[#1b2b24] text-[#aef5df] cursor-pointer"
          title={hud.creativePaused ? 'Resume Simulation' : 'Pause Simulation'}
        >
          {hud.creativePaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
        </button>
        <div className="flex gap-0.5">
          {SPEEDS.map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => onSetSpeed(sp)}
              className={`px-1.5 py-1 rounded text-[10px] cursor-pointer ${
                hud.creativeSpeed === sp ? 'bg-[#49c9a2] text-[#0e211b] font-bold' : 'bg-[#1b2b24] text-[#d5efe6]'
              }`}
            >
              {sp}x
            </button>
          ))}
        </div>
        <FastForward className="w-3 h-3 text-[#7cb8a5]" />
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={onTakeSnapshot}
          className="py-1 rounded-lg bg-[#1b2b24] hover:bg-[#274035] text-[10px] text-[#dffaf0] flex items-center justify-center gap-1 cursor-pointer"
        >
          <Camera className="w-3 h-3" /> Save Snap
        </button>
        <button
          type="button"
          disabled={!hud.creativeHasSnapshot}
          onClick={onRestoreSnapshot}
          className="py-1 rounded-lg bg-[#1b2b24] disabled:opacity-40 hover:bg-[#274035] text-[10px] text-[#dffaf0] flex items-center justify-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" /> Restore
        </button>
      </div>
    </aside>
  );
};
