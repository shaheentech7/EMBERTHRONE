import * as THREE from 'three';
import { ENEMIES, HEROES, HeroId, UNITS, UnitType, EnemyType } from './config';
import { getHeroDef, getUnitDef } from './kingdomCatalog';
import { buildModularUnitGroup } from './modularModels';
import { MaterialPalette } from './materials';

export interface ArticulatedUnitVisual {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  catapultArm?: THREE.Object3D;
  wheelL?: THREE.Object3D;
  wheelR?: THREE.Object3D;
  burrowMound?: THREE.Object3D;
  selectionRing?: THREE.Mesh;
  auraRing?: THREE.Mesh;
  hpBarFill: THREE.Mesh;
  hpBarBg: THREE.Mesh;
  hitFlashTimer: number;
}

function makePart(geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function createFriendlyUnitVisual(type: UnitType, mats: MaterialPalette): ArticulatedUnitVisual {
  const cfg = UNITS[type];
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(type === 'catapult' ? 0.78 : type === 'cavalry' ? 0.62 : 0.4, 12),
    mats.contactShadow,
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  root.add(shadow);

  const accentMat = new THREE.MeshStandardMaterial({
    color: cfg.accentColor,
    roughness: 0.72,
    metalness: 0.08,
    flatShading: true,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6bfa0, roughness: 0.8, flatShading: true });

  const hpBg = new THREE.Mesh(
    new THREE.PlaneGeometry(0.7, 0.09),
    new THREE.MeshBasicMaterial({ color: 0x1b1410, side: THREE.DoubleSide }),
  );
  hpBg.position.set(0, type === 'catapult' ? 1.55 : type === 'cavalry' ? 1.85 : 1.45, 0);
  hpBg.rotation.x = -Math.PI / 4;
  root.add(hpBg);

  const hpFill = new THREE.Mesh(
    new THREE.PlaneGeometry(0.66, 0.06),
    new THREE.MeshBasicMaterial({ color: 0x52c462, side: THREE.DoubleSide }),
  );
  hpFill.position.set(0, type === 'catapult' ? 1.55 : type === 'cavalry' ? 1.85 : 1.45, 0.01);
  hpFill.rotation.x = -Math.PI / 4;
  root.add(hpFill);

  const dummy = new THREE.Group();

  const coreUnitTypes = new Set(['swordsman', 'shieldman', 'archer', 'cavalry', 'catapult', 'scout', 'saboteur']);
  if (!coreUnitTypes.has(type)) {
    const def = getUnitDef(type);
    const mod = buildModularUnitGroup(
      def?.modelRecipe ?? {
        archetype: 'infantry',
        style: 'Stone',
        primaryColor: 0x6b7b8c,
        accentColor: 0xe2b144,
        weaponKind: 'sword',
        headgear: 'helm',
      },
      def?.tier ?? 1,
      mats,
    );
    root.remove(bodyGroup);
    root.add(mod.bodyGroup);
    return {
      root,
      bodyGroup: mod.bodyGroup,
      leftLeg: mod.leftLeg,
      rightLeg: mod.rightLeg,
      leftArm: mod.leftArm,
      rightArm: mod.rightArm,
      wheelL: mod.wheelL,
      wheelR: mod.wheelR,
      hpBarFill: hpFill,
      hpBarBg: hpBg,
      hitFlashTimer: 0,
    };
  }

  if (type === 'catapult') {
    bodyGroup.add(makePart(new THREE.BoxGeometry(0.95, 0.22, 1.35), mats.woodDark, 0, 0.34, 0));
    bodyGroup.add(makePart(new THREE.BoxGeometry(0.14, 0.65, 0.16), mats.wood, -0.36, 0.68, 0.1));
    bodyGroup.add(makePart(new THREE.BoxGeometry(0.14, 0.65, 0.16), mats.wood, 0.36, 0.68, 0.1));
    bodyGroup.add(makePart(new THREE.BoxGeometry(0.86, 0.14, 0.14), mats.wood, 0, 0.96, 0.1));

    const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.12, 10);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelL = makePart(wheelGeo, mats.wood, -0.54, 0.28, 0.38);
    const wheelR = makePart(wheelGeo, mats.wood, 0.54, 0.28, 0.38);
    const wheelBL = makePart(wheelGeo, mats.wood, -0.54, 0.28, -0.4);
    const wheelBR = makePart(wheelGeo, mats.wood, 0.54, 0.28, -0.4);
    bodyGroup.add(wheelL, wheelR, wheelBL, wheelBR);

    const catapultArm = new THREE.Group();
    catapultArm.position.set(0, 0.45, 0.2);
    catapultArm.add(makePart(new THREE.BoxGeometry(0.14, 0.14, 1.15), mats.wood, 0, 0.32, -0.42));
    catapultArm.add(makePart(new THREE.BoxGeometry(0.38, 0.14, 0.38), mats.iron, 0, 0.38, -0.96));
    catapultArm.add(makePart(new THREE.DodecahedronGeometry(0.2, 0), mats.stone, 0, 0.54, -0.96));
    catapultArm.rotation.x = 0.35;
    bodyGroup.add(catapultArm);

    return {
      root,
      bodyGroup,
      leftLeg: dummy,
      rightLeg: dummy,
      leftArm: dummy,
      rightArm: dummy,
      catapultArm,
      wheelL,
      wheelR,
      hpBarFill: hpFill,
      hpBarBg: hpBg,
      hitFlashTimer: 0,
    };
  }

  if (type === 'cavalry') {
    const horseMat = new THREE.MeshStandardMaterial({ color: 0x804b27, roughness: 0.78, flatShading: true });
    // Armored warhorse body + neck + head + tail
    bodyGroup.add(makePart(new THREE.BoxGeometry(0.42, 0.42, 0.96), horseMat, 0, 0.62, 0));
    bodyGroup.add(makePart(new THREE.BoxGeometry(0.46, 0.22, 0.44), mats.iron, 0, 0.66, 0.26)); // barding
    bodyGroup.add(makePart(new THREE.BoxGeometry(0.24, 0.42, 0.26), horseMat, 0, 0.9, 0.44));
    bodyGroup.add(makePart(new THREE.BoxGeometry(0.22, 0.2, 0.36), horseMat, 0, 1.06, 0.62));
    const tail = makePart(new THREE.ConeGeometry(0.08, 0.42, 5), mats.woodDark, 0, 0.6, -0.58);
    tail.rotation.x = -0.9;
    bodyGroup.add(tail);

    const hLegGeo = new THREE.BoxGeometry(0.11, 0.42, 0.11);
    hLegGeo.translate(0, -0.21, 0);
    const leftLeg = makePart(hLegGeo, mats.woodDark, -0.14, 0.42, 0.34);
    const rightLeg = makePart(hLegGeo, mats.woodDark, 0.14, 0.42, 0.34);
    const backL = makePart(hLegGeo, mats.woodDark, -0.14, 0.42, -0.34);
    const backR = makePart(hLegGeo, mats.woodDark, 0.14, 0.42, -0.34);
    bodyGroup.add(leftLeg, rightLeg, backL, backR);

    // Armored rider
    bodyGroup.add(makePart(new THREE.BoxGeometry(0.36, 0.42, 0.24), accentMat, 0, 1.02, -0.02));
    bodyGroup.add(makePart(new THREE.BoxGeometry(0.22, 0.22, 0.22), skinMat, 0, 1.35, 0));
    bodyGroup.add(makePart(new THREE.CylinderGeometry(0.16, 0.18, 0.16, 8), mats.iron, 0, 1.48, 0));
    bodyGroup.add(makePart(new THREE.BoxGeometry(0.06, 0.14, 0.16), mats.gold, 0, 1.58, 0));

    const armGeo = new THREE.BoxGeometry(0.1, 0.32, 0.1);
    armGeo.translate(0, -0.12, 0);
    const leftArm = makePart(armGeo, accentMat, -0.24, 1.18, 0);
    const rightArm = makePart(armGeo, accentMat, 0.24, 1.18, 0);
    leftArm.add(makePart(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 8), mats.gold, -0.06, -0.12, 0.12)).rotation.z =
      Math.PI / 2;
    rightArm.add(makePart(new THREE.CylinderGeometry(0.035, 0.045, 1.25, 6), mats.wood, 0, -0.18, 0.42)).rotation.x =
      Math.PI / 2;
    rightArm.add(makePart(new THREE.ConeGeometry(0.07, 0.26, 4), mats.iron, 0, -0.18, 1.08)).rotation.x = Math.PI / 2;
    bodyGroup.add(leftArm, rightArm);

    return {
      root,
      bodyGroup,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      hpBarFill: hpFill,
      hpBarBg: hpBg,
      hitFlashTimer: 0,
    };
  }

  // Humanoid articulated low-poly soldier
  const torso = makePart(
    new THREE.BoxGeometry(type === 'shieldman' ? 0.46 : 0.38, 0.48, 0.26),
    accentMat,
    0,
    0.58,
    0,
  );
  bodyGroup.add(torso);

  const head = makePart(new THREE.BoxGeometry(0.25, 0.25, 0.25), skinMat, 0, 0.96, 0);
  bodyGroup.add(head);

  if (type === 'archer' || type === 'scout' || type === 'saboteur') {
    bodyGroup.add(makePart(new THREE.ConeGeometry(0.2, 0.24, 6), accentMat, 0, 1.14, 0));
  } else {
    bodyGroup.add(makePart(new THREE.CylinderGeometry(0.17, 0.19, 0.16, 8), mats.iron, 0, 1.08, 0));
    if (type === 'shieldman') {
      bodyGroup.add(makePart(new THREE.BoxGeometry(0.06, 0.16, 0.18), mats.gold, 0, 1.18, 0));
    }
  }

  const legGeo = new THREE.BoxGeometry(0.13, 0.34, 0.14);
  legGeo.translate(0, -0.17, 0);
  const leftLeg = makePart(legGeo, mats.woodDark, -0.1, 0.34, 0);
  const rightLeg = makePart(legGeo, mats.woodDark, 0.1, 0.34, 0);
  bodyGroup.add(leftLeg, rightLeg);

  const armGeo = new THREE.BoxGeometry(0.11, 0.36, 0.11);
  armGeo.translate(0, -0.14, 0);
  const leftArm = makePart(armGeo, accentMat, -0.26, 0.76, 0);
  const rightArm = makePart(armGeo, accentMat, 0.26, 0.76, 0);
  bodyGroup.add(leftArm, rightArm);

  if (type === 'swordsman') {
    rightArm.add(makePart(new THREE.BoxGeometry(0.05, 0.48, 0.09), mats.iron, 0, -0.26, 0.22)).rotation.x = Math.PI / 2;
    leftArm.add(makePart(new THREE.CylinderGeometry(0.19, 0.19, 0.06, 8), mats.wood, -0.06, -0.16, 0.12)).rotation.z =
      Math.PI / 2;
  } else if (type === 'shieldman') {
    // Tower shield + long spear ("spears beat cavalry, shields beat arrows")
    leftArm.add(makePart(new THREE.BoxGeometry(0.08, 0.62, 0.42), mats.iron, -0.08, -0.1, 0.16));
    rightArm.add(makePart(new THREE.CylinderGeometry(0.03, 0.03, 1.05, 6), mats.woodDark, 0, -0.2, 0.3)).rotation.x =
      Math.PI / 2;
    rightArm.add(makePart(new THREE.ConeGeometry(0.075, 0.24, 4), mats.iron, 0, -0.2, 0.85)).rotation.x = Math.PI / 2;
  } else if (type === 'archer') {
    const bow = makePart(new THREE.TorusGeometry(0.24, 0.028, 5, 10, Math.PI), mats.wood, -0.05, -0.15, 0.18);
    bow.rotation.y = Math.PI / 2;
    leftArm.add(bow);
    bodyGroup.add(makePart(new THREE.CylinderGeometry(0.06, 0.05, 0.34, 6), mats.woodDark, 0.08, 0.65, -0.18));
  } else if (type === 'scout') {
    rightArm.add(makePart(new THREE.BoxGeometry(0.04, 0.32, 0.06), mats.iron, 0, -0.22, 0.16)).rotation.x = Math.PI / 2;
    bodyGroup.add(makePart(new THREE.BoxGeometry(0.32, 0.42, 0.08), accentMat, 0, 0.58, -0.16));
  } else if (type === 'saboteur') {
    rightArm.add(makePart(new THREE.BoxGeometry(0.04, 0.28, 0.06), mats.iron, 0, -0.2, 0.15)).rotation.x = Math.PI / 2;
    leftArm.add(makePart(new THREE.OctahedronGeometry(0.1, 0), mats.emberGlow, 0, -0.25, 0.12));
  }

  return {
    root,
    bodyGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    hpBarFill: hpFill,
    hpBarBg: hpBg,
    hitFlashTimer: 0,
  };
}

