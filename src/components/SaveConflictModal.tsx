import React from 'react';
import { Cloud, Copy, HardDrive, X } from 'lucide-react';
import type { LocalWorldMeta } from '../game/save';
import type { CloudWorldDoc } from '../services/cloudSync';

interface SaveConflictModalProps {
  localMeta: LocalWorldMeta;
  cloudDoc: CloudWorldDoc;
  onUseCloud: () => void;
  onKeepLocal: () => void;
  onSaveAsCopy: () => void;
  onClose: () => void;
}

export const SaveConflictModal: React.FC<SaveConflictModalProps> = ({
  localMeta,
  cloudDoc,
  onUseCloud,
  onKeepLocal,
  onSaveAsCopy,
  onClose,
}) => {
  return (
    <div
      role="dialog"
      aria-label="Save Conflict"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 pointer-events-auto"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#d4a145]/55 bg-[#211711] p-5 shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-xl font-bold text-[#f7ebd4]">Cloud &amp; Local Save Differ</h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#33241b] text-[#e6d5b8] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-[#cbb99b] mb-4">
          Choose which version of <strong>{localMeta.name}</strong> you want to play, or keep both as separate slots.
        </p>

        <div className="grid grid-cols-2 gap-3 mb-5">
          <div className="p-3 rounded-xl border border-[#d4a145]/30 bg-[#17100b] space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#f0c265]">
              <HardDrive className="w-4 h-4" /> Local Save
            </div>
            <div className="text-xs text-[#f4ebd9]">Empire Lv {localMeta.empireLevel}</div>
            <div className="text-[11px] text-[#cbb99b]">
              Playtime: {Math.floor(localMeta.playTimeSeconds / 60)}m
            </div>
            <div className="text-[11px] text-[#cbb99b]">
              {new Date(localMeta.lastPlayedAt).toLocaleString()}
            </div>
          </div>

          <div className="p-3 rounded-xl border border-[#72b8e8]/40 bg-[#141a22] space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#95d0f7]">
              <Cloud className="w-4 h-4" /> Cloud Save
            </div>
            <div className="text-xs text-[#f4ebd9]">Empire Lv {cloudDoc.empireLevel}</div>
            <div className="text-[11px] text-[#cbb99b]">
              Playtime: {Math.floor(cloudDoc.playTimeSeconds / 60)}m
            </div>
            <div className="text-[11px] text-[#cbb99b]">
              {cloudDoc.updatedAtMs ? new Date(cloudDoc.updatedAtMs).toLocaleString() : 'Cloud'}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={onSaveAsCopy}
            className="px-3.5 py-2 rounded-xl bg-[#33241b] hover:bg-[#463125] text-xs font-semibold text-[#f4ebd9] flex items-center gap-1.5 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" /> Save Both (Copy)
          </button>
          <button
            type="button"
            onClick={onKeepLocal}
            className="px-3.5 py-2 rounded-xl bg-[#4a3527] hover:bg-[#5e4432] text-xs font-bold text-[#f7ebd4] cursor-pointer"
          >
            Keep Local
          </button>
          <button
            type="button"
            onClick={onUseCloud}
            className="px-4 py-2 rounded-xl bg-[#e2a944] hover:bg-[#f0be5e] text-xs font-bold text-[#1c130d] cursor-pointer"
          >
            Use Cloud Save
          </button>
        </div>
      </div>
    </div>
  );
};
