import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { buildCharacterAvatarGroup, detectSoftwareWebGL } from '../game/renderer';
import {
  animateCharacterRig,
  ArticulatedCharacterRig,
  CharacterAnimState,
  CharacterExpression,
  CharacterVisualLoadout,
} from '../game/characterRig';
import {
  CharacterConfig,
  DEFAULT_CHARACTER,
  DEFAULT_WORLD_CONFIG,
  TERRAIN_STYLE_PRESETS,
  WorldCreatorConfig,
} from '../game/platformConfig';

export type PreviewLightingPreset = 'studio' | 'sunset' | 'night' | 'dungeon';

interface Preview3DCanvasProps {
  mode: 'world' | 'character';
  worldConfig?: WorldCreatorConfig;
  characterConfig?: CharacterConfig;
  loadout?: CharacterVisualLoadout;
  emote?: CharacterAnimState;
  expression?: CharacterExpression;
  lightingPreset?: PreviewLightingPreset;
  zoomClose?: boolean;
  onCaptureReady?: (captureFn: (() => string) | null) => void;
  className?: string;
}

const LIGHTING_PRESETS: Record<
  PreviewLightingPreset,
  {
    hemiSky: number;
    hemiGround: number;
    hemiInt: number;
    keyColor: number;
    keyInt: number;
    rimColor: number;
    rimInt: number;
    bgCss: string;
  }
> = {
  studio: {
    hemiSky: 0xffecc9,
    hemiGround: 0x382a1e,
    hemiInt: 1.28,
    keyColor: 0xfff5e4,
    keyInt: 1.9,
    rimColor: 0x8cc2ff,
    rimInt: 0.72,
    bgCss: 'radial-gradient(circle at 50% 35%, #2f251c 0%, #15100c 100%)',
  },
  sunset: {
    hemiSky: 0xffb27d,
    hemiGround: 0x3d1c22,
    hemiInt: 1.15,
    keyColor: 0xff8a3c,
    keyInt: 2.15,
    rimColor: 0xffd07a,
    rimInt: 0.85,
    bgCss: 'radial-gradient(circle at 50% 32%, #4a2318 0%, #1c1016 100%)',
  },
  night: {
    hemiSky: 0x7cb0e8,
    hemiGround: 0x161d2e,
    hemiInt: 1.05,
    keyColor: 0xaad4ff,
    keyInt: 1.5,
    rimColor: 0x5be0e8,
    rimInt: 0.9,
    bgCss: 'radial-gradient(circle at 50% 32%, #192942 0%, #0b111c 100%)',
  },
  dungeon: {
    hemiSky: 0xff8f4f,
    hemiGround: 0x1d1314,
    hemiInt: 0.95,
    keyColor: 0xff702b,
    keyInt: 2.0,
    rimColor: 0x9958ff,
    rimInt: 0.82,
    bgCss: 'radial-gradient(circle at 50% 35%, #331919 0%, #110b0e 100%)',
  },
};

function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

