import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  AlertTriangle,
  Camera,
  Castle,
  Check,
  CloudRain,
  CloudSnow,
  Copy,
  Eraser,
  Eye,
  FlipHorizontal,
  FlipVertical,
  Footprints,
  Layers,
  Moon,
  Move,
  Paintbrush,
  Redo2,
  RotateCw,
  Search,
  Shield,
  Sparkles,
  Sun,
  Swords,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import {
  CASTLE_CATEGORIES,
  CASTLE_PIECES,
  CASTLE_TEMPLATES,
  CastleCategory8,
  CastleSiegeReport,
  computeCastleStats,
  getCastlePieceCap,
  getCastlePieceDef,
  serializeCastleBlueprint,
  simulateCastleSiegeTest,
} from '../game/castleCatalog';
import { createMaterialPalette, MaterialPalette } from '../game/materials';
import { buildModularBuildingLOD, MODEL_STYLES, ModelStyle } from '../game/modularModels';
import type { CompactCastlePiece, GameState } from '../game/rules';
import { detectSoftwareWebGL } from '../game/renderer';

type BuilderTool = 'place' | 'line' | 'select' | 'sculpt_up' | 'sculpt_flat';
type StudioLighting = 'day' | 'night' | 'rain' | 'snow';

interface CastleBuilderModalProps {
  empireLevel: number;
  isCreative?: boolean;
  initialDesign?: GameState['castleDesign'];
  onSaveCastle: (design: NonNullable<GameState['castleDesign']>, snapshotDataUrl?: string) => void;
  onOpenGallery?: (currentDesign: NonNullable<GameState['castleDesign']>) => void;
  onClose: () => void;
}

const CELL_STEP = 2.0;
const GRID_HALF = 7; // -7..+7 => 15x15 buildable cells

function clonePieces(list: CompactCastlePiece[]): CompactCastlePiece[] {
  return list.map((p) => ({ ...p }));
}

