import type { ResourceMap } from './config';
import type { BuildingModelRecipe, ModelStyle, UnitModelRecipe } from './modularModels';

export type BuildingCategory7 =
  | 'economy'
  | 'civic'
  | 'military'
  | 'magic'
  | 'storage'
  | 'defense'
  | 'decoration';

export type UnitCategory8 =
  | 'infantry'
  | 'ranged'
  | 'cavalry'
  | 'siege'
  | 'magic'
  | 'stealth'
  | 'creature'
  | 'naval';

export type FormationId = 'line' | 'wedge' | 'shield_wall' | 'spread';

export interface FormationDef {
  id: FormationId;
  name: string;
  summary: string;
  attackMult: number;
  armorMult: number;
  arrowResistMult: number;
  splashResistMult: number;
  speedMult: number;
}

export const ARMY_FORMATIONS: Record<FormationId, FormationDef> = {
  line: {
    id: 'line',
    name: 'Battle Line',
    summary: 'Balanced front with steady discipline (+5% damage, standard defense).',
    attackMult: 1.05,
    armorMult: 1.0,
    arrowResistMult: 1.0,
    splashResistMult: 1.0,
    speedMult: 1.0,
  },
  wedge: {
    id: 'wedge',
    name: 'Shock Wedge',
    summary: 'Spearhead charge (+18% damage & +12% speed, -10% arrow cover).',
    attackMult: 1.18,
    armorMult: 0.96,
    arrowResistMult: 0.9,
    splashResistMult: 0.85,
    speedMult: 1.12,
  },
  shield_wall: {
    id: 'shield_wall',
    name: 'Shield Wall',
    summary: 'Locked shields (-35% incoming arrow damage, +20% armor, -15% speed).',
    attackMult: 0.96,
    armorMult: 1.2,
    arrowResistMult: 0.65,
    splashResistMult: 0.9,
    speedMult: 0.85,
  },
  spread: {
    id: 'spread',
    name: 'Loose Skirmish',
    summary: 'Widely spaced ranks (-40% siege/magic splash damage, +8% speed).',
    attackMult: 1.0,
    armorMult: 1.0,
    arrowResistMult: 1.05,
    splashResistMult: 0.6,
    speedMult: 1.08,
  },
};

export interface ArmyPreset {
  id: string;
  name: string;
  formation: FormationId;
  counts: Record<string, number>;
  updatedAtMs: number;
}

export interface DataBuildingDef {
  id: string;
  name: string;
  category: BuildingCategory7;
  legacyCategory: 'economy' | 'civic' | 'defense' | 'military';
  tier: 1 | 2 | 3;
  cost: Partial<ResourceMap>;
  buildTime: number;
  size: number;
  maxLevel: number;
  maxHp: number[];
  unlockRequirement: {
    minEmpireLevel: number;
    requiresBuilding?: string;
    label: string;
  };
  stats: {
    produces?: keyof ResourceMap;
    ratePerSec?: number[];
    bufferCap?: number[];
    popCapBonus?: number[];
    storageBonus?: number[];
    armyCapBonus?: number[];
    happinessBonus?: number;
    safetyBonus?: number;
    entertainmentBonus?: number;
    towerRange?: number[];
    towerDamage?: number[];
    towerCooldown?: number[];
    trains?: string[];
  };
  iconId: string;
  modelRecipe: BuildingModelRecipe;
  description: string;
  unlocksText?: string;
  isWooden?: boolean;
  lv3RequiresCore?: boolean;
  upgradeCostMultiplier?: number;
}

export interface DataUnitDef {
  id: string;
  name: string;
  category: UnitCategory8;
  tier: 1 | 2 | 3;
  cost: Partial<ResourceMap>;
  trainTime: number;
  popUse: number;
  stats: {
    hp: number;
    damage: number;
    speed: number;
    range: number;
    armor: number;
    cooldown: number;
    splashRadius?: number;
  };
  unlockRequirement: {
    minEmpireLevel: number;
    trainedAt: string;
    upgradeBuilding: 'blacksmith' | 'armoury' | 'wizard_academy';
  };
  strongAgainst: string[];
  weakAgainst: string[];
  iconId: string;
  modelRecipe: UnitModelRecipe;
  description: string;
  accentColor: string;
}

export interface HeroAbilityDef {
  name: string;
  summary: string;
  cooldown: number;
  duration: number;
  radius: number;
  powerScale: number;
  kind: 'shield' | 'fire' | 'stealth' | 'volley' | 'summon' | 'smite' | 'frost' | 'turret' | 'heal' | 'dragonfire';
}

export interface DataHeroDef {
  id: string;
  name: string;
  title: string;
  role: string;
  story: string;
  unlockCost: { gold: number; cores: number };
  baseHp: number;
  hpPerLevel: number;
  baseAttack: number;
  attackPerLevel: number;
  speed: number;
  range: number;
  cooldown: number;
  restSeconds: number;
  accentColor: string;
  abilities: [HeroAbilityDef, HeroAbilityDef];
  modelRecipe: UnitModelRecipe;
}

export const EMPIRE_TITLES_10: Record<number, string> = {
  1: 'Hamlet',
  2: 'Village',
  3: 'Town',
  4: 'Kingdom',
  5: 'Duchy',
  6: 'Realm',
  7: 'Dominion',
  8: 'Empire',
  9: 'High Empire',
  10: 'Eternal Throne',
};

export const TOWN_HALL_UPGRADE_COSTS_10: Record<number, { cost: Partial<ResourceMap>; time: number }> = {
  2: { cost: { food: 180, wood: 220, stone: 220, gold: 150 }, time: 20 },
  3: { cost: { food: 350, wood: 420, stone: 420, gold: 320 }, time: 30 },
  4: { cost: { food: 580, wood: 720, stone: 720, gold: 620 }, time: 40 },
  5: { cost: { food: 850, wood: 1050, stone: 1050, gold: 900 }, time: 50 },
  6: { cost: { food: 1200, wood: 1450, stone: 1500, gold: 1300 }, time: 60 },
  7: { cost: { food: 1650, wood: 1950, stone: 2100, gold: 1850 }, time: 75 },
  8: { cost: { food: 2200, wood: 2600, stone: 2800, gold: 2500 }, time: 90 },
  9: { cost: { food: 2900, wood: 3400, stone: 3600, gold: 3300 }, time: 105 },
  10: { cost: { food: 3800, wood: 4500, stone: 4800, gold: 4400 }, time: 120 },
};

