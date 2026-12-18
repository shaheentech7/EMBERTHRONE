import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BEACON_MILESTONES,
  ECLIPSE_CHAPTERS,
  ECLIPSE_DURATION_MS,
  ECLIPSE_GRACE_MS,
  ECLIPSE_TRACK_STEPS,
  getEventTimingState,
} from './eclipseConfig.ts';

test('Step 3: Ember Eclipse runs 30 days, unlocks weekly chapters on schedule, then enters 3-day Grace before Past', () => {
  const start = 1_700_000_000_000;
  const ev = { startAtMs: start, endAtMs: start + ECLIPSE_DURATION_MS };

  const pre = getEventTimingState(ev, start - 3600_000);
  assert.equal(pre.phase, 'upcoming');
  assert.equal(pre.shopOpen, false);

  const w1 = getEventTimingState(ev, start + 1_000);
  assert.equal(w1.phase, 'live');
  assert.equal(w1.currentChapter, 1);
  assert.equal(w1.shopOpen, true);
  assert.equal(w1.countdown.days, 29);

  const w2 = getEventTimingState(ev, start + 7 * 86_400_000 + 100);
  assert.equal(w2.currentChapter, 2);

  const w3 = getEventTimingState(ev, start + 14 * 86_400_000 + 100);
  assert.equal(w3.currentChapter, 3);

  const w4 = getEventTimingState(ev, start + 21 * 86_400_000 + 100);
  assert.equal(w4.currentChapter, 4);

  const grace = getEventTimingState(ev, ev.endAtMs + 3600_000);
  assert.equal(grace.phase, 'grace');
  assert.equal(grace.shopOpen, false);
  assert.equal(grace.canClaimRewards, true);

  const past = getEventTimingState(ev, ev.endAtMs + ECLIPSE_GRACE_MS + 1);
  assert.equal(past.phase, 'past');
  assert.equal(past.shopOpen, false);
  assert.equal(past.canClaimRewards, false);
});

test('Step 3: Eclipse config includes 4 chapters, 4 Beacon milestones, and 30 track steps', () => {
  assert.equal(ECLIPSE_CHAPTERS.length, 4);
  assert.deepEqual(BEACON_MILESTONES.map((m) => m.percent), [25, 50, 75, 100]);
  assert.equal(ECLIPSE_TRACK_STEPS.length, 30);
});
