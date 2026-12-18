import * as THREE from 'three';
import type { MaterialPalette } from './materials';

export function BUILD_DEFAULT_FALLBACK(id: string, mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.25, 3.2), mats.stoneDark);
  base.position.y = 0.12;
  g.add(base);

  if (id === 'well') {
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.75, 10), mats.stone);
    rim.position.y = 0.62;
    const water = new THREE.Mesh(
      new THREE.CircleGeometry(0.7, 10),
      new THREE.MeshStandardMaterial({ color: 0x3b9ec4, roughness: 0.2 }),
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.96;
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.35, 0.16), mats.woodDark);
    p1.position.set(-0.72, 1.25, 0);
    const p2 = p1.clone();
    p2.position.x = 0.72;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.75, 4), mats.roofBlue);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 2.15;
    g.add(rim, water, p1, p2, roof);
    return g;
  }

  if (id === 'fire_tower') {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.9, 2.4, 8), mats.stone);
    tower.position.y = 1.4;
    const tank = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.55, 0.7, 8),
      new THREE.MeshStandardMaterial({ color: 0x3696c9, roughness: 0.3 }),
    );
    tank.position.y = 2.9;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.8, 0.7, 8), mats.roofRed);
    roof.position.y = 3.55;
    g.add(tower, tank, roof);
    return g;
  }

  // Library / Academy or generic Hall
  const hall = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.5, 2.0), mats.plaster);
  hall.position.y = 1.0;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.85, 1.05, 4), mats.roofBlue);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 2.25;
  const spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), mats.gold);
  spire.position.y = 2.92;
  g.add(hall, roof, spire);
  return g;
}