export const COUNTER_WHEEL_RULES: Array<{ attacker: string; beats: string; bonus: number; note: string }> = [
  { attacker: 'cavalry', beats: 'ranged', bonus: 1.45, note: 'Cavalry charges overrun Archers & ranged lines' },
  { attacker: 'spear', beats: 'cavalry', bonus: 1.5, note: 'Spears & Halberds brace and stop Cavalry charges' },
  { attacker: 'shield', beats: 'ranged', bonus: 0.65, note: 'Shields block incoming arrow volleys (-35% dmg)' },
  { attacker: 'fire', beats: 'wood', bonus: 1.5, note: 'Fire attacks burn wooden buildings & Siege engines' },
  { attacker: 'magic', beats: 'armor', bonus: 1.45, note: 'Arcane spells bypass heavy metal armour' },
];

export function computeUnitCounterMultiplier(attackerCategory: UnitCategory8, defenderTags: string[], isFire = false, defenderWooden = false): number {
  let mult = 1.0;
  if (attackerCategory === 'cavalry' && defenderTags.includes('ranged')) mult *= 1.45;
  if (defenderTags.includes('cavalry') && defenderTags.includes('spear')) mult *= 1.0;
  if (attackerCategory === 'magic' && (defenderTags.includes('armour') || defenderTags.includes('heavy'))) mult *= 1.42;
  if (isFire && defenderWooden) mult *= 1.5;
  return mult;
}

export interface HappinessBreakdown {
  overall: number; // 0..100
  housingScore: number; // 0..25
  foodScore: number; // 0..25
  entertainmentScore: number; // 0..25
  safetyScore: number; // 0..25
  productionBonusMult: number; // 0.85..1.25
  statusLabel: 'Joyful' | 'Content' | 'Restless' | 'Strained';
}

export function computeHappinessBreakdown(params: {
  popUsed: number;
  popCap: number;
  foodStock: number;
  foodProducersCount: number;
  entertainmentBuildingsCount: number;
  defenseBuildingsCount: number;
  castleBeautyScore?: number;
}): HappinessBreakdown {
  const housingRatio = params.popCap > 0 ? Math.min(1.2, (params.popCap - params.popUsed * 0.6) / Math.max(4, params.popCap)) : 0.6;
  const housingScore = Math.max(6, Math.min(25, Math.round(housingRatio * 24)));

  const foodScore = Math.max(
    6,
    Math.min(25, Math.round(Math.min(1, params.foodStock / 160) * 14 + Math.min(4, params.foodProducersCount) * 2.8)),
  );

  const entertainmentScore = Math.max(
    6,
    Math.min(25, Math.round(8 + params.entertainmentBuildingsCount * 4.5 + Math.min(8, (params.castleBeautyScore ?? 0) * 0.15))),
  );

  const safetyScore = Math.max(
    6,
    Math.min(25, Math.round(8 + Math.min(10, params.defenseBuildingsCount) * 1.7)),
  );

  const overall = Math.max(15, Math.min(100, housingScore + foodScore + entertainmentScore + safetyScore));
  const productionBonusMult = Number((0.88 + (overall / 100) * 0.34).toFixed(2));
  const statusLabel: HappinessBreakdown['statusLabel'] =
    overall >= 80 ? 'Joyful' : overall >= 58 ? 'Content' : overall >= 38 ? 'Restless' : 'Strained';

  return {
    overall,
    housingScore,
    foodScore,
    entertainmentScore,
    safetyScore,
    productionBonusMult,
    statusLabel,
  };
}

// Helper factory to create concise, clean building data rows without boilerplate
export function bRow(
  id: string,
  name: string,
  category: BuildingCategory7,
  tier: 1 | 2 | 3,
  minEmpireLevel: number,
  size: number,
  cost: Partial<ResourceMap>,
  buildTime: number,
  style: ModelStyle,
  silhouette: BuildingModelRecipe['silhouette'],
  description: string,
  opts: {
    produces?: keyof ResourceMap;
    rate?: number;
    popCap?: number;
    storage?: number;
    armyCap?: number;
    happiness?: number;
    safety?: number;
    entertainment?: number;
    towerRange?: number;
    towerDamage?: number;
    trains?: string[];
    maxLevel?: number;
    primaryColor?: number;
    roofColor?: number;
    accentColor?: number;
    isWooden?: boolean;
    lv3Core?: boolean;
    unlocksText?: string;
  } = {},
): DataBuildingDef {
  const maxLv = opts.maxLevel ?? (minEmpireLevel <= 2 ? 10 : 5);
  const baseHp = size >= 3 ? 650 : category === 'defense' ? 420 : 280;
  const maxHp = Array.from({ length: Math.min(10, maxLv) }, (_, idx) => Math.round(baseHp * (1 + idx * 0.32)));
  const legacyCategory: DataBuildingDef['legacyCategory'] =
    category === 'economy' || category === 'storage'
      ? 'economy'
      : category === 'defense'
        ? 'defense'
        : category === 'military'
          ? 'military'
          : 'civic';

  return {
    id,
    name,
    category,
    legacyCategory,
    tier,
    cost,
    buildTime,
    size,
    maxLevel: maxLv,
    maxHp,
    unlockRequirement: {
      minEmpireLevel,
      label: minEmpireLevel <= 1 ? 'Available from start' : `Requires ${EMPIRE_TITLES_10[minEmpireLevel] ?? `Lv ${minEmpireLevel}`} (TH ${minEmpireLevel})`,
    },
    stats: {
      produces: opts.produces,
      ratePerSec: opts.rate ? [opts.rate, Number((opts.rate * 1.45).toFixed(2)), Number((opts.rate * 2.1).toFixed(2))] : undefined,
      bufferCap: opts.rate ? [Math.round(opts.rate * 48), Math.round(opts.rate * 80), Math.round(opts.rate * 130)] : undefined,
      popCapBonus: opts.popCap ? [opts.popCap, Math.round(opts.popCap * 1.6), Math.round(opts.popCap * 2.3)] : undefined,
      storageBonus: opts.storage ? [opts.storage, Math.round(opts.storage * 1.7), Math.round(opts.storage * 2.6)] : undefined,
      armyCapBonus: opts.armyCap ? [opts.armyCap, Math.round(opts.armyCap * 1.6), Math.round(opts.armyCap * 2.4)] : undefined,
      happinessBonus: opts.happiness,
      safetyBonus: opts.safety,
      entertainmentBonus: opts.entertainment,
      towerRange: opts.towerRange ? [opts.towerRange, opts.towerRange + 3, opts.towerRange + 6] : undefined,
      towerDamage: opts.towerDamage ? [opts.towerDamage, Math.round(opts.towerDamage * 1.45), Math.round(opts.towerDamage * 2.0)] : undefined,
      towerCooldown: opts.towerDamage ? [1.1, 0.95, 0.8] : undefined,
      trains: opts.trains,
    },
    iconId: id,
    modelRecipe: {
      style,
      silhouette,
      primaryColor: opts.primaryColor,
      roofColor: opts.roofColor,
      accentColor: opts.accentColor,
    },
    description,
    unlocksText: opts.unlocksText,
    isWooden: opts.isWooden,
    lv3RequiresCore: opts.lv3Core,
    upgradeCostMultiplier: 1.55,
  };
}

