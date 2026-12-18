import type { SeasonType } from './config';

export type WorldSizeOption = 'small' | 'medium' | 'large' | 'huge';
export type TerrainStyleId =
  | 'green_valley'
  | 'desert_dunes'
  | 'frozen_north'
  | 'volcanic_ash'
  | 'island_archipelago'
  | 'enchanted_forest';
export type WorldDifficultyId = 'relaxed' | 'normal' | 'hard' | 'brutal';
export type WorldGameModeId = 'campaign' | 'sandbox' | 'survival' | 'shared_realm';
export type StartingCultureId = 'farmers' | 'warriors' | 'traders' | 'builders';
export type WorldPermissionId = 'private' | 'friends' | 'group' | 'invite';
export type EnemyPersonalityId = 'defensive' | 'aggressive' | 'cunning' | 'mixed';
export type MonsterDensityId = 'none' | 'low' | 'medium' | 'high';

export interface WorldCreatorConfig {
  name: string;
  description: string;
  seed: string;
  mapSize: WorldSizeOption;
  terrainStyle: TerrainStyleId;
  waterAmount: number; // 0..100
  mountainsAmount: number; // 0..100
  forestsAmount: number; // 0..100
  riversAmount: number; // 0..100
  seasonMode: SeasonType | 'cycling';
  dayLengthSeconds: number; // 120..600
  rivalEmpiresCount: number; // 1..6
  enemyPersonality: EnemyPersonalityId;
  monsterDensity: MonsterDensityId;
  difficulty: WorldDifficultyId;
  raidsEnabled: boolean;
  disastersEnabled?: boolean;
  resourceMultiplier: number; // 0.5..2.5
  startingResourceScale: number; // 0.5..2.0
  gameMode: WorldGameModeId;
  culture: StartingCultureId;
  permission: WorldPermissionId;
  isCreative: boolean;
}

export const DEFAULT_WORLD_CONFIG: WorldCreatorConfig = {
  name: 'Embervale Hearth',
  description: 'A sunlit river valley ready to rise into a kingdom.',
  seed: 'EMBER-2026',
  mapSize: 'medium',
  terrainStyle: 'green_valley',
  waterAmount: 35,
  mountainsAmount: 45,
  forestsAmount: 55,
  riversAmount: 40,
  seasonMode: 'spring',
  dayLengthSeconds: 360,
  rivalEmpiresCount: 2,
  enemyPersonality: 'mixed',
  monsterDensity: 'medium',
  difficulty: 'normal',
  raidsEnabled: true,
  disastersEnabled: true,
  resourceMultiplier: 1.0,
  startingResourceScale: 1.0,
  gameMode: 'campaign',
  culture: 'farmers',
  permission: 'private',
  isCreative: false,
};

export const WORLD_SIZE_MAP: Record<WorldSizeOption, { label: string; grid: number; desc: string }> = {
  small: { label: 'Small (24×24)', grid: 24, desc: 'Tight defensive settlement' },
  medium: { label: 'Medium (30×30)', grid: 30, desc: 'Classic valley footprint' },
  large: { label: 'Large (40×40)', grid: 40, desc: 'Sprawling kingdom grounds' },
  huge: { label: 'Huge (48×48)', grid: 48, desc: 'Massive multi-citadel map' },
};

export const TERRAIN_STYLE_PRESETS: Record<
  TerrainStyleId,
  {
    name: string;
    desc: string;
    grassBase: string;
    grassAccent: string;
    waterColor: string;
    mountainColor: string;
    foliageColor: string;
    skyTint: string;
  }
