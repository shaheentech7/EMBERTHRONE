import type { ResourceType } from './config';

// =========================================================
// A) RESEARCH TREE (4 Branches x 4 Tiers = 16 Technologies)
// =========================================================
export type ResearchBranchId = 'economy' | 'military' | 'defense' | 'magic';

export interface ResearchTechDef {
  id: string;
  branch: ResearchBranchId;
  tier: 1 | 2 | 3 | 4;
  name: string;
  effectLabel: string;
  cost: Partial<Record<ResourceType, number>>;
  durationSec: number;
  requiresLibraryLv: 1 | 2 | 3;
  prereqId?: string;
  bonuses: {
    gatherRatePct?: number;
    storageCapFlat?: number;
    unitDamagePct?: number;
    unitSpeedPct?: number;
    buildingHpPct?: number;
    towerDamagePct?: number;
    heroPowerPct?: number;
    heroCooldownPct?: number;
  };
}

export const RESEARCH_BRANCH_META: Record<
  ResearchBranchId,
  { label: string; color: string; iconId: 'farming' | 'warfare' | 'engineering' | 'magic' }
> = {
  economy: { label: 'Economy', color: '#8ae870', iconId: 'farming' },
  military: { label: 'Military', color: '#ff8a6b', iconId: 'warfare' },
  defense: { label: 'Defense', color: '#f0c265', iconId: 'engineering' },
  magic: { label: 'Magic', color: '#c78eff', iconId: 'magic' },
};

