import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { ref as rtdbRef, set as rtdbSet, onValue, remove as rtdbRemove, get as rtdbGet } from 'firebase/database';
import { db, handleFirestoreError, isFirebaseConfigured, isRtdbConfigured, OperationType, rtdb } from '../firebase';
import { CharacterConfig, DEFAULT_CHARACTER, WorldPermissionId } from '../game/platformConfig';
import { filterProfanity, UNDER_13_QUICK_CHAT_PHRASES, validateAccountUsername } from '../utils/profanity';

export type AgeGroup = 'under13' | '13_17' | '18_plus';

export interface PublicProfile {
  uid: string;
  username: string;
  usernameLower: string;
  bio: string;
  avatarId: string;
  rankTitle: string;
  rankPoints: number;
  empireLevel: number;
  groupId: string;
  groupTag: string;
  ageGroup: AgeGroup;
  profileVisibility: 'public' | 'friends' | 'private';
  friendRequestsMode: 'everyone' | 'none';
  spectateDefault: WorldPermissionId;
  hideOnlineStatus: boolean;
  online: boolean;
  favoriteCharacterName: string;
  recentAchievements: string[];
}

export interface PrivateAccountDoc {
  uid: string;
  ageGroup: AgeGroup;
  equippedCharacterId?: string;
  activeWorldId?: string;
  wishlist?: string[];
  notifyEventIds?: string[];
  recoveryCodeHash?: string;
  optionalRecoveryEmail?: string;
}

export interface CloudWorldBackupEntry {
  backupId: string;
  worldId: string;
  name: string;
  empireLevel: number;
  playTimeSeconds: number;
  savedAtMs: number;
  stateData: Record<string, unknown>;
}

export interface CloudWorldDoc {
  worldId: string;
  ownerUid: string;
  name: string;
  description: string;
  seed: string;
  empireLevel: number;
  playTimeSeconds: number;
  isCreative: boolean;
  permission: WorldPermissionId;
  gameMode: string;
  terrainStyle: string;
  thumbnail?: string;
  stateData: Record<string, unknown>;
  updatedAtMs?: number;
}

export interface ChatMessageItem {
  id: string;
  channel: string;
  senderUid: string;
  senderName: string;
  text: string;
  isQuickChat: boolean;
  avatarColor?: string;
  reactions?: Record<string, string[]>;
  deleted: boolean;
  createdAtMs: number;
}

export interface GroupRecord {
  groupId: string;
  name: string;
  tag: string;
  description: string;
  privacy: 'open' | 'request' | 'invite';
  inviteCode?: string;
  memberLimit: number;
  leaderUid: string;
  emblem?: Record<string, unknown>;
  level: number;
  rankPoints: number;
  weeklyGoalProgress: number;
}

export interface GroupMemberRecord {
  uid: string;
  username: string;
  role: 'Leader' | 'Officer' | 'Member';
  characterSnapshot?: CharacterConfig;
}

export interface NotificationDoc {
  id: string;
  toUid: string;
  kind: 'friend_request' | 'group_invite' | 'watch_request' | 'event' | 'reward' | 'announcement';
  title: string;
  body: string;
  read: boolean;
  createdAtMs: number;
}

export interface SpectateSnapshot {
  worldId: string;
  ownerUid: string;
  ownerName: string;
  empireLevel: number;
  terrainStyle: string;
  season: string;
  timeOfDay: number;
  gridSize: number;
  permission: WorldPermissionId;
  isSharedRealm: boolean;
  buildings: Array<{ id: string; type: string; gx: number; gz: number; level: number; status: string }>;
  ruler?: CharacterConfig;
  updatedAtMs: number;
}

const profileInitInFlight = new Map<
  string,
  Promise<{ publicProfile: PublicProfile; privateAccount: PrivateAccountDoc } | null>
>();

/**
 * Guarantees username matches `^[a-zA-Z0-9_ \-]{2,24}$` and usernameLower matches `^[a-z0-9_\-]{2,24}$`
 * so Google displayNames (dots, emojis, accents, profanity asterisks) never trigger Firestore rule rejections.
 */
