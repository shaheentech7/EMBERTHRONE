import React, { useEffect, useState } from 'react';
import { Newspaper, Play, Power, Settings, Sparkles } from 'lucide-react';
import { EmberthroneCrest } from './Icons';

export interface DesktopBridge {
  isDesktop: boolean;
  platform: string;
  getInfo: () => Promise<{ version: string; platform: string; savesDir: string; isPackaged: boolean }>;
  saveWorldBackup: (worldId: string, jsonContent: string) => Promise<{ ok: boolean; path?: string; error?: string }>;
  openSavesFolder: () => Promise<{ ok: boolean; dir?: string; error?: string }>;
  notify: (title: string, body: string) => Promise<{ ok: boolean }>;
  windowAction: (action: 'minimize' | 'toggle-fullscreen' | 'quit') => Promise<{ ok: boolean }>;
  onUpdateStatus?: (cb: (payload: { status: 'available' | 'downloaded' }) => void) => () => void;
}

export function getDesktopBridge(): DesktopBridge | null {
  if (typeof window === 'undefined') return null;
  const bridge = (window as unknown as { emberthroneDesktop?: DesktopBridge }).emberthroneDesktop;
  return bridge?.isDesktop ? bridge : null;
}

interface DesktopLauncherProps {
  onPlay: () => void;
  onOpenSettings: () => void;
  patchNotes?: Array<{ title: string; body: string }>;
}

export const DesktopLauncher: React.FC<DesktopLauncherProps> = ({
  onPlay,
  onOpenSettings,
  patchNotes = [],
}) => {
  const bridge = getDesktopBridge();
  const [version, setVersion] = useState('1.0.0');
  const [progress, setProgress] = useState(28);
  const [showNotes, setShowNotes] = useState(false);

  useEffect(() => {
    if (!bridge) return;
    void bridge.getInfo().then((info) => {
      if (info?.version) setVersion(info.version);
    });
    const timer = window.setInterval(() => {
      setProgress((prev) => (prev >= 100 ? 100 : Math.min(100, prev + 24)));
    }, 120);
    return () => window.clearInterval(timer);
  }, [bridge]);

  if (!bridge) return null;

  return (
    <div
      role="dialog"
      aria-label="Emberthrone Desktop Launcher"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#120c09]/92 p-4 pointer-events-auto"
    >
      <div className="w-full max-w-lg rounded-3xl border border-[#d4a145]/55 bg-[#201610] p-6 shadow-[0_32px_90px_rgba(0,0,0,0.9)]">
        <div className="flex items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-3.5">
            <EmberthroneCrest className="w-14 h-14 shrink-0" />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-2xl font-bold text-[#f7ebd4] tracking-wide">Emberthrone</h1>
                <span className="px-2 py-0.5 rounded-md bg-[#332419] border border-[#d4a145]/40 text-[11px] font-bold text-[#f0c265] tabular-nums">
                  Desktop v{version}
                </span>
              </div>
              <p className="text-xs text-[#cbb99b] mt-0.5">Desktop Edition · Local World Saves Ready</p>
            </div>
          </div>
        </div>

        {/* Asset Ready Progress */}
        <div className="mb-5 p-3 rounded-xl bg-[#160f0b] border border-[#d4a145]/25">
          <div className="flex items-center justify-between text-xs text-[#e6d5b8] mb-1.5">
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#f0c265]" />
              {progress >= 100 ? '3D Engine & Procedural Assets Ready' : 'Initializing 3D Valley...'}
            </span>
            <span className="font-bold tabular-nums text-[#f0c265]">{progress}%</span>
          </div>
          <div className="h-2 rounded-full bg-[#2e2017] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#d4a145] to-[#ffe187] transition-all duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Patch Notes Drawer */}
        {showNotes && (
          <div className="mb-5 p-3.5 rounded-xl bg-[#160f0b] border border-[#d4a145]/35 max-h-40 overflow-y-auto wood-scroll space-y-2">
            <div className="text-xs font-display font-bold text-[#f0c265]">Latest Updates &amp; News</div>
            {patchNotes.length > 0 ? (
              patchNotes.map((n, i) => (
                <div key={i} className="text-xs text-[#cbb99b]">
                  <strong className="text-[#f4ebd9]">{n.title}:</strong> {n.body}
                </div>
              ))
            ) : (
              <div className="text-xs text-[#cbb99b]">
                Desktop &amp; Clarity Update live: Royal Codex 3D encyclopedia, Illustrated Tutorial, Research Tree, Caravans, Diplomacy, Disasters, Base Blueprints &amp; Replays!
              </div>
            )}
          </div>
        )}

        {/* Primary Launcher Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={progress < 100}
            onClick={onPlay}
            className="sm:col-span-2 py-3.5 px-5 rounded-xl font-display text-lg font-bold text-[#1c130d] bg-[#e2a944] hover:bg-[#f0be5e] disabled:opacity-60 flex items-center justify-center gap-2 shadow-lg cursor-pointer"
          >
            <Play className="w-5 h-5 fill-current" />
            Play Emberthrone
          </button>

          <button
            type="button"
            onClick={() => setShowNotes((v) => !v)}
            className="py-2.5 px-4 rounded-xl bg-[#2f2219] hover:bg-[#3f2e22] border border-[#d4a145]/35 text-xs font-bold text-[#f4ebd9] flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Newspaper className="w-4 h-4 text-[#f0c265]" />
            {showNotes ? 'Hide News' : 'News & Updates'}
          </button>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onOpenSettings}
              className="flex-1 py-2.5 px-3 rounded-xl bg-[#2f2219] hover:bg-[#3f2e22] border border-[#d4a145]/35 text-xs font-bold text-[#f4ebd9] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Settings className="w-4 h-4 text-[#f0c265]" />
              Settings
            </button>
            <button
              type="button"
              onClick={() => void bridge.windowAction('quit')}
              className="py-2.5 px-3.5 rounded-xl bg-[#4d1e18] hover:bg-[#66271f] border border-[#e05a47]/40 text-xs font-bold text-[#ffd8d1] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Power className="w-4 h-4" />
              Quit
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