export const RESEARCH_TREE: ResearchTechDef[] = [
  // Economy Branch
  {
    id: 'eco_t1_irrigation',
    branch: 'economy',
    tier: 1,
    name: 'River Irrigation',
    effectLabel: '+15% Resource Production',
    cost: { food: 80, wood: 60 },
    durationSec: 20,
    requiresLibraryLv: 1,
    bonuses: { gatherRatePct: 15 },
  },
  {
    id: 'eco_t2_granaries',
    branch: 'economy',
    tier: 2,
    name: 'Reinforced Granaries',
    effectLabel: '+350 Storage Cap & +10% Yield',
    cost: { wood: 140, stone: 100 },
    durationSec: 35,
    requiresLibraryLv: 1,
    prereqId: 'eco_t1_irrigation',
    bonuses: { gatherRatePct: 10, storageCapFlat: 350 },
  },
  {
    id: 'eco_t3_guilds',
    branch: 'economy',
    tier: 3,
    name: 'Artisan Guilds',
    effectLabel: '+20% Resource Production',
    cost: { wood: 220, gold: 160 },
    durationSec: 50,
    requiresLibraryLv: 2,
    prereqId: 'eco_t2_granaries',
    bonuses: { gatherRatePct: 20 },
  },
  {
    id: 'eco_t4_royal_mint',
    branch: 'economy',
    tier: 4,
    name: 'Royal Mint',
    effectLabel: '+25% Yield & +650 Storage Cap',
    cost: { stone: 300, gold: 320 },
    durationSec: 70,
    requiresLibraryLv: 3,
    prereqId: 'eco_t3_guilds',
    bonuses: { gatherRatePct: 25, storageCapFlat: 650 },
  },

  // Military Branch
  {
    id: 'mil_t1_drills',
    branch: 'military',
    tier: 1,
    name: 'Barracks Drills',
    effectLabel: '+12% All Troop Damage',
    cost: { food: 90, gold: 70 },
    durationSec: 20,
    requiresLibraryLv: 1,
    bonuses: { unitDamagePct: 12 },
  },
  {
    id: 'mil_t2_march',
    branch: 'military',
    tier: 2,
    name: 'Forced March Boots',
    effectLabel: '+15% Troop Move Speed',
    cost: { food: 150, wood: 110, gold: 90 },
    durationSec: 35,
    requiresLibraryLv: 1,
    prereqId: 'mil_t1_drills',
    bonuses: { unitSpeedPct: 15 },
  },
  {
    id: 'mil_t3_fletching',
    branch: 'military',
    tier: 3,
    name: 'Tempered Warheads',
    effectLabel: '+18% All Troop Damage',
    cost: { wood: 210, stone: 150, gold: 200 },
    durationSec: 55,
    requiresLibraryLv: 2,
    prereqId: 'mil_t2_march',
    bonuses: { unitDamagePct: 18 },
  },
  {
    id: 'mil_t4_vanguard',
    branch: 'military',
    tier: 4,
    name: 'Grand Vanguard Tactics',
    effectLabel: '+20% Damage & +10% Speed',
    cost: { food: 320, gold: 360 },
    durationSec: 75,
    requiresLibraryLv: 3,
    prereqId: 'mil_t3_fletching',
    bonuses: { unitDamagePct: 20, unitSpeedPct: 10 },
  },

  // Defense Branch
  {
    id: 'def_t1_mortar',
    branch: 'defense',
    tier: 1,
    name: 'Hardened Mortar',
    effectLabel: '+15% Building & Wall HP',
    cost: { stone: 100, wood: 60 },
    durationSec: 20,
    requiresLibraryLv: 1,
    bonuses: { buildingHpPct: 15 },
  },
  {
    id: 'def_t2_watch',
    branch: 'defense',
    tier: 2,
    name: 'Elevated Parapets',
    effectLabel: '+20% Watch & Fire Tower Damage',
    cost: { wood: 150, stone: 160 },
    durationSec: 35,
    requiresLibraryLv: 1,
    prereqId: 'def_t1_mortar',
    bonuses: { towerDamagePct: 20 },
  },
  {
    id: 'def_t3_fireproof',
    branch: 'defense',
    tier: 3,
    name: 'Slate & Clay Shingles',
    effectLabel: '+20% Building HP (Halves Wildfire Risk)',
    cost: { stone: 240, gold: 150 },
    durationSec: 55,
    requiresLibraryLv: 2,
    prereqId: 'def_t2_watch',
    bonuses: { buildingHpPct: 20 },
  },
  {
    id: 'def_t4_bastion',
    branch: 'defense',
    tier: 4,
    name: 'Bastion Engineering',
    effectLabel: '+25% HP & +25% Tower Damage',
    cost: { stone: 360, gold: 280 },
    durationSec: 75,
    requiresLibraryLv: 3,
    prereqId: 'def_t3_fireproof',
    bonuses: { buildingHpPct: 25, towerDamagePct: 25 },
  },

  // Magic Branch
  {
    id: 'mag_t1_scrolls',
    branch: 'magic',
    tier: 1,
    name: 'Ember Calligraphy',
    effectLabel: '+15% Hero Power & Faster Recovery',
    cost: { food: 70, gold: 100 },
    durationSec: 25,
    requiresLibraryLv: 1,
    bonuses: { heroPowerPct: 15, heroCooldownPct: 10 },
  },
  {
    id: 'mag_t2_focus',
    branch: 'magic',
    tier: 2,
    name: 'Runic Focus Stones',
    effectLabel: '-15% Hero Ability Cooldown',
    cost: { stone: 130, gold: 170 },
    durationSec: 40,
    requiresLibraryLv: 2,
    prereqId: 'mag_t1_scrolls',
    bonuses: { heroCooldownPct: 15 },
  },
  {
    id: 'mag_t3_ember_ward',
    branch: 'magic',
    tier: 3,
    name: 'Phoenix Aura',
    effectLabel: '+25% Hero Attack & Ability Power',
    cost: { wood: 180, gold: 260 },
    durationSec: 55,
    requiresLibraryLv: 2,
    prereqId: 'mag_t2_focus',
    bonuses: { heroPowerPct: 25 },
  },
  {
    id: 'mag_t4_archmage',
    branch: 'magic',
    tier: 4,
    name: 'Crown Arcane Mastery',
    effectLabel: '+30% Hero Power & -15% Cooldown',
    cost: { stone: 280, gold: 400 },
    durationSec: 80,
    requiresLibraryLv: 3,
    prereqId: 'mag_t3_ember_ward',
    bonuses: { heroPowerPct: 30, heroCooldownPct: 15 },
  },
];

export interface ResearchBonusSummary {
  gatherRateMult: number;
  storageCapBonus: number;
  unitDamageMult: number;
  unitSpeedMult: number;
  buildingHpMult: number;
  towerDamageMult: number;
  heroPowerMult: number;
  heroCooldownMult: number;
}