> = {
  green_valley: {
    name: 'Green Valley',
    desc: 'Rolling emerald meadows, clear rivers, and timber ridges.',
    grassBase: '#5f8b43',
    grassAccent: '#75a352',
    waterColor: '#2c7da0',
    mountainColor: '#6d747a',
    foliageColor: '#3f7334',
    skyTint: '#8fc5ea',
  },
  desert_dunes: {
    name: 'Desert Dunes',
    desc: 'Golden ochre sands, oasis springs, and sandstone canyons.',
    grassBase: '#c9a66b',
    grassAccent: '#dbb87b',
    waterColor: '#2e939a',
    mountainColor: '#9c7148',
    foliageColor: '#5c7c41',
    skyTint: '#e8c99b',
  },
  frozen_north: {
    name: 'Frozen North',
    desc: 'Frost-dusted tundra, sapphire ice lakes, and pine crags.',
    grassBase: '#b8cad6',
    grassAccent: '#d6e3ec',
    waterColor: '#366f9e',
    mountainColor: '#5d6b7a',
    foliageColor: '#2a4d45',
    skyTint: '#a6c4de',
  },
  volcanic_ash: {
    name: 'Volcanic Ash',
    desc: 'Obsidian plains, glowing ember fissures, and basalt spires.',
    grassBase: '#4f4441',
    grassAccent: '#69534b',
    waterColor: '#d95326',
    mountainColor: '#302b2e',
    foliageColor: '#694132',
    skyTint: '#8a5d4f',
  },
  island_archipelago: {
    name: 'Island Archipelago',
    desc: 'Turquoise lagoons surrounding lush coastal highlands.',
    grassBase: '#639b57',
    grassAccent: '#82b86d',
    waterColor: '#2096a8',
    mountainColor: '#76827c',
    foliageColor: '#398047',
    skyTint: '#7ecbe6',
  },
  enchanted_forest: {
    name: 'Enchanted Forest',
    desc: 'Deep moss clearings, luminous mist ponds, and ancient groves.',
    grassBase: '#3c6e58',
    grassAccent: '#528c70',
    waterColor: '#3e7ea6',
    mountainColor: '#535770',
    foliageColor: '#2c5c4a',
    skyTint: '#89a3cf',
  },
};

export const STARTING_CULTURES: Record<
  StartingCultureId,
  {
    name: string;
    bonusLabel: string;
    foodBonus: number;
    woodBonus: number;
    stoneBonus: number;
    goldBonus: number;
    gatherRateMult: number;
    unitAtkMult: number;
    buildTimeMult: number;
  }
> = {
  farmers: {
    name: 'Farmers',
    bonusLabel: '+15% Harvest Yield & +120 Starting Food',
    foodBonus: 120,
    woodBonus: 40,
    stoneBonus: 0,
    goldBonus: 0,
    gatherRateMult: 1.15,
    unitAtkMult: 1.0,
    buildTimeMult: 1.0,
  },
  warriors: {
    name: 'Warriors',
    bonusLabel: '+12% Unit Attack & +80 Starting Gold',
    foodBonus: 40,
    woodBonus: 0,
    stoneBonus: 40,
    goldBonus: 80,
    gatherRateMult: 1.0,
    unitAtkMult: 1.12,
    buildTimeMult: 1.0,
  },
  traders: {
    name: 'Traders',
    bonusLabel: '+180 Starting Gold & +15% Resource Yield',
    foodBonus: 0,
    woodBonus: 40,
    stoneBonus: 0,
    goldBonus: 180,
    gatherRateMult: 1.15,
    unitAtkMult: 1.0,
    buildTimeMult: 1.0,
  },
  builders: {
    name: 'Builders',
    bonusLabel: '18% Faster Construction & +120 Stone/Wood',
    foodBonus: 0,
    woodBonus: 120,
    stoneBonus: 120,
    goldBonus: 0,
    gatherRateMult: 1.0,
    unitAtkMult: 1.0,
    buildTimeMult: 0.82,
  },
};

export const DIFFICULTY_PRESETS: Record<
  WorldDifficultyId,
  { label: string; enemyPowerMult: number; raidFreqMult: number; desc: string }
> = {
  relaxed: { label: 'Relaxed', enemyPowerMult: 0.78, raidFreqMult: 1.35, desc: 'Gentle foes and calmer raids' },
  normal: { label: 'Normal', enemyPowerMult: 1.0, raidFreqMult: 1.0, desc: 'Balanced conquest pace' },
  hard: { label: 'Hard', enemyPowerMult: 1.25, raidFreqMult: 0.8, desc: 'Fiercer garrisons and frequent waves' },
  brutal: { label: 'Brutal', enemyPowerMult: 1.5, raidFreqMult: 0.65, desc: 'Relentless siege pressure' },
};

export interface RankTierConfig {
  id: string;
  name: 'Peasant' | 'Squire' | 'Knight' | 'Baron' | 'Count' | 'Duke' | 'Archduke' | 'King' | 'Emperor';
  minRp: number;
  primaryColor: string;
  accentColor: string;
  divisions: number;
}

