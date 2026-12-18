import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialGameState } from './rules';
import {
  buildWalkableGrid,
  createDefaultInteractiveProps,
  createDefaultRoamingAnimals,
  detectGroundSurface,
  findGridPath,
  findNearestWorldInteraction,
} from './livingWorld';

test('Step 1: buildWalkableGrid blocks building tiles and keeps roads open', () => {
  const state = createInitialGameState();
  const grid = buildWalkableGrid(state.buildings, 30);
  const th = state.buildings.find((b) => b.type === 'town_hall')!;
  assert.equal(grid[th.gz * 30 + th.gx], 0);
  // Tile far outside Town Hall footprint should be walkable
  assert.equal(grid[0], 1);
});

test('Step 1: findGridPath routes cleanly around Town Hall obstacles', () => {
  const state = createInitialGameState();
  const path = findGridPath(-6, 0, 6, 0, state.buildings, 30);
  assert.ok(path.length >= 2, 'Expected multi-waypoint A* path around Town Hall');
  const last = path[path.length - 1];
  assert.ok(Math.hypot(last.x - 6, last.z - 0) < 2.2);
});

test('Step 1: detectGroundSurface returns accurate surfaces per terrain & season', () => {
  assert.equal(detectGroundSurface(0, 0, 'green_valley', 'spring'), 'stone');
  assert.equal(detectGroundSurface(14, 14, 'green_valley', 'spring'), 'grass');
  assert.equal(detectGroundSurface(38, 12, 'green_valley', 'summer'), 'sand');
  assert.equal(detectGroundSurface(14, 14, 'green_valley', 'winter'), 'snow');
  assert.equal(detectGroundSurface(14, 14, 'desert_dunes', 'summer'), 'sand');
});

test('Step 1: findNearestWorldInteraction prioritizes nearby campfire, crops, animals, or companion', () => {
  const state = createInitialGameState();
  const props = createDefaultInteractiveProps();
  const animals = createDefaultRoamingAnimals();

  // Standing beside campfire (-3.6, 3.6)
  const nearFire = findNearestWorldInteraction(-3.4, 3.8, state.buildings, props, animals, 30, true, false);
  assert.equal(nearFire?.kind, 'sit_campfire');

  // Standing in empty meadow with companion equipped
  const far = findNearestWorldInteraction(-28, -28, state.buildings, props, animals, 30, true, false);
  assert.equal(far?.kind, 'pet_companion');
});
