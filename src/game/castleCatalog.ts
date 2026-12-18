import { MODEL_STYLES, type ModelStyle, type ModularPartKind, type ModularPartSpec } from './modularModels';
import type { CompactCastlePiece } from './rules';

export type CastleCategory8 =
  | 'walls'
  | 'gates'
  | 'towers'
  | 'roofs'
  | 'doors_windows'
  | 'courtyard'
  | 'furniture'
  | 'traps_defenses';

export const CASTLE_CATEGORIES: Array<{ id: CastleCategory8; label: string }> = [
  { id: 'walls', label: 'Walls' },
  { id: 'gates', label: 'Gates' },
  { id: 'towers', label: 'Towers' },
  { id: 'roofs', label: 'Roofs & Domes' },
  { id: 'doors_windows', label: 'Doors & Windows' },
  { id: 'courtyard', label: 'Courtyard' },
  { id: 'furniture', label: 'Furniture & Banners' },
  { id: 'traps_defenses', label: 'Traps & Defenses' },
];

export interface CastlePieceDef {
  id: string;
  name: string;
  category: CastleCategory8;
  defaultStyle: ModelStyle;
  colorHex: string;
  footprintW: number;
  footprintD: number;
  heightLevels: number;
  defenseValue: number;
  beautyValue: number;
  capacityValue: number;
  isGate?: boolean;
  isTower?: boolean;
  isTrap?: boolean;
  trapDamage?: number;
  unlockEmpireLevel: number;
  description: string;
  parts: ModularPartSpec[];
}

export interface CastleTemplateDef {
  id: string;
  name: string;
  theme: ModelStyle;
  desc: string;
  pieces: CompactCastlePiece[];
}

export interface CastleStatsSummary {
  pieceCount: number;
  defenseScore: number;
  wallStrength: number;
  towerCount: number;
  gateCount: number;
  trapCount: number;
  capacityBonus: number;
  beautyScore: number;
  weakDirections: Array<'north' | 'south' | 'east' | 'west'>;
  weakPoints: string[];
  suggestedFixes: string[];
}

export interface CastleSiegeReport {
  victory: boolean;
  hullRemainingPct: number;
  breaches: number;
  breachedDirections: Array<'north' | 'south' | 'east' | 'west'>;
  gateHeld: boolean;
  towerDamageDealt: number;
  trapDamageDealt: number;
  summary: string;
}

type LegacyShape = 'box' | 'cylinder' | 'cone' | 'pyramid' | 'dome';
type LegacyRole = 'body' | 'accent' | 'trim' | 'roof' | 'glow';

const SHAPE_TO_PART: Record<LegacyShape, ModularPartKind> = {
  box: 'box',
  cylinder: 'tower_round',
  cone: 'roof_spire',
  pyramid: 'roof_pitched',
  dome: 'roof_dome',
};

const ROLE_TO_MODULAR: Record<LegacyRole, ModularPartSpec['role']> = {
  body: 'primary',
  accent: 'secondary',
  trim: 'trim',
  roof: 'roof',
  glow: 'glow',
};

const p = (
  shape: LegacyShape,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  role: LegacyRole,
  rotY = 0,
): ModularPartSpec => ({
  kind: SHAPE_TO_PART[shape],
  w,
  h,
  d,
  x,
  y,
  z,
  role: ROLE_TO_MODULAR[role],
  ry: rotY,
});

const WALL_PARTS: ModularPartSpec[] = [
  p('box', 1.85, 1.45, 0.45, 0, 0.72, 0, 'body'),
  p('box', 0.4, 0.25, 0.48, -0.65, 1.56, 0, 'trim'),
  p('box', 0.4, 0.25, 0.48, 0, 1.56, 0, 'trim'),
  p('box', 0.4, 0.25, 0.48, 0.65, 1.56, 0, 'trim'),
];

const CORNER_WALL_PARTS: ModularPartSpec[] = [
  p('box', 1.6, 1.55, 0.46, 0.1, 0.77, -0.35, 'body'),
  p('box', 0.46, 1.55, 1.6, -0.35, 0.77, 0.1, 'body'),
  p('cylinder', 0.52, 1.8, 0.52, -0.45, 0.9, -0.45, 'trim'),
];

const GATE_PARTS: ModularPartSpec[] = [
  p('box', 0.5, 1.85, 0.65, -0.72, 0.92, 0, 'body'),
  p('box', 0.5, 1.85, 0.65, 0.72, 0.92, 0, 'body'),
  p('box', 1.9, 0.55, 0.65, 0, 1.62, 0, 'trim'),
  p('box', 0.92, 1.15, 0.16, 0, 0.62, 0, 'accent'),
];

const TOWER_PARTS: ModularPartSpec[] = [
  p('cylinder', 1.15, 2.2, 1.15, 0, 1.1, 0, 'body'),
  p('cylinder', 1.32, 0.3, 1.32, 0, 2.25, 0, 'trim'),
  p('cone', 1.45, 1.05, 1.45, 0, 2.9, 0, 'roof'),
];

const SQUARE_TOWER_PARTS: ModularPartSpec[] = [
  p('box', 1.25, 2.15, 1.25, 0, 1.07, 0, 'body'),
  p('box', 1.42, 0.28, 1.42, 0, 2.25, 0, 'trim'),
  p('pyramid', 1.5, 0.95, 1.5, 0, 2.86, 0, 'roof'),
];

const ROOF_PARTS: ModularPartSpec[] = [
  p('pyramid', 1.8, 1.05, 1.8, 0, 0.52, 0, 'roof'),
  p('box', 1.85, 0.16, 1.85, 0, 0.08, 0, 'trim'),
];

