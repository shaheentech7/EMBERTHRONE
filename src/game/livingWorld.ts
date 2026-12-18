import * as THREE from 'three';
import { BUILDINGS, TILE_SIZE } from './config';
import type { SeasonType } from './config';
import type { BuildingInstance } from './rules';
import type { TerrainStyleId } from './platformConfig';

export type GroundSurfaceType = 'grass' | 'stone' | 'sand' | 'snow';

export interface InteractiveProp {
  id: string;
  kind: 'crop' | 'tree' | 'rock' | 'campfire' | 'torch';
  label: string;
  x: number;
  z: number;
  cooldown: number; // harvest/chop/mine respawn timer (0 = ready)
  lit?: boolean; // torches
}

export interface RoamingAnimal {
  id: string;
  species: 'chicken' | 'sheep' | 'dog' | 'bird';
  x: number;
  z: number;
  targetX: number;
  targetZ: number;
  yaw: number;
  pauseTimer: number;
  happyTimer: number;
  phase: number;
}

export interface WorldInteractionCandidate {
  kind:
    | 'hammer_build'
    | 'collect_resource'
    | 'harvest_crop'
    | 'chop_tree'
    | 'mine_rock'
    | 'light_torch'
    | 'sit_campfire'
    | 'pet_animal'
    | 'pet_companion'
    | 'mount_toggle';
  label: string;
  targetId?: string;
  x: number;
  z: number;
  distance: number;
}

export function worldCoordToCell(wx: number, wz: number, gridSize: number): { gx: number; gz: number } {
  const half = (gridSize * TILE_SIZE) / 2;
  const gx = Math.max(0, Math.min(gridSize - 1, Math.floor((wx + half) / TILE_SIZE)));
  const gz = Math.max(0, Math.min(gridSize - 1, Math.floor((wz + half) / TILE_SIZE)));
  return { gx, gz };
}

export function cellToWorldCoord(gx: number, gz: number, gridSize: number): { x: number; z: number } {
  const half = (gridSize * TILE_SIZE) / 2;
  return {
    x: -half + (gx + 0.5) * TILE_SIZE,
    z: -half + (gz + 0.5) * TILE_SIZE,
  };
}

export function buildWalkableGrid(buildings: BuildingInstance[], gridSize: number): Uint8Array {
  const grid = new Uint8Array(gridSize * gridSize);
  grid.fill(1);
  for (const b of buildings) {
    if (b.status === 'rubble') continue;
    const size = BUILDINGS[b.type]?.size ?? 1;
    for (let dz = 0; dz < size; dz++) {
      for (let dx = 0; dx < size; dx++) {
        const cx = b.gx + dx;
        const cz = b.gz + dz;
        if (cx >= 0 && cx < gridSize && cz >= 0 && cz < gridSize) {
          grid[cz * gridSize + cx] = 0;
        }
      }
    }
  }
  return grid;
}

