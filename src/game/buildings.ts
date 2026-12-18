import * as THREE from 'three';
import { BUILDINGS } from './config';
import { getBuildingDef } from './kingdomCatalog';
import { buildModularBuildingLOD } from './modularModels';
import { MaterialPalette } from './materials';
import { BuildingInstance, WallNeighbors } from './rules';

export interface BuildingVisual {
  root: THREE.Group;
  modelGroup: THREE.Group;
  scaffoldGroup: THREE.Group;
  rubbleGroup: THREE.Group;
  millBlades?: THREE.Object3D;
  craneArm?: THREE.Object3D;
  worker?: THREE.Object3D;
  flag?: THREE.Object3D;
  crops?: THREE.Object3D[];
  fireMeshes: THREE.Object3D[];
  chimneyOffset?: THREE.Vector3;
  visualKey: string;
}

function addBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  cast = true,
  receive = true,
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = receive;
  parent.add(m);
  return m;
}

function addCyl(
  parent: THREE.Object3D,
  rt: number,
  rb: number,
  h: number,
  seg: number,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  cast = true,
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function addPitchedRoof(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  rotY = 0,
): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0);
  shape.lineTo(w / 2, 0);
  shape.lineTo(0, h);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: d,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -d / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.rotation.y = rotY;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addBannerFlag(
  parent: THREE.Object3D,
  mats: MaterialPalette,
  x: number,
  y: number,
  z: number,
  poleH = 1.6,
  colorHex?: number,
): THREE.Object3D {
  addCyl(parent, 0.04, 0.05, poleH, 6, mats.woodDark, x, y + poleH / 2, z);
  addCyl(parent, 0.07, 0.07, 0.08, 8, mats.gold, x, y + poleH + 0.04, z);

  const flagMat = colorHex
    ? new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.78, side: THREE.DoubleSide })
    : mats.bannerCloth;
  const flagGeo = new THREE.PlaneGeometry(0.65, 0.36, 4, 1);
  flagGeo.translate(0.325, 0, 0);
  const flag = new THREE.Mesh(flagGeo, flagMat);
  flag.position.set(x, y + poleH - 0.22, z);
  flag.castShadow = true;
  parent.add(flag);
  return flag;
}

function buildScaffold(sizeWorld: number, height: number, mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const half = sizeWorld * 0.44;
  const corners = [
    [-half, -half],
    [half, -half],
    [-half, half],
    [half, half],
  ];
  for (const [cx, cz] of corners) {
    addCyl(g, 0.06, 0.07, height, 6, mats.scaffoldWood, cx, height / 2, cz);
  }
  for (let h = 0.75; h < height; h += 0.9) {
    addBox(g, sizeWorld * 0.9, 0.07, 0.07, mats.scaffoldWood, 0, h, half);
    addBox(g, sizeWorld * 0.9, 0.07, 0.07, mats.scaffoldWood, 0, h, -half);
    addBox(g, 0.07, 0.07, sizeWorld * 0.9, mats.scaffoldWood, half, h, 0);
    addBox(g, 0.07, 0.07, sizeWorld * 0.9, mats.scaffoldWood, -half, h, 0);
  }
  addBox(g, sizeWorld * 0.85, 0.08, 0.4, mats.wood, 0, height * 0.55, half * 0.8);
  return g;
}

function buildRubble(sizeWorld: number, mats: MaterialPalette): { group: THREE.Group; fireMeshes: THREE.Object3D[] } {
  const g = new THREE.Group();
  const fireMeshes: THREE.Object3D[] = [];
  addBox(g, sizeWorld * 0.82, 0.16, sizeWorld * 0.82, mats.rubbleChar, 0, 0.08, 0, false, true);
  const count = Math.max(5, Math.round(sizeWorld * 2));
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + 0.4;
    const r = (0.15 + (i % 3) * 0.12) * sizeWorld;
    const b = addBox(
      g,
      0.35 + (i % 3) * 0.18,
      0.22 + (i % 2) * 0.18,
      0.32 + (i % 2) * 0.16,
      i % 2 === 0 ? mats.stoneDark : mats.rubbleChar,
      Math.cos(a) * r,
      0.22,
      Math.sin(a) * r,
    );
    b.rotation.set(i * 0.4, i * 0.9, i * 0.3);
  }
  const ember = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), mats.emberGlow);
  ember.position.set(0, 0.28, 0);
  g.add(ember);
  fireMeshes.push(ember);
  return { group: g, fireMeshes };
}

export interface BuildingCosmeticsOpts {
  buildingSkin?: string | null;
  wallSkin?: string | null;
  banner?: string | null;
}

