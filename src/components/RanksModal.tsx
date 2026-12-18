import React, { useEffect, useState } from 'react';
import { Clock, Crown, Shield, Swords, Trophy, UserPlus, X } from 'lucide-react';
import { computeRankBadge, RANK_TIERS } from '../game/platformConfig';
import { apiFetch, ServerBootstrapData, ServerPlayerState } from '../services/api';
import { PublicProfile } from '../services/cloudSync';
import { RankBadgeSvg } from './RankBadgeSvg';

interface LeaderboardRow {
  uid: string;
  username: string;
  equippedTitle?: string | null;
  profileFrame?: string | null;
  nameColor?: string | null;
  profileShowcase?: string[];
  rankPoints: number;
  empireLevel: number;
  conquests: number;
  wins: number;
  fastestConquestSec: number | null;
  groupId: string | null;
}

interface RanksModalProps {
  isSignedIn: boolean;
  serverPlayer: ServerPlayerState | null;
  bootstrap: ServerBootstrapData | null;
  friendUids: string[];
  myGroupId: string;
  onAddFriend?: (uid: string, name: string) => void;
  onClose: () => void;
}

export const RanksModal: React.FC<RanksModalProps> = ({
  isSignedIn,
  serverPlayer,
  bootstrap,
  friendUids,
  myGroupId,
  onAddFriend,
  onClose,
}) => {
  const [scope, setScope] = useState<'global' | 'friends' | 'group' | 'season'>('global');
  const [sortBy, setSortBy] = useState<'rp' | 'empireLevel' | 'conquests' | 'fastestConquest'>('rp');
  const [rows, setRows] = useState<LeaderboardRow[]>(bootstrap?.leaderboard ?? []);
  const [selectedProfile, setSelectedProfile] = useState<(LeaderboardRow & { bio?: string; favChar?: string }) | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiFetch<{ ok: boolean; entries?: LeaderboardRow[] }>(
      `/api/ranks/leaderboard?sort=${sortBy}`,
      {},
      false,
    ).then((res) => {
      if (!cancelled && res.ok && res.entries) {
        setRows(res.entries);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [sortBy]);

  const rp = serverPlayer?.rankPoints ?? 0;
  const badge = computeRankBadge(rp);
  const seasonDaysLeft = bootstrap
    ? Math.max(1, Math.ceil((bootstrap.seasonEndsAtMs - Date.now()) / 86400_000))
    : 30;

  const filteredRows = rows.filter((r) => {
    if (scope === 'friends') return friendUids.includes(r.uid) || r.uid === serverPlayer?.uid;
    if (scope === 'group') return Boolean(myGroupId && r.groupId === myGroupId);
    return true;
  });

  const openProfile = (row: LeaderboardRow) => {
    setSelectedProfile({
      ...row,
      bio: 'Sworn defender of the Emberthrone frontier.',
      favChar: 'High Regent',
    });
  };

  return (
    <div
      role="dialog"
      aria-label="Ranks and Leaderboards"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 pointer-events-auto"
    >
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl border border-[#d4a145]/50 bg-[#211711] p-5 shadow-[0_24px_65px_rgba(0,0,0,0.85)]">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#f7ebd4] flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[#f0c265]" /> Ranks &amp; Leaderboards
            </h2>
            <p className="text-xs text-[#cbb99b]">
              Season {bootstrap?.seasonNumber ?? 1} · {seasonDaysLeft} days remaining
            </p>
          </div>
          <button
            type="button"
            aria-label="Close Ranks"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#33241b] text-[#e6d5b8] hover:bg-[#4a3527] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Player Rank Card + Ladder */}
        <div className="grid md:grid-cols-12 gap-4 mb-4">
          <div className="md:col-span-5 p-3.5 rounded-xl border border-[#d4a145]/35 bg-[#18110c] flex items-center gap-3.5">
            <RankBadgeSvg tier={badge.tier} division={badge.division} size={56} />
            <div className="min-w-0 flex-1">
              <div className="text-xs text-[#cbb99b] uppercase tracking-wider">Your Standing</div>
              <div className="font-display text-lg font-bold text-[#f7ebd4]">
                {badge.tier.name} {badge.division}
              </div>
              <div className="text-xs text-[#f0c265] font-semibold tabular-nums">
                {rp} RP {badge.nextTierRp ? `/ ${badge.nextTierRp} RP next tier` : '(Max Tier)'}
              </div>
              {isSignedIn && serverPlayer ? (
                <div className="flex gap-3 text-[11px] text-[#cbb99b] mt-1">
                  <span>Wins: {serverPlayer.wins}</span>
                  <span>Streak: {serverPlayer.winStreak}</span>
                  <span>Conquests: {serverPlayer.conquests}</span>
                </div>
              ) : (
                <div className="text-[11px] text-[#cbb99b] mt-1">Sign in to earn ranked points</div>
              )}
            </div>
          </div>

          <div className="md:col-span-7 p-3 rounded-xl border border-[#d4a145]/25 bg-[#18110c] overflow-x-auto">
            <div className="text-[11px] font-semibold text-[#cbb99b] mb-2">9 Rank Tiers</div>
            <div className="flex items-center gap-2.5 min-w-max">
              {RANK_TIERS.map((t) => {
                const active = t.id === badge.tier.id;
                return (
                  <div
                    key={t.id}
                    className={`flex flex-col items-center px-2 py-1.5 rounded-lg border ${
                      active ? 'border-[#e2a944] bg-[#2e2012]' : 'border-transparent opacity-80'
                    }`}
                  >
                    <RankBadgeSvg tier={t} division="I" size={28} />
                    <span className="text-[10px] font-semibold text-[#f4ebd9] mt-0.5">{t.name}</span>
                    <span className="text-[9px] text-[#cbb99b]">{t.minRp}+</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex gap-1 p-1 rounded-xl bg-[#160f0b] border border-[#d4a145]/25">
            {(['global', 'friends', 'group', 'season'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setScope(s)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                  scope === s ? 'bg-[#e2a944] text-[#1c130d]' : 'text-[#e6d5b8] hover:bg-[#2b1e16]'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-[#cbb99b]">Filter:</span>
            {(
              [
                { id: 'rp', label: 'Rank Points' },
                { id: 'empireLevel', label: 'Empire Lv' },
                { id: 'conquests', label: 'Conquests' },
                { id: 'fastestConquest', label: 'Fastest Conquest' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setSortBy(f.id)}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                  sortBy === f.id
                    ? 'border-[#e2a944] bg-[#2e2012] text-[#f7ebd4]'
                    : 'border-[#d4a145]/25 bg-[#160f0b] text-[#cbb99b]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Leaderboard Table */}
        <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
          {filteredRows.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#cbb99b]">
              No ranked entries in this filter yet. Conquer Ironhold or Sunreach in Campaign mode to climb!
            </div>
          ) : (
            filteredRows.map((r, i) => {
              const rBadge = computeRankBadge(r.rankPoints);
              return (
                <button
                  key={r.uid}
                  type="button"
                  onClick={() => openProfile(r)}
                  className="w-full p-2.5 rounded-xl border border-[#d4a145]/20 bg-[#18110c] hover:bg-[#261b13] flex items-center justify-between gap-3 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 text-center font-display font-bold text-sm text-[#f0c265]">
                      #{i + 1}
                    </span>
                    <RankBadgeSvg tier={rBadge.tier} division={rBadge.division} size={30} />
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-[#f7ebd4] truncate flex items-center gap-1.5">
                        <span>{r.username}</span>
                        {r.equippedTitle && (
                          <span className="px-1.5 py-0.5 rounded bg-[#2d2117] text-[10px] font-bold text-[#f0c265]">
                            {r.equippedTitle}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#cbb99b] flex items-center gap-2">
                        <span>{rBadge.tier.name} {rBadge.division}</span>
                        {r.profileShowcase && r.profileShowcase.length > 0 && (
                          <span className="text-[#ffe08a] truncate">· {r.profileShowcase.slice(0, 3).join(' · ')}</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-[#e6d5b8] tabular-nums shrink-0">
                    <span className="flex items-center gap-1">
                      <Crown className="w-3.5 h-3.5 text-[#f0c265]" /> Lv {r.empireLevel}
                    </span>
                    <span className="hidden sm:flex items-center gap-1">
                      <Swords className="w-3.5 h-3.5 text-[#ff8a73]" /> {r.conquests}
                    </span>
                    {r.fastestConquestSec !== null && (
                      <span className="hidden md:flex items-center gap-1 text-[#95d0f7]">
                        <Clock className="w-3.5 h-3.5" /> {r.fastestConquestSec}s
                      </span>
                    )}
                    <span className="font-bold text-[#f4d06f]">{r.rankPoints} RP</span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Public Profile Popover */}
        {selectedProfile && (
          <div className="mt-3 p-3.5 rounded-xl border border-[#e2a944]/50 bg-[#1a120d] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <RankBadgeSvg
                tier={computeRankBadge(selectedProfile.rankPoints).tier}
                division={computeRankBadge(selectedProfile.rankPoints).division}
                size={42}
              />
              <div>
                <div className="font-display font-bold text-sm text-[#f7ebd4] flex items-center gap-2">
                  {selectedProfile.username}
                  {selectedProfile.equippedTitle && (
                    <span className="px-2 py-0.5 rounded bg-[#2d2117] text-[10px] text-[#f0c265]">
                      {selectedProfile.equippedTitle}
                    </span>
                  )}
                  <span className="text-[11px] font-normal text-[#f0c265]">
                    {selectedProfile.rankPoints} RP · Lv {selectedProfile.empireLevel}
                  </span>
                </div>
                <div className="text-xs text-[#cbb99b]">{selectedProfile.bio}</div>
                {selectedProfile.profileShowcase && selectedProfile.profileShowcase.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-1">
                    {selectedProfile.profileShowcase.slice(0, 3).map((badgeName) => (
                      <span
                        key={badgeName}
                        className="px-2 py-0.5 rounded bg-[#261a11] border border-[#d4a145]/30 text-[10px] text-[#ffe1a3]"
                      >
                        {badgeName}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {onAddFriend && isSignedIn && selectedProfile.uid !== serverPlayer?.uid && (
                <button
                  type="button"
                  onClick={() => onAddFriend(selectedProfile.uid, selectedProfile.username)}
                  className="px-3 py-1.5 rounded-lg bg-[#e2a944] text-[#1c130d] text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" /> Add Friend
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedProfile(null)}
                className="px-2.5 py-1.5 rounded-lg bg-[#33241b] text-xs text-[#e6d5b8] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
