import {
  BASE_STORAGE_CAP,
  BATTLE_DURATION_SECONDS,
  BLACKSMITH_UPGRADES,
  BUILDINGS,
  BuildingType,
  EMPIRE_TITLES,
  ENEMIES,
  EnemyType,
  GRID_SIZE,
  HEROES,
  HeroId,
  IRONHOLD_STARVE_SECONDS,
  IRONHOLD_TRIBUTE_INTERVAL,
  RAID_INTERVAL_MAX,
  RAID_INTERVAL_MIN,
  RAID_WARNING_SECONDS,
  ResourceMap,
  ResourceType,
  SeasonType,
  STARTING_RESOURCES,
  StrategyType,
  SUNREACH_TRIBUTE_INTERVAL,
  TH4_GRID_SIZE,
  TILE_SIZE,
  TOWN_HALL_BUILDERS,
  TOWN_HALL_POP_BASE,
  TOWN_HALL_STORAGE_BONUS,
  TOWN_HALL_UPGRADE_COSTS,
  UNITS,
  UnitType,
  VASSALS_CONFIG,
  VassalId,
  WAR_STRATEGIES,
  WORLD_MAP_COLS,
  WORLD_MAP_ROWS,
  WORLD_NODES,
  WorldNodeId,
} from './config';
import {
  CODEX_TABS,
  CodexTabId,
  getDefaultDiscoveredCodexIds,
  isCodexTabComplete,
} from './codexConfig';

import {
  DEFAULT_WORLD_CONFIG,
  STARTING_CULTURES,
  WORLD_SIZE_MAP,
  WorldCreatorConfig,
} from './platformConfig';
import {
  computeCaravanReturn,
  computeResearchBonuses,
  DIPLOMACY_FACTIONS,
  DiplomaticFactionId,
  DISASTER_ROTATION_ORDER,
  EXPEDITIONS,
  RESEARCH_TREE,
  ResearchBonusSummary,
  TRADE_ROUTES,
  TradeRouteId,
  WEATHER_EVENTS,
  WeatherEventId,
} from './desktopClarityConfig';
import {
  ARMY_FORMATIONS,
  computeHappinessBreakdown,
  computeUnitCounterMultiplier,
  FormationId,
  getHeroDef,
  getUnitDef,
  HappinessBreakdown,
  UnitCategory8,
} from './kingdomCatalog';
import { computeCastleStats, getCastlePieceDef } from './castleCatalog';
import type { ModelStyle } from './modularModels';

export interface CompactCastlePiece {
  id?: string;
  p: string;
  x: number;
  y: number;
  z: number;
  r: number;
  m?: ModelStyle;
  c?: string;
}

export interface BuildingInstance {
  id: string;
  type: BuildingType;
  gx: number;
  gz: number;
  level: number;
  hp: number;
  maxHp: number;
  status: 'constructing' | 'active' | 'upgrading' | 'rubble';
  timerRemaining: number;
  timerTotal: number;
  storedResource: number;
  attackCooldown: number;
  coreEmpowered?: boolean;
}

export interface TrainingItem {
  id: string;
  unitType: UnitType;
  buildingId: string;
  remaining: number;
  total: number;
}

export interface UnitInstance {
  id: string;
  type: UnitType;
  hp: number;
  maxHp: number;
  x: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  attackCooldown: number;
  state: 'idle' | 'moving' | 'attacking';
  targetEnemyId: string | null;
  campSlot: number;
}

export interface HeroState {
  unlocked: boolean;
  level: number; // 1..5 when unlocked
  restRemaining: number; // seconds resting in Hero Hall if fallen
}

export type BlacksmithLevels = Record<'blades' | 'armor' | 'fletching' | 'saddle', number>;

export interface EnemyInstance {
  id: string;
  type: EnemyType;
  hp: number;
  maxHp: number;
  x: number;
  z: number;
  yaw: number;
  attackCooldown: number;
  state: 'marching' | 'attacking' | 'fleeing' | 'dying';
  deathTimer: number;
  stolenTotal: number;
  burrowed?: boolean;
  burrowTimer?: number;
}

export interface RaidState {
  phase: 'idle' | 'warning' | 'active';
  nextRaidIn: number;
  warningRemaining: number;
  spawnEdge: 'north' | 'south' | 'east' | 'west';
  waveNumber: number;
  raidersRemainingToSpawn: number;
  stolenSummary: ResourceMap;
  lootEarned: ResourceMap;
}

export interface MapWaypoint {
  col: number;
  row: number;
}

export interface WorldExpedition {
  targetNodeId: WorldNodeId;
  viaBypass: boolean;
  path: MapWaypoint[];
  progress: number; // 0..1
  duration: number;
  currentCol: number;
  currentRow: number;
}

export interface VassalState {
  conquered: boolean;
  rebelled: boolean;
  loyalty: number; // 0..100
  tributeTimer: number;
  pendingTribute: ResourceMap;
  monsterThreat: {
    active: boolean;
    enemyType: EnemyType;
    nextThreatIn: number;
    timeRemaining: number;
  };
  statusMessage: string;
}

export interface WorldMapState {
  fog: number[];
  lootedRuins: WorldNodeId[];
  clearedLairs: WorldNodeId[];
  ironholdScouted: boolean;
  ironholdConquered: boolean;
  sunreachScouted: boolean;
  sunreachConquered: boolean;
  tributeTimer: number;
  starveRemaining: number;
  starveComplete: boolean;
  selectedStrategy: StrategyType;
  sabotageTarget: 'granary' | 'powder_store' | 'water_cistern' | 'armoury';
  scoutMission: WorldExpedition | null;
  armyMarch: WorldExpedition | null;
  vassals: Record<VassalId, VassalState>;
}

export interface BattleStructure {
  id: string;
  kind:
    | 'wall'
    | 'gate'
    | 'tower'
    | 'barracks'
    | 'granary'
    | 'powder_store'
    | 'throne_hall'
    | 'lair_totem'
    | 'tent'
    | 'water_cistern'
    | 'armoury'
    | 'royal_palace';
  label: string;
  x: number;
  z: number;
  w: number;
  d: number;
  hp: number;
  maxHp: number;
  destroyed: boolean;
  open?: boolean;
  isWooden?: boolean;
  ignitedTimer?: number;
  attackRange?: number;
  attackDamage?: number;
  attackCooldown?: number;
  timer?: number;
  weight: number;
}

export interface BattleUnit {
  id: string;
  sourceUnitId: string;
  type: UnitType;
  hp: number;
  maxHp: number;
  x: number;
  z: number;
  yaw: number;
  attackCooldown: number;
  state: 'idle' | 'moving' | 'attacking';
  chargeReady?: boolean;
  isAlly?: boolean;
}

export interface BattleHero {
  id: HeroId;
  level: number;
  hp: number;
  maxHp: number;
  x: number;
  z: number;
  yaw: number;
  attackCooldown: number;
  abilityCooldown: number;
  abilityActiveRemaining: number;
  moveTarget: { x: number; z: number } | null;
  state: 'idle' | 'moving' | 'attacking';
  fallen: boolean;
}

export interface BattleTrap {
  id: string;
  kind: 'spike_pit' | 'hidden_archer';
  x: number;
  z: number;
  revealed: boolean;
  triggered: boolean;
}

export interface BurningZone {
  id: string;
  x: number;
  z: number;
  radius: number;
  remaining: number;
  dps: number;
}

export type BattleTarget =
  | 'lair_goblin'
  | 'lair_troll'
  | 'lair_frost_wolves'
  | 'lair_sand_wyrm'
  | 'ironhold'
  | 'sunreach'
  | 'defend_ironhold'
  | 'defend_sunreach'
  | 'eclipse_raid';

export interface BattleState {
  target: BattleTarget;
  phase: 'fighting' | 'slowmo' | 'victory' | 'defeat';
  timeRemaining: number;
  slowmoTimer: number;
  isNight: boolean;
  isDesert: boolean;
  strategy: StrategyType;
  sabotageTarget: WorldMapState['sabotageTarget'];
  reserveRoster: Array<{ id: string; type: UnitType; hp: number; maxHp: number }>;
  deployedUnits: BattleUnit[];
  heroes: BattleHero[];
  selectedHeroId: HeroId | null;
  structures: BattleStructure[];
  defenders: EnemyInstance[];
  traps: BattleTrap[];
  burningZones: BurningZone[];
  cisternWeakTimer: number | null;
  cisternWeakApplied: boolean;
  armouryTimer: number;
  counterRaidTriggered: boolean;
  counterRaidWarningTimer: number;
  counterRaidMessage: string | null;
  allianceStrikeUsed: boolean;
  destructionPercent: number;
  throneDestroyed: boolean;
  rewards: {
    gold: number;
    monsterCores: number;
    food: number;
    wood: number;
    stone: number;
  };
  researchCompleted?: string[];
}

export interface GameState {
  resources: ResourceMap;
  monsterCores: number;
  season: SeasonType;
  buildings: BuildingInstance[];
  units: UnitInstance[];
  trainingQueue: TrainingItem[];
  enemies: EnemyInstance[];
  heroes: Record<HeroId, HeroState>;
  blacksmith: BlacksmithLevels;
  castleExpanded: boolean;
  expansionAnimTimer: number;
  raid: RaidState;
  world: WorldMapState;
  timeOfDay: number;
  elapsedSeconds: number;
  nextIdCounter: number;
  tutorialDismissed: boolean;
  raidsSurvived: number;
  // Part 6 Hub, World Creator, Creative Mode & Cosmetics
  worldId?: string;
  worldConfig?: WorldCreatorConfig;
  playTimeSeconds?: number;
  creativeEnabled?: boolean;
  extraBuilderBoostUntil?: number;
  equippedCosmetics?: {
    buildingSkin: string | null;
    banner: string | null;
    effect: string | null;
    outfit?: string | null;
    headgear?: string | null;
    cape?: string | null;
    gloves?: string | null;
    boots?: string | null;
    belt?: string | null;
    shoulders?: string | null;
    mask?: string | null;
    eyes?: string | null;
    weapon?: string | null;
    shield?: string | null;
    wallSkin?: string | null;
    heroSkin?: string | null;
    companion?: string | null;
    mount?: string | null;
    victoryPose?: string | null;
    hairstyle?: string | null;
    beard?: string | null;
    tattoo?: string | null;
    facepaint?: string | null;
    profileFrame?: string | null;
    chatBubble?: string | null;
    nameColor?: string | null;
    title?: string | null;
  };
  discoveredCodex?: string[];
  claimedCodexTabs?: string[];
  research?: {
    completed: string[];
    active: { techId: string; remaining: number; total: number } | null;
  };
  caravans?: {
    active: Array<{ id: string; routeId: TradeRouteId; escorted: boolean; remaining: number; duration: number }>;
    log: Array<{ id: string; routeName: string; escorted: boolean; ambushed: boolean; resource: ResourceType; amount: number; atMs: number }>;
  };
  diplomacy?: {
    factions: Record<
      DiplomaticFactionId,
      {
        relation: number;
        peaceUntilMs: number;
        tradePactUntilMs: number;
        lastGiftAtMs: number;
        jointAttackUntilMs: number;
      }
    >;
  };
  weather?: {
    current: WeatherEventId;
    remaining: number;
    next: WeatherEventId;
    rotationIndex: number;
    ignitedBuildingIds: string[];
    droughtActive: boolean;
    floodActive: boolean;
  };
  expeditions?: {
    active: { id: string; expeditionId: string; remaining: number; duration: number; endsAtMs: number; startedAtMs: number } | null;
    treasureSpot: { col: number; row: number; gold: number; cores: number } | null;
    completedCount: number;
  };
  // Kingdom Builder v2 Systems
  formation?: FormationId;
  armyPresets?: ArmyPreset[];
  buildQueue?: QueuedBuildItem[];
  happiness?: HappinessBreakdown;
  unitUpgrades?: Partial<Record<UnitCategory8, number>>;
  castleDesign?: {
    name?: string;
    pieces: CompactCastlePiece[];
    theme?: string;
    updatedAtMs?: number;
  };
  activePolicyId?: string;
  policyChangedAtMs?: number;
  ships?: Array<{ id: string; type: string; missionId?: string; remaining?: number; duration?: number; rewardGold?: number }>;
  logbook?: Array<{ id: string; title: string; summary: string; atMs: number; icon?: string }>;
  campaignChapter?: number;
}

export interface QueuedBuildItem {
  id: string;
  type: BuildingType;
  gx: number;
  gz: number;
}

export interface ArmyPreset {
  id: string;
  name: string;
  formation: FormationId;
  counts: Record<string, number>;
}

export function createInitialFogGrid(): number[] {
  const fog = new Array<number>(WORLD_MAP_COLS * WORLD_MAP_ROWS).fill(0);
  const emp = WORLD_NODES.empire;
  revealFogAround(fog, emp.col, emp.row, 6.5);
  return fog;
}

export function revealFogAround(fog: number[], col: number, row: number, radius: number): void {
  const r2 = radius * radius;
  const minC = Math.max(0, Math.floor(col - radius));
  const maxC = Math.min(WORLD_MAP_COLS - 1, Math.ceil(col + radius));
  const minR = Math.max(0, Math.floor(row - radius));
  const maxR = Math.min(WORLD_MAP_ROWS - 1, Math.ceil(row + radius));
  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      const dc = c - col;
      const dr = r - row;
      if (dc * dc + dr * dr <= r2) {
        fog[r * WORLD_MAP_COLS + c] = 1;
      }
    }
  }
}

export function isWorldNodeRevealed(world: WorldMapState, nodeId: WorldNodeId): boolean {
  const node = WORLD_NODES[nodeId];
  const idx = Math.round(node.row) * WORLD_MAP_COLS + Math.round(node.col);
  return (world.fog[idx] ?? 0) === 1;
}

export function createInitialVassalState(id: VassalId): VassalState {
  const cfg = VASSALS_CONFIG[id];
  return {
    conquered: false,
    rebelled: false,
    loyalty: 78,
    tributeTimer: cfg.tributeInterval,
    pendingTribute: { food: 0, wood: 0, stone: 0, gold: 0 },
    monsterThreat: {
      active: false,
      enemyType: id === 'ironhold' ? 'frost_wolf' : 'sand_wyrm',
      nextThreatIn: 145,
      timeRemaining: 0,
    },
    statusMessage: `${cfg.name} is independent`,
  };
}

export function createInitialWorldState(): WorldMapState {
  return {
    fog: createInitialFogGrid(),
    lootedRuins: [],
    clearedLairs: [],
    ironholdScouted: false,
    ironholdConquered: false,
    sunreachScouted: false,
    sunreachConquered: false,
    tributeTimer: IRONHOLD_TRIBUTE_INTERVAL,
    starveRemaining: 0,
    starveComplete: false,
    selectedStrategy: 'direct',
    sabotageTarget: 'powder_store',
    scoutMission: null,
    armyMarch: null,
    vassals: {
      ironhold: createInitialVassalState('ironhold'),
      sunreach: createInitialVassalState('sunreach'),
    },
  };
}

export function createInitialGameState(seedTimeOfDay = 0.28): GameState {
  const thCfg = BUILDINGS.town_hall;
  const center = Math.floor((GRID_SIZE - thCfg.size) / 2);
  const townHall: BuildingInstance = {
    id: 'b_town_hall',
    type: 'town_hall',
    gx: center,
    gz: center,
    level: 1,
    hp: thCfg.maxHp[0],
    maxHp: thCfg.maxHp[0],
    status: 'active',
    timerRemaining: 0,
    timerTotal: 0,
    storedResource: 0,
    attackCooldown: 0,
  };

  return {
    resources: { ...STARTING_RESOURCES },
    monsterCores: 0,
    season: 'spring',
    buildings: [townHall],
    units: [],
    trainingQueue: [],
    enemies: [],
    heroes: Object.fromEntries(
      Object.keys(HEROES).map((id) => [id, { unlocked: false, level: 1, restRemaining: 0 }]),
    ) as Record<HeroId, HeroState>,
    blacksmith: {
      blades: 0,
      armor: 0,
      fletching: 0,
      saddle: 0,
    },
    castleExpanded: false,
    expansionAnimTimer: 0,
    raid: {
      phase: 'idle',
      nextRaidIn: 270,
      warningRemaining: 0,
      spawnEdge: 'north',
      waveNumber: 0,
      raidersRemainingToSpawn: 0,
      stolenSummary: { food: 0, wood: 0, stone: 0, gold: 0 },
      lootEarned: { food: 0, wood: 0, stone: 0, gold: 0 },
    },
    world: createInitialWorldState(),
    timeOfDay: seedTimeOfDay,
    elapsedSeconds: 0,
    nextIdCounter: 2,
    tutorialDismissed: false,
    raidsSurvived: 0,
    worldId: 'world_default',
    worldConfig: { ...DEFAULT_WORLD_CONFIG },
    playTimeSeconds: 0,
    creativeEnabled: false,
    extraBuilderBoostUntil: 0,
    equippedCosmetics: { buildingSkin: null, banner: null, effect: null },
    discoveredCodex: getDefaultDiscoveredCodexIds(),
    claimedCodexTabs: [],
    research: { completed: [], active: null },
    caravans: { active: [], log: [] },
    diplomacy: {
      factions: {
        ironhold: {
          relation: DIPLOMACY_FACTIONS.ironhold.initialRelation,
          peaceUntilMs: 0,
          tradePactUntilMs: 0,
          lastGiftAtMs: 0,
          jointAttackUntilMs: 0,
        },
        sunreach: {
          relation: DIPLOMACY_FACTIONS.sunreach.initialRelation,
          peaceUntilMs: 0,
          tradePactUntilMs: 0,
          lastGiftAtMs: 0,
          jointAttackUntilMs: 0,
        },
        frostspire: {
          relation: DIPLOMACY_FACTIONS.frostspire.initialRelation,
          peaceUntilMs: 0,
          tradePactUntilMs: 0,
          lastGiftAtMs: 0,
          jointAttackUntilMs: 0,
        },
      },
    },
    weather: {
      current: 'clear',
      remaining: WEATHER_EVENTS.clear.durationSec,
      next: DISASTER_ROTATION_ORDER[1] ?? 'bountiful_harvest',
      rotationIndex: 0,
      ignitedBuildingIds: [],
      droughtActive: false,
      floodActive: false,
    },
    expeditions: {
      active: null,
      treasureSpot: null,
      completedCount: 0,
    },
    formation: 'line',
    armyPresets: [],
    buildQueue: [],
    unitUpgrades: {},
    logbook: [],
    campaignChapter: 1,
  };
}

