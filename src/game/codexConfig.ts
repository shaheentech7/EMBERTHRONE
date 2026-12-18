import {
  BUILDINGS,
  BuildingType,
  ENEMIES,
  HEROES,
  UNITS,
  WAR_STRATEGIES,
} from './config.ts';
import type { ThumbnailTarget } from './thumbnails3d.ts';

export type CodexTabId =
  | 'buildings'
  | 'units'
  | 'heroes'
  | 'monsters'
  | 'empires'
  | 'resources'
  | 'strategies'
  | 'items'
  | 'companions'
  | 'events';

export interface CodexStatBar {
  label: string;
  value: number;
  max: number;
  unit?: string;
  color: string;
}

export interface CodexCounterRef {
  label: string;
  category:
    | 'unit'
    | 'building'
    | 'hero'
    | 'monster'
    | 'resource'
    | 'currency'
    | 'disaster'
    | 'strategy'
    | 'event';
  id: string;
}

export interface CodexEntryDef {
  id: string;
  tab: CodexTabId;
  title: string;
  subtitle: string;
  summary: string;
  unlockHint: string;
  unlockedByDefault: boolean;
  iconCategory:
    | 'building'
    | 'unit'
    | 'hero'
    | 'monster'
    | 'companion'
    | 'mount'
    | 'resource'
    | 'currency'
    | 'strategy'
    | 'event'
    | 'status'
    | 'store_cat'
    | 'rank'
    | 'disaster';
  iconId: string;
  preview3d?: ThumbnailTarget;
  stats: CodexStatBar[];
  strongAgainst: CodexCounterRef[];
  weakAgainst: CodexCounterRef[];
  unlocks: string[];
}

export interface CodexTabDef {
  id: CodexTabId;
  label: string;
  iconCategory: CodexEntryDef['iconCategory'] | 'menu';
  iconId: string;
  rewardCrowns: number;
  rewardGems: number;
  rewardTitle: string;
}

export const CODEX_TABS: CodexTabDef[] = [
  { id: 'buildings', label: 'Buildings', iconCategory: 'building', iconId: 'town_hall', rewardCrowns: 150, rewardGems: 5, rewardTitle: 'Master Architect' },
  { id: 'units', label: 'Units', iconCategory: 'unit', iconId: 'swordsman', rewardCrowns: 140, rewardGems: 5, rewardTitle: 'Marshal of the Line' },
  { id: 'heroes', label: 'Heroes', iconCategory: 'hero', iconId: 'warden', rewardCrowns: 180, rewardGems: 8, rewardTitle: 'Champion Summoner' },
  { id: 'monsters', label: 'Monsters', iconCategory: 'monster', iconId: 'troll', rewardCrowns: 200, rewardGems: 8, rewardTitle: 'Beast Bane' },
  { id: 'empires', label: 'Empires', iconCategory: 'rank', iconId: 'ironhold', rewardCrowns: 220, rewardGems: 10, rewardTitle: 'Realm Conqueror' },
  { id: 'resources', label: 'Resources', iconCategory: 'resource', iconId: 'gold', rewardCrowns: 120, rewardGems: 4, rewardTitle: 'Royal Treasurer' },
  { id: 'strategies', label: 'Strategies', iconCategory: 'strategy', iconId: 'siege', rewardCrowns: 160, rewardGems: 6, rewardTitle: 'Grand Tactician' },
  { id: 'items', label: 'Items', iconCategory: 'store_cat', iconId: 'weapons', rewardCrowns: 150, rewardGems: 6, rewardTitle: 'Armory Collector' },
  { id: 'companions', label: 'Pets & Mounts', iconCategory: 'companion', iconId: 'wolf_pup', rewardCrowns: 160, rewardGems: 6, rewardTitle: 'Beastmaster' },
  { id: 'events', label: 'Events', iconCategory: 'event', iconId: 'eclipse', rewardCrowns: 160, rewardGems: 8, rewardTitle: 'Chronicler of Ash' },
];

const BUILDING_IDS: BuildingType[] = [
  'town_hall',
  'house',
  'farm',
  'lumber_camp',
  'quarry',
  'gold_mine',
  'storehouse',
  'wall',
  'watch_tower',
  'army_camp',
  'barracks',
  'archery_range',
  'siege_workshop',
  'spy_tent',
  'hero_hall',
  'blacksmith',
  'market',
  'stable',
  'library',
  'well',
  'fire_tower',
];