export function sanitizeCloudUsername(
  raw: string,
  uid: string,
): { username: string; usernameLower: string } {
  const filtered = filterProfanity(raw || '');
  const stripped = filtered
    .replace(/[^a-zA-Z0-9_ -]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 24);
  const lowerCandidate = stripped
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 24);

  if (stripped.length >= 2 && lowerCandidate.length >= 2) {
    return { username: stripped, usernameLower: lowerCandidate };
  }

  const suffix = (uid || 'realm').replace(/[^a-zA-Z0-9]/g, '').slice(0, 5) || 'Realm';
  const fallback = `Ruler_${suffix}`.slice(0, 24);
  return {
    username: fallback,
    usernameLower: fallback.toLowerCase(),
  };
}

export function sanitizeValidId(raw: string, fallback = 'default'): string {
  const cleaned = (raw || '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned || fallback;
}

export function toSpectateSessionId(ownerUid: string, worldId: string): string {
  if (worldId.includes('__')) {
    return sanitizeValidId(worldId, 'session');
  }
  const safeUid = sanitizeValidId(ownerUid, 'owner');
  const safeWorld = sanitizeValidId(worldId, 'world_default');
  return `${safeUid}__${safeWorld}`.slice(0, 128);
}

export async function ensureCloudUserProfile(params: {
  uid: string;
  username: string;
  ageGroup: AgeGroup;
  favoriteCharacterName?: string;
}): Promise<{ publicProfile: PublicProfile; privateAccount: PrivateAccountDoc } | null> {
  if (!isFirebaseConfigured || !db) return null;
  const existingTask = profileInitInFlight.get(params.uid);
  if (existingTask) return existingTask;

  const firestore = db;
  const pubPath = `users_public/${params.uid}`;
  const privPath = `users_private/${params.uid}`;

  const task = (async (): Promise<{
    publicProfile: PublicProfile;
    privateAccount: PrivateAccountDoc;
  } | null> => {
    let pubSnap;
    let privSnap;
    try {
      pubSnap = await getDoc(doc(firestore, 'users_public', params.uid));
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, pubPath);
    }
    try {
      privSnap = await getDoc(doc(firestore, 'users_private', params.uid));
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, privPath);
    }

    if (pubSnap.exists() && privSnap.exists()) {
      return {
        publicProfile: pubSnap.data() as PublicProfile,
        privateAccount: privSnap.data() as PrivateAccountDoc,
      };
    }

    const { username: cleanName, usernameLower: lowerBase } = sanitizeCloudUsername(
      params.username,
      params.uid,
    );
    const safeAgeGroup: AgeGroup =
      params.ageGroup === 'under13' || params.ageGroup === '13_17' || params.ageGroup === '18_plus'
        ? params.ageGroup
        : '18_plus';
    const favCharName = (params.favoriteCharacterName || DEFAULT_CHARACTER.name || 'High Regent')
      .trim()
      .slice(0, 40);

    const pubPayload: Record<string, unknown> = {
      uid: params.uid,
      username: cleanName,
      usernameLower: lowerBase,
      bio: 'Forging an ember settlement across the valley.',
      avatarId: 'warden',
      rankTitle: 'Peasant',
      rankPoints: 0,
      empireLevel: 1,
      groupId: '',
      groupTag: '',
      ageGroup: safeAgeGroup,
      profileVisibility: 'public',
      friendRequestsMode: 'everyone',
      spectateDefault: 'private',
      hideOnlineStatus: false,
      online: true,
      favoriteCharacterName: favCharName,
      recentAchievements: ['Entered Emberthrone'],
      updatedAt: serverTimestamp(),
    };

    const privPayload: Record<string, unknown> = {
      uid: params.uid,
      ageGroup: safeAgeGroup,
      equippedCharacterId: sanitizeValidId(DEFAULT_CHARACTER.id, 'char_default'),
      activeWorldId: 'world_default',
      wishlist: [],
      notifyEventIds: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (!pubSnap.exists()) {
      try {
        await setDoc(doc(firestore, 'users_public', params.uid), pubPayload);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, pubPath);
      }
    }

    if (!privSnap.exists()) {
      try {
        await setDoc(doc(firestore, 'users_private', params.uid), privPayload);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, privPath);
      }
    }

    // Attempt best-effort unique username claim
    try {
      const unameDoc = await getDoc(doc(firestore, 'usernames', lowerBase));
      if (!unameDoc.exists()) {
        await setDoc(doc(firestore, 'usernames', lowerBase), {
          uid: params.uid,
          username: cleanName,
          createdAt: serverTimestamp(),
        });
      }
    } catch {
      // ignore if already claimed by another user
    }

    return {
      publicProfile: (pubSnap.exists() ? pubSnap.data() : pubPayload) as PublicProfile,
      privateAccount: (privSnap.exists() ? privSnap.data() : privPayload) as PrivateAccountDoc,
    };
  })();

  profileInitInFlight.set(params.uid, task);
  try {
    return await task;
  } finally {
    profileInitInFlight.delete(params.uid);
  }
}