export function discoverCodexEntry(state: GameState, entryId: string): boolean {
  if (!state.discoveredCodex) {
    state.discoveredCodex = getDefaultDiscoveredCodexIds();
  }
  if (state.discoveredCodex.includes(entryId)) return false;
  state.discoveredCodex.push(entryId);
  return true;
}

export function syncCodexDiscoveriesFromState(state: GameState): void {
  if (!state.discoveredCodex) {
    state.discoveredCodex = getDefaultDiscoveredCodexIds();
  }
  for (const d of getDefaultDiscoveredCodexIds()) {
    discoverCodexEntry(state, d);
  }
  for (const b of state.buildings) {
    discoverCodexEntry(state, `building:${b.type}`);
  }
  for (const u of state.units) {
    discoverCodexEntry(state, `unit:${u.type}`);
  }
  for (const q of state.trainingQueue) {
    discoverCodexEntry(state, `unit:${q.unitType}`);
  }
  for (const [hid, hs] of Object.entries(state.heroes)) {
    if (hs?.unlocked) discoverCodexEntry(state, `hero:${hid}`);
  }
  if (state.monsterCores > 0) discoverCodexEntry(state, 'currency:monster_core');

  const w = state.world;
  if (w.clearedLairs.includes('lair_goblin')) discoverCodexEntry(state, 'monster:goblin');
  if (w.clearedLairs.includes('lair_troll')) {
    discoverCodexEntry(state, 'monster:troll');
    discoverCodexEntry(state, 'currency:monster_core');
  }
  if (w.clearedLairs.includes('lair_frost_wolves')) discoverCodexEntry(state, 'monster:frost_wolf');
  if (w.clearedLairs.includes('lair_sand_wyrm')) {
    discoverCodexEntry(state, 'monster:sand_wyrm');
    discoverCodexEntry(state, 'currency:monster_core');
  }
  if (w.ironholdScouted || w.ironholdConquered) {
    discoverCodexEntry(state, 'empire:ironhold');
    discoverCodexEntry(state, 'monster:iron_guard');
    discoverCodexEntry(state, 'strategy:sabotage');
    discoverCodexEntry(state, 'strategy:starve');
    discoverCodexEntry(state, 'strategy:bribe');
  }
  if (w.sunreachScouted || w.sunreachConquered) {
    discoverCodexEntry(state, 'empire:sunreach');
    discoverCodexEntry(state, 'monster:sunreach_cavalry');
    discoverCodexEntry(state, 'strategy:canyon_ambush');
    discoverCodexEntry(state, 'strategy:alliance_strike');
  }
}

export function claimCodexTabRewardLocal(state: GameState, tabId: CodexTabId): boolean {
  syncCodexDiscoveriesFromState(state);
  const discovered = state.discoveredCodex ?? [];
  if (!isCodexTabComplete(tabId, discovered)) return false;
  if (!state.claimedCodexTabs) state.claimedCodexTabs = [];
  if (state.claimedCodexTabs.includes(tabId)) return false;
  const tab = CODEX_TABS.find((t) => t.id === tabId);
  if (!tab) return false;
  state.claimedCodexTabs.push(tabId);
  const cap = getStorageCap(state);
  addResourceCapped(state.resources, 'gold', tab.rewardCrowns, cap);
  return true;
}

export function populateStarterVillage(state: GameState): void {
  const th = getTownHall(state);
  const grid = getGridSize(state);
  const starterSpecs: Array<{ id: string; type: BuildingType; dx: number; dz: number; stored?: number }> = [
    { id: 'b_start_house_1', type: 'house', dx: -4, dz: -1 },
    { id: 'b_start_house_2', type: 'house', dx: 5, dz: -1 },
    { id: 'b_start_farm_1', type: 'farm', dx: -4, dz: 3, stored: 18 },
    { id: 'b_start_lumber_1', type: 'lumber_camp', dx: 5, dz: 3, stored: 15 },
    { id: 'b_start_well_1', type: 'well', dx: 1, dz: 5 },
  ];

  for (const spec of starterSpecs) {
    if (state.buildings.some((b) => b.id === spec.id)) continue;
    const cfg = BUILDINGS[spec.type];
    const gx = Math.max(0, Math.min(grid - cfg.size, th.gx + spec.dx));
    const gz = Math.max(0, Math.min(grid - cfg.size, th.gz + spec.dz));
    // Verify no overlap before placing
    const overlaps = state.buildings.some((other) => {
      const oSize = BUILDINGS[other.type].size;
      return gx < other.gx + oSize && gx + cfg.size > other.gx && gz < other.gz + oSize && gz + cfg.size > other.gz;
    });
    if (overlaps) continue;
    state.buildings.push({
      id: spec.id,
      type: spec.type,
      gx,
      gz,
      level: 1,
      hp: cfg.maxHp[0],
      maxHp: cfg.maxHp[0],
      status: 'active',
      timerRemaining: 0,
      timerTotal: 0,
      storedResource: spec.stored ?? 0,
      attackCooldown: 0,
    });
    discoverCodexEntry(state, `building:${spec.type}`);
  }
  state.nextIdCounter = Math.max(state.nextIdCounter, 10);
}

export function createWorldGameState(
  worldConfig: WorldCreatorConfig,
  worldId = `world_${Date.now()}`,
  seedTimeOfDay = 0.28,
  skipStarterVillage = false,
): GameState {
  const baseGrid = WORLD_SIZE_MAP[worldConfig.mapSize].grid;
  const thCfg = BUILDINGS.town_hall;
  const center = Math.floor((baseGrid - thCfg.size) / 2);
  const culture = STARTING_CULTURES[worldConfig.culture];
  const scale = Math.max(0.5, Math.min(2.5, worldConfig.startingResourceScale || 1));

  const townHall: BuildingInstance = {
    id: 'b_town_hall',
    type: 'town_hall',
    gx: center,
    gz: center,
    level: 1,
    hp: thCfg.maxHp[0],
    maxHp: thCfg.maxHp[0],
    status: 'active',
    timerRemaining: 0,
    timerTotal: 0,
    storedResource: 0,
    attackCooldown: 0,
  };

  const baseState = createInitialGameState(seedTimeOfDay);
  const season = worldConfig.seasonMode === 'cycling' ? 'spring' : worldConfig.seasonMode;
  const resources: ResourceMap = {
    food: Math.round((STARTING_RESOURCES.food + culture.foodBonus) * scale),
    wood: Math.round((STARTING_RESOURCES.wood + culture.woodBonus) * scale),
    stone: Math.round((STARTING_RESOURCES.stone + culture.stoneBonus) * scale),
    gold: Math.round((STARTING_RESOURCES.gold + culture.goldBonus) * scale),
  };
  if (worldConfig.isCreative) {
    resources.food = 99999;
    resources.wood = 99999;
    resources.stone = 99999;
    resources.gold = 99999;
  }

  const nextState: GameState = {
    ...baseState,
    season,
    resources,
    monsterCores: worldConfig.isCreative ? 99 : 0,
    buildings: [townHall],
    worldId,
    worldConfig: { ...worldConfig },
    playTimeSeconds: 0,
    creativeEnabled: Boolean(worldConfig.isCreative),
    castleExpanded: baseGrid >= TH4_GRID_SIZE,
    raid: {
      ...baseState.raid,
      nextRaidIn: worldConfig.gameMode === 'survival' ? 65 : 270,
    },
  };
  if (!skipStarterVillage) {
    populateStarterVillage(nextState);
  }
  return nextState;
}

export function getGridSize(state: GameState): number {
  const cfgGrid = state.worldConfig ? WORLD_SIZE_MAP[state.worldConfig.mapSize].grid : GRID_SIZE;
  if (state.castleExpanded || getTownHallLevel(state) >= 4) {
    return Math.max(TH4_GRID_SIZE, cfgGrid);
  }
  return cfgGrid;
}

export function getWorldHalfExtent(state: GameState): number {
  return (getGridSize(state) * TILE_SIZE) / 2;
}

export function gridToWorldCenter(
  gx: number,
  gz: number,
  size: number,
  gridSize = GRID_SIZE,
): { x: number; z: number } {
  const halfExtent = (gridSize * TILE_SIZE) / 2;
  const centerTileX = gx + size / 2;
  const centerTileZ = gz + size / 2;
  return {
    x: centerTileX * TILE_SIZE - halfExtent,
    z: centerTileZ * TILE_SIZE - halfExtent,
  };
}

export function worldToGridTile(
  wx: number,
  wz: number,
  size: number,
  gridSize = GRID_SIZE,
): { gx: number; gz: number } {
  const halfExtent = (gridSize * TILE_SIZE) / 2;
  const tileF_X = (wx + halfExtent) / TILE_SIZE - size / 2;
  const tileF_Z = (wz + halfExtent) / TILE_SIZE - size / 2;
  return {
    gx: Math.round(tileF_X),
    gz: Math.round(tileF_Z),
  };
}

export function getTownHall(state: GameState): BuildingInstance {
  const th = state.buildings.find((b) => b.type === 'town_hall');
  if (!th) {
    throw new Error('Town Hall missing from game state');
  }
  return th;
}

export function getTownHallLevel(state: GameState): number {
  const th = state.buildings.find((b) => b.type === 'town_hall');
  return th ? th.level : 1;
}

export function getEmpireTitle(level: number): string {
  return EMPIRE_TITLES[level] ?? 'Kingdom';
}

export function getBuildingDisplayName(type: BuildingType, level: number): string {
  if (type === 'town_hall' && level >= 4) return 'Castle';
  return BUILDINGS[type].name;
}

export function isVassalLoyal(state: GameState, id: VassalId): boolean {
  const v = state.world.vassals[id];
  return Boolean(v && v.conquered && !v.rebelled);
}

export function getResearchBonuses(state: Pick<GameState, 'research'>): ResearchBonusSummary {
  return computeResearchBonuses(state.research?.completed ?? []);
}

export function getWallEffectiveMaxHp(state: GameState, b: BuildingInstance): number {
  const cfg = BUILDINGS.wall;
  const base = cfg.maxHp[Math.min(cfg.maxHp.length - 1, b.level - 1)];
  const coreMult = b.coreEmpowered ? 1.25 : 1.0;
  const vassalMult = isVassalLoyal(state, 'ironhold') ? 1.15 : 1.0;
  const resMult = getResearchBonuses(state).buildingHpMult;
  return Math.round(base * coreMult * vassalMult * resMult);
}

export function getStorageCap(state: GameState): number {
  const thLevel = getTownHallLevel(state);
  const thBonus = TOWN_HALL_STORAGE_BONUS[Math.min(TOWN_HALL_STORAGE_BONUS.length - 1, Math.max(0, thLevel - 1))] ?? 0;
  let cap = BASE_STORAGE_CAP + thBonus;
  for (const b of state.buildings) {
    if (b.type === 'town_hall' || b.status === 'constructing' || b.status === 'rubble') continue;
    const cfg = BUILDINGS[b.type];
    if (cfg?.storageBonus && cfg.storageBonus.length > 0) {
      cap += cfg.storageBonus[Math.min(cfg.storageBonus.length - 1, Math.max(0, b.level - 1))];
    }
  }
  return cap + getResearchBonuses(state).storageCapBonus;
}

export function getMaxBuilders(state: GameState): number {
  const thLevel = getTownHallLevel(state);
  const base = TOWN_HALL_BUILDERS[Math.min(TOWN_HALL_BUILDERS.length - 1, Math.max(0, thLevel - 1))] ?? 3;
  const boostBonus = (state.extraBuilderBoostUntil ?? 0) > Date.now() ? 1 : 0;
  return base + boostBonus + (state.creativeEnabled ? 6 : 0);
}

export function getBusyBuilders(state: GameState): number {
  let busy = 0;
  for (const b of state.buildings) {
    if (b.status === 'constructing' || b.status === 'upgrading') {
      busy++;
    }
  }
  return busy;
}

export function getPopulationCap(state: GameState): number {
  const thLevel = getTownHallLevel(state);
  let cap = TOWN_HALL_POP_BASE[Math.min(TOWN_HALL_POP_BASE.length - 1, Math.max(0, thLevel - 1))] ?? 5;
  for (const b of state.buildings) {
    if (b.type === 'town_hall' || b.status === 'constructing' || b.status === 'rubble') continue;
    const cfg = BUILDINGS[b.type];
    if (cfg?.popCapBonus && cfg.popCapBonus.length > 0) {
      cap += cfg.popCapBonus[Math.min(cfg.popCapBonus.length - 1, Math.max(0, b.level - 1))];
    }
  }
  return cap;
}

export function getArmyCap(state: GameState): number {
  let cap = 0;
  for (const b of state.buildings) {
    if (b.status === 'constructing' || b.status === 'rubble') continue;
    const cfg = BUILDINGS[b.type];
    if (cfg?.armyCapBonus && cfg.armyCapBonus.length > 0) {
      cap += cfg.armyCapBonus[Math.min(cfg.armyCapBonus.length - 1, Math.max(0, b.level - 1))];
    }
  }
  return cap;
}

export function getHappinessBreakdown(state: GameState): HappinessBreakdown {
  let foodProducersCount = 0;
  let entertainmentBuildingsCount = 0;
  let defenseBuildingsCount = 0;
  for (const b of state.buildings) {
    if (b.status === 'constructing' || b.status === 'rubble') continue;
    const cfg = BUILDINGS[b.type];
    if (cfg?.produces === 'food') foodProducersCount++;
    if (cfg?.category === 'civic' || b.type === 'tavern' || b.type === 'bakery' || b.type === 'flower_garden' || b.type === 'gazebo' || b.type === 'king_statue') {
      entertainmentBuildingsCount++;
    }
    if (cfg?.category === 'defense') defenseBuildingsCount++;
  }
  const castleStats = computeCastleStats(state.castleDesign?.pieces ?? []);
  const result = computeHappinessBreakdown({
    popUsed: getUsedPopulation(state),
    popCap: getPopulationCap(state),
    foodStock: state.resources.food,
    foodProducersCount,
    entertainmentBuildingsCount,
    defenseBuildingsCount,
    castleBeautyScore: castleStats.beautyScore,
  });
  state.happiness = result;
  return result;
}

export function getUsedPopulation(state: GameState): number {
  let used = 0;
  for (const u of state.units) {
    used += UNITS[u.type].popUse;
  }
  for (const q of state.trainingQueue) {
    used += UNITS[q.unitType].popUse;
  }
  return used;
}

export function getArmyCount(state: GameState): number {
  return state.units.length + state.trainingQueue.length;
}

export function canAfford(resources: ResourceMap, cost: Partial<ResourceMap>): boolean {
  for (const key of ['food', 'wood', 'stone', 'gold'] as ResourceType[]) {
    const req = cost[key] ?? 0;
    if (resources[key] < req) return false;
  }
  return true;
}

export function spendResources(resources: ResourceMap, cost: Partial<ResourceMap>): void {
  for (const key of ['food', 'wood', 'stone', 'gold'] as ResourceType[]) {
    resources[key] = Math.max(0, resources[key] - (cost[key] ?? 0));
  }
}

export function addResourceCapped(
  resources: ResourceMap,
  type: ResourceType,
  amount: number,
  cap: number,
): number {
  const prev = resources[type];
  const next = Math.min(cap, prev + amount);
  resources[type] = next;
  return next - prev;
}

export function getUpgradeCost(
  building: BuildingInstance,
): { cost: Partial<ResourceMap>; time: number; cores?: number } | null {
  const cfg = BUILDINGS[building.type];
  if (building.level >= cfg.maxLevel) return null;
  const nextLevel = building.level + 1;
  if (building.type === 'town_hall') {
    return TOWN_HALL_UPGRADE_COSTS[nextLevel] ?? null;
  }
  const mult = Math.pow(cfg.upgradeCostMultiplier, building.level);
  const cost: Partial<ResourceMap> = {};
  for (const key of ['food', 'wood', 'stone', 'gold'] as ResourceType[]) {
    const base = cfg.cost[key];
    if (base) {
      cost[key] = Math.round((base * mult) / 5) * 5;
    }
  }
  const cores = nextLevel === 3 && cfg.lv3RequiresCore ? 1 : 0;
  return {
    cost,
    time: Math.round(cfg.buildTime * (1 + building.level * 0.45)),
    cores,
  };
}

