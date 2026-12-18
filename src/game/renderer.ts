import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { SSAOPass } from 'three/addons/postprocessing/SSAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  BUILDINGS,
  BuildingType,
  GraphicsQuality,
  GRID_SIZE,
  HeroId,
  QUALITY_PRESETS,
  ResolvedQuality,
  SEASON_PALETTES,
  SeasonType,
  TH4_GRID_SIZE,
  TH4_HALF_EXTENT,
  TILE_SIZE,
  WORLD_HALF_EXTENT,
  WORLD_MAP_COLS,
  WORLD_MAP_ROWS,
  WORLD_MAP_TILE,
  WorldNodeId,
} from './config';
import { createMaterialPalette, MaterialPalette } from './materials';
import { BuildingVisual, createBuildingVisual, createGhostBuildingVisual, syncBuildingVisualState } from './buildings';
import {
  animateUnitVisual,
  ArticulatedUnitVisual,
  createEnemyVisual,
  createFriendlyUnitVisual,
} from './units';
import {
  BattleState,
  BuildingInstance,
  EnemyInstance,
  GameState,
  getGridSize,
  getPendingTributeTotal,
  getTownHall,
  getWallConnections,
  gridToWorldCenter,
  UnitInstance,
} from './rules';
import { WorldMapVisuals } from './worldMap';
import { BattleArenaVisuals } from './battleArena';
import { CharacterConfig, DEFAULT_CHARACTER, TERRAIN_STYLE_PRESETS, TerrainStyleId, WorldCreatorConfig } from './platformConfig';
import type { SpectateSnapshot } from '../services/cloudSync';
import {
  animateCharacterRig,
  animateCompanionRig,
  ArticulatedCharacterRig,
  buildArticulatedCharacterRig,
  buildCompanion3DRig,
  CharacterAnimState,
  CharacterVisualLoadout,
  Companion3DRig,
  CompanionSpeciesId,
} from './characterRig';
import {
  buildInteractivePropMesh,
  buildRoamingAnimalMesh,
  detectGroundSurface,
  InteractiveProp,
  RoamingAnimal,
} from './livingWorld';
import { getCastlePieceDef } from './castleCatalog';
import { buildModularBuildingLOD, ModelStyle } from './modularModels';

export type ViewMode = 'base' | 'world' | 'battle';
export type CreativeWeather = 'clear' | 'rain' | 'snow' | 'storm';

export interface FloatingTextEvent {
  id: number;
  x: number;
  y: number;
  z: number;
  text: string;
  color: string;
  age: number;
  duration: number;
}

export interface ProjectileVisual {
  active: boolean;
  kind: 'arrow' | 'boulder';
  sx: number;
  sy: number;
  sz: number;
  tx: number;
  ty: number;
  tz: number;
  progress: number;
  duration: number;
  mesh: THREE.Mesh;
}

interface ParticleItem {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  size: number;
  gravity: number;
  color: THREE.Color;
}

interface BirdActor {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  centerX: number;
  centerZ: number;
  radius: number;
  altitude: number;
  speed: number;
  phase: number;
}

interface ButterflyActor {
  group: THREE.Group;
  wingL: THREE.Mesh;
  wingR: THREE.Mesh;
  baseX: number;
  baseZ: number;
  phase: number;
}

interface VillagerActor {
  group: THREE.Group;
  legL: THREE.Mesh;
  legR: THREE.Mesh;
  armR: THREE.Mesh;
  umbrella: THREE.Group;
  x: number;
  z: number;
  targetX: number;
  targetZ: number;
  pauseTimer: number;
  phase: number;
  waveTimer: number;
}

interface PropVisualEntry {
  id: string;
  group: THREE.Group;
  flame?: THREE.Mesh;
  topMesh?: THREE.Object3D;
  light?: THREE.PointLight;
}

interface AnimalVisualEntry {
  id: string;
  group: THREE.Group;
  legs: THREE.Mesh[];
  head: THREE.Group;
}

