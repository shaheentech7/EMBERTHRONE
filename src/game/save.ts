import { GraphicsQuality } from './config';
import {
  CharacterConfig,
  DEFAULT_CHARACTER,
  DEFAULT_WORLD_CONFIG,
  WorldCreatorConfig,
  WorldPermissionId,
} from './platformConfig';
import {
  createInitialGameState,
  createInitialWorldState,
  createWorldGameState,
  GameState,
  getTownHallLevel,
  populateStarterVillage,
} from './rules';
import { getDefaultDiscoveredCodexIds } from './codexConfig';
import { idbDeleteWorld, idbListWorlds, idbLoadWorld, idbSaveWorld } from './indexedDbBackup';

const SAVE_KEY = 'emberthrone_save_v1';
const WORLDS_META_KEY = 'emberthrone_worlds_meta_v1';
const ACTIVE_WORLD_KEY = 'emberthrone_active_world_v1';
const WORLD_DATA_PREFIX = 'emberthrone_world_data_';
const QUALITY_KEY = 'emberthrone_quality_v1';
const BRIGHTNESS_KEY = 'emberthrone_brightness_v1';
const CLARITY_MODE_KEY = 'emberthrone_clarity_mode_v1';
const CHARACTERS_KEY = 'emberthrone_characters_v1';
const ACTIVE_CHAR_KEY = 'emberthrone_active_char_v1';
const EASY_MODE_UI_KEY = 'emberthrone_easy_mode_ui_v1';

export interface LocalWorldMeta {
  worldId: string;
  name: string;
  description: string;
  seed: string;
  terrainStyle: string;
  gameMode: string;
  permission: WorldPermissionId;
  empireLevel: number;
  playTimeSeconds: number;
  isCreative: boolean;
  thumbnail?: string;
  lastPlayedAt: number;
  cloudSyncedAt?: number;
}