export const CODEX_ENTRIES: CodexEntryDef[] = [
  // 1. BUILDINGS
  ...BUILDING_IDS.map((bId): CodexEntryDef => {
    const b = BUILDINGS[bId];
    return {
      id: `building:${bId}`,
      tab: 'buildings',
      title: b.name,
      subtitle: `${b.category.toUpperCase()} · ${b.size}×${b.size} tiles`,
      summary: b.description,
      unlockHint:
        b.minTownHallLevel <= 1
          ? 'Build this structure in your Valley to unlock its full entry.'
          : `Upgrade Town Hall to Lv ${b.minTownHallLevel} and construct ${b.name}.`,
      unlockedByDefault: bId === 'town_hall',
      iconCategory: 'building',
      iconId: bId,
      preview3d: { kind: 'building', id: bId, level: bId === 'town_hall' ? 4 : 1 },
      stats: [
        { label: 'Max HP', value: b.maxHp[b.maxHp.length - 1], max: 4000, color: '#61c970' },
        { label: 'Build Time', value: b.buildTime, max: 40, unit: 's', color: '#7cc2f2' },
        ...(b.ratePerSec
          ? [{ label: 'Yield/s', value: b.ratePerSec[b.ratePerSec.length - 1], max: 2.5, unit: '/s', color: '#f0c265' }]
          : []),
        ...(b.towerStats
          ? [{ label: 'Tower Dmg', value: b.towerStats.damage[2], max: 40, color: '#ff7d57' }]
          : []),
      ],
      strongAgainst:
        bId === 'well' || bId === 'fire_tower'
          ? [{ label: 'Wildfire & Drought', category: 'disaster', id: 'wildfire' }]
          : b.isWooden
            ? []
            : [{ label: 'Stone Resilience', category: 'building', id: bId }],
      weakAgainst: b.isWooden
        ? [{ label: 'Saboteurs & Fire', category: 'unit', id: 'saboteur' }]
        : [{ label: 'Catapults', category: 'unit', id: 'catapult' }],
      unlocks: [
        ...(b.trains ? b.trains.map((u) => `Trains ${UNITS[u].name}`) : []),
        ...(b.produces ? [`Produces ${b.produces}`] : []),
        ...(b.popCapBonus ? [`+${b.popCapBonus[b.maxLevel - 1]} Pop Cap`] : []),
        ...(b.storageBonus ? [`+${b.storageBonus[b.maxLevel - 1]} Storage`] : []),
        ...(b.armyCapBonus ? [`+${b.armyCapBonus[b.maxLevel - 1]} Army Cap`] : []),
        ...(bId === 'town_hall' ? ['Castle Lv 4 (40×40 grid)'] : []),
        ...(bId === 'hero_hall' ? ['The Warden & Emberseer'] : []),
        ...(bId === 'blacksmith' ? ['4 Forging Tiers'] : []),
        ...(bId === 'market' ? ['2:1 Trade & Caravans'] : []),
        ...(bId === 'library' ? ['4 Research Branches', 'Tech Upgrades'] : []),
        ...(bId === 'well' ? ['Drought Relief', 'Wildfire Suppression'] : []),
        ...(bId === 'fire_tower' ? ['Early Storm Forecast', 'Rapid Fire Suppression'] : []),
      ],
    };
  }),

  // 2. UNITS
  ...Object.values(UNITS).map((u): CodexEntryDef => {
    const strong: CodexCounterRef[] = [];
    const weak: CodexCounterRef[] = [];
    if (u.type === 'cavalry') {
      strong.push({ label: 'Archers', category: 'unit', id: 'archer' });
      weak.push({ label: 'Shieldman Spears', category: 'unit', id: 'shieldman' });
    } else if (u.type === 'shieldman') {
      strong.push({ label: 'Cavalry & Arrows', category: 'unit', id: 'cavalry' });
      weak.push({ label: 'Siege Splash', category: 'unit', id: 'catapult' });
    } else if (u.type === 'saboteur') {
      strong.push({ label: 'Wood Buildings', category: 'building', id: 'barracks' });
      weak.push({ label: 'Watch Towers', category: 'building', id: 'watch_tower' });
    } else if (u.type === 'catapult') {
      strong.push({ label: 'Walls & Towers', category: 'building', id: 'wall' });
      weak.push({ label: 'Fast Cavalry', category: 'unit', id: 'cavalry' });
    } else if (u.type === 'archer') {
      strong.push({ label: 'Slow Raiders', category: 'monster', id: 'goblin' });
      weak.push({ label: 'Cavalry & Shields', category: 'unit', id: 'cavalry' });
    } else if (u.type === 'swordsman') {
      strong.push({ label: 'Frontline Packs', category: 'monster', id: 'goblin' });
      weak.push({ label: 'Ranged Towers', category: 'building', id: 'watch_tower' });
    } else if (u.type === 'scout') {
      strong.push({ label: 'Fog of War', category: 'strategy', id: 'sabotage' });
      weak.push({ label: 'Heavy Guards', category: 'monster', id: 'iron_guard' });
    }
    return {
      id: `unit:${u.type}`,
      tab: 'units',
      title: u.name,
      subtitle: `${BUILDINGS[u.trainedAt].name} · ${u.popUse} Pop`,
      summary: u.role,
      unlockHint: `Train a ${u.name} at your ${BUILDINGS[u.trainedAt].name}.`,
      unlockedByDefault: u.type === 'swordsman',
      iconCategory: 'unit',
      iconId: u.type,
      preview3d: { kind: 'unit', id: u.type },
      stats: [
        { label: 'Health', value: u.hp, max: 250, color: '#61c970' },
        { label: 'Attack', value: u.attack, max: 55, color: '#f07855' },
        { label: 'Speed', value: u.speed, max: 7, color: '#7cc2f2' },
        { label: 'Range', value: u.range, max: 14, color: '#e5b84b' },
      ],
      strongAgainst: strong,
      weakAgainst: weak,
      unlocks: [`Trained at ${BUILDINGS[u.trainedAt].name}`, `${u.trainTime}s training`],
    };
  }),

  // 3. HEROES
  ...Object.values(HEROES).map((h): CodexEntryDef => ({
    id: `hero:${h.id}`,
    tab: 'heroes',
    title: h.name,
    subtitle: `${h.title} · Max Lv 5`,
    summary: `${h.role}. Signature skill: ${h.abilityName} — ${h.abilitySummary}`,
    unlockHint: `Build a Hero Hall (Castle Lv 4) and summon ${h.name}.`,
    unlockedByDefault: false,
    iconCategory: 'hero',
    iconId: h.id,
    preview3d: { kind: 'hero', id: h.id },
    stats: [
      { label: 'Max HP (Lv5)', value: h.baseHp + h.hpPerLevel * 4, max: 1100, color: '#61c970' },
      { label: 'Attack (Lv5)', value: h.baseAttack + h.attackPerLevel * 4, max: 90, color: '#f07855' },
      { label: 'Speed', value: h.speed, max: 6, color: '#7cc2f2' },
      { label: 'Range', value: h.range, max: 10, color: '#e5b84b' },
    ],
    strongAgainst:
      h.id === 'warden'
        ? [{ label: 'Arrow Volleys', category: 'unit', id: 'archer' }, { label: 'Stronghold Siege', category: 'monster', id: 'iron_guard' }]
        : [{ label: 'Wood Defenses', category: 'building', id: 'barracks' }, { label: 'Clustered Guards', category: 'monster', id: 'sunreach_guard' }],
    weakAgainst:
      h.id === 'warden'
        ? [{ label: 'Heavy Boss Hits', category: 'monster', id: 'troll' }]
        : [{ label: 'Fast Cavalry', category: 'monster', id: 'sunreach_cavalry' }],
    unlocks: [`Active Skill: ${h.abilityName}`, 'Recovers in 120s if fallen'],
  })),

  // 4. MONSTERS
  ...(
    [
      { id: 'goblin', hint: 'Survive a base raid or explore Goblin Pack Hollow.', byDefault: true, drops: ['Food, Wood, Gold'] },
      { id: 'wolf', hint: 'Fend off Ash Wolves raiding your valley.', byDefault: true, drops: ['Food & Gold'] },
      { id: 'frost_wolf', hint: 'Scout Frost Wolf Pass in the northern highlands.', byDefault: false, drops: ['Gold & Vassal Safety'] },
      { id: 'troll', hint: 'Scout Stone Troll Crag on the World Map.', byDefault: false, drops: ['Monster Core (Rare)', 'Rich Gold & Stone'] },
      { id: 'sand_wyrm', hint: 'Scout Dune Burrow near Sunreach.', byDefault: false, drops: ['Monster Core', 'Desert Gold Cache'] },
      { id: 'iron_guard', hint: 'Scout or engage Ironhold defenders.', byDefault: false, drops: ['Ironhold Vassalage'] },
      { id: 'sunreach_cavalry', hint: 'Scout or battle Sunreach desert riders.', byDefault: false, drops: ['Sunreach Vassalage'] },
    ] as const
  ).map((m): CodexEntryDef => {
    const e = ENEMIES[m.id];
    return {
      id: `monster:${m.id}`,
      tab: 'monsters',
      title: e.name,
      subtitle: m.id === 'troll' || m.id === 'sand_wyrm' ? 'ELITE BOSS' : 'REALM ENEMY',
      summary:
        m.id === 'sand_wyrm'
          ? 'Burrows beneath desert dunes before ambushing armies up close.'
          : m.id === 'troll'
            ? 'Massive stone-skinned brute guarding rare Monster Cores.'
            : `${e.name} patrols hostile roads and raids undefended storehouses.`,
      unlockHint: m.hint,
      unlockedByDefault: m.byDefault,
      iconCategory: 'monster',
      iconId: m.id,
      preview3d: { kind: 'enemy', id: m.id },
      stats: [
        { label: 'Health', value: e.hp, max: 600, color: '#61c970' },
        { label: 'Attack', value: e.attack, max: 45, color: '#f07855' },
        { label: 'Speed', value: e.speed, max: 6.5, color: '#7cc2f2' },
      ],
      strongAgainst:
        m.id === 'sunreach_cavalry'
          ? [{ label: 'Archers', category: 'unit', id: 'archer' }]
          : [{ label: 'Unguarded Farms', category: 'building', id: 'farm' }],
      weakAgainst:
        m.id === 'troll' || m.id === 'sand_wyrm'
          ? [{ label: 'Archers & Heroes', category: 'hero', id: 'emberseer' }]
          : m.id === 'sunreach_cavalry'
            ? [{ label: 'Shieldman Spears', category: 'unit', id: 'shieldman' }]
            : [{ label: 'Watch Towers', category: 'building', id: 'watch_tower' }],
      unlocks: [...m.drops],
    };
  }),

  // 5. EMPIRES
  {
    id: 'empire:emberthrone',
    tab: 'empires',
    title: 'Emberthrone Valley',
    subtitle: 'HOME REALM · Founder Settlement',
    summary: 'Your rising settlement framed by cedar ridges, fertile meadows, and ancient stone.',
    unlockHint: 'Always unlocked as your founding capital.',
    unlockedByDefault: true,
    iconCategory: 'building',
    iconId: 'town_hall',
    preview3d: { kind: 'building', id: 'town_hall', level: 4 },
    stats: [
      { label: 'Max Grid', value: 40, max: 48, unit: '×40', color: '#f0c265' },
      { label: 'Max Builders', value: 6, max: 6, color: '#61c970' },
    ],
    strongAgainst: [{ label: 'Balanced Economy', category: 'resource', id: 'gold' }],
    weakAgainst: [{ label: 'Unwalled Edges', category: 'monster', id: 'goblin' }],
    unlocks: ['Home Base Building', 'World Expeditions'],
  },
  {
    id: 'empire:ironhold',
    tab: 'empires',
    title: 'Ironhold Citadel',
    subtitle: 'FIRST EMPIRE · Lord Cassian',
    summary: 'Walled northern fortress with 3 gates, twin watch towers, Granary, Powder Store, and Throne Hall.',
    unlockHint: 'Send a Scout to Ironhold on the World Map.',
    unlockedByDefault: false,
    iconCategory: 'rank',
    iconId: 'ironhold',
    preview3d: { kind: 'empire', id: 'ironhold' },
    stats: [
      { label: 'Fortress Defense', value: 75, max: 100, color: '#7cc2f2' },
      { label: 'Tribute Gold', value: 130, max: 200, color: '#f0c265' },
    ],
    strongAgainst: [{ label: 'Frontal Assaults', category: 'unit', id: 'swordsman' }],
    weakAgainst: [{ label: 'Sabotage & Siege', category: 'strategy', id: 'sabotage' }],
    unlocks: ['Vassal Bonus: +15% Wall HP', 'Regular Tribute Chests'],
  },
  {
    id: 'empire:sunreach',
    tab: 'empires',
    title: 'Sunreach Oasis',
    subtitle: 'SECOND EMPIRE · Sultana Zahra',
    summary: 'Cunning desert empire defended by Water Cistern, Canyon Traps, East Armoury, and fast Camel Cavalry.',
    unlockHint: 'Send a Scout to Sunreach after conquering Ironhold.',
    unlockedByDefault: false,
    iconCategory: 'rank',
    iconId: 'sunreach',
    preview3d: { kind: 'empire', id: 'sunreach' },
    stats: [
      { label: 'Fortress Defense', value: 92, max: 100, color: '#f07855' },
      { label: 'Tribute Gold', value: 190, max: 200, color: '#f0c265' },
    ],
    strongAgainst: [{ label: 'Unscouted Marches', category: 'unit', id: 'archer' }],
    weakAgainst: [{ label: 'Canyon Ambush & Spears', category: 'strategy', id: 'canyon_ambush' }],
    unlocks: ['Vassal Bonus: -20% Cavalry Cost', 'Sunreach Trade Routes'],
  },
  {
    id: 'empire:valdris',
    tab: 'empires',
    title: 'Valdris Peak',
    subtitle: 'SKY CITADEL · Eastern Highlands',
    summary: 'A glacial sky-citadel perched beyond the eastern cliffs, home to Frostspire envoys.',
    unlockHint: 'Uncover Valdris Peak in the far north-east fog.',
    unlockedByDefault: false,
    iconCategory: 'rank',
    iconId: 'valdris',
    preview3d: { kind: 'empire', id: 'valdris' },
    stats: [
      { label: 'Elevation', value: 95, max: 100, color: '#8fd2ff' },
      { label: 'Mystery', value: 100, max: 100, color: '#b494ff' },
    ],
    strongAgainst: [{ label: 'Cold Climates', category: 'disaster', id: 'storm' }],
    weakAgainst: [{ label: 'Royal Diplomacy', category: 'strategy', id: 'alliance_strike' }],
    unlocks: ['Highland Diplomacy & Trade'],
  },

  // 6. RESOURCES & CURRENCIES
  ...(['food', 'wood', 'stone', 'gold'] as const).map((r): CodexEntryDef => ({
    id: `resource:${r}`,
    tab: 'resources',
    title: r[0].toUpperCase() + r.slice(1),
    subtitle: 'SETTLEMENT RESOURCE',
    summary:
      r === 'food'
        ? 'Harvested from Farms to train soldiers, cavalry, and feed caravans.'
        : r === 'wood'
          ? 'Cut at Lumber Camps to erect timber frames, bows, and catapults.'
          : r === 'stone'
            ? 'Quarried into blocks for sturdy walls, towers, and Castle keeps.'
            : 'Smelted at Gold Mines and earned from conquests, tributes, and trade.',
    unlockHint: 'Available in your valley treasury from the very first day.',
    unlockedByDefault: true,
    iconCategory: 'resource',
    iconId: r,
    stats: [{ label: 'Trade Ratio', value: 2, max: 4, unit: ':1 Market', color: '#f0c265' }],
    strongAgainst: [],
    weakAgainst: [{ label: 'Raider Theft', category: 'monster', id: 'goblin' }],
    unlocks: [`Produced locally & traded 2:1 at Market`],
  })),
  {
    id: 'currency:monster_core',
    tab: 'resources',
    title: 'Monster Core',
    subtitle: 'RARE CRAFTING RELIC',
    summary: 'Glowing teal core dropped by elite Stone Trolls and Sand Wyrms.',
    unlockHint: 'Defeat Stone Troll Crag or Dune Burrow to claim a Monster Core.',
    unlockedByDefault: false,
    iconCategory: 'currency',
    iconId: 'monster_core',
    stats: [{ label: 'Rarity', value: 95, max: 100, color: '#5ce3d4' }],
    strongAgainst: [],
    weakAgainst: [],
    unlocks: ['Lv 3 Barracks/Towers', 'Summoning Heroes', 'Blacksmith Forging'],
  },
  {
    id: 'currency:crowns_gems',
    tab: 'resources',
    title: 'Crowns, Gems & Shards',
    subtitle: 'VIRTUAL HUB CURRENCIES',
    summary: 'Gold Crowns, Ember Gems, and Eclipse Shards earned strictly via quests, seasons, events & codex milestones.',
    unlockHint: 'Unlocked by default for all Realm Hub explorers.',
    unlockedByDefault: true,
    iconCategory: 'currency',
    iconId: 'gold_crowns',
    stats: [{ label: 'Real-Money Cost', value: 0, max: 100, color: '#61c970' }],
    strongAgainst: [],
    weakAgainst: [],
    unlocks: ['Zero-gambling Store Cosmetics', 'Themed Wardrobe Sets'],
  },

  // 7. STRATEGIES
  ...WAR_STRATEGIES.map((st): CodexEntryDef => ({
    id: `strategy:${st.id}`,
    tab: 'strategies',
    title: st.name,
    subtitle: st.tagline.toUpperCase(),
    summary: st.effectSummary,
    unlockHint:
      st.id === 'direct' || st.id === 'siege' || st.id === 'night_raid'
        ? 'Available once you open the War Council.'
        : 'Unlock by scouting enemy strongholds or reaching Sunreach.',
    unlockedByDefault: st.id === 'direct' || st.id === 'siege' || st.id === 'night_raid',
    iconCategory: 'strategy',
    iconId: st.id,
    stats: [
      { label: 'Tactical Edge', value: st.id === 'direct' ? 60 : 88, max: 100, color: '#e2a944' },
    ],
    strongAgainst: st.id === 'siege' ? [{ label: 'Stone Walls', category: 'building', id: 'wall' }] : [],
    weakAgainst: st.requiresSaboteur ? [{ label: 'Needs Saboteurs', category: 'unit', id: 'saboteur' }] : [],
    unlocks: [st.tagline],
  })),

  // 8. ITEMS (Signature Artifacts & Facades)
  ...(
    [
      { id: 'wpn_sunreach_sword', name: 'Sunreach Scimitar', hint: 'Preview or unlock in the Royal Store or Sunreach set.', def: true },
      { id: 'wpn_warlord_axe', name: 'Ironhold Battleaxe', hint: 'Preview or unlock in the Royal Store.', def: true },
      { id: 'wpn_ember_staff', name: 'Beacon Scepter', hint: 'Earn in The Ember Eclipse or inspect in Store.', def: false },
      { id: 'shd_sun_disc', name: 'Golden Sun Escutcheon', hint: 'Inspect or unlock in the Store Weapons tab.', def: true },
      { id: 'skin_crimson_citadel', name: 'Crimson Keep Facade', hint: 'Inspect or unlock in the Store Buildings tab.', def: true },
      { id: 'skin_eclipse_bastion', name: 'Eclipse Bastion Facade', hint: 'Earn during The Ember Eclipse event.', def: false },
    ] as const
  ).map((it): CodexEntryDef => ({
    id: `item:${it.id}`,
    tab: 'items',
    title: it.name,
    subtitle: 'ARMORY & KEEP ARTIFACT',
    summary: `Equipable 3D gear & castle facade displayed live on your ruler and valley keep.`,
    unlockHint: it.hint,
    unlockedByDefault: it.def,
    iconCategory: 'store_cat',
    iconId: it.id.startsWith('skin_') ? 'buildings' : 'weapons',
    preview3d: { kind: 'cosmetic', id: it.id },
    stats: [{ label: 'Prestige', value: it.def ? 75 : 98, max: 100, color: '#f0c265' }],
    strongAgainst: [],
    weakAgainst: [],
    unlocks: ['Visible in Valley Exploration', 'Visible in 3D Try-On'],
  })),

  // 9. COMPANIONS & MOUNTS
  ...(
    [
      { kind: 'companion' as const, id: 'wolf_pup' as const, name: 'Ember Wolf Pup', byDefault: true, desc: 'Loyal hound that trots beside your ruler and rallies morale.' },
      { kind: 'companion' as const, id: 'eagle' as const, name: 'Highland Golden Eagle', byDefault: false, desc: 'Soars overhead to spot ambushes and scout trails.' },
      { kind: 'companion' as const, id: 'fox' as const, name: 'Lantern Fox', byDefault: false, desc: 'Swift copper fox who sniffs out hidden treasure caches.' },
      { kind: 'companion' as const, id: 'baby_dragon' as const, name: 'Cinder Wyrmling', byDefault: false, desc: 'Tiny winged fire drake that warms campfires with ember sparks.' },
      { kind: 'companion' as const, id: 'owl' as const, name: 'Moonlight Scholar Owl', byDefault: false, desc: 'Wise nocturnal owl companion favored by Royal Scholars.' },
      { kind: 'companion' as const, id: 'golem' as const, name: 'Pebble Quarry Golem', byDefault: false, desc: 'Friendly stone construct tumbling happily near mines.' },
      { kind: 'mount' as const, id: 'horse' as const, name: 'Royal Warhorse', byDefault: true, desc: 'Swift galloping charger with gilded saddle.' },
      { kind: 'mount' as const, id: 'deer' as const, name: 'Gilded Forest Stag', byDefault: false, desc: 'Antlered woodland mount built for swift forest patrols.' },
      { kind: 'mount' as const, id: 'boar' as const, name: 'Iron-Tusk Boar', byDefault: false, desc: 'Stocky armored boar mount that charges through brush.' },
    ]
  ).map((pm): CodexEntryDef => ({
    id: `${pm.kind}:${pm.id}`,
    tab: 'companions',
    title: pm.name,
    subtitle: pm.kind === 'companion' ? 'LOYAL PET COMPANION' : 'RIDEABLE VALLEY MOUNT',
    summary: pm.desc,
    unlockHint: pm.byDefault ? 'Available right away in your Codex.' : `Adopt or unlock ${pm.name} in Pets & Mounts or Season Pass.`,
    unlockedByDefault: pm.byDefault,
    iconCategory: pm.kind,
    iconId: pm.id,
    preview3d: pm.kind === 'companion' ? { kind: 'companion', id: pm.id } : { kind: 'mount', id: pm.id },
    stats: [
      { label: pm.kind === 'mount' ? 'Ride Speed' : 'Loyalty Bond', value: pm.kind === 'mount' ? 92 : 85, max: 100, color: '#ffd791' },
    ],
    strongAgainst: [],
    weakAgainst: [],
    unlocks: [pm.kind === 'mount' ? 'Press [G] to Mount/Dismount' : 'Accompanies ruler in base'],
  })),

  // 10. EVENTS & WORLD PHENOMENA
  {
    id: 'event:ember_eclipse',
    tab: 'events',
    title: 'The Ember Eclipse',
    subtitle: '30-DAY REALM EVENT',
    summary: 'Crimson eclipse awakens corrupted foes while players unite to light the 100% Great Beacon.',
    unlockHint: 'Active on the Events board with a 3-day post-event claim grace period.',
    unlockedByDefault: true,
    iconCategory: 'event',
    iconId: 'eclipse',
    stats: [
      { label: 'Duration', value: 30, max: 30, unit: 'Days', color: '#ff7042' },
      { label: 'Chapters', value: 4, max: 4, color: '#f0c265' },
    ],
    strongAgainst: [],
    weakAgainst: [{ label: 'Community Beacon', category: 'hero', id: 'warden' }],
    unlocks: ['4 Weekly Chapters', '30-Tier Eclipse Pass', 'Community Boss'],
  },
  {
    id: 'event:base_raids',
    tab: 'events',
    title: 'Valley Raider Waves',
    subtitle: 'PERIODIC THREAT',
    summary: 'Goblins and Ash Wolves test your outer walls every few minutes with a 12-second horn warning.',
    unlockHint: 'Always active in standard settlements.',
    unlockedByDefault: true,
    iconCategory: 'monster',
    iconId: 'wolf',
    stats: [{ label: 'Warning Lead', value: 12, max: 20, unit: 's', color: '#f07855' }],
    strongAgainst: [{ label: 'Exposed Farms', category: 'building', id: 'farm' }],
    weakAgainst: [{ label: 'Walls & Watch Towers', category: 'building', id: 'watch_tower' }],
    unlocks: ['Defense Loot & Survival Streak'],
  },
  {
    id: 'event:weather_disasters',
    tab: 'events',
    title: 'Storms, Wildfires & Blessings',
    subtitle: 'LIVING REALM WEATHER',
    summary: 'Dynamic weather events including Storms, Droughts, Wildfires, Floods, and Bountiful Harvests.',
    unlockHint: 'Forecasted in the settlement weather bar; toggleable in World Creator.',
    unlockedByDefault: true,
    iconCategory: 'disaster',
    iconId: 'wildfire',
    stats: [{ label: 'Mitigation Buildings', value: 2, max: 2, color: '#69c2e8' }],
    strongAgainst: [{ label: 'Unprotected Timber', category: 'building', id: 'lumber_camp' }],
    weakAgainst: [{ label: 'Wells & Fire Towers', category: 'building', id: 'well' }],
    unlocks: ['Weather Forecast HUD', 'Bountiful Harvest Bonus'],
  },
];

