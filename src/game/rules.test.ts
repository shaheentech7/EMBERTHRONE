import test from 'node:test';
import assert from 'node:assert/strict';
import {
  activateHeroAbility,
  applyRaidResourceTheft,
  collectFromBuilding,
  collectRuinsLoot,
  collectVassalTributeChest,
  computeBattleDestruction,
  createBattleState,
  createInitialGameState,
  deployBattleUnit,
  empowerBuildingWithCore,
  getArmyCap,
  getBuildingDisplayName,
  getCurrentObjective,
  getEffectiveUnitAttack,
  getEffectiveUnitMaxHp,
  getEmpireTitle,
  getGridSize,
  getPopulationCap,
  getStorageCap,
  getUnitCounterMultiplier,
  getUnitEffectiveCost,
  getWallConnections,
  getWallEffectiveMaxHp,
  isWorldNodeRevealed,
  moveBuilding,
  queueUnitTraining,
  repairRubbleBuilding,
  resolveBattleOutcome,
  revealFogAround,
  sendVassalGift,
  spawnRaidWave,
  spawnTrainedUnit,
  speedUpBuilding,
  startArmyMarch,
  startBuildingPlacement,
  startScoutMission,
  tradeMarketResource,
  triggerAllianceStrikeInBattle,
  triggerRaidWarning,
  unlockOrUpgradeHero,
  upgradeBlacksmithTech,
  upgradeBuilding,
} from './rules';
import { BUILDINGS, HEROES, VASSALS_CONFIG } from './config';

test('initial state starts with Town Hall in center, 300 resources, 500 cap, 3 builders', () => {
  const state = createInitialGameState();
  assert.equal(state.buildings.length, 1);
  assert.equal(state.buildings[0].type, 'town_hall');
  assert.equal(state.resources.food, 300);
  assert.equal(state.resources.wood, 300);
  assert.equal(state.resources.stone, 300);
  assert.equal(state.resources.gold, 300);
  assert.equal(getStorageCap(state), 500);
  assert.equal(getEmpireTitle(1), 'Hamlet');
});

test('building placement enforces grid bounds, overlap, cost, and speed up finishes instantly', () => {
  const state = createInitialGameState();
  // Overlap with center Town Hall (13..15, 13..15) fails
  const overlap = startBuildingPlacement(state, 'house', 14, 14);
  assert.equal(overlap.ok, false);

  // Valid placement succeeds and spends resources
  const placed = startBuildingPlacement(state, 'house', 4, 4);
  assert.equal(placed.ok, true);
  assert.ok(placed.building);
  assert.equal(placed.building.status, 'constructing');
  assert.equal(state.resources.wood, 300 - (BUILDINGS.house.cost.wood ?? 0));

  // Before speed up, house does not add pop cap
  assert.equal(getPopulationCap(state), 5);
  assert.equal(speedUpBuilding(state, placed.building.id), true);
  assert.equal(placed.building.status, 'active');
  assert.equal(getPopulationCap(state), 10);
});

test('storehouse raises storage cap by +500 and move relocates building cleanly', () => {
  const state = createInitialGameState();
  const res = startBuildingPlacement(state, 'storehouse', 2, 2);
  assert.equal(res.ok, true);
  speedUpBuilding(state, res.building!.id);
  assert.equal(getStorageCap(state), 1000);

  const moved = moveBuilding(state, res.building!.id, 8, 2);
  assert.equal(moved.ok, true);
  assert.equal(res.building!.gx, 8);
  assert.equal(res.building!.gz, 2);

  // Moving onto Town Hall fails
  const badMove = moveBuilding(state, res.building!.id, 13, 13);
  assert.equal(badMove.ok, false);
});

test('producer collect honors storage cap and reports storageFull', () => {
  const state = createInitialGameState();
  const farm = startBuildingPlacement(state, 'farm', 2, 2);
  assert.equal(farm.ok, true);
  speedUpBuilding(state, farm.building!.id);

  state.resources.food = 490;
  farm.building!.storedResource = 30;
  const result = collectFromBuilding(state, farm.building!.id);
  assert.equal(result.collected, 10);
  assert.equal(state.resources.food, 500);
  assert.equal(result.storageFull, true);
  assert.equal(farm.building!.storedResource, 20);
});