export function computeResearchBonuses(completedIds: string[]): ResearchBonusSummary {
  let gatherPct = 0;
  let storageCapBonus = 0;
  let unitDmgPct = 0;
  let unitSpeedPct = 0;
  let bldHpPct = 0;
  let towerDmgPct = 0;
  let heroPowerPct = 0;
  let heroCdPct = 0;

  const doneSet = new Set(completedIds);
  for (const tech of RESEARCH_TREE) {
    if (!doneSet.has(tech.id)) continue;
    gatherPct += tech.bonuses.gatherRatePct ?? 0;
    storageCapBonus += tech.bonuses.storageCapFlat ?? 0;
    unitDmgPct += tech.bonuses.unitDamagePct ?? 0;
    unitSpeedPct += tech.bonuses.unitSpeedPct ?? 0;
    bldHpPct += tech.bonuses.buildingHpPct ?? 0;
    towerDmgPct += tech.bonuses.towerDamagePct ?? 0;
    heroPowerPct += tech.bonuses.heroPowerPct ?? 0;
    heroCdPct += tech.bonuses.heroCooldownPct ?? 0;
  }

  return {
    gatherRateMult: 1 + gatherPct / 100,
    storageCapBonus,
    unitDamageMult: 1 + unitDmgPct / 100,
    unitSpeedMult: 1 + unitSpeedPct / 100,
    buildingHpMult: 1 + bldHpPct / 100,
    towerDamageMult: 1 + towerDmgPct / 100,
    heroPowerMult: 1 + heroPowerPct / 100,
    heroCooldownMult: Math.max(0.45, 1 - heroCdPct / 100),
  };
}

// =========================================================
// B) TRADE CARAVANS & ROUTES
// =========================================================
export type TradeRouteId = 'river_ferry' | 'ironhold_road' | 'sunreach_trail' | 'frost_pass';

export interface TradeRouteDef {
  id: TradeRouteId;
  name: string;
  destination: string;
  durationSec: number;
  sendResource: ResourceType;
  sendAmount: number;
  rewardResource: ResourceType;
  baseProfit: number;
  baseRiskPct: number;
  escortRiskPct: number;
  escortGoldCost: number;
  minEmpireLevel: number;
  waypoints: Array<{ col: number; row: number }>;
}

export const TRADE_ROUTES: TradeRouteDef[] = [
  {
    id: 'river_ferry',
    name: 'River Ferry Crossing',
    destination: 'Timberholm Post',
    durationSec: 25,
    sendResource: 'food',
    sendAmount: 80,
    rewardResource: 'gold',
    baseProfit: 115,
    baseRiskPct: 12,
    escortRiskPct: 0,
    escortGoldCost: 20,
    minEmpireLevel: 1,
    waypoints: [
      { col: 7, row: 20 },
      { col: 15, row: 17 },
      { col: 21, row: 14 },
    ],
  },
  {
    id: 'ironhold_road',
    name: 'Ironhold Mason Road',
    destination: 'Ironhold Gate',
    durationSec: 35,
    sendResource: 'wood',
    sendAmount: 100,
    rewardResource: 'stone',
    baseProfit: 150,
    baseRiskPct: 24,
    escortRiskPct: 4,
    escortGoldCost: 30,
    minEmpireLevel: 2,
    waypoints: [
      { col: 7, row: 20 },
      { col: 20, row: 15 },
      { col: 34, row: 11 },
      { col: 44, row: 6 },
    ],
  },
  {
    id: 'sunreach_trail',
    name: 'Sunreach Spice Trail',
    destination: 'Sunreach Oasis',
    durationSec: 45,
    sendResource: 'stone',
    sendAmount: 110,
    rewardResource: 'gold',
    baseProfit: 195,
    baseRiskPct: 32,
    escortRiskPct: 6,
    escortGoldCost: 40,
    minEmpireLevel: 3,
    waypoints: [
      { col: 7, row: 20 },
      { col: 24, row: 20 },
      { col: 39, row: 19 },
      { col: 47, row: 17 },
    ],
  },
  {
    id: 'frost_pass',
    name: 'Frostspire Summit Run',
    destination: 'Frostspire Hall',
    durationSec: 50,
    sendResource: 'gold',
    sendAmount: 100,
    rewardResource: 'food',
    baseProfit: 240,
    baseRiskPct: 36,
    escortRiskPct: 8,
    escortGoldCost: 45,
    minEmpireLevel: 3,
    waypoints: [
      { col: 7, row: 20 },
      { col: 16, row: 10 },
      { col: 28, row: 5 },
      { col: 40, row: 3 },
    ],
  },
];

export function computeCaravanReturn(
  route: TradeRouteDef,
  options: { escorted: boolean; tradePactBonus: boolean; merchantBonus: boolean; rngValue: number },
): { ambushed: boolean; payout: number } {
  const risk = options.escorted ? route.escortRiskPct : route.baseRiskPct;
  const ambushed = options.rngValue * 100 < risk;
  let mult = 1;
  if (options.tradePactBonus) mult += 0.35;
  if (options.merchantBonus) mult += 0.25;
  const raw = Math.round(route.baseProfit * mult);
  return {
    ambushed,
    payout: ambushed ? Math.round(raw * 0.45) : raw,
  };
}

