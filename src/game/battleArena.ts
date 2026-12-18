import * as THREE from 'three';
import { HeroId } from './config';
import { MaterialPalette } from './materials';
import { BattleState, BattleStructure } from './rules';
import {
  animateUnitVisual,
  ArticulatedUnitVisual,
  createEnemyVisual,
  createFriendlyUnitVisual,
  createHeroVisual,
} from './units';

interface StructureVisual {
  root: THREE.Group;
  intactGroup: THREE.Group;
  rubbleGroup: THREE.Group;
  hpBg: THREE.Mesh;
  hpFill: THREE.Mesh;
  fireMeshes: THREE.Mesh[];
}

export class BattleArenaVisuals {
  public readonly root = new THREE.Group();
  private arenaGroup = new THREE.Group();
  private groundMesh!: THREE.Mesh;
  private groundMat!: THREE.MeshStandardMaterial;
  private lushProps: THREE.Object3D[] = [];
  private desertProps: THREE.Object3D[] = [];

  private structVisuals = new Map<string, StructureVisual>();
  private unitVisuals = new Map<string, ArticulatedUnitVisual>();
  private heroVisuals = new Map<HeroId, ArticulatedUnitVisual>();
  private defenderVisuals = new Map<string, ArticulatedUnitVisual>();
  private trapVisuals = new Map<string, THREE.Group>();
  private burningVisuals = new Map<string, THREE.Group>();

  private deployZoneRing!: THREE.Mesh;
  private mats: MaterialPalette;
  private activeBattleKey = '';

  constructor(mats: MaterialPalette) {
    this.mats = mats;
    this.root.add(this.arenaGroup);
    this.buildBackdropTerrain();
  }