const DOME_PARTS: ModularPartSpec[] = [
  p('cylinder', 1.65, 0.24, 1.65, 0, 0.12, 0, 'trim'),
  p('dome', 1.5, 1.2, 1.5, 0, 0.24, 0, 'roof'),
  p('cone', 0.22, 0.45, 0.22, 0, 1.15, 0, 'accent'),
];

const DOOR_PARTS: ModularPartSpec[] = [
  p('box', 1.2, 1.45, 0.32, 0, 0.72, 0, 'body'),
  p('box', 0.78, 1.1, 0.42, 0, 0.56, 0, 'accent'),
  p('box', 0.96, 0.24, 0.46, 0, 1.25, 0, 'trim'),
];

const WINDOW_PARTS: ModularPartSpec[] = [
  p('box', 1.45, 1.4, 0.32, 0, 0.7, 0, 'body'),
  p('box', 0.72, 0.75, 0.38, 0, 0.78, 0, 'glow'),
  p('box', 0.85, 0.12, 0.42, 0, 0.38, 0, 'trim'),
];

const COURTYARD_PARTS: ModularPartSpec[] = [
  p('box', 1.88, 0.14, 1.88, 0, 0.07, 0, 'body'),
  p('box', 1.56, 0.06, 1.56, 0, 0.16, 0, 'trim'),
];

const FOUNTAIN_PARTS: ModularPartSpec[] = [
  p('cylinder', 1.55, 0.24, 1.55, 0, 0.12, 0, 'trim'),
  p('cylinder', 1.25, 0.12, 1.25, 0, 0.24, 0, 'glow'),
  p('cylinder', 0.32, 0.95, 0.32, 0, 0.6, 0, 'body'),
  p('cone', 0.65, 0.22, 0.65, 0, 1.08, 0, 'accent'),
];

const FURNITURE_PARTS: ModularPartSpec[] = [
  p('box', 1.1, 0.22, 0.95, 0, 0.18, 0, 'trim'),
  p('box', 0.95, 0.6, 0.28, 0, 0.55, -0.32, 'accent'),
  p('box', 0.82, 0.35, 0.72, 0, 0.42, 0, 'body'),
];

const BANNER_PARTS: ModularPartSpec[] = [
  p('cylinder', 0.14, 1.75, 0.14, 0, 0.88, 0, 'trim'),
  p('box', 0.8, 0.95, 0.08, 0.4, 1.15, 0, 'accent'),
];

const TRAP_PARTS: ModularPartSpec[] = [
  p('box', 1.6, 0.16, 1.6, 0, 0.08, 0, 'body'),
  p('cone', 0.22, 0.65, 0.22, -0.35, 0.42, -0.35, 'accent'),
  p('cone', 0.22, 0.65, 0.22, 0.35, 0.42, -0.35, 'accent'),
  p('cone', 0.22, 0.65, 0.22, 0, 0.42, 0.35, 'accent'),
];

const BALLISTA_PARTS: ModularPartSpec[] = [
  p('box', 1.15, 0.32, 1.15, 0, 0.16, 0, 'body'),
  p('box', 1.35, 0.14, 0.24, 0, 0.65, 0.2, 'accent'),
  p('box', 0.28, 0.45, 1.3, 0, 0.55, 0, 'trim'),
];

function makePiece(
  id: string,
  name: string,
  category: CastleCategory8,
  defaultStyle: ModelStyle,
  colorHex: string,
  defenseValue: number,
  beautyValue: number,
  capacityValue: number,
  unlockEmpireLevel: number,
  description: string,
  parts: ModularPartSpec[],
  extra?: Partial<CastlePieceDef>,
): CastlePieceDef {
  return {
    id,
    name,
    category,
    defaultStyle,
    colorHex,
    footprintW: 1,
    footprintD: 1,
    heightLevels: 1,
    defenseValue,
    beautyValue,
    capacityValue,
    unlockEmpireLevel,
    description,
    parts,
    ...extra,
  };
}

