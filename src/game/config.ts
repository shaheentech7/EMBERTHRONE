export type ResourceType = 'food' | 'wood' | 'stone' | 'gold';

export type ResourceMap = Record<ResourceType, number>;

import {
  getAllBuildingDefs,
  getAllHeroDefs,
  getAllUnitDefs,
  EMPIRE_TITLES_10,
  TOWN_HALL_UPGRADE_COSTS_10,
} from './kingdomCatalog';
import './expandedCatalog';

export type CoreBuildingType =
  | 'town_hall'
  | 'house'
  | 'farm'
  | 'lumber_camp'
  | 'quarry'
  | 'gold_mine'
  | 'storehouse'
  | 'wall'
  | 'watch_tower'
  | 'army_camp'
  | 'barracks'
  | 'archery_range'
  | 'siege_workshop'
  | 'spy_tent'
  | 'hero_hall'
  | 'blacksmith'
  | 'market'
  | 'stable'
  | 'library'
  | 'well'
  | 'fire_tower';

export type BuildingType = CoreBuildingType | (string & {});

export type CoreUnitType =
  | 'swordsman'
  | 'shieldman'
  | 'archer'
  | 'catapult'
  | 'scout'
  | 'saboteur'
  | 'cavalry';

export type UnitType = CoreUnitType | (string & {});

export type CoreHeroId = 'warden' | 'emberseer';
export type HeroId = CoreHeroId | (string & {});

export type EnemyType =
  | 'goblin'
  | 'wolf'
  | 'troll'
  | 'iron_guard'
  | 'frost_wolf'
  | 'sand_wyrm'
  | 'sunreach_guard'
  | 'sunreach_archer'
  | 'sunreach_cavalry';

export type SeasonType = 'spring' | 'summer' | 'autumn' | 'winter';

export type WorldNodeId =
  | 'empire'
  | 'ruins_west'
  | 'ruins_north'
  | 'lair_goblin'
  | 'lair_troll'
  | 'lair_frost_wolves'
  | 'ironhold'
  | 'lair_sand_wyrm'
  | 'sunreach'
  | 'next_empire';

export type VassalId = 'ironhold' | 'sunreach';

export type StrategyType =
  | 'direct'
  | 'siege'
  | 'sabotage'
  | 'night_raid'
  | 'starve'
  | 'bribe'
  | 'canyon_ambush'
  | 'alliance_strike';

export type GraphicsQuality = 'auto' | 'low' | 'medium' | 'high';
export type ResolvedQuality = 'low' | 'medium' | 'high';

export interface BuildingConfig {
  type: BuildingType;
  name: string;
  category: 'economy' | 'civic' | 'defense' | 'military';
  description: string;
  size: number; // footprint in tiles (1 = 1x1, 2 = 2x2, 3 = 3x3)
  cost: Partial<ResourceMap>;
  buildTime: number; // seconds
  minTownHallLevel: number;
  maxLevel: number;
  maxHp: number[];
  produces?: ResourceType;
  ratePerSec?: number[];
  bufferCap?: number[];
  popCapBonus?: number[];
  storageBonus?: number[];
  armyCapBonus?: number[];
  towerStats?: {
    range: number[];
    damage: number[];
    cooldown: number[];
  };
  trains?: UnitType[];
  upgradeCostMultiplier: number;
  lv3RequiresCore?: boolean;
  isWooden?: boolean;
}

export interface UnitConfig {
  type: UnitType;
  name: string;
  role: string;
  trainedAt: BuildingType;
  cost: Partial<ResourceMap>;
  trainTime: number; // seconds
  popUse: number;
  hp: number;
  attack: number;
  speed: number;
  range: number;
  cooldown: number;
  splashRadius?: number;
  accentColor: string;
}

export interface HeroConfig {
  id: HeroId;
  name: string;
  title: string;
  role: string;
  abilityName: string;
  abilitySummary: string;
  unlockCost: { gold: number; cores: number };
  baseHp: number;
  hpPerLevel: number;
  baseAttack: number;
  attackPerLevel: number;
  speed: number;
  range: number;
  cooldown: number;
  abilityCooldown: number;
  abilityDuration: number;
  abilityRadius: number;
  restSeconds: number;
  accentColor: string;
}

export interface EnemyConfig {
  type: EnemyType;
  name: string;
  hp: number;
  attack: number;
  speed: number;
  range: number;
  cooldown: number;
  loot: Partial<ResourceMap>;
  stealAmount: number;
}

export interface WorldNodeConfig {
  id: WorldNodeId;
  name: string;
  kind: 'empire' | 'ruins' | 'lair' | 'enemy_empire' | 'teaser';
  col: number;
  row: number;
  description: string;
  difficulty?: string;
}

export interface StrategyConfig {
  id: StrategyType;
  name: string;
  tagline: string;
  effectSummary: string;
  cost?: Partial<ResourceMap>;
  requiresSaboteur?: boolean;
  sunreachOnly?: boolean;
}