export function canPlaceBuilding(
  state: GameState,
  type: BuildingType,
  gx: number,
  gz: number,
  ignoreBuildingId?: string,
): { ok: boolean; reason?: string } {
  const cfg = BUILDINGS[type];
  const activeGridSize = getGridSize(state);
  if (gx < 0 || gz < 0 || gx + cfg.size > activeGridSize || gz + cfg.size > activeGridSize) {
    return { ok: false, reason: 'Out of base bounds' };
  }
  const thLevel = getTownHallLevel(state);
  if (thLevel < cfg.minTownHallLevel && !ignoreBuildingId) {
    return {
      ok: false,
      reason: cfg.minTownHallLevel === 4 ? 'Requires Castle (Town Hall Lv 4)' : `Requires Town Hall Lv ${cfg.minTownHallLevel}`,
    };
  }

  for (const other of state.buildings) {
    if (other.id === ignoreBuildingId) continue;
    const oSize = BUILDINGS[other.type].size;
    const overlapX = gx < other.gx + oSize && gx + cfg.size > other.gx;
    const overlapZ = gz < other.gz + oSize && gz + cfg.size > other.gz;
    if (overlapX && overlapZ) {
      return { ok: false, reason: 'Tile occupied' };
    }
  }
  return { ok: true };
}

export function startBuildingPlacement(
  state: GameState,
  type: BuildingType,
  gx: number,
  gz: number,
): { ok: boolean; building?: BuildingInstance; error?: string } {
  if (type === 'town_hall') return { ok: false, error: 'Cannot build another Town Hall' };
  const placement = canPlaceBuilding(state, type, gx, gz);
  if (!placement.ok) return { ok: false, error: placement.reason };

  if (getBusyBuilders(state) >= getMaxBuilders(state)) {
    return { ok: false, error: 'All builders busy' };
  }

  const cfg = BUILDINGS[type];
  if (!state.creativeEnabled && !canAfford(state.resources, cfg.cost)) {
    return { ok: false, error: 'Not enough resources' };
  }

  if (!state.creativeEnabled) {
    spendResources(state.resources, cfg.cost);
  }
  const id = `b_${state.nextIdCounter++}`;
  const wallMult = type === 'wall' && isVassalLoyal(state, 'ironhold') ? 1.15 : 1.0;
  const resHpMult = getResearchBonuses(state).buildingHpMult;
  const maxHp = Math.round(cfg.maxHp[0] * wallMult * resHpMult);
  const culture = state.worldConfig ? STARTING_CULTURES[state.worldConfig.culture] : null;
  const buildSec = state.creativeEnabled ? 0 : Math.max(1, Math.round(cfg.buildTime * (culture?.buildTimeMult ?? 1)));
  const building: BuildingInstance = {
    id,
    type,
    gx,
    gz,
    level: 1,
    hp: maxHp,
    maxHp,
    status: state.creativeEnabled ? 'active' : 'constructing',
    timerRemaining: buildSec,
    timerTotal: buildSec,
    storedResource: 0,
    attackCooldown: 0,
  };
  state.buildings.push(building);
  return { ok: true, building };
}

export function moveBuilding(
  state: GameState,
  buildingId: string,
  gx: number,
  gz: number,
): { ok: boolean; error?: string } {
  const b = state.buildings.find((item) => item.id === buildingId);
  if (!b) return { ok: false, error: 'Building not found' };
  const check = canPlaceBuilding(state, b.type, gx, gz, buildingId);
  if (!check.ok) return { ok: false, error: check.reason };
  b.gx = gx;
  b.gz = gz;
  return { ok: true };
}

export function speedUpBuilding(state: GameState, buildingId: string): boolean {
  const b = state.buildings.find((item) => item.id === buildingId);
  if (!b) return false;
  if (b.status !== 'constructing' && b.status !== 'upgrading') return false;
  completeBuildingTimer(b, state);
  return true;
}

export function completeBuildingTimer(b: BuildingInstance, state?: GameState): void {
  const cfg = BUILDINGS[b.type];
  if (b.status === 'upgrading') {
    b.level = Math.min(cfg.maxLevel, b.level + 1);
    const mult = b.coreEmpowered ? 1.25 : 1;
    const wallMult = b.type === 'wall' && state && isVassalLoyal(state, 'ironhold') ? 1.15 : 1;
    const resHpMult = state ? getResearchBonuses(state).buildingHpMult : 1;
    b.maxHp = Math.round(cfg.maxHp[Math.min(cfg.maxHp.length - 1, b.level - 1)] * mult * wallMult * resHpMult);
    b.hp = b.maxHp;
  }
  b.status = 'active';
  b.timerRemaining = 0;
  b.timerTotal = 0;

  // Town Hall Lv 4 (Castle): Expand base grid up to >=40x40 seamlessly centered!
  if (state && b.type === 'town_hall' && b.level >= 4 && !state.castleExpanded) {
    state.castleExpanded = true;
    state.expansionAnimTimer = 1.6;
    const prevGrid = state.worldConfig ? WORLD_SIZE_MAP[state.worldConfig.mapSize].grid : GRID_SIZE;
    const shift = Math.max(0, Math.floor((TH4_GRID_SIZE - prevGrid) / 2));
    if (shift > 0) {
      for (const item of state.buildings) {
        item.gx += shift;
        item.gz += shift;
      }
      if (state.buildQueue) {
        for (const q of state.buildQueue) {
          q.gx += shift;
          q.gz += shift;
        }
      }
    }
  }

  if (state) {
    processBuildQueue(state);
  }
}

export function queueBuildingPlacement(
  state: GameState,
  type: BuildingType,
  gx: number,
  gz: number,
): { ok: boolean; queued?: boolean; building?: BuildingInstance; error?: string } {
  if (getBusyBuilders(state) < getMaxBuilders(state)) {
    const placed = startBuildingPlacement(state, type, gx, gz);
    return { ...placed, queued: false };
  }
  if (type === 'town_hall') return { ok: false, error: 'Cannot build another Town Hall' };
  const placement = canPlaceBuilding(state, type, gx, gz);
  if (!placement.ok) return { ok: false, error: placement.reason };

  if (!state.buildQueue) state.buildQueue = [];
  if (state.buildQueue.length >= 6) return { ok: false, error: 'Build queue full (max 6)' };

  const cfg = BUILDINGS[type];
  const overlapsQueue = state.buildQueue.some((q) => {
    const qSize = BUILDINGS[q.type]?.size ?? 1;
    return gx < q.gx + qSize && gx + cfg.size > q.gx && gz < q.gz + qSize && gz + cfg.size > q.gz;
  });
  if (overlapsQueue) return { ok: false, error: 'Tile reserved by queued build' };

  if (!state.creativeEnabled && !canAfford(state.resources, cfg.cost)) {
    return { ok: false, error: 'Not enough resources' };
  }
  if (!state.creativeEnabled) {
    spendResources(state.resources, cfg.cost);
  }
  state.buildQueue.push({
    id: `bq_${state.nextIdCounter++}`,
    type,
    gx,
    gz,
  });
  return { ok: true, queued: true };
}

export function cancelQueuedBuilding(state: GameState, queueId: string): boolean {
  if (!state.buildQueue) return false;
  const idx = state.buildQueue.findIndex((q) => q.id === queueId);
  if (idx < 0) return false;
  const [removed] = state.buildQueue.splice(idx, 1);
  if (!state.creativeEnabled) {
    const cfg = BUILDINGS[removed.type];
    const cap = getStorageCap(state);
    for (const k of ['food', 'wood', 'stone', 'gold'] as ResourceType[]) {
      if (cfg.cost[k]) addResourceCapped(state.resources, k, cfg.cost[k]!, cap);
    }
  }
  return true;
}

export function processBuildQueue(state: GameState): void {
  if (!state.buildQueue || state.buildQueue.length === 0) return;
  while (state.buildQueue.length > 0 && getBusyBuilders(state) < getMaxBuilders(state)) {
    const next = state.buildQueue.shift()!;
    const check = canPlaceBuilding(state, next.type, next.gx, next.gz);
    if (!check.ok) continue;
    const cfg = BUILDINGS[next.type];
    const wallMult = next.type === 'wall' && isVassalLoyal(state, 'ironhold') ? 1.15 : 1.0;
    const resHpMult = getResearchBonuses(state).buildingHpMult;
    const maxHp = Math.round(cfg.maxHp[0] * wallMult * resHpMult);
    const culture = state.worldConfig ? STARTING_CULTURES[state.worldConfig.culture] : null;
    const buildSec = state.creativeEnabled ? 0 : Math.max(1, Math.round(cfg.buildTime * (culture?.buildTimeMult ?? 1)));
    state.buildings.push({
      id: `b_${state.nextIdCounter++}`,
      type: next.type,
      gx: next.gx,
      gz: next.gz,
      level: 1,
      hp: maxHp,
      maxHp,
      status: state.creativeEnabled ? 'active' : 'constructing',
      timerRemaining: buildSec,
      timerTotal: buildSec,
      storedResource: 0,
      attackCooldown: 0,
    });
  }
}

export function upgradeBuilding(
  state: GameState,
  buildingId: string,
): { ok: boolean; error?: string } {
  const b = state.buildings.find((item) => item.id === buildingId);
  if (!b) return { ok: false, error: 'Building not found' };
  if (b.status !== 'active') return { ok: false, error: 'Building is busy' };

  const cfg = BUILDINGS[b.type];
  if (b.level >= cfg.maxLevel) return { ok: false, error: 'Already max level' };

  const thLevel = getTownHallLevel(state);
  if (b.type !== 'town_hall' && b.level >= thLevel) {
    return { ok: false, error: `Requires Town Hall Lv ${b.level + 1}` };
  }

  if (getBusyBuilders(state) >= getMaxBuilders(state)) {
    return { ok: false, error: 'All builders busy' };
  }

  const up = getUpgradeCost(b);
  if (!up) return { ok: false, error: 'Max level reached' };
  if ((up.cores ?? 0) > state.monsterCores) {
    return { ok: false, error: 'Requires 1 Monster Core (defeat Monster Lairs on World Map)' };
  }
  if (!canAfford(state.resources, up.cost)) {
    return { ok: false, error: 'Not enough resources' };
  }

  spendResources(state.resources, up.cost);
  if (up.cores) {
    state.monsterCores = Math.max(0, state.monsterCores - up.cores);
  }
  b.status = 'upgrading';
  b.timerRemaining = up.time;
  b.timerTotal = up.time;
  return { ok: true };
}

export function empowerBuildingWithCore(
  state: GameState,
  buildingId: string,
): { ok: boolean; error?: string } {
  const b = state.buildings.find((item) => item.id === buildingId);
  if (!b || b.status !== 'active') return { ok: false, error: 'Building must be active' };
  if (b.coreEmpowered) return { ok: false, error: 'Already Monster Core Empowered' };
  if (state.monsterCores < 1) return { ok: false, error: 'No Monster Cores available' };

  state.monsterCores -= 1;
  b.coreEmpowered = true;
  b.maxHp = Math.round(b.maxHp * 1.25);
  b.hp = b.maxHp;
  return { ok: true };
}

export function repairRubbleBuilding(state: GameState, buildingId: string): { ok: boolean; error?: string } {
  const b = state.buildings.find((item) => item.id === buildingId);
  if (!b || b.status !== 'rubble') return { ok: false, error: 'Not damaged' };
  b.status = 'active';
  b.hp = b.maxHp;
  return { ok: true };
}

export function collectFromBuilding(
  state: GameState,
  buildingId: string,
): { collected: number; resource: ResourceType | null; storageFull: boolean } {
  const b = state.buildings.find((item) => item.id === buildingId);
  if (!b) return { collected: 0, resource: null, storageFull: false };
  const cfg = BUILDINGS[b.type];
  if (!cfg.produces) return { collected: 0, resource: null, storageFull: false };

  const amount = Math.floor(b.storedResource);
  if (amount <= 0) return { collected: 0, resource: cfg.produces, storageFull: false };

  const cap = getStorageCap(state);
  const added = addResourceCapped(state.resources, cfg.produces, amount, cap);
  b.storedResource -= added;
  const storageFull = state.resources[cfg.produces] >= cap && b.storedResource >= 1;
  return { collected: added, resource: cfg.produces, storageFull };
}

export interface WallNeighbors {
  north: boolean;
  south: boolean;
  east: boolean;
  west: boolean;
  isGate: boolean;
  isCorner: boolean;
}

export function getWallConnections(state: GameState, wall: BuildingInstance): WallNeighbors {
  const hasWallOrTower = (gx: number, gz: number) =>
    state.buildings.some(
      (b) =>
        (b.type === 'wall' || b.type === 'watch_tower') &&
        b.status !== 'rubble' &&
        b.gx === gx &&
        b.gz === gz,
    );

  const north = hasWallOrTower(wall.gx, wall.gz - 1);
  const south = hasWallOrTower(wall.gx, wall.gz + 1);
  const east = hasWallOrTower(wall.gx + 1, wall.gz);
  const west = hasWallOrTower(wall.gx - 1, wall.gz);

  const mid = Math.floor(getGridSize(state) / 2);
  const isStraightNS = north && south && !east && !west;
  const isStraightEW = east && west && !north && !south;
  const isGate =
    (isStraightEW && (wall.gx === mid - 1 || wall.gx === mid)) ||
    (isStraightNS && (wall.gz === mid - 1 || wall.gz === mid));

  const count = (north ? 1 : 0) + (south ? 1 : 0) + (east ? 1 : 0) + (west ? 1 : 0);
  const isCorner = !isGate && ((north && east) || (north && west) || (south && east) || (south && west) || count >= 3);

  return { north, south, east, west, isGate, isCorner };
}

export function getUnitEffectiveCost(state: GameState, unitType: UnitType): Partial<ResourceMap> {
  const base = UNITS[unitType].cost;
  if (unitType === 'cavalry' && isVassalLoyal(state, 'sunreach')) {
    const disc: Partial<ResourceMap> = {};
    for (const k of ['food', 'wood', 'stone', 'gold'] as ResourceType[]) {
      if (base[k]) disc[k] = Math.round(base[k]! * 0.8);
    }
    return disc;
  }
  return { ...base };
}

export function getEffectiveUnitMaxHp(state: GameState, unitType: UnitType): number {
  const base = UNITS[unitType].hp;
  const fam = getUnitDef(unitType)?.category;
  const famTier = fam ? (state.unitUpgrades?.[fam] ?? 0) : 0;
  let mult = 1 + state.blacksmith.armor * 0.15 + famTier * 0.12;
  if (unitType === 'cavalry' || fam === 'cavalry') mult += state.blacksmith.saddle * 0.15;
  return Math.round(base * mult);
}

export function getEffectiveUnitAttack(state: GameState, unitType: UnitType): number {
  const base = UNITS[unitType].attack;
  const fam = getUnitDef(unitType)?.category;
  const famTier = fam ? (state.unitUpgrades?.[fam] ?? 0) : 0;
  let mult = 1.0 + famTier * 0.14;
  if (unitType === 'swordsman' || unitType === 'shieldman' || unitType === 'saboteur' || unitType === 'scout' || fam === 'infantry' || fam === 'stealth') {
    mult += state.blacksmith.blades * 0.15;
  } else if (unitType === 'archer' || unitType === 'catapult' || fam === 'ranged' || fam === 'siege') {
    mult += state.blacksmith.fletching * 0.15;
  } else if (unitType === 'cavalry' || fam === 'cavalry') {
    mult += state.blacksmith.saddle * 0.15;
  }
  const formCfg = ARMY_FORMATIONS[state.formation ?? 'line'];
  mult *= formCfg.attackMult * getResearchBonuses(state).unitDamageMult;
  return Math.round(base * mult);
}

export function setArmyFormation(state: GameState, formation: FormationId): void {
  if (ARMY_FORMATIONS[formation]) {
    state.formation = formation;
  }
}

export function saveArmyPreset(state: GameState, name: string): ArmyPreset {
  if (!state.armyPresets) state.armyPresets = [];
  const counts: Record<string, number> = {};
  for (const u of state.units) {
    counts[u.type] = (counts[u.type] ?? 0) + 1;
  }
  const preset: ArmyPreset = {
    id: `preset_${state.nextIdCounter++}`,
    name: name.trim().slice(0, 24) || `Army ${state.armyPresets.length + 1}`,
    formation: state.formation ?? 'line',
    counts,
  };
  state.armyPresets.unshift(preset);
  if (state.armyPresets.length > 8) state.armyPresets.length = 8;
  return preset;
}

export function deleteArmyPreset(state: GameState, presetId: string): void {
  if (!state.armyPresets) return;
  state.armyPresets = state.armyPresets.filter((p) => p.id !== presetId);
}

export function upgradeUnitFamily(
  state: GameState,
  family: UnitCategory8,
): { ok: boolean; tier?: number; error?: string } {
  const needsAcademy = family === 'magic' || family === 'creature';
  const requiredBuilding: BuildingType = needsAcademy ? 'mage_tower' : 'blacksmith';
  const hasReq =
    state.buildings.some((b) => (b.type === requiredBuilding || b.type === 'wizard_academy' || b.type === 'armoury') && b.status === 'active') ||
    Boolean(state.creativeEnabled);
  if (!hasReq) {
    const label = needsAcademy ? 'Wizard Academy / Mage Tower' : 'Blacksmith / Armoury';
    return { ok: false, error: `Requires active ${label}` };
  }
  if (!state.unitUpgrades) state.unitUpgrades = {};
  const cur = state.unitUpgrades[family] ?? 0;
  if (cur >= 3) return { ok: false, error: `${family} already Tier 3 (Max)` };

  const goldCost = 140 + cur * 130;
  const coreCost = cur >= 1 ? 1 : 0;
  if (!state.creativeEnabled && state.resources.gold < goldCost) {
    return { ok: false, error: `Requires ${goldCost} Gold` };
  }
  if (!state.creativeEnabled && state.monsterCores < coreCost) {
    return { ok: false, error: `Requires ${coreCost} Monster Core` };
  }
  if (!state.creativeEnabled) {
    state.resources.gold -= goldCost;
    state.monsterCores -= coreCost;
  }
  const nextTier = cur + 1;
  state.unitUpgrades[family] = nextTier;
  for (const u of state.units) {
    const newMax = getEffectiveUnitMaxHp(state, u.type);
    const diff = Math.max(0, newMax - u.maxHp);
    u.maxHp = newMax;
    u.hp = Math.min(newMax, u.hp + diff);
  }
  return { ok: true, tier: nextTier };
}