export const CASTLE_PIECES: CastlePieceDef[] = [
  // 1. WALLS (12)
  makePiece('wall_stone_straight', 'Stone Curtain Wall', 'walls', 'Stone', '#8f969c', 25, 4, 0, 1, 'Thick stone wall with battlement merlons.', WALL_PARTS),
  makePiece('wall_battlement_parapet', 'Tall Battlement Wall', 'walls', 'Stone', '#79828a', 34, 6, 0, 1, 'High crenellated masonry wall.', WALL_PARTS),
  makePiece('wall_corner_bastion', 'Corner Bastion Wall', 'walls', 'Stone', '#858d94', 38, 7, 0, 1, 'Reinforced 90-degree corner masonry.', CORNER_WALL_PARTS),
  makePiece('wall_timber_palisade', 'Timber Palisade', 'walls', 'Wood', '#8a5d3b', 14, 3, 0, 1, 'Sharp wooden logs bound with iron hoops.', WALL_PARTS),
  makePiece('wall_marble_arcade', 'Marble Arcade Wall', 'walls', 'Marble', '#dfd7c8', 30, 14, 0, 2, 'Bright marble colonnade wall segment.', WALL_PARTS),
  makePiece('wall_brick_rampart', 'Red Brick Rampart', 'walls', 'Brick', '#a34936', 28, 7, 0, 2, 'Kiln-fired brick fortress rampart.', WALL_PARTS),
  makePiece('wall_dwarven_runed', 'Dwarven Runed Wall', 'walls', 'Dwarven', '#5c554e', 44, 9, 0, 3, 'Carved granite slabs with bronze trim.', WALL_PARTS),
  makePiece('wall_elven_ivy', 'Elven Carved Wall', 'walls', 'Elven', '#d2dbc8', 29, 16, 0, 3, 'Graceful pale masonry draped with vines.', WALL_PARTS),
  makePiece('wall_desert_sandstone', 'Desert Sandstone Wall', 'walls', 'Desert', '#cf9f63', 27, 10, 0, 2, 'Sun-baked desert fort rampart.', WALL_PARTS),
  makePiece('wall_frost_ice', 'Glacier Ice Wall', 'walls', 'Ice', '#9cd4ee', 32, 13, 0, 4, 'Thick enchanted glacial wall block.', WALL_PARTS),
  makePiece('wall_obsidian_bulwark', 'Obsidian Bulwark', 'walls', 'Obsidian', '#352f3d', 52, 12, 0, 5, 'Volcanic glass fortress shield wall.', WALL_PARTS),
  makePiece('wall_gold_citadel', 'Gilded Citadel Wall', 'walls', 'Gold', '#d4a145', 46, 20, 0, 6, 'Golden-trimmed royal inner wall.', WALL_PARTS),

  // 2. GATES (10)
  makePiece('gate_timber_portcullis', 'Timber Gatehouse', 'gates', 'Wood', '#8a5d3b', 22, 6, 0, 1, 'Oak gate with iron hinges.', GATE_PARTS, { isGate: true }),
  makePiece('gate_iron_drawbridge', 'Iron Portcullis Gate', 'gates', 'Stone', '#7c858e', 38, 10, 0, 1, 'Heavy spiked iron portcullis.', GATE_PARTS, { isGate: true }),
  makePiece('gate_twin_barbican', 'Twin Barbican Gate', 'gates', 'Brick', '#9b4a3a', 48, 14, 0, 2, 'Double-towered fortified gate.', GATE_PARTS, { isGate: true }),
  makePiece('gate_marble_triumph', 'Marble Triumph Arch', 'gates', 'Marble', '#ebe4d6', 36, 22, 0, 2, 'Grand ceremonial marble archway.', GATE_PARTS, { isGate: true }),
  makePiece('gate_dwarven_blast', 'Dwarven Blast Gate', 'gates', 'Dwarven', '#59524c', 60, 12, 0, 4, 'Massive bronze-plated blast doors.', GATE_PARTS, { isGate: true }),
  makePiece('gate_elven_sylvan', 'Elven Sylvan Arch', 'gates', 'Elven', '#cbd9c2', 35, 22, 0, 3, 'Living wood & carved white stone gate.', GATE_PARTS, { isGate: true }),
  makePiece('gate_desert_sun', 'Suncrest Gate', 'gates', 'Desert', '#d4a25e', 40, 16, 0, 3, 'Horseshoe desert palace gate.', GATE_PARTS, { isGate: true }),
  makePiece('gate_frost_warden', 'Frostwarden Arch', 'gates', 'Ice', '#8acbe8', 44, 18, 0, 4, 'Frosted crystal portcullis.', GATE_PARTS, { isGate: true }),
  makePiece('gate_obsidian_seal', 'Obsidian Seal Gate', 'gates', 'Obsidian', '#322b3b', 62, 16, 0, 5, 'Ember-runed obsidian citadel gate.', GATE_PARTS, { isGate: true }),
  makePiece('gate_royal_gold', 'Royal Golden Arch', 'gates', 'Gold', '#e2b144', 55, 28, 0, 6, 'Golden sovereign ceremonial gate.', GATE_PARTS, { isGate: true }),

  // 3. TOWERS (12)
  makePiece('tower_stone_watch', 'Stone Watchtower', 'towers', 'Stone', '#878e94', 42, 10, 4, 1, 'Tall round stone watchtower.', TOWER_PARTS, { isTower: true, heightLevels: 2 }),
  makePiece('tower_square_keep', 'Square Bastion Tower', 'towers', 'Stone', '#7a828a', 48, 11, 6, 1, 'Heavy four-sided defense bastion.', SQUARE_TOWER_PARTS, { isTower: true, heightLevels: 2 }),
  makePiece('tower_timber_lookout', 'Timber Lookout Tower', 'towers', 'Wood', '#8a5d3b', 24, 6, 3, 1, 'Sturdy wooden frontier lookout.', SQUARE_TOWER_PARTS, { isTower: true, heightLevels: 2 }),
  makePiece('tower_brick_belfry', 'Brick Clock Belfry', 'towers', 'Brick', '#a34a38', 38, 16, 5, 2, 'Tall brick turret with pitched roof.', SQUARE_TOWER_PARTS, { isTower: true, heightLevels: 2 }),
  makePiece('tower_marble_beacon', 'Marble Lighthouse Spire', 'towers', 'Marble', '#ebe4d6', 44, 24, 5, 2, 'Radiant beacon spire.', TOWER_PARTS, { isTower: true, heightLevels: 2 }),
  makePiece('tower_wizard_spire', 'Arcane Wizard Spire', 'towers', 'Elven', '#b6cae0', 46, 22, 6, 3, 'Slender enchanted lookout turret.', TOWER_PARTS, { isTower: true, heightLevels: 2 }),
  makePiece('tower_dwarven_bastion', 'Dwarven Iron Bastion', 'towers', 'Dwarven', '#59514b', 58, 14, 8, 3, 'Broad dwarf-engineered turret.', SQUARE_TOWER_PARTS, { isTower: true, heightLevels: 2 }),
  makePiece('tower_desert_minaret', 'Desert Sun Spire', 'towers', 'Desert', '#cf9c5c', 40, 20, 4, 3, 'Tall sand-carved watch spire.', TOWER_PARTS, { isTower: true, heightLevels: 2 }),
  makePiece('tower_frost_pinnacle', 'Frost Crystal Pinnacle', 'towers', 'Ice', '#8acbe8', 48, 22, 5, 4, 'Crystalline northern sentinel tower.', TOWER_PARTS, { isTower: true, heightLevels: 2 }),
  makePiece('tower_obsidian_citadel', 'Obsidian Dread Spire', 'towers', 'Obsidian', '#362e40', 64, 18, 6, 5, 'Dark volcanic fortress turret.', TOWER_PARTS, { isTower: true, heightLevels: 2 }),
  makePiece('tower_gold_sovereign', 'Sovereign Gold Tower', 'towers', 'Gold', '#e2b144', 58, 32, 8, 6, 'Gleaming high citadel turret.', TOWER_PARTS, { isTower: true, heightLevels: 2 }),
  makePiece('tower_signal_brazier', 'Beacon Flame Tower', 'towers', 'Stone', '#808890', 44, 18, 4, 2, 'Signals allies across the valley.', SQUARE_TOWER_PARTS, { isTower: true, heightLevels: 2 }),

  // 4. ROOFS & DOMES (10)
  makePiece('roof_terracotta_gable', 'Terracotta Spire Roof', 'roofs', 'Brick', '#b84c35', 8, 10, 0, 1, 'Classic warm terracotta roof.', ROOF_PARTS),
  makePiece('roof_slate_pyramid', 'Slate Pyramid Roof', 'roofs', 'Stone', '#535e69', 10, 9, 0, 1, 'Sharp dark slate rooftop.', ROOF_PARTS),
  makePiece('roof_timber_shingle', 'Timber Shingle Cap', 'roofs', 'Wood', '#7a5233', 6, 8, 0, 1, 'Cozy hand-split wood shingles.', ROOF_PARTS),
  makePiece('roof_golden_dome', 'Golden Royal Dome', 'roofs', 'Gold', '#e2b144', 14, 26, 0, 3, 'Sunlit gilded palace cupola.', DOME_PARTS),
  makePiece('roof_marble_dome', 'Marble Observatory Dome', 'roofs', 'Marble', '#ebe5d8', 12, 22, 0, 2, 'Clean white vaulted cupola.', DOME_PARTS),
  makePiece('roof_elven_canopy', 'Elven Leaf Canopy', 'roofs', 'Elven', '#4a8f58', 10, 20, 0, 2, 'Emerald-shingled elven spire.', ROOF_PARTS),
  makePiece('roof_desert_pavilion', 'Desert Silk Cupola', 'roofs', 'Desert', '#d99e4c', 8, 18, 0, 2, 'Breezy sunshade dome.', DOME_PARTS),
  makePiece('roof_frost_spire', 'Glacier Crystal Cap', 'roofs', 'Ice', '#78c9eb', 12, 20, 0, 4, 'Glistening frost prism roof.', ROOF_PARTS),
  makePiece('roof_obsidian_wing', 'Obsidian Dark Spire', 'roofs', 'Obsidian', '#2e2738', 18, 16, 0, 5, 'Sharp dark basalt capstone.', ROOF_PARTS),
  makePiece('roof_dwarven_vault', 'Bronze Vaulted Cap', 'roofs', 'Dwarven', '#966c3e', 20, 14, 0, 3, 'Riveted bronze roof armor.', DOME_PARTS),

  // 5. DOORS & WINDOWS (10)
  makePiece('door_oak_studded', 'Studded Oak Keep Door', 'doors_windows', 'Wood', '#7a4d2b', 16, 7, 2, 1, 'Iron-studded oak keep entrance.', DOOR_PARTS),
  makePiece('door_royal_double', 'Royal Crest Double Door', 'doors_windows', 'Gold', '#d4a145', 22, 16, 4, 2, 'Twin gilded hall doors.', DOOR_PARTS),
  makePiece('door_dwarven_vault', 'Dwarven Vault Portal', 'doors_windows', 'Dwarven', '#5e554d', 30, 12, 2, 3, 'Heavy bronze-rimmed vault doorway.', DOOR_PARTS),
  makePiece('door_elven_arch', 'Elven Carved Portal', 'doors_windows', 'Elven', '#cbd9c2', 18, 16, 2, 2, 'Slender leaf-inlaid hall door.', DOOR_PARTS),
  makePiece('door_obsidian_runed', 'Obsidian Rune Portal', 'doors_windows', 'Obsidian', '#322b3b', 28, 14, 2, 4, 'Glowing dark hall entrance.', DOOR_PARTS),
  makePiece('win_lancet_slit', 'Arrow-Slit Wall Window', 'doors_windows', 'Stone', '#878f96', 20, 6, 0, 1, 'Narrow defensive archer slit.', WINDOW_PARTS),
  makePiece('win_stained_rose', 'Stained Rose Window', 'doors_windows', 'Marble', '#dfd7c8', 10, 22, 0, 2, 'Luminous cathedral rose glass.', WINDOW_PARTS),
  makePiece('win_amber_bay', 'Sunlit Bay Window', 'doors_windows', 'Brick', '#a34a38', 10, 14, 0, 1, 'Warm glowing hearth window.', WINDOW_PARTS),
  makePiece('win_frost_lattice', 'Frost Lattice Window', 'doors_windows', 'Ice', '#94cfe8', 12, 16, 0, 3, 'Crisp ice-framed glowing pane.', WINDOW_PARTS),
  makePiece('win_golden_balcony', 'Golden Veranda Window', 'doors_windows', 'Gold', '#e2b144', 12, 24, 0, 4, 'Gilded balcony hall window.', WINDOW_PARTS),

  // 6. COURTYARD & GROUNDS (12)
  makePiece('yard_cobble_plaza', 'Cobblestone Plaza', 'courtyard', 'Stone', '#8d9296', 4, 6, 0, 1, 'Even flagstone courtyard floor.', COURTYARD_PARTS),
  makePiece('yard_marble_mosaic', 'Marble Mosaic Tile', 'courtyard', 'Marble', '#e8e2d5', 4, 15, 0, 2, 'Polished royal mosaic stone.', COURTYARD_PARTS),
  makePiece('yard_timber_deck', 'Timber Courtyard Deck', 'courtyard', 'Wood', '#8a5d3b', 3, 7, 0, 1, 'Sturdy plank walkway tile.', COURTYARD_PARTS),
  makePiece('yard_desert_sandtile', 'Sandstone Patio', 'courtyard', 'Desert', '#cfa36b', 3, 10, 0, 2, 'Warm patterned desert flagstones.', COURTYARD_PARTS),
  makePiece('yard_royal_fountain', 'Lion Water Fountain', 'courtyard', 'Marble', '#e6dfd1', 4, 28, 2, 1, 'Refreshing marble courtyard fountain.', FOUNTAIN_PARTS),
  makePiece('yard_wellspring', 'Sacred Wellspring', 'courtyard', 'Elven', '#b9d4c2', 4, 24, 2, 2, 'Lush stone well of clear water.', FOUNTAIN_PARTS),
  makePiece('yard_sundial', 'Golden Sundial', 'courtyard', 'Gold', '#e2b144', 2, 20, 0, 2, 'Gilded plaza timepiece.', FOUNTAIN_PARTS),
  makePiece('yard_brazier_pillar', 'Flame Brazier Pillar', 'courtyard', 'Obsidian', '#42394a', 8, 16, 0, 2, 'Lights up the courtyard at night.', FOUNTAIN_PARTS),
  makePiece('yard_hedge_trim', 'Royal Topiary Hedge', 'courtyard', 'Elven', '#45854d', 2, 15, 0, 1, 'Manicured garden hedge block.', p('box', 1.6, 0.9, 1.6, 0, 0.45, 0, 'roof') ? [p('box', 1.6, 0.9, 1.6, 0, 0.45, 0, 'roof')] : COURTYARD_PARTS),
  makePiece('yard_statue_knight', 'Guardian Statue', 'courtyard', 'Stone', '#969da3', 6, 22, 0, 2, 'Carved stone hero monument.', [p('box', 1.2, 0.4, 1.2, 0, 0.2, 0, 'trim'), p('cylinder', 0.45, 1.15, 0.45, 0, 0.95, 0, 'body'), p('cone', 0.52, 0.45, 0.52, 0, 1.7, 0, 'accent')]),
  makePiece('yard_victory_obelisk', 'Victory Obelisk', 'courtyard', 'Gold', '#e0b34c', 8, 26, 0, 3, 'Tall gilded conquest spire.', [p('box', 1.2, 0.45, 1.2, 0, 0.22, 0, 'trim'), p('pyramid', 0.72, 1.9, 0.72, 0, 1.4, 0, 'accent')]),
  makePiece('yard_ember_hearth', 'Bonfire Plaza Pit', 'courtyard', 'Stone', '#6d6966', 4, 18, 2, 1, 'Warm gathering bonfire for troops.', [p('cylinder', 1.4, 0.26, 1.4, 0, 0.13, 0, 'trim'), p('cone', 0.65, 0.95, 0.65, 0, 0.65, 0, 'glow')]),

  // 7. FURNITURE & BANNERS (11)
  makePiece('furn_ember_throne', 'Golden Ember Throne', 'furniture', 'Gold', '#e5b84b', 4, 34, 6, 1, 'The sovereign seat of power.', FURNITURE_PARTS),
  makePiece('furn_war_table', 'War Council Map Table', 'furniture', 'Wood', '#7c4f2b', 4, 14, 4, 1, 'Strategic campaign table.', [p('box', 1.5, 0.65, 1.1, 0, 0.35, 0, 'body'), p('box', 1.3, 0.08, 0.9, 0, 0.72, 0, 'accent')]),
  makePiece('furn_banquet_table', 'Royal Banquet Table', 'furniture', 'Wood', '#8d5b34', 2, 16, 6, 1, 'Long hall feast table.', [p('box', 1.75, 0.58, 0.95, 0, 0.32, 0, 'body'), p('box', 1.5, 0.12, 0.7, 0, 0.68, 0, 'trim')]),
  makePiece('furn_weapon_rack', 'Armory Weapon Rack', 'furniture', 'Dwarven', '#6d665f', 12, 10, 4, 1, 'Racks of swords, spears & shields.', [p('box', 1.3, 1.1, 0.4, 0, 0.55, 0, 'body'), p('box', 1.1, 0.75, 0.15, 0, 0.7, 0.18, 'accent')]),
  makePiece('furn_arcane_books', 'Magister Bookcase', 'furniture', 'Elven', '#b5c7b8', 4, 18, 2, 2, 'Tall shelves of kingdom lore.', [p('box', 1.35, 1.45, 0.5, 0, 0.72, 0, 'body'), p('box', 1.15, 1.15, 0.35, 0, 0.72, 0.12, 'accent')]),
  makePiece('furn_crown_pedestal', 'Crown Treasure Plinth', 'furniture', 'Marble', '#ebe4d6', 2, 26, 2, 2, 'Displays priceless kingdom regalia.', [p('cylinder', 0.85, 0.9, 0.85, 0, 0.45, 0, 'body'), p('dome', 0.42, 0.35, 0.42, 0, 1.05, 0, 'accent')]),
  makePiece('furn_hearth_fireplace', 'Grand Stone Hearth', 'furniture', 'Stone', '#7c8085', 6, 20, 4, 1, 'Crackling hall fireplace.', [p('box', 1.4, 1.5, 0.65, 0, 0.75, 0, 'body'), p('box', 0.7, 0.55, 0.4, 0, 0.35, 0.2, 'glow')]),
  makePiece('furn_banner_crimson', 'Crimson Royal Banner', 'furniture', 'Brick', '#b53a2c', 2, 14, 0, 1, 'Tall waving heraldic pole.', BANNER_PARTS),
  makePiece('furn_banner_gold', 'Sovereign Gold Standard', 'furniture', 'Gold', '#e5b84b', 4, 22, 0, 2, 'Gleaming gilded war standard.', BANNER_PARTS),
  makePiece('furn_banner_frost', 'Frost Citadel Banner', 'furniture', 'Ice', '#79cbe8', 2, 18, 0, 2, 'Silver-rimmed northern banner.', BANNER_PARTS),
  makePiece('furn_banner_obsidian', 'Eclipse Dread Banner', 'furniture', 'Obsidian', '#54356e', 4, 18, 0, 3, 'Dark violet & ember standard.', BANNER_PARTS),

  // 8. TRAPS & DEFENSES (10)
  makePiece('def_iron_spikes', 'Timber & Iron Cheval-de-Frise', 'traps_defenses', 'Wood', '#8a5d3b', 34, 2, 0, 1, 'Stops charging enemy infantry & cavalry.', TRAP_PARTS, { isTrap: true, trapDamage: 48 }),
  makePiece('def_wall_ballista', 'Wall Ballista Battery', 'traps_defenses', 'Dwarven', '#73685d', 52, 8, 0, 2, 'Heavy bolt launcher for tower tops.', BALLISTA_PARTS, { isTrap: true, trapDamage: 75 }),
  makePiece('def_boiling_oil', 'Boiling Oil Cauldron', 'traps_defenses', 'Obsidian', '#4b3b36', 58, 6, 0, 2, 'Pours scorching oil over gate invaders.', FOUNTAIN_PARTS, { isTrap: true, trapDamage: 90 }),
  makePiece('def_crossbow_nest', 'Repeating Crossbow Nest', 'traps_defenses', 'Stone', '#7f878f', 46, 6, 0, 2, 'Rapid bolts guard the parapet.', BALLISTA_PARTS, { isTrap: true, trapDamage: 68 }),
  makePiece('def_powder_kegs', 'Explosive Powder Trap', 'traps_defenses', 'Brick', '#9c3b2c', 65, 4, 0, 3, 'Detonates when raiders breach walls.', TRAP_PARTS, { isTrap: true, trapDamage: 120 }),
  makePiece('def_frost_rune_mine', 'Frost Glyph Snare', 'traps_defenses', 'Ice', '#78c9eb', 50, 12, 0, 4, 'Freezes attackers inside the courtyard.', COURTYARD_PARTS, { isTrap: true, trapDamage: 80 }),
  makePiece('def_fire_brazier_trap', 'Ember Flame Jet', 'traps_defenses', 'Gold', '#e29838', 60, 12, 0, 3, 'Engulfs gatehouse intruders in fire.', TRAP_PARTS, { isTrap: true, trapDamage: 95 }),
  makePiece('def_pitfall_snare', 'Hidden Pitfall Grate', 'traps_defenses', 'Stone', '#6c7278', 42, 3, 0, 1, 'Concealed floor drop trap.', COURTYARD_PARTS, { isTrap: true, trapDamage: 65 }),
  makePiece('def_guard_post', 'Sentinel Patrol Post', 'traps_defenses', 'Stone', '#878f96', 40, 10, 4, 1, 'Stationed garrison watch stand.', BALLISTA_PARTS),
  makePiece('def_cannon_emplacement', 'Citadel Bombard Cannon', 'traps_defenses', 'Dwarven', '#564f49', 72, 14, 0, 5, 'Heavy siege bombard guarding the wall.', BALLISTA_PARTS, { isTrap: true, trapDamage: 135 }),
];