export const GRID_SIZE = 30;
export const TH4_GRID_SIZE = 40;
export const TILE_SIZE = 2.0; // world units per grid tile
export const WORLD_HALF_EXTENT = (GRID_SIZE * TILE_SIZE) / 2;
export const TH4_HALF_EXTENT = (TH4_GRID_SIZE * TILE_SIZE) / 2;

export const WORLD_MAP_COLS = 54;
export const WORLD_MAP_ROWS = 26;
export const WORLD_MAP_TILE = 2.1;

export const DAY_NIGHT_DURATION_SECONDS = 360; // 6 real minutes per full day
export const INITIAL_TIME_OF_DAY = 0.28; // bright crisp morning sunrise

export const STARTING_RESOURCES: ResourceMap = {
  food: 300,
  wood: 300,
  stone: 300,
  gold: 300,
};

export const BASE_STORAGE_CAP = 500;
export const TOWN_HALL_STORAGE_BONUS: number[] = [0, 300, 800, 1500, 2400, 3600, 5200, 7200, 9600, 12500];
export const TOWN_HALL_BUILDERS: number[] = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
export const TOWN_HALL_POP_BASE: number[] = [5, 8, 12, 18, 26, 36, 48, 62, 78, 96];

export const EMPIRE_TITLES: Record<number, string> = EMPIRE_TITLES_10;

export const RAID_INTERVAL_MIN = 240; // 4 minutes
export const RAID_INTERVAL_MAX = 360; // 6 minutes
export const RAID_WARNING_SECONDS = 12;

export const BATTLE_DURATION_SECONDS = 180; // 3 minutes
export const IRONHOLD_STARVE_SECONDS = 75; // blockade duration on world map
export const IRONHOLD_TRIBUTE_INTERVAL = 120; // vassal tribute every 2 mins
export const SUNREACH_TRIBUTE_INTERVAL = 120;
export const SUNREACH_CISTERN_DELAY = 60; // 60s after Cistern destroyed, defenders weaken
export const SUNREACH_COUNTER_RAID_DELAY = 75; // slow attack triggers Sunreach cavalry raid on home base

export const UNIT_COUNTER_HINT =
  'Cavalry beats archers, spears beat cavalry, shields beat arrows, fire beats wooden buildings.';

export const SEASON_PALETTES: Record<
  SeasonType,
  {
    label: string;
    meadow: number;
    lush: number;
    dry: number;
    leaves: [number, number, number];
    oakLeaves: [number, number, number];
    waterShallow: number;
    waterDeep: number;
  }
> = {
  spring: {
    label: 'Spring',
    meadow: 0x67a347,
    lush: 0x528f3b,
    dry: 0x8ea352,
    leaves: [0x3d7a39, 0x549444, 0x33662f],
    oakLeaves: [0x6bb04d, 0x82be58, 0xe8a4b8],
    waterShallow: 0x47b5b0,
    waterDeep: 0x1f5f7a,
  },
  summer: {
    label: 'Summer',
    meadow: 0x5b8f39,
    lush: 0x45782d,
    dry: 0x9c984c,
    leaves: [0x2e612b, 0x3e7535, 0x265224],
    oakLeaves: [0x4c8c38, 0x5ca142, 0x3f782d],
    waterShallow: 0x3aa8b8,
    waterDeep: 0x195170,
  },
  autumn: {
    label: 'Autumn',
    meadow: 0x998e3e,
    lush: 0x7e7a34,
    dry: 0xb39449,
    leaves: [0xc46b28, 0xa84824, 0xd69631],
    oakLeaves: [0xd97d2b, 0xb83f26, 0xe2ab3b],
    waterShallow: 0x4c9ba0,
    waterDeep: 0x244e66,
  },
  winter: {
    label: 'Winter',
    meadow: 0xd9e4eb,
    lush: 0xc2d3de,
    dry: 0xb3bec4,
    leaves: [0x4a6964, 0x8ea8ab, 0xdde8ed],
    oakLeaves: [0x9fb2ba, 0xd6e2e8, 0x768991],
    waterShallow: 0x6fbcd1,
    waterDeep: 0x295978,
  },
};

