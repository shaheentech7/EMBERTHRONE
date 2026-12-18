import * as THREE from 'three';
import type { ResolvedQuality } from './config';
import type { MaterialPalette } from './materials';

export type ModelStyle =
  | 'Wood'
  | 'Stone'
  | 'Brick'
  | 'Marble'
  | 'Gold'
  | 'Ice'
  | 'Obsidian'
  | 'Elven'
  | 'Dwarven'
  | 'Desert';

export const MODEL_STYLES: ModelStyle[] = [
  'Wood',
  'Stone',
  'Brick',
  'Marble',
  'Gold',
  'Ice',
  'Obsidian',
  'Elven',
  'Dwarven',
  'Desert',
];

export type ModularPartKind =
  | 'plinth'
  | 'box'
  | 'roof_pitched'
  | 'roof_hip'
  | 'roof_dome'
  | 'roof_spire'
  | 'roof_flat'
  | 'tower_round'
  | 'tower_square'
  | 'tower_hex'
  | 'wall_segment'
  | 'gate_arch'
  | 'pillar'
  | 'chimney'
  | 'window'
  | 'door'
  | 'banner'
  | 'crate'
  | 'barrel'
  | 'tree'
  | 'bush'
  | 'statue'
  | 'fountain'
  | 'pool'
  | 'dock_plank'
  | 'tent'
  | 'forge_anvil'
  | 'crystal'
  | 'rune_ring'
  | 'cannon_barrel'
  | 'ballista_bow'
  | 'trap_spikes'
  | 'arch'
  | 'stair'
  | 'bridge'
  | 'wheel'
  | 'sail';

export interface ModularPartSpec {
  kind: ModularPartKind;
  x: number;
  y: number;
  z: number;
  w?: number;
  h?: number;
  d?: number;
  rx?: number;
  ry?: number;
  rz?: number;
  role?: 'primary' | 'secondary' | 'roof' | 'trim' | 'glow' | 'foliage' | 'water' | 'metal' | 'banner';
  minTier?: 1 | 2 | 3;
}

export interface BuildingModelRecipe {
  style: ModelStyle;
  primaryColor?: number;
  secondaryColor?: number;
  roofColor?: number;
  accentColor?: number;
  glowColor?: number;
  silhouette: 'hall' | 'cottage' | 'farm' | 'mill' | 'mine' | 'tower' | 'fort' | 'temple' | 'dock' | 'garden' | 'wall' | 'statue' | 'workshop' | 'tent';
  parts?: ModularPartSpec[];
}

export type UnitArchetype =
  | 'infantry'
  | 'shield'
  | 'spear'
  | 'ranged'
  | 'crossbow'
  | 'cavalry'
  | 'exotic_rider'
  | 'siege_cart'
  | 'elephant'
  | 'mage'
  | 'stealth'
  | 'support'
  | 'creature_quadruped'
  | 'creature_flying'
  | 'creature_elemental'
  | 'naval';

export interface UnitModelRecipe {
  archetype: UnitArchetype;
  style: ModelStyle;
  primaryColor: number;
  accentColor: number;
  weaponKind: 'sword' | 'axe' | 'spear' | 'halberd' | 'bow' | 'crossbow' | 'sling' | 'lance' | 'staff' | 'wand' | 'dagger' | 'banner' | 'drum' | 'wrench' | 'ram' | 'catapult' | 'ballista' | 'cannon' | 'claws' | 'flame' | 'sail' | 'none';
  shieldKind?: 'none' | 'round' | 'kite' | 'tower' | 'orb';
  mountKind?: 'none' | 'horse' | 'camel' | 'wolf' | 'boar' | 'griffin' | 'dragon' | 'elephant';
  headgear?: 'helm' | 'hood' | 'crown' | 'plume' | 'horns' | 'hat' | 'turban' | 'none';
  cape?: boolean;
  wings?: boolean;
  scale?: number;
}

export const STYLE_PALETTES: Record<
  ModelStyle,
  { primary: number; secondary: number; roof: number; trim: number; metalness: number; roughness: number }
> = {
  Wood: { primary: 0x9b6b43, secondary: 0x6b4528, roof: 0xc2985b, trim: 0xd9b37c, metalness: 0.05, roughness: 0.85 },
  Stone: { primary: 0x989c9e, secondary: 0x6f7478, roof: 0x4b6b8f, trim: 0xc4beb0, metalness: 0.08, roughness: 0.82 },
  Brick: { primary: 0xb05b46, secondary: 0x823e2e, roof: 0x3b4958, trim: 0xe6d3b5, metalness: 0.06, roughness: 0.78 },
  Marble: { primary: 0xeae5dc, secondary: 0xcfc8bc, roof: 0x2f6899, trim: 0xe2b144, metalness: 0.14, roughness: 0.42 },
  Gold: { primary: 0xe5b842, secondary: 0xb38222, roof: 0x8f2521, trim: 0xfff0aa, metalness: 0.68, roughness: 0.28 },
  Ice: { primary: 0x9edbf5, secondary: 0x5c9dc2, roof: 0x2c608a, trim: 0xe8f9ff, metalness: 0.28, roughness: 0.22 },
  Obsidian: { primary: 0x2b2833, secondary: 0x1a1721, roof: 0x7d2932, trim: 0xff6e3b, metalness: 0.35, roughness: 0.48 },
  Elven: { primary: 0xd5e3d8, secondary: 0x5d8c6a, roof: 0x2e8275, trim: 0xe6cf75, metalness: 0.18, roughness: 0.5 },
  Dwarven: { primary: 0x6d7078, secondary: 0x4a4d54, roof: 0xb56534, trim: 0xd99e43, metalness: 0.42, roughness: 0.62 },
  Desert: { primary: 0xe0c18b, secondary: 0xc2995d, roof: 0x1f828a, trim: 0xf0c259, metalness: 0.1, roughness: 0.76 },
};

const geoCache = new Map<string, THREE.BufferGeometry>();
const matCache = new Map<string, THREE.Material>();

export function getCachedGeometry(key: string, factory: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let g = geoCache.get(key);
  if (!g) {
    g = factory();
    geoCache.set(key, g);
  }
  return g;
}

export function getCachedMaterial(
  key: string,
  factory: () => THREE.Material,
): THREE.Material {
  let m = matCache.get(key);
  if (!m) {
    m = factory();
    matCache.set(key, m);
  }
  return m;
}

