import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { BUILDINGS, EMPIRE_TITLES, HEROES, syncCatalogIntoConfig, UNITS } from './config';
import {
  applyAdminCatalogOverrides,
  ARMY_FORMATIONS,
  getAllBuildingDefs,
  getAllHeroDefs,
  getAllUnitDefs,
} from './kingdomCatalog';
import { createMaterialPalette } from './materials';
import { buildModularBuildingLOD, buildModularUnitGroup, MODEL_STYLES } from './modularModels';
import { createHeroVisual, createFriendlyUnitVisual } from './units';
import {
  activateHeroAbility,
  cancelQueuedBuilding,
  createBattleState,
  createInitialGameState,
  getEmpireTitle,
  getHappinessBreakdown,
  getUnitCounterMultiplier,
  processBuildQueue,
  queueBuildingPlacement,
  resolveBattleOutcome,
  saveArmyPreset,
  setArmyFormation,
  speedUpBuilding,
  startBuildingPlacement,
  unlockOrUpgradeHero,
  upgradeUnitFamily,
} from './rules';

test('Step 1: Data tables contain starter buildings, units, heroes, and 10 Empire levels', () => {
  assert.ok(getAllBuildingDefs().length >= 35);
  assert.ok(getAllUnitDefs().length >= 33);
  assert.ok(getAllHeroDefs().length >= 2);
  for (let lv = 1; lv <= 10; lv++) {
    assert.ok(EMPIRE_TITLES[lv], `Missing Empire Title for level ${lv}`);
    assert.equal(getEmpireTitle(lv), EMPIRE_TITLES[lv]);
  }
  assert.equal(getEmpireTitle(10), 'Eternal Throne');
  assert.ok(BUILDINGS.windmill, 'Windmill synced into BUILDINGS');
  assert.ok(UNITS.pikeman, 'Pikeman synced into UNITS');
  const firstHero = getAllHeroDefs()[0];
  assert.equal(firstHero.abilities.length, 2, 'Hero 2 abilities present');
});

function createNodeMockMats() {
  const m = () => new THREE.MeshStandardMaterial({ color: 0x888888 });
  return {
    stone: m(),
    stoneLight: m(),
    stoneDark: m(),
    wood: m(),
    woodDark: m(),
    roofRed: m(),
    roofBlue: m(),
    roofGreen: m(),
    gold: m(),
    iron: m(),
    fabricCream: m(),
    leavesSpring: m(),
    leavesSummer: m(),
    leavesAutumn: m(),
    leavesWinter: m(),
    emberGlow: m(),
    crystalGlow: m(),
    windowGlow: m(),
    contactShadow: new THREE.MeshBasicMaterial({ color: 0x000000 }),
    water: m(),
    plaster: m(),
    thatch: m(),
    soil: m(),
  } as unknown as ReturnType<typeof createMaterialPalette>;
}

test('Step 1: Modular procedural 3D generator creates LODs for every catalog building, unit, and style', () => {
  const mats = createNodeMockMats();
  for (const style of MODEL_STYLES) {
    const res = buildModularBuildingLOD(
      { style, silhouette: 'hall' },
      2,
      3,
      mats,
      'high',
    );
    const lod = res.modelGroup.children[0] as THREE.LOD;
    assert.equal(lod.levels.length, 3);
  }

  for (const b of getAllBuildingDefs()) {
    const res = buildModularBuildingLOD(b.modelRecipe, b.size, 2, mats, 'medium');
    const lod = res.modelGroup.children[0] as THREE.LOD;
    assert.ok(lod.levels.length >= 2, `Building ${b.id} failed LOD generation`);
  }

  for (const u of getAllUnitDefs()) {
    const grp = buildModularUnitGroup(u.modelRecipe, 2, mats);
    assert.ok(grp.bodyGroup.children.length > 0, `Unit ${u.id} failed modular generation`);
  }
});

