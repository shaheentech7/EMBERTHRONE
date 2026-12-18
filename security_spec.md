# Emberthrone Security Spec & Payload-First Verification (Phase 0)

## 1. Data Invariants
1. **Default Deny**: Unmatched Firestore paths fail closed (`allow read, write: if false`).
2. **RBAC Isolation (`/roles/{uid}`)**: A normal player cannot create, update, or delete their own or anyone else's role document. Only verified `Owner` may assign or revoke `Admin`; only `Owner` or `Admin` may assign `Moderator`, `Creative`, or `Player`.
3. **Anti-Cheat Currencies & Leaderboards (`/wallets/{uid}`, `/leaderboards/{entryId}`)**: Normal players cannot directly write virtual currency balances (`goldCrowns`, `emberGems`), rank points, or leaderboard entries from client SDK calls.
4. **Access Codes (`/access_codes/{codeHash}`)**: Access codes are stored hashed server-side and verified only on the server; clients cannot list or read codes directly.
5. **Private Worlds & PII Isolation**: `/users_private/{uid}` and `/users/{uid}/worlds/{worldId}` are readable/writable strictly by `uid` (or `Admin`/`Owner` for invisible audit-logged inspection). Under-13 accounts cannot submit free-text chat (`isQuickChat == true` required).
6. **Immutability & Audit Logs (`/admin_audit_logs/{logId}`)**: Append-only by `Owner`/`Admin`/`Moderator`; `update` and `delete` are unconditionally denied.
7. **Master Gate on Subcollections (`/groups/{groupId}/members/{uid}`, `/spectate_sessions/{worldId}/requests/{uid}`)**: Group mutations validate membership and Leader/Officer roles against `/groups/{groupId}` and `/groups/{groupId}/members/{request.auth.uid}`; spectating respects owner allow-lists and block lists.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Self-Role Escalation**: Normal player tries `setDoc(/roles/attacker, { uid: 'attacker', role: 'Admin', ... })`.
2. **Admin-Grant Hijack**: Non-Owner `Admin` tries to promote another user or themselves to `Owner` or `Admin`.
3. **Spoofed Unverified Owner Email**: Attacker with matching email claim but `email_verified: false` tries to access `/admin_audit_logs` or `/roles`.
4. **Direct Currency Minting**: Normal player tries `updateDoc(/wallets/player1, { goldCrowns: 999999, emberGems: 50000 })`.
5. **Direct Leaderboard Forgery**: Normal player tries `setDoc(/leaderboards/player1, { rankPoints: 99999, isPublic: true })`.
6. **Secret Code Harvesting**: Normal player tries `getDocs(/access_codes)` or `getDoc(/access_codes/anyHash)`.
7. **Private Save Theft**: Player A tries to read/write `/users/playerB/worlds/w1` or `/users_private/playerB`.
8. **Shadow Ghost Field Injection**: Player A tries to create `/users_public/playerA` with an unexpected `isAdmin: true` ghost key.
9. **Audit Log Tampering**: Even an `Admin` tries `updateDoc(/admin_audit_logs/log1, { detail: 'erased' })` or `deleteDoc(...)`.
10. **Blanket User List Scraping**: Unauthenticated or non-owner user queries `/users_public` where `profileVisibility == 'private'`.
11. **Chat Impersonation / Under-13 Bypass**: Player A sends a chat message with `senderUid: 'playerB'`, or an `under13` user sends `isQuickChat: false`.
12. **Group Unauthorized Kick / Disband**: Regular group `Member` tries to delete `/groups/g1` or delete another member's `/groups/g1/members/other`.