export async function updateCloudProfile(
  uid: string,
  updates: Partial<PublicProfile>,
  previousUsernameLower?: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!isFirebaseConfigured || !db) return { ok: false, error: 'Unavailable offline' };
  const safeUpdates: Record<string, unknown> = {};
  if (updates.bio !== undefined) safeUpdates.bio = updates.bio.slice(0, 240);
  if (updates.avatarId !== undefined) safeUpdates.avatarId = updates.avatarId.slice(0, 64);
  if (updates.groupId !== undefined) safeUpdates.groupId = updates.groupId.slice(0, 128);
  if (updates.groupTag !== undefined) safeUpdates.groupTag = updates.groupTag.slice(0, 6);
  if (updates.profileVisibility !== undefined) safeUpdates.profileVisibility = updates.profileVisibility;
  if (updates.friendRequestsMode !== undefined) safeUpdates.friendRequestsMode = updates.friendRequestsMode;
  if (updates.spectateDefault !== undefined) safeUpdates.spectateDefault = updates.spectateDefault;
  if (updates.hideOnlineStatus !== undefined) safeUpdates.hideOnlineStatus = Boolean(updates.hideOnlineStatus);
  if (updates.online !== undefined) safeUpdates.online = Boolean(updates.online);
  if (updates.favoriteCharacterName !== undefined) {
    safeUpdates.favoriteCharacterName = updates.favoriteCharacterName.slice(0, 40);
  }
  if (updates.empireLevel !== undefined) {
    safeUpdates.empireLevel = Math.max(1, Math.min(10, Math.floor(updates.empireLevel)));
  }

  try {
    if (updates.username !== undefined) {
      const { username: cleanName, usernameLower: nextLower } = sanitizeCloudUsername(updates.username, uid);
      if (nextLower !== previousUsernameLower) {
        const existingClaim = await getDoc(doc(db, 'usernames', nextLower));
        if (existingClaim.exists() && existingClaim.data().uid !== uid) {
          return { ok: false, error: 'Username is already claimed by another ruler.' };
        }
        await setDoc(doc(db, 'usernames', nextLower), {
          uid,
          username: cleanName,
          createdAt: serverTimestamp(),
        });
        if (previousUsernameLower) {
          try {
            await deleteDoc(doc(db, 'usernames', previousUsernameLower));
          } catch {
            // ignore
          }
        }
      }
      safeUpdates.username = cleanName;
      safeUpdates.usernameLower = nextLower;
    }

    await updateDoc(doc(db, 'users_public', uid), {
      ...safeUpdates,
      updatedAt: serverTimestamp(),
    });
    return { ok: true };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users_public/${uid}`);
  }
}

export async function saveCloudWorld(
  uid: string,
  world: CloudWorldDoc,
): Promise<{ ok: boolean; error?: string }> {
  if (!isFirebaseConfigured || !db) return { ok: false, error: 'Unavailable offline' };
  const safeWorldId = sanitizeValidId(world.worldId, 'world_default');
  const path = `users/${uid}/worlds/${safeWorldId}`;
  const validPermission: WorldPermissionId =
    world.permission === 'friends' || world.permission === 'group' || world.permission === 'invite'
      ? world.permission
      : 'private';
  const validMode =
    world.gameMode === 'sandbox' || world.gameMode === 'survival' || world.gameMode === 'shared_realm'
      ? world.gameMode
      : 'campaign';
  try {
    const ref = doc(db, 'users', uid, 'worlds', safeWorldId);
    const snap = await getDoc(ref);
    const payload = {
      worldId: safeWorldId,
      ownerUid: uid,
      name: (world.name || 'Ember Valley').trim().slice(0, 48) || 'Ember Valley',
      description: (world.description || '').slice(0, 240),
      seed: (world.seed || '').slice(0, 40),
      empireLevel: Math.max(1, Math.min(10, Math.floor(world.empireLevel || 1))),
      playTimeSeconds: Math.max(0, Math.floor(world.playTimeSeconds || 0)),
      isCreative: Boolean(world.isCreative),
      permission: validPermission,
      gameMode: validMode,
      terrainStyle: (world.terrainStyle || 'green_valley').slice(0, 32),
      thumbnail: world.thumbnail ? world.thumbnail.slice(0, 115000) : '',
      stateData: world.stateData,
      updatedAt: serverTimestamp(),
      ...(snap.exists() ? {} : { createdAt: serverTimestamp() }),
    };
    if (snap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, payload);
    }
    return { ok: true };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function listCloudWorlds(uid: string): Promise<CloudWorldDoc[]> {
  if (!isFirebaseConfigured || !db) return [];
  const path = `users/${uid}/worlds`;
  try {
    const snap = await getDocs(query(collection(db, 'users', uid, 'worlds'), limit(25)));
    return snap.docs.map((d) => {
      const data = d.data() as CloudWorldDoc & { updatedAt?: { toMillis?: () => number } };
      return {
        ...data,
        updatedAtMs: data.updatedAt?.toMillis ? data.updatedAt.toMillis() : Date.now(),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function deleteCloudWorld(uid: string, worldId: string): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  try {
    const backups = await getDocs(query(collection(db, 'users', uid, 'worlds', worldId, 'backups'), limit(20)));
    for (const b of backups.docs) {
      await deleteDoc(b.ref);
    }
    await deleteDoc(doc(db, 'users', uid, 'worlds', worldId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}/worlds/${worldId}`);
  }
}

