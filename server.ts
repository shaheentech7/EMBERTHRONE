import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response, type NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

import {
  computeBundleOffer,
  getDailyFeaturedIds,
  getSetProgress,
  getWeeklyFeaturedIds,
  inferEquipSlot,
  STORE_CATALOG,
  THEMED_SETS,
} from './src/game/storeCatalog.ts';
import type {
  ItemRarity,
  StoreCategory,
  StoreCurrency,
  WardrobeSlot,
} from './src/game/storeCatalog.ts';
import {
  BEACON_MILESTONES,
  ECLIPSE_CHAPTERS,
  ECLIPSE_DURATION_MS,
  ECLIPSE_EVENT_ID,
  ECLIPSE_GRACE_MS,
  ECLIPSE_TRACK_STEPS,
  getEventTimingState,
  TITAN_RANK_TIERS,
} from './src/game/eclipseConfig.ts';
import {
  ACHIEVEMENTS_CATALOG,
  canSharePhotoToFeed,
  COMPANION_ACTION_COOLDOWN_MS,
  COMPANION_DEFS,
  COMPANION_FEED_XP,
  COMPANION_PLAY_XP,
  computeMemberWarPower,
  DAILY_QUESTS,
  getCompanionLevelFromXp,
  getQuestStreakBonusMultiplier,
  getSeasonPassLevel,
  getServerUtcDayKey,
  getServerUtcWeekKey,
  getWarChestReward,
  SEASON_DURATION_MS,
  SEASON_PASS_LEVELS,
  SEASON_PREMIUM_GEM_COST,
  simulateWarAttackOutcome,
  WAR_BATTLE_DURATION_MS,
  WAR_PREP_DURATION_MS,
  WAR_MAX_ATTACKS_PER_MEMBER,
  WEEKLY_QUESTS,
} from './src/game/progressionConfig.ts';
import type { QuestDef } from './src/game/progressionConfig.ts';
import {
  CODEX_TABS,
  isCodexTabComplete,
} from './src/game/codexConfig.ts';
import type { CodexTabId } from './src/game/codexConfig.ts';
import {
  computeCaravanReturn,
  DIPLOMACY_FACTIONS,
  EXPEDITIONS,
  RESEARCH_TREE,
  SAFE_BLUEPRINT_TITLES,
  SAFE_REPLAY_TITLES,
  TRADE_ROUTES,
} from './src/game/desktopClarityConfig.ts';
import type { DiplomaticFactionId, TradeRouteId } from './src/game/desktopClarityConfig.ts';
import {
  CASTLE_TEMPLATES,
  computeCastleStats,
  serializeCastleBlueprint,
} from './src/game/castleCatalog.ts';
import type { AdminCatalogOverrides } from './src/game/kingdomCatalog.ts';
import type { CompactCastlePiece } from './src/game/rules.ts';

type RoleName = 'Owner' | 'Admin' | 'Moderator' | 'Creative' | 'Player';

interface ServerPlayerRecord {
  uid: string;
  username: string;
  email: string;
  role: RoleName;
  ageGroup?: 'under13' | '13_17' | '18_plus';
  goldCrowns: number;
  emberGems: number;
  eclipseShards: number;
  rankPoints: number;
  wins: number;
  winStreak: number;
  conquests: number;
  raidsSurvived: number;
  fastestConquestSec: number | null;
  empireLevel: number;
  ownedItems: string[];
  equipped: Record<string, string | null>;
  wishlist: string[];
  setCompletions: string[];
  unlockedTitles: string[];
  equippedTitle: string | null;
  profileShowcase: string[];
  dailyStreak: number;
  lastDailyClaimDate: string | null;
  eventProgress: Record<string, { progress: number; claimed: boolean }>;
  eclipseData: {
    shardsEarned: number;
    xp: number;
    bonusUnlocked: boolean;
    claimedStepsFree: number[];
    claimedStepsBonus: number[];
    claimedMilestones: number[];
    titanDamage: number;
    battlesWon: number;
    rankClaimed: boolean;
  };
  seasonPass: {
    seasonNumber: number;
    xp: number;
    premiumUnlocked: boolean;
    claimedFreeLevels: number[];
    claimedPremiumLevels: number[];
  };
  quests: {
    dailyKey: string;
    weeklyKey: string;
    dailyProgress: Record<string, { progress: number; claimed: boolean }>;
    weeklyProgress: Record<string, { progress: number; claimed: boolean }>;
    questStreak: number;
    lastCompletedDayKey: string | null;
  };
  companions: Record<string, { level: number; xp: number; lastFedAt: number; lastPlayedAt: number }>;
  achievements: { unlocked: string[]; stats: Record<string, number> };
  activeBoosts: { extraBuilderUntil: number };
  mutedUntil: number;
  bannedUntil: number;
  banReason: string;
  warnings: number;
  unlimitedMode: boolean;
  recentAchievements: string[];
  codexClaimedTabs?: string[];
  clarityData?: {
    completedTechs: string[];
    activeResearch: { techId: string; endsAtMs: number } | null;
    activeExpedition: { id: string; expeditionId: string; endsAtMs: number } | null;
    expeditionsCompleted: number;
    activeCaravans: Array<{ id: string; routeId: TradeRouteId; escorted: boolean; endsAtMs: number }>;
    diplomacy: Record<string, { relation: number; peaceUntilMs: number; tradePactUntilMs: number }>;
  };
  groupId: string | null;
  isPublic: boolean;
  createdAt: number;
  lastSeenAt: number;
}

interface ServerAccessCode {
  id: string;
  hash: string;
  label: string;
  type: 'creative' | 'reward';
  maxUses: number;
  uses: number;
  expiresAt: number | null;
  rewardCrowns: number;
  rewardGems: number;
  revoked: boolean;
  createdByUid: string;
  createdAt: number;
  usedBy: Array<{ uid: string; at: number }>;
}

interface ServerAuditEntry {
  id: string;
  actorUid: string;
  actorName: string;
  actorRole: RoleName;
  action: string;
  targetId: string | null;
  detail: string;
  createdAt: number;
}

interface ServerEventItem {
  id: string;
  title: string;
  bannerTheme: 'crimson' | 'gold' | 'emerald' | 'ember';
  status: 'live' | 'upcoming' | 'past';
  startAtMs: number;
  endAtMs: number;
  graceEndAtMs?: number;
  description: string;
  targetGoal: number;
  communityProgress: number;
  rewardCrowns: number;
  rewardGems: number;
  rewardCosmeticId?: string;
}

interface ServerStoreItem {
  id: string;
  name: string;
  category: StoreCategory;
  slot?: WardrobeSlot;
  setId?: string;
  rarity: ItemRarity;
  currency: StoreCurrency;
  price: number;
  salePrice?: number;
  rotating?: 'daily' | 'weekly' | null;
  eventId?: string | null;
  retired?: boolean;
  isNew?: boolean;
  limitedEndsAtOffsetHours?: number;
  bundleItemIds?: string[];
  description: string;
  previewColor: string;
  active: boolean;
}

interface ServerReportItem {
  id: string;
  targetType: 'message' | 'group' | 'player';
  targetId: string;
  reporterUid: string;
  reason: string;
  detail: string;
  status: 'open' | 'resolved';
  createdAt: number;
}

interface ServerAnnouncement {
  id: string;
  title: string;
  body: string;
  createdAt: number;
  active: boolean;
}

interface CodeAttemptRecord {
  failures: number[];
  lockedUntil: number;
}

interface ServerDatabase {
  seasonNumber: number;
  seasonStartsAtMs: number;
  seasonEndsAtMs: number;
  adminTimeOffsetMs: number;
  systemFlags: {
    maintenanceMode: boolean;
    maintenanceMessage: string;
    chatEnabled: boolean;
    storeEnabled: boolean;
    spectatingEnabled: boolean;
  };
  balanceOverrides: {
    gatherMultiplier: number;
    unitDamageMultiplier: number;
    raidIntervalMultiplier: number;
    buildSpeedMultiplier: number;
  };
  eclipseState: {
    titanHp: number;
    titanMaxHp: number;
    beaconProgress: number;
    beaconTarget: number;
    groupContributions: Record<string, { groupName: string; points: number }>;
  };
  photoFeed: Array<{
    id: string;
    authorUid: string;
    authorName: string;
    authorTitle?: string | null;
    caption: string;
    filter: string;
    frame: string;
    pose: string;
    imageDataUrl: string;
    likes: string[];
    createdAt: number;
    hidden?: boolean;
  }>;
  groupWars: Record<string, Record<string, unknown>>;
  players: Record<string, ServerPlayerRecord>;
  codes: Record<string, ServerAccessCode>;
  codeAttempts: Record<string, CodeAttemptRecord>;
  codeAttemptLogs: Array<{ id: string; uid: string; success: boolean; reason: string; at: number }>;
  events: ServerEventItem[];
  storeItems: ServerStoreItem[];
  announcements: ServerAnnouncement[];
  reports: ServerReportItem[];
  auditLogs: ServerAuditEntry[];
  blueprints: Array<{
    id: string;
    title: string;
    authorUid: string;
    authorName: string;
    gridSize: number;
    items: Array<{ type: string; gx: number; gz: number }>;
    likes: string[];
    hidden?: boolean;
    createdAt: number;
  }>;
  replays: Array<{
    id: string;
    title: string;
    target: string;
    authorUid: string;
    authorName: string;
    stars: number;
    destructionPercent: number;
    durationSec: number;
    timeline: Array<{ t: number; kind: string; unitType?: string; heroId?: string; x?: number; z?: number }>;
    hidden?: boolean;
    createdAt: number;
  }>;
  adminClarityConfig: {
    researchSpeedMult: number;
    researchCostMult: number;
    caravanProfitMult: number;
    disasterFrequencyMult: number;
    expeditionRewardMult: number;
    codexRewardsEnabled: boolean;
    newsTickerText: string;
  };
  recoveryRegistry: Record<
    string,
    {
      uid: string;
      username: string;
      recoveryCodeHash: string;
      updatedAtMs: number;
      latestWorldJson?: string;
    }
  >;
  loginLockouts: Record<string, { failures: number[]; lockedUntil: number }>;
  castleGallery: Array<{
    id: string;
    title: string;
    themeTag: string;
    authorUid: string;
    authorName: string;
    defenseScore: number;
    beautyScore: number;
    pieceCount: number;
    pieces: CompactCastlePiece[];
    likes: string[];
    contestWeekKey: string | null;
    contestVotes: string[];
    hidden?: boolean;
    createdAt: number;
  }>;
  castleContest: {
    weekKey: string;
    theme: string;
    themeDescription: string;
    endsAtMs: number;
    votedByUid: Record<string, string>;
    pastWinners: Array<{
      weekKey: string;
      theme: string;
      castleId: string;
      castleTitle: string;
      authorUid: string;
      authorName: string;
      votes: number;
      badgeTitle: string;
    }>;
  };
  catalogOverrides: AdminCatalogOverrides;
}

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), '.emberthrone-server');
const STORE_PATH = path.join(DATA_DIR, 'store.json');
const OWNER_EMAIL = (process.env.OWNER_EMAIL || '').trim().toLowerCase();
const CODE_PEPPER = process.env.ACCESS_CODE_PEPPER || crypto.randomBytes(32).toString('hex');

const PROFANITY_LIST = ['badword', 'slur', 'idiot', 'stupid', 'hate', 'kill', 'hack'];

function hasProfanity(text: string): boolean {
  const lower = text.toLowerCase();
  return PROFANITY_LIST.some((w) => lower.includes(w));
}

function loadFirebaseProjectId(): string | null {
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as { projectId?: string };
      if (parsed.projectId && parsed.projectId !== 'remixed-project-id') {
        return parsed.projectId;
      }
    }
  } catch {
    // ignore
  }
  return process.env.VITE_FIREBASE_PROJECT_ID || null;
}

const firebaseProjectId = loadFirebaseProjectId();
let firebaseAuthAdmin: ReturnType<typeof getAuth> | null = null;
if (firebaseProjectId) {
  try {
    const adminApp = getApps().length ? getApps()[0] : initializeApp({ projectId: firebaseProjectId });
    firebaseAuthAdmin = getAuth(adminApp);
  } catch {
    firebaseAuthAdmin = null;
  }
}

function hashAccessCode(raw: string): string {
  return crypto.createHmac('sha256', CODE_PEPPER).update(raw.trim().toUpperCase()).digest('hex');
}

function defaultEvents(): ServerEventItem[] {
  const now = Date.now();
  const day = 86_400_000;
  const eclipseStart = now - 3600_000;
  const eclipseEnd = eclipseStart + ECLIPSE_DURATION_MS;
  return [
    {
      id: ECLIPSE_EVENT_ID,
      title: 'The Ember Eclipse',
      bannerTheme: 'ember',
      status: 'live',
      startAtMs: eclipseStart,
      endAtMs: eclipseEnd,
      graceEndAtMs: eclipseEnd + ECLIPSE_GRACE_MS,
      description:
        '30-Day Realm Event! Fight ember-corrupted monsters across 4 weekly chapters, light the Great Beacon, and unite against the Eclipse Titan.',
      targetGoal: 10000,
      communityProgress: 1850,
      rewardCrowns: 900,
      rewardGems: 30,
      rewardCosmeticId: 'set_ember_regent_cape',
    },
    {
      id: 'dragons_eve',
      title: "Dragon's Eve",
      bannerTheme: 'crimson',
      status: 'live',
      startAtMs: now - day,
      endAtMs: now + 5 * day,
      description: 'Monster Week! Lair raids reward double Monster Cores & Ember Gems for realm defenders.',
      targetGoal: 100,
      communityProgress: 62,
      rewardCrowns: 450,
      rewardGems: 25,
      rewardCosmeticId: 'banner_dragon_crest',
    },
    {
      id: 'harvest_festival',
      title: 'Harvest Festival',
      bannerTheme: 'gold',
      status: 'upcoming',
      startAtMs: now + 3 * day,
      endAtMs: now + 10 * day,
      description: 'Farms & Markets yield +25% bonus resources across all valleys during the Autumn Feast.',
      targetGoal: 100,
      communityProgress: 0,
      rewardCrowns: 350,
      rewardGems: 15,
      rewardCosmeticId: 'skin_gilded_hall',
    },
    {
      id: 'siege_of_stormwall',
      title: 'Siege of Stormwall',
      bannerTheme: 'ember',
      status: 'past',
      startAtMs: now - 12 * day,
      endAtMs: now - 4 * day,
      description: 'Timed community goal: 1,000 conquered garrisons shattered across all realms.',
      targetGoal: 100,
      communityProgress: 100,
      rewardCrowns: 500,
      rewardGems: 30,
      rewardCosmeticId: 'effect_ember_aura',
    },
  ];
}

function defaultStoreCatalog(): ServerStoreItem[] {
  return STORE_CATALOG.map((it) => ({ ...it }));
}

function createInitialDb(): ServerDatabase {
  const now = Date.now();
  return {
    seasonNumber: 1,
    seasonStartsAtMs: now - 2 * 86_400_000,
    seasonEndsAtMs: now + 58 * 86_400_000,
    adminTimeOffsetMs: 0,
    systemFlags: {
      maintenanceMode: false,
      maintenanceMessage: 'Scheduled royal maintenance in progress. Please check back shortly.',
      chatEnabled: true,
      storeEnabled: true,
      spectatingEnabled: true,
    },
    balanceOverrides: {
      gatherMultiplier: 1,
      unitDamageMultiplier: 1,
      raidIntervalMultiplier: 1,
      buildSpeedMultiplier: 1,
    },
    eclipseState: {
      titanHp: 25000,
      titanMaxHp: 25000,
      beaconProgress: 1850,
      beaconTarget: 10000,
      groupContributions: {},
    },
    photoFeed: [],
    groupWars: {},
    players: {},
    codes: {},
    codeAttempts: {},
    codeAttemptLogs: [],
    events: defaultEvents(),
    storeItems: defaultStoreCatalog(),
    announcements: [
      {
        id: 'ann_welcome',
        title: "Dragon's Eve Event Is Live!",
        body: 'Clear Monster Lairs and conquer Sunreach to claim Gold Crowns and Ember Gems.',
        createdAt: Date.now() - 3600_000,
        active: true,
      },
    ],
    reports: [],
    auditLogs: [],
    blueprints: [],
    replays: [],
    adminClarityConfig: {
      researchSpeedMult: 1,
      researchCostMult: 1,
      caravanProfitMult: 1,
      disasterFrequencyMult: 1,
      expeditionRewardMult: 1,
      codexRewardsEnabled: true,
      newsTickerText: 'Welcome to Emberthrone — Desktop & Clarity Update: Build a Royal Library, dispatch Trade Caravans & browse the Codex!',
    },
    recoveryRegistry: {},
    loginLockouts: {},
    castleGallery: CASTLE_TEMPLATES.slice(0, 3).map((tmpl, idx) => {
      const compact = serializeCastleBlueprint(tmpl.pieces, 500);
      const st = computeCastleStats(compact);
      return {
        id: `castle_seed_${tmpl.id}`,
        title: tmpl.name,
        themeTag: tmpl.theme,
        authorUid: 'system_architect',
        authorName: ['Grand Mason', 'Solstice Architect', 'Obsidian Guild'][idx % 3],
        defenseScore: st.defenseScore,
        beautyScore: st.beautyScore,
        pieceCount: compact.length,
        pieces: compact,
        likes: [],
        contestWeekKey: getServerUtcWeekKey(now),
        contestVotes: [],
        createdAt: now - (3 - idx) * 3600_000,
      };
    }),
    castleContest: {
      weekKey: getServerUtcWeekKey(now),
      theme: 'Bastion of Radiant Stone',
      themeDescription: 'Build a balanced fortress with fortified gatehouses, courtyard banners, and layered towers.',
      endsAtMs: now + 7 * 86_400_000,
      votedByUid: {},
      pastWinners: [],
    },
    catalogOverrides: {
      buildings: {},
      units: {},
      heroes: {},
      policies: {},
    },
  };
}

let db: ServerDatabase = createInitialDb();

function serverNowMs(): number {
  return Date.now() + (db.adminTimeOffsetMs || 0);
}

