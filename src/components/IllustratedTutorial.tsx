import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Sparkles, X } from 'lucide-react';

interface TutorialStep {
  id: string;
  title: string;
  pictureCaption: string;
  bullet: string;
  targetSelector?: string;
  targetLabel?: string;
}

const STEPS: TutorialStep[] = [
  {
    id: 'build',
    title: '1. Place Your First Buildings',
    pictureCaption: 'Tap Build, pick a Farm or House, then tap green valley tiles.',
    bullet: 'Houses grow Population. Farms, Lumber Camps & Stone Quarries produce steady resources.',
    targetSelector: '[data-hud-target="build"]',
    targetLabel: 'Tap Build below',
  },
  {
    id: 'collect',
    title: '2. Collect Floating Badges',
    pictureCaption: 'Look for glowing badges bobbing above Farms and Mines.',
    bullet: 'Click a floating badge (+Food / +Gold) or click your Tribute Chest to gather loot.',
    targetSelector: '[data-hud-target="build"]',
    targetLabel: 'Watch above active buildings',
  },
  {
    id: 'army',
    title: '3. Train Troops & Counters',
    pictureCaption: 'Swordsmen beat Spears, Spears stop Cavalry, Cavalry rushes Archers.',
    bullet: 'Build an Army Camp and Barracks, then open Army to recruit balanced regiments.',
    targetSelector: '[data-hud-target="army"]',
    targetLabel: 'Tap Army below',
  },
  {
    id: 'world',
    title: '4. Clear Fog & Scout Empires',
    pictureCaption: 'Send Scouts into white fog clouds before marching your army.',
    bullet: 'Loot Ruins for free starter gold, clear Monster Lairs for Cores, and scout Ironhold.',
    targetSelector: '[data-hud-target="world"]',
    targetLabel: 'Tap World below',
  },
  {
    id: 'castle',
    title: '5. Rise to Castle & Check Codex',
    pictureCaption: 'Town Hall Lv 4 unlocks Heroes, Blacksmith, Market & 40×40 land.',
    bullet: 'Track every unit counter, boss hint, and reward milestone anytime in the Royal Codex.',
    targetSelector: '[data-hud-target="codex"]',
    targetLabel: 'Open Royal Codex',
  },
];