export async function checkUsernameAvailability(
  rawUsername: string,
): Promise<{ available: boolean; error?: string; offline?: boolean }> {
  const check = validateAccountUsername(rawUsername);
  if (!check.ok) {
    return { available: false, error: check.error };
  }
  if (!isFirebaseConfigured || !db) {
    return { available: true, offline: true };
  }
  try {
    const snap = await getDoc(doc(db, 'usernames', check.lower));
    if (snap.exists()) {
      return { available: false, error: 'Already taken. Try another name.' };
    }
    return { available: true };
  } catch {
    return { available: true };
  }
}

export async function saveCloudRecoverySettings(
  uid: string,
  settings: { recoveryCodeHash?: string; optionalRecoveryEmail?: string },
): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (settings.recoveryCodeHash !== undefined) {
    payload.recoveryCodeHash = settings.recoveryCodeHash.replace(/[^a-f0-9]/gi, '').slice(0, 128);
  }
  if (settings.optionalRecoveryEmail !== undefined) {
    payload.optionalRecoveryEmail = settings.optionalRecoveryEmail.trim().slice(0, 120);
  }
  try {
    await setDoc(doc(db, 'users_private', uid), { uid, ...payload }, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users_private/${uid}`);
  }
}

export async function saveCloudWorldBackup(
  uid: string,
  world: CloudWorldDoc,
): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  const safeWorldId = sanitizeValidId(world.worldId, 'world_default');
  const now = Date.now();
  const backupId = `bkp_${now}`;
  const path = `users/${uid}/worlds/${safeWorldId}/backups/${backupId}`;
  try {
    const colRef = collection(db, 'users', uid, 'worlds', safeWorldId, 'backups');
    await setDoc(doc(colRef, backupId), {
      backupId,
      worldId: safeWorldId,
      ownerUid: uid,
      name: (world.name || 'Ember Valley').trim().slice(0, 48) || 'Ember Valley',
      empireLevel: Math.max(1, Math.min(10, Math.floor(world.empireLevel || 1))),
      playTimeSeconds: Math.max(0, Math.floor(world.playTimeSeconds || 0)),
      savedAtMs: now,
      stateData: world.stateData,
      createdAt: serverTimestamp(),
    });

    const snap = await getDocs(query(colRef, orderBy('savedAtMs', 'desc'), limit(20)));
    const excess = snap.docs.slice(5);
    for (const oldDoc of excess) {
      await deleteDoc(oldDoc.ref);
    }
  } catch {
    // Non-fatal: cloud world doc still saved; log softly
    console.warn('Cloud rolling backup skipped for', path);
  }
}

export async function listCloudWorldBackups(
  uid: string,
  worldId: string,
): Promise<CloudWorldBackupEntry[]> {
  if (!isFirebaseConfigured || !db) return [];
  const safeWorldId = sanitizeValidId(worldId, 'world_default');
  try {
    const colRef = collection(db, 'users', uid, 'worlds', safeWorldId, 'backups');
    const snap = await getDocs(query(colRef, orderBy('savedAtMs', 'desc'), limit(5)));
    return snap.docs.map((d) => d.data() as CloudWorldBackupEntry);
  } catch {
    return [];
  }
}

export async function saveCloudCharacter(uid: string, char: CharacterConfig): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  const path = `users/${uid}/characters/${char.id}`;
  try {
    const ref = doc(db, 'users', uid, 'characters', char.id);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        name: char.name.slice(0, 40),
        config: char,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        characterId: char.id,
        ownerUid: uid,
        name: char.name.slice(0, 40),
        config: char,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function listCloudCharacters(uid: string): Promise<CharacterConfig[]> {
  if (!isFirebaseConfigured || !db) return [];
  const path = `users/${uid}/characters`;
  try {
    const snap = await getDocs(query(collection(db, 'users', uid, 'characters'), limit(20)));
    return snap.docs.map((d) => (d.data() as { config: CharacterConfig }).config);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function deleteAllCloudUserData(uid: string): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  try {
    const batch = writeBatch(db);
    const worlds = await getDocs(query(collection(db, 'users', uid, 'worlds'), limit(50)));
    worlds.docs.forEach((d) => batch.delete(d.ref));
    const chars = await getDocs(query(collection(db, 'users', uid, 'characters'), limit(50)));
    chars.docs.forEach((d) => batch.delete(d.ref));
    const notifs = await getDocs(query(collection(db, 'users', uid, 'notifications'), limit(50)));
    notifs.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'users_public', uid));
    batch.delete(doc(db, 'users_private', uid));
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}`);
  }
}