export function queueUnitTraining(
  state: GameState,
  unitType: UnitType,
): { ok: boolean; error?: string } {
  const unitCfg = UNITS[unitType];
  const trainer = state.buildings.find(
    (b) => b.type === unitCfg.trainedAt && b.status === 'active',
  );
  if (!trainer) {
    return { ok: false, error: `Requires an active ${BUILDINGS[unitCfg.trainedAt].name}` };
  }

  const armyCap = getArmyCap(state);
  if (armyCap <= 0) {
    return { ok: false, error: 'Build an Army Camp first' };
  }
  if (getArmyCount(state) >= armyCap) {
    return { ok: false, error: 'Army Camp is full' };
  }

  const popCap = getPopulationCap(state);
  if (getUsedPopulation(state) + unitCfg.popUse > popCap) {
    return { ok: false, error: 'Population cap reached — build or upgrade Houses' };
  }

  const effCost = getUnitEffectiveCost(state, unitType);
  if (!canAfford(state.resources, effCost)) {
    return { ok: false, error: 'Not enough resources' };
  }

  spendResources(state.resources, effCost);
  state.trainingQueue.push({
    id: `tq_${state.nextIdCounter++}`,
    unitType,
    buildingId: trainer.id,
    remaining: unitCfg.trainTime,
    total: unitCfg.trainTime,
  });
  return { ok: true };
}

export function spawnTrainedUnit(state: GameState, unitType: UnitType): UnitInstance {
  const camp = state.buildings.find((b) => b.type === 'army_camp' && b.status !== 'rubble');
  const th = getTownHall(state);
  const anchor = camp ?? th;
  const anchorSize = BUILDINGS[anchor.type].size;
  const center = gridToWorldCenter(anchor.gx, anchor.gz, anchorSize, getGridSize(state));

  const slot = state.units.length;
  const angle = (slot * 2.39996) % (Math.PI * 2);
  const radius = 2.0 + (slot % 4) * 0.7;

  const maxHp = getEffectiveUnitMaxHp(state, unitType);
  const unit: UnitInstance = {
    id: `u_${state.nextIdCounter++}`,
    type: unitType,
    hp: maxHp,
    maxHp,
    x: center.x + Math.cos(angle) * radius,
    z: center.z + Math.sin(angle) * radius,
    vx: 0,
    vz: 0,
    yaw: angle + Math.PI,
    attackCooldown: 0,
    state: 'idle',
    targetEnemyId: null,
    campSlot: slot,
  };
  state.units.push(unit);
  return unit;
}

// ---- PART 5: HEROES, BLACKSMITH & MARKET ----

export function getHeroUpgradeCost(heroId: HeroId, currentUnlocked: boolean, currentLevel: number): { gold: number; cores: number } | null {
  const cfg = HEROES[heroId];
  if (!currentUnlocked) {
    return { ...cfg.unlockCost };
  }
  if (currentLevel >= 5) return null;
  return {
    gold: 160 + currentLevel * 120,
    cores: currentLevel >= 2 ? 2 : 1,
  };
}

export function getHeroComputedStats(heroId: HeroId, level: number, researchCompleted: string[] = []) {
  const cfg = HEROES[heroId];
  const hDef = getHeroDef(heroId);
  const kind = hDef?.abilities[0].kind ?? (heroId === 'emberseer' ? 'fire' : 'shield');
  const secondaryKind = hDef?.abilities[1]?.kind;
  const lvlOffset = Math.max(0, level - 1);
  const res = computeResearchBonuses(researchCompleted);
  const isShieldHero = kind === 'shield' || secondaryKind === 'shield';
  const isBlastHero = kind === 'fire' || kind === 'dragonfire' || kind === 'frost' || kind === 'smite' || kind === 'turret' || kind === 'volley' || kind === 'stealth' || kind === 'summon';
  const isHealHero = kind === 'heal';
  return {
    maxHp: Math.round((cfg.baseHp + cfg.hpPerLevel * lvlOffset) * res.heroPowerMult),
    attack: Math.round((cfg.baseAttack + cfg.attackPerLevel * lvlOffset) * res.heroPowerMult),
    abilityCooldown: Math.max(8, Math.round(cfg.abilityCooldown * res.heroCooldownMult)),
    shieldReduction: isShieldHero
      ? Math.min(0.68, (0.45 + lvlOffset * 0.04) * Math.min(1.2, res.heroPowerMult))
      : 0,
    fireburstDamage: isBlastHero
      ? Math.round(((hDef?.abilities[0].powerScale ?? 1.4) * 82 + lvlOffset * 32) * res.heroPowerMult)
      : 0,
    burnDps:
      kind === 'fire' || kind === 'dragonfire' || kind === 'frost'
        ? Math.round((22 + lvlOffset * 7) * res.heroPowerMult)
        : 0,
    healAmount: isHealHero ? Math.round((130 + lvlOffset * 40) * res.heroPowerMult) : 0,
  };
}

export function unlockOrUpgradeHero(
  state: GameState,
  heroId: HeroId,
): { ok: boolean; error?: string } {
  const hasHall = state.buildings.some((b) => b.type === 'hero_hall' && b.status === 'active');
  if (!hasHall) return { ok: false, error: 'Requires an active Hero Hall (Castle Lv 4)' };

  if (!state.heroes[heroId]) {
    state.heroes[heroId] = { unlocked: false, level: 1, restRemaining: 0 };
  }
  const h = state.heroes[heroId];
  const cost = getHeroUpgradeCost(heroId, h.unlocked, h.level);
  if (!cost) return { ok: false, error: `${HEROES[heroId].name} is already Lv 5` };

  if (state.resources.gold < cost.gold) return { ok: false, error: `Requires ${cost.gold} Gold` };
  if (state.monsterCores < cost.cores) return { ok: false, error: `Requires ${cost.cores} Monster Core(s)` };

  state.resources.gold -= cost.gold;
  state.monsterCores -= cost.cores;
  if (!h.unlocked) {
    h.unlocked = true;
    h.level = 1;
    h.restRemaining = 0;
  } else {
    h.level = Math.min(5, h.level + 1);
  }
  return { ok: true };
}

export function upgradeBlacksmithTech(
  state: GameState,
  techId: keyof BlacksmithLevels,
): { ok: boolean; error?: string } {
  const hasBlacksmith = state.buildings.some((b) => b.type === 'blacksmith' && b.status === 'active');
  if (!hasBlacksmith) return { ok: false, error: 'Requires an active Blacksmith (Castle Lv 4)' };

  const cfg = BLACKSMITH_UPGRADES.find((u) => u.id === techId);
  if (!cfg) return { ok: false, error: 'Unknown upgrade' };

  const current = state.blacksmith[techId];
  if (current >= cfg.maxLevel) return { ok: false, error: 'Max tier reached' };

  const goldCost = cfg.goldCost[current];
  const coreCost = cfg.coreCost[current];
  if (state.resources.gold < goldCost) return { ok: false, error: `Requires ${goldCost} Gold` };
  if (state.monsterCores < coreCost) return { ok: false, error: `Requires ${coreCost} Monster Core(s)` };

  state.resources.gold -= goldCost;
  state.monsterCores -= coreCost;
  state.blacksmith[techId] += 1;

  // Refresh existing garrison max HP cleanly
  for (const u of state.units) {
    const newMax = getEffectiveUnitMaxHp(state, u.type);
    const diff = Math.max(0, newMax - u.maxHp);
    u.maxHp = newMax;
    u.hp = Math.min(newMax, u.hp + diff);
  }
  return { ok: true };
}

export function tradeMarketResource(
  state: GameState,
  from: ResourceType,
  to: ResourceType,
  amountIn: number,
): { ok: boolean; received?: number; error?: string } {
  const hasMarket = state.buildings.some((b) => b.type === 'market' && b.status === 'active');
  if (!hasMarket) return { ok: false, error: 'Requires an active Market (Castle Lv 4)' };
  if (from === to) return { ok: false, error: 'Pick two different resources' };
  if (amountIn < 2 || state.resources[from] < amountIn) {
    return { ok: false, error: `Not enough ${from}` };
  }
  const cap = getStorageCap(state);
  if (state.resources[to] >= cap) {
    return { ok: false, error: `${to} storage is full` };
  }
  const rawOut = Math.floor(amountIn / 2);
  const space = cap - state.resources[to];
  const gained = Math.min(rawOut, space);
  if (gained <= 0) return { ok: false, error: 'Storage full' };
  const spent = gained * 2;
  state.resources[from] -= spent;
  state.resources[to] += gained;
  return { ok: true, received: gained };
}

// ---- UNIT COUNTERS ----

export function getUnitCounterMultiplier(
  attacker: UnitType | EnemyType,
  defender: UnitType | EnemyType,
): number {
  const isAttackerCav = attacker === 'cavalry' || attacker === 'sunreach_cavalry';
  const isDefenderArch = defender === 'archer' || defender === 'sunreach_archer';
  const isAttackerSpear =
    attacker === 'shieldman' || attacker === 'iron_guard' || attacker === 'sunreach_guard' || attacker === 'pikeman' || attacker === 'halberdier';
  const isDefenderCav = defender === 'cavalry' || defender === 'sunreach_cavalry';
  const isAttackerArch = attacker === 'archer' || attacker === 'sunreach_archer';
  const isDefenderShield = defender === 'shieldman';

  if (isAttackerCav && isDefenderArch) return 1.5; // Cavalry beats archers
  if (isAttackerSpear && isDefenderCav) return 1.55; // Spears beat cavalry
  if (isAttackerArch && isDefenderShield) return 0.6; // Shields beat arrows

  const aDef = getUnitDef(attacker);
  const dDef = getUnitDef(defender);
  const dTags: string[] = [...(dDef ? [dDef.category, ...dDef.strongAgainst, ...dDef.weakAgainst] : [])];
  if (defender.includes('cavalry')) dTags.push('cavalry');
  if (defender.includes('archer')) dTags.push('ranged');
  if (defender.includes('guard')) dTags.push('armour');
  if (aDef) {
    if (dTags.includes('cavalry') && (attacker === 'pikeman' || attacker === 'spearman' || attacker === 'shieldman' || aDef.strongAgainst.includes('cavalry'))) {
      return 1.5;
    }
    return computeUnitCounterMultiplier(aDef.category, dTags, attacker.includes('fire'), false);
  }
  return 1.0;
}

export function isBattleStructureWooden(s: BattleStructure): boolean {
  if (s.isWooden !== undefined) return s.isWooden;
  return (
    s.kind === 'gate' ||
    s.kind === 'tent' ||
    s.kind === 'barracks' ||
    s.kind === 'armoury' ||
    s.kind === 'granary' ||
    s.kind === 'powder_store' ||
    s.kind === 'lair_totem'
  );
}

// ---- VASSALS & TRIBUTE ----

export function getPendingTributeTotal(state: GameState): ResourceMap {
  const total: ResourceMap = { food: 0, wood: 0, stone: 0, gold: 0 };
  for (const id of ['ironhold', 'sunreach'] as VassalId[]) {
    const v = state.world.vassals[id];
    if (!v || !v.conquered || v.rebelled) continue;
    total.food += v.pendingTribute.food;
    total.wood += v.pendingTribute.wood;
    total.stone += v.pendingTribute.stone;
    total.gold += v.pendingTribute.gold;
  }
  return total;
}

export function collectVassalTributeChest(state: GameState): {
  ok: boolean;
  collected: ResourceMap;
  error?: string;
} {
  const cap = getStorageCap(state);
  const collected: ResourceMap = { food: 0, wood: 0, stone: 0, gold: 0 };
  let anyPending = false;
  for (const id of ['ironhold', 'sunreach'] as VassalId[]) {
    const v = state.world.vassals[id];
    if (!v || !v.conquered || v.rebelled) continue;
    for (const rk of ['gold', 'food', 'stone', 'wood'] as ResourceType[]) {
      const amt = Math.floor(v.pendingTribute[rk]);
      if (amt > 0) {
        anyPending = true;
        const added = addResourceCapped(state.resources, rk, amt, cap);
        v.pendingTribute[rk] -= added;
        collected[rk] += added;
      }
    }
  }
  if (!anyPending) return { ok: false, collected, error: 'No tribute ready yet' };
  const totalAdded = collected.gold + collected.food + collected.stone + collected.wood;
  if (totalAdded <= 0) return { ok: false, collected, error: 'Storage is full!' };
  return { ok: true, collected };
}

export function sendVassalGift(
  state: GameState,
  vassalId: VassalId,
): { ok: boolean; error?: string } {
  const v = state.world.vassals[vassalId];
  const cfg = VASSALS_CONFIG[vassalId];
  if (!v || !v.conquered || v.rebelled) {
    return { ok: false, error: `${cfg.name} is not currently a loyal vassal` };
  }
  if (v.loyalty >= 100) return { ok: false, error: `${cfg.name} is already at 100 Loyalty` };
  if (state.resources.gold < cfg.giftGoldCost) {
    return { ok: false, error: `Requires ${cfg.giftGoldCost} Gold` };
  }
  state.resources.gold -= cfg.giftGoldCost;
  v.loyalty = Math.min(100, v.loyalty + cfg.giftLoyaltyGain);
  v.statusMessage = `${cfg.name} is grateful`;
  return { ok: true };
}

export function getVassalMoodMessage(name: string, loyalty: number, rebelled: boolean): string {
  if (rebelled) return `${name} has rebelled!`;
  if (loyalty >= 75) return `${name} is grateful`;
  if (loyalty >= 45) return `${name} is steady`;
  if (loyalty >= 20) return `${name} is restless`;
  return `${name} nears rebellion!`;
}

// ---- RAIDS & BASE DEFENSE ----

export function triggerRaidWarning(
  state: GameState,
  edge?: 'north' | 'south' | 'east' | 'west',
  rng = Math.random,
): void {
  const edges: Array<'north' | 'south' | 'east' | 'west'> = ['north', 'south', 'east', 'west'];
  const chosenEdge = edge ?? edges[Math.floor(rng() * edges.length)];
  state.raid.phase = 'warning';
  state.raid.warningRemaining = RAID_WARNING_SECONDS;
  state.raid.spawnEdge = chosenEdge;
  state.raid.waveNumber += 1;
  state.raid.stolenSummary = { food: 0, wood: 0, stone: 0, gold: 0 };
  state.raid.lootEarned = { food: 0, wood: 0, stone: 0, gold: 0 };
}

export function spawnRaidWave(state: GameState, rng = Math.random): EnemyInstance[] {
  const wave = Math.max(1, state.raid.waveNumber);
  const count = Math.min(14, 3 + wave * 2 + Math.floor(state.units.length * 0.35));
  const spawned: EnemyInstance[] = [];
  const edge = state.raid.spawnEdge;
  const baseHalf = getWorldHalfExtent(state);

  for (let i = 0; i < count; i++) {
    const type: EnemyType = i % 3 === 1 ? 'wolf' : 'goblin';
    const cfg = ENEMIES[type];
    const spread = (i - (count - 1) / 2) * 2.4 + (rng() - 0.5) * 1.2;
    const dist = baseHalf + 4.5 + (i % 2) * 2.0;

    let x = 0;
    let z = 0;
    if (edge === 'north') {
      x = spread;
      z = -dist;
    } else if (edge === 'south') {
      x = spread;
      z = dist;
    } else if (edge === 'east') {
      x = dist;
      z = spread;
    } else {
      x = -dist;
      z = spread;
    }

    const hpScale = 1 + (wave - 1) * 0.15;
    const enemy: EnemyInstance = {
      id: `e_${state.nextIdCounter++}`,
      type,
      hp: Math.round(cfg.hp * hpScale),
      maxHp: Math.round(cfg.hp * hpScale),
      x,
      z,
      yaw: Math.atan2(-x, -z),
      attackCooldown: 0,
      state: 'marching',
      deathTimer: 0,
      stolenTotal: 0,
    };
    state.enemies.push(enemy);
    spawned.push(enemy);
  }

  state.raid.phase = 'active';
  state.raid.raidersRemainingToSpawn = 0;
  return spawned;
}

export function applyRaidResourceTheft(state: GameState, enemy: EnemyInstance): void {
  const cfg = ENEMIES[enemy.type];
  const stealKeys: ResourceType[] = ['food', 'wood', 'stone', 'gold'];
  const key = stealKeys[(enemy.id.length + state.raid.waveNumber) % stealKeys.length];
  const available = Math.floor(state.resources[key]);
  const stolen = Math.min(available, cfg.stealAmount);
  if (stolen > 0) {
    state.resources[key] -= stolen;
    state.raid.stolenSummary[key] += stolen;
    enemy.stolenTotal += stolen;
  }
}

export function nextRaidInterval(rng = Math.random): number {
  return RAID_INTERVAL_MIN + rng() * (RAID_INTERVAL_MAX - RAID_INTERVAL_MIN);
}

