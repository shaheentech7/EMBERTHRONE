import * as THREE from 'three';

function createStoneBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#909090';
  ctx.fillRect(0, 0, 256, 256);

  const rows = 8;
  const rowH = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * 32;
    const cols = 4;
    const colW = 256 / cols;
    for (let c = -1; c <= cols; c++) {
      const shade = 128 + Math.floor(Math.random() * 55);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(c * colW + offset + 2, r * rowH + 2, colW - 4, rowH - 4);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function createWoodGrainTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 6) {
    const v = 110 + Math.floor(Math.random() * 45);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, 256, 4);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, 'rgba(15, 10, 6, 0.65)');
  grad.addColorStop(0.55, 'rgba(15, 10, 6, 0.28)');
  grad.addColorStop(1, 'rgba(15, 10, 6, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

export interface MaterialPalette {
  stone: THREE.MeshStandardMaterial;
  stoneDark: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  woodDark: THREE.MeshStandardMaterial;
  plaster: THREE.MeshStandardMaterial;
  thatch: THREE.MeshStandardMaterial;
  roofRed: THREE.MeshStandardMaterial;
  roofBlue: THREE.MeshStandardMaterial;
  roofSlate: THREE.MeshStandardMaterial;
  gold: THREE.MeshStandardMaterial;
  iron: THREE.MeshStandardMaterial;
  copper: THREE.MeshStandardMaterial;
  soil: THREE.MeshStandardMaterial;
  cropGreen: THREE.MeshStandardMaterial;
  cropGold: THREE.MeshStandardMaterial;
  windowGlow: THREE.MeshStandardMaterial;
  emberGlow: THREE.MeshStandardMaterial;
  bannerCloth: THREE.MeshStandardMaterial;
  scaffoldWood: THREE.MeshStandardMaterial;
  rubbleChar: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  outlineLine: THREE.LineBasicMaterial;
  setClarityOutlines: (enabled: boolean) => void;
  dispose: () => void;
}

export function createMaterialPalette(): MaterialPalette {
  const stoneBump = createStoneBumpTexture();
  const woodBump = createWoodGrainTexture();
  const shadowTex = createContactShadowTexture();

  const stone = new THREE.MeshStandardMaterial({
    color: 0xaead9f,
    roughness: 0.84,
    metalness: 0.04,
    bumpMap: stoneBump,
    bumpScale: 0.055,
    flatShading: true,
  });

  const stoneDark = new THREE.MeshStandardMaterial({
    color: 0x76746e,
    roughness: 0.88,
    metalness: 0.05,
    bumpMap: stoneBump,
    bumpScale: 0.065,
    flatShading: true,
  });

  const wood = new THREE.MeshStandardMaterial({
    color: 0x9c683e,
    roughness: 0.78,
    metalness: 0.02,
    bumpMap: woodBump,
    bumpScale: 0.04,
    flatShading: true,
  });

  const woodDark = new THREE.MeshStandardMaterial({
    color: 0x623e24,
    roughness: 0.82,
    metalness: 0.04,
    bumpMap: woodBump,
    bumpScale: 0.04,
    flatShading: true,
  });

  const plaster = new THREE.MeshStandardMaterial({
    color: 0xf6eedb,
    roughness: 0.82,
    metalness: 0.02,
    flatShading: true,
  });

  const thatch = new THREE.MeshStandardMaterial({
    color: 0xdfb65b,
    roughness: 0.86,
    metalness: 0.0,
    flatShading: true,
  });

  const roofRed = new THREE.MeshStandardMaterial({
    color: 0xcd4936,
    roughness: 0.64,
    metalness: 0.06,
    flatShading: true,
  });

  const roofBlue = new THREE.MeshStandardMaterial({
    color: 0x4578b0,
    roughness: 0.62,
    metalness: 0.08,
    flatShading: true,
  });

  const roofSlate = new THREE.MeshStandardMaterial({
    color: 0x5d6775,
    roughness: 0.58,
    metalness: 0.12,
    flatShading: true,
  });

  const gold = new THREE.MeshStandardMaterial({
    color: 0xf0be43,
    roughness: 0.24,
    metalness: 0.86,
    flatShading: true,
  });

  const iron = new THREE.MeshStandardMaterial({
    color: 0x6b747e,
    roughness: 0.34,
    metalness: 0.8,
    flatShading: true,
  });

  const copper = new THREE.MeshStandardMaterial({
    color: 0x45947f,
    roughness: 0.4,
    metalness: 0.62,
    flatShading: true,
  });

  const soil = new THREE.MeshStandardMaterial({
    color: 0x6c4a2e,
    roughness: 0.94,
    metalness: 0.0,
    flatShading: true,
  });

  const cropGreen = new THREE.MeshStandardMaterial({
    color: 0x76b84b,
    roughness: 0.8,
    metalness: 0.0,
    flatShading: true,
  });

  const cropGold = new THREE.MeshStandardMaterial({
    color: 0xecc447,
    roughness: 0.74,
    metalness: 0.02,
    flatShading: true,
  });

  const windowGlow = new THREE.MeshStandardMaterial({
    color: 0xffd682,
    emissive: new THREE.Color(0xff9e2b),
    emissiveIntensity: 0.28,
    roughness: 0.3,
    metalness: 0.05,
  });

  const emberGlow = new THREE.MeshStandardMaterial({
    color: 0xff812e,
    emissive: new THREE.Color(0xff5818),
    emissiveIntensity: 2.15,
    roughness: 0.4,
    metalness: 0.0,
  });

  const bannerCloth = new THREE.MeshStandardMaterial({
    color: 0xd0402f,
    roughness: 0.74,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const scaffoldWood = new THREE.MeshStandardMaterial({
    color: 0xc4955a,
    roughness: 0.84,
    metalness: 0.0,
    flatShading: true,
  });

  const rubbleChar = new THREE.MeshStandardMaterial({
    color: 0x443d39,
    roughness: 0.92,
    metalness: 0.02,
    flatShading: true,
  });

  const contactShadow = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  });

  const outlineLine = new THREE.LineBasicMaterial({
    color: 0x1a120c,
    transparent: true,
    opacity: 0.22,
  });

  const allMaterials: THREE.Material[] = [
    stone,
    stoneDark,
    wood,
    woodDark,
    plaster,
    thatch,
    roofRed,
    roofBlue,
    roofSlate,
    gold,
    iron,
    copper,
    soil,
    cropGreen,
    cropGold,
    windowGlow,
    emberGlow,
    bannerCloth,
    scaffoldWood,
    rubbleChar,
    contactShadow,
    outlineLine,
  ];

  return {
    stone,
    stoneDark,
    wood,
    woodDark,
    plaster,
    thatch,
    roofRed,
    roofBlue,
    roofSlate,
    gold,
    iron,
    copper,
    soil,
    cropGreen,
    cropGold,
    windowGlow,
    emberGlow,
    bannerCloth,
    scaffoldWood,
    rubbleChar,
    contactShadow,
    outlineLine,
    setClarityOutlines: (enabled: boolean) => {
      outlineLine.opacity = enabled ? 0.65 : 0.22;
      outlineLine.color.setHex(enabled ? 0x120c08 : 0x261a11);
      outlineLine.needsUpdate = true;
    },
    dispose: () => {
      stoneBump.dispose();
      woodBump.dispose();
      shadowTex.dispose();
      allMaterials.forEach((m) => m.dispose());
    },
  };
}