export function hydrateGameState(rawState: Partial<GameState> | null | undefined, worldId = 'world_default'): GameState {
  if (!rawState || !Array.isArray(rawState.buildings) || !rawState.buildings.some((b) => b.type === 'town_hall')) {
    return createInitialGameState();
  }
  const base = createInitialGameState();
  const baseWorld = createInitialWorldState();
  const th = rawState.buildings.find((b) => b.type === 'town_hall');
  const thLevel = th ? th.level : 1;
  const castleExpanded = Boolean(rawState.castleExpanded) || thLevel >= 4;

  const fog =
    Array.isArray(rawState.world?.fog) && rawState.world.fog.length === baseWorld.fog.length
      ? rawState.world.fog
      : baseWorld.fog;

  const rawVassals = rawState.world?.vassals;
  const ironholdVassal = {
    ...baseWorld.vassals.ironhold,
    ...(rawVassals?.ironhold || {}),
    pendingTribute: {
      ...baseWorld.vassals.ironhold.pendingTribute,
      ...(rawVassals?.ironhold?.pendingTribute || {}),
    },
    monsterThreat: {
      ...baseWorld.vassals.ironhold.monsterThreat,
      ...(rawVassals?.ironhold?.monsterThreat || {}),
    },
  };
  if (rawState.world?.ironholdConquered && !rawVassals?.ironhold) {
    ironholdVassal.conquered = true;
    ironholdVassal.statusMessage = 'Ironhold is grateful';
  }
  const sunreachVassal = {
    ...baseWorld.vassals.sunreach,
    ...(rawVassals?.sunreach || {}),
    pendingTribute: {
      ...baseWorld.vassals.sunreach.pendingTribute,
      ...(rawVassals?.sunreach?.pendingTribute || {}),
    },
    monsterThreat: {
      ...baseWorld.vassals.sunreach.monsterThreat,
      ...(rawVassals?.sunreach?.monsterThreat || {}),
    },
  };

  return {
    ...base,
    ...rawState,
    worldId: rawState.worldId || worldId,
    worldConfig: { ...DEFAULT_WORLD_CONFIG, ...(rawState.worldConfig || {}) },
    playTimeSeconds: typeof rawState.playTimeSeconds === 'number' ? rawState.playTimeSeconds : 0,
    creativeEnabled: Boolean(rawState.creativeEnabled || rawState.worldConfig?.isCreative),
    monsterCores: typeof rawState.monsterCores === 'number' ? rawState.monsterCores : 0,
    season:
      rawState.season === 'spring' || rawState.season === 'summer' || rawState.season === 'autumn' || rawState.season === 'winter'
        ? rawState.season
        : 'spring',
    resources: { ...base.resources, ...(rawState.resources || {}) },
    units: Array.isArray(rawState.units) ? rawState.units : [],
    trainingQueue: Array.isArray(rawState.trainingQueue) ? rawState.trainingQueue : [],
    enemies: Array.isArray(rawState.enemies) ? rawState.enemies : [],
    heroes: Object.fromEntries(
      Object.entries(base.heroes).map(([id, defVal]) => [id, { ...defVal, ...(rawState.heroes?.[id] || {}) }]),
    ) as GameState['heroes'],
    blacksmith: { ...base.blacksmith, ...(rawState.blacksmith || {}) },
    castleExpanded,
    expansionAnimTimer: typeof rawState.expansionAnimTimer === 'number' ? rawState.expansionAnimTimer : 0,
    raid: { ...base.raid, ...(rawState.raid || {}) },
    equippedCosmetics: {
      buildingSkin: rawState.equippedCosmetics?.buildingSkin ?? null,
      banner: rawState.equippedCosmetics?.banner ?? null,
      effect: rawState.equippedCosmetics?.effect ?? null,
      ...(rawState.equippedCosmetics || {}),
    },
    world: {
      ...baseWorld,
      ...(rawState.world || {}),
      fog,
      lootedRuins: Array.isArray(rawState.world?.lootedRuins) ? rawState.world.lootedRuins : [],
      clearedLairs: Array.isArray(rawState.world?.clearedLairs) ? rawState.world.clearedLairs : [],
      sunreachScouted: Boolean(rawState.world?.sunreachScouted),
      sunreachConquered: Boolean(rawState.world?.sunreachConquered),
      vassals: {
        ironhold: ironholdVassal,
        sunreach: sunreachVassal,
      },
    },
    discoveredCodex: Array.isArray(rawState.discoveredCodex)
      ? Array.from(new Set([...getDefaultDiscoveredCodexIds(), ...rawState.discoveredCodex]))
      : getDefaultDiscoveredCodexIds(),
    claimedCodexTabs: Array.isArray(rawState.claimedCodexTabs) ? rawState.claimedCodexTabs : [],
    research: {
      completed: Array.isArray(rawState.research?.completed) ? rawState.research.completed : [],
      active: rawState.research?.active ?? null,
    },
    caravans: {
      active: Array.isArray(rawState.caravans?.active) ? rawState.caravans.active : [],
      log: Array.isArray(rawState.caravans?.log) ? rawState.caravans.log : [],
    },
    diplomacy: {
      factions: {
        ironhold: { ...base.diplomacy!.factions.ironhold, ...(rawState.diplomacy?.factions?.ironhold || {}) },
        sunreach: { ...base.diplomacy!.factions.sunreach, ...(rawState.diplomacy?.factions?.sunreach || {}) },
        frostspire: { ...base.diplomacy!.factions.frostspire, ...(rawState.diplomacy?.factions?.frostspire || {}) },
      },
    },
    weather: {
      ...base.weather!,
      ...(rawState.weather || {}),
      ignitedBuildingIds: Array.isArray(rawState.weather?.ignitedBuildingIds)
        ? rawState.weather.ignitedBuildingIds
        : [],
    },
    expeditions: {
      ...base.expeditions!,
      ...(rawState.expeditions || {}),
    },
  };
}

