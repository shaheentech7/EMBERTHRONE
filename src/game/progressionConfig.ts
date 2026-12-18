export const SEASON_DURATION_DAYS = 60;
export const SEASON_DURATION_MS = SEASON_DURATION_DAYS * 86_400_000;
export const SEASON_MAX_LEVEL = 50;
export const SEASON_XP_PER_LEVEL = 120;
export const SEASON_PREMIUM_GEM_COST = 50;

export interface SeasonLevelDef {
  level: number;
  xpRequired: number;
  freeLabel: string;
  freeCrowns?: number;
  freeGems?: number;
  freeShards?: number;
  freeItemId?: string;
  premiumLabel: string;
  premiumCrowns?: number;
  premiumGems?: number;
  premiumShards?: number;
  premiumItemId?: string;
  rewardTitle?: string;
}

export function buildSeasonPassLevels(): SeasonLevelDef[] {
  const list: SeasonLevelDef[] = [];
  for (let lv = 1; lv <= SEASON_MAX_LEVEL; lv++) {
    const xpRequired = lv * SEASON_XP_PER_LEVEL;
    let freeCrowns = 40 + lv * 5;
    let freeGems: number | undefined;
    let freeShards: number | undefined;
    let freeItemId: string | undefined;
    let freeLabel = `${freeCrowns} Crowns`;

    if (lv % 5 === 0) {
      freeGems = 4 + Math.floor(lv / 10) * 2;
      freeLabel = `${freeCrowns} Crowns + ${freeGems} Gems`;
    }
    if (lv === 10) {
      freeItemId = 'pose_knight_salute';
      freeLabel = 'Heroic Salute Emote';
    } else if (lv === 25) {
      freeItemId = 'cape_crimson_drake';
      freeLabel = 'Crimson Drake Mantle';
    } else if (lv === 40) {
      freeItemId = 'skin_gilded_hall';
      freeLabel = 'Gilded Hall Facade';
    } else if (lv === 50) {
      freeItemId = 'set_phoenix_crown';
      freeGems = 20;
      freeLabel = 'Phoenix Sun-Crest + 20 Gems';
    }

    let premiumCrowns = 65 + lv * 8;
    let premiumGems: number | undefined = lv % 4 === 0 ? 6 : undefined;
    let premiumShards: number | undefined = lv % 5 === 0 ? 20 : undefined;
    let premiumItemId: string | undefined;
    let rewardTitle: string | undefined;
    let premiumLabel = `${premiumCrowns} Crowns${premiumGems ? ` + ${premiumGems} Gems` : ''}`;

    if (lv === 1) {
      premiumItemId = 'pet_wolf_pup';
      premiumLabel = 'Ember Wolf Pup Companion';
    } else if (lv === 15) {
      premiumItemId = 'mount_forest_deer';
      premiumLabel = 'Gilded Forest Stag Mount';
    } else if (lv === 30) {
      premiumItemId = 'wpn_sunreach_scimitar';
      premiumLabel = 'Sunfire Scimitar';
    } else if (lv === 45) {
      premiumItemId = 'set_phoenix_wings';
      premiumLabel = 'Ashen Phoenix Wings';
    } else if (lv === 50) {
      premiumItemId = 'set_phoenix_armour';
      premiumGems = 35;
      rewardTitle = 'Sovereign Phoenix';
      premiumLabel = 'Sovereign Phoenix Set + Title';
    }

    list.push({
      level: lv,
      xpRequired,
      freeLabel,
      freeCrowns,
      freeGems,
      freeShards,
      freeItemId,
      premiumLabel,
      premiumCrowns,
      premiumGems,
      premiumShards,
      premiumItemId,
      rewardTitle,
    });
  }
  return list;
}

export const SEASON_PASS_LEVELS: SeasonLevelDef[] = buildSeasonPassLevels();

export function getSeasonPassLevel(xp: number): number {
  return Math.min(SEASON_MAX_LEVEL, Math.max(1, Math.floor(Math.max(0, xp) / SEASON_XP_PER_LEVEL) + 1));
}

// ---- B) Daily & Weekly Quests + Streaks ----
export interface QuestDef {
  id: string;
  cadence: 'daily' | 'weekly';
  title: string;
  description: string;
  statEvent: 'collect' | 'train' | 'battle_win' | 'build_upgrade' | 'conquest' | 'eclipse' | 'companion_care';
  target: number;
  rewardCrowns: number;
  rewardGems: number;
  rewardShards?: number;
  passXp: number;
}