// =========================================================
// C) DIPLOMACY (3 Empires, Peace Treaties, Trade Pacts, Gifts)
// =========================================================
export type DiplomaticFactionId = 'ironhold' | 'sunreach' | 'frostspire';

export interface DiplomaticFactionConfig {
  id: DiplomaticFactionId;
  name: string;
  rulerName: string;
  personality: string;
  initialRelation: number;
  giftGoldCost: number;
  giftRelationGain: number;
  peaceMinRelation: number;
  tradeMinRelation: number;
  allyMinRelation: number;
  dialogue: {
    hostile: string;
    neutral: string;
    friendly: string;
    ally: string;
  };
}

export const DIPLOMACY_FACTIONS: Record<DiplomaticFactionId, DiplomaticFactionConfig> = {
  ironhold: {
    id: 'ironhold',
    name: 'Ironhold Bastion',
    rulerName: 'Lord Cassian',
    personality: 'Proud & Defensive',
    initialRelation: 34,
    giftGoldCost: 110,
    giftRelationGain: 18,
    peaceMinRelation: 45,
    tradeMinRelation: 60,
    allyMinRelation: 80,
    dialogue: {
      hostile: 'Stay clear of our walls, upstart valley!',
      neutral: 'Stone speaks louder than idle promises.',
      friendly: 'Your builders show real discipline. Trade flows.',
      ally: 'Ironhold banners march whenever Emberthrone calls!',
    },
  },
  sunreach: {
    id: 'sunreach',
    name: 'Sunreach Sultanate',
    rulerName: 'Sultana Zahra',
    personality: 'Cunning & Mercantile',
    initialRelation: 40,
    giftGoldCost: 120,
    giftRelationGain: 20,
    peaceMinRelation: 45,
    tradeMinRelation: 58,
    allyMinRelation: 78,
    dialogue: {
      hostile: 'The desert swallows greedy conquerors.',
      neutral: 'Gold buys more doors than battering rams.',
      friendly: 'Our spice caravans welcome your banner.',
      ally: 'Together, dune and hearth command the frontier!',
    },
  },
  frostspire: {
    id: 'frostspire',
    name: 'Frostspire Hold',
    rulerName: 'Jarl Astrid',
    personality: 'Stoic & Honorable',
    initialRelation: 48,
    giftGoldCost: 100,
    giftRelationGain: 16,
    peaceMinRelation: 45,
    tradeMinRelation: 60,
    allyMinRelation: 80,
    dialogue: {
      hostile: 'Break an oath in the north and ice remembers.',
      neutral: 'Keep your fires lit and your word true.',
      friendly: 'Clean steel and honest trade warm the pass.',
      ally: 'Our shields stand beside your northern gates!',
    },
  },
};

export function getDiplomacyStandingLabel(relation: number): 'Hostile' | 'Neutral' | 'Friendly' | 'Ally' {
  if (relation < 30) return 'Hostile';
  if (relation < 60) return 'Neutral';
  if (relation < 80) return 'Friendly';
  return 'Ally';
}

// =========================================================
// D) WEATHER & NATURAL DISASTERS
// =========================================================
export type WeatherEventId =
  | 'clear'
  | 'storm'
  | 'drought'
  | 'wildfire'
  | 'flood'
  | 'bountiful_harvest'
  | 'wandering_merchant';

export interface WeatherEventDef {
  id: WeatherEventId;
  name: string;
  isHazard: boolean;
  isBeneficial: boolean;
  durationSec: number;
  shortEffect: string;
  gatherMultiplier: number;
  iconId: WeatherEventId;
}

