import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeBundleOffer,
  getDailyFeaturedIds,
  getSetProgress,
  getWeeklyFeaturedIds,
  STORE_CATALOG,
  THEMED_SETS,
} from './storeCatalog';

test('Step 2: Store Catalog contains >=40 clothing items across 10 themed sets and >=10 bundles with zero loot boxes', () => {
  assert.equal(THEMED_SETS.length, 10);
  const clothingItems = STORE_CATALOG.filter(
    (it) =>
      !it.bundleItemIds &&
      (it.category === 'characters' || it.setId !== undefined) &&
      it.slot !== 'buildingSkin' &&
      it.slot !== 'banner' &&
      it.slot !== 'profileFrame',
  );
  assert.ok(clothingItems.length >= 40, `Expected >=40 clothing items, got ${clothingItems.length}`);

  const bundles = STORE_CATALOG.filter((it) => Array.isArray(it.bundleItemIds) && it.bundleItemIds.length > 0);
  assert.ok(bundles.length >= 10, `Expected >=10 bundles, got ${bundles.length}`);
  for (const b of bundles) {
    assert.ok(!/loot|crate|mystery|random/i.test(b.name + b.description), 'No loot boxes allowed');
  }
});

test('Step 2: computeBundleOffer calculates transparent savings and prorates already-owned items', () => {
  const bundle = STORE_CATALOG.find((i) => i.id === 'bundle_starter')!;
  const full = computeBundleOffer(bundle, STORE_CATALOG, []);
  assert.equal(full.unownedCount, 4);
  assert.ok(full.effectivePrice > 0);
  assert.ok(full.savingsPercent > 0);

  const partial = computeBundleOffer(bundle, STORE_CATALOG, ['pet_wolf_pup', 'wpn_warlord_axe']);
  assert.equal(partial.unownedCount, 2);
  assert.ok(partial.effectivePrice < full.effectivePrice);
});

test('Step 2: Set progress completes cleanly and daily/weekly rotations are deterministic', () => {
  const ironSet = getSetProgress('iron_warlord', []);
  assert.equal(ironSet.total, 5);
  assert.equal(ironSet.complete, false);

  const ownedAll = ironSet.items.map((i) => i.id);
  const done = getSetProgress('iron_warlord', ownedAll);
  assert.equal(done.complete, true);

  const now = 1_760_000_000_000;
  assert.deepEqual(getDailyFeaturedIds(now), getDailyFeaturedIds(now));
  assert.deepEqual(getWeeklyFeaturedIds(now), getWeeklyFeaturedIds(now));
});
