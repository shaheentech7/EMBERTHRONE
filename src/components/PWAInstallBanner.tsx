import React, { useState } from 'react';
import { Download, RefreshCw, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const isDesktop = Boolean(
    typeof window !== 'undefined' &&
      (window as unknown as { emberthroneDesktop?: { isDesktop?: boolean } }).emberthroneDesktop?.isDesktop,
  );

  if (isInstalled || isDesktop) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#f0c265]/65 bg-[#2d2015] hover:bg-[#3f2c1c] text-xs font-display font-bold text-[#ffe299] shadow-lg cursor-pointer whitespace-nowrap"
      >
        <Download className="w-3.5 h-3.5" />
        Install Emberthrone
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#f0c265]/55 bg-[#2d2015] hover:bg-[#3f2c1c] text-xs font-display font-bold text-[#ffe299] shadow-lg cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          Install Emberthrone
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 pointer-events-auto">
            <div className="w-full max-w-sm rounded-2xl border border-[#d4a145]/55 bg-[#211711] p-5 shadow-2xl">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-display text-base font-bold text-[#f7ebd4]">Install Emberthrone on iOS</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1 rounded-lg bg-[#33241b] text-[#e6d5b8] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-[#cbb99b] leading-relaxed mb-4">
                1. Tap the <strong>Share</strong> button in your Safari toolbar.<br />
                2. Scroll down and tap <strong>Add to Home Screen</strong> to play offline anytime.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full py-2 rounded-xl bg-[#e2a944] text-[#1c130d] text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const PWAStatusBanners: React.FC = () => {
  const { isOnline, needRefresh, applyUpdate } = usePWAInstall();

  return (
    <>
      {needRefresh && (
        <div
          role="status"
          className="fixed top-3 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-4 py-2 rounded-xl border border-[#f0c265] bg-[#2a1d13]/98 text-xs font-semibold text-[#f7ebd4] shadow-2xl pointer-events-auto"
        >
          <RefreshCw className="w-4 h-4 text-[#f0c265] animate-spin" />
          <span>Update available, restart to update</span>
          <button
            type="button"
            onClick={() => void applyUpdate()}
            className="px-3 py-1 rounded-lg bg-[#e2a944] hover:bg-[#f0be5e] text-[#1c130d] font-bold cursor-pointer"
          >
            Restart
          </button>
        </div>
      )}

      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-16 right-3 z-40 flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#e08f45]/60 bg-[#301e12]/95 text-[11px] font-semibold text-[#ffd8a8] shadow-lg pointer-events-auto"
        >
          <WifiOff className="w-3.5 h-3.5 text-[#ffaa5c]" />
          <span>Offline Mode — Cached Ready</span>
        </div>
      )}
    </>
  );
};
