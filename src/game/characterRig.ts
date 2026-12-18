import * as THREE from 'three';
import type { CharacterConfig } from './platformConfig';

export type CharacterAnimState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'wave'
  | 'bow'
  | 'sit'
  | 'cheer'
  | 'victory'
  | 'salute'
  | 'hammer'
  | 'chop'
  | 'mine'
  | 'harvest'
  | 'feed'
  | 'pet'
  | 'light_torch'
  | 'ride';

export type CompanionSpeciesId = 'wolf_pup' | 'eagle' | 'fox' | 'baby_dragon' | 'owl' | 'golem';
export type MountSpeciesId = 'horse' | 'deer' | 'boar';

export interface CharacterVisualLoadout {
  outfitId?: string | null;
  headgearId?: string | null;
  capeId?: string | null;
  weaponId?: string | null;
  shieldId?: string | null;
  shouldersId?: string | null;
  maskId?: string | null;
  eyesId?: string | null;
  glovesId?: string | null;
  bootsId?: string | null;
  beltId?: string | null;
  tattooId?: string | null;
  mountId?: string | null;
  vfxId?: string | null;
  primaryOverride?: string;
  accentOverride?: string;
}

import type { ResolvedQuality } from './config';

export type CharacterExpression = 'neutral' | 'happy' | 'angry' | 'sad' | 'surprised' | 'smug';

export interface ArticulatedCharacterRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  torso: THREE.Mesh;
  headPivot: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Mesh;
  legR: THREE.Mesh;
  eyelidL: THREE.Mesh;
  eyelidR: THREE.Mesh;
  pupilL: THREE.Mesh;
  pupilR: THREE.Mesh;
  browL: THREE.Mesh;
  browR: THREE.Mesh;
  mouthMesh: THREE.Mesh;
  expression: CharacterExpression;
  capeSegs: THREE.Group[];
  hairSegs: THREE.Group[];
  weaponGroup: THREE.Group;
  shieldGroup: THREE.Group;
  toolHammer: THREE.Group;
  toolAxe: THREE.Group;
  toolPick: THREE.Group;
  toolTorch: THREE.Group;
  auraRing: THREE.Mesh | null;
  mountRoot: THREE.Group | null;
  mountLegs: THREE.Mesh[];
  mountHead: THREE.Group | null;
  hasMount: boolean;
  bodyScaleX: number;
}

export interface Companion3DRig {
  group: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  legs: THREE.Mesh[];
  wings: THREE.Mesh[];
  tail: THREE.Group | null;
  species: CompanionSpeciesId;
  flying: boolean;
}

interface PaletteSpec {
  primary: string;
  accent: string;
  metalness: number;
  roughness: number;
}

function resolveCosmeticColors(cfg: CharacterConfig, loadout?: CharacterVisualLoadout): PaletteSpec {
  let primary = loadout?.primaryOverride || cfg.primaryColor;
  let accent = loadout?.accentOverride || cfg.accentColor;
  let metalness = cfg.outfitType === 'armour' ? 0.35 : 0.08;
  let roughness = 0.62;

  const outfit = loadout?.outfitId || '';
  if (outfit.includes('warlord')) {
    primary = '#59616d';
    accent = '#d84534';
    metalness = 0.65;
  } else if (outfit.includes('sultan')) {
    primary = '#d49a38';
    accent = '#1f8f88';
    metalness = 0.3;
  } else if (outfit.includes('frost')) {
    primary = '#4c6d87';
    accent = '#bce4fa';
    metalness = 0.42;
  } else if (outfit.includes('druid')) {
    primary = '#2f6b3e';
    accent = '#a6d96a';
    metalness = 0.08;
  } else if (outfit.includes('assassin')) {
    primary = '#22222b';
    accent = '#a6345d';
    metalness = 0.25;
  } else if (outfit.includes('emperor')) {
    primary = '#b67d1b';
    accent = '#ffe073';
    metalness = 0.72;
    roughness = 0.36;
  } else if (outfit.includes('ember_regent') || outfit.includes('eclipse')) {
    primary = '#2e1624';
    accent = '#ff6a2b';
    metalness = 0.55;
  } else if (outfit.includes('sky_knight')) {
    primary = '#b8cadb';
    accent = '#59a9ff';
    metalness = 0.58;
  } else if (outfit.includes('pirate')) {
    primary = '#5c2824';
    accent = '#e8b647';
    metalness = 0.2;
  } else if (outfit.includes('moon')) {
    primary = '#28326b';
    accent = '#dce8ff';
    metalness = 0.28;
  } else if (outfit.includes('phoenix')) {
    primary = '#8c2214';
    accent = '#ffbe42';
    metalness = 0.55;
  }
  return { primary, accent, metalness, roughness };
}

export function extractMountSpecies(mountId?: string | null): MountSpeciesId | null {
  if (!mountId) return null;
  if (mountId.includes('deer') || mountId.includes('stag')) return 'deer';
  if (mountId.includes('boar')) return 'boar';
  if (mountId.includes('horse') || mountId.includes('steed') || mountId.includes('charger')) return 'horse';
  return 'horse';
}