export function createHeroVisual(heroId: HeroId, mats: MaterialPalette): ArticulatedUnitVisual {
  const cfg = HEROES[heroId];
  const root = new THREE.Group();
  root.userData.heroId = heroId;
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.68, 16), mats.contactShadow);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  root.add(shadow);

  const selectionRing = new THREE.Mesh(
    new THREE.RingGeometry(0.75, 0.94, 24),
    new THREE.MeshBasicMaterial({ color: 0xf7c948, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }),
  );
  selectionRing.rotation.x = -Math.PI / 2;
  selectionRing.position.y = 0.04;
  selectionRing.visible = false;
  root.add(selectionRing);

  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(cfg.abilityRadius - 0.3, cfg.abilityRadius, 36),
    new THREE.MeshBasicMaterial({
      color: heroId === 'warden' ? 0x62b4ff : 0xff702b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.45,
    }),
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.05;
  auraRing.visible = false;
  root.add(auraRing);

  const hpBg = new THREE.Mesh(
    new THREE.PlaneGeometry(1.0, 0.12),
    new THREE.MeshBasicMaterial({ color: 0x1b1410, side: THREE.DoubleSide }),
  );
  hpBg.position.set(0, 2.05, 0);
  hpBg.rotation.x = -Math.PI / 4;
  root.add(hpBg);

  const hpFill = new THREE.Mesh(
    new THREE.PlaneGeometry(0.94, 0.08),
    new THREE.MeshBasicMaterial({ color: 0xf7c948, side: THREE.DoubleSide }),
  );
  hpFill.position.set(0, 2.05, 0.01);
  hpFill.rotation.x = -Math.PI / 4;
  root.add(hpFill);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6bfa0, roughness: 0.8, flatShading: true });
  bodyGroup.scale.setScalar(1.28);

  if (heroId === 'warden') {
    const plateMat = new THREE.MeshStandardMaterial({ color: 0x4b77ad, roughness: 0.3, metalness: 0.72, flatShading: true });
    const capeMat = new THREE.MeshStandardMaterial({ color: 0x26446b, roughness: 0.75, flatShading: true });
    const runeMat = new THREE.MeshBasicMaterial({ color: 0x6ce5ff });

    bodyGroup.add(makePart(new THREE.BoxGeometry(0.5, 0.56, 0.32), plateMat, 0, 0.66, 0));
    bodyGroup.add(makePart(new THREE.BoxGeometry(0.36, 0.24, 0.06), mats.gold, 0, 0.72, 0.16));
    bodyGroup.add(makePart(new THREE.OctahedronGeometry(0.065, 0), runeMat, 0, 0.72, 0.21));
    bodyGroup.add(makePart(new THREE.BoxGeometry(0.24, 0.18, 0.24), mats.gold, -0.34, 0.92, 0));
    bodyGroup.add(makePart(new THREE.BoxGeometry(0.24, 0.18, 0.24), mats.gold, 0.34, 0.92, 0));
    bodyGroup.add(makePart(new THREE.BoxGeometry(0.42, 0.56, 0.08), capeMat, 0, 0.6, -0.2));
    bodyGroup.add(makePart(new THREE.SphereGeometry(0.18, 10, 8), skinMat, 0, 1.08, 0));
    bodyGroup.add(makePart(new THREE.BoxGeometry(0.14, 0.04, 0.05), runeMat, 0, 1.09, 0.16));
    bodyGroup.add(makePart(new THREE.CylinderGeometry(0.19, 0.22, 0.2, 10), mats.iron, 0, 1.22, 0));
    bodyGroup.add(makePart(new THREE.BoxGeometry(0.08, 0.22, 0.24), mats.gold, 0, 1.35, 0));

    const legGeo = new THREE.BoxGeometry(0.16, 0.38, 0.17);
    legGeo.translate(0, -0.19, 0);
    const leftLeg = makePart(legGeo, mats.iron, -0.12, 0.38, 0);
    const rightLeg = makePart(legGeo, mats.iron, 0.12, 0.38, 0);
    bodyGroup.add(leftLeg, rightLeg);

    const armGeo = new THREE.BoxGeometry(0.14, 0.4, 0.14);
    armGeo.translate(0, -0.15, 0);
    const leftArm = makePart(armGeo, plateMat, -0.32, 0.84, 0);
    const rightArm = makePart(armGeo, plateMat, 0.32, 0.84, 0);
    // Heavy Tower Shield with Glowing Emblem + Greatsword
    leftArm.add(makePart(new THREE.BoxGeometry(0.1, 0.72, 0.5), mats.gold, -0.09, -0.12, 0.18));
    leftArm.add(makePart(new THREE.OctahedronGeometry(0.08, 0), runeMat, -0.14, -0.12, 0.18));
    rightArm.add(makePart(new THREE.BoxGeometry(0.06, 0.68, 0.12), mats.iron, 0, -0.3, 0.28)).rotation.x = Math.PI / 2;
    bodyGroup.add(leftArm, rightArm);

    return {
      root,
      bodyGroup,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      selectionRing,
      auraRing,
      hpBarFill: hpFill,
      hpBarBg: hpBg,
      hitFlashTimer: 0,
    };
  }

  // The Emberseer (Robed Fire Mage) or modular hero
  if (heroId !== 'emberseer') {
    const hDef = getHeroDef(heroId);
    if (hDef) {
      const mod = buildModularUnitGroup(hDef.modelRecipe, 3, mats);
      root.remove(bodyGroup);
      mod.bodyGroup.scale.setScalar(1.28);
      root.add(mod.bodyGroup);
      return {
        root,
        bodyGroup: mod.bodyGroup,
        leftLeg: mod.leftLeg,
        rightLeg: mod.rightLeg,
        leftArm: mod.leftArm,
        rightArm: mod.rightArm,
        selectionRing,
        auraRing,
        hpBarFill: hpFill,
        hpBarBg: hpBg,
        hitFlashTimer: 0,
      };
    }
  }

  const robeMat = new THREE.MeshStandardMaterial({ color: 0xa83226, roughness: 0.68, flatShading: true });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x3b1815, roughness: 0.82, flatShading: true });
  bodyGroup.add(makePart(new THREE.CylinderGeometry(0.2, 0.34, 0.68, 10), robeMat, 0, 0.46, 0));
  bodyGroup.add(makePart(new THREE.BoxGeometry(0.42, 0.34, 0.28), trimMat, 0, 0.78, 0));
  bodyGroup.add(makePart(new THREE.SphereGeometry(0.17, 10, 8), skinMat, 0, 1.06, 0));
  bodyGroup.add(makePart(new THREE.BoxGeometry(0.04, 0.03, 0.04), mats.emberGlow, -0.055, 1.08, 0.14));
  bodyGroup.add(makePart(new THREE.BoxGeometry(0.04, 0.03, 0.04), mats.emberGlow, 0.055, 1.08, 0.14));
  bodyGroup.add(makePart(new THREE.ConeGeometry(0.26, 0.38, 8), robeMat, 0, 1.24, -0.02));
  bodyGroup.add(makePart(new THREE.CylinderGeometry(0.24, 0.26, 0.06, 8), mats.gold, 0, 0.96, -0.02));
  bodyGroup.add(makePart(new THREE.BoxGeometry(0.22, 0.12, 0.22), mats.gold, -0.28, 0.92, 0));
  bodyGroup.add(makePart(new THREE.BoxGeometry(0.22, 0.12, 0.22), mats.gold, 0.28, 0.92, 0));

  const legGeo = new THREE.BoxGeometry(0.12, 0.28, 0.12);
  legGeo.translate(0, -0.14, 0);
  const leftLeg = makePart(legGeo, trimMat, -0.1, 0.28, 0);
  const rightLeg = makePart(legGeo, trimMat, 0.1, 0.28, 0);
  bodyGroup.add(leftLeg, rightLeg);

  const armGeo = new THREE.BoxGeometry(0.12, 0.36, 0.12);
  armGeo.translate(0, -0.14, 0);
  const leftArm = makePart(armGeo, robeMat, -0.28, 0.84, 0);
  const rightArm = makePart(armGeo, robeMat, 0.28, 0.84, 0);
  // Fire Staff with glowing ember orb
  rightArm.add(makePart(new THREE.CylinderGeometry(0.04, 0.04, 1.28, 6), mats.woodDark, 0, -0.05, 0.2));
  rightArm.add(makePart(new THREE.OctahedronGeometry(0.17, 1), mats.emberGlow, 0, 0.65, 0.2));
  leftArm.add(makePart(new THREE.OctahedronGeometry(0.12, 0), mats.emberGlow, 0, -0.26, 0.16));
  bodyGroup.add(leftArm, rightArm);

  return {
    root,
    bodyGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    selectionRing,
    auraRing,
    hpBarFill: hpFill,
    hpBarBg: hpBg,
    hitFlashTimer: 0,
  };
}