export function uRow(
  id: string,
  name: string,
  category: UnitCategory8,
  tier: 1 | 2 | 3,
  minEmpireLevel: number,
  trainedAt: string,
  cost: Partial<ResourceMap>,
  trainTime: number,
  popUse: number,
  hp: number,
  damage: number,
  speed: number,
  range: number,
  armor: number,
  strongAgainst: string[],
  weakAgainst: string[],
  modelRecipe: UnitModelRecipe,
  description: string,
  splashRadius?: number,
): DataUnitDef {
  return {
    id,
    name,
    category,
    tier,
    cost,
    trainTime,
    popUse,
    stats: {
      hp,
      damage,
      speed,
      range,
      armor,
      cooldown: category === 'siege' ? 2.4 : category === 'ranged' || category === 'magic' ? 1.1 : 0.95,
      splashRadius,
    },
    unlockRequirement: {
      minEmpireLevel,
      trainedAt,
      upgradeBuilding: category === 'magic' ? 'wizard_academy' : category === 'ranged' || category === 'siege' || category === 'stealth' ? 'armoury' : 'blacksmith',
    },
    strongAgainst,
    weakAgainst,
    iconId: id,
    modelRecipe,
    description,
    accentColor: `#${modelRecipe.accentColor.toString(16).padStart(6, '0')}`,
  };
}

