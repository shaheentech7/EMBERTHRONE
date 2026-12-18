import React from 'react';
import { HelpCircle, Play, X } from 'lucide-react';
import { GameIcon, GameIconCategory } from '../game/iconSet';

export type LegendContext = 'hub' | 'base' | 'world' | 'war_council' | 'battle' | 'store' | 'codex';

interface LegendEntry {
  title: string;
  meaning: string;
  category: GameIconCategory;
  id: string;
}

const LEGEND_DATA: Record<LegendContext, { heading: string; subtitle: string; items: LegendEntry[] }> = {
  hub: {
    heading: 'Home Hub Guide',
    subtitle: 'Quick guide to buttons, currencies, and badges on the Hub.',
    items: [
      { title: 'Continue / Play', meaning: 'Enter your active 3D valley immediately.', category: 'building', id: 'town_hall' },
      { title: 'Gold Crowns & Ember Gems', meaning: 'Virtual store currencies earned from quests, events & Codex.', category: 'currency', id: 'gold_crowns' },
      { title: 'Royal Codex', meaning: '3D picture encyclopedia of every building, unit, hero & monster.', category: 'menu', id: 'codex' },
      { title: 'Ember Eclipse Event', meaning: '30-day realm event synced to server time with shared rewards.', category: 'event', id: 'ember_eclipse' },
      { title: 'Guest / Sign In', meaning: 'Play offline anytime, or sign in for cloud save & co-op.', category: 'hero', id: 'warden' },
    ],
  },
  base: {
    heading: 'Valley HUD Guide',
    subtitle: 'What every icon and badge on your base screen means.',
    items: [
      { title: 'Food, Wood, Stone & Gold', meaning: 'Spend resources to place and upgrade buildings and train troops.', category: 'resource', id: 'food' },
      { title: 'Monster Cores', meaning: 'Cyan gems from monster lairs — empower buildings (+25% HP) or Heroes.', category: 'currency', id: 'monster_core' },
      { title: 'Floating Collect Badges', meaning: 'Tap glowing resource badges above Farms, Camps & Mines to gather.', category: 'resource', id: 'gold' },
      { title: 'Builders & Population', meaning: 'Builders construct structures; Houses raise population cap for troops.', category: 'building', id: 'house' },
      { title: 'Tribute Chest', meaning: 'Glowing chest sent by conquered Vassal cities every 2 minutes.', category: 'currency', id: 'ember_gems' },
      { title: 'Castle (Town Hall Lv 4)', meaning: 'Expands valley space to 40x40 and unlocks Heroes, Blacksmith & Cavalry.', category: 'building', id: 'town_hall' },
    ],
  },
  world: {
    heading: 'World Map Legend',
    subtitle: 'Explore fog, clear monsters, and chart enemy empires.',
    items: [
      { title: 'Your Ember Valley', meaning: 'Home stronghold in the southwest corner.', category: 'building', id: 'town_hall' },
      { title: 'Ancient Ruins', meaning: 'Send a Scout through the fog to claim free starter loot.', category: 'marker', id: 'ruins_west' },
      { title: 'Monster Lairs', meaning: 'Defeat Goblin Packs, Trolls & Sand Wyrms for Gold and Monster Cores.', category: 'monster', id: 'goblin' },
      { title: 'Enemy Empires', meaning: 'Scout Ironhold and Sunreach first to unlock War Council siege plans.', category: 'marker', id: 'ironhold' },
      { title: 'Cyan Trail (Scout)', meaning: 'Scouts clear cloud fog safely without fighting.', category: 'unit', id: 'saboteur' },
      { title: 'Gold Banner (March)', meaning: 'Your army traveling along direct or bypass canyon roads.', category: 'unit', id: 'cavalry' },
    ],
  },
  war_council: {
    heading: 'War Council Guide',
    subtitle: 'Read the blueprint and choose ONE siege strategy before marching.',
    items: [
      { title: 'Blue / Gold Buildings', meaning: 'Key targets like Granary, Powder Store, Water Cistern & Throne.', category: 'marker', id: 'ironhold' },
      { title: 'Night Raid / Siege / Bribe', meaning: 'Sneak past archers, smash gates stronger, or bribe guards to open gates.', category: 'strategy', id: 'night_raid' },
      { title: 'Sabotage (Needs Saboteur)', meaning: 'Burn enemy supplies or weaken guard towers before main attack.', category: 'unit', id: 'saboteur' },
      { title: 'Vassal Alliance Strike', meaning: 'Call loyal Ironhold vassals to reinforce your battle field mid-fight.', category: 'strategy', id: 'alliance_strike' },
    ],
  },
  battle: {
    heading: 'Real-Time Battle Guide',
    subtitle: 'Deploy units, move heroes, and counter enemy defenders.',
    items: [
      { title: 'Unit Counter Rule', meaning: 'Swords beat Spears · Spears beat Cavalry · Cavalry rushes Archers.', category: 'unit', id: 'swordsman' },
      { title: 'Drop Zones', meaning: 'Pick a troop card below, then tap inside glowing green zones to deploy.', category: 'unit', id: 'archer' },
      { title: 'The Warden Hero', meaning: 'Tap hero portrait, tap ground to move, trigger Shield Wall aura.', category: 'hero', id: 'warden' },
      { title: 'The Emberseer Hero', meaning: 'Fire mage hero whose Fireburst leaves burning damage zones.', category: 'hero', id: 'emberseer' },
    ],
  },
  store: {
    heading: 'Royal Store Guide',
    subtitle: 'Fair virtual currency shop — every item displays exact contents upfront.',
    items: [
      { title: 'Gold Crowns', meaning: 'Virtual currency earned free via Quests, Ranks, Codex & Events.', category: 'currency', id: 'gold_crowns' },
      { title: 'Ember Gems & Shards', meaning: 'Seasonal & Eclipse virtual tokens for rare skins and mounts.', category: 'currency', id: 'ember_gems' },
      { title: 'Cosmetics & Pets', meaning: 'Skins, banners, companions & mounts decorate your 3D kingdom.', category: 'companion', id: 'ember_fox' },
    ],
  },
  codex: {
    heading: 'Royal Codex Guide',
    subtitle: 'Interactive 3D encyclopedia — discover everything to earn Crowns & Titles.',
    items: [
      { title: 'Drag-to-Rotate 3D View', meaning: 'Grab the 3D miniature on the right to inspect models from any angle.', category: 'menu', id: 'codex' },
      { title: 'Locked Silhouettes', meaning: 'Read the 1-line unlock hint to discover missing monsters or troops.', category: 'monster', id: 'stone_troll' },
      { title: 'Category Reward Chest', meaning: 'Discover every card in a tab to claim bonus Crowns, Gems & Titles.', category: 'currency', id: 'gold_crowns' },
    ],
  },
};

