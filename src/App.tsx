/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Crown,
  Globe,
  Hammer,
  HelpCircle,
  PackageCheck,
  Settings,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import { auth, db, handleFirestoreError, isFirebaseConfigured, OperationType } from './firebase';
import { EmberthroneGame, HudSnapshot } from './game/main';
import { BUILDINGS, syncCatalogIntoConfig } from './game/config';
import { applyAdminCatalogOverrides } from './game/kingdomCatalog';
import { ECLIPSE_EVENT_ID, getEventTimingState } from './game/eclipseConfig';
import {
  CharacterConfig,
  DEFAULT_CHARACTER,
  DEFAULT_WORLD_CONFIG,
  WORLD_SIZE_MAP,
  WorldCreatorConfig,
} from './game/platformConfig';
import { BattleTarget, GameState } from './game/rules';
import {
  buildWorldMetaFromState,
  createNewWorldSlot,
  exportWorldJsonString,
  getActiveCharacterId,
  getActiveWorldId,
  hasSavedGame,
  hydrateGameState,
  importWorldJsonString,
  listLocalWorldsMeta,
  loadEasyModeUi,
  loadLocalCharacters,
  loadWorldStateById,
  LocalWorldMeta,
  recoverWorldsFromIndexedDb,
  saveEasyModeUi,
  saveGameState,
  saveLocalCharacters,
  setActiveCharacterId,
  setActiveWorldId,
} from './game/save';
import {
  apiFetch,
  fetchBootstrap,
  ServerBootstrapData,
  ServerPlayerState,
} from './services/api';
import {
  AgeGroup,
  CloudWorldDoc,
  ensureCloudUserProfile,
  fetchSharedRealmActors,
  listCloudCharacters,
  listCloudWorldBackups,
  listCloudWorlds,
  markNotificationRead,
  NotificationDoc,
  PrivateAccountDoc,
  PublicProfile,
  publishSpectateSnapshot,
  respondWatchRequest,
  saveCloudCharacter,
  saveCloudWorld,
  saveCloudWorldBackup,
  SpectateSnapshot,
  subscribeNotifications,
  subscribeSpectateSession,
  syncSharedRealmActor,
  toSpectateSessionId,
  updateCloudProfile,
} from './services/cloudSync';
import { GameHub, HubSection } from './components/GameHub';
import { LoadingScreen } from './components/LoadingScreen';
import { AuthModal } from './components/AuthModal';
import { MyWorldsModal } from './components/MyWorldsModal';
import { WorldCreatorModal } from './components/WorldCreatorModal';
import { DownloadInstallModal } from './components/DownloadInstallModal';
import { VillageMiniMap } from './components/VillageMiniMap';
import { SaveConflictModal } from './components/SaveConflictModal';
import { RanksModal } from './components/RanksModal';
import { EventsModal } from './components/EventsModal';
import { StoreModal } from './components/StoreModal';
import { CharacterCreatorModal } from './components/CharacterCreatorModal';
import { CommunityModal } from './components/CommunityModal';
import { GroupsModal } from './components/GroupsModal';
import { SeasonPassModal } from './components/SeasonPassModal';
import { QuestsModal } from './components/QuestsModal';
import { CompanionsModal } from './components/CompanionsModal';
import { AchievementsModal } from './components/AchievementsModal';
import { PhotoModeOverlay } from './components/PhotoModeOverlay';
import { CreativeModal } from './components/CreativeModal';
import { CreativeToolbar } from './components/CreativeToolbar';
import { AdminModal } from './components/AdminModal';
import { EmoteAndMobileControls } from './components/EmoteAndMobileControls';
import { WatchAndVisitHud } from './components/WatchAndVisitHud';
import { NotificationsPopover } from './components/NotificationsPopover';
import { CloudSyncStatus, ResourceBar } from './components/ResourceBar';
import { BuildMenu } from './components/BuildMenu';
import { ArmyPanel } from './components/ArmyPanel';
import { BuildingInfoCard } from './components/BuildingInfoCard';
import { SettingsModal } from './components/SettingsModal';
import { WorldMapOverlay } from './components/WorldMapOverlay';
import { WarCouncilModal } from './components/WarCouncilModal';
import { BattleHud } from './components/BattleHud';
import { HeroHallModal } from './components/HeroHallModal';
import { BlacksmithModal } from './components/BlacksmithModal';
import { MarketModal } from './components/MarketModal';
import { VassalsModal } from './components/VassalsModal';
import { CodexModal } from './components/CodexModal';
import { IllustratedTutorial } from './components/IllustratedTutorial';
import { LegendContext, ScreenLegendModal } from './components/ScreenLegendModal';
import { PWAStatusBanners } from './components/PWAInstallBanner';
import { DesktopLauncher, getDesktopBridge } from './components/DesktopLauncher';
import { CastleBuilderModal } from './components/CastleBuilderModal';
import { CastleGalleryModal } from './components/CastleGalleryModal';
import { ResourceIcon } from './components/Icons';

type HubOverlayKind =
  | HubSection
  | 'world_creator'
  | 'castle_gallery'
  | 'auth'
  | 'notifications'
  | null;

interface FriendDoc {
  friendUid: string;
  friendName: string;
}

interface FriendRequestDoc {
  id: string;
  fromUid: string;
  toUid: string;
  fromName: string;
  status: string;
}

interface WatchRequestItem {
  uid: string;
  name: string;
}