// ---- Friends, Search, Requests & Block ----
export async function searchPublicPlayers(term: string): Promise<PublicProfile[]> {
  if (!isFirebaseConfigured || !db) return [];
  try {
    const snap = await getDocs(
      query(collection(db, 'users_public'), where('profileVisibility', '==', 'public'), limit(40)),
    );
    const lower = term.trim().toLowerCase();
    return snap.docs
      .map((d) => d.data() as PublicProfile)
      .filter((p) => !lower || p.usernameLower.includes(lower));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'users_public');
  }
}

export async function sendFriendRequest(fromUid: string, fromName: string, toUid: string): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  const reqId = `${fromUid}_${toUid}`;
  const safeFromName = (fromName || 'Ruler').trim().slice(0, 24) || 'Ruler';
  try {
    await setDoc(doc(db, 'friend_requests', reqId), {
      fromUid,
      toUid,
      fromName: safeFromName,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await addDoc(collection(db, 'users', toUid, 'notifications'), {
      toUid,
      kind: 'friend_request',
      title: 'New Friend Request',
      body: `${safeFromName} wants to add you as a friend.`,
      read: false,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `friend_requests/${reqId}`);
  }
}

export async function respondFriendRequest(
  reqId: string,
  fromUid: string,
  fromName: string,
  myUid: string,
  myName: string,
  accept: boolean,
): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  const safeFromName = (fromName || 'Ruler').trim().slice(0, 24) || 'Ruler';
  const safeMyName = (myName || 'Ruler').trim().slice(0, 24) || 'Ruler';
  try {
    await updateDoc(doc(db, 'friend_requests', reqId), {
      status: accept ? 'accepted' : 'declined',
      updatedAt: serverTimestamp(),
    });
    if (accept) {
      await setDoc(doc(db, 'users', myUid, 'friends', fromUid), {
        friendUid: fromUid,
        friendName: safeFromName,
        createdAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'users', fromUid, 'friends', myUid), {
        friendUid: myUid,
        friendName: safeMyName,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `friend_requests/${reqId}`);
  }
}

export async function removeFriend(myUid: string, friendUid: string): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  try {
    await deleteDoc(doc(db, 'users', myUid, 'friends', friendUid));
    await deleteDoc(doc(db, 'users', friendUid, 'friends', myUid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${myUid}/friends/${friendUid}`);
  }
}

export async function blockPlayer(myUid: string, targetUid: string): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  try {
    await setDoc(doc(db, 'users', myUid, 'blocked', targetUid), {
      blockedUid: targetUid,
      createdAt: serverTimestamp(),
    });
    await removeFriend(myUid, targetUid);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${myUid}/blocked/${targetUid}`);
  }
}

// ---- Real-Time Chat (Under-13 Safe + Rate Limited) ----
let lastChatSentMs = 0;

export async function sendChatMessage(params: {
  channel: string;
  senderUid: string;
  senderName: string;
  text: string;
  ageGroup: AgeGroup;
  avatarColor?: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (!isFirebaseConfigured || !db) return { ok: false, error: 'Unavailable offline' };
  const now = Date.now();
  if (now - lastChatSentMs < 1500) {
    return { ok: false, error: 'Slow down! Wait a moment before sending another message.' };
  }
  const trimmed = params.text.trim();
  if (!trimmed) return { ok: false, error: 'Enter a message.' };

  const isQuick = UNDER_13_QUICK_CHAT_PHRASES.includes(trimmed);
  if (params.ageGroup === 'under13' && !isQuick) {
    return { ok: false, error: 'Under-13 accounts can only send quick-chat phrases.' };
  }

  const safeText = filterProfanity(trimmed).slice(0, 280);
  const safeSenderName = (params.senderName || 'Ruler').trim().slice(0, 24) || 'Ruler';
  const safeChannel = (params.channel || 'global').trim().slice(0, 140) || 'global';
  lastChatSentMs = now;
  try {
    await addDoc(collection(db, 'chat_messages'), {
      channel: safeChannel.length >= 3 ? safeChannel : 'global',
      senderUid: params.senderUid,
      senderName: safeSenderName,
      text: safeText,
      isQuickChat: isQuick,
      avatarColor: params.avatarColor || '#e2a944',
      reactions: {},
      deleted: false,
      createdAt: serverTimestamp(),
    });
    return { ok: true };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'chat_messages');
  }
}

export function subscribeChatChannel(
  channel: string,
  onMessages: (msgs: ChatMessageItem[]) => void,
): () => void {
  if (!isFirebaseConfigured || !db) {
    onMessages([]);
    return () => {};
  }
  const q = query(
    collection(db, 'chat_messages'),
    where('channel', '==', channel),
    where('deleted', '==', false),
    orderBy('createdAt', 'desc'),
    limit(50),
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => {
          const data = d.data() as ChatMessageItem & { createdAt?: { toMillis?: () => number } };
          return {
            ...data,
            id: d.id,
            createdAtMs: data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now(),
          };
        })
        .reverse();
      onMessages(list);
    },
    (err) => {
      // Fallback gracefully if composite index isn't built yet
      console.warn('Chat listener note:', err.message);
    },
  );
}

export async function toggleMessageReaction(msgId: string, emoji: string, uid: string, current: Record<string, string[]> = {}): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  const list = current[emoji] ? [...current[emoji]] : [];
  const nextList = list.includes(uid) ? list.filter((u) => u !== uid) : [...list, uid].slice(0, 20);
  const nextReactions = { ...current, [emoji]: nextList };
  try {
    await updateDoc(doc(db, 'chat_messages', msgId), { reactions: nextReactions });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `chat_messages/${msgId}`);
  }
}