export const RANK_TIERS: RankTierConfig[] = [
  { id: 'peasant', name: 'Peasant', minRp: 0, primaryColor: '#7a634b', accentColor: '#bba48a', divisions: 3 },
  { id: 'squire', name: 'Squire', minRp: 120, primaryColor: '#587052', accentColor: '#9dc48d', divisions: 3 },
  { id: 'knight', name: 'Knight', minRp: 280, primaryColor: '#486a8a', accentColor: '#8dc2f0', divisions: 3 },
  { id: 'baron', name: 'Baron', minRp: 500, primaryColor: '#6d4b8c', accentColor: '#c39cf0', divisions: 3 },
  { id: 'count', name: 'Count', minRp: 800, primaryColor: '#9e5332', accentColor: '#f2a179', divisions: 3 },
  { id: 'duke', name: 'Duke', minRp: 1200, primaryColor: '#a63333', accentColor: '#ff8a8a', divisions: 3 },
  { id: 'archduke', name: 'Archduke', minRp: 1700, primaryColor: '#277a78', accentColor: '#6ef2eb', divisions: 3 },
  { id: 'king', name: 'King', minRp: 2300, primaryColor: '#b58428', accentColor: '#ffe07d', divisions: 3 },
  { id: 'emperor', name: 'Emperor', minRp: 3100, primaryColor: '#b83227', accentColor: '#ffd452', divisions: 1 },
];

export function computeRankBadge(rp: number): {
  tier: RankTierConfig;
  division: 'I' | 'II' | 'III';
  nextTierRp: number | null;
} {
  let idx = 0;
  for (let i = 0; i < RANK_TIERS.length; i++) {
    if (rp >= RANK_TIERS[i].minRp) idx = i;
  }
  const tier = RANK_TIERS[idx];
  const next = RANK_TIERS[idx + 1] ?? null;
  let division: 'I' | 'II' | 'III' = 'III';
  if (tier.divisions === 1 || !next) {
    division = 'I';
  } else {
    const span = next.minRp - tier.minRp;
    const progress = (rp - tier.minRp) / Math.max(1, span);
    division = progress >= 0.66 ? 'I' : progress >= 0.33 ? 'II' : 'III';
  }
  return { tier, division, nextTierRp: next ? next.minRp : null };
}

export const DAILY_CALENDAR_REWARDS = [
  { day: 1, crowns: 80, gems: 2, label: 'Rations Coin' },
  { day: 2, crowns: 100, gems: 3, label: 'Timber Toll' },
  { day: 3, crowns: 120, gems: 4, label: 'Quarry Cache' },
  { day: 4, crowns: 150, gems: 5, label: 'Envoy Tribute' },
  { day: 5, crowns: 180, gems: 6, label: 'Forge Reserve' },
  { day: 6, crowns: 220, gems: 8, label: 'Royal Purse' },
  { day: 7, crowns: 350, gems: 15, label: 'Grand Vault' },
];

export type HubThemeId = 'royal' | 'forest' | 'frost';

export interface HubThemePreset {
  id: HubThemeId;
  name: string;
  swatch: string;
  panelBg: string;
  cardBg: string;
  borderHex: string;
  accentHex: string;
  accentTextHex: string;
  textPrimary: string;
  textMuted: string;
  ctaBg: string;
  ctaText: string;
  pillBg: string;
}