function mapBattleTargetToRankKind(
  target: BattleTarget,
): 'ironhold' | 'sunreach' | 'lair' | 'raid_defense' | 'vassal_defense' {
  if (target === 'ironhold') return 'ironhold';
  if (target === 'sunreach') return 'sunreach';
  if (target === 'defend_ironhold' || target === 'defend_sunreach') return 'vassal_defense';
  return 'lair';
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<EmberthroneGame | null>(null);
  const lastCloudSyncMsRef = useRef(0);
  const pendingSignupMetaRef = useRef<{ ageGroup: AgeGroup; username: string }>({
    ageGroup: '18_plus',
    username: '',
  });

  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [activePanel, setActivePanel] = useState<'none' | 'build' | 'army'>('none');
  const [activeModal, setActiveModal] = useState<'hero_hall' | 'blacksmith' | 'market' | 'vassals' | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [easyModeUi, setEasyModeUi] = useState<boolean>(() => loadEasyModeUi());
  const [legendContext, setLegendContext] = useState<LegendContext | null>(null);
  const [desktopLauncherDismissed, setDesktopLauncherDismissed] = useState<boolean>(() => !getDesktopBridge());

  // Hub & Platform State
  const [hubOverlay, setHubOverlay] = useState<HubOverlayKind>(null);
  const [worlds, setWorlds] = useState<LocalWorldMeta[]>(() => listLocalWorldsMeta());
  const [activeWorldId, setActiveWorldIdState] = useState<string>(() => getActiveWorldId());
  const [lastSavedAt, setLastSavedAt] = useState<number>(() => Date.now());
  const [savedFlash, setSavedFlash] = useState(false);

  const [characters, setCharacters] = useState<CharacterConfig[]>(() => loadLocalCharacters());
  const [activeCharacterId, setActiveCharacterIdState] = useState<string>(() => getActiveCharacterId());

  const [fbUser, setFbUser] = useState<FirebaseUser | null>(null);
  const [publicProfile, setPublicProfile] = useState<PublicProfile | null>(null);
  const [privateAccount, setPrivateAccount] = useState<PrivateAccountDoc | null>(null);
  const [serverPlayer, setServerPlayer] = useState<ServerPlayerState | null>(null);
  const [bootstrap, setBootstrap] = useState<ServerBootstrapData | null>(null);

  const [friends, setFriends] = useState<FriendDoc[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<FriendRequestDoc[]>([]);
  const [blockedUids, setBlockedUids] = useState<string[]>([]);
  const [notifications, setNotifications] = useState<NotificationDoc[]>([]);
  const [watchRequests, setWatchRequests] = useState<WatchRequestItem[]>([]);
  const [notifyEventIds, setNotifyEventIds] = useState<string[]>([]);

  const [conflictPair, setConflictPair] = useState<{
    localMeta: LocalWorldMeta;
    cloudDoc: CloudWorldDoc;
  } | null>(null);
  const [guestMigrationPrompt, setGuestMigrationPrompt] = useState(false);
  const [guestBannerDismissed, setGuestBannerDismissed] = useState(false);
  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [authInitialTab, setAuthInitialTab] = useState<'signin' | 'signup' | 'forgot'>('signin');
  const [cloudSyncStatus, setCloudSyncStatus] = useState<CloudSyncStatus>('saved_local');
  const pendingCloudSyncRef = useRef(false);
  const lastCloudBackupMsRef = useRef(0);
  const [welcomeBackCard, setWelcomeBackCard] = useState<{
    username: string;
    worldId: string;
    worldName: string;
    empireLevel: number;
    thumbnail?: string;
  } | null>(null);

  // Spectating state
  const [spectatingWorldId, setSpectatingWorldId] = useState<string | null>(null);
  const [spectatingTarget, setSpectatingTarget] = useState<SpectateSnapshot | null>(null);
  const spectateEnteredRef = useRef(false);

  const activeCharacter =
    characters.find((c) => c.id === activeCharacterId) ?? characters[0] ?? DEFAULT_CHARACTER;

  const refreshWorlds = useCallback(() => {
    setWorlds(listLocalWorldsMeta());
    setActiveWorldIdState(getActiveWorldId());
  }, []);

  const [galleryDraftDesign, setGalleryDraftDesign] = useState<GameState['castleDesign'] | undefined>(undefined);

  const refreshBootstrap = useCallback(async () => {
    const data = await fetchBootstrap();
    if (data) {
      setBootstrap(data);
      if (data.catalogOverrides) {
        applyAdminCatalogOverrides(data.catalogOverrides);
        syncCatalogIntoConfig();
      }
      gameRef.current?.setBalanceOverrides(data.balanceOverrides);
      const eclipseEv = data.events?.find((e) => e.id === ECLIPSE_EVENT_ID);
      if (eclipseEv) {
        const timing = getEventTimingState(eclipseEv, data.serverNowMs);
        gameRef.current?.setEclipseAtmosphere(timing.phase === 'live' ? 1 : 0);
      }
    }
  }, []);

  const refreshMe = useCallback(async () => {
    if (!auth?.currentUser) return;
    const res = await apiFetch<{
      ok: boolean;
      player?: ServerPlayerState;
      systemFlags?: ServerBootstrapData['systemFlags'];
      balanceOverrides?: ServerBootstrapData['balanceOverrides'];
    }>('/api/me');
    if (res.ok && res.player) {
      setServerPlayer(res.player);
      gameRef.current?.applyExtraBuilderBoost(res.player.activeBoosts.extraBuilderUntil);
      gameRef.current?.setEquippedCosmetics(res.player.equipped);
      if (res.balanceOverrides) {
        gameRef.current?.setBalanceOverrides(res.balanceOverrides);
      }
    }
  }, []);

  const syncWorldToCloudAndSpectate = useCallback(
    async (state: GameState, thumbnail: string, immediate: boolean) => {
      const user = auth?.currentUser;
      if (!user) {
        setCloudSyncStatus('saved_local');
        return;
      }
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        pendingCloudSyncRef.current = true;
        setCloudSyncStatus('offline_pending');
        return;
      }
      const now = Date.now();
      if (!immediate && now - lastCloudSyncMsRef.current < 28_000) return;
      lastCloudSyncMsRef.current = now;
      pendingCloudSyncRef.current = false;
      setCloudSyncStatus('saving');

      const meta = buildWorldMetaFromState(state, thumbnail);
      const worldDoc: CloudWorldDoc = {
        worldId: meta.worldId,
        ownerUid: user.uid,
        name: meta.name,
        description: state.worldConfig?.description || '',
        seed: meta.seed,
        empireLevel: meta.empireLevel,
        playTimeSeconds: meta.playTimeSeconds,
        isCreative: meta.isCreative,
        permission: meta.permission,
        gameMode: meta.gameMode,
        terrainStyle: meta.terrainStyle,
        thumbnail,
        stateData: state as unknown as Record<string, unknown>,
      };
      try {
        await saveCloudWorld(user.uid, worldDoc);
        if (immediate || now - lastCloudBackupMsRef.current >= 120_000) {
          lastCloudBackupMsRef.current = now;
          void saveCloudWorldBackup(user.uid, worldDoc);
          void apiFetch('/api/account/sync-snapshot', {
            method: 'POST',
            body: JSON.stringify({ worldJson: exportWorldJsonString(meta.worldId) }),
          });
        }
        setCloudSyncStatus('saved_cloud');
      } catch {
        pendingCloudSyncRef.current = true;
        setCloudSyncStatus('offline_pending');
      }

      if (meta.permission !== 'private' || meta.gameMode === 'shared_realm') {
        const thLevel = state.buildings.find((b) => b.type === 'town_hall')?.level ?? 1;
        const baseGrid = WORLD_SIZE_MAP[state.worldConfig?.mapSize ?? 'medium'].grid;
        await publishSpectateSnapshot({
          worldId: meta.worldId,
          ownerUid: user.uid,
          ownerName: publicProfile?.username || serverPlayer?.username || user.displayName || 'Ruler',
          empireLevel: thLevel,
          terrainStyle: meta.terrainStyle,
          season: state.season,
          timeOfDay: state.timeOfDay,
          gridSize: state.castleExpanded ? Math.max(40, baseGrid) : baseGrid,
          permission: meta.permission,
          isSharedRealm: meta.gameMode === 'shared_realm',
          buildings: state.buildings.map((b) => ({
            id: b.id,
            type: b.type,
            gx: b.gx,
            gz: b.gz,
            level: b.level,
            status: b.status,
          })),
          ruler: activeCharacter,
          updatedAtMs: now,
        });
      }
    },
    [activeCharacter, publicProfile?.username, serverPlayer?.username],
  );

  // Initialize Three.js game engine once
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';

    const game = new EmberthroneGame(
      el,
      (snapshot) => {
        setHud(snapshot);
      },
      autostart,
    );
    gameRef.current = game;
    refreshBootstrap();
    void recoverWorldsFromIndexedDb().then((recovered) => {
      if (recovered > 0) refreshWorlds();
    });

    const handleOnline = () => {
      if (pendingCloudSyncRef.current && auth?.currentUser && gameRef.current) {
        const st = gameRef.current.getRawState();
        const thumb = gameRef.current.captureThumbnail() || '';
        void syncWorldToCloudAndSpectate(st, thumb, true);
      }
    };
    const handleOffline = () => {
      if (auth?.currentUser) setCloudSyncStatus('offline_pending');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      game.dispose();
      gameRef.current = null;
    };
  }, [refreshBootstrap, refreshWorlds, syncWorldToCloudAndSpectate]);

  // Keep game engine callbacks bound to latest auth/profile closures
  useEffect(() => {
    const game = gameRef.current;
    if (!game) return;

    game.onAutoSave = (state, thumbnail, immediate) => {
      const now = Date.now();
      setLastSavedAt(now);
      setSavedFlash(true);
      window.setTimeout(() => setSavedFlash(false), 1800);
      refreshWorlds();
      const desktop = getDesktopBridge();
      if (desktop && state.worldId) {
        void desktop.saveWorldBackup(state.worldId, exportWorldJsonString(state.worldId));
      }
      void syncWorldToCloudAndSpectate(state, thumbnail, immediate);
    };

    game.onBattleFinished = async ({ target, victory, durationSec, isCreative }) => {
      if (!auth?.currentUser || isCreative) return;
      const thLevel = game.getRawState().buildings.find((b) => b.type === 'town_hall')?.level ?? 1;
      if (target === 'eclipse_raid') {
        if (victory) {
          const res = await apiFetch<{ ok: boolean; player?: ServerPlayerState }>(
            '/api/events/eclipse/contribute',
            {
              method: 'POST',
              body: JSON.stringify({
                kind: 'skirmish',
                damage: Math.max(120, Math.round(320 - durationSec * 2)),
              }),
            },
          );
          if (res.ok && res.player) {
            setServerPlayer(res.player);
            await refreshBootstrap();
          }
        }
        return;
      }
      const res = await apiFetch<{ ok: boolean; player?: ServerPlayerState }>('/api/ranks/record-result', {
        method: 'POST',
        body: JSON.stringify({
          outcome: victory ? 'victory' : 'defeat',
          kind: mapBattleTargetToRankKind(target),
          durationSec,
          empireLevel: thLevel,
          isCreative,
        }),
      });
      if (res.ok && res.player) {
        setServerPlayer(res.player);
        await refreshBootstrap();
      }
    };

    game.onGameplayActivity = async (statEvent) => {
      if (!auth?.currentUser) return;
      const res = await apiFetch<{ ok: boolean; player?: ServerPlayerState }>('/api/quests/progress', {
        method: 'POST',
        body: JSON.stringify({ statEvent, amount: 1 }),
      });
      if (res.ok && res.player) {
        setServerPlayer(res.player);
      }
    };
  }, [refreshBootstrap, refreshWorlds, syncWorldToCloudAndSpectate]);

  // Firebase Auth Session Lifecycle
  const hydrateSignedInUser = useCallback(
    async (user: FirebaseUser, ageHint?: AgeGroup, usernameHint?: string) => {
      const displayFallback =
        usernameHint ||
        pendingSignupMetaRef.current.username ||
        user.displayName ||
        user.email?.split('@')[0] ||
        `Ruler_${user.uid.slice(0, 5)}`;
      const chosenAge = ageHint || pendingSignupMetaRef.current.ageGroup || '18_plus';

      const [cloudProf, cloudChars, cloudWorlds] = await Promise.all([
        ensureCloudUserProfile({
          uid: user.uid,
          username: displayFallback,
          ageGroup: chosenAge,
          favoriteCharacterName: activeCharacter.name,
        }),
        listCloudCharacters(user.uid),
        listCloudWorlds(user.uid),
      ]);

      if (cloudProf) {
        setPublicProfile(cloudProf.publicProfile);
        setPrivateAccount(cloudProf.privateAccount);
        setNotifyEventIds(cloudProf.privateAccount.notifyEventIds ?? []);
      }

      if (cloudChars.length > 0) {
        const merged = [...characters];
        for (const cc of cloudChars) {
          if (!merged.some((l) => l.id === cc.id)) merged.push(cc);
        }
        saveLocalCharacters(merged);
        setCharacters(merged);
      }

      await refreshMe();
      await refreshBootstrap();

      // Check Guest migration or Cloud vs Local save conflict
      const localList = listLocalWorldsMeta();
      const curWorldId = getActiveWorldId();
      const localMatch = localList.find((w) => w.worldId === curWorldId);
      const cloudMatch = cloudWorlds.find((w) => w.worldId === curWorldId);

      if (cloudWorlds.length > 0 && cloudProf) {
        const sorted = [...cloudWorlds].sort((a, b) => (b.updatedAtMs ?? 0) - (a.updatedAtMs ?? 0));
        const newest = sorted[0];
        if (newest) {
          setWelcomeBackCard({
            username: cloudProf.publicProfile.username,
            worldId: newest.worldId,
            worldName: newest.name,
            empireLevel: newest.empireLevel,
            thumbnail: newest.thumbnail,
          });
        }
        setCloudSyncStatus('saved_cloud');
      }

      if (cloudWorlds.length === 0 && hasSavedGame() && localMatch && localMatch.playTimeSeconds >= 10) {
        setGuestMigrationPrompt(true);
      } else if (cloudMatch && localMatch) {
        const delta = Math.abs((cloudMatch.updatedAtMs ?? 0) - localMatch.lastPlayedAt);
        if (delta > 60_000) {
          setConflictPair({ localMeta: localMatch, cloudDoc: cloudMatch });
        }
      } else if (cloudWorlds.length > 0) {
        for (const cw of cloudWorlds) {
          if (!localList.some((lw) => lw.worldId === cw.worldId) && cw.stateData) {
            const hydrated = hydrateGameState(cw.stateData as Partial<GameState>);
            saveGameState(hydrated);
          }
        }
        refreshWorlds();
      }
    },
    [activeCharacter.name, characters, refreshBootstrap, refreshMe, refreshWorlds],
  );

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) return;
    const unsub = onAuthStateChanged(auth, (user) => {
      setFbUser(user);
      if (user) {
        void hydrateSignedInUser(user);
      } else {
        setPublicProfile(null);
        setPrivateAccount(null);
        setServerPlayer(null);
        setCloudSyncStatus('saved_local');
        setWelcomeBackCard(null);
        setFriends([]);
        setIncomingRequests([]);
        setBlockedUids([]);
        setNotifications([]);
        setWatchRequests([]);
      }
    });
    return () => unsub();
  }, [hydrateSignedInUser]);

  // Firestore Real-Time Social & Notification Listeners
  useEffect(() => {
    if (!isFirebaseConfigured || !db || !fbUser) return;
    const uid = fbUser.uid;
    const unsubNotifs = subscribeNotifications(uid, setNotifications);
    const unsubFriends = onSnapshot(
      query(collection(db, 'users', uid, 'friends'), limit(100)),
      (snap) => {
        setFriends(snap.docs.map((d) => d.data() as FriendDoc));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/friends`),
    );
    const unsubReqs = onSnapshot(
      query(
        collection(db, 'friend_requests'),
        where('toUid', '==', uid),
        where('status', '==', 'pending'),
        limit(50),
      ),
      (snap) => {
        setIncomingRequests(
          snap.docs.map((d) => ({ ...(d.data() as Omit<FriendRequestDoc, 'id'>), id: d.id })),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'friend_requests'),
    );
    const unsubBlocked = onSnapshot(
      query(collection(db, 'users', uid, 'blocked'), limit(100)),
      (snap) => {
        setBlockedUids(snap.docs.map((d) => d.id));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/blocked`),
    );

    return () => {
      unsubNotifs();
      unsubFriends();
      unsubReqs();
      unsubBlocked();
    };
  }, [fbUser]);

  // Watch requests listener on active world (only when spectating/shared realm is enabled)
  const activeWorldSummary = worlds.find((w) => w.worldId === activeWorldId) ?? worlds[0] ?? null;
  const activeWorldShareable = Boolean(
    activeWorldSummary &&
      (activeWorldSummary.permission !== 'private' || activeWorldSummary.gameMode === 'shared_realm'),
  );
  useEffect(() => {
    if (!isFirebaseConfigured || !db || !fbUser || !activeWorldId || !activeWorldShareable) {
      setWatchRequests([]);
      return;
    }
    const spectateId = toSpectateSessionId(fbUser.uid, activeWorldId);
    const unsub = onSnapshot(
      query(collection(db, 'spectate_sessions', spectateId, 'requests'), limit(25)),
      (snap) => {
        setWatchRequests(
          snap.docs.map((d) => {
            const data = d.data() as { uid?: string; name?: string };
            return { uid: data.uid || d.id, name: data.name || 'Visitor' };
          }),
        );
      },
      () => setWatchRequests([]),
    );
    return () => unsub();
  }, [activeWorldId, activeWorldShareable, fbUser]);

  // Shared Realm live visitors polling when playing in Shared Realm mode
  useEffect(() => {
    if (
      !fbUser ||
      !hud ||
      hud.screen !== 'playing' ||
      hud.worldConfig.gameMode !== 'shared_realm' ||
      spectatingWorldId
    ) {
      return;
    }
    const g = gameRef.current;
    if (!g) return;
    const timer = window.setInterval(async () => {
      const pos = g.getRulerPosition();
      await syncSharedRealmActor(activeWorldId, fbUser.uid, {
        uid: fbUser.uid,
        name: publicProfile?.username || serverPlayer?.username || 'Ruler',
        x: pos.x,
        z: pos.z,
        yaw: pos.yaw,
        character: activeCharacter,
      });
      const actors = await fetchSharedRealmActors(activeWorldId);
      g.setSharedRealmVisitors(actors, fbUser.uid);
    }, 2500);
    return () => window.clearInterval(timer);
  }, [activeCharacter, activeWorldId, fbUser, hud, publicProfile?.username, serverPlayer?.username, spectatingWorldId]);

  // Live Spectate Session Subscription
  useEffect(() => {
    if (!spectatingWorldId) {
      spectateEnteredRef.current = false;
      setSpectatingTarget(null);
      return;
    }
    const unsub = subscribeSpectateSession(spectatingWorldId, (snap) => {
      if (!snap) return;
      setSpectatingTarget(snap);
      const g = gameRef.current;
      if (!g) return;
      if (!spectateEnteredRef.current) {
        spectateEnteredRef.current = true;
        g.enterSpectatorMode(snap);
      } else {
        g.updateSpectatorSnapshot(snap);
      }
    });
    return () => unsub();
  }, [spectatingWorldId]);

  const handleLeaveSpectate = () => {
    setSpectatingWorldId(null);
    setSpectatingTarget(null);
    spectateEnteredRef.current = false;
    gameRef.current?.exitSpectatorMode();
  };

  const handleMigrateGuestProgress = async () => {
    if (!fbUser || !gameRef.current) return;
    const allLocal = listLocalWorldsMeta();
    for (const meta of allLocal) {
      const st = loadWorldStateById(meta.worldId);
      await saveCloudWorld(fbUser.uid, {
        worldId: meta.worldId,
        ownerUid: fbUser.uid,
        name: meta.name,
        description: st.worldConfig?.description || '',
        seed: meta.seed,
        empireLevel: meta.empireLevel,
        playTimeSeconds: meta.playTimeSeconds,
        isCreative: meta.isCreative,
        permission: meta.permission,
        gameMode: meta.gameMode,
        terrainStyle: meta.terrainStyle,
        thumbnail: meta.thumbnail,
        stateData: st as unknown as Record<string, unknown>,
      });
    }
    for (const ch of characters) {
      await saveCloudCharacter(fbUser.uid, ch);
    }
    setGuestMigrationPrompt(false);
    await refreshMe();
  };

  const handleCreateNewWorld = (cfg: WorldCreatorConfig) => {
    const { state: newState } = createNewWorldSlot(cfg);
    gameRef.current?.loadExternalState(newState, true);
    refreshWorlds();
    setHubOverlay(null);
    const thumb = gameRef.current?.captureThumbnail() || '';
    void syncWorldToCloudAndSpectate(newState, thumb, true);
  };

  const handlePlayWorld = (worldId: string) => {
    gameRef.current?.switchWorld(worldId);
    refreshWorlds();
    setHubOverlay(null);
    gameRef.current?.startGame();
  };

  const handleSaveCharacters = async (chars: CharacterConfig[], nextActiveId: string) => {
    saveLocalCharacters(chars);
    setActiveCharacterId(nextActiveId);
    setCharacters(chars);
    setActiveCharacterIdState(nextActiveId);
    const chosen = chars.find((c) => c.id === nextActiveId) ?? chars[0];
    if (chosen) {
      gameRef.current?.setRulerCharacter(chosen);
      if (fbUser) {
        await saveCloudCharacter(fbUser.uid, chosen);
        await updateCloudProfile(fbUser.uid, { favoriteCharacterName: chosen.name });
      }
    }
  };

  const g = gameRef.current;
  const activeWorldMeta = worlds.find((w) => w.worldId === activeWorldId) ?? worlds[0] ?? null;
  const isSignedIn = Boolean(fbUser);
  const myUid = fbUser?.uid || '';
  const myName = publicProfile?.username || serverPlayer?.username || 'Ruler';

  const vassalAlert = Boolean(
    hud &&
      (hud.world.vassals.ironhold.monsterThreat.active ||
        hud.world.vassals.sunreach.monsterThreat.active ||
        (hud.tributeChestOverlay && hud.tributeChestOverlay.total > 0)),
  );

  const unreadNotifs = notifications.filter((n) => !n.read).length;

  const resolveActiveLegendContext = (): LegendContext => {
    if (hubOverlay === 'codex') return 'codex';
    if (hubOverlay === 'store') return 'store';
    if (!hud || hud.screen === 'title') return 'hub';
    if (hud.showWarCouncil) return 'war_council';
    if (hud.viewMode === 'battle') return 'battle';
    if (hud.viewMode === 'world') return 'world';
    return 'base';
  };

  return (
    <div className={`relative w-full h-full overflow-hidden bg-[#1b1410] ${easyModeUi ? 'easy-mode-ui' : ''}`}>
      {/* Isolated WebGL Viewport Container */}
      <div
        ref={mountRef}
        data-testid="game-canvas-mount"
        className="fixed inset-0 w-full h-full"
      />

      <PWAStatusBanners />

      {!desktopLauncherDismissed && (
        <DesktopLauncher
          patchNotes={(bootstrap?.announcements ?? []).filter((a) => a.active).map((a) => ({ title: a.title, body: a.body }))}
          onPlay={() => setDesktopLauncherDismissed(true)}
          onOpenSettings={() => {
            setDesktopLauncherDismissed(true);
            setShowSettings(true);
          }}
        />
      )}

      {!hud && <LoadingScreen />}

      {/* HOME HUB (replaces Title Screen) */}
      {hud && hud.screen === 'title' && !spectatingTarget && (
        <GameHub
          activeWorldMeta={activeWorldMeta}
          activeCharacter={activeCharacter}
          lastSavedAt={lastSavedAt}
          isSignedIn={isSignedIn}
          firebaseAvailable={isFirebaseConfigured}
          publicProfile={publicProfile}
          serverPlayer={serverPlayer}
          bootstrap={bootstrap}
          friends={friends}
          unreadNotifications={unreadNotifs}
          onContinue={() => g?.startGame()}
          onOpenSection={(section) => {
            if (section === 'settings') {
              setShowSettings(true);
            } else {
              setHubOverlay(section);
            }
          }}
          onOpenAuth={() => {
            setAuthInitialTab('signin');
            setHubOverlay('auth');
          }}
          onOpenDownload={() => setShowDownloadModal(true)}
          onOpenNotifications={() => setHubOverlay('notifications')}
          onOpenLegend={() => setLegendContext('hub')}
        />
      )}

      {/* Multi-device Welcome Back Card */}
      {welcomeBackCard && isSignedIn && hud?.screen === 'title' && !hubOverlay && (
        <div className="fixed bottom-20 right-4 z-40 w-[min(92vw,340px)] rounded-2xl border border-[#61b346]/60 bg-[#1a2417] p-3.5 shadow-2xl pointer-events-auto flex items-center gap-3">
          {welcomeBackCard.thumbnail && (
            <img
              src={welcomeBackCard.thumbnail}
              alt={welcomeBackCard.worldName}
              className="w-14 h-14 rounded-xl object-cover border border-[#d4a145]/40 shrink-0"
            />
          )}
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-bold text-[#9cf29b]">Welcome back, {welcomeBackCard.username}</div>
            <div className="font-display text-sm font-bold text-[#f7ebd4] truncate">{welcomeBackCard.worldName}</div>
            <div className="text-[11px] text-[#cbb99b]">Empire Lv {welcomeBackCard.empireLevel} · Cloud Ready</div>
          </div>
          <div className="flex flex-col gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                const wid = welcomeBackCard.worldId;
                setWelcomeBackCard(null);
                handlePlayWorld(wid);
              }}
              className="px-3 py-1.5 rounded-lg bg-[#e2a944] hover:bg-[#f0be5e] text-xs font-bold text-[#1c130d] cursor-pointer"
            >
              Continue
            </button>
            <button
              type="button"
              onClick={() => setWelcomeBackCard(null)}
              className="text-[10px] text-[#cbb99b] hover:text-white cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Guest Reminder Banner (Play Casually -> Sign Up to save across devices) */}
      {!isSignedIn &&
        isFirebaseConfigured &&
        !guestBannerDismissed &&
        !hubOverlay &&
        hud &&
        hud.viewMode !== 'battle' &&
        !hud.photoModeActive && (
          <div
            className={`fixed left-1/2 -translate-x-1/2 z-35 pointer-events-auto flex items-center gap-2.5 px-3.5 py-1.5 rounded-xl border border-[#e2a944]/45 bg-[#231811]/95 shadow-lg ${
              hud.screen === 'title' ? 'bottom-14 sm:bottom-14' : 'top-16 sm:top-16'
            }`}
          >
            <span className="text-[11px] sm:text-xs text-[#f4ebd9]">
              Create a Name and Password to keep your world safe and play on other devices.
            </span>
            <button
              type="button"
              onClick={() => {
                setAuthInitialTab('signup');
                setHubOverlay('auth');
              }}
              className="px-2.5 py-1 rounded-lg bg-[#e2a944] hover:bg-[#f0be5e] text-[11px] font-bold text-[#1c130d] cursor-pointer whitespace-nowrap shrink-0"
            >
              Save Account
            </button>
            <button
              type="button"
              aria-label="Dismiss reminder"
              onClick={() => setGuestBannerDismissed(true)}
              className="text-[11px] text-[#cbb99b] hover:text-white px-1 cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

      {/* Guest Progress Migration Banner */}
      {guestMigrationPrompt && isSignedIn && (
        <div className="fixed bottom-16 left-1/2 -translate-x-1/2 z-50 w-[min(92vw,460px)] rounded-2xl border border-[#f0c265] bg-[#211711] p-4 shadow-2xl pointer-events-auto">
          <div className="text-sm font-display font-bold text-[#f7ebd4] mb-1">
            Move Guest Progress to Your Account?
          </div>
          <p className="text-xs text-[#cbb99b] mb-3">
            You have an existing local empire on this device. Upload it to Cloud Save now without losing anything.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setGuestMigrationPrompt(false)}
              className="px-3 py-1.5 rounded-lg bg-[#33241b] text-xs text-[#e6d5b8] cursor-pointer"
            >
              Keep Local Only
            </button>
            <button
              type="button"
              onClick={handleMigrateGuestProgress}
              className="px-4 py-1.5 rounded-lg bg-[#e2a944] text-[#1c130d] text-xs font-bold cursor-pointer"
            >
              Move to Cloud Account
            </button>
          </div>
        </div>
      )}

      {/* Spectator / Watch Requests HUD */}
      {(spectatingTarget || watchRequests.length > 0) && (
        <WatchAndVisitHud
          spectatingTarget={spectatingTarget}
          watchRequests={watchRequests}
          onLeaveSpectate={handleLeaveSpectate}
          onRespondWatchRequest={(uid, allow) => {
            if (!fbUser) return;
            void respondWatchRequest(toSpectateSessionId(fbUser.uid, activeWorldId), uid, allow);
          }}
        />
      )}

      {/* Active Gameplay HUD (hidden while spectating another player) */}
      {hud && hud.screen !== 'title' && !spectatingTarget && (
        <>
          {!hud.photoModeActive && (
            <ResourceBar
              hud={hud}
              savedFlash={savedFlash}
              lastSavedAt={lastSavedAt}
              cloudSyncStatus={cloudSyncStatus}
              onReturnToHub={() => {
                setActivePanel('none');
                setActiveModal(null);
                g?.returnToHub();
              }}
              onRetreatBattle={() => g?.retreatBattle()}
            />
          )}

          {/* Creative Sandbox Toolbar */}
          {hud.creativeEnabled && hud.viewMode === 'base' && !hud.photoModeActive && (
            <CreativeToolbar
              hud={hud}
              onRefillResources={() => g?.creativeGrantResources()}
              onInstantFinish={() => g?.creativeInstantFinishAll()}
              onSpawnUnit={(u) => g?.creativeSpawnUnit(u)}
              onSpawnRaid={() => g?.creativeSpawnMonsterRaid()}
              onSetSpeed={(s) => g?.creativeSetSpeed(s)}
              onTogglePause={() => g?.creativeTogglePause()}
              onSetTimeMode={(m) => g?.creativeSetTimeMode(m)}
              onSetWeather={(w) => g?.creativeSetWeather(w)}
              onSetBrush={(b) => g?.creativeSetBrush(b)}
              onTakeSnapshot={() => g?.creativeTakeSnapshot()}
              onRestoreSnapshot={() => g?.creativeRestoreSnapshot()}
            />
          )}

          {/* Screen-projected floating producer Collect badges, Tribute Chest & floating text */}
          <div className="fixed inset-0 z-10 pointer-events-none overflow-hidden">
            {hud.viewMode === 'base' &&
              hud.producerOverlays.map((ov) => (
                <button
                  key={ov.id}
                  type="button"
                  onClick={() => g?.collectBuilding(ov.id)}
                  aria-label={`Collect ${ov.amount} ${ov.resource}`}
                  className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 px-2 py-1 rounded-lg border border-[#f0c265]/80 bg-[#231812]/92 hover:bg-[#38271c] shadow-lg flex items-center gap-1 animate-float-slow cursor-pointer"
                  style={{ left: `${ov.screenX}px`, top: `${ov.screenY}px` }}
                >
                  <ResourceIcon type={ov.resource} className="w-3.5 h-3.5" />
                  <span className="text-[11px] font-bold text-[#f4ebd9] tabular-nums">
                    +{ov.amount}
                  </span>
                  {(ov.isStorageFull || ov.isBufferFull) && (
                    <span className="text-[10px] font-bold text-[#ff9f5a] ml-0.5">Full!</span>
                  )}
                </button>
              ))}

            {hud.viewMode === 'base' && hud.tributeChestOverlay && (
              <button
                type="button"
                onClick={() => g?.collectTributeChest()}
                aria-label="Collect Vassal Tribute Chest"
                className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-1.5 rounded-xl border border-[#ffe073] bg-[#362311]/95 hover:bg-[#4d3319] shadow-[0_6px_18px_rgba(240,194,101,0.4)] flex items-center gap-1.5 animate-float-slow cursor-pointer"
                style={{
                  left: `${hud.tributeChestOverlay.screenX}px`,
                  top: `${hud.tributeChestOverlay.screenY}px`,
                }}
              >
                <PackageCheck className="w-4 h-4 text-[#ffe278]" />
                <span className="text-xs font-bold text-[#ffe899] tabular-nums">
                  Chest +{hud.tributeChestOverlay.gold}G
                </span>
              </button>
            )}

            {hud.viewMode === 'base' &&
              !hud.photoModeActive &&
              hud.clarityMode &&
              hud.buildingLabels.map((lbl) => (
                <div
                  key={`lbl_${lbl.id}`}
                  className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none px-1.5 py-0.5 rounded bg-[#1a120d]/82 border border-[#d4a145]/40 text-[10px] font-semibold text-[#f7ebd4] shadow whitespace-nowrap"
                  style={{ left: `${lbl.screenX}px`, top: `${lbl.screenY}px` }}
                >
                  <span>{lbl.name}</span>
                  <span className="text-[#f0c265] ml-1">Lv{lbl.level}</span>
                  {lbl.isUnderConstruction && (
                    <span className="text-[#9be09c] ml-1">{lbl.progressPct}%</span>
                  )}
                </div>
              ))}

            {hud.floatingTexts.map((ft) => (
              <div
                key={ft.id}
                className="absolute -translate-x-1/2 -translate-y-1/2 text-xs sm:text-sm font-bold whitespace-nowrap pointer-events-none"
                style={{
                  left: `${ft.screenX}px`,
                  top: `${ft.screenY}px`,
                  color: ft.color,
                  opacity: ft.opacity,
                  textShadow: '0 2px 4px rgba(0,0,0,0.9)',
                }}
              >
                {ft.text}
              </div>
            ))}
          </div>

          {hud.viewMode === 'base' && !hud.photoModeActive && (
            <VillageMiniMap hud={hud} onPanTo={(wx, wz) => g?.panCameraTo(wx, wz)} />
          )}

          {/* Base Mode: 5-Step Illustrated Tutorial */}
          {hud.viewMode === 'base' &&
            !hud.photoModeActive &&
            !hud.tutorialDismissed &&
            !hud.creativeEnabled &&
            activePanel === 'none' &&
            !hud.selectedBuilding &&
            !activeModal && (
              <IllustratedTutorial onDismiss={() => g?.dismissTutorial()} />
            )}

          {/* Base Mode: Placement / Move Banner */}
          {hud.viewMode === 'base' && (hud.placementMode || hud.movingBuildingId) && (
            <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-25 pointer-events-auto flex items-center gap-3 px-4 py-2 rounded-xl border border-[#f0c265]/60 bg-[#231812]/95 shadow-xl">
              <span className="text-xs sm:text-sm font-semibold text-[#f4ebd9] whitespace-nowrap">
                {hud.movingBuildingId
                  ? 'Tap a green tile to relocate building'
                  : `Click or tap a green tile to place ${BUILDINGS[hud.placementMode!].name}`}
              </span>
              <button
                type="button"
                onClick={() => g?.cancelPlacementOrMove()}
                className="px-3 py-1 rounded-lg bg-[#4d1e18] hover:bg-[#692921] text-xs font-semibold text-[#ffd8d1] cursor-pointer whitespace-nowrap"
              >
                Cancel
              </button>
            </div>
          )}

          {/* Base Mode Context Panels */}
          {hud.viewMode === 'base' && activePanel === 'build' && (
            <BuildMenu
              hud={hud}
              onSelectBuildingType={(type) => {
                g?.enterPlacementMode(type);
                setActivePanel('none');
              }}
              onCancelQueuedBuild={(qid) => g?.cancelQueuedBuild(qid)}
              onClose={() => setActivePanel('none')}
            />
          )}

          {hud.viewMode === 'base' && activePanel === 'army' && (
            <ArmyPanel
              hud={hud}
              onTrainUnit={(unitType) => g?.trainUnit(unitType)}
              onSetFormation={(f) => g?.setFormation(f)}
              onSavePreset={(name) => g?.savePreset(name)}
              onDeletePreset={(id) => g?.removePreset(id)}
              onUpgradeFamily={(fam) => g?.upgradeFamily(fam)}
              onClose={() => setActivePanel('none')}
            />
          )}

          {hud.viewMode === 'base' &&
            hud.selectedBuilding &&
            activePanel === 'none' &&
            !activeModal &&
            !hud.placementMode &&
            !hud.movingBuildingId && (
              <BuildingInfoCard
                hud={hud}
                onUpgrade={(id) => g?.upgradeSelectedOrById(id)}
                onEmpower={(id) => g?.empowerSelectedWithCore(id)}
                onSpeedUp={(id) => g?.speedUpById(id)}
                onMove={(id) => g?.startMoveBuilding(id)}
                onCollect={(id) => g?.collectBuilding(id)}
                onRepair={(id) => g?.repairById(id)}
                onOpenBuildingModal={(modal) => setActiveModal(modal)}
                onClose={() => g?.selectBuilding(null)}
              />
            )}

          {/* Part 3 & 5: World Map Overlay */}
          {hud.viewMode === 'world' && (
            <WorldMapOverlay
              hud={hud}
              onReturnToBase={() => g?.setViewMode('base')}
              onSelectNode={(id) => g?.selectWorldNode(id)}
              onScoutNode={(id) => g?.scoutWorldNode(id)}
              onLootRuins={(id) => g?.lootRuins(id)}
              onMarchToNode={(id, bypass) => g?.marchArmyToNode(id, bypass)}
              onOpenWarCouncil={(target) => g?.openWarCouncil(target)}
            />
          )}

          {/* Part 4 & 5: War Council Modal */}
          {hud.showWarCouncil && (
            <WarCouncilModal
              hud={hud}
              onSelectStrategy={(s) => g?.selectStrategy(s)}
              onSetSabotageTarget={(t) => g?.setSabotageTarget(t)}
              onStartStarve={() => g?.beginStarveBlockade()}
              onLaunchMarch={(bypass) => g?.marchArmyToNode(hud.activeWarCouncilTarget, bypass)}
              onClose={() => g?.closeWarCouncil()}
            />
          )}

          {/* Part 4 & 5: Real-Time Battle HUD */}
          {hud.viewMode === 'battle' && (
            <BattleHud
              hud={hud}
              onSelectDeployType={(t) => g?.setBattleDeployType(t)}
              onSelectHero={(h) => g?.selectBattleHero(h)}
              onSelectDeployMode={() => g?.selectDeployMode()}
              onActivateHeroAbility={(h) => g?.activateBattleHeroAbility(h)}
              onCallAllianceStrike={() => g?.callAllianceStrike()}
              onRetreat={() => g?.retreatBattle()}
              onFinishOverlay={() => g?.finishBattleOverlay()}
            />
          )}

          {/* Part 5 Specialty Modals */}
          {activeModal === 'hero_hall' && (
            <HeroHallModal
              hud={hud}
              onUnlockOrUpgrade={(heroId) => g?.unlockOrUpgradeHeroAction(heroId)}
              onClose={() => setActiveModal(null)}
            />
          )}

          {activeModal === 'blacksmith' && (
            <BlacksmithModal
              hud={hud}
              onUpgradeTech={(techId) => g?.upgradeBlacksmithAction(techId)}
              onClose={() => setActiveModal(null)}
            />
          )}

          {activeModal === 'market' && (
            <MarketModal
              hud={hud}
              onTrade={(from, to, amt) => g?.tradeMarketAction(from, to, amt)}
              onClose={() => setActiveModal(null)}
            />
          )}

          {activeModal === 'vassals' && (
            <VassalsModal
              hud={hud}
              onCollectChest={() => g?.collectTributeChest()}
              onSendGift={(id) => g?.sendVassalGiftAction(id)}
              onDefendVassal={(id) => {
                setActiveModal(null);
                g?.launchVassalDefense(id);
              }}
              onClose={() => setActiveModal(null)}
            />
          )}

          {/* Step 1: Living World Exploration, Emotes, Context Interact & Mobile Joystick */}
          {hud.viewMode === 'base' && !hud.photoModeActive && (
            <div className="fixed bottom-16 left-3 z-20 pointer-events-none max-w-[calc(100vw-24px)]">
              <EmoteAndMobileControls
                cameraFollow={hud.cameraFollow}
                hasEquippedMount={hud.hasEquippedMount}
                rulerMounted={hud.rulerMounted}
                nearestInteraction={hud.nearestInteraction}
                onToggleCameraFollow={() => g?.toggleCameraFollow()}
                onTriggerInteraction={() => g?.triggerContextInteraction()}
                onTriggerEmote={(em) => g?.triggerEmote(em)}
                onTriggerJump={() => g?.triggerJump()}
                onToggleMount={() => g?.toggleMount()}
                onOpenPhotoMode={() => g?.setPhotoModeState(true, hud.timeOfDay)}
                onMobileMove={(vx, vz, sprint) => g?.setMobileMoveInput(vx, vz, sprint)}
              />
            </div>
          )}

          {/* Step 4F: Photo Mode Overlay */}
          {hud.viewMode === 'base' && hud.photoModeActive && (
            <PhotoModeOverlay
              timeOfDay={hud.photoTimeOverride ?? hud.timeOfDay}
              isSignedIn={isSignedIn}
              ageGroup={serverPlayer?.ageGroup ?? privateAccount?.ageGroup}
              onChangeTimeOfDay={(t) => g?.setPhotoModeState(true, t)}
              onTriggerPose={(pose) => g?.triggerEmote(pose)}
              onCaptureSnapshot={(cssFilter, frame, sticker) =>
                g?.captureRendererSnapshot(cssFilter, frame, sticker) || ''
              }
              onPlayerUpdated={(p) => setServerPlayer(p)}
              onRefreshBootstrap={refreshBootstrap}
              onClose={() => g?.setPhotoModeState(false, null)}
            />
          )}

          {/* Unified Bottom Action Dock (hidden during real-time Battle) */}
          {hud.viewMode !== 'battle' && !hud.photoModeActive && (
            <nav
              aria-label="Empire Actions"
              className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 pointer-events-auto max-w-[calc(100vw-12px)] flex items-center gap-1 sm:gap-1.5 px-1.5 sm:px-2.5 py-1.5 rounded-2xl border border-[#d4a145]/45 bg-[#211711]/95 shadow-[0_12px_32px_rgba(0,0,0,0.6)]"
            >
              <button
                type="button"
                data-hud-target="build"
                onClick={() => {
                  setActiveModal(null);
                  if (hud.viewMode !== 'base') g?.setViewMode('base');
                  setActivePanel(activePanel === 'build' && hud.viewMode === 'base' ? 'none' : 'build');
                }}
                className={`px-2 sm:px-3.5 py-2 rounded-xl font-display text-xs sm:text-sm font-bold flex items-center gap-1 sm:gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  hud.viewMode === 'base' && activePanel === 'build'
                    ? 'bg-[#e2a944] text-[#1c130d]'
                    : 'bg-[#33241b] text-[#f4ebd9] hover:bg-[#443024]'
                }`}
              >
                <Hammer className="w-4 h-4 shrink-0" />
                <span>Build</span>
              </button>

              <button
                type="button"
                data-hud-target="army"
                onClick={() => {
                  setActiveModal(null);
                  if (hud.viewMode !== 'base') g?.setViewMode('base');
                  setActivePanel(activePanel === 'army' && hud.viewMode === 'base' ? 'none' : 'army');
                }}
                className={`px-2 sm:px-3.5 py-2 rounded-xl font-display text-xs sm:text-sm font-bold flex items-center gap-1 sm:gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  hud.viewMode === 'base' && activePanel === 'army'
                    ? 'bg-[#e2a944] text-[#1c130d]'
                    : 'bg-[#33241b] text-[#f4ebd9] hover:bg-[#443024]'
                }`}
              >
                <Shield className="w-4 h-4 shrink-0" />
                <span>Army</span>
              </button>

              <button
                type="button"
                data-hud-target="heroes"
                aria-label="Heroes"
                title="Hero Hall"
                onClick={() => {
                  setActivePanel('none');
                  setActiveModal(activeModal === 'hero_hall' ? null : 'hero_hall');
                }}
                className={`px-2 sm:px-3.5 py-2 rounded-xl font-display text-xs sm:text-sm font-bold flex items-center gap-1 sm:gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  activeModal === 'hero_hall'
                    ? 'bg-[#e2a944] text-[#1c130d]'
                    : 'bg-[#33241b] text-[#f4ebd9] hover:bg-[#443024]'
                }`}
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">Heroes</span>
              </button>

              <button
                type="button"
                data-hud-target="vassals"
                aria-label="Vassals"
                title="Vassals & Tribute"
                onClick={() => {
                  setActivePanel('none');
                  setActiveModal(activeModal === 'vassals' ? null : 'vassals');
                }}
                className={`relative px-2 sm:px-3.5 py-2 rounded-xl font-display text-xs sm:text-sm font-bold flex items-center gap-1 sm:gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  activeModal === 'vassals'
                    ? 'bg-[#e2a944] text-[#1c130d]'
                    : 'bg-[#33241b] text-[#f4ebd9] hover:bg-[#443024]'
                }`}
              >
                <Crown className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">Vassals</span>
                {vassalAlert && (
                  <span className="w-2 h-2 rounded-full bg-[#ff5e3a] ring-2 ring-[#211711]" />
                )}
              </button>

              <button
                type="button"
                data-hud-target="world"
                onClick={() => {
                  setActivePanel('none');
                  setActiveModal(null);
                  g?.toggleWorldView();
                }}
                className={`px-2 sm:px-3.5 py-2 rounded-xl font-display text-xs sm:text-sm font-bold flex items-center gap-1 sm:gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  hud.viewMode === 'world'
                    ? 'bg-[#e2a944] text-[#1c130d]'
                    : 'bg-[#33241b] text-[#f4ebd9] hover:bg-[#443024]'
                }`}
              >
                <Globe className="w-4 h-4 shrink-0" />
                <span>World</span>
              </button>

              <div className="w-px h-6 bg-[#d4a145]/25 mx-0.5 shrink-0" />

              <button
                type="button"
                data-hud-target="codex"
                onClick={() => {
                  setActivePanel('none');
                  setActiveModal(null);
                  setHubOverlay('codex');
                }}
                aria-label="Open Codex"
                title="Royal Codex & Encyclopedia"
                className="p-1.5 sm:p-2 rounded-xl bg-[#33241b] hover:bg-[#443024] text-[#8fd4f8] cursor-pointer shrink-0"
              >
                <BookOpen className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setLegendContext(resolveActiveLegendContext())}
                aria-label="What does this mean"
                title="What does this mean?"
                className="p-1.5 sm:p-2 rounded-xl bg-[#33241b] hover:bg-[#443024] text-[#f0c265] cursor-pointer shrink-0"
              >
                <HelpCircle className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => g?.toggleMute()}
                aria-label={hud.muted ? 'Unmute Audio' : 'Mute Audio'}
                title={hud.muted ? 'Unmute Audio [M]' : 'Mute Audio [M]'}
                className="p-1.5 sm:p-2 rounded-xl bg-[#33241b] hover:bg-[#443024] text-[#f4ebd9] cursor-pointer shrink-0"
              >
                {hud.muted ? <VolumeX className="w-4 h-4 text-[#e88a68]" /> : <Volume2 className="w-4 h-4 text-[#f0c265]" />}
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowSettings(true);
                  g?.setPaused(true);
                }}
                aria-label="Open Settings"
                title="Settings & Hub [P]"
                className="p-1.5 sm:p-2 rounded-xl bg-[#33241b] hover:bg-[#443024] text-[#f4ebd9] cursor-pointer shrink-0"
              >
                <Settings className="w-4 h-4 text-[#f0c265]" />
              </button>
            </nav>
          )}
        </>
      )}

      {/* Settings / Pause Modal (works from Hub & In-Game) */}
      {hud && (showSettings || hud.screen === 'paused') && (
        <SettingsModal
          hud={hud}
          lastSavedAt={lastSavedAt}
          isSignedIn={isSignedIn}
          easyModeUi={easyModeUi}
          onToggleEasyModeUi={() => {
            setEasyModeUi((prev) => {
              const next = !prev;
              saveEasyModeUi(next);
              return next;
            });
          }}
          onReplayTutorial={() => {
            if (hud.screen !== 'playing') g?.startGame();
            if (hud.viewMode !== 'base') g?.setViewMode('base');
            g?.replayTutorial();
          }}
          onExportBackup={() => {
            const json = exportWorldJsonString(activeWorldId);
            const blob = new Blob([json], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${activeWorldId || 'emberthrone_world'}.json`;
            a.click();
            URL.revokeObjectURL(url);
          }}
          onImportBackup={(jsonText) => {
            const res = importWorldJsonString(jsonText);
            if (res.ok && res.state) {
              g?.loadExternalState(res.state, hud.screen !== 'title');
              refreshWorlds();
            }
            return { ok: res.ok, error: res.error };
          }}
          onSetQuality={(q) => g?.setQuality(q)}
          onSetBrightness={(val) => g?.setBrightness(val)}
          onToggleClarityMode={() => g?.setClarityMode(!(hud.clarityMode ?? true))}
          onSetSeason={(s) => g?.setSeason(s)}
          onToggleMute={() => g?.toggleMute()}
          onResetGame={() => g?.resetGame()}
          onReturnToHub={
            hud.screen !== 'title'
              ? () => {
                  setActivePanel('none');
                  setActiveModal(null);
                  g?.returnToHub();
                }
              : undefined
          }
          onOpenAuth={() => {
            setAuthInitialTab('signin');
            setHubOverlay('auth');
          }}
          onClose={() => {
            setShowSettings(false);
            if (hud.screen === 'paused') g?.setPaused(false);
          }}
        />
      )}

      {legendContext && (
        <ScreenLegendModal
          context={legendContext}
          onReplayTutorial={() => {
            setHubOverlay(null);
            if (hud?.screen !== 'playing') g?.startGame();
            if (hud?.viewMode !== 'base') g?.setViewMode('base');
            g?.replayTutorial();
          }}
          onClose={() => setLegendContext(null)}
        />
      )}

      {/* Hub & Platform Overlays */}
      {hubOverlay === 'auth' && (
        <AuthModal
          isSignedIn={isSignedIn}
          initialTab={authInitialTab}
          publicProfile={publicProfile}
          privateAccount={privateAccount}
          hasLocalGuestProgress={hasSavedGame()}
          onMigrateGuestProgress={handleMigrateGuestProgress}
          onProfileUpdated={async () => {
            if (fbUser) await hydrateSignedInUser(fbUser);
          }}
          onPrepareSignIn={(ageGroup, usernameHint) => {
            pendingSignupMetaRef.current = { ageGroup, username: usernameHint };
          }}
          onPostSignInSetup={async (ageGroup, usernameHint) => {
            pendingSignupMetaRef.current = { ageGroup, username: usernameHint };
            if (auth?.currentUser) {
              await hydrateSignedInUser(auth.currentUser, ageGroup, usernameHint);
            }
          }}
          onClose={() => setHubOverlay(null)}
        />
      )}

      <DownloadInstallModal open={showDownloadModal} onClose={() => setShowDownloadModal(false)} />

      {hubOverlay === 'worlds' && (
        <MyWorldsModal
          worlds={worlds}
          activeWorldId={activeWorldId}
          isSignedIn={isSignedIn}
          onPlayWorld={handlePlayWorld}
          onCreateNewWorld={() => setHubOverlay('world_creator')}
          onImportWorldState={(importedState) => {
            g?.loadExternalState(importedState, true);
            refreshWorlds();
            setHubOverlay(null);
          }}
          onRefreshWorlds={refreshWorlds}
          onDeleteCloudWorld={async (worldId) => {
            if (fbUser) {
              const { deleteCloudWorld } = await import('./services/cloudSync');
              await deleteCloudWorld(fbUser.uid, worldId);
            }
          }}
          onListCloudBackups={async (worldId) => {
            if (!fbUser) return [];
            return listCloudWorldBackups(fbUser.uid, worldId);
          }}
          onRestoreCloudBackup={(stateData, worldId) => {
            const hydrated = hydrateGameState(stateData as Partial<GameState>, worldId);
            saveGameState(hydrated);
            setActiveWorldId(hydrated.worldId || worldId);
            g?.loadExternalState(hydrated, hud?.screen !== 'title');
            refreshWorlds();
          }}
          onClose={() => setHubOverlay(null)}
        />
      )}

      {hubOverlay === 'world_creator' && (
        <WorldCreatorModal
          canUseCreative={Boolean(
            serverPlayer &&
              (serverPlayer.role === 'Owner' ||
                serverPlayer.role === 'Admin' ||
                serverPlayer.role === 'Creative' ||
                serverPlayer.unlimitedMode),
          )}
          onCreateWorld={handleCreateNewWorld}
          onClose={() => setHubOverlay(null)}
        />
      )}

      {hubOverlay === 'ranks' && (
        <RanksModal
          isSignedIn={isSignedIn}
          serverPlayer={serverPlayer}
          bootstrap={bootstrap}
          friendUids={friends.map((f) => f.friendUid)}
          myGroupId={publicProfile?.groupId || ''}
          onAddFriend={async (uid, name) => {
            if (!fbUser) return;
            const { sendFriendRequest } = await import('./services/cloudSync');
            await sendFriendRequest(fbUser.uid, myName, uid);
            setBootstrap((b) => b);
            void name;
          }}
          onClose={() => setHubOverlay(null)}
        />
      )}

      {hubOverlay === 'events' && (
        <EventsModal
          isSignedIn={isSignedIn}
          serverPlayer={serverPlayer}
          bootstrap={bootstrap}
          notifyEventIds={notifyEventIds}
          onToggleNotifyEvent={(id) => {
            setNotifyEventIds((prev) =>
              prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
            );
          }}
          onPlayerUpdated={(p) => setServerPlayer(p)}
          onRefreshBootstrap={refreshBootstrap}
          onLaunchEclipseBattle={(chapter) => {
            setHubOverlay(null);
            g?.launchEclipseBattle(chapter);
          }}
          onClose={() => setHubOverlay(null)}
        />
      )}

      {hubOverlay === 'store' && (
        <StoreModal
          isSignedIn={isSignedIn}
          serverPlayer={serverPlayer}
          bootstrap={bootstrap}
          activeCharacter={activeCharacter}
          friends={friends}
          onPlayerUpdated={(p) => setServerPlayer(p)}
          onEquippedUpdated={(eq, boostUntil) => {
            g?.setEquippedCosmetics(eq);
            g?.applyExtraBuilderBoost(boostUntil);
          }}
          onClose={() => setHubOverlay(null)}
        />
      )}

      {hubOverlay === 'characters' && (
        <CharacterCreatorModal
          characters={characters}
          activeCharacterId={activeCharacterId}
          onSaveCharacters={handleSaveCharacters}
          onClose={() => setHubOverlay(null)}
        />
      )}

      {hubOverlay === 'pass' && (
        <SeasonPassModal
          isSignedIn={isSignedIn}
          serverPlayer={serverPlayer}
          bootstrap={bootstrap}
          onPlayerUpdated={(p) => setServerPlayer(p)}
          onClose={() => setHubOverlay(null)}
        />
      )}

      {hubOverlay === 'quests' && (
        <QuestsModal
          isSignedIn={isSignedIn}
          serverPlayer={serverPlayer}
          onPlayerUpdated={(p) => setServerPlayer(p)}
          onClose={() => setHubOverlay(null)}
        />
      )}

      {hubOverlay === 'companions' && (
        <CompanionsModal
          isSignedIn={isSignedIn}
          serverPlayer={serverPlayer}
          activeCharacter={activeCharacter}
          onPlayerUpdated={(p) => setServerPlayer(p)}
          onEquippedUpdated={(eq) => g?.setEquippedCosmetics(eq)}
          onClose={() => setHubOverlay(null)}
        />
      )}

      {hubOverlay === 'achievements' && (
        <AchievementsModal
          isSignedIn={isSignedIn}
          serverPlayer={serverPlayer}
          onPlayerUpdated={(p) => setServerPlayer(p)}
          onClose={() => setHubOverlay(null)}
        />
      )}

      {hubOverlay === 'codex' && (
        <CodexModal
          discoveredIds={hud?.discoveredCodex ?? []}
          claimedTabsLocal={hud?.claimedCodexTabs ?? []}
          isSignedIn={isSignedIn}
          serverPlayer={serverPlayer}
          creativeEnabled={Boolean(hud?.creativeEnabled)}
          onClaimTabLocal={(tabId) => g?.claimCodexTabAction(tabId)}
          onPlayerUpdated={(p) => setServerPlayer(p)}
          onClose={() => setHubOverlay(null)}
        />
      )}

      {hubOverlay === 'community' && (
        <CommunityModal
          isSignedIn={isSignedIn}
          myUid={myUid}
          myName={myName}
          publicProfile={publicProfile}
          friends={friends}
          incomingRequests={incomingRequests}
          blockedUids={blockedUids}
          myGroupId={publicProfile?.groupId || ''}
          chatEnabled={bootstrap?.systemFlags.chatEnabled ?? true}
          spectatingEnabled={bootstrap?.systemFlags.spectatingEnabled ?? true}
          photoFeed={bootstrap?.photoFeed ?? []}
          onRefreshBootstrap={refreshBootstrap}
          onStartSpectating={(worldId) => {
            setHubOverlay(null);
            setSpectatingWorldId(worldId);
          }}
          onOpenCastleGallery={() => {
            setGalleryDraftDesign(hud?.castleDesign);
            setHubOverlay('castle_gallery');
          }}
          onOpenAuth={() => setHubOverlay('auth')}
          onClose={() => setHubOverlay(null)}
        />
      )}

      {hubOverlay === 'groups' && (
        <GroupsModal
          isSignedIn={isSignedIn}
          myUid={myUid}
          myName={myName}
          myGroupId={publicProfile?.groupId || ''}
          activeCharacter={activeCharacter}
          isAdmin={Boolean(serverPlayer && (serverPlayer.role === 'Owner' || serverPlayer.role === 'Admin'))}
          onPlayerUpdated={(p) => setServerPlayer(p)}
          onGroupChanged={(groupId, groupTag) => {
            setPublicProfile((prev) => (prev ? { ...prev, groupId, groupTag } : prev));
            void apiFetch('/api/account/profile', {
              method: 'POST',
              body: JSON.stringify({ groupId: groupId || null }),
            });
          }}
          onOpenAuth={() => setHubOverlay('auth')}
          onClose={() => setHubOverlay(null)}
        />
      )}

      {hubOverlay === 'creative' && (
        <CreativeModal
          isSignedIn={isSignedIn}
          serverPlayer={serverPlayer}
          activeWorldIsCreative={Boolean(hud?.creativeEnabled)}
          onPlayerUpdated={(p) => setServerPlayer(p)}
          onEnableCreativeOnWorld={(enabled) => {
            g?.setCreativeActive(enabled);
            setHubOverlay(null);
            if (hud?.screen === 'title') g?.startGame();
          }}
          onOpenAuth={() => setHubOverlay('auth')}
          onClose={() => setHubOverlay(null)}
        />
      )}

      {hubOverlay === 'admin' &&
        serverPlayer &&
        (serverPlayer.role === 'Owner' ||
          serverPlayer.role === 'Admin' ||
          serverPlayer.role === 'Moderator') && (
          <AdminModal
            serverPlayer={serverPlayer}
            onRefreshBootstrap={refreshBootstrap}
            onPlayerUpdated={(p) => setServerPlayer(p)}
            onInvisibleSpectate={(worldId) => {
              setHubOverlay(null);
              setSpectatingWorldId(worldId);
            }}
            onClose={() => setHubOverlay(null)}
          />
        )}

      {hubOverlay === 'notifications' && (
        <NotificationsPopover
          notifications={notifications}
          onMarkRead={(id) => {
            if (fbUser) void markNotificationRead(fbUser.uid, id);
          }}
          onClose={() => setHubOverlay(null)}
        />
      )}

      {hubOverlay === 'castle_builder' && (
        <CastleBuilderModal
          empireLevel={hud?.townHallLevel ?? activeWorldMeta?.empireLevel ?? 1}
          isCreative={Boolean(hud?.creativeEnabled || activeWorldMeta?.isCreative)}
          initialDesign={galleryDraftDesign ?? hud?.castleDesign}
          onSaveCastle={(design) => {
            setGalleryDraftDesign(design);
            g?.saveCastleDesign(design);
            refreshWorlds();
          }}
          onOpenGallery={(draft) => {
            setGalleryDraftDesign(draft);
            setHubOverlay('castle_gallery');
          }}
          onClose={() => {
            setGalleryDraftDesign(undefined);
            setHubOverlay(null);
          }}
        />
      )}

      {hubOverlay === 'castle_gallery' && (
        <CastleGalleryModal
          isSignedIn={isSignedIn}
          myUid={myUid}
          ageGroup={serverPlayer?.ageGroup ?? privateAccount?.ageGroup}
          currentDesign={galleryDraftDesign ?? hud?.castleDesign}
          onCopyToBuilder={(copiedDesign) => {
            setGalleryDraftDesign(copiedDesign);
            setHubOverlay('castle_builder');
          }}
          onPlayerUpdated={(p) => setServerPlayer(p)}
          onOpenAuth={() => setHubOverlay('auth')}
          onClose={() => setHubOverlay(null)}
        />
      )}

      {hubOverlay === 'realm_hub' && (
        <div
          role="dialog"
          aria-label="Realm & Ports"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 pointer-events-auto"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#d4a145]/50 bg-[#211711] p-6 text-center shadow-2xl space-y-3">
            <h2 className="font-display text-xl font-bold text-[#f7ebd4]">
              Realm Hub &amp; Sea Harbors
            </h2>
            <p className="text-xs text-[#cbb99b]">
              Preparing modular fortress &amp; realm module...
            </p>
            <button
              type="button"
              onClick={() => setHubOverlay(null)}
              className="px-5 py-2 rounded-xl bg-[#e2a944] text-xs font-bold text-[#1c130d] cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {conflictPair && (
        <SaveConflictModal
          localMeta={conflictPair.localMeta}
          cloudDoc={conflictPair.cloudDoc}
          onUseCloud={() => {
            const hydrated = hydrateGameState(
              conflictPair.cloudDoc.stateData as Partial<GameState>,
              conflictPair.cloudDoc.worldId,
            );
            saveGameState(hydrated);
            setActiveWorldId(hydrated.worldId || conflictPair.cloudDoc.worldId);
            g?.loadExternalState(hydrated, hud?.screen !== 'title');
            refreshWorlds();
            setConflictPair(null);
          }}
          onKeepLocal={async () => {
            if (fbUser) {
              const st = loadWorldStateById(conflictPair.localMeta.worldId);
              await saveCloudWorld(fbUser.uid, {
                worldId: conflictPair.localMeta.worldId,
                ownerUid: fbUser.uid,
                name: conflictPair.localMeta.name,
                description: st.worldConfig?.description || '',
                seed: conflictPair.localMeta.seed,
                empireLevel: conflictPair.localMeta.empireLevel,
                playTimeSeconds: conflictPair.localMeta.playTimeSeconds,
                isCreative: conflictPair.localMeta.isCreative,
                permission: conflictPair.localMeta.permission,
                gameMode: conflictPair.localMeta.gameMode,
                terrainStyle: conflictPair.localMeta.terrainStyle,
                thumbnail: conflictPair.localMeta.thumbnail,
                stateData: st as unknown as Record<string, unknown>,
              });
            }
            setConflictPair(null);
          }}
          onSaveAsCopy={() => {
            const copyId = `world_${Date.now()}`;
            const hydrated = hydrateGameState(conflictPair.cloudDoc.stateData as Partial<GameState>, copyId);
            const baseCfg = hydrated.worldConfig || DEFAULT_WORLD_CONFIG;
            hydrated.worldId = copyId;
            hydrated.worldConfig = {
              ...baseCfg,
              name: `${baseCfg.name} (Cloud Copy)`,
            };
            saveGameState(hydrated);
            refreshWorlds();
            setConflictPair(null);
          }}
          onClose={() => setConflictPair(null)}
        />
      )}
    </div>
  );
}