// ---- Groups ----
export async function createGroup(params: {
  leaderUid: string;
  leaderName: string;
  name: string;
  tag: string;
  description: string;
  privacy: 'open' | 'request' | 'invite';
  memberLimit: number;
  emblem: Record<string, unknown>;
  characterSnapshot?: CharacterConfig;
}): Promise<string | null> {
  if (!isFirebaseConfigured || !db) return null;
  const groupId = `grp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const inviteCode = Math.random().toString(36).slice(2, 8).toUpperCase();
  const cleanGroupName = filterProfanity(params.name).trim().slice(0, 32);
  const safeGroupName = cleanGroupName.length >= 2 ? cleanGroupName : 'Ember Alliance';
  const safeLeaderName = (params.leaderName || 'Ruler').trim().slice(0, 24) || 'Ruler';
  const safeTag = params.tag.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
  try {
    await setDoc(doc(db, 'groups', groupId), {
      groupId,
      name: safeGroupName,
      tag: safeTag.length >= 2 ? safeTag : 'EMBR',
      description: filterProfanity(params.description).slice(0, 240),
      privacy: params.privacy,
      inviteCode,
      memberLimit: Math.max(2, Math.min(100, params.memberLimit)),
      leaderUid: params.leaderUid,
      emblem: params.emblem,
      level: 1,
      rankPoints: 100,
      weeklyGoalProgress: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'groups', groupId, 'members', params.leaderUid), {
      uid: params.leaderUid,
      username: safeLeaderName,
      role: 'Leader',
      characterSnapshot: params.characterSnapshot || DEFAULT_CHARACTER,
      joinedAt: serverTimestamp(),
    });
    return groupId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `groups/${groupId}`);
  }
}

export async function browsePublicGroups(): Promise<GroupRecord[]> {
  if (!isFirebaseConfigured || !db) return [];
  try {
    const snap = await getDocs(
      query(collection(db, 'groups'), where('privacy', 'in', ['open', 'request']), limit(30)),
    );
    return snap.docs.map((d) => d.data() as GroupRecord);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'groups');
  }
}

export async function listGroupMembers(groupId: string): Promise<GroupMemberRecord[]> {
  if (!isFirebaseConfigured || !db) return [];
  try {
    const snap = await getDocs(query(collection(db, 'groups', groupId, 'members'), limit(100)));
    return snap.docs.map((d) => d.data() as GroupMemberRecord);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `groups/${groupId}/members`);
  }
}

export async function joinGroupMember(
  groupId: string,
  uid: string,
  username: string,
  characterSnapshot?: CharacterConfig,
): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  const safeMemberName = (username || 'Ruler').trim().slice(0, 24) || 'Ruler';
  try {
    await setDoc(doc(db, 'groups', groupId, 'members', uid), {
      uid,
      username: safeMemberName,
      role: 'Member',
      characterSnapshot: characterSnapshot || DEFAULT_CHARACTER,
      joinedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `groups/${groupId}/members/${uid}`);
  }
}

export async function leaveGroupMember(groupId: string, uid: string): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  try {
    await deleteDoc(doc(db, 'groups', groupId, 'members', uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `groups/${groupId}/members/${uid}`);
  }
}

// ---- Notifications ----
export function subscribeNotifications(
  uid: string,
  onNotifs: (items: NotificationDoc[]) => void,
): () => void {
  if (!isFirebaseConfigured || !db) {
    onNotifs([]);
    return () => {};
  }
  const q = query(collection(db, 'users', uid, 'notifications'), orderBy('createdAt', 'desc'), limit(30));
  return onSnapshot(
    q,
    (snap) => {
      onNotifs(
        snap.docs.map((d) => {
          const data = d.data() as NotificationDoc & { createdAt?: { toMillis?: () => number } };
          return {
            ...data,
            id: d.id,
            createdAtMs: data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now(),
          };
        }),
      );
    },
    (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/notifications`),
  );
}