export function createBuildingVisual(
  b: BuildingInstance,
  mats: MaterialPalette,
  wallNeighbors?: WallNeighbors,
  cosmetics?: BuildingCosmeticsOpts,
): BuildingVisual {
  const cfg = BUILDINGS[b.type];
  const sizeWorld = cfg.size * 2.0; // TILE_SIZE = 2.0
  const root = new THREE.Group();
  root.userData.buildingId = b.id;

  // Ground contact shadow
  const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(sizeWorld * 1.15, sizeWorld * 1.15), mats.contactShadow);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.02;
  root.add(shadowPlane);

  const modelGroup = new THREE.Group();
  root.add(modelGroup);

  const bSkin = cosmetics?.buildingSkin || '';
  const wSkin = cosmetics?.wallSkin || '';
  const banSkin = cosmetics?.banner || '';

  const visual: BuildingVisual = {
    root,
    modelGroup,
    scaffoldGroup: buildScaffold(sizeWorld, b.type === 'town_hall' ? 4.2 : 2.6, mats),
    rubbleGroup: new THREE.Group(),
    fireMeshes: [],
    visualKey: `${b.type}:${b.level}:${bSkin}:${wSkin}:${banSkin}:${wallNeighbors ? JSON.stringify(wallNeighbors) : ''}`,
  };

  const rubble = buildRubble(sizeWorld, mats);
  visual.rubbleGroup = rubble.group;
  visual.fireMeshes.push(...rubble.fireMeshes);
  root.add(visual.scaffoldGroup);
  root.add(visual.rubbleGroup);

  const lvl = b.level;
  const g = modelGroup;

  switch (b.type) {
    case 'town_hall': {
      // Stone plaza plinth (Lv 4 Castle gets a grand wider courtyard & battlements)
      const isCastle = lvl >= 4;
      const isEclipseSkin = bSkin === 'skin_eclipse_bastion';
      const isCrimsonSkin = bSkin === 'skin_crimson_citadel';
      const isSandSkin = bSkin === 'skin_gilded_hall';
      const wallSkinMat = isEclipseSkin
        ? new THREE.MeshStandardMaterial({ color: 0x2a1c22, roughness: 0.72, flatShading: true })
        : isSandSkin
          ? new THREE.MeshStandardMaterial({ color: 0xd9be8c, roughness: 0.84, flatShading: true })
          : lvl >= 2
            ? mats.stone
            : mats.plaster;
      const plinthMat = isEclipseSkin
        ? wallSkinMat
        : mats.stoneDark;

      addBox(g, isCastle ? 5.9 : 5.4, 0.3, isCastle ? 5.9 : 5.4, plinthMat, 0, 0.15, 0, true, true);
      addBox(g, isCastle ? 5.2 : 4.7, 0.24, isCastle ? 5.2 : 4.7, isEclipseSkin ? mats.gold : mats.stone, 0, 0.38, 0, true, true);

      // Main keep body scales with level
      const hallW = 3.2 + (lvl - 1) * 0.38;
      const hallH = 1.8 + (lvl - 1) * 0.58;
      const hallD = 2.8 + (lvl - 1) * 0.34;
      addBox(g, hallW, hallH, hallD, wallSkinMat, 0, 0.45 + hallH / 2, 0);

      // Timber framing & porch
      addBox(g, hallW + 0.12, 0.18, hallD + 0.12, isCrimsonSkin || isEclipseSkin ? mats.gold : mats.woodDark, 0, 0.45 + hallH, 0);
      for (const sx of [-hallW / 2 - 0.02, hallW / 2 + 0.02]) {
        for (const sz of [-hallD / 2 - 0.02, hallD / 2 + 0.02]) {
          addBox(g, 0.24, hallH, 0.24, isEclipseSkin ? mats.gold : mats.woodDark, sx, 0.45 + hallH / 2, sz);
        }
      }
      addBox(g, hallW + 0.06, 0.14, hallD + 0.06, mats.woodDark, 0, 1.38, 0);
      addBox(g, isCastle ? 1.65 : 1.3, isCastle ? 1.25 : 0.95, 0.85, isCastle ? mats.stoneDark : mats.wood, 0, 1.0, hallD / 2 + 0.28);
      addPitchedRoof(g, isCastle ? 1.85 : 1.55, 0.56, 0.95, isCrimsonSkin || isEclipseSkin ? mats.roofRed : isCastle ? mats.roofBlue : mats.woodDark, 0, isCastle ? 1.62 : 1.38, hallD / 2 + 0.28);
      addBox(g, 0.72, 0.96, 0.14, mats.woodDark, 0, 0.92, hallD / 2 + 0.72);
      // Glowing arched windows
      for (const sx of [-1.05, 1.05]) {
        addBox(g, 0.42, 0.52, 0.1, isEclipseSkin ? mats.emberGlow : mats.windowGlow, sx, 1.25, hallD / 2 + 0.04);
        addBox(g, 0.42, 0.52, 0.1, isEclipseSkin ? mats.emberGlow : mats.windowGlow, sx, 1.25, -hallD / 2 - 0.04);
        if (isCastle) {
          addBox(g, 0.4, 0.5, 0.1, isEclipseSkin ? mats.emberGlow : mats.windowGlow, sx, 2.35, hallD / 2 + 0.04);
        }
      }

      // Main pitched roof
      const roofMat = isEclipseSkin
        ? mats.roofSlate
        : isCrimsonSkin
          ? mats.roofRed
          : isSandSkin
            ? mats.gold
            : lvl === 1
              ? mats.roofRed
              : lvl === 2
                ? mats.roofBlue
                : isCastle
                  ? mats.roofRed
                  : mats.roofSlate;
      addPitchedRoof(g, hallW + 0.45, 1.45, hallD + 0.35, roofMat, 0, 0.52 + hallH, 0);

      // Chimney
      addBox(g, 0.48, 1.4, 0.48, mats.stoneDark, -hallW * 0.34, 0.52 + hallH + 0.55, -0.5);
      visual.chimneyOffset = new THREE.Vector3(-hallW * 0.34, 0.52 + hallH + 1.35, -0.5);

      if (lvl >= 2) {
        // Bell turret / clock tower on Lv2+
        const turretH = isCastle ? 2.15 : 1.65;
        addBox(g, isCastle ? 1.35 : 1.15, turretH, isCastle ? 1.35 : 1.15, wallSkinMat, 0, 0.52 + hallH + turretH * 0.5, -0.1);
        addCyl(g, 0, isCastle ? 1.08 : 0.92, isCastle ? 1.35 : 1.15, 4, roofMat, 0, 0.52 + hallH + turretH + 0.55, -0.1).rotation.y = Math.PI / 4;
        addCyl(g, 0.18, 0.24, 0.26, 8, mats.gold, 0, 0.52 + hallH + 1.35, 0.58);
      }

      if (lvl >= 3 || isEclipseSkin) {
        // Corner stone bastions + gilded spire + braziers
        const towerSpanX = isCastle ? 2.32 : 2.05;
        const towerSpanZ = isCastle ? 2.12 : 1.85;
        const towerH = isCastle ? 3.45 : 2.8;
        if (lvl >= 3) {
          for (const [cx, cz] of [
            [-towerSpanX, -towerSpanZ],
            [towerSpanX, -towerSpanZ],
            [-towerSpanX, towerSpanZ],
            [towerSpanX, towerSpanZ],
          ]) {
            addCyl(g, isCastle ? 0.54 : 0.48, isCastle ? 0.62 : 0.54, towerH, 8, wallSkinMat, cx, 0.45 + towerH / 2, cz);
            addCyl(g, 0, isCastle ? 0.68 : 0.6, 1.0, 8, roofMat, cx, 0.45 + towerH + 0.5, cz);
            addCyl(g, 0.08, 0.08, 0.28, 6, mats.gold, cx, 0.45 + towerH + 1.1, cz);
          }
        }
        // Entrance torches
        for (const tx of [-1.05, 1.05]) {
          addCyl(g, 0.14, 0.09, 0.78, 6, mats.iron, tx, 0.78, hallD / 2 + 0.8);
          const ember = new THREE.Mesh(new THREE.OctahedronGeometry(isEclipseSkin ? 0.25 : 0.18, 0), mats.emberGlow);
          ember.position.set(tx, 1.24, hallD / 2 + 0.8);
          g.add(ember);
          visual.fireMeshes.push(ember);
        }
      }

      const bannerHex =
        banSkin === 'banner_eclipse_flame'
          ? 0xff5a1f
          : banSkin === 'banner_dragon_crest'
            ? 0xe05a2b
            : isEclipseSkin
              ? 0xff6f2c
              : undefined;

      if (isCastle) {
        addBannerFlag(g, mats, -2.32, 4.7, 2.12, 1.25, bannerHex ?? 0xe5b23b);
        addBannerFlag(g, mats, 2.32, 4.7, 2.12, 1.25, bannerHex ?? 0xe5b23b);
        addBox(g, 4.2, 0.38, 0.25, plinthMat, 0, 0.68, 2.48);
      }

      visual.flag = addBannerFlag(
        g,
        mats,
        lvl >= 2 ? 0 : hallW * 0.3,
        lvl >= 2 ? 0.52 + hallH + (isCastle ? 3.25 : 2.6) : 0.52 + hallH + 1.1,
        lvl >= 2 ? -0.1 : 0.2,
        isCastle ? 1.85 : 1.5,
        bannerHex,
      );
      break;
    }

    case 'house': {
      addBox(g, 3.3, 0.18, 3.3, mats.stoneDark, 0, 0.09, 0, false, true);
      const bodyH = 1.2 + (lvl - 1) * 0.55;
      addBox(g, 2.4, bodyH, 2.0, mats.plaster, 0, 0.18 + bodyH / 2, 0);
      // Timber beams
      addBox(g, 2.48, 0.12, 2.08, mats.woodDark, 0, 0.18 + bodyH, 0);
      addBox(g, 0.52, 0.75, 0.1, mats.woodDark, 0, 0.56, 1.01);
      addBox(g, 0.36, 0.38, 0.08, mats.windowGlow, -0.7, 0.85, 1.01);
      addBox(g, 0.36, 0.38, 0.08, mats.windowGlow, 0.7, 0.85, 1.01);
      if (lvl >= 2) {
        addBox(g, 0.36, 0.38, 0.08, mats.windowGlow, 0, 1.48, 1.01);
      }

      const roofMat = lvl === 1 ? mats.thatch : lvl === 2 ? mats.roofRed : mats.roofBlue;
      addPitchedRoof(g, 2.75, 1.1, 2.3, roofMat, 0, 0.22 + bodyH, 0);
      addBox(g, 0.35, 0.9, 0.35, mats.stone, 0.7, 0.22 + bodyH + 0.45, -0.45);
      visual.chimneyOffset = new THREE.Vector3(0.7, 0.22 + bodyH + 0.98, -0.45);

      if (lvl === 3) {
        addBox(g, 0.9, 0.85, 0.9, mats.plaster, -1.25, 0.6, 0.15);
        addPitchedRoof(g, 1.05, 0.55, 1.05, mats.roofBlue, -1.25, 1.02, 0.15, Math.PI / 2);
      }
      break;
    }

    case 'farm': {
      // Ploughed soil plot + fence + windmill
      addBox(g, 3.6, 0.12, 3.6, mats.soil, 0, 0.06, 0, false, true);
      // Fence rails
      for (const sx of [-1.72, 1.72]) {
        addBox(g, 0.1, 0.36, 3.5, mats.wood, sx, 0.24, 0);
      }
      addBox(g, 3.5, 0.36, 0.1, mats.wood, 0, 0.24, -1.72);

      // Growing crop rows
      visual.crops = [];
      const cropMat = lvl >= 2 ? mats.cropGold : mats.cropGreen;
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 4; col++) {
          const cx = -1.15 + col * 0.42;
          const cz = -0.9 + row * 0.85;
          const stalk = addCyl(g, 0.07, 0.14, 0.42 + lvl * 0.08, 5, cropMat, cx, 0.32, cz);
          visual.crops.push(stalk);
        }
      }

      // Windmill / granary tower on corner
      const towerH = 1.6 + lvl * 0.35;
      addCyl(g, 0.48, 0.65, towerH, 8, mats.plaster, 1.05, towerH / 2 + 0.1, -0.85);
      addCyl(g, 0, 0.62, 0.65, 8, lvl >= 2 ? mats.roofRed : mats.thatch, 1.05, towerH + 0.42, -0.85);

      const hub = new THREE.Group();
      hub.position.set(1.05, towerH - 0.15, -0.28);
      addCyl(hub, 0.1, 0.1, 0.25, 8, mats.woodDark, 0, 0, 0).rotation.x = Math.PI / 2;
      for (let i = 0; i < 4; i++) {
        const arm = new THREE.Group();
        arm.rotation.z = (i * Math.PI) / 2;
        addBox(arm, 0.08, 1.05, 0.05, mats.woodDark, 0, 0.52, 0.04);
        addBox(arm, 0.28, 0.72, 0.03, mats.plaster, 0.12, 0.62, 0.05);
        hub.add(arm);
      }
      g.add(hub);
      visual.millBlades = hub;
      break;
    }

    case 'lumber_camp': {
      addBox(g, 3.6, 0.1, 3.6, mats.soil, 0, 0.05, 0, false, true);
      // Timber shed
      addBox(g, 1.7, 1.05, 1.4, mats.wood, -0.65, 0.6, -0.65);
      addPitchedRoof(g, 2.0, 0.75, 1.7, lvl >= 2 ? mats.woodDark : mats.thatch, -0.65, 1.12, -0.65);
      // Stacked log pile
      for (let i = 0; i < 3 + lvl; i++) {
        const row = Math.floor(i / 3);
        const col = i % 3;
        addCyl(g, 0.14, 0.14, 1.35, 7, mats.woodDark, 0.8 + col * 0.26 - row * 0.12, 0.22 + row * 0.24, -0.75).rotation.x =
          Math.PI / 2;
      }
      // Chopping stump + axe
      addCyl(g, 0.34, 0.4, 0.45, 8, mats.wood, 0.7, 0.28, 0.75);
      addBox(g, 0.08, 0.45, 0.08, mats.woodDark, 0.7, 0.65, 0.75).rotation.z = 0.25;
      addBox(g, 0.22, 0.14, 0.05, mats.iron, 0.78, 0.82, 0.75);

      // Animated worker walking around camp
      const worker = new THREE.Group();
      addBox(worker, 0.26, 0.36, 0.18, mats.roofRed, 0, 0.44, 0);
      addCyl(worker, 0.12, 0.12, 0.22, 8, mats.plaster, 0, 0.72, 0);
      addCyl(worker, 0.14, 0.15, 0.08, 8, mats.thatch, 0, 0.82, 0);
      addBox(worker, 0.09, 0.26, 0.09, mats.woodDark, -0.07, 0.13, 0);
      addBox(worker, 0.09, 0.26, 0.09, mats.woodDark, 0.07, 0.13, 0);
      // Carrying log
      addCyl(worker, 0.08, 0.08, 0.65, 6, mats.wood, 0, 0.5, 0.2).rotation.z = Math.PI / 2;
      worker.position.set(0, 0.08, 0.8);
      g.add(worker);
      visual.worker = worker;
      break;
    }

    case 'quarry': {
      addBox(g, 3.6, 0.16, 3.6, mats.stoneDark, 0, 0.08, 0, false, true);
      // Stepped rock cliff
      addBox(g, 1.8, 1.35, 1.4, mats.stone, -0.7, 0.75, -0.75);
      addBox(g, 1.1, 0.85, 1.1, mats.stoneDark, 0.65, 0.5, -0.8);
      // Cut stone blocks
      for (let i = 0; i < 2 + lvl; i++) {
        addBox(g, 0.52, 0.38, 0.45, mats.stone, -0.95 + (i % 3) * 0.65, 0.35 + Math.floor(i / 3) * 0.38, 0.85);
      }
      // Wooden crane
      addCyl(g, 0.1, 0.12, 1.85, 6, mats.woodDark, 0.85, 1.0, 0.55);
      const craneArm = new THREE.Group();
      craneArm.position.set(0.85, 1.85, 0.55);
      addBox(craneArm, 1.35, 0.12, 0.12, mats.wood, -0.5, 0, 0);
      addCyl(craneArm, 0.02, 0.02, 0.65, 4, mats.iron, -1.05, -0.35, 0);
      addBox(craneArm, 0.34, 0.3, 0.34, mats.stone, -1.05, -0.72, 0);
      g.add(craneArm);
      visual.craneArm = craneArm;
      break;
    }

    case 'gold_mine': {
      addBox(g, 3.6, 0.16, 3.6, mats.stoneDark, 0, 0.08, 0, false, true);
      // Rocky hill + timber mine entrance
      const hill = new THREE.Mesh(new THREE.DodecahedronGeometry(1.35, 0), mats.stone);
      hill.scale.set(1.15, 0.85, 1.0);
      hill.position.set(0, 0.85, -0.45);
      hill.castShadow = true;
      hill.receiveShadow = true;
      g.add(hill);

      // Timber portal
      addBox(g, 0.18, 1.1, 0.45, mats.woodDark, -0.5, 0.65, 0.62);
      addBox(g, 0.18, 1.1, 0.45, mats.woodDark, 0.5, 0.65, 0.62);
      addBox(g, 1.25, 0.2, 0.5, mats.woodDark, 0, 1.22, 0.62);
      addBox(g, 0.78, 0.92, 0.35, mats.rubbleChar, 0, 0.56, 0.45);

      // Glowing lantern & gold bullion pile
      const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), mats.emberGlow);
      lantern.position.set(0.62, 1.05, 0.86);
      g.add(lantern);
      visual.fireMeshes.push(lantern);

      for (let i = 0; i < 2 + lvl; i++) {
        addBox(g, 0.34, 0.16, 0.2, mats.gold, -0.85 + (i % 2) * 0.38, 0.24 + Math.floor(i / 2) * 0.16, 1.05);
      }
      break;
    }

    case 'storehouse': {
      addBox(g, 3.5, 0.2, 3.5, mats.stoneDark, 0, 0.1, 0, false, true);
      const h = 1.25 + (lvl - 1) * 0.45;
      addBox(g, 2.55, h, 2.25, mats.stone, 0, 0.2 + h / 2, -0.1);
      addBox(g, 1.05, 0.95, 0.14, mats.woodDark, 0, 0.68, 1.05);
      addPitchedRoof(g, 2.9, 1.0, 2.55, lvl >= 2 ? mats.roofBlue : mats.wood, 0, 0.22 + h, -0.1);
      // Supply barrels
      for (const bx of [-1.15, -0.82, 1.1]) {
        addCyl(g, 0.18, 0.16, 0.42, 8, mats.wood, bx, 0.41, 1.2);
      }
      break;
    }

    case 'wall': {
      const n = wallNeighbors ?? { north: false, south: false, east: false, west: false, isGate: false, isCorner: false };
      const wallH = 1.15 + (lvl - 1) * 0.25;
      const wallMat =
        wSkin === 'wall_obsidian_spires'
          ? new THREE.MeshStandardMaterial({ color: 0x2b252e, roughness: 0.65, flatShading: true })
          : lvl === 1
            ? mats.stone
            : lvl === 2
              ? mats.stoneDark
              : mats.roofSlate;

      if (n.isGate) {
        // Arched gatehouse spanning the gap
        addBox(g, 0.42, wallH + 0.55, 0.72, wallMat, -0.78, (wallH + 0.55) / 2, 0);
        addBox(g, 0.42, wallH + 0.55, 0.72, wallMat, 0.78, (wallH + 0.55) / 2, 0);
        addBox(g, 1.98, 0.42, 0.78, wallMat, 0, wallH + 0.34, 0);
        addBox(g, 1.15, 0.85, 0.16, mats.woodDark, 0, 0.5, 0);
        addBox(g, 0.24, 0.22, 0.8, mats.gold, 0, wallH + 0.58, 0);
      } else {
        // Central pillar / corner turret
        const postW = n.isCorner || (!n.north && !n.south && !n.east && !n.west) ? 0.86 : 0.72;
        addBox(g, postW, wallH + (n.isCorner ? 0.35 : 0.1), postW, wallMat, 0, (wallH + (n.isCorner ? 0.35 : 0.1)) / 2, 0);
        if (n.isCorner) {
          addCyl(g, 0, 0.62, 0.65, 4, mats.roofRed, 0, wallH + 0.65, 0).rotation.y = Math.PI / 4;
        }
        // Directional connectors to edge (1.0 unit from center to tile edge)
        if (n.north) addBox(g, 0.62, wallH, 0.75, wallMat, 0, wallH / 2, -0.62);
        if (n.south) addBox(g, 0.62, wallH, 0.75, wallMat, 0, wallH / 2, 0.62);
        if (n.east) addBox(g, 0.75, wallH, 0.62, wallMat, 0.62, wallH / 2, 0);
        if (n.west) addBox(g, 0.75, wallH, 0.62, wallMat, -0.62, wallH / 2, 0);
      }
      break;
    }

    case 'watch_tower': {
      addBox(g, 1.65, 0.2, 1.65, mats.stoneDark, 0, 0.1, 0, false, true);
      const h = 2.4 + (lvl - 1) * 0.55;
      addCyl(g, 0.56, 0.68, h, 8, mats.stone, 0, 0.2 + h / 2, 0);
      addBox(g, 1.48, 0.24, 1.48, mats.woodDark, 0, 0.2 + h, 0);
      // Crenellations
      for (const [cx, cz] of [
        [-0.6, -0.6],
        [0.6, -0.6],
        [-0.6, 0.6],
        [0.6, 0.6],
      ]) {
        addBox(g, 0.28, 0.36, 0.28, mats.stoneDark, cx, 0.45 + h, cz);
      }
      if (lvl >= 2) {
        addCyl(g, 0, 0.95, 0.85, 4, mats.roofRed, 0, 0.7 + h, 0).rotation.y = Math.PI / 4;
      }
      // Beacon flame on top
      const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), mats.emberGlow);
      flame.position.set(0, lvl >= 2 ? 1.2 + h : 0.55 + h, 0);
      g.add(flame);
      visual.fireMeshes.push(flame);
      break;
    }

    case 'army_camp': {
      // 3x3 parade clearing with central campfire + command tent + weapon rack
      addCyl(g, 2.55, 2.65, 0.08, 16, mats.soil, 0, 0.04, 0, false);
      // Campfire stones + logs + flame
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        addBox(g, 0.24, 0.18, 0.22, mats.stoneDark, Math.cos(a) * 0.52, 0.12, Math.sin(a) * 0.52);
      }
      addCyl(g, 0.08, 0.08, 0.7, 6, mats.woodDark, 0, 0.14, 0).rotation.z = Math.PI / 2;
      addCyl(g, 0.08, 0.08, 0.7, 6, mats.woodDark, 0, 0.14, 0).rotation.x = Math.PI / 2;
      const fire = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.62, 6), mats.emberGlow);
      fire.position.set(0, 0.42, 0);
      g.add(fire);
      visual.fireMeshes.push(fire);

      // Command pavilion on north side
      addBox(g, 1.9, 0.95, 1.35, mats.plaster, 0, 0.52, -1.75);
      addPitchedRoof(g, 2.25, 0.85, 1.6, lvl >= 2 ? mats.roofBlue : mats.roofRed, 0, 0.98, -1.75);
      visual.flag = addBannerFlag(g, mats, 1.45, 0.08, -1.75, 2.1);
      break;
    }

    case 'barracks': {
      addBox(g, 3.6, 0.2, 3.6, mats.stoneDark, 0, 0.1, 0, false, true);
      const h = 1.35 + (lvl - 1) * 0.4;
      addBox(g, 2.5, h, 2.0, mats.stone, 0, 0.2 + h / 2, -0.2);
      addPitchedRoof(g, 2.85, 0.95, 2.3, mats.roofRed, 0, 0.22 + h, -0.2);
      addBox(g, 0.8, 0.9, 0.14, mats.woodDark, 0, 0.65, 0.82);
      // Training dummy & weapon rack
      addCyl(g, 0.06, 0.06, 0.95, 6, mats.wood, 1.25, 0.55, 1.1);
      addBox(g, 0.6, 0.12, 0.12, mats.wood, 1.25, 0.82, 1.1);
      // Forge brazier
      const ember = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), mats.emberGlow);
      ember.position.set(-1.15, 0.55, 1.1);
      g.add(ember);
      visual.fireMeshes.push(ember);
      visual.flag = addBannerFlag(g, mats, -1.1, 0.22 + h, -0.2, 1.4, 0xc94a38);
      break;
    }

    case 'archery_range': {
      addBox(g, 3.6, 0.16, 3.6, mats.soil, 0, 0.08, 0, false, true);
      // Timber pavilion
      addBox(g, 2.2, 1.1, 1.45, mats.wood, -0.45, 0.65, -0.75);
      addPitchedRoof(g, 2.5, 0.8, 1.75, mats.cropGreen, -0.45, 1.2, -0.75);
      // Targets
      for (const tx of [-0.7, 0.35, 1.15]) {
        addCyl(g, 0.05, 0.06, 0.7, 5, mats.woodDark, tx, 0.4, 1.2);
        const target = addCyl(g, 0.32, 0.32, 0.1, 10, mats.thatch, tx, 0.82, 1.2);
        target.rotation.x = Math.PI / 2;
        const bull = addCyl(g, 0.14, 0.14, 0.12, 8, mats.roofRed, tx, 0.82, 1.2);
        bull.rotation.x = Math.PI / 2;
      }
      visual.flag = addBannerFlag(g, mats, 1.1, 0.15, -1.1, 1.8, 0x4e8a4a);
      break;
    }

    case 'siege_workshop': {
      addBox(g, 3.6, 0.2, 3.6, mats.stoneDark, 0, 0.1, 0, false, true);
      addBox(g, 2.4, 1.35, 1.8, mats.woodDark, 0, 0.85, -0.45);
      addPitchedRoof(g, 2.75, 0.9, 2.1, mats.roofSlate, 0, 1.52, -0.45);
      // Forge hearth + boulder pile
      addBox(g, 0.8, 0.65, 0.7, mats.stoneDark, -1.15, 0.5, 0.95);
      const fire = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), mats.emberGlow);
      fire.position.set(-1.15, 0.92, 0.95);
      g.add(fire);
      visual.fireMeshes.push(fire);

      for (let i = 0; i < 3; i++) {
        const bldr = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26, 0), mats.stone);
        bldr.position.set(0.65 + i * 0.35, 0.35, 1.05);
        bldr.castShadow = true;
        g.add(bldr);
      }
      visual.flag = addBannerFlag(g, mats, 1.2, 1.5, -0.45, 1.3, 0xb36b2c);
      break;
    }

    case 'spy_tent': {
      addBox(g, 3.4, 0.14, 3.4, mats.soil, 0, 0.07, 0, false, true);
      const tentMat = new THREE.MeshStandardMaterial({ color: 0x5c3775, roughness: 0.72, flatShading: true });
      addCyl(g, 0.25, 1.55, 1.75, 6, tentMat, 0, 0.95, 0);
      addCyl(g, 0.05, 0.28, 0.45, 6, mats.gold, 0, 1.98, 0);
      addBox(g, 0.65, 0.85, 0.18, mats.woodDark, 0, 0.52, 1.25);
      const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), mats.emberGlow);
      lantern.position.set(0.55, 0.95, 1.32);
      g.add(lantern);
      visual.fireMeshes.push(lantern);
      visual.flag = addBannerFlag(g, mats, -1.2, 0.15, 1.0, 1.8, 0x7d4996);
      break;
    }

    case 'hero_hall': {
      addBox(g, 3.7, 0.22, 3.7, mats.stoneDark, 0, 0.11, 0, false, true);
      addBox(g, 3.1, 0.18, 3.1, mats.stone, 0, 0.3, 0, true, true);
      const h = 1.65 + (lvl - 1) * 0.35;
      addBox(g, 2.45, h, 2.0, mats.stone, 0, 0.38 + h / 2, -0.2);
      addPitchedRoof(g, 2.8, 1.15, 2.35, mats.roofBlue, 0, 0.38 + h, -0.2);
      // Flanking hero statue pedestals
      for (const sx of [-1.2, 1.2]) {
        addBox(g, 0.5, 0.75, 0.5, mats.stoneDark, sx, 0.65, 1.15);
        addCyl(g, 0.16, 0.2, 0.65, 6, mats.gold, sx, 1.32, 1.15);
      }
      // Heroic eternal brazier
      addCyl(g, 0.25, 0.18, 0.5, 8, mats.iron, 0, 0.62, 1.25);
      const brazier = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), mats.emberGlow);
      brazier.position.set(0, 1.02, 1.25);
      g.add(brazier);
      visual.fireMeshes.push(brazier);
      visual.flag = addBannerFlag(g, mats, 0, 0.38 + h + 0.9, -0.2, 1.45, 0xe5b23b);
      break;
    }

    case 'blacksmith': {
      addBox(g, 3.6, 0.18, 3.6, mats.stoneDark, 0, 0.09, 0, false, true);
      addBox(g, 2.3, 1.3, 1.8, mats.stone, -0.35, 0.82, -0.4);
      addPitchedRoof(g, 2.6, 0.85, 2.1, mats.roofSlate, -0.35, 1.48, -0.4);
      // Chimney & forge furnace
      addBox(g, 0.55, 1.9, 0.55, mats.stoneDark, -1.05, 1.4, -0.65);
      visual.chimneyOffset = new THREE.Vector3(-1.05, 2.45, -0.65);
      addBox(g, 0.85, 0.8, 0.75, mats.stoneDark, 0.95, 0.55, -0.35);
      const forgeFire = new THREE.Mesh(new THREE.DodecahedronGeometry(0.25, 0), mats.emberGlow);
      forgeFire.position.set(0.95, 0.85, 0.05);
      g.add(forgeFire);
      visual.fireMeshes.push(forgeFire);
      // Anvil + quench barrel
      addBox(g, 0.45, 0.35, 0.3, mats.iron, 0.45, 0.36, 0.95);
      addBox(g, 0.65, 0.16, 0.28, mats.iron, 0.45, 0.6, 0.95);
      addCyl(g, 0.24, 0.22, 0.5, 8, mats.wood, -0.75, 0.42, 1.0);
      break;
    }

    case 'market': {
      addBox(g, 3.7, 0.14, 3.7, mats.soil, 0, 0.07, 0, false, true);
      // Main striped trading tent
      addBox(g, 2.0, 1.05, 1.5, mats.wood, -0.5, 0.66, -0.55);
      addPitchedRoof(g, 2.35, 0.75, 1.85, mats.roofRed, -0.5, 1.18, -0.55);
      // Side awning stall
      addBox(g, 1.2, 0.85, 1.2, mats.plaster, 1.05, 0.56, 0.35);
      addPitchedRoof(g, 1.4, 0.55, 1.4, mats.cropGold, 1.05, 0.98, 0.35);
      // Crates, gold sacks, barrels
      addBox(g, 0.45, 0.4, 0.45, mats.woodDark, -1.0, 0.34, 0.95);
      addBox(g, 0.36, 0.32, 0.36, mats.gold, -0.45, 0.3, 1.05);
      addCyl(g, 0.2, 0.18, 0.48, 8, mats.wood, 0.25, 0.38, 1.15);
      visual.flag = addBannerFlag(g, mats, -1.2, 0.14, -1.1, 1.85, 0xe5b23b);
      break;
    }

    case 'stable': {
      addBox(g, 3.7, 0.12, 3.7, mats.soil, 0, 0.06, 0, false, true);
      // Barn structure
      addBox(g, 2.3, 1.35, 1.55, mats.wood, -0.35, 0.8, -0.75);
      addPitchedRoof(g, 2.65, 0.9, 1.85, mats.roofRed, -0.35, 1.48, -0.75);
      // Fenced paddock
      addBox(g, 3.4, 0.32, 0.08, mats.woodDark, 0, 0.28, 1.55);
      addBox(g, 0.08, 0.32, 1.75, mats.woodDark, -1.65, 0.28, 0.68);
      addBox(g, 0.08, 0.32, 1.75, mats.woodDark, 1.65, 0.28, 0.68);
      // Hay bales
      addBox(g, 0.55, 0.38, 0.45, mats.cropGold, 1.05, 0.3, -0.75);
      addBox(g, 0.48, 0.36, 0.42, mats.cropGold, -1.1, 0.3, 0.95);
      // Low-poly warhorse standing in paddock
      const horseMat = new THREE.MeshStandardMaterial({ color: 0x7c4928, roughness: 0.78, flatShading: true });
      addBox(g, 0.34, 0.34, 0.72, horseMat, 0.15, 0.58, 0.75);
      addBox(g, 0.2, 0.35, 0.22, horseMat, 0.15, 0.82, 1.08);
      addBox(g, 0.18, 0.18, 0.28, horseMat, 0.15, 0.95, 1.22);
      for (const [lx, lz] of [[-0.1, 0.5], [0.1, 0.5], [-0.1, 0.98], [0.1, 0.98]]) {
        addBox(g, 0.09, 0.42, 0.09, mats.woodDark, 0.15 + lx, 0.24, lz);
      }
      visual.flag = addBannerFlag(g, mats, 1.25, 0.12, -1.25, 1.8, 0xc8872b);
      break;
    }

    case 'library': {
      // Grand stone plinth, vaulted scholar hall, cobalt dome & golden astrolabe finial
      addBox(g, 3.6, 0.24, 3.6, mats.stone, 0, 0.12, 0, false, true);
      addBox(g, 2.75, 1.45, 2.35, mats.plaster, 0, 0.96, -0.1);
      // Corner pilasters
      for (const [px, pz] of [[-1.32, -1.2], [1.32, -1.2], [-1.32, 1.0], [1.32, 1.0]]) {
        addBox(g, 0.28, 1.55, 0.28, mats.stone, px, 1.0, pz);
      }
      // Roof & scholars' dome
      addBox(g, 2.95, 0.18, 2.55, mats.stoneDark, 0, 1.76, -0.1);
      const domeMat = new THREE.MeshStandardMaterial({ color: 0x2f5f9e, roughness: 0.45, metalness: 0.18, flatShading: true });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.92, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), domeMat);
      dome.position.set(0, 1.84, -0.1);
      dome.castShadow = true;
      g.add(dome);
      addCyl(g, 0.06, 0.12, 0.45, 6, mats.gold, 0, 2.78, -0.1);
      // Glowing arched scholar windows
      for (const wx of [-0.75, 0, 0.75]) {
        addBox(g, 0.26, 0.52, 0.08, mats.windowGlow, wx, 1.05, 1.11, false);
      }
      // Entry steps + scroll podium
      addBox(g, 1.05, 0.18, 0.55, mats.stone, 0, 0.3, 1.32);
      addBox(g, 0.42, 0.55, 0.34, mats.wood, 1.25, 0.52, 1.25);
      addBox(g, 0.34, 0.08, 0.26, mats.gold, 1.25, 0.82, 1.25, false);
      visual.flag = addBannerFlag(g, mats, -1.45, 0.24, 1.3, 1.85, 0x3b72c9);
      break;
    }

    case 'well': {
      // Cobblestone base ring, azure water pool, timber A-frame & shingle awning
      addCyl(g, 0.92, 1.02, 0.14, 10, mats.stoneDark, 0, 0.07, 0, false);
      addCyl(g, 0.62, 0.68, 0.56, 10, mats.stone, 0, 0.4, 0);
      const waterDisc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.48, 0.48, 0.08, 10),
        new THREE.MeshStandardMaterial({ color: 0x3596cf, roughness: 0.2, metalness: 0.15 }),
      );
      waterDisc.position.set(0, 0.64, 0);
      g.add(waterDisc);
      // Support posts & crossbeam
      addBox(g, 0.12, 1.05, 0.12, mats.woodDark, -0.52, 0.9, 0);
      addBox(g, 0.12, 1.05, 0.12, mats.woodDark, 0.52, 0.9, 0);
      addCyl(g, 0.06, 0.06, 1.15, 6, mats.wood, 0, 1.18, 0);
      addPitchedRoof(g, 1.48, 0.55, 1.32, mats.roofBlue, 0, 1.44, 0);
      // Bucket & rope
      addCyl(g, 0.14, 0.11, 0.22, 7, mats.wood, 0.18, 0.88, 0.12);
      break;
    }

    case 'fire_tower': {
      // Stone watch shaft, copper water reservoir tank, brass nozzle & lookout beacon
      addBox(g, 1.55, 0.26, 1.55, mats.stoneDark, 0, 0.13, 0, false, true);
      addBox(g, 1.12, 1.85, 1.12, mats.stone, 0, 1.18, 0);
      addBox(g, 1.42, 0.22, 1.42, mats.woodDark, 0, 2.18, 0);
      // Pressurized copper water tank + iron hoops
      const copperMat = new THREE.MeshStandardMaterial({ color: 0xc9703c, roughness: 0.42, metalness: 0.35, flatShading: true });
      addCyl(g, 0.48, 0.5, 0.92, 10, copperMat, -0.12, 2.75, -0.1);
      addCyl(g, 0.52, 0.52, 0.08, 10, mats.iron, -0.12, 2.52, -0.1);
      addCyl(g, 0.52, 0.52, 0.08, 10, mats.iron, -0.12, 3.0, -0.1);
      // Brass water cannon nozzle + bell dome
      addBox(g, 0.18, 0.18, 0.65, mats.gold, 0.28, 2.58, 0.36);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.65, 0.52, 8), mats.roofRed);
      roof.position.set(-0.12, 3.45, -0.1);
      roof.castShadow = true;
      g.add(roof);
      // Warning beacon flame
      const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), mats.emberGlow);
      beacon.position.set(0.45, 2.58, -0.35);
      g.add(beacon);
      visual.fireMeshes.push(beacon);
      visual.flag = addBannerFlag(g, mats, -0.55, 2.28, 0.55, 1.0, 0xe8652c);
      break;
    }

    default: {
      const def = getBuildingDef(b.type);
      const size = cfg?.size ?? def?.size ?? 2;
      const mod = buildModularBuildingLOD(
        def?.modelRecipe ?? { style: 'Stone', silhouette: 'cottage' },
        size,
        b.level,
        mats,
      );
      g.add(mod.modelGroup);
      if (mod.flag) visual.flag = mod.flag;
      if (mod.millBlades) visual.millBlades = mod.millBlades;
      if (mod.fireMeshes.length > 0) visual.fireMeshes.push(...mod.fireMeshes);
      break;
    }
  }

  modelGroup.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    const mat = mesh.material;
    if (mat === mats.windowGlow || mat === mats.emberGlow || mat === mats.contactShadow) return;
    const edges = new THREE.EdgesGeometry(mesh.geometry, 36);
    const lines = new THREE.LineSegments(edges, mats.outlineLine);
    lines.raycast = () => {};
    mesh.add(lines);
  });

  return visual;
}

