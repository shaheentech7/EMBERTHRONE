import React, { useMemo, useState } from 'react';
import { Award, Check, Crown, Sparkles, Trophy, X } from 'lucide-react';
import {
  ACHIEVEMENTS_CATALOG,
  AchievementCategory,
  getMasteryTier,
} from '../game/progressionConfig';
import { apiFetch, ServerPlayerState } from '../services/api';

interface AchievementsModalProps {
  isSignedIn: boolean;
  serverPlayer: ServerPlayerState | null;
  onPlayerUpdated: (player: ServerPlayerState) => void;
  onClose: () => void;
}

const CATEGORIES: Array<'All' | AchievementCategory> = [
  'All',
  'Builder',
  'Warrior',
  'Explorer',
  'Monster Hunter',
  'Social',
  'Collector',
];

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  isSignedIn,
  serverPlayer,
  onPlayerUpdated,
  onClose,
}) => {
  const [cat, setCat] = useState<'All' | AchievementCategory>('All');
  const [msg, setMsg] = useState<string | null>(null);

  const unlockedIds = serverPlayer?.achievements?.unlocked ?? [];
  const stats = serverPlayer?.achievements?.stats ?? {};
  const unlockedTitles = serverPlayer?.unlockedTitles ?? ['Valley Settler'];
  const equippedTitle = serverPlayer?.equippedTitle ?? null;
  const showcase = serverPlayer?.profileShowcase ?? [];

  const masteryXp = useMemo(
    () =>
      ACHIEVEMENTS_CATALOG.reduce(
        (acc, a) => (unlockedIds.includes(a.id) ? acc + a.masteryXp : acc),
        0,
      ),
    [unlockedIds],
  );
  const mastery = getMasteryTier(masteryXp);

  const filtered = ACHIEVEMENTS_CATALOG.filter((a) => cat === 'All' || a.category === cat);

  const handleEquipTitle = async (title: string | null) => {
    if (!isSignedIn) {
      setMsg('Sign in to equip titles on your profile.');
      return;
    }
    const res = await apiFetch<{ ok: boolean; player?: ServerPlayerState; error?: string }>(
      '/api/achievements/equip-title',
      { method: 'POST', body: JSON.stringify({ title }) },
    );
    if (res.ok && res.player) {
      onPlayerUpdated(res.player);
      setMsg(title ? `Equipped title "${title}"!` : 'Title cleared.');
    } else {
      setMsg(res.error || 'Could not update title.');
    }
  };

  const handleToggleShowcase = async (badgeName: string) => {
    if (!isSignedIn) {
      setMsg('Sign in to pin Showcase badges.');
      return;
    }
    const next = showcase.includes(badgeName)
      ? showcase.filter((x) => x !== badgeName)
      : [...showcase.slice(-2), badgeName];
    const res = await apiFetch<{ ok: boolean; player?: ServerPlayerState; error?: string }>(
      '/api/achievements/showcase',
      { method: 'POST', body: JSON.stringify({ badges: next }) },
    );
    if (res.ok && res.player) {
      onPlayerUpdated(res.player);
      setMsg('Profile Showcase updated (up to 3 pinned badges).');
    } else {
      setMsg(res.error || 'Could not update showcase.');
    }
  };

  return (
    <div
      role="dialog"
      aria-label="Achievements, Titles and Mastery"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 pointer-events-auto"
    >
      <div className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-2xl border border-[#d4a145]/55 bg-[#211711] p-5 shadow-[0_24px_65px_rgba(0,0,0,0.85)]">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#f7ebd4] flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[#f0c265]" /> Achievements, Titles &amp; Mastery
            </h2>
            <p className="text-xs text-[#cbb99b]">
              {unlockedIds.length} / {ACHIEVEMENTS_CATALOG.length} Achievements Unlocked · Mastery Tier: {mastery.name} Lv {mastery.level}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close Achievements"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#33241b] text-[#e6d5b8] hover:bg-[#4a3527] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Titles & 3-Slot Profile Showcase */}
        <div className="grid md:grid-cols-2 gap-3 mb-3">
          <div className="p-3 rounded-xl border border-[#d4a145]/35 bg-[#18110c] space-y-2">
            <div className="text-xs font-bold text-[#f0c265] flex items-center gap-1.5">
              <Crown className="w-3.5 h-3.5" /> Earned Titles ({unlockedTitles.length})
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
              {unlockedTitles.map((t) => {
                const active = equippedTitle === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => handleEquipTitle(active ? null : t)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                      active
                        ? 'bg-[#e2a944] text-[#1c130d]'
                        : 'bg-[#2a1f16] text-[#f4ebd9] hover:bg-[#3a2a1e]'
                    }`}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-3 rounded-xl border border-[#d4a145]/35 bg-[#18110c] space-y-2">
            <div className="text-xs font-bold text-[#f0c265] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Profile Showcase (Pin 3 Badges)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[0, 1, 2].map((idx) => (
                <span
                  key={idx}
                  className="px-2.5 py-1 rounded-lg border border-[#d4a145]/35 bg-[#140d09] text-[11px] text-[#ffe19c]"
                >
                  {showcase[idx] || `Empty Slot #${idx + 1}`}
                </span>
              ))}
            </div>
          </div>
        </div>

        {msg && (
          <div className="mb-2.5 px-3 py-1.5 rounded-xl bg-[#2a1d13] border border-[#d4a145]/40 text-xs text-[#ffe1a3]">
            {msg}
          </div>
        )}

        {/* Category Filter */}
        <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-[#160f0b] border border-[#d4a145]/25 mb-3">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                cat === c ? 'bg-[#e2a944] text-[#1c130d]' : 'text-[#e6d5b8] hover:bg-[#2b1e16]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pr-1">
          {filtered.map((ach) => {
            const done = unlockedIds.includes(ach.id);
            const cur = stats[ach.statKey] ?? 0;
            const pinned = showcase.includes(ach.title);
            return (
              <div
                key={ach.id}
                className={`p-3 rounded-xl border space-y-1.5 ${
                  done ? 'border-[#54a86e]/60 bg-[#17231a]' : 'border-[#d4a145]/20 bg-[#18110c]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[10px] uppercase font-bold text-[#f0c265]">{ach.category}</div>
                    <div className="font-display font-bold text-xs text-[#f7ebd4]">{ach.title}</div>
                  </div>
                  {done ? (
                    <span className="p-1 rounded bg-[#2b5234] text-[#9ef0b5]">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  ) : (
                    <Award className="w-4 h-4 text-[#7c6a54]" />
                  )}
                </div>
                <div className="text-[11px] text-[#cbb99b]">{ach.description}</div>
                <div className="flex items-center justify-between text-[10px] text-[#e6d5b8] pt-1">
                  <span>
                    {Math.min(cur, ach.target)} / {ach.target} · +{ach.rewardCrowns}C · +{ach.rewardGems}G
                  </span>
                  {done && (
                    <button
                      type="button"
                      onClick={() => handleToggleShowcase(ach.title)}
                      className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                        pinned ? 'bg-[#e2a944] text-[#1c130d]' : 'bg-[#2c2119] text-[#f0c265]'
                      }`}
                    >
                      {pinned ? 'Pinned' : 'Pin'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
