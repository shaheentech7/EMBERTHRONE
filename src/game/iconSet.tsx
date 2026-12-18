import React from 'react';
import type { BuildingType, HeroId, ResourceType, UnitType } from './config';

export type GameIconCategory =
  | 'resource'
  | 'currency'
  | 'building'
  | 'unit'
  | 'hero'
  | 'monster'
  | 'companion'
  | 'mount'
  | 'slot'
  | 'store_cat'
  | 'menu'
  | 'quest'
  | 'achievement'
  | 'event'
  | 'rank'
  | 'status'
  | 'disaster'
  | 'marker'
  | 'strategy'
  | 'research';

/**
 * Shared dark-wood & parchment gold-outlined badge wrapper so every icon
 * across the entire game shares one unmistakable visual language.
 */
const BadgeFrame: React.FC<{
  bg?: string;
  ring?: string;
  className?: string;
  children: React.ReactNode;
}> = ({ bg = '#231710', ring = '#d4a145', className = 'w-7 h-7', children }) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
    <rect x="2" y="2" width="28" height="28" rx="7" fill={bg} stroke={ring} strokeWidth="2" />
    <rect
      x="4"
      y="4"
      width="24"
      height="24"
      rx="5"
      fill="none"
      stroke="rgba(247,235,212,0.14)"
      strokeWidth="0.9"
    />
    {children}
  </svg>
);

export function ResourceIcon({ type, className = 'w-4 h-4' }: { type: ResourceType; className?: string }) {
  if (type === 'food') {
    return (
      <BadgeFrame bg="#291d12" ring="#e0a94c" className={className}>
        <path
          d="M16 7v18M16 11l-5-3M16 11l5-3M16 15.5l-5.5-3M16 15.5l5.5-3M16 20l-4.5-2.5M16 20l4.5-2.5"
          stroke="#f4d06f"
          strokeWidth="2.3"
          strokeLinecap="round"
          fill="none"
        />
      </BadgeFrame>
    );
  }
  if (type === 'wood') {
    return (
      <BadgeFrame bg="#281a12" ring="#c98e4b" className={className}>
        <rect x="7" y="11" width="17" height="10" rx="3" fill="#8f5832" stroke="#f0c265" strokeWidth="1.1" />
        <ellipse cx="22.5" cy="16" rx="2.5" ry="4.6" fill="#ddb17c" stroke="#452712" strokeWidth="1" />
        <path d="M9.5 14.5h8.5M10.5 18h6.5" stroke="#4d2b15" strokeWidth="1.5" strokeLinecap="round" />
      </BadgeFrame>
    );
  }
  if (type === 'stone') {
    return (
      <BadgeFrame bg="#23201e" ring="#b8b2a6" className={className}>
        <polygon points="8,22 6,14 12,8 21,9 25,16 21,23" fill="#9ea3a8" stroke="#f0d9b5" strokeWidth="1.1" />
        <path d="M12 8l3.5 6.5 9.5 1.5M15.5 14.5l-3.5 8" stroke="#53585e" strokeWidth="1.4" fill="none" />
      </BadgeFrame>
    );
  }
  return (
    <BadgeFrame bg="#2b2010" ring="#f0c265" className={className}>
      <circle cx="16" cy="16" r="8" fill="#e8b845" stroke="#fff0b8" strokeWidth="1.1" />
      <circle cx="16" cy="16" r="4.8" fill="none" stroke="#8f6011" strokeWidth="1.3" />
      <path d="M16 12.5v7" stroke="#8f6011" strokeWidth="1.6" strokeLinecap="round" />
    </BadgeFrame>
  );
}

export function CurrencyIcon({
  currency,
  className = 'w-5 h-5',
}: {
  currency: 'gold_crowns' | 'ember_gems' | 'eclipse_shards' | 'monster_core' | 'rank_points' | 'pass_xp';
  className?: string;
}) {
  switch (currency) {
    case 'gold_crowns':
      return (
        <BadgeFrame bg="#2d1f0e" ring="#f4c85b" className={className}>
          <path d="M7 21l2-9 4.5 4L16 9l2.5 7 4.5-4 2 9z" fill="#f4cf63" stroke="#5e3a09" strokeWidth="1" />
          <rect x="7" y="21.5" width="18" height="2.8" rx="1" fill="#d99a2b" />
        </BadgeFrame>
      );
    case 'ember_gems':
      return (
        <BadgeFrame bg="#2d1412" ring="#ff8357" className={className}>
          <polygon points="16,6 24,13 21,24 11,24 8,13" fill="#ff6e3b" stroke="#ffd2a6" strokeWidth="1.1" />
          <polygon points="16,6 20,13 16,22 12,13" fill="#ffb076" opacity="0.7" />
        </BadgeFrame>
      );
    case 'eclipse_shards':
      return (
        <BadgeFrame bg="#231018" ring="#ff5d47" className={className}>
          <circle cx="16" cy="16" r="7.5" fill="#180b0e" stroke="#ff7e47" strokeWidth="1.6" />
          <circle cx="18.2" cy="14.6" r="5" fill="#ff7336" />
          <circle cx="15.4" cy="16.2" r="4.6" fill="#180b0e" />
        </BadgeFrame>
      );
    case 'monster_core':
      return (
        <BadgeFrame bg="#112929" ring="#5ce3d4" className={className}>
          <polygon points="16,6 23,16 16,26 9,16" fill="#32ccb8" stroke="#c8fff8" strokeWidth="1.2" />
          <circle cx="16" cy="16" r="3" fill="#d4fff9" />
        </BadgeFrame>
      );
    case 'rank_points':
      return (
        <BadgeFrame bg="#261b12" ring="#f0c265" className={className}>
          <path d="M10 9h12v5c0 4.2-2.6 7-6 8.2C12.6 21 10 18.2 10 14z" fill="#e5b342" stroke="#fff0b8" strokeWidth="1" />
          <path d="M13 24h6" stroke="#f0c265" strokeWidth="2.2" strokeLinecap="round" />
        </BadgeFrame>
      );
    case 'pass_xp':
      return (
        <BadgeFrame bg="#261d10" ring="#f0c265" className={className}>
          <path
            d="M16 6l2.8 5.8 6.4.9-4.6 4.5 1.1 6.4L16 20.6l-5.7 3 1.1-6.4-4.6-4.5 6.4-.9z"
            fill="#f4cf63"
            stroke="#5a380c"
            strokeWidth="1"
          />
        </BadgeFrame>
      );
  }
}