test('walls auto-connect into straight segments, corners, and central gates', () => {
  const state = createInitialGameState();
  const w1 = startBuildingPlacement(state, 'wall', 14, 10);
  const w2 = startBuildingPlacement(state, 'wall', 15, 10);
  const w3 = startBuildingPlacement(state, 'wall', 16, 10);
  assert.ok(w1.ok && w2.ok && w3.ok);
  // 4th concurrent build blocked by 3 builders
  const blocked = startBuildingPlacement(state, 'wall', 16, 11);
  assert.equal(blocked.ok, false);

  speedUpBuilding(state, w1.building!.id);
  const w4 = startBuildingPlacement(state, 'wall', 16, 11);
  assert.ok(w4.ok);

  const connGate = getWallConnections(state, w2.building!);
  assert.equal(connGate.east, true);
  assert.equal(connGate.west, true);
  assert.equal(connGate.isGate, true);

  const connCorner = getWallConnections(state, w3.building!);
  assert.equal(connCorner.west, true);
  assert.equal(connCorner.south, true);
  assert.equal(connCorner.isCorner, true);
});

test('town hall upgrade unlocks level 2 Village and Siege Workshop', () => {
  const state = createInitialGameState();
  // Siege workshop blocked at TH 1
  const blocked = startBuildingPlacement(state, 'siege_workshop', 2, 2);
  assert.equal(blocked.ok, false);

  state.resources = { food: 400, wood: 400, stone: 400, gold: 400 };
  const up = upgradeBuilding(state, 'b_town_hall');
  assert.equal(up.ok, true);
  speedUpBuilding(state, 'b_town_hall');
  assert.equal(state.buildings[0].level, 2);
  assert.equal(getEmpireTitle(2), 'Village');

  const allowed = startBuildingPlacement(state, 'siege_workshop', 2, 2);
  assert.equal(allowed.ok, true);
});

test('army camp sets army capacity and barracks queues & spawns units', () => {
  const state = createInitialGameState();
  const camp = startBuildingPlacement(state, 'army_camp', 1, 1);
  const barracks = startBuildingPlacement(state, 'barracks', 5, 1);
  assert.ok(camp.ok && barracks.ok);
  speedUpBuilding(state, camp.building!.id);
  speedUpBuilding(state, barracks.building!.id);

  assert.equal(getArmyCap(state), 10);
  const q = queueUnitTraining(state, 'swordsman');
  assert.equal(q.ok, true);
  assert.equal(state.trainingQueue.length, 1);

  const unit = spawnTrainedUnit(state, 'swordsman');
  state.trainingQueue.shift();
  assert.equal(state.units.length, 1);
  assert.equal(unit.type, 'swordsman');
});

test('raid warning transitions and spawns raiders along chosen edge', () => {
  const state = createInitialGameState();
  triggerRaidWarning(state, 'north', () => 0.5);
  assert.equal(state.raid.phase, 'warning');
  assert.equal(state.raid.spawnEdge, 'north');

  const raiders = spawnRaidWave(state, () => 0.5);
  assert.equal(state.raid.phase, 'active');
  assert.ok(raiders.length >= 4);
  assert.ok(raiders.every((e) => e.z < -25));
});

test('raid theft deducts bounded resources and rubble repair restores building HP', () => {
  const state = createInitialGameState();
  const house = startBuildingPlacement(state, 'house', 3, 3).building!;
  speedUpBuilding(state, house.id);
  house.status = 'rubble';
  house.hp = 0;

  triggerRaidWarning(state, 'east', () => 0.5);
  const raiders = spawnRaidWave(state, () => 0.5);
  const beforeTotal = state.resources.food + state.resources.wood + state.resources.stone + state.resources.gold;
  applyRaidResourceTheft(state, raiders[0]);
  const afterTotal = state.resources.food + state.resources.wood + state.resources.stone + state.resources.gold;
  assert.ok(afterTotal < beforeTotal);
  assert.ok(raiders[0].stolenTotal > 0);

  const repaired = repairRubbleBuilding(state, house.id);
  assert.equal(repaired.ok, true);
  assert.equal(house.status, 'active');
  assert.equal(house.hp, house.maxHp);
});

