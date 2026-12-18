import React, { useRef, useState } from 'react';
import { Download, FolderOpen, Sun, Upload, Volume2, VolumeX, X } from 'lucide-react';
import { GraphicsQuality, SEASON_PALETTES, SeasonType } from '../game/config';
import { HudSnapshot } from '../game/main';
import { getDesktopBridge } from './DesktopLauncher';

interface SettingsModalProps {
  hud: HudSnapshot;
  lastSavedAt?: number;
  isSignedIn?: boolean;
  easyModeUi?: boolean;
  onToggleEasyModeUi?: () => void;
  onReplayTutorial?: () => void;
  onExportBackup?: () => void;
  onImportBackup?: (jsonText: string) => { ok: boolean; error?: string };
  onSetQuality: (q: GraphicsQuality) => void;
  onSetBrightness?: (val: number) => void;
  onToggleClarityMode?: () => void;
  onSetSeason: (s: SeasonType) => void;
  onToggleMute: () => void;
  onResetGame: () => void;
  onReturnToHub?: () => void;
  onOpenAuth?: () => void;
  onClose: () => void;
}

const QUALITY_OPTIONS: Array<{ value: GraphicsQuality; label: string }> = [
  { value: 'auto', label: 'Auto' },
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

const SEASON_OPTIONS: SeasonType[] = ['spring', 'summer', 'autumn', 'winter'];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  hud,
  lastSavedAt,
  isSignedIn,
  easyModeUi,
  onToggleEasyModeUi,
  onReplayTutorial,
  onExportBackup,
  onImportBackup,
  onSetQuality,
  onSetBrightness,
  onToggleClarityMode,
  onSetSeason,
  onToggleMute,
  onResetGame,
  onReturnToHub,
  onOpenAuth,
  onClose,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const desktopBridge = getDesktopBridge();

  return (
    <div
      role="dialog"
      aria-label="Game Settings"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4 pointer-events-auto"
    >
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border border-[#d4a145]/50 bg-[#211711] p-5 shadow-[0_24px_60px_rgba(0,0,0,0.75)]">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#f4ebd9]">Settings</h2>
            {lastSavedAt ? (
              <p className="text-[11px] text-[#9be09c]">
                Saved {new Date(lastSavedAt).toLocaleTimeString()} {isSignedIn ? '· Cloud & Local' : '· Local'}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="p-1.5 rounded-lg bg-[#33241b] text-[#e6d5b8] hover:bg-[#4a3527] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Graphics Quality */}
        <div className="mb-4">
          <div className="flex items-center justify-between text-xs text-[#cbb99b] mb-2">
            <span className="font-semibold text-[#f4ebd9]">Graphics Quality</span>
            <span>Active: {hud.resolvedQuality.toUpperCase()}</span>
          </div>
          <div className="grid grid-cols-4 gap-1.5 p-1 rounded-xl bg-[#160f0b] border border-[#d4a145]/25">
            {QUALITY_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onSetQuality(opt.value)}
                className={`py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  hud.qualitySetting === opt.value
                    ? 'bg-[#e2a944] text-[#1c130d]'
                    : 'text-[#e6d5b8] hover:bg-[#2b1e16]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-[#cbb99b]/80 mt-1.5">
            Low disables shadows &amp; post-processing. High adds SSAO &amp; tilt-shift depth of field.
          </p>
        </div>

        {/* Visual Clarity & Brightness */}
        <div className="mb-4 p-3 rounded-xl bg-[#1a120d] border border-[#d4a145]/25 space-y-3">
          {onSetBrightness && (
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-semibold text-[#f4ebd9] flex items-center gap-1.5">
                  <Sun className="w-3.5 h-3.5 text-[#ffd468]" /> Brightness
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-[#f0c265] font-semibold tabular-nums">
                    {Math.round((hud.brightness ?? 1.1) * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => onSetBrightness(1.1)}
                    className="px-1.5 py-0.5 rounded bg-[#2b1e16] hover:bg-[#3a281e] text-[10px] text-[#cbb99b] cursor-pointer"
                  >
                    Default
                  </button>
                </div>
              </div>
              <input
                type="range"
                aria-label="Scene Brightness"
                min={0.75}
                max={1.5}
                step={0.05}
                value={hud.brightness ?? 1.1}
                onChange={(e) => onSetBrightness(parseFloat(e.target.value))}
                className="w-full accent-[#e2a944] cursor-pointer"
              />
            </div>
          )}

          {onToggleClarityMode && (
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#d4a145]/15">
              <div>
                <div className="text-xs font-semibold text-[#f4ebd9]">Clarity Mode</div>
                <div className="text-[11px] text-[#cbb99b]">Crisp building outlines &amp; clearer contrast</div>
              </div>
              <button
                type="button"
                onClick={onToggleClarityMode}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  hud.clarityMode
                    ? 'bg-[#58a856] text-white'
                    : 'bg-[#33241b] border border-[#d4a145]/35 text-[#e6d5b8]'
                }`}
              >
                {hud.clarityMode ? 'On' : 'Off'}
              </button>
            </div>
          )}
        </div>

        {/* Seasonal Tint */}
        <div className="mb-4">
          <div className="flex items-center justify-between text-xs text-[#cbb99b] mb-2">
            <span className="font-semibold text-[#f4ebd9]">Valley Season</span>
            <span>{SEASON_PALETTES[hud.season].label}</span>
          </div>
          <div className="grid grid-cols-4 gap-1.5 p-1 rounded-xl bg-[#160f0b] border border-[#d4a145]/25">
            {SEASON_OPTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onSetSeason(s)}
                className={`py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  hud.season === s
                    ? 'bg-[#e2a944] text-[#1c130d]'
                    : 'text-[#e6d5b8] hover:bg-[#2b1e16]'
                }`}
              >
                {SEASON_PALETTES[s].label}
              </button>
            ))}
          </div>
        </div>

        {/* Audio */}
        <div className="mb-3 flex items-center justify-between p-3 rounded-xl bg-[#1a120d] border border-[#d4a145]/25">
          <div>
            <div className="text-sm font-semibold text-[#f4ebd9]">Sound &amp; Ambience</div>
            <div className="text-xs text-[#cbb99b]">Effects, daytime birds, night crickets</div>
          </div>
          <button
            type="button"
            onClick={onToggleMute}
            className="px-3.5 py-2 rounded-lg bg-[#33241b] hover:bg-[#463125] border border-[#d4a145]/35 text-xs font-semibold text-[#f4ebd9] flex items-center gap-1.5 cursor-pointer"
          >
            {hud.muted ? <VolumeX className="w-4 h-4 text-[#e88a68]" /> : <Volume2 className="w-4 h-4 text-[#f0c265]" />}
            {hud.muted ? 'Muted' : 'Sound On'}
          </button>
        </div>

        {/* Easy Mode UI & Replay Illustrated Tutorial */}
        <div className="mb-4 space-y-2">
          {onToggleEasyModeUi && (
            <div className="flex items-center justify-between p-3 rounded-xl bg-[#1a120d] border border-[#d4a145]/25">
              <div>
                <div className="text-sm font-semibold text-[#f4ebd9]">Easy Mode UI</div>
                <div className="text-xs text-[#cbb99b]">Larger buttons &amp; clearer readable labels</div>
              </div>
              <button
                type="button"
                onClick={onToggleEasyModeUi}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                  easyModeUi
                    ? 'bg-[#58a856] text-white'
                    : 'bg-[#33241b] border border-[#d4a145]/35 text-[#e6d5b8]'
                }`}
              >
                {easyModeUi ? 'On' : 'Off'}
              </button>
            </div>
          )}

          {onReplayTutorial && (
            <button
              type="button"
              onClick={() => {
                onReplayTutorial();
                onClose();
              }}
              className="w-full py-2 px-3 rounded-xl bg-[#2a1f16] hover:bg-[#3b2c20] border border-[#d4a145]/35 text-xs font-bold text-[#f0c265] cursor-pointer"
            >
              Replay Illustrated Tutorial
            </button>
          )}
        </div>

        {/* Controls summary */}
        <div className="mb-4 p-3 rounded-xl bg-[#1a120d] border border-[#d4a145]/20 text-xs text-[#cbb99b] space-y-1">
          <div className="font-semibold text-[#f4ebd9] mb-1">Controls</div>
          <div>Desktop: WASD / Drag to pan · Scroll to zoom · Right-drag to orbit · Click to select</div>
          <div>Mobile: 1-finger drag to pan · Pinch to zoom · 2-finger rotate · Tap to select</div>
        </div>

        {/* Save Folder & World Backups */}
        <div className="mb-4 p-3 rounded-xl bg-[#1a120d] border border-[#d4a145]/25 space-y-2">
          <div className="flex items-center justify-between">
            <div className="text-xs font-semibold text-[#f4ebd9]">Save Folder &amp; World Backups</div>
            {desktopBridge && (
              <button
                type="button"
                onClick={() => void desktopBridge.openSavesFolder()}
                className="px-2.5 py-1 rounded-lg bg-[#33241b] hover:bg-[#463125] border border-[#d4a145]/35 text-[11px] font-semibold text-[#f0c265] flex items-center gap-1 cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5" /> Open Save Folder
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {onExportBackup && (
              <button
                type="button"
                onClick={() => {
                  onExportBackup();
                  setBackupNotice('World backup JSON downloaded.');
                }}
                className="flex-1 py-2 px-3 rounded-lg bg-[#2b1e16] hover:bg-[#3a281e] border border-[#d4a145]/30 text-xs font-semibold text-[#f4ebd9] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#f0c265]" /> Export Backup
              </button>
            )}
            {onImportBackup && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      const text = typeof reader.result === 'string' ? reader.result : '';
                      const res = onImportBackup(text);
                      setBackupNotice(res.ok ? 'World imported and loaded!' : res.error || 'Import failed.');
                    };
                    reader.readAsText(file);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 py-2 px-3 rounded-lg bg-[#2b1e16] hover:bg-[#3a281e] border border-[#d4a145]/30 text-xs font-semibold text-[#f4ebd9] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-[#9be09c]" /> Import Backup
                </button>
              </>
            )}
          </div>
          {backupNotice && <p className="text-[11px] text-[#9be09c]">{backupNotice}</p>}
        </div>

        {/* Hub & Account Navigation */}
        {(onReturnToHub || onOpenAuth) && (
          <div className="mb-4 flex flex-wrap gap-2">
            {onReturnToHub && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onReturnToHub();
                }}
                className="flex-1 px-3 py-2 rounded-lg bg-[#2f2219] hover:bg-[#423023] border border-[#d4a145]/35 text-xs font-bold text-[#f4ebd9] cursor-pointer"
              >
                Return to Home Hub
              </button>
            )}
            {onOpenAuth && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAuth();
                }}
                className="flex-1 px-3 py-2 rounded-lg bg-[#2a1f16] hover:bg-[#3a2b1e] border border-[#d4a145]/35 text-xs font-bold text-[#f0c265] cursor-pointer"
              >
                {isSignedIn ? 'Account & Privacy' : 'Sign In / Cloud Save'}
              </button>
            )}
          </div>
        )}

        {/* Reset Game */}
        <div className="pt-3 border-t border-[#d4a145]/25 flex items-center justify-between gap-3">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="px-4 py-2 rounded-lg bg-[#4d1e18] hover:bg-[#66271f] border border-[#e05a47]/40 text-xs font-semibold text-[#ffd8d1] cursor-pointer"
            >
              Reset Current World
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetGame();
                  setConfirmReset(false);
                  onClose();
                }}
                className="px-3.5 py-2 rounded-lg bg-[#c93f32] hover:bg-[#df4d3f] text-xs font-bold text-white cursor-pointer"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-2 rounded-lg bg-[#33241b] text-xs text-[#e6d5b8] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-[#e2a944] hover:bg-[#f0be5e] text-xs font-bold text-[#1c130d] cursor-pointer"
          >
            Resume
          </button>
        </div>
      </div>
    </div>
  );
};
