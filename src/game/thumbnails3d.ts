import * as THREE from 'three';
import { BUILD_DEFAULT_FALLBACK } from './thumbnailFallbackHelpers';
import {
  BUILDINGS,
  BuildingType,
  ENEMIES,
  EnemyType,
  HEROES,
  HeroId,
  UNITS,
  UnitType,
} from './config';
import { createMaterialPalette, MaterialPalette } from './materials';
import { createBuildingVisual } from './buildings';
import { createEnemyVisual, createFriendlyUnitVisual, createHeroVisual } from './units';
import {
  buildCompanion3DRig,
  buildMountRig,
  CharacterVisualLoadout,
  CompanionSpeciesId,
  MountSpeciesId,
} from './characterRig';
import { buildCharacterAvatarGroup, detectSoftwareWebGL } from './renderer';
import { DEFAULT_CHARACTER } from './platformConfig';
import { inferEquipSlot, STORE_CATALOG } from './storeCatalog';
import { buildModularBuildingLOD, ModelStyle, ModularPartSpec } from './modularModels';

export type ThumbnailTarget =
  | { kind: 'building'; id: string; level?: number; skinId?: string | null }
  | { kind: 'unit'; id: UnitType }
  | { kind: 'hero'; id: HeroId }
  | { kind: 'enemy'; id: EnemyType }
  | { kind: 'companion'; id: CompanionSpeciesId }
  | { kind: 'mount'; id: MountSpeciesId }
  | { kind: 'cosmetic'; id: string }
  | { kind: 'empire'; id: 'ironhold' | 'sunreach' | 'valdris' }
  | { kind: 'castle_piece'; id: string; style?: ModelStyle; color?: number; parts?: ModularPartSpec[] };

const memoryCache = new Map<string, string>();
let sharedRenderer: THREE.WebGLRenderer | null = null;
let sharedMats: MaterialPalette | null = null;
let webglDisabled = false;

export function thumbnailKey(target: ThumbnailTarget): string {
  if (target.kind === 'building') {
    return `b:${target.id}:lv${target.level ?? 1}:${target.skinId ?? ''}`;
  }
  return `${target.kind}:${target.id}`;
}

export function getCached3DThumbnail(target: ThumbnailTarget): string | null {
  return memoryCache.get(thumbnailKey(target)) ?? null;
}

function getStudioRenderer(): { renderer: THREE.WebGLRenderer; mats: MaterialPalette } | null {
  if (webglDisabled || typeof document === 'undefined') return null;
  if (sharedRenderer && sharedMats) return { renderer: sharedRenderer, mats: sharedMats };

  try {
    const isSoftware = detectSoftwareWebGL();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftware,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'default',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(1);
    renderer.setSize(160, 160, false);
    sharedRenderer = renderer;
    sharedMats = createMaterialPalette();
    return { renderer, mats: sharedMats };
  } catch {
    webglDisabled = true;
    return null;
  }
}

function buildEmpireMiniature(id: 'ironhold' | 'sunreach' | 'valdris', mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const baseColor = id === 'sunreach' ? 0xd9b378 : id === 'valdris' ? 0x6f8fa8 : 0x737982;
  const roofColor = id === 'sunreach' ? 0xc2492d : id === 'valdris' ? 0x3b6ca8 : 0x35537a;
  const wallMat = new THREE.MeshStandardMaterial({ color: baseColor, roughness: 0.84, flatShading: true });
  const roofMat = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.65, flatShading: true });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.3, 0.28, 12), mats.stoneDark);
  plinth.position.y = 0.14;
  g.add(plinth);

  const wallRing = [
    [-1.4, -1.4],
    [1.4, -1.4],
    [-1.4, 1.4],
    [1.4, 1.4],
  ];
  for (const [tx, tz] of wallRing) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 1.35, 6), wallMat);
    t.position.set(tx, 0.85, tz);
    g.add(t);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.55, 6), roofMat);
    cap.position.set(tx, 1.72, tz);
    g.add(cap);
  }
  const keep = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.45, 1.4), wallMat);
  keep.position.set(0, 0.95, 0);
  g.add(keep);
  const keepCap = new THREE.Mesh(
    id === 'sunreach' ? new THREE.SphereGeometry(0.85, 10, 8) : new THREE.ConeGeometry(1.15, 0.95, 4),
    id === 'sunreach' ? mats.gold : roofMat,
  );
  keepCap.position.set(0, id === 'sunreach' ? 1.8 : 2.15, 0);
  if (id !== 'sunreach') keepCap.rotation.y = Math.PI / 4;
  g.add(keepCap);
  return g;
}