test('objective tracker advances through build milestones', () => {
  const state = createInitialGameState();
  assert.match(getCurrentObjective(state), /Build a House/);
  const house = startBuildingPlacement(state, 'house', 2, 2).building!;
  speedUpBuilding(state, house.id);
  assert.match(getCurrentObjective(state), /Farm and Lumber Camp/);
});

test('world map fog starts around empire, scout mission & bypass vs direct path work, and ruins grant loot', () => {
  const state = createInitialGameState();
  assert.equal(isWorldNodeRevealed(state.world, 'empire'), true);
  assert.equal(isWorldNodeRevealed(state.world, 'ironhold'), false);

  spawnTrainedUnit(state, 'scout');
  const scoutRes = startScoutMission(state, 'ruins_west');
  assert.equal(scoutRes.ok, true);
  assert.ok(state.world.scoutMission);

  revealFogAround(state.world.fog, 12, 15, 5);
  assert.equal(isWorldNodeRevealed(state.world, 'ruins_west'), true);

  const loot = collectRuinsLoot(state, 'ruins_west');
  assert.equal(loot.ok, true);
  assert.ok(state.resources.gold > 300);

  // Direct march to Ironhold intercepts Goblin Lair if not cleared, bypass goes straight to Ironhold
  state.world.ironholdScouted = true;
  spawnTrainedUnit(state, 'swordsman');
  const direct = startArmyMarch(state, 'ironhold', false);
  assert.equal(direct.ok, true);
  assert.equal(state.world.armyMarch?.targetNodeId, 'lair_goblin');

  state.world.armyMarch = null;
  const bypass = startArmyMarch(state, 'ironhold', true);
  assert.equal(bypass.ok, true);
  const bypassTarget = state.world.armyMarch ? (state.world.armyMarch as { targetNodeId: string }).targetNodeId : null;
  assert.equal(bypassTarget, 'ironhold');
});

test('ironhold battle enforces scout/strategies, sabotage, deployment, and reveals sunreach on victory', () => {
  const state = createInitialGameState();
  spawnTrainedUnit(state, 'swordsman');
  spawnTrainedUnit(state, 'saboteur');
  state.world.ironholdScouted = true;
  state.world.selectedStrategy = 'sabotage';
  state.world.sabotageTarget = 'powder_store';

  const bRes = createBattleState(state, 'ironhold');
  assert.equal(bRes.ok, true);
  const battle = bRes.battle!;
  assert.equal(battle.structures.some((s) => s.kind === 'throne_hall'), true);
  assert.equal(battle.structures.filter((s) => s.kind === 'gate').length, 3);
  assert.equal(battle.structures.find((s) => s.id === 'iron_powder_store')?.destroyed, true);
  assert.ok(computeBattleDestruction(battle.structures) > 0);

  const dep = deployBattleUnit(battle, 'swordsman', 0, 16);
  assert.equal(dep.ok, true);
  assert.equal(battle.deployedUnits.length, 1);

  battle.phase = 'victory';
  resolveBattleOutcome(state, battle);
  assert.equal(state.world.ironholdConquered, true);
  assert.equal(state.world.vassals.ironhold.conquered, true);
  assert.ok(state.monsterCores >= 2);
  assert.equal(isWorldNodeRevealed(state.world, 'sunreach'), true);

  // Monster core empowers Town Hall HP +25%
  const beforeHp = state.buildings[0].maxHp;
  const emp = empowerBuildingWithCore(state, 'b_town_hall');
  assert.equal(emp.ok, true);
  assert.ok(state.buildings[0].maxHp > beforeHp);
});