const PIECE_BY_ID = new Map<string, CastlePieceDef>(CASTLE_PIECES.map((c) => [c.id, c]));

export function getCastlePieceDef(id: string): CastlePieceDef | undefined {
  return PIECE_BY_ID.get(id);
}

export function getCastlePieceCap(empireLevel: number, isCreative = false): number {
  if (isCreative) return 999;
  const lv = Math.max(1, Math.min(10, Math.round(empireLevel || 1)));
  return 35 + (lv - 1) * 28;
}

function buildPerimeterTemplate(
  radius: number,
  style: ModelStyle,
  wallId: string,
  towerId: string,
  gateId: string,
  roofId: string,
  yardId: string,
  trapId: string,
): CompactCastlePiece[] {
  const out: CompactCastlePiece[] = [];
  for (let i = -radius + 1; i <= radius - 1; i++) {
    out.push({ p: wallId, x: i, y: 0, z: -radius, r: 0, m: style });
    out.push({ p: i === 0 ? gateId : wallId, x: i, y: 0, z: radius, r: 0, m: style });
    out.push({ p: wallId, x: -radius, y: 0, z: i, r: 1, m: style });
    out.push({ p: wallId, x: radius, y: 0, z: i, r: 1, m: style });
  }
  for (const [cx, cz] of [
    [-radius, -radius],
    [radius, -radius],
    [-radius, radius],
    [radius, radius],
  ]) {
    out.push({ p: towerId, x: cx, y: 0, z: cz, r: 0, m: style });
  }
  // Gate flank guards & trap
  out.push({ p: trapId, x: 0, y: 0, z: radius - 1, r: 0, m: style });
  // Courtyard carpet + Central Keep Donjon
  out.push({ p: yardId, x: 0, y: 0, z: 1, r: 0, m: style });
  out.push({ p: wallId, x: 0, y: 0, z: -1, r: 0, m: style });
  out.push({ p: 'furn_ember_throne', x: 0, y: 0, z: 0, r: 0, m: style });
  out.push({ p: roofId, x: 0, y: 1, z: 0, r: 0, m: style });
  return out;
}