export function getCurrentObjective(state: GameState): string {
  const countType = (t: BuildingType) => state.buildings.filter((b) => b.type === t).length;
  const activeType = (t: BuildingType) =>
    state.buildings.filter((b) => b.type === t && b.status === 'active').length;
  const thLevel = getTownHallLevel(state);

  if (countType('house') === 0) return 'Build a House to raise your population cap';
  if (countType('farm') === 0 || countType('lumber_camp') === 0) {
    return 'Build a Farm and Lumber Camp to grow steady resources';
  }
  if (countType('army_camp') === 0) return 'Build an Army Camp to muster troops';
  if (countType('barracks') === 0) return 'Build a Barracks to train soldiers';
  if (state.units.length < 5) {
    return `Train ${5 - state.units.length} more soldier${5 - state.units.length === 1 ? '' : 's'} (${state.units.length}/5)`;
  }
  if (activeType('watch_tower') === 0) return 'Construct a Watch Tower to guard against raids';
  if (thLevel < 2) return 'Upgrade your Town Hall to Lv 2 (Village)';
  if (countType('siege_workshop') === 0) return 'Build a Siege Workshop to unlock Catapults';
  if (state.units.length < 10) return `Expand your army to 10 troops (${state.units.length}/10)`;
  if (thLevel < 3) return 'Upgrade your Town Hall to Lv 3 (Town)';
  if (!state.world.ironholdScouted) return 'Open World Map and send a Scout to Ironhold';
  if (!state.world.ironholdConquered) return 'Prepare at the War Council and conquer Ironhold';
  if (thLevel < 4) return 'Upgrade Town Hall to Lv 4 (Castle) to expand to 40×40 & unlock Heroes';
  if (countType('hero_hall') === 0) return 'Build a Hero Hall to unlock mighty Kingdom Heroes';
  if (!Object.values(state.heroes).some((h) => h.unlocked)) {
    return 'Open your Hero Hall to summon a Hero for battle';
  }
  if (!state.world.sunreachScouted) return 'Open World Map & send a Scout east to Sunreach';
  if (!state.world.sunreachConquered) return 'Plan at the War Council and conquer Sunreach!';
  return 'Kingdom triumphant! Keep vassals loyal & defend against monsters — Valdris Peak awaits next';
}

// ---- PART 3, 4 & 5: WORLD MAP, SCOUTING, MARCHING & REAL-TIME BATTLES ----

export function buildWorldPath(targetNodeId: WorldNodeId, viaBypass: boolean): MapWaypoint[] {
  const emp = WORLD_NODES.empire;
  const ruinsW = WORLD_NODES.ruins_west;
  const ruinsN = WORLD_NODES.ruins_north;
  const gob = WORLD_NODES.lair_goblin;
  const frost = WORLD_NODES.lair_frost_wolves;
  const troll = WORLD_NODES.lair_troll;
  const iron = WORLD_NODES.ironhold;
  const wyrm = WORLD_NODES.lair_sand_wyrm;
  const sun = WORLD_NODES.sunreach;

  if (targetNodeId === 'ruins_west') {
    return [
      { col: emp.col, row: emp.row },
      { col: 8, row: 18 },
      { col: ruinsW.col, row: ruinsW.row },
    ];
  }
  if (targetNodeId === 'lair_goblin') {
    return [
      { col: emp.col, row: emp.row },
      { col: 8, row: 18 },
      { col: ruinsW.col, row: ruinsW.row },
      { col: gob.col, row: gob.row },
    ];
  }
  if (targetNodeId === 'ruins_north') {
    return [
      { col: emp.col, row: emp.row },
      { col: 8, row: 18 },
      { col: ruinsW.col, row: ruinsW.row },
      { col: 14, row: 10 },
      { col: ruinsN.col, row: ruinsN.row },
    ];
  }
  if (targetNodeId === 'lair_frost_wolves') {
    return [
      { col: emp.col, row: emp.row },
      { col: 8, row: 18 },
      { col: ruinsW.col, row: ruinsW.row },
      { col: 14, row: 10 },
      { col: ruinsN.col, row: ruinsN.row },
      { col: frost.col, row: frost.row },
    ];
  }
  if (targetNodeId === 'lair_troll') {
    return [
      { col: emp.col, row: emp.row },
      { col: 8, row: 18 },
      { col: ruinsW.col, row: ruinsW.row },
      { col: 14, row: 10 },
      { col: ruinsN.col, row: ruinsN.row },
      { col: 23, row: 9 },
      { col: troll.col, row: troll.row },
    ];
  }
  if (targetNodeId === 'ironhold') {
    if (viaBypass) {
      return [
        { col: emp.col, row: emp.row },
        { col: 8, row: 18 },
        { col: ruinsW.col, row: ruinsW.row },
        { col: 14, row: 10 },
        { col: ruinsN.col, row: ruinsN.row },
        { col: 26, row: 6 },
        { col: iron.col, row: iron.row },
      ];
    }
    return [
      { col: emp.col, row: emp.row },
      { col: 8, row: 18 },
      { col: ruinsW.col, row: ruinsW.row },
      { col: gob.col, row: gob.row },
      { col: 26, row: 13 },
      { col: iron.col, row: iron.row },
    ];
  }
  if (targetNodeId === 'lair_sand_wyrm') {
    return [
      { col: emp.col, row: emp.row },
      { col: 14, row: 17 },
      { col: 26, row: 18 },
      { col: 33, row: 18 },
      { col: wyrm.col, row: wyrm.row },
    ];
  }
  if (targetNodeId === 'sunreach') {
    if (viaBypass) {
      // High canyon road bypassing Sand Wyrm
      return [
        { col: emp.col, row: emp.row },
        { col: 14, row: 11 },
        { col: iron.col, row: iron.row },
        { col: 39, row: 9 },
        { col: 44, row: 11 },
        { col: sun.col, row: sun.row },
      ];
    }
    // Direct desert road via Sand Wyrm dune basin
    return [
      { col: emp.col, row: emp.row },
      { col: 14, row: 17 },
      { col: 26, row: 18 },
      { col: wyrm.col, row: wyrm.row },
      { col: sun.col, row: sun.row },
    ];
  }
  const t = WORLD_NODES[targetNodeId];
  return [
    { col: emp.col, row: emp.row },
    { col: t.col, row: t.row },
  ];
}

export function sampleWorldPath(path: MapWaypoint[], progress: number): MapWaypoint {
  if (path.length === 0) return { col: 4, row: 20 };
  if (path.length === 1 || progress <= 0) return { ...path[0] };
  if (progress >= 1) return { ...path[path.length - 1] };

  let totalLen = 0;
  const segLens: number[] = [];
  for (let i = 0; i < path.length - 1; i++) {
    const len = Math.hypot(path[i + 1].col - path[i].col, path[i + 1].row - path[i].row);
    segLens.push(len);
    totalLen += len;
  }
  if (totalLen <= 0) return { ...path[0] };

  let dist = progress * totalLen;
  for (let i = 0; i < segLens.length; i++) {
    const seg = segLens[i];
    if (dist <= seg || i === segLens.length - 1) {
      const f = seg > 0 ? Math.max(0, Math.min(1, dist / seg)) : 1;
      return {
        col: path[i].col + (path[i + 1].col - path[i].col) * f,
        row: path[i].row + (path[i + 1].row - path[i].row) * f,
      };
    }
    dist -= seg;
  }
  return { ...path[path.length - 1] };
}

export function startScoutMission(
  state: GameState,
  targetNodeId: WorldNodeId,
): { ok: boolean; error?: string } {
  if (state.world.scoutMission) return { ok: false, error: 'A Scout is already on the road' };
  const hasScout = state.units.some((u) => u.type === 'scout');
  const hasSpyTent = state.buildings.some((b) => b.type === 'spy_tent' && b.status === 'active');
  if (!hasScout && !hasSpyTent) {
    return { ok: false, error: 'Train a Scout (or build a Spy Tent) to scout distant lands' };
  }
  if (!hasScout && (state.resources.gold < 20 || state.resources.food < 25)) {
    return { ok: false, error: 'Train a Scout in Army panel or have 25 Food & 20 Gold ready' };
  }
  if (targetNodeId === 'empire' || targetNodeId === 'next_empire') {
    return { ok: false, error: 'Cannot scout that location' };
  }

  const viaBypass =
    (targetNodeId === 'ironhold' && !state.world.clearedLairs.includes('lair_goblin')) ||
    (targetNodeId === 'sunreach' && !state.world.clearedLairs.includes('lair_sand_wyrm'));
  const path = buildWorldPath(targetNodeId, viaBypass);
  let len = 0;
  for (let i = 0; i < path.length - 1; i++) {
    len += Math.hypot(path[i + 1].col - path[i].col, path[i + 1].row - path[i].row);
  }
  const duration = Math.max(3, Math.round(len * 0.14));
  state.world.scoutMission = {
    targetNodeId,
    viaBypass,
    path,
    progress: 0,
    duration,
    currentCol: path[0].col,
    currentRow: path[0].row,
  };
  return { ok: true };
}

export function startArmyMarch(
  state: GameState,
  targetNodeId: WorldNodeId,
  viaBypass: boolean,
): { ok: boolean; error?: string } {
  if (state.world.armyMarch) return { ok: false, error: 'Your army is already marching' };
  if (state.units.length === 0) return { ok: false, error: 'Train troops in your Army Camp first' };
  if (targetNodeId === 'ironhold' && !state.world.ironholdScouted) {
    return { ok: false, error: 'Scout Ironhold first to reveal its layout and weak points' };
  }
  if (targetNodeId === 'sunreach' && !state.world.sunreachScouted) {
    return { ok: false, error: 'Scout Sunreach first to reveal its traps and weak points' };
  }
  if (
    targetNodeId !== 'lair_goblin' &&
    targetNodeId !== 'lair_troll' &&
    targetNodeId !== 'lair_frost_wolves' &&
    targetNodeId !== 'lair_sand_wyrm' &&
    targetNodeId !== 'ironhold' &&
    targetNodeId !== 'sunreach'
  ) {
    return { ok: false, error: 'Select a Monster Lair or Enemy Empire to attack' };
  }

  let actualTarget: WorldNodeId = targetNodeId;
  if (
    targetNodeId === 'ironhold' &&
    !viaBypass &&
    !state.world.clearedLairs.includes('lair_goblin')
  ) {
    actualTarget = 'lair_goblin';
  } else if (
    targetNodeId === 'sunreach' &&
    !viaBypass &&
    !state.world.clearedLairs.includes('lair_sand_wyrm')
  ) {
    actualTarget = 'lair_sand_wyrm';
  }

  const path = buildWorldPath(actualTarget, viaBypass);
  let len = 0;
  for (let i = 0; i < path.length - 1; i++) {
    len += Math.hypot(path[i + 1].col - path[i].col, path[i + 1].row - path[i].row);
  }
  const siegeSlow =
    (actualTarget === 'ironhold' || actualTarget === 'sunreach') &&
    state.world.selectedStrategy === 'siege'
      ? 1.15
      : 1;
  const duration = Math.max(4, Math.round(len * 0.15 * siegeSlow));
  state.world.armyMarch = {
    targetNodeId: actualTarget,
    viaBypass,
    path,
    progress: 0,
    duration,
    currentCol: path[0].col,
    currentRow: path[0].row,
  };
  return { ok: true };
}

export function startStarveBlockade(state: GameState): { ok: boolean; error?: string } {
  if (!state.world.ironholdScouted && !state.world.sunreachScouted) {
    return { ok: false, error: 'Scout an empire first' };
  }
  if (state.world.starveComplete) return { ok: false, error: 'Supply roads already cut!' };
  if (state.world.starveRemaining > 0) return { ok: false, error: 'Blockade already underway' };
  state.world.selectedStrategy = 'starve';
  state.world.starveRemaining = IRONHOLD_STARVE_SECONDS;
  return { ok: true };
}

export function collectRuinsLoot(state: GameState, nodeId: WorldNodeId): { ok: boolean; summary?: string } {
  if (nodeId !== 'ruins_west' && nodeId !== 'ruins_north') return { ok: false };
  if (state.world.lootedRuins.includes(nodeId)) return { ok: false };
  state.world.lootedRuins.push(nodeId);
  const cap = getStorageCap(state);
  if (nodeId === 'ruins_west') {
    addResourceCapped(state.resources, 'food', 75, cap);
    addResourceCapped(state.resources, 'wood', 65, cap);
    addResourceCapped(state.resources, 'gold', 50, cap);
    return { ok: true, summary: '+75 Food, +65 Wood, +50 Gold' };
  }
  addResourceCapped(state.resources, 'stone', 90, cap);
  addResourceCapped(state.resources, 'gold', 85, cap);
  return { ok: true, summary: '+90 Stone, +85 Gold' };
}

function buildActiveBattleHeroes(state: GameState): BattleHero[] {
  const list: BattleHero[] = [];
  const resDone = state.research?.completed ?? [];
  const readyIds = (Object.keys(HEROES) as HeroId[]).filter((id) => {
    const hs = state.heroes[id];
    return Boolean(hs && hs.unlocked && hs.restRemaining <= 0);
  });
  readyIds.forEach((id, idx) => {
    const hs = state.heroes[id];
    const stats = getHeroComputedStats(id, hs.level, resDone);
    const spread = readyIds.length <= 1 ? 0 : (idx - (readyIds.length - 1) / 2) * 3.6;
    list.push({
      id,
      level: hs.level,
      hp: stats.maxHp,
      maxHp: stats.maxHp,
      x: Number(spread.toFixed(2)),
      z: 16.5,
      yaw: Math.PI,
      attackCooldown: 0,
      abilityCooldown: 0,
      abilityActiveRemaining: 0,
      moveTarget: null,
      state: 'idle',
      fallen: false,
    });
  });
  return list;
}