export const WORLD_NODES: Record<WorldNodeId, WorldNodeConfig> = {
  empire: {
    id: 'empire',
    name: 'Emberthrone Valley',
    kind: 'empire',
    col: 4,
    row: 20,
    description: 'Your thriving home stronghold and training grounds.',
  },
  ruins_west: {
    id: 'ruins_west',
    name: 'Whispering Ruins',
    kind: 'ruins',
    col: 11,
    row: 16,
    description: 'Ancient overgrown watchpost holding unclaimed supplies.',
  },
  ruins_north: {
    id: 'ruins_north',
    name: 'Sunken Archive',
    kind: 'ruins',
    col: 18,
    row: 7,
    description: 'Crumbling stone vaults along the highland bypass road.',
  },
  lair_goblin: {
    id: 'lair_goblin',
    name: 'Goblin Pack Hollow',
    kind: 'lair',
    col: 18,
    row: 16,
    difficulty: 'Easy',
    description: 'Blocks the direct road to Ironhold. Can be cleared or bypassed.',
  },
  lair_frost_wolves: {
    id: 'lair_frost_wolves',
    name: 'Frost Wolf Pass',
    kind: 'lair',
    col: 24,
    row: 4,
    difficulty: 'Medium · Fast Pack',
    description: 'Swarming pale wolves prowling the icy northern mountain road.',
  },
  lair_troll: {
    id: 'lair_troll',
    name: 'Stone Troll Crag',
    kind: 'lair',
    col: 26,
    row: 12,
    difficulty: 'Hard · Rare Drop',
    description: 'Home to a towering Stone Troll guarding rich Gold & Monster Cores.',
  },
  ironhold: {
    id: 'ironhold',
    name: 'Ironhold',
    kind: 'enemy_empire',
    col: 32,
    row: 8,
    difficulty: 'First Empire',
    description: 'Proud walled city with 3 gates, twin watch towers, and a central Throne Hall.',
  },
  lair_sand_wyrm: {
    id: 'lair_sand_wyrm',
    name: 'Dune Burrow',
    kind: 'lair',
    col: 39,
    row: 17,
    difficulty: 'Hard · Burrower',
    description: 'Haunted desert basin where a massive Sand Wyrm strikes from underground.',
  },
  sunreach: {
    id: 'sunreach',
    name: 'Sunreach',
    kind: 'enemy_empire',
    col: 46,
    row: 15,
    difficulty: 'Second Empire',
    description: 'Cunning desert empire with canyon ambush traps, fast cavalry, and a domed Royal Palace.',
  },
  next_empire: {
    id: 'next_empire',
    name: 'Valdris Peak',
    kind: 'teaser',
    col: 50,
    row: 5,
    difficulty: 'Coming Next',
    description: 'A towering sky-citadel beyond the eastern cliffs. Unlocks in the next chapter.',
  },
};

export const IRONHOLD_WEAK_POINTS = [
  {
    id: 'north_gate',
    title: 'North Gate Undermanned',
    detail: 'North gate has few guards stationed near its archway.',
  },
  {
    id: 'granary',
    title: 'Exposed Granary',
    detail: 'The Granary stands outside the western walls — easy to burn and starve defenders.',
  },
  {
    id: 'powder_store',
    title: 'Volatile Powder Store',
    detail: 'Powder Store inside the eastern courtyard explodes violently when burned.',
  },
];

export const SUNREACH_WEAK_POINTS = [
  {
    id: 'water_cistern',
    title: 'Exposed Water Cistern',
    detail: 'Water Cistern is poorly guarded; breaking it weakens defenders after 60s.',
  },
  {
    id: 'canyon_traps',
    title: 'Revealed Canyon Traps',
    detail: 'Ambush traps are visible from the high canyon road — scout to disarm/avoid them.',
  },
  {
    id: 'east_armoury',
    title: 'East Wall Armoury',
    detail: 'The Armoury sits right next to the east wall; burning it stops Sunreach reinforcements.',
  },
];

export const WAR_STRATEGIES: StrategyConfig[] = [
  {
    id: 'direct',
    name: 'Direct Assault',
    tagline: 'Balanced frontal push',
    effectSummary: 'Full troop stats with no extra preparation cost.',
  },
  {
    id: 'siege',
    name: 'Siege Engines',
    tagline: 'Crush stone & gates',
    effectSummary: 'Catapults deal 2.4× damage to walls & towers; army moves 15% slower.',
    cost: { wood: 80, stone: 60 },
  },
  {
    id: 'sabotage',
    name: 'Sabotage',
    tagline: 'Strike hidden weak points',
    effectSummary: 'Saboteurs infiltrate before battle to destroy key enemy support structures.',
    cost: { gold: 50 },
    requiresSaboteur: true,
  },
  {
    id: 'night_raid',
    name: 'Night Raid',
    tagline: 'Strike under cover of dark',
    effectSummary: 'Battle happens at night: enemy tower range -45%, your troops deal -18% damage.',
  },
  {
    id: 'starve',
    name: 'Starve Supply Roads',
    tagline: 'Wear down defenders over time',
    effectSummary: 'Cut supply roads for 75s on the World Map to slash enemy defense & HP by 40%.',
  },
  {
    id: 'bribe',
    name: 'Bribe Gate Captain',
    tagline: 'Buy a way inside',
    effectSummary: 'Spend 200 Gold to unlock the main gate wide open from the start.',
    cost: { gold: 200 },
  },
  {
    id: 'canyon_ambush',
    name: 'Canyon Ambush',
    tagline: 'Bait & crush enemy cavalry',
    effectSummary: 'Lure Sunreach cavalry into the canyon road first — cuts their cavalry & exposes traps.',
    cost: { wood: 70, gold: 80 },
    sunreachOnly: true,
  },
  {
    id: 'alliance_strike',
    name: 'Alliance Strike',
    tagline: 'Call Ironhold vassal forces',
    effectSummary: 'If Ironhold is a loyal vassal, summon 4 Ironhold Guards to reinforce you once in battle.',
    cost: { gold: 100 },
    sunreachOnly: true,
  },
];