export function buildMountRig(species: MountSpeciesId, accentHex = '#e2a944'): {
  root: THREE.Group;
  legs: THREE.Mesh[];
  head: THREE.Group;
} {
  const root = new THREE.Group();
  const accentMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.4, metalness: 0.55, flatShading: true });

  const bodyColor = species === 'horse' ? 0x6e472b : species === 'deer' ? 0x9b6b43 : 0x4b3b34;
  const maneColor = species === 'horse' ? 0x241913 : species === 'deer' ? 0xd9cbb8 : 0x2a211d;
  const coatMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.8, flatShading: true });
  const trimMat = new THREE.MeshStandardMaterial({ color: maneColor, roughness: 0.85, flatShading: true });

  const bodyMesh = new THREE.Mesh(
    species === 'boar' ? new THREE.DodecahedronGeometry(0.42, 0) : new THREE.BoxGeometry(0.56, 0.46, 1.15),
    coatMat,
  );
  bodyMesh.scale.set(species === 'boar' ? 1.15 : 1, species === 'boar' ? 0.95 : 1, species === 'boar' ? 1.55 : 1);
  bodyMesh.position.set(0, species === 'boar' ? 0.58 : 0.78, 0);
  bodyMesh.castShadow = true;
  root.add(bodyMesh);

  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.12, 0.44), accentMat);
  saddle.position.set(0, species === 'boar' ? 0.84 : 1.03, 0);
  root.add(saddle);

  const head = new THREE.Group();
  head.position.set(0, species === 'boar' ? 0.64 : 1.02, 0.52);
  const neck = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, species === 'boar' ? 0.24 : 0.44, 0.26),
    coatMat,
  );
  neck.rotation.x = 0.4;
  neck.position.set(0, species === 'boar' ? 0.04 : 0.16, 0.08);
  const snout = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.2, species === 'boar' ? 0.36 : 0.42),
    coatMat,
  );
  snout.position.set(0, species === 'boar' ? 0.08 : 0.34, 0.26);
  snout.rotation.x = species === 'boar' ? 0.15 : 0.3;
  head.add(neck, snout);

  if (species === 'deer') {
    // Branching antlers
    for (const sx of [-1, 1]) {
      const mainBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.44, 5), trimMat);
      mainBeam.position.set(sx * 0.13, 0.62, 0.16);
      mainBeam.rotation.z = -sx * 0.42;
      const tine = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.22, 5), trimMat);
      tine.position.set(sx * 0.22, 0.72, 0.22);
      tine.rotation.x = 0.5;
      head.add(mainBeam, tine);
    }
  } else if (species === 'boar') {
    const tuskMat = new THREE.MeshStandardMaterial({ color: 0xf5ecd8, roughness: 0.4 });
    for (const sx of [-1, 1]) {
      const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.2, 5), tuskMat);
      tusk.position.set(sx * 0.12, 0.12, 0.42);
      tusk.rotation.x = -Math.PI * 0.35;
      head.add(tusk);
    }
  } else {
    const mane = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 0.14), trimMat);
    mane.position.set(0, 0.24, -0.02);
    mane.rotation.x = 0.4;
    head.add(mane);
  }
  root.add(head);

  const legGeo = new THREE.BoxGeometry(0.12, species === 'boar' ? 0.38 : 0.56, 0.13);
  const legY = species === 'boar' ? 0.2 : 0.3;
  const legOffsets: Array<[number, number]> = [
    [-0.2, 0.36],
    [0.2, 0.36],
    [-0.2, -0.38],
    [0.2, -0.38],
  ];
  const legs: THREE.Mesh[] = [];
  for (const [lx, lz] of legOffsets) {
    const leg = new THREE.Mesh(legGeo, trimMat);
    leg.position.set(lx, legY, lz);
    leg.castShadow = true;
    root.add(leg);
    legs.push(leg);
  }

  return { root, legs, head };
}

export function buildCompanion3DRig(species: CompanionSpeciesId): Companion3DRig {
  const group = new THREE.Group();
  const body = new THREE.Group();
  const head = new THREE.Group();
  const legs: THREE.Mesh[] = [];
  const wings: THREE.Mesh[] = [];
  let tail: THREE.Group | null = null;
  const flying = species === 'eagle' || species === 'owl' || species === 'baby_dragon';

  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.28, 10),
    new THREE.MeshBasicMaterial({ color: 0x090604, transparent: true, opacity: 0.3, depthWrite: false }),
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.02;
  group.add(shadowDisc);
  group.add(body);

  if (species === 'wolf_pup' || species === 'fox') {
    const furColor = species === 'fox' ? 0xd96b27 : 0x7c848f;
    const tipColor = species === 'fox' ? 0xf7efe4 : 0xd2d8de;
    const furMat = new THREE.MeshStandardMaterial({ color: furColor, roughness: 0.85, flatShading: true });
    const tipMat = new THREE.MeshStandardMaterial({ color: tipColor, roughness: 0.85, flatShading: true });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.44), furMat);
    torso.position.y = 0.26;
    torso.castShadow = true;
    body.add(torso);

    head.position.set(0, 0.38, 0.24);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 0.22), furMat);
    const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.14), tipMat);
    muzzle.position.set(0, -0.03, 0.14);
    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 4), furMat);
    earL.position.set(-0.07, 0.13, 0);
    const earR = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 4), furMat);
    earR.position.set(0.07, 0.13, 0);
    head.add(skull, muzzle, earL, earR);
    body.add(head);

    tail = new THREE.Group();
    tail.position.set(0, 0.3, -0.22);
    const tailMesh = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.28, 5), tipMat);
    tailMesh.rotation.x = -Math.PI * 0.65;
    tailMesh.position.set(0, 0.06, -0.1);
    tail.add(tailMesh);
    body.add(tail);

    const legGeo = new THREE.BoxGeometry(0.06, 0.16, 0.06);
    for (const [lx, lz] of [[-0.08, 0.15], [0.08, 0.15], [-0.08, -0.15], [0.08, -0.15]]) {
      const leg = new THREE.Mesh(legGeo, furMat);
      leg.position.set(lx, 0.09, lz);
      body.add(leg);
      legs.push(leg);
    }
  } else if (species === 'eagle' || species === 'owl') {
    const featherColor = species === 'eagle' ? 0x5c3c24 : 0xb59c80;
    const fMat = new THREE.MeshStandardMaterial({ color: featherColor, roughness: 0.8, flatShading: true });
    const headMat = new THREE.MeshStandardMaterial({
      color: species === 'eagle' ? 0xf5f0e6 : 0xdccbb8,
      roughness: 0.78,
      flatShading: true,
    });
    const beakMat = new THREE.MeshStandardMaterial({ color: 0xf2b134, roughness: 0.45 });
    const torso = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.36, 6), fMat);
    torso.rotation.x = species === 'eagle' ? Math.PI * 0.42 : Math.PI * 0.18;
    body.add(torso);

    head.position.set(0, 0.16, 0.12);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.12, 7, 6), headMat);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.1, 4), beakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, -0.02, 0.12);
    head.add(skull, beak);
    body.add(head);

    const wGeo = new THREE.BoxGeometry(0.38, 0.03, 0.18);
    const wL = new THREE.Mesh(wGeo, fMat);
    wL.position.set(-0.22, 0.04, 0);
    const wR = new THREE.Mesh(wGeo, fMat);
    wR.position.set(0.22, 0.04, 0);
    body.add(wL, wR);
    wings.push(wL, wR);
    body.position.y = 1.25;
  } else if (species === 'baby_dragon') {
    const scaleMat = new THREE.MeshStandardMaterial({ color: 0xb83527, roughness: 0.5, metalness: 0.25, flatShading: true });
    const bellyMat = new THREE.MeshStandardMaterial({ color: 0xf4a63a, roughness: 0.6, flatShading: true });
    const wingMat = new THREE.MeshStandardMaterial({ color: 0x5c1916, roughness: 0.65, side: THREE.DoubleSide });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.38), scaleMat);
    const belly = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.34), bellyMat);
    belly.position.y = -0.08;
    body.add(torso, belly);

    head.position.set(0, 0.16, 0.22);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.22), scaleMat);
    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.12, 4), bellyMat);
    hornL.position.set(-0.06, 0.11, -0.04);
    const hornR = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.12, 4), bellyMat);
    hornR.position.set(0.06, 0.11, -0.04);
    head.add(skull, hornL, hornR);
    body.add(head);

    const wGeo = new THREE.PlaneGeometry(0.36, 0.22);
    wGeo.rotateX(-Math.PI / 2);
    const wL = new THREE.Mesh(wGeo, wingMat);
    wL.position.set(-0.22, 0.08, -0.02);
    const wR = new THREE.Mesh(wGeo, wingMat);
    wR.position.set(0.22, 0.08, -0.02);
    body.add(wL, wR);
    wings.push(wL, wR);

    tail = new THREE.Group();
    tail.position.set(0, 0, -0.2);
    const tMesh = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.36, 5), scaleMat);
    tMesh.rotation.x = -Math.PI * 0.55;
    tMesh.position.z = -0.15;
    tail.add(tMesh);
    body.add(tail);
    body.position.y = 1.1;
  } else {
    // Golem
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x676b70, roughness: 0.9, flatShading: true });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xff9233 });
    const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), stoneMat);
    torso.position.y = 0.32;
    const rune = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), coreMat);
    rune.position.set(0, 0.32, 0.17);
    body.add(torso, rune);

    head.position.set(0, 0.56, 0);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.18), stoneMat);
    head.add(skull);
    body.add(head);

    const legGeo = new THREE.BoxGeometry(0.11, 0.18, 0.12);
    const legL = new THREE.Mesh(legGeo, stoneMat);
    legL.position.set(-0.1, 0.09, 0);
    const legR = new THREE.Mesh(legGeo, stoneMat);
    legR.position.set(0.1, 0.09, 0);
    body.add(legL, legR);
    legs.push(legL, legR);
  }

  return { group, body, head, legs, wings, tail, species, flying };
}

