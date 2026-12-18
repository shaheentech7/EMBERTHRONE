import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesText = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');

test('firestore.rules enforces default-deny, RBAC isolation, anti-cheat wallets/leaderboards, and immutable audit logs', () => {
  assert.match(rulesText, /match \/\{document=\*\*\} \{\s*allow read, write: if false;/);
  assert.match(rulesText, /function isOwner\(\) \{\s*return isVerifiedEmail\(\)/);
  assert.match(rulesText, /match \/roles\/\{uid\}[\s\S]*incoming\(\)\.role == 'Admin' && isOwner\(\)/);
  assert.match(rulesText, /match \/wallets\/\{uid\}[\s\S]*allow create, update, delete: if isValidId\(uid\) && isAdmin\(\);/);
  assert.match(rulesText, /match \/leaderboards\/\{entryId\}[\s\S]*allow create, update, delete: if isValidId\(entryId\) && isAdmin\(\);/);
  assert.match(rulesText, /match \/access_codes\/\{codeHash\}[\s\S]*allow get, list, create, update, delete: if isAdmin\(\);/);
  assert.match(rulesText, /match \/admin_audit_logs\/\{logId\}[\s\S]*allow update, delete: if false;/);
  assert.match(rulesText, /ageGroup != 'under13' \|\|[\s\S]*incoming\(\)\.isQuickChat == true/);
  assert.match(rulesText, /match \/backups\/\{backupId\}[\s\S]*allow update: if false;/);
  assert.match(rulesText, /'recoveryCodeHash', 'optionalRecoveryEmail', 'updatedAt'/);
});