export function getStyleMaterial(
  style: ModelStyle,
  role: 'primary' | 'secondary' | 'roof' | 'trim' | 'glow' | 'foliage' | 'water' | 'metal' | 'banner' = 'primary',
  colorOverride?: number,
): THREE.MeshStandardMaterial {
  const pal = STYLE_PALETTES[style] ?? STYLE_PALETTES.Stone;
  let color = colorOverride;
  let metalness = pal.metalness;
  let roughness = pal.roughness;
  let emissive = 0x000000;
  let emissiveIntensity = 0;

  if (color === undefined) {
    if (role === 'primary') color = pal.primary;
    else if (role === 'secondary') color = pal.secondary;
    else if (role === 'roof') color = pal.roof;
    else if (role === 'trim') color = pal.trim;
    else if (role === 'glow') color = 0xffbe55;
    else if (role === 'foliage') color = style === 'Ice' ? 0x99d2d9 : style === 'Desert' ? 0x6b9e49 : 0x4b8f42;
    else if (role === 'water') color = 0x3ea8d4;
    else if (role === 'metal') color = style === 'Gold' ? 0xf0c259 : 0x798491;
    else color = pal.roof;
  }

  if (role === 'glow') {
    emissive = color;
    emissiveIntensity = 0.85;
    roughness = 0.35;
  } else if (role === 'water') {
    metalness = 0.16;
    roughness = 0.18;
  } else if (role === 'metal') {
    metalness = Math.max(0.55, pal.metalness);
    roughness = 0.38;
  }

  const key = `m:${style}:${role}:${color}:${emissive}:${metalness.toFixed(2)}`;
  return getCachedMaterial(
    key,
    () =>
      new THREE.MeshStandardMaterial({
        color,
        metalness,
        roughness,
        emissive,
        emissiveIntensity,
        flatShading: true,
      }),
  ) as THREE.MeshStandardMaterial;
}