export function createGhostBuildingVisual(
  type: BuildingInstance['type'],
  mats: MaterialPalette,
  valid: boolean,
): THREE.Group {
  const dummy: BuildingInstance = {
    id: '__ghost__',
    type,
    gx: 0,
    gz: 0,
    level: 1,
    hp: 100,
    maxHp: 100,
    status: 'active',
    timerRemaining: 0,
    timerTotal: 0,
    storedResource: 0,
    attackCooldown: 0,
  };
  const vis = createBuildingVisual(dummy, mats);
  const ghostGroup = vis.modelGroup;
  const ghostMat = new THREE.MeshBasicMaterial({
    color: valid ? 0x52eb7c : 0xf05248,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const ghostEdgeMat = new THREE.LineBasicMaterial({
    color: valid ? 0xb4ffd0 : 0xffb3ae,
    transparent: true,
    opacity: 0.85,
  });
  ghostGroup.traverse((child) => {
    if ((child as THREE.LineSegments).isLineSegments) {
      (child as THREE.LineSegments).material = ghostEdgeMat;
      return;
    }
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.material = ghostMat;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.raycast = () => {};
    }
  });
  ghostGroup.userData.ghostMat = ghostMat;
  ghostGroup.userData.ghostEdgeMat = ghostEdgeMat;
  return ghostGroup;
}

export function syncBuildingVisualState(
  visual: BuildingVisual,
  b: BuildingInstance,
  elapsed: number,
  isNight: boolean,
): void {
  const isBuilding = b.status === 'constructing' || b.status === 'upgrading';
  const isRubble = b.status === 'rubble';

  visual.scaffoldGroup.visible = isBuilding;
  visual.rubbleGroup.visible = isRubble;
  visual.modelGroup.visible = !isRubble;

  if (isBuilding && b.timerTotal > 0) {
    const progress = THREE.MathUtils.clamp(1 - b.timerRemaining / b.timerTotal, 0.08, 1);
    visual.modelGroup.scale.set(1, b.status === 'constructing' ? progress : 0.85 + 0.15 * progress, 1);
  } else {
    visual.modelGroup.scale.set(1, 1, 1);
  }

  // Animated building parts
  if (visual.millBlades) {
    visual.millBlades.rotation.z = -elapsed * 1.4;
  }
  if (visual.craneArm) {
    visual.craneArm.rotation.y = Math.sin(elapsed * 0.7) * 0.45;
  }
  if (visual.worker && b.status === 'active') {
    const t = elapsed * 1.2;
    const wx = Math.cos(t) * 1.15;
    const wz = Math.sin(t) * 1.15;
    visual.worker.position.set(wx, 0.08 + Math.abs(Math.sin(elapsed * 6)) * 0.05, wz);
    visual.worker.rotation.y = -t;
  }
  if (visual.flag) {
    visual.flag.rotation.y = Math.sin(elapsed * 3.4 + b.gx) * 0.25;
  }
  if (visual.crops) {
    const fillRatio = BUILDINGS[b.type].bufferCap
      ? Math.min(1, b.storedResource / BUILDINGS[b.type].bufferCap![Math.min(2, b.level - 1)])
      : 0.5;
    const cropScaleY = 0.5 + fillRatio * 0.8;
    for (let i = 0; i < visual.crops.length; i++) {
      const c = visual.crops[i];
      c.scale.y = cropScaleY;
      c.rotation.z = Math.sin(elapsed * 2.1 + i * 0.6) * 0.07;
    }
  }
  for (let i = 0; i < visual.fireMeshes.length; i++) {
    const f = visual.fireMeshes[i];
    const pulse = 0.88 + Math.sin(elapsed * 11 + i * 2.1) * 0.18;
    f.scale.set(pulse, 0.85 + Math.cos(elapsed * 9 + i) * 0.25, pulse);
    f.visible =
      isNight ||
      b.type === 'army_camp' ||
      b.type === 'siege_workshop' ||
      b.type === 'barracks' ||
      b.type === 'blacksmith' ||
      b.type === 'hero_hall' ||
      b.type === 'fire_tower' ||
      isRubble;
  }
}
