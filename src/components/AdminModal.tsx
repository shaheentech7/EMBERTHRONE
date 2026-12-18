import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Calendar,
  Castle,
  Check,
  Coins,
  Download,
  Eye,
  Flag,
  KeyRound,
  Megaphone,
  Plus,
  RefreshCw,
  ScrollText,
  Settings,
  Shield,
  ShoppingBag,
  Sparkles,
  Trash2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import {
  AdminCatalogOverrides,
  getAllBuildingDefs,
  getAllHeroDefs,
  getAllUnitDefs,
} from '../game/kingdomCatalog';
import {
  apiFetch,
  CastleContestState,
  CastleGalleryItem,
  ServerBootstrapData,
  ServerEventItem,
  ServerPlayerState,
  ServerRole,
  ServerStoreItem,
} from '../services/api';

interface AdminOverviewData {
  stats: {
    totalAccounts: number;
    onlinePlayers: number;
    activeWorldsEstimate: number;
    recentSignups24h: number;
    openReportsCount: number;
  };
  players: Array<{
    uid: string;
    username: string;
    role: ServerRole;
    goldCrowns: number;
    emberGems: number;
    rankPoints: number;
    empireLevel: number;
    warnings: number;
    mutedUntil: number;
    bannedUntil: number;
    banReason: string;
  }>;
  codes: Array<{
    id: string;
    label: string;
    type: 'creative' | 'reward';
    maxUses: number;
    uses: number;
    expiresAt: number | null;
    rewardCrowns: number;
    rewardGems: number;
    revoked: boolean;
    usedByCount: number;
  }>;
  codeAttemptLogs: Array<{ id: string; uid: string; success: boolean; reason: string; at: number }>;
  events: ServerEventItem[];
  storeItems: ServerStoreItem[];
  reports: Array<{
    id: string;
    targetType: string;
    targetId: string;
    reporterUid: string;
    reason: string;
    detail: string;
    status: string;
    createdAt: number;
  }>;
  photoFeed?: Array<{
    id: string;
    authorName: string;
    caption: string;
    hidden?: boolean;
    likes: number;
    createdAtMs: number;
  }>;
  announcements: Array<{ id: string; title: string; body: string; createdAt: number; active: boolean }>;
  auditLogs: Array<{
    id: string;
    actorUid: string;
    actorName: string;
    actorRole: ServerRole;
    action: string;
    targetId: string | null;
    summary: string;
    at: number;
  }>;
  systemFlags: ServerBootstrapData['systemFlags'];
  balanceOverrides: ServerBootstrapData['balanceOverrides'];
  catalogOverrides?: AdminCatalogOverrides;
  castleContest?: CastleContestState;
  castleGallery?: CastleGalleryItem[];
  seasonNumber: number;
  seasonEndsAtMs: number;
}

interface AdminModalProps {
  serverPlayer: ServerPlayerState;
  onRefreshBootstrap: () => Promise<void>;
  onPlayerUpdated: (player: ServerPlayerState) => void;
  onInvisibleSpectate?: (worldId: string) => void;
  onClose: () => void;
}

type AdminSectionId =
  | 'overview'
  | 'players'
  | 'codes'
  | 'events'
  | 'store'
  | 'seasons'
  | 'moderation'
  | 'announcements'
  | 'balance'
  | 'audit'
  | 'catalog_contest';

const SECTIONS: Array<{ id: AdminSectionId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: '1. Overview', icon: Activity },
  { id: 'players', label: '2. Players & Roles', icon: Users },
  { id: 'codes', label: '3. Secret Codes', icon: KeyRound },
  { id: 'events', label: '4. Events', icon: Calendar },
  { id: 'store', label: '5. Store Catalog', icon: ShoppingBag },
  { id: 'seasons', label: '6. Seasons & Ranks', icon: Trophy },
  { id: 'moderation', label: '7. Moderation', icon: Flag },
  { id: 'announcements', label: '8. Announcements', icon: Megaphone },
  { id: 'balance', label: '9. Balance & Flags', icon: Settings },
  { id: 'audit', label: '10. Audit & Export', icon: ScrollText },
  { id: 'catalog_contest', label: '11. Catalog & Contest', icon: Castle },
];