function addCachedPartMesh(
  parent: THREE.Object3D,
  part: ModularPartSpec,
  recipe: BuildingModelRecipe,
  mats: MaterialPalette,
  tier: 1 | 2 | 3,
  lowDetail = false,
): THREE.Object3D {
  const w = part.w ?? 1;
  const h = part.h ?? 1;
  const d = part.d ?? 1;
  const role = part.role ?? 'primary';

  const override =
    role === 'primary'
      ? recipe.primaryColor
      : role === 'secondary'
        ? recipe.secondaryColor
        : role === 'roof'
          ? recipe.roofColor
          : role === 'trim' || role === 'banner'
            ? recipe.accentColor
            : role === 'glow'
              ? recipe.glowColor
              : undefined;

  const mat =
    role === 'glow' && !recipe.glowColor
      ? mats.windowGlow
      : getStyleMaterial(recipe.style, role, override);

  const round2 = (n: number) => Math.round(n * 100) / 100;
  let obj: THREE.Object3D;

  switch (part.kind) {
    case 'roof_pitched': {
      const geo = getCachedGeometry(`rp:${round2(w)}:${round2(h)}:${round2(d)}`, () => {
        const g = new THREE.ConeGeometry(0.72, h, 4);
        g.rotateY(Math.PI / 4);
        g.scale(w, 1, d);
        return g;
      });
      obj = new THREE.Mesh(geo, mat);
      break;
    }
    case 'roof_hip': {
      const geo = getCachedGeometry(`rh:${round2(w)}:${round2(h)}:${round2(d)}`, () => {
        const g = new THREE.CylinderGeometry(Math.min(w, d) * 0.25, Math.max(w, d) * 0.72, h, 4);
        g.rotateY(Math.PI / 4);
        return g;
      });
      obj = new THREE.Mesh(geo, mat);
      break;
    }
    case 'roof_dome': {
      const segs = lowDetail ? 6 : 12;
      const geo = getCachedGeometry(`rd:${round2(w)}:${round2(h)}:${segs}`, () =>
        new THREE.SphereGeometry(w * 0.5, segs, Math.max(4, segs / 2), 0, Math.PI * 2, 0, Math.PI * 0.56),
      );
      obj = new THREE.Mesh(geo, mat);
      obj.scale.set(1, h / Math.max(0.2, w * 0.5), d / Math.max(0.2, w));
      break;
    }
    case 'roof_spire': {
      const segs = lowDetail ? 5 : 8;
      const geo = getCachedGeometry(`rs:${round2(w)}:${round2(h)}:${segs}`, () =>
        new THREE.ConeGeometry(w * 0.54, h, segs),
      );
      obj = new THREE.Mesh(geo, mat);
      break;
    }
    case 'tower_round': {
      const segs = lowDetail ? 6 : 10;
      const geo = getCachedGeometry(`tr:${round2(w)}:${round2(h)}:${segs}`, () =>
        new THREE.CylinderGeometry(w * 0.45, w * 0.52, h, segs),
      );
      obj = new THREE.Mesh(geo, mat);
      break;
    }
    case 'tower_hex': {
      const geo = getCachedGeometry(`th:${round2(w)}:${round2(h)}`, () =>
        new THREE.CylinderGeometry(w * 0.48, w * 0.52, h, 6),
      );
      obj = new THREE.Mesh(geo, mat);
      break;
    }
    case 'pillar': {
      const geo = getCachedGeometry(`pl:${round2(w)}:${round2(h)}`, () =>
        new THREE.CylinderGeometry(w * 0.42, w * 0.48, h, lowDetail ? 5 : 8),
      );
      obj = new THREE.Mesh(geo, mat);
      break;
    }
    case 'barrel': {
      const geo = getCachedGeometry(`br:${round2(w)}:${round2(h)}`, () =>
        new THREE.CylinderGeometry(w * 0.45, w * 0.42, h, 8),
      );
      obj = new THREE.Mesh(geo, mat);
      break;
    }
    case 'tree': {
      const grp = new THREE.Group();
      const trunk = new THREE.Mesh(
        getCachedGeometry(`tk:${round2(h)}`, () => new THREE.CylinderGeometry(0.11, 0.16, h * 0.45, 6)),
        getStyleMaterial('Wood', 'secondary'),
      );
      trunk.position.y = h * 0.22;
      const crown = new THREE.Mesh(
        getCachedGeometry(`tc:${round2(w)}:${round2(h)}`, () => new THREE.DodecahedronGeometry(w * 0.55, 0)),
        mat,
      );
      crown.position.y = h * 0.65;
      trunk.castShadow = !lowDetail;
      crown.castShadow = !lowDetail;
      grp.add(trunk, crown);
      obj = grp;
      break;
    }
    case 'bush': {
      const geo = getCachedGeometry(`bs:${round2(w)}`, () => new THREE.DodecahedronGeometry(w * 0.5, 0));
      obj = new THREE.Mesh(geo, mat);
      break;
    }
    case 'crystal': {
      const geo = getCachedGeometry(`cr:${round2(w)}:${round2(h)}`, () => new THREE.OctahedronGeometry(w * 0.46, 0));
      obj = new THREE.Mesh(geo, mat);
      obj.scale.set(1, h / Math.max(0.2, w), 1);
      break;
    }
    case 'pool':
    case 'fountain': {
      const geo = getCachedGeometry(`po:${round2(w)}:${round2(h)}`, () =>
        new THREE.CylinderGeometry(w * 0.5, w * 0.54, Math.max(0.12, h), 10),
      );
      obj = new THREE.Mesh(geo, mat);
      break;
    }
    case 'statue': {
      const grp = new THREE.Group();
      const base = new THREE.Mesh(
        getCachedGeometry('st_b', () => new THREE.BoxGeometry(0.75, 0.35, 0.75)),
        getStyleMaterial(recipe.style, 'secondary'),
      );
      base.position.y = 0.175;
      const body = new THREE.Mesh(
        getCachedGeometry('st_m', () => new THREE.CylinderGeometry(0.2, 0.28, 0.9, 6)),
        mat,
      );
      body.position.y = 0.8;
      const head = new THREE.Mesh(
        getCachedGeometry('st_h', () => new THREE.DodecahedronGeometry(0.22, 0)),
        mat,
      );
      head.position.y = 1.38;
      grp.add(base, body, head);
      obj = grp;
      break;
    }
    case 'tent': {
      const geo = getCachedGeometry(`tn:${round2(w)}:${round2(h)}`, () =>
        new THREE.ConeGeometry(w * 0.62, h, 5),
      );
      obj = new THREE.Mesh(geo, mat);
      break;
    }
    case 'banner': {
      const grp = new THREE.Group();
      const pole = new THREE.Mesh(
        getCachedGeometry(`bp:${round2(h)}`, () => new THREE.CylinderGeometry(0.035, 0.045, h, 5)),
        mats.woodDark,
      );
      pole.position.y = h * 0.5;
      const flag = new THREE.Mesh(
        getCachedGeometry(`bf:${round2(w)}`, () => new THREE.BoxGeometry(w * 0.65, w * 0.42, 0.04)),
        mat,
      );
      flag.position.set(w * 0.34, h * 0.78, 0);
      grp.add(pole, flag);
      obj = grp;
      break;
    }
    case 'arch':
    case 'gate_arch': {
      const grp = new THREE.Group();
      const colGeo = getCachedGeometry(`ac:${round2(h)}`, () => new THREE.BoxGeometry(0.22, h, 0.32));
      const pL = new THREE.Mesh(colGeo, mat);
      pL.position.set(-w * 0.36, h * 0.5, 0);
      const pR = new THREE.Mesh(colGeo, mat);
      pR.position.set(w * 0.36, h * 0.5, 0);
      const top = new THREE.Mesh(
        getCachedGeometry(`at:${round2(w)}`, () => new THREE.BoxGeometry(w, 0.26, 0.36)),
        mat,
      );
      top.position.set(0, h + 0.1, 0);
      grp.add(pL, pR, top);
      obj = grp;
      break;
    }
    case 'trap_spikes': {
      const grp = new THREE.Group();
      const spikeGeo = getCachedGeometry('spk', () => new THREE.ConeGeometry(0.09, 0.42, 4));
      for (const sx of [-0.35, 0, 0.35]) {
        for (const sz of [-0.35, 0, 0.35]) {
          const sp = new THREE.Mesh(spikeGeo, mat);
          sp.position.set(sx, 0.21, sz);
          grp.add(sp);
        }
      }
      obj = grp;
      break;
    }
    case 'rune_ring': {
      const geo = getCachedGeometry(`rr:${round2(w)}`, () => new THREE.TorusGeometry(w * 0.48, 0.08, 6, 16));
      const ring = new THREE.Mesh(geo, mat);
      ring.rotation.x = Math.PI / 2;
      obj = ring;
      break;
    }
    case 'cannon_barrel': {
      const geo = getCachedGeometry(`cn:${round2(w)}`, () => new THREE.CylinderGeometry(0.14, 0.2, w * 0.9, 8));
      const barrel = new THREE.Mesh(geo, mat);
      barrel.rotation.x = Math.PI / 2 - 0.18;
      obj = barrel;
      break;
    }
    case 'ballista_bow': {
      const geo = getCachedGeometry(`bl:${round2(w)}`, () => new THREE.TorusGeometry(w * 0.45, 0.06, 5, 10, Math.PI));
      const bow = new THREE.Mesh(geo, mat);
      bow.rotation.x = Math.PI / 2;
      obj = bow;
      break;
    }
    case 'wheel': {
      const geo = getCachedGeometry(`wh:${round2(w)}`, () => {
        const g = new THREE.CylinderGeometry(w * 0.45, w * 0.45, 0.12, 10);
        g.rotateZ(Math.PI / 2);
        return g;
      });
      obj = new THREE.Mesh(geo, mat);
      break;
    }
    case 'stair': {
      const grp = new THREE.Group();
      const stepW = w;
      const stepH = h / 4;
      const stepD = d / 4;
      for (let i = 0; i < 4; i++) {
        const step = new THREE.Mesh(
          getCachedGeometry(`st:${round2(stepW)}:${round2(stepH)}:${round2(stepD)}`, () =>
            new THREE.BoxGeometry(stepW, stepH * (i + 1), stepD),
          ),
          mat,
        );
        step.position.set(0, stepH * (i + 1) * 0.5, -d * 0.5 + stepD * (i + 0.5));
        grp.add(step);
      }
      obj = grp;
      break;
    }
    default: {
      const geo = getCachedGeometry(`bx:${round2(w)}:${round2(h)}:${round2(d)}`, () => new THREE.BoxGeometry(w, h, d));
      obj = new THREE.Mesh(geo, mat);
      break;
    }
  }

  obj.position.set(part.x, part.y, part.z);
  if (part.rx || part.ry || part.rz) {
    obj.rotation.set(part.rx ?? 0, part.ry ?? 0, part.rz ?? 0);
  }
  obj.traverse((child) => {
    const m = child as THREE.Mesh;
    if (m.isMesh) {
      m.castShadow = !lowDetail && role !== 'water' && part.kind !== 'plinth';
      m.receiveShadow = true;
    }
  });
  parent.add(obj);

  // Automatic Tier 3 ornamental crest when level === 3 on roof parts
  if (tier >= 3 && !lowDetail && (part.kind === 'roof_pitched' || part.kind === 'roof_spire' || part.kind === 'roof_dome')) {
    const finial = new THREE.Mesh(
      getCachedGeometry('fin3', () => new THREE.OctahedronGeometry(0.16, 0)),
      mats.gold,
    );
    finial.position.set(part.x, part.y + h * 0.58, part.z);
    parent.add(finial);
  }

  return obj;
}