export const Preview3DCanvas: React.FC<Preview3DCanvasProps> = ({
  mode,
  worldConfig = DEFAULT_WORLD_CONFIG,
  characterConfig = DEFAULT_CHARACTER,
  loadout,
  emote = 'idle',
  expression = 'neutral',
  lightingPreset = 'studio',
  zoomClose = false,
  onCaptureReady,
  className = 'w-full h-56',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const dynamicGroupRef = useRef<THREE.Group | null>(null);
  const rigRef = useRef<ArticulatedCharacterRig | null>(null);
  const emoteRef = useRef<CharacterAnimState>(emote);
  emoteRef.current = emote;
  const exprRef = useRef<CharacterExpression>(expression);
  exprRef.current = expression;
  const zoomRef = useRef<boolean>(zoomClose);
  zoomRef.current = zoomClose;
  const sceneRef = useRef<THREE.Scene | null>(null);
  const lightsRef = useRef<{
    hemi: THREE.HemisphereLight;
    keyLight: THREE.DirectionalLight;
    rimLight: THREE.DirectionalLight;
  } | null>(null);
  const dragStateRef = useRef<{
    dragging: boolean;
    lastX: number;
    angle: number;
    manualTimer: number;
  }>({ dragging: false, lastX: 0, angle: 0.3, manualTimer: 0 });
  const captureCallbackRef = useRef(onCaptureReady);
  captureCallbackRef.current = onCaptureReady;

  useEffect(() => {
    const lp = LIGHTING_PRESETS[lightingPreset] || LIGHTING_PRESETS.studio;
    if (lightsRef.current) {
      lightsRef.current.hemi.color.setHex(lp.hemiSky);
      lightsRef.current.hemi.groundColor.setHex(lp.hemiGround);
      lightsRef.current.hemi.intensity = lp.hemiInt;
      lightsRef.current.keyLight.color.setHex(lp.keyColor);
      lightsRef.current.keyLight.intensity = lp.keyInt;
      lightsRef.current.rimLight.color.setHex(lp.rimColor);
      lightsRef.current.rimLight.intensity = lp.rimInt;
    }
  }, [lightingPreset]);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const isSoftware = detectSoftwareWebGL();
    const width = Math.max(160, el.clientWidth || 320);
    const height = Math.max(140, el.clientHeight || 220);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftware,
      alpha: true,
      preserveDrawingBuffer: mode === 'character',
      powerPreference: 'default',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.setPixelRatio(isSoftware ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.2, 60);
    if (mode === 'character') {
      camera.position.set(0, 1.45, 3.6);
      camera.lookAt(0, 0.88, 0);
    } else {
      camera.position.set(0, 5.8, 7.6);
      camera.lookAt(0, 0.2, 0);
    }

    const lp = LIGHTING_PRESETS[lightingPreset] || LIGHTING_PRESETS.studio;
    const hemi = new THREE.HemisphereLight(lp.hemiSky, lp.hemiGround, lp.hemiInt);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(lp.keyColor, lp.keyInt);
    keyLight.position.set(4, 7, 5);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(lp.rimColor, lp.rimInt);
    rimLight.position.set(-4, 3, -4);
    scene.add(rimLight);
    lightsRef.current = { hemi, keyLight, rimLight };

    const root = new THREE.Group();
    scene.add(root);
    dynamicGroupRef.current = root;

    if (mode === 'character' && captureCallbackRef.current) {
      captureCallbackRef.current(() => {
        if (!dynamicGroupRef.current) return '';
        const prevAngle = dynamicGroupRef.current.rotation.y;
        const prevPos = camera.position.clone();
        dynamicGroupRef.current.rotation.y = 0.14;
        camera.position.set(0, 1.38, 1.65);
        camera.lookAt(0, 1.2, 0);
        renderer.render(scene, camera);
        let url = '';
        try {
          // Draw centered crop onto crisp 160x160 square portrait
          const out = document.createElement('canvas');
          out.width = 160;
          out.height = 160;
          const ctx = out.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#1e1510';
            ctx.fillRect(0, 0, 160, 160);
            const srcW = renderer.domElement.width;
            const srcH = renderer.domElement.height;
            const sq = Math.min(srcW, srcH);
            ctx.drawImage(
              renderer.domElement,
              (srcW - sq) / 2,
              (srcH - sq) / 2,
              sq,
              sq,
              0,
              0,
              160,
              160,
            );
            url = out.toDataURL('image/png');
          } else {
            url = renderer.domElement.toDataURL('image/png');
          }
        } catch {
          url = '';
        }
        dynamicGroupRef.current.rotation.y = prevAngle;
        camera.position.copy(prevPos);
        camera.lookAt(0, zoomRef.current ? 1.18 : 0.88, 0);
        return url;
      });
    }

    let rafId = 0;
    let timerId = 0;
    let disposed = false;

    const onResize = () => {
      if (!el) return;
      const w = Math.max(160, el.clientWidth || 320);
      const h = Math.max(140, el.clientHeight || 220);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const startMs = performance.now();
    const loop = () => {
      if (disposed) return;
      const ds = dragStateRef.current;
      if (!ds.dragging) {
        if (ds.manualTimer > 0) {
          ds.manualTimer -= isSoftware ? 0.09 : 0.016;
        } else {
          ds.angle += isSoftware ? 0.025 : 0.008;
        }
      }
      if (dynamicGroupRef.current) {
        dynamicGroupRef.current.rotation.y = ds.angle;
      }
      if (mode === 'character') {
        const tz = zoomRef.current ? 1.75 : 3.6;
        const ty = zoomRef.current ? 1.4 : 1.45;
        const lookY = zoomRef.current ? 1.2 : 0.88;
        camera.position.y += (ty - camera.position.y) * 0.14;
        camera.position.z += (tz - camera.position.z) * 0.14;
        camera.lookAt(0, lookY, 0);
      }
      if (rigRef.current) {
        animateCharacterRig(
          rigRef.current,
          emoteRef.current,
          (performance.now() - startMs) / 1000,
          0.35,
          0,
          exprRef.current,
        );
      }
      renderer.render(scene, camera);
      if (isSoftware) {
        timerId = window.setTimeout(loop, 90);
      } else {
        rafId = requestAnimationFrame(loop);
      }
    };
    loop();

    return () => {
      disposed = true;
      captureCallbackRef.current?.(null);
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (renderer.domElement.parentNode === el) {
        el.removeChild(renderer.domElement);
      }
      dynamicGroupRef.current = null;
      sceneRef.current = null;
      lightsRef.current = null;
    };
  }, [mode]);

  useEffect(() => {
    const root = dynamicGroupRef.current;
    if (!root) return;
    while (root.children.length > 0) {
      const child = root.children.pop()!;
      root.remove(child);
    }

    rigRef.current = null;
    if (mode === 'character') {
      const plinth = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 1.15, 0.28, 16),
        new THREE.MeshStandardMaterial({ color: 0x4b433b, roughness: 0.78, flatShading: true }),
      );
      plinth.position.y = -0.14;
      const trim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.98, 0.98, 0.06, 16),
        new THREE.MeshStandardMaterial({ color: 0xd4a145, roughness: 0.3, metalness: 0.65 }),
      );
      trim.position.y = -0.02;
      const built = buildCharacterAvatarGroup(characterConfig, loadout, 'high');
      rigRef.current = built.rig;
      root.add(plinth, trim, built.group);
      return;
    }

    // World Terrain Live 3D Miniature Preview
    const preset = TERRAIN_STYLE_PRESETS[worldConfig.terrainStyle] || TERRAIN_STYLE_PRESETS.green_valley;
    const seedPhase = hashSeed(worldConfig.seed || 'EMBER') * Math.PI * 2;
    const waterScale = worldConfig.waterAmount / 100;
    const mountainScale = worldConfig.mountainsAmount / 100;
    const forestCount = Math.round((worldConfig.forestsAmount / 100) * 32);

    const waterPlane = new THREE.Mesh(
      new THREE.CylinderGeometry(4.4, 4.4, 0.14, 28),
      new THREE.MeshStandardMaterial({
        color: preset.waterColor,
        roughness: 0.3,
        metalness: 0.15,
        transparent: true,
        opacity: 0.88,
      }),
    );
    waterPlane.position.y = -0.35 + waterScale * 0.48;
    root.add(waterPlane);

    const terrainGeo = new THREE.PlaneGeometry(7.2, 7.2, 22, 22);
    terrainGeo.rotateX(-Math.PI / 2);
    const pos = terrainGeo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cGrass = new THREE.Color(preset.grassBase);
    const cAccent = new THREE.Color(preset.grassAccent);
    const cRock = new THREE.Color(preset.mountainColor);
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const distCenter = Math.hypot(x, z);
      const edgeFalloff = Math.max(0, 1 - Math.pow(distCenter / 4.2, 2.2));
      const riverChannel =
        worldConfig.riversAmount > 10
          ? Math.exp(-Math.pow((x - Math.sin(z * 0.9 + seedPhase) * 0.9) * 1.4, 2)) * (worldConfig.riversAmount / 100) * 0.9
          : 0;
      const hillNoise =
        (Math.sin(x * 1.1 + seedPhase) * Math.cos(z * 1.1 - seedPhase) * 0.5 + 0.5) * (0.4 + mountainScale * 1.6);
      const h = (edgeFalloff * 0.65 + (distCenter > 1.4 ? hillNoise : 0.1) - riverChannel - waterScale * 0.45);
      pos.setY(i, h);

      if (h > 0.75) tmp.copy(cRock);
      else tmp.copy(cGrass).lerp(cAccent, Math.max(0, Math.min(1, h + 0.3)));
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }
    terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    terrainGeo.computeVertexNormals();

    const terrainMesh = new THREE.Mesh(
      terrainGeo,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading: true }),
    );
    root.add(terrainMesh);

    const keep = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.55, 0.65),
      new THREE.MeshStandardMaterial({ color: 0xded3be, roughness: 0.85, flatShading: true }),
    );
    keep.position.set(0, 0.45, 0);
    const keepRoof = new THREE.Mesh(
      new THREE.ConeGeometry(0.55, 0.42, 4),
      new THREE.MeshStandardMaterial({ color: 0xb8432b, roughness: 0.75, flatShading: true }),
    );
    keepRoof.rotation.y = Math.PI / 4;
    keepRoof.position.set(0, 0.92, 0);
    root.add(keep, keepRoof);

    const treeMat = new THREE.MeshStandardMaterial({ color: preset.foliageColor, roughness: 0.85, flatShading: true });
    const treeGeo = new THREE.ConeGeometry(0.18, 0.48, 5);
    for (let i = 0; i < forestCount; i++) {
      const a = i * 2.39996 + seedPhase;
      const r = 1.15 + ((i * 7) % 10) * 0.2;
      const tx = Math.cos(a) * r;
      const tz = Math.sin(a) * r;
      const t = new THREE.Mesh(treeGeo, treeMat);
      t.position.set(tx, 0.35 + (i % 3) * 0.12, tz);
      root.add(t);
    }
  }, [mode, worldConfig, characterConfig, loadout]);

  const bgCss = LIGHTING_PRESETS[lightingPreset]?.bgCss ?? LIGHTING_PRESETS.studio.bgCss;

  return (
    <div
      ref={mountRef}
      style={{ background: bgCss }}
      onPointerDown={(e) => {
        dragStateRef.current.dragging = true;
        dragStateRef.current.lastX = e.clientX;
        dragStateRef.current.manualTimer = 2.8;
      }}
      onPointerMove={(e) => {
        if (!dragStateRef.current.dragging) return;
        const dx = e.clientX - dragStateRef.current.lastX;
        dragStateRef.current.lastX = e.clientX;
        dragStateRef.current.angle += dx * 0.012;
        dragStateRef.current.manualTimer = 2.8;
      }}
      onPointerUp={() => {
        dragStateRef.current.dragging = false;
      }}
      onPointerLeave={() => {
        dragStateRef.current.dragging = false;
      }}
      onDoubleClick={() => {
        dragStateRef.current.angle = 0.22;
        dragStateRef.current.manualTimer = 2.5;
      }}
      title="Drag to rotate · Double-click to reset view"
      className={`rounded-xl overflow-hidden border border-[#d4a145]/35 cursor-grab active:cursor-grabbing ${className}`}
    />
  );
};