test('TH Lv 4 Castle expands grid 30x30 -> 40x40, shifts buildings +5 tiles, and unlocks Castle buildings', () => {
  const state = createInitialGameState();
  assert.equal(getGridSize(state), 30);
  // Hero hall blocked at TH 1
  assert.equal(startBuildingPlacement(state, 'hero_hall', 2, 2).ok, false);

  state.resources = { food: 2000, wood: 2000, stone: 2000, gold: 2000 };
  upgradeBuilding(state, 'b_town_hall');
  speedUpBuilding(state, 'b_town_hall');
  upgradeBuilding(state, 'b_town_hall');
  speedUpBuilding(state, 'b_town_hall');
  upgradeBuilding(state, 'b_town_hall');
  speedUpBuilding(state, 'b_town_hall');

  const th = state.buildings[0];
  assert.equal(th.level, 4);
  assert.equal(getEmpireTitle(4), 'Kingdom');
  assert.equal(getBuildingDisplayName('town_hall', 4), 'Castle');
  assert.equal(getGridSize(state), 40);
  assert.equal(state.castleExpanded, true);
  // Initial 13 -> shifted +5 -> 18
  assert.equal(th.gx, 18);
  assert.equal(th.gz, 18);
  assert.ok(state.expansionAnimTimer > 0);

  // Unlock Hero Hall, Blacksmith, Market, Stable
  const hh = startBuildingPlacement(state, 'hero_hall', 10, 10);
  const bs = startBuildingPlacement(state, 'blacksmith', 13, 10);
  const mk = startBuildingPlacement(state, 'market', 22, 10);
  const st = startBuildingPlacement(state, 'stable', 25, 10);
  assert.ok(hh.ok && bs.ok && mk.ok && st.ok);
});

test('Hero Hall summon/upgrade, Blacksmith buffs, Market 2:1 trade, and 120s Hero rest recovery', () => {
  const state = createInitialGameState();
  state.buildings[0].level = 4;
  state.castleExpanded = true;
  state.resources = { food: 1500, wood: 1500, stone: 1500, gold: 1500 };
  state.monsterCores = 5;

  const hh = startBuildingPlacement(state, 'hero_hall', 5, 5).building!;
  const bs = startBuildingPlacement(state, 'blacksmith', 8, 5).building!;
  const mk = startBuildingPlacement(state, 'market', 11, 5).building!;
  speedUpBuilding(state, hh.id);
  speedUpBuilding(state, bs.id);
  speedUpBuilding(state, mk.id);

  // Unlock Warden & Emberseer
  assert.equal(unlockOrUpgradeHero(state, 'warden').ok, true);
  assert.equal(state.heroes.warden.unlocked, true);
  assert.equal(state.heroes.warden.level, 1);
  assert.equal(unlockOrUpgradeHero(state, 'warden').ok, true);
  assert.equal(state.heroes.warden.level, 2);
  assert.equal(unlockOrUpgradeHero(state, 'emberseer').ok, true);

  // Blacksmith upgrade buffs unit HP/Attack
  const baseSwordAtk = getEffectiveUnitAttack(state, 'swordsman');
  const baseSwordHp = getEffectiveUnitMaxHp(state, 'swordsman');
  assert.equal(upgradeBlacksmithTech(state, 'blades').ok, true);
  assert.equal(upgradeBlacksmithTech(state, 'armor').ok, true);
  assert.ok(getEffectiveUnitAttack(state, 'swordsman') > baseSwordAtk);
  assert.ok(getEffectiveUnitMaxHp(state, 'swordsman') > baseSwordHp);

  // Market 2:1 trade
  const beforeFood = state.resources.food;
  const beforeGold = state.resources.gold;
  const trade = tradeMarketResource(state, 'food', 'gold', 100);
  assert.equal(trade.ok, true);
  assert.equal(trade.received, 50);
  assert.equal(state.resources.food, beforeFood - 100);
  assert.equal(state.resources.gold, beforeGold + 50);

  // Battle includes active heroes, hero ability works, fallen hero rests 120s
  spawnTrainedUnit(state, 'cavalry');
  const bRes = createBattleState(state, 'lair_frost_wolves');
  assert.equal(bRes.ok, true);
  const battle = bRes.battle!;
  assert.equal(battle.heroes.length, 2);
  assert.equal(activateHeroAbility(battle, 'emberseer').ok, true);
  assert.equal(battle.burningZones.length, 1);

  battle.heroes[0].fallen = true;
  battle.phase = 'defeat';
  resolveBattleOutcome(state, battle);
  assert.equal(state.heroes[battle.heroes[0].id].restRemaining, HEROES.warden.restSeconds);
});