export function BuildingIcon({
  type,
  className = 'w-7 h-7',
  level,
}: {
  type: BuildingType | string;
  className?: string;
  level?: number;
}) {
  const inner = (() => {
    switch (type) {
      case 'town_hall':
        return (
          <>
            <rect x="8" y="13" width="16" height="11" fill="#e6d5b8" stroke="#f0c265" strokeWidth="1.1" />
            <path d="M6 14l10-8 10 8z" fill="#b84232" stroke="#f0c265" strokeWidth="1.1" />
            <rect x="13.5" y="17" width="5" height="7" rx="1" fill="#5e3a20" />
            <path d="M16 5v3M16 5l4 1.5-4 1.5" fill="#f0c265" stroke="#f0c265" strokeWidth="1" />
          </>
        );
      case 'house':
        return (
          <>
            <path d="M7 15L16 8l9 7v9H7z" fill="#e6d5b8" stroke="#f0c265" strokeWidth="1.1" />
            <path d="M6 15l10-8 10 8" fill="none" stroke="#c74e38" strokeWidth="2.4" strokeLinecap="round" />
            <rect x="14" y="17" width="4" height="7" fill="#6b442a" />
          </>
        );
      case 'farm':
        return (
          <>
            <rect x="6" y="18" width="20" height="6" rx="1.5" fill="#6b482c" stroke="#d4a145" strokeWidth="0.9" />
            <path d="M10 18V10M16 18V8M22 18V11" stroke="#e4c254" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="22" cy="9" r="2.2" fill="#f08c42" />
          </>
        );
      case 'lumber_camp':
        return (
          <>
            <path d="M16 6l7 10h-3.5l4.5 6H8l4.5-6H9z" fill="#4f9442" stroke="#f0c265" strokeWidth="1" />
            <rect x="14.5" y="21" width="3" height="4" fill="#7a4c2a" />
          </>
        );
      case 'quarry':
        return (
          <>
            <polygon points="7,23 10,12 17,10 25,18 22,23" fill="#9ca1a6" stroke="#f0d9b5" strokeWidth="1" />
            <path d="M16 7l6 5M18 10l-4.5 4.5" stroke="#f0c265" strokeWidth="2" strokeLinecap="round" />
          </>
        );
      case 'gold_mine':
        return (
          <>
            <path d="M7 23V14a9 9 0 0118 0v9z" fill="#6c6660" stroke="#f0c265" strokeWidth="1.1" />
            <path d="M11 23v-6a5 5 0 0110 0v6z" fill="#150f0c" />
            <rect x="13" y="19" width="6" height="3.5" rx="0.8" fill="#f4cf63" />
          </>
        );
      case 'storehouse':
        return (
          <>
            <rect x="7" y="13" width="18" height="11" fill="#b4946c" stroke="#f0c265" strokeWidth="1" />
            <path d="M6 14l10-7 10 7" fill="#3f6b94" stroke="#f0c265" strokeWidth="1" />
            <rect x="13" y="17" width="6" height="7" fill="#5a361d" />
          </>
        );
      case 'wall':
        return (
          <>
            <path d="M6 12h4v3h3v-3h6v3h3v-3h4v12H6z" fill="#a8a49c" stroke="#f0c265" strokeWidth="1" />
            <path d="M6 18h20M12 18v6M20 18v6" stroke="#5d5a54" strokeWidth="1.2" />
          </>
        );
      case 'watch_tower':
        return (
          <>
            <rect x="11.5" y="11" width="9" height="14" fill="#a8a49c" stroke="#f0c265" strokeWidth="1" />
            <rect x="9.5" y="8" width="13" height="4" fill="#7a4c2a" stroke="#f0c265" strokeWidth="1" />
            <circle cx="16" cy="6.2" r="2.2" fill="#ff8428" />
          </>
        );
      case 'army_camp':
        return (
          <>
            <path d="M7 22l9-12 9 12z" fill="#dfd0af" stroke="#f0c265" strokeWidth="1.1" />
            <path d="M16 5v6M16 6l6 2-6 2" fill="#c94a38" stroke="#c94a38" strokeWidth="1.2" />
            <circle cx="16" cy="21" r="2.4" fill="#ff7b29" />
          </>
        );
      case 'barracks':
        return (
          <>
            <rect x="7" y="13" width="18" height="11" fill="#8b8880" stroke="#f0c265" strokeWidth="1" />
            <path d="M6 13l10-6 10 6" fill="#b34232" stroke="#f0c265" strokeWidth="1" />
            <path d="M12.5 16l7 5.5M19.5 16l-7 5.5" stroke="#f7ebd4" strokeWidth="2" strokeLinecap="round" />
          </>
        );
      case 'archery_range':
        return (
          <>
            <circle cx="16" cy="16" r="8.5" fill="#e0ba68" stroke="#f0c265" strokeWidth="1.2" />
            <circle cx="16" cy="16" r="5.2" fill="#c94a38" />
            <circle cx="16" cy="16" r="2.2" fill="#f7ebd4" />
          </>
        );
      case 'siege_workshop':
        return (
          <>
            <rect x="7" y="18" width="18" height="4" fill="#7a4c2a" stroke="#f0c265" strokeWidth="0.9" />
            <circle cx="10.5" cy="22" r="2.6" fill="#462d1b" stroke="#f0c265" strokeWidth="1" />
            <circle cx="21.5" cy="22" r="2.6" fill="#462d1b" stroke="#f0c265" strokeWidth="1" />
            <path d="M11 18l8.5-9" stroke="#c4874d" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="20.5" cy="8.5" r="2.4" fill="#a8aeb5" />
          </>
        );
      case 'spy_tent':
        return (
          <>
            <path d="M7 23L16 7l9 16z" fill="#724891" stroke="#f0c265" strokeWidth="1.1" />
            <path d="M13 23l3-7 3 7z" fill="#1e1510" />
            <circle cx="16" cy="7" r="1.6" fill="#f0c265" />
          </>
        );
      case 'hero_hall':
        return (
          <>
            <path d="M7 14L16 6l9 8v10H7z" fill="#465872" stroke="#f0c265" strokeWidth="1.1" />
            <path d="M16 11l1.8 3.6 3.9.6-2.8 2.7.7 3.9-3.6-1.9-3.6 1.9.7-3.9-2.8-2.7 3.9-.6z" fill="#f5cf6b" />
          </>
        );
      case 'blacksmith':
        return (
          <>
            <path d="M7 16h18v3l-4 1.5v3.5h-10v-3.5L7 19z" fill="#7b828c" stroke="#f0c265" strokeWidth="1" />
            <path d="M10 12l6-5 3 2.5-6 5z" fill="#a66e40" stroke="#f0c265" strokeWidth="0.9" />
            <circle cx="22.5" cy="9.5" r="2.6" fill="#ff7326" />
          </>
        );
      case 'market':
        return (
          <>
            <rect x="7" y="15" width="18" height="9" fill="#cbb188" stroke="#f0c265" strokeWidth="1" />
            <path d="M6 15l4-7h12l4 7z" fill="#c94a38" stroke="#f0c265" strokeWidth="1" />
            <path d="M11 8v7M16 8v7M21 8v7" stroke="#f7ebd4" strokeWidth="2" />
          </>
        );
      case 'stable':
        return (
          <>
            <rect x="7" y="13" width="18" height="11" fill="#8f5d38" stroke="#f0c265" strokeWidth="1" />
            <path d="M6 13l10-6 10 6" fill="#5b3920" stroke="#f0c265" strokeWidth="1" />
            <path d="M11.5 18c0-2.5 2-4 4.5-4s4.5 1.5 4.5 4v5h-2v-4c0-1.1-.9-1.8-2.5-1.8s-2.5.7-2.5 1.8v4h-2z" fill="#f0c265" />
          </>
        );
      case 'library':
        return (
          <>
            <rect x="7" y="13" width="18" height="11" fill="#4f6488" stroke="#f0c265" strokeWidth="1" />
            <path d="M6 13l10-7 10 7" fill="#32507d" stroke="#f0c265" strokeWidth="1" />
            <path d="M11 16h10v6H11z" fill="#f5e3ba" />
            <path d="M16 16v6M13 18.5h2M17 18.5h2" stroke="#32507d" strokeWidth="1.2" />
          </>
        );
      case 'well':
        return (
          <>
            <rect x="9" y="17" width="14" height="7" rx="1" fill="#8e949a" stroke="#f0c265" strokeWidth="1" />
            <path d="M10 17V10M22 17V10M8 10l8-5 8 5z" fill="#7c4c28" stroke="#f0c265" strokeWidth="1" />
            <ellipse cx="16" cy="18" rx="4" ry="1.8" fill="#46a5e0" />
          </>
        );
      case 'fire_tower':
        return (
          <>
            <rect x="11" y="11" width="10" height="13" fill="#7d848d" stroke="#f0c265" strokeWidth="1" />
            <path d="M9 11l7-5 7 5z" fill="#2e6b9c" stroke="#f0c265" strokeWidth="1" />
            <path d="M16 14c2.4 2.5 3.2 4.5 2 6.5-.8 1.3-3.2 1.3-4 0-1.2-2-.4-4 2-6.5z" fill="#5ce3ff" />
          </>
        );
      default: {
        const isTower = type.includes('tower') || type.includes('beacon');
        const isMagic = type.includes('mage') || type.includes('rune') || type.includes('moon') || type.includes('sun') || type.includes('portal') || type.includes('crystal') || type.includes('temple') || type.includes('shrine') || type.includes('academy');
        const isFarm = type.includes('orchard') || type.includes('vineyard') || type.includes('pasture') || type.includes('garden') || type.includes('tree') || type.includes('hedge') || type.includes('apiary') || type.includes('spice');
        const isWater = type.includes('harbor') || type.includes('dock') || type.includes('pond') || type.includes('bath') || type.includes('moat') || type.includes('fountain') || type.includes('bridge');
        const isStatue = type.includes('statue') || type.includes('obelisk') || type.includes('gazebo');
        if (isTower) {
          return (
            <>
              <rect x="11" y="10" width="10" height="14" fill="#8c929c" stroke="#f0c265" strokeWidth="1" />
              <path d="M9 10l7-5 7 5z" fill={type.includes('ice') ? '#62ccf7' : '#b84836'} stroke="#f0c265" strokeWidth="1" />
            </>
          );
        }
        if (isMagic) {
          return (
            <>
              <polygon points="16,6 22,16 16,25 10,16" fill="#6d4bc4" stroke="#d8b8ff" strokeWidth="1.2" />
              <circle cx="16" cy="15" r="2.6" fill="#ffdf7d" />
            </>
          );
        }
        if (isFarm) {
          return (
            <>
              <circle cx="16" cy="14" r="6.5" fill="#4f9442" stroke="#f0c265" strokeWidth="1" />
              <rect x="14.5" y="19" width="3" height="5" fill="#7a4c2a" />
            </>
          );
        }
        if (isWater) {
          return (
            <>
              <rect x="6" y="18" width="20" height="6" rx="2" fill="#3a92c4" stroke="#9ce2ff" strokeWidth="1" />
              <path d="M9 17l7-9 7 9z" fill="#e6d5b8" stroke="#f0c265" strokeWidth="1" />
            </>
          );
        }
        if (isStatue) {
          return (
            <>
              <rect x="11" y="20" width="10" height="4" fill="#8f949c" stroke="#f0c265" strokeWidth="1" />
              <path d="M13 20l1.5-10h3L19 20z" fill="#e5b842" />
              <circle cx="16" cy="8.5" r="2.2" fill="#ffe699" />
            </>
          );
        }
        return (
          <>
            <rect x="8" y="13" width="16" height="11" fill="#cbb99b" stroke="#f0c265" strokeWidth="1" />
            <path d="M7 13l9-7 9 7" fill="#365b80" stroke="#f0c265" strokeWidth="1" />
          </>
        );
      }
    }
  })();

  return (
    <BadgeFrame bg="#231710" ring="#d4a145" className={className}>
      {inner}
      {typeof level === 'number' && level > 0 && (
        <>
          <circle cx="25" cy="7" r="4.8" fill="#1c130d" stroke="#f0c265" strokeWidth="1.1" />
          <text x="25" y="9.2" textAnchor="middle" fontSize="6.5" fontWeight="bold" fill="#f7ebd4">
            {level}
          </text>
        </>
      )}
    </BadgeFrame>
  );
}