export function findGridPath(
  startX: number,
  startZ: number,
  targetX: number,
  targetZ: number,
  buildings: BuildingInstance[],
  gridSize: number,
): Array<{ x: number; z: number }> {
  const grid = buildWalkableGrid(buildings, gridSize);
  const startCell = worldCoordToCell(startX, startZ, gridSize);
  let goalCell = worldCoordToCell(targetX, targetZ, gridSize);

  // If clicked inside a building footprint, snap goal to nearest walkable border tile
  if (grid[goalCell.gz * gridSize + goalCell.gx] === 0) {
    let bestD = Infinity;
    let bestCell = goalCell;
    for (let r = 1; r <= 4; r++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          const nx = goalCell.gx + dx;
          const nz = goalCell.gz + dz;
          if (nx < 0 || nx >= gridSize || nz < 0 || nz >= gridSize) continue;
          if (grid[nz * gridSize + nx] === 1) {
            const d = dx * dx + dz * dz;
            if (d < bestD) {
              bestD = d;
              bestCell = { gx: nx, gz: nz };
            }
          }
        }
      }
      if (bestD < Infinity) break;
    }
    goalCell = bestCell;
  }

  if (startCell.gx === goalCell.gx && startCell.gz === goalCell.gz) {
    return [{ x: targetX, z: targetZ }];
  }

  const total = gridSize * gridSize;
  const gScore = new Float32Array(total).fill(Infinity);
  const fScore = new Float32Array(total).fill(Infinity);
  const cameFrom = new Int32Array(total).fill(-1);
  const closed = new Uint8Array(total);

  const startIdx = startCell.gz * gridSize + startCell.gx;
  const goalIdx = goalCell.gz * gridSize + goalCell.gx;
  grid[startIdx] = 1; // Ensure agent can leave starting tile even if overlapping

  gScore[startIdx] = 0;
  fScore[startIdx] = Math.hypot(goalCell.gx - startCell.gx, goalCell.gz - startCell.gz);

  const open: number[] = [startIdx];
  const dirs: Array<[number, number, number]> = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, 1.414],
    [-1, 1, 1.414],
    [1, -1, 1.414],
    [-1, -1, 1.414],
  ];

  let iter = 0;
  const maxIter = Math.min(2200, total);
  while (open.length > 0 && iter++ < maxIter) {
    let bestPos = 0;
    for (let i = 1; i < open.length; i++) {
      if (fScore[open[i]] < fScore[open[bestPos]]) bestPos = i;
    }
    const cur = open[bestPos];
    if (cur === goalIdx) {
      const cells: Array<{ x: number; z: number }> = [];
      let trace = cur;
      while (trace !== -1 && trace !== startIdx) {
        const cx = trace % gridSize;
        const cz = Math.floor(trace / gridSize);
        cells.push(cellToWorldCoord(cx, cz, gridSize));
        trace = cameFrom[trace];
      }
      cells.reverse();
      if (cells.length > 0) {
        const last = cells[cells.length - 1];
        if (Math.hypot(last.x - targetX, last.z - targetZ) < TILE_SIZE * 1.1) {
          cells[cells.length - 1] = { x: targetX, z: targetZ };
        }
      }
      return cells;
    }

    open.splice(bestPos, 1);
    closed[cur] = 1;
    const cx = cur % gridSize;
    const cz = Math.floor(cur / gridSize);

    for (const [dx, dz, cost] of dirs) {
      const nx = cx + dx;
      const nz = cz + dz;
      if (nx < 0 || nx >= gridSize || nz < 0 || nz >= gridSize) continue;
      const nIdx = nz * gridSize + nx;
      if (closed[nIdx] || grid[nIdx] === 0) continue;
      // Avoid diagonal corner clipping across occupied tiles
      if (dx !== 0 && dz !== 0) {
        if (grid[cz * gridSize + nx] === 0 || grid[nz * gridSize + cx] === 0) continue;
      }

      const tentativeG = gScore[cur] + cost;
      if (tentativeG < gScore[nIdx]) {
        cameFrom[nIdx] = cur;
        gScore[nIdx] = tentativeG;
        fScore[nIdx] = tentativeG + Math.hypot(goalCell.gx - nx, goalCell.gz - nz);
        if (!open.includes(nIdx)) open.push(nIdx);
      }
    }
  }

  // Safe fallback straight waypoint
  const resolved = cellToWorldCoord(goalCell.gx, goalCell.gz, gridSize);
  return [resolved];
}

export function detectGroundSurface(
  x: number,
  z: number,
  terrainStyle: TerrainStyleId,
  season: SeasonType,
): GroundSurfaceType {
  if (terrainStyle === 'frozen_north' || season === 'winter') {
    if (Math.abs(x) < 1.8 || Math.abs(z) < 1.8) return 'stone';
    return 'snow';
  }
  if (terrainStyle === 'desert_dunes') {
    if (Math.abs(x) < 1.6 && Math.abs(z) < 1.6) return 'stone';
    return 'sand';
  }
  if (terrainStyle === 'volcanic_ash') {
    return 'stone';
  }
  // Stone avenues along X=0 or Z=0 plaza
  if (Math.abs(x) < 1.5 || Math.abs(z) < 1.5) return 'stone';
  // Eastern sandy river shoreline
  if (x > 34) return 'sand';
  return 'grass';
}