export interface BlacksmithUpgradeConfig {
  id: 'blades' | 'armor' | 'fletching' | 'saddle';
  name: string;
  description: string;
  maxLevel: number;
  goldCost: number[];
  coreCost: number[];
}

export const BLACKSMITH_UPGRADES: BlacksmithUpgradeConfig[] = [
  {
    id: 'blades',
    name: 'Tempered Blades & Spears',
    description: '+15% melee & spear damage per level.',
    maxLevel: 3,
    goldCost: [140, 240, 380],
    coreCost: [0, 1, 2],
  },
  {
    id: 'armor',
    name: 'Forged Plate & Shields',
    description: '+15% troop & shield durability per level.',
    maxLevel: 3,
    goldCost: [140, 240, 380],
    coreCost: [0, 1, 2],
  },
  {
    id: 'fletching',
    name: 'Siege & Arrowcraft',
    description: '+15% Archer & Catapult damage per level.',
    maxLevel: 3,
    goldCost: [150, 250, 400],
    coreCost: [0, 1, 2],
  },
  {
    id: 'saddle',
    name: 'Warhorse Barding',
    description: '+15% Cavalry HP & charge impact per level.',
    maxLevel: 3,
    goldCost: [160, 260, 420],
    coreCost: [0, 1, 2],
  },
];

export const HEROES: Record<HeroId, HeroConfig> = {
  warden: {
    id: 'warden',
    name: 'The Warden',
    title: 'Armored Bastion Commander',
    role: 'Heavy armored vanguard & shield aura leader',
    abilityName: 'Shield Wall',
    abilitySummary: 'Nearby troops take 45%–60% less damage for 8s.',
    unlockCost: { gold: 200, cores: 1 },
    baseHp: 560,
    hpPerLevel: 110,
    baseAttack: 34,
    attackPerLevel: 8,
    speed: 3.6,
    range: 1.7,
    cooldown: 0.95,
    abilityCooldown: 20,
    abilityDuration: 8,
    abilityRadius: 7.5,
    restSeconds: 120,
    accentColor: '#3f76b5',
  },
  emberseer: {
    id: 'emberseer',
    name: 'The Emberseer',
    title: 'Pyromancer of the Ash Crown',
    role: 'Robed fire mage who ignites wooden defenses',
    abilityName: 'Fireburst',
    abilitySummary: 'Blasts area & leaves burning ground for 6s (+50% vs wood).',
    unlockCost: { gold: 240, cores: 1 },
    baseHp: 340,
    hpPerLevel: 70,
    baseAttack: 40,
    attackPerLevel: 10,
    speed: 4.1,
    range: 9.5,
    cooldown: 1.1,
    abilityCooldown: 18,
    abilityDuration: 6,
    abilityRadius: 6.0,
    restSeconds: 120,
    accentColor: '#e05b2b',
  },
};

export interface VassalConfig {
  id: VassalId;
  name: string;
  ruler: string;
  bonusLabel: string;
  tributeInterval: number;
  tributeGold: number;
  tributeFood: number;
  tributeStone: number;
  giftGoldCost: number;
  giftLoyaltyGain: number;
}

export const VASSALS_CONFIG: Record<VassalId, VassalConfig> = {
  ironhold: {
    id: 'ironhold',
    name: 'Ironhold',
    ruler: 'Lord Cassian',
    bonusLabel: '+15% Wall Health on your base',
    tributeInterval: IRONHOLD_TRIBUTE_INTERVAL,
    tributeGold: 130,
    tributeFood: 65,
    tributeStone: 70,
    giftGoldCost: 110,
    giftLoyaltyGain: 22,
  },
  sunreach: {
    id: 'sunreach',
    name: 'Sunreach',
    ruler: 'Sultana Zahra',
    bonusLabel: '-20% Cavalry training cost',
    tributeInterval: SUNREACH_TRIBUTE_INTERVAL,
    tributeGold: 190,
    tributeFood: 90,
    tributeStone: 60,
    giftGoldCost: 130,
    giftLoyaltyGain: 22,
  },
};

