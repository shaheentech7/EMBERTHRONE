import React, { useMemo, useState } from 'react';
import { Award, BookOpen, Check, Lock, Search, Sparkles, X } from 'lucide-react';
import {
  CODEX_ENTRIES,
  CODEX_TABS,
  CodexEntryDef,
  CodexTabId,
  getCodexCompletionSummary,
  getDefaultDiscoveredCodexIds,
  getEntriesForCodexTab,
  isCodexTabComplete,
} from '../game/codexConfig';
import { CurrencyIcon, GameIcon } from '../game/iconSet';
import { apiFetch, ServerPlayerState } from '../services/api';
import { Codex3DViewer, Thumbnail3D } from './Thumbnail3D';

interface CodexModalProps {
  discoveredIds: string[];
  claimedTabsLocal: string[];
  isSignedIn: boolean;
  serverPlayer: ServerPlayerState | null;
  creativeEnabled?: boolean;
  onClaimTabLocal: (tabId: CodexTabId) => void;
  onPlayerUpdated: (player: ServerPlayerState) => void;
  onClose: () => void;
}

export const CodexModal: React.FC<CodexModalProps> = ({
  discoveredIds,
  claimedTabsLocal,
  isSignedIn,
  serverPlayer,
  creativeEnabled = false,
  onClaimTabLocal,
  onPlayerUpdated,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<CodexTabId>('buildings');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string>('building:town_hall');
  const [msg, setMsg] = useState<string | null>(null);
  const [busyTab, setBusyTab] = useState<string | null>(null);

  const effectiveDiscovered = useMemo(() => {
    const base = new Set([...getDefaultDiscoveredCodexIds(), ...discoveredIds]);
    if (creativeEnabled) {
      for (const e of CODEX_ENTRIES) base.add(e.id);
    }
    if (serverPlayer?.ownedItems) {
      for (const ownedId of serverPlayer.ownedItems) {
        if (ownedId.startsWith('pet_')) base.add(`companion:${ownedId.replace('pet_', '')}`);
        if (ownedId.startsWith('mount_')) base.add(`mount:${ownedId.includes('deer') ? 'deer' : ownedId.includes('boar') ? 'boar' : 'horse'}`);
        base.add(`item:${ownedId}`);
      }
    }
    return Array.from(base);
  }, [discoveredIds, creativeEnabled, serverPlayer?.ownedItems]);

  const discoveredSet = useMemo(() => new Set(effectiveDiscovered), [effectiveDiscovered]);
  const summary = useMemo(() => getCodexCompletionSummary(effectiveDiscovered), [effectiveDiscovered]);

  const tabEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return getEntriesForCodexTab(activeTab).filter((e) => {
      if (!q) return true;
      const unlocked = discoveredSet.has(e.id);
      const searchable = unlocked ? `${e.title} ${e.subtitle} ${e.summary}` : `${e.unlockHint} locked`;
      return searchable.toLowerCase().includes(q);
    });
  }, [activeTab, search, discoveredSet]);

  const selectedEntry: CodexEntryDef | null = useMemo(() => {
    return (
      CODEX_ENTRIES.find((e) => e.id === selectedId && e.tab === activeTab) ??
      tabEntries[0] ??
      getEntriesForCodexTab(activeTab)[0] ??
      null
    );
  }, [selectedId, activeTab, tabEntries]);

  const activeTabDef = CODEX_TABS.find((t) => t.id === activeTab)!;
  const activeTabComplete = isCodexTabComplete(activeTab, effectiveDiscovered);
  const claimedSet = new Set([...claimedTabsLocal, ...(serverPlayer?.codexClaimedTabs ?? [])]);
  const activeTabClaimed = claimedSet.has(activeTab);

  const handleClaimTabReward = async (tabId: CodexTabId) => {
    setMsg(null);
    if (isSignedIn) {
      setBusyTab(tabId);
      const res = await apiFetch<{
        ok: boolean;
        rewardCrowns?: number;
        rewardGems?: number;
        rewardTitle?: string;
        player?: ServerPlayerState;
        error?: string;
      }>('/api/codex/claim-tab', {
        method: 'POST',
        body: JSON.stringify({ tabId, discoveredIds: effectiveDiscovered }),
      });
      setBusyTab(null);
      if (res.ok && res.player) {
        onClaimTabLocal(tabId);
        onPlayerUpdated(res.player);
        setMsg(
          `Claimed +${res.rewardCrowns} Crowns, +${res.rewardGems} Gems & Title "${res.rewardTitle}"!`,
        );
        return;
      }
      setMsg(res.error || 'Could not claim Codex tab reward.');
      return;
    }

    onClaimTabLocal(tabId);
    setMsg(`Claimed local Gold Chest (+${activeTabDef.rewardCrowns} Valley Gold)! Sign in on Hub for Gems & Title.`);
  };

  return (
    <div
      role="dialog"
      aria-label="Emberthrone Codex"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-3 sm:p-4 pointer-events-auto"
    >
      <div className="w-full max-w-6xl h-[92vh] flex flex-col rounded-2xl border border-[#d4a145]/55 bg-[#201610] p-4 sm:p-5 shadow-[0_24px_70px_rgba(0,0,0,0.9)]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#2c1e15] border border-[#d4a145]/50 flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-[#f0c265]" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-[#f7ebd4] leading-tight">
                Royal Codex &amp; Encyclopedia
              </h2>
              <p className="text-xs text-[#cbb99b]">
                Discover buildings, warriors, monsters, empires, strategies &amp; companions to earn rewards.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-3 py-1.5 rounded-xl bg-[#140e0a] border border-[#d4a145]/35 text-xs">
              <div className="flex items-center justify-between gap-3 text-[#f0c265] font-bold">
                <span>Realm Discovered</span>
                <span className="tabular-nums">
                  {summary.discoveredCount}/{summary.totalCount} ({summary.percent}%)
                </span>
              </div>
              <div className="w-36 h-1.5 rounded-full bg-[#2e2017] overflow-hidden mt-1">
                <div
                  className="h-full bg-gradient-to-r from-[#d98a32] to-[#f4d06f]"
                  style={{ width: `${summary.percent}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Codex"
              className="p-2 rounded-xl bg-[#33241b] text-[#e6d5b8] hover:bg-[#4a3527] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 10 Category Tabs */}
        <div className="flex flex-wrap gap-1.5 pb-2.5 mb-2.5 border-b border-[#d4a145]/25 shrink-0">
          {CODEX_TABS.map((t) => {
            const entries = getEntriesForCodexTab(t.id);
            const found = entries.filter((e) => discoveredSet.has(e.id)).length;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setActiveTab(t.id);
                  const first = getEntriesForCodexTab(t.id)[0];
                  if (first) setSelectedId(first.id);
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#e2a944] text-[#1c130d] font-bold shadow'
                    : 'bg-[#17100b] text-[#e6d5b8] border border-[#d4a145]/25 hover:bg-[#2b1e16]'
                }`}
              >
                <GameIcon category={t.iconCategory} id={t.iconId} className="w-4 h-4 shrink-0" />
                <span>{t.label}</span>
                <span
                  className={`text-[10px] px-1 rounded tabular-nums ${
                    active ? 'bg-[#1c130d]/20 text-[#1c130d]' : 'bg-[#2b1e16] text-[#cbb99b]'
                  }`}
                >
                  {found}/{entries.length}
                </span>
              </button>
            );
          })}
        </div>

        {msg && (
          <div className="mb-2.5 px-3 py-2 rounded-xl bg-[#1a291f] border border-[#61c970]/50 text-xs font-semibold text-[#b3f5be] shrink-0">
            {msg}
          </div>
        )}

        {/* Tab Milestone Reward Strip + Search */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3 shrink-0">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-3.5 h-3.5 text-[#cbb99b] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Filter ${activeTabDef.label}...`}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-xs text-[#f4ebd9]"
            />
          </div>

          <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-[#160f0b] border border-[#d4a145]/35 text-xs">
            <Award className="w-4 h-4 text-[#f0c265] shrink-0" />
            <span className="text-[#cbb99b]">
              100% <strong className="text-[#f7ebd4]">{activeTabDef.label}</strong> Bonus:
            </span>
            <span className="inline-flex items-center gap-1 text-[#f4d06f] font-bold">
              <CurrencyIcon currency="gold_crowns" className="w-4 h-4" />
              {activeTabDef.rewardCrowns}
            </span>
            <span className="inline-flex items-center gap-1 text-[#ff875c] font-bold">
              <CurrencyIcon currency="ember_gems" className="w-4 h-4" />
              {activeTabDef.rewardGems}
            </span>
            <span className="hidden sm:inline text-[11px] text-[#e8cf9b]">Title: &ldquo;{activeTabDef.rewardTitle}&rdquo;</span>

            {activeTabClaimed ? (
              <span className="px-2.5 py-1 rounded-lg bg-[#22472d] text-[#9ff0ba] font-bold flex items-center gap-1">
                <Check className="w-3.5 h-3.5" /> Claimed
              </span>
            ) : (
              <button
                type="button"
                disabled={!activeTabComplete || busyTab === activeTab}
                onClick={() => handleClaimTabReward(activeTab)}
                className="px-3 py-1 rounded-lg bg-[#e2a944] hover:bg-[#f0be5e] disabled:bg-[#2d2118] disabled:text-[#8c7b63] text-[#1c130d] font-bold cursor-pointer disabled:cursor-not-allowed"
              >
                {activeTabComplete ? 'Claim Reward' : 'Locked'}
              </button>
            )}
          </div>
        </div>

        {/* Main Split: Grid Left + Detailed 3D Inspector Right */}
        <div className="flex-1 min-h-0 grid lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 overflow-y-auto pr-1 min-h-0">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {tabEntries.map((entry) => {
                const unlocked = discoveredSet.has(entry.id);
                const selected = selectedEntry?.id === entry.id;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => setSelectedId(entry.id)}
                    className={`text-left p-2.5 rounded-xl border-2 transition-all flex flex-col gap-2 cursor-pointer ${
                      selected
                        ? 'border-[#ffe073] bg-[#302117]'
                        : unlocked
                          ? 'border-[#d4a145]/30 bg-[#18110c] hover:border-[#d4a145]/70'
                          : 'border-[#4a372a]/40 bg-[#120d0a] hover:border-[#d4a145]/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="w-12 h-12 rounded-xl bg-[#241912] border border-[#d4a145]/25 flex items-center justify-center shrink-0 overflow-hidden">
                        {entry.preview3d ? (
                          <Thumbnail3D
                            target={entry.preview3d}
                            fallbackCategory={entry.iconCategory}
                            fallbackId={entry.iconId}
                            alt={entry.title}
                            silhouette={!unlocked}
                            className="w-11 h-11"
                          />
                        ) : (
                          <GameIcon
                            category={entry.iconCategory}
                            id={entry.iconId}
                            className={`w-8 h-8 ${!unlocked ? 'brightness-0 opacity-45' : ''}`}
                          />
                        )}
                      </div>
                      {!unlocked && (
                        <span className="px-1.5 py-0.5 rounded bg-[#291e17] text-[#cbb99b] text-[10px] font-bold flex items-center gap-0.5">
                          <Lock className="w-3 h-3" /> ???
                        </span>
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="font-display font-bold text-xs text-[#f7ebd4] truncate">
                        {unlocked ? entry.title : '??? (Locked)'}
                      </div>
                      <div className="text-[10px] text-[#cbb99b] truncate">
                        {unlocked ? entry.subtitle : entry.unlockHint}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Detailed Inspector */}
          <aside className="lg:col-span-5 rounded-2xl border border-[#d4a145]/35 bg-[#160f0b] p-4 flex flex-col gap-3 min-h-0 overflow-y-auto">
            {selectedEntry ? (
              (() => {
                const unlocked = discoveredSet.has(selectedEntry.id);
                return (
                  <>
                    <Codex3DViewer
                      target={selectedEntry.preview3d ?? null}
                      fallbackCategory={selectedEntry.iconCategory}
                      fallbackId={selectedEntry.iconId}
                      locked={!unlocked}
                      className="w-full h-48 shrink-0"
                    />

                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-lg font-bold text-[#f7ebd4]">
                          {unlocked ? selectedEntry.title : '??? — Undiscovered Entry'}
                        </h3>
                        <GameIcon
                          category={selectedEntry.iconCategory}
                          id={selectedEntry.iconId}
                          className={`w-8 h-8 shrink-0 ${!unlocked ? 'brightness-0 opacity-40' : ''}`}
                        />
                      </div>
                      <div className="text-[11px] font-semibold text-[#e2a944] mt-0.5">
                        {unlocked ? selectedEntry.subtitle : 'HOW TO UNLOCK'}
                      </div>
                      <p className="text-xs text-[#e6d5b8] mt-1.5 leading-relaxed">
                        {unlocked ? selectedEntry.summary : selectedEntry.unlockHint}
                      </p>
                    </div>

                    {unlocked && selectedEntry.stats.length > 0 && (
                      <div className="space-y-1.5 pt-2 border-t border-[#d4a145]/20">
                        <div className="text-[10px] uppercase tracking-wider font-bold text-[#cbb99b]">
                          Key Stats
                        </div>
                        {selectedEntry.stats.map((st) => {
                          const pct = Math.max(6, Math.min(100, Math.round((st.value / Math.max(1, st.max)) * 100)));
                          return (
                            <div key={st.label} className="space-y-0.5">
                              <div className="flex justify-between text-[11px]">
                                <span className="text-[#cbb99b]">{st.label}</span>
                                <span className="font-bold text-[#f7ebd4] tabular-nums">
                                  {st.value}
                                  {st.unit || ''}
                                </span>
                              </div>
                              <div className="h-1.5 rounded-full bg-[#2a1d14] overflow-hidden">
                                <div className="h-full rounded-full" style={{ width: `${pct}%`, background: st.color }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {unlocked && (selectedEntry.strongAgainst.length > 0 || selectedEntry.weakAgainst.length > 0) && (
                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#d4a145]/20 text-xs">
                        <div>
                          <div className="text-[10px] uppercase font-bold text-[#9ff0ba] mb-1">Strong Against</div>
                          {selectedEntry.strongAgainst.length === 0 ? (
                            <span className="text-[11px] text-[#9b8b72]">—</span>
                          ) : (
                            <div className="space-y-1">
                              {selectedEntry.strongAgainst.map((c) => (
                                <div key={c.label} className="flex items-center gap-1.5 text-[11px] text-[#e6d5b8]">
                                  <GameIcon category={c.category} id={c.id} className="w-4 h-4 shrink-0" />
                                  <span className="truncate">{c.label}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                        <div>
                          <div className="text-[10px] uppercase font-bold text-[#ff9b82] mb-1">Weak Against</div>
                          {selectedEntry.weakAgainst.length === 0 ? (
                            <span className="text-[11px] text-[#9b8b72]">—</span>
                          ) : (
                            <div className="space-y-1">
                              {selectedEntry.weakAgainst.map((c) => (
                                <div key={c.label} className="flex items-center gap-1.5 text-[11px] text-[#e6d5b8]">
                                  <GameIcon category={c.category} id={c.id} className="w-4 h-4 shrink-0" />
                                  <span className="truncate">{c.label}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {unlocked && selectedEntry.unlocks.length > 0 && (
                      <div className="pt-2 border-t border-[#d4a145]/20">
                        <div className="text-[10px] uppercase tracking-wider font-bold text-[#cbb99b] mb-1 flex items-center gap-1">
                          <Sparkles className="w-3 h-3 text-[#f0c265]" /> What It Unlocks
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {selectedEntry.unlocks.map((u) => (
                            <span
                              key={u}
                              className="px-2 py-0.5 rounded-lg bg-[#241912] border border-[#d4a145]/25 text-[11px] text-[#f4ebd9]"
                            >
                              {u}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                );
              })()
            ) : null}
          </aside>
        </div>
      </div>
    </div>
  );
};