export const DAILY_QUESTS: QuestDef[] = [
  {
    id: 'dq_gather',
    cadence: 'daily',
    title: 'Busy Harvest',
    description: 'Collect resources from 5 buildings in your valley.',
    statEvent: 'collect',
    target: 5,
    rewardCrowns: 90,
    rewardGems: 2,
    passXp: 80,
  },
  {
    id: 'dq_train',
    cadence: 'daily',
    title: 'Muster the Guard',
    description: 'Train 3 troops at your Barracks or Stable.',
    statEvent: 'train',
    target: 3,
    rewardCrowns: 110,
    rewardGems: 2,
    passXp: 90,
  },
  {
    id: 'dq_battle',
    cadence: 'daily',
    title: 'Frontier Victory',
    description: 'Win 1 battle (Lair, Conquest, Defense, or Eclipse).',
    statEvent: 'battle_win',
    target: 1,
    rewardCrowns: 140,
    rewardGems: 4,
    passXp: 120,
  },
];

export const WEEKLY_QUESTS: QuestDef[] = [
  {
    id: 'wq_build',
    cadence: 'weekly',
    title: 'Royal Architect',
    description: 'Build or upgrade 4 structures in your realm.',
    statEvent: 'build_upgrade',
    target: 4,
    rewardCrowns: 340,
    rewardGems: 8,
    passXp: 240,
  },
  {
    id: 'wq_wins',
    cadence: 'weekly',
    title: 'Battlefield Tactician',
    description: 'Win 5 battles across the World Map or Eclipse.',
    statEvent: 'battle_win',
    target: 5,
    rewardCrowns: 460,
    rewardGems: 12,
    passXp: 320,
  },
  {
    id: 'wq_conquest',
    cadence: 'weekly',
    title: 'Realm Conqueror',
    description: 'Conquer Ironhold or Sunreach in Campaign mode.',
    statEvent: 'conquest',
    target: 1,
    rewardCrowns: 550,
    rewardGems: 15,
    passXp: 360,
  },
  {
    id: 'wq_eclipse',
    cadence: 'weekly',
    title: 'Beacon Keeper',
    description: 'Contribute 3 times to The Ember Eclipse.',
    statEvent: 'eclipse',
    target: 3,
    rewardCrowns: 380,
    rewardGems: 8,
    rewardShards: 45,
    passXp: 260,
  },
  {
    id: 'wq_companion',
    cadence: 'weekly',
    title: 'Trusted Bond',
    description: 'Feed or play with your Companions 4 times.',
    statEvent: 'companion_care',
    target: 4,
    rewardCrowns: 280,
    rewardGems: 7,
    passXp: 200,
  },
];

export function getServerUtcDayKey(nowMs: number): string {
  return new Date(nowMs).toISOString().slice(0, 10);
}

