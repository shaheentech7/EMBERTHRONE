import * as THREE from 'three';
import {
  WORLD_MAP_COLS,
  WORLD_MAP_ROWS,
  WORLD_MAP_TILE,
  WORLD_NODES,
  WorldNodeId,
} from './config';
import { MaterialPalette } from './materials';
import { TRADE_ROUTES, TradeRouteId } from './desktopClarityConfig';
import { buildWorldPath, WorldMapState } from './rules';
import { animateUnitVisual, ArticulatedUnitVisual, createEnemyVisual, createFriendlyUnitVisual } from './units';

const _mat4 = new THREE.Matrix4();
const _vec3 = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();

export function mapTileToWorld(col: number, row: number): { x: number; z: number } {
  const halfW = (WORLD_MAP_COLS * WORLD_MAP_TILE) / 2;
  const halfH = (WORLD_MAP_ROWS * WORLD_MAP_TILE) / 2;
  return {
    x: (col + 0.5) * WORLD_MAP_TILE - halfW,
    z: (row + 0.5) * WORLD_MAP_TILE - halfH,
  };
}

export function mapHeightAt(x: number, z: number): number {
  const riverX = -8 + Math.sin(z * 0.11) * 4.2;
  const riverDist = Math.abs(x - riverX);
  let h = Math.sin(x * 0.08) * Math.cos(z * 0.1) * 0.45;
  // Northern snowy mountains
  if (z < -17) {
    h += Math.pow((-17 - z) / 10, 1.55) * 3.8;
  }
  // Central Troll Crag highland ridge
  if (x > -8 && x < 10 && z > -7 && z < 7) {
    const ridge = Math.max(0, 1 - Math.hypot(x - 1, z) / 8);
    h += ridge * 1.25;
  }
  // Eastern Desert rolling sand dunes (x > 16)
  if (x > 16) {
    const desertFactor = Math.min(1, (x - 16) / 10);
    h += desertFactor * (Math.sin(x * 0.18 + z * 0.12) * 0.75 + 0.35);
    // Rock canyon framing northern road to Sunreach
    if (x > 20 && x < 42 && z > -13 && z < -2) {
      const canyonEdge = Math.abs(z + 7.5);
      if (canyonEdge > 2.2) {
        h += Math.min(2.6, (canyonEdge - 2.2) * 1.15);
      }
    }
  }
  if (riverDist < 4.5) {
    const t = 1 - riverDist / 4.5;
    h -= t * t * 1.65;
  }
  return h;
}

export class WorldMapVisuals {
  public readonly root = new THREE.Group();
  private nodeGroups = new Map<WorldNodeId, THREE.Group>();
  private threatBeacons = new Map<'ironhold' | 'sunreach', THREE.Mesh>();
  private fogMesh!: THREE.InstancedMesh;
  private scoutActor!: ArticulatedUnitVisual;
  private armyBannerGroup!: THREE.Group;
  private armyBannerCloth!: THREE.Mesh;
  private scoutPathDots!: THREE.InstancedMesh;
  private armyPathDots!: THREE.InstancedMesh;
  private idleMonsters: Array<{ nodeId: WorldNodeId; vis: ArticulatedUnitVisual; basePos: THREE.Vector3; seed: number }> = [];
  private caravanWagons: THREE.Group[] = [];
  private treasureXGroup!: THREE.Group;
  private waterMat!: THREE.ShaderMaterial;

  constructor(mats: MaterialPalette) {
    this.buildTerrainAndRoads(mats);
    this.buildMapNodes(mats);
    this.buildFogOfWar();
    this.buildActorsAndPaths(mats);
  }