export const CASTLE_TEMPLATES: CastleTemplateDef[] = [
  {
    id: 'starter_keep',
    name: 'Starter Keep',
    theme: 'Stone',
    desc: 'Classic square stone walls, 4 corner watchtowers & central throne room.',
    pieces: buildPerimeterTemplate(3, 'Stone', 'wall_stone_straight', 'tower_stone_watch', 'gate_iron_drawbridge', 'roof_terracotta_gable', 'yard_cobble_plaza', 'def_iron_spikes'),
  },
  {
    id: 'mountain_fortress',
    name: 'Mountain Fortress',
    theme: 'Stone',
    desc: 'Tall crenellated bastions & layered high watchtowers.',
    pieces: buildPerimeterTemplate(4, 'Stone', 'wall_battlement_parapet', 'tower_square_keep', 'gate_twin_barbican', 'roof_slate_pyramid', 'yard_cobble_plaza', 'def_wall_ballista'),
  },
  {
    id: 'island_citadel',
    name: 'Island Citadel',
    theme: 'Marble',
    desc: 'White marble seawalls with a guiding beacon lighthouse tower.',
    pieces: buildPerimeterTemplate(3, 'Marble', 'wall_marble_arcade', 'tower_marble_beacon', 'gate_marble_triumph', 'roof_marble_dome', 'yard_marble_mosaic', 'def_crossbow_nest'),
  },
  {
    id: 'elven_treehall',
    name: 'Elven Treehall',
    theme: 'Elven',
    desc: 'Vine-draped courtyard walls, sacred wellspring & arcane spires.',
    pieces: buildPerimeterTemplate(3, 'Elven', 'wall_elven_ivy', 'tower_wizard_spire', 'gate_elven_sylvan', 'roof_elven_canopy', 'yard_wellspring', 'def_frost_rune_mine'),
  },
  {
    id: 'dwarven_hold',
    name: 'Dwarven Hold',
    theme: 'Dwarven',
    desc: 'Runed granite walls, bronze blast gate & heavy bombard defenses.',
    pieces: buildPerimeterTemplate(4, 'Dwarven', 'wall_dwarven_runed', 'tower_dwarven_bastion', 'gate_dwarven_blast', 'roof_dwarven_vault', 'yard_cobble_plaza', 'def_cannon_emplacement'),
  },
  {
    id: 'desert_palace',
    name: 'Desert Palace',
    theme: 'Desert',
    desc: 'Warm sandstone arches, golden domes & sunlit oasis courtyard.',
    pieces: buildPerimeterTemplate(3, 'Desert', 'wall_desert_sandstone', 'tower_desert_minaret', 'gate_desert_sun', 'roof_desert_pavilion', 'yard_desert_sandtile', 'def_fire_brazier_trap'),
  },
  {
    id: 'frost_castle',
    name: 'Frost Castle',
    theme: 'Ice',
    desc: 'Glacial fortress pinnacles with frost glyph courtyard traps.',
    pieces: buildPerimeterTemplate(3, 'Ice', 'wall_frost_ice', 'tower_frost_pinnacle', 'gate_frost_warden', 'roof_frost_spire', 'yard_marble_mosaic', 'def_frost_rune_mine'),
  },
  {
    id: 'dragon_roost',
    name: 'Dragon Roost',
    theme: 'Obsidian',
    desc: 'Obsidian volcanic ramparts with boiling oil & flame jet traps.',
    pieces: buildPerimeterTemplate(4, 'Obsidian', 'wall_obsidian_bulwark', 'tower_obsidian_citadel', 'gate_obsidian_seal', 'roof_obsidian_wing', 'yard_brazier_pillar', 'def_boiling_oil'),
  },
  {
    id: 'pirate_bay_fort',
    name: 'Pirate Bay Fort',
    theme: 'Wood',
    desc: 'Coastal timber palisades, ballista batteries & bonfire plaza.',
    pieces: buildPerimeterTemplate(3, 'Wood', 'wall_timber_palisade', 'tower_timber_lookout', 'gate_timber_portcullis', 'roof_timber_shingle', 'yard_timber_deck', 'def_powder_kegs'),
  },
  {
    id: 'sky_temple',
    name: 'Sky Temple',
    theme: 'Gold',
    desc: 'Gilded marble sanctum crowned with sovereign gold domes.',
    pieces: buildPerimeterTemplate(4, 'Gold', 'wall_gold_citadel', 'tower_gold_sovereign', 'gate_royal_gold', 'roof_golden_dome', 'yard_royal_fountain', 'def_fire_brazier_trap'),
  },
];

