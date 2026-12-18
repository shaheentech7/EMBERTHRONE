import React, { useState } from 'react';
import { Award, Check, Coins, Crown, Gem, Lock, Sparkles, X } from 'lucide-react';
import {
  getSeasonPassLevel,
  SEASON_PASS_LEVELS,
  SEASON_PREMIUM_GEM_COST,
  SEASON_XP_PER_LEVEL,
} from '../game/progressionConfig';
import { apiFetch, ServerBootstrapData, ServerPlayerState } from '../services/api';

interface SeasonPassModalProps {
  isSignedIn: boolean;
  serverPlayer: ServerPlayerState | null;
  bootstrap: ServerBootstrapData | null;
  onPlayerUpdated: (player: ServerPlayerState) => void;
  onClose: () => void;
}

export const SeasonPassModal: React.FC<SeasonPassModalProps> = ({
  isSignedIn,
  serverPlayer,
  bootstrap,
  onPlayerUpdated,
  onClose,
}) => {
  const [msg, setMsg] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<'all' | 'milestones'>('all');

  const xp = serverPlayer?.seasonPass?.xp ?? 0;
  const currentLevel = getSeasonPassLevel(xp);
  const xpIntoLevel = xp % SEASON_XP_PER_LEVEL;
  const premiumUnlocked = Boolean(serverPlayer?.seasonPass?.premiumUnlocked);
  const daysLeft = bootstrap?.seasonEndsAtMs && bootstrap?.serverNowMs
    ? Math.max(0, Math.ceil((bootstrap.seasonEndsAtMs - bootstrap.serverNowMs) / 86_400_000))
    : 60;

  const visibleLevels =
    filterMode === 'milestones'
      ? SEASON_PASS_LEVELS.filter((l) => l.freeItemId || l.premiumItemId || l.level % 5 === 0)
      : SEASON_PASS_LEVELS;

  const handleUnlockPremium = async () => {
    if (!isSignedIn) {
      setMsg('Sign in to unlock the Premium Season Pass.');
      return;
    }
    const res = await apiFetch<{ ok: boolean; player?: ServerPlayerState; error?: string }>(
      '/api/pass/unlock-premium',
      { method: 'POST' },
    );
    if (res.ok && res.player) {
      onPlayerUpdated(res.player);
      setMsg('Premium Season Pass unlocked! Claim your bonus rewards.');
    } else {
      setMsg(res.error || 'Could not unlock Premium Pass.');
    }
  };

  const handleClaim = async (level: number, track: 'free' | 'premium') => {
    if (!isSignedIn) {
      setMsg('Sign in to claim Season Pass rewards.');
      return;
    }
    const res = await apiFetch<{ ok: boolean; player?: ServerPlayerState; error?: string }>(
      '/api/pass/claim',
      { method: 'POST', body: JSON.stringify({ level, track }) },
    );
    if (res.ok && res.player) {
      onPlayerUpdated(res.player);
      setMsg(`Level ${level} (${track}) reward claimed!`);
    } else {
      setMsg(res.error || 'Could not claim reward.');
    }
  };

  return (
    <div
      role="dialog"
      aria-label="Season Pass"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 pointer-events-auto"
    >
      <div className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-2xl border border-[#d4a145]/55 bg-[#211711] p-5 shadow-[0_24px_65px_rgba(0,0,0,0.85)]">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#f7ebd4] flex items-center gap-2">
              <Crown className="w-5 h-5 text-[#f0c265]" /> Season {bootstrap?.seasonNumber ?? 1} Pass · Sovereign Phoenix
            </h2>
            <p className="text-xs text-[#cbb99b]">
              60-Day Season · 50 Levels · {bootstrap?.serverNowMs ? `${daysLeft} days remaining` : 'Offline demo'}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close Season Pass"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#33241b] text-[#e6d5b8] hover:bg-[#4a3527] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Summary Banner */}
        <div className="p-4 rounded-xl border border-[#d4a145]/40 bg-[#18110c] flex flex-wrap items-center justify-between gap-4 mb-3">
          <div className="flex-1 min-w-[220px] space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-display font-bold text-[#f0c265]">Pass Level {currentLevel} / 50</span>
              <span className="text-[#cbb99b] tabular-nums">
                {xpIntoLevel} / {SEASON_XP_PER_LEVEL} XP to next
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-[#2b1e16] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#d4a145] to-[#ffae42]"
                style={{ width: `${Math.min(100, Math.round((xpIntoLevel / SEASON_XP_PER_LEVEL) * 100))}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFilterMode((m) => (m === 'all' ? 'milestones' : 'all'))}
              className="px-3 py-2 rounded-xl bg-[#2c1f17] border border-[#d4a145]/30 text-xs font-semibold text-[#e6d5b8] cursor-pointer"
            >
              {filterMode === 'all' ? 'Show Key Milestones' : 'Show All 50 Levels'}
            </button>

            {!premiumUnlocked ? (
              <button
                type="button"
                onClick={handleUnlockPremium}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#d95b26] to-[#e2a944] text-[#1c130d] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Gem className="w-3.5 h-3.5" /> Unlock Premium ({SEASON_PREMIUM_GEM_COST} Gems)
              </button>
            ) : (
              <span className="px-3 py-2 rounded-xl bg-[#233d2b] border border-[#5cb874]/40 text-xs font-bold text-[#a3f0b8] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Premium Active
              </span>
            )}
          </div>
        </div>

        {msg && (
          <div className="mb-3 px-3 py-2 rounded-xl bg-[#2a1d13] border border-[#d4a145]/40 text-xs text-[#ffe1a3]">
            {msg}
          </div>
        )}

        {/* 50-Level Free & Premium Track */}
        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {visibleLevels.map((lv) => {
            const reached = currentLevel >= lv.level;
            const freeClaimed = serverPlayer?.seasonPass?.claimedFreeLevels?.includes(lv.level);
            const premClaimed = serverPlayer?.seasonPass?.claimedPremiumLevels?.includes(lv.level);
            return (
              <div
                key={lv.level}
                className={`p-3 rounded-xl border grid sm:grid-cols-12 items-center gap-2.5 text-xs ${
                  reached ? 'border-[#e2a944]/45 bg-[#1b130d]' : 'border-[#d4a145]/15 bg-[#140e0a] opacity-80'
                }`}
              >
                <div className="sm:col-span-2 flex items-center gap-2">
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center font-display font-bold text-xs ${
                      reached ? 'bg-[#e2a944] text-[#1c130d]' : 'bg-[#2b1e16] text-[#9e8d74]'
                    }`}
                  >
                    {lv.level}
                  </span>
                  <div className="text-[11px] text-[#cbb99b]">Lv {lv.level}</div>
                </div>

                {/* Free Track */}
                <div className="sm:col-span-5 flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#16100b] border border-[#d4a145]/20">
                  <div className="min-w-0">
                    <div className="text-[10px] uppercase text-[#a8967a] font-bold">Free Track</div>
                    <div className="text-xs font-semibold text-[#f4ebd9] truncate flex items-center gap-1">
                      {lv.freeItemId ? <Award className="w-3.5 h-3.5 text-[#f0c265] shrink-0" /> : <Coins className="w-3.5 h-3.5 text-[#f4d06f] shrink-0" />}
                      <span className="truncate">{lv.freeLabel}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!reached || Boolean(freeClaimed)}
                    onClick={() => handleClaim(lv.level, 'free')}
                    className="px-3 py-1.5 rounded-lg bg-[#e2a944] disabled:bg-[#2d2118] disabled:text-[#7c6d5c] text-[11px] font-bold text-[#1c130d] cursor-pointer shrink-0"
                  >
                    {freeClaimed ? <Check className="w-3.5 h-3.5" /> : reached ? 'Claim' : 'Locked'}
                  </button>
                </div>

                {/* Premium Track */}
                <div className="sm:col-span-5 flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#241510] border border-[#d95838]/35">
                  <div className="min-w-0">
                    <div className="text-[10px] uppercase text-[#ff9f70] font-bold">Premium Track</div>
                    <div className="text-xs font-semibold text-[#ffe8d8] truncate flex items-center gap-1">
                      {lv.premiumItemId ? <Sparkles className="w-3.5 h-3.5 text-[#ff875c] shrink-0" /> : <Gem className="w-3.5 h-3.5 text-[#ff875c] shrink-0" />}
                      <span className="truncate">{lv.premiumLabel}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!reached || !premiumUnlocked || Boolean(premClaimed)}
                    onClick={() => handleClaim(lv.level, 'premium')}
                    className="px-3 py-1.5 rounded-lg bg-[#d95838] disabled:bg-[#2d2118] disabled:text-[#7c6d5c] text-[11px] font-bold text-white cursor-pointer shrink-0 flex items-center gap-1"
                  >
                    {premClaimed ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : !premiumUnlocked ? (
                      <Lock className="w-3 h-3" />
                    ) : reached ? (
                      'Claim'
                    ) : (
                      'Locked'
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