export function UnitIcon({ type, className = 'w-7 h-7' }: { type: UnitType | string; className?: string }) {
  const colors: Record<string, string> = {
    swordsman: '#c94a38',
    shieldman: '#3f6ea6',
    archer: '#4e8a4a',
    cavalry: '#c8872b',
    catapult: '#b36b2c',
    scout: '#2d9387',
    saboteur: '#7d4996',
  };
  const inferredColor =
    colors[type] ||
    (type.includes('mage') || type.includes('cleric') || type.includes('healer') || type.includes('druid') || type.includes('priest') || type.includes('summoner') || type.includes('illusionist') || type.includes('spell') || type.includes('storm_caller')
      ? '#6648b8'
      : type.includes('ship') || type.includes('boat') || type.includes('sloop') || type.includes('frigate') || type.includes('galley')
        ? '#2c76a8'
        : type.includes('rider') || type.includes('lancer') || type.includes('knight')
          ? '#c48329'
          : type.includes('bow') || type.includes('archer') || type.includes('hunter') || type.includes('marksman') || type.includes('ranger') || type.includes('slinger')
            ? '#3e7f48'
            : type.includes('dragon') || type.includes('wolf') || type.includes('bear') || type.includes('griffin') || type.includes('wyvern') || type.includes('golem') || type.includes('phoenix')
              ? '#9c3d28'
              : '#6b533e');

  const isRanged = type.includes('archer') || type.includes('bow') || type.includes('hunter') || type.includes('marksman') || type.includes('ranger') || type.includes('repeater');
  const isMagic = inferredColor === '#6648b8';
  const isShip = inferredColor === '#2c76a8';
  const isCav = type.includes('cavalry') || type.includes('rider') || type.includes('lancer');

  return (
    <BadgeFrame bg="#20150f" ring="#e0b354" className={className}>
      <circle cx="16" cy="16" r="9.5" fill={inferredColor} stroke="#f7ebd4" strokeWidth="1.2" />
      {type === 'swordsman' && (
        <path d="M11 21l10-10M18 10l4 4M10 18l4 4" stroke="#f7ebd4" strokeWidth="2.1" strokeLinecap="round" />
      )}
      {type === 'shieldman' && (
        <path d="M11 10h10v6c0 4-5 6.5-5 6.5S11 20 11 16z" fill="#f7ebd4" stroke="#231914" strokeWidth="0.9" />
      )}
      {(type === 'archer' || (type !== 'swordsman' && isRanged)) && (
        <path d="M12 9c6 3.5 6 10.5 0 14M10 16h12" stroke="#f7ebd4" strokeWidth="2" strokeLinecap="round" fill="none" />
      )}
      {(type === 'cavalry' || (type !== 'archer' && isCav)) && (
        <path d="M10 21l3.5-7 4.5-2.5 3.5 3.5-3.5 1.2 2.2 4.8H17l-1.8-3.4-2.8 3.4z" fill="#f7ebd4" />
      )}
      {type === 'catapult' && <circle cx="16" cy="16" r="4.5" fill="#f7ebd4" />}
      {type === 'scout' && <path d="M10 20l6-10 6 10-6-2.5z" fill="#f7ebd4" />}
      {type === 'saboteur' && (
        <path d="M11 11l10 10M21 11l-10 10" stroke="#f7ebd4" strokeWidth="2.1" strokeLinecap="round" />
      )}
      {!colors[type] && !isRanged && !isCav && isMagic && (
        <polygon points="16,9 21,16 16,23 11,16" fill="#ffdf7d" />
      )}
      {!colors[type] && !isRanged && !isCav && isShip && (
        <path d="M10 19h12l-2 3h-8zM16 9v9l5-4z" fill="#f7ebd4" />
      )}
      {!colors[type] && !isRanged && !isCav && !isMagic && !isShip && (
        <path d="M11 21l10-10M12 11l8 10" stroke="#f7ebd4" strokeWidth="1.9" strokeLinecap="round" />
      )}
    </BadgeFrame>
  );
}

