import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialGameState, createWorldGameState, populateStarterVillage } from './rules';
import { DEFAULT_WORLD_CONFIG } from './platformConfig';
import { loadBrightnessSetting, loadClarityMode, saveBrightnessSetting, saveClarityMode } from './save';
import {
  computePasswordStrength,
  generateRecoveryCode,
  normalizeRecoveryCode,
  sha256Hex,
  usernameToInternalAuthEmail,
  validateAccountUsername,
} from '../utils/profanity';

test('populateStarterVillage adds lively starter structures cleanly without breaking base createInitialGameState', () => {
  const base = createInitialGameState();
  assert.equal(base.buildings.length, 1);

  const starter = createWorldGameState(DEFAULT_WORLD_CONFIG);
  assert.ok(starter.buildings.length >= 6, `Expected starter village >= 6 buildings, got ${starter.buildings.length}`);
  const types = new Set(starter.buildings.map((b) => b.type));
  assert.ok(types.has('town_hall'));
  assert.ok(types.has('house'));
  assert.ok(types.has('farm'));
  assert.ok(types.has('lumber_camp'));
  assert.ok(types.has('well'));

  // Calling populateStarterVillage twice is idempotent/safe
  const countBefore = starter.buildings.length;
  populateStarterVillage(starter);
  assert.equal(starter.buildings.length, countBefore);
});

test('validateAccountUsername enforces 3-20 alphanumeric underscore and profanity rules', () => {
  assert.equal(validateAccountUsername('ab').ok, false);
  assert.equal(validateAccountUsername('too_long_ruler_name_12345').ok, false);
  assert.equal(validateAccountUsername('bad name!').ok, false);
  assert.equal(validateAccountUsername('badword_1').ok, false);

  const ok = validateAccountUsername('EmberLord_7');
  assert.equal(ok.ok, true);
  assert.equal(ok.lower, 'emberlord_7');
  assert.equal(usernameToInternalAuthEmail(ok.cleaned), 'emberlord_7@emberthrone-users.invalid');
});

test('computePasswordStrength enforces minimum 8 chars and scores complexity', () => {
  const shortPw = computePasswordStrength('Abc12!');
  assert.equal(shortPw.meetsMin, false);
  assert.equal(shortPw.score, 0);

  const weak = computePasswordStrength('abcdefgh');
  assert.equal(weak.meetsMin, true);
  assert.equal(weak.score, 1);

  const strong = computePasswordStrength('EmberThrone!2026');
  assert.equal(strong.meetsMin, true);
  assert.equal(strong.score, 4);
});

test('recovery code generation, normalization, and SHA-256 digest behave deterministically', async () => {
  const code = generateRecoveryCode();
  assert.match(code, /^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  assert.equal(normalizeRecoveryCode(code).length, 16);

  const h1 = await sha256Hex(normalizeRecoveryCode(code));
  const h2 = await sha256Hex(normalizeRecoveryCode(code.toLowerCase()));
  assert.equal(h1.length, 64);
  assert.equal(h1, h2);
});

test('brightness and clarity settings safely clamp and return defaults in non-DOM env', () => {
  saveBrightnessSetting(2.5);
  saveClarityMode(true);
  const b = loadBrightnessSetting();
  assert.ok(b >= 0.75 && b <= 1.5);
  assert.equal(typeof loadClarityMode(), 'boolean');
});