export function createDefaultInteractiveProps(): InteractiveProp[] {
  return [
    { id: 'prop_campfire', kind: 'campfire', label: 'Village Campfire', x: -3.2, z: 4.8, cooldown: 0, lit: true },
    { id: 'prop_torch_n', kind: 'torch', label: 'North Plaza Torch', x: -1.8, z: -7.5, cooldown: 0, lit: true },
    { id: 'prop_torch_s', kind: 'torch', label: 'South Plaza Torch', x: 1.8, z: 7.5, cooldown: 0, lit: true },
    { id: 'prop_torch_e', kind: 'torch', label: 'East Gate Torch', x: 8.5, z: 1.8, cooldown: 0, lit: false },
    { id: 'prop_crop_1', kind: 'crop', label: 'Wild Berry Bush', x: -13.5, z: 10.5, cooldown: 0 },
    { id: 'prop_crop_2', kind: 'crop', label: 'Golden Wheat Patch', x: 12.5, z: 11.5, cooldown: 0 },
    { id: 'prop_tree_1', kind: 'tree', label: 'Oak Timber', x: -19.0, z: -14.5, cooldown: 0 },
    { id: 'prop_tree_2', kind: 'tree', label: 'Pine Timber', x: 19.0, z: -15.5, cooldown: 0 },
    { id: 'prop_rock_1', kind: 'rock', label: 'Valley Boulder', x: -20.5, z: 4.5, cooldown: 0 },
    { id: 'prop_rock_2', kind: 'rock', label: 'River Stone Vein', x: 22.5, z: 3.5, cooldown: 0 },
  ];
}

export function createDefaultRoamingAnimals(): RoamingAnimal[] {
  return [
    { id: 'anim_chick_1', species: 'chicken', x: -5, z: -5, targetX: -3, targetZ: -6, yaw: 0, pauseTimer: 0.8, happyTimer: 0, phase: 0.4 },
    { id: 'anim_chick_2', species: 'chicken', x: -6.5, z: -4.2, targetX: -7, targetZ: -3, yaw: 1, pauseTimer: 1.2, happyTimer: 0, phase: 1.5 },
    { id: 'anim_chick_3', species: 'chicken', x: -9.5, z: 5.8, targetX: -8, targetZ: 4.5, yaw: 0.6, pauseTimer: 0.9, happyTimer: 0, phase: 2.0 },
    { id: 'anim_sheep_1', species: 'sheep', x: 9, z: -8, targetX: 11, targetZ: -7, yaw: 0.5, pauseTimer: 1.5, happyTimer: 0, phase: 2.2 },
    { id: 'anim_sheep_2', species: 'sheep', x: 10.5, z: -10, targetX: 8.5, targetZ: -11, yaw: 2, pauseTimer: 0.5, happyTimer: 0, phase: 3.1 },
    { id: 'anim_sheep_3', species: 'sheep', x: -11.5, z: -9.5, targetX: -9.5, targetZ: -10.5, yaw: 1.4, pauseTimer: 1.1, happyTimer: 0, phase: 4.4 },
    { id: 'anim_dog_1', species: 'dog', x: 3.2, z: 4.5, targetX: 1.5, targetZ: 5.5, yaw: 0, pauseTimer: 1.0, happyTimer: 0, phase: 4.0 },
    { id: 'anim_bird_1', species: 'bird', x: -2.2, z: 8.5, targetX: -3.5, targetZ: 9.5, yaw: 0, pauseTimer: 0.9, happyTimer: 0, phase: 5.1 },
  ];
}