export function HeroPortrait({ heroId, className = 'w-14 h-14' }: { heroId: HeroId; className?: string }) {
  if (heroId === 'warden') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <rect x="2" y="2" width="60" height="60" rx="12" fill="#1e2c3d" stroke="#e2b456" strokeWidth="2.5" />
        <path d="M12 60c3-14 10-20 20-20s17 6 20 20z" fill="#46658a" stroke="#182230" strokeWidth="2" />
        <path d="M20 44h24l-3 14H23z" fill="#7c93ad" />
        <circle cx="32" cy="27" r="11" fill="#d9b18e" stroke="#231914" strokeWidth="1.5" />
        <path d="M19 25c1-9 6-14 13-14s12 5 13 14l-4 2H23z" fill="#99abc2" stroke="#1b2430" strokeWidth="1.5" />
        <path d="M29 11l3-6 3 6z" fill="#f0c265" />
        <path d="M25 27h14M32 23v8" stroke="#1b2430" strokeWidth="2.2" />
      </svg>
    );
  }
  if (heroId === 'emberseer') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <rect x="2" y="2" width="60" height="60" rx="12" fill="#2d1712" stroke="#e2b456" strokeWidth="2.5" />
        <path d="M12 60c3-14 10-20 20-20s17 6 20 20z" fill="#8c2e1c" stroke="#240d09" strokeWidth="2" />
        <path d="M18 33c0-11 6-19 14-21 8 2 14 10 14 21l-4 3H22z" fill="#5e1f14" stroke="#240d09" strokeWidth="1.5" />
        <circle cx="32" cy="28" r="9.5" fill="#d8aa86" />
        <circle cx="28.5" cy="27" r="1.7" fill="#ffbe55" />
        <circle cx="35.5" cy="27" r="1.7" fill="#ffbe55" />
        <path d="M47 18c2.5 3.5 4.5 5.5 4.5 8.5 0 3-2 5-4.5 6-2.5-1-4.5-3-4.5-6 0-3 2-5 4.5-8.5z" fill="#ff7326" />
        <path d="M47 22c1 1.8 2 3 2 4.5 0 1.5-.9 2.5-2 3-1.1-.5-2-1.5-2-3 0-1.5 1-2.7 2-4.5z" fill="#ffe178" />
      </svg>
    );
  }
  const palette: Record<string, { bg: string; cloak: string; crest: string }> = {
    shadowblade: { bg: '#1b1726', cloak: '#453063', crest: '#e268a4' },
    stormarcher: { bg: '#162922', cloak: '#2d7a5e', crest: '#a8f0c8' },
    beastmaster: { bg: '#261f16', cloak: '#7a5429', crest: '#f0b865' },
    sun_paladin: { bg: '#2b2010', cloak: '#c78c28', crest: '#fff0aa' },
    frost_queen: { bg: '#142638', cloak: '#357aa8', crest: '#b8eeff' },
    iron_engineer: { bg: '#242220', cloak: '#6b6660', crest: '#f0c259' },
    moon_druid: { bg: '#182433', cloak: '#2c5480', crest: '#b8d8ff' },
    dragon_rider: { bg: '#2e1512', cloak: '#9c2d1f', crest: '#ffa942' },
  };
  const pal = palette[heroId] ?? { bg: '#221c18', cloak: '#5b4b3e', crest: '#f0c265' };
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="2" y="2" width="60" height="60" rx="12" fill={pal.bg} stroke="#e2b456" strokeWidth="2.5" />
      <path d="M12 60c3-14 10-20 20-20s17 6 20 20z" fill={pal.cloak} stroke="#14100d" strokeWidth="2" />
      <circle cx="32" cy="27" r="10.5" fill="#dfb693" stroke="#231914" strokeWidth="1.5" />
      <path d="M20 24l12-10 12 10-4 3H24z" fill={pal.cloak} />
      <polygon points="32,8 36,15 32,20 28,15" fill={pal.crest} />
    </svg>
  );
}