export const BUILDINGS: Record<string, BuildingConfig> = {
  town_hall: {
    type: 'town_hall',
    name: 'Town Hall',
    category: 'civic',
    description: 'Heart of your empire. Lv 4 becomes a Castle (40×40 tiles); evolves up to Lv 10 Eternal Throne.',
    size: 3,
    cost: {},
    buildTime: 20,
    minTownHallLevel: 1,
    maxLevel: 10,
    maxHp: [1200, 1900, 2800, 4000, 5200, 6600, 8200, 10000, 12000, 14500],
    upgradeCostMultiplier: 1,
  },
  house: {
    type: 'house',
    name: 'House',
    category: 'civic',
    description: '+5 population cap per level for training troops.',
    size: 2,
    cost: { wood: 40, stone: 20 },
    buildTime: 8,
    minTownHallLevel: 1,
    maxLevel: 3,
    maxHp: [220, 340, 480],
    popCapBonus: [5, 10, 15],
    upgradeCostMultiplier: 1.65,
  },
  farm: {
    type: 'farm',
    name: 'Farm',
    category: 'economy',
    description: 'Grows wheat & provisions (+1.0 Food/sec at Lv 1).',
    size: 2,
    cost: { wood: 45, gold: 10 },
    buildTime: 10,
    minTownHallLevel: 1,
    maxLevel: 3,
    maxHp: [200, 300, 420],
    produces: 'food',
    ratePerSec: [1.0, 1.5, 2.2],
    bufferCap: [45, 75, 120],
    upgradeCostMultiplier: 1.6,
    isWooden: true,
  },
  lumber_camp: {
    type: 'lumber_camp',
    name: 'Lumber Camp',
    category: 'economy',
    description: 'Chops valley timber (+1.0 Wood/sec at Lv 1).',
    size: 2,
    cost: { food: 25, wood: 35 },
    buildTime: 10,
    minTownHallLevel: 1,
    maxLevel: 3,
    maxHp: [220, 330, 460],
    produces: 'wood',
    ratePerSec: [1.0, 1.5, 2.2],
    bufferCap: [45, 75, 120],
    upgradeCostMultiplier: 1.6,
    isWooden: true,
  },
  quarry: {
    type: 'quarry',
    name: 'Quarry',
    category: 'economy',
    description: 'Excavates dressed stone (+0.8 Stone/sec at Lv 1).',
    size: 2,
    cost: { food: 30, wood: 55 },
    buildTime: 12,
    minTownHallLevel: 1,
    maxLevel: 3,
    maxHp: [260, 390, 540],
    produces: 'stone',
    ratePerSec: [0.8, 1.25, 1.85],
    bufferCap: [40, 65, 100],
    upgradeCostMultiplier: 1.65,
  },
  gold_mine: {
    type: 'gold_mine',
    name: 'Gold Mine',
    category: 'economy',
    description: 'Smelts royal bullion (+0.5 Gold/sec at Lv 1).',
    size: 2,
    cost: { wood: 70, stone: 50 },
    buildTime: 15,
    minTownHallLevel: 1,
    maxLevel: 3,
    maxHp: [260, 400, 560],
    produces: 'gold',
    ratePerSec: [0.5, 0.85, 1.3],
    bufferCap: [30, 55, 85],
    upgradeCostMultiplier: 1.75,
  },
  storehouse: {
    type: 'storehouse',
    name: 'Storehouse',
    category: 'economy',
    description: 'Adds +500 storage capacity for all resources.',
    size: 2,
    cost: { wood: 65, stone: 50 },
    buildTime: 12,
    minTownHallLevel: 1,
    maxLevel: 3,
    maxHp: [320, 480, 680],
    storageBonus: [500, 850, 1300],
    upgradeCostMultiplier: 1.7,
  },
  market: {
    type: 'market',
    name: 'Market',
    category: 'economy',
    description: 'Trade any resource at a 2:1 rate. Unlocks at Castle (Lv 4).',
    size: 2,
    cost: { wood: 140, stone: 100, gold: 120 },
    buildTime: 16,
    minTownHallLevel: 4,
    maxLevel: 3,
    maxHp: [340, 500, 700],
    upgradeCostMultiplier: 1.7,
    isWooden: true,
  },
  wall: {
    type: 'wall',
    name: 'Stone Wall',
    category: 'defense',
    description: 'Stone fortification that auto-connects into corners and gates.',
    size: 1,
    cost: { stone: 15 },
    buildTime: 5,
    minTownHallLevel: 1,
    maxLevel: 3,
    maxHp: [350, 550, 820],
    upgradeCostMultiplier: 1.6,
  },
  watch_tower: {
    type: 'watch_tower',
    name: 'Watch Tower',
    category: 'defense',
    description: 'Fires ranged arrows at raiders. Lv 3 uses 1 Monster Core.',
    size: 1,
    cost: { wood: 50, stone: 75, gold: 25 },
    buildTime: 14,
    minTownHallLevel: 1,
    maxLevel: 3,
    maxHp: [360, 540, 780],
    towerStats: {
      range: [15, 18, 22],
      damage: [18, 26, 36],
      cooldown: [1.1, 0.95, 0.8],
    },
    upgradeCostMultiplier: 1.7,
    lv3RequiresCore: true,
  },
  army_camp: {
    type: 'army_camp',
    name: 'Army Camp',
    category: 'military',
    description: 'Sets active army capacity (+10 troops at Lv 1) with a rallying campfire.',
    size: 3,
    cost: { food: 60, wood: 70, stone: 30 },
    buildTime: 12,
    minTownHallLevel: 1,
    maxLevel: 3,
    maxHp: [300, 440, 600],
    armyCapBonus: [10, 16, 24],
    upgradeCostMultiplier: 1.7,
  },
  barracks: {
    type: 'barracks',
    name: 'Barracks',
    category: 'military',
    description: 'Trains balanced Swordsmen and spear-wielding Shieldmen. Lv 3 uses 1 Monster Core.',
    size: 2,
    cost: { wood: 80, stone: 60, gold: 40 },
    buildTime: 15,
    minTownHallLevel: 1,
    maxLevel: 3,
    maxHp: [340, 500, 700],
    trains: ['swordsman', 'shieldman'],
    upgradeCostMultiplier: 1.7,
    lv3RequiresCore: true,
    isWooden: true,
  },
  archery_range: {
    type: 'archery_range',
    name: 'Archery Range',
    category: 'military',
    description: 'Trains long-range Archers to volley raiders from afar.',
    size: 2,
    cost: { wood: 90, stone: 50, gold: 50 },
    buildTime: 16,
    minTownHallLevel: 1,
    maxLevel: 3,
    maxHp: [300, 450, 620],
    trains: ['archer'],
    upgradeCostMultiplier: 1.7,
    isWooden: true,
  },
  siege_workshop: {
    type: 'siege_workshop',
    name: 'Siege Workshop',
    category: 'military',
    description: 'Constructs heavy Catapults. Requires Town Hall Lv 2 (Village).',
    size: 2,
    cost: { wood: 140, stone: 120, gold: 100 },
    buildTime: 24,
    minTownHallLevel: 2,
    maxLevel: 3,
    maxHp: [380, 560, 780],
    trains: ['catapult'],
    upgradeCostMultiplier: 1.8,
    lv3RequiresCore: true,
    isWooden: true,
  },
  spy_tent: {
    type: 'spy_tent',
    name: 'Spy Tent',
    category: 'military',
    description: 'Trains swift Scouts and Saboteurs. Requires Town Hall Lv 2 (Village).',
    size: 2,
    cost: { food: 60, wood: 90, gold: 90 },
    buildTime: 18,
    minTownHallLevel: 2,
    maxLevel: 3,
    maxHp: [280, 420, 580],
    trains: ['scout', 'saboteur'],
    upgradeCostMultiplier: 1.75,
    isWooden: true,
  },
  hero_hall: {
    type: 'hero_hall',
    name: 'Hero Hall',
    category: 'military',
    description: 'Summon, upgrade (Lv 1–5) & rest heroic champions. Unlocks at Castle (Lv 4).',
    size: 2,
    cost: { wood: 160, stone: 180, gold: 180 },
    buildTime: 20,
    minTownHallLevel: 4,
    maxLevel: 3,
    maxHp: [520, 760, 1050],
    upgradeCostMultiplier: 1.8,
  },
  blacksmith: {
    type: 'blacksmith',
    name: 'Blacksmith',
    category: 'military',
    description: 'Forges permanent troop upgrades (+15% atk/armor per tier). Unlocks at Castle (Lv 4).',
    size: 2,
    cost: { wood: 130, stone: 150, gold: 140 },
    buildTime: 18,
    minTownHallLevel: 4,
    maxLevel: 3,
    maxHp: [440, 640, 900],
    upgradeCostMultiplier: 1.75,
  },
  stable: {
    type: 'stable',
    name: 'Stable',
    category: 'military',
    description: 'Trains swift Cavalry with devastating charge attacks. Unlocks at Castle (Lv 4).',
    size: 2,
    cost: { wood: 150, stone: 110, gold: 140 },
    buildTime: 18,
    minTownHallLevel: 4,
    maxLevel: 3,
    maxHp: [400, 600, 840],
    trains: ['cavalry'],
    upgradeCostMultiplier: 1.75,
    isWooden: true,
  },
  library: {
    type: 'library',
    name: 'Royal Library',
    category: 'civic',
    description: 'Researches Economy, Military, Defense & Magic breakthroughs. Higher levels unlock higher tiers.',
    size: 2,
    cost: { wood: 110, stone: 130, gold: 90 },
    buildTime: 16,
    minTownHallLevel: 2,
    maxLevel: 3,
    maxHp: [380, 560, 800],
    upgradeCostMultiplier: 1.7,
  },
  well: {
    type: 'well',
    name: 'Village Well',
    category: 'civic',
    description: 'Supplies clean water to relieve Droughts and helps extinguish Wildfire sparks.',
    size: 1,
    cost: { wood: 35, stone: 55 },
    buildTime: 8,
    minTownHallLevel: 1,
    maxLevel: 3,
    maxHp: [260, 390, 540],
    upgradeCostMultiplier: 1.6,
  },
  fire_tower: {
    type: 'fire_tower',
    name: 'Fire Watch Tower',
    category: 'defense',
    description: 'Doubles fire suppression speed during Wildfires and blasts raiders with pressurized water bolts.',
    size: 1,
    cost: { wood: 65, stone: 95, gold: 50 },
    buildTime: 14,
    minTownHallLevel: 2,
    maxLevel: 3,
    maxHp: [420, 620, 880],
    towerStats: {
      range: [14, 17, 20],
      damage: [14, 20, 28],
      cooldown: [1.1, 0.95, 0.8],
    },
    upgradeCostMultiplier: 1.7,
  },
};