const GradeTiltShiftShader = {
  uniforms: {
    tDiffuse: { value: null },
    vignetteStrength: { value: 0.06 },
    tiltShiftEnabled: { value: 0.0 },
    uBrightness: { value: 1.1 },
    uClarityMode: { value: 0.0 },
    resolution: { value: new THREE.Vector2(1280, 720) },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float vignetteStrength;
    uniform float tiltShiftEnabled;
    uniform float uBrightness;
    uniform float uClarityMode;
    uniform vec2 resolution;
    varying vec2 vUv;

    void main() {
      vec2 uv = vUv;
      vec4 col = texture2D(tDiffuse, uv);

      if (tiltShiftEnabled > 0.5) {
        float distFromCenter = abs(uv.y - 0.52);
        float blurAmt = smoothstep(0.24, 0.54, distFromCenter) * 1.4;
        if (blurAmt > 0.01) {
          vec2 px = (1.0 / resolution) * blurAmt;
          vec4 acc = col * 0.36;
          acc += texture2D(tDiffuse, uv + vec2(px.x, 0.0)) * 0.16;
          acc += texture2D(tDiffuse, uv - vec2(px.x, 0.0)) * 0.16;
          acc += texture2D(tDiffuse, uv + vec2(0.0, px.y)) * 0.16;
          acc += texture2D(tDiffuse, uv - vec2(0.0, px.y)) * 0.16;
          col = acc;
        }
      }

      // Crisp sunlit color grade + user brightness
      col.rgb = pow(max(col.rgb, vec3(0.0)), vec3(0.95, 0.96, 0.99));
      col.rgb *= vec3(1.03, 1.02, 0.99) * uBrightness;

      if (uClarityMode > 0.5) {
        col.rgb = mix(col.rgb, smoothstep(0.015, 0.96, col.rgb) * 1.08, 0.42);
      }

      // Ultra-light edge vignette so edges stay clear
      vec2 d = uv - 0.5;
      float vig = 1.0 - dot(d, d) * vignetteStrength;
      col.rgb *= clamp(vig, 0.88, 1.0);

      gl_FragColor = col;
    }
  `,
};

const SkyDomeShader = {
  uniforms: {
    topColor: { value: new THREE.Color(0x4a89c8) },
    horizonColor: { value: new THREE.Color(0xdbe8f0) },
    nightFactor: { value: 0.0 },
    time: { value: 0.0 },
  },
  vertexShader: `
    varying vec3 vWorldPos;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: `
    uniform vec3 topColor;
    uniform vec3 horizonColor;
    uniform float nightFactor;
    uniform float time;
    varying vec3 vWorldPos;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    void main() {
      vec3 dir = normalize(vWorldPos);
      float h = clamp(dir.y * 1.4, 0.0, 1.0);
      vec3 col = mix(horizonColor, topColor, pow(h, 0.65));

      if (nightFactor > 0.05 && dir.y > 0.05) {
        vec2 starUv = floor(dir.xz / (dir.y + 0.35) * 95.0);
        float s = hash(starUv);
        if (s > 0.992) {
          float twinkle = 0.6 + 0.4 * sin(time * 2.5 + s * 80.0);
          col += vec3(0.9, 0.95, 1.0) * nightFactor * twinkle * 0.9;
        }
      }
      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

// Terrain height function: flat up to 40x40 Castle extent, gentle hills & carved river channel outside
export function groundHeightAt(x: number, z: number): number {
  const maxCoord = Math.max(Math.abs(x), Math.abs(z));
  const riverCenterX = 48 + Math.sin(z * 0.07) * 5.0;
  const riverDist = Math.abs(x - riverCenterX);

  let h = 0;
  if (maxCoord > TH4_HALF_EXTENT + 1.5) {
    const t = Math.min(1, (maxCoord - (TH4_HALF_EXTENT + 1.5)) / 18);
    const wave =
      Math.sin(x * 0.09) * Math.cos(z * 0.08) * 1.8 +
      Math.sin(x * 0.21 + z * 0.14) * 0.7;
    h = t * t * (2.6 + Math.max(0, wave));
  }

  // Carve river valley along eastern flank beyond 40x40 border
  if (riverDist < 7.5 && x > 39) {
    const rt = 1 - riverDist / 7.5;
    h -= rt * rt * 2.8;
  }
  return h;
}

export function resolveQuality(setting: GraphicsQuality, isSoftwareGl: boolean): ResolvedQuality {
  if (isSoftwareGl) return 'low';
  if (setting !== 'auto') return setting;
  const isMobile =
    typeof navigator !== 'undefined' &&
    (/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || window.innerWidth < 768);
  return isMobile ? 'medium' : 'high';
}

export function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

const _vec3 = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();

export class EmberthroneRenderer {
  public readonly isSoftwareGl: boolean;
  public readonly renderer: THREE.WebGLRenderer;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly mats: MaterialPalette;

  private composer: EffectComposer | null = null;
  private ssaoPass: SSAOPass | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private gradePass: ShaderPass | null = null;
  private quality: ResolvedQuality = 'high';
  private viewMode: ViewMode = 'base';
  private activeSeason: SeasonType = 'spring';

  private baseGroup = new THREE.Group();
  private worldMapVisuals!: WorldMapVisuals;
  private battleArenaVisuals!: BattleArenaVisuals;

  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private nightTorchLights: THREE.PointLight[] = [];
  private skyMat!: THREE.ShaderMaterial;
  private waterMat!: THREE.ShaderMaterial;
  private terrainGeo!: THREE.PlaneGeometry;
  private grassUniforms = { uTime: { value: 0 } };

  private grassMesh!: THREE.InstancedMesh;
  private flowerMesh!: THREE.InstancedMesh;
  private pineCanopy1!: THREE.InstancedMesh;
  private pineCanopy2!: THREE.InstancedMesh;
  private oakCanopy!: THREE.InstancedMesh;
  private fireflyMesh!: THREE.InstancedMesh;
  private fireflySeeds: Array<{ x: number; y: number; z: number; phase: number }> = [];
  private clouds: THREE.Group[] = [];
  private cloudShadows: THREE.Mesh[] = [];

  private birds: BirdActor[] = [];
  private butterflies: ButterflyActor[] = [];
  private villagers: VillagerActor[] = [];

  private gridOverlay30!: THREE.GridHelper;
  private gridOverlay40!: THREE.GridHelper;
  private cornerMarkers: Array<{ post: THREE.Mesh; cap: THREE.Mesh; sx: number; sz: number }> = [];
  private tributeChestGroup!: THREE.Group;
  private activeGridSize = GRID_SIZE;
  private activeGridHalfExtent = WORLD_HALF_EXTENT;
  private placementGroup!: THREE.Group;
  private placementMesh!: THREE.Mesh;
  private placementMat!: THREE.MeshBasicMaterial;
  private placementBorder!: THREE.LineLoop;
  private placementBorderMat!: THREE.LineBasicMaterial;
  private placementGhostGroup: THREE.Group | null = null;
  private placementGhostType: BuildingType | null = null;
  private selectionRing!: THREE.Mesh;
  private brightnessSetting = 1.1;
  private clarityMode = false;

  private buildingVisuals = new Map<string, BuildingVisual>();
  private castleCitadelGroup: THREE.Group | null = null;
  private castleCitadelKey = '';
  private unitVisuals = new Map<string, ArticulatedUnitVisual>();
  private enemyVisuals = new Map<string, ArticulatedUnitVisual>();

  // Part 6 & Living World: Articulated Ruler, Companion, Props, Animals, Cosmetics & Eclipse
  private rulerRig: ArticulatedCharacterRig | null = null;
  private rulerConfig: CharacterConfig = DEFAULT_CHARACTER;
  private rulerLoadout: CharacterVisualLoadout = {};
  private rulerPos = {
    x: 0,
    z: 5.5,
    yaw: 0,
    animState: 'idle' as CharacterAnimState,
    speedRatio: 0,
    jumpOffset: 0,
    mounted: false,
  };
  private rulerConfigKey = '';
  private companionRig: Companion3DRig | null = null;
  private companionSpecies: CompanionSpeciesId | null = null;
  private companionPos = { x: 1.4, z: 6.2, yaw: 0, happyTimer: 0 };
  private propVisuals = new Map<string, PropVisualEntry>();
  private animalVisuals = new Map<string, AnimalVisualEntry>();
  private eclipseIntensity = 0; // 0..1 live Ember Eclipse lighting/sky tint
  private emberAshPoints: THREE.Points | null = null;
  private visitorMeshes = new Map<string, { group: THREE.Group; legL: THREE.Mesh; legR: THREE.Mesh }>();
  private activeTerrainStyle: TerrainStyleId = 'green_valley';
  private creativeWeather: CreativeWeather = 'clear';
  private activeValleyWeather: string = 'clear';
  private weatherPoints: THREE.Points | null = null;
  private weatherVelY = 0;
  public cameraFollowEnabled = true;

  // Pooled particles & projectiles
  private particlePool: ParticleItem[] = [];
  private particleMesh!: THREE.InstancedMesh;
  private particleCursor = 0;
  private readonly maxParticles = 320;
  private projectiles: ProjectileVisual[] = [];

  // Camera rig state (tilted ~48 deg top-down perspective)
  public camTarget = new THREE.Vector3(0, 0, 0);
  public camDesiredTarget = new THREE.Vector3(0, 0, 0);
  public camYaw = Math.PI * 0.25;
  public camDesiredYaw = Math.PI * 0.25;
  public camDistance = 38;
  public camDesiredDistance = 38;
  private camPitch = THREE.MathUtils.degToRad(44);
  private shakeTrauma = 0;

  private raycaster = new THREE.Raycaster();
  private groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private container: HTMLElement;
  private width = 1280;
  private height = 720;

  constructor(container: HTMLElement, qualitySetting: GraphicsQuality) {
    this.container = container;
    this.width = Math.max(1, container.clientWidth || window.innerWidth);
    this.height = Math.max(1, container.clientHeight || window.innerHeight);

    this.isSoftwareGl = detectSoftwareWebGL();
    this.quality = resolveQuality(qualitySetting, this.isSoftwareGl);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(this.width, this.height);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0xdceeff, 0.0034);
    this.scene.add(this.baseGroup);

    this.camera = new THREE.PerspectiveCamera(42, this.width / this.height, 0.5, 260);

    // Studio environment reflection map for PBR metals
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.mats = createMaterialPalette();

    this.setupLightingAndSky();
    this.setupTerrainAndRiver();
    this.setupFoliageAndProps();
    this.setupAnimatedLife();
    this.setupGridAndPlacementPreview();
    this.setupParticlesAndProjectiles();

    // World Map & Battle Arena roots (hidden until active)
    this.worldMapVisuals = new WorldMapVisuals(this.mats);
    this.worldMapVisuals.root.visible = false;
    this.scene.add(this.worldMapVisuals.root);

    this.battleArenaVisuals = new BattleArenaVisuals(this.mats);
    this.battleArenaVisuals.root.visible = false;
    this.scene.add(this.battleArenaVisuals.root);

    this.setupPostProcessing();
    this.applyQuality(qualitySetting);
    this.applySeason('spring');

    this.updateCameraTransform(1);
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private setupLightingAndSky(): void {
    this.hemiLight = new THREE.HemisphereLight(0x9bd0ff, 0x4f6338, 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff0d4, 2.1);
    this.sunLight.position.set(28, 42, 22);
    this.sunLight.castShadow = true;
    const shadowSize = this.isSoftwareGl ? 1024 : 2048;
    this.sunLight.shadow.mapSize.set(shadowSize, shadowSize);
    this.sunLight.shadow.radius = 3.2;
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 125;
    const d = 40;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Night warm torchlight pools around town plaza
    const torchCoords: Array<[number, number]> = [
      [0, 0],
      [-8, -6],
      [8, 6],
    ];
    for (const [tx, tz] of torchCoords) {
      const pl = new THREE.PointLight(0xff9b42, 0, 22, 1.5);
      pl.position.set(tx, 3.4, tz);
      this.baseGroup.add(pl);
      this.nightTorchLights.push(pl);
    }

    // Sky dome
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.clone(SkyDomeShader.uniforms),
      vertexShader: SkyDomeShader.vertexShader,
      fragmentShader: SkyDomeShader.fragmentShader,
      side: THREE.BackSide,
      depthWrite: false,
    });
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(155, 24, 16), this.skyMat);
    this.scene.add(skyDome);

    // Soft low-poly clouds + ground cloud shadows
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.95,
      metalness: 0,
      transparent: true,
      opacity: 0.86,
      flatShading: true,
    });
    const cloudShadowMat = new THREE.MeshBasicMaterial({
      map: this.mats.contactShadow.map,
      color: 0x0e1824,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    });
    for (let i = 0; i < 8; i++) {
      const cg = new THREE.Group();
      const puffs = 3 + (i % 3);
      for (let p = 0; p < puffs; p++) {
        const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(2.2 + (p % 2) * 0.9, 0), cloudMat);
        puff.position.set((p - 1) * 2.1, (p % 2) * 0.6, ((p * 7) % 3 - 1) * 0.9);
        puff.scale.set(1.3, 0.65, 1.0);
        cg.add(puff);
      }
      const x = -55 + i * 16;
      const z = -45 + ((i * 29) % 80);
      cg.position.set(x, 48 + (i % 3) * 3.0, z);
      this.baseGroup.add(cg);
      this.clouds.push(cg);

      const cs = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), cloudShadowMat);
      cs.rotation.x = -Math.PI / 2;
      cs.position.set(x, 0.035, z);
      this.baseGroup.add(cs);
      this.cloudShadows.push(cs);
    }
  }

  private setupTerrainAndRiver(): void {
    const terrainSize = 165;
    const segs = 104;
    this.terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, segs, segs);
    this.terrainGeo.rotateX(-Math.PI / 2);

    const pos = this.terrainGeo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, groundHeightAt(x, z));
    }
    this.terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.terrainGeo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.0,
      flatShading: true,
    });
    const terrain = new THREE.Mesh(this.terrainGeo, terrainMat);
    terrain.receiveShadow = true;
    this.baseGroup.add(terrain);

    // Enhanced animated river water with wave crests, Fresnel sky glint & shoreline foam
    const waterGeo = new THREE.PlaneGeometry(24, 165, 32, 82);
    waterGeo.rotateX(-Math.PI / 2);
    this.waterMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uShallow: { value: new THREE.Color(0x47b5b0) },
        uDeep: { value: new THREE.Color(0x1f5f7a) },
        uSkyTint: { value: new THREE.Color(0xbce4f7) },
        uSunDir: { value: new THREE.Vector3(0.5, 0.8, 0.3).normalize() },
        uNight: { value: 0 },
      },
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vWorld;
        varying vec3 vWaveNorm;
        void main() {
          vUv = uv;
          vec3 p = position;
          p.x += sin(p.z * 0.07) * 5.5;
          float w1 = sin(p.z * 0.55 + uTime * 2.2) * 0.065;
          float w2 = cos(p.x * 0.85 + uTime * 1.8) * 0.045;
          p.y += w1 + w2;
          float dx = -0.85 * sin(p.x * 0.85 + uTime * 1.8) * 0.045;
          float dz = 0.55 * cos(p.z * 0.55 + uTime * 2.2) * 0.065;
          vWaveNorm = normalize(vec3(-dx, 1.0, -dz));
          vec4 wp = modelMatrix * vec4(p, 1.0);
          vWorld = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uShallow;
        uniform vec3 uDeep;
        uniform vec3 uSkyTint;
        uniform vec3 uSunDir;
        uniform float uNight;
        varying vec2 vUv;
        varying vec3 vWorld;
        varying vec3 vWaveNorm;

        void main() {
          float edge = abs(vUv.x - 0.5) * 2.0;
          vec3 base = mix(uDeep, uShallow, smoothstep(0.12, 0.92, edge));

          vec3 viewDir = normalize(cameraPosition - vWorld);
          float fresnel = pow(1.0 - max(dot(viewDir, vWaveNorm), 0.0), 2.5);
          base = mix(base, uSkyTint, fresnel * 0.42 * (1.0 - uNight * 0.6));

          float ripple1 = sin(vWorld.z * 1.4 - uTime * 2.6 + sin(vWorld.x * 1.1) * 1.5);
          float ripple2 = cos(vWorld.x * 2.1 + vWorld.z * 0.9 - uTime * 1.9);
          float spec = pow(max(dot(reflect(-uSunDir, vWaveNorm), viewDir), 0.0), 18.0);
          float glint = (smoothstep(0.74, 0.98, (ripple1 + ripple2) * 0.5) * 0.45 + spec * 0.65) * (1.0 - uNight * 0.72);
          base += vec3(0.38, 0.48, 0.52) * glint;

          // Shoreline foam along edges
          float foamNoise = sin(vWorld.z * 1.8 + uTime * 2.0) * 0.06 + cos(vWorld.z * 3.1 - uTime * 1.4) * 0.03;
          float foam = smoothstep(0.67 + foamNoise, 0.86, edge);
          base = mix(base, vec3(0.9, 0.97, 0.99), foam * 0.68 * (1.0 - uNight * 0.45));

          base *= mix(1.0, 0.42, uNight);
          gl_FragColor = vec4(base, 0.88);
        }
      `,
      transparent: true,
    });
    const water = new THREE.Mesh(waterGeo, this.waterMat);
    water.position.set(48, -0.58, 0);
    this.baseGroup.add(water);
  }

  private setupFoliageAndProps(): void {
    // Wind-animated instanced grass tufts
    const grassGeo = new THREE.ConeGeometry(0.11, 0.52, 4);
    grassGeo.translate(0, 0.26, 0);
    const grassMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.88,
      flatShading: true,
    });
    grassMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this.grassUniforms.uTime;
      shader.vertexShader = `uniform float uTime;\n` + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        float sway = sin(uTime * 2.3 + instanceMatrix[3][0] * 0.35 + instanceMatrix[3][2] * 0.25) * 0.14;
        transformed.x += sway * (position.y * 1.8);
        `,
      );
    };

    const maxGrass = QUALITY_PRESETS.high.grassCount;
    this.grassMesh = new THREE.InstancedMesh(grassGeo, grassMat, maxGrass);
    this.grassMesh.receiveShadow = true;

    let idx = 0;
    for (let i = 0; i < maxGrass; i++) {
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const s2 = Math.sin(i * 78.233) * 43758.5453;
      const rx = (s1 - Math.floor(s1)) * 144 - 72;
      const rz = (s2 - Math.floor(s2)) * 144 - 72;
      const y = groundHeightAt(rx, rz);
      if (y < -0.22) continue;

      const inInnerPlaza = Math.abs(rx) < 6 && Math.abs(rz) < 6;
      if (inInnerPlaza) continue;
      const inRoad = Math.abs(rx) < 1.8 || Math.abs(rz) < 1.8;
      if (inRoad && Math.abs(rx) < TH4_HALF_EXTENT && Math.abs(rz) < TH4_HALF_EXTENT) continue;
      const inBase = Math.abs(rx) < TH4_HALF_EXTENT - 0.5 && Math.abs(rz) < TH4_HALF_EXTENT - 0.5;
      if (inBase && i % 2 !== 0) continue;

      _vec3.set(rx, y, rz);
      _quat.setFromEuler(new THREE.Euler(0, (i * 1.7) % (Math.PI * 2), 0));
      const sc = 0.95 + (i % 5) * 0.14;
      _scale.set(sc, sc * (0.95 + (i % 3) * 0.16), sc);
      _mat4.compose(_vec3, _quat, _scale);
      this.grassMesh.setMatrixAt(idx, _mat4);
      this.grassMesh.setColorAt(idx, _color.setHex(0x5b943c));
      idx++;
    }
    this.grassMesh.count = idx;
    this.grassMesh.instanceMatrix.needsUpdate = true;
    this.grassMesh.computeBoundingSphere();
    this.baseGroup.add(this.grassMesh);

    // Wildflowers
    const flowerGeo = new THREE.OctahedronGeometry(0.14, 0);
    flowerGeo.translate(0, 0.28, 0);
    const flowerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, flatShading: true });
    const maxFlowers = QUALITY_PRESETS.high.flowerCount;
    this.flowerMesh = new THREE.InstancedMesh(flowerGeo, flowerMat, maxFlowers);
    const flowerColors = [new THREE.Color(0xf6cf4f), new THREE.Color(0xe87b93), new THREE.Color(0x9bc4f2), new THREE.Color(0xf8f1dc)];
    let fIdx = 0;
    for (let i = 0; i < maxFlowers; i++) {
      const rx = Math.sin(i * 45.164) * 58;
      const rz = Math.cos(i * 93.711) * 58;
      if (Math.abs(rx) < 5.5 && Math.abs(rz) < 5.5) continue;
      const y = groundHeightAt(rx, rz);
      if (y < -0.1) continue;
      _vec3.set(rx, y, rz);
      _quat.identity();
      _scale.setScalar(0.95 + (i % 4) * 0.15);
      _mat4.compose(_vec3, _quat, _scale);
      this.flowerMesh.setMatrixAt(fIdx, _mat4);
      this.flowerMesh.setColorAt(fIdx, flowerColors[i % flowerColors.length]);
      fIdx++;
    }
    this.flowerMesh.count = fIdx;
    this.flowerMesh.instanceMatrix.needsUpdate = true;
    if (this.flowerMesh.instanceColor) this.flowerMesh.instanceColor.needsUpdate = true;
    this.flowerMesh.computeBoundingSphere();
    this.baseGroup.add(this.flowerMesh);

    // Cobble & packed dirt plaza avenues + starter Village Market Stall & garden fences
    const cobbleGeo = new THREE.CylinderGeometry(0.45, 0.52, 0.07, 6);
    const cobbleCount = 80;
    const cobbleMesh = new THREE.InstancedMesh(cobbleGeo, this.mats.stone, cobbleCount);
    let cIdx = 0;
    for (let d = 4; d <= 36; d += 2) {
      for (const [cx, cz] of [
        [d, 0],
        [-d, 0],
        [0, d],
        [0, -d],
      ]) {
        if (cIdx >= cobbleCount) break;
        _vec3.set(cx + Math.sin(cIdx) * 0.2, 0.02, cz + Math.cos(cIdx) * 0.2);
        _quat.setFromEuler(new THREE.Euler(0, cIdx * 0.8, 0));
        _scale.set(0.88 + (cIdx % 3) * 0.14, 1, 0.88);
        _mat4.compose(_vec3, _quat, _scale);
        cobbleMesh.setMatrixAt(cIdx++, _mat4);
      }
    }
    cobbleMesh.count = cIdx;
    cobbleMesh.instanceMatrix.needsUpdate = true;
    cobbleMesh.computeBoundingSphere();
    cobbleMesh.receiveShadow = true;
    this.baseGroup.add(cobbleMesh);

    // Cozy Market Stall plaza landmark & village garden fences
    const stallGroup = new THREE.Group();
    stallGroup.position.set(4.6, 0, 5.2);
    const counter = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.72, 0.95), this.mats.wood);
    counter.position.set(0, 0.36, 0);
    counter.castShadow = true;
    counter.receiveShadow = true;
    stallGroup.add(counter);
    for (const px of [-0.9, 0.9]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.85, 6), this.mats.woodDark);
      post.position.set(px, 0.92, -0.35);
      post.castShadow = true;
      stallGroup.add(post);
    }
    const awning = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.12, 1.35), this.mats.roofRed);
    awning.position.set(0, 1.78, 0.05);
    awning.rotation.x = 0.26;
    awning.castShadow = true;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 1.36), this.mats.plaster);
    stripe.position.copy(awning.position);
    stripe.rotation.copy(awning.rotation);
    const crate1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.42), this.mats.cropGold);
    crate1.position.set(-0.55, 0.9, 0.05);
    const crate2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), this.mats.cropGreen);
    crate2.position.set(0.1, 0.88, 0.06);
    const goldJar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.32, 7), this.mats.gold);
    goldJar.position.set(0.62, 0.88, 0.04);
    stallGroup.add(awning, stripe, crate1, crate2, goldJar);
    this.baseGroup.add(stallGroup);

    // Decorative wooden garden fences along starter paths
    const fenceRailGeo = new THREE.BoxGeometry(2.2, 0.1, 0.08);
    const fencePostGeo = new THREE.BoxGeometry(0.12, 0.52, 0.12);
    for (const [fx, fz, rot] of [
      [-5.6, -5.8, 0],
      [-5.6, 11.4, 0],
      [6.4, 11.4, 0],
      [11.8, -5.8, Math.PI / 2],
    ]) {
      const fg = new THREE.Group();
      fg.position.set(fx, 0, fz);
      fg.rotation.y = rot;
      const r1 = new THREE.Mesh(fenceRailGeo, this.mats.wood);
      r1.position.y = 0.4;
      const r2 = new THREE.Mesh(fenceRailGeo, this.mats.wood);
      r2.position.y = 0.22;
      const p1 = new THREE.Mesh(fencePostGeo, this.mats.woodDark);
      p1.position.set(-1.0, 0.26, 0);
      const p2 = new THREE.Mesh(fencePostGeo, this.mats.woodDark);
      p2.position.set(1.0, 0.26, 0);
      fg.add(r1, r2, p1, p2);
      this.baseGroup.add(fg);
    }

    // Varied Perimeter Trees: Pines + Broadleaf Oaks
    const pinePositions: Array<{ x: number; y: number; z: number; scale: number; rot: number }> = [];
    const oakPositions: Array<{ x: number; y: number; z: number; scale: number; rot: number }> = [];
    for (let i = 0; i < 195; i++) {
      const angle = i * 2.39996;
      const dist = TH4_HALF_EXTENT + 2.0 + (i % 7) * 3.5;
      const tx = Math.cos(angle) * dist + Math.sin(i * 3.1) * 2.0;
      const tz = Math.sin(angle) * dist + Math.cos(i * 2.7) * 2.0;
      const ty = groundHeightAt(tx, tz);
      if (ty < -0.1) continue;
      const item = { x: tx, y: ty, z: tz, scale: 0.9 + (i % 5) * 0.16, rot: i * 1.1 };
      if (i % 3 === 0) oakPositions.push(item);
      else pinePositions.push(item);
    }

    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 1.7, 6);
    trunkGeo.translate(0, 0.85, 0);
    const pineTrunkMesh = new THREE.InstancedMesh(trunkGeo, this.mats.woodDark, pinePositions.length);
    pineTrunkMesh.castShadow = true;
    pineTrunkMesh.receiveShadow = true;

    const canopyGeo1 = new THREE.ConeGeometry(1.18, 2.1, 7);
    canopyGeo1.translate(0, 2.25, 0);
    const canopyGeo2 = new THREE.ConeGeometry(0.88, 1.7, 7);
    canopyGeo2.translate(0, 3.25, 0);
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, flatShading: true });
    canopyMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this.grassUniforms.uTime;
      shader.vertexShader = `uniform float uTime;\n` + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        float wind = sin(uTime * 1.4 + instanceMatrix[3][0] * 0.2 + instanceMatrix[3][2] * 0.2) * 0.08;
        transformed.x += wind * max(0.0, position.y - 1.3);
        `,
      );
    };

    this.pineCanopy1 = new THREE.InstancedMesh(canopyGeo1, canopyMat, pinePositions.length);
    this.pineCanopy2 = new THREE.InstancedMesh(canopyGeo2, canopyMat, pinePositions.length);
    this.pineCanopy1.castShadow = true;
    this.pineCanopy2.castShadow = true;

    pinePositions.forEach((tp, i) => {
      _vec3.set(tp.x, tp.y, tp.z);
      _quat.setFromEuler(new THREE.Euler(0, tp.rot, 0));
      _scale.setScalar(tp.scale);
      _mat4.compose(_vec3, _quat, _scale);
      pineTrunkMesh.setMatrixAt(i, _mat4);
      this.pineCanopy1.setMatrixAt(i, _mat4);
      this.pineCanopy2.setMatrixAt(i, _mat4);
      this.pineCanopy1.setColorAt(i, _color.setHex(0x376933));
      this.pineCanopy2.setColorAt(i, _color.setHex(0x457d3b));
    });
    pineTrunkMesh.instanceMatrix.needsUpdate = true;
    this.pineCanopy1.instanceMatrix.needsUpdate = true;
    this.pineCanopy2.instanceMatrix.needsUpdate = true;
    pineTrunkMesh.computeBoundingSphere();
    this.pineCanopy1.computeBoundingSphere();
    this.pineCanopy2.computeBoundingSphere();
    this.baseGroup.add(pineTrunkMesh, this.pineCanopy1, this.pineCanopy2);

    // Broadleaf Oak trees (rounder crowns, vivid seasonal colors)
    const oakTrunkMesh = new THREE.InstancedMesh(trunkGeo, this.mats.wood, oakPositions.length);
    oakTrunkMesh.castShadow = true;
    const oakCrownGeo = new THREE.DodecahedronGeometry(1.32, 1);
    oakCrownGeo.translate(0, 2.55, 0);
    this.oakCanopy = new THREE.InstancedMesh(oakCrownGeo, canopyMat, oakPositions.length);
    this.oakCanopy.castShadow = true;
    oakPositions.forEach((tp, i) => {
      _vec3.set(tp.x, tp.y, tp.z);
      _quat.setFromEuler(new THREE.Euler(0, tp.rot, 0));
      _scale.set(tp.scale * 1.05, tp.scale * 0.95, tp.scale * 1.05);
      _mat4.compose(_vec3, _quat, _scale);
      oakTrunkMesh.setMatrixAt(i, _mat4);
      this.oakCanopy.setMatrixAt(i, _mat4);
      this.oakCanopy.setColorAt(i, _color.setHex(0x6bb04d));
    });
    oakTrunkMesh.instanceMatrix.needsUpdate = true;
    this.oakCanopy.instanceMatrix.needsUpdate = true;
    oakTrunkMesh.computeBoundingSphere();
    this.oakCanopy.computeBoundingSphere();
    this.baseGroup.add(oakTrunkMesh, this.oakCanopy);

    // Varied rocks & cliff boulders along riverbanks & hills
    const rockGeo = new THREE.DodecahedronGeometry(0.75, 0);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true });
    const rockMesh = new THREE.InstancedMesh(rockGeo, rockMat, 64);
    rockMesh.castShadow = true;
    rockMesh.receiveShadow = true;
    const rockPalette = [new THREE.Color(0x8a8c84), new THREE.Color(0x6b6d68), new THREE.Color(0x9b968a)];
    let rIdx = 0;
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2 + 0.15;
      const dist = TH4_HALF_EXTENT + 2.4 + (i % 6) * 4.0;
      const rx = Math.cos(a) * dist;
      const rz = Math.sin(a) * dist;
      const ry = groundHeightAt(rx, rz);
      _vec3.set(rx, ry + 0.22, rz);
      _quat.setFromEuler(new THREE.Euler(i * 0.7, i * 1.4, (i % 3) * 0.3));
      _scale.set(0.65 + (i % 4) * 0.38, 0.45 + (i % 3) * 0.32, 0.7 + (i % 5) * 0.22);
      _mat4.compose(_vec3, _quat, _scale);
      rockMesh.setMatrixAt(rIdx, _mat4);
      rockMesh.setColorAt(rIdx, rockPalette[i % rockPalette.length]);
      rIdx++;
    }
    rockMesh.count = rIdx;
    rockMesh.instanceMatrix.needsUpdate = true;
    if (rockMesh.instanceColor) rockMesh.instanceColor.needsUpdate = true;
    rockMesh.computeBoundingSphere();
    this.baseGroup.add(rockMesh);

    // Night fireflies
    const ffGeo = new THREE.OctahedronGeometry(0.08, 0);
    const ffMat = new THREE.MeshBasicMaterial({ color: 0xffe46b });
    const maxFF = QUALITY_PRESETS.high.fireflyCount;
    this.fireflyMesh = new THREE.InstancedMesh(ffGeo, ffMat, maxFF);
    for (let i = 0; i < maxFF; i++) {
      this.fireflySeeds.push({
        x: (Math.sin(i * 19.3) * 0.5) * 76,
        y: 0.7 + (i % 5) * 0.32,
        z: (Math.cos(i * 31.7) * 0.5) * 76,
        phase: i * 1.37,
      });
    }
    this.fireflyMesh.frustumCulled = false;
    this.baseGroup.add(this.fireflyMesh);
  }

  private setupAnimatedLife(): void {
    // 1. Soaring valley birds
    const birdMat = new THREE.MeshStandardMaterial({ color: 0xf4eee1, roughness: 0.75, flatShading: true });
    const wingGeo = new THREE.BoxGeometry(0.32, 0.04, 0.14);
    const bodyGeo = new THREE.ConeGeometry(0.07, 0.28, 5);
    bodyGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < 8; i++) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(bodyGeo, birdMat);
      const wingL = new THREE.Mesh(wingGeo, birdMat);
      wingL.position.x = -0.16;
      const wingR = new THREE.Mesh(wingGeo, birdMat);
      wingR.position.x = 0.16;
      g.add(body, wingL, wingR);
      this.baseGroup.add(g);
      this.birds.push({
        group: g,
        leftWing: wingL,
        rightWing: wingR,
        centerX: (i % 2 === 0 ? -8 : 10) + (i % 3) * 4,
        centerZ: (i % 3 === 0 ? -12 : 8) - i * 1.5,
        radius: 10 + (i % 4) * 5,
        altitude: 11 + (i % 3) * 2.5,
        speed: 0.36 + (i % 3) * 0.09,
        phase: i * 1.1,
      });
    }

    // 2. Daytime butterflies fluttering near meadows
    const bfColors = [0xf7c948, 0xf293b5, 0x89d4f5, 0xf4e9d3];
    const bfWingGeo = new THREE.PlaneGeometry(0.16, 0.12);
    for (let i = 0; i < 12; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: bfColors[i % bfColors.length], side: THREE.DoubleSide });
      const g = new THREE.Group();
      const wL = new THREE.Mesh(bfWingGeo, mat);
      wL.position.x = -0.08;
      wL.rotation.x = -Math.PI / 2;
      const wR = new THREE.Mesh(bfWingGeo, mat);
      wR.position.x = 0.08;
      wR.rotation.x = -Math.PI / 2;
      g.add(wL, wR);
      const bx = Math.sin(i * 7.4) * 24;
      const bz = Math.cos(i * 11.2) * 24;
      g.position.set(bx, 0.9, bz);
      this.baseGroup.add(g);
      this.butterflies.push({ group: g, wingL: wL, wingR: wR, baseX: bx, baseZ: bz, phase: i * 1.7 });
    }

    // 3. Friendly villagers walking between buildings (with wave arm & rain umbrella)
    const tunicColors = [0x4c79a6, 0xa8603c, 0x5c8c49, 0x8d6399, 0xc29346, 0x736c63, 0x3b7a75, 0x995848];
    const villagerSkinMat = new THREE.MeshStandardMaterial({ color: 0xe6bf9a, roughness: 0.78, flatShading: true });
    const bodyG = new THREE.CylinderGeometry(0.14, 0.18, 0.45, 6);
    const headG = new THREE.SphereGeometry(0.12, 6, 5);
    const legG = new THREE.BoxGeometry(0.08, 0.22, 0.08);
    const armG = new THREE.BoxGeometry(0.07, 0.24, 0.07);
    const umbPoleMat = new THREE.MeshStandardMaterial({ color: 0x4f3522, roughness: 0.85 });
    const umbCanopyMat = new THREE.MeshStandardMaterial({ color: 0xb84637, roughness: 0.75, flatShading: true });

    for (let i = 0; i < 8; i++) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(
        bodyG,
        new THREE.MeshStandardMaterial({ color: tunicColors[i % tunicColors.length], roughness: 0.85, flatShading: true }),
      );
      body.position.y = 0.44;
      body.castShadow = true;
      const head = new THREE.Mesh(headG, villagerSkinMat);
      head.position.y = 0.78;
      const legL = new THREE.Mesh(legG, this.mats.woodDark);
      legL.position.set(-0.06, 0.11, 0);
      const legR = new THREE.Mesh(legG, this.mats.woodDark);
      legR.position.set(0.06, 0.11, 0);
      const armR = new THREE.Mesh(armG, villagerSkinMat);
      armR.position.set(0.2, 0.52, 0);

      const umbrella = new THREE.Group();
      umbrella.position.set(0.18, 0.85, 0.08);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.55, 5), umbPoleMat);
      pole.position.y = 0.2;
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.16, 7), umbCanopyMat);
      canopy.position.y = 0.46;
      umbrella.add(pole, canopy);
      umbrella.visible = false;

      g.add(body, head, legL, legR, armR, umbrella);
      const sx = (i - 3.5) * 3.0;
      const sz = ((i % 2) * 2 - 1) * 4.5;
      g.position.set(sx, 0, sz);
      this.baseGroup.add(g);
      this.villagers.push({
        group: g,
        legL,
        legR,
        armR,
        umbrella,
        x: sx,
        z: sz,
        targetX: sx,
        targetZ: sz,
        pauseTimer: i * 0.35,
        phase: i * 2.1,
        waveTimer: 0,
      });
    }
  }

  private setupGridAndPlacementPreview(): void {
    const makeGrid = (extent: number, divs: number) => {
      const g = new THREE.GridHelper(extent * 2, divs, 0xe8d5a7, 0xd8c89c);
      g.position.y = 0.03;
      const mats = Array.isArray(g.material) ? g.material : [g.material];
      mats.forEach((m) => {
        m.transparent = true;
        m.opacity = 0.28;
      });
      g.visible = false;
      this.baseGroup.add(g);
      return g;
    };

    this.gridOverlay30 = makeGrid(WORLD_HALF_EXTENT, GRID_SIZE);
    this.gridOverlay40 = makeGrid(TH4_HALF_EXTENT, TH4_GRID_SIZE);

    // Stone corner boundary markers (expand smoothly 30x30 -> 40x40 at Castle Lv 4)
    const cornerDist = WORLD_HALF_EXTENT + 0.4;
    for (const [sx, sz] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 1.3, 6), this.mats.stoneDark);
      post.position.set(sx * cornerDist, 0.65, sz * cornerDist);
      post.castShadow = true;
      this.baseGroup.add(post);
      const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), this.mats.gold);
      cap.position.set(sx * cornerDist, 1.45, sz * cornerDist);
      this.baseGroup.add(cap);
      this.cornerMarkers.push({ post, cap, sx, sz });
    }

    // Vassal Tribute Chest near Town Hall / Castle plaza
    this.tributeChestGroup = new THREE.Group();
    this.tributeChestGroup.userData.isTributeChest = true;
    const shadowDisc = new THREE.Mesh(new THREE.CircleGeometry(1.15, 16), this.mats.contactShadow);
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.02;
    const chestBody = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.68, 0.85), this.mats.woodDark);
    chestBody.position.y = 0.36;
    chestBody.castShadow = true;
    const chestBand = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.16, 0.9), this.mats.gold);
    chestBand.position.y = 0.54;
    const chestLid = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.25, 8, 1, false, 0, Math.PI), this.mats.wood);
    chestLid.rotation.z = Math.PI / 2;
    chestLid.rotation.y = Math.PI / 2;
    chestLid.position.y = 0.7;
    const chestLatch = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), this.mats.emberGlow);
    chestLatch.position.set(0, 0.64, 0.48);
    this.tributeChestGroup.add(shadowDisc, chestBody, chestBand, chestLid, chestLatch);
    this.tributeChestGroup.visible = false;
    this.baseGroup.add(this.tributeChestGroup);

    this.placementGroup = new THREE.Group();
    this.placementMat = new THREE.MeshBasicMaterial({
      color: 0x45eb6b,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.placementMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.placementMat);
    this.placementMesh.rotation.x = -Math.PI / 2;
    this.placementMesh.position.y = 0.06;

    const borderPts = [
      new THREE.Vector3(-0.5, 0.08, -0.5),
      new THREE.Vector3(0.5, 0.08, -0.5),
      new THREE.Vector3(0.5, 0.08, 0.5),
      new THREE.Vector3(-0.5, 0.08, 0.5),
    ];
    const borderGeo = new THREE.BufferGeometry().setFromPoints(borderPts);
    this.placementBorderMat = new THREE.LineBasicMaterial({ color: 0xaaffbf, transparent: true, opacity: 0.95 });
    this.placementBorder = new THREE.LineLoop(borderGeo, this.placementBorderMat);

    this.placementGroup.add(this.placementMesh, this.placementBorder);
    this.placementGroup.visible = false;
    this.baseGroup.add(this.placementGroup);

    this.selectionRing = new THREE.Mesh(
      new THREE.RingGeometry(0.88, 1.0, 24),
      new THREE.MeshBasicMaterial({ color: 0xf4c454, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }),
    );
    this.selectionRing.rotation.x = -Math.PI / 2;
    this.selectionRing.position.y = 0.05;
    this.selectionRing.visible = false;
    this.baseGroup.add(this.selectionRing);
  }

  private setupParticlesAndProjectiles(): void {
    for (let i = 0; i < this.maxParticles; i++) {
      this.particlePool.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        age: 0,
        life: 1,
        size: 0.2,
        gravity: 0,
        color: new THREE.Color(0xffffff),
      });
    }
    const pGeo = new THREE.DodecahedronGeometry(0.5, 0);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, this.maxParticles);
    this.particleMesh.frustumCulled = false;
    for (let i = 0; i < this.maxParticles; i++) {
      _mat4.makeScale(0, 0, 0);
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, _color.setHex(0xffffff));
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.particleMesh);
  }

  private setupPostProcessing(): void {
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    if (!this.isSoftwareGl) {
      this.ssaoPass = new SSAOPass(this.scene, this.camera, this.width, this.height);
      this.ssaoPass.kernelRadius = 7.5;
      this.ssaoPass.minDistance = 0.0025;
      this.ssaoPass.maxDistance = 0.085;
      this.ssaoPass.enabled = false;
      this.composer.addPass(this.ssaoPass);
    }

    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(this.width, this.height), 0.42, 0.45, 0.85);
    this.composer.addPass(this.bloomPass);

    this.gradePass = new ShaderPass(GradeTiltShiftShader);
    this.gradePass.uniforms.resolution.value.set(this.width, this.height);
    this.composer.addPass(this.gradePass);

    this.composer.addPass(new OutputPass());
  }

  public applyQuality(setting: GraphicsQuality): void {
    this.quality = resolveQuality(setting, this.isSoftwareGl);
    const preset = QUALITY_PRESETS[this.quality];

    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, preset.pixelRatioCap));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && preset.shadows;
    this.sunLight.castShadow = !this.isSoftwareGl && preset.shadows;

    if (this.ssaoPass) {
      this.ssaoPass.enabled = !this.isSoftwareGl && preset.ssao && this.viewMode !== 'world';
    }
    if (this.gradePass) {
      this.gradePass.uniforms.tiltShiftEnabled.value = preset.tiltShift && this.viewMode !== 'world' ? 1.0 : 0.0;
    }
    if (this.grassMesh) {
      this.grassMesh.count = Math.min(this.grassMesh.instanceMatrix.count, Math.max(1500, preset.grassCount));
    }
    if (this.flowerMesh) {
      this.flowerMesh.count = Math.min(this.flowerMesh.instanceMatrix.count, Math.max(320, preset.flowerCount));
    }
  }

  public applyTerrainBiome(style: TerrainStyleId, season: SeasonType): void {
    this.activeTerrainStyle = style;
    this.activeSeason = season;
    if (style === 'green_valley') {
      this.applySeason(season);
      return;
    }

    const preset = TERRAIN_STYLE_PRESETS[style];
    const pal = SEASON_PALETTES[season];
    const pos = this.terrainGeo.attributes.position;
    const colAttr = this.terrainGeo.attributes.color as THREE.BufferAttribute;
    const cMeadow = new THREE.Color(preset.grassBase);
    const cLush = new THREE.Color(preset.grassAccent);
    const cDry = new THREE.Color(preset.mountainColor).lerp(cMeadow, 0.45);
    const cSand = new THREE.Color(style === 'frozen_north' ? 0xd2e2ed : style === 'volcanic_ash' ? 0x3b312f : 0xc5b282);
    const cStone = new THREE.Color(preset.mountainColor);
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = pos.getY(i);
      const noise = Math.sin(x * 0.17) * Math.cos(z * 0.19) * 0.5 + 0.5;
      tmp.copy(cMeadow).lerp(cLush, noise * 0.65);
      const inBase = Math.abs(x) <= TH4_HALF_EXTENT && Math.abs(z) <= TH4_HALF_EXTENT;
      if (inBase && (Math.abs(x) < 1.35 || Math.abs(z) < 1.35)) {
        tmp.lerp(cDry, 0.45);
      } else if (y < -0.25) {
        tmp.lerp(cSand, Math.min(1, (-y - 0.1) * 0.7));
      } else if (y > 1.5) {
        tmp.lerp(cStone, Math.min(0.8, (y - 1.4) * 0.38));
      }
      colAttr.setXYZ(i, tmp.r, tmp.g, tmp.b);
    }
    colAttr.needsUpdate = true;

    for (let i = 0; i < this.grassMesh.instanceMatrix.count; i++) {
      this.grassMesh.setColorAt(i, i % 2 === 0 ? cMeadow : cLush);
    }
    if (this.grassMesh.instanceColor) this.grassMesh.instanceColor.needsUpdate = true;

    const cFoliage = new THREE.Color(preset.foliageColor);
    const cFoliageAlt = cFoliage.clone().lerp(new THREE.Color(pal.leaves[1]), 0.25);
    for (let i = 0; i < this.pineCanopy1.instanceMatrix.count; i++) {
      this.pineCanopy1.setColorAt(i, i % 2 === 0 ? cFoliage : cFoliageAlt);
      this.pineCanopy2.setColorAt(i, cFoliageAlt);
    }
    if (this.pineCanopy1.instanceColor) this.pineCanopy1.instanceColor.needsUpdate = true;
    if (this.pineCanopy2.instanceColor) this.pineCanopy2.instanceColor.needsUpdate = true;

    for (let i = 0; i < this.oakCanopy.instanceMatrix.count; i++) {
      this.oakCanopy.setColorAt(i, cFoliageAlt);
    }
    if (this.oakCanopy.instanceColor) this.oakCanopy.instanceColor.needsUpdate = true;

    this.flowerMesh.visible = style !== 'frozen_north' && style !== 'volcanic_ash' && season !== 'winter';
    const wCol = new THREE.Color(preset.waterColor);
    this.waterMat.uniforms.uShallow.value.copy(wCol).lerp(new THREE.Color(0xffffff), 0.15);
    this.waterMat.uniforms.uDeep.value.copy(wCol).multiplyScalar(0.72);
  }

  public applySeason(season: SeasonType): void {
    this.activeSeason = season;
    if (this.activeTerrainStyle !== 'green_valley') {
      this.applyTerrainBiome(this.activeTerrainStyle, season);
      return;
    }
    const pal = SEASON_PALETTES[season];
    const pos = this.terrainGeo.attributes.position;
    const colAttr = this.terrainGeo.attributes.color as THREE.BufferAttribute;
    const cMeadow = new THREE.Color(pal.meadow);
    const cLush = new THREE.Color(pal.lush);
    const cDry = new THREE.Color(pal.dry);
    const cSand = new THREE.Color(season === 'winter' ? 0xc8d2d9 : 0xc5b282);
    const cStone = new THREE.Color(season === 'winter' ? 0x9aa3ab : 0x7c8277);
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = pos.getY(i);
      const noise = Math.sin(x * 0.17) * Math.cos(z * 0.19) * 0.5 + 0.5;
      tmp.copy(cMeadow).lerp(cLush, noise * 0.65);
      const inBase = Math.abs(x) <= TH4_HALF_EXTENT && Math.abs(z) <= TH4_HALF_EXTENT;
      if (inBase && (Math.abs(x) < 1.35 || Math.abs(z) < 1.35)) {
        tmp.lerp(cDry, 0.45);
      } else if (y < -0.25) {
        tmp.lerp(cSand, Math.min(1, (-y - 0.1) * 0.7));
      } else if (y > 1.5) {
        tmp.lerp(cStone, Math.min(0.75, (y - 1.4) * 0.35));
      }
      colAttr.setXYZ(i, tmp.r, tmp.g, tmp.b);
    }
    colAttr.needsUpdate = true;

    // Retint grass tufts
    for (let i = 0; i < this.grassMesh.instanceMatrix.count; i++) {
      const c = i % 3 === 0 ? pal.lush : i % 3 === 1 ? pal.meadow : pal.dry;
      this.grassMesh.setColorAt(i, _color.setHex(c));
    }
    if (this.grassMesh.instanceColor) this.grassMesh.instanceColor.needsUpdate = true;

    // Retint pine & oak canopies
    for (let i = 0; i < this.pineCanopy1.instanceMatrix.count; i++) {
      this.pineCanopy1.setColorAt(i, _color.setHex(pal.leaves[i % 3]));
      this.pineCanopy2.setColorAt(i, _color.setHex(pal.leaves[(i + 1) % 3]));
    }
    if (this.pineCanopy1.instanceColor) this.pineCanopy1.instanceColor.needsUpdate = true;
    if (this.pineCanopy2.instanceColor) this.pineCanopy2.instanceColor.needsUpdate = true;

    for (let i = 0; i < this.oakCanopy.instanceMatrix.count; i++) {
      this.oakCanopy.setColorAt(i, _color.setHex(pal.oakLeaves[i % 3]));
    }
    if (this.oakCanopy.instanceColor) this.oakCanopy.instanceColor.needsUpdate = true;

    this.flowerMesh.visible = season !== 'winter';
    this.waterMat.uniforms.uShallow.value.setHex(pal.waterShallow);
    this.waterMat.uniforms.uDeep.value.setHex(pal.waterDeep);
  }

  public setViewMode(mode: ViewMode): void {
    if (this.viewMode === mode) return;
    this.viewMode = mode;
    this.baseGroup.visible = mode === 'base';
    this.worldMapVisuals.root.visible = mode === 'world';
    this.battleArenaVisuals.root.visible = mode === 'battle';
    this.battleArenaVisuals.clearArena();

    // Clear active projectiles/particles on mode switch
    for (const p of this.projectiles) {
      this.scene.remove(p.mesh);
      p.mesh.geometry.dispose();
    }
    this.projectiles = [];
    for (const p of this.particlePool) p.active = false;

    if (mode === 'world') {
      this.camDesiredTarget.set(-14, 0, 10);
      this.camTarget.set(-14, 0, 10);
      this.camDesiredDistance = 50;
      this.camDistance = 50;
      this.camDesiredYaw = 0;
      this.camYaw = 0;
    } else if (mode === 'battle') {
      this.camDesiredTarget.set(0, 0, 2);
      this.camTarget.set(0, 0, 2);
      this.camDesiredDistance = 36;
      this.camDistance = 36;
      this.camDesiredYaw = Math.PI * 0.2;
      this.camYaw = Math.PI * 0.2;
    } else {
      this.camDesiredTarget.set(0, 0, 0);
      this.camDesiredDistance = 38;
      this.camDesiredYaw = Math.PI * 0.25;
    }

    const preset = QUALITY_PRESETS[this.quality];
    if (this.ssaoPass) {
      this.ssaoPass.enabled = !this.isSoftwareGl && preset.ssao && mode !== 'world';
    }
    if (this.gradePass) {
      this.gradePass.uniforms.tiltShiftEnabled.value = preset.tiltShift && mode !== 'world' ? 1.0 : 0.0;
    }
  }

  public getViewMode(): ViewMode {
    return this.viewMode;
  }

  public getResolvedQuality(): ResolvedQuality {
    return this.quality;
  }

  public setBrightness(val: number): void {
    this.brightnessSetting = THREE.MathUtils.clamp(val, 0.75, 1.5);
    if (this.gradePass) {
      this.gradePass.uniforms.uBrightness.value = this.brightnessSetting;
    }
    this.renderer.toneMappingExposure = (this.clarityMode ? 1.22 : 1.12) * this.brightnessSetting;
  }

  public setClarityMode(enabled: boolean): void {
    this.clarityMode = enabled;
    this.mats.setClarityOutlines(enabled);
    if (this.gradePass) {
      this.gradePass.uniforms.uClarityMode.value = enabled ? 1.0 : 0.0;
    }
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.density = enabled ? 0.0022 : 0.0034;
    }
    this.renderer.toneMappingExposure = (enabled ? 1.22 : 1.12) * this.brightnessSetting;
  }

  public panCameraTo(x: number, z: number): void {
    this.camDesiredTarget.x = x;
    this.camDesiredTarget.z = z;
  }

  public resize(width: number, height: number): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.width, this.height);
    if (this.composer) {
      this.composer.setSize(this.width, this.height);
    }
    if (this.ssaoPass) {
      this.ssaoPass.setSize(this.width, this.height);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(this.width, this.height);
    }
    if (this.gradePass) {
      this.gradePass.uniforms.resolution.value.set(this.width, this.height);
    }
  }

  public addShake(amount: number): void {
    this.shakeTrauma = Math.min(1, this.shakeTrauma + amount);
  }

  public spawnBurst(
    x: number,
    y: number,
    z: number,
    count: number,
    colorHex: number,
    speed = 2.5,
    life = 0.8,
    size = 0.25,
    gravity = 4.5,
  ): void {
    const scale = QUALITY_PRESETS[this.quality].particleScale;
    const n = Math.max(1, Math.round(count * scale));
    for (let i = 0; i < n; i++) {
      const p = this.particlePool[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % this.maxParticles;
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.4 + Math.random() * 0.8);
      p.active = true;
      p.x = x + (Math.random() - 0.5) * 0.6;
      p.y = y + Math.random() * 0.4;
      p.z = z + (Math.random() - 0.5) * 0.6;
      p.vx = Math.cos(a) * sp;
      p.vy = speed * (0.45 + Math.random() * 0.75);
      p.vz = Math.sin(a) * sp;
      p.age = 0;
      p.life = life * (0.75 + Math.random() * 0.5);
      p.size = size * (0.7 + Math.random() * 0.6);
      p.gravity = gravity;
      p.color.setHex(colorHex);
    }
  }

  public spawnProjectile(
    kind: 'arrow' | 'boulder',
    sx: number,
    sy: number,
    sz: number,
    tx: number,
    ty: number,
    tz: number,
    duration: number,
  ): void {
    const geo =
      kind === 'arrow'
        ? new THREE.CylinderGeometry(0.035, 0.035, 0.85, 5)
        : new THREE.DodecahedronGeometry(0.3, 0);
    if (kind === 'arrow') geo.rotateX(Math.PI / 2);
    const mat = kind === 'arrow' ? this.mats.wood : this.mats.stoneDark;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(sx, sy, sz);
    mesh.castShadow = true;
    this.scene.add(mesh);
    this.projectiles.push({
      active: true,
      kind,
      sx,
      sy,
      sz,
      tx,
      ty,
      tz,
      progress: 0,
      duration,
      mesh,
    });
  }

  public screenToGround(clientX: number, clientY: number): THREE.Vector3 | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
    const hit = new THREE.Vector3();
    return this.raycaster.ray.intersectPlane(this.groundPlane, hit);
  }

  public pickBuildingAt(clientX: number, clientY: number): string | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);

    const targets: THREE.Object3D[] = [];
    this.buildingVisuals.forEach((v) => targets.push(v.root));
    const hits = this.raycaster.intersectObjects(targets, true);
    if (hits.length === 0) return null;

    let obj: THREE.Object3D | null = hits[0].object;
    while (obj) {
      if (obj.userData && typeof obj.userData.buildingId === 'string') {
        return obj.userData.buildingId;
      }
      obj = obj.parent;
    }
    return null;
  }

  public pickWorldNodeAt(clientX: number, clientY: number): WorldNodeId | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);

    const targets = this.worldMapVisuals.getPickTargets();
    const hits = this.raycaster.intersectObjects(targets, true);
    if (hits.length > 0) {
      let obj: THREE.Object3D | null = hits[0].object;
      while (obj) {
        if (obj.userData && typeof obj.userData.worldNodeId === 'string') {
          return obj.userData.worldNodeId as WorldNodeId;
        }
        obj = obj.parent;
      }
    }
    return null;
  }

  public pickTributeChestAt(clientX: number, clientY: number): boolean {
    if (!this.tributeChestGroup.visible) return false;
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
    const hits = this.raycaster.intersectObject(this.tributeChestGroup, true);
    return hits.length > 0;
  }

  public pickBattleHeroAt(clientX: number, clientY: number): HeroId | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
    return this.battleArenaVisuals.pickHeroId(this.raycaster);
  }

  public getTributeChestWorldPos(state: GameState): { x: number; z: number } {
    const th = getTownHall(state);
    const c = gridToWorldCenter(th.gx, th.gz, BUILDINGS.town_hall.size, getGridSize(state));
    return { x: c.x - 4.3, z: c.z + 3.4 };
  }

  public projectToScreen(wx: number, wy: number, wz: number): { x: number; y: number; visible: boolean } {
    _vec3.set(wx, wy, wz);
    _vec3.project(this.camera);
    const visible = _vec3.z >= -1 && _vec3.z <= 1;
    return {
      x: ((_vec3.x + 1) / 2) * this.width,
      y: ((-_vec3.y + 1) / 2) * this.height,
      visible,
    };
  }

  public updatePlacementPreview(
    visible: boolean,
    type: BuildingType | null,
    gx: number,
    gz: number,
    valid: boolean,
    gridSize = this.activeGridSize,
  ): void {
    this.gridOverlay30.visible = visible && gridSize <= GRID_SIZE;
    this.gridOverlay40.visible = visible && gridSize > GRID_SIZE;
    this.placementGroup.visible = visible && type !== null;
    if (!visible || !type) {
      if (this.placementGhostGroup) this.placementGhostGroup.visible = false;
      return;
    }

    const size = BUILDINGS[type].size;
    const worldSize = size * TILE_SIZE;
    const center = gridToWorldCenter(gx, gz, size, gridSize);
    this.placementGroup.position.set(center.x, 0, center.z);
    this.placementMesh.scale.set(worldSize * 0.96, worldSize * 0.96, 1);
    this.placementBorder.scale.set(worldSize * 0.98, 1, worldSize * 0.98);
    this.placementMat.color.setHex(valid ? 0x45eb6b : 0xf04e42);
    this.placementBorderMat.color.setHex(valid ? 0xb4ffd0 : 0xffb3ae);

    if (this.placementGhostType !== type || !this.placementGhostGroup) {
      if (this.placementGhostGroup) {
        this.placementGroup.remove(this.placementGhostGroup);
      }
      this.placementGhostType = type;
      this.placementGhostGroup = createGhostBuildingVisual(type, this.mats, valid);
      this.placementGroup.add(this.placementGhostGroup);
    } else {
      this.placementGhostGroup.visible = true;
      const gMat = this.placementGhostGroup.userData.ghostMat as THREE.MeshBasicMaterial | undefined;
      const eMat = this.placementGhostGroup.userData.ghostEdgeMat as THREE.LineBasicMaterial | undefined;
      if (gMat) gMat.color.setHex(valid ? 0x52eb7c : 0xf05248);
      if (eMat) eMat.color.setHex(valid ? 0xb4ffd0 : 0xffb3ae);
    }
  }

  public updateSelectionRing(building: BuildingInstance | null, elapsed: number, gridSize = this.activeGridSize): void {
    if (!building || this.viewMode !== 'base') {
      this.selectionRing.visible = false;
      return;
    }
    const size = BUILDINGS[building.type].size;
    const center = gridToWorldCenter(building.gx, building.gz, size, gridSize);
    this.selectionRing.visible = true;
    this.selectionRing.position.set(center.x, 0.06, center.z);
    const pulse = 1 + Math.sin(elapsed * 4) * 0.04;
    this.selectionRing.scale.setScalar(size * 1.18 * pulse);
  }

  public setRulerCharacter(cfg: CharacterConfig, loadout?: CharacterVisualLoadout): void {
    this.rulerConfig = cfg;
    if (loadout) this.rulerLoadout = loadout;
    const effectiveLoadout: CharacterVisualLoadout = {
      ...this.rulerLoadout,
      mountId: this.rulerPos.mounted ? this.rulerLoadout.mountId : null,
    };
    const key = JSON.stringify({ cfg, effectiveLoadout });
    if (this.rulerConfigKey === key && this.rulerRig) return;
    this.rulerConfigKey = key;
    if (this.rulerRig) {
      this.baseGroup.remove(this.rulerRig.group);
    }
    this.rulerRig = buildArticulatedCharacterRig(cfg, effectiveLoadout, this.getResolvedQuality());
    this.rulerRig.group.position.set(this.rulerPos.x, groundHeightAt(this.rulerPos.x, this.rulerPos.z), this.rulerPos.z);
    this.rulerRig.group.rotation.y = this.rulerPos.yaw;
    this.baseGroup.add(this.rulerRig.group);
  }

  public setRulerCosmeticLoadout(loadout: CharacterVisualLoadout): void {
    this.rulerLoadout = loadout;
    this.rulerConfigKey = '';
    this.setRulerCharacter(this.rulerConfig, loadout);
  }

  public setRulerMotion(
    x: number,
    z: number,
    yaw: number,
    animState: CharacterAnimState,
    speedRatio: number,
    jumpOffset: number,
    mounted: boolean,
  ): void {
    const mountChanged = this.rulerPos.mounted !== mounted;
    this.rulerPos.x = x;
    this.rulerPos.z = z;
    this.rulerPos.yaw = yaw;
    this.rulerPos.animState = animState;
    this.rulerPos.speedRatio = speedRatio;
    this.rulerPos.jumpOffset = jumpOffset;
    this.rulerPos.mounted = mounted;
    if (mountChanged) {
      this.rulerConfigKey = '';
      this.setRulerCharacter(this.rulerConfig, this.rulerLoadout);
    }
  }

  public setEquippedCompanion(species: CompanionSpeciesId | null): void {
    if (this.companionSpecies === species && this.companionRig) return;
    this.companionSpecies = species;
    if (this.companionRig) {
      this.baseGroup.remove(this.companionRig.group);
      this.companionRig = null;
    }
    if (species) {
      this.companionRig = buildCompanion3DRig(species);
      this.companionPos.x = this.rulerPos.x - 1.2;
      this.companionPos.z = this.rulerPos.z + 1.0;
      this.companionRig.group.position.set(this.companionPos.x, 0, this.companionPos.z);
      this.baseGroup.add(this.companionRig.group);
    }
  }

  public triggerCompanionHappy(): void {
    this.companionPos.happyTimer = 2.0;
  }

  public setEclipseAtmosphere(intensity: number): void {
    this.eclipseIntensity = THREE.MathUtils.clamp(intensity, 0, 1);
    if (this.eclipseIntensity > 0.05 && !this.emberAshPoints) {
      const count = 260;
      const positions = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 86;
        positions[i * 3 + 1] = Math.random() * 24 + 0.4;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 86;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.PointsMaterial({
        color: 0xff6e2e,
        size: 0.24,
        transparent: true,
        opacity: 0.85,
      });
      this.emberAshPoints = new THREE.Points(geo, mat);
      this.baseGroup.add(this.emberAshPoints);
    }
    if (this.emberAshPoints) {
      this.emberAshPoints.visible = this.eclipseIntensity > 0.05;
    }
  }

  public getRulerPosition(): { x: number; z: number; yaw: number } {
    return { x: this.rulerPos.x, z: this.rulerPos.z, yaw: this.rulerPos.yaw };
  }

  public getRulerSurface(): 'grass' | 'stone' | 'sand' | 'snow' {
    return detectGroundSurface(this.rulerPos.x, this.rulerPos.z, this.activeTerrainStyle, this.activeSeason);
  }

  public syncSharedRealmVisitors(
    actors: Array<{ uid: string; name: string; x: number; z: number; yaw: number; character: CharacterConfig }>,
    selfUid: string,
  ): void {
    const seen = new Set<string>();
    for (const actor of actors) {
      if (actor.uid === selfUid) continue;
      seen.add(actor.uid);
      let entry = this.visitorMeshes.get(actor.uid);
      if (!entry) {
        const built = buildCharacterAvatarGroup(actor.character || DEFAULT_CHARACTER);
        entry = { group: built.group, legL: built.legL, legR: built.legR };
        this.visitorMeshes.set(actor.uid, entry);
        this.baseGroup.add(entry.group);
      }
      entry.group.position.set(actor.x, groundHeightAt(actor.x, actor.z), actor.z);
      entry.group.rotation.y = actor.yaw;
    }
    for (const [uid, entry] of this.visitorMeshes.entries()) {
      if (!seen.has(uid)) {
        this.baseGroup.remove(entry.group);
        this.visitorMeshes.delete(uid);
      }
    }
  }

  public setCreativeWeather(weather: CreativeWeather): void {
    if (this.creativeWeather === weather) return;
    this.creativeWeather = weather;
    this.rebuildWeatherParticles(weather === 'clear' ? this.activeValleyWeather : weather);
  }

  private rebuildWeatherParticles(mode: string): void {
    if (this.weatherPoints) {
      this.scene.remove(this.weatherPoints);
      this.weatherPoints.geometry.dispose();
      (this.weatherPoints.material as THREE.Material).dispose();
      this.weatherPoints = null;
    }
    const effective =
      mode === 'rain' || mode === 'snow' || mode === 'storm' || mode === 'flood' || mode === 'wildfire'
        ? mode
        : 'clear';
    if (effective === 'clear') return;

    const isSnow = effective === 'snow';
    const isWildfire = effective === 'wildfire';
    const count = isSnow ? 650 : isWildfire ? 520 : 900;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 90;
      positions[i * 3 + 1] = Math.random() * 28 + 1;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: isSnow
        ? 0xf2f7ff
        : isWildfire
          ? 0xff8a3b
          : effective === 'storm'
            ? 0x8bb6db
            : 0xaad4f5,
      size: isSnow ? 0.34 : isWildfire ? 0.28 : 0.22,
      transparent: true,
      opacity: isSnow ? 0.85 : isWildfire ? 0.72 : 0.62,
    });
    this.weatherVelY = isSnow ? -4.5 : isWildfire ? -2.8 : effective === 'storm' ? -22 : -15;
    this.weatherPoints = new THREE.Points(geo, mat);
    this.scene.add(this.weatherPoints);
  }

  public applyTerrainBrushAt(wx: number, wz: number, brush: 'raise' | 'lower' | 'meadow' | 'water'): void {
    const pos = this.terrainGeo.attributes.position;
    const colAttr = this.terrainGeo.attributes.color as THREE.BufferAttribute;
    const radius = 5.5;
    const targetCol =
      brush === 'water'
        ? new THREE.Color(0x2c7da0)
        : brush === 'meadow'
          ? new THREE.Color(0x69a34c)
          : new THREE.Color(0x8c877c);
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const pz = pos.getZ(i);
      const d = Math.hypot(px - wx, pz - wz);
      if (d <= radius) {
        const w = 1 - d / radius;
        if (brush === 'raise') pos.setY(i, Math.min(8, pos.getY(i) + w * 0.55));
        if (brush === 'lower') pos.setY(i, Math.max(-2.2, pos.getY(i) - w * 0.55));
        tmp.fromBufferAttribute(colAttr, i).lerp(targetCol, w * 0.65);
        colAttr.setXYZ(i, tmp.r, tmp.g, tmp.b);
      }
    }
    pos.needsUpdate = true;
    colAttr.needsUpdate = true;
    this.terrainGeo.computeVertexNormals();
  }

  public captureThumbnail(): string {
    try {
      this.renderFrame();
      const src = this.renderer.domElement;
      const thumb = document.createElement('canvas');
      thumb.width = 220;
      thumb.height = 132;
      const ctx = thumb.getContext('2d');
      if (!ctx) return '';
      ctx.drawImage(src, 0, 0, thumb.width, thumb.height);
      return thumb.toDataURL('image/jpeg', 0.72);
    } catch {
      return '';
    }
  }

  public syncSpectatorSnapshot(snap: SpectateSnapshot, dt: number, elapsed: number): void {
    this.activeGridSize = snap.gridSize || 30;
    this.activeGridHalfExtent = (this.activeGridSize * TILE_SIZE) / 2;
    this.grassUniforms.uTime.value = elapsed;
    this.waterMat.uniforms.uTime.value = elapsed;
    this.skyMat.uniforms.time.value = elapsed;

    this.updateDayNight(snap.timeOfDay ?? 0.35, elapsed, dt);
    this.updateCameraTransform(dt, false, elapsed);

    const seen = new Set<string>();
    for (const sb of snap.buildings) {
      seen.add(sb.id);
      const bObj: BuildingInstance = {
        id: sb.id,
        type: sb.type as BuildingType,
        gx: sb.gx,
        gz: sb.gz,
        level: sb.level,
        hp: 100,
        maxHp: 100,
        status: (sb.status as BuildingInstance['status']) || 'active',
        timerRemaining: 0,
        timerTotal: 0,
        storedResource: 0,
        attackCooldown: 0,
      };
      const key = `${bObj.type}:${bObj.level}:`;
      let vis = this.buildingVisuals.get(bObj.id);
      if (!vis || vis.visualKey !== key) {
        if (vis) this.baseGroup.remove(vis.root);
        vis = createBuildingVisual(bObj, this.mats);
        this.buildingVisuals.set(bObj.id, vis);
        this.baseGroup.add(vis.root);
      }
      const size = BUILDINGS[bObj.type]?.size ?? 2;
      const c = gridToWorldCenter(bObj.gx, bObj.gz, size, this.activeGridSize);
      vis.root.position.set(c.x, 0, c.z);
      syncBuildingVisualState(vis, bObj, elapsed, snap.timeOfDay > 0.76 || snap.timeOfDay < 0.2);
    }
    for (const [id, vis] of this.buildingVisuals.entries()) {
      if (!seen.has(id)) {
        this.baseGroup.remove(vis.root);
        this.buildingVisuals.delete(id);
      }
    }
    if (snap.ruler) {
      this.setRulerCharacter(snap.ruler);
    }
    this.syncUnits([], elapsed);
    this.syncEnemies([], elapsed);
  }

  public syncWorld(
    state: GameState,
    dt: number,
    elapsed: number,
    isTitleMode: boolean,
    battle: BattleState | null = null,
    creativeTimeOverride: 'auto' | 'day' | 'night' = 'auto',
    interactiveProps: InteractiveProp[] = [],
    roamingAnimals: RoamingAnimal[] = [],
    photoTimeOverride: number | null = null,
  ): void {
    this.activeGridSize = getGridSize(state);
    this.activeGridHalfExtent = (this.activeGridSize * TILE_SIZE) / 2;

    this.grassUniforms.uTime.value = elapsed;
    this.waterMat.uniforms.uTime.value = elapsed;
    this.skyMat.uniforms.time.value = elapsed;

    const lightTimeOfDay =
      photoTimeOverride !== null
        ? photoTimeOverride
        : creativeTimeOverride === 'day'
          ? 0.48
          : creativeTimeOverride === 'night'
            ? 0.02
            : this.viewMode === 'battle' && battle?.isNight
              ? 0.03
              : this.viewMode === 'world'
                ? 0.45
                : state.timeOfDay;
    this.updateDayNight(lightTimeOfDay, elapsed, dt);
    this.updateCameraTransform(dt, isTitleMode, elapsed);

    if (this.weatherPoints) {
      const posAttr = this.weatherPoints.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        let y = posAttr.getY(i) + this.weatherVelY * dt;
        let x = posAttr.getX(i) + (this.creativeWeather === 'snow' ? Math.sin(elapsed + i) * 0.6 * dt : 0);
        if (y < 0.1) {
          y = 28;
          x = (Math.random() - 0.5) * 90;
        }
        posAttr.setY(i, y);
        posAttr.setX(i, x);
      }
      posAttr.needsUpdate = true;
    }

    if (this.emberAshPoints && this.emberAshPoints.visible) {
      const posAttr = this.emberAshPoints.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        let y = posAttr.getY(i) - 1.3 * dt;
        let x = posAttr.getX(i) + Math.sin(elapsed * 1.4 + i) * 0.45 * dt;
        if (y < 0.1) {
          y = 24;
          x = (Math.random() - 0.5) * 86;
        }
        posAttr.setY(i, y);
        posAttr.setX(i, x);
      }
      posAttr.needsUpdate = true;
    }

    const desiredValleyWeather = state.weather?.current ?? 'clear';
    if (this.activeValleyWeather !== desiredValleyWeather) {
      this.activeValleyWeather = desiredValleyWeather;
      if (this.creativeWeather === 'clear') {
        this.rebuildWeatherParticles(desiredValleyWeather);
      }
    }

    if (this.viewMode === 'base') {
      const targetCorner = this.activeGridSize > GRID_SIZE ? TH4_HALF_EXTENT + 0.4 : WORLD_HALF_EXTENT + 0.4;
      const startCorner = WORLD_HALF_EXTENT + 0.4;
      const animT = state.expansionAnimTimer > 0 ? 1 - Math.min(1, state.expansionAnimTimer / 1.6) : 1;
      const cornerDist =
        state.castleExpanded && state.expansionAnimTimer > 0
          ? THREE.MathUtils.lerp(startCorner, targetCorner, animT)
          : targetCorner;
      for (const cm of this.cornerMarkers) {
        cm.post.position.set(cm.sx * cornerDist, 0.65, cm.sz * cornerDist);
        cm.cap.position.set(cm.sx * cornerDist, 1.45, cm.sz * cornerDist);
        cm.cap.rotation.y = elapsed * 1.4;
      }

      const pending = getPendingTributeTotal(state);
      const hasPending = pending.gold + pending.food + pending.stone + pending.wood > 0;
      this.tributeChestGroup.visible = hasPending;
      if (hasPending) {
        const chestPos = this.getTributeChestWorldPos(state);
        this.tributeChestGroup.position.set(chestPos.x, Math.sin(elapsed * 3.2) * 0.06, chestPos.z);
        this.tributeChestGroup.rotation.y = Math.sin(elapsed * 1.1) * 0.14;
      }

      this.syncBuildings(state, elapsed, dt);
      this.syncUnits(state.units, elapsed);
      this.syncEnemies(state.enemies, elapsed);
      this.syncInteractiveProps(interactiveProps, elapsed, lightTimeOfDay);
      this.syncAnimatedLife(state, elapsed, dt, lightTimeOfDay, roamingAnimals);
      this.syncRulerActor(dt, elapsed);
    } else if (this.viewMode === 'world') {
      const caravansForMap = (state.caravans?.active ?? []).map((c) => ({
        routeId: c.routeId,
        progress: c.duration > 0 ? 1 - c.remaining / c.duration : 1,
      }));
      this.worldMapVisuals.sync(state.world, elapsed, caravansForMap, state.expeditions?.treasureSpot ?? null);
    } else if (this.viewMode === 'battle' && battle) {
      this.battleArenaVisuals.sync(battle, elapsed);
    }

    this.updateParticlesAndProjectiles(dt);
  }

  private syncInteractiveProps(props: InteractiveProp[], elapsed: number, timeOfDay: number): void {
    const isNight = timeOfDay > 0.75 || timeOfDay < 0.22;
    const seen = new Set<string>();
    for (const p of props) {
      seen.add(p.id);
      let entry = this.propVisuals.get(p.id);
      if (!entry) {
        const built = buildInteractivePropMesh(p);
        entry = { id: p.id, ...built };
        this.propVisuals.set(p.id, entry);
        this.baseGroup.add(entry.group);
      }
      const groundY = groundHeightAt(p.x, p.z);
      entry.group.position.set(p.x, groundY, p.z);

      if (p.kind === 'campfire' && entry.flame && entry.light) {
        const flick = 0.85 + Math.sin(elapsed * 13 + p.x) * 0.2;
        entry.flame.scale.set(flick, 0.9 + Math.cos(elapsed * 15) * 0.22, flick);
        entry.light.intensity = (isNight ? 2.4 : 1.0) * flick;
      } else if (p.kind === 'torch' && entry.flame && entry.light) {
        const lit = Boolean(p.lit);
        entry.flame.visible = lit;
        const flick = 0.85 + Math.sin(elapsed * 11 + p.z) * 0.18;
        entry.flame.scale.setScalar(flick);
        entry.light.intensity = lit ? (isNight ? 2.2 : 0.9) * flick : 0;
      } else if (entry.topMesh) {
        entry.topMesh.visible = p.cooldown <= 0;
      }
    }
    for (const [id, entry] of this.propVisuals.entries()) {
      if (!seen.has(id)) {
        this.baseGroup.remove(entry.group);
        this.propVisuals.delete(id);
      }
    }
  }

  private syncRulerActor(dt: number, elapsed: number): void {
    if (!this.rulerRig) return;
    const y = groundHeightAt(this.rulerPos.x, this.rulerPos.z);
    this.rulerRig.group.position.set(this.rulerPos.x, y, this.rulerPos.z);
    this.rulerRig.group.rotation.y = this.rulerPos.yaw;
    animateCharacterRig(
      this.rulerRig,
      this.rulerPos.animState,
      elapsed,
      this.rulerPos.speedRatio,
      this.rulerPos.jumpOffset,
    );

    if (this.companionRig) {
      if (this.companionPos.happyTimer > 0) {
        this.companionPos.happyTimer = Math.max(0, this.companionPos.happyTimer - dt);
      }
      const targetX = this.rulerPos.x - Math.sin(this.rulerPos.yaw) * 1.15 - Math.cos(this.rulerPos.yaw) * 0.85;
      const targetZ = this.rulerPos.z - Math.cos(this.rulerPos.yaw) * 1.15 + Math.sin(this.rulerPos.yaw) * 0.85;
      const dx = targetX - this.companionPos.x;
      const dz = targetZ - this.companionPos.z;
      const dist = Math.hypot(dx, dz);
      let moving = false;
      if (dist > 0.35) {
        moving = true;
        const spd = Math.min(dist, (dist > 4 ? 7.2 : 4.2) * dt);
        this.companionPos.x += (dx / dist) * spd;
        this.companionPos.z += (dz / dist) * spd;
        this.companionPos.yaw = Math.atan2(dx, dz);
      } else {
        this.companionPos.yaw = this.rulerPos.yaw;
      }
      const cy = groundHeightAt(this.companionPos.x, this.companionPos.z);
      this.companionRig.group.position.set(this.companionPos.x, cy, this.companionPos.z);
      this.companionRig.group.rotation.y = this.companionPos.yaw;
      animateCompanionRig(this.companionRig, moving, elapsed, this.companionPos.happyTimer);
    }
  }

  private updateDayNight(timeOfDay: number, elapsed: number, dt: number): void {
    const sunAngle = (timeOfDay - 0.25) * Math.PI * 2;
    const sunHeight = Math.sin(sunAngle);
    const sunX = Math.cos(sunAngle) * 48;
    const sunY = Math.max(10, sunHeight * 46);
    const sunZ = 22;

    this.sunLight.position.set(this.camTarget.x + sunX, sunY, this.camTarget.z + sunZ);
    this.sunLight.target.position.set(this.camTarget.x, 0, this.camTarget.z);
    this.waterMat.uniforms.uSunDir.value.set(sunX, sunY, sunZ).normalize();

    const dayAmount = THREE.MathUtils.smoothstep(sunHeight, -0.2, 0.35);
    const twilight = Math.max(0, 1 - Math.abs(sunHeight) * 3.8);
    const nightFactor = 1 - dayAmount;

    this.waterMat.uniforms.uNight.value = nightFactor;
    this.skyMat.uniforms.nightFactor.value = nightFactor;

    const topDay = _color.setHex(0x4b8fd1);
    const topTwilight = new THREE.Color(0x524570);
    const topNight = new THREE.Color(0x0c1528);
    const skyTop = topNight.clone().lerp(topDay, dayAmount).lerp(topTwilight, twilight * 0.75);

    const horDay = new THREE.Color(0xd7e7ef);
    const horTwilight = new THREE.Color(0xf0935b);
    const horNight = new THREE.Color(0x182542);
    const skyHor = horNight.clone().lerp(horDay, dayAmount).lerp(horTwilight, twilight * 0.85);

    if (this.eclipseIntensity > 0.02) {
      skyTop.lerp(new THREE.Color(0x280d18), this.eclipseIntensity * 0.82);
      skyHor.lerp(new THREE.Color(0xa63c24), this.eclipseIntensity * 0.65);
    }

    this.skyMat.uniforms.topColor.value.copy(skyTop);
    this.skyMat.uniforms.horizonColor.value.copy(skyHor);
    this.waterMat.uniforms.uSkyTint.value.copy(skyHor);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.copy(skyHor);
    }

    const sunCol = new THREE.Color(0xfff4de)
      .lerp(new THREE.Color(0xff9b54), twilight * 0.8)
      .lerp(new THREE.Color(0x6b8cff), nightFactor);
    if (this.eclipseIntensity > 0.02) {
      sunCol.lerp(new THREE.Color(0xff6b30), this.eclipseIntensity * 0.75);
    }
    this.sunLight.color.copy(sunCol);
    const clarityBoost = this.clarityMode ? 1.12 : 1.0;
    this.sunLight.intensity = (0.72 + dayAmount * 2.15) * (1 - this.eclipseIntensity * 0.22) * clarityBoost;
    this.hemiLight.intensity = (0.65 + dayAmount * 0.72) * clarityBoost;
    this.hemiLight.color.copy(skyTop).lerp(new THREE.Color(0xffffff), 0.45);
    this.renderer.toneMappingExposure = (this.clarityMode ? 1.22 : 1.12) * this.brightnessSetting * (1 - nightFactor * 0.08);

    // Richer night window/torch bloom & point light accents
    this.mats.windowGlow.emissiveIntensity = 0.25 + nightFactor * 2.25 + this.eclipseIntensity * 0.65;
    if (this.bloomPass) {
      this.bloomPass.strength = 0.34 + nightFactor * 0.28 + this.eclipseIntensity * 0.16;
    }
    for (let i = 0; i < this.nightTorchLights.length; i++) {
      const flicker = 0.88 + Math.sin(elapsed * 9 + i * 2.3) * 0.12;
      this.nightTorchLights[i].intensity = Math.max(nightFactor, this.eclipseIntensity * 0.6) * 2.4 * flicker;
    }

    // Fireflies
    const ffPreset = QUALITY_PRESETS[this.quality].fireflyCount;
    const ffVisible = nightFactor > 0.25 && ffPreset > 0 && this.viewMode === 'base';
    this.fireflyMesh.visible = ffVisible;
    if (ffVisible) {
      const count = Math.min(this.fireflySeeds.length, ffPreset);
      this.fireflyMesh.count = count;
      for (let i = 0; i < count; i++) {
        const s = this.fireflySeeds[i];
        const fx = s.x + Math.sin(elapsed * 0.9 + s.phase) * 1.4;
        const fy = s.y + Math.sin(elapsed * 1.7 + s.phase) * 0.35;
        const fz = s.z + Math.cos(elapsed * 0.8 + s.phase) * 1.4;
        const blink = 0.4 + 0.6 * Math.max(0, Math.sin(elapsed * 3.1 + s.phase * 2));
        _vec3.set(fx, fy, fz);
        _quat.identity();
        _scale.setScalar(blink * nightFactor);
        _mat4.compose(_vec3, _quat, _scale);
        this.fireflyMesh.setMatrixAt(i, _mat4);
      }
      this.fireflyMesh.instanceMatrix.needsUpdate = true;
    }

    // Drifting clouds & cloud shadows
    for (let i = 0; i < this.clouds.length; i++) {
      const c = this.clouds[i];
      const cs = this.cloudShadows[i];
      c.position.x += dt * (1.2 + (i % 3) * 0.35);
      if (c.position.x > 68) c.position.x = -68;
      cs.position.x = c.position.x;
      cs.position.z = c.position.z;
      cs.visible = dayAmount > 0.25;
    }
  }

  private syncAnimatedLife(
    state: GameState,
    elapsed: number,
    dt: number,
    timeOfDay: number,
    roamingAnimals: RoamingAnimal[] = [],
  ): void {
    const isDay = timeOfDay > 0.22 && timeOfDay < 0.78;
    const hideLifeInWinter = this.activeSeason === 'winter';
    const isRainy = this.creativeWeather === 'rain' || this.creativeWeather === 'storm';

    // Soaring birds
    for (const b of this.birds) {
      b.group.visible = isDay;
      if (!isDay) continue;
      const a = elapsed * b.speed + b.phase;
      const nx = b.centerX + Math.cos(a) * b.radius;
      const nz = b.centerZ + Math.sin(a) * b.radius;
      const ny = b.altitude + Math.sin(a * 2.0) * 0.6;
      b.group.position.set(nx, ny, nz);
      b.group.rotation.y = -a;
      const flap = Math.sin(elapsed * 9.5 + b.phase) * 0.52;
      b.leftWing.rotation.z = flap;
      b.rightWing.rotation.z = -flap;
    }

    // Butterflies
    for (const bf of this.butterflies) {
      bf.group.visible = isDay && !hideLifeInWinter && this.quality !== 'low';
      if (!bf.group.visible) continue;
      const fx = bf.baseX + Math.sin(elapsed * 0.9 + bf.phase) * 1.6;
      const fz = bf.baseZ + Math.cos(elapsed * 0.75 + bf.phase) * 1.6;
      const fy = 0.75 + Math.sin(elapsed * 2.6 + bf.phase) * 0.28;
      bf.group.position.set(fx, fy, fz);
      bf.group.rotation.y = Math.sin(elapsed * 1.2 + bf.phase) * Math.PI;
      const flap = Math.sin(elapsed * 18 + bf.phase) * 0.75;
      bf.wingL.rotation.z = flap;
      bf.wingR.rotation.z = -flap;
    }

    // Villagers: walk between buildings by day, rest indoors at night, wear umbrellas in rain, wave at nearby ruler
    const activeBuildings = state.buildings.filter((b) => b.status === 'active');
    const housesOrTh = activeBuildings.filter((b) => b.type === 'house' || b.type === 'town_hall');
    const farCullDistSq = this.quality === 'high' ? 60 * 60 : 42 * 42;
    for (const v of this.villagers) {
      const sleepyNight = !isDay && !isRainy && (v.phase % 2 > 0.6);
      v.group.visible = activeBuildings.length > 0 && state.raid.phase !== 'active' && !sleepyNight;
      if (!v.group.visible) continue;

      v.umbrella.visible = isRainy;
      const distToCamSq = (v.x - this.camTarget.x) ** 2 + (v.z - this.camTarget.z) ** 2;
      if (distToCamSq > farCullDistSq) {
        v.group.position.set(v.x, groundHeightAt(v.x, v.z), v.z);
        continue;
      }

      const distToRuler = Math.hypot(v.x - this.rulerPos.x, v.z - this.rulerPos.z);
      if (distToRuler < 3.0) {
        v.waveTimer = Math.max(v.waveTimer, 1.4);
      }
      if (v.waveTimer > 0) {
        v.waveTimer = Math.max(0, v.waveTimer - dt);
        v.group.rotation.y = Math.atan2(this.rulerPos.x - v.x, this.rulerPos.z - v.z);
        v.legL.rotation.x = 0;
        v.legR.rotation.x = 0;
        v.armR.rotation.z = -2.2 + Math.sin(elapsed * 11 + v.phase) * 0.35;
        v.group.position.set(v.x, groundHeightAt(v.x, v.z), v.z);
        continue;
      }
      v.armR.rotation.z = -0.1;

      if (v.pauseTimer > 0) {
        v.pauseTimer -= dt;
        v.legL.rotation.x = 0;
        v.legR.rotation.x = 0;
        if (v.pauseTimer <= 0 && activeBuildings.length > 0) {
          const pool = isRainy || !isDay ? (housesOrTh.length > 0 ? housesOrTh : activeBuildings) : activeBuildings;
          const pick = pool[Math.floor((Math.abs(Math.sin(elapsed * 3.1 + v.phase)) * 997) % pool.length)];
          const c = gridToWorldCenter(pick.gx, pick.gz, BUILDINGS[pick.type].size, getGridSize(state));
          v.targetX = c.x + Math.cos(v.phase + elapsed) * 2.2;
          v.targetZ = c.z + Math.sin(v.phase + elapsed) * 2.2;
        }
      } else {
        const dx = v.targetX - v.x;
        const dz = v.targetZ - v.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.25) {
          v.pauseTimer = isRainy ? 2.8 : 1.5;
        } else {
          const spd = (isRainy ? 2.8 : 2.1) * dt;
          v.x += (dx / dist) * Math.min(dist, spd);
          v.z += (dz / dist) * Math.min(dist, spd);
          v.group.rotation.y = Math.atan2(dx, dz);
          const swing = Math.sin(elapsed * 8 + v.phase) * 0.55;
          v.legL.rotation.x = swing;
          v.legR.rotation.x = -swing;
        }
      }
      v.group.position.set(v.x, groundHeightAt(v.x, v.z), v.z);
    }

    // Roaming base animals
    const seenAnimals = new Set<string>();
    for (const a of roamingAnimals) {
      seenAnimals.add(a.id);
      let entry = this.animalVisuals.get(a.id);
      if (!entry) {
        const built = buildRoamingAnimalMesh(a.species);
        entry = { id: a.id, ...built };
        this.animalVisuals.set(a.id, entry);
        this.baseGroup.add(entry.group);
      }
      const distCamSq = (a.x - this.camTarget.x) ** 2 + (a.z - this.camTarget.z) ** 2;
      const ay = groundHeightAt(a.x, a.z);
      const hop = a.happyTimer > 0 ? Math.abs(Math.sin(elapsed * 12)) * 0.22 : a.species === 'bird' && a.pauseTimer <= 0 ? Math.abs(Math.sin(elapsed * 11)) * 0.12 : 0;
      entry.group.position.set(a.x, ay + hop, a.z);
      entry.group.rotation.y = a.yaw;
      if (distCamSq <= farCullDistSq) {
        const moving = a.pauseTimer <= 0;
        const swing = moving ? Math.sin(elapsed * 10 + a.phase) * 0.45 : 0;
        entry.legs.forEach((leg, li) => {
          leg.rotation.x = li % 2 === 0 ? swing : -swing;
        });
        entry.head.rotation.x = moving ? 0 : Math.max(0, Math.sin(elapsed * 3.5 + a.phase)) * 0.35;
      }
    }
    for (const [id, entry] of this.animalVisuals.entries()) {
      if (!seenAnimals.has(id)) {
        this.baseGroup.remove(entry.group);
        this.animalVisuals.delete(id);
      }
    }
  }

  private updateCameraTransform(dt: number, isTitleMode = false, elapsed = 0): void {
    let activePitch = this.camPitch;
    let boundX = this.activeGridHalfExtent + 14;
    let boundZ = this.activeGridHalfExtent + 14;
    let minD = 16;
    let maxD = this.activeGridSize > GRID_SIZE ? 68 : 56;

    if (this.viewMode === 'world') {
      activePitch = THREE.MathUtils.degToRad(52);
      boundX = (WORLD_MAP_COLS * WORLD_MAP_TILE) / 2 - 4;
      boundZ = (WORLD_MAP_ROWS * WORLD_MAP_TILE) / 2 - 2;
      minD = 22;
      maxD = 72;
    } else if (this.viewMode === 'battle') {
      activePitch = THREE.MathUtils.degToRad(45);
      boundX = 24;
      boundZ = 24;
      minD = 18;
      maxD = 52;
    } else if (isTitleMode) {
      this.camDesiredTarget.set(6, 0, -2);
      this.camDesiredYaw = elapsed * 0.06 + Math.PI * 0.22;
      this.camDesiredDistance = 44;
      activePitch = THREE.MathUtils.degToRad(58);
    }

    this.camDesiredTarget.x = THREE.MathUtils.clamp(this.camDesiredTarget.x, -boundX, boundX);
    this.camDesiredTarget.z = THREE.MathUtils.clamp(this.camDesiredTarget.z, -boundZ, boundZ);
    this.camDesiredDistance = THREE.MathUtils.clamp(this.camDesiredDistance, minD, maxD);

    const lambda = 10;
    this.camTarget.x = THREE.MathUtils.damp(this.camTarget.x, this.camDesiredTarget.x, lambda, dt);
    this.camTarget.z = THREE.MathUtils.damp(this.camTarget.z, this.camDesiredTarget.z, lambda, dt);
    this.camYaw = THREE.MathUtils.damp(this.camYaw, this.camDesiredYaw, lambda, dt);
    this.camDistance = THREE.MathUtils.damp(this.camDistance, this.camDesiredDistance, lambda, dt);

    const horiz = Math.sin(activePitch) * this.camDistance;
    const vert = Math.cos(activePitch) * this.camDistance;
    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTrauma > 0.001) {
      const s = this.shakeTrauma * this.shakeTrauma * 0.6;
      shakeX = (Math.random() - 0.5) * s;
      shakeY = (Math.random() - 0.5) * s;
      this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 2.4);
    }

    this.camera.position.set(
      this.camTarget.x + Math.sin(this.camYaw) * horiz + shakeX,
      vert + shakeY,
      this.camTarget.z + Math.cos(this.camYaw) * horiz,
    );
    this.camera.lookAt(this.camTarget.x + shakeX * 0.5, 0.8, this.camTarget.z);
  }

  private syncBuildings(state: GameState, elapsed: number, dt: number): void {
    const isNight = state.timeOfDay > 0.76 || state.timeOfDay < 0.2;
    const seenIds = new Set<string>();

    const eq = state.equippedCosmetics;
    const bSkin = eq?.buildingSkin ?? '';
    const wSkin = eq?.wallSkin ?? '';
    const banSkin = eq?.banner ?? '';

    for (const b of state.buildings) {
      seenIds.add(b.id);
      const wallConn = b.type === 'wall' ? getWallConnections(state, b) : undefined;
      const key = `${b.type}:${b.level}:${bSkin}:${wSkin}:${banSkin}:${wallConn ? JSON.stringify(wallConn) : ''}`;
      let vis = this.buildingVisuals.get(b.id);

      if (!vis || vis.visualKey !== key) {
        if (vis) {
          this.baseGroup.remove(vis.root);
        }
        vis = createBuildingVisual(b, this.mats, wallConn, {
          buildingSkin: bSkin,
          wallSkin: wSkin,
          banner: banSkin,
        });
        this.buildingVisuals.set(b.id, vis);
        this.baseGroup.add(vis.root);
      }

      const size = BUILDINGS[b.type].size;
      const center = gridToWorldCenter(b.gx, b.gz, size, getGridSize(state));
      vis.root.position.set(center.x, 0, center.z);
      syncBuildingVisualState(vis, b, elapsed, isNight);

      if (vis.chimneyOffset && b.status === 'active' && Math.random() < dt * 2.2) {
        this.spawnBurst(
          center.x + vis.chimneyOffset.x,
          vis.chimneyOffset.y,
          center.z + vis.chimneyOffset.z,
          1,
          0xdcd8cf,
          0.55,
          1.3,
          0.22,
          -0.65,
        );
      }
      if (b.status === 'rubble' && Math.random() < dt * 3.5) {
        this.spawnBurst(center.x, 0.4, center.z, 1, 0x544d4a, 0.8, 1.1, 0.26, -1.1);
      }
      if ((b.status === 'constructing' || b.status === 'upgrading') && Math.random() < dt * 2.8) {
        this.spawnBurst(center.x, 0.35, center.z, 1, 0xcab896, 1.1, 0.65, 0.2, 1.2);
      }
      if (state.weather?.ignitedBuildingIds?.includes(b.id) && Math.random() < dt * 7.5) {
        this.spawnBurst(center.x + (Math.random() - 0.5) * 1.2, 1.1, center.z + (Math.random() - 0.5) * 1.2, 1, 0xff6e24, 1.4, 0.8, 0.28, -1.6);
      }
    }

    for (const [id, vis] of this.buildingVisuals.entries()) {
      if (!seenIds.has(id)) {
        this.baseGroup.remove(vis.root);
        this.buildingVisuals.delete(id);
      }
    }

    this.syncCastleCitadel(state.castleDesign);
  }

  private syncCastleCitadel(design?: GameState['castleDesign']): void {
    const pieces = design?.pieces ?? [];
    const key = pieces.length
      ? `${pieces.length}:${pieces.map((p) => `${p.p},${p.x},${p.y},${p.z},${p.r},${p.m || ''},${p.c || ''}`).join('|')}`
      : '';
    if (key === this.castleCitadelKey) return;
    this.castleCitadelKey = key;

    if (this.castleCitadelGroup) {
      this.baseGroup.remove(this.castleCitadelGroup);
      this.castleCitadelGroup = null;
    }
    if (!pieces.length) return;

    const grp = new THREE.Group();
    // Place the custom Castle on the scenic Northern overlook ridge outside the buildable grid
    const ridgeX = -16;
    const ridgeZ = -48;
    const ridgeY = groundHeightAt(ridgeX, ridgeZ);
    grp.position.set(ridgeX, ridgeY, ridgeZ);
    grp.scale.setScalar(0.65);

    for (const piece of pieces.slice(0, 320)) {
      const def = getCastlePieceDef(piece.p);
      if (!def) continue;
      const colorHex = piece.c || def.colorHex;
      const parsedColor = Number.parseInt(colorHex.replace('#', ''), 16);
      const built = buildModularBuildingLOD(
        {
          style: (piece.m as ModelStyle) || def.defaultStyle,
          silhouette: 'hall',
          ...(Number.isFinite(parsedColor) ? { accentColor: parsedColor } : {}),
          parts: def.parts,
        },
        1,
        1,
        this.mats,
        this.quality === 'high' ? 'medium' : 'low',
      );
      built.modelGroup.position.set(piece.x * 2.0, piece.y * 1.6, piece.z * 2.0);
      built.modelGroup.rotation.y = ((piece.r % 4) * Math.PI) / 2;
      grp.add(built.modelGroup);
    }

    this.castleCitadelGroup = grp;
    this.baseGroup.add(grp);
  }

  private syncUnits(units: UnitInstance[], elapsed: number): void {
    const seen = new Set<string>();
    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      seen.add(u.id);
      let vis = this.unitVisuals.get(u.id);
      if (!vis) {
        vis = createFriendlyUnitVisual(u.type, this.mats);
        this.unitVisuals.set(u.id, vis);
        this.baseGroup.add(vis.root);
      }
      vis.root.position.set(u.x, groundHeightAt(u.x, u.z), u.z);
      vis.root.rotation.y = u.yaw;
      animateUnitVisual(vis, u.state, u.hp, u.maxHp, elapsed, i * 1.3, u.attackCooldown);
    }
    for (const [id, vis] of this.unitVisuals.entries()) {
      if (!seen.has(id)) {
        this.baseGroup.remove(vis.root);
        this.unitVisuals.delete(id);
      }
    }
  }

  private syncEnemies(enemies: EnemyInstance[], elapsed: number): void {
    const seen = new Set<string>();
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      seen.add(e.id);
      let vis = this.enemyVisuals.get(e.id);
      if (!vis) {
        vis = createEnemyVisual(e.type, this.mats);
        if (this.eclipseIntensity > 0.25) {
          vis.root.traverse((obj) => {
            const mesh = obj as THREE.Mesh;
            if (mesh.isMesh && mesh.material && !Array.isArray(mesh.material)) {
              const m = mesh.material as THREE.MeshStandardMaterial;
              if (m.isMeshStandardMaterial && m.emissive) {
                m.emissive.lerp(new THREE.Color(0x99260a), 0.35);
              }
            }
          });
        }
        this.enemyVisuals.set(e.id, vis);
        this.baseGroup.add(vis.root);
      }
      vis.root.position.set(e.x, groundHeightAt(e.x, e.z), e.z);
      vis.root.rotation.y = e.yaw;
      const animState =
        e.state === 'dying'
          ? 'dying'
          : e.state === 'attacking'
            ? 'attacking'
            : 'moving';
      animateUnitVisual(vis, animState, e.hp, e.maxHp, elapsed, i * 1.9, e.attackCooldown, e.deathTimer);
    }
    for (const [id, vis] of this.enemyVisuals.entries()) {
      if (!seen.has(id)) {
        this.baseGroup.remove(vis.root);
        this.enemyVisuals.delete(id);
      }
    }
  }

  private updateParticlesAndProjectiles(dt: number): void {
    for (let i = 0; i < this.maxParticles; i++) {
      const p = this.particlePool[i];
      if (!p.active) {
        _mat4.makeScale(0, 0, 0);
        this.particleMesh.setMatrixAt(i, _mat4);
        continue;
      }
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        _mat4.makeScale(0, 0, 0);
        this.particleMesh.setMatrixAt(i, _mat4);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const shrink = 1 - p.age / p.life;
      _vec3.set(p.x, p.y, p.z);
      _quat.identity();
      _scale.setScalar(p.size * shrink);
      _mat4.compose(_vec3, _quat, _scale);
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, p.color);
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      proj.progress += dt / proj.duration;
      if (proj.progress >= 1) {
        if (proj.kind === 'boulder') {
          this.spawnBurst(proj.tx, proj.ty + 0.3, proj.tz, 16, 0xff8b33, 4.2, 0.7, 0.35, 8.5);
          this.spawnBurst(proj.tx, proj.ty + 0.2, proj.tz, 10, 0x807972, 3.0, 0.9, 0.32, 6.5);
          this.addShake(0.45);
        } else {
          this.spawnBurst(proj.tx, proj.ty + 0.4, proj.tz, 4, 0xffd27a, 1.5, 0.35, 0.14, 3);
        }
        this.scene.remove(proj.mesh);
        proj.mesh.geometry.dispose();
        this.projectiles.splice(i, 1);
        continue;
      }

      const t = proj.progress;
      const arcH = proj.kind === 'boulder' ? 5.5 : 2.1;
      const px = THREE.MathUtils.lerp(proj.sx, proj.tx, t);
      const pz = THREE.MathUtils.lerp(proj.sz, proj.tz, t);
      const py = THREE.MathUtils.lerp(proj.sy, proj.ty, t) + Math.sin(t * Math.PI) * arcH;

      const nt = Math.min(1, t + 0.05);
      const nx = THREE.MathUtils.lerp(proj.sx, proj.tx, nt);
      const nz = THREE.MathUtils.lerp(proj.sz, proj.tz, nt);
      const ny = THREE.MathUtils.lerp(proj.sy, proj.ty, nt) + Math.sin(nt * Math.PI) * arcH;

      proj.mesh.position.set(px, py, pz);
      if (proj.kind === 'arrow') {
        proj.mesh.lookAt(nx, ny, nz);
      } else {
        proj.mesh.rotation.x += dt * 7;
        proj.mesh.rotation.z += dt * 5;
      }
    }
  }

  public renderFrame(): void {
    const useComposer =
      !this.isSoftwareGl &&
      this.quality !== 'low' &&
      this.composer !== null;
    if (useComposer && this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  public dispose(): void {
    if (this.weatherPoints) {
      this.scene.remove(this.weatherPoints);
      this.weatherPoints.geometry.dispose();
      (this.weatherPoints.material as THREE.Material).dispose();
    }
    if (this.emberAshPoints) {
      this.baseGroup.remove(this.emberAshPoints);
      this.emberAshPoints.geometry.dispose();
      (this.emberAshPoints.material as THREE.Material).dispose();
    }
    this.mats.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}

export function buildCharacterAvatarGroup(
  cfg: CharacterConfig,
  loadout?: CharacterVisualLoadout,
  quality: ResolvedQuality = 'medium',
): {
  group: THREE.Group;
  legL: THREE.Mesh;
  legR: THREE.Mesh;
  rig: ArticulatedCharacterRig;
} {
  const rig = buildArticulatedCharacterRig(cfg, loadout, quality);
  return { group: rig.group, legL: rig.legL, legR: rig.legR, rig };
}