export function SultanaPortrait({ className = 'w-14 h-14' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="2" y="2" width="60" height="60" rx="12" fill="#3b2614" stroke="#f0c265" strokeWidth="2.5" />
      <path d="M12 60c2-14 10-20 20-20s18 6 20 20z" fill="#b3442c" stroke="#2b160d" strokeWidth="2" />
      <path d="M22 42l10 8 10-8" fill="none" stroke="#f5cf6b" strokeWidth="2" />
      <circle cx="32" cy="28" r="11" fill="#c9956b" stroke="#24160e" strokeWidth="1.5" />
      <path d="M20 24c2-8 7-12 12-12s10 4 12 12l-3 3H23z" fill="#e8d6b3" stroke="#24160e" strokeWidth="1.4" />
      <path d="M24 14l4-5 4 4 4-4 4 5" fill="#f0c265" stroke="#24160e" strokeWidth="1.2" />
      <circle cx="32" cy="14" r="2.2" fill="#e84b2c" />
      <path d="M26 27h4M34 27h4" stroke="#24160e" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M28 33c2.5 1.8 5.5 1.8 8 0" stroke="#5e2919" strokeWidth="1.6" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function RulerPortrait({
  rulerId,
  className = 'w-14 h-14',
}: {
  rulerId: 'ironhold' | 'sunreach' | 'frostspire' | string;
  className?: string;
}) {
  if (rulerId === 'sunreach') return <SultanaPortrait className={className} />;
  if (rulerId === 'frostspire') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <rect x="2" y="2" width="60" height="60" rx="12" fill="#172836" stroke="#8ad0ff" strokeWidth="2.5" />
        <path d="M12 60c3-14 10-20 20-20s17 6 20 20z" fill="#3a6080" stroke="#101d28" strokeWidth="2" />
        <circle cx="32" cy="27" r="10.5" fill="#d9c6b2" stroke="#101d28" strokeWidth="1.4" />
        <path d="M22 30l10 11 10-11z" fill="#e4eef5" />
        <path d="M21 20l4-8 7 5 7-5 4 8z" fill="#a8d8f8" stroke="#2a4c66" strokeWidth="1.2" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="2" y="2" width="60" height="60" rx="12" fill="#2b1e17" stroke="#d4a145" strokeWidth="2.5" />
      <path d="M12 60c3-14 10-20 20-20s17 6 20 20z" fill="#5e5752" stroke="#1c1512" strokeWidth="2" />
      <circle cx="32" cy="27" r="10.5" fill="#cfa27e" stroke="#1c1512" strokeWidth="1.4" />
      <path d="M21 22c2-7 6-10 11-10s9 3 11 10H21z" fill="#737b84" stroke="#1c1512" strokeWidth="1.4" />
      <path d="M24 31l8 7 8-7z" fill="#5c3b28" />
    </svg>
  );
}