export const AdminModal: React.FC<AdminModalProps> = ({
  serverPlayer,
  onRefreshBootstrap,
  onPlayerUpdated,
  onInvisibleSpectate,
  onClose,
}) => {
  const [section, setSection] = useState<AdminSectionId>('overview');
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [playerFilter, setPlayerFilter] = useState('');
  const [createdPlainCode, setCreatedPlainCode] = useState<string | null>(null);

  // Forms
  const [codeLabel, setCodeLabel] = useState('Builder Pass');
  const [codeRaw, setCodeRaw] = useState('');
  const [codeType, setCodeType] = useState<'creative' | 'reward'>('creative');
  const [codeMaxUses, setCodeMaxUses] = useState(5);
  const [codeExpiryDays, setCodeExpiryDays] = useState(14);
  const [codeCrowns, setCodeCrowns] = useState(150);
  const [codeGems, setCodeGems] = useState(10);

  const [evTitle, setEvTitle] = useState('');
  const [evDesc, setEvDesc] = useState('');
  const [evTheme, setEvTheme] = useState<'crimson' | 'gold' | 'emerald' | 'ember'>('ember');
  const [evStatus, setEvStatus] = useState<'live' | 'upcoming' | 'past'>('live');
  const [evGoal, setEvGoal] = useState(200);
  const [evCrowns, setEvCrowns] = useState(250);
  const [evGems, setEvGems] = useState(15);

  const [itemName, setItemName] = useState('');
  const [itemCategory, setItemCategory] = useState<ServerStoreItem['category']>('buildings');
  const [itemCurrency, setItemCurrency] = useState<'crowns' | 'gems'>('crowns');
  const [itemPrice, setItemPrice] = useState(180);
  const [itemColor, setItemColor] = useState('#e2a944');

  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');

  const [inspectWorldId, setInspectWorldId] = useState('');

  const [balDraft, setBalDraft] = useState({
    gatherMultiplier: 1,
    unitDamageMultiplier: 1,
    raidIntervalMultiplier: 1,
    buildSpeedMultiplier: 1,
  });

  const [sysDraft, setSysDraft] = useState({
    maintenanceMode: false,
    maintenanceMessage: '',
    chatEnabled: true,
    storeEnabled: true,
    spectatingEnabled: true,
  });

  // Catalog overrides & Weekly Contest drafts
  const [contestThemeDraft, setContestThemeDraft] = useState('Bastion of Radiant Stone');
  const [contestDescDraft, setContestDescDraft] = useState('');
  const [catTab, setCatTab] = useState<'building' | 'unit' | 'hero'>('building');
  const [catTargetId, setCatTargetId] = useState<string>('farm');
  const [catNameDraft, setCatNameDraft] = useState('');
  const [catNumA, setCatNumA] = useState<number>(0); // buildTime / hp / baseHp
  const [catNumB, setCatNumB] = useState<number>(0); // minEmpireLevel / damage / baseAttack

  const isOwner = serverPlayer.role === 'Owner';
  const isAdminOrOwner = serverPlayer.role === 'Owner' || serverPlayer.role === 'Admin';

  const loadOverview = async () => {
    const res = await apiFetch<AdminOverviewData & { ok: boolean; error?: string }>('/api/admin/overview');
    if (res.ok) {
      setData(res);
      setBalDraft(res.balanceOverrides);
      setSysDraft(res.systemFlags);
      if (res.castleContest) {
        setContestThemeDraft(res.castleContest.theme);
        setContestDescDraft(res.castleContest.themeDescription);
      }
      setErr(null);
    } else {
      setErr(res.error || 'Could not load admin dashboard.');
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const flash = (msg: string) => {
    setStatus(msg);
    setErr(null);
  };

  const handleSetRole = async (targetUid: string, role: ServerRole) => {
    const res = await apiFetch('/api/admin/set-role', {
      method: 'POST',
      body: JSON.stringify({ targetUid, role }),
    });
    if (res.ok) {
      flash(`Role updated to ${role}.`);
      await loadOverview();
    } else {
      setErr(res.error || 'Role update denied.');
    }
  };

  const handlePlayerAction = async (
    targetUid: string,
    payload: Record<string, unknown>,
    successMsg: string,
  ) => {
    const res = await apiFetch('/api/admin/player-action', {
      method: 'POST',
      body: JSON.stringify({ targetUid, ...payload }),
    });
    if (res.ok) {
      flash(successMsg);
      await loadOverview();
      await onRefreshBootstrap();
    } else {
      setErr(res.error || 'Action failed.');
    }
  };

  const handleToggleUnlimited = async () => {
    const next = !serverPlayer.unlimitedMode;
    const res = await apiFetch<{ ok: boolean; unlimitedMode?: boolean; error?: string }>('/api/admin/unlimited', {
      method: 'POST',
      body: JSON.stringify({ enabled: next }),
    });
    if (res.ok) {
      onPlayerUpdated({ ...serverPlayer, unlimitedMode: Boolean(res.unlimitedMode) });
      flash(`Unlimited Admin Mode ${res.unlimitedMode ? 'Enabled' : 'Disabled'}.`);
      await loadOverview();
    } else {
      setErr(res.error || 'Failed to toggle Unlimited Mode.');
    }
  };

  const handleCreateCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{ ok: boolean; plaintextOnce?: string; error?: string }>('/api/admin/codes', {
      method: 'POST',
      body: JSON.stringify({
        action: 'create',
        label: codeLabel,
        rawCode: codeRaw.trim() || undefined,
        type: codeType,
        maxUses: codeMaxUses,
        expiryDays: codeExpiryDays,
        rewardCrowns: codeCrowns,
        rewardGems: codeGems,
      }),
    });
    if (res.ok) {
      setCreatedPlainCode(res.plaintextOnce || null);
      setCodeRaw('');
      flash('Secret code created (hashed on server). Copy it now — it will not be shown again.');
      await loadOverview();
    } else {
      setErr(res.error || 'Failed to create code.');
    }
  };

  const handleRevokeCode = async (codeId: string) => {
    const res = await apiFetch('/api/admin/codes', {
      method: 'POST',
      body: JSON.stringify({ action: 'revoke', codeId }),
    });
    if (res.ok) {
      flash('Code revoked.');
      await loadOverview();
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evTitle.trim()) return;
    const now = Date.now();
    const event: ServerEventItem = {
      id: `evt_${now}`,
      title: evTitle.trim(),
      bannerTheme: evTheme,
      status: evStatus,
      startAtMs: now,
      endAtMs: now + 7 * 86400_000,
      description: evDesc.trim() || 'Special realm challenge.',
      targetGoal: Math.max(10, evGoal),
      communityProgress: 0,
      rewardCrowns: evCrowns,
      rewardGems: evGems,
    };
    const res = await apiFetch('/api/admin/events', {
      method: 'POST',
      body: JSON.stringify({ action: 'save', event }),
    });
    if (res.ok) {
      setEvTitle('');
      setEvDesc('');
      flash(`Event "${event.title}" saved.`);
      await loadOverview();
      await onRefreshBootstrap();
    } else {
      setErr(res.error || 'Failed to save event.');
    }
  };

  const handleDeleteEvent = async (event: ServerEventItem) => {
    const res = await apiFetch('/api/admin/events', {
      method: 'POST',
      body: JSON.stringify({ action: 'delete', event }),
    });
    if (res.ok) {
      flash('Event deleted.');
      await loadOverview();
      await onRefreshBootstrap();
    }
  };

  const handleCreateStoreItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim()) return;
    const item: ServerStoreItem = {
      id: `cos_${Date.now()}`,
      name: itemName.trim(),
      category: itemCategory,
      rarity: itemCurrency === 'gems' ? 'Epic' : 'Rare',
      currency: itemCurrency,
      price: Math.max(1, itemPrice),
      description: `Custom ${itemCategory} cosmetic item.`,
      previewColor: itemColor,
      active: true,
    };
    const res = await apiFetch('/api/admin/store', {
      method: 'POST',
      body: JSON.stringify({ action: 'save', item }),
    });
    if (res.ok) {
      setItemName('');
      flash(`Added "${item.name}" to Store.`);
      await loadOverview();
      await onRefreshBootstrap();
    } else {
      setErr(res.error || 'Failed to save item.');
    }
  };

  const handleToggleItemActive = async (item: ServerStoreItem) => {
    const res = await apiFetch('/api/admin/store', {
      method: 'POST',
      body: JSON.stringify({ action: 'save', item: { ...item, active: !item.active } }),
    });
    if (res.ok) {
      await loadOverview();
      await onRefreshBootstrap();
    }
  };

  const handleExportSnapshot = async () => {
    const res = await apiFetch<Record<string, unknown>>('/api/admin/export');
    if (res.ok) {
      const blob = new Blob([JSON.stringify(res, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `emberthrone_server_snapshot_${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      flash('Exported JSON snapshot.');
      await loadOverview();
    }
  };

  const filteredPlayers = (data?.players ?? []).filter(
    (p) =>
      !playerFilter.trim() ||
      p.username.toLowerCase().includes(playerFilter.toLowerCase()) ||
      p.uid.toLowerCase().includes(playerFilter.toLowerCase()),
  );

  return (
    <div
      role="dialog"
      aria-label="Admin Control Panel"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-5 pointer-events-auto"
    >
      <div className="w-full max-w-6xl h-[92vh] flex flex-col rounded-2xl border border-[#d4a145]/55 bg-[#1b120d] shadow-[0_24px_70px_rgba(0,0,0,0.9)] overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-[#d4a145]/30 bg-[#140d09]">
          <div className="flex items-center gap-2.5">
            <Shield className="w-5 h-5 text-[#f0c265]" />
            <div>
              <h2 className="font-display text-lg font-bold text-[#f7ebd4]">
                Emberthrone {serverPlayer.role} Console
              </h2>
              <p className="text-[11px] text-[#cbb99b]">
                Server-verified authority · Every action is logged to the Audit Ledger
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isAdminOrOwner && (
              <button
                type="button"
                onClick={handleToggleUnlimited}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                  serverPlayer.unlimitedMode
                    ? 'bg-[#b35eff] text-white'
                    : 'bg-[#2b1e16] text-[#e6d5b8] border border-[#d4a145]/30'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Unlimited Mode: {serverPlayer.unlimitedMode ? 'ON' : 'OFF'}
              </button>
            )}
            <button
              type="button"
              onClick={loadOverview}
              aria-label="Refresh"
              className="p-2 rounded-lg bg-[#2b1e16] text-[#e6d5b8] hover:bg-[#3d2b20] cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Admin Panel"
              className="p-2 rounded-lg bg-[#33241b] text-[#e6d5b8] hover:bg-[#4a3527] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {(status || err) && (
          <div
            className={`px-5 py-2 text-xs font-semibold border-b ${
              err
                ? 'bg-[#4d1e18] border-[#e05a47]/40 text-[#ffd8d1]'
                : 'bg-[#1f331c] border-[#61a844]/40 text-[#c9f7b8]'
            }`}
          >
            {err || status}
          </div>
        )}

        <div className="flex-1 min-h-0 flex flex-col sm:flex-row">
          {/* Sidebar */}
          <aside className="sm:w-56 border-b sm:border-b-0 sm:border-r border-[#d4a145]/25 bg-[#150e0a] p-2 flex sm:flex-col gap-1 overflow-x-auto sm:overflow-y-auto shrink-0">
            {SECTIONS.map((s) => {
              const Icon = s.icon;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSection(s.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                    section === s.id
                      ? 'bg-[#e2a944] text-[#1c130d] font-bold'
                      : 'text-[#e6d5b8] hover:bg-[#2a1d15]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{s.label}</span>
                </button>
              );
            })}
          </aside>

          {/* Main Workspace */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
            {!data ? (
              <div className="text-xs text-[#cbb99b]">Loading server telemetry...</div>
            ) : (
              <>
                {section === 'overview' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                      <div className="p-3.5 rounded-xl bg-[#261a12] border border-[#d4a145]/30">
                        <div className="text-[11px] text-[#cbb99b]">Total Accounts</div>
                        <div className="font-display text-2xl font-bold text-[#f7ebd4]">{data.stats.totalAccounts}</div>
                      </div>
                      <div className="p-3.5 rounded-xl bg-[#261a12] border border-[#d4a145]/30">
                        <div className="text-[11px] text-[#cbb99b]">Active (10m)</div>
                        <div className="font-display text-2xl font-bold text-[#9be09c]">{data.stats.onlinePlayers}</div>
                      </div>
                      <div className="p-3.5 rounded-xl bg-[#261a12] border border-[#d4a145]/30">
                        <div className="text-[11px] text-[#cbb99b]">24h Sign-ups</div>
                        <div className="font-display text-2xl font-bold text-[#f0c265]">{data.stats.recentSignups24h}</div>
                      </div>
                      <div className="p-3.5 rounded-xl bg-[#261a12] border border-[#d4a145]/30">
                        <div className="text-[11px] text-[#cbb99b]">Open Reports</div>
                        <div className="font-display text-2xl font-bold text-[#ff8766]">{data.stats.openReportsCount}</div>
                      </div>
                      <div className="p-3.5 rounded-xl bg-[#261a12] border border-[#d4a145]/30">
                        <div className="text-[11px] text-[#cbb99b]">Active Season</div>
                        <div className="font-display text-2xl font-bold text-[#8ad0ff]">S{data.seasonNumber}</div>
                      </div>
                    </div>

                    {isAdminOrOwner && (
                      <div className="p-4 rounded-xl bg-[#261a12] border border-[#d4a145]/30 space-y-2">
                        <h3 className="text-sm font-bold text-[#f7ebd4] flex items-center gap-2">
                          <Eye className="w-4 h-4 text-[#8ad0ff]" /> Invisible World Inspection
                        </h3>
                        <p className="text-xs text-[#cbb99b]">
                          Enter a World ID to silently inspect any player&apos;s city without triggering watch requests. Recorded in the Audit Log.
                        </p>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={inspectWorldId}
                            onChange={(e) => setInspectWorldId(e.target.value)}
                            placeholder="world_default or world_..."
                            className="flex-1 px-3 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-xs text-[#f7ebd4]"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              if (!inspectWorldId.trim()) return;
                              await apiFetch('/api/admin/inspect-world', {
                                method: 'POST',
                                body: JSON.stringify({ worldId: inspectWorldId.trim() }),
                              });
                              onInvisibleSpectate?.(inspectWorldId.trim());
                            }}
                            className="px-4 py-2 rounded-lg bg-[#3b6e8c] text-white text-xs font-bold cursor-pointer"
                          >
                            Inspect Silently
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {section === 'players' && (
                  <div className="space-y-3">
                    <input
                      type="text"
                      value={playerFilter}
                      onChange={(e) => setPlayerFilter(e.target.value)}
                      placeholder="Filter players by username or UID..."
                      className="w-full px-3 py-2 rounded-xl bg-[#140d09] border border-[#d4a145]/30 text-xs text-[#f7ebd4]"
                    />
                    <div className="space-y-2">
                      {filteredPlayers.map((pl) => (
                        <div
                          key={pl.uid}
                          className="p-3 rounded-xl bg-[#261a12] border border-[#d4a145]/25 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-[#f7ebd4]">{pl.username}</span>
                              <span className="px-2 py-0.5 rounded bg-[#362519] text-[10px] font-bold text-[#f0c265]">
                                {pl.role}
                              </span>
                              {pl.bannedUntil > Date.now() && (
                                <span className="px-2 py-0.5 rounded bg-[#5c1e16] text-[10px] font-bold text-[#ffd8d1]">
                                  BANNED
                                </span>
                              )}
                              {pl.mutedUntil > Date.now() && (
                                <span className="px-2 py-0.5 rounded bg-[#4a3519] text-[10px] font-bold text-[#ffd791]">
                                  MUTED
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-[#cbb99b]">
                              RP {pl.rankPoints} · Lv {pl.empireLevel} · {pl.goldCrowns} Crowns · {pl.emberGems} Gems · {pl.warnings} warnings
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            {isAdminOrOwner && pl.role !== 'Owner' && (
                              <select
                                value={pl.role}
                                onChange={(e) => handleSetRole(pl.uid, e.target.value as ServerRole)}
                                className="px-2 py-1 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-[11px] text-[#f7ebd4]"
                              >
                                <option value="Player">Player</option>
                                <option value="Creative">Creative</option>
                                <option value="Moderator">Moderator</option>
                                {(isOwner || pl.role === 'Admin') && <option value="Admin">Admin</option>}
                              </select>
                            )}
                            {isAdminOrOwner && (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handlePlayerAction(
                                      pl.uid,
                                      { action: 'grant_currency', currency: 'crowns', amount: 250 },
                                      `Granted +250 Crowns to ${pl.username}`,
                                    )
                                  }
                                  className="px-2 py-1 rounded-lg bg-[#382919] text-[11px] font-bold text-[#f4d06f] cursor-pointer"
                                >
                                  +250C
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handlePlayerAction(
                                      pl.uid,
                                      { action: 'grant_currency', currency: 'gems', amount: 15 },
                                      `Granted +15 Gems to ${pl.username}`,
                                    )
                                  }
                                  className="px-2 py-1 rounded-lg bg-[#3b1f1b] text-[11px] font-bold text-[#ff875c] cursor-pointer"
                                >
                                  +15G
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                handlePlayerAction(pl.uid, { action: 'warn', reason: 'Moderator notice' }, `Warned ${pl.username}`)
                              }
                              className="px-2 py-1 rounded-lg bg-[#4a3519] text-[11px] text-[#ffd791] cursor-pointer"
                            >
                              Warn
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handlePlayerAction(
                                  pl.uid,
                                  { action: 'mute', durationMinutes: 60, reason: 'Chat moderation' },
                                  `Muted ${pl.username} 60m`,
                                )
                              }
                              className="px-2 py-1 rounded-lg bg-[#4a2b19] text-[11px] text-[#ffb98c] cursor-pointer"
                            >
                              Mute 1h
                            </button>
                            {pl.role !== 'Owner' && (
                              <button
                                type="button"
                                onClick={() =>
                                  pl.bannedUntil > Date.now()
                                    ? handlePlayerAction(pl.uid, { action: 'unban' }, `Unbanned ${pl.username}`)
                                    : handlePlayerAction(
                                        pl.uid,
                                        { action: 'ban', durationMinutes: 1440, reason: 'Rule enforcement' },
                                        `Banned ${pl.username} 24h`,
                                      )
                                }
                                className="px-2 py-1 rounded-lg bg-[#5c1e16] text-[11px] text-[#ffd8d1] cursor-pointer"
                              >
                                {pl.bannedUntil > Date.now() ? 'Unban' : 'Ban 24h'}
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {section === 'codes' && isAdminOrOwner && (
                  <div className="space-y-4">
                    <form
                      onSubmit={handleCreateCode}
                      className="p-4 rounded-xl bg-[#261a12] border border-[#d4a145]/30 grid sm:grid-cols-3 gap-3"
                    >
                      <input
                        type="text"
                        value={codeLabel}
                        onChange={(e) => setCodeLabel(e.target.value)}
                        placeholder="Label"
                        className="px-3 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-xs text-[#f7ebd4]"
                      />
                      <input
                        type="text"
                        value={codeRaw}
                        onChange={(e) => setCodeRaw(e.target.value)}
                        placeholder="Custom code (or blank to auto-generate)"
                        className="px-3 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-xs text-[#f7ebd4]"
                      />
                      <select
                        value={codeType}
                        onChange={(e) => setCodeType(e.target.value as 'creative' | 'reward')}
                        className="px-3 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-xs text-[#f7ebd4]"
                      >
                        <option value="creative">Unlock Creative Role</option>
                        <option value="reward">Reward Currency Code</option>
                      </select>
                      <input
                        type="number"
                        min={1}
                        value={codeMaxUses}
                        onChange={(e) => setCodeMaxUses(Number(e.target.value))}
                        placeholder="Max uses"
                        className="px-3 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-xs text-[#f7ebd4]"
                      />
                      <input
                        type="number"
                        min={0}
                        value={codeCrowns}
                        onChange={(e) => setCodeCrowns(Number(e.target.value))}
                        placeholder="Bonus Crowns"
                        className="px-3 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-xs text-[#f7ebd4]"
                      />
                      <div className="flex gap-2">
                        <input
                          type="number"
                          min={0}
                          value={codeGems}
                          onChange={(e) => setCodeGems(Number(e.target.value))}
                          placeholder="Gems"
                          className="w-24 px-3 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-xs text-[#f7ebd4]"
                        />
                        <button
                          type="submit"
                          className="flex-1 px-4 py-2 rounded-lg bg-[#e2a944] text-[#1c130d] text-xs font-bold cursor-pointer"
                        >
                          Generate Code
                        </button>
                      </div>
                    </form>

                    {createdPlainCode && (
                      <div className="p-3 rounded-xl bg-[#1f331c] border border-[#72c455] text-xs text-[#d6fad0] flex items-center justify-between">
                        <span>
                          One-time plaintext code: <strong className="font-mono text-sm">{createdPlainCode}</strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => navigator.clipboard?.writeText(createdPlainCode)}
                          className="px-2.5 py-1 rounded bg-[#2d4d28] font-bold cursor-pointer"
                        >
                          Copy
                        </button>
                      </div>
                    )}

                    <div className="space-y-2">
                      {data.codes.map((c) => (
                        <div
                          key={c.id}
                          className="p-3 rounded-xl bg-[#261a12] border border-[#d4a145]/25 flex items-center justify-between text-xs"
                        >
                          <div>
                            <div className="font-bold text-[#f7ebd4]">
                              {c.label} · {c.type.toUpperCase()} {c.revoked ? '(REVOKED)' : ''}
                            </div>
                            <div className="text-[#cbb99b]">
                              Uses: {c.uses}/{c.maxUses} · +{c.rewardCrowns} Crowns / +{c.rewardGems} Gems
                            </div>
                          </div>
                          {!c.revoked && (
                            <button
                              type="button"
                              onClick={() => handleRevokeCode(c.id)}
                              className="px-3 py-1 rounded-lg bg-[#5c1e16] text-[#ffd8d1] font-bold cursor-pointer"
                            >
                              Revoke
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {section === 'events' && isAdminOrOwner && (
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-gradient-to-r from-[#2c1510] to-[#21150f] border border-[#e05845]/50 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="font-display font-bold text-sm text-[#ffe3cf]">
                            The Ember Eclipse — Preview &amp; Fast-Forward
                          </div>
                          <div className="text-[11px] text-[#cbb99b]">
                            Jump server simulation time to test Chapters 1–4, the 3-day Grace Period, or Past archive (closes Eclipse shop).
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(
                          [
                            { preset: 'week1', label: 'Week 1 (Ch 1)' },
                            { preset: 'week2', label: 'Week 2 (Ch 2)' },
                            { preset: 'week3', label: 'Week 3 (Ch 3)' },
                            { preset: 'week4', label: 'Week 4 Titan Boss' },
                            { preset: 'grace', label: 'End → 3-Day Grace' },
                            { preset: 'past', label: 'End → Past (Shop Closed)' },
                            { preset: 'reset', label: 'Reset Clock' },
                          ] as const
                        ).map((btn) => (
                          <button
                            key={btn.preset}
                            type="button"
                            onClick={async () => {
                              const res = await apiFetch('/api/admin/events/fast-forward', {
                                method: 'POST',
                                body: JSON.stringify({ preset: btn.preset }),
                              });
                              if (res.ok) {
                                flash(`Fast-forwarded Ember Eclipse to "${btn.label}".`);
                                await loadOverview();
                                await onRefreshBootstrap();
                              } else {
                                setErr(res.error || 'Could not fast-forward event.');
                              }
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#382118] hover:bg-[#522e20] border border-[#e05845]/40 text-xs font-semibold text-[#ffe0cc] cursor-pointer"
                          >
                            {btn.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <form
                      onSubmit={handleCreateEvent}
                      className="p-4 rounded-xl bg-[#261a12] border border-[#d4a145]/30 grid sm:grid-cols-2 gap-3"
                    >
                      <input
                        type="text"
                        value={evTitle}
                        onChange={(e) => setEvTitle(e.target.value)}
                        placeholder="Event title"
                        className="px-3 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-xs text-[#f7ebd4]"
                      />
                      <select
                        value={evStatus}
                        onChange={(e) => setEvStatus(e.target.value as 'live' | 'upcoming' | 'past')}
                        className="px-3 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-xs text-[#f7ebd4]"
                      >
                        <option value="live">Live Now</option>
                        <option value="upcoming">Coming Soon</option>
                        <option value="past">Past</option>
                      </select>
                      <input
                        type="text"
                        value={evDesc}
                        onChange={(e) => setEvDesc(e.target.value)}
                        placeholder="Description & challenge goal"
                        className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-xs text-[#f7ebd4]"
                      />
                      <div className="flex gap-2">
                        <input
                          type="number"
                          value={evGoal}
                          onChange={(e) => setEvGoal(Number(e.target.value))}
                          className="w-24 px-2 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-xs text-[#f7ebd4]"
                          title="Goal"
                        />
                        <input
                          type="number"
                          value={evCrowns}
                          onChange={(e) => setEvCrowns(Number(e.target.value))}
                          className="w-24 px-2 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-xs text-[#f7ebd4]"
                          title="Crowns"
                        />
                        <input
                          type="number"
                          value={evGems}
                          onChange={(e) => setEvGems(Number(e.target.value))}
                          className="w-20 px-2 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-xs text-[#f7ebd4]"
                          title="Gems"
                        />
                      </div>
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-lg bg-[#e2a944] text-[#1c130d] text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" /> Publish Event
                      </button>
                    </form>

                    <div className="space-y-2">
                      {data.events.map((ev) => (
                        <div
                          key={ev.id}
                          className="p-3 rounded-xl bg-[#261a12] border border-[#d4a145]/25 flex items-center justify-between text-xs"
                        >
                          <div>
                            <div className="font-bold text-[#f7ebd4]">
                              {ev.title} · <span className="uppercase text-[#f0c265]">{ev.status}</span>
                            </div>
                            <div className="text-[#cbb99b]">
                              {ev.description} · Goal {ev.targetGoal} · +{ev.rewardCrowns}C / +{ev.rewardGems}G
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteEvent(ev)}
                            className="p-1.5 rounded bg-[#4d1e18] text-[#ffd8d1] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {section === 'store' && isAdminOrOwner && (
                  <div className="space-y-4">
                    <form
                      onSubmit={handleCreateStoreItem}
                      className="p-4 rounded-xl bg-[#261a12] border border-[#d4a145]/30 grid sm:grid-cols-5 gap-2"
                    >
                      <input
                        type="text"
                        value={itemName}
                        onChange={(e) => setItemName(e.target.value)}
                        placeholder="Cosmetic name"
                        className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-xs text-[#f7ebd4]"
                      />
                      <select
                        value={itemCategory}
                        onChange={(e) => setItemCategory(e.target.value as ServerStoreItem['category'])}
                        className="px-2 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-xs text-[#f7ebd4]"
                      >
                        <option value="buildings">Buildings</option>
                        <option value="banners">Banners</option>
                        <option value="effects">Effects</option>
                        <option value="characters">Characters</option>
                      </select>
                      <div className="flex gap-1">
                        <input
                          type="number"
                          value={itemPrice}
                          onChange={(e) => setItemPrice(Number(e.target.value))}
                          className="w-20 px-2 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-xs text-[#f7ebd4]"
                        />
                        <select
                          value={itemCurrency}
                          onChange={(e) => setItemCurrency(e.target.value as 'crowns' | 'gems')}
                          className="px-2 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-xs text-[#f7ebd4]"
                        >
                          <option value="crowns">Crowns</option>
                          <option value="gems">Gems</option>
                        </select>
                      </div>
                      <button
                        type="submit"
                        className="px-3 py-2 rounded-lg bg-[#e2a944] text-[#1c130d] text-xs font-bold cursor-pointer"
                      >
                        Add Item
                      </button>
                    </form>

                    <div className="grid sm:grid-cols-2 gap-2">
                      {data.storeItems.map((it) => (
                        <div
                          key={it.id}
                          className="p-3 rounded-xl bg-[#261a12] border border-[#d4a145]/25 flex items-center justify-between text-xs"
                        >
                          <div>
                            <div className="font-bold text-[#f7ebd4]">{it.name}</div>
                            <div className="text-[#cbb99b]">
                              {it.category} · {it.price} {it.currency}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleToggleItemActive(it)}
                            className={`px-2.5 py-1 rounded font-bold cursor-pointer ${
                              it.active ? 'bg-[#2a4a24] text-[#c7f5bd]' : 'bg-[#4d1e18] text-[#ffd8d1]'
                            }`}
                          >
                            {it.active ? 'Active' : 'Hidden'}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {section === 'seasons' && isAdminOrOwner && (
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-[#261a12] border border-[#d4a145]/30 space-y-3">
                      <h3 className="font-display font-bold text-base text-[#f7ebd4]">
                        Season {data.seasonNumber} Management
                      </h3>
                      <p className="text-xs text-[#cbb99b]">
                        Starting a new season awards top 3 players bonus Crowns &amp; Gems, adds a Top #1-3 badge to their profiles, and soft-resets Rank Points to 25%.
                      </p>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await apiFetch('/api/admin/season', {
                            method: 'POST',
                            body: JSON.stringify({ action: 'new_season' }),
                          });
                          if (res.ok) {
                            flash('New competitive season started!');
                            await loadOverview();
                            await onRefreshBootstrap();
                          }
                        }}
                        className="px-4 py-2 rounded-xl bg-[#e2a944] text-[#1c130d] text-xs font-bold cursor-pointer"
                      >
                        Roll Over to Next Season
                      </button>
                    </div>

                    <div className="p-4 rounded-xl bg-[#261a12] border border-[#d4a145]/30 space-y-3">
                      <h3 className="font-display font-bold text-base text-[#f7ebd4]">
                        60-Day Season Pass Controls
                      </h3>
                      <p className="text-xs text-[#cbb99b]">
                        Test Pass tiers or launch a fresh 60-day Season Pass cycle across the realm.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await apiFetch<{ ok: boolean; player?: ServerPlayerState }>(
                              '/api/admin/pass',
                              { method: 'POST', body: JSON.stringify({ action: 'grant_xp', xp: 240 }) },
                            );
                            if (res.ok) {
                              if (res.player) onPlayerUpdated(res.player);
                              flash('Granted +240 Season Pass XP to your account.');
                              await loadOverview();
                              await onRefreshBootstrap();
                            }
                          }}
                          className="px-4 py-2 rounded-xl bg-[#382919] hover:bg-[#4a3622] border border-[#d4a145]/40 text-[#f4d06f] text-xs font-bold cursor-pointer"
                        >
                          Grant +240 Pass XP (Test)
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await apiFetch('/api/admin/pass', {
                              method: 'POST',
                              body: JSON.stringify({ action: 'new_pass' }),
                            });
                            if (res.ok) {
                              flash('Started a new 60-day Season Pass!');
                              await loadOverview();
                              await onRefreshBootstrap();
                            }
                          }}
                          className="px-4 py-2 rounded-xl bg-[#5c361a] hover:bg-[#734522] border border-[#d4a145]/40 text-[#ffe1a3] text-xs font-bold cursor-pointer"
                        >
                          Start New 60d Pass
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {section === 'moderation' && (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#f0c265]">
                        Player Reports Queue
                      </h3>
                      {data.reports.length === 0 ? (
                        <div className="p-4 rounded-xl bg-[#261a12] text-xs text-[#cbb99b]">
                          No player reports in the queue.
                        </div>
                      ) : (
                        data.reports.map((rep) => (
                          <div
                            key={rep.id}
                            className="p-3 rounded-xl bg-[#261a12] border border-[#d4a145]/25 flex items-center justify-between gap-3 text-xs"
                          >
                            <div>
                              <div className="font-bold text-[#f7ebd4]">
                                [{rep.status.toUpperCase()}] {rep.targetType} · {rep.reason}
                              </div>
                              <div className="text-[#cbb99b]">
                                Target: {rep.targetId} · {rep.detail}
                              </div>
                            </div>
                            {rep.status === 'open' && (
                              <button
                                type="button"
                                onClick={async () => {
                                  await apiFetch('/api/admin/moderate', {
                                    method: 'POST',
                                    body: JSON.stringify({ reportId: rep.id, resolutionNote: 'Reviewed by staff' }),
                                  });
                                  flash('Report marked resolved.');
                                  await loadOverview();
                                }}
                                className="px-3 py-1.5 rounded-lg bg-[#2f4d28] text-[#cff7c5] font-bold flex items-center gap-1 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" /> Resolve
                              </button>
                            )}
                          </div>
                        ))
                      )}
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#f0c265]">
                        Community Photo Moderation
                      </h3>
                      {(!data.photoFeed || data.photoFeed.length === 0) ? (
                        <div className="p-4 rounded-xl bg-[#261a12] text-xs text-[#cbb99b]">
                          No community photos submitted yet.
                        </div>
                      ) : (
                        data.photoFeed.map((ph) => (
                          <div
                            key={ph.id}
                            className="p-3 rounded-xl bg-[#261a12] border border-[#d4a145]/25 flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="font-bold text-[#f7ebd4]">
                                {ph.authorName} · {ph.hidden ? 'HIDDEN' : 'VISIBLE'} · {ph.likes} likes
                              </div>
                              <div className="text-[#cbb99b] truncate">{ph.caption}</div>
                            </div>
                            <button
                              type="button"
                              onClick={async () => {
                                await apiFetch('/api/admin/photos/moderate', {
                                  method: 'POST',
                                  body: JSON.stringify({ photoId: ph.id, hidden: !ph.hidden }),
                                });
                                flash(ph.hidden ? 'Photo restored.' : 'Photo hidden from feed.');
                                await loadOverview();
                                await onRefreshBootstrap();
                              }}
                              className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                                ph.hidden
                                  ? 'bg-[#2f4d28] text-[#cff7c5]'
                                  : 'bg-[#5c1e16] text-[#ffd8d1]'
                              }`}
                            >
                              {ph.hidden ? 'Restore' : 'Hide Photo'}
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {section === 'announcements' && isAdminOrOwner && (
                  <div className="space-y-4">
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const res = await apiFetch('/api/admin/announcement', {
                          method: 'POST',
                          body: JSON.stringify({ title: annTitle, body: annBody }),
                        });
                        if (res.ok) {
                          setAnnTitle('');
                          setAnnBody('');
                          flash('Announcement broadcast to Game Hub ticker.');
                          await loadOverview();
                          await onRefreshBootstrap();
                        }
                      }}
                      className="p-4 rounded-xl bg-[#261a12] border border-[#d4a145]/30 space-y-2"
                    >
                      <input
                        type="text"
                        value={annTitle}
                        onChange={(e) => setAnnTitle(e.target.value)}
                        placeholder="Announcement headline"
                        className="w-full px-3 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-xs text-[#f7ebd4]"
                      />
                      <textarea
                        rows={2}
                        value={annBody}
                        onChange={(e) => setAnnBody(e.target.value)}
                        placeholder="Short announcement body..."
                        className="w-full px-3 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-xs text-[#f7ebd4]"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-lg bg-[#e2a944] text-[#1c130d] text-xs font-bold cursor-pointer"
                      >
                        Publish Announcement
                      </button>
                    </form>

                    <div className="space-y-2">
                      {data.announcements.map((a) => (
                        <div key={a.id} className="p-3 rounded-xl bg-[#261a12] border border-[#d4a145]/25 text-xs">
                          <div className="font-bold text-[#f0c265]">{a.title}</div>
                          <div className="text-[#cbb99b]">{a.body}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {section === 'balance' && isAdminOrOwner && (
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-[#261a12] border border-[#d4a145]/30 space-y-3">
                      <h3 className="font-bold text-sm text-[#f7ebd4]">Live Gameplay Balance Multipliers</h3>
                      {(
                        [
                          ['gatherMultiplier', 'Gather Rate Multiplier'],
                          ['unitDamageMultiplier', 'Player Unit Damage Multiplier'],
                          ['raidIntervalMultiplier', 'Raid Cooldown Multiplier'],
                          ['buildSpeedMultiplier', 'Build Speed Multiplier'],
                        ] as const
                      ).map(([k, label]) => (
                        <label key={k} className="block text-xs text-[#cbb99b]">
                          <div className="flex justify-between mb-1">
                            <span>{label}</span>
                            <span className="font-bold text-[#f0c265]">{balDraft[k]}×</span>
                          </div>
                          <input
                            type="range"
                            min={0.5}
                            max={3}
                            step={0.25}
                            value={balDraft[k]}
                            onChange={(e) => setBalDraft((b) => ({ ...b, [k]: Number(e.target.value) }))}
                            className="w-full accent-[#e2a944]"
                          />
                        </label>
                      ))}
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await apiFetch('/api/admin/balance', {
                            method: 'POST',
                            body: JSON.stringify(balDraft),
                          });
                          if (res.ok) {
                            flash('Balance multipliers saved and live.');
                            await onRefreshBootstrap();
                          }
                        }}
                        className="px-4 py-2 rounded-lg bg-[#e2a944] text-[#1c130d] text-xs font-bold cursor-pointer"
                      >
                        Apply Balance Tuning
                      </button>
                    </div>

                    <div className="p-4 rounded-xl bg-[#261a12] border border-[#d4a145]/30 space-y-3">
                      <h3 className="font-bold text-sm text-[#f7ebd4]">System Feature Toggles</h3>
                      {(
                        [
                          ['chatEnabled', 'Global & Group Chat Enabled'],
                          ['storeEnabled', 'Royal Store Purchases Enabled'],
                          ['spectatingEnabled', 'Live Spectating & Visits Enabled'],
                          ['maintenanceMode', 'Maintenance Banner Mode'],
                        ] as const
                      ).map(([k, label]) => (
                        <label key={k} className="flex items-center justify-between text-xs text-[#f4ebd9] cursor-pointer">
                          <span>{label}</span>
                          <input
                            type="checkbox"
                            checked={sysDraft[k]}
                            onChange={(e) => setSysDraft((s) => ({ ...s, [k]: e.target.checked }))}
                            className="accent-[#e2a944] w-4 h-4"
                          />
                        </label>
                      ))}
                      <input
                        type="text"
                        value={sysDraft.maintenanceMessage}
                        onChange={(e) => setSysDraft((s) => ({ ...s, maintenanceMessage: e.target.value }))}
                        placeholder="Maintenance message"
                        className="w-full px-3 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-xs text-[#f7ebd4]"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await apiFetch('/api/admin/system', {
                            method: 'POST',
                            body: JSON.stringify(sysDraft),
                          });
                          if (res.ok) {
                            flash('System toggles updated.');
                            await onRefreshBootstrap();
                          }
                        }}
                        className="px-4 py-2 rounded-lg bg-[#e2a944] text-[#1c130d] text-xs font-bold cursor-pointer"
                      >
                        Save System Flags
                      </button>
                    </div>
                  </div>
                )}

                {section === 'audit' && (
                  <div className="space-y-3">
                    {isAdminOrOwner && (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={handleExportSnapshot}
                          className="px-3.5 py-2 rounded-xl bg-[#32231a] hover:bg-[#473225] border border-[#d4a145]/35 text-xs font-bold text-[#f0c265] flex items-center gap-1.5 cursor-pointer"
                        >
                          <Download className="w-4 h-4" /> Export Server Snapshot (JSON)
                        </button>
                      </div>
                    )}
                    <div className="space-y-1.5">
                      {data.auditLogs.map((log) => (
                        <div
                          key={log.id}
                          className="p-2.5 rounded-lg bg-[#261a12] border border-[#d4a145]/20 text-[11px] flex flex-wrap items-center justify-between gap-2"
                        >
                          <div>
                            <span className="font-bold text-[#f0c265]">{log.action}</span>{' '}
                            <span className="text-[#f7ebd4]">by {log.actorName} ({log.actorRole})</span>
                            <div className="text-[#cbb99b]">{log.summary}</div>
                          </div>
                          <span className="text-[#9e8d74]">{new Date(log.at).toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {section === 'catalog_contest' && (
                  <div className="space-y-4">
                    {/* Weekly Castle Contest Controls */}
                    {isAdminOrOwner && (
                      <div className="p-4 rounded-xl bg-[#261a12] border border-[#d4a145]/30 space-y-2.5">
                        <h3 className="font-bold text-sm text-[#f7ebd4] flex items-center gap-2">
                          <Trophy className="w-4 h-4 text-[#f0c265]" /> Weekly Castle Contest ({data.castleContest?.weekKey || 'Active'})
                        </h3>
                        <div className="grid sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={contestThemeDraft}
                            onChange={(e) => setContestThemeDraft(e.target.value)}
                            placeholder="Weekly Theme (e.g. Obsidian Citadels)"
                            className="px-3 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-xs text-[#f7ebd4]"
                          />
                          <input
                            type="text"
                            value={contestDescDraft}
                            onChange={(e) => setContestDescDraft(e.target.value)}
                            placeholder="Theme prompt for builders..."
                            className="px-3 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-xs text-[#f7ebd4]"
                          />
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await apiFetch('/api/admin/contest', {
                                method: 'POST',
                                body: JSON.stringify({
                                  action: 'update_theme',
                                  theme: contestThemeDraft,
                                  themeDescription: contestDescDraft,
                                }),
                              });
                              if (res.ok) {
                                flash('Updated Weekly Castle Contest theme!');
                                await loadOverview();
                                await onRefreshBootstrap();
                              }
                            }}
                            className="px-3.5 py-2 rounded-lg bg-[#e2a944] text-[#1c130d] text-xs font-bold cursor-pointer"
                          >
                            Save Theme
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await apiFetch('/api/admin/contest', {
                                method: 'POST',
                                body: JSON.stringify({
                                  action: 'award_and_rotate',
                                  theme: contestThemeDraft,
                                  themeDescription: contestDescDraft,
                                }),
                              });
                              if (res.ok) {
                                flash('Awarded Weekly Winner (+400C, +20G & Architect Badge) and rotated to next week!');
                                await loadOverview();
                                await onRefreshBootstrap();
                              }
                            }}
                            className="px-3.5 py-2 rounded-lg bg-[#2f5732] hover:bg-[#3b6e3f] text-[#d3ffd6] text-xs font-bold cursor-pointer"
                          >
                            Award Top Vote &amp; Rotate Week
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Live Data-Driven Catalog Overrides */}
                    {isAdminOrOwner && (
                      <div className="p-4 rounded-xl bg-[#261a12] border border-[#d4a145]/30 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="font-bold text-sm text-[#f7ebd4]">
                            Live Catalog Table Editor (Buildings, Units &amp; Heroes)
                          </h3>
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await apiFetch('/api/admin/catalog-overrides', {
                                method: 'POST',
                                body: JSON.stringify({ action: 'reset' }),
                              });
                              if (res.ok) {
                                flash('Reset all data-table overrides to default values.');
                                await loadOverview();
                                await onRefreshBootstrap();
                              }
                            }}
                            className="px-3 py-1 rounded-lg bg-[#5c1e16] text-[#ffd8d1] text-[11px] font-bold cursor-pointer"
                          >
                            Reset All Overrides
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {(
                            [
                              { id: 'building', label: `Buildings (${getAllBuildingDefs().length})` },
                              { id: 'unit', label: `Units (${getAllUnitDefs().length})` },
                              { id: 'hero', label: `Heroes (${getAllHeroDefs().length})` },
                            ] as const
                          ).map((ct) => (
                            <button
                              key={ct.id}
                              type="button"
                              onClick={() => {
                                setCatTab(ct.id);
                                if (ct.id === 'building') {
                                  const b = getAllBuildingDefs()[0];
                                  setCatTargetId(b.id);
                                  setCatNameDraft(b.name);
                                  setCatNumA(b.buildTime);
                                  setCatNumB(b.unlockRequirement.minEmpireLevel);
                                } else if (ct.id === 'unit') {
                                  const u = getAllUnitDefs()[0];
                                  setCatTargetId(u.id);
                                  setCatNameDraft(u.name);
                                  setCatNumA(u.stats.hp);
                                  setCatNumB(u.stats.damage);
                                } else {
                                  const h = getAllHeroDefs()[0];
                                  setCatTargetId(h.id);
                                  setCatNameDraft(h.name);
                                  setCatNumA(h.baseHp);
                                  setCatNumB(h.baseAttack);
                                }
                              }}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                                catTab === ct.id ? 'bg-[#e2a944] text-[#1c130d]' : 'bg-[#140d09] text-[#f4ebd9]'
                              }`}
                            >
                              {ct.label}
                            </button>
                          ))}
                        </div>

                        <div className="grid sm:grid-cols-3 gap-2 text-xs">
                          <select
                            value={catTargetId}
                            onChange={(e) => {
                              const id = e.target.value;
                              setCatTargetId(id);
                              if (catTab === 'building') {
                                const b = getAllBuildingDefs().find((x) => x.id === id);
                                if (b) {
                                  setCatNameDraft(b.name);
                                  setCatNumA(b.buildTime);
                                  setCatNumB(b.unlockRequirement.minEmpireLevel);
                                }
                              } else if (catTab === 'unit') {
                                const u = getAllUnitDefs().find((x) => x.id === id);
                                if (u) {
                                  setCatNameDraft(u.name);
                                  setCatNumA(u.stats.hp);
                                  setCatNumB(u.stats.damage);
                                }
                              } else {
                                const h = getAllHeroDefs().find((x) => x.id === id);
                                if (h) {
                                  setCatNameDraft(h.name);
                                  setCatNumA(h.baseHp);
                                  setCatNumB(h.baseAttack);
                                }
                              }
                            }}
                            className="px-2.5 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-[#f7ebd4]"
                          >
                            {catTab === 'building' &&
                              getAllBuildingDefs().map((b) => (
                                <option key={b.id} value={b.id}>
                                  {b.name} ({b.category})
                                </option>
                              ))}
                            {catTab === 'unit' &&
                              getAllUnitDefs().map((u) => (
                                <option key={u.id} value={u.id}>
                                  {u.name} ({u.category})
                                </option>
                              ))}
                            {catTab === 'hero' &&
                              getAllHeroDefs().map((h) => (
                                <option key={h.id} value={h.id}>
                                  {h.name}
                                </option>
                              ))}
                          </select>
                          <input
                            type="text"
                            value={catNameDraft}
                            onChange={(e) => setCatNameDraft(e.target.value)}
                            placeholder="Display Name Override"
                            className="px-2.5 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-[#f7ebd4]"
                          />
                          <div className="flex gap-2">
                            <input
                              type="number"
                              value={catNumA}
                              onChange={(e) => setCatNumA(Number(e.target.value))}
                              placeholder={catTab === 'building' ? 'Build Sec' : 'HP'}
                              title={catTab === 'building' ? 'Build Time (s)' : 'Hit Points'}
                              className="w-1/2 px-2 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-[#f7ebd4]"
                            />
                            <input
                              type="number"
                              value={catNumB}
                              onChange={(e) => setCatNumB(Number(e.target.value))}
                              placeholder={catTab === 'building' ? 'Min Lv' : 'Damage'}
                              title={catTab === 'building' ? 'Min Empire Level' : 'Attack Damage'}
                              className="w-1/2 px-2 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-[#f7ebd4]"
                            />
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={async () => {
                            const cur: AdminCatalogOverrides = data.catalogOverrides
                              ? JSON.parse(JSON.stringify(data.catalogOverrides))
                              : { buildings: {}, units: {}, heroes: {}, policies: {} };
                            if (catTab === 'building') {
                              cur.buildings[catTargetId] = {
                                ...(catNameDraft ? { name: catNameDraft } : {}),
                                ...(catNumA > 0 ? { buildTime: catNumA } : {}),
                                ...(catNumB >= 1 ? { minEmpireLevel: Math.min(10, catNumB) } : {}),
                              };
                            } else if (catTab === 'unit') {
                              cur.units[catTargetId] = {
                                ...(catNameDraft ? { name: catNameDraft } : {}),
                                ...(catNumA > 0 ? { hp: catNumA } : {}),
                                ...(catNumB > 0 ? { damage: catNumB } : {}),
                              };
                            } else {
                              cur.heroes[catTargetId] = {
                                ...(catNameDraft ? { name: catNameDraft } : {}),
                                ...(catNumA > 0 ? { baseHp: catNumA } : {}),
                                ...(catNumB > 0 ? { baseAttack: catNumB } : {}),
                              };
                            }
                            const res = await apiFetch('/api/admin/catalog-overrides', {
                              method: 'POST',
                              body: JSON.stringify({ action: 'save', overrides: cur }),
                            });
                            if (res.ok) {
                              flash(`Saved live override for "${catTargetId}" without redeploy!`);
                              await loadOverview();
                              await onRefreshBootstrap();
                            }
                          }}
                          className="px-4 py-2 rounded-lg bg-[#e2a944] text-[#1c130d] text-xs font-bold cursor-pointer"
                        >
                          Save Live Catalog Override
                        </button>
                      </div>
                    )}

                    {/* Castle Gallery Moderation */}
                    <div className="p-4 rounded-xl bg-[#261a12] border border-[#d4a145]/30 space-y-2">
                      <h3 className="font-bold text-sm text-[#f7ebd4]">
                        Castle Gallery Moderation ({data.castleGallery?.length ?? 0})
                      </h3>
                      <div className="space-y-1.5 max-h-56 overflow-y-auto wood-scroll">
                        {(data.castleGallery || []).map((cg) => (
                          <div
                            key={cg.id}
                            className="p-2.5 rounded-lg bg-[#18110c] border border-[#d4a145]/20 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="font-bold text-[#f7ebd4] truncate">
                                {cg.title} · {cg.hidden ? 'HIDDEN' : 'VISIBLE'} · {cg.contestVotes?.length ?? 0} votes
                              </div>
                              <div className="text-[#cbb99b]">
                                by {cg.authorName} · {cg.pieceCount} pcs · Def {cg.defenseScore}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={async () => {
                                  await apiFetch('/api/admin/castle-gallery/moderate', {
                                    method: 'POST',
                                    body: JSON.stringify({ castleId: cg.id, hidden: !cg.hidden }),
                                  });
                                  flash(cg.hidden ? 'Castle restored to Gallery.' : 'Castle hidden from Gallery.');
                                  await loadOverview();
                                  await onRefreshBootstrap();
                                }}
                                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                                  cg.hidden ? 'bg-[#2f4d28] text-[#cff7c5]' : 'bg-[#6b481b] text-[#ffe1aa]'
                                }`}
                              >
                                {cg.hidden ? 'Restore' : 'Hide'}
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await apiFetch('/api/admin/castle-gallery/moderate', {
                                    method: 'POST',
                                    body: JSON.stringify({ castleId: cg.id, remove: true }),
                                  });
                                  flash('Removed castle from Gallery.');
                                  await loadOverview();
                                  await onRefreshBootstrap();
                                }}
                                className="px-2.5 py-1 rounded-lg bg-[#5c1e16] text-[#ffd8d1] font-bold cursor-pointer"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