// =====================================================
// STEP 1 INITIAL CATALOG: FIRST 35 BUILDINGS & 33 UNITS
// (Expanded cleanly to 125+ Buildings & 100+ Units in Step 4)
// =====================================================
export const KINGDOM_BUILDINGS_BASE: DataBuildingDef[] = [
  // Core 21 buildings preserving original IDs + clean modular recipes
  bRow('town_hall', 'Town Hall', 'civic', 1, 1, 3, {}, 20, 'Stone', 'hall', 'Heart of your empire. Evolves up to Lv 10 Eternal Throne.', { maxLevel: 10, popCap: 5, storage: 300, safety: 8, unlocksText: 'Empires Lv 1–10' }),
  bRow('house', 'House', 'civic', 1, 1, 2, { wood: 40, stone: 20 }, 8, 'Wood', 'cottage', 'Homes for villagers and troop population capacity.', { maxLevel: 10, popCap: 5, happiness: 3 }),
  bRow('farm', 'Farm', 'economy', 1, 1, 2, { wood: 45, gold: 10 }, 10, 'Wood', 'farm', 'Grows wheat & provisions (+Food/sec).', { maxLevel: 10, produces: 'food', rate: 1.0, isWooden: true }),
  bRow('lumber_camp', 'Lumber Camp', 'economy', 1, 1, 2, { food: 25, wood: 35 }, 10, 'Wood', 'workshop', 'Chops valley timber (+Wood/sec).', { maxLevel: 10, produces: 'wood', rate: 1.0, isWooden: true }),
  bRow('quarry', 'Quarry', 'economy', 1, 1, 2, { food: 30, wood: 55 }, 12, 'Stone', 'mine', 'Excavates dressed stone (+Stone/sec).', { maxLevel: 10, produces: 'stone', rate: 0.8 }),
  bRow('gold_mine', 'Gold Mine', 'economy', 1, 1, 2, { wood: 70, stone: 50 }, 15, 'Dwarven', 'mine', 'Smelts royal bullion (+Gold/sec).', { maxLevel: 10, produces: 'gold', rate: 0.5 }),
  bRow('storehouse', 'Storehouse', 'storage', 1, 1, 2, { wood: 65, stone: 50 }, 12, 'Wood', 'hall', 'Raises resource storage cap across the realm.', { maxLevel: 10, storage: 500 }),
  bRow('market', 'Market Stall', 'civic', 1, 4, 2, { wood: 140, stone: 100, gold: 120 }, 16, 'Wood', 'tent', 'Trade any resource at a 2:1 rate.', { happiness: 3, entertainment: 2, isWooden: true }),
  bRow('wall', 'Stone Wall', 'defense', 1, 1, 1, { stone: 15 }, 5, 'Stone', 'wall', 'Stone fortification that auto-connects into corners & gates.', { maxLevel: 10, safety: 2 }),
  bRow('watch_tower', 'Watch Tower', 'defense', 1, 1, 1, { wood: 50, stone: 75, gold: 25 }, 14, 'Stone', 'tower', 'Fires arrows at raiders and boosts village safety.', { maxLevel: 10, towerRange: 15, towerDamage: 18, safety: 5, lv3Core: true }),
  bRow('army_camp', 'Army Camp', 'storage', 1, 1, 3, { food: 60, wood: 70, stone: 30 }, 12, 'Wood', 'tent', 'Sets army troop capacity around a rallying campfire.', { maxLevel: 10, armyCap: 10, safety: 3 }),
  bRow('barracks', 'Barracks', 'military', 1, 1, 2, { wood: 80, stone: 60, gold: 40 }, 15, 'Stone', 'fort', 'Trains Infantry vanguard and spear units.', { maxLevel: 10, trains: ['swordsman', 'shieldman'], isWooden: true, lv3Core: true }),
  bRow('archery_range', 'Archery Range', 'military', 1, 1, 2, { wood: 90, stone: 50, gold: 50 }, 16, 'Wood', 'workshop', 'Trains Bowmen, Crossbowmen & Rangers.', { maxLevel: 10, trains: ['archer'], isWooden: true }),
  bRow('siege_workshop', 'Siege Workshop', 'military', 2, 2, 2, { wood: 140, stone: 120, gold: 100 }, 24, 'Dwarven', 'workshop', 'Constructs battering rams, catapults & trebuchets.', { trains: ['catapult'], isWooden: true, lv3Core: true }),
  bRow('spy_tent', 'Spy Tent', 'military', 2, 2, 2, { food: 60, wood: 90, gold: 90 }, 18, 'Obsidian', 'tent', 'Trains swift Scouts, Saboteurs & Agents.', { trains: ['scout', 'saboteur'], isWooden: true }),
  bRow('hero_hall', 'Hero Hall', 'magic', 2, 4, 2, { wood: 160, stone: 180, gold: 180 }, 20, 'Marble', 'temple', 'Summons, equips & heals your realm Heroes.' ),
  bRow('blacksmith', 'Blacksmith', 'military', 2, 4, 2, { wood: 130, stone: 150, gold: 140 }, 18, 'Dwarven', 'workshop', 'Forges permanent weapon & armour tiers.' ),
  bRow('stable', 'Stable', 'military', 2, 4, 2, { wood: 150, stone: 110, gold: 140 }, 18, 'Wood', 'farm', 'Trains swift warhorse Cavalry.', { trains: ['cavalry'], isWooden: true }),
  bRow('library', 'Library', 'civic', 2, 2, 2, { wood: 110, stone: 130, gold: 90 }, 16, 'Marble', 'temple', 'Researches Economy, Military, Defense & Magic tech.', { happiness: 4, entertainment: 3 }),
  bRow('well', 'Well', 'civic', 1, 1, 1, { wood: 35, stone: 55 }, 8, 'Stone', 'statue', 'Supplies clean water and helps quench fires.', { happiness: 2, safety: 2 }),
  bRow('fire_tower', 'Fire Tower', 'defense', 2, 2, 1, { wood: 65, stone: 95, gold: 50 }, 14, 'Brick', 'tower', 'Blasts raiders and speeds up wildfire suppression.', { towerRange: 14, towerDamage: 14, safety: 5 }),

  // Additional Step-1 Data-Driven Buildings across Economy, Civic, Military, Magic, Storage, Defense, Decorations (total = 35)
  bRow('windmill', 'Windmill', 'economy', 1, 2, 2, { wood: 95, stone: 60 }, 14, 'Wood', 'mill', 'Grinds harvest wheat cleanly (+Food/sec & boosts nearby farms).', { produces: 'food', rate: 1.55, isWooden: true }),
  bRow('bakery', 'Bakery', 'civic', 1, 2, 2, { wood: 75, stone: 50, gold: 30 }, 12, 'Brick', 'cottage', 'Bakes warm loaves, boosting food happiness and town cheer.', { produces: 'food', rate: 0.7, happiness: 5, entertainment: 3 }),
  bRow('tavern', 'Tavern', 'civic', 2, 2, 2, { wood: 110, stone: 70, gold: 65 }, 14, 'Wood', 'hall', 'Warm hearth & minstrel songs raising citizen entertainment.', { happiness: 8, entertainment: 9, isWooden: true }),
  bRow('armoury', 'Armoury', 'military', 2, 3, 2, { stone: 140, wood: 90, gold: 100 }, 16, 'Dwarven', 'fort', 'Upgrades Ranged, Siege & Stealth troop equipment.', { safety: 4 }),
  bRow('ballista_tower', 'Ballista Tower', 'defense', 2, 3, 1, { wood: 95, stone: 110, gold: 80 }, 16, 'Stone', 'tower', 'Fires heavy iron bolts piercing armored raiders.', { towerRange: 19, towerDamage: 28, safety: 6 }),
  bRow('ice_tower', 'Ice Tower', 'defense', 3, 5, 1, { stone: 120, gold: 140 }, 18, 'Ice', 'tower', 'Chills and slows raiders with crystalline frost bolts.', { towerRange: 16, towerDamage: 22, safety: 7 }),
  bRow('mage_tower', 'Mage Tower', 'magic', 2, 4, 2, { stone: 160, gold: 180 }, 20, 'Obsidian', 'tower', 'Trains Apprentice, Fire, Frost & Storm Mages.', { trains: ['apprentice_mage', 'fire_mage', 'frost_mage'] }),
  bRow('wizard_academy', 'Wizard Academy', 'magic', 3, 5, 3, { stone: 240, gold: 260 }, 24, 'Marble', 'temple', 'Researches arcane weapon tiers for Magic & Mythic units.', { happiness: 4 }),
  bRow('temple', 'Temple', 'magic', 2, 3, 2, { stone: 180, gold: 140 }, 18, 'Marble', 'temple', 'Sacred sanctuary blessing troop morale and happiness.', { happiness: 7, safety: 4 }),
  bRow('treasury', 'Treasury', 'storage', 2, 4, 2, { stone: 160, gold: 150 }, 16, 'Gold', 'hall', 'Protects royal gold vaults and expands storage capacity.', { storage: 900, happiness: 2 }),
  bRow('harbor', 'Harbor', 'storage', 2, 3, 3, { wood: 180, stone: 140, gold: 120 }, 22, 'Wood', 'dock', 'Builds Naval fleets and dispatches Sea Trade expeditions.', { trains: ['rowboat', 'scout_boat', 'longship'] }),
  bRow('king_statue', 'King Statue', 'decoration', 1, 1, 1, { stone: 55, gold: 40 }, 6, 'Gold', 'statue', 'Polished royal statue lifting town pride and castle beauty.', { happiness: 4, entertainment: 3 }),
  bRow('flower_garden', 'Flower Garden', 'decoration', 1, 1, 1, { food: 20, wood: 25 }, 4, 'Elven', 'garden', 'Fragrant blossom terrace adding bright colour and cheer.', { happiness: 3, entertainment: 3 }),
  bRow('gazebo', 'Gazebo', 'decoration', 2, 2, 2, { wood: 65, stone: 45, gold: 30 }, 8, 'Elven', 'temple', 'Shaded carved pavilion for villagers to rest and gather.', { happiness: 5, entertainment: 5 }),
];