export function EmberthroneCrest({ className = 'w-20 h-20' }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="crestGold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f6d57a" />
          <stop offset="100%" stopColor="#b97f26" />
        </linearGradient>
      </defs>
      <path
        d="M48 8L78 20v24c0 21-13 36-30 44C31 80 18 65 18 44V20z"
        fill="#241812"
        stroke="url(#crestGold)"
        strokeWidth="3.5"
      />
      <path d="M48 22c4 7 11 11 11 20 0 7-5 12-11 14-6-2-11-7-11-14 0-9 7-13 11-20z" fill="#e2672e" />
      <path d="M48 31c2.5 4.5 6 7 6 12 0 4-2.5 7-6 8.5-3.5-1.5-6-4.5-6-8.5 0-5 3.5-7.5 6-12z" fill="#ffd06b" />
      <path d="M32 62h32l-4 7H36z" fill="url(#crestGold)" />
    </svg>
  );
}

/**
 * Universal SVG icon resolver covering monsters, companions, mounts, outfit slots,
 * store categories, hub menus, quests, achievements, events, status effects,
 * weather/disasters, strategies, research branches, and map markers.
 */
export function GameIcon({
  category,
  id,
  className = 'w-7 h-7',
}: {
  category: GameIconCategory;
  id: string;
  className?: string;
}) {
  if (category === 'resource') {
    return <ResourceIcon type={(id as ResourceType) || 'food'} className={className} />;
  }
  if (category === 'currency') {
    const mapId =
      id === 'crowns' ? 'gold_crowns' : id === 'gems' ? 'ember_gems' : id === 'shards' ? 'eclipse_shards' : id;
    return (
      <CurrencyIcon
        currency={
          (mapId as 'gold_crowns' | 'ember_gems' | 'eclipse_shards' | 'monster_core' | 'rank_points' | 'pass_xp') ||
          'gold_crowns'
        }
        className={className}
      />
    );
  }
  if (category === 'building') {
    return <BuildingIcon type={id} className={className} />;
  }
  if (category === 'unit') {
    return <UnitIcon type={id} className={className} />;
  }
  if (category === 'hero') {
    return <HeroPortrait heroId={id} className={className} />;
  }

  if (category === 'monster') {
    const monsterColors: Record<string, string> = {
      goblin: '#5ea342',
      wolf: '#7b828d',
      troll: '#736c64',
      iron_guard: '#7e8691',
      frost_wolf: '#7dc7ed',
      sand_wyrm: '#d1a45e',
      sunreach_guard: '#e08b36',
      sunreach_archer: '#d45a3b',
      sunreach_cavalry: '#f0b846',
      eclipse_stalker: '#b8422c',
      eclipse_titan: '#ff5226',
    };
    const fill = monsterColors[id] || '#b84b39';
    return (
      <BadgeFrame bg="#2b1411" ring="#ff835c" className={className}>
        <circle cx="16" cy="17" r="7.5" fill={fill} stroke="#f7ebd4" strokeWidth="1.1" />
        <path d="M10 12l2-4 3 3M22 12l-2-4-3 3" stroke="#f7ebd4" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="13.3" cy="16" r="1.4" fill="#ffe066" />
        <circle cx="18.7" cy="16" r="1.4" fill="#ffe066" />
        <path d="M13 20.5h6" stroke="#240e0a" strokeWidth="1.6" strokeLinecap="round" />
      </BadgeFrame>
    );
  }

  if (category === 'companion' || category === 'mount') {
    const isMount = category === 'mount' || id.startsWith('mount_');
    const accent = id.includes('sky') || id.includes('star')
      ? '#6ec8f0'
      : id.includes('fox') || id.includes('ember')
        ? '#f09042'
        : id.includes('forest')
          ? '#65b85c'
          : '#d6a45c';
    return (
      <BadgeFrame bg={isMount ? '#291c12' : '#241812'} ring="#ffd27d" className={className}>
        {isMount ? (
          <path
            d="M8 21l2.5-6 4-2.5 2-4 3 1-1.5 3 4.5 2.5 1.5 6h-2.5l-1-3.5h-7L12 21z"
            fill={accent}
            stroke="#fff0c8"
            strokeWidth="1"
          />
        ) : (
          <>
            <circle cx="16" cy="18" r="5" fill={accent} stroke="#fff0c8" strokeWidth="1" />
            <circle cx="10.5" cy="12" r="2.2" fill={accent} />
            <circle cx="14" cy="9.5" r="2" fill={accent} />
            <circle cx="18" cy="9.5" r="2" fill={accent} />
            <circle cx="21.5" cy="12" r="2.2" fill={accent} />
          </>
        )}
      </BadgeFrame>
    );
  }

  if (category === 'disaster') {
    const bgMap: Record<string, string> = {
      storm: '#1a2738',
      drought: '#382714',
      wildfire: '#3b1510',
      flood: '#142c3b',
      bountiful_harvest: '#1c3318',
      wandering_merchant: '#2e2212',
    };
    return (
      <BadgeFrame bg={bgMap[id] || '#231710'} ring="#f0c265" className={className}>
        {id === 'storm' && (
          <>
            <path d="M9 17a4 4 0 011-7.8 5 5 0 019.5-1 3.8 3.8 0 012.5 8.8z" fill="#9fb2c7" />
            <path d="M16 16l-2.5 4.5h3L14 25" stroke="#ffd859" strokeWidth="2" strokeLinecap="round" fill="none" />
          </>
        )}
        {id === 'drought' && (
          <>
            <circle cx="16" cy="13" r="4.5" fill="#ffae38" />
            <path d="M8 22l4-2 4 2 4-2 4 2" stroke="#d4a145" strokeWidth="1.8" fill="none" />
          </>
        )}
        {id === 'wildfire' && (
          <path d="M16 7c4 4 6 7.5 6 11a6 6 0 11-12 0c0-3.5 2-7 6-11z" fill="#ff682b" stroke="#ffd26e" strokeWidth="1.1" />
        )}
        {id === 'flood' && (
          <path d="M7 16c2.5-2 4.5-2 7 0s4.5 2 7 0 2.5-1 4 0M7 21c2.5-2 4.5-2 7 0s4.5 2 7 0 2.5-1 4 0" stroke="#62c4ff" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        )}
        {id === 'bountiful_harvest' && (
          <path d="M16 8v16M11 13l5-3 5 3M11 18l5-3 5 3" stroke="#8ee86b" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        )}
        {id === 'wandering_merchant' && (
          <>
            <rect x="8" y="13" width="16" height="8" rx="2" fill="#e2a944" />
            <circle cx="11.5" cy="22.5" r="2.2" fill="#6b442a" />
            <circle cx="20.5" cy="22.5" r="2.2" fill="#6b442a" />
          </>
        )}
      </BadgeFrame>
    );
  }

  if (category === 'research') {
    return (
      <BadgeFrame bg="#182436" ring="#7ac4ff" className={className}>
        {id === 'farming' && (
          <path d="M16 8v16M11 14l5-3 5 3M11 19l5-3 5 3" stroke="#8ae870" strokeWidth="2.1" strokeLinecap="round" fill="none" />
        )}
        {id === 'warfare' && (
          <path d="M10 22l12-12M22 22L10 10" stroke="#ff8266" strokeWidth="2.3" strokeLinecap="round" />
        )}
        {id === 'engineering' && (
          <circle cx="16" cy="16" r="6" fill="none" stroke="#f0c265" strokeWidth="3.2" strokeDasharray="3 2" />
        )}
        {id === 'magic' && (
          <path d="M16 7l2.5 6 6.5 3-6.5 3L16 25l-2.5-6L7 16l6.5-3z" fill="#c78eff" />
        )}
      </BadgeFrame>
    );
  }

  if (category === 'strategy') {
    return (
      <BadgeFrame bg="#2b1b12" ring="#f0c265" className={className}>
        <path d="M8 22L22 10M22 10h-6M22 10v6" stroke="#ff9d54" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <circle cx="10" cy="21" r="2.3" fill="#f7ebd4" />
      </BadgeFrame>
    );
  }

  if (category === 'marker') {
    return (
      <BadgeFrame bg="#241911" ring="#e2a944" className={className}>
        <path d="M16 6a7 7 0 017 7c0 5-7 13-7 13S9 18 9 13a7 7 0 017-7z" fill="#e2a944" stroke="#231710" strokeWidth="1" />
        <circle cx="16" cy="13" r="2.6" fill="#231710" />
      </BadgeFrame>
    );
  }

  if (category === 'status') {
    return (
      <BadgeFrame bg="#261816" ring="#f0c265" className={className}>
        {id === 'burning' && (
          <path d="M16 7c3.5 3.5 5 6.5 5 10a5 5 0 01-10 0c0-3.5 1.5-6.5 5-10z" fill="#ff7326" />
        )}
        {id === 'shield_wall' && (
          <path d="M10 9h12v7c0 4.5-6 7.5-6 7.5S10 20.5 10 16z" fill="#6cb4ff" />
        )}
        {id !== 'burning' && id !== 'shield_wall' && (
          <circle cx="16" cy="16" r="6" fill="#f0c265" />
        )}
      </BadgeFrame>
    );
  }

  if (category === 'slot' || category === 'store_cat') {
    return (
      <BadgeFrame bg="#281c14" ring="#e2a944" className={className}>
        <path
          d="M11 9h10l3 4-3 2v9H11v-9l-3-2z"
          fill="#c98e46"
          stroke="#fff0c8"
          strokeWidth="1"
          strokeLinejoin="round"
        />
      </BadgeFrame>
    );
  }

  if (category === 'quest') {
    return (
      <BadgeFrame bg="#1c2a1b" ring="#8ae077" className={className}>
        <rect x="9" y="8" width="14" height="16" rx="2" fill="#e8d6b3" stroke="#5a361d" strokeWidth="1" />
        <path d="M12 13h8M12 17h6M12 21h4" stroke="#5a361d" strokeWidth="1.6" strokeLinecap="round" />
      </BadgeFrame>
    );
  }

  if (category === 'achievement' || category === 'rank') {
    return (
      <BadgeFrame bg="#2b1f10" ring="#ffd452" className={className}>
        <path d="M11 8h10v6a5 5 0 01-10 0z" fill="#f0c265" />
        <path d="M16 19v5M12 24h8" stroke="#f0c265" strokeWidth="2" strokeLinecap="round" />
      </BadgeFrame>
    );
  }

  if (category === 'event') {
    return (
      <BadgeFrame bg="#2e1410" ring="#ff7b47" className={className}>
        <path d="M16 6l3 6.5 7 1-5 4.8 1.2 6.7-6.2-3.3-6.2 3.3 1.2-6.7-5-4.8 7-1z" fill="#ff8f42" />
      </BadgeFrame>
    );
  }

  // Fallback unified gold-framed menu / general icon
  return (
    <BadgeFrame bg="#241911" ring="#d4a145" className={className}>
      <circle cx="16" cy="16" r="5.5" fill="#e2a944" />
      <circle cx="16" cy="16" r="2.2" fill="#231710" />
    </BadgeFrame>
  );
}