export async function markNotificationRead(uid: string, notifId: string): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  try {
    await updateDoc(doc(db, 'users', uid, 'notifications', notifId), { read: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/notifications/${notifId}`);
  }
}

// ---- Spectating & Shared Realm (RTDB primary when URL configured + Firestore mirror) ----
export async function publishSpectateSnapshot(snapshot: SpectateSnapshot): Promise<void> {
  if (!isFirebaseConfigured) return;
  const sessionId = toSpectateSessionId(snapshot.ownerUid, snapshot.worldId);
  const safeOwnerName = (snapshot.ownerName || 'Ruler').trim().slice(0, 24) || 'Ruler';
  const scopedSnapshot: SpectateSnapshot = {
    ...snapshot,
    worldId: sessionId,
    ownerName: safeOwnerName,
  };
  if (isRtdbConfigured && rtdb) {
    try {
      await rtdbSet(rtdbRef(rtdb, `spectate/${sessionId}/meta`), {
        ownerUid: snapshot.ownerUid,
        permission: snapshot.permission,
      });
      await rtdbSet(rtdbRef(rtdb, `spectate/${sessionId}/snapshot`), scopedSnapshot);
    } catch {
      // fall through to Firestore mirror
    }
  }
  if (db) {
    try {
      await setDoc(doc(db, 'spectate_sessions', sessionId), {
        worldId: sessionId,
        ownerUid: snapshot.ownerUid,
        ownerName: safeOwnerName,
        permission: snapshot.permission,
        isSharedRealm: Boolean(snapshot.isSharedRealm),
        snapshot: scopedSnapshot,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // ignore throttled writes
    }
  }
}

export async function requestToWatchWorld(worldId: string, requesterUid: string, requesterName: string): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  const sessionId = sanitizeValidId(worldId, 'session');
  const safeRequesterName = (requesterName || 'Visitor').trim().slice(0, 24) || 'Visitor';
  if (isRtdbConfigured && rtdb) {
    try {
      await rtdbSet(rtdbRef(rtdb, `spectate/${sessionId}/requests/${requesterUid}`), {
        uid: requesterUid,
        name: safeRequesterName,
        requestedAt: Date.now(),
      });
    } catch {
      // fallback
    }
  }
  try {
    await setDoc(doc(db, 'spectate_sessions', sessionId, 'requests', requesterUid), {
      uid: requesterUid,
      name: safeRequesterName,
      status: 'pending',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `spectate_sessions/${sessionId}/requests/${requesterUid}`);
  }
}

export async function respondWatchRequest(worldId: string, requesterUid: string, allow: boolean): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  const sessionId = sanitizeValidId(worldId, 'session');
  if (isRtdbConfigured && rtdb) {
    try {
      if (allow) {
        await rtdbSet(rtdbRef(rtdb, `spectate/${sessionId}/allowedViewers/${requesterUid}`), true);
      } else {
        await rtdbRemove(rtdbRef(rtdb, `spectate/${sessionId}/allowedViewers/${requesterUid}`));
      }
      await rtdbRemove(rtdbRef(rtdb, `spectate/${sessionId}/requests/${requesterUid}`));
    } catch {
      // ignore
    }
  }
  try {
    if (allow) {
      await setDoc(doc(db, 'spectate_sessions', sessionId, 'viewers', requesterUid), {
        uid: requesterUid,
        allowed: true,
        updatedAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(doc(db, 'spectate_sessions', sessionId, 'viewers', requesterUid));
    }
    await deleteDoc(doc(db, 'spectate_sessions', sessionId, 'requests', requesterUid));
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `spectate_sessions/${sessionId}`);
  }
}

export function subscribeSpectateSession(
  worldId: string,
  onSnapshotData: (snap: SpectateSnapshot | null) => void,
): () => void {
  if (!isFirebaseConfigured) {
    onSnapshotData(null);
    return () => {};
  }
  const sessionId = sanitizeValidId(worldId, 'session');
  if (isRtdbConfigured && rtdb) {
    const r = rtdbRef(rtdb, `spectate/${sessionId}/snapshot`);
    return onValue(r, (s) => {
      onSnapshotData((s.val() as SpectateSnapshot | null) ?? null);
    });
  }
  if (db) {
    return onSnapshot(
      doc(db, 'spectate_sessions', sessionId),
      (s) => {
        if (!s.exists()) {
          onSnapshotData(null);
          return;
        }
        onSnapshotData((s.data() as { snapshot: SpectateSnapshot }).snapshot);
      },
      () => onSnapshotData(null),
    );
  }
  return () => {};
}

export async function listSharedRealms(): Promise<SpectateSnapshot[]> {
  if (!isFirebaseConfigured || !db) return [];
  try {
    const snap = await getDocs(
      query(collection(db, 'spectate_sessions'), where('isSharedRealm', '==', true), limit(20)),
    );
    return snap.docs.map((d) => (d.data() as { snapshot: SpectateSnapshot }).snapshot);
  } catch {
    return [];
  }
}

export async function syncSharedRealmActor(
  worldId: string,
  uid: string,
  actor: { uid: string; name: string; x: number; z: number; yaw: number; character: CharacterConfig },
): Promise<void> {
  if (!isFirebaseConfigured || !isRtdbConfigured || !rtdb) return;
  try {
    await rtdbSet(rtdbRef(rtdb, `shared_realms/${worldId}/actors/${uid}`), {
      ...actor,
      updatedAt: Date.now(),
    });
  } catch {
    // ignore
  }
}

export async function fetchSharedRealmActors(worldId: string): Promise<Array<{ uid: string; name: string; x: number; z: number; yaw: number; character: CharacterConfig }>> {
  if (!isFirebaseConfigured || !isRtdbConfigured || !rtdb) return [];
  try {
    const snap = await rtdbGet(rtdbRef(rtdb, `shared_realms/${worldId}/actors`));
    const val = snap.val() as Record<string, { uid: string; name: string; x: number; z: number; yaw: number; character: CharacterConfig; updatedAt?: number }> | null;
    if (!val) return [];
    const cutoff = Date.now() - 15_000;
    return Object.values(val).filter((a) => !a.updatedAt || a.updatedAt >= cutoff);
  } catch {
    return [];
  }
}