export const KINGDOM_UNITS_BASE: DataUnitDef[] = [
  // Core 7 preserved with original balance numbers + clean modular recipes
  uRow('swordsman', 'Swordsman', 'infantry', 1, 1, 'barracks', { food: 35, gold: 15 }, 4, 1, 115, 16, 4.0, 1.5, 4, ['light', 'scout'], ['cavalry', 'heavy'], {
    archetype: 'infantry', style: 'Stone', primaryColor: 0xc94a38, accentColor: 0xe6d3b5, weaponKind: 'sword', shieldKind: 'round', headgear: 'helm',
  }, 'Balanced melee vanguard wielding sword and buckler.'),
  uRow('shieldman', 'Shieldman', 'infantry', 1, 1, 'barracks', { food: 45, stone: 15, gold: 25 }, 6, 2, 230, 13, 2.8, 1.5, 10, ['cavalry', 'ranged', 'spear'], ['magic', 'siege'], {
    archetype: 'shield', style: 'Stone', primaryColor: 0x3f6ea6, accentColor: 0xe2b144, weaponKind: 'spear', shieldKind: 'tower', headgear: 'helm',
  }, 'Armored spear & tower-shield wall (beats cavalry & arrows).'),
  uRow('archer', 'Archer', 'ranged', 1, 1, 'archery_range', { food: 30, wood: 25, gold: 20 }, 5, 1, 70, 15, 3.7, 10.0, 1, ['infantry', 'creature'], ['cavalry', 'shield'], {
    archetype: 'ranged', style: 'Wood', primaryColor: 0x4e8a4a, accentColor: 0xc2985b, weaponKind: 'bow', shieldKind: 'none', headgear: 'hood',
  }, 'Ranged volley marksman striking over walls.'),
  uRow('cavalry', 'Cavalry', 'cavalry', 2, 4, 'stable', { food: 65, gold: 55 }, 6, 2, 210, 26, 6.8, 1.6, 6, ['ranged', 'siege'], ['spear'], {
    archetype: 'cavalry', style: 'Gold', primaryColor: 0xc8872b, accentColor: 0xffe08a, weaponKind: 'lance', shieldKind: 'round', mountKind: 'horse', headgear: 'helm',
  }, 'Fast charger crushing archers; vulnerable to braced spears.'),
  uRow('catapult', 'Catapult', 'siege', 2, 2, 'siege_workshop', { wood: 95, stone: 60, gold: 70 }, 8, 3, 195, 52, 2.0, 14.0, 3, ['building', 'wall'], ['cavalry', 'fire'], {
    archetype: 'siege_cart', style: 'Wood', primaryColor: 0xb36b2c, accentColor: 0x8a5122, weaponKind: 'catapult',
  }, 'Heavy siege boulder launcher smashing stone fortifications.', 3.2),
  uRow('scout', 'Scout', 'stealth', 1, 2, 'spy_tent', { food: 25, gold: 20 }, 3, 1, 80, 11, 6.4, 1.4, 1, ['stealth', 'recon'], ['infantry'], {
    archetype: 'stealth', style: 'Wood', primaryColor: 0x2d9387, accentColor: 0x99e0d3, weaponKind: 'dagger', headgear: 'hood', cape: true,
  }, 'Swift outrider revealing fog of war & scouting defenses.'),
  uRow('saboteur', 'Saboteur', 'stealth', 2, 2, 'spy_tent', { food: 40, gold: 55 }, 7, 2, 90, 34, 4.9, 1.5, 2, ['wood', 'siege', 'gate'], ['tower', 'infantry'], {
    archetype: 'stealth', style: 'Obsidian', primaryColor: 0x7d4996, accentColor: 0xff8040, weaponKind: 'dagger', headgear: 'hood', cape: true,
  }, 'Cloaked arsonist dealing fire damage against wooden targets.'),

  // First 26 Step-1 New Units spanning all 8 Unit Families (total = 33 units in Step 1)
  uRow('militia', 'Militia', 'infantry', 1, 1, 'barracks', { food: 20, wood: 10 }, 2, 1, 75, 11, 4.2, 1.4, 2, ['stealth'], ['cavalry', 'ranged'], {
    archetype: 'infantry', style: 'Wood', primaryColor: 0x8c6d4e, accentColor: 0xd9c29e, weaponKind: 'axe', headgear: 'none',
  }, 'Quick-muster citizen Levy ideal for early defense.'),
  uRow('spearman', 'Spearman', 'infantry', 1, 1, 'barracks', { food: 35, wood: 15, gold: 15 }, 4, 1, 120, 17, 3.8, 1.9, 5, ['cavalry'], ['ranged'], {
    archetype: 'spear', style: 'Stone', primaryColor: 0x45709e, accentColor: 0xdce4ee, weaponKind: 'spear', shieldKind: 'round', headgear: 'helm',
  }, 'Disciplined polearm fighter halting charging riders.'),
  uRow('pikeman', 'Pikeman', 'infantry', 2, 3, 'barracks', { food: 45, wood: 25, gold: 30 }, 5, 1, 155, 22, 3.4, 2.3, 7, ['cavalry', 'creature'], ['ranged', 'magic'], {
    archetype: 'spear', style: 'Dwarven', primaryColor: 0x3b5f85, accentColor: 0xe2b144, weaponKind: 'halberd', headgear: 'helm',
  }, 'Long-pike phalanx soldier devastating against cavalry.'),
  uRow('berserker', 'Berserker', 'infantry', 2, 3, 'barracks', { food: 55, gold: 45 }, 6, 2, 175, 34, 4.8, 1.5, 3, ['infantry', 'siege'], ['ranged'], {
    archetype: 'infantry', style: 'Obsidian', primaryColor: 0xa63429, accentColor: 0xf08c3b, weaponKind: 'axe', headgear: 'horns',
  }, 'Fierce dual-axe shock trooper with relentless melee strikes.'),
  uRow('longbowman', 'Longbowman', 'ranged', 2, 3, 'archery_range', { food: 40, wood: 35, gold: 30 }, 6, 1, 88, 22, 3.6, 12.5, 2, ['infantry', 'magic'], ['cavalry', 'shield'], {
    archetype: 'ranged', style: 'Elven', primaryColor: 0x2f7d4d, accentColor: 0xe6cf75, weaponKind: 'bow', headgear: 'hood', cape: true,
  }, 'Extended-range archer hitting targets across fort walls.'),
  uRow('crossbowman', 'Crossbowman', 'ranged', 2, 3, 'archery_range', { food: 45, wood: 40, gold: 35 }, 6, 1, 102, 26, 3.2, 10.5, 4, ['heavy', 'armour'], ['cavalry'], {
    archetype: 'crossbow', style: 'Dwarven', primaryColor: 0x615242, accentColor: 0xd99e43, weaponKind: 'crossbow', headgear: 'helm',
  }, 'High-velocity bolt marksman punching through iron plates.'),
  uRow('fire_archer', 'Fire Archer', 'ranged', 2, 4, 'archery_range', { food: 40, wood: 40, gold: 45 }, 6, 1, 85, 24, 3.8, 10.0, 2, ['wood', 'siege'], ['shield', 'cavalry'], {
    archetype: 'ranged', style: 'Brick', primaryColor: 0xba4126, accentColor: 0xffba42, weaponKind: 'bow', headgear: 'hood',
  }, 'Blazing pitch-arrow archer excelling vs wooden walls & rams.'),
  uRow('light_cavalry', 'Light Cavalry', 'cavalry', 1, 3, 'stable', { food: 50, gold: 35 }, 5, 2, 165, 21, 7.2, 1.5, 4, ['ranged', 'stealth'], ['spear'], {
    archetype: 'cavalry', style: 'Wood', primaryColor: 0x996633, accentColor: 0xf2d179, weaponKind: 'sword', mountKind: 'horse', headgear: 'helm',
  }, 'Agile flanker sweeping archer lines and scouts.'),
  uRow('lancer', 'Lancer', 'cavalry', 2, 4, 'stable', { food: 75, stone: 15, gold: 65 }, 7, 2, 240, 31, 6.6, 1.9, 8, ['ranged', 'infantry'], ['spear'], {
    archetype: 'cavalry', style: 'Marble', primaryColor: 0x45699e, accentColor: 0xf0c259, weaponKind: 'lance', shieldKind: 'kite', mountKind: 'horse', headgear: 'plume',
  }, 'Shock knight wielding steel lance & heraldic crest.'),
  uRow('horse_archer', 'Horse Archer', 'cavalry', 2, 4, 'stable', { food: 60, wood: 30, gold: 50 }, 6, 2, 150, 22, 6.9, 9.5, 3, ['infantry', 'siege'], ['ranged', 'spear'], {
    archetype: 'cavalry', style: 'Desert', primaryColor: 0x3b8c7a, accentColor: 0xf0c259, weaponKind: 'bow', mountKind: 'horse', headgear: 'turban',
  }, 'Mounted skirmisher firing volleys on the move.'),
  uRow('battering_ram', 'Battering Ram', 'siege', 1, 2, 'siege_workshop', { wood: 85, stone: 40, gold: 40 }, 7, 3, 380, 58, 2.3, 1.6, 12, ['wall', 'gate'], ['fire', 'cavalry'], {
    archetype: 'siege_cart', style: 'Wood', primaryColor: 0x7d4c29, accentColor: 0x8f99a3, weaponKind: 'ram',
  }, 'Armored timber roof smashing enemy gates & stone walls.'),
  uRow('ballista', 'Ballista', 'siege', 2, 3, 'siege_workshop', { wood: 90, stone: 45, gold: 65 }, 7, 2, 170, 46, 2.4, 15.0, 3, ['tower', 'creature'], ['cavalry', 'fire'], {
    archetype: 'siege_cart', style: 'Dwarven', primaryColor: 0x70563c, accentColor: 0xd99e43, weaponKind: 'ballista',
  }, 'Precision torsion engine sniping towers & large monsters.'),
  uRow('trebuchet', 'Trebuchet', 'siege', 3, 5, 'siege_workshop', { wood: 140, stone: 95, gold: 110 }, 11, 4, 240, 82, 1.6, 18.0, 2, ['wall', 'fort'], ['cavalry', 'stealth'], {
    archetype: 'siege_cart', style: 'Stone', primaryColor: 0x6b472b, accentColor: 0xe2b144, weaponKind: 'catapult', scale: 1.22,
  }, 'Colossal counterweight siege engine shattering fortresses.', 4.0),
  uRow('apprentice_mage', 'Apprentice Mage', 'magic', 1, 4, 'mage_tower', { food: 30, gold: 45 }, 5, 1, 80, 22, 3.8, 9.5, 2, ['armour', 'heavy'], ['stealth', 'ranged'], {
    archetype: 'mage', style: 'Marble', primaryColor: 0x4b74bd, accentColor: 0x99dcff, weaponKind: 'wand', headgear: 'hat', cape: true,
  }, 'Arcane initiate launching magic bolts that pierce plate armour.'),
  uRow('fire_mage', 'Fire Mage', 'magic', 2, 5, 'mage_tower', { food: 40, gold: 70 }, 7, 2, 110, 34, 3.9, 10.0, 3, ['armour', 'wood', 'swarm'], ['cavalry', 'ice'], {
    archetype: 'mage', style: 'Obsidian', primaryColor: 0xc24327, accentColor: 0xffa33b, weaponKind: 'staff', headgear: 'hood', cape: true,
  }, 'Pyromancer igniting clusters and wooden barricades.', 2.4),
  uRow('frost_mage', 'Frost Mage', 'magic', 2, 5, 'mage_tower', { food: 40, gold: 70 }, 7, 2, 118, 28, 3.8, 10.5, 4, ['cavalry', 'fire'], ['ranged', 'stealth'], {
    archetype: 'mage', style: 'Ice', primaryColor: 0x3b8bb8, accentColor: 0xd9f6ff, weaponKind: 'staff', headgear: 'crown', cape: true,
  }, 'Cryomancer slowing enemies with piercing shards of ice.', 2.0),
  uRow('healer', 'Healer', 'magic', 1, 3, 'temple', { food: 35, gold: 45 }, 5, 1, 95, 14, 3.8, 8.0, 2, ['support'], ['stealth', 'cavalry'], {
    archetype: 'mage', style: 'Elven', primaryColor: 0xf0ebe0, accentColor: 0x62d985, weaponKind: 'staff', headgear: 'hood', cape: true,
  }, 'Devoted mystic restoring health to nearby injured allies.'),
  uRow('assassin', 'Assassin', 'stealth', 3, 5, 'spy_tent', { food: 45, gold: 80 }, 7, 2, 115, 44, 5.8, 1.5, 3, ['magic', 'ranged', 'hero'], ['shield', 'infantry'], {
    archetype: 'stealth', style: 'Obsidian', primaryColor: 0x262433, accentColor: 0xd43b6a, weaponKind: 'dagger', headgear: 'hood', cape: true,
  }, 'Shadow striker eliminating enemy mages and archers swiftly.'),
  uRow('engineer', 'Engineer', 'stealth', 2, 3, 'spy_tent', { wood: 35, stone: 25, gold: 45 }, 5, 1, 120, 14, 4.0, 2.0, 4, ['siege', 'gate'], ['cavalry'], {
    archetype: 'support', style: 'Dwarven', primaryColor: 0x855f39, accentColor: 0xf0c259, weaponKind: 'wrench', headgear: 'helm',
  }, 'Field builder repairing friendly siege engines and traps in battle.'),
  uRow('banner_bearer', 'Banner Bearer', 'stealth', 2, 3, 'barracks', { food: 40, gold: 50 }, 5, 1, 150, 12, 4.1, 1.5, 6, ['aura'], ['ranged'], {
    archetype: 'support', style: 'Gold', primaryColor: 0xb8372b, accentColor: 0xf4cf63, weaponKind: 'banner', headgear: 'plume', cape: true,
  }, 'Lifts nearby allies attack speed & morale by +15%.'),
  uRow('tamed_wolf', 'Tamed Wolf', 'creature', 1, 2, 'army_camp', { food: 45, gold: 25 }, 4, 1, 125, 22, 6.4, 1.4, 2, ['ranged', 'stealth'], ['spear'], {
    archetype: 'creature_quadruped', style: 'Wood', primaryColor: 0x737b85, accentColor: 0xdce2e8, weaponKind: 'claws',
  }, 'Fast bonded pack hunter chasing down archers & scouts.'),
  uRow('stone_golem', 'Stone Golem', 'creature', 3, 5, 'mage_tower', { stone: 130, gold: 110 }, 11, 4, 620, 48, 2.1, 1.9, 16, ['infantry', 'tower'], ['magic'], {
    archetype: 'creature_elemental', style: 'Stone', primaryColor: 0x7e858c, accentColor: 0x74d1fc, weaponKind: 'claws', scale: 1.25,
  }, 'Towering living boulder shrugging off arrows & blades.'),
  uRow('baby_dragon', 'Baby Dragon', 'creature', 3, 6, 'mage_tower', { food: 90, gold: 150 }, 12, 3, 340, 42, 5.4, 6.5, 7, ['wood', 'infantry'], ['ranged', 'ice'], {
    archetype: 'creature_flying', style: 'Obsidian', primaryColor: 0xb53424, accentColor: 0xffb347, weaponKind: 'flame', wings: true,
  }, 'Airborne ember drake scorching wooden defenses from above.'),
  uRow('rowboat', 'Rowboat', 'naval', 1, 3, 'harbor', { wood: 45, gold: 20 }, 5, 1, 160, 12, 4.6, 5.0, 4, ['recon'], ['naval'], {
    archetype: 'naval', style: 'Wood', primaryColor: 0x8f5b34, accentColor: 0xe6d3b5, weaponKind: 'sail', scale: 0.85,
  }, 'Swift coastal skiff for river crossings & scouting coves.'),
  uRow('scout_boat', 'Scout Boat', 'naval', 1, 3, 'harbor', { wood: 75, gold: 45 }, 7, 2, 230, 18, 6.0, 8.0, 6, ['recon', 'merchant'], ['frigate'], {
    archetype: 'naval', style: 'Wood', primaryColor: 0x784a28, accentColor: 0x4ca6d4, weaponKind: 'sail', scale: 0.95,
  }, 'Trimmed coastal vessel uncovering sea fog & tracking serpents.'),
  uRow('longship', 'Longship', 'naval', 2, 4, 'harbor', { wood: 130, gold: 90 }, 10, 3, 380, 34, 5.4, 9.0, 10, ['coastal', 'transport'], ['fireship'], {
    archetype: 'naval', style: 'Dwarven', primaryColor: 0x6b3e22, accentColor: 0xe0523c, weaponKind: 'sail', scale: 1.15,
  }, 'Shield-lined war galley raiding sea monsters & enemy shores.'),
];