  private buildBackdropTerrain(): void {
    this.groundMat = new THREE.MeshStandardMaterial({ color: 0x5c8c42, roughness: 0.94, flatShading: true });
    this.groundMesh = new THREE.Mesh(new THREE.PlaneGeometry(110, 110, 24, 24), this.groundMat);
    this.groundMesh.rotation.x = -Math.PI / 2;
    this.groundMesh.receiveShadow = true;
    this.root.add(this.groundMesh);

    this.deployZoneRing = new THREE.Mesh(
      new THREE.RingGeometry(14.5, 15.2, 48),
      new THREE.MeshBasicMaterial({ color: 0x57db76, side: THREE.DoubleSide, transparent: true, opacity: 0.45 }),
    );
    this.deployZoneRing.rotation.x = -Math.PI / 2;
    this.deployZoneRing.position.y = 0.04;
    this.root.add(this.deployZoneRing);

    const rockGeo = new THREE.DodecahedronGeometry(1.1, 0);
    const treeTrunk = new THREE.CylinderGeometry(0.18, 0.28, 1.5, 6);
    treeTrunk.translate(0, 0.75, 0);
    const treeCone = new THREE.ConeGeometry(1.2, 2.5, 7);
    treeCone.translate(0, 2.3, 0);
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x366430, roughness: 0.86, flatShading: true });
    const sandstoneMat = new THREE.MeshStandardMaterial({ color: 0xb87846, roughness: 0.9, flatShading: true });

    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const dist = 25 + (i % 4) * 3.8;
      const x = Math.cos(a) * dist;
      const z = Math.sin(a) * dist;

      // Lush props
      if (i % 3 === 0) {
        const rock = new THREE.Mesh(rockGeo, this.mats.stoneDark);
        rock.position.set(x, 0.5, z);
        rock.scale.set(1.2, 0.85, 1.0);
        rock.castShadow = true;
        this.root.add(rock);
        this.lushProps.push(rock);
      } else {
        const t = new THREE.Mesh(treeTrunk, this.mats.woodDark);
        const c = new THREE.Mesh(treeCone, pineMat);
        t.position.set(x, 0, z);
        c.position.set(x, 0, z);
        t.castShadow = true;
        c.castShadow = true;
        this.root.add(t, c);
        this.lushProps.push(t, c);
      }

      // Desert sandstone spires & dunes
      const spire = new THREE.Mesh(rockGeo, sandstoneMat);
      spire.position.set(x, 0.75, z);
      spire.scale.set(1.3 + (i % 3) * 0.4, 1.0 + (i % 4) * 0.55, 1.1);
      spire.castShadow = true;
      spire.visible = false;
      this.root.add(spire);
      this.desertProps.push(spire);
    }
  }

  public clearArena(): void {
    while (this.arenaGroup.children.length > 0) {
      this.arenaGroup.remove(this.arenaGroup.children[0]);
    }
    this.structVisuals.clear();
    this.unitVisuals.clear();
    this.heroVisuals.clear();
    this.defenderVisuals.clear();
    this.trapVisuals.clear();
    this.burningVisuals.clear();
    this.activeBattleKey = '';
  }

  private buildStructureVisual(s: BattleStructure, isDesert: boolean): StructureVisual {
    const root = new THREE.Group();
    root.position.set(s.x, 0, s.z);
    const intact = new THREE.Group();
    const rubble = new THREE.Group();
    const fireMeshes: THREE.Mesh[] = [];

    const sandMat = new THREE.MeshStandardMaterial({ color: 0xd9b87a, roughness: 0.88, flatShading: true });
    const sunCrimson = new THREE.MeshStandardMaterial({ color: 0xba3826, roughness: 0.72, flatShading: true });
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x39a8c9,
      roughness: 0.2,
      metalness: 0.1,
      emissive: new THREE.Color(0x104c63),
      emissiveIntensity: 0.35,
    });

    const addBox = (parent: THREE.Object3D, w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      m.receiveShadow = true;
      parent.add(m);
      return m;
    };

    const wallMat = isDesert ? sandMat : this.mats.stone;

    if (s.kind === 'wall') {
      addBox(intact, s.w, 2.0, s.d, wallMat, 0, 1.0, 0);
      addBox(intact, s.w * 0.95, 0.32, s.d * 0.9, isDesert ? this.mats.thatch : this.mats.stoneDark, 0, 2.15, 0);
    } else if (s.kind === 'gate') {
      const horiz = s.w > s.d;
      if (horiz) {
        addBox(intact, 1.1, 2.8, s.d, wallMat, -s.w * 0.36, 1.4, 0);
        addBox(intact, 1.1, 2.8, s.d, wallMat, s.w * 0.36, 1.4, 0);
        addBox(intact, s.w, 0.7, s.d, wallMat, 0, 2.7, 0);
        addBox(intact, s.w * 0.56, 2.1, 0.35, this.mats.woodDark, 0, 1.05, 0);
      } else {
        addBox(intact, s.w, 2.8, 1.1, wallMat, 0, 1.4, -s.d * 0.36);
        addBox(intact, s.w, 2.8, 1.1, wallMat, 0, 1.4, s.d * 0.36);
        addBox(intact, s.w, 0.7, s.d, wallMat, 0, 2.7, 0);
        addBox(intact, 0.35, 2.1, s.d * 0.56, this.mats.woodDark, 0, 1.05, 0);
      }
    } else if (s.kind === 'tower') {
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.05, 3.8, 8), wallMat);
      cyl.position.y = 1.9;
      cyl.castShadow = true;
      intact.add(cyl);
      addBox(intact, 2.2, 0.35, 2.2, this.mats.woodDark, 0, 3.9, 0);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.45, 1.1, 4), isDesert ? sunCrimson : this.mats.roofBlue);
      roof.position.y = 4.6;
      roof.rotation.y = Math.PI / 4;
      intact.add(roof);
      const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), this.mats.emberGlow);
      flame.position.y = 5.3;
      intact.add(flame);
      fireMeshes.push(flame);
    } else if (s.kind === 'tent') {
      const tent = new THREE.Mesh(new THREE.ConeGeometry(1.85, 2.0, 6), sunCrimson);
      tent.position.y = 1.0;
      tent.castShadow = true;
      const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), this.mats.gold);
      cap.position.y = 2.1;
      intact.add(tent, cap);
      addBox(intact, 0.9, 0.6, 0.9, this.mats.wood, 1.2, 0.3, 0.9);
    } else if (s.kind === 'water_cistern') {
      addBox(intact, 3.3, 0.55, 3.3, sandMat, 0, 0.27, 0);
      const pool = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.35, 2.5), waterMat);
      pool.position.set(0, 0.45, 0);
      intact.add(pool);
      for (const [cx, cz] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 2.0, 6), sandMat);
        col.position.set(cx, 1.2, cz);
        intact.add(col);
      }
      addBox(intact, 3.1, 0.25, 3.1, this.mats.plaster, 0, 2.25, 0);
    } else if (s.kind === 'armoury') {
      addBox(intact, 3.3, 1.65, 2.8, sandMat, 0, 0.85, 0);
      addBox(intact, 3.5, 0.28, 3.0, sunCrimson, 0, 1.8, 0);
      // Weapon racks outside
      addBox(intact, 1.4, 0.8, 0.35, this.mats.woodDark, 0, 0.4, 1.6);
      addBox(intact, 0.45, 0.55, 0.2, this.mats.gold, -0.45, 0.75, 1.8);
      addBox(intact, 0.45, 0.55, 0.2, this.mats.iron, 0.45, 0.75, 1.8);
    } else if (s.kind === 'royal_palace') {
      addBox(intact, 5.4, 0.45, 5.4, sandMat, 0, 0.22, 0);
      addBox(intact, 4.3, 2.6, 4.1, this.mats.plaster, 0, 1.75, 0);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(1.75, 14, 10), this.mats.gold);
      dome.position.y = 3.25;
      dome.castShadow = true;
      intact.add(dome);
      const finial = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.85, 6), this.mats.gold);
      finial.position.y = 5.3;
      intact.add(finial);
      for (const [tx, tz] of [[-2.2, -2.0], [2.2, -2.0], [-2.2, 2.0], [2.2, 2.0]]) {
        const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 3.2, 8), sandMat);
        tw.position.set(tx, 1.6, tz);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), sunCrimson);
        cap.position.set(tx, 3.35, tz);
        intact.add(tw, cap);
      }
      const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), this.mats.emberGlow);
      flame.position.set(0, 1.4, 2.25);
      intact.add(flame);
      fireMeshes.push(flame);
    } else if (s.kind === 'barracks') {
      addBox(intact, 3.2, 1.8, 2.6, this.mats.stone, 0, 0.9, 0);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(2.3, 1.3, 4), this.mats.roofBlue);
      roof.position.y = 2.45;
      roof.rotation.y = Math.PI / 4;
      intact.add(roof);
    } else if (s.kind === 'granary') {
      const silo = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 2.2, 10), this.mats.plaster);
      silo.position.set(0, 1.1, 0);
      silo.castShadow = true;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.4, 1.0, 10), this.mats.thatch);
      roof.position.set(0, 2.7, 0);
      addBox(intact, 1.1, 0.85, 1.1, this.mats.cropGold, 1.35, 0.42, 0.6);
      intact.add(silo, roof);
    } else if (s.kind === 'powder_store') {
      addBox(intact, 2.6, 1.5, 2.4, this.mats.woodDark, 0, 0.75, 0);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(2.0, 1.1, 4), this.mats.roofRed);
      roof.position.y = 2.05;
      roof.rotation.y = Math.PI / 4;
      intact.add(roof);
      for (const kx of [-0.7, 0.7]) {
        const keg = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.68, 8), this.mats.roofRed);
        keg.position.set(kx, 0.34, 1.45);
        intact.add(keg);
      }
      const warnGlow = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), this.mats.emberGlow);
      warnGlow.position.set(0, 1.4, 1.25);
      intact.add(warnGlow);
      fireMeshes.push(warnGlow);
    } else if (s.kind === 'throne_hall') {
      addBox(intact, 5.2, 0.45, 5.2, this.mats.stoneDark, 0, 0.22, 0);
      addBox(intact, 4.1, 2.8, 3.8, this.mats.stone, 0, 1.8, 0);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 2.1, 4), this.mats.roofBlue);
      roof.position.y = 4.25;
      roof.rotation.y = Math.PI / 4;
      const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), this.mats.gold);
      crown.position.y = 5.6;
      intact.add(roof, crown);
      for (const [tx, tz] of [[-2.2, -2.0], [2.2, -2.0], [-2.2, 2.0], [2.2, 2.0]]) {
        const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 3.3, 8), this.mats.stoneDark);
        tw.position.set(tx, 1.65, tz);
        intact.add(tw);
        const br = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), this.mats.emberGlow);
        br.position.set(tx, 3.45, tz);
        intact.add(br);
        fireMeshes.push(br);
      }
    } else {
      const mound = new THREE.Mesh(new THREE.DodecahedronGeometry(1.4, 0), isDesert ? sandMat : this.mats.stoneDark);
      mound.position.y = 0.9;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 2.8, 6), this.mats.woodDark);
      pole.position.set(0.8, 1.4, 0.4);
      const ember = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), this.mats.emberGlow);
      ember.position.set(0.8, 2.95, 0.4);
      intact.add(mound, pole, ember);
      fireMeshes.push(ember);
    }

    // Rubble state
    addBox(rubble, s.w * 0.85, 0.25, s.d * 0.85, this.mats.rubbleChar, 0, 0.12, 0);
    for (let i = 0; i < 4; i++) {
      const b = addBox(rubble, 0.65, 0.4, 0.55, wallMat, (i - 1.5) * 0.55, 0.3, ((i % 2) - 0.5) * 0.6);
      b.rotation.set(i * 0.5, i * 0.8, 0.2);
    }
    const rEmber = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), this.mats.emberGlow);
    rEmber.position.set(0, 0.35, 0);
    rubble.add(rEmber);
    fireMeshes.push(rEmber);

    const barW = Math.max(1.4, Math.min(3.4, s.w * 0.8));
    const barY = s.kind === 'throne_hall' || s.kind === 'royal_palace' ? 6.2 : s.kind === 'tower' ? 5.8 : 3.4;
    const hpBg = new THREE.Mesh(
      new THREE.PlaneGeometry(barW, 0.16),
      new THREE.MeshBasicMaterial({ color: 0x1a120d, side: THREE.DoubleSide }),
    );
    hpBg.position.set(0, barY, 0);
    hpBg.rotation.x = -Math.PI / 4;
    const hpFill = new THREE.Mesh(
      new THREE.PlaneGeometry(barW - 0.08, 0.11),
      new THREE.MeshBasicMaterial({ color: 0xe8613c, side: THREE.DoubleSide }),
    );
    hpFill.position.set(0, barY, 0.01);
    hpFill.rotation.x = -Math.PI / 4;

    root.add(intact, rubble, hpBg, hpFill);
    return { root, intactGroup: intact, rubbleGroup: rubble, hpBg, hpFill, fireMeshes };
  }

  public sync(battle: BattleState, elapsed: number): void {
    const key = `${battle.target}:${battle.structures.length}`;
    if (this.activeBattleKey !== key) {
      this.clearArena();
      this.activeBattleKey = key;
      this.groundMat.color.setHex(battle.isDesert ? 0xd4af68 : 0x5c8c42);
      this.lushProps.forEach((p) => (p.visible = !battle.isDesert));
      this.desertProps.forEach((p) => (p.visible = battle.isDesert));

      for (const s of battle.structures) {
        const sv = this.buildStructureVisual(s, battle.isDesert);
        this.structVisuals.set(s.id, sv);
        this.arenaGroup.add(sv.root);
      }
      this.deployZoneRing.visible = battle.target === 'ironhold' || battle.target === 'sunreach';
      this.deployZoneRing.scale.setScalar(battle.target === 'sunreach' ? 0.88 : 1.0);
    }

    // Structures
    for (const s of battle.structures) {
      const sv = this.structVisuals.get(s.id);
      if (!sv) continue;
      sv.intactGroup.visible = !s.destroyed;
      sv.rubbleGroup.visible = s.destroyed && !s.open;
      const ratio = Math.max(0, Math.min(1, s.hp / Math.max(1, s.maxHp)));
      const showHp = !s.destroyed && ratio < 0.99;
      sv.hpBg.visible = showHp;
      sv.hpFill.visible = showHp;
      sv.hpFill.scale.x = Math.max(0.01, ratio);
      const barW = (sv.hpBg.geometry as THREE.PlaneGeometry).parameters.width;
      sv.hpFill.position.x = -(1 - ratio) * (barW * 0.47);
      sv.fireMeshes.forEach((f, idx) => {
        const p = 0.88 + Math.sin(elapsed * 10 + idx * 1.9) * 0.18;
        f.scale.set(p, p * 1.15, p);
      });
    }

    // Traps (Sunreach spike pits & hidden archers)
    for (const t of battle.traps) {
      const show = t.revealed || t.triggered;
      let tv = this.trapVisuals.get(t.id);
      if (show && !tv) {
        tv = new THREE.Group();
        tv.position.set(t.x, 0.04, t.z);
        if (t.kind === 'spike_pit') {
          const pit = new THREE.Mesh(
            new THREE.CircleGeometry(1.15, 10),
            new THREE.MeshBasicMaterial({ color: 0x2b1d14, transparent: true, opacity: 0.85 }),
          );
          pit.rotation.x = -Math.PI / 2;
          tv.add(pit);
          for (let k = 0; k < 5; k++) {
            const ang = (k / 5) * Math.PI * 2;
            const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.55, 4), this.mats.iron);
            spike.position.set(Math.cos(ang) * 0.48, 0.25, Math.sin(ang) * 0.48);
            tv.add(spike);
          }
        } else {
          const ring = new THREE.Mesh(
            new THREE.RingGeometry(0.75, 1.0, 12),
            new THREE.MeshBasicMaterial({ color: 0xff6238, side: THREE.DoubleSide, transparent: true, opacity: 0.72 }),
          );
          ring.rotation.x = -Math.PI / 2;
          const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 0), this.mats.thatch);
          bush.position.y = 0.35;
          tv.add(ring, bush);
        }
        this.trapVisuals.set(t.id, tv);
        this.arenaGroup.add(tv);
      }
      if (tv) {
        tv.visible = show;
        tv.scale.setScalar(t.triggered ? 0.55 : 1.0);
      }
    }

    // Burning ground zones (Emberseer Fireburst)
    const seenBurn = new Set<string>();
    for (const bz of battle.burningZones) {
      seenBurn.add(bz.id);
      let bv = this.burningVisuals.get(bz.id);
      if (!bv) {
        bv = new THREE.Group();
        bv.position.set(bz.x, 0.06, bz.z);
        const scorch = new THREE.Mesh(
          new THREE.CircleGeometry(bz.radius, 24),
          new THREE.MeshBasicMaterial({ color: 0xff5a18, transparent: true, opacity: 0.32 }),
        );
        scorch.rotation.x = -Math.PI / 2;
        bv.add(scorch);
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2;
          const r = bz.radius * (0.25 + (k % 3) * 0.24);
          const fl = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.9, 5), this.mats.emberGlow);
          fl.position.set(Math.cos(a) * r, 0.45, Math.sin(a) * r);
          bv.add(fl);
        }
        this.burningVisuals.set(bz.id, bv);
        this.arenaGroup.add(bv);
      }
      bv.children.forEach((ch, idx) => {
        if (idx > 0) {
          ch.scale.y = 0.75 + Math.sin(elapsed * 12 + idx) * 0.35;
        }
      });
    }
    for (const [id, bv] of this.burningVisuals.entries()) {
      if (!seenBurn.has(id)) {
        this.arenaGroup.remove(bv);
        this.burningVisuals.delete(id);
      }
    }

    // Sync Heroes
    const seenH = new Set<HeroId>();
    for (let i = 0; i < battle.heroes.length; i++) {
      const h = battle.heroes[i];
      if (h.fallen) continue;
      seenH.add(h.id);
      let vis = this.heroVisuals.get(h.id);
      if (!vis) {
        vis = createHeroVisual(h.id, this.mats);
        this.heroVisuals.set(h.id, vis);
        this.arenaGroup.add(vis.root);
      }
      vis.root.position.set(h.x, 0, h.z);
      vis.root.rotation.y = h.yaw;
      if (vis.selectionRing) {
        vis.selectionRing.visible = battle.selectedHeroId === h.id;
      }
      if (vis.auraRing) {
        vis.auraRing.visible = h.abilityActiveRemaining > 0;
        if (vis.auraRing.visible) {
          const pulse = 0.96 + Math.sin(elapsed * 6) * 0.04;
          vis.auraRing.scale.setScalar(pulse);
        }
      }
      animateUnitVisual(vis, h.state, h.hp, h.maxHp, elapsed, i * 2.1, h.attackCooldown);
    }
    for (const [id, vis] of this.heroVisuals.entries()) {
      if (!seenH.has(id)) {
        this.arenaGroup.remove(vis.root);
        this.heroVisuals.delete(id);
      }
    }

    // Sync player deployed units
    const seenU = new Set<string>();
    for (let i = 0; i < battle.deployedUnits.length; i++) {
      const u = battle.deployedUnits[i];
      seenU.add(u.id);
      let vis = this.unitVisuals.get(u.id);
      if (!vis) {
        vis = createFriendlyUnitVisual(u.type, this.mats);
        this.unitVisuals.set(u.id, vis);
        this.arenaGroup.add(vis.root);
      }
      vis.root.position.set(u.x, 0, u.z);
      vis.root.rotation.y = u.yaw;
      animateUnitVisual(vis, u.state, u.hp, u.maxHp, elapsed, i * 1.4, u.attackCooldown);
    }
    for (const [id, vis] of this.unitVisuals.entries()) {
      if (!seenU.has(id)) {
        this.arenaGroup.remove(vis.root);
        this.unitVisuals.delete(id);
      }
    }

    // Sync enemy defenders
    const seenD = new Set<string>();
    for (let i = 0; i < battle.defenders.length; i++) {
      const d = battle.defenders[i];
      seenD.add(d.id);
      let vis = this.defenderVisuals.get(d.id);
      if (!vis) {
        vis = createEnemyVisual(d.type, this.mats);
        this.defenderVisuals.set(d.id, vis);
        this.arenaGroup.add(vis.root);
      }
      vis.root.position.set(d.x, 0, d.z);
      vis.root.rotation.y = d.yaw;
      const anim = d.state === 'dying' ? 'dying' : d.state === 'attacking' ? 'attacking' : d.state === 'marching' ? 'moving' : 'idle';
      animateUnitVisual(vis, anim, d.hp, d.maxHp, elapsed, i * 1.7, d.attackCooldown, d.deathTimer, Boolean(d.burrowed));
    }
    for (const [id, vis] of this.defenderVisuals.entries()) {
      if (!seenD.has(id)) {
        this.arenaGroup.remove(vis.root);
        this.defenderVisuals.delete(id);
      }
    }
  }

  public pickHeroId(raycaster: THREE.Raycaster): HeroId | null {
    const targets: THREE.Object3D[] = [];
    this.heroVisuals.forEach((v) => targets.push(v.root));
    if (targets.length === 0) return null;
    const hits = raycaster.intersectObjects(targets, true);
    if (hits.length === 0) return null;
    let obj: THREE.Object3D | null = hits[0].object;
    while (obj) {
      if (obj.userData && typeof obj.userData.heroId === 'string') {
        return obj.userData.heroId as HeroId;
      }
      obj = obj.parent;
    }
    return null;
  }
}