export function animateCompanionRig(
  rig: Companion3DRig,
  moving: boolean,
  elapsed: number,
  happyTimer = 0,
): void {
  if (rig.flying) {
    rig.body.position.y = (rig.species === 'baby_dragon' ? 1.1 : 1.28) + Math.sin(elapsed * 3.8) * 0.12;
    const flap = Math.sin(elapsed * (moving ? 14 : 9)) * 0.55;
    if (rig.wings[0]) rig.wings[0].rotation.z = flap;
    if (rig.wings[1]) rig.wings[1].rotation.z = -flap;
  } else {
    const hop = happyTimer > 0 ? Math.abs(Math.sin(elapsed * 12)) * 0.24 : moving ? Math.abs(Math.sin(elapsed * 11)) * 0.04 : 0;
    rig.body.position.y = hop;
    const swing = moving ? Math.sin(elapsed * 11) * 0.45 : 0;
    rig.legs.forEach((leg, i) => {
      leg.rotation.x = i % 2 === 0 ? swing : -swing;
    });
  }
  if (rig.tail) {
    rig.tail.rotation.y = Math.sin(elapsed * (happyTimer > 0 ? 15 : 6)) * 0.42;
  }
  rig.head.rotation.y = Math.sin(elapsed * 1.9) * 0.18;
}