export const HUB_THEMES: Record<HubThemeId, HubThemePreset> = {
  royal: {
    id: 'royal',
    name: 'Royal Gold & Navy',
    swatch: '#1c2b48',
    panelBg: 'rgba(18, 25, 42, 0.90)',
    cardBg: 'rgba(26, 36, 58, 0.90)',
    borderHex: 'rgba(226, 176, 72, 0.48)',
    accentHex: '#e2a944',
    accentTextHex: '#ffd978',
    textPrimary: '#f7ebd4',
    textMuted: '#c5cfe0',
    ctaBg: 'linear-gradient(135deg, #f3c45f 0%, #e0992c 100%)',
    ctaText: '#1c130d',
    pillBg: 'rgba(37, 51, 82, 0.92)',
  },
  forest: {
    id: 'forest',
    name: 'Emerald & Cedar Wood',
    swatch: '#233b27',
    panelBg: 'rgba(24, 30, 21, 0.91)',
    cardBg: 'rgba(36, 44, 30, 0.91)',
    borderHex: 'rgba(212, 161, 69, 0.48)',
    accentHex: '#63c46a',
    accentTextHex: '#a5f0a2',
    textPrimary: '#f4ebd9',
    textMuted: '#cbb99b',
    ctaBg: 'linear-gradient(135deg, #e7b552 0%, #d4892a 100%)',
    ctaText: '#1c130d',
    pillBg: 'rgba(46, 58, 37, 0.92)',
  },
  frost: {
    id: 'frost',
    name: 'Frost Crystal & Slate',
    swatch: '#1f3645',
    panelBg: 'rgba(16, 28, 38, 0.90)',
    cardBg: 'rgba(24, 41, 54, 0.90)',
    borderHex: 'rgba(116, 208, 245, 0.46)',
    accentHex: '#69d2ff',
    accentTextHex: '#b8ecff',
    textPrimary: '#edf7fc',
    textMuted: '#b3cedc',
    ctaBg: 'linear-gradient(135deg, #74d9ff 0%, #3aa3e0 100%)',
    ctaText: '#0b1822',
    pillBg: 'rgba(32, 54, 71, 0.92)',
  },
};

export interface CharacterConfig {
  id: string;
  name: string;
  bodyType: 'balanced' | 'stalwart' | 'lithe';
  skinTone: string;
  faceStyle: 'noble' | 'fierce' | 'cheerful' | 'wise';
  hairStyle: 'short' | 'braided' | 'flowing' | 'cropped';
  hairColor: string;
  beardStyle: 'none' | 'trim' | 'royal' | 'braided';
  outfitType: 'crown' | 'armour' | 'robe' | 'cloak';
  primaryColor: string;
  accentColor: string;
  accessory: 'none' | 'shield' | 'scepter' | 'torch' | 'cape';
  voiceStyle: 'Commanding' | 'Arcane' | 'Warm' | 'Stoic';
  portraitDataUrl?: string;
  emblem: {
    shape: 'shield' | 'banner' | 'circle' | 'diamond';
    icon: 'flame' | 'crown' | 'sword' | 'sun' | 'wolf';
    bgColor: string;
    fgColor: string;
  };
}

export const DEFAULT_CHARACTER: CharacterConfig = {
  id: 'char_default_1',
  name: 'High Regent',
  bodyType: 'balanced',
  skinTone: '#d9a984',
  faceStyle: 'noble',
  hairStyle: 'short',
  hairColor: '#3a271c',
  beardStyle: 'trim',
  outfitType: 'armour',
  primaryColor: '#8c2d23',
  accentColor: '#e2a944',
  accessory: 'scepter',
  voiceStyle: 'Commanding',
  emblem: {
    shape: 'shield',
    icon: 'flame',
    bgColor: '#2b1d15',
    fgColor: '#f0c265',
  },
};

export const CHARACTER_PALETTES = {
  skinTones: ['#f3cfb4', '#d9a984', '#b87f58', '#8b5739', '#5e3924'],
  hairColors: ['#211a17', '#4a2e1d', '#9e5329', '#d4a346', '#cfd6de'],
  outfitColors: ['#8c2d23', '#27578a', '#2d6b47', '#5a3673', '#b87a24', '#2c3038'],
  accentColors: ['#e2a944', '#d6e0ea', '#45d4c1', '#ff7b47', '#b56cf2'],
};

export const STORE_COSMETIC_UNLOCKS: Record<string, string> = {
  char_obsidian_cloak: 'Requires Obsidian Royal Cloak (Store / Weekly)',
  char_emerald_crown: 'Requires Verdant Laurel Circlet (Store)',
  banner_dragon_crest: "Requires Dragon's Eve Event / Store",
};

export const GROUP_PERKS = [
  { level: 1, title: 'Heraldry Banner', desc: 'Shared group emblem displayed across member profiles & group halls.' },
  { level: 2, title: 'Banneret Rally', desc: '+10% Bonus Event Progress contribution when fighting during Live Events.' },
  { level: 3, title: 'Hall of Allies', desc: 'Group members can visit and co-walk in each other’s Shared Realms.' },
];
