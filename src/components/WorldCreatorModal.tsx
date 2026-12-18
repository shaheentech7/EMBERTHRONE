import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Copy, Dices, Sparkles, X } from 'lucide-react';
import {
  DEFAULT_WORLD_CONFIG,
  DIFFICULTY_PRESETS,
  EnemyPersonalityId,
  MonsterDensityId,
  STARTING_CULTURES,
  StartingCultureId,
  TERRAIN_STYLE_PRESETS,
  TerrainStyleId,
  WORLD_SIZE_MAP,
  WorldCreatorConfig,
  WorldDifficultyId,
  WorldGameModeId,
  WorldPermissionId,
  WorldSizeOption,
} from '../game/platformConfig';
import type { SeasonType } from '../game/config';
import { Preview3DCanvas } from './Preview3DCanvas';

interface WorldCreatorModalProps {
  canUseCreative: boolean;
  onCreateWorld: (config: WorldCreatorConfig) => void;
  onClose: () => void;
}

const STEP_TITLES = [
  '1. Name & Seed',
  '2. Map Size',
  '3. Terrain & Biomes',
  '4. Season & Time',
  '5. Rivals & Monsters',
  '6. Difficulty & Economy',
  '7. Game Mode & Culture',
  '8. Permissions & Launch',
];