export const KINGDOM_HEROES_BASE: DataHeroDef[] = [
  {
    id: 'warden',
    name: 'The Warden',
    title: 'Armored Bastion Commander',
    role: 'Heavy armored vanguard & shield aura leader',
    story: 'Sworn protector of the First Keep, standing unyielding where iron meets ash.',
    unlockCost: { gold: 200, cores: 1 },
    baseHp: 560,
    hpPerLevel: 110,
    baseAttack: 34,
    attackPerLevel: 8,
    speed: 3.6,
    range: 1.7,
    cooldown: 0.95,
    restSeconds: 120,
    accentColor: '#3f76b5',
    abilities: [
      { name: 'Shield Wall', summary: 'Nearby troops take 45%–60% less damage for 8s.', cooldown: 20, duration: 8, radius: 7.5, powerScale: 1, kind: 'shield' },
      { name: 'Bastion Slam', summary: 'Stuns nearby raiders and knocks back light cavalry.', cooldown: 16, duration: 2, radius: 4.5, powerScale: 1.5, kind: 'smite' },
    ],
    modelRecipe: { archetype: 'shield', style: 'Marble', primaryColor: 0x3f76b5, accentColor: 0xf0c259, weaponKind: 'sword', shieldKind: 'tower', headgear: 'crown', cape: true, scale: 1.2 },
  },
  {
    id: 'emberseer',
    name: 'The Emberseer',
    title: 'Pyromancer of the Ash Crown',
    role: 'Robed fire mage who ignites wooden defenses',
    story: 'Keeper of the Valley Beacon, weaving embers into blazing storms.',
    unlockCost: { gold: 240, cores: 1 },
    baseHp: 340,
    hpPerLevel: 70,
    baseAttack: 40,
    attackPerLevel: 10,
    speed: 4.1,
    range: 9.5,
    cooldown: 1.1,
    restSeconds: 120,
    accentColor: '#e05b2b',
    abilities: [
      { name: 'Fireburst', summary: 'Blasts area & leaves burning ground for 6s (+50% vs wood).', cooldown: 18, duration: 6, radius: 6.0, powerScale: 1.4, kind: 'fire' },
      { name: 'Cinder Nova', summary: 'Conjures three homing firebolts targeting highest-HP foes.', cooldown: 15, duration: 2, radius: 8.0, powerScale: 1.6, kind: 'dragonfire' },
    ],
    modelRecipe: { archetype: 'mage', style: 'Obsidian', primaryColor: 0xc24327, accentColor: 0xffb347, weaponKind: 'staff', headgear: 'hood', cape: true, scale: 1.15 },
  },
];