export const CastleBuilderModal: React.FC<CastleBuilderModalProps> = ({
  empireLevel,
  isCreative = false,
  initialDesign,
  onSaveCastle,
  onOpenGallery,
  onClose,
}) => {
  const initialPieces = useMemo(
    () =>
      initialDesign?.pieces?.length
        ? serializeCastleBlueprint(initialDesign.pieces, 500)
        : clonePieces(CASTLE_TEMPLATES[0].pieces),
    [initialDesign],
  );

  const [castleName, setCastleName] = useState(initialDesign?.name || 'Citadel of Embervale');
  const [pieces, setPieces] = useState<CompactCastlePiece[]>(initialPieces);
  const [history, setHistory] = useState<{ past: CompactCastlePiece[][]; future: CompactCastlePiece[][] }>({
    past: [],
    future: [],
  });

  const [activeCategory, setActiveCategory] = useState<CastleCategory8>('walls');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPieceId, setSelectedPieceId] = useState<string>(CASTLE_PIECES[0].id);
  const [activeStyle, setActiveStyle] = useState<ModelStyle>('Stone');
  const [paintColor, setPaintColor] = useState<string>('');
  const [activeLayerY, setActiveLayerY] = useState<number>(0);
  const [rotationStep, setRotationStep] = useState<number>(0);
  const [tool, setTool] = useState<BuilderTool>('place');
  const [mirrorX, setMirrorX] = useState(false);
  const [mirrorZ, setMirrorZ] = useState(false);
  const [selectedPlacedIdx, setSelectedPlacedIdx] = useState<number | null>(null);
  const [clipboardPiece, setClipboardPiece] = useState<CompactCastlePiece | null>(null);
  const [lineStart, setLineStart] = useState<{ x: number; z: number } | null>(null);

  const [lightingMode, setLightingMode] = useState<StudioLighting>('day');
  const [showWeakMarkers, setShowWeakMarkers] = useState(true);
  const [walkThrough, setWalkThrough] = useState(false);
  const [terrainHeights, setTerrainHeights] = useState<Record<string, number>>({});
  const [siegeReport, setSiegeReport] = useState<CastleSiegeReport | null>(null);
  const [siegeRunning, setSiegeRunning] = useState(false);
  const [statusNotice, setStatusNotice] = useState('');

  const pieceCap = getCastlePieceCap(empireLevel, isCreative);
  const stats = useMemo(() => computeCastleStats(pieces), [pieces]);

  const filteredPieces = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return CASTLE_PIECES.filter((p) => {
      if (q) {
        return p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q);
      }
      return p.category === activeCategory;
    });
  }, [activeCategory, searchTerm]);

  const pushPiecesChange = useCallback((nextPieces: CompactCastlePiece[]) => {
    setPieces((prev) => {
      setHistory((h) => ({
        past: [...h.past.slice(-49), clonePieces(prev)],
        future: [],
      }));
      return nextPieces;
    });
  }, []);

  const handleUndo = useCallback(() => {
    setHistory((h) => {
      if (h.past.length === 0) return h;
      const previous = h.past[h.past.length - 1];
      setPieces((curr) => {
        setHistory((hh) => ({
          past: hh.past.slice(0, -1),
          future: [clonePieces(curr), ...hh.future.slice(0, 49)],
        }));
        return previous;
      });
      return h;
    });
  }, []);

  const handleRedo = useCallback(() => {
    setHistory((h) => {
      if (h.future.length === 0) return h;
      const next = h.future[0];
      setPieces((curr) => {
        setHistory((hh) => ({
          past: [...hh.past.slice(-49), clonePieces(curr)],
          future: hh.future.slice(1),
        }));
        return next;
      });
      return h;
    });
  }, []);

  // Viewport refs for interactive Three.js Studio
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const matsRef = useRef<MaterialPalette | null>(null);
  const castleRootRef = useRef<THREE.Group | null>(null);
  const ghostGroupRef = useRef<THREE.Group | null>(null);
  const weakGroupRef = useRef<THREE.Group | null>(null);
  const siegeGroupRef = useRef<THREE.Group | null>(null);
  const groundPlaneRef = useRef<THREE.Mesh | null>(null);
  const lightsRef = useRef<{
    hemi: THREE.HemisphereLight;
    dir: THREE.DirectionalLight;
  } | null>(null);

  const hoverCellRef = useRef<{ x: number; z: number } | null>(null);
  const camOrbitRef = useRef<{ yaw: number; pitch: number; dist: number; panX: number; panZ: number }>({
    yaw: 0.72,
    pitch: 0.68,
    dist: 26,
    panX: 0,
    panZ: 0,
  });
  const walkCamRef = useRef<{ x: number; y: number; z: number; yaw: number; pitch: number }>({
    x: 0,
    y: 1.85,
    z: 9,
    yaw: 0,
    pitch: 0,
  });
  const keysHeldRef = useRef<Set<string>>(new Set());

  const latestPropsRef = useRef({
    pieces,
    tool,
    selectedPieceId,
    activeStyle,
    paintColor,
    activeLayerY,
    rotationStep,
    mirrorX,
    mirrorZ,
    pieceCap,
    selectedPlacedIdx,
    lineStart,
    terrainHeights,
    walkThrough,
  });
  latestPropsRef.current = {
    pieces,
    tool,
    selectedPieceId,
    activeStyle,
    paintColor,
    activeLayerY,
    rotationStep,
    mirrorX,
    mirrorZ,
    pieceCap,
    selectedPlacedIdx,
    lineStart,
    terrainHeights,
    walkThrough,
  };

  // Track keyboard for WASD Walk-Through & Rotate [R]
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      const k = e.key.toLowerCase();
      keysHeldRef.current.add(k);
      if (k === 'r') {
        setRotationStep((prev) => (prev + 1) % 4);
      }
      if ((e.ctrlKey || e.metaKey) && k === 'z') {
        e.preventDefault();
        handleUndo();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysHeldRef.current.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [handleUndo]);

  // Initialize Three.js Studio scene
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const isSoftware = detectSoftwareWebGL();
    const w = Math.max(320, el.clientWidth || 640);
    const h = Math.max(260, el.clientHeight || 420);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftware,
      preserveDrawingBuffer: true,
      powerPreference: 'default',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.setPixelRatio(isSoftware ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    el.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x8bc1e8);
    scene.fog = new THREE.FogExp2(0x8bc1e8, 0.009);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(46, w / h, 0.25, 160);
    cameraRef.current = camera;

    const mats = createMaterialPalette();
    matsRef.current = mats;

    const hemi = new THREE.HemisphereLight(0xfff1d6, 0x3b4d2b, 1.15);
    const dir = new THREE.DirectionalLight(0xfff3db, 2.0);
    dir.position.set(18, 28, 16);
    scene.add(hemi, dir);
    lightsRef.current = { hemi, dir };

    // Ground plateau + grid
    const plateau = new THREE.Mesh(
      new THREE.BoxGeometry(GRID_HALF * 2 * CELL_STEP + 6, 1.2, GRID_HALF * 2 * CELL_STEP + 6),
      new THREE.MeshStandardMaterial({ color: 0x5c8c42, roughness: 0.92, flatShading: true }),
    );
    plateau.position.y = -0.62;
    scene.add(plateau);

    const hitPlane = new THREE.Mesh(
      new THREE.PlaneGeometry((GRID_HALF * 2 + 1) * CELL_STEP, (GRID_HALF * 2 + 1) * CELL_STEP),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hitPlane.rotation.x = -Math.PI / 2;
    hitPlane.position.y = 0.02;
    scene.add(hitPlane);
    groundPlaneRef.current = hitPlane;

    const grid = new THREE.GridHelper((GRID_HALF * 2 + 1) * CELL_STEP, GRID_HALF * 2 + 1, 0xf2d178, 0xb6c79c);
    grid.position.y = 0.03;
    const gmats = Array.isArray(grid.material) ? grid.material : [grid.material];
    gmats.forEach((m) => {
      m.transparent = true;
      m.opacity = 0.45;
    });
    scene.add(grid);

    const castleRoot = new THREE.Group();
    const ghostGroup = new THREE.Group();
    const weakGroup = new THREE.Group();
    const siegeGroup = new THREE.Group();
    scene.add(castleRoot, ghostGroup, weakGroup, siegeGroup);
    castleRootRef.current = castleRoot;
    ghostGroupRef.current = ghostGroup;
    weakGroupRef.current = weakGroup;
    siegeGroupRef.current = siegeGroup;

    const onResize = () => {
      if (!el) return;
      const rw = Math.max(320, el.clientWidth || 640);
      const rh = Math.max(260, el.clientHeight || 420);
      camera.aspect = rw / rh;
      camera.updateProjectionMatrix();
      renderer.setSize(rw, rh);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let timerId = 0;
    let disposed = false;
    let lastMs = performance.now();

    const loop = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.1, (now - lastMs) / 1000);
      lastMs = now;
      const elapsed = now / 1000;

      if (latestPropsRef.current.walkThrough) {
        const wc = walkCamRef.current;
        const spd = 8.5 * dt;
        const fwdX = -Math.sin(wc.yaw);
        const fwdZ = -Math.cos(wc.yaw);
        const rightX = Math.cos(wc.yaw);
        const rightZ = -Math.sin(wc.yaw);
        const keys = keysHeldRef.current;
        if (keys.has('w') || keys.has('arrowup')) {
          wc.x += fwdX * spd;
          wc.z += fwdZ * spd;
        }
        if (keys.has('s') || keys.has('arrowdown')) {
          wc.x -= fwdX * spd;
          wc.z -= fwdZ * spd;
        }
        if (keys.has('a') || keys.has('arrowleft')) {
          wc.x -= rightX * spd;
          wc.z -= rightZ * spd;
        }
        if (keys.has('d') || keys.has('arrowright')) {
          wc.x += rightX * spd;
          wc.z += rightZ * spd;
        }
        wc.x = THREE.MathUtils.clamp(wc.x, -16, 16);
        wc.z = THREE.MathUtils.clamp(wc.z, -16, 16);
        camera.position.set(wc.x, wc.y, wc.z);
        camera.lookAt(
          wc.x - Math.sin(wc.yaw) * Math.cos(wc.pitch) * 6,
          wc.y + Math.sin(wc.pitch) * 6,
          wc.z - Math.cos(wc.yaw) * Math.cos(wc.pitch) * 6,
        );
      } else {
        const orb = camOrbitRef.current;
        const cx = orb.panX + Math.sin(orb.yaw) * Math.cos(orb.pitch) * orb.dist;
        const cy = Math.max(2.5, Math.sin(orb.pitch) * orb.dist);
        const cz = orb.panZ + Math.cos(orb.yaw) * Math.cos(orb.pitch) * orb.dist;
        camera.position.set(cx, cy, cz);
        camera.lookAt(orb.panX, 1.2 + latestPropsRef.current.activeLayerY * 1.1, orb.panZ);
      }

      // Pulse weak markers
      if (weakGroupRef.current) {
        weakGroupRef.current.children.forEach((ch, idx) => {
          ch.position.y = 1.4 + Math.sin(elapsed * 4 + idx) * 0.25;
          ch.rotation.y = elapsed * 2.2;
        });
      }

      // Animate Siege Test attackers if running
      if (siegeGroupRef.current && siegeGroupRef.current.children.length > 0) {
        siegeGroupRef.current.children.forEach((attacker, idx) => {
          const baseZ = (attacker.userData.startZ as number) ?? 15;
          const baseX = (attacker.userData.startX as number) ?? 0;
          const progress = ((elapsed * 0.45 + idx * 0.13) % 1);
          attacker.position.x = THREE.MathUtils.lerp(baseX, 0, progress);
          attacker.position.z = THREE.MathUtils.lerp(baseZ, 1.5, progress);
          attacker.position.y = Math.abs(Math.sin(elapsed * 10 + idx)) * 0.15;
        });
      }

      renderer.render(scene, camera);
      if (isSoftware) {
        timerId = window.setTimeout(loop, 80);
      } else {
        rafId = requestAnimationFrame(loop);
      }
    };
    loop();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
      rendererRef.current = null;
      sceneRef.current = null;
      cameraRef.current = null;
    };
  }, []);

  // Update Studio Lighting & Weather
  useEffect(() => {
    const scene = sceneRef.current;
    const lights = lightsRef.current;
    if (!scene || !lights) return;
    if (lightingMode === 'night') {
      scene.background = new THREE.Color(0x131d33);
      if (scene.fog instanceof THREE.FogExp2) scene.fog.color.setHex(0x131d33);
      lights.hemi.color.setHex(0x6d8cc4);
      lights.hemi.intensity = 0.72;
      lights.dir.color.setHex(0xa8cbff);
      lights.dir.intensity = 1.1;
    } else if (lightingMode === 'rain') {
      scene.background = new THREE.Color(0x526373);
      if (scene.fog instanceof THREE.FogExp2) scene.fog.color.setHex(0x526373);
      lights.hemi.color.setHex(0x9fb5c9);
      lights.hemi.intensity = 0.9;
      lights.dir.color.setHex(0xd4e2f0);
      lights.dir.intensity = 1.25;
    } else if (lightingMode === 'snow') {
      scene.background = new THREE.Color(0xb8d4e8);
      if (scene.fog instanceof THREE.FogExp2) scene.fog.color.setHex(0xb8d4e8);
      lights.hemi.color.setHex(0xebf7ff);
      lights.hemi.intensity = 1.3;
      lights.dir.color.setHex(0xffffff);
      lights.dir.intensity = 1.65;
    } else {
      scene.background = new THREE.Color(0x8bc1e8);
      if (scene.fog instanceof THREE.FogExp2) scene.fog.color.setHex(0x8bc1e8);
      lights.hemi.color.setHex(0xfff1d6);
      lights.hemi.intensity = 1.2;
      lights.dir.color.setHex(0xfff3db);
      lights.dir.intensity = 2.05;
    }
  }, [lightingMode]);

  // Rebuild Castle 3D meshes whenever pieces, terrainHeights, or selected index change
  useEffect(() => {
    const root = castleRootRef.current;
    const mats = matsRef.current;
    if (!root || !mats) return;
    while (root.children.length > 0) {
      root.remove(root.children.pop()!);
    }

    // Terrain raised mounds
    for (const [key, h] of Object.entries(terrainHeights)) {
      if (h <= 0) continue;
      const [gx, gz] = key.split(',').map(Number);
      const mound = new THREE.Mesh(
        new THREE.BoxGeometry(CELL_STEP, h * 0.65, CELL_STEP),
        new THREE.MeshStandardMaterial({ color: 0x678f4b, roughness: 0.92, flatShading: true }),
      );
      mound.position.set(gx * CELL_STEP, h * 0.325, gz * CELL_STEP);
      root.add(mound);
    }

    pieces.forEach((item, idx) => {
      const def = getCastlePieceDef(item.p);
      if (!def) return;
      const colorHex = item.c || def.colorHex;
      const parsedColor = Number.parseInt(colorHex.replace('#', ''), 16);
      const res = buildModularBuildingLOD(
        {
          style: (item.m as ModelStyle) || def.defaultStyle,
          silhouette: 'hall',
          ...(Number.isFinite(parsedColor) ? { accentColor: parsedColor } : {}),
          parts: def.parts,
        },
        CELL_STEP * 0.5,
        2,
        mats,
        'medium',
      );
      const terrainOffset = (terrainHeights[`${item.x},${item.z}`] ?? 0) * 0.65;
      res.modelGroup.position.set(item.x * CELL_STEP, item.y * 1.45 + terrainOffset, item.z * CELL_STEP);
      res.modelGroup.rotation.y = item.r * (Math.PI / 2);
      res.modelGroup.userData.pieceIdx = idx;

      if (selectedPlacedIdx === idx) {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.85, 1.05, 16),
          new THREE.MeshBasicMaterial({ color: 0xffe073, side: THREE.DoubleSide }),
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.06;
        res.modelGroup.add(ring);
      }
      root.add(res.modelGroup);
    });
  }, [pieces, selectedPlacedIdx, terrainHeights]);

  // Rebuild Weak-Point 3D Markers
  useEffect(() => {
    const wg = weakGroupRef.current;
    if (!wg) return;
    while (wg.children.length > 0) {
      wg.remove(wg.children.pop()!);
    }
    if (!showWeakMarkers) return;
    const beaconGeo = new THREE.OctahedronGeometry(0.55, 0);
    const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff5a3d });
    const dirCoords: Record<'north' | 'south' | 'east' | 'west', [number, number]> = {
      north: [0, -GRID_HALF * CELL_STEP],
      south: [0, GRID_HALF * CELL_STEP],
      east: [GRID_HALF * CELL_STEP, 0],
      west: [-GRID_HALF * CELL_STEP, 0],
    };
    for (const dir of stats.weakDirections) {
      const [wx, wz] = dirCoords[dir];
      const marker = new THREE.Mesh(beaconGeo, beaconMat);
      marker.position.set(wx, 1.4, wz);
      wg.add(marker);
    }
  }, [showWeakMarkers, stats.weakDirections]);

  // Ghost Preview updater
  const updateGhostPreview = useCallback((gx: number | null, gz: number | null) => {
    const gg = ghostGroupRef.current;
    const mats = matsRef.current;
    if (!gg || !mats) return;
    while (gg.children.length > 0) {
      gg.remove(gg.children.pop()!);
    }
    if (gx === null || gz === null) return;
    const lp = latestPropsRef.current;
    if (lp.tool !== 'place' && lp.tool !== 'line') return;

    const collision = lp.pieces.some((item) => item.x === gx && item.y === lp.activeLayerY && item.z === gz);
    const valid = !collision && lp.pieces.length < lp.pieceCap;
    const tile = new THREE.Mesh(
      new THREE.BoxGeometry(CELL_STEP * 0.94, 0.25, CELL_STEP * 0.94),
      new THREE.MeshBasicMaterial({
        color: valid ? 0x45eb6b : 0xff4c4c,
        transparent: true,
        opacity: 0.6,
      }),
    );
    const hOff = (lp.terrainHeights[`${gx},${gz}`] ?? 0) * 0.65;
    tile.position.set(gx * CELL_STEP, lp.activeLayerY * 1.45 + hOff + 0.14, gz * CELL_STEP);
    gg.add(tile);
  }, []);

  // Studio Pointer Interactions (Orbit + Grid Raycast Place/Line/Select/Sculpt)
  const dragInfoRef = useRef<{
    downX: number;
    downY: number;
    button: number;
    moved: boolean;
  } | null>(null);

  const raycastGridCell = (clientX: number, clientY: number): { gx: number; gz: number; hitPieceIdx: number | null } | null => {
    const el = mountRef.current;
    const cam = cameraRef.current;
    const plane = groundPlaneRef.current;
    const castleRoot = castleRootRef.current;
    if (!el || !cam || !plane) return null;
    const rect = el.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(ndc, cam);

    let hitPieceIdx: number | null = null;
    if (castleRoot && castleRoot.children.length > 0) {
      const pieceHits = raycaster.intersectObjects(castleRoot.children, true);
      for (const h of pieceHits) {
        let obj: THREE.Object3D | null = h.object;
        while (obj && obj.userData.pieceIdx === undefined) {
          obj = obj.parent;
        }
        if (obj && typeof obj.userData.pieceIdx === 'number') {
          hitPieceIdx = obj.userData.pieceIdx;
          break;
        }
      }
    }

    const hits = raycaster.intersectObject(plane);
    if (!hits.length) return { gx: 0, gz: 0, hitPieceIdx };
    const pt = hits[0].point;
    const gx = Math.max(-GRID_HALF, Math.min(GRID_HALF, Math.round(pt.x / CELL_STEP)));
    const gz = Math.max(-GRID_HALF, Math.min(GRID_HALF, Math.round(pt.z / CELL_STEP)));
    return { gx, gz, hitPieceIdx };
  };

  const handleCanvasClickCell = (gx: number, gz: number, hitPieceIdx: number | null) => {
    const lp = latestPropsRef.current;

    if (lp.tool === 'sculpt_up' || lp.tool === 'sculpt_flat') {
      const key = `${gx},${gz}`;
      setTerrainHeights((prev) => ({
        ...prev,
        [key]: lp.tool === 'sculpt_flat' ? 0 : Math.min(4, (prev[key] ?? 0) + 1),
      }));
      return;
    }

    if (lp.tool === 'select') {
      if (hitPieceIdx !== null) {
        setSelectedPlacedIdx(hitPieceIdx);
      } else if (selectedPlacedIdx !== null) {
        // Move selected piece to tapped cell
        const next = clonePieces(lp.pieces);
        if (next[selectedPlacedIdx]) {
          next[selectedPlacedIdx].x = gx;
          next[selectedPlacedIdx].z = gz;
          next[selectedPlacedIdx].y = lp.activeLayerY;
          pushPiecesChange(next);
        }
      } else {
        const idx = lp.pieces.findIndex((p) => p.x === gx && p.z === gz);
        setSelectedPlacedIdx(idx >= 0 ? idx : null);
      }
      return;
    }

    const buildPieceAt = (
      arr: CompactCastlePiece[],
      x: number,
      z: number,
      pieceId: string,
      style: ModelStyle,
      rot: number,
      color?: string,
    ) => {
      if (arr.length >= lp.pieceCap) return;
      if (arr.some((item) => item.x === x && item.y === lp.activeLayerY && item.z === z)) return;
      arr.push({
        p: pieceId,
        x,
        y: lp.activeLayerY,
        z,
        r: rot,
        m: style,
        ...(color ? { c: color } : {}),
      });
    };

    if (lp.tool === 'line') {
      if (!lp.lineStart) {
        setLineStart({ x: gx, z: gz });
        setStatusNotice(`Line start at (${gx}, ${gz}) — click end cell!`);
      } else {
        const next = clonePieces(lp.pieces);
        const dx = Math.abs(gx - lp.lineStart.x);
        const dz = Math.abs(gz - lp.lineStart.z);
        if (dx >= dz) {
          const minX = Math.min(lp.lineStart.x, gx);
          const maxX = Math.max(lp.lineStart.x, gx);
          for (let x = minX; x <= maxX; x++) {
            buildPieceAt(next, x, lp.lineStart.z, lp.selectedPieceId, lp.activeStyle, 0, lp.paintColor || undefined);
            if (lp.mirrorZ && lp.lineStart.z !== 0) {
              buildPieceAt(next, x, -lp.lineStart.z, lp.selectedPieceId, lp.activeStyle, 0, lp.paintColor || undefined);
            }
          }
        } else {
          const minZ = Math.min(lp.lineStart.z, gz);
          const maxZ = Math.max(lp.lineStart.z, gz);
          for (let z = minZ; z <= maxZ; z++) {
            buildPieceAt(next, lp.lineStart.x, z, lp.selectedPieceId, lp.activeStyle, 1, lp.paintColor || undefined);
            if (lp.mirrorX && lp.lineStart.x !== 0) {
              buildPieceAt(next, -lp.lineStart.x, z, lp.selectedPieceId, lp.activeStyle, 1, lp.paintColor || undefined);
            }
          }
        }
        setLineStart(null);
        setStatusNotice('');
        pushPiecesChange(next);
      }
      return;
    }

    // Place tool (+ Mirror Symmetry X / Z)
    const next = clonePieces(lp.pieces);
    const coords: Array<[number, number]> = [[gx, gz]];
    if (lp.mirrorX && gx !== 0) coords.push([-gx, gz]);
    if (lp.mirrorZ && gz !== 0) coords.push([gx, -gz]);
    if (lp.mirrorX && lp.mirrorZ && gx !== 0 && gz !== 0) coords.push([-gx, -gz]);

    const beforeLen = next.length;
    for (const [cx, cz] of coords) {
      buildPieceAt(next, cx, cz, lp.selectedPieceId, lp.activeStyle, lp.rotationStep, lp.paintColor || undefined);
    }
    if (next.length === beforeLen && beforeLen >= lp.pieceCap) {
      setStatusNotice(`Piece limit reached (${lp.pieceCap}). Upgrade Town Hall or remove pieces.`);
    } else if (next.length > beforeLen) {
      setStatusNotice('');
      pushPiecesChange(next);
    }
  };

  const handleRunSiegeTest = () => {
    const report = simulateCastleSiegeTest(pieces, 260, 480);
    setSiegeReport(report);
    setSiegeRunning(true);
    const sg = siegeGroupRef.current;
    if (sg) {
      while (sg.children.length > 0) sg.remove(sg.children.pop()!);
      const raiderGeo = new THREE.BoxGeometry(0.6, 1.1, 0.6);
      const raiderMat = new THREE.MeshStandardMaterial({ color: 0xc93b2b, roughness: 0.7 });
      for (let i = 0; i < 8; i++) {
        const mesh = new THREE.Mesh(raiderGeo, raiderMat);
        mesh.userData.startX = (i - 3.5) * 2.2;
        mesh.userData.startZ = 15;
        sg.add(mesh);
      }
    }
    window.setTimeout(() => {
      setSiegeRunning(false);
      if (siegeGroupRef.current) {
        while (siegeGroupRef.current.children.length > 0) {
          siegeGroupRef.current.remove(siegeGroupRef.current.children.pop()!);
        }
      }
    }, 5500);
  };

  const captureSnapshot = (): string => {
    if (!rendererRef.current || !sceneRef.current || !cameraRef.current) return '';
    rendererRef.current.render(sceneRef.current, cameraRef.current);
    try {
      return rendererRef.current.domElement.toDataURL('image/png');
    } catch {
      return '';
    }
  };

  const handleExportSnapshotDownload = () => {
    const url = captureSnapshot();
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = `${castleName.replace(/[^a-zA-Z0-9_-]/g, '_') || 'castle'}_snapshot.png`;
    a.click();
    setStatusNotice('Snapshot PNG downloaded!');
  };

  const handleSave = () => {
    const cleanPieces = serializeCastleBlueprint(pieces, pieceCap);
    const snap = captureSnapshot();
    onSaveCastle(
      {
        name: castleName.trim() || 'Citadel of Embervale',
        pieces: cleanPieces,
        updatedAtMs: Date.now(),
      },
      snap || undefined,
    );
    setStatusNotice('Castle saved to kingdom!');
  };

  const selectedPlaced = selectedPlacedIdx !== null ? pieces[selectedPlacedIdx] : null;

  return (
    <div
      role="dialog"
      aria-label="3D Castle Builder Studio"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 sm:p-4 pointer-events-auto"
    >
      <div className="w-full max-w-7xl max-h-[95vh] flex flex-col rounded-2xl border border-[#d4a145]/55 bg-[#1e1510] p-3 sm:p-4 shadow-[0_28px_72px_rgba(0,0,0,0.88)] overflow-hidden">
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#d4a145]/25">
          <div className="flex items-center gap-2.5">
            <Castle className="w-5 h-5 text-[#f0c265]" />
            <div>
              <input
                type="text"
                maxLength={32}
                value={castleName}
                onChange={(e) => setCastleName(e.target.value)}
                aria-label="Castle Name"
                className="bg-[#140d09] border border-[#d4a145]/35 rounded-lg px-2.5 py-1 font-display text-sm sm:text-base font-bold text-[#f7ebd4]"
              />
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-[#2a1f16] border border-[#d4a145]/30 text-xs font-bold text-[#f0c265] tabular-nums">
              Pieces: {pieces.length} / {isCreative ? '∞' : pieceCap}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleUndo}
              disabled={history.past.length === 0}
              title="Undo [Ctrl+Z]"
              className="px-2.5 py-1.5 rounded-lg bg-[#2a1f16] disabled:opacity-40 text-xs font-semibold text-[#f4ebd9] flex items-center gap-1 cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" /> Undo
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={history.future.length === 0}
              className="px-2.5 py-1.5 rounded-lg bg-[#2a1f16] disabled:opacity-40 text-xs font-semibold text-[#f4ebd9] flex items-center gap-1 cursor-pointer"
            >
              <Redo2 className="w-3.5 h-3.5" /> Redo
            </button>
            <button
              type="button"
              onClick={() => setWalkThrough((w) => !w)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer ${
                walkThrough ? 'bg-[#52a6eb] text-[#0c1824]' : 'bg-[#2a1f16] text-[#f4ebd9]'
              }`}
            >
              <Footprints className="w-3.5 h-3.5" /> {walkThrough ? 'Exit Walk (WASD)' : 'Walk Inside'}
            </button>
            <button
              type="button"
              onClick={handleRunSiegeTest}
              className="px-2.5 py-1.5 rounded-lg bg-[#9c3428] hover:bg-[#b53e30] text-xs font-bold text-[#ffe3db] flex items-center gap-1 cursor-pointer"
            >
              <Swords className="w-3.5 h-3.5" /> {siegeRunning ? 'Testing Siege...' : 'Test Siege!'}
            </button>
            {onOpenGallery && (
              <button
                type="button"
                onClick={() =>
                  onOpenGallery({
                    name: castleName.trim() || 'Citadel of Embervale',
                    pieces: serializeCastleBlueprint(pieces, pieceCap),
                    updatedAtMs: Date.now(),
                  })
                }
                className="px-2.5 py-1.5 rounded-lg bg-[#284257] hover:bg-[#33546e] text-xs font-bold text-[#d4ecff] flex items-center gap-1 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" /> Gallery
              </button>
            )}
            <button
              type="button"
              onClick={handleExportSnapshotDownload}
              className="px-2.5 py-1.5 rounded-lg bg-[#2a1f16] text-xs font-semibold text-[#f4ebd9] flex items-center gap-1 cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" /> PNG
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-3.5 py-1.5 rounded-lg bg-[#e2a944] hover:bg-[#f0be5e] text-xs font-bold text-[#1c130d] flex items-center gap-1 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" /> Save Castle
            </button>
            <button
              type="button"
              aria-label="Close Castle Builder"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-[#33241b] text-[#e6d5b8] hover:bg-[#463125] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main Workspace Grid */}
        <div className="flex-1 grid lg:grid-cols-12 gap-3 pt-3 min-h-0 overflow-hidden">
          {/* Left Palette: 8 Categories, Search, Templates, Style */}
          <div className="lg:col-span-4 flex flex-col gap-2 min-h-0 overflow-y-auto wood-scroll pr-1">
            {/* Templates Picker */}
            <div className="p-2.5 rounded-xl bg-[#160f0b] border border-[#d4a145]/25 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-[#f0c265]">
                <span>10 Ready-Made Castle Templates</span>
                <button
                  type="button"
                  onClick={() => pushPiecesChange([])}
                  className="text-[11px] text-[#ff9f8e] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" /> Clear
                </button>
              </div>
              <select
                value=""
                onChange={(e) => {
                  const tmpl = CASTLE_TEMPLATES.find((t) => t.id === e.target.value);
                  if (tmpl) {
                    pushPiecesChange(clonePieces(tmpl.pieces));
                    setActiveStyle(tmpl.theme);
                    setCastleName(tmpl.name);
                    setStatusNotice(`Loaded template: ${tmpl.name}`);
                  }
                }}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#241a13] border border-[#d4a145]/30 text-xs text-[#f4ebd9]"
              >
                <option value="">Load a Castle Template...</option>
                {CASTLE_TEMPLATES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.pieces.length} pcs · {t.theme})
                  </option>
                ))}
              </select>
            </div>

            {/* Style + Layer Y + Search */}
            <div className="p-2.5 rounded-xl bg-[#160f0b] border border-[#d4a145]/25 space-y-2">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-[#cbb99b] absolute left-2.5 top-2" />
                  <input
                    type="text"
                    placeholder="Search 87 castle pieces..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-8 pr-2 py-1.5 rounded-lg bg-[#241a13] border border-[#d4a145]/30 text-xs text-[#f4ebd9]"
                  />
                </div>
                <select
                  aria-label="Material Style"
                  value={activeStyle}
                  onChange={(e) => setActiveStyle(e.target.value as ModelStyle)}
                  className="px-2 py-1.5 rounded-lg bg-[#241a13] border border-[#d4a145]/30 text-xs text-[#f4ebd9]"
                >
                  {MODEL_STYLES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-[#cbb99b] flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5 text-[#f0c265]" /> Layer Y: <b>{activeLayerY}</b>
                </span>
                <div className="flex gap-1">
                  {[0, 1, 2, 3, 4, 5, 6, 7].map((ly) => (
                    <button
                      key={ly}
                      type="button"
                      onClick={() => setActiveLayerY(ly)}
                      className={`w-6 h-6 rounded text-[11px] font-bold cursor-pointer ${
                        activeLayerY === ly ? 'bg-[#e2a944] text-[#1c130d]' : 'bg-[#2a1f16] text-[#cbb99b]'
                      }`}
                    >
                      {ly}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 8 Category Tabs */}
            <div className="flex flex-wrap gap-1">
              {CASTLE_CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setActiveCategory(c.id);
                    setSearchTerm('');
                  }}
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                    activeCategory === c.id && !searchTerm
                      ? 'bg-[#e2a944] text-[#1c130d]'
                      : 'bg-[#2a1f16] text-[#e6d5b8]'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            {/* Pieces Grid */}
            <div className="grid grid-cols-2 gap-1.5 pr-1">
              {filteredPieces.map((piece) => (
                <button
                  key={piece.id}
                  type="button"
                  onClick={() => {
                    setSelectedPieceId(piece.id);
                    setTool('place');
                  }}
                  className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                    selectedPieceId === piece.id && (tool === 'place' || tool === 'line')
                      ? 'border-[#ffe073] bg-[#38271b]'
                      : 'border-[#d4a145]/25 bg-[#19110c] hover:bg-[#261a12]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-bold text-[#f7ebd4] truncate">{piece.name}</span>
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/25"
                      style={{ background: piece.colorHex }}
                    />
                  </div>
                  <div className="text-[10px] text-[#cbb99b] mt-0.5 flex items-center gap-2">
                    <span>Def +{piece.defenseValue}</span>
                    <span>Beauty +{piece.beautyValue}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Center & Right: 3D Interactive Studio + Toolbar + Stats/Weakness Analyzer */}
          <div className="lg:col-span-8 flex flex-col gap-2 min-h-0">
            {/* Tool & Symmetry Bar */}
            <div className="flex flex-wrap items-center justify-between gap-1.5 p-2 rounded-xl bg-[#160f0b] border border-[#d4a145]/25">
              <div className="flex flex-wrap items-center gap-1">
                {(
                  [
                    { id: 'place', label: 'Place', icon: <Castle className="w-3.5 h-3.5" /> },
                    { id: 'line', label: 'Wall Line', icon: <Sparkles className="w-3.5 h-3.5" /> },
                    { id: 'select', label: 'Select/Move', icon: <Move className="w-3.5 h-3.5" /> },
                    { id: 'sculpt_up', label: 'Raise Hill', icon: <Paintbrush className="w-3.5 h-3.5" /> },
                    { id: 'sculpt_flat', label: 'Flatten', icon: <Eraser className="w-3.5 h-3.5" /> },
                  ] as const
                ).map((tb) => (
                  <button
                    key={tb.id}
                    type="button"
                    onClick={() => {
                      setTool(tb.id);
                      setLineStart(null);
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                      tool === tb.id ? 'bg-[#e2a944] text-[#1c130d]' : 'bg-[#2a1f16] text-[#f4ebd9]'
                    }`}
                  >
                    {tb.icon} {tb.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => setRotationStep((r) => (r + 1) % 4)}
                  title="Rotate 90° [R]"
                  className="px-2 py-1.5 rounded-lg bg-[#2a1f16] text-xs font-semibold text-[#f4ebd9] flex items-center gap-1 cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" /> {rotationStep * 90}°
                </button>
                <button
                  type="button"
                  onClick={() => setMirrorX((v) => !v)}
                  className={`px-2 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                    mirrorX ? 'bg-[#52a6eb] text-[#0c1824]' : 'bg-[#2a1f16] text-[#cbb99b]'
                  }`}
                >
                  <FlipHorizontal className="w-3.5 h-3.5" /> Mirror X
                </button>
                <button
                  type="button"
                  onClick={() => setMirrorZ((v) => !v)}
                  className={`px-2 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                    mirrorZ ? 'bg-[#52a6eb] text-[#0c1824]' : 'bg-[#2a1f16] text-[#cbb99b]'
                  }`}
                >
                  <FlipVertical className="w-3.5 h-3.5" /> Mirror Z
                </button>
                <button
                  type="button"
                  onClick={() => setShowWeakMarkers((v) => !v)}
                  className={`px-2 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                    showWeakMarkers ? 'bg-[#7c2e22] text-[#ffd4ca]' : 'bg-[#2a1f16] text-[#cbb99b]'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" /> Weak Spots
                </button>
              </div>
            </div>

            {/* Selected Placed Piece Contextual Bar */}
            {selectedPlaced && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[#2a1f16] border border-[#ffe073]/55 text-xs">
                <span className="font-bold text-[#ffe6aa]">
                  Selected: {getCastlePieceDef(selectedPlaced.p)?.name ?? selectedPlaced.p} ({selectedPlaced.x}, Y{selectedPlaced.y}, {selectedPlaced.z})
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const next = clonePieces(pieces);
                      next[selectedPlacedIdx!].r = (next[selectedPlacedIdx!].r + 1) % 4;
                      pushPiecesChange(next);
                    }}
                    className="px-2 py-1 rounded bg-[#3b2c1f] text-[#f4ebd9] cursor-pointer"
                  >
                    Rotate
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = clonePieces(pieces);
                      next[selectedPlacedIdx!].m = activeStyle;
                      if (paintColor) next[selectedPlacedIdx!].c = paintColor;
                      pushPiecesChange(next);
                    }}
                    className="px-2 py-1 rounded bg-[#3b2c1f] text-[#f4ebd9] cursor-pointer"
                  >
                    Paint {activeStyle}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setClipboardPiece({ ...selectedPlaced });
                      setStatusNotice('Piece copied! Switch to Place or Paste.');
                    }}
                    className="px-2 py-1 rounded bg-[#3b2c1f] text-[#f4ebd9] flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" /> Copy
                  </button>
                  {clipboardPiece && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPieceId(clipboardPiece.p);
                        setActiveStyle((clipboardPiece.m as ModelStyle) || 'Stone');
                        setRotationStep(clipboardPiece.r);
                        setTool('place');
                      }}
                      className="px-2 py-1 rounded bg-[#274c31] text-[#baf7c3] cursor-pointer"
                    >
                      Paste Mode
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const next = pieces.filter((_, i) => i !== selectedPlacedIdx);
                      setSelectedPlacedIdx(null);
                      pushPiecesChange(next);
                    }}
                    className="px-2 py-1 rounded bg-[#69261d] text-[#ffd4ca] cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            )}

            {/* Interactive 3D Viewport */}
            <div className="relative flex-1 min-h-[280px] rounded-xl overflow-hidden border border-[#d4a145]/40 bg-[#120d0a]">
              <div
                ref={mountRef}
                className="w-full h-full cursor-crosshair"
                onPointerDown={(e) => {
                  dragInfoRef.current = { downX: e.clientX, downY: e.clientY, button: e.button, moved: false };
                }}
                onPointerMove={(e) => {
                  if (dragInfoRef.current) {
                    const dx = e.clientX - dragInfoRef.current.downX;
                    const dy = e.clientY - dragInfoRef.current.downY;
                    if (Math.hypot(dx, dy) > 5) dragInfoRef.current.moved = true;
                    if (dragInfoRef.current.moved) {
                      if (walkThrough) {
                        walkCamRef.current.yaw -= dx * 0.005;
                        walkCamRef.current.pitch = THREE.MathUtils.clamp(walkCamRef.current.pitch - dy * 0.004, -0.55, 0.55);
                      } else if (e.buttons === 2 || e.shiftKey) {
                        camOrbitRef.current.panX = THREE.MathUtils.clamp(camOrbitRef.current.panX - dx * 0.03, -12, 12);
                        camOrbitRef.current.panZ = THREE.MathUtils.clamp(camOrbitRef.current.panZ - dy * 0.03, -12, 12);
                      } else {
                        camOrbitRef.current.yaw -= dx * 0.008;
                        camOrbitRef.current.pitch = THREE.MathUtils.clamp(camOrbitRef.current.pitch + dy * 0.006, 0.22, 1.35);
                      }
                      dragInfoRef.current.downX = e.clientX;
                      dragInfoRef.current.downY = e.clientY;
                    }
                    return;
                  }
                  const hit = raycastGridCell(e.clientX, e.clientY);
                  if (hit) {
                    hoverCellRef.current = { x: hit.gx, z: hit.gz };
                    updateGhostPreview(hit.gx, hit.gz);
                  }
                }}
                onPointerUp={(e) => {
                  const wasMoved = dragInfoRef.current?.moved ?? false;
                  const btn = dragInfoRef.current?.button ?? 0;
                  dragInfoRef.current = null;
                  if (wasMoved || btn !== 0) return;
                  const hit = raycastGridCell(e.clientX, e.clientY);
                  if (hit) handleCanvasClickCell(hit.gx, hit.gz, hit.hitPieceIdx);
                }}
                onPointerLeave={() => {
                  dragInfoRef.current = null;
                  hoverCellRef.current = null;
                  updateGhostPreview(null, null);
                }}
                onWheel={(e) => {
                  camOrbitRef.current.dist = THREE.MathUtils.clamp(camOrbitRef.current.dist + e.deltaY * 0.02, 10, 48);
                }}
                onContextMenu={(e) => e.preventDefault()}
              />

              {/* Environment Lighting Pills */}
              <div className="absolute top-2.5 left-2.5 flex items-center gap-1 bg-[#1b120d]/88 border border-[#d4a145]/35 rounded-xl p-1">
                {(
                  [
                    { id: 'day', icon: <Sun className="w-3.5 h-3.5" />, label: 'Day' },
                    { id: 'night', icon: <Moon className="w-3.5 h-3.5" />, label: 'Night' },
                    { id: 'rain', icon: <CloudRain className="w-3.5 h-3.5" />, label: 'Rain' },
                    { id: 'snow', icon: <CloudSnow className="w-3.5 h-3.5" />, label: 'Snow' },
                  ] as const
                ).map((lm) => (
                  <button
                    key={lm.id}
                    type="button"
                    onClick={() => setLightingMode(lm.id)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
                      lightingMode === lm.id ? 'bg-[#e2a944] text-[#1c130d]' : 'text-[#f4ebd9]'
                    }`}
                  >
                    {lm.icon} {lm.label}
                  </button>
                ))}
              </div>

              {/* Paint Tint Swatches */}
              <div className="absolute top-2.5 right-2.5 flex items-center gap-1 bg-[#1b120d]/88 border border-[#d4a145]/35 rounded-xl px-2 py-1">
                <span className="text-[10px] text-[#cbb99b] mr-1">Tint:</span>
                {['', '#8c2d23', '#27578a', '#2d6b47', '#d4a145', '#68448a'].map((hex) => (
                  <button
                    key={hex || 'default'}
                    type="button"
                    onClick={() => setPaintColor(hex)}
                    className={`w-4 h-4 rounded-full border cursor-pointer ${
                      paintColor === hex ? 'border-white scale-115' : 'border-white/30'
                    }`}
                    style={{ background: hex || 'linear-gradient(135deg,#888,#444)' }}
                    title={hex || 'Default Material Color'}
                  />
                ))}
              </div>

              {statusNotice && (
                <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-lg bg-[#1c130d]/92 border border-[#ffe073]/55 text-xs font-semibold text-[#ffe8a6]">
                  {statusNotice}
                </div>
              )}
            </div>

            {/* Bottom Defense Stats, Weakness Analyzer & Siege Test Results */}
            <div className="grid sm:grid-cols-12 gap-2">
              <div className="sm:col-span-5 p-2.5 rounded-xl bg-[#160f0b] border border-[#d4a145]/25 grid grid-cols-4 gap-1.5 text-center text-xs">
                <div>
                  <div className="text-[10px] text-[#cbb99b]">Defense</div>
                  <div className="font-bold text-[#9cf29b] tabular-nums">{stats.defenseScore}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[#cbb99b]">Towers</div>
                  <div className="font-bold text-[#f0c265] tabular-nums">{stats.towerCount}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[#cbb99b]">Traps</div>
                  <div className="font-bold text-[#ff875c] tabular-nums">{stats.trapCount}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[#cbb99b]">Beauty</div>
                  <div className="font-bold text-[#8fd4f8] tabular-nums">+{stats.beautyScore}</div>
                </div>
              </div>

              <div className="sm:col-span-7 p-2.5 rounded-xl bg-[#160f0b] border border-[#d4a145]/25 text-xs flex flex-col justify-center">
                {siegeReport ? (
                  <div className="flex items-start gap-2">
                    <Shield className={`w-4 h-4 shrink-0 mt-0.5 ${siegeReport.victory ? 'text-[#9cf29b]' : 'text-[#ff7a66]'}`} />
                    <div className="min-w-0">
                      <div className={`font-bold ${siegeReport.victory ? 'text-[#9cf29b]' : 'text-[#ff9c8a]'}`}>
                        {siegeReport.summary}
                      </div>
                    </div>
                  </div>
                ) : stats.weakPoints.length > 0 ? (
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-[#f0c265] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="font-semibold text-[#ffe3aa] truncate">{stats.weakPoints[0]}</div>
                      <div className="text-[11px] text-[#cbb99b] truncate">{stats.suggestedFixes[0]}</div>
                    </div>
                  </div>
                ) : (
                  <div className="text-[#9cf29b] font-semibold flex items-center gap-1.5">
                    <Shield className="w-4 h-4" /> All 4 flanks fortified with Towers, Gates &amp; Traps!
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