function syncEventLifecycle(now: number = serverNowMs()): void {
  const eclipseDef = defaultEvents().find((e) => e.id === ECLIPSE_EVENT_ID);
  if (eclipseDef && !db.events.some((e) => e.id === ECLIPSE_EVENT_ID)) {
    db.events.unshift(eclipseDef);
  }
  for (const ev of db.events) {
    if (ev.id === ECLIPSE_EVENT_ID) {
      ev.graceEndAtMs = ev.graceEndAtMs ?? ev.endAtMs + ECLIPSE_GRACE_MS;
      ev.targetGoal = db.eclipseState.beaconTarget;
      ev.communityProgress = db.eclipseState.beaconProgress;
    }
    if (ev.id === ECLIPSE_EVENT_ID || typeof ev.graceEndAtMs === 'number') {
      const timing = getEventTimingState(ev, now);
      ev.status = timing.phase === 'upcoming' ? 'upcoming' : timing.phase === 'live' ? 'live' : 'past';
      for (const item of db.storeItems) {
        if (item.eventId === ev.id) {
          item.retired = !timing.shopOpen;
          item.active = timing.shopOpen;
        }
      }
    }
  }
}

function grantItemAndCheckSets(p: ServerPlayerRecord, grantId: string): string | null {
  if (grantId === 'boost_builder_24h') {
    p.activeBoosts.extraBuilderUntil = Math.max(Date.now(), p.activeBoosts.extraBuilderUntil) + 24 * 3600_000;
    return null;
  }
  if (!p.ownedItems.includes(grantId)) {
    p.ownedItems.push(grantId);
  }
  if (grantId.startsWith('pet_') && !p.companions[grantId]) {
    p.companions[grantId] = { level: 1, xp: 0, lastFedAt: 0, lastPlayedAt: 0 };
  }
  let unlockedTitle: string | null = null;
  for (const setDef of THEMED_SETS) {
    if (p.setCompletions.includes(setDef.id)) continue;
    const prog = getSetProgress(setDef.id, p.ownedItems, db.storeItems);
    if (prog.complete) {
      p.setCompletions.push(setDef.id);
      if (!p.unlockedTitles.includes(setDef.completionTitle)) {
        p.unlockedTitles.push(setDef.completionTitle);
        unlockedTitle = setDef.completionTitle;
      }
    }
  }
  return unlockedTitle;
}

function syncPlayerQuestsWindow(p: ServerPlayerRecord, now: number): void {
  const dayKey = getServerUtcDayKey(now);
  const weekKey = getServerUtcWeekKey(now);
  if (p.quests.dailyKey !== dayKey) {
    p.quests.dailyKey = dayKey;
    p.quests.dailyProgress = {};
  }
  if (p.quests.weeklyKey !== weekKey) {
    p.quests.weeklyKey = weekKey;
    p.quests.weeklyProgress = {};
  }
  if (p.seasonPass.seasonNumber !== db.seasonNumber) {
    p.seasonPass = {
      seasonNumber: db.seasonNumber,
      xp: 0,
      premiumUnlocked: false,
      claimedFreeLevels: [],
      claimedPremiumLevels: [],
    };
  }
}

function checkAchievementsUnlock(p: ServerPlayerRecord): string[] {
  p.achievements.stats.items = Math.max(p.achievements.stats.items || 0, p.ownedItems.length);
  const newlyUnlocked: string[] = [];
  for (const ach of ACHIEVEMENTS_CATALOG) {
    if (p.achievements.unlocked.includes(ach.id)) continue;
    const curVal = p.achievements.stats[ach.statKey] || 0;
    if (curVal >= ach.target) {
      p.achievements.unlocked.push(ach.id);
      p.goldCrowns += ach.rewardCrowns;
      p.emberGems += ach.rewardGems;
      if (ach.rewardTitle && !p.unlockedTitles.includes(ach.rewardTitle)) {
        p.unlockedTitles.push(ach.rewardTitle);
      }
      p.recentAchievements.unshift(ach.title);
      p.recentAchievements = p.recentAchievements.slice(0, 12);
      newlyUnlocked.push(ach.title);
    }
  }
  return newlyUnlocked;
}

function recordPlayerActivity(
  p: ServerPlayerRecord,
  statEvent: QuestDef['statEvent'] | 'scouts' | 'monsters' | 'social',
  amount: number,
  now: number,
  passXpBonus = 0,
): string[] {
  syncPlayerQuestsWindow(p, now);
  if (passXpBonus > 0) {
    p.seasonPass.xp += passXpBonus;
  }
  for (const q of DAILY_QUESTS) {
    if (q.statEvent === statEvent) {
      const cur = p.quests.dailyProgress[q.id] || { progress: 0, claimed: false };
      cur.progress = Math.min(q.target, cur.progress + amount);
      p.quests.dailyProgress[q.id] = cur;
    }
  }
  for (const q of WEEKLY_QUESTS) {
    if (q.statEvent === statEvent) {
      const cur = p.quests.weeklyProgress[q.id] || { progress: 0, claimed: false };
      cur.progress = Math.min(q.target, cur.progress + amount);
      p.quests.weeklyProgress[q.id] = cur;
    }
  }
  const statMap: Record<string, string> = {
    build_upgrade: 'builds',
    battle_win: 'wins',
    conquest: 'wins',
    eclipse: 'monsters',
    scouts: 'scouts',
    monsters: 'monsters',
    social: 'social',
  };
  const achStat = statMap[statEvent];
  if (achStat) {
    p.achievements.stats[achStat] = (p.achievements.stats[achStat] || 0) + amount;
  }
  return checkAchievementsUnlock(p);
}

interface WarRecordInternal {
  id: string;
  groupAId: string;
  groupAName: string;
  groupBId: string;
  groupBName: string;
  status: 'preparation' | 'battle' | 'ended';
  startedAtMs: number;
  endsAtMs: number;
  scoreAStars: number;
  scoreADestruction: number;
  scoreBStars: number;
  scoreBDestruction: number;
  winnerGroupId: string | null;
  attacksUsedByUid: Record<string, number>;
  claimedByUids: string[];
  targets: Array<{
    uid: string;
    username: string;
    groupId: string;
    empireLevel: number;
    power: number;
    bestStars: number;
    bestDestruction: number;
    attackedBy: string | null;
  }>;
}

function syncGroupWars(now: number): void {
  for (const raw of Object.values(db.groupWars)) {
    const war = raw as unknown as WarRecordInternal;
    if (war.status === 'ended') continue;
    if (now >= war.endsAtMs) {
      war.status = 'ended';
      if (war.scoreAStars > war.scoreBStars) war.winnerGroupId = war.groupAId;
      else if (war.scoreBStars > war.scoreAStars) war.winnerGroupId = war.groupBId;
      else war.winnerGroupId = war.scoreADestruction >= war.scoreBDestruction ? war.groupAId : war.groupBId;
    } else if (now >= war.startedAtMs + WAR_PREP_DURATION_MS) {
      war.status = 'battle';
    }
  }
}

function defaultPlayerProgressionFields(now: number) {
  return {
    eclipseShards: 0,
    setCompletions: [] as string[],
    unlockedTitles: ['Valley Settler'],
    equippedTitle: null as string | null,
    profileShowcase: [] as string[],
    eclipseData: {
      shardsEarned: 0,
      xp: 0,
      bonusUnlocked: false,
      claimedStepsFree: [] as number[],
      claimedStepsBonus: [] as number[],
      claimedMilestones: [] as number[],
      titanDamage: 0,
      battlesWon: 0,
      rankClaimed: false,
    },
    seasonPass: {
      seasonNumber: 1,
      xp: 0,
      premiumUnlocked: false,
      claimedFreeLevels: [] as number[],
      claimedPremiumLevels: [] as number[],
    },
    quests: {
      dailyKey: new Date(now).toISOString().slice(0, 10),
      weeklyKey: '2026-W01',
      dailyProgress: {} as Record<string, { progress: number; claimed: boolean }>,
      weeklyProgress: {} as Record<string, { progress: number; claimed: boolean }>,
      questStreak: 0,
      lastCompletedDayKey: null as string | null,
    },
    companions: {} as Record<string, { level: number; xp: number; lastFedAt: number; lastPlayedAt: number }>,
    achievements: {
      unlocked: [] as string[],
      stats: {} as Record<string, number>,
    },
  };
}

function hydratePlayerRecord(raw: Partial<ServerPlayerRecord> & { uid: string }): ServerPlayerRecord {
  const now = Date.now();
  const baseProg = defaultPlayerProgressionFields(now);
  return {
    uid: raw.uid,
    username: raw.username || 'Ruler',
    email: raw.email || '',
    role: raw.role || 'Player',
    ageGroup: raw.ageGroup,
    goldCrowns: raw.goldCrowns ?? 250,
    emberGems: raw.emberGems ?? 15,
    eclipseShards: raw.eclipseShards ?? baseProg.eclipseShards,
    rankPoints: raw.rankPoints ?? 0,
    wins: raw.wins ?? 0,
    winStreak: raw.winStreak ?? 0,
    conquests: raw.conquests ?? 0,
    raidsSurvived: raw.raidsSurvived ?? 0,
    fastestConquestSec: raw.fastestConquestSec ?? null,
    empireLevel: raw.empireLevel ?? 1,
    ownedItems: Array.isArray(raw.ownedItems) ? raw.ownedItems : [],
    equipped: {
      buildingSkin: null,
      banner: null,
      effect: null,
      ...(raw.equipped || {}),
    },
    wishlist: Array.isArray(raw.wishlist) ? raw.wishlist : [],
    setCompletions: Array.isArray(raw.setCompletions) ? raw.setCompletions : baseProg.setCompletions,
    unlockedTitles: Array.isArray(raw.unlockedTitles) && raw.unlockedTitles.length ? raw.unlockedTitles : baseProg.unlockedTitles,
    equippedTitle: raw.equippedTitle ?? baseProg.equippedTitle,
    profileShowcase: Array.isArray(raw.profileShowcase) ? raw.profileShowcase : baseProg.profileShowcase,
    dailyStreak: raw.dailyStreak ?? 0,
    lastDailyClaimDate: raw.lastDailyClaimDate ?? null,
    eventProgress: raw.eventProgress || {},
    eclipseData: { ...baseProg.eclipseData, ...(raw.eclipseData || {}) },
    seasonPass: { ...baseProg.seasonPass, ...(raw.seasonPass || {}) },
    quests: { ...baseProg.quests, ...(raw.quests || {}) },
    companions: raw.companions || baseProg.companions,
    achievements: {
      unlocked: raw.achievements?.unlocked || [],
      stats: raw.achievements?.stats || {},
    },
    activeBoosts: { extraBuilderUntil: raw.activeBoosts?.extraBuilderUntil ?? 0 },
    mutedUntil: raw.mutedUntil ?? 0,
    bannedUntil: raw.bannedUntil ?? 0,
    banReason: raw.banReason ?? '',
    warnings: raw.warnings ?? 0,
    unlimitedMode: Boolean(raw.unlimitedMode),
    recentAchievements: Array.isArray(raw.recentAchievements) ? raw.recentAchievements : ['First Valley Settled'],
    codexClaimedTabs: Array.isArray(raw.codexClaimedTabs) ? raw.codexClaimedTabs : [],
    clarityData: {
      completedTechs: Array.isArray(raw.clarityData?.completedTechs) ? raw.clarityData.completedTechs : [],
      activeResearch: raw.clarityData?.activeResearch ?? null,
      activeExpedition: raw.clarityData?.activeExpedition ?? null,
      expeditionsCompleted: raw.clarityData?.expeditionsCompleted ?? 0,
      activeCaravans: Array.isArray(raw.clarityData?.activeCaravans) ? raw.clarityData.activeCaravans : [],
      diplomacy: raw.clarityData?.diplomacy || {
        ironhold: { relation: DIPLOMACY_FACTIONS.ironhold.initialRelation, peaceUntilMs: 0, tradePactUntilMs: 0 },
        sunreach: { relation: DIPLOMACY_FACTIONS.sunreach.initialRelation, peaceUntilMs: 0, tradePactUntilMs: 0 },
        frostspire: { relation: DIPLOMACY_FACTIONS.frostspire.initialRelation, peaceUntilMs: 0, tradePactUntilMs: 0 },
      },
    },
    groupId: raw.groupId ?? null,
    isPublic: raw.isPublic !== false,
    createdAt: raw.createdAt ?? now,
    lastSeenAt: raw.lastSeenAt ?? now,
  };
}

function loadDbFromDisk() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(STORE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8')) as Partial<ServerDatabase>;
      const initial = createInitialDb();
      const existingCatalog = Array.isArray(parsed.storeItems) ? parsed.storeItems : [];
      const mergedCatalog: ServerStoreItem[] = [...existingCatalog];
      for (const seedItem of defaultStoreCatalog()) {
        if (!mergedCatalog.some((i) => i.id === seedItem.id)) {
          mergedCatalog.push(seedItem);
        }
      }
      const hydratedPlayers: Record<string, ServerPlayerRecord> = {};
      for (const [uid, rec] of Object.entries(parsed.players || {})) {
        hydratedPlayers[uid] = hydratePlayerRecord({ ...rec, uid });
      }
      const existingEvents = Array.isArray(parsed.events) && parsed.events.length ? parsed.events : defaultEvents();
      const mergedEvents = [...existingEvents];
      for (const seedEv of defaultEvents()) {
        if (!mergedEvents.some((ev) => ev.id === seedEv.id)) {
          mergedEvents.unshift(seedEv);
        }
      }
      db = {
        ...initial,
        ...parsed,
        systemFlags: { ...initial.systemFlags, ...(parsed.systemFlags || {}) },
        balanceOverrides: { ...initial.balanceOverrides, ...(parsed.balanceOverrides || {}) },
        eclipseState: { ...initial.eclipseState, ...(parsed.eclipseState || {}) },
        photoFeed: Array.isArray(parsed.photoFeed) ? parsed.photoFeed : [],
        groupWars: parsed.groupWars || {},
        players: hydratedPlayers,
        codes: parsed.codes || {},
        codeAttempts: parsed.codeAttempts || {},
        codeAttemptLogs: parsed.codeAttemptLogs || [],
        events: mergedEvents,
        storeItems: mergedCatalog.length ? mergedCatalog : defaultStoreCatalog(),
        announcements: parsed.announcements || initial.announcements,
        reports: parsed.reports || [],
        auditLogs: parsed.auditLogs || [],
        blueprints: Array.isArray(parsed.blueprints) ? parsed.blueprints : [],
        replays: Array.isArray(parsed.replays) ? parsed.replays : [],
        adminClarityConfig: { ...initial.adminClarityConfig, ...(parsed.adminClarityConfig || {}) },
        recoveryRegistry: parsed.recoveryRegistry || {},
        loginLockouts: parsed.loginLockouts || {},
        castleGallery:
          Array.isArray(parsed.castleGallery) && parsed.castleGallery.length > 0
            ? parsed.castleGallery
            : initial.castleGallery,
        castleContest: {
          ...initial.castleContest,
          ...(parsed.castleContest || {}),
          votedByUid: parsed.castleContest?.votedByUid || {},
          pastWinners: Array.isArray(parsed.castleContest?.pastWinners) ? parsed.castleContest.pastWinners : [],
        },
        catalogOverrides: {
          buildings: parsed.catalogOverrides?.buildings || {},
          units: parsed.catalogOverrides?.units || {},
          heroes: parsed.catalogOverrides?.heroes || {},
          policies: parsed.catalogOverrides?.policies || {},
        },
      };
      syncEventLifecycle();
    } else {
      syncEventLifecycle();
      saveDbToDisk();
    }
  } catch {
    db = createInitialDb();
    syncEventLifecycle();
  }
}

function saveDbToDisk() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(db, null, 2));
  } catch {
    // ignore disk errors
  }
}

loadDbFromDisk();

function ensurePlayer(uid: string, email: string, emailVerified: boolean, displayName?: string): ServerPlayerRecord {
  const isOwnerEmail = Boolean(OWNER_EMAIL && emailVerified && email.toLowerCase() === OWNER_EMAIL);
  let p = db.players[uid];
  if (!p) {
    const cleanName = (displayName || email.split('@')[0] || `Ruler_${uid.slice(0, 5)}`).replace(/[^a-zA-Z0-9_ -]/g, '').slice(0, 20) || 'Ruler';
    p = hydratePlayerRecord({
      uid,
      username: cleanName,
      email: email.toLowerCase(),
      role: isOwnerEmail ? 'Owner' : 'Player',
      goldCrowns: 250,
      emberGems: 15,
    });
    db.players[uid] = p;
    saveDbToDisk();
  } else {
    if (isOwnerEmail && p.role !== 'Owner') {
      p.role = 'Owner';
    }
    p.lastSeenAt = Date.now();
  }
  return p;
}

