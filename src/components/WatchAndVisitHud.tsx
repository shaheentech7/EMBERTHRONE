import React from 'react';
import { Check, Eye, X } from 'lucide-react';
import type { SpectateSnapshot } from '../services/cloudSync';

interface WatchRequestItem {
  uid: string;
  name: string;
}

interface WatchAndVisitHudProps {
  spectatingTarget: SpectateSnapshot | null;
  watchRequests: WatchRequestItem[];
  onLeaveSpectate: () => void;
  onRespondWatchRequest: (uid: string, allow: boolean) => void;
}

export const WatchAndVisitHud: React.FC<WatchAndVisitHudProps> = ({
  spectatingTarget,
  watchRequests,
  onLeaveSpectate,
  onRespondWatchRequest,
}) => {
  return (
    <>
      {spectatingTarget && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-3 px-4 py-2 rounded-2xl border border-[#72b8e8]/60 bg-[#141d26]/95 shadow-2xl pointer-events-auto">
          <Eye className="w-4 h-4 text-[#8ad0ff]" />
          <span className="text-xs sm:text-sm font-display font-bold text-[#e6f3ff]">
            Viewing {spectatingTarget.ownerName}&apos;s empire (Read-Only)
          </span>
          <button
            type="button"
            onClick={onLeaveSpectate}
            className="px-3 py-1 rounded-lg bg-[#e2a944] text-[#1c130d] text-xs font-bold cursor-pointer"
          >
            Return to Hub
          </button>
        </div>
      )}

      {watchRequests.length > 0 && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-35 flex flex-col gap-2 pointer-events-auto">
          {watchRequests.map((req) => (
            <div
              key={req.uid}
              className="flex items-center gap-3 px-4 py-2.5 rounded-xl border border-[#e2a944]/60 bg-[#211711]/95 shadow-xl"
            >
              <Eye className="w-4 h-4 text-[#f0c265]" />
              <span className="text-xs text-[#f7ebd4]">
                <strong>{req.name}</strong> asks to watch your empire
              </span>
              <button
                type="button"
                onClick={() => onRespondWatchRequest(req.uid, true)}
                className="px-2.5 py-1 rounded bg-[#2d6b47] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Check className="w-3 h-3" /> Allow
              </button>
              <button
                type="button"
                onClick={() => onRespondWatchRequest(req.uid, false)}
                className="px-2.5 py-1 rounded bg-[#4d1e18] text-[#ffd8d1] text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3 h-3" /> Deny
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
};