export function createEnemyVisual(type: EnemyType, mats: MaterialPalette): ArticulatedUnitVisual {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(type === 'troll' || type === 'sand_wyrm' ? 0.85 : type === 'sunreach_cavalry' ? 0.62 : 0.42, 10),
    mats.contactShadow,
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  root.add(shadow);

  const hpBg = new THREE.Mesh(
    new THREE.PlaneGeometry(0.7, 0.09),
    new THREE.MeshBasicMaterial({ color: 0x1b1410, side: THREE.DoubleSide }),
  );
  hpBg.position.set(0, 1.35, 0);
  hpBg.rotation.x = -Math.PI / 4;
  root.add(hpBg);

  const hpFill = new THREE.Mesh(
    new THREE.PlaneGeometry(0.66, 0.06),
    new THREE.MeshBasicMaterial({ color: 0xe04838, side: THREE.DoubleSide }),
  );
  hpFill.position.set(0, 1.35, 0.01);
  hpFill.rotation.x = -Math.PI / 4;
  root.add(hpFill);

  if (type === 'wolf' || type === 'frost_wolf') {
    const isFrost = type === 'frost_wolf';
    const furMat = new THREE.MeshStandardMaterial({
      color: isFrost ? 0xd2e6f2 : 0x525761,
      roughness: 0.82,
      flatShading: true,
    });
    const eyeMat = new THREE.MeshStandardMaterial({
      color: isFrost ? 0x7ce8ff : 0xffaa33,
      emissive: new THREE.Color(isFrost ? 0x2cb7ff : 0xff6600),
      emissiveIntensity: 1.5,
    });
    bodyGroup.add(makePart(new THREE.BoxGeometry(0.34, 0.32, 0.76), furMat, 0, 0.44, 0));
    bodyGroup.add(makePart(new THREE.BoxGeometry(0.25, 0.23, 0.36), furMat, 0, 0.58, 0.44));
    bodyGroup.add(makePart(new THREE.ConeGeometry(0.06, 0.14, 4), furMat, -0.09, 0.74, 0.36));
    bodyGroup.add(makePart(new THREE.ConeGeometry(0.06, 0.14, 4), furMat, 0.09, 0.74, 0.36));
    if (isFrost) {
      // Icy back spines
      bodyGroup.add(makePart(new THREE.ConeGeometry(0.08, 0.26, 4), eyeMat, 0, 0.7, 0.05));
      bodyGroup.add(makePart(new THREE.ConeGeometry(0.07, 0.22, 4), eyeMat, 0, 0.68, -0.2));
    }
    bodyGroup.add(makePart(new THREE.BoxGeometry(0.05, 0.05, 0.05), eyeMat, -0.07, 0.62, 0.58));
    bodyGroup.add(makePart(new THREE.BoxGeometry(0.05, 0.05, 0.05), eyeMat, 0.07, 0.62, 0.58));
    const tail = makePart(new THREE.ConeGeometry(0.07, 0.36, 5), furMat, 0, 0.48, -0.45);
    tail.rotation.x = -1.1;
    bodyGroup.add(tail);

    const legGeo = new THREE.BoxGeometry(0.09, 0.32, 0.09);
    legGeo.translate(0, -0.16, 0);
    const leftLeg = makePart(legGeo, furMat, -0.12, 0.32, 0.24);
    const rightLeg = makePart(legGeo, furMat, 0.12, 0.32, 0.24);
    const leftArm = makePart(legGeo, furMat, -0.12, 0.32, -0.24);
    const rightArm = makePart(legGeo, furMat, 0.12, 0.32, -0.24);
    bodyGroup.add(leftLeg, rightLeg, leftArm, rightArm);

    return {
      root,
      bodyGroup,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      hpBarFill: hpFill,
      hpBarBg: hpBg,
      hitFlashTimer: 0,
    };
  }

  if (type === 'sand_wyrm') {
    const carapaceMat = new THREE.MeshStandardMaterial({ color: 0xc28a46, roughness: 0.65, flatShading: true });
    const underMat = new THREE.MeshStandardMaterial({ color: 0x7d4c24, roughness: 0.85, flatShading: true });
    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0xff6e2b,
      emissive: new THREE.Color(0xff4200),
      emissiveIntensity: 1.6,
    });
    hpBg.position.y = 2.45;
    hpFill.position.y = 2.45;

    // Towering segmented Sand Wyrm coils
    bodyGroup.add(makePart(new THREE.CylinderGeometry(0.45, 0.55, 1.35, 8), carapaceMat, 0, 0.8, 0));
    bodyGroup.add(makePart(new THREE.CylinderGeometry(0.36, 0.44, 0.85, 8), underMat, 0, 1.65, 0.14));
    bodyGroup.add(makePart(new THREE.BoxGeometry(0.58, 0.44, 0.62), carapaceMat, 0, 2.02, 0.26));
    bodyGroup.add(makePart(new THREE.ConeGeometry(0.11, 0.42, 4), mats.stone, -0.22, 1.98, 0.65)).rotation.x = Math.PI / 2;
    bodyGroup.add(makePart(new THREE.ConeGeometry(0.11, 0.42, 4), mats.stone, 0.22, 1.98, 0.65)).rotation.x = Math.PI / 2;
    bodyGroup.add(makePart(new THREE.BoxGeometry(0.09, 0.09, 0.08), eyeMat, -0.18, 2.1, 0.52));
    bodyGroup.add(makePart(new THREE.BoxGeometry(0.09, 0.09, 0.08), eyeMat, 0.18, 2.1, 0.52));
    bodyGroup.add(makePart(new THREE.DodecahedronGeometry(0.44, 0), carapaceMat, 0, 0.45, -0.68));
    bodyGroup.add(makePart(new THREE.DodecahedronGeometry(0.34, 0), underMat, 0, 0.35, -1.2));

    // Dirt burrow mound visible when burrowed underground
    const burrowMound = new THREE.Group();
    const mound1 = makePart(new THREE.ConeGeometry(0.95, 0.55, 7), mats.thatch, 0, 0.26, 0);
    const mound2 = makePart(new THREE.DodecahedronGeometry(0.42, 0), mats.soil, 0.3, 0.22, 0.2);
    burrowMound.add(mound1, mound2);
    burrowMound.visible = false;
    root.add(burrowMound);

    const dummy = new THREE.Group();
    return {
      root,
      bodyGroup,
      leftLeg: dummy,
      rightLeg: dummy,
      leftArm: dummy,
      rightArm: dummy,
      burrowMound,
      hpBarFill: hpFill,
      hpBarBg: hpBg,
      hitFlashTimer: 0,
    };
  }

  if (type === 'troll') {
    const rockSkin = new THREE.MeshStandardMaterial({ color: 0x6c736b, roughness: 0.92, flatShading: true });
    const mossMat = new THREE.MeshStandardMaterial({ color: 0x4f7344, roughness: 0.9, flatShading: true });
    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0xffb338,
      emissive: new THREE.Color(0xff6a00),
      emissiveIntensity: 1.6,
    });
    hpBg.position.y = 2.65;
    hpFill.position.y = 2.65;

    bodyGroup.add(makePart(new THREE.DodecahedronGeometry(0.68, 0), rockSkin, 0, 1.15, 0));
    bodyGroup.add(makePart(new THREE.DodecahedronGeometry(0.42, 0), mossMat, -0.52, 1.48, -0.06));
    bodyGroup.add(makePart(new THREE.DodecahedronGeometry(0.42, 0), mossMat, 0.52, 1.48, -0.06));
    bodyGroup.add(makePart(new THREE.BoxGeometry(0.48, 0.44, 0.46), rockSkin, 0, 1.88, 0.14));
    bodyGroup.add(makePart(new THREE.BoxGeometry(0.08, 0.08, 0.06), eyeMat, -0.12, 1.92, 0.36));
    bodyGroup.add(makePart(new THREE.BoxGeometry(0.08, 0.08, 0.06), eyeMat, 0.12, 1.92, 0.36));
    bodyGroup.add(makePart(new THREE.ConeGeometry(0.09, 0.3, 5), mats.stoneDark, -0.22, 2.15, 0.1));
    bodyGroup.add(makePart(new THREE.ConeGeometry(0.09, 0.3, 5), mats.stoneDark, 0.22, 2.15, 0.1));

    const legGeo = new THREE.BoxGeometry(0.28, 0.62, 0.3);
    legGeo.translate(0, -0.31, 0);
    const leftLeg = makePart(legGeo, rockSkin, -0.28, 0.64, 0);
    const rightLeg = makePart(legGeo, rockSkin, 0.28, 0.64, 0);
    bodyGroup.add(leftLeg, rightLeg);

    const armGeo = new THREE.BoxGeometry(0.24, 0.78, 0.24);
    armGeo.translate(0, -0.34, 0);
    const leftArm = makePart(armGeo, rockSkin, -0.72, 1.44, 0);
    const rightArm = makePart(armGeo, rockSkin, 0.72, 1.44, 0);
    const club = makePart(new THREE.CylinderGeometry(0.16, 0.08, 1.15, 6), mats.woodDark, 0, -0.62, 0.36);
    club.rotation.x = Math.PI / 2;
    rightArm.add(club);
    bodyGroup.add(leftArm, rightArm);

    return {
      root,
      bodyGroup,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      hpBarFill: hpFill,
      hpBarBg: hpBg,
      hitFlashTimer: 0,
    };
  }

  if (type === 'sunreach_cavalry') {
    const camelHorseMat = new THREE.MeshStandardMaterial({ color: 0xc2955d, roughness: 0.8, flatShading: true });
    const bronzeMat = new THREE.MeshStandardMaterial({ color: 0xc48b3b, roughness: 0.4, metalness: 0.6, flatShading: true });
    const silkMat = new THREE.MeshStandardMaterial({ color: 0xb83728, roughness: 0.75, flatShading: true });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xd4a47e, roughness: 0.8, flatShading: true });
    hpBg.position.y = 1.85;
    hpFill.position.y = 1.85;

    bodyGroup.add(makePart(new THREE.BoxGeometry(0.4, 0.4, 0.92), camelHorseMat, 0, 0.6, 0));
    bodyGroup.add(makePart(new THREE.BoxGeometry(0.22, 0.4, 0.24), camelHorseMat, 0, 0.88, 0.42));
    bodyGroup.add(makePart(new THREE.BoxGeometry(0.2, 0.18, 0.34), camelHorseMat, 0, 1.04, 0.6));

    const hLegGeo = new THREE.BoxGeometry(0.1, 0.4, 0.1);
    hLegGeo.translate(0, -0.2, 0);
    const leftLeg = makePart(hLegGeo, camelHorseMat, -0.14, 0.4, 0.32);
    const rightLeg = makePart(hLegGeo, camelHorseMat, 0.14, 0.4, 0.32);
    bodyGroup.add(leftLeg, rightLeg);
    bodyGroup.add(makePart(hLegGeo, camelHorseMat, -0.14, 0.4, -0.32));
    bodyGroup.add(makePart(hLegGeo, camelHorseMat, 0.14, 0.4, -0.32));

    bodyGroup.add(makePart(new THREE.BoxGeometry(0.36, 0.42, 0.24), silkMat, 0, 1.0, -0.02));
    bodyGroup.add(makePart(new THREE.BoxGeometry(0.22, 0.22, 0.22), skinMat, 0, 1.32, 0));
    bodyGroup.add(makePart(new THREE.CylinderGeometry(0.18, 0.2, 0.16, 8), mats.gold, 0, 1.46, 0));

    const armGeo = new THREE.BoxGeometry(0.1, 0.32, 0.1);
    armGeo.translate(0, -0.12, 0);
    const leftArm = makePart(armGeo, bronzeMat, -0.24, 1.15, 0);
    const rightArm = makePart(armGeo, bronzeMat, 0.24, 1.15, 0);
    rightArm.add(makePart(new THREE.BoxGeometry(0.06, 0.56, 0.12), mats.iron, 0, -0.25, 0.22)).rotation.x = Math.PI / 2;
    bodyGroup.add(leftArm, rightArm);

    return {
      root,
      bodyGroup,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      hpBarFill: hpFill,
      hpBarBg: hpBg,
      hitFlashTimer: 0,
    };
  }

  if (type === 'iron_guard' || type === 'sunreach_guard' || type === 'sunreach_archer') {
    const isSun = type === 'sunreach_guard' || type === 'sunreach_archer';
    const armorMat = new THREE.MeshStandardMaterial({
      color: isSun ? 0xc28a3a : 0x566475,
      roughness: 0.42,
      metalness: isSun ? 0.55 : 0.78,
      flatShading: true,
    });
    const cloakMat = new THREE.MeshStandardMaterial({
      color: isSun ? 0xa83226 : 0x2a4a72,
      roughness: 0.78,
      flatShading: true,
    });
    const skinMat = new THREE.MeshStandardMaterial({ color: isSun ? 0xd9ab84 : 0xdec0a4, roughness: 0.8, flatShading: true });
    hpBg.position.y = 1.55;
    hpFill.position.y = 1.55;

    bodyGroup.add(makePart(new THREE.BoxGeometry(0.42, 0.5, 0.28), armorMat, 0, 0.58, 0));
    bodyGroup.add(makePart(new THREE.BoxGeometry(0.36, 0.44, 0.08), cloakMat, 0, 0.56, -0.17));
    bodyGroup.add(makePart(new THREE.BoxGeometry(0.24, 0.24, 0.24), skinMat, 0, 0.96, 0));
    bodyGroup.add(
      makePart(
        new THREE.CylinderGeometry(isSun ? 0.19 : 0.16, 0.2, 0.2, 8),
        isSun ? mats.plaster : armorMat,
        0,
        1.1,
        0,
      ),
    );
    bodyGroup.add(makePart(new THREE.BoxGeometry(0.06, 0.16, 0.2), cloakMat, 0, 1.22, 0));

    const legGeo = new THREE.BoxGeometry(0.13, 0.34, 0.14);
    legGeo.translate(0, -0.17, 0);
    const leftLeg = makePart(legGeo, armorMat, -0.1, 0.34, 0);
    const rightLeg = makePart(legGeo, armorMat, 0.1, 0.34, 0);
    bodyGroup.add(leftLeg, rightLeg);

    const armGeo = new THREE.BoxGeometry(0.11, 0.36, 0.11);
    armGeo.translate(0, -0.14, 0);
    const leftArm = makePart(armGeo, armorMat, -0.27, 0.76, 0);
    const rightArm = makePart(armGeo, armorMat, 0.27, 0.76, 0);

    if (type === 'sunreach_archer') {
      const bow = makePart(new THREE.TorusGeometry(0.22, 0.025, 5, 10, Math.PI), mats.wood, -0.05, -0.15, 0.16);
      bow.rotation.y = Math.PI / 2;
      leftArm.add(bow);
    } else {
      leftArm.add(makePart(new THREE.BoxGeometry(0.07, 0.52, 0.34), cloakMat, -0.07, -0.12, 0.15));
      rightArm.add(makePart(new THREE.CylinderGeometry(0.03, 0.03, 0.95, 6), mats.woodDark, 0, -0.25, 0.28)).rotation.x =
        Math.PI / 2;
      rightArm.add(makePart(new THREE.ConeGeometry(0.07, 0.22, 4), mats.iron, 0, -0.25, 0.8)).rotation.x = Math.PI / 2;
    }
    bodyGroup.add(leftArm, rightArm);

    return {
      root,
      bodyGroup,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      hpBarFill: hpFill,
      hpBarBg: hpBg,
      hitFlashTimer: 0,
    };
  }

  // Blight Goblin
  const gobSkin = new THREE.MeshStandardMaterial({ color: 0x678544, roughness: 0.82, flatShading: true });
  const ragMat = new THREE.MeshStandardMaterial({ color: 0x543828, roughness: 0.9, flatShading: true });

  bodyGroup.add(makePart(new THREE.BoxGeometry(0.32, 0.38, 0.22), ragMat, 0, 0.48, 0));
  bodyGroup.add(makePart(new THREE.BoxGeometry(0.24, 0.22, 0.24), gobSkin, 0, 0.78, 0.04));
  const earL = makePart(new THREE.ConeGeometry(0.05, 0.2, 4), gobSkin, -0.18, 0.8, 0.02);
  earL.rotation.z = 1.2;
  const earR = makePart(new THREE.ConeGeometry(0.05, 0.2, 4), gobSkin, 0.18, 0.8, 0.02);
  earR.rotation.z = -1.2;
  bodyGroup.add(earL, earR);

  const legGeo = new THREE.BoxGeometry(0.1, 0.28, 0.1);
  legGeo.translate(0, -0.14, 0);
  const leftLeg = makePart(legGeo, gobSkin, -0.09, 0.28, 0);
  const rightLeg = makePart(legGeo, gobSkin, 0.09, 0.28, 0);
  bodyGroup.add(leftLeg, rightLeg);

  const armGeo = new THREE.BoxGeometry(0.09, 0.3, 0.09);
  armGeo.translate(0, -0.12, 0);
  const leftArm = makePart(armGeo, gobSkin, -0.22, 0.62, 0);
  const rightArm = makePart(armGeo, gobSkin, 0.22, 0.62, 0);
  rightArm.add(makePart(new THREE.CylinderGeometry(0.06, 0.03, 0.38, 6), mats.woodDark, 0, -0.22, 0.16)).rotation.x =
    Math.PI / 2;
  bodyGroup.add(leftArm, rightArm);

  return {
    root,
    bodyGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    hpBarFill: hpFill,
    hpBarBg: hpBg,
    hitFlashTimer: 0,
  };
}