export function getServerUtcWeekKey(nowMs: number): string {
  const d = new Date(nowMs);
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dayNum = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((target.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${target.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getQuestStreakBonusMultiplier(streak: number): number {
  return Number((1 + Math.min(0.5, Math.max(0, streak) * 0.1)).toFixed(2));
}

// ---- C) Group Wars (2-Day Clan Wars) ----
export const WAR_PREP_DURATION_MS = 24 * 3600_000;
export const WAR_BATTLE_DURATION_MS = 24 * 3600_000;
export const WAR_TOTAL_DURATION_MS = WAR_PREP_DURATION_MS + WAR_BATTLE_DURATION_MS;
export const WAR_MAX_ATTACKS_PER_MEMBER = 2;

export function computeMemberWarPower(empireLevel: number, wins: number, conquests: number): number {
  return Math.round(100 + empireLevel * 85 + wins * 12 + conquests * 45);
}

export function simulateWarAttackOutcome(
  attackerPower: number,
  targetPower: number,
  rollPercent = 50,
): { stars: 1 | 2 | 3; destruction: number } {
  const ratio = attackerPower / Math.max(100, targetPower);
  const jitter = ((rollPercent % 21) - 10) * 1.2;
  const destruction = Math.max(35, Math.min(100, Math.round(58 * ratio + jitter)));
  const stars: 1 | 2 | 3 = destruction >= 92 ? 3 : destruction >= 68 ? 2 : 1;
  return { stars, destruction };
}

export function getWarChestReward(won: boolean): { crowns: number; gems: number; passXp: number } {
  return won
    ? { crowns: 450, gems: 15, passXp: 240 }
    : { crowns: 180, gems: 5, passXp: 110 };
}

// ---- D) Companions & Mounts ----
export interface CompanionDef {
  id: string;
  kind: 'pet' | 'mount';
  name: string;
  perkLabel: string;
  maxLevel: number;
  lore: string;
}

export const COMPANION_DEFS: CompanionDef[] = [
  { id: 'pet_wolf_pup', kind: 'pet', name: 'Ember Wolf Pup', perkLabel: '+15% Tribute Chest Radius', maxLevel: 10, lore: 'Loyal hound raised beside the valley hearth.' },
  { id: 'pet_eagle', kind: 'pet', name: 'Skyhawk Eagle', perkLabel: '+1 World Scout Vision Tile', maxLevel: 10, lore: 'Circles high above clouds to spot hidden ruins.' },
  { id: 'pet_fox', kind: 'pet', name: 'Saffron Fox', perkLabel: '+5% Farm Harvest Speed', maxLevel: 10, lore: 'A clever golden-tailed helper in the orchards.' },
  { id: 'pet_baby_dragon', kind: 'pet', name: 'Cinder Drake', perkLabel: '+5% Forge & Quarry Output', maxLevel: 10, lore: 'Keeps the castle smithy embers glowing.' },
  { id: 'pet_owl', kind: 'pet', name: 'Starlight Owl', perkLabel: '+5% Research & XP Gain', maxLevel: 10, lore: 'Watches silently through twilight patrols.' },
  { id: 'pet_golem', kind: 'pet', name: 'Pebble Golem', perkLabel: '+5% Quarry Stone Yield', maxLevel: 10, lore: 'A cheerful runic stone sprite.' },
  { id: 'mount_royal_horse', kind: 'mount', name: 'Royal Warhorse', perkLabel: '+35% Base Exploration Speed', maxLevel: 10, lore: 'Swift barded charger for noble rulers.' },
  { id: 'mount_forest_deer', kind: 'mount', name: 'Forest Stag', perkLabel: '+40% Forest Trail Speed', maxLevel: 10, lore: 'Antlered steed crowned with autumn leaves.' },
  { id: 'mount_war_boar', kind: 'mount', name: 'Ironclad Boar', perkLabel: '+35% Mountain Path Speed', maxLevel: 10, lore: 'Unstoppable tusked mount of the northern ridge.' },
];

export const COMPANION_FEED_XP = 35;
export const COMPANION_PLAY_XP = 45;
export const COMPANION_ACTION_COOLDOWN_MS = 10_000;

export function getCompanionLevelFromXp(xp: number): number {
  return Math.min(10, Math.max(1, Math.floor(Math.max(0, xp) / 100) + 1));
}

// ---- E) Achievements (64 >= 60), Titles & Mastery ----
export type AchievementCategory =
  | 'Builder'
  | 'Warrior'
  | 'Explorer'
  | 'Monster Hunter'
  | 'Social'
  | 'Collector';

export interface AchievementDef {
  id: string;
  category: AchievementCategory;
  title: string;
  description: string;
  statKey: string;
  target: number;
  rewardCrowns: number;
  rewardGems: number;
  masteryXp: number;
  rewardTitle?: string;
}

const CAT_SEEDS: Array<{
  category: AchievementCategory;
  statKey: string;
  verb: string;
  targets: number[];
  titles: string[];
}> = [
  {
    category: 'Builder',
    statKey: 'builds',
    verb: 'Place or upgrade buildings',
    targets: [1, 3, 5, 8, 12, 18, 25, 35, 50, 75, 100],
    titles: ['Hammer Hand', 'Timber Framer', 'Stone Mason', 'Town Planner', 'Guild Foreman', 'Master Mason', 'Bastion Builder', 'Castle Wright', 'Citadel Architect', 'Royal Designer', 'Grand Architect'],
  },
  {
    category: 'Warrior',
    statKey: 'wins',
    verb: 'Win battles across the realm',
    targets: [1, 3, 5, 10, 15, 25, 40, 60, 80, 100, 150],
    titles: ['First Blood', 'Shieldbearer', 'Blade Captain', 'Siege Sergeant', 'Vanguard Knight', 'Gatebreaker', 'Banner Champion', 'Warlord', 'High Marshal', 'Conqueror', 'Undefeated Regent'],
  },
  {
    category: 'Explorer',
    statKey: 'scouts',
    verb: 'Scout nodes & gather world loot',
    targets: [1, 2, 4, 6, 10, 14, 20, 28, 36, 48],
    titles: ['Trailblazer', 'Mist Watcher', 'Ruins Seeker', 'Pathfinder', 'Ridge Runner', 'Cartographer', 'Horizon Walker', 'Realm Surveyor', 'Outrider Ace', 'Master Explorer'],
  },
  {
    category: 'Monster Hunter',
    statKey: 'monsters',
    verb: 'Defeat corrupted monsters & lairs',
    targets: [1, 3, 6, 10, 16, 24, 35, 50, 70, 95],
    titles: ['Goblin Bane', 'Lair Cleaner', 'Troll Slayer', 'Frost Stalker', 'Wyrm Dodger', 'Ember Hunter', 'Beast Tracker', 'Ash Vanquisher', 'Titan Challenger', 'Apex Hunter'],
  },
  {
    category: 'Social',
    statKey: 'social',
    verb: 'Share photos, join groups, fight wars, or send gifts',
    targets: [1, 2, 4, 6, 9, 12, 16, 20, 26, 32, 40],
    titles: ['Friendly Herald', 'Tavern Guest', 'Alliance Envoy', 'Feast Host', 'Clan Tactician', 'War Banneret', 'Royal Chronicler', 'Guild Patron', 'Realm Diplomat', 'Grand Herald', 'Beloved Sovereign'],
  },
  {
    category: 'Collector',
    statKey: 'items',
    verb: 'Unlock Store cosmetics, companions, & event items',
    targets: [1, 3, 6, 10, 15, 20, 28, 36, 45, 55, 65],
    titles: ['Keepsake Finder', 'Wardrobe Novice', 'Crest Keeper', 'Armoury Curator', 'Fashion Noble', 'Set Collector', 'Gilded Patron', 'Mythic Keeper', 'Vault Regent', 'Grand Curator', 'Crown Collector'],
  },
];

export const ACHIEVEMENTS_CATALOG: AchievementDef[] = CAT_SEEDS.flatMap((seed) =>
  seed.targets.map((target, idx) => ({
    id: `ach_${seed.category.toLowerCase().replace(/\s+/g, '_')}_${idx + 1}`,
    category: seed.category,
    title: seed.titles[idx],
    description: `${seed.verb} (${target}x)`,
    statKey: seed.statKey,
    target,
    rewardCrowns: 40 + idx * 35,
    rewardGems: idx % 2 === 1 ? 2 + Math.floor(idx / 2) : 1,
    masteryXp: 25 + idx * 15,
    rewardTitle: idx === seed.targets.length - 1 ? seed.titles[idx] : undefined,
  })),
);

export function getMasteryTier(masteryXp: number): { name: string; level: number; nextXp: number } {
  const level = Math.floor(Math.max(0, masteryXp) / 150) + 1;
  const name =
    level >= 20 ? 'Sovereign' : level >= 14 ? 'Obsidian' : level >= 9 ? 'Gold' : level >= 4 ? 'Silver' : 'Bronze';
  return { name, level, nextXp: level * 150 };
}

// ---- F) Photo Mode & Emotes ----
export const PHOTO_FILTERS = [
  { id: 'none', label: 'Natural', cssFilter: 'none' },
  { id: 'golden', label: 'Golden Hour', cssFilter: 'sepia(0.25) saturate(1.35) brightness(1.06)' },
  { id: 'sepia', label: 'Royal Parchment', cssFilter: 'sepia(0.72) contrast(1.08)' },
  { id: 'night', label: 'Moonlit Shadow', cssFilter: 'brightness(0.78) contrast(1.18) hue-rotate(195deg) saturate(0.85)' },
  { id: 'vibrant', label: 'Ember Vivid', cssFilter: 'saturate(1.5) contrast(1.12)' },
] as const;

export const PHOTO_FRAMES = [
  { id: 'none', label: 'No Frame' },
  { id: 'gold', label: 'Royal Gold' },
  { id: 'parchment', label: 'Parchment Border' },
] as const;

export const PHOTO_STICKERS = [
  '',
  'Emberthrone',
  'For the Crown!',
  'Ember Eclipse',
  'Valley Hearth',
] as const;

export function canSharePhotoToFeed(ageGroup?: string): boolean {
  return ageGroup !== 'under13';
}