test('Unit counters, Sunreach conquest strategies, Sand Wyrm lair, and Vassal tribute/gifts/defense work', () => {
  // Counter multipliers
  assert.ok(getUnitCounterMultiplier('cavalry', 'archer') > 1.3);
  assert.ok(getUnitCounterMultiplier('shieldman', 'cavalry') > 1.3);
  assert.ok(getUnitCounterMultiplier('archer', 'shieldman') < 0.8);

  const state = createInitialGameState();
  state.world.vassals.ironhold.conquered = true;
  state.world.vassals.ironhold.loyalty = 85;
  state.world.ironholdConquered = true;

  // Ironhold +15% Wall HP bonus
  const wall = startBuildingPlacement(state, 'wall', 2, 2).building!;
  assert.equal(getWallEffectiveMaxHp(state, wall), Math.round(BUILDINGS.wall.maxHp[0] * 1.15));

  // Sunreach War Council: Canyon Ambush & Alliance Strike
  state.world.sunreachScouted = true;
  state.world.selectedStrategy = 'alliance_strike';
  spawnTrainedUnit(state, 'cavalry');
  spawnTrainedUnit(state, 'shieldman');
  const sunBattleRes = createBattleState(state, 'sunreach');
  assert.equal(sunBattleRes.ok, true);
  const sunBattle = sunBattleRes.battle!;
  assert.equal(sunBattle.isDesert, true);
  assert.ok(sunBattle.traps.length >= 4);
  assert.ok(sunBattle.structures.some((s) => s.kind === 'water_cistern'));
  assert.ok(sunBattle.structures.some((s) => s.kind === 'armoury'));
  assert.ok(sunBattle.structures.some((s) => s.kind === 'royal_palace'));
  assert.equal(triggerAllianceStrikeInBattle(state, sunBattle).ok, true);
  assert.equal(sunBattle.deployedUnits.filter((u) => u.isAlly).length, 4);

  // Conquer Sunreach -> unlocks Valdris Peak teaser & -20% Cavalry discount
  sunBattle.phase = 'victory';
  resolveBattleOutcome(state, sunBattle);
  assert.equal(state.world.sunreachConquered, true);
  assert.equal(isWorldNodeRevealed(state.world, 'next_empire'), true);
  const cavCost = getUnitEffectiveCost(state, 'cavalry');
  assert.equal(cavCost.gold, Math.round(55 * 0.8));

  // Vassal Tribute Chest collection & Gift
  state.resources.gold = 100;
  state.world.vassals.ironhold.pendingTribute.gold = VASSALS_CONFIG.ironhold.tributeGold;
  const chest = collectVassalTributeChest(state);
  assert.equal(chest.ok, true);
  assert.equal(chest.collected.gold, VASSALS_CONFIG.ironhold.tributeGold);

  state.world.vassals.sunreach.loyalty = 50;
  const gift = sendVassalGift(state, 'sunreach');
  assert.equal(gift.ok, true);
  assert.equal(state.world.vassals.sunreach.loyalty, 72);

  // Vassal defense battle vs Sand Wyrm
  state.world.vassals.sunreach.monsterThreat.active = true;
  spawnTrainedUnit(state, 'shieldman');
  const defRes = createBattleState(state, 'defend_sunreach');
  assert.equal(defRes.ok, true);
  defRes.battle!.phase = 'victory';
  resolveBattleOutcome(state, defRes.battle!);
  assert.equal(state.world.vassals.sunreach.monsterThreat.active, false);
  assert.equal(state.world.vassals.sunreach.loyalty, 97);
});