export function animateUnitVisual(
  vis: ArticulatedUnitVisual,
  state: 'idle' | 'moving' | 'attacking' | 'dying',
  hp: number,
  maxHp: number,
  elapsed: number,
  seed: number,
  attackCooldown: number,
  deathTimer = 0,
  burrowed = false,
): void {
  const ratio = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
  vis.hpBarFill.scale.x = Math.max(0.01, ratio);
  vis.hpBarFill.position.x = -(1 - ratio) * 0.33;
  const showHp = ratio < 0.99 && state !== 'dying';
  vis.hpBarBg.visible = showHp;
  vis.hpBarFill.visible = showHp;

  if (vis.burrowMound) {
    vis.burrowMound.visible = burrowed && state !== 'dying';
    vis.bodyGroup.visible = !burrowed || state === 'dying';
    if (burrowed && state !== 'dying') {
      const rumble = 1 + Math.sin(elapsed * 14) * 0.08;
      vis.burrowMound.scale.set(rumble, 1, rumble);
      return;
    }
  }

  if (state === 'dying') {
    const t = Math.min(1, deathTimer / 0.4);
    vis.bodyGroup.rotation.x = t * (Math.PI / 2);
    vis.bodyGroup.position.y = -t * 0.15;
    return;
  }

  vis.bodyGroup.rotation.x = 0;

  if (state === 'moving') {
    const stride = Math.sin(elapsed * 11 + seed);
    vis.leftLeg.rotation.x = stride * 0.65;
    vis.rightLeg.rotation.x = -stride * 0.65;
    vis.leftArm.rotation.x = -stride * 0.5;
    vis.rightArm.rotation.x = stride * 0.5;
    vis.bodyGroup.position.y = Math.abs(stride) * 0.06;
    if (vis.wheelL && vis.wheelR) {
      vis.wheelL.rotation.x += 0.08;
      vis.wheelR.rotation.x += 0.08;
    }
  } else if (state === 'attacking') {
    const swing = Math.sin(attackCooldown * 8.5);
    vis.rightArm.rotation.x = -0.9 + swing * 0.85;
    vis.leftArm.rotation.x = -0.35;
    vis.leftLeg.rotation.x = 0.15;
    vis.rightLeg.rotation.x = -0.15;
    vis.bodyGroup.position.y = 0;
    if (vis.catapultArm) {
      vis.catapultArm.rotation.x = attackCooldown > 2.2 ? -0.55 : 0.35;
    }
  } else {
    const breath = Math.sin(elapsed * 2.4 + seed);
    vis.leftLeg.rotation.x = 0;
    vis.rightLeg.rotation.x = 0;
    vis.leftArm.rotation.x = breath * 0.05;
    vis.rightArm.rotation.x = -breath * 0.05;
    vis.bodyGroup.position.y = breath * 0.02;
  }
}

export function getEnemyMaxHp(type: EnemyType, wave: number): number {
  return Math.round(ENEMIES[type].hp * (1 + (wave - 1) * 0.15));
}
