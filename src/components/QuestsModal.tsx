import React, { useState } from 'react';
import { Check, Coins, Flame, Gem, ScrollText, Sparkles, X } from 'lucide-react';
import {
  DAILY_QUESTS,
  getQuestStreakBonusMultiplier,
  WEEKLY_QUESTS,
} from '../game/progressionConfig';
import { apiFetch, ServerPlayerState } from '../services/api';

interface QuestsModalProps {
  isSignedIn: boolean;
  serverPlayer: ServerPlayerState | null;
  onPlayerUpdated: (player: ServerPlayerState) => void;
  onClose: () => void;
}

export const QuestsModal: React.FC<QuestsModalProps> = ({
  isSignedIn,
  serverPlayer,
  onPlayerUpdated,
  onClose,
}) => {
  const [tab, setTab] = useState<'daily' | 'weekly'>('daily');
  const [msg, setMsg] = useState<string | null>(null);

  const streak = serverPlayer?.quests?.questStreak ?? 0;
  const streakMult = getQuestStreakBonusMultiplier(streak);
  const quests = tab === 'daily' ? DAILY_QUESTS : WEEKLY_QUESTS;
  const progressMap =
    tab === 'daily'
      ? serverPlayer?.quests?.dailyProgress ?? {}
      : serverPlayer?.quests?.weeklyProgress ?? {};

  const handleClaim = async (questId: string) => {
    if (!isSignedIn) {
      setMsg('Sign in to claim Daily & Weekly Quests.');
      return;
    }
    const res = await apiFetch<{
      ok: boolean;
      crownsAwarded?: number;
      gemsAwarded?: number;
      player?: ServerPlayerState;
      error?: string;
    }>('/api/quests/claim', {
      method: 'POST',
      body: JSON.stringify({ questId }),
    });
    if (res.ok && res.player) {
      onPlayerUpdated(res.player);
      setMsg(`Quest claimed! +${res.crownsAwarded} Crowns, +${res.gemsAwarded} Gems + Season Pass XP!`);
    } else {
      setMsg(res.error || 'Could not claim quest.');
    }
  };

  return (
    <div
      role="dialog"
      aria-label="Daily and Weekly Quests"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 pointer-events-auto"
    >
      <div className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-2xl border border-[#d4a145]/55 bg-[#211711] p-5 shadow-[0_24px_65px_rgba(0,0,0,0.85)]">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#f7ebd4] flex items-center gap-2">
              <ScrollText className="w-5 h-5 text-[#f0c265]" /> Royal Quests &amp; Streaks
            </h2>
            <p className="text-xs text-[#cbb99b]">
              Complete Daily &amp; Weekly objectives for Crowns, Gems &amp; Season Pass XP
            </p>
          </div>
          <button
            type="button"
            aria-label="Close Quests"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#33241b] text-[#e6d5b8] hover:bg-[#4a3527] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Streak Banner */}
        <div className="p-3.5 rounded-xl border border-[#e05845]/45 bg-[#18110c] flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5">
            <Flame className="w-5 h-5 text-[#ff875c]" />
            <div>
              <div className="text-xs font-bold text-[#f7ebd4]">
                Daily Quest Streak: {streak} Day{streak === 1 ? '' : 's'}
              </div>
              <div className="text-[11px] text-[#cbb99b]">
                Finish all 3 Daily Quests each UTC day to raise your Crown bonus (currently {Math.round(streakMult * 100)}%)
              </div>
            </div>
          </div>
          <span className="px-3 py-1 rounded-lg bg-[#2e1c14] border border-[#ff875c]/40 text-xs font-bold text-[#ffad70]">
            +{Math.round((streakMult - 1) * 100)}% Crown Bonus
          </span>
        </div>

        {!isSignedIn && (
          <div className="mb-3 px-3 py-2 rounded-xl bg-[#18110c] border border-[#d4a145]/30 text-xs text-[#cbb99b]">
            Offline / Guest preview: Sign in to save quest progress and claim Season Pass XP on the server.
          </div>
        )}

        {msg && (
          <div className="mb-3 px-3 py-2 rounded-xl bg-[#2a1d13] border border-[#d4a145]/40 text-xs text-[#ffe1a3]">
            {msg}
          </div>
        )}

        <div className="flex gap-1.5 p-1 rounded-xl bg-[#160f0b] border border-[#d4a145]/25 mb-3">
          <button
            type="button"
            onClick={() => setTab('daily')}
            className={`flex-1 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
              tab === 'daily' ? 'bg-[#e2a944] text-[#1c130d]' : 'text-[#e6d5b8] hover:bg-[#2b1e16]'
            }`}
          >
            Daily Quests ({DAILY_QUESTS.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('weekly')}
            className={`flex-1 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
              tab === 'weekly' ? 'bg-[#e2a944] text-[#1c130d]' : 'text-[#e6d5b8] hover:bg-[#2b1e16]'
            }`}
          >
            Weekly Quests ({WEEKLY_QUESTS.length})
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
          {quests.map((q) => {
            const st = progressMap[q.id] || { progress: 0, claimed: false };
            const pct = Math.min(100, Math.round((st.progress / q.target) * 100));
            const complete = st.progress >= q.target;
            return (
              <div key={q.id} className="p-3.5 rounded-xl border border-[#d4a145]/30 bg-[#18110c] space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="font-display font-bold text-sm text-[#f7ebd4]">{q.title}</div>
                    <div className="text-xs text-[#cbb99b]">{q.description}</div>
                  </div>
                  <div className="flex items-center gap-2.5 text-xs font-bold">
                    <span className="text-[#f4d06f] flex items-center gap-1">
                      <Coins className="w-3.5 h-3.5" /> +{Math.round(q.rewardCrowns * streakMult)}
                    </span>
                    <span className="text-[#ff875c] flex items-center gap-1">
                      <Gem className="w-3.5 h-3.5" /> +{q.rewardGems}
                    </span>
                    <span className="text-[#8ad0ff] flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" /> +{q.passXp} XP
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex-1">
                    <div className="flex justify-between text-[11px] text-[#cbb99b] mb-1">
                      <span>Progress</span>
                      <span className="tabular-nums">
                        {st.progress} / {q.target}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#2b1e16] overflow-hidden">
                      <div className="h-full bg-[#e2a944]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!complete || st.claimed}
                    onClick={() => handleClaim(q.id)}
                    className="px-4 py-1.5 rounded-lg bg-[#e2a944] disabled:bg-[#2d2118] disabled:text-[#7c6d5c] text-xs font-bold text-[#1c130d] cursor-pointer flex items-center gap-1"
                  >
                    {st.claimed ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Claimed
                      </>
                    ) : complete ? (
                      'Claim'
                    ) : (
                      'In Progress'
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
