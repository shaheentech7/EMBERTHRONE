import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ACHIEVEMENTS_CATALOG,
  canSharePhotoToFeed,
  COMPANION_DEFS,
  computeMemberWarPower,
  DAILY_QUESTS,
  getCompanionLevelFromXp,
  getMasteryTier,
  getQuestStreakBonusMultiplier,
  getSeasonPassLevel,
  getServerUtcDayKey,
  getServerUtcWeekKey,
  getWarChestReward,
  SEASON_DURATION_DAYS,
  SEASON_MAX_LEVEL,
  SEASON_PASS_LEVELS,
  simulateWarAttackOutcome,
  WEEKLY_QUESTS,
} from './progressionConfig.ts';

test('Season Pass defines 60-day 50-level progression with level 50 Sovereign Phoenix title', () => {
  assert.equal(SEASON_DURATION_DAYS, 60);
  assert.equal(SEASON_MAX_LEVEL, 50);
  assert.equal(SEASON_PASS_LEVELS.length, 50);
  assert.equal(SEASON_PASS_LEVELS[49].rewardTitle, 'Sovereign Phoenix');
  assert.equal(getSeasonPassLevel(0), 1);
  assert.equal(getSeasonPassLevel(999999), 50);
});

test('Daily & Weekly Quests provide 3 daily, 5 weekly, UTC keys, and capped streak bonus', () => {
  assert.equal(DAILY_QUESTS.length, 3);
  assert.equal(WEEKLY_QUESTS.length, 5);
  assert.equal(getServerUtcDayKey(Date.UTC(2026, 4, 15, 22, 0, 0)), '2026-05-15');
  assert.match(getServerUtcWeekKey(Date.UTC(2026, 4, 15)), /^\d{4}-W\d{2}$/);
  assert.equal(getQuestStreakBonusMultiplier(0), 1);
  assert.equal(getQuestStreakBonusMultiplier(3), 1.3);
  assert.equal(getQuestStreakBonusMultiplier(10), 1.5);
});

test('Group Wars attack simulation and power scales monotonically', () => {
  const low = computeMemberWarPower(1, 0, 0);
  const high = computeMemberWarPower(5, 10, 2);
  assert.ok(high > low);
  const strongHit = simulateWarAttackOutcome(high, low, 50);
  assert.ok(strongHit.stars >= 2 && strongHit.destruction >= 68);
  assert.ok(getWarChestReward(true).crowns > getWarChestReward(false).crowns);
});

test('Companions, 64+ Achievements, Mastery tiers, and Under-13 photo feed gate', () => {
  assert.ok(COMPANION_DEFS.length >= 9);
  assert.equal(getCompanionLevelFromXp(0), 1);
  assert.equal(getCompanionLevelFromXp(1500), 10);
  assert.ok(ACHIEVEMENTS_CATALOG.length >= 60);
  assert.equal(getMasteryTier(0).name, 'Bronze');
  assert.equal(getMasteryTier(3000).name, 'Sovereign');
  assert.equal(canSharePhotoToFeed('under13'), false);
  assert.equal(canSharePhotoToFeed('18_plus'), true);
});