export const TOWN_HALL_UPGRADE_COSTS: Record<number, { cost: Partial<ResourceMap>; time: number }> =
  TOWN_HALL_UPGRADE_COSTS_10;

export const UNITS: Record<string, UnitConfig> = {
  swordsman: {
    type: 'swordsman',
    name: 'Swordsman',
    role: 'Balanced melee vanguard',
    trainedAt: 'barracks',
    cost: { food: 35, gold: 15 },
    trainTime: 4,
    popUse: 1,
    hp: 115,
    attack: 16,
    speed: 4.0,
    range: 1.5,
    cooldown: 0.95,
    accentColor: '#c94a38',
  },
  shieldman: {
    type: 'shieldman',
    name: 'Shieldman',
    role: 'Armored spear & shield wall (beats cavalry & arrows)',
    trainedAt: 'barracks',
    cost: { food: 45, stone: 15, gold: 25 },
    trainTime: 6,
    popUse: 2,
    hp: 230,
    attack: 13,
    speed: 2.8,
    range: 1.5,
    cooldown: 1.15,
    accentColor: '#3f6ea6',
  },
  archer: {
    type: 'archer',
    name: 'Archer',
    role: 'Ranged volley marksman',
    trainedAt: 'archery_range',
    cost: { food: 30, wood: 25, gold: 20 },
    trainTime: 5,
    popUse: 1,
    hp: 70,
    attack: 15,
    speed: 3.7,
    range: 10.0,
    cooldown: 1.1,
    accentColor: '#4e8a4a',
  },
  cavalry: {
    type: 'cavalry',
    name: 'Cavalry',
    role: 'Fast charger (beats archers, weak vs spears)',
    trainedAt: 'stable',
    cost: { food: 65, gold: 55 },
    trainTime: 6,
    popUse: 2,
    hp: 210,
    attack: 26,
    speed: 6.8,
    range: 1.6,
    cooldown: 0.9,
    accentColor: '#c8872b',
  },
  catapult: {
    type: 'catapult',
    name: 'Catapult',
    role: 'Slow siege boulder launcher',
    trainedAt: 'siege_workshop',
    cost: { wood: 95, stone: 60, gold: 70 },
    trainTime: 8,
    popUse: 3,
    hp: 195,
    attack: 52,
    speed: 2.0,
    range: 14.0,
    cooldown: 2.9,
    splashRadius: 3.2,
    accentColor: '#b36b2c',
  },
  scout: {
    type: 'scout',
    name: 'Scout',
    role: 'Swift outrider & map explorer',
    trainedAt: 'spy_tent',
    cost: { food: 25, gold: 20 },
    trainTime: 3,
    popUse: 1,
    hp: 80,
    attack: 11,
    speed: 6.4,
    range: 1.4,
    cooldown: 0.8,
    accentColor: '#2d9387',
  },
  saboteur: {
    type: 'saboteur',
    name: 'Saboteur',
    role: 'Cloaked arsonist (fire beats wooden structures)',
    trainedAt: 'spy_tent',
    cost: { food: 40, gold: 55 },
    trainTime: 7,
    popUse: 2,
    hp: 90,
    attack: 34,
    speed: 4.9,
    range: 1.5,
    cooldown: 0.85,
    accentColor: '#7d4996',
  },
};