interface ScreenLegendModalProps {
  context: LegendContext;
  onReplayTutorial?: () => void;
  onClose: () => void;
}

export const ScreenLegendModal: React.FC<ScreenLegendModalProps> = ({
  context,
  onReplayTutorial,
  onClose,
}) => {
  const data = LEGEND_DATA[context] ?? LEGEND_DATA.base;

  return (
    <div
      role="dialog"
      aria-label="What does this mean"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 p-4 pointer-events-auto"
    >
      <div className="w-full max-w-lg max-h-[88vh] overflow-y-auto wood-scroll rounded-2xl border border-[#d4a145]/55 bg-[#211711] p-5 shadow-[0_24px_64px_rgba(0,0,0,0.85)]">
        <div className="flex items-start justify-between gap-2 pb-3 mb-4 border-b border-[#d4a145]/25">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#342317] border border-[#f0c265]/45 flex items-center justify-center shrink-0">
              <HelpCircle className="w-5 h-5 text-[#f0c265]" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#f4ebd9]">{data.heading}</h2>
              <p className="text-xs text-[#cbb99b]">{data.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Legend"
            className="p-1.5 rounded-lg bg-[#33241b] text-[#e6d5b8] hover:bg-[#4a3527] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5 mb-4">
          {data.items.map((item) => (
            <div
              key={item.title}
              className="flex items-center gap-3 p-2.5 rounded-xl bg-[#18100c] border border-[#d4a145]/25"
            >
              <div className="w-10 h-10 rounded-lg bg-[#281c14] border border-[#d4a145]/35 flex items-center justify-center shrink-0">
                <GameIcon category={item.category} id={item.id} className="w-7 h-7" />
              </div>
              <div className="min-w-0">
                <div className="font-display text-sm font-bold text-[#f7ebd4]">{item.title}</div>
                <div className="text-xs text-[#cbb99b] easy-text-boost">{item.meaning}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#d4a145]/25">
          {onReplayTutorial ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onReplayTutorial();
              }}
              className="px-3.5 py-2 rounded-xl bg-[#33241b] hover:bg-[#463125] border border-[#d4a145]/40 text-xs font-bold text-[#f0c265] flex items-center gap-1.5 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              Replay Illustrated Tutorial
            </button>
          ) : (
            <div />
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#e2a944] hover:bg-[#f0be5e] text-xs font-bold text-[#1c130d] cursor-pointer"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
};