export interface AdminCatalogOverrides {
  buildings: Record<string, Partial<Pick<DataBuildingDef, 'name' | 'cost' | 'buildTime' | 'description' | 'maxLevel'>> & { minEmpireLevel?: number }>;
  units: Record<string, Partial<Pick<DataUnitDef, 'name' | 'cost' | 'trainTime' | 'description'>> & { hp?: number; damage?: number; speed?: number }>;
  heroes: Record<string, Partial<Pick<DataHeroDef, 'name' | 'baseHp' | 'baseAttack' | 'speed'>>>;
  policies: Record<string, { title?: string; bonusMult?: number; enabled?: boolean }>;
}

let activeOverrides: AdminCatalogOverrides = {
  buildings: {},
  units: {},
  heroes: {},
  policies: {},
};

let dynamicExtraBuildings: DataBuildingDef[] = [];
let dynamicExtraUnits: DataUnitDef[] = [];
let dynamicExtraHeroes: DataHeroDef[] = [];

export function registerExpandedCatalogItems(items: {
  buildings?: DataBuildingDef[];
  units?: DataUnitDef[];
  heroes?: DataHeroDef[];
}): void {
  if (items.buildings) dynamicExtraBuildings = items.buildings;
  if (items.units) dynamicExtraUnits = items.units;
  if (items.heroes) dynamicExtraHeroes = items.heroes;
}