test('Step 1: Build queue, happiness breakdown, formations, presets, and counter wheel work cleanly', () => {
  const state = createInitialGameState();
  state.resources = { food: 2000, wood: 2000, stone: 2000, gold: 2000 };

  // Fill all 3 builders
  const b1 = startBuildingPlacement(state, 'house', 2, 2);
  const b2 = startBuildingPlacement(state, 'farm', 5, 2);
  const b3 = startBuildingPlacement(state, 'lumber_camp', 8, 2);
  assert.ok(b1.ok && b2.ok && b3.ok);

  // 4th placement goes to buildQueue cleanly
  const q1 = queueBuildingPlacement(state, 'well', 2, 6);
  assert.equal(q1.ok, true);
  assert.equal(q1.queued, true);
  assert.equal(state.buildQueue?.length, 1);

  // Cancel & re-queue, then speed up b1 -> queued building auto-starts!
  const qId = state.buildQueue![0].id;
  assert.equal(cancelQueuedBuilding(state, qId), true);
  assert.equal(state.buildQueue?.length, 0);

  const q2 = queueBuildingPlacement(state, 'well', 2, 6);
  assert.equal(q2.ok, true);
  speedUpBuilding(state, b1.building!.id);
  processBuildQueue(state);
  assert.equal(state.buildQueue?.length, 0);
  assert.equal(state.buildings.some((b) => b.type === 'well'), true);

  // Happiness score
  const hap = getHappinessBreakdown(state);
  assert.ok(hap.overall > 0 && hap.overall <= 100);
  assert.ok(['Joyful', 'Content', 'Restless', 'Strained'].includes(hap.statusLabel));

  // Formations & Presets & Unit family upgrade
  setArmyFormation(state, 'wedge');
  assert.equal(state.formation, 'wedge');
  assert.ok(ARMY_FORMATIONS.wedge.attackMult > 1);

  const preset = saveArmyPreset(state, 'Strike Force');
  assert.equal(preset.formation, 'wedge');
  assert.equal(state.armyPresets?.length, 1);

  state.buildings[0].level = 4;
  state.castleExpanded = true;
  const bs = startBuildingPlacement(state, 'blacksmith', 11, 2);
  assert.ok(bs.ok);
  speedUpBuilding(state, bs.building!.id);
  const up = upgradeUnitFamily(state, 'infantry');
  assert.equal(up.ok, true);
  assert.equal(up.tier, 1);

  // Counter wheel across new families
  assert.ok(getUnitCounterMultiplier('pikeman', 'cavalry') > 1.3);
  assert.ok(getUnitCounterMultiplier('cavalry', 'crossbowman') > 1.3);
});

import {
  animateCharacterRig,
  buildArticulatedCharacterRig,
  CharacterExpression,
  setCharacterExpression,
} from './characterRig';
import { DEFAULT_CHARACTER, HUB_THEMES } from './platformConfig';

test('Step 2: Upgraded character rig supports 3 quality tiers, 6 facial expressions, blinking, and Hub themes', () => {
  assert.equal(Object.keys(HUB_THEMES).length, 3);
  assert.ok(HUB_THEMES.royal && HUB_THEMES.forest && HUB_THEMES.frost);

  const lowRig = buildArticulatedCharacterRig(DEFAULT_CHARACTER, undefined, 'low', 'neutral');
  const medRig = buildArticulatedCharacterRig(DEFAULT_CHARACTER, { mountId: 'horse_war', capeId: 'cape_royal' }, 'medium', 'happy');
  const highRig = buildArticulatedCharacterRig(DEFAULT_CHARACTER, { outfitId: 'emperor_gold', weaponId: 'sun_sword' }, 'high', 'smug');

  assert.ok(lowRig.eyelidL && medRig.browL && highRig.mouthMesh);
  assert.equal(medRig.hasMount, true);

  const expressions: CharacterExpression[] = ['neutral', 'happy', 'angry', 'sad', 'surprised', 'smug'];
  for (const ex of expressions) {
    setCharacterExpression(highRig, ex, 1.2, ex === 'happy' ? 1 : 0);
    assert.equal(highRig.expression, ex);
    if (ex === 'happy') {
      assert.ok(highRig.eyelidL.scale.y > 0.9, 'Closed eyelid when blinkOverride=1');
    }
  }

  animateCharacterRig(medRig, 'run', 2.5, 0.8, 0, 'angry');
  assert.equal(medRig.expression, 'angry');

  const mats = createNodeMockMats();
  const wardenVis = createHeroVisual('warden', mats);
  const emberVis = createHeroVisual('emberseer', mats);
  assert.ok(wardenVis.bodyGroup.children.length >= 8);
  assert.ok(emberVis.bodyGroup.children.length >= 8);
});

import {
  CASTLE_CATEGORIES,
  CASTLE_PIECES,
  CASTLE_TEMPLATES,
  computeCastleStats,
  getCastlePieceCap,
  serializeCastleBlueprint,
  simulateCastleSiegeTest,
} from './castleCatalog';
import { buildCastleBattleStructures } from './rules';