export function buildWorldMetaFromState(state: GameState, thumbnail?: string): LocalWorldMeta {
  const cfg = state.worldConfig || DEFAULT_WORLD_CONFIG;
  return {
    worldId: state.worldId || 'world_default',
    name: cfg.name,
    description: cfg.description,
    seed: cfg.seed,
    terrainStyle: cfg.terrainStyle,
    gameMode: cfg.gameMode,
    permission: cfg.permission,
    empireLevel: getTownHallLevel(state),
    playTimeSeconds: Math.floor(state.playTimeSeconds ?? 0),
    isCreative: Boolean(state.creativeEnabled || cfg.isCreative),
    thumbnail,
    lastPlayedAt: Date.now(),
  };
}

export function listLocalWorldsMeta(): LocalWorldMeta[] {
  try {
    const raw = localStorage.getItem(WORLDS_META_KEY);
    if (raw) {
      const list = JSON.parse(raw) as LocalWorldMeta[];
      if (Array.isArray(list) && list.length > 0) {
        return list.sort((a, b) => b.lastPlayedAt - a.lastPlayedAt);
      }
    }
    // Migrate legacy single save or create default slot entry
    const legacyRaw = localStorage.getItem(SAVE_KEY);
    if (legacyRaw) {
      const parsed = JSON.parse(legacyRaw) as { state?: GameState; savedAt?: number };
      if (parsed?.state) {
        const hydrated = hydrateGameState(parsed.state, 'world_default');
        const meta = buildWorldMetaFromState(hydrated);
        meta.lastPlayedAt = parsed.savedAt || Date.now();
        saveLocalWorldMetaList([meta]);
        localStorage.setItem(`${WORLD_DATA_PREFIX}world_default`, JSON.stringify({ version: 1, savedAt: meta.lastPlayedAt, state: hydrated }));
        return [meta];
      }
    }
  } catch {
    // ignore
  }
  return [];
}

function saveLocalWorldMetaList(list: LocalWorldMeta[]): void {
  try {
    localStorage.setItem(WORLDS_META_KEY, JSON.stringify(list.slice(0, 20)));
  } catch {
    // ignore quota errors
  }
}

export function getActiveWorldId(): string {
  try {
    return localStorage.getItem(ACTIVE_WORLD_KEY) || 'world_default';
  } catch {
    return 'world_default';
  }
}

export function setActiveWorldId(worldId: string): void {
  try {
    localStorage.setItem(ACTIVE_WORLD_KEY, worldId);
  } catch {
    // ignore
  }
}

export function hasSavedGame(): boolean {
  try {
    return localStorage.getItem(SAVE_KEY) !== null || listLocalWorldsMeta().length > 0;
  } catch {
    return false;
  }
}

export function saveGameState(state: GameState, thumbnail?: string): void {
  try {
    const worldId = state.worldId || getActiveWorldId() || 'world_default';
    state.worldId = worldId;
    const savedAt = Date.now();
    const payload = JSON.stringify({
      version: 1,
      savedAt,
      state,
    });
    localStorage.setItem(SAVE_KEY, payload);
    localStorage.setItem(`${WORLD_DATA_PREFIX}${worldId}`, payload);
    setActiveWorldId(worldId);

    const existingList = listLocalWorldsMeta();
    const prevMeta = existingList.find((m) => m.worldId === worldId);
    const meta = buildWorldMetaFromState(state, thumbnail ?? prevMeta?.thumbnail);
    const nextList = [meta, ...existingList.filter((m) => m.worldId !== worldId)];
    saveLocalWorldMetaList(nextList);

    // Mirror asynchronously into IndexedDB so casual worlds survive localStorage pressure
    void idbSaveWorld(worldId, payload, savedAt);
  } catch {
    // ignore quota errors
  }
}

export function loadWorldStateById(worldId: string): GameState {
  try {
    const specific = localStorage.getItem(`${WORLD_DATA_PREFIX}${worldId}`);
    if (specific) {
      const parsed = JSON.parse(specific) as { version?: number; state?: GameState };
      if (parsed?.state) return hydrateGameState(parsed.state, worldId);
    }
    if (worldId === 'world_default') {
      const legacy = localStorage.getItem(SAVE_KEY);
      if (legacy) {
        const parsed = JSON.parse(legacy) as { version?: number; state?: GameState };
        if (parsed?.state) return hydrateGameState(parsed.state, 'world_default');
      }
    }
  } catch {
    // ignore
  }
  const fresh = createInitialGameState();
  fresh.worldId = worldId;
  populateStarterVillage(fresh);
  return fresh;
}