export function createBattleState(
  state: GameState,
  target: BattleTarget,
): { ok: boolean; battle?: BattleState; error?: string } {
  if (state.units.length === 0) return { ok: false, error: 'No troops available to deploy' };

  const isEmpire = target === 'ironhold' || target === 'sunreach';
  let strategy: StrategyType = isEmpire ? state.world.selectedStrategy : 'direct';
  if (target === 'ironhold' && (strategy === 'canyon_ambush' || strategy === 'alliance_strike')) {
    strategy = 'direct';
  }
  const stratCfg = WAR_STRATEGIES.find((s) => s.id === strategy);

  if (isEmpire && stratCfg) {
    if (stratCfg.requiresSaboteur && !state.units.some((u) => u.type === 'saboteur')) {
      return { ok: false, error: 'Sabotage requires at least 1 Saboteur in your army' };
    }
    if (strategy === 'alliance_strike' && !isVassalLoyal(state, 'ironhold')) {
      return { ok: false, error: 'Alliance Strike requires Ironhold as a loyal Vassal' };
    }
    if (stratCfg.cost && !canAfford(state.resources, stratCfg.cost)) {
      return { ok: false, error: `Not enough resources for ${stratCfg.name}` };
    }
    if (strategy === 'starve' && !state.world.starveComplete) {
      return { ok: false, error: 'Start and finish cutting supply roads first' };
    }
    if (stratCfg.cost) {
      spendResources(state.resources, stratCfg.cost);
    }
  }

  const reserveRoster = state.units.map((u) => ({
    id: u.id,
    type: u.type,
    hp: u.maxHp,
    maxHp: u.maxHp,
  }));
  const battleHeroes = buildActiveBattleHeroes(state);

  const structures: BattleStructure[] = [];
  const defenders: EnemyInstance[] = [];
  const traps: BattleTrap[] = [];
  let nextId = 1;

  const hasJointAlly = Boolean(
    state.diplomacy?.factions &&
      Object.entries(state.diplomacy.factions).some(
        ([fid, fd]) => fid !== target && fd.jointAttackUntilMs > Date.now(),
      ),
  );
  const jointAllies: BattleUnit[] = hasJointAlly
    ? [
        {
          id: `bu_joint_1_${Date.now()}`,
          sourceUnitId: 'joint_1',
          type: 'shieldman',
          hp: 250,
          maxHp: 250,
          x: -2.2,
          z: 16.0,
          yaw: Math.PI,
          attackCooldown: 0,
          state: 'idle',
          isAlly: true,
        },
        {
          id: `bu_joint_2_${Date.now()}`,
          sourceUnitId: 'joint_2',
          type: 'archer',
          hp: 150,
          maxHp: 150,
          x: 2.2,
          z: 16.0,
          yaw: Math.PI,
          attackCooldown: 0,
          state: 'idle',
          isAlly: true,
        },
      ]
    : [];

  const baseBattle = (): BattleState => ({
    target,
    phase: 'fighting',
    timeRemaining: BATTLE_DURATION_SECONDS,
    slowmoTimer: 0,
    isNight: false,
    isDesert: target === 'sunreach' || target === 'lair_sand_wyrm' || target === 'defend_sunreach',
    strategy,
    sabotageTarget: state.world.sabotageTarget,
    reserveRoster,
    deployedUnits: jointAllies,
    heroes: battleHeroes,
    selectedHeroId: battleHeroes[0]?.id ?? null,
    structures,
    defenders,
    traps,
    burningZones: [],
    cisternWeakTimer: null,
    cisternWeakApplied: false,
    armouryTimer: 28,
    counterRaidTriggered: false,
    counterRaidWarningTimer: 0,
    counterRaidMessage: null,
    allianceStrikeUsed: false,
    destructionPercent: 0,
    throneDestroyed: false,
    rewards: { gold: 95, monsterCores: 1, food: 35, wood: 30, stone: 20 },
    researchCompleted: [...(state.research?.completed ?? [])],
  });

  if (target === 'lair_goblin') {
    structures.push(
      { id: `bs_${nextId++}`, kind: 'lair_totem', label: 'Goblin War Camp', x: -4, z: -4, w: 3.2, d: 3.2, hp: 340, maxHp: 340, destroyed: false, isWooden: true, weight: 50 },
      { id: `bs_${nextId++}`, kind: 'lair_totem', label: 'Bone Totem Shrine', x: 4.5, z: -5, w: 3.0, d: 3.0, hp: 320, maxHp: 320, destroyed: false, isWooden: true, weight: 50 },
    );
    [[-5, 2], [-2, 3], [1, 1], [4, 2.5], [0, -2], [-6, -1]].forEach(([x, z], i) => {
      const eType: EnemyType = i % 3 === 1 ? 'wolf' : 'goblin';
      const cfg = ENEMIES[eType];
      defenders.push({ id: `be_${nextId++}`, type: eType, hp: cfg.hp, maxHp: cfg.hp, x, z, yaw: 0, attackCooldown: 0, state: 'marching', deathTimer: 0, stolenTotal: 0 });
    });
    return { ok: true, battle: baseBattle() };
  }

  if (target === 'lair_frost_wolves') {
    structures.push({
      id: `bs_${nextId++}`, kind: 'lair_totem', label: 'Glacier Pack Den', x: 0, z: -4.5, w: 3.4, d: 3.4, hp: 460, maxHp: 460, destroyed: false, isWooden: true, weight: 100,
    });
    [[-5, 2], [-2.5, 0], [0, 3], [2.5, 0], [5, 2], [0, -2]].forEach(([x, z]) => {
      const cfg = ENEMIES.frost_wolf;
      defenders.push({ id: `be_${nextId++}`, type: 'frost_wolf', hp: cfg.hp, maxHp: cfg.hp, x, z, yaw: 0, attackCooldown: 0, state: 'marching', deathTimer: 0, stolenTotal: 0 });
    });
    const b = baseBattle();
    b.rewards = { gold: 145, monsterCores: 1, food: 45, wood: 25, stone: 40 };
    return { ok: true, battle: b };
  }

  if (target === 'lair_troll') {
    structures.push({
      id: `bs_${nextId++}`, kind: 'lair_totem', label: 'Troll Monolith Cairn', x: 0, z: -5, w: 3.8, d: 3.8, hp: 620, maxHp: 620, destroyed: false, weight: 100,
    });
    const trollCfg = ENEMIES.troll;
    defenders.push({ id: `be_${nextId++}`, type: 'troll', hp: trollCfg.hp, maxHp: trollCfg.hp, x: 0, z: -1, yaw: 0, attackCooldown: 0, state: 'marching', deathTimer: 0, stolenTotal: 0 });
    for (const [gx, gz] of [[-4.5, 1.5], [4.5, 1.5], [-2.5, -2.5], [2.5, -2.5]]) {
      const gCfg = ENEMIES.goblin;
      defenders.push({ id: `be_${nextId++}`, type: 'goblin', hp: gCfg.hp, maxHp: gCfg.hp, x: gx, z: gz, yaw: 0, attackCooldown: 0, state: 'marching', deathTimer: 0, stolenTotal: 0 });
    }
    const b = baseBattle();
    b.rewards = { gold: 175, monsterCores: 2, food: 40, wood: 30, stone: 65 };
    return { ok: true, battle: b };
  }

  if (target === 'eclipse_raid') {
    structures.push({
      id: `bs_${nextId++}`,
      kind: 'lair_totem',
      label: 'Obsidian Eclipse Obelisk',
      x: 0,
      z: -5.5,
      w: 3.8,
      d: 3.8,
      hp: 760,
      maxHp: 760,
      destroyed: false,
      weight: 100,
    });
    const trollCfg = ENEMIES.troll;
    defenders.push({
      id: `be_${nextId++}`,
      type: 'troll',
      hp: Math.round(trollCfg.hp * 1.25),
      maxHp: Math.round(trollCfg.hp * 1.25),
      x: 0,
      z: -1.5,
      yaw: 0,
      attackCooldown: 0,
      state: 'marching',
      deathTimer: 0,
      stolenTotal: 0,
    });
    for (const [gx, gz] of [[-5, 2], [5, 2], [-2.5, 0.5], [2.5, 0.5]]) {
      const fCfg = ENEMIES.frost_wolf;
      defenders.push({
        id: `be_${nextId++}`,
        type: 'frost_wolf',
        hp: fCfg.hp,
        maxHp: fCfg.hp,
        x: gx,
        z: gz,
        yaw: 0,
        attackCooldown: 0,
        state: 'marching',
        deathTimer: 0,
        stolenTotal: 0,
      });
    }
    const b = baseBattle();
    b.isNight = true;
    b.rewards = { gold: 280, monsterCores: 2, food: 65, wood: 50, stone: 70 };
    return { ok: true, battle: b };
  }

  if (target === 'lair_sand_wyrm') {
    structures.push({
      id: `bs_${nextId++}`, kind: 'lair_totem', label: 'Sunbaked Spire Nest', x: 0, z: -5.5, w: 3.8, d: 3.8, hp: 680, maxHp: 680, destroyed: false, weight: 100,
    });
    const wyrmCfg = ENEMIES.sand_wyrm;
    defenders.push({
      id: `be_${nextId++}`, type: 'sand_wyrm', hp: wyrmCfg.hp, maxHp: wyrmCfg.hp, x: 0, z: 0, yaw: 0, attackCooldown: 0, state: 'marching', deathTimer: 0, stolenTotal: 0, burrowed: true, burrowTimer: 2.5,
    });
    for (const [gx, gz] of [[-5, 2], [5, 2], [-3, -2], [3, -2]]) {
      const aCfg = ENEMIES.sunreach_archer;
      defenders.push({ id: `be_${nextId++}`, type: 'sunreach_archer', hp: aCfg.hp, maxHp: aCfg.hp, x: gx, z: gz, yaw: 0, attackCooldown: 0, state: 'marching', deathTimer: 0, stolenTotal: 0 });
    }
    const b = baseBattle();
    b.rewards = { gold: 240, monsterCores: 2, food: 50, wood: 35, stone: 85 };
    return { ok: true, battle: b };
  }

  if (target === 'defend_ironhold' || target === 'defend_sunreach') {
    const isSun = target === 'defend_sunreach';
    structures.push({
      id: 'vassal_gate',
      kind: 'gate',
      label: isSun ? 'Sunreach Relief Gate' : 'Ironhold Relief Gate',
      x: 0,
      z: -6,
      w: 5.5,
      d: 2.4,
      hp: 850,
      maxHp: 850,
      destroyed: false,
      isWooden: true,
      weight: 100,
    });
    if (isSun) {
      const wyrmCfg = ENEMIES.sand_wyrm;
      defenders.push({ id: `be_${nextId++}`, type: 'sand_wyrm', hp: Math.round(wyrmCfg.hp * 0.8), maxHp: Math.round(wyrmCfg.hp * 0.8), x: 0, z: -2, yaw: 0, attackCooldown: 0, state: 'marching', deathTimer: 0, stolenTotal: 0, burrowed: true, burrowTimer: 2.0 });
      for (const [wx, wz] of [[-5, 0], [5, 0], [-3, 3], [3, 3]]) {
        const wCfg = ENEMIES.wolf;
        defenders.push({ id: `be_${nextId++}`, type: 'wolf', hp: wCfg.hp, maxHp: wCfg.hp, x: wx, z: wz, yaw: 0, attackCooldown: 0, state: 'marching', deathTimer: 0, stolenTotal: 0 });
      }
    } else {
      for (const [wx, wz] of [[-5, -1], [-2, 1], [2, 1], [5, -1], [0, 3]]) {
        const fw = ENEMIES.frost_wolf;
        defenders.push({ id: `be_${nextId++}`, type: 'frost_wolf', hp: fw.hp, maxHp: fw.hp, x: wx, z: wz, yaw: 0, attackCooldown: 0, state: 'marching', deathTimer: 0, stolenTotal: 0 });
      }
      const tr = ENEMIES.troll;
      defenders.push({ id: `be_${nextId++}`, type: 'troll', hp: Math.round(tr.hp * 0.75), maxHp: Math.round(tr.hp * 0.75), x: 0, z: -2.5, yaw: 0, attackCooldown: 0, state: 'marching', deathTimer: 0, stolenTotal: 0 });
    }
    const b = baseBattle();
    b.rewards = { gold: 180, monsterCores: 1, food: 60, wood: 40, stone: 60 };
    return { ok: true, battle: b };
  }

  // ---- PART 5: SUNREACH DESERT EMPIRE ----
  if (target === 'sunreach') {
    const isStarved = strategy === 'starve' && state.world.starveComplete;
    const isNight = strategy === 'night_raid';
    const isCanyonAmbush = strategy === 'canyon_ambush';
    const hpMult = isStarved ? 0.6 : 1.0;
    const sabTarget = state.world.sabotageTarget;

    // Fewer walls, open desert flanks + South Main Gate
    const wallSegments: Array<[number, number, number, number]> = [
      [-6.8, 10.5, 7.6, 2],
      [6.8, 10.5, 7.6, 2], // South walls flanking main gate
      [-10.5, -2.5, 2, 12],
      [10.5, -2.5, 2, 12],
      [0, -10.5, 20, 2],
    ];
    for (const [wx, wz, ww, wd] of wallSegments) {
      const maxHp = Math.round(380 * hpMult);
      structures.push({
        id: `bs_${nextId++}`, kind: 'wall', label: 'Sandstone Wall', x: wx, z: wz, w: ww, d: wd, hp: maxHp, maxHp, destroyed: false, weight: 3,
      });
    }

    // Main Gate (bribe opens it)
    const gateHp = Math.round(380 * hpMult);
    const gateOpen = strategy === 'bribe';
    structures.push({
      id: 'sun_main_gate', kind: 'gate', label: 'Sunreach Main Gate', x: 0, z: 10.5, w: 5.4, d: 2.2, hp: gateOpen ? 0 : gateHp, maxHp: gateHp, destroyed: gateOpen, open: gateOpen, isWooden: true, weight: 7,
    });

    // Outer ring of Desert Tents (wooden)
    const tentSpots: Array<[number, number]> = [[-14.5, 5], [14.5, 5], [-14.5, -5], [14.5, -5]];
    for (const [tx, tz] of tentSpots) {
      const tHp = Math.round(210 * hpMult);
      structures.push({
        id: `bs_${nextId++}`, kind: 'tent', label: 'Desert Outrider Tent', x: tx, z: tz, w: 3.0, d: 3.0, hp: tHp, maxHp: tHp, destroyed: false, isWooden: true, weight: 5,
      });
    }

    // Watch Towers (Sunreach spires)
    const towerRange = isNight ? 10.5 : 18.0;
    const towerDmg = Math.round(26 * (isStarved ? 0.7 : 1));
    for (const [tid, tx, tz] of [['sun_tower_w', -6.5, -6.5], ['sun_tower_e', 6.5, -6.5]] as Array<[string, number, number]>) {
      const tHp = Math.round(440 * hpMult);
      structures.push({
        id: tid, kind: 'tower', label: 'Sunreach Spire', x: tx, z: tz, w: 2.6, d: 2.6, hp: tHp, maxHp: tHp, destroyed: false, attackRange: towerRange, attackDamage: towerDmg, attackCooldown: 0.95, timer: 0, weight: 9,
      });
    }

    // Water Cistern (poorly guarded SW plaza — destroying weakens defenders after 60s)
    const cisternSabotaged = strategy === 'sabotage' && sabTarget === 'water_cistern';
    const cHp = Math.round(280 * hpMult);
    structures.push({
      id: 'sun_water_cistern',
      kind: 'water_cistern',
      label: 'Water Cistern',
      x: -13.5,
      z: 10.5,
      w: 3.4,
      d: 3.4,
      hp: cisternSabotaged ? 0 : cHp,
      maxHp: cHp,
      destroyed: cisternSabotaged,
      weight: 9,
    });

    // Armoury (next to east wall — destroying stops reinforcements)
    const armourySabotaged = strategy === 'sabotage' && sabTarget === 'armoury';
    const aHp = Math.round(390 * hpMult);
    structures.push({
      id: 'sun_armoury',
      kind: 'armoury',
      label: 'East Wall Armoury',
      x: 8.2,
      z: 2.0,
      w: 3.6,
      d: 3.4,
      hp: armourySabotaged ? 0 : aHp,
      maxHp: aHp,
      destroyed: armourySabotaged,
      isWooden: true,
      weight: 12,
    });

    // Central Royal Palace
    const palaceHp = Math.round(1150 * hpMult);
    structures.push({
      id: 'sun_royal_palace',
      kind: 'royal_palace',
      label: 'Sunreach Royal Palace',
      x: 0,
      z: -1.5,
      w: 5.4,
      d: 5.4,
      hp: palaceHp,
      maxHp: palaceHp,
      destroyed: false,
      weight: 28,
    });

    // Ambush Traps: Spike Pits & Hidden Archers (visible if scouted or canyon_ambush)
    const trapsRevealed = state.world.sunreachScouted || isCanyonAmbush;
    const spikeCoords: Array<[number, number]> = [[-5.5, 13.5], [5.5, 13.5], [0, 14.5]];
    spikeCoords.forEach(([sx, sz], i) => {
      traps.push({
        id: `trap_spike_${i}`,
        kind: 'spike_pit',
        x: sx,
        z: sz,
        revealed: trapsRevealed,
        triggered: isCanyonAmbush && i < 2, // Canyon ambush disarms 2 traps
      });
    });

    const ambushCoords: Array<[number, number]> = [[-11, 13], [11, 13]];
    ambushCoords.forEach(([ax, az], i) => {
      traps.push({
        id: `trap_arch_${i}`,
        kind: 'hidden_archer',
        x: ax,
        z: az,
        revealed: trapsRevealed,
        triggered: isCanyonAmbush, // Canyon ambush clears hidden archers!
      });
    });

    // Defenders: Many fast troops (Cavalry + Lancers + Archers)
    const defMult = (isStarved ? 0.6 : 1) * (isCanyonAmbush ? 0.72 : 1);
    const sunRoster: Array<{ type: EnemyType; x: number; z: number }> = [
      { type: 'sunreach_cavalry', x: -3.5, z: 6.5 },
      { type: 'sunreach_cavalry', x: 3.5, z: 6.5 },
      { type: 'sunreach_guard', x: -1.5, z: 8.5 },
      { type: 'sunreach_guard', x: 1.5, z: 8.5 },
      { type: 'sunreach_guard', x: 6.5, z: 3.5 },
      { type: 'sunreach_archer', x: -5.5, z: -2.0 },
      { type: 'sunreach_archer', x: 5.5, z: -2.0 },
      { type: 'sunreach_guard', x: 0, z: 2.5 },
    ];
    if (!isCanyonAmbush) {
      sunRoster.push({ type: 'sunreach_cavalry', x: 0, z: 5.0 });
    }
    sunRoster.forEach((item) => {
      const cfg = ENEMIES[item.type];
      const dHp = Math.round(cfg.hp * defMult);
      defenders.push({
        id: `be_${nextId++}`,
        type: item.type,
        hp: dHp,
        maxHp: dHp,
        x: item.x,
        z: item.z,
        yaw: 0,
        attackCooldown: 0,
        state: 'idle' as unknown as EnemyInstance['state'],
        deathTimer: 0,
        stolenTotal: 0,
      });
    });

    const b = baseBattle();
    b.isNight = isNight;
    b.cisternWeakTimer = cisternSabotaged ? 60 : null;
    b.destructionPercent = computeBattleDestruction(structures);
    b.rewards = { gold: 480, monsterCores: 3, food: 240, wood: 200, stone: 220 };
    return { ok: true, battle: b };
  }

  // ---- PART 4: IRONHOLD FORTRESS ----
  const isStarved = strategy === 'starve' && state.world.starveComplete;
  const isNight = strategy === 'night_raid';
  const hpMult = isStarved ? 0.6 : 1.0;
  const sabTarget = state.world.sabotageTarget;

  const wallSegments: Array<[number, number, number, number]> = [
    [-7.5, -12, 9, 2],
    [7.5, -12, 9, 2],
    [-7.5, 12, 9, 2],
    [7.5, 12, 9, 2],
    [-12, 0, 2, 22],
    [12, -7.5, 2, 9],
    [12, 7.5, 2, 9],
  ];
  for (const [wx, wz, ww, wd] of wallSegments) {
    const maxHp = Math.round(520 * hpMult);
    structures.push({
      id: `bs_${nextId++}`, kind: 'wall', label: 'Ironhold Wall', x: wx, z: wz, w: ww, d: wd, hp: maxHp, maxHp, destroyed: false, weight: 4,
    });
  }

  const gateDefs: Array<{ id: string; label: string; x: number; z: number; w: number; d: number; open?: boolean }> = [
    { id: 'gate_north', label: 'North Gate', x: 0, z: -12, w: 5.2, d: 2.2, open: strategy === 'bribe' },
    { id: 'gate_east', label: 'East Gate', x: 12, z: 0, w: 2.2, d: 5.2, open: false },
    { id: 'gate_south', label: 'South Gate', x: 0, z: 12, w: 5.2, d: 2.2, open: false },
  ];
  for (const g of gateDefs) {
    const maxHp = Math.round(420 * hpMult);
    structures.push({
      id: g.id, kind: 'gate', label: g.label, x: g.x, z: g.z, w: g.w, d: g.d, hp: g.open ? 0 : maxHp, maxHp, destroyed: Boolean(g.open), open: g.open, isWooden: true, weight: 6,
    });
  }

  const towerRange = isNight ? 10.5 : 18.5;
  const towerDmg = Math.round(24 * (isStarved ? 0.7 : 1));
  for (const [tid, tx, tz] of [['tower_nw', -6.8, -6.8], ['tower_se', 6.8, 6.8]] as Array<[string, number, number]>) {
    const tHp = Math.round(480 * hpMult);
    structures.push({
      id: tid, kind: 'tower', label: 'Ironhold Watch Tower', x: tx, z: tz, w: 2.8, d: 2.8, hp: tHp, maxHp: tHp, destroyed: false, attackRange: towerRange, attackDamage: towerDmg, attackCooldown: 1.0, timer: 0, weight: 10,
    });
  }

  structures.push({
    id: 'iron_barracks', kind: 'barracks', label: 'Ironhold Barracks', x: -6.5, z: 4.5, w: 3.8, d: 3.4, hp: Math.round(440 * hpMult), maxHp: Math.round(440 * hpMult), destroyed: false, isWooden: true, weight: 12,
  });

  const granarySabotaged = strategy === 'sabotage' && sabTarget === 'granary';
  structures.push({
    id: 'iron_granary', kind: 'granary', label: 'Outer Granary', x: -16.8, z: 4.5, w: 3.4, d: 3.4, hp: granarySabotaged ? 0 : Math.round(260 * hpMult), maxHp: Math.round(260 * hpMult), destroyed: granarySabotaged, isWooden: true, weight: 8,
  });

  const powderSabotaged = strategy === 'sabotage' && sabTarget === 'powder_store';
  structures.push({
    id: 'iron_powder_store', kind: 'powder_store', label: 'Powder Store', x: 6.5, z: -4.8, w: 3.2, d: 3.2, hp: powderSabotaged ? 0 : Math.round(220 * hpMult), maxHp: Math.round(220 * hpMult), destroyed: powderSabotaged, isWooden: true, weight: 10,
  });

  if (powderSabotaged) {
    for (const st of structures) {
      if (st.id === 'iron_powder_store') continue;
      if (Math.hypot(st.x - 6.5, st.z - -4.8) <= 13.5) {
        st.hp = Math.max(0, st.hp - 360);
        if (st.hp <= 0) st.destroyed = true;
      }
    }
  }

  const throneHp = Math.round(980 * hpMult);
  structures.push({
    id: 'iron_throne_hall', kind: 'throne_hall', label: 'Ironhold Throne Hall', x: 0, z: 0, w: 5.2, d: 5.2, hp: throneHp, maxHp: throneHp, destroyed: false, weight: 26,
  });

  const guardMult = (isStarved ? 0.6 : 1) * (granarySabotaged ? 0.65 : 1);
  [[-5.5, 6.2], [-4.0, 4.0], [1.8, 9.2], [-1.8, 9.2], [9.2, 1.5], [9.2, -1.5], [0.0, -9.2], [2.5, 2.5]].forEach(([gx, gz]) => {
    const gCfg = ENEMIES.iron_guard;
    const gHp = Math.round(gCfg.hp * guardMult);
    defenders.push({
      id: `be_${nextId++}`, type: 'iron_guard', hp: gHp, maxHp: gHp, x: gx, z: gz, yaw: 0, attackCooldown: 0, state: 'idle' as unknown as EnemyInstance['state'], deathTimer: 0, stolenTotal: 0,
    });
  });

  const b = baseBattle();
  b.isNight = isNight;
  b.destructionPercent = computeBattleDestruction(structures);
  b.rewards = { gold: 320, monsterCores: 2, food: 180, wood: 160, stone: 180 };
  return { ok: true, battle: b };
}