export const WEATHER_EVENTS: Record<WeatherEventId, WeatherEventDef> = {
  clear: {
    id: 'clear',
    name: 'Clear Skies',
    isHazard: false,
    isBeneficial: false,
    durationSec: 75,
    shortEffect: 'Balanced valley weather',
    gatherMultiplier: 1.0,
    iconId: 'clear',
  },
  storm: {
    id: 'storm',
    name: 'Thunderstorm',
    isHazard: true,
    isBeneficial: false,
    durationSec: 45,
    shortEffect: 'Lightning & heavy rain; fills Wells',
    gatherMultiplier: 0.9,
    iconId: 'storm',
  },
  drought: {
    id: 'drought',
    name: 'Dry Drought',
    isHazard: true,
    isBeneficial: false,
    durationSec: 50,
    shortEffect: '-30% Farm food (Wells prevent penalty)',
    gatherMultiplier: 0.7,
    iconId: 'drought',
  },
  wildfire: {
    id: 'wildfire',
    name: 'Brush Wildfire',
    isHazard: true,
    isBeneficial: false,
    durationSec: 40,
    shortEffect: 'Scorches wooden roofs (Fire Tower & Well put it out)',
    gatherMultiplier: 0.95,
    iconId: 'wildfire',
  },
  flood: {
    id: 'flood',
    name: 'River Swell',
    isHazard: true,
    isBeneficial: false,
    durationSec: 45,
    shortEffect: 'Slows marching ground troops slightly',
    gatherMultiplier: 0.95,
    iconId: 'flood',
  },
  bountiful_harvest: {
    id: 'bountiful_harvest',
    name: 'Bountiful Harvest',
    isHazard: false,
    isBeneficial: true,
    durationSec: 60,
    shortEffect: '+50% Farm & Timber output!',
    gatherMultiplier: 1.5,
    iconId: 'bountiful_harvest',
  },
  wandering_merchant: {
    id: 'wandering_merchant',
    name: 'Wandering Merchant',
    isHazard: false,
    isBeneficial: true,
    durationSec: 60,
    shortEffect: '+25% Caravan profits & Market bonus!',
    gatherMultiplier: 1.15,
    iconId: 'wandering_merchant',
  },
};

export const DISASTER_ROTATION_ORDER: WeatherEventId[] = [
  'clear',
  'bountiful_harvest',
  'storm',
  'clear',
  'wandering_merchant',
  'drought',
  'clear',
  'wildfire',
  'flood',
];

// =========================================================
// G) TIMED EXPEDITIONS & TREASURE MAPS (Step 6 Ready Config)
// =========================================================
export interface ExpeditionDef {
  id: string;
  name: string;
  durationSec: number;
  minArmyCount: number;
  requiresHero: boolean;
  rewardGold: number;
  rewardCores: number;
  rewardCrowns: number;
  rewardFood: number;
  description: string;
}

export const EXPEDITIONS: ExpeditionDef[] = [
  {
    id: 'exp_scouting_ridge',
    name: 'Pinewatch Ridge Patrol',
    durationSec: 1800, // 30 minutes
    minArmyCount: 3,
    requiresHero: false,
    rewardGold: 180,
    rewardCores: 1,
    rewardCrowns: 25,
    rewardFood: 140,
    description: '30m swift patrol along the northern pines.',
  },
  {
    id: 'exp_sunken_vault',
    name: 'Sunken Vault Salvage',
    durationSec: 7200, // 2 hours
    minArmyCount: 6,
    requiresHero: false,
    rewardGold: 380,
    rewardCores: 2,
    rewardCrowns: 55,
    rewardFood: 260,
    description: '2h dive into ancient stone vaults.',
  },
  {
    id: 'exp_canyon_relics',
    name: 'Red Canyon Relic Hunt',
    durationSec: 14400, // 4 hours
    minArmyCount: 8,
    requiresHero: true,
    rewardGold: 620,
    rewardCores: 3,
    rewardCrowns: 95,
    rewardFood: 400,
    description: '4h heroic march across crimson dunes.',
  },
  {
    id: 'exp_crown_crusade',
    name: 'Frostpeak Citadel March',
    durationSec: 28800, // 8 hours
    minArmyCount: 12,
    requiresHero: true,
    rewardGold: 1100,
    rewardCores: 5,
    rewardCrowns: 160,
    rewardFood: 750,
    description: '8h grand expedition bringing rare treasure.',
  },
];

// =========================================================
// E & F) UNDER-13 SAFE PRESET TITLES FOR BLUEPRINTS & REPLAYS
// =========================================================
export const SAFE_BLUEPRINT_TITLES = [
  'Royal Citadel Keep',
  'Ring Wall Fortress',
  'Green Valley Farms',
  'Twin Tower Gate',
  'Merchant Hub Layout',
  'Castle Defense Core',
];

export const SAFE_REPLAY_TITLES = [
  'Swift Siege Victory',
  'Hero Stand Highlights',
  'Clean Tower Rush',
  'Night Raid Breakthrough',
  'Close Defense Clutch',
];