export function syncDynamicCodexEntries(): void {
  const existingIds = new Set(CODEX_ENTRIES.map((e) => e.id));

  for (const b of Object.values(BUILDINGS)) {
    const cid = `building:${b.type}`;
    if (existingIds.has(cid)) continue;
    existingIds.add(cid);
    CODEX_ENTRIES.push({
      id: cid,
      tab: 'buildings',
      title: b.name,
      subtitle: `${b.category.toUpperCase()} · ${b.size}×${b.size} tiles`,
      summary: b.description,
      unlockHint: `Upgrade Town Hall to Lv ${b.minTownHallLevel} and construct ${b.name}.`,
      unlockedByDefault: false,
      iconCategory: 'building',
      iconId: b.type,
      preview3d: { kind: 'building', id: b.type, level: 1 },
      stats: [
        { label: 'Max HP', value: b.maxHp[b.maxHp.length - 1] ?? 300, max: 4000, color: '#61c970' },
        { label: 'Build Time', value: b.buildTime, max: 40, unit: 's', color: '#7cc2f2' },
      ],
      strongAgainst: b.isWooden ? [] : [{ label: 'Stone Resilience', category: 'building', id: b.type }],
      weakAgainst: b.isWooden ? [{ label: 'Fire & Sabotage', category: 'unit', id: 'saboteur' }] : [{ label: 'Catapults', category: 'unit', id: 'catapult' }],
      unlocks: [
        ...(b.produces ? [`Produces ${b.produces}`] : []),
        ...(b.popCapBonus ? [`+${b.popCapBonus[b.popCapBonus.length - 1]} Pop Cap`] : []),
        ...(b.storageBonus ? [`+${b.storageBonus[b.storageBonus.length - 1]} Storage`] : []),
        ...(b.armyCapBonus ? [`+${b.armyCapBonus[b.armyCapBonus.length - 1]} Army Cap`] : []),
      ],
    });
  }

  for (const u of Object.values(UNITS)) {
    const cid = `unit:${u.type}`;
    if (existingIds.has(cid)) continue;
    existingIds.add(cid);
    const trainerName = BUILDINGS[u.trainedAt]?.name ?? 'Barracks';
    CODEX_ENTRIES.push({
      id: cid,
      tab: 'units',
      title: u.name,
      subtitle: `${trainerName} · ${u.popUse} Pop`,
      summary: u.role,
      unlockHint: `Train ${u.name} at ${trainerName}.`,
      unlockedByDefault: false,
      iconCategory: 'unit',
      iconId: u.type,
      preview3d: { kind: 'unit', id: u.type },
      stats: [
        { label: 'Health', value: u.hp, max: 350, color: '#61c970' },
        { label: 'Attack', value: u.attack, max: 90, color: '#f07855' },
        { label: 'Speed', value: u.speed, max: 8, color: '#7cc2f2' },
      ],
      strongAgainst: [],
      weakAgainst: [],
      unlocks: [`Trained at ${trainerName}`, `${u.trainTime}s training`],
    });
  }

  for (const h of Object.values(HEROES)) {
    const cid = `hero:${h.id}`;
    if (existingIds.has(cid)) continue;
    existingIds.add(cid);
    CODEX_ENTRIES.push({
      id: cid,
      tab: 'heroes',
      title: h.name,
      subtitle: `${h.title} · Max Lv 5`,
      summary: `${h.role}. Signature skill: ${h.abilityName} — ${h.abilitySummary}`,
      unlockHint: `Build a Hero Hall (Castle Lv 4) and summon ${h.name}.`,
      unlockedByDefault: false,
      iconCategory: 'hero',
      iconId: h.id,
      preview3d: { kind: 'hero', id: h.id },
      stats: [
        { label: 'Max HP (Lv5)', value: h.baseHp + h.hpPerLevel * 4, max: 1400, color: '#61c970' },
        { label: 'Attack (Lv5)', value: h.baseAttack + h.attackPerLevel * 4, max: 120, color: '#f07855' },
      ],
      strongAgainst: [],
      weakAgainst: [],
      unlocks: [`Active Skill: ${h.abilityName}`, 'Recovers in 120s if fallen'],
    });
  }
}

syncDynamicCodexEntries();

export function getDefaultDiscoveredCodexIds(): string[] {
  return CODEX_ENTRIES.filter((e) => e.unlockedByDefault).map((e) => e.id);
}

export function getEntriesForCodexTab(tab: CodexTabId): CodexEntryDef[] {
  return CODEX_ENTRIES.filter((e) => e.tab === tab);
}

export function isCodexTabComplete(tab: CodexTabId, discovered: string[]): boolean {
  const set = new Set(discovered);
  const entries = getEntriesForCodexTab(tab);
  return entries.length > 0 && entries.every((e) => set.has(e.id));
}

export function getCodexCompletionSummary(discovered: string[]): {
  discoveredCount: number;
  totalCount: number;
  percent: number;
} {
  const validIds = new Set(CODEX_ENTRIES.map((e) => e.id));
  const unique = new Set(discovered.filter((id) => validIds.has(id)));
  const totalCount = CODEX_ENTRIES.length;
  const discoveredCount = unique.size;
  const percent = totalCount > 0 ? Math.round((discoveredCount / totalCount) * 100) : 0;
  return { discoveredCount, totalCount, percent };
}
