import React, { useRef, useState } from 'react';
import {
  Cloud,
  Copy,
  Download,
  Edit3,
  Globe,
  History,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { TERRAIN_STYLE_PRESETS } from '../game/platformConfig';
import {
  deleteWorldSlot,
  duplicateWorldSlot,
  exportWorldJsonString,
  importWorldJsonString,
  LocalWorldMeta,
  renameWorldSlot,
} from '../game/save';
import type { GameState } from '../game/rules';
import type { CloudWorldBackupEntry } from '../services/cloudSync';

interface MyWorldsModalProps {
  worlds: LocalWorldMeta[];
  activeWorldId: string;
  isSignedIn: boolean;
  onPlayWorld: (worldId: string) => void;
  onCreateNewWorld: () => void;
  onImportWorldState: (state: GameState) => void;
  onRefreshWorlds: () => void;
  onDeleteCloudWorld: (worldId: string) => Promise<void>;
  onListCloudBackups?: (worldId: string) => Promise<CloudWorldBackupEntry[]>;
  onRestoreCloudBackup?: (stateData: Record<string, unknown>, worldId: string) => void;
  onClose: () => void;
}

export const MyWorldsModal: React.FC<MyWorldsModalProps> = ({
  worlds,
  activeWorldId,
  isSignedIn,
  onPlayWorld,
  onCreateNewWorld,
  onImportWorldState,
  onRefreshWorlds,
  onDeleteCloudWorld,
  onListCloudBackups,
  onRestoreCloudBackup,
  onClose,
}) => {
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [backupsWorldId, setBackupsWorldId] = useState<string | null>(null);
  const [backupsLoading, setBackupsLoading] = useState(false);
  const [backupEntries, setBackupEntries] = useState<CloudWorldBackupEntry[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleToggleBackups = async (worldId: string) => {
    if (backupsWorldId === worldId) {
      setBackupsWorldId(null);
      return;
    }
    setBackupsWorldId(worldId);
    if (!onListCloudBackups) return;
    setBackupsLoading(true);
    try {
      const list = await onListCloudBackups(worldId);
      setBackupEntries(list);
    } finally {
      setBackupsLoading(false);
    }
  };

  const handleExport = (w: LocalWorldMeta) => {
    const json = exportWorldJsonString(w.worldId);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${w.name.toLowerCase().replace(/[^a-z0-9]+/g, '_') || 'emberthrone_world'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg(`Exported "${w.name}" JSON file.`);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const txt = await file.text();
      const res = importWorldJsonString(txt);
      if (res.ok && res.state) {
        onImportWorldState(res.state);
        onRefreshWorlds();
        setStatusMsg(`Imported "${res.meta?.name}"!`);
      } else {
        setStatusMsg(res.error || 'Import failed.');
      }
    } catch {
      setStatusMsg('Failed to read JSON file.');
    }
    e.target.value = '';
  };

  return (
    <div
      role="dialog"
      aria-label="My Worlds"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 pointer-events-auto"
    >
      <div className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-2xl border border-[#d4a145]/50 bg-[#211711] p-5 shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#f4ebd9] flex items-center gap-2">
              <Globe className="w-5 h-5 text-[#f0c265]" /> My Worlds
            </h2>
            <p className="text-xs text-[#cbb99b]">
              Manage multiple realms, export backups, or forge a new terrain.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={handleImportFile}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-2 rounded-xl bg-[#33241b] hover:bg-[#463125] border border-[#d4a145]/30 text-xs font-semibold text-[#f4ebd9] flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" /> Import JSON
            </button>
            <button
              type="button"
              onClick={onCreateNewWorld}
              className="px-3.5 py-2 rounded-xl bg-[#e2a944] hover:bg-[#f0be5e] text-xs font-bold text-[#1c130d] flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> New World
            </button>
            <button
              type="button"
              aria-label="Close My Worlds"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-[#33241b] text-[#e6d5b8] hover:bg-[#4a3527] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {statusMsg && (
          <div className="mb-3 px-3 py-2 rounded-xl bg-[#1a120d] border border-[#d4a145]/30 text-xs text-[#f0c265]">
            {statusMsg}
          </div>
        )}

        <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
          {worlds.map((w) => {
            const isActive = w.worldId === activeWorldId;
            const biome =
              TERRAIN_STYLE_PRESETS[w.terrainStyle as keyof typeof TERRAIN_STYLE_PRESETS]?.name ?? w.terrainStyle;
            return (
              <div
                key={w.worldId}
                className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isActive
                    ? 'border-[#e2a944]/70 bg-[#2b1f15]'
                    : 'border-[#d4a145]/25 bg-[#18110c]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-20 h-12 rounded-lg overflow-hidden border border-[#d4a145]/30 bg-[#120c08] shrink-0 flex items-center justify-center">
                    {w.thumbnail ? (
                      <img src={w.thumbnail} alt={w.name} className="w-full h-full object-cover" />
                    ) : (
                      <Globe className="w-5 h-5 text-[#f0c265]/70" />
                    )}
                  </div>
                  <div className="min-w-0">
                    {renamingId === w.worldId ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={renameText}
                          onChange={(e) => setRenameText(e.target.value)}
                          className="px-2 py-1 rounded bg-[#140d09] border border-[#d4a145]/40 text-xs text-[#f4ebd9]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            renameWorldSlot(w.worldId, renameText);
                            setRenamingId(null);
                            onRefreshWorlds();
                          }}
                          className="px-2 py-1 rounded bg-[#e2a944] text-[#1c130d] text-xs font-bold cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="font-display font-bold text-sm text-[#f7ebd4] truncate">{w.name}</span>
                        {w.isCreative && (
                          <span className="px-1.5 py-0.2 rounded bg-[#1d4c40] text-[#8ef0d0] text-[10px] font-semibold">
                            Creative
                          </span>
                        )}
                        {isSignedIn && (
                          <span className="text-[10px] text-[#9ec9e8] flex items-center gap-0.5">
                            <Cloud className="w-3 h-3" /> {w.cloudSyncedAt ? 'Synced' : 'Local'}
                          </span>
                        )}
                      </div>
                    )}
                    <div className="text-[11px] text-[#cbb99b] flex flex-wrap items-center gap-x-2.5 mt-0.5">
                      <span>Lv {w.empireLevel}</span>
                      <span>{biome}</span>
                      <span className="capitalize">{w.gameMode.replace('_', ' ')}</span>
                      <span>Seed: {w.seed}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onPlayWorld(w.worldId)}
                    className="px-3 py-1.5 rounded-lg bg-[#e2a944] hover:bg-[#f0be5e] text-xs font-bold text-[#1c130d] flex items-center gap-1 cursor-pointer"
                  >
                    <Play className="w-3 h-3 fill-current" /> Play
                  </button>
                  {isSignedIn && onListCloudBackups && (
                    <button
                      type="button"
                      title="Restore an older save (last 5 cloud backups)"
                      onClick={() => void handleToggleBackups(w.worldId)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
                        backupsWorldId === w.worldId
                          ? 'bg-[#2a455a] text-[#dff4ff]'
                          : 'bg-[#33241b] hover:bg-[#463125] text-[#9ec9e8]'
                      }`}
                    >
                      <History className="w-3.5 h-3.5" /> Restore an older save
                    </button>
                  )}
                  <button
                    type="button"
                    title="Rename"
                    onClick={() => {
                      setRenamingId(w.worldId);
                      setRenameText(w.name);
                    }}
                    className="p-1.5 rounded-lg bg-[#33241b] hover:bg-[#463125] text-[#e6d5b8] cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Duplicate"
                    onClick={() => {
                      duplicateWorldSlot(w.worldId);
                      onRefreshWorlds();
                      setStatusMsg(`Duplicated "${w.name}".`);
                    }}
                    className="p-1.5 rounded-lg bg-[#33241b] hover:bg-[#463125] text-[#e6d5b8] cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Export JSON"
                    onClick={() => handleExport(w)}
                    className="p-1.5 rounded-lg bg-[#33241b] hover:bg-[#463125] text-[#e6d5b8] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                  {worlds.length > 1 &&
                    (confirmDeleteId === w.worldId ? (
                      <button
                        type="button"
                        onClick={async () => {
                          deleteWorldSlot(w.worldId);
                          if (isSignedIn) await onDeleteCloudWorld(w.worldId);
                          setConfirmDeleteId(null);
                          onRefreshWorlds();
                        }}
                        className="px-2 py-1 rounded-lg bg-[#c93f32] text-white text-[11px] font-bold cursor-pointer"
                      >
                        Confirm
                      </button>
                    ) : (
                      <button
                        type="button"
                        title="Delete"
                        onClick={() => setConfirmDeleteId(w.worldId)}
                        className="p-1.5 rounded-lg bg-[#4d1e18] hover:bg-[#66271f] text-[#ffd8d1] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    ))}
                </div>
                {backupsWorldId === w.worldId && (
                  <div className="sm:basis-full mt-2 pt-2.5 border-t border-[#d4a145]/20 space-y-1.5">
                    <div className="text-[11px] font-semibold text-[#9ec9e8]">
                      Cloud Save History (up to last 5 automatic snapshots):
                    </div>
                    {backupsLoading ? (
                      <div className="text-xs text-[#cbb99b]">Loading cloud snapshots...</div>
                    ) : backupEntries.length === 0 ? (
                      <div className="text-xs text-[#cbb99b]">
                        No older snapshots yet — snapshots are stored automatically as you play.
                      </div>
                    ) : (
                      <div className="grid sm:grid-cols-2 gap-1.5">
                        {backupEntries.map((b) => (
                          <div
                            key={b.backupId}
                            className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#140e0a] border border-[#d4a145]/25 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="font-semibold text-[#f4ebd9] truncate">
                                Lv {b.empireLevel} · {Math.floor(b.playTimeSeconds / 60)}m play
                              </div>
                              <div className="text-[10px] text-[#cbb99b]">
                                {new Date(b.savedAtMs).toLocaleString()}
                              </div>
                            </div>
                            {onRestoreCloudBackup && (
                              <button
                                type="button"
                                onClick={() => {
                                  onRestoreCloudBackup(b.stateData, w.worldId);
                                  setStatusMsg(
                                    `Restored "${w.name}" from ${new Date(b.savedAtMs).toLocaleTimeString()}.`,
                                  );
                                  setBackupsWorldId(null);
                                }}
                                className="px-2 py-1 rounded bg-[#2a455a] hover:bg-[#375a75] text-[11px] font-bold text-[#dff4ff] flex items-center gap-1 cursor-pointer shrink-0"
                              >
                                <RotateCcw className="w-3 h-3" /> Restore
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