export function computeBattleDestruction(structures: BattleStructure[]): number {
  let totalW = 0;
  let lostW = 0;
  for (const s of structures) {
    totalW += s.weight;
    if (s.destroyed) {
      lostW += s.weight;
    } else if (s.maxHp > 0) {
      lostW += s.weight * (1 - s.hp / s.maxHp) * 0.35;
    }
  }
  if (totalW <= 0) return 0;
  return Math.min(100, Math.round((lostW / totalW) * 100));
}

export function deployBattleUnit(
  battle: BattleState,
  unitType: UnitType,
  x: number,
  z: number,
): { ok: boolean; unit?: BattleUnit; error?: string } {
  if (battle.phase !== 'fighting') return { ok: false, error: 'Battle is ending' };
  const idx = battle.reserveRoster.findIndex((r) => r.type === unitType);
  if (idx < 0) return { ok: false, error: `No ${UNITS[unitType].name} remaining in reserve` };

  const [entry] = battle.reserveRoster.splice(idx, 1);
  let dx = x;
  let dz = z;
  const ringLimit = battle.target === 'sunreach' ? 12.2 : 14.0;
  if ((battle.target === 'ironhold' || battle.target === 'sunreach') && Math.abs(dx) < ringLimit && Math.abs(dz) < ringLimit) {
    if (Math.abs(dz) >= Math.abs(dx)) {
      dz = dz >= 0 ? ringLimit + 1.5 : -(ringLimit + 1.5);
    } else {
      dx = dx >= 0 ? ringLimit + 1.5 : -(ringLimit + 1.5);
    }
  }
  dx = Math.max(-22, Math.min(22, dx));
  dz = Math.max(-22, Math.min(22, dz));

  const unit: BattleUnit = {
    id: `bu_${entry.id}`,
    sourceUnitId: entry.id,
    type: entry.type,
    hp: entry.hp,
    maxHp: entry.maxHp,
    x: dx,
    z: dz,
    yaw: Math.atan2(-dx, -dz),
    attackCooldown: 0,
    state: 'idle',
    chargeReady: entry.type === 'cavalry',
  };
  battle.deployedUnits.push(unit);
  return { ok: true, unit };
}

export function triggerAllianceStrikeInBattle(
  state: GameState,
  battle: BattleState,
): { ok: boolean; error?: string } {
  if (battle.phase !== 'fighting') return { ok: false, error: 'Battle ended' };
  if (battle.strategy !== 'alliance_strike') return { ok: false, error: 'Requires Alliance Strike strategy' };
  if (battle.allianceStrikeUsed) return { ok: false, error: 'Allied reinforcements already called' };
  if (!isVassalLoyal(state, 'ironhold')) return { ok: false, error: 'Ironhold is not a loyal vassal' };

  battle.allianceStrikeUsed = true;
  const spots = [[-5, 16], [-1.8, 16.5], [1.8, 16.5], [5, 16]];
  spots.forEach(([sx, sz], i) => {
    battle.deployedUnits.push({
      id: `bu_ally_${i}_${Date.now()}`,
      sourceUnitId: `ally_${i}`,
      type: 'shieldman',
      hp: 250,
      maxHp: 250,
      x: sx,
      z: sz,
      yaw: Math.PI,
      attackCooldown: 0,
      state: 'idle',
      isAlly: true,
    });
  });
  return { ok: true };
}

export function activateHeroAbility(
  battle: BattleState,
  heroId: HeroId,
): { ok: boolean; error?: string } {
  if (battle.phase !== 'fighting') return { ok: false, error: 'Battle ended' };
  const hero = battle.heroes.find((h) => h.id === heroId);
  if (!hero || hero.fallen) return { ok: false, error: 'Hero is not active in battle' };
  if (hero.abilityCooldown > 0) {
    return { ok: false, error: `Ability ready in ${Math.ceil(hero.abilityCooldown)}s` };
  }

  const cfg = HEROES[heroId];
  const hDef = getHeroDef(heroId);
  const kind = hDef?.abilities[0].kind ?? (heroId === 'emberseer' ? 'fire' : 'shield');
  const stats = getHeroComputedStats(heroId, hero.level, battle.researchCompleted ?? []);
  hero.abilityCooldown = stats.abilityCooldown;
  hero.abilityActiveRemaining = cfg.abilityDuration;

  if (kind === 'heal' && stats.healAmount > 0) {
    for (const u of battle.deployedUnits) {
      if (u.hp > 0 && Math.hypot(u.x - hero.x, u.z - hero.z) <= cfg.abilityRadius) {
        u.hp = Math.min(u.maxHp, u.hp + stats.healAmount);
      }
    }
    for (const bh of battle.heroes) {
      if (!bh.fallen && Math.hypot(bh.x - hero.x, bh.z - hero.z) <= cfg.abilityRadius) {
        bh.hp = Math.min(bh.maxHp, bh.hp + stats.healAmount);
      }
    }
  } else if (kind !== 'shield' && stats.fireburstDamage > 0) {
    let tx = hero.x;
    let tz = hero.z - 4.0;
    let bestD = Infinity;
    for (const s of battle.structures) {
      if (s.destroyed) continue;
      const d = Math.hypot(s.x - hero.x, s.z - hero.z);
      if (d < bestD && d <= 14) {
        bestD = d;
        tx = s.x;
        tz = s.z;
      }
    }
    for (const d of battle.defenders) {
      if (d.state === 'dying') continue;
      const dist = Math.hypot(d.x - hero.x, d.z - hero.z);
      if (dist < bestD && dist <= 12) {
        bestD = dist;
        tx = d.x;
        tz = d.z;
      }
    }

    for (const d of battle.defenders) {
      if (d.state === 'dying') continue;
      if (Math.hypot(d.x - tx, d.z - tz) <= cfg.abilityRadius) {
        d.hp = Math.max(0, d.hp - stats.fireburstDamage);
        if (d.hp === 0) {
          d.state = 'dying';
          d.deathTimer = 0;
        }
      }
    }
    for (const s of battle.structures) {
      if (s.destroyed) continue;
      const dist = Math.hypot(s.x - tx, s.z - tz) - Math.max(s.w, s.d) * 0.4;
      if (dist <= cfg.abilityRadius) {
        const isFire = kind === 'fire' || kind === 'dragonfire';
        const woodMult = isFire && isBattleStructureWooden(s) ? 1.5 : 1.0;
        s.hp = Math.max(0, s.hp - Math.round(stats.fireburstDamage * woodMult));
        if (isFire) s.ignitedTimer = cfg.abilityDuration;
        if (s.hp <= 0) s.destroyed = true;
      }
    }

    if (stats.burnDps > 0) {
      battle.burningZones.push({
        id: `burn_${Date.now()}_${Math.random()}`,
        x: tx,
        z: tz,
        radius: cfg.abilityRadius,
        remaining: cfg.abilityDuration,
        dps: stats.burnDps,
      });
    }
  }

  return { ok: true };
}

export function resolveBattleOutcome(state: GameState, battle: BattleState): void {
  const survivorIds = new Set<string>();
  for (const r of battle.reserveRoster) survivorIds.add(r.id);
  for (const u of battle.deployedUnits) {
    if (u.hp > 0 && !u.isAlly) survivorIds.add(u.sourceUnitId);
  }
  state.units = state.units.filter((u) => survivorIds.has(u.id));
  state.units.forEach((u, i) => {
    u.campSlot = i;
    u.hp = u.maxHp;
    u.state = 'idle';
  });

  // Fallen heroes rest for 2 minutes (120s) in Hero Hall — never permanently lost!
  for (const bh of battle.heroes) {
    if (bh.fallen || bh.hp <= 0) {
      if (!state.heroes[bh.id]) {
        state.heroes[bh.id] = { unlocked: true, level: bh.level, restRemaining: 0 };
      }
      state.heroes[bh.id].restRemaining = HEROES[bh.id].restSeconds;
    }
  }

  if (battle.phase === 'victory') {
    const cap = getStorageCap(state);
    addResourceCapped(state.resources, 'gold', battle.rewards.gold, cap);
    addResourceCapped(state.resources, 'food', battle.rewards.food, cap);
    addResourceCapped(state.resources, 'wood', battle.rewards.wood, cap);
    addResourceCapped(state.resources, 'stone', battle.rewards.stone, cap);
    state.monsterCores += battle.rewards.monsterCores;

    if (
      battle.target === 'lair_goblin' ||
      battle.target === 'lair_troll' ||
      battle.target === 'lair_frost_wolves' ||
      battle.target === 'lair_sand_wyrm'
    ) {
      if (!state.world.clearedLairs.includes(battle.target)) {
        state.world.clearedLairs.push(battle.target);
      }
    } else if (battle.target === 'ironhold') {
      state.world.ironholdConquered = true;
      state.world.tributeTimer = IRONHOLD_TRIBUTE_INTERVAL;
      const v = state.world.vassals.ironhold;
      v.conquered = true;
      v.rebelled = false;
      v.loyalty = Math.max(v.loyalty, 85);
      v.tributeTimer = VASSALS_CONFIG.ironhold.tributeInterval;
      v.statusMessage = 'Ironhold is grateful';
      revealFogAround(state.world.fog, WORLD_NODES.sunreach.col, WORLD_NODES.sunreach.row, 5.5);
    } else if (battle.target === 'sunreach') {
      state.world.sunreachConquered = true;
      const v = state.world.vassals.sunreach;
      v.conquered = true;
      v.rebelled = false;
      v.loyalty = Math.max(v.loyalty, 85);
      v.tributeTimer = VASSALS_CONFIG.sunreach.tributeInterval;
      v.statusMessage = 'Sunreach is grateful';
      revealFogAround(state.world.fog, WORLD_NODES.next_empire.col, WORLD_NODES.next_empire.row, 5.5);
    } else if (battle.target === 'defend_ironhold' || battle.target === 'defend_sunreach') {
      const vid: VassalId = battle.target === 'defend_ironhold' ? 'ironhold' : 'sunreach';
      const v = state.world.vassals[vid];
      v.monsterThreat.active = false;
      v.monsterThreat.nextThreatIn = 180;
      v.loyalty = Math.min(100, v.loyalty + 25);
      v.statusMessage = `${VASSALS_CONFIG[vid].name} is grateful`;
    }
  }
}

// =========================================================
// STEP 5: RESEARCH TREE, TRADE CARAVANS, DIPLOMACY, DISASTERS & EXPEDITIONS
// =========================================================

export function getLibraryLevel(state: GameState): number {
  let lv = 0;
  for (const b of state.buildings) {
    if (b.type === 'library' && b.status === 'active') {
      lv = Math.max(lv, b.level);
    }
  }
  if (state.creativeEnabled) return Math.max(lv, 3);
  return lv;
}

function syncResearchBuildingBonuses(state: GameState): void {
  const resMult = getResearchBonuses(state).buildingHpMult;
  for (const b of state.buildings) {
    if (b.status === 'rubble') continue;
    const cfg = BUILDINGS[b.type];
    const base = cfg.maxHp[Math.min(cfg.maxHp.length - 1, b.level - 1)];
    const coreMult = b.coreEmpowered ? 1.25 : 1;
    const wallMult = b.type === 'wall' && isVassalLoyal(state, 'ironhold') ? 1.15 : 1;
    const nextMax = Math.round(base * coreMult * wallMult * resMult);
    if (nextMax > b.maxHp) {
      const delta = nextMax - b.maxHp;
      b.maxHp = nextMax;
      b.hp = Math.min(b.maxHp, b.hp + delta);
    }
  }
}

export function startResearchTech(state: GameState, techId: string): { ok: boolean; error?: string } {
  if (!state.research) state.research = { completed: [], active: null };
  const tech = RESEARCH_TREE.find((t) => t.id === techId);
  if (!tech) return { ok: false, error: 'Technology not found' };
  if (state.research.completed.includes(techId)) return { ok: false, error: 'Already researched' };
  if (state.research.active) return { ok: false, error: 'A research project is already in progress' };

  const libLv = getLibraryLevel(state);
  if (libLv < tech.requiresLibraryLv) {
    return {
      ok: false,
      error: libLv === 0 ? 'Build a Royal Library first (Town Hall Lv 2)' : `Requires Royal Library Lv ${tech.requiresLibraryLv}`,
    };
  }
  if (tech.prereqId && !state.research.completed.includes(tech.prereqId)) {
    const pre = RESEARCH_TREE.find((t) => t.id === tech.prereqId);
    return { ok: false, error: `Requires ${pre?.name ?? 'previous tier'} first` };
  }
  if (!state.creativeEnabled && !canAfford(state.resources, tech.cost)) {
    return { ok: false, error: 'Not enough resources' };
  }
  if (!state.creativeEnabled) {
    spendResources(state.resources, tech.cost);
  }
  const dur = state.creativeEnabled ? 1 : tech.durationSec;
  state.research.active = { techId, remaining: dur, total: dur };
  return { ok: true };
}

export function stepResearchTimer(state: GameState, dt: number): { completedTechId: string | null } {
  if (!state.research?.active) return { completedTechId: null };
  state.research.active.remaining = Math.max(0, state.research.active.remaining - dt);
  if (state.research.active.remaining > 0) return { completedTechId: null };

  const techId = state.research.active.techId;
  state.research.active = null;
  if (!state.research.completed.includes(techId)) {
    state.research.completed.push(techId);
  }
  syncResearchBuildingBonuses(state);
  return { completedTechId: techId };
}

