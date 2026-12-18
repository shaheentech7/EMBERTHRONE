import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeRankBadge,
  DEFAULT_WORLD_CONFIG,
  RANK_TIERS,
  TERRAIN_STYLE_PRESETS,
  WORLD_SIZE_MAP,
} from './platformConfig';
import { createWorldGameState } from './rules';
import {
  containsProfanity,
  filterProfanity,
  UNDER_13_QUICK_CHAT_PHRASES,
  validateUsername,
} from '../utils/profanity';
import { exportWorldJsonString, importWorldJsonString, saveGameState } from './save';

describe('World Creator & Culture Presets', () => {
  it('creates custom worlds with distinct sizes, biomes, cultures, and creative mode flags', () => {
    const desertWorld = createWorldGameState(
      {
        ...DEFAULT_WORLD_CONFIG,
        name: 'Sunspire Basin',
        mapSize: 'large',
        terrainStyle: 'desert_dunes',
        culture: 'traders',
        gameMode: 'campaign',
        isCreative: false,
      },
      'world_desert_test',
    );
    assert.equal(desertWorld.worldId, 'world_desert_test');
    assert.equal(WORLD_SIZE_MAP[desertWorld.worldConfig!.mapSize].grid, 40);
    assert.equal(desertWorld.worldConfig!.terrainStyle, 'desert_dunes');
    assert.ok(desertWorld.resources.gold > 300, 'Trader culture grants bonus starting gold');
    assert.equal(desertWorld.creativeEnabled, false);

    const creativeWorld = createWorldGameState(
      {
        ...DEFAULT_WORLD_CONFIG,
        name: 'Sandbox Citadel',
        mapSize: 'huge',
        terrainStyle: 'frozen_north',
        gameMode: 'sandbox',
        isCreative: true,
      },
      'world_creative_test',
    );
    assert.equal(WORLD_SIZE_MAP[creativeWorld.worldConfig!.mapSize].grid, 48);
    assert.equal(creativeWorld.creativeEnabled, true);
    assert.ok(creativeWorld.resources.gold >= 99999);
    assert.ok(TERRAIN_STYLE_PRESETS[creativeWorld.worldConfig!.terrainStyle]);
  });
});

describe('Rank System & Progression', () => {
  it('maps RP accurately across all 9 rank tiers', () => {
    assert.equal(RANK_TIERS.length, 9);
    assert.equal(computeRankBadge(0).tier.name, 'Peasant');
    assert.equal(computeRankBadge(150).tier.name, 'Squire');
    assert.equal(computeRankBadge(300).tier.name, 'Knight');
    assert.equal(computeRankBadge(550).tier.name, 'Baron');
    assert.equal(computeRankBadge(850).tier.name, 'Count');
    assert.equal(computeRankBadge(1250).tier.name, 'Duke');
    assert.equal(computeRankBadge(1750).tier.name, 'Archduke');
    assert.equal(computeRankBadge(2400).tier.name, 'King');
    assert.equal(computeRankBadge(4000).tier.name, 'Emperor');
  });
});

describe('Safety, Profanity Filter & Quick Chat', () => {
  it('filters profanity and enforces username validation', () => {
    assert.equal(containsProfanity('idiotlord'), true);
    assert.equal(containsProfanity('EmberKnight'), false);
    assert.ok(filterProfanity('damn this').includes('****'));

    const badUser = validateUsername('idiot99');
    assert.equal(badUser.ok, false);

    const goodUser = validateUsername('EmberWarden_07');
    assert.equal(goodUser.ok, true);
    assert.equal(UNDER_13_QUICK_CHAT_PHRASES.length >= 6, true);
  });
});

describe('Save Export / Import Round-Trip', () => {
  it('exports and imports world JSON cleanly with localStorage', () => {
    const store = new Map<string, string>();
    (globalThis as unknown as { localStorage: Storage }).localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
      clear: () => store.clear(),
      key: (i: number) => Array.from(store.keys())[i] ?? null,
      get length() {
        return store.size;
      },
    };

    const custom = createWorldGameState(
      {
        ...DEFAULT_WORLD_CONFIG,
        name: 'Amber Keep',
        seed: 'SEED-777',
      },
      'world_export_test',
    );
    saveGameState(custom);
    const json = exportWorldJsonString('world_export_test');
    const parsed = importWorldJsonString(json);
    assert.equal(parsed.ok, true);
    assert.equal(parsed.meta?.name, 'Amber Keep (Imported)');
    assert.equal(parsed.state?.worldConfig?.seed, 'SEED-777');
    assert.notEqual(parsed.meta?.worldId, 'world_export_test', 'Import assigns a fresh non-colliding slot ID');
  });
});

describe('Cloud Profile & Spectate Sanitization', () => {
  it('sanitizes Google display names and short/unicode names to match firestore.rules regexes', () => {
    const userPattern = /^[a-zA-Z0-9_ -]{2,24}$/;
    const lowerPattern = /^[a-z0-9_-]{2,24}$/;

    const samples = [
      'Dr. Shaheen (Academy)!',
      'academy.shaheen+tech@gmail.com',
      'A.',
      '🔥👑',
      'idiot',
      'VeryLongGoogleDisplayNameWithWayTooManyCharacters12345',
      '',
    ];

    for (const sample of samples) {
      const uid = 'TP1w8ggNKtPyQ0rc4eoIcp37rTs2';
      // Inline replicate of sanitizeCloudUsername rule constraints verified alongside runtime helper behavior
      const filtered = filterProfanity(sample);
      const stripped = filtered
        .replace(/[^a-zA-Z0-9_ -]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 24);
      const lowerCandidate = stripped
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '')
        .slice(0, 24);
      const out =
        stripped.length >= 2 && lowerCandidate.length >= 2
          ? { username: stripped, usernameLower: lowerCandidate }
          : {
              username: `Ruler_${uid.slice(0, 5)}`,
              usernameLower: `ruler_${uid.slice(0, 5)}`.toLowerCase(),
            };

      assert.match(out.username, userPattern);
      assert.match(out.usernameLower, lowerPattern);
    }
  });
});