export function findNearestWorldInteraction(
  px: number,
  pz: number,
  buildings: BuildingInstance[],
  props: InteractiveProp[],
  animals: RoamingAnimal[],
  gridSize: number,
  hasCompanion: boolean,
  hasMount: boolean,
): WorldInteractionCandidate | null {
  const candidates: WorldInteractionCandidate[] = [];

  for (const b of buildings) {
    const cfg = BUILDINGS[b.type];
    if (!cfg) continue;
    const half = (gridSize * TILE_SIZE) / 2;
    const cx = -half + (b.gx + cfg.size / 2) * TILE_SIZE;
    const cz = -half + (b.gz + cfg.size / 2) * TILE_SIZE;
    const dist = Math.hypot(cx - px, cz - pz) - cfg.size * 0.65;
    if (dist <= 3.6) {
      if (b.status === 'constructing' || b.status === 'upgrading') {
        candidates.push({
          kind: 'hammer_build',
          label: `Help Build ${cfg.name}`,
          targetId: b.id,
          x: cx,
          z: cz,
          distance: Math.max(0, dist),
        });
      } else if (cfg.produces && b.storedResource >= 1) {
        candidates.push({
          kind: 'collect_resource',
          label: `Collect ${cfg.produces}`,
          targetId: b.id,
          x: cx,
          z: cz,
          distance: Math.max(0, dist),
        });
      }
    }
  }

  for (const p of props) {
    if (p.cooldown > 0 && p.kind !== 'campfire' && p.kind !== 'torch') continue;
    const d = Math.hypot(p.x - px, p.z - pz);
    if (d <= 3.2) {
      if (p.kind === 'crop') {
        candidates.push({ kind: 'harvest_crop', label: `Harvest ${p.label}`, targetId: p.id, x: p.x, z: p.z, distance: d });
      } else if (p.kind === 'tree') {
        candidates.push({ kind: 'chop_tree', label: `Chop ${p.label}`, targetId: p.id, x: p.x, z: p.z, distance: d });
      } else if (p.kind === 'rock') {
        candidates.push({ kind: 'mine_rock', label: `Mine ${p.label}`, targetId: p.id, x: p.x, z: p.z, distance: d });
      } else if (p.kind === 'campfire') {
        candidates.push({ kind: 'sit_campfire', label: 'Rest at Campfire', targetId: p.id, x: p.x, z: p.z, distance: d });
      } else if (p.kind === 'torch') {
        candidates.push({
          kind: 'light_torch',
          label: p.lit ? 'Douse Torch' : 'Light Plaza Torch',
          targetId: p.id,
          x: p.x,
          z: p.z,
          distance: d,
        });
      }
    }
  }

  for (const a of animals) {
    const d = Math.hypot(a.x - px, a.z - pz);
    if (d <= 2.9) {
      candidates.push({
        kind: 'pet_animal',
        label: `Pet ${a.species[0].toUpperCase()}${a.species.slice(1)}`,
        targetId: a.id,
        x: a.x,
        z: a.z,
        distance: d,
      });
    }
  }

  candidates.sort((a, b) => a.distance - b.distance);
  if (candidates.length > 0) return candidates[0];

  if (hasCompanion) {
    return { kind: 'pet_companion', label: 'Pet Companion', x: px, z: pz, distance: 1.5 };
  }
  if (hasMount) {
    return { kind: 'mount_toggle', label: 'Mount / Dismount', x: px, z: pz, distance: 2.0 };
  }
  return null;
}