export function applyAdminCatalogOverrides(overrides: Partial<AdminCatalogOverrides> | null | undefined): void {
  activeOverrides = {
    buildings: overrides?.buildings ?? {},
    units: overrides?.units ?? {},
    heroes: overrides?.heroes ?? {},
    policies: overrides?.policies ?? {},
  };
}

export function getAdminCatalogOverrides(): AdminCatalogOverrides {
  return activeOverrides;
}

export function getAllBuildingDefs(): DataBuildingDef[] {
  const combined = [...KINGDOM_BUILDINGS_BASE, ...dynamicExtraBuildings];
  return combined.map((b) => {
    const ov = activeOverrides.buildings[b.id];
    if (!ov) return b;
    return {
      ...b,
      name: ov.name ?? b.name,
      cost: ov.cost ?? b.cost,
      buildTime: ov.buildTime ?? b.buildTime,
      description: ov.description ?? b.description,
      maxLevel: ov.maxLevel ?? b.maxLevel,
      unlockRequirement: ov.minEmpireLevel !== undefined
        ? { ...b.unlockRequirement, minEmpireLevel: ov.minEmpireLevel }
        : b.unlockRequirement,
    };
  });
}

export function getAllUnitDefs(): DataUnitDef[] {
  const combined = [...KINGDOM_UNITS_BASE, ...dynamicExtraUnits];
  return combined.map((u) => {
    const ov = activeOverrides.units[u.id];
    if (!ov) return u;
    return {
      ...u,
      name: ov.name ?? u.name,
      cost: ov.cost ?? u.cost,
      trainTime: ov.trainTime ?? u.trainTime,
      description: ov.description ?? u.description,
      stats: {
        ...u.stats,
        hp: ov.hp ?? u.stats.hp,
        damage: ov.damage ?? u.stats.damage,
        speed: ov.speed ?? u.stats.speed,
      },
    };
  });
}

export function getAllHeroDefs(): DataHeroDef[] {
  const combined = [...KINGDOM_HEROES_BASE, ...dynamicExtraHeroes];
  return combined.map((h) => {
    const ov = activeOverrides.heroes[h.id];
    if (!ov) return h;
    return {
      ...h,
      name: ov.name ?? h.name,
      baseHp: ov.baseHp ?? h.baseHp,
      baseAttack: ov.baseAttack ?? h.baseAttack,
      speed: ov.speed ?? h.speed,
    };
  });
}

export function getBuildingDef(id: string): DataBuildingDef | undefined {
  return getAllBuildingDefs().find((b) => b.id === id);
}

export function getUnitDef(id: string): DataUnitDef | undefined {
  return getAllUnitDefs().find((u) => u.id === id);
}

export function getHeroDef(id: string): DataHeroDef | undefined {
  return getAllHeroDefs().find((h) => h.id === id);
}