export function syncCatalogIntoConfig(): void {
  for (const row of getAllBuildingDefs()) {
    const existing = BUILDINGS[row.id];
    if (!existing) {
      BUILDINGS[row.id] = {
        type: row.id,
        name: row.name,
        category: row.legacyCategory,
        description: row.description,
        size: row.size,
        cost: row.cost,
        buildTime: row.buildTime,
        minTownHallLevel: row.unlockRequirement.minEmpireLevel,
        maxLevel: row.maxLevel,
        maxHp: row.maxHp,
        produces: row.stats.produces,
        ratePerSec: row.stats.ratePerSec,
        bufferCap: row.stats.bufferCap,
        popCapBonus: row.stats.popCapBonus,
        storageBonus: row.stats.storageBonus,
        armyCapBonus: row.stats.armyCapBonus,
        towerStats: row.stats.towerDamage
          ? {
              range: row.stats.towerRange ?? [15, 18, 21],
              damage: row.stats.towerDamage,
              cooldown: row.stats.towerCooldown ?? [1.1, 0.95, 0.8],
            }
          : undefined,
        trains: row.stats.trains,
        upgradeCostMultiplier: row.upgradeCostMultiplier ?? 1.55,
        lv3RequiresCore: row.lv3RequiresCore,
        isWooden: row.isWooden,
      };
    } else {
      existing.name = row.name;
      existing.description = row.description;
      if (row.id !== 'town_hall') {
        existing.cost = row.cost;
        existing.buildTime = row.buildTime;
        existing.minTownHallLevel = row.unlockRequirement.minEmpireLevel;
      }
    }
  }

  for (const row of getAllUnitDefs()) {
    const existing = UNITS[row.id];
    if (!existing) {
      UNITS[row.id] = {
        type: row.id,
        name: row.name,
        role: row.description,
        trainedAt: row.unlockRequirement.trainedAt,
        cost: row.cost,
        trainTime: row.trainTime,
        popUse: row.popUse,
        hp: row.stats.hp,
        attack: row.stats.damage,
        speed: row.stats.speed,
        range: row.stats.range,
        cooldown: row.stats.cooldown,
        splashRadius: row.stats.splashRadius,
        accentColor: row.accentColor,
      };
    } else {
      existing.name = row.name;
      existing.role = row.description;
      existing.cost = row.cost;
      existing.trainTime = row.trainTime;
      existing.hp = row.stats.hp;
      existing.attack = row.stats.damage;
      existing.speed = row.stats.speed;
    }
  }

  for (const h of getAllHeroDefs()) {
    const existing = HEROES[h.id];
    const primary = h.abilities[0];
    if (!existing) {
      HEROES[h.id] = {
        id: h.id,
        name: h.name,
        title: h.title,
        role: h.role,
        abilityName: primary.name,
        abilitySummary: primary.summary,
        unlockCost: h.unlockCost,
        baseHp: h.baseHp,
        hpPerLevel: h.hpPerLevel,
        baseAttack: h.baseAttack,
        attackPerLevel: h.attackPerLevel,
        speed: h.speed,
        range: h.range,
        cooldown: h.cooldown,
        abilityCooldown: primary.cooldown,
        abilityDuration: primary.duration,
        abilityRadius: primary.radius,
        restSeconds: h.restSeconds,
        accentColor: h.accentColor,
      };
    } else {
      existing.name = h.name;
      existing.baseHp = h.baseHp;
      existing.baseAttack = h.baseAttack;
      existing.speed = h.speed;
    }
  }
}