export function buildThumbnailObject(target: ThumbnailTarget, mats: MaterialPalette): THREE.Object3D {
  if (target.kind === 'building') {
    const known = (Object.keys(BUILDINGS) as string[]).includes(target.id);
    if (!known) {
      return BUILD_DEFAULT_FALLBACK(target.id, mats);
    }
    const type = target.id as BuildingType;
    const dummy = {
      id: `thumb_${type}`,
      type,
      gx: 0,
      gz: 0,
      level: target.level ?? 1,
      hp: 100,
      maxHp: 100,
      status: 'active' as const,
      timerRemaining: 0,
      timerTotal: 0,
      storedResource: 0,
      attackCooldown: 0,
    };
    const vis = createBuildingVisual(
      dummy,
      mats,
      type === 'wall' ? { north: false, south: false, east: true, west: true, isGate: false, isCorner: false } : undefined,
      target.skinId ? { buildingSkin: target.skinId } : undefined,
    );
    return vis.modelGroup;
  }

  if (target.kind === 'unit') {
    const uType = UNITS[target.id] ? target.id : 'swordsman';
    const vis = createFriendlyUnitVisual(uType, mats);
    return vis.bodyGroup;
  }

  if (target.kind === 'hero') {
    const hId: HeroId = HEROES[target.id] ? target.id : 'warden';
    const vis = createHeroVisual(hId, mats);
    return vis.bodyGroup;
  }

  if (target.kind === 'enemy') {
    const eType = ENEMIES[target.id] ? target.id : 'goblin';
    const vis = createEnemyVisual(eType, mats);
    return vis.bodyGroup;
  }

  if (target.kind === 'companion') {
    const rig = buildCompanion3DRig(target.id);
    return rig.group;
  }

  if (target.kind === 'mount') {
    const rig = buildMountRig(target.id);
    return rig.root;
  }

  if (target.kind === 'empire') {
    return buildEmpireMiniature(target.id, mats);
  }

  if (target.kind === 'castle_piece') {
    const parts: ModularPartSpec[] = target.parts ?? [{ kind: 'box', x: 0, y: 0.5, z: 0, w: 1.1, h: 1.0, d: 1.1 }];
    return buildModularBuildingLOD(
      {
        style: target.style ?? 'Stone',
        silhouette: 'hall',
        parts,
        primaryColor: target.color,
      },
      1,
      1,
      mats,
      'medium',
    ).modelGroup;
  }

  // Cosmetic / Store item preview
  const item = STORE_CATALOG.find((x) => x.id === target.id);
  if (item?.slot === 'buildingSkin') {
    return buildThumbnailObject({ kind: 'building', id: 'town_hall', level: 3, skinId: item.id }, mats);
  }
  if (item?.slot === 'wallSkin') {
    return buildThumbnailObject({ kind: 'building', id: 'wall', level: 2, skinId: item.id }, mats);
  }
  if (item?.slot === 'companion') {
    const sp: CompanionSpeciesId = item.id.includes('eagle')
      ? 'eagle'
      : item.id.includes('fox')
        ? 'fox'
        : item.id.includes('dragon')
          ? 'baby_dragon'
          : item.id.includes('owl')
            ? 'owl'
            : item.id.includes('golem')
              ? 'golem'
              : 'wolf_pup';
    return buildCompanion3DRig(sp).group;
  }
  if (item?.slot === 'mount') {
    const msp: MountSpeciesId = item.id.includes('deer') || item.id.includes('stag')
      ? 'deer'
      : item.id.includes('boar')
        ? 'boar'
        : 'horse';
    return buildMountRig(msp, item.previewColor).root;
  }
  if (item?.slot === 'heroSkin') {
    return createHeroVisual(item.id.includes('ember') ? 'emberseer' : 'warden', mats).bodyGroup;
  }

  // Wardrobe / Weapon / Shield / Banner / Bundle on articulated ruler mannequin
  const loadout: CharacterVisualLoadout = {};
  if (item) {
    const itemsToApply =
      item.bundleItemIds && item.bundleItemIds.length > 0
        ? item.bundleItemIds
            .map((bid) => STORE_CATALOG.find((c) => c.id === bid))
            .filter((x): x is NonNullable<typeof x> => Boolean(x))
        : [item];

    for (const sub of itemsToApply) {
      const slot = inferEquipSlot(sub);
      if (slot === 'outfit') loadout.outfitId = sub.id;
      else if (slot === 'headgear') loadout.headgearId = sub.id;
      else if (slot === 'cape') loadout.capeId = sub.id;
      else if (slot === 'gloves') loadout.glovesId = sub.id;
      else if (slot === 'boots') loadout.bootsId = sub.id;
      else if (slot === 'belt') loadout.beltId = sub.id;
      else if (slot === 'shoulders') loadout.shouldersId = sub.id;
      else if (slot === 'mask') loadout.maskId = sub.id;
      else if (slot === 'eyes') loadout.eyesId = sub.id;
      else if (slot === 'tattoo' || slot === 'facepaint') loadout.tattooId = sub.id;
      else if (slot === 'weapon') loadout.weaponId = sub.id;
      else if (slot === 'shield') loadout.shieldId = sub.id;
      else if (slot === 'effect') loadout.vfxId = sub.id;
    }
    if (Object.keys(loadout).length === 0) {
      loadout.primaryOverride = item.previewColor;
      loadout.accentOverride = '#f0c265';
    }
  }
  const built = buildCharacterAvatarGroup(DEFAULT_CHARACTER, loadout);
  return built.group;
}

