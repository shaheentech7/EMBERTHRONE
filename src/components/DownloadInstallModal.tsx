import React, { useState } from 'react';
import { Check, Copy, Download, Laptop, Monitor, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { getDesktopBridge } from './DesktopLauncher';

interface DownloadInstallModalProps {
  open: boolean;
  onClose: () => void;
}

export const DownloadInstallModal: React.FC<DownloadInstallModalProps> = ({ open, onClose }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const desktopBridge = getDesktopBridge();
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [installDoneMsg, setInstallDoneMsg] = useState<string | null>(null);

  if (!open) return null;

  const winCmd = 'npm install && npm run dist';

  const handlePwaInstall = async () => {
    const ok = await install();
    if (ok) {
      setInstallDoneMsg('Emberthrone installed! You can now launch it from your desktop or home screen offline.');
    }
  };

  const handleCopyCmd = () => {
    void navigator.clipboard?.writeText(winCmd);
    setCopiedCmd(true);
    window.setTimeout(() => setCopiedCmd(false), 2000);
  };

  return (
    <div
      role="dialog"
      aria-label="Download and Install Emberthrone"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 pointer-events-auto"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#d4a145]/55 bg-[#1e1510] p-5 sm:p-6 shadow-2xl text-[#f4ebd9] wood-scroll">
        <div className="flex items-center justify-between border-b border-[#d4a145]/25 pb-3 mb-4">
          <div className="flex items-center gap-2.5">
            <Download className="w-5 h-5 text-[#f0c265]" />
            <div>
              <h2 className="font-display text-xl font-bold text-[#f7ebd4]">Download &amp; Install Emberthrone</h2>
              <p className="text-xs text-[#cbb99b]">Play like regular software with full offline support</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close Download Modal"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#2e2017] hover:bg-[#3f2c20] text-[#cbb99b] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Option 1: Install on this device (PWA) */}
          <div className="rounded-xl border border-[#d4a145]/35 bg-[#16100c] p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-sm font-display font-bold text-[#f0c265] mb-2">
                <Smartphone className="w-4 h-4" />
                <span>Install on This Device</span>
              </div>
              <p className="text-xs text-[#cbb99b] leading-relaxed mb-3">
                Fast 1-click install on Windows, Mac, Chromebook, Android, or iPhone. Caches everything for offline play.
              </p>

              {desktopBridge ? (
                <div className="p-2.5 rounded-lg bg-[#1d331d] border border-[#539e46]/45 text-xs text-[#c7f5bd]">
                  Already running in the Emberthrone Windows Desktop App!
                </div>
              ) : isInstalled ? (
                <div className="p-2.5 rounded-lg bg-[#1d331d] border border-[#539e46]/45 text-xs text-[#c7f5bd]">
                  Already installed on this device! Launch anytime from your desktop or apps menu.
                </div>
              ) : isInstallable ? (
                <button
                  type="button"
                  onClick={() => void handlePwaInstall()}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#e2a944] hover:bg-[#f0be5e] text-[#1c130d] font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer shadow-md"
                >
                  <Download className="w-4 h-4" />
                  Install App Now
                </button>
              ) : isIOS ? (
                <div className="p-2.5 rounded-lg bg-[#241913] border border-[#d4a145]/25 text-xs text-[#e6d5b8] space-y-1">
                  <div className="font-semibold text-[#f0c265]">iPhone / iPad Steps:</div>
                  <p>1. Tap the <strong>Share</strong> icon in Safari.</p>
                  <p>2. Choose <strong>Add to Home Screen</strong>.</p>
                </div>
              ) : (
                <div className="p-2.5 rounded-lg bg-[#241913] border border-[#d4a145]/25 text-xs text-[#e6d5b8] space-y-1">
                  <div className="font-semibold text-[#f0c265]">Browser Address Bar Install:</div>
                  <p>Open the browser menu (⋮ or address bar right side) and select <strong>Install Emberthrone</strong>.</p>
                </div>
              )}

              {installDoneMsg && (
                <div className="mt-2 p-2 rounded-lg bg-[#1d331d] text-[11px] text-[#c7f5bd]">{installDoneMsg}</div>
              )}
            </div>
            <div className="mt-3 pt-2 border-t border-[#d4a145]/15 text-[11px] text-[#cbb99b]">
              Works offline after first visit · Auto-updates
            </div>
          </div>

          {/* Option 2: Windows Desktop Program (.exe via Electron) */}
          <div className="rounded-xl border border-[#d4a145]/35 bg-[#16100c] p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-sm font-display font-bold text-[#89d6f5] mb-2">
                <Monitor className="w-4 h-4" />
                <span>Windows Desktop Program (.exe)</span>
              </div>
              <p className="text-xs text-[#cbb99b] leading-relaxed mb-3">
                Creates both a Windows Setup Installer (<code className="text-[#f0c265]">Emberthrone-Setup.exe</code>) and a Portable <code className="text-[#f0c265]">.exe</code> using Electron.
              </p>

              <div className="p-2.5 rounded-lg bg-[#241913] border border-[#d4a145]/25 text-xs space-y-1.5 mb-2.5">
                <div className="font-semibold text-[#f7ebd4] flex items-center gap-1.5">
                  <Laptop className="w-3.5 h-3.5 text-[#89d6f5]" /> Build Steps (from project folder):
                </div>
                <ol className="list-decimal list-inside text-[11px] text-[#cbb99b] space-y-0.5">
                  <li>Install dependencies: <code className="text-[#f4ebd9]">npm install</code></li>
                  <li>Test desktop window: <code className="text-[#f4ebd9]">npm run electron:dev</code></li>
                  <li>Build Windows .exe: <code className="text-[#f4ebd9]">npm run dist</code></li>
                </ol>
              </div>

              <button
                type="button"
                onClick={handleCopyCmd}
                className="w-full py-2 px-3 rounded-xl bg-[#2c2119] hover:bg-[#3a2b21] border border-[#d4a145]/40 text-xs font-semibold text-[#f4ebd9] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {copiedCmd ? <Check className="w-3.5 h-3.5 text-[#8ce072]" /> : <Copy className="w-3.5 h-3.5 text-[#f0c265]" />}
                {copiedCmd ? 'Copied build command!' : 'Copy Windows Build Command'}
              </button>
            </div>

            <div className="mt-3 pt-2 border-t border-[#d4a145]/15 text-[11px] text-[#cbb99b]">
              Output appears in <code className="text-[#f0c265]">release/</code> · See <strong>INSTALL.md</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