function getDefaultSilhouetteParts(recipe: BuildingModelRecipe, tileSize: number, tier: 1 | 2 | 3): ModularPartSpec[] {
  const span = Math.max(1.2, tileSize * 1.8 - 0.35);
  const parts: ModularPartSpec[] = [
    { kind: 'plinth', x: 0, y: 0.1, z: 0, w: span, h: 0.2, d: span, role: 'secondary' },
  ];

  switch (recipe.silhouette) {
    case 'hall':
      parts.push(
        { kind: 'box', x: 0, y: 0.9, z: 0, w: span * 0.72, h: 1.4, d: span * 0.65, role: 'primary' },
        { kind: 'roof_hip', x: 0, y: 1.9, z: 0, w: span * 0.78, h: 0.75, d: span * 0.72, role: 'roof' },
        { kind: 'door', x: 0, y: 0.55, z: span * 0.33, w: 0.45, h: 0.72, d: 0.1, role: 'secondary' },
        { kind: 'window', x: -span * 0.2, y: 1.0, z: span * 0.33, w: 0.24, h: 0.34, d: 0.08, role: 'glow', minTier: 2 },
        { kind: 'window', x: span * 0.2, y: 1.0, z: span * 0.33, w: 0.24, h: 0.34, d: 0.08, role: 'glow', minTier: 2 },
        { kind: 'banner', x: -span * 0.36, y: 0.2, z: span * 0.36, w: 0.6, h: 1.9, role: 'banner', minTier: 3 },
        { kind: 'banner', x: span * 0.36, y: 0.2, z: span * 0.36, w: 0.6, h: 1.9, role: 'banner', minTier: 3 },
      );
      break;
    case 'cottage':
      parts.push(
        { kind: 'box', x: 0, y: 0.72, z: 0, w: span * 0.68, h: 1.05, d: span * 0.6, role: 'primary' },
        { kind: 'roof_pitched', x: 0, y: 1.56, z: 0, w: span * 0.8, h: 0.75, d: span * 0.74, role: 'roof' },
        { kind: 'chimney', x: span * 0.2, y: 1.65, z: -span * 0.16, w: 0.26, h: 0.7, d: 0.26, role: 'secondary' },
        { kind: 'door', x: 0, y: 0.46, z: span * 0.31, w: 0.34, h: 0.54, d: 0.08, role: 'secondary' },
        { kind: 'window', x: -span * 0.2, y: 0.78, z: span * 0.31, w: 0.22, h: 0.24, d: 0.08, role: 'glow' },
        { kind: 'crate', x: span * 0.38, y: 0.36, z: span * 0.22, w: 0.34, h: 0.34, d: 0.34, role: 'secondary', minTier: 2 },
      );
      break;
    case 'farm':
      parts.push(
        { kind: 'box', x: -span * 0.22, y: 0.56, z: -span * 0.16, w: span * 0.42, h: 0.75, d: span * 0.4, role: 'primary' },
        { kind: 'roof_pitched', x: -span * 0.22, y: 1.18, z: -span * 0.16, w: span * 0.5, h: 0.55, d: span * 0.48, role: 'roof' },
        { kind: 'box', x: span * 0.18, y: 0.26, z: span * 0.12, w: span * 0.48, h: 0.12, d: span * 0.58, role: 'foliage' },
        { kind: 'bush', x: span * 0.18, y: 0.44, z: 0.05, w: 0.45, role: 'foliage' },
        { kind: 'barrel', x: -span * 0.34, y: 0.4, z: span * 0.28, w: 0.32, h: 0.4, role: 'secondary', minTier: 2 },
      );
      break;
    case 'mill':
      parts.push(
        { kind: 'tower_round', x: 0, y: 1.15, z: 0, w: span * 0.44, h: 2.0, d: span * 0.44, role: 'primary' },
        { kind: 'roof_spire', x: 0, y: 2.45, z: 0, w: span * 0.56, h: 0.8, role: 'roof' },
        { kind: 'box', x: 0, y: 1.65, z: span * 0.34, w: 0.22, h: 1.8, d: 0.08, role: 'trim' },
        { kind: 'box', x: 0, y: 1.65, z: span * 0.34, w: 1.8, h: 0.22, d: 0.08, role: 'trim' },
        { kind: 'crate', x: -span * 0.34, y: 0.35, z: span * 0.3, w: 0.35, h: 0.35, d: 0.35, role: 'secondary', minTier: 2 },
      );
      break;
    case 'mine':
      parts.push(
        { kind: 'box', x: 0, y: 0.68, z: -0.1, w: span * 0.66, h: 0.96, d: span * 0.54, role: 'secondary' },
        { kind: 'arch', x: 0, y: 0.2, z: span * 0.24, w: span * 0.45, h: 0.72, role: 'trim' },
        { kind: 'crystal', x: 0.32, y: 1.25, z: -0.05, w: 0.48, h: 0.75, role: 'glow' },
        { kind: 'crate', x: -span * 0.32, y: 0.36, z: span * 0.28, w: 0.34, h: 0.34, d: 0.34, role: 'primary' },
      );
      break;
    case 'tower':
      parts.push(
        { kind: 'tower_square', x: 0, y: 1.25, z: 0, w: span * 0.58, h: 2.2, d: span * 0.58, role: 'primary' },
        { kind: 'box', x: 0, y: 2.38, z: 0, w: span * 0.72, h: 0.22, d: span * 0.72, role: 'secondary' },
        { kind: 'roof_spire', x: 0, y: 2.86, z: 0, w: span * 0.68, h: 0.85, role: 'roof' },
        { kind: 'window', x: 0, y: 1.65, z: span * 0.31, w: 0.22, h: 0.38, d: 0.08, role: 'glow' },
        { kind: 'banner', x: 0, y: 2.5, z: span * 0.32, w: 0.52, h: 1.1, role: 'banner', minTier: 2 },
      );
      break;
    case 'fort':
      parts.push(
        { kind: 'box', x: 0, y: 0.9, z: 0, w: span * 0.78, h: 1.45, d: span * 0.78, role: 'primary' },
        { kind: 'tower_round', x: -span * 0.36, y: 1.15, z: -span * 0.36, w: 0.58, h: 1.95, d: 0.58, role: 'secondary' },
        { kind: 'tower_round', x: span * 0.36, y: 1.15, z: -span * 0.36, w: 0.58, h: 1.95, d: 0.58, role: 'secondary' },
        { kind: 'tower_round', x: -span * 0.36, y: 1.15, z: span * 0.36, w: 0.58, h: 1.95, d: 0.58, role: 'secondary' },
        { kind: 'tower_round', x: span * 0.36, y: 1.15, z: span * 0.36, w: 0.58, h: 1.95, d: 0.58, role: 'secondary' },
        { kind: 'roof_spire', x: 0, y: 2.05, z: 0, w: span * 0.62, h: 0.9, role: 'roof' },
        { kind: 'gate_arch', x: 0, y: 0.2, z: span * 0.42, w: 0.85, h: 0.85, role: 'trim' },
      );
      break;
    case 'temple':
      parts.push(
        { kind: 'pillar', x: -span * 0.32, y: 0.95, z: span * 0.3, w: 0.22, h: 1.5, role: 'trim' },
        { kind: 'pillar', x: span * 0.32, y: 0.95, z: span * 0.3, w: 0.22, h: 1.5, role: 'trim' },
        { kind: 'pillar', x: -span * 0.32, y: 0.95, z: -span * 0.3, w: 0.22, h: 1.5, role: 'trim' },
        { kind: 'pillar', x: span * 0.32, y: 0.95, z: -span * 0.3, w: 0.22, h: 1.5, role: 'trim' },
        { kind: 'box', x: 0, y: 0.85, z: 0, w: span * 0.52, h: 1.3, d: span * 0.52, role: 'primary' },
        { kind: 'roof_dome', x: 0, y: 1.65, z: 0, w: span * 0.68, h: 0.9, d: span * 0.68, role: 'roof' },
        { kind: 'rune_ring', x: 0, y: 0.24, z: 0, w: span * 0.92, role: 'glow', minTier: 2 },
        { kind: 'crystal', x: 0, y: 2.55, z: 0, w: 0.35, h: 0.55, role: 'glow', minTier: 3 },
      );
      break;
    case 'dock':
      parts.push(
        { kind: 'pool', x: 0, y: 0.14, z: span * 0.15, w: span * 0.95, h: 0.14, role: 'water' },
        { kind: 'box', x: 0, y: 0.32, z: -span * 0.1, w: span * 0.72, h: 0.18, d: span * 0.85, role: 'primary' },
        { kind: 'box', x: -span * 0.2, y: 0.78, z: -span * 0.22, w: span * 0.42, h: 0.75, d: span * 0.38, role: 'secondary' },
        { kind: 'roof_pitched', x: -span * 0.2, y: 1.38, z: -span * 0.22, w: span * 0.48, h: 0.48, d: span * 0.44, role: 'roof' },
        { kind: 'banner', x: span * 0.28, y: 0.4, z: span * 0.2, w: 0.65, h: 1.5, role: 'banner' },
      );
      break;
    case 'garden':
      parts.push(
        { kind: 'fountain', x: 0, y: 0.26, z: 0, w: span * 0.55, h: 0.28, role: 'water' },
        { kind: 'tree', x: -span * 0.28, y: 0.2, z: -span * 0.26, w: 0.6, h: 1.25, role: 'foliage' },
        { kind: 'tree', x: span * 0.28, y: 0.2, z: span * 0.22, w: 0.55, h: 1.15, role: 'foliage' },
        { kind: 'bush', x: span * 0.26, y: 0.34, z: -span * 0.26, w: 0.44, role: 'roof' },
        { kind: 'statue', x: 0, y: 0.35, z: 0, w: 0.4, role: 'trim', minTier: 2 },
      );
      break;
    case 'wall':
      parts.push(
        { kind: 'box', x: 0, y: 0.75, z: 0, w: span * 0.96, h: 1.2, d: span * 0.48, role: 'primary' },
        { kind: 'box', x: -span * 0.3, y: 1.48, z: 0, w: 0.28, h: 0.26, d: span * 0.52, role: 'secondary' },
        { kind: 'box', x: span * 0.3, y: 1.48, z: 0, w: 0.28, h: 0.26, d: span * 0.52, role: 'secondary' },
      );
      break;
    case 'statue':
      parts.push(
        { kind: 'statue', x: 0, y: 0.2, z: 0, w: 0.8, role: 'trim' },
        { kind: 'bush', x: -0.5, y: 0.32, z: 0.35, w: 0.34, role: 'foliage' },
        { kind: 'bush', x: 0.5, y: 0.32, z: 0.35, w: 0.34, role: 'foliage' },
      );
      break;
    case 'workshop':
      parts.push(
        { kind: 'box', x: 0, y: 0.72, z: -0.1, w: span * 0.72, h: 1.0, d: span * 0.52, role: 'primary' },
        { kind: 'roof_pitched', x: 0, y: 1.48, z: -0.1, w: span * 0.78, h: 0.65, d: span * 0.6, role: 'roof' },
        { kind: 'chimney', x: -span * 0.24, y: 1.5, z: -0.22, w: 0.32, h: 0.95, d: 0.32, role: 'secondary' },
        { kind: 'barrel', x: span * 0.32, y: 0.4, z: span * 0.26, w: 0.32, h: 0.42, role: 'trim' },
        { kind: 'crate', x: -span * 0.28, y: 0.36, z: span * 0.28, w: 0.34, h: 0.34, d: 0.34, role: 'secondary' },
      );
      break;
    case 'tent':
      parts.push(
        { kind: 'tent', x: 0, y: 0.82, z: 0, w: span * 0.75, h: 1.25, role: 'roof' },
        { kind: 'banner', x: span * 0.32, y: 0.2, z: span * 0.28, w: 0.5, h: 1.4, role: 'banner' },
        { kind: 'crate', x: -span * 0.3, y: 0.34, z: span * 0.24, w: 0.32, h: 0.32, d: 0.32, role: 'secondary' },
      );
      break;
  }

  return parts.filter((p) => (p.minTier ?? 1) <= tier);
}