export function dispatchTradeCaravan(
  state: GameState,
  routeId: TradeRouteId,
  escorted: boolean,
): { ok: boolean; error?: string } {
  if (!state.caravans) state.caravans = { active: [], log: [] };
  const hasMarket = state.buildings.some((b) => b.type === 'market' && b.status === 'active') || Boolean(state.creativeEnabled);
  if (!hasMarket) {
    return { ok: false, error: 'Build an active Market first' };
  }
  const route = TRADE_ROUTES.find((r) => r.id === routeId);
  if (!route) return { ok: false, error: 'Trade route not found' };
  const thLevel = getTownHallLevel(state);
  if (thLevel < route.minEmpireLevel && !state.creativeEnabled) {
    return { ok: false, error: `Requires Town Hall Lv ${route.minEmpireLevel}` };
  }
  if (state.caravans.active.length >= 4) {
    return { ok: false, error: 'Max 4 caravans on the road at once' };
  }

  const cost: Partial<ResourceMap> = { [route.sendResource]: route.sendAmount };
  if (escorted) {
    cost.gold = (cost.gold ?? 0) + route.escortGoldCost;
  }
  if (!state.creativeEnabled && !canAfford(state.resources, cost)) {
    return { ok: false, error: 'Not enough resources for caravan & escort' };
  }
  if (!state.creativeEnabled) {
    spendResources(state.resources, cost);
  }

  state.caravans.active.push({
    id: `car_${state.nextIdCounter++}`,
    routeId,
    escorted,
    remaining: route.durationSec,
    duration: route.durationSec,
  });
  return { ok: true };
}

export function resolveTradeCaravan(
  state: GameState,
  caravan: { id: string; routeId: TradeRouteId; escorted: boolean },
  rngValue = Math.random(),
  nowMs = Date.now(),
): { routeName: string; ambushed: boolean; resource: ResourceType; amount: number } | null {
  const route = TRADE_ROUTES.find((r) => r.id === caravan.routeId);
  if (!route) return null;
  if (!state.caravans) state.caravans = { active: [], log: [] };

  const factions = state.diplomacy?.factions;
  let tradePactBonus = false;
  if (factions) {
    if (caravan.routeId === 'ironhold_road') tradePactBonus = factions.ironhold.tradePactUntilMs > nowMs;
    else if (caravan.routeId === 'sunreach_trail') tradePactBonus = factions.sunreach.tradePactUntilMs > nowMs;
    else if (caravan.routeId === 'frost_pass') tradePactBonus = factions.frostspire.tradePactUntilMs > nowMs;
    else {
      tradePactBonus = Object.values(factions).some((f) => f.tradePactUntilMs > nowMs);
    }
  }
  const merchantBonus = state.weather?.current === 'wandering_merchant';
  const result = computeCaravanReturn(route, {
    escorted: caravan.escorted,
    tradePactBonus,
    merchantBonus,
    rngValue,
  });

  const cap = getStorageCap(state);
  addResourceCapped(state.resources, route.rewardResource, result.payout, cap);

  const entry = {
    id: caravan.id,
    routeName: route.name,
    escorted: caravan.escorted,
    ambushed: result.ambushed,
    resource: route.rewardResource,
    amount: result.payout,
    atMs: nowMs,
  };
  state.caravans.log.unshift(entry);
  if (state.caravans.log.length > 20) state.caravans.log.length = 20;
  return {
    routeName: route.name,
    ambushed: result.ambushed,
    resource: route.rewardResource,
    amount: result.payout,
  };
}

export function stepCaravans(
  state: GameState,
  dt: number,
  rngFn: () => number = Math.random,
  nowMs = Date.now(),
): Array<{ routeName: string; ambushed: boolean; resource: ResourceType; amount: number }> {
  if (!state.caravans || state.caravans.active.length === 0) return [];
  const completed: Array<{ routeName: string; ambushed: boolean; resource: ResourceType; amount: number }> = [];
  const remainingList: typeof state.caravans.active = [];
  for (const c of state.caravans.active) {
    c.remaining = Math.max(0, c.remaining - dt);
    if (c.remaining <= 0) {
      const res = resolveTradeCaravan(state, c, rngFn(), nowMs);
      if (res) completed.push(res);
    } else {
      remainingList.push(c);
    }
  }
  state.caravans.active = remainingList;
  return completed;
}

export function performDiplomacyAction(
  state: GameState,
  factionId: DiplomaticFactionId,
  action: 'gift' | 'peace' | 'trade_pact' | 'joint_attack',
  nowMs = Date.now(),
): { ok: boolean; error?: string; message?: string } {
  const cfg = DIPLOMACY_FACTIONS[factionId];
  if (!cfg) return { ok: false, error: 'Faction not found' };
  if (!state.diplomacy) {
    state.diplomacy = createInitialGameState().diplomacy;
  }
  const f = state.diplomacy!.factions[factionId];

  if (action === 'gift') {
    if (!state.creativeEnabled && state.resources.gold < cfg.giftGoldCost) {
      return { ok: false, error: `Requires ${cfg.giftGoldCost} Gold` };
    }
    if (!state.creativeEnabled) {
      state.resources.gold -= cfg.giftGoldCost;
    }
    f.relation = Math.min(100, f.relation + cfg.giftRelationGain);
    f.lastGiftAtMs = nowMs;
    return { ok: true, message: `Sent ${cfg.giftGoldCost} Gold gift to ${cfg.name} (+${cfg.giftRelationGain} relation)` };
  }

  if (action === 'peace') {
    if (f.relation < cfg.peaceMinRelation) {
      return { ok: false, error: `Requires at least ${cfg.peaceMinRelation} relation` };
    }
    f.peaceUntilMs = nowMs + 10 * 60 * 1000;
    return { ok: true, message: `Signed 10m Peace Treaty with ${cfg.name}` };
  }

  if (action === 'trade_pact') {
    if (f.relation < cfg.tradeMinRelation) {
      return { ok: false, error: `Requires Friendly standing (${cfg.tradeMinRelation}+ relation)` };
    }
    f.tradePactUntilMs = nowMs + 12 * 60 * 1000;
    return { ok: true, message: `Trade Pact active with ${cfg.name} (+35% caravan profits)` };
  }

  if (action === 'joint_attack') {
    if (f.relation < cfg.allyMinRelation) {
      return { ok: false, error: `Requires Ally standing (${cfg.allyMinRelation}+ relation)` };
    }
    f.jointAttackUntilMs = nowMs + 5 * 60 * 1000;
    const cap = getStorageCap(state);
    addResourceCapped(state.resources, 'gold', 120, cap);
    return { ok: true, message: `${cfg.name} rallied a joint war fund (+120 Gold) and allied support!` };
  }

  return { ok: false, error: 'Invalid diplomacy action' };
}

export function applyTreatyBreakPenalty(
  state: GameState,
  targetFaction: 'ironhold' | 'sunreach',
  nowMs = Date.now(),
): { broken: boolean; targetName?: string } {
  const f = state.diplomacy?.factions?.[targetFaction];
  if (!f) return { broken: false };
  const hadTreaty = f.peaceUntilMs > nowMs || f.tradePactUntilMs > nowMs;
  if (!hadTreaty) return { broken: false };

  f.peaceUntilMs = 0;
  f.tradePactUntilMs = 0;
  f.relation = Math.max(0, f.relation - 35);
  const frost = state.diplomacy?.factions?.frostspire;
  if (frost) {
    frost.relation = Math.max(0, frost.relation - 15);
  }
  return { broken: true, targetName: DIPLOMACY_FACTIONS[targetFaction].name };
}

export function getGatherWeatherMultiplier(state: GameState, buildingType: BuildingType): number {
  const weatherId = state.weather?.current ?? 'clear';
  const def = WEATHER_EVENTS[weatherId] ?? WEATHER_EVENTS.clear;
  if (weatherId === 'drought') {
    if (buildingType === 'farm') {
      return state.weather?.droughtActive ? def.gatherMultiplier : 1.0;
    }
    return 1.0;
  }
  if (weatherId === 'bountiful_harvest') {
    return buildingType === 'farm' || buildingType === 'lumber_camp' ? def.gatherMultiplier : 1.0;
  }
  if (weatherId === 'wandering_merchant') {
    return def.gatherMultiplier;
  }
  if (weatherId === 'storm' || weatherId === 'wildfire' || weatherId === 'flood') {
    return def.gatherMultiplier;
  }
  return 1.0;
}

export function stepWeatherAndDisasters(
  state: GameState,
  dt: number,
  rngFn: () => number = Math.random,
): { transitionedTo: WeatherEventId | null; extinguishedCount: number } {
  if (!state.weather) {
    state.weather = createInitialGameState().weather!;
  }
  const w = state.weather;
  const disastersAllowed =
    !state.creativeEnabled &&
    (state.worldConfig?.disastersEnabled ?? true) &&
    state.worldConfig?.gameMode !== 'sandbox';

  const hasWell = state.buildings.some((b) => b.type === 'well' && b.status === 'active');
  const fireTowerCount = state.buildings.filter((b) => b.type === 'fire_tower' && b.status === 'active').length;
  const fireproofResearched = Boolean(state.research?.completed.includes('def_t3_fireproof'));

  let transitionedTo: WeatherEventId | null = null;
  let extinguishedCount = 0;

  w.remaining = Math.max(0, w.remaining - dt);
  if (w.remaining <= 0) {
    let nextIdx = (w.rotationIndex + 1) % DISASTER_ROTATION_ORDER.length;
    let nextId = DISASTER_ROTATION_ORDER[nextIdx];
    while (!disastersAllowed && WEATHER_EVENTS[nextId].isHazard) {
      nextIdx = (nextIdx + 1) % DISASTER_ROTATION_ORDER.length;
      nextId = DISASTER_ROTATION_ORDER[nextIdx];
      if (nextIdx === w.rotationIndex) {
        nextId = 'clear';
        break;
      }
    }
    let afterIdx = (nextIdx + 1) % DISASTER_ROTATION_ORDER.length;
    let afterId = DISASTER_ROTATION_ORDER[afterIdx];
    while (!disastersAllowed && WEATHER_EVENTS[afterId].isHazard) {
      afterIdx = (afterIdx + 1) % DISASTER_ROTATION_ORDER.length;
      afterId = DISASTER_ROTATION_ORDER[afterIdx];
      if (afterIdx === nextIdx) {
        afterId = 'clear';
        break;
      }
    }
    w.rotationIndex = nextIdx;
    w.current = nextId;
    w.next = afterId;
    w.remaining = WEATHER_EVENTS[nextId].durationSec;
    if (nextId !== 'wildfire') {
      w.ignitedBuildingIds = [];
    }
    transitionedTo = nextId;
  }

  w.droughtActive = w.current === 'drought' && disastersAllowed && !hasWell;
  w.floodActive = w.current === 'flood' && disastersAllowed;

  if (w.current === 'wildfire' && disastersAllowed) {
    // Chance to ignite a wooden or non-stone active building periodically
    const sparkRate = (fireproofResearched ? 0.04 : 0.08) * (hasWell ? 0.65 : 1) * (fireTowerCount > 0 ? 0.5 : 1);
    if (w.ignitedBuildingIds.length < 3 && rngFn() < dt * sparkRate) {
      const candidates = state.buildings.filter(
        (b) =>
          b.status === 'active' &&
          b.type !== 'town_hall' &&
          b.type !== 'well' &&
          b.type !== 'fire_tower' &&
          !w.ignitedBuildingIds.includes(b.id) &&
          (BUILDINGS[b.type].isWooden || b.type === 'farm'),
      );
      if (candidates.length > 0) {
        const pick = candidates[Math.floor(rngFn() * candidates.length)];
        w.ignitedBuildingIds.push(pick.id);
      }
    }

    // Apply mild burn damage & automatic suppression by Fire Towers / Wells
    const extinguishChance = dt * (fireTowerCount * 0.45 + (hasWell ? 0.22 : 0));
    const stillBurning: string[] = [];
    for (const bid of w.ignitedBuildingIds) {
      const b = state.buildings.find((item) => item.id === bid);
      if (!b || b.status !== 'active') continue;
      if (extinguishChance > 0 && rngFn() < extinguishChance) {
        extinguishedCount++;
        continue;
      }
      const floorHp = Math.max(15, Math.round(b.maxHp * 0.2));
      b.hp = Math.max(floorHp, b.hp - 4 * dt);
      stillBurning.push(bid);
    }
    w.ignitedBuildingIds = stillBurning;
  } else if (w.ignitedBuildingIds.length > 0) {
    w.ignitedBuildingIds = [];
  }

  return { transitionedTo, extinguishedCount };
}

export function startTimedExpedition(
  state: GameState,
  expeditionId: string,
  nowMs = Date.now(),
): { ok: boolean; error?: string } {
  if (!state.expeditions) state.expeditions = { active: null, treasureSpot: null, completedCount: 0 };
  if (state.expeditions.active) return { ok: false, error: 'An expedition is already away' };
  const def = EXPEDITIONS.find((e) => e.id === expeditionId);
  if (!def) return { ok: false, error: 'Expedition not found' };
  if (state.units.length < def.minArmyCount && !state.creativeEnabled) {
    return { ok: false, error: `Requires at least ${def.minArmyCount} trained troops` };
  }
  const hasHero = Object.values(state.heroes).some((h) => h.unlocked);
  if (def.requiresHero && !hasHero && !state.creativeEnabled) {
    return { ok: false, error: 'Requires an unlocked Hero in Hero Hall' };
  }
  const dur = state.creativeEnabled ? 8 : def.durationSec;
  state.expeditions.active = {
    id: `exp_${state.nextIdCounter++}`,
    expeditionId,
    remaining: dur,
    duration: dur,
    startedAtMs: nowMs,
    endsAtMs: nowMs + dur * 1000,
  };
  return { ok: true };
}

export function stepExpeditionTimer(
  state: GameState,
  dt: number,
  nowMs = Date.now(),
  rngFn: () => number = Math.random,
): { completedDefId: string | null; foundTreasureMap: boolean } {
  const active = state.expeditions?.active;
  if (!active || !state.expeditions) return { completedDefId: null, foundTreasureMap: false };
  active.remaining = Math.max(0, active.remaining - dt);
  if (active.remaining > 0 && nowMs < active.endsAtMs) {
    return { completedDefId: null, foundTreasureMap: false };
  }

  const def = EXPEDITIONS.find((e) => e.id === active.expeditionId);
  state.expeditions.active = null;
  if (!def) return { completedDefId: null, foundTreasureMap: false };

  const cap = getStorageCap(state);
  addResourceCapped(state.resources, 'gold', def.rewardGold, cap);
  addResourceCapped(state.resources, 'food', def.rewardFood, cap);
  state.monsterCores += def.rewardCores;
  state.expeditions.completedCount = (state.expeditions.completedCount ?? 0) + 1;

  let foundTreasureMap = false;
  if (!state.expeditions.treasureSpot && rngFn() < 0.45) {
    foundTreasureMap = true;
    const spots = [
      { col: 14, row: 11 },
      { col: 27, row: 16 },
      { col: 33, row: 7 },
      { col: 41, row: 14 },
    ];
    const spot = spots[Math.floor(rngFn() * spots.length)];
    state.expeditions.treasureSpot = {
      col: spot.col,
      row: spot.row,
      gold: 260 + Math.round(rngFn() * 160),
      cores: 1,
    };
  }
  return { completedDefId: def.id, foundTreasureMap };
}

export function collectTreasureSpot(state: GameState): { ok: boolean; gold?: number; cores?: number } {
  const spot = state.expeditions?.treasureSpot;
  if (!spot || !state.expeditions) return { ok: false };
  const cap = getStorageCap(state);
  addResourceCapped(state.resources, 'gold', spot.gold, cap);
  state.monsterCores += spot.cores;
  const out = { ok: true, gold: spot.gold, cores: spot.cores };
  state.expeditions.treasureSpot = null;
  return out;
}

export function buildCastleBattleStructures(pieces: CompactCastlePiece[]): {
  structures: BattleStructure[];
  traps: BattleTrap[];
} {
  const structures: BattleStructure[] = [];
  const traps: BattleTrap[] = [];
  let hasThrone = false;

  pieces.forEach((piece, idx) => {
    const def = getCastlePieceDef(piece.p);
    if (!def) return;
    const wx = piece.x * 2.0;
    const wz = piece.z * 2.0;

    if (def.isTrap) {
      traps.push({
        id: `ctrap_${idx}`,
        kind: def.id.includes('ballista') || def.id.includes('crossbow') || def.id.includes('cannon') ? 'hidden_archer' : 'spike_pit',
        x: wx,
        z: wz,
        revealed: false,
        triggered: false,
      });
      return;
    }

    if (def.category === 'courtyard' || def.category === 'roofs') return;

    let kind: BattleStructure['kind'] = 'wall';
    if (def.isGate || def.category === 'gates') kind = 'gate';
    else if (def.isTower || def.category === 'towers') kind = 'tower';
    else if (def.id === 'furn_ember_throne') {
      kind = 'throne_hall';
      hasThrone = true;
    } else if (def.category === 'furniture') {
      kind = 'armoury';
    }

    const baseHp = Math.max(120, def.defenseValue * 11 + (kind === 'throne_hall' ? 620 : 0));
    structures.push({
      id: `cstr_${idx}`,
      kind,
      label: def.name,
      x: wx,
      z: wz,
      w: Math.max(1.8, def.footprintW * 1.9),
      d: Math.max(1.8, def.footprintD * 1.9),
      hp: baseHp,
      maxHp: baseHp,
      destroyed: false,
      open: kind === 'gate' ? false : undefined,
      isWooden: piece.m === 'Wood' || def.defaultStyle === 'Wood',
      attackRange: kind === 'tower' ? 11 : undefined,
      attackDamage: kind === 'tower' ? 22 : undefined,
      attackCooldown: 0,
      weight: kind === 'throne_hall' ? 4 : kind === 'tower' ? 2 : 1,
    });
  });

  if (!hasThrone) {
    structures.push({
      id: 'cstr_throne_fallback',
      kind: 'throne_hall',
      label: 'Castle Keep',
      x: 0,
      z: 0,
      w: 3.4,
      d: 3.4,
      hp: 760,
      maxHp: 760,
      destroyed: false,
      weight: 4,
    });
  }

  return { structures, traps };
}