export function computeCastleStats(pieces: CompactCastlePiece[]): CastleStatsSummary {
  if (!pieces.length) {
    return {
      pieceCount: 0,
      defenseScore: 0,
      wallStrength: 0,
      towerCount: 0,
      gateCount: 0,
      trapCount: 0,
      capacityBonus: 0,
      beautyScore: 0,
      weakDirections: ['north', 'south', 'east', 'west'],
      weakPoints: ['No castle walls built yet — place walls or load a template!'],
      suggestedFixes: ['Load Starter Keep or drag a Stone Wall line around the courtyard.'],
    };
  }

  let defenseScore = 0;
  let wallStrength = 0;
  let towerCount = 0;
  let gateCount = 0;
  let trapCount = 0;
  let capacityBonus = 0;
  let beautyScore = 0;

  let northCov = 0;
  let southCov = 0;
  let eastCov = 0;
  let westCov = 0;

  for (const item of pieces) {
    const def = getCastlePieceDef(item.p);
    if (!def) continue;
    defenseScore += def.defenseValue;
    beautyScore += def.beautyValue;
    capacityBonus += def.capacityValue;
    if (def.category === 'walls') wallStrength += def.defenseValue;
    if (def.isTower || def.category === 'towers') towerCount++;
    if (def.isGate || def.category === 'gates') gateCount++;
    if (def.isTrap) trapCount++;

    if (def.category === 'walls' || def.category === 'gates' || def.category === 'towers') {
      if (item.z <= -1) northCov++;
      if (item.z >= 1) southCov++;
      if (item.x >= 1) eastCov++;
      if (item.x <= -1) westCov++;
    }
  }

  const weakDirections: Array<'north' | 'south' | 'east' | 'west'> = [];
  const weakPoints: string[] = [];
  const suggestedFixes: string[] = [];

  if (northCov < 2) {
    weakDirections.push('north');
    weakPoints.push('North flank has thin wall coverage.');
    suggestedFixes.push('Add stone walls & a watchtower on the North edge (Z < 0).');
  }
  if (southCov < 2) {
    weakDirections.push('south');
    weakPoints.push('South flank is exposed to direct charges.');
    suggestedFixes.push('Reinforce South approach with a Gatehouse & Traps.');
  }
  if (eastCov < 2) {
    weakDirections.push('east');
    weakPoints.push('East side lacks solid perimeter defense.');
    suggestedFixes.push('Extend East curtain walls to seal the flank.');
  }
  if (westCov < 2) {
    weakDirections.push('west');
    weakPoints.push('West side is open to flanking cavalry.');
    suggestedFixes.push('Add West rampart walls and corner bastion.');
  }
  if (towerCount < 2) {
    weakPoints.push('Fewer than 2 Towers — archers lack high-ground range.');
    suggestedFixes.push('Build at least 2 Towers on corners for crossfire.');
  }
  if (gateCount === 0 && wallStrength > 40) {
    weakPoints.push('No Gate placed in outer walls.');
    suggestedFixes.push('Add a Gatehouse so defending troops can sally forth.');
  }
  if (trapCount === 0) {
    weakPoints.push('No Traps placed behind the gate.');
    suggestedFixes.push('Place Iron Spikes or Boiling Oil behind your main gate.');
  }

  return {
    pieceCount: pieces.length,
    defenseScore,
    wallStrength,
    towerCount,
    gateCount,
    trapCount,
    capacityBonus,
    beautyScore,
    weakDirections,
    weakPoints,
    suggestedFixes,
  };
}