export function loadGameState(): GameState {
  const activeId = getActiveWorldId();
  return loadWorldStateById(activeId);
}

export async function recoverWorldsFromIndexedDb(): Promise<number> {
  try {
    const idbRows = await idbListWorlds();
    if (idbRows.length === 0) return 0;
    let restored = 0;
    const metas = listLocalWorldsMeta();
    const existingIds = new Set(metas.map((m) => m.worldId));
    const nextMetas = [...metas];

    for (const row of idbRows) {
      const hasLocal = Boolean(localStorage.getItem(`${WORLD_DATA_PREFIX}${row.worldId}`));
      if (!hasLocal) {
        const parsed = JSON.parse(row.payloadJson) as { state?: Partial<GameState>; savedAt?: number };
        if (parsed?.state) {
          const hydrated = hydrateGameState(parsed.state, row.worldId);
          localStorage.setItem(`${WORLD_DATA_PREFIX}${row.worldId}`, row.payloadJson);
          if (!existingIds.has(row.worldId)) {
            nextMetas.push({
              ...buildWorldMetaFromState(hydrated),
              lastPlayedAt: parsed.savedAt || row.savedAt,
            });
            existingIds.add(row.worldId);
          }
          restored++;
        }
      }
    }
    if (restored > 0) {
      nextMetas.sort((a, b) => b.lastPlayedAt - a.lastPlayedAt);
      saveLocalWorldMetaList(nextMetas);
    }
    return restored;
  } catch {
    return 0;
  }
}

export async function loadWorldFromIndexedDbBackup(worldId: string): Promise<GameState | null> {
  try {
    const rec = await idbLoadWorld(worldId);
    if (!rec) return null;
    const parsed = JSON.parse(rec.payloadJson) as { state?: Partial<GameState> };
    if (!parsed?.state) return null;
    return hydrateGameState(parsed.state, worldId);
  } catch {
    return null;
  }
}

export function createNewWorldSlot(config: WorldCreatorConfig): { meta: LocalWorldMeta; state: GameState } {
  const worldId = `world_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const state = createWorldGameState(config, worldId);
  saveGameState(state);
  const meta = buildWorldMetaFromState(state);
  return { meta, state };
}

export function duplicateWorldSlot(worldId: string): LocalWorldMeta | null {
  const src = loadWorldStateById(worldId);
  const nextId = `world_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const cfg = { ...(src.worldConfig || DEFAULT_WORLD_CONFIG) };
  cfg.name = `${cfg.name} Copy`.slice(0, 48);
  const cloned: GameState = {
    ...src,
    worldId: nextId,
    worldConfig: cfg,
  };
  saveGameState(cloned);
  return buildWorldMetaFromState(cloned);
}

export function renameWorldSlot(worldId: string, newName: string): void {
  const trimmed = newName.trim().slice(0, 48);
  if (!trimmed) return;
  const st = loadWorldStateById(worldId);
  st.worldConfig = { ...(st.worldConfig || DEFAULT_WORLD_CONFIG), name: trimmed };
  saveGameState(st);
}

export function deleteWorldSlot(worldId: string): void {
  try {
    localStorage.removeItem(`${WORLD_DATA_PREFIX}${worldId}`);
    void idbDeleteWorld(worldId);
    const filtered = listLocalWorldsMeta().filter((m) => m.worldId !== worldId);
    saveLocalWorldMetaList(filtered);
    if (getActiveWorldId() === worldId) {
      if (filtered.length > 0) {
        setActiveWorldId(filtered[0].worldId);
      } else {
        localStorage.removeItem(SAVE_KEY);
      }
    }
  } catch {
    // ignore
  }
}

export function exportWorldJsonString(worldId: string): string {
  const st = loadWorldStateById(worldId);
  return JSON.stringify({ format: 'emberthrone_world_v1', exportedAt: new Date().toISOString(), state: st }, null, 2);
}