export function buildArticulatedCharacterRig(
  cfg: CharacterConfig,
  loadout?: CharacterVisualLoadout,
  quality: ResolvedQuality = 'medium',
  expression: CharacterExpression = 'neutral',
): ArticulatedCharacterRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  const bodyScaleX = cfg.bodyType === 'stalwart' ? 1.22 : cfg.bodyType === 'lithe' ? 0.88 : 1.0;
  const smoothGeo = quality !== 'low';

  const pal = resolveCosmeticColors(cfg, loadout);
  const skinMat =
    quality === 'high'
      ? new THREE.MeshPhysicalMaterial({
          color: cfg.skinTone,
          roughness: 0.58,
          metalness: 0.02,
          clearcoat: 0.14,
          clearcoatRoughness: 0.6,
        })
      : new THREE.MeshStandardMaterial({
          color: cfg.skinTone,
          roughness: 0.64,
          flatShading: !smoothGeo,
        });
  const primaryMat =
    quality === 'high' && pal.metalness > 0.25
      ? new THREE.MeshPhysicalMaterial({
          color: pal.primary,
          roughness: Math.max(0.26, pal.roughness - 0.12),
          metalness: Math.min(0.85, pal.metalness + 0.1),
          clearcoat: 0.28,
          clearcoatRoughness: 0.35,
        })
      : new THREE.MeshStandardMaterial({
          color: pal.primary,
          roughness: pal.roughness,
          metalness: pal.metalness,
          flatShading: !smoothGeo,
        });
  const accentMat = new THREE.MeshStandardMaterial({
    color: pal.accent,
    roughness: 0.3,
    metalness: 0.62,
    flatShading: !smoothGeo,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: cfg.hairColor,
    roughness: 0.78,
    flatShading: !smoothGeo,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: loadout?.bootsId?.includes('gold') ? '#d4a145' : '#322219',
    roughness: 0.68,
    metalness: loadout?.bootsId?.includes('gold') ? 0.45 : 0.1,
    flatShading: !smoothGeo,
  });

  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.46, 16),
    new THREE.MeshBasicMaterial({ color: 0x090604, transparent: true, opacity: 0.36, depthWrite: false }),
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.02;
  group.add(shadowDisc);

  // Mount support
  const mountSpecies = extractMountSpecies(loadout?.mountId);
  let mountRoot: THREE.Group | null = null;
  let mountLegs: THREE.Mesh[] = [];
  let mountHead: THREE.Group | null = null;
  if (mountSpecies) {
    const m = buildMountRig(mountSpecies, pal.accent);
    mountRoot = m.root;
    mountLegs = m.legs;
    mountHead = m.head;
    group.add(mountRoot);
    bodyPivot.position.y = mountSpecies === 'boar' ? 0.56 : 0.78;
    bodyPivot.position.z = -0.02;
  }
  group.add(bodyPivot);

  // Legs with boots + knee guards
  const legGeo = smoothGeo
    ? new THREE.CapsuleGeometry(0.072 * bodyScaleX, 0.24, 5, 10)
    : new THREE.BoxGeometry(0.14 * bodyScaleX, 0.36, 0.15);
  const legL = new THREE.Mesh(legGeo, primaryMat);
  legL.position.set(-0.12 * bodyScaleX, 0.21, 0);
  legL.castShadow = true;
  const bootL = new THREE.Mesh(new THREE.BoxGeometry(0.15 * bodyScaleX, 0.14, 0.2), bootMat);
  bootL.position.set(0, -0.12, 0.02);
  const kneeL = new THREE.Mesh(new THREE.BoxGeometry(0.13 * bodyScaleX, 0.08, 0.16), accentMat);
  kneeL.position.set(0, 0.03, 0.02);
  legL.add(bootL, kneeL);

  const legR = new THREE.Mesh(legGeo, primaryMat);
  legR.position.set(0.12 * bodyScaleX, 0.21, 0);
  legR.castShadow = true;
  const bootR = new THREE.Mesh(new THREE.BoxGeometry(0.15 * bodyScaleX, 0.14, 0.2), bootMat);
  bootR.position.set(0, -0.12, 0.02);
  const kneeR = new THREE.Mesh(new THREE.BoxGeometry(0.13 * bodyScaleX, 0.08, 0.16), accentMat);
  kneeR.position.set(0, 0.03, 0.02);
  legR.add(bootR, kneeR);
  bodyPivot.add(legL, legR);

  // Layered Torso + Breastplate / Trim + Belt
  const torsoGeo =
    cfg.outfitType === 'robe'
      ? new THREE.CylinderGeometry(0.22 * bodyScaleX, 0.34 * bodyScaleX, 0.72, smoothGeo ? 12 : 7)
      : new THREE.BoxGeometry(0.46 * bodyScaleX, 0.56, 0.28);
  const torso = new THREE.Mesh(torsoGeo, primaryMat);
  torso.position.y = cfg.outfitType === 'robe' ? 0.58 : 0.64;
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Sculpted collar & breastplate medallion inlay
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18 * bodyScaleX, 0.22 * bodyScaleX, 0.07, smoothGeo ? 12 : 6),
    accentMat,
  );
  collar.position.set(0, 0.91, 0);
  bodyPivot.add(collar);

  if (cfg.outfitType === 'armour' || cfg.outfitType === 'crown') {
    const chestPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.38 * bodyScaleX, 0.32, 0.06),
      accentMat,
    );
    chestPlate.position.set(0, 0.72, 0.14);
    const chestGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.052, 0),
      new THREE.MeshBasicMaterial({ color: loadout?.outfitId?.includes('frost') ? 0x6ef2ff : 0xffaa3b }),
    );
    chestGem.position.set(0, 0.74, 0.175);
    bodyPivot.add(chestPlate, chestGem);
  }

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.49 * bodyScaleX, 0.1, 0.31), accentMat);
  belt.position.y = 0.44;
  bodyPivot.add(belt);

  const buckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.062, 0), accentMat);
  buckle.position.set(0, 0.44, 0.17);
  bodyPivot.add(buckle);

  // Articulated Left & Right Arms (with bracers)
  const armL = new THREE.Group();
  armL.position.set(-0.31 * bodyScaleX, 0.86, 0);
  const shoulderPadL = new THREE.Mesh(
    loadout?.shouldersId ? new THREE.ConeGeometry(0.17, 0.22, 6) : new THREE.SphereGeometry(0.125, smoothGeo ? 10 : 6, 7),
    accentMat,
  );
  if (loadout?.shouldersId) shoulderPadL.rotation.z = 0.4;
  const armGeo = smoothGeo
    ? new THREE.CapsuleGeometry(0.06, 0.24, 5, 8)
    : new THREE.BoxGeometry(0.12, 0.36, 0.13);
  const armMeshL = new THREE.Mesh(armGeo, primaryMat);
  armMeshL.position.set(0, -0.18, 0);
  armMeshL.castShadow = true;
  const bracerL = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.068, 0.14, 8), accentMat);
  bracerL.position.set(0, -0.26, 0);
  const handMeshL = new THREE.Mesh(
    smoothGeo ? new THREE.SphereGeometry(0.062, 8, 6) : new THREE.BoxGeometry(0.11, 0.11, 0.11),
    loadout?.glovesId ? accentMat : skinMat,
  );
  handMeshL.position.set(0, -0.37, 0);
  armL.add(shoulderPadL, armMeshL, bracerL, handMeshL);

  const shieldGroup = new THREE.Group();
  shieldGroup.position.set(-0.08, -0.26, 0.1);
  armL.add(shieldGroup);
  const showShield = cfg.accessory === 'shield' || Boolean(loadout?.shieldId);
  if (showShield) {
    const shieldMat = new THREE.MeshStandardMaterial({
      color: loadout?.shieldId?.includes('sun') ? 0xf0be48 : pal.accent,
      roughness: 0.32,
      metalness: 0.65,
      flatShading: !smoothGeo,
    });
    const shieldBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.06, 8), shieldMat);
    shieldBody.rotation.x = Math.PI / 2;
    const shieldBoss = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), primaryMat);
    shieldBoss.position.z = 0.04;
    shieldGroup.add(shieldBody, shieldBoss);
  }
  bodyPivot.add(armL);

  const armR = new THREE.Group();
  armR.position.set(0.31 * bodyScaleX, 0.86, 0);
  const shoulderPadR = new THREE.Mesh(
    loadout?.shouldersId ? new THREE.ConeGeometry(0.17, 0.22, 6) : new THREE.SphereGeometry(0.125, smoothGeo ? 10 : 6, 7),
    accentMat,
  );
  if (loadout?.shouldersId) shoulderPadR.rotation.z = -0.4;
  const armMeshR = new THREE.Mesh(armGeo, primaryMat);
  armMeshR.position.set(0, -0.18, 0);
  armMeshR.castShadow = true;
  const bracerR = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.068, 0.14, 8), accentMat);
  bracerR.position.set(0, -0.26, 0);
  const handMeshR = new THREE.Mesh(
    smoothGeo ? new THREE.SphereGeometry(0.062, 8, 6) : new THREE.BoxGeometry(0.11, 0.11, 0.11),
    loadout?.glovesId ? accentMat : skinMat,
  );
  handMeshR.position.set(0, -0.37, 0);
  armR.add(shoulderPadR, armMeshR, bracerR, handMeshR);

  // Weapon mount on right hand
  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0, -0.36, 0.06);
  armR.add(weaponGroup);
  const weaponKind = loadout?.weaponId || cfg.accessory;
  if (weaponKind === 'scepter' || weaponKind.includes('staff') || weaponKind.includes('scepter')) {
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.05, 8), accentMat);
    staff.position.set(0, 0.25, 0.08);
    staff.rotation.x = Math.PI * 0.22;
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 1), new THREE.MeshBasicMaterial({ color: 0xff9f45 }));
    orb.position.set(0, 0.72, 0.28);
    weaponGroup.add(staff, orb);
  } else if (weaponKind === 'torch' || weaponKind.includes('torch')) {
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.025, 0.56, 6), new THREE.MeshStandardMaterial({ color: 0x5c3c24 }));
    stick.rotation.x = Math.PI * 0.35;
    stick.position.set(0, 0.14, 0.18);
    const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), new THREE.MeshBasicMaterial({ color: 0xff7028 }));
    flame.position.set(0, 0.36, 0.38);
    weaponGroup.add(stick, flame);
  } else if (weaponKind.includes('axe')) {
    const haft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.75, 6), new THREE.MeshStandardMaterial({ color: 0x593a22 }));
    haft.rotation.x = Math.PI / 2;
    haft.position.z = 0.28;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.2), accentMat);
    blade.position.set(0, 0.06, 0.54);
    weaponGroup.add(haft, blade);
  } else if (weaponKind.includes('sword') || weaponKind.includes('blade') || weaponKind.includes('dagger')) {
    const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.05), accentMat);
    hilt.position.set(0, 0, 0.1);
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.03, weaponKind.includes('dagger') ? 0.38 : 0.65),
      new THREE.MeshStandardMaterial({ color: 0xd9e4ec, metalness: 0.85, roughness: 0.22 }),
    );
    blade.position.set(0, 0, weaponKind.includes('dagger') ? 0.29 : 0.42);
    weaponGroup.add(hilt, blade);
  }

  // Contextual work tools (hidden until action state triggers!)
  const toolHammer = new THREE.Group();
  toolHammer.position.set(0, -0.36, 0.06);
  const hHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.45, 5), new THREE.MeshStandardMaterial({ color: 0x6b4628 }));
  hHandle.rotation.x = Math.PI / 2;
  hHandle.position.z = 0.2;
  const hHead = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.14), new THREE.MeshStandardMaterial({ color: 0x7d868f, metalness: 0.6 }));
  hHead.position.z = 0.4;
  toolHammer.add(hHandle, hHead);
  toolHammer.visible = false;
  armR.add(toolHammer);

  const toolAxe = new THREE.Group();
  toolAxe.position.set(0, -0.36, 0.06);
  const aHandle = hHandle.clone();
  const aHead = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.18), new THREE.MeshStandardMaterial({ color: 0xaab4be, metalness: 0.7 }));
  aHead.position.set(0, 0.04, 0.4);
  toolAxe.add(aHandle, aHead);
  toolAxe.visible = false;
  armR.add(toolAxe);

  const toolPick = new THREE.Group();
  toolPick.position.set(0, -0.36, 0.06);
  const pHandle = hHandle.clone();
  const pHead = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.06), new THREE.MeshStandardMaterial({ color: 0x8d9aa6, metalness: 0.75 }));
  pHead.position.z = 0.4;
  toolPick.add(pHandle, pHead);
  toolPick.visible = false;
  armR.add(toolPick);

  const toolTorch = new THREE.Group();
  toolTorch.position.set(0, -0.36, 0.06);
  const tStick = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.025, 0.48, 5), new THREE.MeshStandardMaterial({ color: 0x5c3c24 }));
  tStick.rotation.x = Math.PI * 0.35;
  tStick.position.set(0, 0.1, 0.18);
  const tFlame = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), new THREE.MeshBasicMaterial({ color: 0xff7426 }));
  tFlame.position.set(0, 0.3, 0.34);
  toolTorch.add(tStick, tFlame);
  toolTorch.visible = false;
  armR.add(toolTorch);
  bodyPivot.add(armR);

  // Expressive Head pivot (higher-detail head + sclera + iris + pupil + glint + eyelids + eyebrows + mouth + nose/ears)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.09, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.195, smoothGeo ? 16 : 8, smoothGeo ? 12 : 7), skinMat);
  head.castShadow = true;
  headPivot.add(head);

  // Subtle nose bridge & ears for appealing close-up silhouette
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.055, 0.045), skinMat);
  nose.position.set(0, -0.015, 0.19);
  headPivot.add(nose);
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.038, 6, 5), skinMat);
    ear.scale.set(0.55, 1.1, 0.75);
    ear.position.set(sx * 0.185, 0.005, 0);
    headPivot.add(ear);
  }

  // Expressive Sclera + Iris + Pupil + Specular Glint + Blinking Eyelids
  const irisColor = loadout?.eyesId?.includes('ember')
    ? 0xff7b29
    : loadout?.eyesId?.includes('frost')
      ? 0x6ce5ff
      : loadout?.eyesId?.includes('gold')
        ? 0xffd24a
        : cfg.faceStyle === 'fierce'
          ? 0x994228
          : cfg.faceStyle === 'wise'
            ? 0x4b7aa8
            : 0x3b6e52;

  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xfbf8f1, roughness: 0.28 });
  const irisMat = loadout?.eyesId
    ? new THREE.MeshBasicMaterial({ color: irisColor })
    : new THREE.MeshStandardMaterial({ color: irisColor, roughness: 0.35 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x16110f, roughness: 0.2 });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const buildEye = (xOffset: number) => {
    const eyeSocket = new THREE.Group();
    eyeSocket.position.set(xOffset, 0.025, 0.165);
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.031, 8, 6), scleraMat);
    sclera.scale.set(1.0, 1.12, 0.55);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.018, 7, 6), irisMat);
    pupil.position.set(0, 0, 0.012);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 5), pupilMat);
    dot.position.set(0, 0, 0.011);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.005, 5, 4), glintMat);
    glint.position.set(0.006, 0.006, 0.016);
    pupil.add(dot, glint);

    const eyelid = new THREE.Mesh(new THREE.SphereGeometry(0.033, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.54), skinMat);
    eyelid.position.set(0, 0.005, 0.001);
    eyelid.scale.set(1.04, 0.25, 0.65);

    eyeSocket.add(sclera, pupil, eyelid);
    headPivot.add(eyeSocket);
    return { pupil, eyelid };
  };

  const leftEyeParts = buildEye(-0.068);
  const rightEyeParts = buildEye(0.068);
  const pupilL = leftEyeParts.pupil;
  const pupilR = rightEyeParts.pupil;
  const eyelidL = leftEyeParts.eyelid;
  const eyelidR = rightEyeParts.eyelid;

  // Articulated Eyebrows
  const browGeo = new THREE.BoxGeometry(0.064, 0.016, 0.02);
  const browL = new THREE.Mesh(browGeo, hairMat);
  browL.position.set(-0.068, 0.072, 0.175);
  const browR = new THREE.Mesh(browGeo, hairMat);
  browR.position.set(0.068, 0.072, 0.175);
  headPivot.add(browL, browR);

  // Expressive Mouth
  const mouthMat = new THREE.MeshStandardMaterial({ color: 0x733228, roughness: 0.65 });
  const mouthMesh = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.018, 0.02), mouthMat);
  mouthMesh.position.set(0, -0.072, 0.176);
  headPivot.add(mouthMesh);

  if (loadout?.maskId) {
    const maskMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.11, 0.08),
      new THREE.MeshStandardMaterial({ color: pal.primary, roughness: 0.4, metalness: 0.5 }),
    );
    maskMesh.position.set(0, -0.04, 0.155);
    headPivot.add(maskMesh);
  }

  // Hair & hinged hair tail segments
  const hairSegs: THREE.Group[] = [];
  if (cfg.hairStyle === 'flowing') {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.208, smoothGeo ? 12 : 7, 7, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
    cap.position.y = 0.02;
    headPivot.add(cap);
    const tailG = new THREE.Group();
    tailG.position.set(0, -0.02, -0.155);
    const tailMesh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.14), hairMat);
    tailMesh.position.y = -0.14;
    tailG.add(tailMesh);
    headPivot.add(tailG);
    hairSegs.push(tailG);
  } else if (cfg.hairStyle === 'braided') {
    const crownHair = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.205, 0.14, smoothGeo ? 10 : 7), hairMat);
    crownHair.position.set(0, 0.12, -0.02);
    headPivot.add(crownHair);
    const braidG = new THREE.Group();
    braidG.position.set(0, 0.04, -0.17);
    const braidMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.035, 0.36, 6), hairMat);
    braidMesh.position.y = -0.16;
    braidG.add(braidMesh);
    headPivot.add(braidG);
    hairSegs.push(braidG);
  } else if (cfg.hairStyle !== 'cropped') {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.208, smoothGeo ? 12 : 7, 7, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
    hair.position.y = 0.02;
    headPivot.add(hair);
  }

  // Beard
  if (cfg.beardStyle !== 'none') {
    const bLen = cfg.beardStyle === 'royal' ? 0.22 : cfg.beardStyle === 'braided' ? 0.28 : 0.11;
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.12, bLen, 6), hairMat);
    beard.rotation.x = Math.PI;
    beard.position.set(0, -0.135, 0.13);
    headPivot.add(beard);
  }

  // Headgear / Crown / Helmet
  const hg = loadout?.headgearId || '';
  if (cfg.outfitType === 'crown' || hg.includes('crown') || hg.includes('circlet') || hg.includes('laurel')) {
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.145, 0.12, 8), accentMat);
    crown.position.y = 0.21;
    headPivot.add(crown);
  } else if (hg.includes('helm') || hg.includes('jarl') || hg.includes('warlord')) {
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.62), accentMat);
    helm.position.y = 0.03;
    headPivot.add(helm);
    if (hg.includes('jarl') || hg.includes('warlord')) {
      for (const sx of [-1, 1]) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.2, 5), new THREE.MeshStandardMaterial({ color: 0xf4ead4 }));
        horn.position.set(sx * 0.22, 0.16, 0);
        horn.rotation.z = -sx * 0.7;
        headPivot.add(horn);
      }
    }
  } else if (hg.includes('hood') || cfg.outfitType === 'cloak') {
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.235, 0.34, 8), primaryMat);
    hood.position.set(0, 0.14, -0.04);
    headPivot.add(hood);
  }
  bodyPivot.add(headPivot);

  // Articulated 2-segment flowing Cape
  const capeSegs: THREE.Group[] = [];
  const hasCape = cfg.accessory === 'cape' || cfg.outfitType === 'cloak' || Boolean(loadout?.capeId);
  if (hasCape) {
    const capeColor = loadout?.capeId?.includes('wings')
      ? 0xff6229
      : loadout?.capeId?.includes('obsidian')
        ? 0x1c1821
        : pal.accent;
    const capeMat = new THREE.MeshStandardMaterial({
      color: capeColor,
      roughness: 0.68,
      side: THREE.DoubleSide,
      flatShading: !smoothGeo,
    });
    const upper = new THREE.Group();
    upper.position.set(0, 0.88, -0.17);
    const upperMesh = new THREE.Mesh(new THREE.BoxGeometry(0.46 * bodyScaleX, 0.36, 0.04), capeMat);
    upperMesh.position.y = -0.18;
    upper.add(upperMesh);

    const lower = new THREE.Group();
    lower.position.set(0, -0.35, 0);
    const lowerMesh = new THREE.Mesh(new THREE.BoxGeometry(0.52 * bodyScaleX, 0.36, 0.04), capeMat);
    lowerMesh.position.y = -0.18;
    lower.add(lowerMesh);
    upper.add(lower);

    bodyPivot.add(upper);
    capeSegs.push(upper, lower);
  }

  // Optional Cosmetic Aura Ring
  let auraRing: THREE.Mesh | null = null;
  if (loadout?.vfxId) {
    const auraColor = loadout.vfxId.includes('ember')
      ? 0xff6b29
      : loadout.vfxId.includes('petal')
        ? 0xff9ec4
        : 0xffd24a;
    auraRing = new THREE.Mesh(
      new THREE.RingGeometry(0.48, 0.62, 20),
      new THREE.MeshBasicMaterial({ color: auraColor, transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
    );
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.y = 0.04;
    group.add(auraRing);
  }

  group.scale.setScalar(1.18);
  const rig: ArticulatedCharacterRig = {
    group,
    bodyPivot,
    torso,
    headPivot,
    armL,
    armR,
    legL,
    legR,
    eyelidL,
    eyelidR,
    pupilL,
    pupilR,
    browL,
    browR,
    mouthMesh,
    expression,
    capeSegs,
    hairSegs,
    weaponGroup,
    shieldGroup,
    toolHammer,
    toolAxe,
    toolPick,
    toolTorch,
    auraRing,
    mountRoot,
    mountLegs,
    mountHead,
    hasMount: Boolean(mountRoot),
    bodyScaleX,
  };
  setCharacterExpression(rig, expression, 0, 0);
  return rig;
}

export function setCharacterExpression(
  rig: ArticulatedCharacterRig,
  expression: CharacterExpression,
  elapsed = 0,
  blinkOverride?: number,
): void {
  rig.expression = expression;

  // Periodic natural blink every ~4.1 seconds
  const autoCycle = elapsed % 4.1;
  const autoBlink =
    autoCycle > 3.92 ? Math.sin(((autoCycle - 3.92) / 0.18) * Math.PI) : 0;
  const blink = blinkOverride !== undefined ? blinkOverride : autoBlink;

  const baseLidY =
    expression === 'angry'
      ? 0.42
      : expression === 'smug'
        ? 0.36
        : expression === 'surprised'
          ? 0.12
          : expression === 'happy'
            ? 0.34
            : 0.24;
  rig.eyelidL.scale.y = Math.min(1.02, baseLidY + blink * (1.0 - baseLidY));
  rig.eyelidR.scale.y = Math.min(1.02, baseLidY + blink * (1.0 - baseLidY));

  // Subtle eye glance tracking
  const glanceX = Math.sin(elapsed * 0.7) * 0.004;
  const glanceY = Math.cos(elapsed * 0.5) * 0.002;
  rig.pupilL.position.set(glanceX, glanceY, 0.012);
  rig.pupilR.position.set(glanceX, glanceY, 0.012);

  // Eyebrow angles
  if (expression === 'angry') {
    rig.browL.rotation.z = -0.32;
    rig.browR.rotation.z = 0.32;
    rig.browL.position.y = 0.064;
    rig.browR.position.y = 0.064;
  } else if (expression === 'sad') {
    rig.browL.rotation.z = 0.24;
    rig.browR.rotation.z = -0.24;
    rig.browL.position.y = 0.072;
    rig.browR.position.y = 0.072;
  } else if (expression === 'surprised') {
    rig.browL.rotation.z = 0.1;
    rig.browR.rotation.z = -0.1;
    rig.browL.position.y = 0.092;
    rig.browR.position.y = 0.092;
  } else if (expression === 'smug') {
    rig.browL.rotation.z = -0.14;
    rig.browR.rotation.z = -0.18;
    rig.browL.position.y = 0.068;
    rig.browR.position.y = 0.082;
  } else if (expression === 'happy') {
    rig.browL.rotation.z = 0.08;
    rig.browR.rotation.z = -0.08;
    rig.browL.position.y = 0.08;
    rig.browR.position.y = 0.08;
  } else {
    rig.browL.rotation.z = 0;
    rig.browR.rotation.z = 0;
    rig.browL.position.y = 0.072;
    rig.browR.position.y = 0.072;
  }

  // Mouth shape
  if (expression === 'happy') {
    rig.mouthMesh.scale.set(1.25, 1.3, 1);
    rig.mouthMesh.position.y = -0.068;
    rig.mouthMesh.rotation.z = 0;
  } else if (expression === 'surprised') {
    rig.mouthMesh.scale.set(0.65, 2.2, 1.2);
    rig.mouthMesh.position.y = -0.076;
    rig.mouthMesh.rotation.z = 0;
  } else if (expression === 'angry') {
    rig.mouthMesh.scale.set(0.95, 1.1, 1);
    rig.mouthMesh.position.y = -0.078;
    rig.mouthMesh.rotation.z = 0.05;
  } else if (expression === 'sad') {
    rig.mouthMesh.scale.set(0.85, 0.9, 1);
    rig.mouthMesh.position.y = -0.08;
    rig.mouthMesh.rotation.z = 0;
  } else if (expression === 'smug') {
    rig.mouthMesh.scale.set(1.05, 0.9, 1);
    rig.mouthMesh.position.y = -0.07;
    rig.mouthMesh.rotation.z = 0.14;
  } else {
    rig.mouthMesh.scale.set(1, 1, 1);
    rig.mouthMesh.position.y = -0.072;
    rig.mouthMesh.rotation.z = 0;
  }
}

export function animateCharacterRig(
  rig: ArticulatedCharacterRig,
  animState: CharacterAnimState,
  elapsed: number,
  speedRatio = 0,
  jumpOffset = 0,
  expressionOverride?: CharacterExpression,
): void {
  const effectiveState: CharacterAnimState =
    rig.hasMount && (animState === 'walk' || animState === 'run' || animState === 'idle') ? 'ride' : animState;

  const isWorkAction =
    effectiveState === 'hammer' ||
    effectiveState === 'chop' ||
    effectiveState === 'mine' ||
    effectiveState === 'light_torch';

  rig.weaponGroup.visible = !isWorkAction;
  rig.toolHammer.visible = effectiveState === 'hammer';
  rig.toolAxe.visible = effectiveState === 'chop';
  rig.toolPick.visible = effectiveState === 'mine';
  rig.toolTorch.visible = effectiveState === 'light_torch';

  // Target poses damped smoothly instead of hard-resetting
  const baseRideY = rig.hasMount ? 0.72 : 0;
  let targetBodyY = baseRideY + jumpOffset;
  let targetBodyRotX = 0;
  let targetHeadX = 0;
  let targetHeadY = 0;
  let targetHeadZ = 0;
  let targetArmLX = 0;
  let targetArmLZ = 0;
  let targetArmRX = 0;
  let targetArmRZ = 0;
  let targetLegLX = 0;
  let targetLegLZ = 0;
  let targetLegRX = 0;
  let targetLegRZ = 0;

  if (effectiveState === 'idle') {
    const breathe = Math.sin(elapsed * 2.4) * 0.018;
    targetBodyY = baseRideY + breathe + jumpOffset;
    targetHeadY = Math.sin(elapsed * 0.85) * 0.22;
    targetHeadX = Math.sin(elapsed * 1.3) * 0.05;
    targetArmLZ = 0.08 + Math.sin(elapsed * 2.1) * 0.03;
    targetArmRZ = -0.08 - Math.sin(elapsed * 2.1) * 0.03;
  } else if (effectiveState === 'walk' || effectiveState === 'run') {
    const freq = effectiveState === 'run' ? 13.5 : 8.2;
    const amp = effectiveState === 'run' ? 0.78 : 0.48;
    const phase = elapsed * freq;
    const swing = Math.sin(phase) * amp;
    targetLegLX = swing;
    targetLegRX = -swing;
    targetArmLX = -swing * 0.82;
    targetArmRX = swing * 0.82;
    targetArmLZ = 0.1;
    targetArmRZ = -0.1;
    targetBodyY = baseRideY + Math.abs(Math.sin(phase)) * (effectiveState === 'run' ? 0.09 : 0.045) + jumpOffset;
    targetBodyRotX = effectiveState === 'run' ? 0.14 : 0.05;
  } else if (effectiveState === 'jump') {
    targetBodyY = baseRideY + jumpOffset;
    targetArmLX = -0.9;
    targetArmLZ = 0.45;
    targetArmRX = -0.9;
    targetArmRZ = -0.45;
    targetLegLX = 0.42;
    targetLegRX = -0.32;
  } else if (effectiveState === 'ride') {
    const galloping = speedRatio > 0.08;
    const gFreq = speedRatio > 0.65 ? 12.5 : 8.0;
    const gPhase = elapsed * gFreq;
    if (rig.mountRoot) {
      rig.mountRoot.position.y = galloping ? Math.abs(Math.sin(gPhase)) * 0.09 : Math.sin(elapsed * 2.1) * 0.015;
      rig.mountRoot.rotation.x = galloping ? Math.sin(gPhase) * 0.06 : 0;
    }
    rig.mountLegs.forEach((leg, idx) => {
      const offset = idx < 2 ? 0 : Math.PI * 0.7;
      leg.rotation.x = galloping ? Math.sin(gPhase + offset) * 0.58 : 0;
    });
    if (rig.mountHead) {
      rig.mountHead.rotation.x = galloping ? Math.sin(gPhase) * 0.1 : Math.sin(elapsed * 1.4) * 0.05;
    }
    targetLegLX = -0.55;
    targetLegLZ = 0.28;
    targetLegRX = -0.55;
    targetLegRZ = -0.28;
    targetArmLX = -0.55;
    targetArmRX = -0.45;
    targetBodyY = baseRideY + (galloping ? Math.abs(Math.sin(gPhase)) * 0.08 : 0);
  } else if (effectiveState === 'wave') {
    targetArmRZ = -2.45 + Math.sin(elapsed * 10) * 0.35;
    targetArmRX = -0.2;
    targetHeadZ = 0.08;
  } else if (effectiveState === 'bow') {
    targetBodyRotX = 0.52;
    targetHeadX = 0.24;
    targetArmRX = -0.65;
    targetArmLX = 0.2;
  } else if (effectiveState === 'sit') {
    targetBodyY = -0.24;
    targetLegLX = -1.35;
    targetLegRX = -1.35;
    targetArmLX = -0.4;
    targetArmRX = -0.4;
  } else if (effectiveState === 'cheer' || effectiveState === 'victory') {
    const hop = Math.abs(Math.sin(elapsed * 6.5)) * 0.16;
    targetBodyY = baseRideY + hop;
    targetArmLZ = 2.4 + Math.sin(elapsed * 9) * 0.25;
    targetArmRZ = -2.4 - Math.sin(elapsed * 9) * 0.25;
    targetHeadX = -0.16;
  } else if (effectiveState === 'salute') {
    targetArmRX = -1.75;
    targetArmRZ = -0.55;
    targetHeadX = -0.08;
  } else if (effectiveState === 'hammer' || effectiveState === 'chop' || effectiveState === 'mine') {
    const swing = Math.sin(elapsed * 12) * 1.15 - 0.55;
    targetArmRX = swing;
    targetBodyRotX = 0.14 + Math.max(0, Math.sin(elapsed * 12)) * 0.14;
  } else if (effectiveState === 'harvest' || effectiveState === 'feed' || effectiveState === 'pet') {
    targetBodyRotX = 0.36;
    targetArmLX = -0.65 + Math.sin(elapsed * 7) * 0.25;
    targetArmRX = -0.65 - Math.sin(elapsed * 7) * 0.25;
  } else if (effectiveState === 'light_torch') {
    targetArmRX = -1.15;
    targetBodyRotX = 0.1;
  }

  const damp = 0.3;
  rig.bodyPivot.position.x = THREE.MathUtils.lerp(rig.bodyPivot.position.x, 0, damp);
  rig.bodyPivot.position.y = THREE.MathUtils.lerp(rig.bodyPivot.position.y, targetBodyY, damp);
  rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, targetBodyRotX, damp);
  rig.headPivot.rotation.x = THREE.MathUtils.lerp(rig.headPivot.rotation.x, targetHeadX, damp);
  rig.headPivot.rotation.y = THREE.MathUtils.lerp(rig.headPivot.rotation.y, targetHeadY, damp);
  rig.headPivot.rotation.z = THREE.MathUtils.lerp(rig.headPivot.rotation.z, targetHeadZ, damp);
  rig.armL.rotation.x = THREE.MathUtils.lerp(rig.armL.rotation.x, targetArmLX, damp);
  rig.armL.rotation.z = THREE.MathUtils.lerp(rig.armL.rotation.z, targetArmLZ, damp);
  rig.armR.rotation.x = THREE.MathUtils.lerp(rig.armR.rotation.x, targetArmRX, damp);
  rig.armR.rotation.z = THREE.MathUtils.lerp(rig.armR.rotation.z, targetArmRZ, damp);
  rig.legL.rotation.x = THREE.MathUtils.lerp(rig.legL.rotation.x, targetLegLX, damp);
  rig.legL.rotation.z = THREE.MathUtils.lerp(rig.legL.rotation.z, targetLegLZ, damp);
  rig.legR.rotation.x = THREE.MathUtils.lerp(rig.legR.rotation.x, targetLegRX, damp);
  rig.legR.rotation.z = THREE.MathUtils.lerp(rig.legR.rotation.z, targetLegRZ, damp);

  // Automatic expression morph + periodic blinking
  const autoExpr: CharacterExpression =
    expressionOverride ??
    (effectiveState === 'cheer' || effectiveState === 'victory'
      ? 'happy'
      : effectiveState === 'hammer' || effectiveState === 'chop' || effectiveState === 'mine'
        ? 'angry'
        : rig.expression);
  setCharacterExpression(rig, autoExpr, elapsed);

  // Cape & Hair tail secondary motion
  const wind = Math.sin(elapsed * 3.1) * 0.08 + speedRatio * 0.42;
  if (rig.capeSegs[0]) {
    rig.capeSegs[0].rotation.x = 0.15 + wind;
  }
  if (rig.capeSegs[1]) {
    rig.capeSegs[1].rotation.x = 0.12 + Math.sin(elapsed * 4.4 - 0.8) * 0.12 + speedRatio * 0.22;
  }
  for (const hSeg of rig.hairSegs) {
    hSeg.rotation.x = 0.1 + wind * 0.8;
  }
  if (rig.auraRing) {
    rig.auraRing.rotation.z = elapsed * 1.2;
  }
}
