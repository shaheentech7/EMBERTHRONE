import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CODEX_ENTRIES,
  CODEX_TABS,
  getCodexCompletionSummary,
  getDefaultDiscoveredCodexIds,
  getEntriesForCodexTab,
  isCodexTabComplete,
} from './codexConfig.ts';

test('Codex has all 10 required tabs with non-empty entries and unique IDs', () => {
  assert.equal(CODEX_TABS.length, 10);
  const ids = new Set<string>();
  for (const entry of CODEX_ENTRIES) {
    assert.equal(ids.has(entry.id), false, `Duplicate codex id: ${entry.id}`);
    ids.add(entry.id);
  }
  for (const tab of CODEX_TABS) {
    const entries = getEntriesForCodexTab(tab.id);
    assert.ok(entries.length > 0, `Codex tab ${tab.id} should have entries`);
    assert.ok(tab.rewardCrowns > 0 && tab.rewardGems > 0, `Tab ${tab.id} must grant virtual currency rewards`);
  }
});

test('Codex default unlocks start partial and completion math tracks 100%', () => {
  const defaults = getDefaultDiscoveredCodexIds();
  const summary = getCodexCompletionSummary(defaults);
  assert.ok(summary.discoveredCount > 0);
  assert.ok(summary.discoveredCount < summary.totalCount);
  assert.equal(isCodexTabComplete('resources', defaults), false);

  const allResources = getEntriesForCodexTab('resources').map((e) => e.id);
  assert.equal(isCodexTabComplete('resources', [...defaults, ...allResources]), true);
});
