import React, { useState } from 'react';
import { Check, KeyRound, Lock, Sparkles, Wand2, X } from 'lucide-react';
import { apiFetch, ServerPlayerState } from '../services/api';

interface CreativeModalProps {
  isSignedIn: boolean;
  serverPlayer: ServerPlayerState | null;
  activeWorldIsCreative: boolean;
  onPlayerUpdated: (player: ServerPlayerState) => void;
  onEnableCreativeOnWorld: (enabled: boolean) => void;
  onOpenAuth: () => void;
  onClose: () => void;
}

export const CreativeModal: React.FC<CreativeModalProps> = ({
  isSignedIn,
  serverPlayer,
  activeWorldIsCreative,
  onPlayerUpdated,
  onEnableCreativeOnWorld,
  onOpenAuth,
  onClose,
}) => {
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const hasAccess = Boolean(
    serverPlayer &&
      (serverPlayer.role === 'Owner' ||
        serverPlayer.role === 'Admin' ||
        serverPlayer.role === 'Creative' ||
        serverPlayer.unlimitedMode),
  );

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    setBusy(true);
    setErr(null);
    setMsg(null);
    const res = await apiFetch<{ ok: boolean; message?: string; player?: ServerPlayerState; error?: string }>(
      '/api/codes/redeem',
      { method: 'POST', body: JSON.stringify({ code: code.trim() }) },
    );
    setBusy(false);
    if (res.ok && res.player) {
      onPlayerUpdated(res.player);
      setMsg(res.message || 'Access code redeemed!');
      setCode('');
    } else {
      setErr(res.error || 'Invalid or expired access code.');
    }
  };

  return (
    <div
      role="dialog"
      aria-label="Creative Access and Sandbox"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 pointer-events-auto"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#49c9a2]/50 bg-[#1a1815] p-5 shadow-[0_24px_65px_rgba(0,0,0,0.85)]">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xl font-bold text-[#aef5df] flex items-center gap-2">
            <Wand2 className="w-5 h-5" /> Creative Tools
          </h2>
          <button
            type="button"
            aria-label="Close Creative Modal"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#2a2520] text-[#e6d5b8] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!isSignedIn ? (
          <div className="p-4 rounded-xl bg-[#13110e] border border-[#d4a145]/30 text-center space-y-3">
            <Lock className="w-6 h-6 text-[#f0c265] mx-auto" />
            <p className="text-xs text-[#cbb99b]">
              Creative access is verified by the server. Sign in first to unlock or redeem an access code.
            </p>
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-4 py-2 rounded-xl bg-[#e2a944] text-[#1c130d] text-xs font-bold cursor-pointer"
            >
              Sign In
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {hasAccess ? (
              <div className="p-4 rounded-xl border border-[#49c9a2]/45 bg-[#122620] space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-[#9ef2d8]">
                  <Sparkles className="w-4 h-4" /> Creative Tools Authorized ({serverPlayer?.role})
                </div>
                <p className="text-[11px] text-[#cbeee3]">
                  Worlds with Creative enabled gain unlimited resources, instant construction, terrain brush, spawners,
                  weather/time controls, and 0.25×–10× speed. Creative worlds never grant RP or leaderboard progress.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onEnableCreativeOnWorld(!activeWorldIsCreative);
                    onClose();
                  }}
                  className="w-full py-2.5 rounded-xl bg-[#49c9a2] hover:bg-[#5fe0b9] text-xs font-bold text-[#0e211b] cursor-pointer"
                >
                  {activeWorldIsCreative ? 'Disable Creative on Current World' : 'Activate Creative on Current World'}
                </button>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-[#13110e] border border-[#d4a145]/25 text-xs text-[#cbb99b]">
                Creative access requires Admin permission or a valid server-issued secret access code.
              </div>
            )}

            <form onSubmit={handleRedeem} className="space-y-2.5 pt-2 border-t border-[#d4a145]/20">
              <label className="block text-xs font-semibold text-[#e6d5b8] flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-[#f0c265]" /> Redeem Secret Access / Reward Code
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Enter access code..."
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-xl bg-[#110c09] border border-[#d4a145]/35 text-xs text-[#f4ebd9] font-mono"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 rounded-xl bg-[#e2a944] text-[#1c130d] text-xs font-bold cursor-pointer"
                >
                  Redeem
                </button>
              </div>
              {err && <p className="text-xs text-[#ff8770]">{err}</p>}
              {msg && (
                <p className="text-xs text-[#9df29d] flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> {msg}
                </p>
              )}
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