function frameAndRenderObject(
  obj: THREE.Object3D,
  renderer: THREE.WebGLRenderer,
  sizePx = 160,
): string {
  const scene = new THREE.Scene();
  const hemi = new THREE.HemisphereLight(0xffe9c2, 0x352417, 1.35);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff1d9, 2.05);
  key.position.set(4.5, 6.8, 5.2);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x9bc4f2, 0.72);
  rim.position.set(-4.5, 3.0, -4.5);
  scene.add(rim);

  const pivot = new THREE.Group();
  pivot.add(obj);
  pivot.rotation.y = 0.42;
  scene.add(pivot);

  pivot.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(pivot);
  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  box.getCenter(center);
  box.getSize(size);

  const maxDim = Math.max(0.6, size.x, size.y, size.z);
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  const dist = (maxDim / 2) / Math.tan((34 * Math.PI) / 360) * 1.42;
  camera.position.set(center.x + dist * 0.45, center.y + dist * 0.48, center.z + dist * 0.9);
  camera.lookAt(center);

  renderer.setSize(sizePx, sizePx, false);
  renderer.setClearColor(0x000000, 0);
  renderer.clear();
  renderer.render(scene, camera);

  return renderer.domElement.toDataURL('image/png');
}

const queue: Array<{ target: ThumbnailTarget; resolve: (url: string | null) => void }> = [];
let draining = false;

function drainQueue(): void {
  if (draining) return;
  draining = true;

  const step = () => {
    const item = queue.shift();
    if (!item) {
      draining = false;
      return;
    }
    const key = thumbnailKey(item.target);
    const cached = memoryCache.get(key);
    if (cached) {
      item.resolve(cached);
      setTimeout(step, 0);
      return;
    }

    const studio = getStudioRenderer();
    if (!studio) {
      item.resolve(null);
      setTimeout(step, 0);
      return;
    }

    try {
      const obj = buildThumbnailObject(item.target, studio.mats);
      const url = frameAndRenderObject(obj, studio.renderer, 160);
      if (memoryCache.size >= 240) {
        const oldestKey = memoryCache.keys().next().value;
        if (oldestKey) memoryCache.delete(oldestKey);
      }
      memoryCache.set(key, url);
      item.resolve(url);
    } catch {
      item.resolve(null);
    }
    setTimeout(step, 4);
  };

  setTimeout(step, 0);
}

export function render3DThumbnail(target: ThumbnailTarget): Promise<string | null> {
  const key = thumbnailKey(target);
  const cached = memoryCache.get(key);
  if (cached) return Promise.resolve(cached);

  return new Promise((resolve) => {
    queue.push({ target, resolve });
    drainQueue();
  });
}
