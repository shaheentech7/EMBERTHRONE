import React, { useState } from 'react';
import { Heart, PawPrint, Sparkles, X } from 'lucide-react';
import type { CharacterConfig } from '../game/platformConfig';
import { COMPANION_DEFS, getCompanionLevelFromXp } from '../game/progressionConfig';
import { apiFetch, PlayerEquippedMap, ServerPlayerState } from '../services/api';
import { Preview3DCanvas } from './Preview3DCanvas';

interface CompanionsModalProps {
  isSignedIn: boolean;
  serverPlayer: ServerPlayerState | null;
  activeCharacter: CharacterConfig;
  onPlayerUpdated: (player: ServerPlayerState) => void;
  onEquippedUpdated: (equipped: PlayerEquippedMap) => void;
  onClose: () => void;
}

export const CompanionsModal: React.FC<CompanionsModalProps> = ({
  isSignedIn,
  serverPlayer,
  activeCharacter,
  onPlayerUpdated,
  onEquippedUpdated,
  onClose,
}) => {
  const [selectedId, setSelectedId] = useState<string>(COMPANION_DEFS[0].id);
  const [msg, setMsg] = useState<string | null>(null);

  const owned = serverPlayer?.ownedItems ?? [];
  const equippedPet = serverPlayer?.equipped?.companion ?? null;
  const equippedMount = serverPlayer?.equipped?.mount ?? null;
  const selectedDef = COMPANION_DEFS.find((c) => c.id === selectedId) ?? COMPANION_DEFS[0];
  const isSelectedOwned = owned.includes(selectedDef.id);
  const compState = serverPlayer?.companions?.[selectedDef.id] ?? { level: 1, xp: 0, lastFedAt: 0, lastPlayedAt: 0 };
  const lv = getCompanionLevelFromXp(compState.xp);

  const runAction = async (companionId: string, action: 'feed' | 'play' | 'equip' | 'adopt_starter') => {
    if (!isSignedIn) {
      setMsg('Sign in to bond with Companions, level them up, and equip Mounts.');
      return;
    }
    const res = await apiFetch<{ ok: boolean; player?: ServerPlayerState; error?: string }>(
      '/api/companions/action',
      { method: 'POST', body: JSON.stringify({ companionId, action }) },
    );
    if (res.ok && res.player) {
      onPlayerUpdated(res.player);
      onEquippedUpdated(res.player.equipped);
      setMsg(
        action === 'adopt_starter'
          ? 'Adopted & equipped Ember Wolf Pup!'
          : action === 'equip'
            ? `Updated equipped ${selectedDef.kind}!`
            : `${selectedDef.name} loved that! (+XP)`,
      );
    } else {
      setMsg(res.error || 'Companion action failed.');
    }
  };

  return (
    <div
      role="dialog"
      aria-label="Companions and Mounts"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 pointer-events-auto"
    >
      <div className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-2xl border border-[#d4a145]/55 bg-[#211711] p-5 shadow-[0_24px_65px_rgba(0,0,0,0.85)]">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#f7ebd4] flex items-center gap-2">
              <PawPrint className="w-5 h-5 text-[#f0c265]" /> Companions &amp; Mounts Stables
            </h2>
            <p className="text-xs text-[#cbb99b]">
              Adopt loyal valley pets &amp; swift mounts · Feed and play to level them up for gentle convenience perks
            </p>
          </div>
          <button
            type="button"
            aria-label="Close Companions"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#33241b] text-[#e6d5b8] hover:bg-[#4a3527] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {msg && (
          <div className="mb-3 px-3 py-2 rounded-xl bg-[#2a1d13] border border-[#d4a145]/40 text-xs text-[#ffe1a3]">
            {msg}
          </div>
        )}

        <div className="grid md:grid-cols-12 gap-4 flex-1 min-h-0">
          {/* Left 3D Preview & Care Panel */}
          <div className="md:col-span-5 p-4 rounded-xl border border-[#d4a145]/35 bg-[#18110c] flex flex-col gap-3">
            <Preview3DCanvas
              mode="character"
              characterConfig={activeCharacter}
              loadout={selectedDef.kind === 'mount' ? { mountId: selectedDef.id } : undefined}
              emote={selectedDef.kind === 'mount' ? 'ride' : 'pet'}
              className="w-full h-52"
            />
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display font-bold text-base text-[#f7ebd4]">{selectedDef.name}</h3>
                <span className="px-2 py-0.5 rounded bg-[#2d2117] text-[10px] font-bold text-[#f0c265] uppercase">
                  {selectedDef.kind} · Lv {lv}/{selectedDef.maxLevel}
                </span>
              </div>
              <p className="text-xs text-[#cbb99b] mt-1">{selectedDef.lore}</p>
              <div className="mt-2 px-2.5 py-1.5 rounded-lg bg-[#1d2e22] border border-[#4cb87f]/35 text-[11px] font-semibold text-[#a5f2c0] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 shrink-0" /> Perk: {selectedDef.perkLabel}
              </div>
            </div>

            {isSelectedOwned ? (
              <div className="space-y-2 mt-auto">
                <div>
                  <div className="flex justify-between text-[11px] text-[#cbb99b] mb-1">
                    <span>Bond XP</span>
                    <span>{compState.xp % 100} / 100</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#2b1e16] overflow-hidden">
                    <div className="h-full bg-[#e2a944]" style={{ width: `${compState.xp % 100}%` }} />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => runAction(selectedDef.id, 'feed')}
                    className="py-2 rounded-lg bg-[#33241b] hover:bg-[#493427] text-xs font-bold text-[#f4ebd9] cursor-pointer"
                  >
                    Feed (+35)
                  </button>
                  <button
                    type="button"
                    onClick={() => runAction(selectedDef.id, 'play')}
                    className="py-2 rounded-lg bg-[#33241b] hover:bg-[#493427] text-xs font-bold text-[#f4ebd9] flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Heart className="w-3.5 h-3.5 text-[#ff8770]" /> Play
                  </button>
                  <button
                    type="button"
                    onClick={() => runAction(selectedDef.id, 'equip')}
                    className="py-2 rounded-lg bg-[#e2a944] hover:bg-[#f0be5e] text-xs font-bold text-[#1c130d] cursor-pointer"
                  >
                    {(selectedDef.kind === 'mount' ? equippedMount : equippedPet) === selectedDef.id ? 'Unequip' : 'Equip'}
                  </button>
                </div>
              </div>
            ) : selectedDef.id === 'pet_wolf_pup' ? (
              <button
                type="button"
                onClick={() => runAction('pet_wolf_pup', 'adopt_starter')}
                className="mt-auto py-2.5 rounded-xl bg-[#e2a944] hover:bg-[#f0be5e] text-xs font-bold text-[#1c130d] cursor-pointer"
              >
                Adopt Free Starter Companion
              </button>
            ) : (
              <div className="mt-auto p-2.5 rounded-lg bg-[#140e0a] border border-[#d4a145]/20 text-[11px] text-[#cbb99b]">
                Unlock {selectedDef.name} in the Royal Store or Season Pass to care for &amp; equip it.
              </div>
            )}
          </div>

          {/* Right Roster Grid */}
          <div className="md:col-span-7 overflow-y-auto grid sm:grid-cols-2 gap-2.5 pr-1 content-start">
            {COMPANION_DEFS.map((c) => {
              const isOwned = owned.includes(c.id);
              const isEq = equippedPet === c.id || equippedMount === c.id;
              const st = serverPlayer?.companions?.[c.id];
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedId(c.id)}
                  className={`p-3 rounded-xl border text-left space-y-1 cursor-pointer transition-colors ${
                    selectedId === c.id
                      ? 'border-[#e2a944] bg-[#2a1d13]'
                      : isOwned
                        ? 'border-[#54a86e]/40 bg-[#18110c]'
                        : 'border-[#d4a145]/20 bg-[#140d09] opacity-80'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-sm text-[#f7ebd4]">{c.name}</span>
                    {isEq ? (
                      <span className="px-1.5 py-0.5 rounded bg-[#e2a944] text-[10px] font-bold text-[#1c130d]">
                        Equipped
                      </span>
                    ) : isOwned ? (
                      <span className="px-1.5 py-0.5 rounded bg-[#233d2b] text-[10px] font-bold text-[#9ef0b5]">
                        Lv {getCompanionLevelFromXp(st?.xp ?? 0)}
                      </span>
                    ) : (
                      <span className="text-[10px] text-[#9e8d74] uppercase">{c.kind}</span>
                    )}
                  </div>
                  <div className="text-[11px] text-[#f0c265]">{c.perkLabel}</div>
                  <div className="text-[11px] text-[#cbb99b] line-clamp-2">{c.lore}</div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