  private buildTerrainAndRoads(mats: MaterialPalette): void {
    const w = WORLD_MAP_COLS * WORLD_MAP_TILE + 16;
    const d = WORLD_MAP_ROWS * WORLD_MAP_TILE + 14;
    const geo = new THREE.PlaneGeometry(w, d, 108, 56);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cGrass = new THREE.Color(0x5e9442);
    const cForest = new THREE.Color(0x477836);
    const cMountain = new THREE.Color(0x888e94);
    const cSnow = new THREE.Color(0xdbe6ed);
    const cSand = new THREE.Color(0xcab583);
    const cDesert = new THREE.Color(0xd9b36c);
    const cCanyon = new THREE.Color(0xb57545);
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = mapHeightAt(x, z);
      pos.setY(i, y);

      const n = Math.sin(x * 0.14) * Math.cos(z * 0.16) * 0.5 + 0.5;
      tmp.copy(cGrass).lerp(cForest, n * 0.6);

      if (x > 14) {
        const desertT = Math.min(1, (x - 14) / 10);
        tmp.lerp(cDesert, desertT);
        if (y > 1.25) {
          tmp.lerp(cCanyon, Math.min(0.9, (y - 1.2) * 0.55));
        }
      } else if (y < -0.25) {
        tmp.lerp(cSand, Math.min(1, (-y - 0.1) * 0.8));
      } else if (z < -18 && y > 1.6) {
        tmp.lerp(cSnow, Math.min(0.85, (y - 1.5) * 0.35));
      } else if (y > 1.2) {
        tmp.lerp(cMountain, Math.min(0.85, (y - 1.1) * 0.45));
      }

      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const terrain = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading: true }),
    );
    terrain.receiveShadow = true;
    this.root.add(terrain);

    // Map river flowing north-south between Whispering Ruins & Troll Crag
    const riverGeo = new THREE.PlaneGeometry(10.5, d, 16, 48);
    riverGeo.rotateX(-Math.PI / 2);
    this.waterMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          p.x += sin(p.z * 0.11) * 4.2;
          p.y += sin(p.z * 0.6 + uTime * 2.0) * 0.04;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          float edge = abs(vUv.x - 0.5) * 2.0;
          vec3 col = mix(vec3(0.14, 0.42, 0.58), vec3(0.32, 0.72, 0.75), smoothstep(0.2, 0.9, edge));
          float glint = smoothstep(0.8, 0.98, sin(vUv.y * 40.0 - uTime * 3.0));
          col += vec3(0.25) * glint;
          gl_FragColor = vec4(col, 0.9);
        }
      `,
      transparent: true,
    });
    const river = new THREE.Mesh(riverGeo, this.waterMat);
    river.position.set(-8, -0.35, 0);
    this.root.add(river);

    // Stone bridges crossing river on southern/northern roads
    for (const bz of [5.5, -13.5]) {
      const rx = -8 + Math.sin(bz * 0.11) * 4.2;
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.55, 2.2), mats.stone);
      bridge.position.set(rx, 0.12, bz);
      bridge.castShadow = true;
      bridge.receiveShadow = true;
      this.root.add(bridge);
    }

    // Visual road stepping stones for Ironhold, Sunreach (direct & canyon), and Frost Wolf roads
    const roadGeo = new THREE.CylinderGeometry(0.42, 0.52, 0.08, 6);
    const paths = [
      buildWorldPath('ironhold', false),
      buildWorldPath('ironhold', true),
      buildWorldPath('lair_frost_wolves', false),
      buildWorldPath('sunreach', false),
      buildWorldPath('sunreach', true),
    ];
    const allRoadPuffs: THREE.Vector3[] = [];
    for (const path of paths) {
      for (let s = 0; s < path.length - 1; s++) {
        const a = mapTileToWorld(path[s].col, path[s].row);
        const b = mapTileToWorld(path[s + 1].col, path[s + 1].row);
        const dist = Math.hypot(b.x - a.x, b.z - a.z);
        const steps = Math.max(3, Math.floor(dist / 1.9));
        for (let k = 1; k < steps; k++) {
          const f = k / steps;
          const x = a.x + (b.x - a.x) * f;
          const z = a.z + (b.z - a.z) * f;
          allRoadPuffs.push(new THREE.Vector3(x, Math.max(0.06, mapHeightAt(x, z) + 0.06), z));
        }
      }
    }
    const roadMesh = new THREE.InstancedMesh(roadGeo, mats.thatch, allRoadPuffs.length);
    allRoadPuffs.forEach((p, i) => {
      _quat.identity();
      _scale.setScalar(1);
      _mat4.compose(p, _quat, _scale);
      roadMesh.setMatrixAt(i, _mat4);
    });
    roadMesh.instanceMatrix.needsUpdate = true;
    roadMesh.computeBoundingSphere();
    this.root.add(roadMesh);

    // Forests in west/central lands + Desert canyon mesas in east
    const treeCount = 160;
    const trunkGeo = new THREE.CylinderGeometry(0.14, 0.22, 1.1, 6);
    trunkGeo.translate(0, 0.55, 0);
    const coneGeo = new THREE.ConeGeometry(0.85, 1.8, 6);
    coneGeo.translate(0, 1.65, 0);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x3a6e34, roughness: 0.85, flatShading: true });
    const trunks = new THREE.InstancedMesh(trunkGeo, mats.woodDark, treeCount);
    const cones = new THREE.InstancedMesh(coneGeo, leafMat, treeCount);
    let tIdx = 0;
    for (let i = 0; i < 240 && tIdx < treeCount; i++) {
      const tx = -52 + (Math.sin(i * 17.3) * 0.5 + 0.5) * 66; // stay west of desert (x < 14)
      const tz = Math.cos(i * 29.7) * 24;
      const ty = mapHeightAt(tx, tz);
      if (ty < 0.05 || ty > 2.2) continue;
      let nearNode = false;
      for (const n of Object.values(WORLD_NODES)) {
        const np = mapTileToWorld(n.col, n.row);
        if (Math.hypot(tx - np.x, tz - np.z) < 4.5) {
          nearNode = true;
          break;
        }
      }
      if (nearNode) continue;
      _vec3.set(tx, ty, tz);
      _quat.setFromEuler(new THREE.Euler(0, i, 0));
      _scale.setScalar(0.85 + (i % 4) * 0.18);
      _mat4.compose(_vec3, _quat, _scale);
      trunks.setMatrixAt(tIdx, _mat4);
      cones.setMatrixAt(tIdx, _mat4);
      tIdx++;
    }
    trunks.count = tIdx;
    cones.count = tIdx;
    trunks.instanceMatrix.needsUpdate = true;
    cones.instanceMatrix.needsUpdate = true;
    trunks.computeBoundingSphere();
    cones.computeBoundingSphere();
    this.root.add(trunks, cones);

    // Desert sandstone rocks & canyon pillars (x > 16)
    const canyonMat = new THREE.MeshStandardMaterial({ color: 0xb87643, roughness: 0.9, flatShading: true });
    const mesaGeo = new THREE.DodecahedronGeometry(1.3, 0);
    const mesas = new THREE.InstancedMesh(mesaGeo, canyonMat, 36);
    let mIdx = 0;
    for (let i = 0; i < 60 && mIdx < 36; i++) {
      const mx = 18 + (i % 9) * 4.5;
      const mz = -20 + Math.floor(i / 9) * 7.5 + Math.sin(i * 2.1) * 2.0;
      let nearNode = false;
      for (const n of Object.values(WORLD_NODES)) {
        const np = mapTileToWorld(n.col, n.row);
        if (Math.hypot(mx - np.x, mz - np.z) < 5.0) {
          nearNode = true;
          break;
        }
      }
      if (nearNode) continue;
      _vec3.set(mx, mapHeightAt(mx, mz) + 0.65, mz);
      _quat.setFromEuler(new THREE.Euler(0, i * 0.8, 0));
      _scale.set(1.1 + (i % 3) * 0.4, 0.8 + (i % 4) * 0.35, 1.0);
      _mat4.compose(_vec3, _quat, _scale);
      mesas.setMatrixAt(mIdx++, _mat4);
    }
    mesas.count = mIdx;
    mesas.instanceMatrix.needsUpdate = true;
    mesas.computeBoundingSphere();
    this.root.add(mesas);

    // Mountain peaks along northern border
    const peakGeo = new THREE.ConeGeometry(3.2, 5.4, 6);
    peakGeo.translate(0, 2.5, 0);
    const peakMesh = new THREE.InstancedMesh(peakGeo, mats.stoneDark, 32);
    for (let i = 0; i < 32; i++) {
      const px = -52 + i * 3.4;
      const pz = -23 + (i % 3) * 1.8;
      _vec3.set(px, mapHeightAt(px, pz) - 0.3, pz);
      _quat.setFromEuler(new THREE.Euler(0, i * 0.9, 0));
      _scale.set(0.85 + (i % 3) * 0.25, 0.8 + (i % 4) * 0.25, 0.85);
      _mat4.compose(_vec3, _quat, _scale);
      peakMesh.setMatrixAt(i, _mat4);
    }
    peakMesh.instanceMatrix.needsUpdate = true;
    peakMesh.computeBoundingSphere();
    this.root.add(peakMesh);
  }

  private buildMapNodes(mats: MaterialPalette): void {
    const sandMat = new THREE.MeshStandardMaterial({ color: 0xd9b87c, roughness: 0.86, flatShading: true });
    const sunAccent = new THREE.MeshStandardMaterial({ color: 0xc23c2a, roughness: 0.72, flatShading: true });

    for (const node of Object.values(WORLD_NODES)) {
      const g = new THREE.Group();
      const pos = mapTileToWorld(node.col, node.row);
      const y = Math.max(0, mapHeightAt(pos.x, pos.z));
      g.position.set(pos.x, y, pos.z);
      g.userData.worldNodeId = node.id;

      const ringColor =
        node.kind === 'empire'
          ? 0xf0c265
          : node.kind === 'enemy_empire'
            ? node.id === 'sunreach'
              ? 0xff9b3d
              : 0xe04838
            : node.kind === 'lair'
              ? 0xd67433
              : node.kind === 'teaser'
                ? 0xd6b05c
                : 0x6ac7b4;
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(2.1, 2.5, 24),
        new THREE.MeshBasicMaterial({ color: ringColor, side: THREE.DoubleSide, transparent: true, opacity: 0.72 }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.08;
      g.add(ring);

      if (node.kind === 'empire') {
        const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.2, 0.3, 8), mats.stone);
        plinth.position.y = 0.15;
        const keep = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.5, 1.8), mats.plaster);
        keep.position.y = 1.0;
        const roof = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1.2, 4), mats.roofRed);
        roof.position.y = 2.35;
        roof.rotation.y = Math.PI / 4;
        g.add(plinth, keep, roof);
      } else if (node.kind === 'ruins') {
        for (const px of [-0.9, 0.9]) {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 1.4, 6), mats.stone);
          col.position.set(px, 0.7, -0.3);
          g.add(col);
        }
        const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.35, 0.45), mats.stoneDark);
        lintel.position.set(0, 1.45, -0.3);
        lintel.rotation.z = 0.12;
        const chest = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.5, 0.5), mats.gold);
        chest.position.set(0, 0.3, 0.55);
        g.add(lintel, chest);
      } else if (node.kind === 'lair') {
        const skullRock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 0), node.id === 'lair_sand_wyrm' ? sandMat : mats.stoneDark);
        skullRock.position.set(0, 0.8, -0.6);
        const totem = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 2.2, 6), mats.woodDark);
        totem.position.set(-1.1, 1.1, 0.2);
        const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), mats.emberGlow);
        flame.position.set(-1.1, 2.35, 0.2);
        g.add(skullRock, totem, flame);

        const mType =
          node.id === 'lair_troll'
            ? 'troll'
            : node.id === 'lair_frost_wolves'
              ? 'frost_wolf'
              : node.id === 'lair_sand_wyrm'
                ? 'sand_wyrm'
                : 'goblin';
        const mVis = createEnemyVisual(mType, mats);
        mVis.root.scale.setScalar(node.id === 'lair_troll' || node.id === 'lair_sand_wyrm' ? 0.92 : 1.1);
        mVis.root.position.set(0.6, 0.1, 0.9);
        g.add(mVis.root);
        this.idleMonsters.push({ nodeId: node.id, vis: mVis, basePos: mVis.root.position.clone(), seed: node.col });
      } else if (node.kind === 'enemy_empire' && node.id === 'sunreach') {
        // Sand-colored walled city with domes & tall crimson/gold banners
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.3, 5.4), sandMat);
        plinth.position.y = 0.15;
        g.add(plinth);
        for (const [wx, wz, ww, wd] of [
          [0, -2.3, 4.8, 0.38],
          [0, 2.3, 4.8, 0.38],
          [-2.3, 0, 0.38, 4.8],
          [2.3, 0, 0.38, 4.8],
        ]) {
          const wall = new THREE.Mesh(new THREE.BoxGeometry(ww, 1.05, wd), sandMat);
          wall.position.set(wx, 0.72, wz);
          wall.castShadow = true;
          g.add(wall);
        }
        // Tall corner banners
        for (const [cx, cz] of [[-2.3, -2.3], [2.3, -2.3], [-2.3, 2.3], [2.3, 2.3]]) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.2, 6), mats.gold);
          pole.position.set(cx, 1.8, cz);
          const flag = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.45, 0.08), sunAccent);
          flag.position.set(cx + 0.4, 3.0, cz);
          g.add(pole, flag);
        }
        // Domed Royal Palace
        const palace = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.6, 2.1), sandMat);
        palace.position.y = 1.05;
        const dome = new THREE.Mesh(new THREE.SphereGeometry(1.05, 10, 8), mats.gold);
        dome.position.y = 2.05;
        const subDome1 = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), sunAccent);
        subDome1.position.set(-1.1, 1.4, -0.7);
        const subDome2 = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), sunAccent);
        subDome2.position.set(1.1, 1.4, 0.7);
        g.add(palace, dome, subDome1, subDome2);

        const threat = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.45, 0),
          new THREE.MeshBasicMaterial({ color: 0xff4222 }),
        );
        threat.position.set(0, 4.1, 0);
        threat.visible = false;
        g.add(threat);
        this.threatBeacons.set('sunreach', threat);
      } else if (node.kind === 'enemy_empire') {
        // Detailed walled Ironhold city miniature
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.3, 5.2), mats.stoneDark);
        plinth.position.y = 0.15;
        g.add(plinth);
        for (const [wx, wz, ww, wd] of [
          [0, -2.2, 4.6, 0.4],
          [0, 2.2, 4.6, 0.4],
          [-2.2, 0, 0.4, 4.6],
          [2.2, 0, 0.4, 4.6],
        ]) {
          const wall = new THREE.Mesh(new THREE.BoxGeometry(ww, 1.25, wd), mats.stone);
          wall.position.set(wx, 0.8, wz);
          wall.castShadow = true;
          g.add(wall);
        }
        for (const [cx, cz] of [
          [-2.2, -2.2],
          [2.2, -2.2],
          [-2.2, 2.2],
          [2.2, 2.2],
        ]) {
          const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.45, 1.9, 6), mats.stoneDark);
          tw.position.set(cx, 1.1, cz);
          const cap = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.7, 6), mats.roofBlue);
          cap.position.set(cx, 2.35, cz);
          g.add(tw, cap);
        }
        const keep = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.0, 1.7), mats.stone);
        keep.position.y = 1.2;
        const spire = new THREE.Mesh(new THREE.ConeGeometry(1.3, 1.4, 4), mats.roofSlate);
        spire.position.y = 2.9;
        spire.rotation.y = Math.PI / 4;
        g.add(keep, spire);

        const threat = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.45, 0),
          new THREE.MeshBasicMaterial({ color: 0xff4222 }),
        );
        threat.position.set(0, 4.2, 0);
        threat.visible = false;
        g.add(threat);
        this.threatBeacons.set('ironhold', threat);
      } else if (node.kind === 'teaser') {
        const base = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.4, 0.35, 8), mats.stone);
        base.position.y = 0.18;
        const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.2, 2.8, 6), mats.plaster);
        spire.position.y = 1.7;
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 8), mats.gold);
        dome.position.y = 3.2;
        g.add(base, spire, dome);
      }

      this.nodeGroups.set(node.id, g);
      this.root.add(g);
    }
  }

  private buildFogOfWar(): void {
    const count = WORLD_MAP_COLS * WORLD_MAP_ROWS;
    const cloudGeo = new THREE.DodecahedronGeometry(1.55, 0);
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xdce6ef,
      roughness: 0.98,
      metalness: 0,
      flatShading: true,
    });
    this.fogMesh = new THREE.InstancedMesh(cloudGeo, cloudMat, count);
    this.fogMesh.frustumCulled = false;
    this.root.add(this.fogMesh);
  }

  private buildActorsAndPaths(mats: MaterialPalette): void {
    this.scoutActor = createFriendlyUnitVisual('scout', mats);
    this.scoutActor.root.scale.setScalar(1.35);
    this.scoutActor.root.visible = false;
    this.root.add(this.scoutActor.root);

    this.armyBannerGroup = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.0, 6), mats.woodDark);
    pole.position.y = 1.5;
    this.armyBannerCloth = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.8, 4, 1), mats.bannerCloth);
    this.armyBannerCloth.geometry.translate(0.7, 0, 0);
    this.armyBannerCloth.position.set(0, 2.55, 0);
    const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), mats.gold);
    finial.position.y = 3.1;
    const miniShield = createFriendlyUnitVisual('swordsman', mats);
    miniShield.root.position.set(-0.6, 0, 0.5);
    this.armyBannerGroup.add(pole, this.armyBannerCloth, finial, miniShield.root);
    this.armyBannerGroup.visible = false;
    this.root.add(this.armyBannerGroup);

    const dotGeo = new THREE.SphereGeometry(0.26, 6, 5);
    this.scoutPathDots = new THREE.InstancedMesh(
      dotGeo,
      new THREE.MeshBasicMaterial({ color: 0x35d6c3 }),
      48,
    );
    this.scoutPathDots.frustumCulled = false;
    this.root.add(this.scoutPathDots);

    this.armyPathDots = new THREE.InstancedMesh(
      dotGeo,
      new THREE.MeshBasicMaterial({ color: 0xf5b942 }),
      48,
    );
    this.armyPathDots.frustumCulled = false;
    this.root.add(this.armyPathDots);

    // Pooled low-poly covered merchant wagons (max 6 simultaneous active caravans)
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0xf0e4c8, roughness: 0.9, flatShading: true });
    for (let i = 0; i < 6; i++) {
      const wagon = new THREE.Group();
      const bed = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.24, 1.4), mats.wood);
      bed.position.y = 0.36;
      const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 1.28, 7, 1, false, 0, Math.PI), canopyMat);
      canopy.rotation.z = Math.PI / 2;
      canopy.rotation.y = Math.PI / 2;
      canopy.position.y = 0.48;
      const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.1, 8);
      wheelGeo.rotateZ(Math.PI / 2);
      for (const [wx, wz] of [[-0.5, -0.45], [0.5, -0.45], [-0.5, 0.45], [0.5, 0.45]]) {
        const w = new THREE.Mesh(wheelGeo, mats.woodDark);
        w.position.set(wx, 0.24, wz);
        wagon.add(w);
      }
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.32), mats.gold);
      crate.position.set(0, 0.56, 0.65);
      wagon.add(bed, canopy, crate);
      wagon.visible = false;
      this.caravanWagons.push(wagon);
      this.root.add(wagon);
    }

    // Golden sparkling Treasure X marker (for rare treasure map drops)
    this.treasureXGroup = new THREE.Group();
    const barGeo = new THREE.BoxGeometry(2.1, 0.24, 0.42);
    const arm1 = new THREE.Mesh(barGeo, mats.gold);
    arm1.rotation.y = Math.PI / 4;
    const arm2 = new THREE.Mesh(barGeo, mats.gold);
    arm2.rotation.y = -Math.PI / 4;
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.45, 0),
      new THREE.MeshStandardMaterial({ color: 0xffd24a, emissive: 0xc97b12, emissiveIntensity: 0.7, roughness: 0.25 }),
    );
    gem.position.y = 1.45;
    this.treasureXGroup.add(arm1, arm2, gem);
    this.treasureXGroup.visible = false;
    this.root.add(this.treasureXGroup);
  }

  public sync(
    world: WorldMapState,
    elapsed: number,
    activeCaravans: Array<{ routeId: TradeRouteId; progress: number }> = [],
    treasureSpot: { col: number; row: number } | null = null,
  ): void {
    this.waterMat.uniforms.uTime.value = elapsed;

    let idx = 0;
    for (let r = 0; r < WORLD_MAP_ROWS; r++) {
      for (let c = 0; c < WORLD_MAP_COLS; c++) {
        const revealed = world.fog[idx] === 1;
        if (revealed) {
          _mat4.makeScale(0, 0, 0);
          this.fogMesh.setMatrixAt(idx, _mat4);
        } else {
          const p = mapTileToWorld(c, r);
          const bob = Math.sin(elapsed * 0.9 + c * 0.7 + r * 0.5) * 0.18;
          _vec3.set(p.x, 3.6 + bob, p.z);
          _quat.setFromEuler(new THREE.Euler(0, c + r, 0));
          _scale.set(1.25, 0.72, 1.25);
          _mat4.compose(_vec3, _quat, _scale);
          this.fogMesh.setMatrixAt(idx, _mat4);
        }
        idx++;
      }
    }
    this.fogMesh.instanceMatrix.needsUpdate = true;

    const teaser = this.nodeGroups.get('next_empire');
    if (teaser) {
      teaser.visible = world.sunreachConquered;
    }

    for (const vid of ['ironhold', 'sunreach'] as const) {
      const beacon = this.threatBeacons.get(vid);
      const v = world.vassals[vid];
      if (beacon && v) {
        beacon.visible = v.conquered && !v.rebelled && v.monsterThreat.active;
        if (beacon.visible) {
          beacon.rotation.y = elapsed * 2.8;
          beacon.position.y = 4.1 + Math.sin(elapsed * 5) * 0.3;
        }
      }
    }

    for (const m of this.idleMonsters) {
      const cleared = world.clearedLairs.includes(m.nodeId);
      m.vis.root.visible = !cleared;
      if (!cleared) {
        animateUnitVisual(m.vis, 'idle', 100, 100, elapsed, m.seed, 0);
      }
    }

    if (world.scoutMission) {
      const sm = world.scoutMission;
      const wp = mapTileToWorld(sm.currentCol, sm.currentRow);
      this.scoutActor.root.visible = true;
      this.scoutActor.root.position.set(wp.x, Math.max(0.1, mapHeightAt(wp.x, wp.z)), wp.z);
      animateUnitVisual(this.scoutActor, 'moving', 100, 100, elapsed, 1, 0);
      this.updateDots(this.scoutPathDots, sm.path);
    } else {
      this.scoutActor.root.visible = false;
      this.scoutPathDots.count = 0;
    }

    if (world.armyMarch) {
      const am = world.armyMarch;
      const wp = mapTileToWorld(am.currentCol, am.currentRow);
      this.armyBannerGroup.visible = true;
      this.armyBannerGroup.position.set(wp.x, Math.max(0.1, mapHeightAt(wp.x, wp.z)), wp.z);
      this.armyBannerCloth.rotation.y = Math.sin(elapsed * 5.0) * 0.3;
      this.updateDots(this.armyPathDots, am.path);
    } else {
      this.armyBannerGroup.visible = false;
      this.armyPathDots.count = 0;
    }

    // Active merchant caravan wagons moving smoothly along route waypoints
    for (let i = 0; i < this.caravanWagons.length; i++) {
      const wagon = this.caravanWagons[i];
      const c = activeCaravans[i];
      const route = c ? TRADE_ROUTES.find((r) => r.id === c.routeId) : null;
      if (!c || !route || route.waypoints.length < 2) {
        wagon.visible = false;
        continue;
      }
      const prog = Math.max(0, Math.min(1, c.progress));
      const segCount = route.waypoints.length - 1;
      const scaled = prog * segCount;
      const idxSeg = Math.min(segCount - 1, Math.floor(scaled));
      const localT = scaled - idxSeg;
      const a = mapTileToWorld(route.waypoints[idxSeg].col, route.waypoints[idxSeg].row);
      const b = mapTileToWorld(route.waypoints[idxSeg + 1].col, route.waypoints[idxSeg + 1].row);
      const x = a.x + (b.x - a.x) * localT;
      const z = a.z + (b.z - a.z) * localT;
      wagon.visible = true;
      wagon.position.set(x, Math.max(0.12, mapHeightAt(x, z)) + Math.abs(Math.sin(elapsed * 6 + i)) * 0.04, z);
      wagon.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
    }

    if (treasureSpot) {
      const tp = mapTileToWorld(treasureSpot.col, treasureSpot.row);
      this.treasureXGroup.visible = true;
      this.treasureXGroup.position.set(tp.x, Math.max(0.25, mapHeightAt(tp.x, tp.z)) + 0.25, tp.z);
      const gem = this.treasureXGroup.children[2];
      if (gem) {
        gem.rotation.y = elapsed * 2.2;
        gem.position.y = 1.35 + Math.sin(elapsed * 3.5) * 0.28;
      }
    } else {
      this.treasureXGroup.visible = false;
    }
  }

  private updateDots(mesh: THREE.InstancedMesh, path: Array<{ col: number; row: number }>): void {
    let count = 0;
    for (let s = 0; s < path.length - 1; s++) {
      const a = mapTileToWorld(path[s].col, path[s].row);
      const b = mapTileToWorld(path[s + 1].col, path[s + 1].row);
      const dist = Math.hypot(b.x - a.x, b.z - a.z);
      const steps = Math.max(2, Math.floor(dist / 1.7));
      for (let k = 0; k < steps && count < 48; k++) {
        const f = k / steps;
        const x = a.x + (b.x - a.x) * f;
        const z = a.z + (b.z - a.z) * f;
        _vec3.set(x, Math.max(0.35, mapHeightAt(x, z) + 0.35), z);
        _quat.identity();
        _scale.setScalar(1);
        _mat4.compose(_vec3, _quat, _scale);
        mesh.setMatrixAt(count++, _mat4);
      }
    }
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
  }

  public getPickTargets(): THREE.Object3D[] {
    return Array.from(this.nodeGroups.values()).filter((g) => g.visible);
  }
}