export function buildInteractivePropMesh(prop: InteractiveProp): {
  group: THREE.Group;
  flame?: THREE.Mesh;
  topMesh?: THREE.Object3D;
  light?: THREE.PointLight;
} {
  const group = new THREE.Group();
  group.userData.propId = prop.id;
  group.position.set(prop.x, 0, prop.z);

  if (prop.kind === 'campfire') {
    const ash = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.72, 0.08, 8),
      new THREE.MeshStandardMaterial({ color: 0x3b3532, roughness: 0.95 }),
    );
    ash.position.y = 0.04;
    group.add(ash);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const log = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.09, 0.95, 5),
        new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.88 }),
      );
      log.rotation.z = Math.PI / 2;
      log.rotation.y = a;
      log.position.set(Math.cos(a) * 0.14, 0.12, Math.sin(a) * 0.14);
      group.add(log);
    }
    for (const side of [-1, 1]) {
      const seat = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.15, 1.15, 6),
        new THREE.MeshStandardMaterial({ color: 0x6b472c, roughness: 0.85 }),
      );
      seat.rotation.z = Math.PI / 2;
      seat.position.set(0, 0.15, side * 1.25);
      seat.castShadow = true;
      group.add(seat);
    }
    const flame = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 0),
      new THREE.MeshBasicMaterial({ color: 0xff7b29 }),
    );
    flame.position.y = 0.34;
    const light = new THREE.PointLight(0xff8938, 1.2, 9, 1.5);
    light.position.y = 0.55;
    group.add(flame, light);
    return { group, flame, light };
  }

  if (prop.kind === 'torch') {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.1, 1.45, 6),
      new THREE.MeshStandardMaterial({ color: 0x4f3524, roughness: 0.85 }),
    );
    post.position.y = 0.72;
    post.castShadow = true;
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.09, 0.16, 6),
      new THREE.MeshStandardMaterial({ color: 0x4b4f54, metalness: 0.6 }),
    );
    cup.position.y = 1.46;
    const flame = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14, 0),
      new THREE.MeshBasicMaterial({ color: 0xff7f2e }),
    );
    flame.position.y = 1.64;
    flame.visible = Boolean(prop.lit);
    const light = new THREE.PointLight(0xff9238, prop.lit ? 1.4 : 0, 10, 1.6);
    light.position.y = 1.7;
    group.add(post, cup, flame, light);
    return { group, flame, light };
  }

  if (prop.kind === 'crop') {
    const topMesh = new THREE.Group();
    const isBerry = prop.id.includes('1');
    const baseMat = new THREE.MeshStandardMaterial({
      color: isBerry ? 0x479443 : 0xebc246,
      roughness: 0.76,
      flatShading: true,
    });
    const glowRing = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.72, 16),
      new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.68, side: THREE.DoubleSide }),
    );
    glowRing.rotation.x = -Math.PI / 2;
    glowRing.position.y = 0.04;
    topMesh.add(glowRing);
    for (let i = 0; i < 4; i++) {
      const tuft = new THREE.Mesh(
        isBerry ? new THREE.DodecahedronGeometry(0.24, 0) : new THREE.ConeGeometry(0.18, 0.56, 5),
        baseMat,
      );
      const a = (i / 4) * Math.PI * 2;
      tuft.position.set(Math.cos(a) * 0.22, isBerry ? 0.24 : 0.28, Math.sin(a) * 0.22);
      tuft.castShadow = true;
      topMesh.add(tuft);
      if (isBerry) {
        const berry = new THREE.Mesh(new THREE.SphereGeometry(0.065, 5, 4), new THREE.MeshBasicMaterial({ color: 0xf24455 }));
        berry.position.set(tuft.position.x + 0.12, 0.34, tuft.position.z + 0.08);
        topMesh.add(berry);
      }
    }
    group.add(topMesh);
    return { group, topMesh };
  }

  if (prop.kind === 'tree') {
    const topMesh = new THREE.Group();
    const glowRing = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 0.94, 16),
      new THREE.MeshBasicMaterial({ color: 0x8ef576, transparent: true, opacity: 0.56, side: THREE.DoubleSide }),
    );
    glowRing.rotation.x = -Math.PI / 2;
    glowRing.position.y = 0.04;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.24, 1.35, 6),
      new THREE.MeshStandardMaterial({ color: 0x6e4a2e, roughness: 0.88 }),
    );
    trunk.position.y = 0.67;
    trunk.castShadow = true;
    const canopy = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.92, 0),
      new THREE.MeshStandardMaterial({ color: 0x529b4a, roughness: 0.78, flatShading: true }),
    );
    canopy.position.y = 1.85;
    canopy.castShadow = true;
    topMesh.add(glowRing, trunk, canopy);
    group.add(topMesh);
    return { group, topMesh };
  }

  // Rock with bright cyan crystal highlight ring
  const glowRing = new THREE.Mesh(
    new THREE.RingGeometry(0.72, 0.9, 16),
    new THREE.MeshBasicMaterial({ color: 0x7ae8f5, transparent: true, opacity: 0.62, side: THREE.DoubleSide }),
  );
  glowRing.rotation.x = -Math.PI / 2;
  glowRing.position.y = 0.04;
  const rock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.62, 0),
    new THREE.MeshStandardMaterial({ color: 0x91979e, roughness: 0.82, flatShading: true }),
  );
  rock.position.y = 0.42;
  rock.scale.set(1.2, 0.85, 1.0);
  rock.castShadow = true;
  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.22, 0),
    new THREE.MeshStandardMaterial({
      color: 0x6ae6f5,
      emissive: 0x269fb0,
      emissiveIntensity: 0.55,
      roughness: 0.25,
      metalness: 0.4,
      flatShading: true,
    }),
  );
  crystal.position.set(0.24, 0.74, 0.12);
  const topMesh = new THREE.Group();
  topMesh.add(glowRing, rock, crystal);
  group.add(topMesh);
  return { group, topMesh };
}