export function importWorldJsonString(jsonText: string): { ok: boolean; meta?: LocalWorldMeta; state?: GameState; error?: string } {
  try {
    const parsed = JSON.parse(jsonText) as { format?: string; state?: Partial<GameState> };
    const candidate = parsed?.state ?? (parsed as unknown as Partial<GameState>);
    if (!candidate || !Array.isArray(candidate.buildings) || !candidate.buildings.some((b) => b.type === 'town_hall')) {
      return { ok: false, error: 'Invalid Emberthrone world JSON file.' };
    }
    const worldId = `world_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    const hydrated = hydrateGameState(candidate, worldId);
    hydrated.worldId = worldId;
    if (hydrated.worldConfig) {
      hydrated.worldConfig = { ...hydrated.worldConfig, name: `${hydrated.worldConfig.name} (Imported)`.slice(0, 48) };
    }
    saveGameState(hydrated);
    return { ok: true, meta: buildWorldMetaFromState(hydrated), state: hydrated };
  } catch {
    return { ok: false, error: 'Could not parse JSON file.' };
  }
}

export function resetSavedGame(): GameState {
  try {
    localStorage.removeItem(SAVE_KEY);
    const activeId = getActiveWorldId();
    localStorage.removeItem(`${WORLD_DATA_PREFIX}${activeId}`);
    void idbDeleteWorld(activeId);
    const filtered = listLocalWorldsMeta().filter((m) => m.worldId !== activeId);
    saveLocalWorldMetaList(filtered);
  } catch {
    // ignore
  }
  const fresh = createInitialGameState();
  populateStarterVillage(fresh);
  saveGameState(fresh);
  return fresh;
}

export function loadQualitySetting(): GraphicsQuality {
  try {
    const val = localStorage.getItem(QUALITY_KEY);
    if (val === 'auto' || val === 'low' || val === 'medium' || val === 'high') {
      return val;
    }
  } catch {
    // ignore
  }
  return 'auto';
}

export function saveQualitySetting(quality: GraphicsQuality): void {
  try {
    localStorage.setItem(QUALITY_KEY, quality);
  } catch {
    // ignore
  }
}

export function loadBrightnessSetting(): number {
  try {
    const raw = localStorage.getItem(BRIGHTNESS_KEY);
    if (raw) {
      const n = Number(raw);
      if (Number.isFinite(n) && n >= 0.75 && n <= 1.5) return n;
    }
  } catch {
    // ignore
  }
  return 1.1;
}

export function saveBrightnessSetting(val: number): void {
  try {
    const clamped = Math.max(0.75, Math.min(1.5, val));
    localStorage.setItem(BRIGHTNESS_KEY, clamped.toFixed(2));
  } catch {
    // ignore
  }
}

export function loadClarityMode(): boolean {
  try {
    return localStorage.getItem(CLARITY_MODE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveClarityMode(enabled: boolean): void {
  try {
    localStorage.setItem(CLARITY_MODE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore
  }
}

export function loadLocalCharacters(): CharacterConfig[] {
  try {
    const raw = localStorage.getItem(CHARACTERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CharacterConfig[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return [DEFAULT_CHARACTER];
}

export function saveLocalCharacters(chars: CharacterConfig[]): void {
  try {
    localStorage.setItem(CHARACTERS_KEY, JSON.stringify(chars.slice(0, 12)));
  } catch {
    // ignore
  }
}

export function getActiveCharacterId(): string {
  try {
    return localStorage.getItem(ACTIVE_CHAR_KEY) || DEFAULT_CHARACTER.id;
  } catch {
    return DEFAULT_CHARACTER.id;
  }
}

export function setActiveCharacterId(charId: string): void {
  try {
    localStorage.setItem(ACTIVE_CHAR_KEY, charId);
  } catch {
    // ignore
  }
}

export function loadEasyModeUi(): boolean {
  try {
    return localStorage.getItem(EASY_MODE_UI_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveEasyModeUi(enabled: boolean): void {
  try {
    localStorage.setItem(EASY_MODE_UI_KEY, enabled ? '1' : '0');
  } catch {
    // ignore
  }
}
