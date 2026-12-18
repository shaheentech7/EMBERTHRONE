import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCaravanReturn,
  computeResearchBonuses,
  DIPLOMACY_FACTIONS,
  EXPEDITIONS,
  getDiplomacyStandingLabel,
  RESEARCH_TREE,
  TRADE_ROUTES,
  WEATHER_EVENTS,
} from './desktopClarityConfig.ts';

describe('Desktop & Clarity Gameplay Configs', () => {
  it('Research Tree spans 4 branches x 4 tiers and aggregates bonuses cleanly', () => {
    assert.equal(RESEARCH_TREE.length, 16);
    const branches = new Set(RESEARCH_TREE.map((t) => t.branch));
    assert.deepEqual([...branches].sort(), ['defense', 'economy', 'magic', 'military']);

    const b = computeResearchBonuses(['eco_t1_irrigation', 'mil_t1_drills', 'def_t1_mortar', 'mag_t1_scrolls']);
    assert.ok(b.gatherRateMult > 1.1);
    assert.ok(b.unitDamageMult > 1.1);
    assert.ok(b.buildingHpMult > 1.1);
    assert.ok(b.heroPowerMult > 1.1);
    assert.ok(b.heroCooldownMult < 1.0);
  });

  it('Trade Caravans compute escort safety and trade pact + merchant multipliers', () => {
    const route = TRADE_ROUTES[1];
    const safeRun = computeCaravanReturn(route, {
      escorted: true,
      tradePactBonus: true,
      merchantBonus: false,
      rngValue: 0.9,
    });
    assert.equal(safeRun.ambushed, false);
    assert.equal(safeRun.payout, Math.round(route.baseProfit * 1.35));

    const ambushedRun = computeCaravanReturn(route, {
      escorted: false,
      tradePactBonus: false,
      merchantBonus: false,
      rngValue: 0.01,
    });
    assert.equal(ambushedRun.ambushed, true);
    assert.ok(ambushedRun.payout < route.baseProfit);
  });

  it('Diplomacy standings, weather hazards, and timed expeditions remain consistent', () => {
    assert.equal(getDiplomacyStandingLabel(20), 'Hostile');
    assert.equal(getDiplomacyStandingLabel(45), 'Neutral');
    assert.equal(getDiplomacyStandingLabel(65), 'Friendly');
    assert.equal(getDiplomacyStandingLabel(90), 'Ally');
    assert.equal(Object.keys(DIPLOMACY_FACTIONS).length, 3);
    assert.ok(WEATHER_EVENTS.wildfire.isHazard);
    assert.ok(WEATHER_EVENTS.bountiful_harvest.isBeneficial);
    assert.equal(EXPEDITIONS.length, 4);
    assert.equal(EXPEDITIONS[0].durationSec, 1800);
    assert.equal(EXPEDITIONS[3].durationSec, 28800);
  });
});