function appendAudit(actor: ServerPlayerRecord, action: string, targetId: string | null, detail: string) {
  db.auditLogs.unshift({
    id: `audit_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    actorUid: actor.uid,
    actorName: actor.username,
    actorRole: actor.role,
    action: action.slice(0, 80),
    targetId,
    detail: detail.slice(0, 320),
    createdAt: Date.now(),
  });
  if (db.auditLogs.length > 500) {
    db.auditLogs.length = 500;
  }
}

interface AuthedRequest extends Request {
  authPlayer?: ServerPlayerRecord;
}

async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!firebaseAuthAdmin) {
    res.status(503).json({ ok: false, offline: true, error: 'Firebase auth is not configured on server.' });
    return;
  }
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) {
    res.status(401).json({ ok: false, error: 'Missing Authorization Bearer token.' });
    return;
  }
  try {
    const decoded = await firebaseAuthAdmin.verifyIdToken(token);
    const player = ensurePlayer(
      decoded.uid,
      decoded.email || '',
      Boolean(decoded.email_verified),
      typeof decoded.name === 'string' ? decoded.name : undefined,
    );
    if (player.bannedUntil > Date.now() && player.role !== 'Owner') {
      res.status(403).json({
        ok: false,
        banned: true,
        error: `Account suspended until ${new Date(player.bannedUntil).toLocaleString()}: ${player.banReason || 'Rule violation'}`,
      });
      return;
    }
    req.authPlayer = player;
    next();
  } catch {
    res.status(401).json({ ok: false, error: 'Invalid or expired Firebase ID token.' });
  }
}

function requireRole(allowed: RoleName[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    const p = req.authPlayer;
    if (!p || !allowed.includes(p.role)) {
      res.status(403).json({ ok: false, error: 'Insufficient server permissions.' });
      return;
    }
    next();
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, firebaseConfigured: Boolean(firebaseProjectId) });
  });

  app.get('/api/bootstrap', (_req, res) => {
    const now = serverNowMs();
    syncEventLifecycle(now);
    const activeCatalog = db.storeItems.filter((i) => i.active);
    const lb = Object.values(db.players)
      .filter((p) => p.isPublic)
      .map((p) => ({
        uid: p.uid,
        username: p.username,
        equippedTitle: p.equippedTitle,
        profileFrame: p.equipped?.profileFrame || null,
        nameColor: p.equipped?.nameColor || null,
        profileShowcase: p.profileShowcase.slice(0, 3),
        rankPoints: p.rankPoints,
        empireLevel: p.empireLevel,
        conquests: p.conquests,
        wins: p.wins,
        fastestConquestSec: p.fastestConquestSec,
        groupId: p.groupId,
      }))
      .sort((a, b) => b.rankPoints - a.rankPoints)
      .slice(0, 50);

    const eclipseLeaders = Object.values(db.players)
      .filter((p) => p.eclipseData.titanDamage > 0)
      .sort((a, b) => b.eclipseData.titanDamage - a.eclipseData.titanDamage)
      .slice(0, 20)
      .map((p) => ({
        uid: p.uid,
        username: p.username,
        title: p.equippedTitle,
        damage: p.eclipseData.titanDamage,
      }));

    res.json({
      ok: true,
      firebaseConfigured: Boolean(firebaseProjectId),
      serverNowMs: now,
      seasonNumber: db.seasonNumber,
      seasonStartsAtMs: db.seasonStartsAtMs,
      seasonEndsAtMs: db.seasonEndsAtMs,
      systemFlags: db.systemFlags,
      balanceOverrides: db.balanceOverrides,
      events: db.events,
      eclipseState: {
        ...db.eclipseState,
        leaderboard: eclipseLeaders,
      },
      storeItems: activeCatalog,
      dailyFeaturedIds: getDailyFeaturedIds(now, activeCatalog),
      weeklyFeaturedIds: getWeeklyFeaturedIds(now, activeCatalog),
      announcements: db.announcements.filter((a) => a.active).slice(0, 10),
      leaderboard: lb,
      photoFeed: db.photoFeed.filter((ph) => !ph.hidden).slice(0, 40),
      adminClarityConfig: db.adminClarityConfig,
      catalogOverrides: db.catalogOverrides,
      castleContest: {
        weekKey: db.castleContest.weekKey,
        theme: db.castleContest.theme,
        themeDescription: db.castleContest.themeDescription,
        endsAtMs: db.castleContest.endsAtMs,
        pastWinners: db.castleContest.pastWinners.slice(0, 10),
      },
    });
  });

  const serializePlayer = (p: ServerPlayerRecord) => ({
    uid: p.uid,
    username: p.username,
    role: p.role,
    ageGroup: p.ageGroup || '18_plus',
    goldCrowns: p.goldCrowns,
    emberGems: p.emberGems,
    eclipseShards: p.eclipseShards,
    rankPoints: p.rankPoints,
    wins: p.wins,
    winStreak: p.winStreak,
    conquests: p.conquests,
    raidsSurvived: p.raidsSurvived,
    fastestConquestSec: p.fastestConquestSec,
    empireLevel: p.empireLevel,
    ownedItems: p.ownedItems,
    equipped: p.equipped,
    wishlist: p.wishlist,
    setCompletions: p.setCompletions,
    unlockedTitles: p.unlockedTitles,
    equippedTitle: p.equippedTitle,
    profileShowcase: p.profileShowcase,
    dailyStreak: p.dailyStreak,
    lastDailyClaimDate: p.lastDailyClaimDate,
    eventProgress: p.eventProgress,
    eclipseData: p.eclipseData,
    seasonPass: p.seasonPass,
    quests: p.quests,
    companions: p.companions,
    achievements: p.achievements,
    activeBoosts: p.activeBoosts,
    mutedUntil: p.mutedUntil,
    bannedUntil: p.bannedUntil,
    warnings: p.warnings,
    unlimitedMode: p.role === 'Owner' || p.role === 'Admin' ? p.unlimitedMode : false,
    recentAchievements: p.recentAchievements,
    codexClaimedTabs: p.codexClaimedTabs ?? [],
    groupId: p.groupId,
  });

  app.get('/api/me', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const now = serverNowMs();
    syncEventLifecycle(now);
    syncPlayerQuestsWindow(p, now);
    checkAchievementsUnlock(p);
    res.json({
      ok: true,
      serverNowMs: now,
      player: serializePlayer(p),
      seasonNumber: db.seasonNumber,
      seasonStartsAtMs: db.seasonStartsAtMs,
      seasonEndsAtMs: db.seasonEndsAtMs,
      systemFlags: db.systemFlags,
      balanceOverrides: db.balanceOverrides,
    });
  });

  app.post('/api/account/profile', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const { username, empireLevel, groupId, isPublic } = req.body as {
      username?: string;
      empireLevel?: number;
      groupId?: string | null;
      isPublic?: boolean;
    };
    if (typeof username === 'string') {
      const cleaned = username.trim().replace(/[^a-zA-Z0-9_ -]/g, '');
      if (cleaned.length < 2 || cleaned.length > 24 || hasProfanity(cleaned)) {
        res.status(400).json({ ok: false, error: 'Username invalid or blocked by filter.' });
        return;
      }
      const conflict = Object.values(db.players).find(
        (other) => other.uid !== p.uid && other.username.toLowerCase() === cleaned.toLowerCase(),
      );
      if (conflict) {
        res.status(409).json({ ok: false, error: 'Username is already taken.' });
        return;
      }
      p.username = cleaned;
    }
    if (typeof empireLevel === 'number' && empireLevel >= 1 && empireLevel <= 10) {
      p.empireLevel = Math.max(p.empireLevel, Math.floor(empireLevel));
    }
    if (groupId !== undefined) {
      p.groupId = typeof groupId === 'string' && groupId ? groupId.slice(0, 128) : null;
    }
    if (typeof isPublic === 'boolean') {
      p.isPublic = isPublic;
    }
    saveDbToDisk();
    res.json({ ok: true, username: p.username });
  });

  app.delete('/api/account', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    if (p.role === 'Owner') {
      res.status(400).json({ ok: false, error: 'Owner account cannot self-delete while active.' });
      return;
    }
    delete db.players[p.uid];
    for (const [unameLower, reg] of Object.entries(db.recoveryRegistry)) {
      if (reg.uid === p.uid) {
        delete db.recoveryRegistry[unameLower];
      }
    }
    saveDbToDisk();
    res.json({ ok: true });
  });

  // ---- Name+Password Auth Lockout & One-Time Recovery Code Endpoints ----
  const AUTH_LOCK_WINDOW_MS = 15 * 60_000;
  const AUTH_LOCK_DURATION_MS = 10 * 60_000;

  app.post('/api/auth/check-lockout', (req, res) => {
    const rawName = typeof req.body?.username === 'string' ? req.body.username.trim().toLowerCase() : '';
    if (!rawName || !/^[a-z0-9_]{3,20}$/.test(rawName)) {
      res.json({ ok: true, locked: false });
      return;
    }
    const now = Date.now();
    const rec = db.loginLockouts[rawName];
    if (!rec) {
      res.json({ ok: true, locked: false });
      return;
    }
    rec.failures = rec.failures.filter((ts) => now - ts < AUTH_LOCK_WINDOW_MS);
    if (rec.lockedUntil > now) {
      res.json({
        ok: true,
        locked: true,
        retryAfterSec: Math.ceil((rec.lockedUntil - now) / 1000),
      });
      return;
    }
    res.json({ ok: true, locked: false });
  });

  app.post('/api/auth/record-failure', (req, res) => {
    const rawName = typeof req.body?.username === 'string' ? req.body.username.trim().toLowerCase() : '';
    if (!rawName || !/^[a-z0-9_]{3,20}$/.test(rawName)) {
      res.json({ ok: true, locked: false });
      return;
    }
    const now = Date.now();
    const rec = db.loginLockouts[rawName] || { failures: [], lockedUntil: 0 };
    rec.failures = rec.failures.filter((ts) => now - ts < AUTH_LOCK_WINDOW_MS);
    rec.failures.push(now);
    let locked = false;
    if (rec.failures.length >= 5) {
      rec.lockedUntil = now + AUTH_LOCK_DURATION_MS;
      rec.failures = [];
      locked = true;
    }
    db.loginLockouts[rawName] = rec;
    saveDbToDisk();
    res.json({
      ok: true,
      locked,
      remainingAttempts: locked ? 0 : Math.max(0, 5 - rec.failures.length),
    });
  });

  app.post('/api/auth/reset-failure', (req, res) => {
    const rawName = typeof req.body?.username === 'string' ? req.body.username.trim().toLowerCase() : '';
    if (rawName && db.loginLockouts[rawName]) {
      delete db.loginLockouts[rawName];
      saveDbToDisk();
    }
    res.json({ ok: true });
  });

  app.post('/api/account/register-recovery', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const rawName = typeof req.body?.username === 'string' ? req.body.username.trim() : p.username;
    const rawHash = typeof req.body?.recoveryCodeHash === 'string' ? req.body.recoveryCodeHash.trim().toLowerCase() : '';
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(rawName)) {
      res.status(400).json({ ok: false, error: 'Invalid username format.' });
      return;
    }
    if (!/^[a-f0-9]{64}$/.test(rawHash)) {
      res.status(400).json({ ok: false, error: 'Invalid recovery hash format.' });
      return;
    }
    const lower = rawName.toLowerCase();
    const existing = db.recoveryRegistry[lower];
    if (existing && existing.uid !== p.uid) {
      res.status(409).json({ ok: false, error: 'Username recovery slot belongs to another account.' });
      return;
    }
    p.username = rawName;
    db.recoveryRegistry[lower] = {
      uid: p.uid,
      username: rawName,
      recoveryCodeHash: rawHash,
      updatedAtMs: Date.now(),
      latestWorldJson: existing?.latestWorldJson,
    };
    saveDbToDisk();
    res.json({ ok: true });
  });

  app.post('/api/account/sync-snapshot', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const rawJson = typeof req.body?.worldJson === 'string' ? req.body.worldJson : '';
    if (!rawJson || rawJson.length > 900_000) {
      res.status(400).json({ ok: false, error: 'Snapshot payload invalid or too large.' });
      return;
    }
    const lower = p.username.trim().toLowerCase();
    const existing = db.recoveryRegistry[lower];
    if (existing && existing.uid === p.uid) {
      existing.latestWorldJson = rawJson;
      existing.updatedAtMs = Date.now();
      saveDbToDisk();
    } else {
      for (const rec of Object.values(db.recoveryRegistry)) {
        if (rec.uid === p.uid) {
          rec.latestWorldJson = rawJson;
          rec.updatedAtMs = Date.now();
          saveDbToDisk();
          break;
        }
      }
    }
    res.json({ ok: true });
  });

  app.post('/api/account/recover-password', async (req, res) => {
    const rawName = typeof req.body?.username === 'string' ? req.body.username.trim().toLowerCase() : '';
    const rawHash = typeof req.body?.recoveryCodeHash === 'string' ? req.body.recoveryCodeHash.trim().toLowerCase() : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    if (!/^[a-z0-9_]{3,20}$/.test(rawName) || !/^[a-f0-9]{64}$/.test(rawHash)) {
      res.status(400).json({ ok: false, error: 'Enter a valid ruler name and recovery code.' });
      return;
    }
    if (newPassword.length < 8 || newPassword.length > 128) {
      res.status(400).json({ ok: false, error: 'New password must be 8 to 128 characters.' });
      return;
    }

    const now = Date.now();
    const lockKey = `rec_${rawName}`;
    const lockRec = db.loginLockouts[lockKey] || { failures: [], lockedUntil: 0 };
    lockRec.failures = lockRec.failures.filter((ts) => now - ts < AUTH_LOCK_WINDOW_MS);
    if (lockRec.lockedUntil > now) {
      res.status(429).json({
        ok: false,
        error: 'Too many recovery attempts. Please wait 10 minutes before trying again.',
      });
      return;
    }

    const reg = db.recoveryRegistry[rawName];
    let verified = false;
    if (reg && /^[a-f0-9]{64}$/.test(reg.recoveryCodeHash)) {
      const a = Buffer.from(reg.recoveryCodeHash, 'hex');
      const b = Buffer.from(rawHash, 'hex');
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
        verified = true;
      }
    }

    if (!verified || !reg) {
      lockRec.failures.push(now);
      if (lockRec.failures.length >= 5) {
        lockRec.lockedUntil = now + AUTH_LOCK_DURATION_MS;
        lockRec.failures = [];
      }
      db.loginLockouts[lockKey] = lockRec;
      saveDbToDisk();
      res.status(403).json({ ok: false, error: 'Invalid ruler name or recovery code.' });
      return;
    }

    delete db.loginLockouts[lockKey];
    delete db.loginLockouts[rawName];

    if (firebaseAuthAdmin) {
      try {
        await firebaseAuthAdmin.updateUser(reg.uid, { password: newPassword });
        saveDbToDisk();
        res.json({ ok: true, passwordUpdated: true });
        return;
      } catch {
        // Starter Tier projects without IAM Identity Toolkit roles fall through cleanly
      }
    }

    saveDbToDisk();
    res.json({
      ok: true,
      passwordUpdated: false,
      message:
        'Recovery code verified! On this Starter Tier host the server cannot reset Auth passwords directly without project IAM permissions, so you can download your verified world backup JSON below and import it into a new account.',
      recoverySnapshotJson: reg.latestWorldJson || null,
    });
  });

  // Authoritative RP / Conquest / Currency Reward Settlement
  app.post('/api/ranks/record-result', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const {
      outcome,
      kind,
      durationSec,
      empireLevel,
      isCreative,
    } = req.body as {
      outcome?: 'victory' | 'defeat';
      kind?: 'ironhold' | 'sunreach' | 'lair' | 'raid_defense' | 'vassal_defense';
      durationSec?: number;
      empireLevel?: number;
      isCreative?: boolean;
    };

    if (isCreative) {
      res.json({ ok: true, rpDelta: 0, crownsEarned: 0, ignoredCreative: true });
      return;
    }

    if (typeof empireLevel === 'number' && empireLevel >= 1 && empireLevel <= 6) {
      p.empireLevel = Math.max(p.empireLevel, Math.floor(empireLevel));
    }

    let rpDelta = 0;
    let crownsEarned = 0;
    let gemsEarned = 0;

    if (outcome === 'victory') {
      p.wins += 1;
      p.winStreak += 1;
      const streakBonus = Math.min(40, p.winStreak * 6);
      if (kind === 'sunreach') {
        rpDelta = 110 + streakBonus;
        crownsEarned = 180;
        gemsEarned = 6;
        p.conquests += 1;
      } else if (kind === 'ironhold') {
        rpDelta = 80 + streakBonus;
        crownsEarned = 140;
        gemsEarned = 4;
        p.conquests += 1;
      } else if (kind === 'raid_defense' || kind === 'vassal_defense') {
        rpDelta = 35 + Math.min(20, p.winStreak * 3);
        crownsEarned = 65;
        p.raidsSurvived += 1;
      } else {
        rpDelta = 40 + streakBonus;
        crownsEarned = 80;
        gemsEarned = 1;
      }
      if ((kind === 'ironhold' || kind === 'sunreach') && typeof durationSec === 'number' && durationSec >= 10 && durationSec <= 300) {
        if (p.fastestConquestSec === null || durationSec < p.fastestConquestSec) {
          p.fastestConquestSec = Math.round(durationSec);
        }
      }
      // Advance live events
      for (const ev of db.events) {
        if (ev.status === 'live') {
          const cur = p.eventProgress[ev.id] || { progress: 0, claimed: false };
          cur.progress = Math.min(ev.targetGoal, cur.progress + (kind === 'sunreach' || kind === 'ironhold' ? 35 : 20));
          p.eventProgress[ev.id] = cur;
          ev.communityProgress = Math.min(ev.targetGoal, ev.communityProgress + 1);
        }
      }
    } else if (outcome === 'defeat') {
      p.winStreak = 0;
      rpDelta = -Math.min(20, Math.floor(p.rankPoints * 0.05));
    }

    p.rankPoints = Math.max(0, p.rankPoints + rpDelta);
    p.goldCrowns += crownsEarned;
    p.emberGems += gemsEarned;
    const now = serverNowMs();
    if (outcome === 'victory') {
      recordPlayerActivity(p, 'battle_win', 1, now, kind === 'sunreach' || kind === 'ironhold' ? 140 : 85);
      if (kind === 'sunreach' || kind === 'ironhold') {
        recordPlayerActivity(p, 'conquest', 1, now, 0);
      }
      if (kind === 'lair') {
        recordPlayerActivity(p, 'monsters', 1, now, 0);
      }
    }
    saveDbToDisk();
    res.json({
      ok: true,
      rpDelta,
      crownsEarned,
      gemsEarned,
      rankPoints: p.rankPoints,
      goldCrowns: p.goldCrowns,
      emberGems: p.emberGems,
      eventProgress: p.eventProgress,
      player: serializePlayer(p),
    });
  });

  app.get('/api/ranks/leaderboard', (req, res) => {
    const sort = String(req.query.sort || 'rp');
    const groupId = String(req.query.groupId || '');
    const friendUids = String(req.query.friends || '').split(',').filter(Boolean);
    const scope = String(req.query.scope || 'global');

    let entries = Object.values(db.players).filter((p) => p.isPublic);
    if (scope === 'friends' && friendUids.length) {
      entries = entries.filter((p) => friendUids.includes(p.uid));
    } else if (scope === 'group' && groupId) {
      entries = entries.filter((p) => p.groupId === groupId);
    }

    entries.sort((a, b) => {
      if (sort === 'empireLevel') return b.empireLevel - a.empireLevel || b.rankPoints - a.rankPoints;
      if (sort === 'conquests') return b.conquests - a.conquests || b.rankPoints - a.rankPoints;
      if (sort === 'fastestConquest') {
        const fa = a.fastestConquestSec ?? 99999;
        const fb = b.fastestConquestSec ?? 99999;
        return fa - fb;
      }
      return b.rankPoints - a.rankPoints;
    });

    res.json({
      ok: true,
      seasonNumber: db.seasonNumber,
      seasonEndsAtMs: db.seasonEndsAtMs,
      entries: entries.slice(0, 50).map((p) => ({
        uid: p.uid,
        username: p.username,
        rankPoints: p.rankPoints,
        empireLevel: p.empireLevel,
        conquests: p.conquests,
        wins: p.wins,
        fastestConquestSec: p.fastestConquestSec,
        groupId: p.groupId,
        recentAchievements: p.recentAchievements.slice(0, 4),
      })),
    });
  });

  app.post('/api/events/claim-daily', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const today = new Date().toISOString().slice(0, 10);
    if (p.lastDailyClaimDate === today) {
      res.status(400).json({ ok: false, error: 'Today’s daily reward is already claimed.' });
      return;
    }
    const dayIndex = (p.dailyStreak % 7) + 1;
    const crownTable = [80, 100, 120, 150, 180, 220, 350];
    const gemTable = [2, 3, 4, 5, 6, 8, 15];
    const crowns = crownTable[dayIndex - 1];
    const gems = gemTable[dayIndex - 1];
    p.dailyStreak = dayIndex;
    p.lastDailyClaimDate = today;
    p.goldCrowns += crowns;
    p.emberGems += gems;
    saveDbToDisk();
    res.json({
      ok: true,
      day: dayIndex,
      crowns,
      gems,
      reward: { day: dayIndex, crowns, gems },
      goldCrowns: p.goldCrowns,
      emberGems: p.emberGems,
      player: serializePlayer(p),
    });
  });

  app.post('/api/events/claim-reward', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const { eventId } = req.body as { eventId?: string };
    const ev = db.events.find((e) => e.id === eventId);
    if (!ev) {
      res.status(404).json({ ok: false, error: 'Event not found.' });
      return;
    }
    const prog = p.eventProgress[ev.id] || { progress: 0, claimed: false };
    if (prog.claimed) {
      res.status(400).json({ ok: false, error: 'Event reward already claimed.' });
      return;
    }
    if (prog.progress < ev.targetGoal && ev.status === 'live') {
      // Allow testing milestone bump or require goal
      res.status(400).json({ ok: false, error: `Complete event goal (${prog.progress}/${ev.targetGoal}) first.` });
      return;
    }
    prog.claimed = true;
    p.eventProgress[ev.id] = prog;
    p.goldCrowns += ev.rewardCrowns;
    p.emberGems += ev.rewardGems;
    if (ev.rewardCosmeticId && !p.ownedItems.includes(ev.rewardCosmeticId)) {
      p.ownedItems.push(ev.rewardCosmeticId);
    }
    saveDbToDisk();
    res.json({ ok: true, goldCrowns: p.goldCrowns, emberGems: p.emberGems, ownedItems: p.ownedItems, player: serializePlayer(p) });
  });

  // ---- THE EMBER ECLIPSE (30-Day Server-Timed Event + 3-Day Reward Grace) ----
  app.post('/api/events/eclipse/contribute', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const now = serverNowMs();
    syncEventLifecycle(now);
    const ev = db.events.find((e) => e.id === ECLIPSE_EVENT_ID);
    if (!ev) {
      res.status(404).json({ ok: false, error: 'Ember Eclipse event is not configured.' });
      return;
    }
    const timing = getEventTimingState(ev, now);
    if (timing.phase !== 'live') {
      res.status(400).json({ ok: false, error: 'The Ember Eclipse is not currently live.' });
      return;
    }
    const { kind, damage, groupName } = req.body as {
      kind?: 'skirmish' | 'beacon' | 'titan';
      damage?: number;
      groupName?: string;
    };
    const ch = ECLIPSE_CHAPTERS.find((c) => c.week === timing.currentChapter) ?? ECLIPSE_CHAPTERS[0];
    let shards = ch.shardBonusPerWin;
    let xp = 45;
    let beaconGain = 50;
    let titanDmg = 0;

    if (kind === 'beacon') {
      shards = 22;
      xp = 40;
      beaconGain = 75;
    } else if (kind === 'titan') {
      shards = timing.currentChapter === 4 ? 65 : 35;
      xp = 60;
      beaconGain = 65;
      titanDmg = Math.max(90, Math.min(850, Math.round(Number(damage || 240))));
    } else if (timing.currentChapter === 4) {
      titanDmg = 140;
    }

    p.eclipseShards += shards;
    p.eclipseData.shardsEarned += shards;
    p.eclipseData.xp += xp;
    p.eclipseData.battlesWon += 1;
    p.eclipseData.titanDamage += titanDmg;

    db.eclipseState.beaconProgress = Math.min(db.eclipseState.beaconTarget, db.eclipseState.beaconProgress + beaconGain);
    db.eclipseState.titanHp = Math.max(0, db.eclipseState.titanHp - titanDmg);
    ev.communityProgress = db.eclipseState.beaconProgress;

    if (p.groupId) {
      const prev = db.eclipseState.groupContributions[p.groupId] || {
        groupName: (groupName || p.groupId).slice(0, 32),
        points: 0,
      };
      prev.points += xp + beaconGain;
      if (groupName) prev.groupName = groupName.slice(0, 32);
      db.eclipseState.groupContributions[p.groupId] = prev;
    }

    recordPlayerActivity(p, 'eclipse', 1, now, 65);
    if (kind !== 'beacon') {
      recordPlayerActivity(p, 'battle_win', 1, now, 25);
    }

    saveDbToDisk();
    res.json({
      ok: true,
      serverNowMs: now,
      shardsGained: shards,
      xpGained: xp,
      titanDamageDealt: titanDmg,
      eclipseState: db.eclipseState,
      player: serializePlayer(p),
    });
  });

  app.post('/api/events/eclipse/unlock-bonus', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const now = serverNowMs();
    syncEventLifecycle(now);
    const ev = db.events.find((e) => e.id === ECLIPSE_EVENT_ID);
    const timing = ev ? getEventTimingState(ev, now) : null;
    if (!timing || !timing.shopOpen) {
      res.status(400).json({ ok: false, error: 'Eclipse Bonus Track is closed.' });
      return;
    }
    if (p.eclipseData.bonusUnlocked) {
      res.status(400).json({ ok: false, error: 'Bonus Track already unlocked.' });
      return;
    }
    if (p.emberGems < 40) {
      res.status(400).json({ ok: false, error: 'Need 40 Ember Gems to unlock the Eclipse Bonus Track.' });
      return;
    }
    p.emberGems -= 40;
    p.eclipseData.bonusUnlocked = true;
    saveDbToDisk();
    res.json({ ok: true, player: serializePlayer(p) });
  });

  app.post('/api/events/eclipse/claim-step', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const now = serverNowMs();
    syncEventLifecycle(now);
    const ev = db.events.find((e) => e.id === ECLIPSE_EVENT_ID);
    const timing = ev ? getEventTimingState(ev, now) : null;
    if (!timing || !timing.canClaimRewards) {
      res.status(400).json({ ok: false, error: 'Eclipse reward claim window has ended.' });
      return;
    }
    const { step, track } = req.body as { step?: number; track?: 'free' | 'bonus' };
    const stepDef = ECLIPSE_TRACK_STEPS.find((s) => s.step === Number(step));
    if (!stepDef) {
      res.status(404).json({ ok: false, error: 'Eclipse track step not found.' });
      return;
    }
    if (p.eclipseData.xp < stepDef.xpRequired) {
      res.status(400).json({ ok: false, error: `Requires ${stepDef.xpRequired} Eclipse XP.` });
      return;
    }
    let unlockedTitle: string | null = null;
    if (track === 'bonus') {
      if (!p.eclipseData.bonusUnlocked) {
        res.status(403).json({ ok: false, error: 'Unlock Bonus Track first.' });
        return;
      }
      if (p.eclipseData.claimedStepsBonus.includes(stepDef.step)) {
        res.status(400).json({ ok: false, error: 'Bonus step already claimed.' });
        return;
      }
      p.eclipseData.claimedStepsBonus.push(stepDef.step);
      p.goldCrowns += stepDef.bonusCrowns || 0;
      p.emberGems += stepDef.bonusGems || 0;
      p.eclipseShards += stepDef.bonusShards || 0;
      if (stepDef.bonusItemId) unlockedTitle = grantItemAndCheckSets(p, stepDef.bonusItemId);
    } else {
      if (p.eclipseData.claimedStepsFree.includes(stepDef.step)) {
        res.status(400).json({ ok: false, error: 'Free step already claimed.' });
        return;
      }
      p.eclipseData.claimedStepsFree.push(stepDef.step);
      p.goldCrowns += stepDef.freeCrowns || 0;
      p.emberGems += stepDef.freeGems || 0;
      p.eclipseShards += stepDef.freeShards || 0;
      if (stepDef.freeItemId) unlockedTitle = grantItemAndCheckSets(p, stepDef.freeItemId);
    }
    saveDbToDisk();
    res.json({ ok: true, unlockedTitle, player: serializePlayer(p) });
  });

  app.post('/api/events/eclipse/claim-milestone', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const now = serverNowMs();
    syncEventLifecycle(now);
    const ev = db.events.find((e) => e.id === ECLIPSE_EVENT_ID);
    const timing = ev ? getEventTimingState(ev, now) : null;
    if (!timing || !timing.canClaimRewards) {
      res.status(400).json({ ok: false, error: 'Milestone claim window closed.' });
      return;
    }
    const { percent } = req.body as { percent?: number };
    const mDef = BEACON_MILESTONES.find((m) => m.percent === Number(percent));
    if (!mDef) {
      res.status(404).json({ ok: false, error: 'Milestone not found.' });
      return;
    }
    const curPct = (db.eclipseState.beaconProgress / Math.max(1, db.eclipseState.beaconTarget)) * 100;
    if (curPct < mDef.percent) {
      res.status(400).json({ ok: false, error: `Great Beacon must reach ${mDef.percent}% first.` });
      return;
    }
    if (p.eclipseData.claimedMilestones.includes(mDef.percent)) {
      res.status(400).json({ ok: false, error: 'Milestone already claimed.' });
      return;
    }
    p.eclipseData.claimedMilestones.push(mDef.percent);
    p.goldCrowns += mDef.rewardCrowns;
    p.emberGems += mDef.rewardGems;
    p.eclipseShards += mDef.rewardShards;
    let unlockedTitle: string | null = null;
    if (mDef.rewardCosmeticId) unlockedTitle = grantItemAndCheckSets(p, mDef.rewardCosmeticId);
    if (mDef.rewardTitle && !p.unlockedTitles.includes(mDef.rewardTitle)) {
      p.unlockedTitles.push(mDef.rewardTitle);
      unlockedTitle = mDef.rewardTitle;
    }
    saveDbToDisk();
    res.json({ ok: true, unlockedTitle, player: serializePlayer(p) });
  });

  app.post('/api/events/eclipse/claim-rank', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const now = serverNowMs();
    syncEventLifecycle(now);
    const ev = db.events.find((e) => e.id === ECLIPSE_EVENT_ID);
    const timing = ev ? getEventTimingState(ev, now) : null;
    if (!timing || !timing.canClaimRewards) {
      res.status(400).json({ ok: false, error: 'Eclipse rank claim window closed.' });
      return;
    }
    if (p.eclipseData.titanDamage <= 0) {
      res.status(400).json({ ok: false, error: 'Deal damage to the Eclipse Titan in Chapter 4 first.' });
      return;
    }
    if (p.eclipseData.rankClaimed) {
      res.status(400).json({ ok: false, error: 'Titan rank reward already claimed.' });
      return;
    }
    const ranked = Object.values(db.players)
      .filter((x) => x.eclipseData.titanDamage > 0)
      .sort((a, b) => b.eclipseData.titanDamage - a.eclipseData.titanDamage);
    const rank = Math.max(1, ranked.findIndex((x) => x.uid === p.uid) + 1);
    const tier = TITAN_RANK_TIERS.find((t) => rank >= t.minRank && rank <= t.maxRank) ?? TITAN_RANK_TIERS[3];
    p.eclipseData.rankClaimed = true;
    p.goldCrowns += tier.crowns;
    p.emberGems += tier.gems;
    p.eclipseShards += tier.shards;
    if ('title' in tier && tier.title && !p.unlockedTitles.includes(tier.title)) {
      p.unlockedTitles.push(tier.title);
    }
    saveDbToDisk();
    res.json({ ok: true, rank, tierLabel: tier.label, player: serializePlayer(p) });
  });

  app.post('/api/store/buy', requireAuth, (req: AuthedRequest, res) => {
    if (!db.systemFlags.storeEnabled) {
      res.status(403).json({ ok: false, error: 'The Royal Store is temporarily disabled by Admin.' });
      return;
    }
    const p = req.authPlayer!;
    const { itemId } = req.body as { itemId?: string };
    const item = db.storeItems.find((i) => i.id === itemId && i.active);
    if (!item) {
      res.status(404).json({ ok: false, error: 'Item not available in Store.' });
      return;
    }

    const isBundle = Boolean(item.bundleItemIds && item.bundleItemIds.length > 0);
    const isBoost = item.category === 'boosts';
    if (!isBoost && !isBundle && p.ownedItems.includes(item.id)) {
      res.status(400).json({ ok: false, error: 'You already own this item.' });
      return;
    }

    const bundleOffer = isBundle ? computeBundleOffer(item, db.storeItems, p.ownedItems) : null;
    if (bundleOffer && bundleOffer.unownedCount === 0) {
      res.status(400).json({ ok: false, error: 'You already own all items in this bundle.' });
      return;
    }

    const finalPrice = bundleOffer
      ? bundleOffer.effectivePrice
      : typeof item.salePrice === 'number'
        ? item.salePrice
        : item.price;

    if (item.currency === 'crowns') {
      if (p.goldCrowns < finalPrice) {
        res.status(400).json({ ok: false, error: 'Not enough Gold Crowns.' });
        return;
      }
      p.goldCrowns -= finalPrice;
    } else if (item.currency === 'gems') {
      if (p.emberGems < finalPrice) {
        res.status(400).json({ ok: false, error: 'Not enough Ember Gems.' });
        return;
      }
      p.emberGems -= finalPrice;
    } else {
      if (p.eclipseShards < finalPrice) {
        res.status(400).json({ ok: false, error: 'Not enough Eclipse Shards.' });
        return;
      }
      p.eclipseShards -= finalPrice;
    }

    const grantSingle = (grantId: string) => {
      if (grantId === 'boost_builder_24h') {
        p.activeBoosts.extraBuilderUntil = Math.max(Date.now(), p.activeBoosts.extraBuilderUntil) + 24 * 3600_000;
        return;
      }
      if (!p.ownedItems.includes(grantId)) {
        p.ownedItems.push(grantId);
      }
      if (grantId.startsWith('pet_') && !p.companions[grantId]) {
        p.companions[grantId] = { level: 1, xp: 0, lastFedAt: 0, lastPlayedAt: 0 };
      }
    };

    if (bundleOffer) {
      for (const bid of item.bundleItemIds || []) {
        grantSingle(bid);
      }
      if (!p.ownedItems.includes(item.id)) p.ownedItems.push(item.id);
    } else {
      grantSingle(item.id);
    }

    p.wishlist = p.wishlist.filter((w) => w !== item.id);

    let unlockedTitle: string | null = null;
    for (const setDef of THEMED_SETS) {
      if (p.setCompletions.includes(setDef.id)) continue;
      const prog = getSetProgress(setDef.id, p.ownedItems, db.storeItems);
      if (prog.complete) {
        p.setCompletions.push(setDef.id);
        if (!p.unlockedTitles.includes(setDef.completionTitle)) {
          p.unlockedTitles.push(setDef.completionTitle);
          unlockedTitle = setDef.completionTitle;
        }
      }
    }

    checkAchievementsUnlock(p);
    saveDbToDisk();
    res.json({
      ok: true,
      goldCrowns: p.goldCrowns,
      emberGems: p.emberGems,
      eclipseShards: p.eclipseShards,
      ownedItems: p.ownedItems,
      activeBoosts: p.activeBoosts,
      unlockedTitle,
      player: serializePlayer(p),
    });
  });

  app.post('/api/store/gift', requireAuth, (req: AuthedRequest, res) => {
    if (!db.systemFlags.storeEnabled) {
      res.status(403).json({ ok: false, error: 'Store is disabled.' });
      return;
    }
    const sender = req.authPlayer!;
    const { itemId, recipient } = req.body as { itemId?: string; recipient?: string };
    const item = db.storeItems.find((i) => i.id === itemId && i.active);
    if (!item || item.category === 'boosts' || item.currency === 'shards' || (item.bundleItemIds && item.bundleItemIds.length)) {
      res.status(400).json({ ok: false, error: 'This item cannot be gifted.' });
      return;
    }
    const targetQuery = (recipient || '').trim().toLowerCase();
    const target = Object.values(db.players).find(
      (pl) => pl.uid !== sender.uid && (pl.uid.toLowerCase() === targetQuery || pl.username.toLowerCase() === targetQuery),
    );
    if (!target) {
      res.status(404).json({ ok: false, error: 'Recipient player not found on server.' });
      return;
    }
    if (target.ownedItems.includes(item.id)) {
      res.status(400).json({ ok: false, error: `${target.username} already owns "${item.name}".` });
      return;
    }
    const finalPrice = typeof item.salePrice === 'number' ? item.salePrice : item.price;
    if (item.currency === 'crowns') {
      if (sender.goldCrowns < finalPrice) {
        res.status(400).json({ ok: false, error: 'Not enough Gold Crowns to send this gift.' });
        return;
      }
      sender.goldCrowns -= finalPrice;
    } else {
      if (sender.emberGems < finalPrice) {
        res.status(400).json({ ok: false, error: 'Not enough Ember Gems to send this gift.' });
        return;
      }
      sender.emberGems -= finalPrice;
    }
    target.ownedItems.push(item.id);
    if (item.id.startsWith('pet_') && !target.companions[item.id]) {
      target.companions[item.id] = { level: 1, xp: 0, lastFedAt: 0, lastPlayedAt: 0 };
    }
    target.recentAchievements.unshift(`Gift from ${sender.username}: ${item.name}`);
    target.recentAchievements = target.recentAchievements.slice(0, 12);
    saveDbToDisk();
    res.json({
      ok: true,
      recipientName: target.username,
      player: serializePlayer(sender),
    });
  });

  app.post('/api/store/equip', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const { slot, itemId } = req.body as { slot?: WardrobeSlot | 'title'; itemId?: string | null };
    const foundItem = itemId ? db.storeItems.find((i) => i.id === itemId) : undefined;
    const inferredSlot = slot || (foundItem ? inferEquipSlot(foundItem) : null);
    const validSlots = new Set([
      'outfit', 'headgear', 'cape', 'gloves', 'boots', 'belt', 'shoulders', 'mask', 'eyes',
      'hairstyle', 'beard', 'tattoo', 'facepaint', 'weapon', 'shield',
      'buildingSkin', 'wallSkin', 'banner', 'heroSkin', 'companion', 'mount',
      'victoryPose', 'profileFrame', 'chatBubble', 'nameColor', 'effect', 'title',
    ]);
    if (!inferredSlot || !validSlots.has(inferredSlot)) {
      res.status(400).json({ ok: false, error: 'Invalid equipment slot.' });
      return;
    }
    if (inferredSlot === 'title') {
      if (itemId && !p.unlockedTitles.includes(itemId)) {
        res.status(403).json({ ok: false, error: 'Title not unlocked.' });
        return;
      }
      p.equippedTitle = p.equippedTitle === itemId ? null : itemId || null;
      p.equipped.title = p.equippedTitle;
      saveDbToDisk();
      res.json({ ok: true, equipped: p.equipped, equippedTitle: p.equippedTitle, player: serializePlayer(p) });
      return;
    }
    if (itemId && !p.ownedItems.includes(itemId)) {
      res.status(403).json({ ok: false, error: 'Item not owned.' });
      return;
    }
    p.equipped[inferredSlot] = p.equipped[inferredSlot] === itemId ? null : itemId || null;
    saveDbToDisk();
    res.json({ ok: true, equipped: p.equipped, player: serializePlayer(p) });
  });

  app.post('/api/store/wishlist', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const { itemId } = req.body as { itemId?: string };
    if (!itemId) {
      res.status(400).json({ ok: false, error: 'Missing itemId.' });
      return;
    }
    if (p.wishlist.includes(itemId)) {
      p.wishlist = p.wishlist.filter((id) => id !== itemId);
    } else {
      p.wishlist.push(itemId);
    }
    saveDbToDisk();
    res.json({ ok: true, wishlist: p.wishlist, player: serializePlayer(p) });
  });

  // Server-Verified Secret Access Code Redemption (5-attempt 10m lockout + attempt log)
  app.post('/api/codes/redeem', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const { code } = req.body as { code?: string };
    const now = Date.now();
    const attempt = db.codeAttempts[p.uid] || { failures: [], lockedUntil: 0 };
    attempt.failures = attempt.failures.filter((t) => now - t < 10 * 60_000);

    if (attempt.lockedUntil > now) {
      const waitMin = Math.ceil((attempt.lockedUntil - now) / 60_000);
      db.codeAttemptLogs.unshift({
        id: `att_${now}_${crypto.randomBytes(2).toString('hex')}`,
        uid: p.uid,
        success: false,
        reason: 'locked_out',
        at: now,
      });
      res.status(429).json({ ok: false, error: `Too many wrong codes. Locked for ${waitMin} min.` });
      return;
    }

    const raw = (code || '').trim();
    if (!raw || raw.length > 64) {
      res.status(400).json({ ok: false, error: 'Enter a valid access code.' });
      return;
    }

    const digest = hashAccessCode(raw);
    const match = Object.values(db.codes).find(
      (c) => c.hash === digest && !c.revoked && c.uses < c.maxUses && (!c.expiresAt || c.expiresAt > now),
    );

    if (!match) {
      attempt.failures.push(now);
      if (attempt.failures.length >= 5) {
        attempt.lockedUntil = now + 10 * 60_000;
      }
      db.codeAttempts[p.uid] = attempt;
      db.codeAttemptLogs.unshift({
        id: `att_${now}_${crypto.randomBytes(2).toString('hex')}`,
        uid: p.uid,
        success: false,
        reason: 'invalid_or_expired',
        at: now,
      });
      saveDbToDisk();
      const left = Math.max(0, 5 - attempt.failures.length);
      res.status(400).json({
        ok: false,
        error: left === 0 ? 'Too many wrong attempts — locked for 10 minutes.' : `Invalid or expired code (${left} tries left).`,
      });
      return;
    }

    if (match.usedBy.some((u) => u.uid === p.uid)) {
      res.status(400).json({ ok: false, error: 'You already redeemed this code.' });
      return;
    }

    match.uses += 1;
    match.usedBy.push({ uid: p.uid, at: now });
    attempt.failures = [];
    attempt.lockedUntil = 0;
    db.codeAttempts[p.uid] = attempt;
    db.codeAttemptLogs.unshift({
      id: `att_${now}_${crypto.randomBytes(2).toString('hex')}`,
      uid: p.uid,
      success: true,
      reason: `redeemed_${match.type}`,
      at: now,
    });

    if (match.type === 'creative' && p.role === 'Player') {
      p.role = 'Creative';
    }
    if (match.rewardCrowns > 0) p.goldCrowns += match.rewardCrowns;
    if (match.rewardGems > 0) p.emberGems += match.rewardGems;
    saveDbToDisk();
    res.json({
      ok: true,
      type: match.type,
      role: p.role,
      goldCrowns: p.goldCrowns,
      emberGems: p.emberGems,
      player: serializePlayer(p),
      message: match.type === 'creative' ? 'Creative Mode access unlocked!' : 'Reward code redeemed!',
    });
  });

  app.post('/api/reports', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const { targetType, targetId, reason, detail } = req.body as {
      targetType?: 'message' | 'group' | 'player';
      targetId?: string;
      reason?: string;
      detail?: string;
    };
    if (!targetType || !targetId || !reason) {
      res.status(400).json({ ok: false, error: 'Missing report details.' });
      return;
    }
    db.reports.unshift({
      id: `rep_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
      targetType,
      targetId: targetId.slice(0, 128),
      reporterUid: p.uid,
      reason: reason.slice(0, 120),
      detail: (detail || '').slice(0, 240),
      status: 'open',
      createdAt: Date.now(),
    });
    saveDbToDisk();
    res.json({ ok: true });
  });

  // ---- STEP 4A: SEASON PASS (60d, 50 Levels, Free + Premium) ----
  app.post('/api/pass/unlock-premium', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const now = serverNowMs();
    syncPlayerQuestsWindow(p, now);
    if (p.seasonPass.premiumUnlocked) {
      res.status(400).json({ ok: false, error: 'Premium Season Pass already unlocked.' });
      return;
    }
    if (p.emberGems < SEASON_PREMIUM_GEM_COST) {
      res.status(400).json({ ok: false, error: `Need ${SEASON_PREMIUM_GEM_COST} Ember Gems.` });
      return;
    }
    p.emberGems -= SEASON_PREMIUM_GEM_COST;
    p.seasonPass.premiumUnlocked = true;
    saveDbToDisk();
    res.json({ ok: true, player: serializePlayer(p) });
  });

  app.post('/api/pass/claim', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const now = serverNowMs();
    syncPlayerQuestsWindow(p, now);
    const { level, track } = req.body as { level?: number; track?: 'free' | 'premium' };
    const lvDef = SEASON_PASS_LEVELS.find((l) => l.level === Number(level));
    if (!lvDef) {
      res.status(404).json({ ok: false, error: 'Pass level not found.' });
      return;
    }
    const unlockedLv = getSeasonPassLevel(p.seasonPass.xp);
    if (unlockedLv < lvDef.level) {
      res.status(400).json({ ok: false, error: `Reach Season Pass Level ${lvDef.level} first.` });
      return;
    }
    if (track === 'premium') {
      if (!p.seasonPass.premiumUnlocked) {
        res.status(403).json({ ok: false, error: 'Unlock Premium Pass first.' });
        return;
      }
      if (p.seasonPass.claimedPremiumLevels.includes(lvDef.level)) {
        res.status(400).json({ ok: false, error: 'Premium reward already claimed.' });
        return;
      }
      p.seasonPass.claimedPremiumLevels.push(lvDef.level);
      p.goldCrowns += lvDef.premiumCrowns || 0;
      p.emberGems += lvDef.premiumGems || 0;
      p.eclipseShards += lvDef.premiumShards || 0;
      if (lvDef.premiumItemId) grantItemAndCheckSets(p, lvDef.premiumItemId);
      if (lvDef.rewardTitle && !p.unlockedTitles.includes(lvDef.rewardTitle)) {
        p.unlockedTitles.push(lvDef.rewardTitle);
      }
    } else {
      if (p.seasonPass.claimedFreeLevels.includes(lvDef.level)) {
        res.status(400).json({ ok: false, error: 'Free reward already claimed.' });
        return;
      }
      p.seasonPass.claimedFreeLevels.push(lvDef.level);
      p.goldCrowns += lvDef.freeCrowns || 0;
      p.emberGems += lvDef.freeGems || 0;
      p.eclipseShards += lvDef.freeShards || 0;
      if (lvDef.freeItemId) grantItemAndCheckSets(p, lvDef.freeItemId);
    }
    checkAchievementsUnlock(p);
    saveDbToDisk();
    res.json({ ok: true, player: serializePlayer(p) });
  });

  app.post('/api/admin/pass', requireAuth, requireRole(['Owner', 'Admin']), (req: AuthedRequest, res) => {
    const actor = req.authPlayer!;
    const { action, targetUid, xp } = req.body as { action?: 'grant_xp' | 'new_pass'; targetUid?: string; xp?: number };
    if (action === 'new_pass') {
      const now = serverNowMs();
      db.seasonNumber += 1;
      db.seasonStartsAtMs = now;
      db.seasonEndsAtMs = now + SEASON_DURATION_MS;
      for (const pl of Object.values(db.players)) {
        pl.seasonPass = { seasonNumber: db.seasonNumber, xp: 0, premiumUnlocked: false, claimedFreeLevels: [], claimedPremiumLevels: [] };
      }
      appendAudit(actor, 'ADMIN_NEW_SEASON_PASS', null, `Started Season Pass ${db.seasonNumber}`);
    } else {
      const target = (targetUid && db.players[targetUid]) || actor;
      target.seasonPass.xp += Math.max(60, Math.min(10000, Number(xp || 240)));
      appendAudit(actor, 'ADMIN_GRANT_PASS_XP', target.uid, `Granted pass XP to ${target.username}`);
    }
    saveDbToDisk();
    res.json({ ok: true, player: serializePlayer(actor) });
  });

  // ---- STEP 4B: DAILY & WEEKLY QUESTS + STREAKS ----
  app.post('/api/quests/progress', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const now = serverNowMs();
    const { statEvent, amount } = req.body as {
      statEvent?: QuestDef['statEvent'] | 'scouts' | 'monsters' | 'social';
      amount?: number;
    };
    const allowed = new Set(['collect', 'train', 'battle_win', 'build_upgrade', 'conquest', 'eclipse', 'companion_care', 'scouts', 'monsters', 'social']);
    if (!statEvent || !allowed.has(statEvent)) {
      res.status(400).json({ ok: false, error: 'Invalid quest activity event.' });
      return;
    }
    const clamped = Math.max(1, Math.min(5, Math.round(Number(amount || 1))));
    const unlocked = recordPlayerActivity(p, statEvent, clamped, now, 15 * clamped);
    saveDbToDisk();
    res.json({ ok: true, unlocked, player: serializePlayer(p) });
  });

  app.post('/api/quests/claim', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const now = serverNowMs();
    syncPlayerQuestsWindow(p, now);
    const { questId } = req.body as { questId?: string };
    const q = [...DAILY_QUESTS, ...WEEKLY_QUESTS].find((x) => x.id === questId);
    if (!q) {
      res.status(404).json({ ok: false, error: 'Quest not found.' });
      return;
    }
    const map = q.cadence === 'daily' ? p.quests.dailyProgress : p.quests.weeklyProgress;
    const entry = map[q.id] || { progress: 0, claimed: false };
    if (entry.claimed) {
      res.status(400).json({ ok: false, error: 'Quest reward already claimed.' });
      return;
    }
    if (entry.progress < q.target) {
      res.status(400).json({ ok: false, error: `Complete quest (${entry.progress}/${q.target}) first.` });
      return;
    }
    entry.claimed = true;
    map[q.id] = entry;
    const streakMult = getQuestStreakBonusMultiplier(p.quests.questStreak);
    const crowns = Math.round(q.rewardCrowns * streakMult);
    p.goldCrowns += crowns;
    p.emberGems += q.rewardGems;
    p.eclipseShards += q.rewardShards || 0;
    p.seasonPass.xp += q.passXp;

    const allDailyClaimed = DAILY_QUESTS.every((dq) => p.quests.dailyProgress[dq.id]?.claimed);
    if (allDailyClaimed && p.quests.lastCompletedDayKey !== p.quests.dailyKey) {
      p.quests.questStreak += 1;
      p.quests.lastCompletedDayKey = p.quests.dailyKey;
    }

    saveDbToDisk();
    res.json({ ok: true, crownsAwarded: crowns, gemsAwarded: q.rewardGems, player: serializePlayer(p) });
  });

  // ---- STEP 4C: GROUP WARS (2-Day Clan Wars) ----
  app.get('/api/wars/state', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const now = serverNowMs();
    syncGroupWars(now);
    const groupId = String(req.query.groupId || p.groupId || '');
    const wars = Object.values(db.groupWars) as unknown as WarRecordInternal[];
    const myWar = wars.find((w) => (w.groupAId === groupId || w.groupBId === groupId) && w.status !== 'ended')
      || wars.find((w) => w.groupAId === groupId || w.groupBId === groupId)
      || null;
    res.json({ ok: true, serverNowMs: now, activeWar: myWar, wars: wars.slice(0, 20) });
  });

  app.post('/api/wars/start', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const now = serverNowMs();
    syncGroupWars(now);
    const { groupId, groupName } = req.body as { groupId?: string; groupName?: string };
    const gid = (groupId || p.groupId || '').trim();
    if (!gid) {
      res.status(400).json({ ok: false, error: 'Join or create an Alliance Group first.' });
      return;
    }
    const existing = (Object.values(db.groupWars) as unknown as WarRecordInternal[]).find(
      (w) => (w.groupAId === gid || w.groupBId === gid) && w.status !== 'ended',
    );
    if (existing) {
      res.json({ ok: true, war: existing });
      return;
    }
    const roster = Object.values(db.players).filter((m) => m.groupId === gid);
    const allyMembers = roster.length ? roster : [p];
    const enemyTargets = allyMembers.slice(0, 6).map((m, idx) => ({
      uid: `npc_defender_${idx + 1}`,
      username: ['Vanguard Rook', 'Iron Bastion', 'Saffron Pike', 'Cinder Halberd', 'Obsidian Guard', 'Warden Thane'][idx % 6],
      groupId: 'clan_iron_legion',
      empireLevel: Math.max(1, m.empireLevel),
      power: computeMemberWarPower(m.empireLevel, m.wins, m.conquests),
      bestStars: 0,
      bestDestruction: 0,
      attackedBy: null,
    }));
    const warId = `war_${now}_${crypto.randomBytes(2).toString('hex')}`;
    const newWar: WarRecordInternal = {
      id: warId,
      groupAId: gid,
      groupAName: (groupName || `Alliance ${gid.slice(0, 6)}`).slice(0, 32),
      groupBId: 'clan_iron_legion',
      groupBName: 'Iron Legion',
      status: 'battle',
      startedAtMs: now - WAR_PREP_DURATION_MS,
      endsAtMs: now + WAR_BATTLE_DURATION_MS,
      scoreAStars: 0,
      scoreADestruction: 0,
      scoreBStars: Math.min(9, enemyTargets.length),
      scoreBDestruction: enemyTargets.length * 42,
      winnerGroupId: null,
      attacksUsedByUid: {},
      claimedByUids: [],
      targets: enemyTargets,
    };
    db.groupWars[warId] = newWar as unknown as Record<string, unknown>;
    saveDbToDisk();
    res.json({ ok: true, war: newWar });
  });

  app.post('/api/wars/attack', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const now = serverNowMs();
    syncGroupWars(now);
    const { warId, targetUid } = req.body as { warId?: string; targetUid?: string };
    const war = (warId ? db.groupWars[warId] : undefined) as unknown as WarRecordInternal | undefined;
    if (!war) {
      res.status(404).json({ ok: false, error: 'Group War not found.' });
      return;
    }
    if (war.status !== 'battle') {
      res.status(400).json({ ok: false, error: war.status === 'preparation' ? 'War is still in Preparation phase.' : 'War has ended.' });
      return;
    }
    const used = war.attacksUsedByUid[p.uid] || 0;
    if (used >= WAR_MAX_ATTACKS_PER_MEMBER) {
      res.status(400).json({ ok: false, error: `Maximum ${WAR_MAX_ATTACKS_PER_MEMBER} attacks per member used.` });
      return;
    }
    const tgt = war.targets.find((t) => t.uid === targetUid);
    if (!tgt) {
      res.status(404).json({ ok: false, error: 'War target not found.' });
      return;
    }
    const myPower = computeMemberWarPower(p.empireLevel, p.wins, p.conquests);
    const outcome = simulateWarAttackOutcome(myPower, tgt.power, (now % 100) + used * 17);
    war.attacksUsedByUid[p.uid] = used + 1;

    if (outcome.stars > tgt.bestStars || (outcome.stars === tgt.bestStars && outcome.destruction > tgt.bestDestruction)) {
      const starDiff = Math.max(0, outcome.stars - tgt.bestStars);
      const destDiff = Math.max(0, outcome.destruction - tgt.bestDestruction);
      tgt.bestStars = outcome.stars;
      tgt.bestDestruction = outcome.destruction;
      tgt.attackedBy = p.username;
      war.scoreAStars += starDiff;
      war.scoreADestruction += destDiff;
    }
    recordPlayerActivity(p, 'battle_win', 1, now, 75);
    recordPlayerActivity(p, 'social', 1, now, 0);
    saveDbToDisk();
    res.json({ ok: true, stars: outcome.stars, destruction: outcome.destruction, war, player: serializePlayer(p) });
  });

  app.post('/api/wars/claim', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const now = serverNowMs();
    syncGroupWars(now);
    const { warId } = req.body as { warId?: string };
    const war = (warId ? db.groupWars[warId] : undefined) as unknown as WarRecordInternal | undefined;
    if (!war) {
      res.status(404).json({ ok: false, error: 'War not found.' });
      return;
    }
    if (war.status !== 'ended') {
      res.status(400).json({ ok: false, error: 'Wait until the 2-day War finishes to claim the War Chest.' });
      return;
    }
    if (war.claimedByUids.includes(p.uid)) {
      res.status(400).json({ ok: false, error: 'War Chest already claimed.' });
      return;
    }
    war.claimedByUids.push(p.uid);
    const won = war.winnerGroupId === war.groupAId;
    const reward = getWarChestReward(won);
    p.goldCrowns += reward.crowns;
    p.emberGems += reward.gems;
    p.seasonPass.xp += reward.passXp;
    saveDbToDisk();
    res.json({ ok: true, won, reward, player: serializePlayer(p) });
  });

  app.post('/api/admin/wars/advance', requireAuth, requireRole(['Owner', 'Admin']), (req: AuthedRequest, res) => {
    const actor = req.authPlayer!;
    const { warId } = req.body as { warId?: string };
    const war = (warId ? db.groupWars[warId] : undefined) as unknown as WarRecordInternal | undefined;
    if (!war) {
      res.status(404).json({ ok: false, error: 'War not found.' });
      return;
    }
    if (war.status === 'preparation') {
      war.status = 'battle';
    } else if (war.status === 'battle') {
      war.status = 'ended';
      war.winnerGroupId = war.scoreAStars >= war.scoreBStars ? war.groupAId : war.groupBId;
    }
    appendAudit(actor, 'ADVANCE_WAR', war.id, `Advanced Group War ${war.id} to ${war.status}`);
    saveDbToDisk();
    res.json({ ok: true, war });
  });

  // ---- STEP 4D: COMPANIONS & MOUNTS ----
  app.post('/api/companions/action', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const now = serverNowMs();
    const { companionId, action } = req.body as {
      companionId?: string;
      action?: 'feed' | 'play' | 'equip' | 'adopt_starter';
    };
    const def = COMPANION_DEFS.find((c) => c.id === companionId);
    if (!def) {
      res.status(404).json({ ok: false, error: 'Companion or mount not found.' });
      return;
    }
    if (action === 'adopt_starter' && def.id === 'pet_wolf_pup') {
      if (!p.ownedItems.includes('pet_wolf_pup')) p.ownedItems.push('pet_wolf_pup');
      if (!p.companions.pet_wolf_pup) p.companions.pet_wolf_pup = { level: 1, xp: 0, lastFedAt: 0, lastPlayedAt: 0 };
      p.equipped.companion = 'pet_wolf_pup';
      checkAchievementsUnlock(p);
      saveDbToDisk();
      res.json({ ok: true, player: serializePlayer(p) });
      return;
    }
    if (!p.ownedItems.includes(def.id)) {
      res.status(403).json({ ok: false, error: `Unlock ${def.name} in the Store or Season Pass first.` });
      return;
    }
    if (!p.companions[def.id]) {
      p.companions[def.id] = { level: 1, xp: 0, lastFedAt: 0, lastPlayedAt: 0 };
    }
    const cState = p.companions[def.id];
    if (action === 'equip') {
      const slot = def.kind === 'mount' ? 'mount' : 'companion';
      p.equipped[slot] = p.equipped[slot] === def.id ? null : def.id;
      saveDbToDisk();
      res.json({ ok: true, player: serializePlayer(p) });
      return;
    }
    if (action === 'feed') {
      if (now - cState.lastFedAt < COMPANION_ACTION_COOLDOWN_MS) {
        res.status(400).json({ ok: false, error: `${def.name} is still full — wait a few seconds.` });
        return;
      }
      cState.lastFedAt = now;
      cState.xp += COMPANION_FEED_XP;
    } else if (action === 'play') {
      if (now - cState.lastPlayedAt < COMPANION_ACTION_COOLDOWN_MS) {
        res.status(400).json({ ok: false, error: `${def.name} is resting — wait a few seconds.` });
        return;
      }
      cState.lastPlayedAt = now;
      cState.xp += COMPANION_PLAY_XP;
    }
    cState.level = getCompanionLevelFromXp(cState.xp);
    recordPlayerActivity(p, 'companion_care', 1, now, 30);
    saveDbToDisk();
    res.json({ ok: true, companion: cState, player: serializePlayer(p) });
  });

  // ---- STEP 4E: ACHIEVEMENTS, TITLES & PROFILE SHOWCASE ----
  app.post('/api/achievements/progress', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const now = serverNowMs();
    const { statKey, amount } = req.body as { statKey?: string; amount?: number };
    const validKeys = new Set(['builds', 'wins', 'scouts', 'monsters', 'social', 'items']);
    if (!statKey || !validKeys.has(statKey)) {
      res.status(400).json({ ok: false, error: 'Invalid achievement statKey.' });
      return;
    }
    p.achievements.stats[statKey] = (p.achievements.stats[statKey] || 0) + Math.max(1, Math.min(5, Number(amount || 1)));
    const newlyUnlocked = checkAchievementsUnlock(p);
    if (newlyUnlocked.length > 0) {
      p.seasonPass.xp += newlyUnlocked.length * 40;
    }
    void now;
    saveDbToDisk();
    res.json({ ok: true, newlyUnlocked, player: serializePlayer(p) });
  });

  app.post('/api/achievements/equip-title', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const { title } = req.body as { title?: string | null };
    if (title && !p.unlockedTitles.includes(title)) {
      res.status(403).json({ ok: false, error: 'Title not unlocked yet.' });
      return;
    }
    p.equippedTitle = title || null;
    p.equipped.title = p.equippedTitle;
    saveDbToDisk();
    res.json({ ok: true, player: serializePlayer(p) });
  });

  app.post('/api/achievements/showcase', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const { badges } = req.body as { badges?: string[] };
    if (!Array.isArray(badges)) {
      res.status(400).json({ ok: false, error: 'Invalid showcase array.' });
      return;
    }
    p.profileShowcase = badges.slice(0, 3).map((b) => String(b).slice(0, 64));
    saveDbToDisk();
    res.json({ ok: true, player: serializePlayer(p) });
  });

  app.post('/api/codex/claim-tab', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const { tabId, discoveredIds } = req.body as { tabId?: string; discoveredIds?: string[] };
    const tab = CODEX_TABS.find((t) => t.id === tabId);
    if (!tab) {
      res.status(400).json({ ok: false, error: 'Unknown Codex category.' });
      return;
    }
    if (!Array.isArray(discoveredIds) || !isCodexTabComplete(tab.id as CodexTabId, discoveredIds)) {
      res.status(400).json({ ok: false, error: 'Discover every entry in this Codex tab first.' });
      return;
    }
    if (!Array.isArray(p.codexClaimedTabs)) p.codexClaimedTabs = [];
    if (p.codexClaimedTabs.includes(tab.id)) {
      res.status(400).json({ ok: false, error: 'Codex tab reward already claimed.' });
      return;
    }
    p.codexClaimedTabs.push(tab.id);
    p.goldCrowns += tab.rewardCrowns;
    p.emberGems += tab.rewardGems;
    if (tab.rewardTitle && !p.unlockedTitles.includes(tab.rewardTitle)) {
      p.unlockedTitles.push(tab.rewardTitle);
    }
    saveDbToDisk();
    res.json({ ok: true, rewardCrowns: tab.rewardCrowns, rewardGems: tab.rewardGems, rewardTitle: tab.rewardTitle, player: serializePlayer(p) });
  });

  // ---- STEP 4F: PHOTO MODE & COMMUNITY FEED (Under-13 Upload Disabled) ----
  app.post('/api/photos/post', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const now = serverNowMs();
    if (!canSharePhotoToFeed(p.ageGroup)) {
      res.status(403).json({
        ok: false,
        error: 'Photo feed sharing is disabled for Under-13 accounts. You may still download PNG snapshots locally.',
      });
      return;
    }
    const { caption, filter, frame, pose, imageDataUrl } = req.body as {
      caption?: string;
      filter?: string;
      frame?: string;
      pose?: string;
      imageDataUrl?: string;
    };
    const cleanCaption = (caption || 'Greetings from my valley!').trim().slice(0, 120);
    if (hasProfanity(cleanCaption)) {
      res.status(400).json({ ok: false, error: 'Caption contains blocked words.' });
      return;
    }
    if (!imageDataUrl || !imageDataUrl.startsWith('data:image/') || imageDataUrl.length > 480_000) {
      res.status(400).json({ ok: false, error: 'Invalid or oversized photo snapshot.' });
      return;
    }
    const post = {
      id: `photo_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
      authorUid: p.uid,
      authorName: p.username,
      authorTitle: p.equippedTitle,
      caption: cleanCaption,
      filter: (filter || 'none').slice(0, 24),
      frame: (frame || 'none').slice(0, 24),
      pose: (pose || 'idle').slice(0, 24),
      imageDataUrl,
      likes: [] as string[],
      createdAt: now,
    };
    db.photoFeed.unshift(post);
    if (db.photoFeed.length > 60) db.photoFeed.length = 60;
    recordPlayerActivity(p, 'social', 1, now, 35);
    saveDbToDisk();
    res.json({ ok: true, post, player: serializePlayer(p) });
  });

  app.post('/api/photos/like', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const { photoId } = req.body as { photoId?: string };
    const photo = db.photoFeed.find((ph) => ph.id === photoId && !ph.hidden);
    if (!photo) {
      res.status(404).json({ ok: false, error: 'Photo not found.' });
      return;
    }
    if (photo.likes.includes(p.uid)) {
      photo.likes = photo.likes.filter((u) => u !== p.uid);
    } else {
      photo.likes.push(p.uid);
    }
    saveDbToDisk();
    res.json({ ok: true, likes: photo.likes });
  });

  app.post('/api/admin/photos/moderate', requireAuth, requireRole(['Owner', 'Admin', 'Moderator']), (req: AuthedRequest, res) => {
    const actor = req.authPlayer!;
    const { photoId, hidden } = req.body as { photoId?: string; hidden?: boolean };
    const photo = db.photoFeed.find((ph) => ph.id === photoId);
    if (!photo) {
      res.status(404).json({ ok: false, error: 'Photo not found.' });
      return;
    }
    photo.hidden = Boolean(hidden);
    appendAudit(actor, 'MODERATE_PHOTO', photo.id, `${photo.hidden ? 'Hid' : 'Restored'} photo by ${photo.authorName}`);
    saveDbToDisk();
    res.json({ ok: true });
  });

  // ---- ADMIN & OWNER ROUTES (Enforced by verifyIdToken + role) ----
  app.get('/api/admin/overview', requireAuth, requireRole(['Owner', 'Admin', 'Moderator']), (_req, res) => {
    const now = serverNowMs();
    syncEventLifecycle(now);
    const players = Object.values(db.players);
    const onlineCutoff = Date.now() - 10 * 60_000;
    const onlinePlayers = players.filter((p) => p.lastSeenAt >= onlineCutoff).length;
    const openReports = db.reports.filter((r) => r.status === 'open');
    res.json({
      ok: true,
      serverNowMs: now,
      stats: {
        totalAccounts: players.length,
        onlinePlayers,
        activeWorldsEstimate: players.length,
        recentSignups24h: players.filter((p) => Date.now() - p.createdAt < 86_400_000).length,
        openReportsCount: openReports.length,
      },
      players: players.map((p) => ({
        uid: p.uid,
        username: p.username,
        role: p.role,
        goldCrowns: p.goldCrowns,
        emberGems: p.emberGems,
        rankPoints: p.rankPoints,
        empireLevel: p.empireLevel,
        warnings: p.warnings,
        mutedUntil: p.mutedUntil,
        bannedUntil: p.bannedUntil,
        banReason: p.banReason,
      })),
      codes: Object.values(db.codes).map((c) => ({
        id: c.id,
        label: c.label,
        type: c.type,
        maxUses: c.maxUses,
        uses: c.uses,
        expiresAt: c.expiresAt,
        rewardCrowns: c.rewardCrowns,
        rewardGems: c.rewardGems,
        revoked: c.revoked,
        usedByCount: c.usedBy.length,
      })),
      codeAttemptLogs: db.codeAttemptLogs.slice(0, 50),
      events: db.events,
      eclipseState: db.eclipseState,
      storeItems: db.storeItems,
      reports: db.reports.slice(0, 50),
      photoFeed: db.photoFeed.slice(0, 30),
      announcements: db.announcements,
      auditLogs: db.auditLogs.slice(0, 120).map((log) => ({
        ...log,
        summary: log.detail,
        at: log.createdAt,
      })),
      systemFlags: db.systemFlags,
      balanceOverrides: db.balanceOverrides,
      seasonNumber: db.seasonNumber,
      seasonEndsAtMs: db.seasonEndsAtMs,
      catalogOverrides: db.catalogOverrides,
      castleContest: db.castleContest,
      castleGallery: db.castleGallery.slice(0, 80),
    });
  });

  app.post('/api/admin/set-role', requireAuth, requireRole(['Owner', 'Admin']), (req: AuthedRequest, res) => {
    const actor = req.authPlayer!;
    const { targetUid, role } = req.body as { targetUid?: string; role?: RoleName };
    if (!targetUid || !role || !['Admin', 'Moderator', 'Creative', 'Player'].includes(role)) {
      res.status(400).json({ ok: false, error: 'Invalid targetUid or role.' });
      return;
    }
    const target = db.players[targetUid];
    if (!target) {
      res.status(404).json({ ok: false, error: 'Player not found.' });
      return;
    }
    if (target.role === 'Owner') {
      res.status(403).json({ ok: false, error: 'Owner role cannot be altered.' });
      return;
    }
    if ((role === 'Admin' || target.role === 'Admin') && actor.role !== 'Owner') {
      res.status(403).json({ ok: false, error: 'Only the Owner can grant or remove Admin roles.' });
      return;
    }
    const prev = target.role;
    target.role = role;
    appendAudit(actor, 'SET_ROLE', target.uid, `Changed ${target.username} role from ${prev} to ${role}`);
    saveDbToDisk();
    res.json({ ok: true });
  });

  app.post('/api/admin/player-action', requireAuth, requireRole(['Owner', 'Admin', 'Moderator']), (req: AuthedRequest, res) => {
    const actor = req.authPlayer!;
    const { targetUid, action, amount, currency, itemId, reason, durationMinutes, newUsername } = req.body as {
      targetUid?: string;
      action?: 'grant_currency' | 'grant_item' | 'reset_rank' | 'warn' | 'mute' | 'ban' | 'unban' | 'rename';
      amount?: number;
      currency?: 'crowns' | 'gems';
      itemId?: string;
      reason?: string;
      durationMinutes?: number;
      newUsername?: string;
    };
    const target = targetUid ? db.players[targetUid] : undefined;
    if (!target || !action) {
      res.status(404).json({ ok: false, error: 'Player or action not found.' });
      return;
    }
    if (action === 'grant_currency' || action === 'grant_item' || action === 'reset_rank') {
      if (actor.role === 'Moderator') {
        res.status(403).json({ ok: false, error: 'Admins/Owner only for economy actions.' });
        return;
      }
    }

    if (action === 'grant_currency') {
      const delta = Math.round(Number(amount || 0));
      if (currency === 'gems') target.emberGems = Math.max(0, target.emberGems + delta);
      else target.goldCrowns = Math.max(0, target.goldCrowns + delta);
      appendAudit(actor, 'GRANT_CURRENCY', target.uid, `${delta >= 0 ? '+' : ''}${delta} ${currency || 'crowns'} to ${target.username}`);
    } else if (action === 'grant_item' && itemId) {
      if (!target.ownedItems.includes(itemId)) target.ownedItems.push(itemId);
      appendAudit(actor, 'GRANT_ITEM', target.uid, `Granted ${itemId} to ${target.username}`);
    } else if (action === 'reset_rank') {
      target.rankPoints = 0;
      target.winStreak = 0;
      appendAudit(actor, 'RESET_RANK', target.uid, `Reset rank points for ${target.username}`);
    } else if (action === 'warn') {
      target.warnings += 1;
      appendAudit(actor, 'WARN_PLAYER', target.uid, `Warned ${target.username}: ${reason || 'Rule notice'}`);
    } else if (action === 'mute') {
      const mins = Math.max(5, Number(durationMinutes || 60));
      target.mutedUntil = Date.now() + mins * 60_000;
      appendAudit(actor, 'MUTE_PLAYER', target.uid, `Muted ${target.username} for ${mins}m: ${reason || 'Chat violation'}`);
    } else if (action === 'ban') {
      if (target.role === 'Owner') {
        res.status(403).json({ ok: false, error: 'Cannot ban Owner.' });
        return;
      }
      const mins = Math.max(15, Number(durationMinutes || 1440));
      target.bannedUntil = Date.now() + mins * 60_000;
      target.banReason = (reason || 'Terms violation').slice(0, 200);
      appendAudit(actor, 'BAN_PLAYER', target.uid, `Banned ${target.username} for ${mins}m: ${target.banReason}`);
    } else if (action === 'unban') {
      target.bannedUntil = 0;
      target.mutedUntil = 0;
      target.banReason = '';
      appendAudit(actor, 'UNBAN_PLAYER', target.uid, `Unbanned/unmuted ${target.username}`);
    } else if (action === 'rename' && newUsername) {
      const prevName = target.username;
      target.username = newUsername.trim().slice(0, 24) || 'Citizen';
      appendAudit(actor, 'RENAME_PLAYER', target.uid, `Renamed ${prevName} to ${target.username}`);
    }

    saveDbToDisk();
    res.json({ ok: true });
  });

  app.post('/api/admin/unlimited', requireAuth, requireRole(['Owner', 'Admin']), (req: AuthedRequest, res) => {
    const actor = req.authPlayer!;
    actor.unlimitedMode = Boolean(req.body?.enabled);
    appendAudit(actor, 'ADMIN_UNLIMITED_TOGGLE', actor.uid, `Set Unlimited Mode = ${actor.unlimitedMode}`);
    saveDbToDisk();
    res.json({ ok: true, unlimitedMode: actor.unlimitedMode });
  });

  app.post('/api/admin/inspect-world', requireAuth, requireRole(['Owner', 'Admin']), (req: AuthedRequest, res) => {
    const actor = req.authPlayer!;
    const { worldId, targetUid } = req.body as { worldId?: string; targetUid?: string };
    appendAudit(actor, 'INVISIBLE_SPECTATE', targetUid || worldId || 'unknown', `Invisible admin inspection of world ${worldId || 'unknown'}`);
    saveDbToDisk();
    res.json({ ok: true });
  });

  app.post('/api/admin/codes', requireAuth, requireRole(['Owner', 'Admin']), (req: AuthedRequest, res) => {
    const actor = req.authPlayer!;
    const { action, codeId, rawCode, label, type, maxUses, expiryDays, rewardCrowns, rewardGems } = req.body as {
      action?: 'create' | 'revoke';
      codeId?: string;
      rawCode?: string;
      label?: string;
      type?: 'creative' | 'reward';
      maxUses?: number;
      expiryDays?: number | null;
      rewardCrowns?: number;
      rewardGems?: number;
    };
    if (action === 'revoke' && codeId && db.codes[codeId]) {
      db.codes[codeId].revoked = true;
      appendAudit(actor, 'REVOKE_CODE', codeId, `Revoked code ${db.codes[codeId].label}`);
      saveDbToDisk();
      res.json({ ok: true });
      return;
    }
    const plain = (rawCode && rawCode.trim()) || `EMBR-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const id = `code_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`;
    const rec: ServerAccessCode = {
      id,
      hash: hashAccessCode(plain),
      label: (label || 'Special Code').slice(0, 48),
      type: type === 'reward' ? 'reward' : 'creative',
      maxUses: Math.max(1, Math.min(1000, Number(maxUses || 1))),
      uses: 0,
      expiresAt: expiryDays && expiryDays > 0 ? Date.now() + expiryDays * 86_400_000 : null,
      rewardCrowns: Math.max(0, Number(rewardCrowns || 0)),
      rewardGems: Math.max(0, Number(rewardGems || 0)),
      revoked: false,
      createdByUid: actor.uid,
      createdAt: Date.now(),
      usedBy: [],
    };
    db.codes[id] = rec;
    appendAudit(actor, 'CREATE_CODE', id, `Created ${rec.type} code "${rec.label}" (maxUses=${rec.maxUses})`);
    saveDbToDisk();
    res.json({ ok: true, id, plaintextOnce: plain });
  });

  app.post('/api/admin/events', requireAuth, requireRole(['Owner', 'Admin']), (req: AuthedRequest, res) => {
    const actor = req.authPlayer!;
    const { action, event } = req.body as { action?: 'save' | 'delete'; event?: ServerEventItem };
    if (!event || !event.id) {
      res.status(400).json({ ok: false, error: 'Invalid event payload.' });
      return;
    }
    if (action === 'delete') {
      db.events = db.events.filter((e) => e.id !== event.id);
      appendAudit(actor, 'DELETE_EVENT', event.id, `Deleted event ${event.id}`);
    } else {
      const idx = db.events.findIndex((e) => e.id === event.id);
      if (idx >= 0) db.events[idx] = event;
      else db.events.unshift(event);
      appendAudit(actor, 'SAVE_EVENT', event.id, `Saved event "${event.title}" (${event.status})`);
    }
    saveDbToDisk();
    res.json({ ok: true, events: db.events });
  });

  app.post('/api/admin/events/fast-forward', requireAuth, requireRole(['Owner', 'Admin']), (req: AuthedRequest, res) => {
    const actor = req.authPlayer!;
    const { preset } = req.body as {
      preset?: 'week1' | 'week2' | 'week3' | 'week4' | 'grace' | 'past' | 'reset';
    };
    const ev = db.events.find((e) => e.id === ECLIPSE_EVENT_ID);
    if (!ev) {
      res.status(404).json({ ok: false, error: 'Ember Eclipse event missing.' });
      return;
    }
    const realNow = Date.now();
    const day = 86_400_000;
    if (preset === 'reset') {
      db.adminTimeOffsetMs = 0;
      ev.startAtMs = realNow - 3600_000;
      ev.endAtMs = ev.startAtMs + ECLIPSE_DURATION_MS;
      ev.graceEndAtMs = ev.endAtMs + ECLIPSE_GRACE_MS;
      db.eclipseState.beaconProgress = 1850;
      db.eclipseState.titanHp = db.eclipseState.titanMaxHp;
    } else if (preset === 'week1') {
      db.adminTimeOffsetMs = ev.startAtMs + 1 * day - realNow;
    } else if (preset === 'week2') {
      db.adminTimeOffsetMs = ev.startAtMs + 8 * day - realNow;
      db.eclipseState.beaconProgress = Math.max(db.eclipseState.beaconProgress, 3200);
    } else if (preset === 'week3') {
      db.adminTimeOffsetMs = ev.startAtMs + 15 * day - realNow;
      db.eclipseState.beaconProgress = Math.max(db.eclipseState.beaconProgress, 6200);
    } else if (preset === 'week4') {
      db.adminTimeOffsetMs = ev.startAtMs + 22 * day - realNow;
      db.eclipseState.beaconProgress = Math.max(db.eclipseState.beaconProgress, 8600);
    } else if (preset === 'grace') {
      db.adminTimeOffsetMs = ev.endAtMs + 3600_000 - realNow;
      db.eclipseState.beaconProgress = db.eclipseState.beaconTarget;
      db.eclipseState.titanHp = 0;
    } else if (preset === 'past') {
      const graceEnd = ev.graceEndAtMs ?? ev.endAtMs + ECLIPSE_GRACE_MS;
      db.adminTimeOffsetMs = graceEnd + 3600_000 - realNow;
    }
    const simNow = serverNowMs();
    syncEventLifecycle(simNow);
    appendAudit(actor, 'FAST_FORWARD_ECLIPSE', ev.id, `Previewed Ember Eclipse phase "${preset || 'week1'}"`);
    saveDbToDisk();
    res.json({ ok: true, serverNowMs: simNow, events: db.events, eclipseState: db.eclipseState });
  });

  app.post('/api/admin/store', requireAuth, requireRole(['Owner', 'Admin']), (req: AuthedRequest, res) => {
    const actor = req.authPlayer!;
    const { action, item } = req.body as { action?: 'save' | 'delete'; item?: ServerStoreItem };
    if (!item || !item.id) {
      res.status(400).json({ ok: false, error: 'Invalid store item.' });
      return;
    }
    if (action === 'delete') {
      db.storeItems = db.storeItems.filter((i) => i.id !== item.id);
      appendAudit(actor, 'DELETE_STORE_ITEM', item.id, `Removed store item ${item.id}`);
    } else {
      const idx = db.storeItems.findIndex((i) => i.id === item.id);
      if (idx >= 0) db.storeItems[idx] = item;
      else db.storeItems.unshift(item);
      appendAudit(actor, 'SAVE_STORE_ITEM', item.id, `Updated store item "${item.name}" (${item.price} ${item.currency})`);
    }
    saveDbToDisk();
    res.json({ ok: true, storeItems: db.storeItems });
  });

  app.post('/api/admin/announcement', requireAuth, requireRole(['Owner', 'Admin']), (req: AuthedRequest, res) => {
    const actor = req.authPlayer!;
    const { title, body } = req.body as { title?: string; body?: string };
    if (!title || !body) {
      res.status(400).json({ ok: false, error: 'Missing announcement title/body.' });
      return;
    }
    db.announcements.unshift({
      id: `ann_${Date.now()}`,
      title: title.slice(0, 80),
      body: body.slice(0, 240),
      createdAt: Date.now(),
      active: true,
    });
    appendAudit(actor, 'SEND_ANNOUNCEMENT', null, `Published announcement "${title.slice(0, 60)}"`);
    saveDbToDisk();
    res.json({ ok: true });
  });

  app.post('/api/admin/moderate', requireAuth, requireRole(['Owner', 'Admin', 'Moderator']), (req: AuthedRequest, res) => {
    const actor = req.authPlayer!;
    const { reportId, resolutionNote } = req.body as { reportId?: string; resolutionNote?: string };
    const rep = db.reports.find((r) => r.id === reportId);
    if (!rep) {
      res.status(404).json({ ok: false, error: 'Report not found.' });
      return;
    }
    rep.status = 'resolved';
    appendAudit(actor, 'RESOLVE_REPORT', rep.id, `Resolved ${rep.targetType} report (${rep.targetId}): ${resolutionNote || 'Reviewed'}`);
    saveDbToDisk();
    res.json({ ok: true });
  });

  app.post('/api/admin/balance', requireAuth, requireRole(['Owner', 'Admin']), (req: AuthedRequest, res) => {
    const actor = req.authPlayer!;
    const body = req.body as Partial<ServerDatabase['balanceOverrides']>;
    db.balanceOverrides = {
      gatherMultiplier: Math.max(0.25, Math.min(5, Number(body.gatherMultiplier ?? db.balanceOverrides.gatherMultiplier))),
      unitDamageMultiplier: Math.max(0.25, Math.min(5, Number(body.unitDamageMultiplier ?? db.balanceOverrides.unitDamageMultiplier))),
      raidIntervalMultiplier: Math.max(0.25, Math.min(5, Number(body.raidIntervalMultiplier ?? db.balanceOverrides.raidIntervalMultiplier))),
      buildSpeedMultiplier: Math.max(0.25, Math.min(5, Number(body.buildSpeedMultiplier ?? db.balanceOverrides.buildSpeedMultiplier))),
    };
    appendAudit(actor, 'UPDATE_BALANCE', null, JSON.stringify(db.balanceOverrides));
    saveDbToDisk();
    res.json({ ok: true, balanceOverrides: db.balanceOverrides });
  });

  app.post('/api/admin/season', requireAuth, requireRole(['Owner', 'Admin']), (req: AuthedRequest, res) => {
    const actor = req.authPlayer!;
    const { action, targetUid } = req.body as { action?: 'new_season' | 'remove_score'; targetUid?: string };
    if (action === 'remove_score' && targetUid && db.players[targetUid]) {
      db.players[targetUid].rankPoints = 0;
      db.players[targetUid].conquests = 0;
      db.players[targetUid].fastestConquestSec = null;
      appendAudit(actor, 'REMOVE_SCORE', targetUid, `Removed leaderboard scores for ${db.players[targetUid].username}`);
    } else if (action === 'new_season') {
      const sorted = Object.values(db.players).sort((a, b) => b.rankPoints - a.rankPoints);
      sorted.slice(0, 3).forEach((winner, idx) => {
        winner.emberGems += [30, 20, 10][idx];
        winner.goldCrowns += [400, 250, 150][idx];
        winner.recentAchievements.unshift(`Season ${db.seasonNumber} Top #${idx + 1}`);
        winner.recentAchievements = winner.recentAchievements.slice(0, 10);
      });
      for (const pl of sorted) {
        pl.rankPoints = Math.floor(pl.rankPoints * 0.25);
        pl.winStreak = 0;
      }
      db.seasonNumber += 1;
      db.seasonEndsAtMs = Date.now() + 30 * 86_400_000;
      appendAudit(actor, 'SEASON_ROLLOVER', null, `Started Season ${db.seasonNumber} and rewarded Top 3`);
    }
    saveDbToDisk();
    res.json({ ok: true, seasonNumber: db.seasonNumber, seasonEndsAtMs: db.seasonEndsAtMs });
  });

  app.post('/api/admin/system', requireAuth, requireRole(['Owner', 'Admin']), (req: AuthedRequest, res) => {
    const actor = req.authPlayer!;
    const body = req.body as Partial<ServerDatabase['systemFlags']>;
    db.systemFlags = {
      ...db.systemFlags,
      ...(typeof body.maintenanceMode === 'boolean' ? { maintenanceMode: body.maintenanceMode } : {}),
      ...(typeof body.maintenanceMessage === 'string' ? { maintenanceMessage: body.maintenanceMessage.slice(0, 240) } : {}),
      ...(typeof body.chatEnabled === 'boolean' ? { chatEnabled: body.chatEnabled } : {}),
      ...(typeof body.storeEnabled === 'boolean' ? { storeEnabled: body.storeEnabled } : {}),
      ...(typeof body.spectatingEnabled === 'boolean' ? { spectatingEnabled: body.spectatingEnabled } : {}),
    };
    appendAudit(actor, 'UPDATE_SYSTEM_FLAGS', null, JSON.stringify(db.systemFlags));
    saveDbToDisk();
    res.json({ ok: true, systemFlags: db.systemFlags });
  });

  // =========================================================
  // DESKTOP & CLARITY ROUTES (Research, Trade, Diplomacy, Expeditions, Blueprints, Replays, Admin)
  // =========================================================

  app.get('/api/clarity/state', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    res.json({
      ok: true,
      serverNowMs: serverNowMs(),
      clarityData: p.clarityData,
      adminClarityConfig: db.adminClarityConfig,
    });
  });

  app.post('/api/research/start', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const { techId } = req.body as { techId?: string };
    const tech = RESEARCH_TREE.find((t) => t.id === techId);
    if (!tech) {
      res.status(404).json({ ok: false, error: 'Technology not found.' });
      return;
    }
    const cd = p.clarityData!;
    if (cd.completedTechs.includes(tech.id)) {
      res.status(400).json({ ok: false, error: 'Technology already completed.' });
      return;
    }
    if (cd.activeResearch) {
      res.status(400).json({ ok: false, error: 'Another research project is active.' });
      return;
    }
    if (tech.prereqId && !cd.completedTechs.includes(tech.prereqId)) {
      res.status(400).json({ ok: false, error: 'Prerequisite research not completed.' });
      return;
    }
    const now = serverNowMs();
    const speedMult = Math.max(0.25, db.adminClarityConfig.researchSpeedMult || 1);
    const durMs = Math.round((tech.durationSec / speedMult) * 1000);
    cd.activeResearch = { techId: tech.id, endsAtMs: now + durMs };
    saveDbToDisk();
    res.json({ ok: true, serverNowMs: now, activeResearch: cd.activeResearch });
  });

  app.post('/api/research/complete', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const cd = p.clarityData!;
    if (!cd.activeResearch) {
      res.status(400).json({ ok: false, error: 'No active research.' });
      return;
    }
    const now = serverNowMs();
    if (now + 2000 < cd.activeResearch.endsAtMs) {
      res.status(400).json({ ok: false, error: 'Research is still in progress on server clock.' });
      return;
    }
    const completedId = cd.activeResearch.techId;
    cd.activeResearch = null;
    if (!cd.completedTechs.includes(completedId)) {
      cd.completedTechs.push(completedId);
    }
    saveDbToDisk();
    res.json({ ok: true, completedTechId: completedId, completedTechs: cd.completedTechs });
  });

  app.post('/api/trade/dispatch', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const { routeId, escorted } = req.body as { routeId?: TradeRouteId; escorted?: boolean };
    const route = TRADE_ROUTES.find((r) => r.id === routeId);
    if (!route) {
      res.status(404).json({ ok: false, error: 'Trade route not found.' });
      return;
    }
    const cd = p.clarityData!;
    if (cd.activeCaravans.length >= 4) {
      res.status(400).json({ ok: false, error: 'Max 4 active caravans.' });
      return;
    }
    const now = serverNowMs();
    const item = {
      id: `sc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      routeId: route.id,
      escorted: Boolean(escorted),
      endsAtMs: now + route.durationSec * 1000,
    };
    cd.activeCaravans.push(item);
    saveDbToDisk();
    res.json({ ok: true, caravan: item, serverNowMs: now });
  });

  app.post('/api/trade/claim', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const { caravanId } = req.body as { caravanId?: string };
    const cd = p.clarityData!;
    const idx = cd.activeCaravans.findIndex((c) => c.id === caravanId);
    if (idx < 0) {
      res.status(404).json({ ok: false, error: 'Caravan not found.' });
      return;
    }
    const caravan = cd.activeCaravans[idx];
    const now = serverNowMs();
    if (now + 2000 < caravan.endsAtMs) {
      res.status(400).json({ ok: false, error: 'Caravan is still on the road.' });
      return;
    }
    cd.activeCaravans.splice(idx, 1);
    const route = TRADE_ROUTES.find((r) => r.id === caravan.routeId)!;
    const factionKey = caravan.routeId === 'ironhold_road' ? 'ironhold' : caravan.routeId === 'sunreach_trail' ? 'sunreach' : 'frostspire';
    const tradePactBonus = (cd.diplomacy[factionKey]?.tradePactUntilMs ?? 0) > now;
    const outcome = computeCaravanReturn(route, {
      escorted: caravan.escorted,
      tradePactBonus,
      merchantBonus: false,
      rngValue: Math.random(),
    });
    const mult = Math.max(0.5, db.adminClarityConfig.caravanProfitMult || 1);
    const payout = Math.round(outcome.payout * mult);
    saveDbToDisk();
    res.json({ ok: true, ambushed: outcome.ambushed, resource: route.rewardResource, payout });
  });

  app.post('/api/diplomacy/action', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const { factionId, action } = req.body as {
      factionId?: DiplomaticFactionId;
      action?: 'gift' | 'peace' | 'trade_pact' | 'joint_attack';
    };
    const cfg = factionId ? DIPLOMACY_FACTIONS[factionId] : null;
    if (!cfg || !factionId) {
      res.status(404).json({ ok: false, error: 'Faction not found.' });
      return;
    }
    const cd = p.clarityData!;
    const cur = cd.diplomacy[factionId] || { relation: cfg.initialRelation, peaceUntilMs: 0, tradePactUntilMs: 0 };
    const now = serverNowMs();
    if (action === 'gift') {
      cur.relation = Math.min(100, cur.relation + cfg.giftRelationGain);
    } else if (action === 'peace') {
      if (cur.relation < cfg.peaceMinRelation) {
        res.status(400).json({ ok: false, error: `Requires ${cfg.peaceMinRelation}+ relation.` });
        return;
      }
      cur.peaceUntilMs = now + 10 * 60_000;
    } else if (action === 'trade_pact') {
      if (cur.relation < cfg.tradeMinRelation) {
        res.status(400).json({ ok: false, error: `Requires ${cfg.tradeMinRelation}+ relation.` });
        return;
      }
      cur.tradePactUntilMs = now + 12 * 60_000;
    } else if (action === 'joint_attack') {
      if (cur.relation < cfg.allyMinRelation) {
        res.status(400).json({ ok: false, error: `Requires ${cfg.allyMinRelation}+ relation.` });
        return;
      }
    }
    cd.diplomacy[factionId] = cur;
    saveDbToDisk();
    res.json({ ok: true, diplomacy: cd.diplomacy });
  });

  app.post('/api/expeditions/start', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const { expeditionId } = req.body as { expeditionId?: string };
    const def = EXPEDITIONS.find((e) => e.id === expeditionId);
    if (!def) {
      res.status(404).json({ ok: false, error: 'Expedition not found.' });
      return;
    }
    const cd = p.clarityData!;
    if (cd.activeExpedition) {
      res.status(400).json({ ok: false, error: 'An expedition is already underway.' });
      return;
    }
    const now = serverNowMs();
    cd.activeExpedition = {
      id: `sexp_${Date.now()}`,
      expeditionId: def.id,
      endsAtMs: now + def.durationSec * 1000,
    };
    saveDbToDisk();
    res.json({ ok: true, activeExpedition: cd.activeExpedition, serverNowMs: now });
  });

  app.post('/api/expeditions/claim', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const cd = p.clarityData!;
    if (!cd.activeExpedition) {
      res.status(400).json({ ok: false, error: 'No active expedition.' });
      return;
    }
    const now = serverNowMs();
    if (now + 2000 < cd.activeExpedition.endsAtMs) {
      res.status(400).json({ ok: false, error: 'Expedition has not returned yet.' });
      return;
    }
    const def = EXPEDITIONS.find((e) => e.id === cd.activeExpedition!.expeditionId);
    cd.activeExpedition = null;
    cd.expeditionsCompleted += 1;
    const mult = Math.max(0.5, db.adminClarityConfig.expeditionRewardMult || 1);
    const rewardCrowns = Math.round((def?.rewardCrowns ?? 25) * mult);
    p.goldCrowns += rewardCrowns;
    saveDbToDisk();
    res.json({ ok: true, rewardCrowns, player: serializePlayer(p) });
  });

  app.get('/api/blueprints', (_req, res) => {
    res.json({
      ok: true,
      blueprints: db.blueprints.filter((b) => !b.hidden).slice(0, 60),
    });
  });

  app.post('/api/blueprints', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    if (p.mutedUntil > Date.now()) {
      res.status(403).json({ ok: false, error: 'Muted players cannot publish blueprints.' });
      return;
    }
    const { title, gridSize, items } = req.body as {
      title?: string;
      gridSize?: number;
      items?: Array<{ type: string; gx: number; gz: number }>;
    };
    if (!Array.isArray(items) || items.length === 0 || items.length > 220) {
      res.status(400).json({ ok: false, error: 'Blueprint must include 1 to 220 structures.' });
      return;
    }
    let cleanTitle = (title || 'Royal Citadel Keep').trim().slice(0, 48);
    if (p.ageGroup === 'under13') {
      cleanTitle = SAFE_BLUEPRINT_TITLES.includes(cleanTitle) ? cleanTitle : SAFE_BLUEPRINT_TITLES[0];
    } else if (hasProfanity(cleanTitle)) {
      res.status(400).json({ ok: false, error: 'Blueprint title blocked by safety filter.' });
      return;
    }
    const bp = {
      id: `bp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: cleanTitle,
      authorUid: p.uid,
      authorName: p.username,
      gridSize: Math.max(24, Math.min(48, Number(gridSize) || 30)),
      items: items.slice(0, 220).map((it) => ({
        type: String(it.type).slice(0, 32),
        gx: Math.round(Number(it.gx) || 0),
        gz: Math.round(Number(it.gz) || 0),
      })),
      likes: [],
      createdAt: Date.now(),
    };
    db.blueprints.unshift(bp);
    if (db.blueprints.length > 150) db.blueprints.length = 150;
    saveDbToDisk();
    res.json({ ok: true, blueprint: bp });
  });

  app.post('/api/blueprints/:id/like', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const bp = db.blueprints.find((b) => b.id === req.params.id && !b.hidden);
    if (!bp) {
      res.status(404).json({ ok: false, error: 'Blueprint not found.' });
      return;
    }
    const idx = bp.likes.indexOf(p.uid);
    if (idx >= 0) bp.likes.splice(idx, 1);
    else bp.likes.push(p.uid);
    saveDbToDisk();
    res.json({ ok: true, likes: bp.likes });
  });

  app.post('/api/blueprints/:id/report', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const bp = db.blueprints.find((b) => b.id === req.params.id);
    if (!bp) {
      res.status(404).json({ ok: false, error: 'Blueprint not found.' });
      return;
    }
    db.reports.unshift({
      id: `rep_${Date.now()}`,
      targetType: 'message',
      targetId: bp.id,
      reporterUid: p.uid,
      reason: 'Blueprint Report',
      detail: `Blueprint "${bp.title}" by ${bp.authorName}`,
      status: 'open',
      createdAt: Date.now(),
    });
    saveDbToDisk();
    res.json({ ok: true });
  });

  app.get('/api/replays', (_req, res) => {
    res.json({
      ok: true,
      replays: db.replays.filter((r) => !r.hidden).slice(0, 60),
    });
  });

  app.post('/api/replays', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const { title, target, stars, destructionPercent, durationSec, timeline } = req.body as {
      title?: string;
      target?: string;
      stars?: number;
      destructionPercent?: number;
      durationSec?: number;
      timeline?: Array<{ t: number; kind: string; unitType?: string; heroId?: string; x?: number; z?: number }>;
    };
    let cleanTitle = (title || 'Swift Siege Victory').trim().slice(0, 48);
    if (p.ageGroup === 'under13') {
      cleanTitle = SAFE_REPLAY_TITLES.includes(cleanTitle) ? cleanTitle : SAFE_REPLAY_TITLES[0];
    } else if (hasProfanity(cleanTitle)) {
      res.status(400).json({ ok: false, error: 'Replay title blocked by safety filter.' });
      return;
    }
    const rp = {
      id: `rep_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: cleanTitle,
      target: String(target || 'ironhold').slice(0, 32),
      authorUid: p.uid,
      authorName: p.username,
      stars: Math.max(0, Math.min(3, Math.round(Number(stars) || 0))),
      destructionPercent: Math.max(0, Math.min(100, Math.round(Number(destructionPercent) || 0))),
      durationSec: Math.max(1, Math.round(Number(durationSec) || 1)),
      timeline: Array.isArray(timeline) ? timeline.slice(0, 300) : [],
      createdAt: Date.now(),
    };
    db.replays.unshift(rp);
    if (db.replays.length > 120) db.replays.length = 120;
    saveDbToDisk();
    res.json({ ok: true, replay: rp });
  });

  app.get('/api/admin/clarity-config', requireAuth, requireRole(['Owner', 'Admin', 'Moderator']), (_req, res) => {
    res.json({
      ok: true,
      adminClarityConfig: db.adminClarityConfig,
      blueprints: db.blueprints.slice(0, 80),
      replays: db.replays.slice(0, 80),
    });
  });

  app.post('/api/admin/clarity-config', requireAuth, requireRole(['Owner', 'Admin']), (req: AuthedRequest, res) => {
    const actor = req.authPlayer!;
    const body = req.body as Partial<ServerDatabase['adminClarityConfig']>;
    db.adminClarityConfig = {
      researchSpeedMult: Math.max(0.25, Math.min(5, Number(body.researchSpeedMult ?? db.adminClarityConfig.researchSpeedMult))),
      researchCostMult: Math.max(0.25, Math.min(3, Number(body.researchCostMult ?? db.adminClarityConfig.researchCostMult))),
      caravanProfitMult: Math.max(0.5, Math.min(4, Number(body.caravanProfitMult ?? db.adminClarityConfig.caravanProfitMult))),
      disasterFrequencyMult: Math.max(0, Math.min(4, Number(body.disasterFrequencyMult ?? db.adminClarityConfig.disasterFrequencyMult))),
      expeditionRewardMult: Math.max(0.5, Math.min(4, Number(body.expeditionRewardMult ?? db.adminClarityConfig.expeditionRewardMult))),
      codexRewardsEnabled: typeof body.codexRewardsEnabled === 'boolean' ? body.codexRewardsEnabled : db.adminClarityConfig.codexRewardsEnabled,
      newsTickerText: typeof body.newsTickerText === 'string' ? body.newsTickerText.slice(0, 220) : db.adminClarityConfig.newsTickerText,
    };
    appendAudit(actor, 'UPDATE_CLARITY_CONFIG', null, JSON.stringify(db.adminClarityConfig));
    saveDbToDisk();
    res.json({ ok: true, adminClarityConfig: db.adminClarityConfig });
  });

  app.post('/api/admin/moderate-clarity', requireAuth, requireRole(['Owner', 'Admin', 'Moderator']), (req: AuthedRequest, res) => {
    const actor = req.authPlayer!;
    const { kind, id, hidden } = req.body as { kind?: 'blueprint' | 'replay'; id?: string; hidden?: boolean };
    if (kind === 'blueprint') {
      const bp = db.blueprints.find((b) => b.id === id);
      if (bp) bp.hidden = Boolean(hidden);
    } else if (kind === 'replay') {
      const rp = db.replays.find((r) => r.id === id);
      if (rp) rp.hidden = Boolean(hidden);
    }
    appendAudit(actor, 'MODERATE_CLARITY', id || null, `${kind} hidden=${Boolean(hidden)}`);
    saveDbToDisk();
    res.json({ ok: true });
  });

  // =========================================================
  // STEP 5: CASTLE GALLERY, WEEKLY CONTEST & ADMIN CATALOG OVERRIDES
  // =========================================================
  app.get('/api/castle-gallery', (_req, res) => {
    res.json({
      ok: true,
      serverNowMs: serverNowMs(),
      gallery: db.castleGallery.filter((c) => !c.hidden).slice(0, 80),
      contest: {
        weekKey: db.castleContest.weekKey,
        theme: db.castleContest.theme,
        themeDescription: db.castleContest.themeDescription,
        endsAtMs: db.castleContest.endsAtMs,
        pastWinners: db.castleContest.pastWinners.slice(0, 10),
      },
    });
  });

  app.post('/api/castle-gallery/publish', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    if (p.mutedUntil > Date.now()) {
      res.status(403).json({ ok: false, error: 'Muted players cannot publish castles to the Gallery.' });
      return;
    }
    const { title, themeTag, pieces, enterContest } = req.body as {
      title?: string;
      themeTag?: string;
      pieces?: CompactCastlePiece[];
      enterContest?: boolean;
    };
    if (!Array.isArray(pieces) || pieces.length === 0 || pieces.length > 500) {
      res.status(400).json({ ok: false, error: 'Castle design must include 1 to 500 compact pieces.' });
      return;
    }
    const sanitizedPieces = serializeCastleBlueprint(pieces, 500);
    if (sanitizedPieces.length === 0) {
      res.status(400).json({ ok: false, error: 'No valid castle pieces provided.' });
      return;
    }
    let cleanTitle = (title || 'Citadel of Embervale').trim().slice(0, 48);
    if (p.ageGroup === 'under13') {
      cleanTitle = SAFE_BLUEPRINT_TITLES.includes(cleanTitle) ? cleanTitle : SAFE_BLUEPRINT_TITLES[0];
    } else if (hasProfanity(cleanTitle)) {
      res.status(400).json({ ok: false, error: 'Castle title blocked by safety filter.' });
      return;
    }
    const stats = computeCastleStats(sanitizedPieces);
    const now = serverNowMs();
    const cleanTag = (themeTag || 'Stone').replace(/[^a-zA-Z0-9 _-]/g, '').slice(0, 24) || 'Stone';
    const item = {
      id: `castle_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
      title: cleanTitle,
      themeTag: cleanTag,
      authorUid: p.uid,
      authorName: p.username,
      defenseScore: stats.defenseScore,
      beautyScore: stats.beautyScore,
      pieceCount: sanitizedPieces.length,
      pieces: sanitizedPieces,
      likes: [] as string[],
      contestWeekKey: enterContest ? db.castleContest.weekKey : null,
      contestVotes: [] as string[],
      createdAt: now,
    };
    db.castleGallery.unshift(item);
    if (db.castleGallery.length > 150) db.castleGallery.length = 150;
    recordPlayerActivity(p, 'build_upgrade', 1, now, 30);
    saveDbToDisk();
    res.json({ ok: true, castle: item, player: serializePlayer(p) });
  });

  app.post('/api/castle-gallery/like', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const { castleId } = req.body as { castleId?: string };
    const item = db.castleGallery.find((c) => c.id === castleId && !c.hidden);
    if (!item) {
      res.status(404).json({ ok: false, error: 'Castle not found.' });
      return;
    }
    const idx = item.likes.indexOf(p.uid);
    if (idx >= 0) item.likes.splice(idx, 1);
    else item.likes.push(p.uid);
    saveDbToDisk();
    res.json({ ok: true, likes: item.likes });
  });

  app.post('/api/castle-gallery/report', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const { castleId, reason } = req.body as { castleId?: string; reason?: string };
    const item = db.castleGallery.find((c) => c.id === castleId);
    if (!item) {
      res.status(404).json({ ok: false, error: 'Castle not found.' });
      return;
    }
    db.reports.unshift({
      id: `rep_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
      targetType: 'message',
      targetId: item.id,
      reporterUid: p.uid,
      reason: (reason || 'Castle Gallery Report').slice(0, 120),
      detail: `Castle "${item.title}" by ${item.authorName}`,
      status: 'open',
      createdAt: Date.now(),
    });
    saveDbToDisk();
    res.json({ ok: true });
  });

  app.post('/api/contest/enter', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const { castleId } = req.body as { castleId?: string };
    const item = db.castleGallery.find((c) => c.id === castleId && !c.hidden);
    if (!item) {
      res.status(404).json({ ok: false, error: 'Castle not found.' });
      return;
    }
    if (item.authorUid !== p.uid) {
      res.status(403).json({ ok: false, error: 'You can only enter your own published castle.' });
      return;
    }
    item.contestWeekKey = db.castleContest.weekKey;
    saveDbToDisk();
    res.json({ ok: true, castle: item, weekKey: db.castleContest.weekKey });
  });

  app.post('/api/contest/vote', requireAuth, (req: AuthedRequest, res) => {
    const p = req.authPlayer!;
    const { castleId } = req.body as { castleId?: string };
    const item = db.castleGallery.find(
      (c) => c.id === castleId && !c.hidden && c.contestWeekKey === db.castleContest.weekKey,
    );
    if (!item) {
      res.status(404).json({ ok: false, error: 'Contest entry not found for the current week.' });
      return;
    }
    if (item.authorUid === p.uid) {
      res.status(400).json({ ok: false, error: 'You cannot vote for your own castle.' });
      return;
    }
    if (db.castleContest.votedByUid[p.uid]) {
      res.status(400).json({ ok: false, error: 'You already cast your vote for this week’s contest.' });
      return;
    }
    db.castleContest.votedByUid[p.uid] = item.id;
    if (!item.contestVotes.includes(p.uid)) {
      item.contestVotes.push(p.uid);
    }
    recordPlayerActivity(p, 'social', 1, serverNowMs(), 20);
    saveDbToDisk();
    res.json({ ok: true, contestVotes: item.contestVotes, player: serializePlayer(p) });
  });

  app.post('/api/admin/castle-gallery/moderate', requireAuth, requireRole(['Owner', 'Admin', 'Moderator']), (req: AuthedRequest, res) => {
    const actor = req.authPlayer!;
    const { castleId, hidden, remove } = req.body as { castleId?: string; hidden?: boolean; remove?: boolean };
    const idx = db.castleGallery.findIndex((c) => c.id === castleId);
    if (idx < 0) {
      res.status(404).json({ ok: false, error: 'Castle not found.' });
      return;
    }
    if (remove) {
      const removed = db.castleGallery.splice(idx, 1)[0];
      appendAudit(actor, 'DELETE_CASTLE_GALLERY', removed.id, `Deleted castle "${removed.title}" by ${removed.authorName}`);
    } else {
      db.castleGallery[idx].hidden = Boolean(hidden);
      appendAudit(actor, 'MODERATE_CASTLE_GALLERY', db.castleGallery[idx].id, `hidden=${Boolean(hidden)}`);
    }
    saveDbToDisk();
    res.json({ ok: true });
  });

  app.post('/api/admin/contest', requireAuth, requireRole(['Owner', 'Admin']), (req: AuthedRequest, res) => {
    const actor = req.authPlayer!;
    const { action, theme, themeDescription } = req.body as {
      action?: 'update_theme' | 'award_and_rotate';
      theme?: string;
      themeDescription?: string;
    };
    const now = serverNowMs();
    if (action === 'award_and_rotate') {
      const candidates = db.castleGallery
        .filter((c) => !c.hidden && c.contestWeekKey === db.castleContest.weekKey)
        .sort((a, b) => (b.contestVotes.length - a.contestVotes.length) || (b.beautyScore + b.defenseScore) - (a.beautyScore + a.defenseScore));
      const winner = candidates[0];
      if (winner) {
        const badgeTitle = `Architect of ${db.castleContest.theme.slice(0, 24)}`;
        db.castleContest.pastWinners.unshift({
          weekKey: db.castleContest.weekKey,
          theme: db.castleContest.theme,
          castleId: winner.id,
          castleTitle: winner.title,
          authorUid: winner.authorUid,
          authorName: winner.authorName,
          votes: winner.contestVotes.length,
          badgeTitle,
        });
        if (db.castleContest.pastWinners.length > 20) db.castleContest.pastWinners.length = 20;
        const winnerPlayer = db.players[winner.authorUid];
        if (winnerPlayer) {
          winnerPlayer.goldCrowns += 400;
          winnerPlayer.emberGems += 20;
          if (!winnerPlayer.unlockedTitles.includes(badgeTitle)) {
            winnerPlayer.unlockedTitles.push(badgeTitle);
          }
          winnerPlayer.recentAchievements.unshift(`Won Castle Contest: ${winner.title}`);
        }
        appendAudit(actor, 'AWARD_CASTLE_CONTEST', winner.id, `Awarded contest winner "${winner.title}" by ${winner.authorName}`);
      }
      const nextNum = db.castleContest.pastWinners.length + 1;
      db.castleContest.weekKey = `${getServerUtcWeekKey(now)}-R${nextNum}`;
      db.castleContest.endsAtMs = now + 7 * 86_400_000;
      db.castleContest.votedByUid = {};
      if (theme && theme.trim()) db.castleContest.theme = theme.trim().slice(0, 64);
      if (themeDescription && themeDescription.trim()) db.castleContest.themeDescription = themeDescription.trim().slice(0, 180);
    } else {
      if (theme && theme.trim()) db.castleContest.theme = theme.trim().slice(0, 64);
      if (themeDescription && themeDescription.trim()) db.castleContest.themeDescription = themeDescription.trim().slice(0, 180);
      appendAudit(actor, 'UPDATE_CONTEST_THEME', null, `Set weekly contest theme: ${db.castleContest.theme}`);
    }
    saveDbToDisk();
    res.json({ ok: true, contest: db.castleContest });
  });

  app.post('/api/admin/catalog-overrides', requireAuth, requireRole(['Owner', 'Admin']), (req: AuthedRequest, res) => {
    const actor = req.authPlayer!;
    const { action, overrides } = req.body as {
      action?: 'save' | 'reset';
      overrides?: Partial<AdminCatalogOverrides>;
    };
    if (action === 'reset') {
      db.catalogOverrides = { buildings: {}, units: {}, heroes: {}, policies: {} };
      appendAudit(actor, 'RESET_CATALOG_OVERRIDES', null, 'Reset all admin catalog overrides to base config');
    } else if (overrides) {
      db.catalogOverrides = {
        buildings: overrides.buildings ?? db.catalogOverrides.buildings,
        units: overrides.units ?? db.catalogOverrides.units,
        heroes: overrides.heroes ?? db.catalogOverrides.heroes,
        policies: overrides.policies ?? db.catalogOverrides.policies,
      };
      appendAudit(actor, 'SAVE_CATALOG_OVERRIDES', null, `Updated live catalog overrides (B:${Object.keys(db.catalogOverrides.buildings).length}, U:${Object.keys(db.catalogOverrides.units).length}, H:${Object.keys(db.catalogOverrides.heroes).length})`);
    }
    saveDbToDisk();
    res.json({ ok: true, catalogOverrides: db.catalogOverrides });
  });

  app.get('/api/admin/export', requireAuth, requireRole(['Owner', 'Admin']), (req: AuthedRequest, res) => {
    const actor = req.authPlayer!;
    appendAudit(actor, 'EXPORT_DATA', null, 'Exported server snapshot');
    saveDbToDisk();
    res.json({
      ok: true,
      exportedAt: new Date().toISOString(),
      seasonNumber: db.seasonNumber,
      systemFlags: db.systemFlags,
      balanceOverrides: db.balanceOverrides,
      playerCount: Object.keys(db.players).length,
      events: db.events,
      storeItems: db.storeItems,
      auditLogs: db.auditLogs,
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Emberthrone server listening on http://localhost:${PORT}`);
  });
}

startServer();
