import React, { useEffect, useState } from 'react';
import { Award, Check, Crown, LogOut, Plus, Shield, Star, Swords, Users, X } from 'lucide-react';
import { isFirebaseConfigured } from '../firebase';
import { GROUP_PERKS } from '../game/platformConfig';
import type { CharacterConfig } from '../game/platformConfig';
import { WAR_MAX_ATTACKS_PER_MEMBER } from '../game/progressionConfig';
import { apiFetch, GroupWarRecord, ServerPlayerState } from '../services/api';
import {
  browsePublicGroups,
  createGroup,
  GroupMemberRecord,
  GroupRecord,
  joinGroupMember,
  leaveGroupMember,
  listGroupMembers,
  updateCloudProfile,
} from '../services/cloudSync';

interface GroupsModalProps {
  isSignedIn: boolean;
  myUid: string;
  myName: string;
  myGroupId: string;
  activeCharacter: CharacterConfig;
  isAdmin?: boolean;
  onPlayerUpdated?: (player: ServerPlayerState) => void;
  onGroupChanged: (groupId: string, groupTag: string) => void;
  onOpenAuth: () => void;
  onClose: () => void;
}

export const GroupsModal: React.FC<GroupsModalProps> = ({
  isSignedIn,
  myUid,
  myName,
  myGroupId,
  activeCharacter,
  isAdmin,
  onPlayerUpdated,
  onGroupChanged,
  onOpenAuth,
  onClose,
}) => {
  const [tab, setTab] = useState<'hall' | 'wars'>('hall');
  const [groups, setGroups] = useState<GroupRecord[]>([]);
  const [members, setMembers] = useState<GroupMemberRecord[]>([]);
  const [activeWar, setActiveWar] = useState<GroupWarRecord | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [tag, setTag] = useState('EMBR');
  const [desc, setDesc] = useState('Loyal shieldbearers united across the realm.');
  const [privacy, setPrivacy] = useState<'open' | 'request' | 'invite'>('open');
  const [limit, setLimit] = useState(25);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const loadAll = async () => {
    const list = await browsePublicGroups();
    setGroups(list);
    if (myGroupId) {
      const m = await listGroupMembers(myGroupId);
      setMembers(m);
    }
    const warRes = await apiFetch<{ ok: boolean; activeWar?: GroupWarRecord | null }>(
      `/api/wars/state?groupId=${encodeURIComponent(myGroupId || '')}`,
    );
    if (warRes.ok) {
      setActiveWar(warRes.activeWar ?? null);
    }
  };

  useEffect(() => {
    if (isFirebaseConfigured && isSignedIn) {
      loadAll();
    }
  }, [isSignedIn, myGroupId]);

  const activeGroup = groups.find((g) => g.groupId === myGroupId) ?? null;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const gid = await createGroup({
      leaderUid: myUid,
      leaderName: myName,
      name: name.trim(),
      tag: tag.trim() || 'EMBR',
      description: desc.trim(),
      privacy,
      memberLimit: limit,
      emblem: { icon: activeCharacter.emblem.icon, color: activeCharacter.primaryColor },
      characterSnapshot: activeCharacter,
    });
    if (gid) {
      const cleanTag = tag.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'EMBR';
      await updateCloudProfile(myUid, { groupId: gid, groupTag: cleanTag });
      onGroupChanged(gid, cleanTag);
      setShowCreate(false);
      setMsg('Alliance Group founded!');
      await loadAll();
    }
  };

  const handleJoin = async (g: GroupRecord) => {
    await joinGroupMember(g.groupId, myUid, myName, activeCharacter);
    await updateCloudProfile(myUid, { groupId: g.groupId, groupTag: g.tag });
    onGroupChanged(g.groupId, g.tag);
    setMsg(`Joined [${g.tag}] ${g.name}!`);
    await loadAll();
  };

  const handleLeave = async () => {
    if (!myGroupId) return;
    await leaveGroupMember(myGroupId, myUid);
    await updateCloudProfile(myUid, { groupId: '', groupTag: '' });
    onGroupChanged('', '');
    setConfirmLeave(false);
    setMembers([]);
    setMsg('Left the group.');
  };

  return (
    <div
      role="dialog"
      aria-label="Alliance Groups"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 pointer-events-auto"
    >
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl border border-[#d4a145]/50 bg-[#211711] p-5 shadow-[0_24px_65px_rgba(0,0,0,0.85)]">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 className="font-display text-xl font-bold text-[#f7ebd4] flex items-center gap-2">
            <Shield className="w-5 h-5 text-[#f0c265]" /> Alliance Groups
          </h2>
          <button
            type="button"
            aria-label="Close Groups"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#33241b] text-[#e6d5b8] hover:bg-[#4a3527] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!isFirebaseConfigured ? (
          <div className="p-6 rounded-xl border border-[#d4a145]/30 bg-[#18110c] text-center text-xs text-[#cbb99b]">
            <div className="font-bold text-[#f0c265] mb-1">Unavailable offline</div>
            Groups and shared alliance halls require Firebase online configuration.
          </div>
        ) : !isSignedIn ? (
          <div className="p-6 rounded-xl border border-[#d4a145]/30 bg-[#18110c] text-center space-y-3">
            <div className="text-sm font-bold text-[#f4ebd9]">Sign in to create or join Alliance Groups</div>
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-5 py-2 rounded-xl bg-[#e2a944] text-[#1c130d] text-xs font-bold cursor-pointer"
            >
              Sign In
            </button>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto space-y-4 pr-1">
            <div className="flex gap-1.5 p-1 rounded-xl bg-[#160f0b] border border-[#d4a145]/25">
              <button
                type="button"
                onClick={() => setTab('hall')}
                className={`flex-1 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                  tab === 'hall' ? 'bg-[#e2a944] text-[#1c130d]' : 'text-[#e6d5b8] hover:bg-[#2b1e16]'
                }`}
              >
                Alliance Hall &amp; Browse
              </button>
              <button
                type="button"
                onClick={() => setTab('wars')}
                className={`flex-1 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                  tab === 'wars' ? 'bg-[#d95838] text-white' : 'text-[#e6d5b8] hover:bg-[#2b1e16]'
                }`}
              >
                <Swords className="w-3.5 h-3.5" /> Group Wars (2-Day)
              </button>
            </div>

            {msg && (
              <div className="px-3 py-2 rounded-xl bg-[#1a120d] border border-[#d4a145]/35 text-xs text-[#f0c265]">
                {msg}
              </div>
            )}

            {tab === 'wars' ? (
              <div className="space-y-3">
                {!myGroupId ? (
                  <div className="p-5 rounded-xl border border-[#d4a145]/30 bg-[#18110c] text-center text-xs text-[#cbb99b]">
                    Join or found an Alliance Group in the Alliance Hall tab to enter 2-Day Group Wars!
                  </div>
                ) : !activeWar ? (
                  <div className="p-5 rounded-xl border border-[#d4a145]/35 bg-[#18110c] text-center space-y-3">
                    <div className="font-display font-bold text-base text-[#f7ebd4]">
                      Ready for a 2-Day Alliance War
                    </div>
                    <p className="text-xs text-[#cbb99b]">
                      Match your roster against a rival bastion. Each member gets {WAR_MAX_ATTACKS_PER_MEMBER} attacks to score up to 3 Stars per base!
                    </p>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await apiFetch<{ ok: boolean; war?: GroupWarRecord; error?: string }>(
                          '/api/wars/start',
                          {
                            method: 'POST',
                            body: JSON.stringify({ groupId: myGroupId, groupName: activeGroup?.name || myGroupId }),
                          },
                        );
                        if (res.ok && res.war) {
                          setActiveWar(res.war);
                          setMsg('2-Day Group War started! Choose enemy bases below.');
                        } else {
                          setMsg(res.error || 'Could not start war.');
                        }
                      }}
                      className="px-5 py-2.5 rounded-xl bg-[#d95838] hover:bg-[#eb6948] text-xs font-bold text-white cursor-pointer"
                    >
                      Start Clan Matchmaking War
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="p-4 rounded-xl border border-[#d95838]/55 bg-[#1b110d] flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-[11px] uppercase font-bold text-[#ff9f70]">
                          2-Day Group War · Status: {activeWar.status.toUpperCase()}
                        </div>
                        <div className="font-display text-lg font-bold text-[#f7ebd4]">
                          {activeWar.groupAName} ({activeWar.scoreAStars}★ / {activeWar.scoreADestruction}%) vs{' '}
                          {activeWar.groupBName} ({activeWar.scoreBStars}★ / {activeWar.scoreBDestruction}%)
                        </div>
                        <div className="text-xs text-[#cbb99b]">
                          Your Attacks Used: {activeWar.attacksUsedByUid?.[myUid] ?? 0} / {WAR_MAX_ATTACKS_PER_MEMBER}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {isAdmin && activeWar.status !== 'ended' && (
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await apiFetch<{ ok: boolean; war?: GroupWarRecord }>('/api/admin/wars/advance', {
                                method: 'POST',
                                body: JSON.stringify({ warId: activeWar.id }),
                              });
                              if (res.ok && res.war) setActiveWar(res.war);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#382118] border border-[#e05845]/40 text-xs font-bold text-[#ffe0cc] cursor-pointer"
                          >
                            Admin: Advance Phase
                          </button>
                        )}
                        {activeWar.status === 'ended' && (
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await apiFetch<{
                                ok: boolean;
                                won?: boolean;
                                reward?: { crowns: number; gems: number };
                                player?: ServerPlayerState;
                                error?: string;
                              }>('/api/wars/claim', {
                                method: 'POST',
                                body: JSON.stringify({ warId: activeWar.id }),
                              });
                              if (res.ok) {
                                if (res.player) onPlayerUpdated?.(res.player);
                                setMsg(
                                  `${res.won ? 'Victory' : 'Participation'} War Chest claimed! +${res.reward?.crowns}C, +${res.reward?.gems}G`,
                                );
                              } else {
                                setMsg(res.error || 'Could not claim War Chest.');
                              }
                            }}
                            className="px-4 py-2 rounded-lg bg-[#e2a944] text-[#1c130d] text-xs font-bold cursor-pointer"
                          >
                            Claim War Chest
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-2.5">
                      {activeWar.targets.map((t, idx) => (
                        <div
                          key={t.uid}
                          className="p-3 rounded-xl border border-[#d4a145]/25 bg-[#18110c] flex items-center justify-between gap-2"
                        >
                          <div>
                            <div className="font-bold text-xs text-[#f7ebd4]">
                              #{idx + 1} {t.username} (Lv {t.empireLevel})
                            </div>
                            <div className="text-[11px] text-[#cbb99b] flex items-center gap-2 mt-0.5">
                              <span>Power {t.power}</span>
                              <span className="flex items-center gap-0.5 text-[#f0c265]">
                                {[1, 2, 3].map((s) => (
                                  <Star
                                    key={s}
                                    className={`w-3 h-3 ${s <= t.bestStars ? 'fill-current text-[#f0c265]' : 'text-[#4d3c2e]'}`}
                                  />
                                ))}
                                <span className="ml-1">{t.bestDestruction}%</span>
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={
                              activeWar.status !== 'battle' ||
                              (activeWar.attacksUsedByUid?.[myUid] ?? 0) >= WAR_MAX_ATTACKS_PER_MEMBER
                            }
                            onClick={async () => {
                              const res = await apiFetch<{
                                ok: boolean;
                                stars?: number;
                                destruction?: number;
                                war?: GroupWarRecord;
                                player?: ServerPlayerState;
                                error?: string;
                              }>('/api/wars/attack', {
                                method: 'POST',
                                body: JSON.stringify({ warId: activeWar.id, targetUid: t.uid }),
                              });
                              if (res.ok && res.war) {
                                setActiveWar(res.war);
                                if (res.player) onPlayerUpdated?.(res.player);
                                setMsg(`War Attack Result: ${res.stars}★ (${res.destruction}% destruction)!`);
                              } else {
                                setMsg(res.error || 'Attack failed.');
                              }
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#d95838] disabled:bg-[#2f2219] disabled:text-[#7c6d5c] text-xs font-bold text-white cursor-pointer"
                          >
                            Attack
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <>

            {myGroupId && (
              <section className="p-4 rounded-xl border border-[#e2a944]/55 bg-[#1a120c] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs text-[#f0c265] font-bold">
                      [{activeGroup?.tag || 'ALLY'}] Your Alliance Hall
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#f7ebd4]">
                      {activeGroup?.name || myGroupId}
                    </h3>
                    <p className="text-xs text-[#cbb99b]">{activeGroup?.description}</p>
                  </div>
                  {!confirmLeave ? (
                    <button
                      type="button"
                      onClick={() => setConfirmLeave(true)}
                      className="px-3 py-1.5 rounded-lg bg-[#4d1e18] text-xs font-semibold text-[#ffd8d1] flex items-center gap-1 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Leave Group
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleLeave}
                      className="px-3 py-1.5 rounded-lg bg-[#c93f32] text-xs font-bold text-white cursor-pointer"
                    >
                      Confirm Leave
                    </button>
                  )}
                </div>

                {/* Members Banner showing members' characters */}
                <div>
                  <div className="text-xs font-semibold text-[#e6d5b8] mb-2">
                    Group Banner — Members ({members.length})
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {members.map((m) => (
                      <div
                        key={m.uid}
                        className="px-3 py-2 rounded-xl border border-[#d4a145]/30 bg-[#251a12] flex items-center gap-2"
                      >
                        <div
                          className="w-6 h-6 rounded-full border border-white/30 flex items-center justify-center text-[10px] font-bold text-white"
                          style={{ background: m.characterSnapshot?.primaryColor || '#8c2d23' }}
                        >
                          {m.username.slice(0, 1).toUpperCase()}
                        </div>
                        <div className="text-xs">
                          <div className="font-bold text-[#f7ebd4]">{m.username}</div>
                          <div className="text-[10px] text-[#f0c265]">{m.role}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-2 pt-2 border-t border-[#d4a145]/20">
                  {GROUP_PERKS.map((perk) => (
                    <div key={perk.level} className="p-2.5 rounded-lg bg-[#140d09] border border-[#d4a145]/20 text-[11px]">
                      <div className="font-bold text-[#f0c265] flex items-center gap-1">
                        <Award className="w-3.5 h-3.5" /> Lv {perk.level}: {perk.title}
                      </div>
                      <div className="text-[#cbb99b] mt-0.5">{perk.desc}</div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-sm text-[#f4ebd9] flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#f0c265]" /> Browse Groups
              </h3>
              <button
                type="button"
                onClick={() => setShowCreate((v) => !v)}
                className="px-3.5 py-1.5 rounded-xl bg-[#e2a944] text-[#1c130d] text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Create Group
              </button>
            </div>

            {showCreate && (
              <form
                onSubmit={handleCreate}
                className="p-4 rounded-xl border border-[#d4a145]/40 bg-[#18110c] space-y-3"
              >
                <div className="grid sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    required
                    maxLength={32}
                    placeholder="Group Name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#120c08] border border-[#d4a145]/30 text-xs text-[#f4ebd9]"
                  />
                  <input
                    type="text"
                    required
                    maxLength={4}
                    placeholder="Tag (3-4)"
                    value={tag}
                    onChange={(e) => setTag(e.target.value)}
                    className="px-3 py-2 rounded-lg bg-[#120c08] border border-[#d4a145]/30 text-xs text-[#f4ebd9] uppercase"
                  />
                </div>
                <input
                  type="text"
                  maxLength={140}
                  placeholder="Group motto / description"
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#120c08] border border-[#d4a145]/30 text-xs text-[#f4ebd9]"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs text-[#cbb99b]">
                    <select
                      value={privacy}
                      onChange={(e) => setPrivacy(e.target.value as 'open' | 'request' | 'invite')}
                      className="px-2.5 py-1.5 rounded-lg bg-[#120c08] border border-[#d4a145]/30 text-[#f4ebd9]"
                    >
                      <option value="open">Open Join</option>
                      <option value="request">Request to Join</option>
                      <option value="invite">Invite Only</option>
                    </select>
                    <input
                      type="number"
                      min={5}
                      max={100}
                      value={limit}
                      onChange={(e) => setLimit(Number(e.target.value))}
                      className="w-20 px-2.5 py-1.5 rounded-lg bg-[#120c08] border border-[#d4a145]/30 text-[#f4ebd9]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#e2a944] text-[#1c130d] text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" /> Found Group
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-2">
              {groups.map((g) => (
                <div
                  key={g.groupId}
                  className="p-3 rounded-xl border border-[#d4a145]/25 bg-[#18110c] flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-1.5 py-0.5 rounded bg-[#2d2117] text-[#f0c265] text-[10px] font-bold">
                        [{g.tag}]
                      </span>
                      <span className="font-display font-bold text-sm text-[#f7ebd4]">{g.name}</span>
                      <span className="text-[11px] text-[#cbb99b] flex items-center gap-1">
                        <Crown className="w-3 h-3 text-[#f0c265]" /> Lv {g.level}
                      </span>
                    </div>
                    <p className="text-xs text-[#cbb99b] mt-0.5">{g.description}</p>
                  </div>
                  {g.groupId !== myGroupId && (
                    <button
                      type="button"
                      onClick={() => handleJoin(g)}
                      className="px-3.5 py-1.5 rounded-lg bg-[#e2a944] text-[#1c130d] text-xs font-bold cursor-pointer"
                    >
                      {g.privacy === 'open' ? 'Join' : 'Request Join'}
                    </button>
                  )}
                </div>
              ))}
              {groups.length === 0 && (
                <div className="text-xs text-[#cbb99b]/75 text-center py-4">
                  No public groups yet — create the first Alliance Group above!
                </div>
              )}
            </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