test('Step 3: Castle Builder supports 85+ pieces across 8 categories, 10 templates, caps, weak-point analyzer, and siege simulation', () => {
  assert.ok(CASTLE_PIECES.length >= 85, `Expected >= 85 castle pieces, got ${CASTLE_PIECES.length}`);
  assert.equal(CASTLE_CATEGORIES.length, 8);
  for (const cat of CASTLE_CATEGORIES) {
    assert.ok(
      CASTLE_PIECES.some((p) => p.category === cat.id),
      `Missing pieces in category ${cat.id}`,
    );
  }
  assert.equal(CASTLE_TEMPLATES.length, 10);

  assert.equal(getCastlePieceCap(1), 35);
  assert.equal(getCastlePieceCap(10), 287);
  assert.equal(getCastlePieceCap(1, true), 999);

  // Compact blueprint serialization clamps bounds and drops unknown piece IDs
  const sanitized = serializeCastleBlueprint([
    { p: 'wall_stone_straight', x: 99, y: -5, z: 3, r: 5, m: 'Gold', c: '#d4a145' },
    { p: 'unknown_hack_piece', x: 0, y: 0, z: 0, r: 0 },
  ]);
  assert.equal(sanitized.length, 1);
  assert.equal(sanitized[0].x, 10);
  assert.equal(sanitized[0].y, 0);
  assert.equal(sanitized[0].r, 1);

  // Weak-point detection & siege simulation victory vs breach
  const weakStats = computeCastleStats([{ p: 'wall_stone_straight', x: 0, y: 0, z: -2, r: 0 }]);
  assert.ok(weakStats.weakDirections.length >= 3);
  const weakSiege = simulateCastleSiegeTest([{ p: 'wall_stone_straight', x: 0, y: 0, z: -2, r: 0 }], 150, 500);
  assert.equal(weakSiege.victory, false);

  const fortress = CASTLE_TEMPLATES[4]; // Dwarven Hold
  const strongStats = computeCastleStats(fortress.pieces);
  assert.equal(strongStats.weakDirections.length, 0);
  assert.ok(strongStats.towerCount >= 4);
  assert.ok(strongStats.gateCount >= 1);
  const strongSiege = simulateCastleSiegeTest(fortress.pieces, 320, 480);
  assert.equal(strongSiege.victory, true);

  // Battle structures converter & happiness integration
  const arena = buildCastleBattleStructures(fortress.pieces);
  assert.ok(arena.structures.length >= 10);
  assert.ok(arena.traps.length >= 1);

  const state = createInitialGameState();
  const baseHappiness = getHappinessBreakdown(state);
  state.castleDesign = {
    name: fortress.name,
    pieces: fortress.pieces,
    updatedAtMs: Date.now(),
  };
  const nextHappiness = getHappinessBreakdown(state);
  assert.ok(nextHappiness.entertainmentScore >= baseHappiness.entertainmentScore);
  assert.ok(nextHappiness.overall >= baseHappiness.overall);
});