export function buildRoamingAnimalMesh(species: RoamingAnimal['species']): {
  group: THREE.Group;
  legs: THREE.Mesh[];
  head: THREE.Group;
} {
  const group = new THREE.Group();
  const legs: THREE.Mesh[] = [];
  const head = new THREE.Group();

  if (species === 'chicken') {
    const wMat = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.8, flatShading: true });
    const beakMat = new THREE.MeshStandardMaterial({ color: 0xf2a938, roughness: 0.5 });
    const combMat = new THREE.MeshStandardMaterial({ color: 0xd63c32, roughness: 0.7 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 5), wMat);
    body.scale.set(0.9, 0.85, 1.25);
    body.position.y = 0.22;
    body.castShadow = true;
    head.position.set(0, 0.34, 0.14);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 5), wMat);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.08, 4), beakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.z = 0.1;
    const comb = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.07, 0.08), combMat);
    comb.position.set(0, 0.1, 0);
    head.add(skull, beak, comb);
    const legGeo = new THREE.BoxGeometry(0.03, 0.12, 0.03);
    for (const sx of [-0.06, 0.06]) {
      const leg = new THREE.Mesh(legGeo, beakMat);
      leg.position.set(sx, 0.06, 0);
      group.add(leg);
      legs.push(leg);
    }
    group.add(body, head);
  } else if (species === 'sheep') {
    const woolMat = new THREE.MeshStandardMaterial({ color: 0xf0ebe1, roughness: 0.95, flatShading: true });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x322b26, roughness: 0.85 });
    const body = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), woolMat);
    body.scale.set(1.0, 0.9, 1.25);
    body.position.y = 0.36;
    body.castShadow = true;
    head.position.set(0, 0.42, 0.3);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.15, 0.2), darkMat);
    head.add(skull);
    const legGeo = new THREE.BoxGeometry(0.06, 0.22, 0.06);
    for (const [lx, lz] of [[-0.1, 0.15], [0.1, 0.15], [-0.1, -0.15], [0.1, -0.15]]) {
      const leg = new THREE.Mesh(legGeo, darkMat);
      leg.position.set(lx, 0.11, lz);
      group.add(leg);
      legs.push(leg);
    }
    group.add(body, head);
  } else if (species === 'dog') {
    const furMat = new THREE.MeshStandardMaterial({ color: 0xb87f47, roughness: 0.8, flatShading: true });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.38), furMat);
    body.position.y = 0.25;
    body.castShadow = true;
    head.position.set(0, 0.36, 0.2);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.18), furMat);
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.14), new THREE.MeshStandardMaterial({ color: 0xd64134 }));
    collar.position.set(0, -0.07, -0.04);
    head.add(skull, collar);
    const legGeo = new THREE.BoxGeometry(0.05, 0.16, 0.05);
    for (const [lx, lz] of [[-0.07, 0.13], [0.07, 0.13], [-0.07, -0.13], [0.07, -0.13]]) {
      const leg = new THREE.Mesh(legGeo, furMat);
      leg.position.set(lx, 0.08, lz);
      group.add(leg);
      legs.push(leg);
    }
    group.add(body, head);
  } else {
    // Perched/hopping songbird
    const bMat = new THREE.MeshStandardMaterial({ color: 0x58a2d6, roughness: 0.7, flatShading: true });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 5), bMat);
    body.position.y = 0.12;
    head.position.set(0, 0.2, 0.08);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.065, 5, 4), bMat);
    head.add(skull);
    group.add(body, head);
  }

  return { group, legs, head };
}
