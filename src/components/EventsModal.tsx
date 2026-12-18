import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Calendar,
  Check,
  Coins,
  Crown,
  Flame,
  Gem,
  Gift,
  Lock,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import { DAILY_CALENDAR_REWARDS } from '../game/platformConfig';
import {
  BEACON_MILESTONES,
  ECLIPSE_CHAPTERS,
  ECLIPSE_EVENT_ID,
  ECLIPSE_TRACK_STEPS,
  getEventTimingState,
  TITAN_RANK_TIERS,
} from '../game/eclipseConfig';
import {
  apiFetch,
  ServerBootstrapData,
  ServerEventItem,
  ServerPlayerState,
} from '../services/api';

interface EventsModalProps {
  isSignedIn: boolean;
  serverPlayer: ServerPlayerState | null;
  bootstrap: ServerBootstrapData | null;
  notifyEventIds: string[];
  onToggleNotifyEvent: (eventId: string) => void;
  onPlayerUpdated: (player: ServerPlayerState) => void;
  onRefreshBootstrap?: () => Promise<void> | void;
  onLaunchEclipseBattle?: (chapter: 1 | 2 | 3 | 4) => void;
  onClose: () => void;
}

export const EventsModal: React.FC<EventsModalProps> = ({
  isSignedIn,
  serverPlayer,
  bootstrap,
  notifyEventIds,
  onToggleNotifyEvent,
  onPlayerUpdated,
  onRefreshBootstrap,
  onLaunchEclipseBattle,
  onClose,
}) => {
  const [tab, setTab] = useState<'eclipse' | 'live' | 'upcoming' | 'past'>('eclipse');
  const [eclipseSubTab, setEclipseSubTab] = useState<'chapters' | 'beacon' | 'track' | 'ranks'>('chapters');
  const [claimAnim, setClaimAnim] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  // Compute server time using monotonic performance.now() delta anchored to bootstrap.serverNowMs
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
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const hasServerClock = Boolean(bootstrap?.serverNowMs);
  const serverNowMs = anchorServerRef.current + elapsedMs;

  const events: ServerEventItem[] = bootstrap?.events ?? [];
  const eclipseEvent = events.find((e) => e.id === ECLIPSE_EVENT_ID) ?? null;
  const eclipseTiming = eclipseEvent
    ? getEventTimingState(eclipseEvent, serverNowMs)
    : getEventTimingState(
        { startAtMs: serverNowMs - 3600_000, endAtMs: serverNowMs + 29 * 86_400_000 },
        serverNowMs,
      );

  const filtered = events.filter((e) => e.id !== ECLIPSE_EVENT_ID && e.status === tab);

  const todayKey = new Date(serverNowMs).toISOString().slice(0, 10);
  const claimedToday = serverPlayer?.lastDailyClaimDate === todayKey;
  const currentStreak = serverPlayer?.dailyStreak ?? 0;

  const handleClaimDaily = async () => {
    if (!isSignedIn) {
      setMsg('Sign in to claim Daily Login Calendar rewards.');
      return;
    }
    const res = await apiFetch<{
      ok: boolean;
      reward?: { day: number; crowns: number; gems: number; label: string };
      player?: ServerPlayerState;
      error?: string;
    }>('/api/events/claim-daily', { method: 'POST' });
    if (res.ok && res.player) {
      onPlayerUpdated(res.player);
      setClaimAnim(`Day ${res.reward?.day}: +${res.reward?.crowns} Crowns, +${res.reward?.gems} Gems!`);
      setMsg(null);
    } else {
      setMsg(res.error || 'Could not claim daily reward.');
    }
  };

  const handleClaimEvent = async (eventId: string) => {
    if (!isSignedIn) {
      setMsg('Sign in to claim event rewards.');
      return;
    }
    const res = await apiFetch<{ ok: boolean; player?: ServerPlayerState; error?: string }>(
      '/api/events/claim-reward',
      { method: 'POST', body: JSON.stringify({ eventId }) },
    );
    if (res.ok && res.player) {
      onPlayerUpdated(res.player);
      setClaimAnim('Event reward claimed!');
    } else {
      setMsg(res.error || 'Could not claim event reward.');
    }
  };

  const handleEclipseContribute = async (kind: 'skirmish' | 'beacon' | 'titan') => {
    if (!isSignedIn) {
      setMsg('Offline demo: Sign in online to bank Eclipse Shards & Beacon progress on the server.');
      return;
    }
    const res = await apiFetch<{
      ok: boolean;
      shardsGained?: number;
      xpGained?: number;
      titanDamageDealt?: number;
      player?: ServerPlayerState;
      error?: string;
    }>('/api/events/eclipse/contribute', {
      method: 'POST',
      body: JSON.stringify({ kind }),
    });
    if (res.ok && res.player) {
      onPlayerUpdated(res.player);
      setClaimAnim(
        `+${res.shardsGained} Eclipse Shards · +${res.xpGained} XP${
          res.titanDamageDealt ? ` · ${res.titanDamageDealt} Titan DMG` : ''
        }!`,
      );
      setMsg(null);
      await onRefreshBootstrap?.();
    } else {
      setMsg(res.error || 'Could not record Eclipse contribution.');
    }
  };

  const handleClaimStep = async (step: number, track: 'free' | 'bonus') => {
    if (!isSignedIn) {
      setMsg('Sign in to claim Eclipse Track rewards.');
      return;
    }
    const res = await apiFetch<{ ok: boolean; unlockedTitle?: string | null; player?: ServerPlayerState; error?: string }>(
      '/api/events/eclipse/claim-step',
      { method: 'POST', body: JSON.stringify({ step, track }) },
    );
    if (res.ok && res.player) {
      onPlayerUpdated(res.player);
      setClaimAnim(
        res.unlockedTitle
          ? `Step ${step} claimed + Title "${res.unlockedTitle}" unlocked!`
          : `Eclipse Track Step ${step} (${track}) claimed!`,
      );
      setMsg(null);
    } else {
      setMsg(res.error || 'Could not claim step.');
    }
  };

  const handleUnlockBonus = async () => {
    if (!isSignedIn) {
      setMsg('Sign in to unlock the Eclipse Bonus Track.');
      return;
    }
    const res = await apiFetch<{ ok: boolean; player?: ServerPlayerState; error?: string }>(
      '/api/events/eclipse/unlock-bonus',
      { method: 'POST' },
    );
    if (res.ok && res.player) {
      onPlayerUpdated(res.player);
      setClaimAnim('Eclipse Bonus Track Unlocked! Exclusive Ember Regent gear awaits.');
      setMsg(null);
    } else {
      setMsg(res.error || 'Could not unlock Bonus Track.');
    }
  };

  const handleClaimMilestone = async (percent: 25 | 50 | 75 | 100) => {
    if (!isSignedIn) {
      setMsg('Sign in to claim Beacon Milestone rewards.');
      return;
    }
    const res = await apiFetch<{ ok: boolean; unlockedTitle?: string | null; player?: ServerPlayerState; error?: string }>(
      '/api/events/eclipse/claim-milestone',
      { method: 'POST', body: JSON.stringify({ percent }) },
    );
    if (res.ok && res.player) {
      onPlayerUpdated(res.player);
      setClaimAnim(
        res.unlockedTitle
          ? `${percent}% Beacon Milestone claimed + Title "${res.unlockedTitle}"!`
          : `${percent}% Great Beacon Milestone claimed!`,
      );
      setMsg(null);
    } else {
      setMsg(res.error || 'Could not claim Beacon Milestone.');
    }
  };

  const handleClaimTitanRank = async () => {
    if (!isSignedIn) {
      setMsg('Sign in to claim Eclipse Titan Rank rewards.');
      return;
    }
    const res = await apiFetch<{ ok: boolean; rank?: number; tierLabel?: string; player?: ServerPlayerState; error?: string }>(
      '/api/events/eclipse/claim-rank',
      { method: 'POST' },
    );
    if (res.ok && res.player) {
      onPlayerUpdated(res.player);
      setClaimAnim(`Rank #${res.rank} (${res.tierLabel}) reward claimed!`);
      setMsg(null);
    } else {
      setMsg(res.error || 'Could not claim Titan Rank reward.');
    }
  };

  const formatRemaining = (target: number) => {
    const sec = Math.max(0, Math.floor((target - serverNowMs) / 1000));
    const d = Math.floor(sec / 86400);
    const h = Math.floor((sec % 86400) / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return d > 0 ? `${d}d ${h}h ${m}m` : `${h}h ${m}m ${s}s`;
  };

  const eclipseGlobal = bootstrap?.eclipseState ?? {
    titanHp: 25000,
    titanMaxHp: 25000,
    beaconProgress: 1850,
    beaconTarget: 10000,
    groupContributions: {},
    leaderboard: [],
  };
  const beaconPct = Math.min(100, Math.round((eclipseGlobal.beaconProgress / Math.max(1, eclipseGlobal.beaconTarget)) * 100));
  const titanPct = Math.max(0, Math.min(100, Math.round((eclipseGlobal.titanHp / Math.max(1, eclipseGlobal.titanMaxHp)) * 100)));
  const eclipseXp = serverPlayer?.eclipseData?.xp ?? 0;
  const eclipseShards = serverPlayer?.eclipseShards ?? 0;

  const groupContribList = Object.entries(eclipseGlobal.groupContributions || {})
    .map(([id, v]) => ({ id, ...v }))
    .sort((a, b) => b.points - a.points)
    .slice(0, 8);

  return (
    <div
      role="dialog"
      aria-label="Events and Daily Calendar"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 pointer-events-auto"
    >
      <div className="w-full max-w-5xl max-h-[92vh] flex flex-col rounded-2xl border border-[#d4a145]/50 bg-[#211711] p-5 shadow-[0_24px_65px_rgba(0,0,0,0.85)]">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="font-display text-xl font-bold text-[#f7ebd4] flex items-center gap-2">
              <Calendar className="w-5 h-5 text-[#f0c265]" /> Realm Events &amp; Daily Calendar
            </h2>
            {!hasServerClock && (
              <span className="px-2 py-0.5 rounded bg-[#3b291d] border border-[#d4a145]/35 text-[10px] font-bold text-[#f0c265]">
                Offline demo
              </span>
            )}
          </div>
          <button
            type="button"
            aria-label="Close Events"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#33241b] text-[#e6d5b8] hover:bg-[#4a3527] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 7-Day Daily Login Calendar */}
        <section className="mb-3 p-3 rounded-xl border border-[#d4a145]/40 bg-[#18110c]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div>
              <div className="font-display font-bold text-sm text-[#f7ebd4] flex items-center gap-1.5">
                <Gift className="w-4 h-4 text-[#f0c265]" /> 7-Day Daily Login Calendar
              </div>
              <div className="text-[11px] text-[#cbb99b]">
                Current Streak: Day {currentStreak} · Claim Gold Crowns &amp; Ember Gems daily
              </div>
            </div>
            <button
              type="button"
              disabled={claimedToday}
              onClick={handleClaimDaily}
              className="px-4 py-1.5 rounded-xl bg-[#e2a944] disabled:bg-[#3a2a1e] disabled:text-[#a8967a] hover:bg-[#f0be5e] text-xs font-bold text-[#1c130d] cursor-pointer"
            >
              {claimedToday ? 'Claimed Today' : 'Claim Today’s Gift'}
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {DAILY_CALENDAR_REWARDS.map((d) => {
              const collected = currentStreak >= d.day && (claimedToday || currentStreak > d.day);
              const nextUp = !claimedToday && (currentStreak % 7) + 1 === d.day;
              return (
                <div
                  key={d.day}
                  className={`p-1.5 rounded-xl border text-center transition-transform ${
                    nextUp
                      ? 'border-[#ffe073] bg-[#362411] scale-[1.03]'
                      : collected
                        ? 'border-[#54a86e]/50 bg-[#17281e]'
                        : 'border-[#d4a145]/20 bg-[#130d09]'
                  }`}
                >
                  <div className="text-[10px] font-bold text-[#cbb99b]">Day {d.day}</div>
                  <div className="text-[11px] font-bold text-[#f4d06f] flex items-center justify-center gap-0.5 mt-0.5">
                    <Coins className="w-3 h-3" /> {d.crowns}
                  </div>
                  <div className="text-[11px] font-bold text-[#ff875c] flex items-center justify-center gap-0.5">
                    <Gem className="w-3 h-3" /> {d.gems}
                  </div>
                  {collected && (
                    <div className="mt-0.5 inline-flex items-center text-[9px] text-[#8ef0b0]">
                      <Check className="w-3 h-3" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {claimAnim && (
          <div className="mb-2.5 px-4 py-2 rounded-xl border border-[#ffe073] bg-[#352411] text-xs font-bold text-[#ffe899] flex items-center gap-2">
            <Sparkles className="w-4 h-4" /> {claimAnim}
          </div>
        )}
        {msg && <div className="mb-2.5 text-xs text-[#ff9f7f]">{msg}</div>}

        {/* Top Tabs */}
        <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-[#160f0b] border border-[#d4a145]/25 mb-3">
          {([
            { id: 'eclipse', label: 'Ember Eclipse (30d)' },
            { id: 'live', label: 'Live Events' },
            { id: 'upcoming', label: 'Coming Soon' },
            { id: 'past', label: 'Past' },
          ] as const).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                tab === t.id ? 'bg-[#e2a944] text-[#1c130d]' : 'text-[#e6d5b8] hover:bg-[#2b1e16]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {tab === 'eclipse' ? (
            <div className="space-y-3">
              {/* Featured Ember Eclipse Hero Banner */}
              <div className="p-4 rounded-xl border border-[#e05845]/60 bg-gradient-to-br from-[#2b1410] via-[#1c110e] to-[#140c0a] space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Flame className="w-5 h-5 text-[#ff7340]" />
                      <h3 className="font-display text-lg font-bold text-[#ffe8d4]">The Ember Eclipse</h3>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          eclipseTiming.phase === 'live'
                            ? 'bg-[#6b2116] text-[#ffb69e]'
                            : eclipseTiming.phase === 'grace'
                              ? 'bg-[#4f3b14] text-[#ffe082]'
                              : 'bg-[#2a2320] text-[#b8a99a]'
                        }`}
                      >
                        {eclipseTiming.phase === 'live'
                          ? `LIVE · Chapter ${eclipseTiming.currentChapter}/4`
                          : eclipseTiming.phase === 'grace'
                            ? '3-DAY CLAIM GRACE (SHOP CLOSED)'
                            : eclipseTiming.phase === 'upcoming'
                              ? 'UPCOMING'
                              : 'PAST EVENT (SHOP CLOSED)'}
                      </span>
                    </div>
                    <p className="text-xs text-[#d6c2ac] mt-1">
                      Server-timed 30-day saga. Battle ember-corrupted monsters, ignite the realm-wide Great Beacon, and earn Eclipse Shards.
                    </p>
                  </div>

                  <div className="text-right space-y-1">
                    <div className="text-xs font-bold text-[#ffad70] tabular-nums">
                      {!hasServerClock
                        ? 'Offline demo'
                        : eclipseTiming.phase === 'live'
                          ? `Ends in ${eclipseTiming.countdown.days}d ${eclipseTiming.countdown.hours}h ${eclipseTiming.countdown.minutes}m`
                          : eclipseTiming.phase === 'grace'
                            ? `Claim Grace: ${eclipseTiming.countdown.days}d ${eclipseTiming.countdown.hours}h ${eclipseTiming.countdown.minutes}m`
                            : 'Event Concluded'}
                    </div>
                    <div className="flex items-center justify-end gap-3 text-xs">
                      <span className="text-[#c99cff] font-bold tabular-nums">{eclipseShards} Eclipse Shards</span>
                      <span className="text-[#f0c265] font-bold tabular-nums">{eclipseXp} Eclipse XP</span>
                    </div>
                  </div>
                </div>

                {/* Sub-tabs */}
                <div className="flex flex-wrap gap-1.5 border-t border-[#e05845]/25 pt-2.5">
                  {(
                    [
                      { id: 'chapters', label: '4 Weekly Chapters' },
                      { id: 'beacon', label: `Great Beacon (${beaconPct}%)` },
                      { id: 'track', label: '30-Step Track (Free + Bonus)' },
                      { id: 'ranks', label: 'Titan Boss & Leaderboards' },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setEclipseSubTab(st.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        eclipseSubTab === st.id
                          ? 'bg-[#d95838] text-white'
                          : 'bg-[#1a110d] text-[#e6d5b8] border border-[#d4a145]/25 hover:bg-[#2c1a13]'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>

              {eclipseSubTab === 'chapters' && (
                <div className="grid sm:grid-cols-2 gap-3">
                  {ECLIPSE_CHAPTERS.map((ch) => {
                    const unlocked = ch.week <= eclipseTiming.currentChapter || eclipseTiming.phase !== 'live';
                    const isCurrent = ch.week === eclipseTiming.currentChapter && eclipseTiming.phase === 'live';
                    return (
                      <div
                        key={ch.week}
                        className={`p-3.5 rounded-xl border space-y-2 ${
                          isCurrent
                            ? 'border-[#ff7340] bg-[#26140f]'
                            : unlocked
                              ? 'border-[#d4a145]/35 bg-[#18110c]'
                              : 'border-[#4a392d]/50 bg-[#130d0a] opacity-75'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-[#ff9f6e]">Week {ch.week} · Day {ch.unlockDay + 1}+</span>
                          {unlocked ? (
                            <span className="px-2 py-0.5 rounded bg-[#2a4a24] text-[10px] font-bold text-[#c7f5bd]">
                              Unlocked
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded bg-[#2d2118] text-[10px] text-[#b39f84] flex items-center gap-1">
                              <Lock className="w-3 h-3" /> Unlocks Day {ch.unlockDay + 1}
                            </span>
                          )}
                        </div>
                        <h4 className="font-display font-bold text-sm text-[#f7ebd4]">{ch.title}</h4>
                        <p className="text-[11px] text-[#cbb99b]">{ch.subtitle}</p>
                        <div className="p-2 rounded-lg bg-[#120b08] border border-[#d4a145]/20 text-[11px]">
                          <div className="font-bold text-[#f0c265]">{ch.corruptedEnemyName}</div>
                          <div className="text-[#b8a388]">{ch.challengeGoal}</div>
                        </div>
                        <div className="flex flex-wrap gap-2 pt-1">
                          <button
                            type="button"
                            disabled={!unlocked || eclipseTiming.phase !== 'live'}
                            onClick={() => {
                              if (onLaunchEclipseBattle) {
                                onClose();
                                onLaunchEclipseBattle(ch.week);
                              } else {
                                void handleEclipseContribute(ch.week === 4 ? 'titan' : 'skirmish');
                              }
                            }}
                            className="flex-1 px-3 py-1.5 rounded-lg bg-[#d95838] hover:bg-[#ec6949] disabled:bg-[#362820] disabled:text-[#8c7b68] text-xs font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Swords className="w-3.5 h-3.5" />
                            {ch.week === 4 ? 'Battle Eclipse Titan' : 'Fight Corrupted Patrol'}
                          </button>
                          {isSignedIn && unlocked && eclipseTiming.phase === 'live' && (
                            <button
                              type="button"
                              onClick={() => void handleEclipseContribute(ch.week === 4 ? 'titan' : 'beacon')}
                              className="px-3 py-1.5 rounded-lg bg-[#33241b] hover:bg-[#493427] text-xs font-semibold text-[#f0c265] cursor-pointer"
                            >
                              Send Beacon Aid
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {eclipseSubTab === 'beacon' && (
                <div className="p-4 rounded-xl border border-[#d4a145]/35 bg-[#18110c] space-y-4">
                  <div>
                    <div className="flex justify-between text-xs text-[#f4ebd9] font-bold mb-1">
                      <span>Community Great Beacon Meter</span>
                      <span className="tabular-nums">
                        {eclipseGlobal.beaconProgress.toLocaleString()} / {eclipseGlobal.beaconTarget.toLocaleString()} ({beaconPct}%)
                      </span>
                    </div>
                    <div className="h-3.5 rounded-full bg-[#2b1e16] overflow-hidden border border-[#d4a145]/30">
                      <div
                        className="h-full bg-gradient-to-r from-[#d95838] via-[#f0a23b] to-[#ffe678] transition-all"
                        style={{ width: `${beaconPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {BEACON_MILESTONES.map((m) => {
                      const reached = beaconPct >= m.percent;
                      const claimed = serverPlayer?.eclipseData?.claimedMilestones?.includes(m.percent);
                      return (
                        <div
                          key={m.percent}
                          className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                            reached ? 'border-[#e2a944]/60 bg-[#261a11]' : 'border-[#d4a145]/20 bg-[#140d09]'
                          }`}
                        >
                          <div>
                            <div className="font-bold text-xs text-[#f7ebd4]">
                              {m.percent}% · {m.title}
                            </div>
                            <div className="text-[11px] text-[#cbb99b]">
                              +{m.rewardCrowns}C · +{m.rewardGems}G · +{m.rewardShards} Shards
                              {m.rewardCosmeticId ? ' + Cosmetic' : ''}
                              {m.rewardTitle ? ` + Title "${m.rewardTitle}"` : ''}
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={!reached || Boolean(claimed) || !eclipseTiming.canClaimRewards}
                            onClick={() => void handleClaimMilestone(m.percent)}
                            className="px-3 py-1.5 rounded-lg bg-[#e2a944] disabled:bg-[#33241b] disabled:text-[#8c7b68] text-xs font-bold text-[#1c130d] cursor-pointer shrink-0"
                          >
                            {claimed ? 'Claimed' : reached ? 'Claim' : `${m.percent}%`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {eclipseSubTab === 'track' && (
                <div className="space-y-3">
                  <div className="p-3 rounded-xl border border-[#d4a145]/35 bg-[#18110c] flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs text-[#f4ebd9]">
                      Your Eclipse XP: <strong className="text-[#f0c265]">{eclipseXp}</strong> · Steps unlock every 40 XP
                    </div>
                    {!serverPlayer?.eclipseData?.bonusUnlocked ? (
                      <button
                        type="button"
                        disabled={!eclipseTiming.shopOpen}
                        onClick={handleUnlockBonus}
                        className="px-4 py-1.5 rounded-lg bg-[#c74228] hover:bg-[#e05236] disabled:bg-[#3a2a1e] text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
                      >
                        <Gem className="w-3.5 h-3.5" /> Unlock Bonus Track (40 Gems)
                      </button>
                    ) : (
                      <span className="px-3 py-1 rounded-lg bg-[#254233] text-xs font-bold text-[#9df2bf]">
                        Bonus Track Active
                      </span>
                    )}
                  </div>

                  <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                    {ECLIPSE_TRACK_STEPS.map((st) => {
                      const unlocked = eclipseXp >= st.xpRequired;
                      const freeClaimed = serverPlayer?.eclipseData?.claimedStepsFree?.includes(st.step);
                      const bonusClaimed = serverPlayer?.eclipseData?.claimedStepsBonus?.includes(st.step);
                      const canBonus = Boolean(serverPlayer?.eclipseData?.bonusUnlocked);
                      return (
                        <div
                          key={st.step}
                          className="p-2.5 rounded-xl border border-[#d4a145]/20 bg-[#18110c] grid grid-cols-12 items-center gap-2 text-xs"
                        >
                          <div className="col-span-2 font-display font-bold text-[#f0c265]">
                            Step {st.step}
                            <div className="text-[10px] text-[#a8967a]">{st.xpRequired} XP</div>
                          </div>
                          <div className="col-span-5 flex items-center justify-between gap-2 p-2 rounded-lg bg-[#130d09]">
                            <span className="text-[11px] text-[#e6d5b8] truncate">Free: {st.freeLabel}</span>
                            <button
                              type="button"
                              disabled={!unlocked || Boolean(freeClaimed) || !eclipseTiming.canClaimRewards}
                              onClick={() => void handleClaimStep(st.step, 'free')}
                              className="px-2.5 py-1 rounded bg-[#e2a944] disabled:bg-[#2f2219] disabled:text-[#7c6d5c] text-[10px] font-bold text-[#1c130d] cursor-pointer shrink-0"
                            >
                              {freeClaimed ? 'Claimed' : 'Claim'}
                            </button>
                          </div>
                          <div className="col-span-5 flex items-center justify-between gap-2 p-2 rounded-lg bg-[#22120f] border border-[#d95838]/30">
                            <span className="text-[11px] text-[#ffd4c2] truncate">Bonus: {st.bonusLabel}</span>
                            <button
                              type="button"
                              disabled={!unlocked || !canBonus || Boolean(bonusClaimed) || !eclipseTiming.canClaimRewards}
                              onClick={() => void handleClaimStep(st.step, 'bonus')}
                              className="px-2.5 py-1 rounded bg-[#d95838] disabled:bg-[#2f2219] disabled:text-[#7c6d5c] text-[10px] font-bold text-white cursor-pointer shrink-0"
                            >
                              {bonusClaimed ? 'Claimed' : canBonus ? 'Claim' : 'Locked'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {eclipseSubTab === 'ranks' && (
                <div className="space-y-3">
                  <div className="p-4 rounded-xl border border-[#e05845]/45 bg-[#1b110d] space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-display font-bold text-sm text-[#ffe0d1] flex items-center gap-1.5">
                          <Crown className="w-4 h-4 text-[#ff7340]" /> Week 4 Community Boss: The Eclipse Titan
                        </div>
                        <div className="text-xs text-[#cbb99b]">
                          Your Titan Damage: <strong>{serverPlayer?.eclipseData?.titanDamage ?? 0}</strong>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={
                          Boolean(serverPlayer?.eclipseData?.rankClaimed) ||
                          (serverPlayer?.eclipseData?.titanDamage ?? 0) <= 0 ||
                          !eclipseTiming.canClaimRewards
                        }
                        onClick={handleClaimTitanRank}
                        className="px-4 py-1.5 rounded-lg bg-[#e2a944] disabled:bg-[#33241b] disabled:text-[#8c7b68] text-xs font-bold text-[#1c130d] cursor-pointer"
                      >
                        {serverPlayer?.eclipseData?.rankClaimed ? 'Rank Reward Claimed' : 'Claim Rank Reward'}
                      </button>
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] text-[#ffbfa6] mb-1">
                        <span>Shared Titan Health</span>
                        <span>
                          {eclipseGlobal.titanHp.toLocaleString()} / {eclipseGlobal.titanMaxHp.toLocaleString()} ({titanPct}%)
                        </span>
                      </div>
                      <div className="h-3 rounded-full bg-[#2c1814] overflow-hidden">
                        <div className="h-full bg-[#e04836]" style={{ width: `${titanPct}%` }} />
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-4 gap-2 pt-1">
                      {TITAN_RANK_TIERS.map((tier) => (
                        <div key={tier.id} className="p-2 rounded-lg bg-[#130b09] border border-[#d4a145]/20 text-[11px]">
                          <div className="font-bold text-[#f0c265]">{tier.label}</div>
                          <div className="text-[#cbb99b]">
                            +{tier.crowns}C · +{tier.gems}G · +{tier.shards} Shards
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl border border-[#d4a145]/25 bg-[#18110c] space-y-1.5">
                      <div className="text-xs font-bold text-[#f0c265] flex items-center gap-1.5">
                        <Trophy className="w-3.5 h-3.5" /> Personal Damage Leaders
                      </div>
                      {eclipseGlobal.leaderboard.length === 0 ? (
                        <div className="text-[11px] text-[#cbb99b]">No Titan strikes recorded yet.</div>
                      ) : (
                        eclipseGlobal.leaderboard.map((row, idx) => (
                          <div key={row.uid} className="flex justify-between text-xs text-[#f4ebd9] py-1 border-b border-white/5">
                            <span>
                              #{idx + 1} {row.username}
                            </span>
                            <span className="font-bold text-[#ff875c] tabular-nums">{row.damage.toLocaleString()} DMG</span>
                          </div>
                        ))
                      )}
                    </div>

                    <div className="p-3 rounded-xl border border-[#d4a145]/25 bg-[#18110c] space-y-1.5">
                      <div className="text-xs font-bold text-[#f0c265] flex items-center gap-1.5">
                        <Shield className="w-3.5 h-3.5" /> Alliance Group Contributions
                      </div>
                      {groupContribList.length === 0 ? (
                        <div className="text-[11px] text-[#cbb99b]">Join a Group and fight in the Eclipse to earn Alliance points!</div>
                      ) : (
                        groupContribList.map((g, idx) => (
                          <div key={g.id} className="flex justify-between text-xs text-[#f4ebd9] py-1 border-b border-white/5">
                            <span>
                              #{idx + 1} {g.groupName}
                            </span>
                            <span className="font-bold text-[#f0c265] tabular-nums">{g.points} pts</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#cbb99b]">No other events in this section right now.</div>
          ) : (
            filtered.map((ev) => {
              const pct = Math.min(100, Math.round((ev.communityProgress / Math.max(1, ev.targetGoal)) * 100));
              const claimed = Boolean(serverPlayer?.eventProgress?.[ev.id]?.claimed);
              const notified = notifyEventIds.includes(ev.id);
              const themeBorder =
                ev.bannerTheme === 'crimson'
                  ? 'border-[#e05845]/50'
                  : ev.bannerTheme === 'emerald'
                    ? 'border-[#4cb87f]/50'
                    : 'border-[#e2a944]/50';
              return (
                <div key={ev.id} className={`p-4 rounded-xl border ${themeBorder} bg-[#18110c] space-y-2.5`}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <Flame className="w-4 h-4 text-[#ff875c]" />
                        <h3 className="font-display font-bold text-base text-[#f7ebd4]">{ev.title}</h3>
                      </div>
                      <p className="text-xs text-[#cbb99b] mt-1">{ev.description}</p>
                    </div>
                    <div className="text-right text-xs text-[#f0c265] font-semibold">
                      {!hasServerClock
                        ? 'Offline demo'
                        : ev.status === 'live'
                          ? `Ends in ${formatRemaining(ev.endAtMs)}`
                          : ev.status === 'upcoming'
                            ? `Starts in ${formatRemaining(ev.startAtMs)}`
                            : 'Completed'}
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] text-[#cbb99b] mb-1">
                      <span>Community Goal</span>
                      <span>
                        {ev.communityProgress} / {ev.targetGoal} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[#2b1e16] overflow-hidden">
                      <div className="h-full bg-[#e2a944]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-3 text-xs">
                      <span className="text-[#f4d06f] font-bold flex items-center gap-1">
                        <Coins className="w-3.5 h-3.5" /> +{ev.rewardCrowns} Crowns
                      </span>
                      <span className="text-[#ff875c] font-bold flex items-center gap-1">
                        <Gem className="w-3.5 h-3.5" /> +{ev.rewardGems} Gems
                      </span>
                    </div>

                    {ev.status === 'live' && (
                      <button
                        type="button"
                        disabled={claimed}
                        onClick={() => handleClaimEvent(ev.id)}
                        className="px-4 py-1.5 rounded-lg bg-[#e2a944] disabled:bg-[#3a2a1e] disabled:text-[#a8967a] text-xs font-bold text-[#1c130d] cursor-pointer"
                      >
                        {claimed ? 'Reward Claimed' : 'Claim Event Reward'}
                      </button>
                    )}
                    {ev.status === 'upcoming' && (
                      <button
                        type="button"
                        onClick={() => onToggleNotifyEvent(ev.id)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                          notified
                            ? 'bg-[#254233] text-[#9df2bf] border border-[#4cb87f]/50'
                            : 'bg-[#33241b] text-[#f4ebd9]'
                        }`}
                      >
                        <Bell className="w-3.5 h-3.5" /> {notified ? 'Reminder Set' : 'Notify Me'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