test('Step 4: Expanded Catalog has 125+ buildings, 100+ units across 8 families, and 10 Heroes with 3D procedural builds', () => {
  const allBuildings = getAllBuildingDefs();
  const allUnits = getAllUnitDefs();
  const allHeroes = getAllHeroDefs();

  assert.ok(allBuildings.length >= 125, `Expected >=125 buildings, got ${allBuildings.length}`);
  assert.ok(allUnits.length >= 100, `Expected >=100 units, got ${allUnits.length}`);
  assert.equal(allHeroes.length, 10, `Expected 10 heroes, got ${allHeroes.length}`);

  // Verify unique IDs and full sync into config dictionaries
  const bSet = new Set(allBuildings.map((b) => b.id));
  const uSet = new Set(allUnits.map((u) => u.id));
  const hSet = new Set(allHeroes.map((h) => h.id));
  assert.equal(bSet.size, allBuildings.length);
  assert.equal(uSet.size, allUnits.length);
  assert.equal(hSet.size, allHeroes.length);

  for (const b of allBuildings) {
    assert.ok(BUILDINGS[b.id], `Missing BUILDINGS entry for ${b.id}`);
  }
  for (const u of allUnits) {
    assert.ok(UNITS[u.id], `Missing UNITS entry for ${u.id}`);
    assert.ok(BUILDINGS[u.unlockRequirement.trainedAt], `Invalid trainer ${u.unlockRequirement.trainedAt} on ${u.id}`);
  }
  for (const h of allHeroes) {
    assert.ok(HEROES[h.id], `Missing HEROES entry for ${h.id}`);
    assert.ok(h.story.length >= 20, `Hero ${h.id} missing story`);
    assert.equal(h.abilities.length, 2, `Hero ${h.id} must have 2 abilities`);
  }

  // All 7 building categories and all 8 unit families populated
  const bCats = new Set(allBuildings.map((b) => b.category));
  assert.equal(bCats.size, 7);
  const uCats = new Set(allUnits.map((u) => u.category));
  assert.equal(uCats.size, 8);

  // Verify modular 3D generator constructs EVERY single building, unit, and hero without errors
  const mats = createNodeMockMats();
  for (const b of allBuildings) {
    const res = buildModularBuildingLOD(b.modelRecipe, b.size, b.tier, mats, 'medium');
    const lod = res.modelGroup.children[0] as THREE.LOD;
    assert.ok(lod && lod.levels.length >= 2, `Building 3D failed for ${b.id}`);
  }
  for (const u of allUnits) {
    const vis = createFriendlyUnitVisual(u.id, mats);
    assert.ok(vis.bodyGroup.children.length >= 3, `Unit 3D failed for ${u.id}`);
  }
  for (const h of allHeroes) {
    const hv = createHeroVisual(h.id, mats);
    assert.ok(hv.bodyGroup.children.length >= 5, `Hero 3D failed for ${h.id}`);
  }

  // Test unlocking, upgrading, deploying, and activating abilities for new Heroes (e.g. moon_druid & sun_paladin)
  const st = createInitialGameState();
  st.resources.gold = 9999;
  st.resources.wood = 9999;
  st.resources.stone = 9999;
  st.resources.food = 9999;
  st.monsterCores = 20;
  st.buildings.push(
    {
      id: 'b_hh',
      type: 'hero_hall',
      gx: 10,
      gz: 10,
      level: 1,
      hp: 500,
      maxHp: 500,
      status: 'active',
      timerRemaining: 0,
      timerTotal: 0,
      storedResource: 0,
      attackCooldown: 0,
    },
    {
      id: 'b_camp',
      type: 'army_camp',
      gx: 12,
      gz: 10,
      level: 1,
      hp: 300,
      maxHp: 300,
      status: 'active',
      timerRemaining: 0,
      timerTotal: 0,
      storedResource: 0,
      attackCooldown: 0,
    },
  );
  st.units.push({
    id: 'u_test_1',
    type: 'swordsman',
    hp: 115,
    maxHp: 115,
    x: 0,
    z: 0,
    vx: 0,
    vz: 0,
    yaw: 0,
    attackCooldown: 0,
    state: 'idle',
    targetEnemyId: null,
    campSlot: 0,
  });

  assert.equal(unlockOrUpgradeHero(st, 'moon_druid').ok, true);
  assert.equal(st.heroes.moon_druid.unlocked, true);
  assert.equal(unlockOrUpgradeHero(st, 'sun_paladin').ok, true);
  assert.equal(unlockOrUpgradeHero(st, 'dragon_rider').ok, true);

  const battleRes = createBattleState(st, 'lair_goblin');
  assert.equal(battleRes.ok, true);
  const battle = battleRes.battle!;
  assert.ok(battle.heroes.some((h) => h.id === 'moon_druid'));
  assert.ok(battle.heroes.some((h) => h.id === 'sun_paladin'));
  assert.ok(battle.heroes.some((h) => h.id === 'dragon_rider'));

  assert.equal(activateHeroAbility(battle, 'moon_druid').ok, true);
  assert.equal(activateHeroAbility(battle, 'dragon_rider').ok, true);
  assert.ok(battle.burningZones.length >= 1, 'Dragon Rider should ignite a burning zone');

  // Verify fallen new hero rests for 120s
  const druidInBattle = battle.heroes.find((h) => h.id === 'moon_druid')!;
  druidInBattle.fallen = true;
  druidInBattle.hp = 0;
  resolveBattleOutcome(st, battle);
  assert.equal(st.heroes.moon_druid.restRemaining, 120);
});

test('Step 5: Admin catalog overrides apply live to BUILDINGS/UNITS/HEROES and cleanly reset', () => {
  const origFarmName = BUILDINGS.farm.name;
  const origCavDmg = UNITS.cavalry.attack;
  const origWardenHp = HEROES.warden.baseHp;

  applyAdminCatalogOverrides({
    buildings: { farm: { name: 'Royal Golden Granary', buildTime: 12 } },
    units: { cavalry: { name: 'Sovereign Lance Knight', damage: 55 } },
    heroes: { warden: { baseHp: 750 } },
    policies: {},
  });
  syncCatalogIntoConfig();

  assert.equal(BUILDINGS.farm.name, 'Royal Golden Granary');
  assert.equal(BUILDINGS.farm.buildTime, 12);
  assert.equal(UNITS.cavalry.name, 'Sovereign Lance Knight');
  assert.equal(UNITS.cavalry.attack, 55);
  assert.equal(HEROES.warden.baseHp, 750);

  applyAdminCatalogOverrides(null);
  syncCatalogIntoConfig();

  assert.equal(BUILDINGS.farm.name, origFarmName);
  assert.equal(UNITS.cavalry.attack, origCavDmg);
  assert.equal(HEROES.warden.baseHp, origWardenHp);
});



