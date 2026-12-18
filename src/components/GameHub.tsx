import React, { useEffect, useRef, useState } from 'react';
import { ECLIPSE_EVENT_ID, getEventTimingState } from '../game/eclipseConfig';
import {
  Award,
  Bell,
  BookOpen,
  Calendar,
  Castle,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cloud,
  Coins,
  Compass,
  Crown,
  Download,
  Flame,
  Gem,
  Gift,
  Globe,
  Hammer,
  HelpCircle,
  KeyRound,
  Menu,
  Palette,
  PawPrint,
  Play,
  ScrollText,
  Settings,
  Shield,
  ShoppingBag,
  Sparkles,
  Ticket,
  Trophy,
  User,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import { EmberthroneCrest } from './Icons';
import { RankBadgeSvg } from './RankBadgeSvg';
import { PWAInstallButton } from './PWAInstallBanner';
import {
  CharacterConfig,
  computeRankBadge,
  DAILY_CALENDAR_REWARDS,
  HUB_THEMES,
  HubThemeId,
  TERRAIN_STYLE_PRESETS,
} from '../game/platformConfig';
import type { LocalWorldMeta } from '../game/save';
import type { ServerBootstrapData, ServerPlayerState } from '../services/api';
import type { PublicProfile } from '../services/cloudSync';

export type HubSection =
  | 'worlds'
  | 'castle_builder'
  | 'realm_hub'
  | 'community'
  | 'groups'
  | 'events'
  | 'pass'
  | 'quests'
  | 'store'
  | 'characters'
  | 'companions'
  | 'achievements'
  | 'codex'
  | 'ranks'
  | 'settings'
  | 'creative'
  | 'admin';

export interface HubFriendItem {
  friendUid: string;
  friendName: string;
}

interface GameHubProps {
  activeWorldMeta: LocalWorldMeta | null;
  activeCharacter?: CharacterConfig | null;
  lastSavedAt: number;
  isSignedIn: boolean;
  firebaseAvailable: boolean;
  publicProfile: PublicProfile | null;
  serverPlayer: ServerPlayerState | null;
  bootstrap: ServerBootstrapData | null;
  friends?: HubFriendItem[];
  unreadNotifications: number;
  onContinue: () => void;
  onOpenSection: (section: HubSection) => void;
  onOpenAuth: () => void;
  onOpenDownload: () => void;
  onOpenNotifications: () => void;
  onOpenLegend?: () => void;
}

const HUB_THEME_STORAGE_KEY = 'emberthrone_hub_theme_v1';
const DAILY_CHEST_STORAGE_KEY = 'emberthrone_daily_chest_v1';

function loadSavedHubTheme(): HubThemeId {
  try {
    const raw = localStorage.getItem(HUB_THEME_STORAGE_KEY) as HubThemeId | null;
    if (raw && HUB_THEMES[raw]) return raw;
  } catch {
    // ignore storage errors
  }
  return 'royal';
}

function getTodayStamp(): string {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function loadDailyChestState(): { lastDate: string; streak: number } {
  try {
    const raw = localStorage.getItem(DAILY_CHEST_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { lastDate?: string; streak?: number };
      return {
        lastDate: String(parsed.lastDate || ''),
        streak: Number(parsed.streak || 0),
      };
    }
  } catch {
    // ignore
  }
  return { lastDate: '', streak: 0 };
}

function formatPlayTime(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

function formatCountdown(targetMs: number, nowMs: number): string {
  const diff = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  const d = Math.floor(diff / 86400);
  const h = Math.floor((diff % 86400) / 3600);
  const m = Math.floor((diff % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  return `${h}h ${m}m`;
}

export const GameHub: React.FC<GameHubProps> = ({
  activeWorldMeta,
  activeCharacter,
  isSignedIn,
  firebaseAvailable,
  publicProfile,
  serverPlayer,
  bootstrap,
  friends = [],
  unreadNotifications,
  onContinue,
  onOpenSection,
  onOpenAuth,
  onOpenDownload,
  onOpenNotifications,
  onOpenLegend,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [tickerIdx, setTickerIdx] = useState(0);
  const [bannerIdx, setBannerIdx] = useState(0);
  const [hubThemeId, setHubThemeId] = useState<HubThemeId>(() => loadSavedHubTheme());
  const [dailyChest, setDailyChest] = useState(() => loadDailyChestState());
  const [chestFeedback, setChestFeedback] = useState('');

  const anchorPerfRef = useRef(typeof performance !== 'undefined' ? performance.now() : 0);
  const anchorServerRef = useRef(bootstrap?.serverNowMs ?? Date.now());
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    anchorPerfRef.current = typeof performance !== 'undefined' ? performance.now() : 0;
    anchorServerRef.current = bootstrap?.serverNowMs ?? Date.now();
    setElapsedMs(0);
  }, [bootstrap?.serverNowMs]);

  useEffect(() => {
    const id = window.setInterval(() => {
      const nowP = typeof performance !== 'undefined' ? performance.now() : 0;
      setElapsedMs(Math.max(0, nowP - anchorPerfRef.current));
      setTickerIdx((prev) => prev + 1);
      setBannerIdx((prev) => (prev + 1) % 4);
    }, 6000);
    return () => window.clearInterval(id);
  }, []);

  const theme = HUB_THEMES[hubThemeId];
  const handleChangeTheme = (id: HubThemeId) => {
    setHubThemeId(id);
    try {
      localStorage.setItem(HUB_THEME_STORAGE_KEY, id);
    } catch {
      // ignore
    }
  };

  const today = getTodayStamp();
  const canClaimChest = dailyChest.lastDate !== today;
  const nextChestDay = (dailyChest.streak % 7) + 1;
  const nextChestReward = DAILY_CALENDAR_REWARDS[nextChestDay - 1] ?? DAILY_CALENDAR_REWARDS[0];

  const handleClaimChest = () => {
    if (!canClaimChest) return;
    const next = { lastDate: today, streak: dailyChest.streak + 1 };
    setDailyChest(next);
    setChestFeedback(`+${nextChestReward.crowns} Crowns & +${nextChestReward.gems} Gems logged!`);
    try {
      localStorage.setItem(DAILY_CHEST_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    window.setTimeout(() => setChestFeedback(''), 3200);
  };

  const hasServerClock = Boolean(bootstrap?.serverNowMs);
  const nowMs = anchorServerRef.current + elapsedMs;

  const role = serverPlayer?.role ?? 'Player';
  const showCreativeNav = role === 'Owner' || role === 'Admin' || role === 'Creative' || Boolean(serverPlayer?.unlimitedMode);
  const showAdminNav = role === 'Owner' || role === 'Admin' || role === 'Moderator';

  const rp = serverPlayer?.rankPoints ?? publicProfile?.rankPoints ?? 0;
  const rankInfo = computeRankBadge(rp);
  const rankSpan = Math.max(1, (rankInfo.nextTierRp ?? rp + 200) - rankInfo.tier.minRp);
  const rankPct = rankInfo.nextTierRp
    ? Math.max(5, Math.min(100, Math.round(((rp - rankInfo.tier.minRp) / rankSpan) * 100)))
    : 100;

  const displayName = isSignedIn
    ? serverPlayer?.username || publicProfile?.username || 'Ruler'
    : 'Guest';

  const eclipseEv = bootstrap?.events.find((e) => e.id === ECLIPSE_EVENT_ID) ?? null;
  const eclipseTiming = eclipseEv ? getEventTimingState(eclipseEv, nowMs) : null;
  const nextLiveEvent = bootstrap?.events.find((e) => e.status === 'live') ?? bootstrap?.events[0] ?? null;
  const announcements = bootstrap?.announcements.filter((a) => a.active) ?? [];
  const tickerMessages: string[] = [
    ...(nextLiveEvent
      ? [
          `${nextLiveEvent.title}: ${
            !hasServerClock
              ? 'Offline demo'
              : `${nextLiveEvent.status === 'live' ? 'Ends' : 'Starts'} in ${formatCountdown(
                  nextLiveEvent.status === 'live' ? nextLiveEvent.endAtMs : nextLiveEvent.startAtMs,
                  nowMs,
                )}`
          }`,
        ]
      : ['The Ember Eclipse: Offline demo']),
    ...announcements.map((a) => `${a.title} — ${a.body}`),
    'Tip: Snap a 3D Portrait in Characters to show your custom Ruler on the Hub Profile Card!',
  ];
  const currentTicker = tickerMessages[tickerIdx % Math.max(1, tickerMessages.length)] || '';

  const eclipseTimerLabel =
    !hasServerClock || !eclipseTiming
      ? 'Offline Preview'
      : eclipseTiming.phase === 'live'
        ? `Ch ${eclipseTiming.currentChapter}/4 · ${eclipseTiming.countdown.days}d ${eclipseTiming.countdown.hours}h ${eclipseTiming.countdown.minutes}m left`
        : eclipseTiming.phase === 'grace'
          ? `Grace Claim: ${eclipseTiming.countdown.days}d ${eclipseTiming.countdown.hours}h left`
          : 'Past Event';

  const spotlightBanners: Array<{
    badge: string;
    title: string;
    subtitle: string;
    actionLabel: string;
    section: HubSection;
    accentColor: string;
    icon: React.ReactNode;
  }> = [
    {
      badge: eclipseTimerLabel,
      title: 'The Ember Eclipse',
      subtitle: 'Rally your realm, slay Ash beasts & light the Great Beacon!',
      actionLabel: 'Open Event',
      section: 'events',
      accentColor: '#ff7f4d',
      icon: <Flame className="w-4 h-4 text-[#ff7f4d]" />,
    },
    {
      badge: 'New Studio',
      title: '3D Castle Builder & Contest',
      subtitle: 'Snap 85+ towers & halls in 3D, walk inside & enter weekly showcase!',
      actionLabel: 'Build Castle',
      section: 'castle_builder',
      accentColor: '#f2c35a',
      icon: <Castle className="w-4 h-4 text-[#f2c35a]" />,
    },
    {
      badge: '100% Exact Contents',
      title: 'Royal Store & Cosmetics',
      subtitle: 'Browse capes, mounts & companions — never any random loot boxes.',
      actionLabel: 'Visit Store',
      section: 'store',
      accentColor: '#6be09a',
      icon: <ShoppingBag className="w-4 h-4 text-[#6be09a]" />,
    },
    {
      badge: '10 Tiers & Rewards',
      title: 'Kingdom Season Pass & Quests',
      subtitle: 'Complete battle and builder challenges for Crowns & Gems.',
      actionLabel: 'View Pass',
      section: 'pass',
      accentColor: '#7bc6ff',
      icon: <Ticket className="w-4 h-4 text-[#7bc6ff]" />,
    },
  ];
  const activeBanner = spotlightBanners[bannerIdx % spotlightBanners.length];

  const navItems: Array<{ id: HubSection | 'play'; label: string; icon: React.ReactNode }> = [
    { id: 'play', label: 'Play', icon: <Play className="w-4 h-4" /> },
    { id: 'worlds', label: 'My Worlds', icon: <Globe className="w-4 h-4" /> },
    { id: 'castle_builder', label: 'Castle Builder', icon: <Castle className="w-4 h-4 text-[#f2c35a]" /> },
    { id: 'realm_hub', label: 'Realm & Ports', icon: <Compass className="w-4 h-4 text-[#75d5ff]" /> },
    { id: 'events', label: 'Events', icon: <Calendar className="w-4 h-4 text-[#ff9f70]" /> },
    { id: 'pass', label: 'Season Pass', icon: <Ticket className="w-4 h-4 text-[#f0c265]" /> },
    { id: 'quests', label: 'Quests', icon: <ScrollText className="w-4 h-4 text-[#9be09c]" /> },
    { id: 'store', label: 'Store', icon: <ShoppingBag className="w-4 h-4" /> },
    { id: 'characters', label: 'Characters', icon: <User className="w-4 h-4" /> },
    { id: 'companions', label: 'Pets & Mounts', icon: <PawPrint className="w-4 h-4 text-[#ffd791]" /> },
    { id: 'achievements', label: 'Trophies', icon: <Award className="w-4 h-4 text-[#f5d27a]" /> },
    { id: 'codex', label: 'Codex', icon: <BookOpen className="w-4 h-4 text-[#8fd4f8]" /> },
    { id: 'community', label: 'Community', icon: <Users className="w-4 h-4" /> },
    { id: 'groups', label: 'Groups', icon: <Shield className="w-4 h-4" /> },
    { id: 'ranks', label: 'Ranks', icon: <Trophy className="w-4 h-4" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  if (showCreativeNav) {
    navItems.push({ id: 'creative', label: 'Creative', icon: <Wand2 className="w-4 h-4 text-[#89e8c8]" /> });
  }
  if (showAdminNav) {
    navItems.push({ id: 'admin', label: 'Admin', icon: <Crown className="w-4 h-4 text-[#ff8770]" /> });
  }

  const handleNavClick = (id: HubSection | 'play') => {
    setMobileMenuOpen(false);
    if (id === 'play') {
      onContinue();
    } else {
      onOpenSection(id);
    }
  };

  const biomeName =
    TERRAIN_STYLE_PRESETS[(activeWorldMeta?.terrainStyle as keyof typeof TERRAIN_STYLE_PRESETS) || 'green_valley']?.name ??
    'Green Valley';

  const maintenanceActive = Boolean(bootstrap?.systemFlags?.maintenanceMode);

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col justify-between pointer-events-none select-none"
      style={{
        background:
          'radial-gradient(circle at 52% 48%, rgba(20,14,10,0.0) 0%, rgba(16,12,10,0.16) 72%, rgba(12,10,8,0.4) 100%)',
      }}
    >
      {/* Top Bar: Brand + Theme Switcher + Download + Notifications + 3D Portrait Profile Card */}
      <header className="flex items-start justify-between gap-2 px-3 sm:px-6 pt-3 sm:pt-4 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-2.5 flex-wrap">
          <div
            className="flex items-center gap-2 px-3 py-1.5 sm:py-2 rounded-2xl shadow-xl shrink-0 border"
            style={{ background: theme.panelBg, borderColor: theme.borderHex }}
          >
            <EmberthroneCrest className="w-7 h-7 sm:w-9 sm:h-9 shrink-0" />
            <div>
              <h1
                className="font-display text-base sm:text-xl font-bold tracking-wide leading-none"
                style={{ color: theme.textPrimary }}
              >
                Emberthrone
              </h1>
              <div className="text-[10px] sm:text-[11px] flex items-center gap-1.5 mt-0.5" style={{ color: theme.textMuted }}>
                <span>{isSignedIn ? 'Cloud Account' : 'Casual / Guest'}</span>
                {!firebaseAvailable && (
                  <span className="px-1.5 py-0.2 rounded bg-black/35 text-[#f0c265] text-[9px] font-semibold">
                    Offline
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* 3 Hub Color Theme Picker */}
          <div
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border shadow-lg"
            style={{ background: theme.panelBg, borderColor: theme.borderHex }}
            title="Switch Home Hub Theme"
          >
            <Palette className="w-3.5 h-3.5 shrink-0" style={{ color: theme.accentTextHex }} />
            {(Object.keys(HUB_THEMES) as HubThemeId[]).map((tid) => (
              <button
                key={tid}
                type="button"
                aria-label={`Hub theme ${HUB_THEMES[tid].name}`}
                title={HUB_THEMES[tid].name}
                onClick={() => handleChangeTheme(tid)}
                className={`w-4 h-4 rounded-full border-2 cursor-pointer transition-transform ${
                  hubThemeId === tid ? 'scale-125 border-white' : 'border-white/30 opacity-75 hover:opacity-100'
                }`}
                style={{ background: HUB_THEMES[tid].swatch }}
              />
            ))}
          </div>
        </div>

        {/* Top-Right: Download / Install + PWA + Legend + Notifications + 3D Portrait Profile Card */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenDownload}
            className="px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl border border-[#61b346]/65 bg-[#1b3019]/92 hover:bg-[#244021] text-xs font-bold text-[#cbf7bc] flex items-center gap-1.5 shadow-lg cursor-pointer shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Download / Install</span>
            <span className="sm:hidden">Install</span>
          </button>
          <PWAInstallButton />
          {onOpenLegend && (
            <button
              type="button"
              onClick={onOpenLegend}
              aria-label="What does this mean"
              title="What does this mean?"
              className="p-2 sm:p-2.5 rounded-xl border shadow-lg cursor-pointer shrink-0"
              style={{ background: theme.panelBg, borderColor: theme.borderHex, color: theme.accentTextHex }}
            >
              <HelpCircle className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label="Notifications"
            className="relative p-2 sm:p-2.5 rounded-xl border shadow-lg cursor-pointer shrink-0"
            style={{ background: theme.panelBg, borderColor: theme.borderHex, color: theme.accentTextHex }}
          >
            <Bell className="w-4 h-4" />
            {unreadNotifications > 0 && (
              <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-[#e04f3e] text-[10px] font-bold text-white flex items-center justify-center">
                {unreadNotifications}
              </span>
            )}
          </button>

          {/* Profile Card with 3D Portrait & Rank Progress */}
          <button
            type="button"
            onClick={onOpenAuth}
            className="flex items-center gap-2.5 px-2.5 sm:px-3 py-1.5 rounded-2xl border shadow-xl cursor-pointer text-left shrink-0 hover:brightness-110 transition-all"
            style={{ background: theme.panelBg, borderColor: theme.borderHex }}
          >
            {activeCharacter?.portraitDataUrl ? (
              <img
                src={activeCharacter.portraitDataUrl}
                alt={displayName}
                className="w-9 h-9 rounded-full object-cover border-2 shrink-0 bg-[#1a120d]"
                style={{ borderColor: theme.accentHex }}
              />
            ) : (
              <span className="hidden sm:inline-flex">
                <RankBadgeSvg tier={rankInfo.tier} division={rankInfo.division} size={34} />
              </span>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className="text-xs sm:text-sm font-display font-bold whitespace-nowrap max-w-[96px] sm:max-w-[140px] truncate"
                  style={{ color: theme.textPrimary }}
                >
                  {displayName}
                </span>
                {isSignedIn && serverPlayer?.equippedTitle && (
                  <span
                    className="hidden sm:inline-block px-1.5 py-0.5 rounded border text-[9px] font-bold whitespace-nowrap"
                    style={{
                      background: theme.pillBg,
                      borderColor: theme.borderHex,
                      color: theme.accentTextHex,
                    }}
                  >
                    {serverPlayer.equippedTitle}
                  </span>
                )}
                {!isSignedIn && (
                  <span className="px-1.5 py-0.5 rounded bg-[#e2a944] text-[#1c130d] text-[10px] font-bold whitespace-nowrap shrink-0">
                    Sign in
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 text-[10px] sm:text-[11px] whitespace-nowrap" style={{ color: theme.textMuted }}>
                <span>
                  {rankInfo.tier.name} {rankInfo.division}
                </span>
                {isSignedIn && serverPlayer && (
                  <>
                    <span className="flex items-center gap-0.5 text-[#f4d06f] font-semibold tabular-nums">
                      <Coins className="w-3 h-3" /> {serverPlayer.goldCrowns}
                    </span>
                    <span className="flex items-center gap-0.5 text-[#ff875c] font-semibold tabular-nums">
                      <Gem className="w-3 h-3" /> {serverPlayer.emberGems}
                    </span>
                  </>
                )}
              </div>
              {/* Rank progress micro-bar */}
              <div className="w-24 sm:w-28 h-1 rounded-full bg-black/45 mt-1 overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${rankPct}%`, background: theme.accentHex }}
                />
              </div>
            </div>
          </button>
        </div>
      </header>

      {maintenanceActive && (
        <div className="mx-auto mt-2 px-4 py-1.5 rounded-xl border border-[#e05a47]/60 bg-[#4d1e18]/95 text-xs font-semibold text-[#ffd8d1] shadow-lg pointer-events-auto">
          {bootstrap?.systemFlags?.maintenanceMessage || 'Maintenance mode active: online services temporarily limited.'}
        </div>
      )}

      {/* Middle Area: Left Vertical Menu + Center Spotlight Carousel & Main Play Hub */}
      <div className="flex-1 flex items-center justify-between px-3 sm:px-6 my-2 min-h-0 gap-4">
        {/* Left Vertical Dock (Desktop) */}
        <nav
          aria-label="Hub Menu"
          className="hidden md:flex flex-col gap-1 w-48 p-2 rounded-2xl border shadow-[0_18px_48px_rgba(0,0,0,0.65)] pointer-events-auto max-h-[70vh] overflow-y-auto wood-scroll"
          style={{ background: theme.panelBg, borderColor: theme.borderHex }}
        >
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                item.id === 'play'
                  ? 'font-display font-bold text-sm shadow-md'
                  : 'hover:brightness-125'
              }`}
              style={
                item.id === 'play'
                  ? { background: theme.ctaBg, color: theme.ctaText }
                  : { color: theme.textPrimary }
              }
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        {/* Center Hero Column: Rotating Spotlight Carousel + Two Sign-in Choices / Play Card + Quick Tiles */}
        <div className="mx-auto md:mr-auto md:ml-6 lg:ml-14 pointer-events-auto w-full max-w-xl flex flex-col gap-2.5">
          {/* Spotlight Banner Carousel */}
          <div
            className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl border shadow-xl"
            style={{ background: theme.panelBg, borderColor: theme.borderHex }}
          >
            <button
              type="button"
              aria-label="Previous Spotlight"
              onClick={() => setBannerIdx((i) => (i + spotlightBanners.length - 1) % spotlightBanners.length)}
              className="p-1.5 rounded-lg bg-black/30 hover:bg-black/50 text-[#f4ebd9] cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => onOpenSection(activeBanner.section)}
              className="flex-1 flex items-center justify-between gap-2 text-left cursor-pointer min-w-0"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider" style={{ color: activeBanner.accentColor }}>
                  {activeBanner.icon}
                  <span className="truncate">{activeBanner.badge}</span>
                </div>
                <div className="font-display text-sm sm:text-base font-bold truncate" style={{ color: theme.textPrimary }}>
                  {activeBanner.title}
                </div>
                <div className="text-[11px] truncate hidden sm:block" style={{ color: theme.textMuted }}>
                  {activeBanner.subtitle}
                </div>
              </div>
              <span
                className="px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 border"
                style={{
                  background: theme.pillBg,
                  borderColor: theme.borderHex,
                  color: theme.accentTextHex,
                }}
              >
                {activeBanner.actionLabel}
              </span>
            </button>

            <button
              type="button"
              aria-label="Next Spotlight"
              onClick={() => setBannerIdx((i) => (i + 1) % spotlightBanners.length)}
              className="p-1.5 rounded-lg bg-black/30 hover:bg-black/50 text-[#f4ebd9] cursor-pointer shrink-0"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Primary Play Card */}
          <div
            className="rounded-2xl border p-4 sm:p-5 shadow-[0_24px_64px_rgba(0,0,0,0.68)] space-y-3"
            style={{ background: theme.cardBg, borderColor: theme.borderHex }}
          >
            {!isSignedIn && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  data-start="true"
                  onClick={onContinue}
                  className="group p-3 rounded-xl border-2 border-[#e2a944] bg-gradient-to-br from-[#3b2819] to-[#271a11] hover:from-[#4b331f] hover:to-[#322116] text-left cursor-pointer shadow-lg transition-all"
                >
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-8 h-8 rounded-lg bg-[#e2a944] text-[#1c130d] flex items-center justify-center shrink-0">
                      <Compass className="w-4 h-4" />
                    </div>
                    <div className="font-display text-xs sm:text-sm font-bold text-[#ffe6aa] leading-tight">
                      PLAY CASUALLY
                    </div>
                  </div>
                  <p className="text-[11px] text-[#cbb99b] leading-snug">
                    Instant start · Saves on this device · No name or password needed
                  </p>
                </button>

                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="group p-3 rounded-xl border-2 border-[#64b5f6]/70 bg-gradient-to-br from-[#192938] to-[#131d27] hover:from-[#21364a] hover:to-[#182633] text-left cursor-pointer shadow-lg transition-all"
                >
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-8 h-8 rounded-lg bg-[#52a6eb] text-[#0c1824] flex items-center justify-center shrink-0">
                      <KeyRound className="w-4 h-4" />
                    </div>
                    <div className="font-display text-xs sm:text-sm font-bold text-[#d2ecff] leading-tight">
                      SIGN IN WITH NAME AND PASSWORD
                    </div>
                  </div>
                  <p className="text-[11px] text-[#b2cbe0] leading-snug">
                    Save forever &amp; play anywhere · No email or phone needed
                  </p>
                </button>
              </div>
            )}

            <div className="flex items-start gap-3.5">
              <div
                className="w-24 h-16 sm:w-28 sm:h-20 rounded-xl overflow-hidden border bg-black/45 shrink-0 flex items-center justify-center"
                style={{ borderColor: theme.borderHex }}
              >
                {activeWorldMeta?.thumbnail ? (
                  <img
                    src={activeWorldMeta.thumbnail}
                    alt={activeWorldMeta.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <EmberthroneCrest className="w-10 h-10 opacity-90" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div
                  className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider font-bold"
                  style={{ color: theme.accentTextHex }}
                >
                  <Flame className="w-3 h-3" />
                  <span>Active Realm</span>
                  {isSignedIn && (
                    <span className="px-1.5 py-0.2 rounded bg-[#1d3a1f] text-[#9cf29b] flex items-center gap-0.5 normal-case">
                      <Cloud className="w-2.5 h-2.5" /> Cloud Synced
                    </span>
                  )}
                  {activeWorldMeta?.isCreative && (
                    <span className="px-1.5 py-0.2 rounded bg-[#1d4c40] text-[#8ef0d0]">Creative</span>
                  )}
                </div>
                <h2 className="font-display text-xl font-bold truncate mt-0.5" style={{ color: theme.textPrimary }}>
                  {activeWorldMeta?.name || 'Embervale Hearth'}
                </h2>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs mt-1" style={{ color: theme.textMuted }}>
                  <span className="flex items-center gap-1">
                    <Crown className="w-3.5 h-3.5 text-[#f0c265]" /> Lv {activeWorldMeta?.empireLevel ?? 1}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#a8d8e8]" />{' '}
                    {formatPlayTime(activeWorldMeta?.playTimeSeconds ?? 0)}
                  </span>
                  <span>{biomeName}</span>
                </div>
              </div>
            </div>

            {/* Animated-shine PLAY button + Quick Shortcuts */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-start="true"
                onClick={onContinue}
                className="relative overflow-hidden flex-1 min-w-[170px] py-3 px-5 rounded-xl font-display text-base sm:text-lg font-bold tracking-wide active:scale-[0.98] transition-all shadow-[0_6px_22px_rgba(226,169,68,0.4)] flex items-center justify-center gap-2 cursor-pointer"
                style={{ background: theme.ctaBg, color: theme.ctaText }}
              >
                <span className="pointer-events-none absolute inset-y-0 w-16 bg-white/30 blur-sm animate-cta-shine" />
                <Play className="w-4 h-4 fill-current relative z-10" />
                <span className="relative z-10">{isSignedIn ? 'Continue Realm' : 'Enter Village'}</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenSection('worlds')}
                className="py-3 px-3.5 rounded-xl text-xs sm:text-sm font-semibold border cursor-pointer whitespace-nowrap hover:brightness-115"
                style={{ background: theme.pillBg, borderColor: theme.borderHex, color: theme.textPrimary }}
              >
                Worlds
              </button>
              <button
                type="button"
                onClick={onOpenDownload}
                className="py-3 px-3.5 rounded-xl text-xs sm:text-sm font-semibold text-[#cbf7bc] bg-[#1e331b] hover:bg-[#284624] border border-[#61b346]/45 cursor-pointer whitespace-nowrap flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                Get App
              </button>
            </div>

            {/* Picture Grid Quick Tiles + Daily Reward Chest */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
              <button
                type="button"
                onClick={() => onOpenSection('castle_builder')}
                className="p-2 rounded-xl border text-left hover:brightness-115 cursor-pointer flex items-center gap-2"
                style={{ background: theme.pillBg, borderColor: theme.borderHex }}
              >
                <Castle className="w-4 h-4 text-[#f2c35a] shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] font-bold truncate" style={{ color: theme.textPrimary }}>Castle Studio</div>
                  <div className="text-[9px] truncate" style={{ color: theme.textMuted }}>Design 3D Fort</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onOpenSection('characters')}
                className="p-2 rounded-xl border text-left hover:brightness-115 cursor-pointer flex items-center gap-2"
                style={{ background: theme.pillBg, borderColor: theme.borderHex }}
              >
                <User className="w-4 h-4 text-[#75d5ff] shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] font-bold truncate" style={{ color: theme.textPrimary }}>Ruler Forge</div>
                  <div className="text-[9px] truncate" style={{ color: theme.textMuted }}>Snap 3D Portrait</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onOpenSection('realm_hub')}
                className="p-2 rounded-xl border text-left hover:brightness-115 cursor-pointer flex items-center gap-2"
                style={{ background: theme.pillBg, borderColor: theme.borderHex }}
              >
                <Compass className="w-4 h-4 text-[#89e8c8] shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] font-bold truncate" style={{ color: theme.textPrimary }}>Realm Hub</div>
                  <div className="text-[9px] truncate" style={{ color: theme.textMuted }}>Ships &amp; Delves</div>
                </div>
              </button>

              <button
                type="button"
                onClick={canClaimChest ? handleClaimChest : () => onOpenSection('quests')}
                className={`p-2 rounded-xl border text-left cursor-pointer flex items-center gap-2 ${
                  canClaimChest ? 'ring-1 ring-[#ffe073]' : 'opacity-85'
                }`}
                style={{ background: canClaimChest ? 'rgba(84, 58, 22, 0.92)' : theme.pillBg, borderColor: theme.borderHex }}
              >
                <Gift className={`w-4 h-4 shrink-0 ${canClaimChest ? 'text-[#ffe073] animate-bounce' : 'text-[#cbb99b]'}`} />
                <div className="min-w-0">
                  <div className="text-[11px] font-bold truncate" style={{ color: theme.textPrimary }}>
                    {canClaimChest ? `Day ${nextChestDay} Chest` : 'Chest Claimed'}
                  </div>
                  <div className="text-[9px] truncate" style={{ color: theme.textMuted }}>
                    {chestFeedback || `${nextChestReward.crowns}C + ${nextChestReward.gems}G`}
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>

        <div className="hidden lg:block w-16" />
      </div>

      {/* Bottom: Friends Quick-Join Bar + Mobile Nav + News Ticker */}
      <footer className="px-3 sm:px-6 pb-3 flex flex-col gap-1.5 pointer-events-none">
        {/* Online Friends Quick-Join Strip */}
        <div
          className="pointer-events-auto flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl border shadow-lg overflow-x-auto"
          style={{ background: theme.panelBg, borderColor: theme.borderHex }}
        >
          <div className="flex items-center gap-2 shrink-0 text-xs font-bold" style={{ color: theme.accentTextHex }}>
            <Users className="w-3.5 h-3.5" />
            <span>Friends:</span>
          </div>
          {!isSignedIn ? (
            <button
              type="button"
              onClick={onOpenAuth}
              className="text-xs underline underline-offset-2 cursor-pointer truncate"
              style={{ color: theme.textMuted }}
            >
              Sign in with Name &amp; Password to see and join online friends
            </button>
          ) : friends.length === 0 ? (
            <button
              type="button"
              onClick={() => onOpenSection('community')}
              className="text-xs cursor-pointer truncate hover:underline"
              style={{ color: theme.textMuted }}
            >
              No friends added yet — Open Community to add allies &amp; visit realms
            </button>
          ) : (
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {friends.slice(0, 8).map((fr) => (
                <button
                  key={fr.friendUid}
                  type="button"
                  onClick={() => onOpenSection('community')}
                  className="px-2.5 py-1 rounded-lg border text-[11px] font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer hover:brightness-125"
                  style={{ background: theme.pillBg, borderColor: theme.borderHex, color: theme.textPrimary }}
                >
                  <span className="w-2 h-2 rounded-full bg-[#61d868]" />
                  <span>{fr.friendName}</span>
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={() => onOpenSection('community')}
            className="px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 cursor-pointer"
            style={{ background: theme.pillBg, color: theme.accentTextHex }}
          >
            Allies
          </button>
        </div>

        {/* Mobile Quick Bottom Bar */}
        <div
          className="md:hidden pointer-events-auto flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-2xl border shadow-xl"
          style={{ background: theme.panelBg, borderColor: theme.borderHex }}
        >
          <button
            type="button"
            onClick={onContinue}
            className="px-3 py-1.5 rounded-xl text-xs font-display font-bold flex items-center gap-1 cursor-pointer"
            style={{ background: theme.ctaBg, color: theme.ctaText }}
          >
            <Play className="w-3.5 h-3.5 fill-current" /> Play
          </button>
          <button
            type="button"
            onClick={() => onOpenSection('castle_builder')}
            className="px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 cursor-pointer"
            style={{ background: theme.pillBg, color: theme.textPrimary }}
          >
            <Castle className="w-3.5 h-3.5" /> Castle
          </button>
          <button
            type="button"
            onClick={() => onOpenSection('worlds')}
            className="px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 cursor-pointer"
            style={{ background: theme.pillBg, color: theme.textPrimary }}
          >
            <Globe className="w-3.5 h-3.5" /> Worlds
          </button>
          <button
            type="button"
            onClick={() => onOpenSection('store')}
            className="px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 cursor-pointer"
            style={{ background: theme.pillBg, color: theme.textPrimary }}
          >
            <ShoppingBag className="w-3.5 h-3.5" /> Store
          </button>
          <button
            type="button"
            aria-label="More Hub Menu"
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 rounded-xl cursor-pointer"
            style={{ background: theme.pillBg, color: theme.accentTextHex }}
          >
            <Menu className="w-4 h-4" />
          </button>
        </div>

        <div
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 px-3.5 py-2 rounded-xl border pointer-events-auto"
          style={{ background: theme.panelBg, borderColor: theme.borderHex }}
        >
          <div className="flex items-center gap-2 text-xs min-w-0" style={{ color: theme.textPrimary }}>
            <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: theme.accentTextHex }} />
            <span className="truncate">{currentTicker}</span>
          </div>
          <p className="text-[11px] shrink-0 hidden sm:block" style={{ color: theme.textMuted }}>
            WASD or Drag to Pan · Scroll or Pinch to Zoom · Right-Drag to Orbit · Click to Build
          </p>
        </div>
      </footer>

      {/* Mobile Slide-out Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex pointer-events-auto md:hidden">
          <div
            className="w-64 h-full border-r p-4 flex flex-col gap-1.5 overflow-y-auto"
            style={{ background: theme.panelBg, borderColor: theme.borderHex }}
          >
            <div className="flex items-center justify-between pb-3 mb-2 border-b" style={{ borderColor: theme.borderHex }}>
              <span className="font-display font-bold flex items-center gap-2" style={{ color: theme.textPrimary }}>
                <Hammer className="w-4 h-4" style={{ color: theme.accentTextHex }} /> Hub Menu
              </span>
              <button
                type="button"
                aria-label="Close Menu"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg cursor-pointer"
                style={{ background: theme.pillBg, color: theme.textPrimary }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold cursor-pointer hover:brightness-125"
                style={{ color: theme.textPrimary }}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}
    </div>
  );
};