export function buildModularBuildingLOD(
  recipe: BuildingModelRecipe,
  tileSize: number,
  level: number,
  mats: MaterialPalette,
  quality: ResolvedQuality = 'medium',
): {
  modelGroup: THREE.Group;
  flag?: THREE.Object3D;
  millBlades?: THREE.Object3D;
  fireMeshes: THREE.Object3D[];
} {
  const tier: 1 | 2 | 3 = level >= 3 ? 3 : level >= 2 ? 2 : 1;
  const parts =
    recipe.parts && recipe.parts.length > 0
      ? recipe.parts.filter((p) => (p.minTier ?? 1) <= tier)
      : getDefaultSilhouetteParts(recipe, tileSize, tier);

  const lod = new THREE.LOD();
  const hiGroup = new THREE.Group();
  let flag: THREE.Object3D | undefined;
  let millBlades: THREE.Object3D | undefined;
  const fireMeshes: THREE.Object3D[] = [];

  for (const p of parts) {
    const mesh = addCachedPartMesh(hiGroup, p, recipe, mats, tier, false);
    if (p.kind === 'banner' && !flag) flag = mesh;
  }

  if (recipe.silhouette === 'mill') {
    const blades = new THREE.Group();
    blades.position.set(0, 1.65, Math.max(0.5, tileSize * 0.4));
    const b1 = new THREE.Mesh(getCachedGeometry('mb_1', () => new THREE.BoxGeometry(0.18, 1.9, 0.06)), mats.wood);
    const b2 = new THREE.Mesh(getCachedGeometry('mb_2', () => new THREE.BoxGeometry(1.9, 0.18, 0.06)), mats.wood);
    blades.add(b1, b2);
    hiGroup.add(blades);
    millBlades = blades;
  }

  if (recipe.silhouette === 'workshop' || recipe.silhouette === 'tent') {
    const flame = new THREE.Mesh(
      getCachedGeometry('flm_mod', () => new THREE.OctahedronGeometry(0.16, 0)),
      mats.emberGlow,
    );
    flame.position.set(0.42, 0.46, 0.42);
    hiGroup.add(flame);
    fireMeshes.push(flame);
  }

  lod.addLevel(hiGroup, 0);

  if (quality !== 'low') {
    const midGroup = new THREE.Group();
    for (let i = 0; i < Math.min(4, parts.length); i++) {
      addCachedPartMesh(midGroup, parts[i], recipe, mats, 1, true);
    }
    lod.addLevel(midGroup, 32);
  }

  const farGroup = new THREE.Group();
  const farSpan = Math.max(1.0, tileSize * 1.35);
  const farBox = new THREE.Mesh(
    getCachedGeometry(`far:${farSpan.toFixed(1)}`, () => new THREE.BoxGeometry(farSpan, 1.4, farSpan)),
    getStyleMaterial(recipe.style, 'primary', recipe.primaryColor),
  );
  farBox.position.y = 0.7;
  farGroup.add(farBox);
  lod.addLevel(farGroup, 62);

  const wrapper = new THREE.Group();
  wrapper.add(lod);
  return { modelGroup: wrapper, flag, millBlades, fireMeshes };
}

