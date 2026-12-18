import { auth, isFirebaseConfigured } from '../firebase';
import type { CompactCastlePiece } from '../game/rules';
import type { AdminCatalogOverrides } from '../game/kingdomCatalog';
import type {
  ItemRarity,
  StoreCategory,
  StoreCurrency,
  WardrobeSlot,
} from '../game/storeCatalog';

export type ServerRole = 'Owner' | 'Admin' | 'Moderator' | 'Creative' | 'Player';

export interface PlayerEquippedMap {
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
  hairstyle?: string | null;
  beard?: string | null;
  tattoo?: string | null;
  facepaint?: string | null;
  weapon?: string | null;
  shield?: string | null;
  wallSkin?: string | null;
  heroSkin?: string | null;
  companion?: string | null;
  mount?: string | null;
  victoryPose?: string | null;
  profileFrame?: string | null;
  chatBubble?: string | null;
  nameColor?: string | null;
  title?: string | null;
}

export interface CompanionRuntimeState {
  level: number;
  xp: number;
  lastFedAt: number;
  lastPlayedAt: number;
}

export interface PlayerEclipseState {
  shardsEarned: number;
  xp: number;
  bonusUnlocked: boolean;
  claimedStepsFree: number[];
  claimedStepsBonus: number[];
  claimedMilestones: number[];
  titanDamage: number;
  battlesWon: number;
  rankClaimed: boolean;
}

export interface PlayerSeasonPassState {
  seasonNumber: number;
  xp: number;
  premiumUnlocked: boolean;
  claimedFreeLevels: number[];
  claimedPremiumLevels: number[];
}

export interface PlayerQuestsState {
  dailyKey: string;
  weeklyKey: string;
  dailyProgress: Record<string, { progress: number; claimed: boolean }>;
  weeklyProgress: Record<string, { progress: number; claimed: boolean }>;
  questStreak: number;
  lastCompletedDayKey: string | null;
}

export interface PlayerAchievementsState {
  unlocked: string[];
  stats: Record<string, number>;
}

export interface ServerPlayerState {
  uid: string;
  username: string;
  role: ServerRole;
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
  equipped: PlayerEquippedMap;
  wishlist: string[];
  setCompletions: string[];
  unlockedTitles: string[];
  equippedTitle: string | null;
  profileShowcase: string[];
  dailyStreak: number;
  lastDailyClaimDate: string | null;
  eventProgress: Record<string, { progress: number; claimed: boolean }>;
  eclipseData: PlayerEclipseState;
  seasonPass: PlayerSeasonPassState;
  quests: PlayerQuestsState;
  companions: Record<string, CompanionRuntimeState>;
  achievements: PlayerAchievementsState;
  activeBoosts: { extraBuilderUntil: number };
  mutedUntil: number;
  bannedUntil: number;
  warnings: number;
  unlimitedMode: boolean;
  recentAchievements: string[];
  codexClaimedTabs?: string[];
  groupId?: string | null;
}

export interface ServerEventItem {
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

export interface ServerStoreItem {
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

export interface GroupWarRecord {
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

export interface PhotoFeedItem {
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
}

export interface ServerEclipseGlobalState {
  titanHp: number;
  titanMaxHp: number;
  beaconProgress: number;
  beaconTarget: number;
  groupContributions: Record<string, { groupName: string; points: number }>;
  leaderboard: Array<{ uid: string; username: string; title: string | null; damage: number }>;
}

export interface AdminClarityConfig {
  researchSpeedMult: number;
  researchCostMult: number;
  caravanProfitMult: number;
  disasterFrequencyMult: number;
  expeditionRewardMult: number;
  codexRewardsEnabled: boolean;
  newsTickerText: string;
}

export interface SharedBlueprintItem {
  id: string;
  title: string;
  authorUid: string;
  authorName: string;
  gridSize: number;
  items: Array<{ type: string; gx: number; gz: number }>;
  likes: string[];
  hidden?: boolean;
  createdAt: number;
}

export interface SharedReplayItem {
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
}

export interface CastleGalleryItem {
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
  contestWeekKey?: string | null;
  contestVotes?: string[];
  hidden?: boolean;
  createdAt: number;
}

export interface CastleContestState {
  weekKey: string;
  theme: string;
  themeDescription: string;
  endsAtMs: number;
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
}

export interface ServerBootstrapData {
  ok: boolean;
  firebaseConfigured: boolean;
  serverNowMs: number;
  seasonNumber: number;
  seasonStartsAtMs: number;
  seasonEndsAtMs: number;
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
  catalogOverrides?: AdminCatalogOverrides;
  castleContest?: CastleContestState;
  events: ServerEventItem[];
  eclipseState: ServerEclipseGlobalState;
  storeItems: ServerStoreItem[];
  dailyFeaturedIds: string[];
  weeklyFeaturedIds: string[];
  announcements: Array<{ id: string; title: string; body: string; createdAt: number; active: boolean }>;
  leaderboard: Array<{
    uid: string;
    username: string;
    equippedTitle?: string | null;
    profileFrame?: string | null;
    nameColor?: string | null;
    profileShowcase?: string[];
    rankPoints: number;
    empireLevel: number;
    conquests: number;
    wins: number;
    fastestConquestSec: number | null;
    groupId: string | null;
  }>;
  photoFeed: PhotoFeedItem[];
  adminClarityConfig?: AdminClarityConfig;
}

async function getIdTokenOrNull(): Promise<string | null> {
  if (!isFirebaseConfigured || !auth?.currentUser) return null;
  try {
    return await auth.currentUser.getIdToken();
  } catch {
    return null;
  }
}

export async function apiFetch<T = Record<string, unknown>>(
  endpoint: string,
  options: RequestInit = {},
  requireToken = true,
): Promise<T & { ok?: boolean; error?: string; offline?: boolean }> {
  if (!isFirebaseConfigured && requireToken) {
    return { ok: false, offline: true, error: 'Unavailable offline' } as T & { ok?: boolean; error?: string; offline?: boolean };
  }
  const token = await getIdTokenOrNull();
  if (requireToken && !token) {
    return { ok: false, error: 'Sign in required for online features.' } as T & { ok?: boolean; error?: string; offline?: boolean };
  }
  try {
    const res = await fetch(endpoint, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
    });
    const json = (await res.json()) as T & { ok?: boolean; error?: string };
    return json;
  } catch {
    return { ok: false, offline: true, error: 'Server unreachable (offline).' } as T & { ok?: boolean; error?: string; offline?: boolean };
  }
}

export async function fetchBootstrap(): Promise<ServerBootstrapData | null> {
  try {
    const res = await fetch('/api/bootstrap');
    if (!res.ok) return null;
    return (await res.json()) as ServerBootstrapData;
  } catch {
    return null;
  }
}