syncCatalogIntoConfig();

export const ENEMIES: Record<EnemyType, EnemyConfig> = {
  goblin: {
    type: 'goblin',
    name: 'Blight Goblin',
    hp: 65,
    attack: 9,
    speed: 3.7,
    range: 1.3,
    cooldown: 1.05,
    loot: { food: 12, wood: 10, gold: 12 },
    stealAmount: 14,
  },
  wolf: {
    type: 'wolf',
    name: 'Ash Wolf',
    hp: 52,
    attack: 11,
    speed: 5.2,
    range: 1.2,
    cooldown: 0.85,
    loot: { food: 14, gold: 10 },
    stealAmount: 10,
  },
  frost_wolf: {
    type: 'frost_wolf',
    name: 'Frost Wolf',
    hp: 88,
    attack: 15,
    speed: 6.2,
    range: 1.3,
    cooldown: 0.78,
    loot: { food: 18, gold: 18 },
    stealAmount: 14,
  },
  troll: {
    type: 'troll',
    name: 'Stone Troll',
    hp: 420,
    attack: 34,
    speed: 2.1,
    range: 2.0,
    cooldown: 1.65,
    loot: { stone: 45, gold: 90 },
    stealAmount: 25,
  },
  sand_wyrm: {
    type: 'sand_wyrm',
    name: 'Sand Wyrm',
    hp: 560,
    attack: 42,
    speed: 3.4,
    range: 2.2,
    cooldown: 1.5,
    loot: { stone: 55, gold: 140 },
    stealAmount: 30,
  },
  iron_guard: {
    type: 'iron_guard',
    name: 'Ironhold Guard',
    hp: 135,
    attack: 15,
    speed: 3.1,
    range: 1.5,
    cooldown: 1.0,
    loot: { gold: 18 },
    stealAmount: 0,
  },
  sunreach_guard: {
    type: 'sunreach_guard',
    name: 'Sunreach Lancer',
    hp: 145,
    attack: 17,
    speed: 3.6,
    range: 1.6,
    cooldown: 0.95,
    loot: { gold: 22 },
    stealAmount: 0,
  },
  sunreach_archer: {
    type: 'sunreach_archer',
    name: 'Dune Ambusher',
    hp: 95,
    attack: 16,
    speed: 3.4,
    range: 9.5,
    cooldown: 1.05,
    loot: { gold: 20 },
    stealAmount: 0,
  },
  sunreach_cavalry: {
    type: 'sunreach_cavalry',
    name: 'Sunreach Rider',
    hp: 215,
    attack: 25,
    speed: 6.4,
    range: 1.6,
    cooldown: 0.9,
    loot: { gold: 32 },
    stealAmount: 18,
  },
};

export const QUALITY_PRESETS: Record<
  ResolvedQuality,
  {
    pixelRatioCap: number;
    shadows: boolean;
    postProcessing: boolean;
    tiltShift: boolean;
    ssao: boolean;
    grassCount: number;
    flowerCount: number;
    fireflyCount: number;
    particleScale: number;
  }
> = {
  low: {
    pixelRatioCap: 1.0,
    shadows: false,
    postProcessing: false,
    tiltShift: false,
    ssao: false,
    grassCount: 600,
    flowerCount: 140,
    fireflyCount: 0,
    particleScale: 0.35,
  },
  medium: {
    pixelRatioCap: 1.5,
    shadows: true,
    postProcessing: true,
    tiltShift: false,
    ssao: false,
    grassCount: 1800,
    flowerCount: 360,
    fireflyCount: 45,
    particleScale: 0.75,
  },
  high: {
    pixelRatioCap: 2.0,
    shadows: true,
    postProcessing: true,
    tiltShift: true,
    ssao: true,
    grassCount: 3200,
    flowerCount: 650,
    fireflyCount: 90,
    particleScale: 1.0,
  },
};
