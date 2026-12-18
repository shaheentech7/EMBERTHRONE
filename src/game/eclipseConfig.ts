export const ECLIPSE_EVENT_ID = 'ember_eclipse';
export const ECLIPSE_DURATION_DAYS = 30;
export const ECLIPSE_DURATION_MS = ECLIPSE_DURATION_DAYS * 86_400_000;
export const ECLIPSE_GRACE_DAYS = 3;
export const ECLIPSE_GRACE_MS = ECLIPSE_GRACE_DAYS * 86_400_000;

export type EventLifecyclePhase = 'upcoming' | 'live' | 'grace' | 'past';

export interface EclipseCountdown {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

export interface EventTimingSummary {
  phase: EventLifecyclePhase;
  remainingMs: number;
  graceRemainingMs: number;
  elapsedDays: number;
  currentChapter: 1 | 2 | 3 | 4;
  shopOpen: boolean;
  canClaimRewards: boolean;
  countdown: EclipseCountdown;
}

export interface EclipseChapterDef {
  week: 1 | 2 | 3 | 4;
  unlockDay: number;
  title: string;
  subtitle: string;
  corruptedEnemyName: string;
  corruptedEnemyNote: string;
  challengeGoal: string;
  shardBonusPerWin: number;
}

export const ECLIPSE_CHAPTERS: EclipseChapterDef[] = [
  {
    week: 1,
    unlockDay: 0,
    title: 'Chapter I: Veil of Ash',
    subtitle: 'Sun fades beneath crimson shadow as ember-crazed Goblin Stalkers gather.',
    corruptedEnemyName: 'Corrupted Ember Stalker Pack',
    corruptedEnemyNote: 'Glowing obsidian horns & blazing cinder blades.',
    challengeGoal: 'Clear corrupted skirmishes & light Great Beacon braziers (+25 Shards/win).',
    shardBonusPerWin: 25,
  },
  {
    week: 2,
    unlockDay: 7,
    title: 'Chapter II: Shattered Monolith',
    subtitle: 'Runic fissures split the Ironhold border; magma-armored Trolls emerge.',
    corruptedEnemyName: 'Corrupted Magma Troll',
    corruptedEnemyNote: 'Crystalline ember spine that radiates heat shockwaves.',
    challengeGoal: 'Defeat corrupted Trolls to charge the 50% Beacon Seal (+35 Shards/win).',
    shardBonusPerWin: 35,
  },
  {
    week: 3,
    unlockDay: 14,
    title: 'Chapter III: Obsidian Legion',
    subtitle: 'Renegade Ironclad Vanguard march under eclipsed banners.',
    corruptedEnemyName: 'Obsidian Eclipse Vanguard',
    corruptedEnemyNote: 'Fast shock charges weakened by Hero Shield Wall.',
    challengeGoal: 'Hold the valley & push the Beacon past 75% (+45 Shards/win).',
    shardBonusPerWin: 45,
  },
  {
    week: 4,
    unlockDay: 21,
    title: 'Chapter IV: The Eclipse Titan',
    subtitle: 'All realms unite! Strike the towering Eclipse Titan before Day 30 ends.',
    corruptedEnemyName: 'The Eclipse Titan (Community Boss)',
    corruptedEnemyNote: 'Shared server-wide HP pool — every battle & strike counts!',
    challengeGoal: 'Deal Titan damage for Top Rank badges & ignite the 100% Great Beacon (+65 Shards/strike).',
    shardBonusPerWin: 65,
  },
];

export interface BeaconMilestoneDef {
  percent: 25 | 50 | 75 | 100;
  title: string;
  rewardCrowns: number;
  rewardGems: number;
  rewardShards: number;
  rewardCosmeticId?: string;
  rewardTitle?: string;
}

export const BEACON_MILESTONES: BeaconMilestoneDef[] = [
  {
    percent: 25,
    title: 'First Spark Lit',
    rewardCrowns: 200,
    rewardGems: 5,
    rewardShards: 30,
  },
  {
    percent: 50,
    title: 'Ember Torchblazing',
    rewardCrowns: 350,
    rewardGems: 10,
    rewardShards: 50,
    rewardCosmeticId: 'set_ember_regent_gloves',
  },
  {
    percent: 75,
    title: 'Dawn Pierces the Veil',
    rewardCrowns: 500,
    rewardGems: 15,
    rewardShards: 75,
    rewardCosmeticId: 'banner_eclipse_flame',
  },
  {
    percent: 100,
    title: 'Great Beacon Ignited!',
    rewardCrowns: 900,
    rewardGems: 30,
    rewardShards: 120,
    rewardCosmeticId: 'set_ember_regent_cape',
    rewardTitle: 'Beacon Bearer',
  },
];

export interface EclipseTrackStepDef {
  step: number;
  xpRequired: number;
  freeLabel: string;
  freeCrowns?: number;
  freeGems?: number;
  freeShards?: number;
  freeItemId?: string;
  bonusLabel: string;
  bonusCrowns?: number;
  bonusGems?: number;
  bonusShards?: number;
  bonusItemId?: string;
}

export function buildEclipseTrack(): EclipseTrackStepDef[] {
  const steps: EclipseTrackStepDef[] = [];
  for (let i = 1; i <= 30; i++) {
    const xpRequired = i * 40;
    let freeItemId: string | undefined;
    let bonusItemId: string | undefined;
    let freeLabel = `${15 + i * 5} Crowns`;
    let freeCrowns: number | undefined = 15 + i * 5;
    let freeShards: number | undefined;
    let freeGems: number | undefined;

    if (i % 5 === 0 && i < 30) {
      freeShards = 15 + i;
      freeCrowns = 60;
      freeLabel = `${freeCrowns} Crowns + ${freeShards} Shards`;
    }
    if (i === 10) {
      freeItemId = 'set_ember_regent_eyes';
      freeLabel = 'Ember Regent Kindle Eyes';
    } else if (i === 20) {
      freeItemId = 'frame_eclipse_ring';
      freeLabel = 'Eclipse Halo Frame';
    } else if (i === 30) {
      freeItemId = 'set_ember_regent_armour';
      freeGems = 20;
      freeLabel = 'Ember Regent Eclipse Plate + 20 Gems';
    }

    let bonusLabel = `${30 + i * 5} Crowns + 12 Shards`;
    const bonusCrowns = 30 + i * 5;
    let bonusShards = 12;
    let bonusGems: number | undefined;

    if (i === 8) {
      bonusItemId = 'set_ember_regent_crown';
      bonusLabel = 'Ember Regent Ashen Crown';
    } else if (i === 16) {
      bonusItemId = 'wpn_ember_staff';
      bonusLabel = 'Beacon Scepter';
    } else if (i === 24) {
      bonusItemId = 'skin_eclipse_bastion';
      bonusLabel = 'Eclipse Bastion Facade';
    } else if (i === 30) {
      bonusItemId = 'set_ember_regent_cape';
      bonusGems = 35;
      bonusShards = 50;
      bonusLabel = 'Ashen Wings Cloak + 35 Gems';
    }

    steps.push({
      step: i,
      xpRequired,
      freeLabel,
      freeCrowns,
      freeGems,
      freeShards,
      freeItemId,
      bonusLabel,
      bonusCrowns,
      bonusGems,
      bonusShards,
      bonusItemId,
    });
  }
  return steps;
}

export const ECLIPSE_TRACK_STEPS: EclipseTrackStepDef[] = buildEclipseTrack();

export const TITAN_RANK_TIERS = [
  { id: 'top1', label: 'Top #1 Titan Slayer', minRank: 1, maxRank: 1, crowns: 1200, gems: 60, shards: 150, title: 'Eclipse Vanquisher' },
  { id: 'top10', label: 'Top 10 Vanguard', minRank: 2, maxRank: 10, crowns: 700, gems: 35, shards: 90, title: 'Titan Breaker' },
  { id: 'top100', label: 'Top 100 Defenders', minRank: 11, maxRank: 100, crowns: 400, gems: 18, shards: 55 },
  { id: 'participant', label: 'Beacon Participant', minRank: 101, maxRank: 999999, crowns: 180, gems: 8, shards: 30 },
] as const;

export function splitCountdown(ms: number): EclipseCountdown {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(sec / 86400);
  const hours = Math.floor((sec % 86400) / 3600);
  const minutes = Math.floor((sec % 3600) / 60);
  const seconds = sec % 60;
  return { days, hours, minutes, seconds };
}

export function getEventTimingState(
  ev: { startAtMs: number; endAtMs: number; graceEndAtMs?: number },
  serverNowMs: number,
): EventTimingSummary {
  const graceEnd = ev.graceEndAtMs ?? ev.endAtMs + ECLIPSE_GRACE_MS;

  if (serverNowMs < ev.startAtMs) {
    const remainingMs = ev.startAtMs - serverNowMs;
    return {
      phase: 'upcoming',
      remainingMs,
      graceRemainingMs: 0,
      elapsedDays: 0,
      currentChapter: 1,
      shopOpen: false,
      canClaimRewards: false,
      countdown: splitCountdown(remainingMs),
    };
  }

  if (serverNowMs < ev.endAtMs) {
    const remainingMs = ev.endAtMs - serverNowMs;
    const elapsedDays = Math.max(0, (serverNowMs - ev.startAtMs) / 86_400_000);
    const currentChapter: 1 | 2 | 3 | 4 =
      elapsedDays >= 21 ? 4 : elapsedDays >= 14 ? 3 : elapsedDays >= 7 ? 2 : 1;
    return {
      phase: 'live',
      remainingMs,
      graceRemainingMs: graceEnd - ev.endAtMs,
      elapsedDays,
      currentChapter,
      shopOpen: true,
      canClaimRewards: true,
      countdown: splitCountdown(remainingMs),
    };
  }

  if (serverNowMs < graceEnd) {
    const graceRemainingMs = graceEnd - serverNowMs;
    return {
      phase: 'grace',
      remainingMs: 0,
      graceRemainingMs,
      elapsedDays: ECLIPSE_DURATION_DAYS,
      currentChapter: 4,
      shopOpen: false,
      canClaimRewards: true,
      countdown: splitCountdown(graceRemainingMs),
    };
  }

  return {
    phase: 'past',
    remainingMs: 0,
    graceRemainingMs: 0,
    elapsedDays: ECLIPSE_DURATION_DAYS,
    currentChapter: 4,
    shopOpen: false,
    canClaimRewards: false,
    countdown: { days: 0, hours: 0, minutes: 0, seconds: 0 },
  };
}