const StepIllustration: React.FC<{ stepId: string }> = ({ stepId }) => {
  if (stepId === 'build') {
    return (
      <svg viewBox="0 0 260 110" className="w-full h-28 rounded-xl border border-[#d4a145]/35 bg-[#151e14]" aria-hidden="true">
        <defs>
          <pattern id="tutGrid" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#477a3f" strokeWidth="1" opacity="0.5" />
          </pattern>
        </defs>
        <rect width="260" height="110" fill="url(#tutGrid)" />
        <rect x="96" y="30" width="48" height="48" rx="6" fill="#469e47" fillOpacity="0.45" stroke="#8ff58c" strokeWidth="2.5" strokeDasharray="4 3" />
        {/* Farmhouse miniature */}
        <path d="M108 66h24v-16l-12-9-12 9z" fill="#c77942" stroke="#24160e" strokeWidth="1.5" />
        <path d="M105 50l15-12 15 12z" fill="#d95f3c" stroke="#24160e" strokeWidth="1.5" />
        {/* Pointer hand */}
        <circle cx="136" cy="70" r="10" fill="#f0c265" fillOpacity="0.25" />
        <path d="M136 66l14 14-5 2 3 8-4 2-3-8-4 4z" fill="#f7ebd4" stroke="#1c130d" strokeWidth="1.5" />
        <text x="195" y="50" fontSize="11" fill="#9ff29d" fontWeight="bold" textAnchor="middle">Green = Valid</text>
        <text x="195" y="66" fontSize="9.5" fill="#cbb99b" textAnchor="middle">Drag to move view</text>
      </svg>
    );
  }

  if (stepId === 'collect') {
    return (
      <svg viewBox="0 0 260 110" className="w-full h-28 rounded-xl border border-[#d4a145]/35 bg-[#1d1711]" aria-hidden="true">
        <rect x="34" y="54" width="66" height="40" rx="6" fill="#3a291d" stroke="#d4a145" strokeWidth="1.5" />
        <path d="M48 76h38v-14l-19-12-19 12z" fill="#d6a549" stroke="#23160d" strokeWidth="1.5" />
        {/* Floating Collect Badge */}
        <rect x="36" y="14" width="62" height="26" rx="8" fill="#231812" stroke="#f0c265" strokeWidth="2" />
        <circle cx="51" cy="27" r="6" fill="#93c44b" />
        <text x="61" y="31" fontSize="11" fill="#f7ebd4" fontWeight="bold">+18</text>
        <path d="M67 42v9" stroke="#f0c265" strokeWidth="2" strokeDasharray="2 2" />
        {/* Gold bar arrow */}
        <path d="M116 54h38" stroke="#f0c265" strokeWidth="3" strokeLinecap="round" />
        <polygon points="152,47 164,54 152,61" fill="#f0c265" />
        <rect x="172" y="36" width="66" height="36" rx="8" fill="#2b1e16" stroke="#d4a145" strokeWidth="1.5" />
        <circle cx="192" cy="54" r="9" fill="#f2b838" stroke="#24180e" strokeWidth="1.5" />
        <text x="206" y="58" fontSize="12" fill="#ffe18c" fontWeight="bold">Vault</text>
      </svg>
    );
  }

  if (stepId === 'army') {
    return (
      <svg viewBox="0 0 260 110" className="w-full h-28 rounded-xl border border-[#d4a145]/35 bg-[#1b1412]" aria-hidden="true">
        <circle cx="60" cy="30" r="17" fill="#3b261c" stroke="#f0c265" strokeWidth="1.8" />
        <text x="60" y="34" fontSize="9.5" fill="#ffd9a6" fontWeight="bold" textAnchor="middle">Sword</text>
        <circle cx="150" cy="30" r="17" fill="#1e323d" stroke="#76b8de" strokeWidth="1.8" />
        <text x="150" y="34" fontSize="9.5" fill="#bfe8ff" fontWeight="bold" textAnchor="middle">Spear</text>
        <circle cx="105" cy="82" r="17" fill="#362816" stroke="#e2a944" strokeWidth="1.8" />
        <text x="105" y="86" fontSize="9.5" fill="#ffe79c" fontWeight="bold" textAnchor="middle">Cavalry</text>
        {/* Beats arrows */}
        <path d="M80 30h47" stroke="#6ee083" strokeWidth="2.5" />
        <polygon points="124,25 132,30 124,35" fill="#6ee083" />
        <path d="M142 48l-22 24" stroke="#6ee083" strokeWidth="2.5" />
        <polygon points="118,65 117,74 126,71" fill="#6ee083" />
        <path d="M92 67l-22-22" stroke="#6ee083" strokeWidth="2.5" />
        <polygon points="67,50 66,41 75,44" fill="#6ee083" />
        <rect x="184" y="28" width="60" height="54" rx="8" fill="#2a1d15" stroke="#d4a145" strokeOpacity="0.45" />
        <text x="214" y="50" fontSize="10" fill="#f0c265" fontWeight="bold" textAnchor="middle">Archers</text>
        <text x="214" y="64" fontSize="8.5" fill="#cbb99b" textAnchor="middle">Ranged DPS</text>
        <text x="214" y="75" fontSize="8.5" fill="#cbb99b" textAnchor="middle">Stay back</text>
      </svg>
    );
  }

  if (stepId === 'world') {
    return (
      <svg viewBox="0 0 260 110" className="w-full h-28 rounded-xl border border-[#d4a145]/35 bg-[#142029]" aria-hidden="true">
        <path d="M40 84 Q120 76 196 36" fill="none" stroke="#35d6c3" strokeWidth="3" strokeDasharray="5 4" />
        <circle cx="40" cy="84" r="12" fill="#e2a944" stroke="#1c130d" strokeWidth="2" />
        <text x="40" y="104" fontSize="8.5" fill="#f7ebd4" textAnchor="middle">Valley</text>
        <ellipse cx="132" cy="40" rx="28" ry="16" fill="#dce5f2" fillOpacity="0.22" stroke="#bcd0e8" strokeOpacity="0.45" />
        <circle cx="122" cy="60" r="8" fill="#35d6c3" stroke="#10211f" strokeWidth="1.5" />
        <text x="122" y="79" fontSize="8.5" fill="#8ef7ea" textAnchor="middle">Scout Clears Fog</text>
        <rect x="188" y="20" width="32" height="28" rx="4" fill="#596370" stroke="#f0c265" strokeWidth="1.5" />
        <text x="204" y="38" fontSize="8.5" fill="#ffe299" fontWeight="bold" textAnchor="middle">City</text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 260 110" className="w-full h-28 rounded-xl border border-[#d4a145]/35 bg-[#241812]" aria-hidden="true">
      <rect x="34" y="32" width="54" height="54" rx="6" fill="#3a281c" stroke="#f0c265" strokeWidth="1.8" />
      <polygon points="48,32 61,16 74,32" fill="#e2a944" />
      <text x="61" y="64" fontSize="10" fill="#f7ebd4" fontWeight="bold" textAnchor="middle">Castle</text>
      <text x="61" y="77" fontSize="8.5" fill="#f0c265" textAnchor="middle">Lv 4 · 40×40</text>
      <path d="M100 58h36" stroke="#f0c265" strokeWidth="2.5" />
      <polygon points="134,53 144,58 134,63" fill="#f0c265" />
      <rect x="152" y="24" width="84" height="66" rx="8" fill="#1b120d" stroke="#8fd4f8" strokeWidth="1.6" />
      <text x="194" y="45" fontSize="10.5" fill="#8fd4f8" fontWeight="bold" textAnchor="middle">Heroes + Codex</text>
      <text x="194" y="60" fontSize="8.5" fill="#cbb99b" textAnchor="middle">Unlock 3D Models</text>
      <text x="194" y="74" fontSize="8.5" fill="#ffd978" textAnchor="middle">Claim Crown Rewards</text>
    </svg>
  );
};

interface IllustratedTutorialProps {
  onDismiss: () => void;
}

export const IllustratedTutorial: React.FC<IllustratedTutorialProps> = ({ onDismiss }) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [targetRect, setTargetRect] = useState<{ left: number; top: number; width: number; height: number } | null>(null);

  const step = STEPS[stepIdx];

  useEffect(() => {
    const updateTarget = () => {
      if (!step.targetSelector) {
        setTargetRect(null);
        return;
      }
      const el = document.querySelector(step.targetSelector) as HTMLElement | null;
      if (!el) {
        setTargetRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) {
        setTargetRect(null);
        return;
      }
      setTargetRect({ left: r.left, top: r.top, width: r.width, height: r.height });
    };

    updateTarget();
    window.addEventListener('resize', updateTarget);
    const interval = window.setInterval(updateTarget, 500);
    return () => {
      window.removeEventListener('resize', updateTarget);
      window.clearInterval(interval);
    };
  }, [step.targetSelector]);

  return (
    <>
      {/* Animated Spotlight Ring & Pointer Arrow over the Dock Button */}
      {targetRect && (
        <div
          aria-hidden="true"
          className="fixed z-30 pointer-events-none"
          style={{
            left: `${targetRect.left - 5}px`,
            top: `${targetRect.top - 5}px`,
            width: `${targetRect.width + 10}px`,
            height: `${targetRect.height + 10}px`,
          }}
        >
          <div className="w-full h-full rounded-2xl border-2 border-[#ffe078] shadow-[0_0_24px_rgba(240,194,101,0.8)] animate-pulse" />
          <div className="absolute -top-9 left-1/2 -translate-x-1/2 flex flex-col items-center animate-bounce">
            <span className="px-2 py-0.5 rounded bg-[#e2a944] text-[#1c130d] text-[10px] font-bold whitespace-nowrap shadow">
              {step.targetLabel}
            </span>
            <span className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[7px] border-t-[#e2a944]" />
          </div>
        </div>
      )}

      {/* Illustrated Walkthrough Card */}
      <aside
        aria-label="Illustrated Tutorial"
        className="fixed top-24 sm:top-28 left-3 z-25 w-[min(92vw,320px)] rounded-2xl border border-[#f0c265]/55 bg-[#211711]/96 p-3.5 shadow-[0_20px_50px_rgba(0,0,0,0.75)] pointer-events-auto"
      >
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5 text-xs font-display font-bold text-[#f0c265]">
            <Sparkles className="w-4 h-4" />
            <span>Royal Field Guide</span>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close Tutorial"
            className="p-1 rounded-lg bg-[#33241b] text-[#cbb99b] hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <StepIllustration stepId={step.id} />

        <div className="mt-2.5">
          <h3 className="font-display text-sm font-bold text-[#f7ebd4]">{step.title}</h3>
          <p className="text-xs font-semibold text-[#f0c265] mt-0.5">{step.pictureCaption}</p>
          <p className="text-[11px] text-[#cbb99b] mt-1 leading-snug easy-text-boost">{step.bullet}</p>
        </div>

        <div className="mt-3 pt-2.5 border-t border-[#d4a145]/25 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            {STEPS.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Step ${idx + 1}`}
                onClick={() => setStepIdx(idx)}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  idx === stepIdx ? 'w-5 bg-[#e2a944]' : 'w-2 bg-[#4a3527]'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {stepIdx > 0 && (
              <button
                type="button"
                onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                className="px-2 py-1.5 rounded-lg bg-[#33241b] hover:bg-[#463125] text-xs font-semibold text-[#f4ebd9] flex items-center gap-0.5 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Back
              </button>
            )}
            {stepIdx < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => setStepIdx((i) => Math.min(STEPS.length - 1, i + 1))}
                className="px-3 py-1.5 rounded-lg bg-[#e2a944] hover:bg-[#f0be5e] text-xs font-bold text-[#1c130d] flex items-center gap-0.5 cursor-pointer"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onDismiss}
                className="px-3 py-1.5 rounded-lg bg-[#529e53] hover:bg-[#61b362] text-xs font-bold text-white cursor-pointer"
              >
                Done
              </button>
            )}
          </div>
        </div>
      </aside>
    </>
  );
};
