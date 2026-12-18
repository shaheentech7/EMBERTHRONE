import React from 'react';
import { RankTierConfig } from '../game/platformConfig';

interface RankBadgeSvgProps {
  tier: RankTierConfig;
  division: 'I' | 'II' | 'III';
  size?: number;
}

export const RankBadgeSvg: React.FC<RankBadgeSvgProps> = ({ tier, division, size = 36 }) => {
  const isRoyalty = tier.id === 'king' || tier.id === 'emperor' || tier.id === 'archduke';
  const isNoble = tier.id === 'baron' || tier.id === 'count' || tier.id === 'duke';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-label={`${tier.name} ${division} Badge`}
      className="shrink-0 drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]"
    >
      {/* Outer Sunburst for Emperor/King */}
      {isRoyalty && (
        <polygon
          points="24,1 29,9 39,7 38,16 46,21 40,29 43,39 33,39 24,46 15,39 5,39 8,29 2,21 10,16 9,7 19,9"
          fill={tier.accentColor}
          fillOpacity="0.28"
          stroke={tier.accentColor}
          strokeWidth="1.2"
        />
      )}

      {/* Shield Body */}
      <path
        d={
          isNoble || isRoyalty
            ? 'M10 9 L24 5 L38 9 L38 25 C38 35 24 42 24 42 C24 42 10 35 10 25 Z'
            : 'M12 11 L36 11 L36 25 C36 33 24 40 24 40 C24 40 12 33 12 25 Z'
        }
        fill={tier.primaryColor}
        stroke={tier.accentColor}
        strokeWidth="2.4"
      />

      {/* Inner Emblem */}
      {tier.id === 'emperor' ? (
        <path d="M16 25 L19 16 L24 21 L29 16 L32 25 Z" fill={tier.accentColor} />
      ) : isRoyalty ? (
        <polygon points="24,13 28,22 24,29 20,22" fill={tier.accentColor} />
      ) : isNoble ? (
        <path d="M24 14 L30 22 L24 31 L18 22 Z" fill={tier.accentColor} fillOpacity="0.85" />
      ) : (
        <circle cx="24" cy="22" r="5" fill={tier.accentColor} fillOpacity="0.85" />
      )}

      {/* Division Numeral Ribbon */}
      <rect x="15" y="29" width="18" height="10" rx="3" fill="#17100b" stroke={tier.accentColor} strokeWidth="1.2" />
      <text
        x="24"
        y="36.5"
        textAnchor="middle"
        fill={tier.accentColor}
        fontSize="8"
        fontWeight="700"
        fontFamily="serif"
      >
        {division}
      </text>
    </svg>
  );
};