export const WorldCreatorModal: React.FC<WorldCreatorModalProps> = ({
  canUseCreative,
  onCreateWorld,
  onClose,
}) => {
  const [step, setStep] = useState(0);
  const [cfg, setCfg] = useState<WorldCreatorConfig>({
    ...DEFAULT_WORLD_CONFIG,
    name: `New Realm ${Math.floor(10 + Math.random() * 89)}`,
    seed: `EMBR-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
  });

  const randomizeSeed = () => {
    setCfg((c) => ({ ...c, seed: `EMBR-${Math.random().toString(36).slice(2, 8).toUpperCase()}` }));
  };

  return (
    <div
      role="dialog"
      aria-label="World Creator"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-5 pointer-events-auto"
    >
      <div className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl border border-[#d4a145]/55 bg-[#211711] p-4 sm:p-6 shadow-[0_24px_70px_rgba(0,0,0,0.85)]">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#f7ebd4] flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#f0c265]" /> World Creator
            </h2>
            <p className="text-xs text-[#cbb99b]">{STEP_TITLES[step]}</p>
          </div>
          <button
            type="button"
            aria-label="Close World Creator"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#33241b] text-[#e6d5b8] hover:bg-[#4a3527] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 8-Step Progress Bar */}
        <div className="grid grid-cols-8 gap-1 mb-4">
          {STEP_TITLES.map((title, i) => (
            <button
              key={title}
              type="button"
              onClick={() => setStep(i)}
              className={`h-2 rounded-full transition-colors cursor-pointer ${
                i === step ? 'bg-[#f0c265]' : i < step ? 'bg-[#a67c32]' : 'bg-[#36261c]'
              }`}
              title={title}
            />
          ))}
        </div>

        <div className="flex-1 grid md:grid-cols-12 gap-4 min-h-0 overflow-y-auto pr-1">
          {/* Live 3D Preview Panel */}
          <div className="md:col-span-5 flex flex-col gap-2">
            <Preview3DCanvas mode="world" worldConfig={cfg} className="w-full h-52 sm:h-64" />
            <div className="p-3 rounded-xl bg-[#18100b] border border-[#d4a145]/25 text-xs text-[#cbb99b] space-y-1">
              <div className="font-bold text-[#f4ebd9]">{cfg.name || 'Unnamed Realm'}</div>
              <div>
                {WORLD_SIZE_MAP[cfg.mapSize].label} · {TERRAIN_STYLE_PRESETS[cfg.terrainStyle].name}
              </div>
              <div>
                {STARTING_CULTURES[cfg.culture].name} · {DIFFICULTY_PRESETS[cfg.difficulty].label} ·{' '}
                <span className="capitalize">{cfg.gameMode.replace('_', ' ')}</span>
              </div>
            </div>
          </div>

          {/* Step Controls */}
          <div className="md:col-span-7 space-y-3">
            {step === 0 && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#e6d5b8] mb-1">World Name</label>
                  <input
                    type="text"
                    maxLength={48}
                    value={cfg.name}
                    onChange={(e) => setCfg({ ...cfg, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/35 text-sm text-[#f4ebd9]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#e6d5b8] mb-1">Description</label>
                  <textarea
                    rows={2}
                    maxLength={200}
                    value={cfg.description}
                    onChange={(e) => setCfg({ ...cfg, description: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/35 text-sm text-[#f4ebd9]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#e6d5b8] mb-1">World Seed</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={cfg.seed}
                      onChange={(e) => setCfg({ ...cfg, seed: e.target.value })}
                      className="flex-1 px-3 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/35 text-sm text-[#f4ebd9] font-mono"
                    />
                    <button
                      type="button"
                      onClick={randomizeSeed}
                      className="px-3 py-2 rounded-lg bg-[#33241b] hover:bg-[#463125] text-xs font-semibold text-[#f0c265] flex items-center gap-1 cursor-pointer"
                    >
                      <Dices className="w-4 h-4" /> Random
                    </button>
                    <button
                      type="button"
                      onClick={() => navigator.clipboard?.writeText(cfg.seed)}
                      className="px-3 py-2 rounded-lg bg-[#33241b] hover:bg-[#463125] text-xs font-semibold text-[#e6d5b8] flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" /> Copy
                    </button>
                  </div>
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="grid grid-cols-2 gap-2.5">
                {(Object.keys(WORLD_SIZE_MAP) as WorldSizeOption[]).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setCfg({ ...cfg, mapSize: sz })}
                    className={`p-3 rounded-xl border text-left cursor-pointer ${
                      cfg.mapSize === sz
                        ? 'border-[#e2a944] bg-[#2e2012]'
                        : 'border-[#d4a145]/25 bg-[#160f0b] hover:bg-[#231811]'
                    }`}
                  >
                    <div className="font-display font-bold text-sm text-[#f7ebd4]">{WORLD_SIZE_MAP[sz].label}</div>
                    <div className="text-xs text-[#cbb99b] mt-1">{WORLD_SIZE_MAP[sz].desc}</div>
                  </button>
                ))}
              </div>
            )}

            {step === 2 && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {(Object.keys(TERRAIN_STYLE_PRESETS) as TerrainStyleId[]).map((ts) => (
                    <button
                      key={ts}
                      type="button"
                      onClick={() => setCfg({ ...cfg, terrainStyle: ts })}
                      className={`p-2.5 rounded-xl border text-left cursor-pointer ${
                        cfg.terrainStyle === ts
                          ? 'border-[#e2a944] bg-[#2e2012]'
                          : 'border-[#d4a145]/25 bg-[#160f0b]'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white/30"
                          style={{ background: TERRAIN_STYLE_PRESETS[ts].grassBase }}
                        />
                        <span className="text-xs font-bold text-[#f7ebd4]">
                          {TERRAIN_STYLE_PRESETS[ts].name}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
                {(
                  [
                    { key: 'waterAmount', label: 'Water & Lakes' },
                    { key: 'mountainsAmount', label: 'Mountains & Ridges' },
                    { key: 'forestsAmount', label: 'Forest Density' },
                    { key: 'riversAmount', label: 'Rivers & Channels' },
                  ] as const
                ).map((sl) => (
                  <div key={sl.key}>
                    <div className="flex justify-between text-xs text-[#e6d5b8] mb-1">
                      <span>{sl.label}</span>
                      <span>{cfg[sl.key]}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={cfg[sl.key]}
                      onChange={(e) => setCfg({ ...cfg, [sl.key]: Number(e.target.value) })}
                      className="w-full accent-[#e2a944]"
                    />
                  </div>
                ))}
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#e6d5b8] mb-2">Starting Season</label>
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {(['spring', 'summer', 'autumn', 'winter', 'cycling'] as Array<SeasonType | 'cycling'>).map(
                      (s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setCfg({ ...cfg, seasonMode: s })}
                          className={`py-2 px-2 rounded-lg text-xs font-semibold capitalize border cursor-pointer ${
                            cfg.seasonMode === s
                              ? 'bg-[#e2a944] text-[#1c130d] border-[#e2a944]'
                              : 'bg-[#140d09] text-[#e6d5b8] border-[#d4a145]/25'
                          }`}
                        >
                          {s}
                        </button>
                      ),
                    )}
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs text-[#e6d5b8] mb-1">
                    <span>Day/Night Cycle Length</span>
                    <span>{cfg.dayLengthSeconds}s</span>
                  </div>
                  <input
                    type="range"
                    min={120}
                    max={600}
                    step={30}
                    value={cfg.dayLengthSeconds}
                    onChange={(e) => setCfg({ ...cfg, dayLengthSeconds: Number(e.target.value) })}
                    className="w-full accent-[#e2a944]"
                  />
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs text-[#e6d5b8] mb-1">
                    <span>Rival Empires on Frontier</span>
                    <span>{cfg.rivalEmpiresCount}</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={6}
                    value={cfg.rivalEmpiresCount}
                    onChange={(e) => setCfg({ ...cfg, rivalEmpiresCount: Number(e.target.value) })}
                    className="w-full accent-[#e2a944]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#e6d5b8] mb-1">Rival Personality</label>
                  <div className="grid grid-cols-4 gap-2">
                    {(['defensive', 'aggressive', 'cunning', 'mixed'] as EnemyPersonalityId[]).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setCfg({ ...cfg, enemyPersonality: p })}
                        className={`py-2 rounded-lg text-xs font-semibold capitalize border cursor-pointer ${
                          cfg.enemyPersonality === p
                            ? 'bg-[#e2a944] text-[#1c130d] border-[#e2a944]'
                            : 'bg-[#140d09] text-[#e6d5b8] border-[#d4a145]/25'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#e6d5b8] mb-1">Monster Lair Density</label>
                  <div className="grid grid-cols-4 gap-2">
                    {(['none', 'low', 'medium', 'high'] as MonsterDensityId[]).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setCfg({ ...cfg, monsterDensity: m })}
                        className={`py-2 rounded-lg text-xs font-semibold capitalize border cursor-pointer ${
                          cfg.monsterDensity === m
                            ? 'bg-[#e2a944] text-[#1c130d] border-[#e2a944]'
                            : 'bg-[#140d09] text-[#e6d5b8] border-[#d4a145]/25'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {step === 5 && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  {(Object.keys(DIFFICULTY_PRESETS) as WorldDifficultyId[]).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setCfg({ ...cfg, difficulty: d })}
                      className={`p-2.5 rounded-xl border text-left cursor-pointer ${
                        cfg.difficulty === d
                          ? 'border-[#e2a944] bg-[#2e2012]'
                          : 'border-[#d4a145]/25 bg-[#160f0b]'
                      }`}
                    >
                      <div className="text-xs font-bold text-[#f7ebd4]">{DIFFICULTY_PRESETS[d].label}</div>
                      <div className="text-[11px] text-[#cbb99b]">{DIFFICULTY_PRESETS[d].desc}</div>
                    </button>
                  ))}
                </div>
                <label className="flex items-center gap-2 text-xs text-[#e6d5b8] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cfg.raidsEnabled}
                    onChange={(e) => setCfg({ ...cfg, raidsEnabled: e.target.checked })}
                  />
                  <span>Enable Monster Raids against settlement</span>
                </label>
                <div>
                  <div className="flex justify-between text-xs text-[#e6d5b8] mb-1">
                    <span>Resource Gather Rate</span>
                    <span>{cfg.resourceMultiplier.toFixed(1)}×</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={2.5}
                    step={0.25}
                    value={cfg.resourceMultiplier}
                    onChange={(e) => setCfg({ ...cfg, resourceMultiplier: Number(e.target.value) })}
                    className="w-full accent-[#e2a944]"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs text-[#e6d5b8] mb-1">
                    <span>Starting Vault Multiplier</span>
                    <span>{cfg.startingResourceScale.toFixed(1)}×</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={2.0}
                    step={0.25}
                    value={cfg.startingResourceScale}
                    onChange={(e) => setCfg({ ...cfg, startingResourceScale: Number(e.target.value) })}
                    className="w-full accent-[#e2a944]"
                  />
                </div>
              </div>
            )}

            {step === 6 && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#e6d5b8] mb-1.5">Game Mode</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { id: 'campaign', title: 'Campaign', desc: 'Story conquests & vassal empire rise' },
                        { id: 'sandbox', title: 'Sandbox', desc: 'Peaceful building without raids' },
                        { id: 'survival', title: 'Survival', desc: 'Fierce frequent monster waves' },
                        { id: 'shared_realm', title: 'Online Shared Realm', desc: 'Friends & group members can visit' },
                      ] as Array<{ id: WorldGameModeId; title: string; desc: string }>
                    ).map((gm) => (
                      <button
                        key={gm.id}
                        type="button"
                        onClick={() =>
                          setCfg({
                            ...cfg,
                            gameMode: gm.id,
                            raidsEnabled: gm.id === 'sandbox' ? false : cfg.raidsEnabled,
                            permission: gm.id === 'shared_realm' && cfg.permission === 'private' ? 'friends' : cfg.permission,
                          })
                        }
                        className={`p-2.5 rounded-xl border text-left cursor-pointer ${
                          cfg.gameMode === gm.id
                            ? 'border-[#e2a944] bg-[#2e2012]'
                            : 'border-[#d4a145]/25 bg-[#160f0b]'
                        }`}
                      >
                        <div className="text-xs font-bold text-[#f7ebd4]">{gm.title}</div>
                        <div className="text-[11px] text-[#cbb99b]">{gm.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#e6d5b8] mb-1.5">Starting Culture</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(Object.keys(STARTING_CULTURES) as StartingCultureId[]).map((cid) => (
                      <button
                        key={cid}
                        type="button"
                        onClick={() => setCfg({ ...cfg, culture: cid })}
                        className={`p-2.5 rounded-xl border text-left cursor-pointer ${
                          cfg.culture === cid
                            ? 'border-[#e2a944] bg-[#2e2012]'
                            : 'border-[#d4a145]/25 bg-[#160f0b]'
                        }`}
                      >
                        <div className="text-xs font-bold text-[#f7ebd4]">{STARTING_CULTURES[cid].name}</div>
                        <div className="text-[11px] text-[#cbb99b]">{STARTING_CULTURES[cid].bonusLabel}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {step === 7 && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#e6d5b8] mb-1.5">Spectating & Visit Permissions</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { id: 'private', label: 'Private (Solo)' },
                        { id: 'friends', label: 'Friends Allowed' },
                        { id: 'group', label: 'Group Members' },
                        { id: 'invite', label: 'Invite / Watch Request' },
                      ] as Array<{ id: WorldPermissionId; label: string }>
                    ).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setCfg({ ...cfg, permission: p.id })}
                        className={`py-2.5 px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                          cfg.permission === p.id
                            ? 'border-[#e2a944] bg-[#2e2012] text-[#f7ebd4]'
                            : 'border-[#d4a145]/25 bg-[#160f0b] text-[#cbb99b]'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                {canUseCreative && (
                  <label className="flex items-center gap-2.5 p-3 rounded-xl border border-[#49c9a2]/40 bg-[#142c24] text-xs text-[#aef5df] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cfg.isCreative}
                      onChange={(e) => setCfg({ ...cfg, isCreative: e.target.checked })}
                    />
                    <span>Start with Creative Mode enabled (unlimited tools; RP/leaderboards disabled)</span>
                  </label>
                )}

                <div className="p-3 rounded-xl bg-[#160f0b] border border-[#d4a145]/25 text-xs text-[#cbb99b] space-y-1">
                  <div className="font-bold text-[#f0c265]">World Summary</div>
                  <div>Seed: <span className="font-mono text-[#f4ebd9]">{cfg.seed}</span></div>
                  <div>Biome: {TERRAIN_STYLE_PRESETS[cfg.terrainStyle].name} · Grid: {WORLD_SIZE_MAP[cfg.mapSize].label}</div>
                  <div>Culture: {STARTING_CULTURES[cfg.culture].name} · Mode: {cfg.gameMode.replace('_', ' ')}</div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer Controls */}
        <div className="flex items-center justify-between pt-4 mt-3 border-t border-[#d4a145]/25">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="px-4 py-2 rounded-xl bg-[#33241b] disabled:opacity-40 hover:bg-[#463125] text-xs font-semibold text-[#f4ebd9] flex items-center gap-1 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" /> Back
          </button>

          {step < 7 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(7, s + 1))}
              className="px-5 py-2.5 rounded-xl bg-[#e2a944] hover:bg-[#f0be5e] text-xs font-bold text-[#1c130d] flex items-center gap-1 cursor-pointer"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onCreateWorld({ ...cfg, name: cfg.name.trim() || 'New Realm' })}
              className="px-6 py-2.5 rounded-xl bg-[#e2a944] hover:bg-[#f0be5e] text-sm font-display font-bold text-[#1c130d] flex items-center gap-2 cursor-pointer shadow-lg"
            >
              <Sparkles className="w-4 h-4" /> Forge World
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