export function simulateCastleSiegeTest(
  pieces: CompactCastlePiece[],
  defenderArmyPower = 260,
  attackerWavePower = 480,
): CastleSiegeReport {
  const stats = computeCastleStats(pieces);
  const trapDamageDealt = pieces.reduce((acc, item) => {
    const d = getCastlePieceDef(item.p);
    return acc + (d?.trapDamage ?? 0);
  }, 0);
  const towerDamageDealt = stats.towerCount * 68;
  const openFlankPenalty = stats.weakDirections.length * 95;
  const totalDefensePower =
    defenderArmyPower +
    stats.defenseScore * 1.15 +
    towerDamageDealt +
    trapDamageDealt -
    openFlankPenalty;

  const victory = totalDefensePower >= attackerWavePower && stats.weakDirections.length <= 2;
  const ratio = Math.max(0, Math.min(1, totalDefensePower / Math.max(1, attackerWavePower)));
  const hullRemainingPct = victory
    ? Math.max(22, Math.min(100, Math.round(ratio * 65)))
    : Math.max(0, Math.round(ratio * 28));

  const breachedDirections = stats.weakDirections.length
    ? stats.weakDirections
    : victory
      ? []
      : (['south'] as Array<'north' | 'south' | 'east' | 'west'>);

  const summary = victory
    ? `Castle HELD (${hullRemainingPct}% intact)! Towers dealt ${towerDamageDealt} dmg & Traps dealt ${trapDamageDealt} dmg.`
    : `Walls BREACHED (${breachedDirections.join(', ').toUpperCase()})! Strengthen weak flanks or add towers & traps.`;

  return {
    victory,
    hullRemainingPct,
    breaches: breachedDirections.length,
    breachedDirections,
    gateHeld: stats.gateCount > 0 && victory,
    towerDamageDealt,
    trapDamageDealt,
    summary,
  };
}

export function serializeCastleBlueprint(pieces: CompactCastlePiece[], maxPieces = 400): CompactCastlePiece[] {
  if (!Array.isArray(pieces)) return [];
  const clean: CompactCastlePiece[] = [];
  for (const raw of pieces.slice(0, maxPieces)) {
    if (!raw || typeof raw.p !== 'string' || !PIECE_BY_ID.has(raw.p)) continue;
    const validStyle = typeof raw.m === 'string' && MODEL_STYLES.includes(raw.m as ModelStyle) ? (raw.m as ModelStyle) : undefined;
    clean.push({
      p: raw.p,
      x: Math.max(-10, Math.min(10, Math.round(Number(raw.x) || 0))),
      y: Math.max(0, Math.min(7, Math.round(Number(raw.y) || 0))),
      z: Math.max(-10, Math.min(10, Math.round(Number(raw.z) || 0))),
      r: ((Math.round(Number(raw.r) || 0) % 4) + 4) % 4,
      ...(validStyle ? { m: validStyle } : {}),
      ...(typeof raw.c === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.c) ? { c: raw.c } : {}),
    });
  }
  return clean;
}