export function buildModularUnitGroup(
  recipe: UnitModelRecipe,
  tier: 1 | 2 | 3,
  mats: MaterialPalette,
): {
  bodyGroup: THREE.Group;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  wheelL?: THREE.Object3D;
  wheelR?: THREE.Object3D;
} {
  const bodyGroup = new THREE.Group();
  const dummy = new THREE.Group();
  const scale = recipe.scale ?? 1;
  bodyGroup.scale.setScalar(scale);

  const primaryMat = getStyleMaterial(recipe.style, 'primary', recipe.primaryColor);
  const accentMat = getStyleMaterial(recipe.style, 'trim', recipe.accentColor);
  const skinMat = getCachedMaterial('skin_mod', () => new THREE.MeshStandardMaterial({ color: 0xe6bfa0, roughness: 0.78, flatShading: true }));
  const armorMat = tier >= 3 ? mats.gold : tier >= 2 ? mats.iron : mats.woodDark;

  if (recipe.archetype === 'naval') {
    const hull = new THREE.Mesh(
      getCachedGeometry('ship_hull', () => new THREE.BoxGeometry(0.95, 0.38, 1.95)),
      primaryMat,
    );
    hull.position.y = 0.25;
    const prow = new THREE.Mesh(
      getCachedGeometry('ship_prow', () => new THREE.ConeGeometry(0.48, 0.75, 4)),
      mats.woodDark,
    );
    prow.rotation.x = Math.PI / 2;
    prow.rotation.y = Math.PI / 4;
    prow.position.set(0, 0.28, 1.25);
    const mast = new THREE.Mesh(
      getCachedGeometry('ship_mast', () => new THREE.CylinderGeometry(0.05, 0.07, 1.65, 6)),
      mats.wood,
    );
    mast.position.set(0, 1.05, 0.05);
    const sail = new THREE.Mesh(
      getCachedGeometry('ship_sail', () => new THREE.BoxGeometry(0.96, 0.85, 0.06)),
      accentMat,
    );
    sail.position.set(0, 1.15, 0.14);
    bodyGroup.add(hull, prow, mast, sail);
    return { bodyGroup, leftLeg: dummy, rightLeg: dummy, leftArm: dummy, rightArm: dummy };
  }

  if (recipe.archetype === 'siege_cart') {
    const deck = new THREE.Mesh(getCachedGeometry('sc_deck', () => new THREE.BoxGeometry(0.95, 0.24, 1.35)), primaryMat);
    deck.position.y = 0.36;
    const wheelGeo = getCachedGeometry('sc_wh', () => {
      const g = new THREE.CylinderGeometry(0.26, 0.26, 0.12, 10);
      g.rotateZ(Math.PI / 2);
      return g;
    });
    const wheelL = new THREE.Mesh(wheelGeo, mats.woodDark);
    wheelL.position.set(-0.54, 0.26, 0.35);
    const wheelR = new THREE.Mesh(wheelGeo, mats.woodDark);
    wheelR.position.set(0.54, 0.26, 0.35);
    const wheelBL = new THREE.Mesh(wheelGeo, mats.woodDark);
    wheelBL.position.set(-0.54, 0.26, -0.35);
    const wheelBR = new THREE.Mesh(wheelGeo, mats.woodDark);
    wheelBR.position.set(0.54, 0.26, -0.35);
    const topPart = new THREE.Mesh(
      getCachedGeometry(`sc_w:${recipe.weaponKind}`, () =>
        recipe.weaponKind === 'cannon'
          ? new THREE.CylinderGeometry(0.18, 0.24, 1.15, 8)
          : new THREE.BoxGeometry(0.45, 0.42, 1.1),
      ),
      recipe.weaponKind === 'cannon' ? mats.iron : accentMat,
    );
    if (recipe.weaponKind === 'cannon') topPart.rotation.x = Math.PI / 2 - 0.12;
    topPart.position.set(0, 0.72, 0.1);
    bodyGroup.add(deck, wheelL, wheelR, wheelBL, wheelBR, topPart);
    return { bodyGroup, leftLeg: dummy, rightLeg: dummy, leftArm: dummy, rightArm: dummy, wheelL, wheelR };
  }

  if (recipe.archetype === 'creature_quadruped' || recipe.archetype === 'creature_flying' || recipe.archetype === 'creature_elemental') {
    const body = new THREE.Mesh(
      getCachedGeometry(`cr_b:${recipe.archetype}`, () =>
        recipe.archetype === 'creature_elemental'
          ? new THREE.DodecahedronGeometry(0.46, 0)
          : new THREE.BoxGeometry(0.52, 0.44, 0.92),
      ),
      primaryMat,
    );
    body.position.y = recipe.archetype === 'creature_flying' ? 1.15 : 0.65;
    const head = new THREE.Mesh(getCachedGeometry('cr_h', () => new THREE.DodecahedronGeometry(0.24, 0)), accentMat);
    head.position.set(0, body.position.y + 0.25, 0.44);
    const legGeo = getCachedGeometry('cr_l', () => {
      const g = new THREE.BoxGeometry(0.12, 0.42, 0.12);
      g.translate(0, -0.21, 0);
      return g;
    });
    const leftLeg = new THREE.Mesh(legGeo, primaryMat);
    leftLeg.position.set(-0.18, 0.44, 0.26);
    const rightLeg = new THREE.Mesh(legGeo, primaryMat);
    rightLeg.position.set(0.18, 0.44, 0.26);
    bodyGroup.add(body, head, leftLeg, rightLeg);

    if (recipe.wings || recipe.archetype === 'creature_flying') {
      const wingGeo = getCachedGeometry('cr_w', () => new THREE.BoxGeometry(0.75, 0.06, 0.42));
      const wL = new THREE.Mesh(wingGeo, accentMat);
      wL.position.set(-0.52, body.position.y + 0.18, -0.05);
      wL.rotation.z = 0.28;
      const wR = new THREE.Mesh(wingGeo, accentMat);
      wR.position.set(0.52, body.position.y + 0.18, -0.05);
      wR.rotation.z = -0.28;
      bodyGroup.add(wL, wR);
    }
    return { bodyGroup, leftLeg, rightLeg, leftArm: dummy, rightArm: dummy };
  }

  // Humanoid / Rider
  const riderYOffset = recipe.mountKind && recipe.mountKind !== 'none' ? 0.56 : 0;
  if (riderYOffset > 0) {
    const mountColor =
      recipe.mountKind === 'camel'
        ? 0xc8a165
        : recipe.mountKind === 'wolf'
          ? 0x6c727a
          : recipe.mountKind === 'boar'
            ? 0x543e34
            : recipe.mountKind === 'griffin'
              ? 0xd6b05c
              : recipe.mountKind === 'dragon'
                ? 0xa13329
                : recipe.mountKind === 'elephant'
                  ? 0x7c8087
                  : 0x7e4c28;
    const mountMat = getStyleMaterial('Wood', 'primary', mountColor);
    const mBody = new THREE.Mesh(
      getCachedGeometry(`mt:${recipe.mountKind}`, () =>
        recipe.mountKind === 'elephant' ? new THREE.BoxGeometry(0.78, 0.72, 1.32) : new THREE.BoxGeometry(0.44, 0.42, 0.98),
      ),
      mountMat,
    );
    mBody.position.y = 0.62;
    const mHead = new THREE.Mesh(getCachedGeometry('mt_h', () => new THREE.BoxGeometry(0.24, 0.26, 0.34)), mountMat);
    mHead.position.set(0, 0.92, 0.52);
    bodyGroup.add(mBody, mHead);
    if (recipe.mountKind === 'griffin' || recipe.mountKind === 'dragon') {
      const wingGeo = getCachedGeometry('mt_w', () => new THREE.BoxGeometry(0.7, 0.06, 0.4));
      const wL = new THREE.Mesh(wingGeo, accentMat);
      wL.position.set(-0.48, 0.85, 0);
      wL.rotation.z = 0.3;
      const wR = new THREE.Mesh(wingGeo, accentMat);
      wR.position.set(0.48, 0.85, 0);
      wR.rotation.z = -0.3;
      bodyGroup.add(wL, wR);
    }
  }

  const torso = new THREE.Mesh(getCachedGeometry('hu_t', () => new THREE.BoxGeometry(0.38, 0.48, 0.26)), primaryMat);
  torso.position.y = 0.58 + riderYOffset;
  const head = new THREE.Mesh(getCachedGeometry('hu_h', () => new THREE.BoxGeometry(0.24, 0.24, 0.24)), skinMat);
  head.position.y = 0.96 + riderYOffset;
  bodyGroup.add(torso, head);

  if (recipe.headgear && recipe.headgear !== 'none') {
    const hgGeo = getCachedGeometry(`hg:${recipe.headgear}`, () =>
      recipe.headgear === 'hood' || recipe.headgear === 'hat'
        ? new THREE.ConeGeometry(0.2, 0.28, 6)
        : recipe.headgear === 'crown'
          ? new THREE.CylinderGeometry(0.18, 0.16, 0.12, 6)
          : new THREE.CylinderGeometry(0.17, 0.19, 0.16, 8),
    );
    const hg = new THREE.Mesh(hgGeo, recipe.headgear === 'crown' ? mats.gold : recipe.headgear === 'hood' ? primaryMat : armorMat);
    hg.position.y = 1.12 + riderYOffset;
    bodyGroup.add(hg);
  }

  if (tier >= 2) {
    for (const sx of [-0.24, 0.24]) {
      const pauldron = new THREE.Mesh(
        getCachedGeometry('hu_pld', () => new THREE.BoxGeometry(0.14, 0.12, 0.24)),
        armorMat,
      );
      pauldron.position.set(sx, 0.8 + riderYOffset, 0);
      bodyGroup.add(pauldron);
    }
  }

  if (recipe.cape) {
    const cape = new THREE.Mesh(getCachedGeometry('hu_cp', () => new THREE.BoxGeometry(0.34, 0.48, 0.05)), accentMat);
    cape.position.set(0, 0.56 + riderYOffset, -0.16);
    cape.rotation.x = 0.15;
    bodyGroup.add(cape);
  }

  const legGeo = getCachedGeometry('hu_lg', () => {
    const g = new THREE.BoxGeometry(0.13, 0.34, 0.14);
    g.translate(0, -0.17, 0);
    return g;
  });
  const leftLeg = new THREE.Mesh(legGeo, mats.woodDark);
  leftLeg.position.set(-0.1, 0.34 + riderYOffset, 0);
  const rightLeg = new THREE.Mesh(legGeo, mats.woodDark);
  rightLeg.position.set(0.1, 0.34 + riderYOffset, 0);
  bodyGroup.add(leftLeg, rightLeg);

  const armGeo = getCachedGeometry('hu_ar', () => {
    const g = new THREE.BoxGeometry(0.11, 0.34, 0.11);
    g.translate(0, -0.14, 0);
    return g;
  });
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.26, 0.76 + riderYOffset, 0);
  leftArm.add(new THREE.Mesh(armGeo, primaryMat));
  const rightArm = new THREE.Group();
  rightArm.position.set(0.26, 0.76 + riderYOffset, 0);
  rightArm.add(new THREE.Mesh(armGeo, primaryMat));
  bodyGroup.add(leftArm, rightArm);

  // Weapon attachment
  if (recipe.weaponKind === 'spear' || recipe.weaponKind === 'halberd' || recipe.weaponKind === 'lance') {
    const shaft = new THREE.Mesh(getCachedGeometry('wp_sp', () => new THREE.CylinderGeometry(0.025, 0.03, 1.15, 6)), mats.wood);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.set(0, -0.2, 0.35);
    const tip = new THREE.Mesh(getCachedGeometry('wp_st', () => new THREE.ConeGeometry(0.07, 0.22, 4)), armorMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.set(0, -0.2, 0.96);
    rightArm.add(shaft, tip);
  } else if (recipe.weaponKind === 'bow' || recipe.weaponKind === 'crossbow') {
    const bow = new THREE.Mesh(getCachedGeometry('wp_bw', () => new THREE.TorusGeometry(0.24, 0.025, 5, 10, Math.PI)), mats.wood);
    bow.position.set(0, -0.14, 0.22);
    bow.rotation.y = Math.PI / 2;
    leftArm.add(bow);
  } else if (recipe.weaponKind === 'staff' || recipe.weaponKind === 'wand') {
    const st = new THREE.Mesh(getCachedGeometry('wp_mf', () => new THREE.CylinderGeometry(0.028, 0.032, 1.05, 6)), mats.woodDark);
    st.position.set(0, 0.05, 0.16);
    const orb = new THREE.Mesh(getCachedGeometry('wp_ob', () => new THREE.OctahedronGeometry(0.11, 0)), accentMat);
    orb.position.set(0, 0.62, 0.16);
    rightArm.add(st, orb);
  } else if (recipe.weaponKind === 'banner') {
    const pole = new THREE.Mesh(getCachedGeometry('wp_bp', () => new THREE.CylinderGeometry(0.025, 0.03, 1.25, 6)), mats.wood);
    pole.position.set(0, 0.2, 0.14);
    const flag = new THREE.Mesh(getCachedGeometry('wp_bf', () => new THREE.BoxGeometry(0.45, 0.32, 0.03)), accentMat);
    flag.position.set(0.22, 0.68, 0.14);
    rightArm.add(pole, flag);
  } else if (recipe.weaponKind !== 'none') {
    const blade = new THREE.Mesh(
      getCachedGeometry(`wp:${recipe.weaponKind}`, () =>
        recipe.weaponKind === 'axe' ? new THREE.BoxGeometry(0.16, 0.44, 0.06) : new THREE.BoxGeometry(0.05, 0.46, 0.09),
      ),
      armorMat,
    );
    blade.rotation.x = Math.PI / 2;
    blade.position.set(0, -0.24, 0.2);
    rightArm.add(blade);
  }

  if (recipe.shieldKind && recipe.shieldKind !== 'none') {
    const sh = new THREE.Mesh(
      getCachedGeometry(`sh:${recipe.shieldKind}`, () =>
        recipe.shieldKind === 'tower'
          ? new THREE.BoxGeometry(0.08, 0.6, 0.4)
          : new THREE.CylinderGeometry(0.2, 0.2, 0.06, 8),
      ),
      armorMat,
    );
    if (recipe.shieldKind !== 'tower') sh.rotation.z = Math.PI / 2;
    sh.position.set(-0.08, -0.14, 0.14);
    leftArm.add(sh);
  }

  bodyGroup.traverse((c) => {
    const m = c as THREE.Mesh;
    if (m.isMesh) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });

  return { bodyGroup, leftLeg, rightLeg, leftArm, rightArm };
}
