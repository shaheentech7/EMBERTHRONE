import React from 'react';
import { Hammer, X } from 'lucide-react';
import { BLACKSMITH_UPGRADES } from '../game/config';
import { BlacksmithLevels } from '../game/rules';
import { HudSnapshot } from '../game/main';
import { ResourceIcon } from './Icons';

interface BlacksmithModalProps {
  hud: HudSnapshot;
  onUpgradeTech: (techId: keyof BlacksmithLevels) => void;
  onClose: () => void;
}

export const BlacksmithModal: React.FC<BlacksmithModalProps> = ({
  hud,
  onUpgradeTech,
  onClose,
}) => {
  const hasBlacksmith = hud.buildings.some((b) => b.type === 'blacksmith' && b.status === 'active');

  return (
    <div
      role="dialog"
      aria-label="Blacksmith Armory"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-3 sm:p-4 pointer-events-auto"
    >
      <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl border border-[#d4a145]/55 bg-[#211711] p-4 sm:p-5 shadow-[0_24px_64px_rgba(0,0,0,0.85)]">
        <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-[#d4a145]/25">
          <div className="flex items-center gap-2.5">
            <Hammer className="w-6 h-6 text-[#f0c265]" />
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#f4ebd9]">
                Royal Blacksmith — Unit Upgrades
              </h2>
              <p className="text-xs text-[#cbb99b]">
                Permanently strengthen your troops for base defense, monster lairs &amp; empire sieges.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Blacksmith"
            className="p-1.5 rounded-lg bg-[#33241b] text-[#e6d5b8] hover:bg-[#4a3527] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!hasBlacksmith && (
          <div className="mb-4 p-3 rounded-xl bg-[#2a1c14] border border-[#e88a68]/40 text-xs text-[#ffd2be]">
            Build an active <strong>Blacksmith</strong> (Castle Lv 4) to forge permanent unit upgrades.
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {BLACKSMITH_UPGRADES.map((tech) => {
            const tier = hud.blacksmith[tech.id];
            const isMax = tier >= tech.maxLevel;
            const goldCost = !isMax ? tech.goldCost[tier] : 0;
            const coreCost = !isMax ? tech.coreCost[tier] : 0;
            const affordable =
              !isMax && hud.resources.gold >= goldCost && hud.monsterCores >= coreCost;

            return (
              <div
                key={tech.id}
                className="rounded-xl border border-[#d4a145]/35 bg-[#1a120d] p-3.5 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h3 className="font-display text-sm font-bold text-[#f4ebd9]">{tech.name}</h3>
                    <span className="px-2 py-0.5 rounded bg-[#33241b] text-[11px] font-bold text-[#f0c265] tabular-nums">
                      Tier {tier}/{tech.maxLevel}
                    </span>
                  </div>
                  <p className="text-xs text-[#cbb99b] leading-snug mb-2">{tech.description}</p>
                  <div className="text-[11px] text-[#9ff2c8] tabular-nums">
                    Current Bonus: +{tier * 15}%
                  </div>
                </div>

                {isMax ? (
                  <div className="py-2 px-3 rounded-lg bg-[#18291d] border border-[#45b884]/40 text-xs font-bold text-[#9ff2c8] text-center">
                    Masterwork Forged (Max Tier)
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!hasBlacksmith || !affordable}
                    onClick={() => onUpgradeTech(tech.id)}
                    className={`w-full py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-between gap-2 cursor-pointer ${
                      hasBlacksmith && affordable
                        ? 'bg-[#e2a944] hover:bg-[#f0be5e] text-[#1c130d]'
                        : 'bg-[#2a1e17] text-[#9b8b72] cursor-not-allowed'
                    }`}
                  >
                    <span>Forge Tier {tier + 1}</span>
                    <span className="flex items-center gap-2 tabular-nums">
                      <span className="inline-flex items-center gap-0.5">
                        <ResourceIcon type="gold" className="w-3.5 h-3.5" />
                        {goldCost}
                      </span>
                      {coreCost > 0 && (
                        <span className="inline-flex items-center gap-1 text-[#6cf0de] bg-[#142624] px-1.5 py-0.5 rounded">
                          <span className="inline-block w-2 h-2 rotate-45 bg-[#3ee0cc]" />
                          {coreCost}
                        </span>
                      )}
                    </span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
