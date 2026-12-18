import * as THREE from 'three';
import {
  BLACKSMITH_UPGRADES,
  BUILDINGS,
  BuildingType,
  DAY_NIGHT_DURATION_SECONDS,
  ENEMIES,
  EnemyType,
  GraphicsQuality,
  HEROES,
  HeroId,
  ResolvedQuality,
  ResourceMap,
  ResourceType,
  SeasonType,
  SUNREACH_CISTERN_DELAY,
  SUNREACH_COUNTER_RAID_DELAY,
  UNITS,
  UnitType,
  VASSALS_CONFIG,
  VassalId,
  WORLD_NODES,
  WorldNodeId,
} from './config';
import { soundEngine } from './audio';
import { CreativeWeather, EmberthroneRenderer, FloatingTextEvent, ViewMode } from './renderer';
import { mapTileToWorld } from './worldMap';
import {
  activateHeroAbility,
  addResourceCapped,
  applyRaidResourceTheft,
  applyTreatyBreakPenalty,
  ArmyPreset,
  BattleState,
  BattleTarget,
  BlacksmithLevels,
  BuildingInstance,
  cancelQueuedBuilding,
  canPlaceBuilding,
  claimCodexTabRewardLocal,
  collectFromBuilding,
  collectRuinsLoot,
  collectTreasureSpot,
  collectVassalTributeChest,
  completeBuildingTimer,
  computeBattleDestruction,
  createBattleState,
  deleteArmyPreset,
  deployBattleUnit,
  discoverCodexEntry,
  dispatchTradeCaravan,
  empowerBuildingWithCore,
  EnemyInstance,
  GameState,
  getArmyCap,
  getArmyCount,
  getBuildingDisplayName,
  getBusyBuilders,
  getCurrentObjective,
  getEffectiveUnitAttack,
  getEmpireTitle,
  getGatherWeatherMultiplier,
  getGridSize,
  getHappinessBreakdown,
  getHeroComputedStats,
  getLibraryLevel,
  getMaxBuilders,
  getPendingTributeTotal,
  getPopulationCap,
  getResearchBonuses,
  getStorageCap,
  getTownHall,
  getTownHallLevel,
  getUnitCounterMultiplier,
  getUsedPopulation,
  getVassalMoodMessage,
  gridToWorldCenter,
  HeroState,
  isBattleStructureWooden,
  moveBuilding,
  nextRaidInterval,
  performDiplomacyAction,
  queueBuildingPlacement,
  QueuedBuildItem,
  queueUnitTraining,
  repairRubbleBuilding,
  resolveBattleOutcome,
  revealFogAround,
  sampleWorldPath,
  saveArmyPreset,
  sendVassalGift,
  setArmyFormation,
  spawnRaidWave,
  spawnTrainedUnit,
  speedUpBuilding,
  startArmyMarch,
  startBuildingPlacement,
  startResearchTech,
  startScoutMission,
  startStarveBlockade,
  startTimedExpedition,
  stepCaravans,
  stepExpeditionTimer,
  stepResearchTimer,
  stepWeatherAndDisasters,
  syncCodexDiscoveriesFromState,
  tradeMarketResource,
  triggerAllianceStrikeInBattle,
  triggerRaidWarning,
  UnitInstance,
  unlockOrUpgradeHero,
  upgradeBlacksmithTech,
  upgradeBuilding,
  upgradeUnitFamily,
  WorldMapState,
  worldToGridTile,
} from './rules';
import { getHeroDef, type FormationId, type HappinessBreakdown, type UnitCategory8 } from './kingdomCatalog';
import type { CodexTabId } from './codexConfig';
import {
  DiplomaticFactionId,
  EXPEDITIONS,
  RESEARCH_TREE,
  TradeRouteId,
  WEATHER_EVENTS,
} from './desktopClarityConfig';
import {
  getActiveCharacterId,
  hasSavedGame,
  loadBrightnessSetting,
  loadClarityMode,
  loadGameState,
  loadLocalCharacters,
  loadQualitySetting,
  loadWorldStateById,
  resetSavedGame,
  saveBrightnessSetting,
  saveClarityMode,
  saveGameState,
  saveQualitySetting,
} from './save';
import { CharacterConfig, DEFAULT_CHARACTER, DEFAULT_WORLD_CONFIG, STARTING_CULTURES, WorldCreatorConfig } from './platformConfig';
import type { SpectateSnapshot } from '../services/cloudSync';
import type { CharacterAnimState, CharacterVisualLoadout, CompanionSpeciesId } from './characterRig';
import {
  createDefaultInteractiveProps,
  createDefaultRoamingAnimals,
  findGridPath,
  findNearestWorldInteraction,
  InteractiveProp,
  RoamingAnimal,
  WorldInteractionCandidate,
} from './livingWorld';

export interface ProducerOverlay {
  id: string;
  screenX: number;
  screenY: number;
  resource: ResourceType;
  amount: number;
  isBufferFull: boolean;
  isStorageFull: boolean;
}

export interface TributeChestOverlay {
  screenX: number;
  screenY: number;
  gold: number;
  total: number;
}

export interface FloatingScreenText {
  id: number;
  screenX: number;
  screenY: number;
  text: string;
  color: string;
  opacity: number;
}

export interface BuildingLabelOverlay {
  id: string;
  type: BuildingType;
  name: string;
  level: number;
  screenX: number;
  screenY: number;
  isUnderConstruction: boolean;
  progressPct: number;
}

export type CreativeBrushMode = 'none' | 'raise' | 'lower' | 'meadow' | 'water';
export type CreativeTimeOverride = 'auto' | 'day' | 'night';

export interface HudSnapshot {
  screen: 'title' | 'playing' | 'paused';
  viewMode: ViewMode;
  hasSave: boolean;
  worldId: string;
  worldConfig: WorldCreatorConfig;
  playTimeSeconds: number;
  lastSavedAt: number;
  creativeEnabled: boolean;
  creativeSpeed: number;
  creativePaused: boolean;
  creativeTimeOverride: CreativeTimeOverride;
  creativeWeather: CreativeWeather;
  creativeBrush: CreativeBrushMode;
  creativeHasSnapshot: boolean;
  spectatingTarget: SpectateSnapshot | null;
  resources: ResourceMap;
  monsterCores: number;
  season: SeasonType;
  storageCap: number;
  popUsed: number;
  popCap: number;
  armyCount: number;
  armyCap: number;
  busyBuilders: number;
  maxBuilders: number;
  townHallLevel: number;
  empireTitle: string;
  gridSize: number;
  castleExpanded: boolean;
  timeOfDay: number;
  objective: string;
  tutorialDismissed: boolean;
  buildings: BuildingInstance[];
  units: Array<{ type: UnitType; count: number }>;
  trainingQueue: GameState['trainingQueue'];
  heroes: Record<HeroId, HeroState>;
  blacksmith: BlacksmithLevels;
  raid: GameState['raid'];
  raidsSurvived: number;
  selectedBuilding: BuildingInstance | null;
  placementMode: BuildingType | null;
  movingBuildingId: string | null;
  world: WorldMapState;
  pendingTribute: ResourceMap;
  tributeChestOverlay: TributeChestOverlay | null;
  selectedWorldNode: WorldNodeId | null;
  showWarCouncil: boolean;
  activeWarCouncilTarget: 'ironhold' | 'sunreach';
  battle: BattleState | null;
  battleDeployType: UnitType | null;
  battleInteractionMode: 'deploy' | 'hero';
  qualitySetting: GraphicsQuality;
  resolvedQuality: ResolvedQuality;
  brightness: number;
  clarityMode: boolean;
  muted: boolean;
  producerOverlays: ProducerOverlay[];
  buildingLabels: BuildingLabelOverlay[];
  floatingTexts: FloatingScreenText[];
  rulerPos: { x: number; z: number };
  camTarget: { x: number; z: number };
  toastMessage: string | null;
  // Living World, Movement, Pets, Mounts, Emotes & Photo hooks
  cameraFollow: boolean;
  rulerMounted: boolean;
  hasEquippedMount: boolean;
  equippedCompanion: CompanionSpeciesId | null;
  activeEmote: CharacterAnimState | null;
  nearestInteraction: WorldInteractionCandidate | null;
  photoModeActive: boolean;
  photoTimeOverride: number | null;
  discoveredCodex: string[];
  claimedCodexTabs: string[];
  libraryLevel: number;
  research: NonNullable<GameState['research']>;
  researchBonuses: ReturnType<typeof getResearchBonuses>;
  caravans: NonNullable<GameState['caravans']>;
  diplomacy: NonNullable<GameState['diplomacy']>;
  weather: NonNullable<GameState['weather']>;
  expeditions: NonNullable<GameState['expeditions']>;
  happiness: HappinessBreakdown;
  formation: FormationId;
  armyPresets: ArmyPreset[];
  buildQueue: QueuedBuildItem[];
  unitUpgrades: Partial<Record<UnitCategory8, number>>;
  castleDesign?: GameState['castleDesign'];
  activePolicyId?: string;
  campaignChapter: number;
}

export class EmberthroneGame {
  private renderer: EmberthroneRenderer;
  private state: GameState;
  private screen: 'title' | 'playing' | 'paused' = 'title';
  private qualitySetting: GraphicsQuality;
  private brightnessSetting: number;
  private clarityMode: boolean;
  private onHudUpdate: (hud: HudSnapshot) => void;
  public onAutoSave?: (state: GameState, thumbnail: string, immediate: boolean) => void;
  public onBattleFinished?: (info: { target: BattleTarget; victory: boolean; durationSec: number; isCreative: boolean }) => void;
  public onGameplayActivity?: (event: 'collect' | 'train' | 'build_upgrade' | 'scouts') => void;

  private selectedBuildingId: string | null = null;
  private placementMode: BuildingType | null = null;
  private movingBuildingId: string | null = null;
  private hoverTile = { gx: 10, gz: 10, valid: false };

  private selectedWorldNode: WorldNodeId | null = null;
  private showWarCouncil = false;
  private activeWarCouncilTarget: 'ironhold' | 'sunreach' = 'ironhold';
  private battle: BattleState | null = null;
  private battleStartElapsed = 0;
  private battleDeployType: UnitType | null = null;
  private battleInteractionMode: 'deploy' | 'hero' = 'deploy';

  private keysHeld = new Set<string>();
  private floatingEvents: FloatingTextEvent[] = [];
  private nextFloatId = 1;
  private toastMessage: string | null = null;
  private toastTimer = 0;

  private frameId = 0;
  private disposed = false;
  private lastTime = performance.now();
  private elapsed = 0;
  private hudTimer = 0;
  private saveTimer = 0;
  private cloudSaveTimer = 0;
  private lastSavedAt = Date.now();

  // Part 6 State
  private creativeSpeed = 1;
  private creativePaused = false;
  private creativeTimeOverride: CreativeTimeOverride = 'auto';
  private creativeWeather: CreativeWeather = 'clear';
  private creativeBrush: CreativeBrushMode = 'none';
  private creativeSnapshotJson: string | null = null;
  private spectatingTarget: SpectateSnapshot | null = null;
  private balanceOverrides = {
    gatherMultiplier: 1,
    unitDamageMultiplier: 1,
    raidIntervalMultiplier: 1,
    buildSpeedMultiplier: 1,
  };

  // Living World & Ruler Movement State
  private rulerX = 0;
  private rulerZ = 5.5;
  private rulerYaw = 0;
  private rulerJumpY = 0;
  private rulerJumpVel = 0;
  private rulerSpeedRatio = 0;
  private rulerPath: Array<{ x: number; z: number }> = [];
  private pendingPropInteractId: string | null = null;
  private rulerEmote: { kind: CharacterAnimState; remaining: number } | null = null;
  private rulerActionAnim: { kind: CharacterAnimState; remaining: number } | null = null;
  private footstepAccum = 0;
  private vfxTrailAccum = 0;
  private cameraFollow = true;
  private rulerMounted = false;
  private mobileInput = { x: 0, z: 0, sprint: false };
  private interactiveProps: InteractiveProp[] = createDefaultInteractiveProps();
  private roamingAnimals: RoamingAnimal[] = createDefaultRoamingAnimals();
  private photoModeActive = false;
  private photoTimeOverride: number | null = null;
  public onLivingAction?: (kind: WorldInteractionCandidate['kind']) => void;

  // Input drag tracking
  private activePointers = new Map<number, { x: number; y: number }>();
  private dragStart = { x: 0, y: 0, moved: false, button: 0 };
  private lastPanPos = { x: 0, y: 0 };
  private pinchStartDist = 0;
  private pinchStartAngle = 0;

  constructor(container: HTMLElement, onHudUpdate: (hud: HudSnapshot) => void, autostart = false) {
    this.onHudUpdate = onHudUpdate;
    this.qualitySetting = loadQualitySetting();
    this.brightnessSetting = loadBrightnessSetting();
    this.clarityMode = loadClarityMode();
    this.state = loadGameState();
    this.renderer = new EmberthroneRenderer(container, this.qualitySetting);
    this.renderer.setBrightness(this.brightnessSetting);
    this.renderer.setClarityMode(this.clarityMode);
    const biome = this.state.worldConfig?.terrainStyle ?? 'green_valley';
    this.renderer.applyTerrainBiome(biome, this.state.season);

    const chars = loadLocalCharacters();
    const activeCharId = getActiveCharacterId();
    const activeChar = chars.find((c) => c.id === activeCharId) ?? chars[0] ?? DEFAULT_CHARACTER;
    this.renderer.setRulerCharacter(activeChar, this.buildCharacterLoadoutFromState());
    this.syncEquippedCompanionVisual();

    if (autostart) {
      this.screen = 'playing';
      document.body.dataset.state = 'playing';
    } else {
      this.screen = 'title';
      document.body.dataset.state = 'title';
    }

    this.bindEvents();
    this.emitHud();
    this.startLoop();
  }

  private showToast(msg: string): void {
    this.toastMessage = msg;
    this.toastTimer = 2.8;
    this.emitHud();
  }

  private addFloatingText(x: number, y: number, z: number, text: string, color: string): void {
    this.floatingEvents.push({
      id: this.nextFloatId++,
      x,
      y,
      z,
      text,
      color,
      age: 0,
      duration: 1.35,
    });
  }

  private bindEvents(): void {
    const dom = this.renderer.renderer.domElement;

    const onResize = () => {
      const parent = dom.parentElement;
      if (parent) {
        this.renderer.resize(parent.clientWidth || window.innerWidth, parent.clientHeight || window.innerHeight);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const targetTag = (e.target as HTMLElement | null)?.tagName;
      if (targetTag === 'INPUT' || targetTag === 'TEXTAREA' || targetTag === 'SELECT') return;
      if (this.screen === 'title') {
        return;
      }
      if (e.key === 'Escape') {
        if (this.showWarCouncil) {
          this.showWarCouncil = false;
          this.emitHud();
          return;
        }
        if (this.placementMode || this.movingBuildingId) {
          this.cancelPlacementOrMove();
          return;
        }
        if (this.selectedBuildingId) {
          this.selectedBuildingId = null;
          this.emitHud();
          return;
        }
        if (this.selectedWorldNode) {
          this.selectedWorldNode = null;
          this.emitHud();
          return;
        }
        if (this.screen === 'playing') {
          this.setPaused(true);
        } else if (this.screen === 'paused') {
          this.setPaused(false);
        }
        return;
      }
      if (e.key === 'p' || e.key === 'P') {
        if (this.screen === 'playing') this.setPaused(true);
        else if (this.screen === 'paused') this.setPaused(false);
        return;
      }
      if (e.key === 'm' || e.key === 'M') {
        this.toggleMute();
        return;
      }
      if (e.key === 'c' || e.key === 'C') {
        if (this.renderer.getViewMode() === 'base' && !this.photoModeActive) {
          this.toggleCameraFollow();
        }
        return;
      }
      if (e.key === 'e' || e.key === 'E') {
        if (this.renderer.getViewMode() === 'base' && !this.photoModeActive) {
          this.triggerContextInteraction();
        }
        return;
      }
      if (e.code === 'Space') {
        if (this.renderer.getViewMode() === 'base' && !this.photoModeActive && !this.placementMode && !this.movingBuildingId) {
          e.preventDefault();
          this.triggerJump();
        }
        return;
      }
      this.keysHeld.add(e.code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      this.keysHeld.delete(e.code);
    };

    const onBlur = () => {
      this.keysHeld.clear();
      this.activePointers.clear();
    };

    const onPointerDown = (e: PointerEvent) => {
      soundEngine.unlock();
      if (this.screen !== 'playing') return;
      dom.setPointerCapture?.(e.pointerId);
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (this.activePointers.size === 1) {
        this.dragStart = { x: e.clientX, y: e.clientY, moved: false, button: e.button };
        this.lastPanPos = { x: e.clientX, y: e.clientY };
        if (this.renderer.getViewMode() === 'base') {
          this.updateHoverTile(e.clientX, e.clientY);
        }
      } else if (this.activePointers.size === 2) {
        const pts = Array.from(this.activePointers.values());
        this.pinchStartDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        this.pinchStartAngle = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (this.screen !== 'playing') return;
      if (this.activePointers.has(e.pointerId)) {
        this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      if (this.activePointers.size === 2) {
        const pts = Array.from(this.activePointers.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const angle = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x);
        if (this.pinchStartDist > 0) {
          const deltaZoom = (this.pinchStartDist - dist) * 0.08;
          this.renderer.camDesiredDistance += deltaZoom;
          if (this.renderer.getViewMode() !== 'world') {
            let dAng = angle - this.pinchStartAngle;
            if (dAng > Math.PI) dAng -= Math.PI * 2;
            if (dAng < -Math.PI) dAng += Math.PI * 2;
            this.renderer.camDesiredYaw += dAng * 0.85;
          }
        }
        this.pinchStartDist = dist;
        this.pinchStartAngle = angle;
        this.dragStart.moved = true;
        return;
      }

      if (this.activePointers.size === 1) {
        const totalDist = Math.hypot(e.clientX - this.dragStart.x, e.clientY - this.dragStart.y);
        if (totalDist > 7) {
          this.dragStart.moved = true;
        }
        if (this.dragStart.moved) {
          const dx = e.clientX - this.lastPanPos.x;
          const dy = e.clientY - this.lastPanPos.y;
          if (this.dragStart.button === 2 && this.renderer.getViewMode() !== 'world') {
            this.renderer.camDesiredYaw -= dx * 0.006;
          } else {
            this.panCameraByScreenDelta(dx, dy);
          }
          this.lastPanPos = { x: e.clientX, y: e.clientY };
        }
      } else if (this.renderer.getViewMode() === 'base') {
        this.updateHoverTile(e.clientX, e.clientY);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!this.activePointers.has(e.pointerId)) return;
      const wasMoved = this.dragStart.moved;
      const btn = this.dragStart.button;
      this.activePointers.delete(e.pointerId);
      if (this.screen !== 'playing') return;

      if (!wasMoved && btn === 0 && this.activePointers.size === 0) {
        this.handleCanvasTap(e.clientX, e.clientY);
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (this.screen !== 'playing') return;
      e.preventDefault();
      this.renderer.camDesiredDistance += e.deltaY * 0.025;
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });
    dom.addEventListener('contextmenu', onContextMenu);

    this.cleanupListeners = () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('contextmenu', onContextMenu);
    };
  }

  private cleanupListeners: () => void = () => {};

  private panCameraByScreenDelta(dx: number, dy: number): void {
    const speed = this.renderer.camDistance * 0.0018;
    const yaw = this.renderer.camYaw;
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);
    const fwdX = -Math.sin(yaw);
    const fwdZ = -Math.cos(yaw);

    this.renderer.camDesiredTarget.x -= (dx * rightX - dy * fwdX) * speed;
    this.renderer.camDesiredTarget.z -= (dx * rightZ - dy * fwdZ) * speed;
  }

  private updateHoverTile(clientX: number, clientY: number): void {
    const activeType =
      this.placementMode ??
      (this.movingBuildingId
        ? this.state.buildings.find((b) => b.id === this.movingBuildingId)?.type ?? null
        : null);

    const gSize = getGridSize(this.state);
    if (!activeType) {
      this.renderer.updatePlacementPreview(false, null, 0, 0, false, gSize);
      return;
    }

    const hit = this.renderer.screenToGround(clientX, clientY);
    if (!hit) return;

    const size = BUILDINGS[activeType].size;
    const tile = worldToGridTile(hit.x, hit.z, size, gSize);
    const gx = THREE.MathUtils.clamp(tile.gx, 0, gSize - size);
    const gz = THREE.MathUtils.clamp(tile.gz, 0, gSize - size);
    const check = canPlaceBuilding(this.state, activeType, gx, gz, this.movingBuildingId ?? undefined);
    this.hoverTile = { gx, gz, valid: check.ok };
    this.renderer.updatePlacementPreview(true, activeType, gx, gz, check.ok, gSize);
  }

  private handleCanvasTap(clientX: number, clientY: number): void {
    if (this.spectatingTarget) return;
    const view = this.renderer.getViewMode();
    const gSize = getGridSize(this.state);

    // Creative Terrain Brush
    if (view === 'base' && this.state.creativeEnabled && this.creativeBrush !== 'none') {
      const hit = this.renderer.screenToGround(clientX, clientY);
      if (hit) {
        soundEngine.playBuild();
        this.renderer.applyTerrainBrushAt(hit.x, hit.z, this.creativeBrush);
        this.renderer.spawnBurst(hit.x, 0.5, hit.z, 10, 0x9df29d, 2.2, 0.55, 0.22, 3);
      }
      return;
    }

    // World Map Node selection
    if (view === 'world') {
      const nodeId = this.renderer.pickWorldNodeAt(clientX, clientY);
      if (nodeId) {
        soundEngine.playClick();
        this.selectedWorldNode = nodeId;
      } else {
        this.selectedWorldNode = null;
      }
      this.emitHud();
      return;
    }

    // Real-time Battle: Hero selection / Hero movement / Troop deployment
    if (view === 'battle' && this.battle) {
      if (this.battle.phase !== 'fighting') return;

      const pickedHero = this.renderer.pickBattleHeroAt(clientX, clientY);
      if (pickedHero) {
        const hero = this.battle.heroes.find((h) => h.id === pickedHero && !h.fallen);
        if (hero) {
          this.battle.selectedHeroId = pickedHero;
          this.battleInteractionMode = 'hero';
          soundEngine.playClick();
          this.showToast(`${HEROES[pickedHero].name} selected — tap ground to move or tap Ability`);
          this.emitHud();
          return;
        }
      }

      const hit = this.renderer.screenToGround(clientX, clientY);
      if (!hit) return;

      if (this.battleInteractionMode === 'hero' && this.battle.selectedHeroId) {
        const hero = this.battle.heroes.find((h) => h.id === this.battle!.selectedHeroId && !h.fallen);
        if (hero) {
          hero.moveTarget = {
            x: THREE.MathUtils.clamp(hit.x, -22, 22),
            z: THREE.MathUtils.clamp(hit.z, -22, 22),
          };
          soundEngine.playClick();
          this.renderer.spawnBurst(hero.moveTarget.x, 0.25, hero.moveTarget.z, 8, 0x6ce5ff, 1.8, 0.45, 0.16, 2);
          this.emitHud();
          return;
        }
        this.battleInteractionMode = 'deploy';
      }

      const typeToDeploy = this.battleDeployType ?? this.battle.reserveRoster[0]?.type ?? null;
      if (!typeToDeploy) {
        this.showToast('All troops deployed!');
        return;
      }
      const res = deployBattleUnit(this.battle, typeToDeploy, hit.x, hit.z);
      if (res.ok && res.unit) {
        soundEngine.playClick();
        this.renderer.spawnBurst(res.unit.x, 0.3, res.unit.z, 8, 0xf2d179, 2.0, 0.5, 0.18, 4);
        if (!this.battle.reserveRoster.some((r) => r.type === typeToDeploy)) {
          this.battleDeployType = this.battle.reserveRoster[0]?.type ?? null;
        }
      } else if (res.error) {
        this.showToast(res.error);
      }
      this.emitHud();
      return;
    }

    // Base Mode: 1. Moving an existing building
    if (this.movingBuildingId) {
      this.updateHoverTile(clientX, clientY);
      const res = moveBuilding(this.state, this.movingBuildingId, this.hoverTile.gx, this.hoverTile.gz);
      if (res.ok) {
        soundEngine.playBuild();
        const b = this.state.buildings.find((item) => item.id === this.movingBuildingId);
        if (b) {
          const c = gridToWorldCenter(b.gx, b.gz, BUILDINGS[b.type].size, gSize);
          this.renderer.spawnBurst(c.x, 0.3, c.z, 12, 0xe8d5a7, 2.2, 0.65, 0.24, 3);
        }
        this.movingBuildingId = null;
        this.renderer.updatePlacementPreview(false, null, 0, 0, false, gSize);
        saveGameState(this.state);
      } else if (res.error) {
        soundEngine.playClick();
        this.showToast(res.error);
      }
      this.emitHud();
      return;
    }

    // 2. Placing a new building
    if (this.placementMode) {
      this.updateHoverTile(clientX, clientY);
      const res = startBuildingPlacement(this.state, this.placementMode, this.hoverTile.gx, this.hoverTile.gz);
      if (res.ok && res.building) {
        soundEngine.playBuild();
        const c = gridToWorldCenter(res.building.gx, res.building.gz, BUILDINGS[res.building.type].size, gSize);
        this.renderer.spawnBurst(c.x, 0.3, c.z, 14, 0xd8c39b, 2.5, 0.75, 0.26, 3.5);
        this.selectedBuildingId = res.building.id;
        if (this.placementMode !== 'wall') {
          this.placementMode = null;
          this.renderer.updatePlacementPreview(false, null, 0, 0, false, gSize);
        } else {
          this.updateHoverTile(clientX, clientY);
        }
        saveGameState(this.state);
      } else if (res.error === 'All builders busy') {
        const qRes = queueBuildingPlacement(this.state, this.placementMode, this.hoverTile.gx, this.hoverTile.gz);
        if (qRes.ok && qRes.queued) {
          soundEngine.playBuild();
          this.showToast(`Queued ${BUILDINGS[this.placementMode].name} (builders busy)`);
          this.placementMode = null;
          this.renderer.updatePlacementPreview(false, null, 0, 0, false, gSize);
          saveGameState(this.state);
        } else if (qRes.error) {
          soundEngine.playClick();
          this.showToast(qRes.error);
        }
      } else if (res.error) {
        soundEngine.playClick();
        this.showToast(res.error);
      }
      this.emitHud();
      return;
    }

    // 3. Picking Tribute Chest on the base plaza
    if (this.renderer.pickTributeChestAt(clientX, clientY)) {
      this.collectTributeChest();
      return;
    }

    // 4. Picking an existing building
    const pickedId = this.renderer.pickBuildingAt(clientX, clientY);
    if (pickedId) {
      soundEngine.playClick();
      const b = this.state.buildings.find((item) => item.id === pickedId);
      if (b && BUILDINGS[b.type].produces && b.storedResource >= 1) {
        this.collectBuilding(b.id);
      }
      this.selectedBuildingId = pickedId;
      this.emitHud();
      return;
    }

    if (this.selectedBuildingId) {
      this.selectedBuildingId = null;
      this.emitHud();
    }

    // 5. Base Exploration: click ground or nearby interactive prop to walk & interact!
    if (!this.photoModeActive) {
      const hit = this.renderer.screenToGround(clientX, clientY);
      if (hit) {
        const clampedX = THREE.MathUtils.clamp(hit.x, -38, 38);
        const clampedZ = THREE.MathUtils.clamp(hit.z, -38, 38);
        const hitProp = this.interactiveProps.find((p) => Math.hypot(p.x - clampedX, p.z - clampedZ) < 1.8);
        this.pendingPropInteractId = hitProp ? hitProp.id : null;
        this.rulerPath = findGridPath(this.rulerX, this.rulerZ, clampedX, clampedZ, this.state.buildings, gSize);
        this.rulerEmote = null;
        this.renderer.spawnBurst(clampedX, 0.15, clampedZ, 5, 0xf2d179, 1.4, 0.4, 0.12, 2);
      }
    }
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(rawDt, this.renderer.isSoftwareGl ? 0.14 : 0.05);

      if (this.screen === 'playing') {
        this.elapsed += dt;
        this.stepCameraKeys(dt);
        if (this.spectatingTarget) {
          this.renderer.syncSpectatorSnapshot(this.spectatingTarget, dt, this.elapsed);
        } else if (!this.photoModeActive) {
          const simScale = this.creativePaused ? 0 : this.state.creativeEnabled ? this.creativeSpeed : 1;
          if (simScale > 0) {
            this.stepSimulation(dt * simScale);
          }
        }
      } else if (this.screen === 'title') {
        this.elapsed += dt;
      }

      if (!this.spectatingTarget) {
        const selected =
          this.screen === 'playing' && this.renderer.getViewMode() === 'base'
            ? this.state.buildings.find((b) => b.id === this.selectedBuildingId) ?? null
            : null;
        this.renderer.updateSelectionRing(selected, this.elapsed, getGridSize(this.state));
        this.renderer.syncWorld(
          this.state,
          this.photoModeActive ? 0 : dt,
          this.elapsed,
          this.screen === 'title',
          this.battle,
          this.state.creativeEnabled ? this.creativeTimeOverride : 'auto',
          this.interactiveProps,
          this.roamingAnimals,
          this.photoModeActive ? this.photoTimeOverride : null,
        );
      }
      this.renderer.renderFrame();

      if (this.screen === 'playing') {
        this.hudTimer += dt;
        if (this.hudTimer >= 0.1) {
          this.hudTimer = 0;
          this.emitHud();
        }
      }

      if (this.renderer.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.renderer.isSoftwareGl) {
      this.frameId = window.setTimeout(tick, 30);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (status === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private stepCameraKeys(dt: number): void {
    let moveRight = this.mobileInput.x;
    let moveForward = this.mobileInput.z;
    if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) moveRight -= 1;
    if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) moveRight += 1;
    if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) moveForward += 1;
    if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) moveForward -= 1;

    const view = this.renderer.getViewMode();
    const rulerControlled =
      view === 'base' &&
      !this.photoModeActive &&
      this.cameraFollow &&
      !this.placementMode &&
      !this.movingBuildingId &&
      this.creativeBrush === 'none';

    const yaw = this.renderer.camYaw;
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);
    const fwdX = -Math.sin(yaw);
    const fwdZ = -Math.cos(yaw);

    if (!rulerControlled) {
      if (Math.abs(moveRight) > 0.05 || Math.abs(moveForward) > 0.05) {
        const speed = 26 * dt;
        this.renderer.camDesiredTarget.x += (moveRight * rightX + moveForward * fwdX) * speed;
        this.renderer.camDesiredTarget.z += (moveRight * rightZ + moveForward * fwdZ) * speed;
      }
      return;
    }

    // Ruler Physics + WASD / Mobile Joystick / Click-to-Move A* Path
    let vx = moveRight * rightX + moveForward * fwdX;
    let vz = moveRight * rightZ + moveForward * fwdZ;
    const mag = Math.hypot(vx, vz);
    const sprinting = this.keysHeld.has('ShiftLeft') || this.keysHeld.has('ShiftRight') || this.mobileInput.sprint;

    if (mag > 0.08) {
      vx /= Math.max(1, mag);
      vz /= Math.max(1, mag);
      this.rulerPath = [];
      this.pendingPropInteractId = null;
      this.rulerEmote = null;
    } else if (this.rulerPath.length > 0) {
      const wp = this.rulerPath[0];
      const dx = wp.x - this.rulerX;
      const dz = wp.z - this.rulerZ;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.45) {
        this.rulerPath.shift();
        if (this.rulerPath.length === 0 && this.pendingPropInteractId) {
          const propId = this.pendingPropInteractId;
          this.pendingPropInteractId = null;
          this.interactWithPropById(propId);
        }
      } else {
        vx = dx / dist;
        vz = dz / dist;
      }
    }

    // Jump integration
    if (this.rulerJumpY > 0 || this.rulerJumpVel !== 0) {
      this.rulerJumpY += this.rulerJumpVel * dt;
      this.rulerJumpVel -= 16 * dt;
      if (this.rulerJumpY <= 0) {
        this.rulerJumpY = 0;
        this.rulerJumpVel = 0;
        const surf = this.renderer.getRulerSurface();
        soundEngine.playFootstep(surf, true);
        this.renderer.spawnBurst(this.rulerX, 0.1, this.rulerZ, 5, 0xd9cdb6, 1.5, 0.35, 0.14, 3);
      }
    }

    const moving = Math.hypot(vx, vz) > 0.08;
    const baseSpeed = this.rulerMounted ? 9.6 : sprinting ? 7.4 : 4.4;
    if (moving) {
      const nx = THREE.MathUtils.clamp(this.rulerX + vx * baseSpeed * dt, -38, 38);
      const nz = THREE.MathUtils.clamp(this.rulerZ + vz * baseSpeed * dt, -38, 38);
      this.rulerX = nx;
      this.rulerZ = nz;
      this.rulerYaw = Math.atan2(vx, vz);
      this.rulerSpeedRatio = sprinting || this.rulerMounted ? 1.0 : 0.6;
      if (this.rulerEmote?.kind === 'sit') this.rulerEmote = null;

      // Footstep audio & surface dust / equipped VFX particles
      if (this.rulerJumpY <= 0.02) {
        this.footstepAccum += dt * (sprinting || this.rulerMounted ? 2.8 : 1.9);
        if (this.footstepAccum >= 1) {
          this.footstepAccum = 0;
          const surface = this.renderer.getRulerSurface();
          soundEngine.playFootstep(surface, sprinting);
          const dustCol =
            surface === 'snow'
              ? 0xeaf4ff
              : surface === 'sand'
                ? 0xe3c386
                : surface === 'stone'
                  ? 0xb5b3ad
                  : 0x89a86b;
          this.renderer.spawnBurst(this.rulerX, 0.08, this.rulerZ, 2, dustCol, 0.9, 0.32, 0.1, 2);
        }
        const vfxId = this.state.equippedCosmetics?.effect;
        if (vfxId) {
          this.vfxTrailAccum += dt * 5;
          if (this.vfxTrailAccum >= 1) {
            this.vfxTrailAccum = 0;
            const vfxCol = vfxId.includes('ember') ? 0xff6b29 : vfxId.includes('petal') ? 0xff9ec4 : 0xffd24a;
            this.renderer.spawnBurst(this.rulerX, 0.2, this.rulerZ, 2, vfxCol, 0.8, 0.6, 0.14, 0.4);
          }
        }
      }
    } else {
      this.rulerSpeedRatio = 0;
    }

    // Active animation state priority
    if (this.rulerActionAnim) {
      this.rulerActionAnim.remaining -= dt;
      if (this.rulerActionAnim.remaining <= 0) this.rulerActionAnim = null;
    }
    if (this.rulerEmote && this.rulerEmote.kind !== 'sit') {
      this.rulerEmote.remaining -= dt;
      if (this.rulerEmote.remaining <= 0) this.rulerEmote = null;
    }

    const animState: CharacterAnimState =
      this.rulerJumpY > 0.06
        ? 'jump'
        : this.rulerActionAnim
          ? this.rulerActionAnim.kind
          : moving
            ? sprinting
              ? 'run'
              : 'walk'
            : this.rulerEmote
              ? this.rulerEmote.kind
              : 'idle';

    this.renderer.setRulerMotion(
      this.rulerX,
      this.rulerZ,
      this.rulerYaw,
      animState,
      this.rulerSpeedRatio,
      this.rulerJumpY,
      this.rulerMounted,
    );

    if (this.cameraFollow) {
      this.renderer.camDesiredTarget.x = THREE.MathUtils.lerp(this.renderer.camDesiredTarget.x, this.rulerX, Math.min(1, dt * 8));
      this.renderer.camDesiredTarget.z = THREE.MathUtils.lerp(this.renderer.camDesiredTarget.z, this.rulerZ, Math.min(1, dt * 8));
    }
  }

  private stepSimulation(dt: number): void {
    this.state.elapsedSeconds += dt;
    this.state.playTimeSeconds = (this.state.playTimeSeconds ?? 0) + dt;
    const dayDuration = this.state.worldConfig?.dayLengthSeconds || DAY_NIGHT_DURATION_SECONDS;
    this.state.timeOfDay = (this.state.timeOfDay + dt / dayDuration) % 1;
    soundEngine.updateAmbient(dt, this.state.timeOfDay);

    if (this.state.expansionAnimTimer > 0) {
      this.state.expansionAnimTimer = Math.max(0, this.state.expansionAnimTimer - dt);
    }

    for (const hid of Object.keys(HEROES) as HeroId[]) {
      const hs = this.state.heroes[hid];
      if (hs && hs.unlocked && hs.restRemaining > 0) {
        hs.restRemaining = Math.max(0, hs.restRemaining - dt);
        if (hs.restRemaining === 0) {
          soundEngine.playComplete();
          this.showToast(`${HEROES[hid].name} has recovered in the Hero Hall!`);
        }
      }
    }

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastMessage = null;
    }

    for (let i = this.floatingEvents.length - 1; i >= 0; i--) {
      this.floatingEvents[i].age += dt;
      if (this.floatingEvents[i].age >= this.floatingEvents[i].duration) {
        this.floatingEvents.splice(i, 1);
      }
    }

    // 1. Buildings: construction timers & resource production
    const culture = STARTING_CULTURES[this.state.worldConfig?.culture || 'farmers'];
    const buildSpeedMult =
      (this.balanceOverrides.buildSpeedMultiplier || 1) / Math.max(0.5, culture.buildTimeMult || 1);
    const gatherMult =
      (this.balanceOverrides.gatherMultiplier || 1) *
      (this.state.worldConfig?.resourceMultiplier || 1) *
      (culture.gatherRateMult || 1);

    const resBonuses = getResearchBonuses(this.state);
    for (const b of this.state.buildings) {
      if (b.status === 'constructing' || b.status === 'upgrading') {
        b.timerRemaining -= dt * buildSpeedMult;
        if (b.timerRemaining <= 0) {
          const wasExpanded = this.state.castleExpanded;
          completeBuildingTimer(b, this.state);
          const gSize = getGridSize(this.state);
          const c = gridToWorldCenter(b.gx, b.gz, BUILDINGS[b.type].size, gSize);
          const displayName = getBuildingDisplayName(b.type, b.level);
          if (!wasExpanded && this.state.castleExpanded) {
            soundEngine.playVictory();
            this.renderer.spawnBurst(c.x, 1.8, c.z, 36, 0xf7c948, 5.2, 1.2, 0.3, 4);
            this.showToast('Castle Complete! Kingdom title & 40×40 base unlocked!');
          } else {
            soundEngine.playComplete();
            this.renderer.spawnBurst(c.x, 1.2, c.z, 20, 0xf7c948, 3.8, 0.9, 0.24, 4);
          }
          this.addFloatingText(c.x, 2.5, c.z, `${displayName} Ready!`, '#f7d374');
          this.onGameplayActivity?.('build_upgrade');
          this.triggerSave(true);
        }
      } else if (b.status === 'active') {
        const cfg = BUILDINGS[b.type];
        if (cfg.produces && cfg.ratePerSec && cfg.bufferCap) {
          const idx = Math.min(2, b.level - 1);
          const weatherMult = getGatherWeatherMultiplier(this.state, b.type);
          const rate = cfg.ratePerSec[idx] * gatherMult * resBonuses.gatherRateMult * weatherMult;
          const maxBuf = cfg.bufferCap[idx];
          b.storedResource = Math.min(maxBuf, b.storedResource + rate * dt);
        }
      }
      if (b.attackCooldown > 0) b.attackCooldown = Math.max(0, b.attackCooldown - dt);
    }

    // 1b. Research, Caravans, Disasters & Expeditions Simulation
    const techDone = stepResearchTimer(this.state, dt);
    if (techDone.completedTechId) {
      const def = RESEARCH_TREE.find((t) => t.id === techDone.completedTechId);
      soundEngine.playComplete();
      this.showToast(`Research Complete: ${def?.name ?? techDone.completedTechId}!`);
      this.triggerSave(true);
    }

    const finishedCaravans = stepCaravans(this.state, dt);
    for (const fc of finishedCaravans) {
      soundEngine.playTributeCollect();
      this.showToast(
        fc.ambushed
          ? `${fc.routeName} ambushed! Salvaged +${fc.amount} ${fc.resource}`
          : `${fc.routeName} returned! +${fc.amount} ${fc.resource}`,
      );
      this.triggerSave(false);
    }

    const weatherStep = stepWeatherAndDisasters(this.state, dt);
    if (weatherStep.transitionedTo && weatherStep.transitionedTo !== 'clear') {
      const wDef = WEATHER_EVENTS[weatherStep.transitionedTo];
      if (wDef.isHazard) {
        soundEngine.playRaidHorn();
        if (weatherStep.transitionedTo === 'storm') this.renderer.addShake(0.35);
      } else {
        soundEngine.playComplete();
      }
      this.showToast(`${wDef.name}: ${wDef.shortEffect}`);
    } else if (weatherStep.extinguishedCount > 0) {
      this.showToast('Water crew extinguished spreading wildfire!');
    }

    const expStep = stepExpeditionTimer(this.state, dt);
    if (expStep.completedDefId) {
      const def = EXPEDITIONS.find((e) => e.id === expStep.completedDefId);
      soundEngine.playVictory();
      this.showToast(
        expStep.foundTreasureMap
          ? `${def?.name ?? 'Expedition'} returned with a Rare Treasure Map! Check World Map!`
          : `${def?.name ?? 'Expedition'} returned with treasure!`,
      );
      this.triggerSave(true);
    }

    // 2. Training Queue
    if (this.state.trainingQueue.length > 0) {
      const head = this.state.trainingQueue[0];
      head.remaining -= dt;
      if (head.remaining <= 0) {
        this.state.trainingQueue.shift();
        const u = spawnTrainedUnit(this.state, head.unitType);
        soundEngine.playComplete();
        this.renderer.spawnBurst(u.x, 0.8, u.z, 12, 0xf2c968, 2.4, 0.65, 0.2, 3);
        this.addFloatingText(u.x, 1.8, u.z, `${UNITS[u.type].name} Ready`, '#a8e6a3');
        this.onGameplayActivity?.('train');
        this.triggerSave(true);
      }
    }

    // 3. Base Monster Raids (paused while inside an active battle or raids disabled in sandbox/creative)
    const raidsAllowed = (this.state.worldConfig?.raidsEnabled ?? true) && this.state.worldConfig?.gameMode !== 'sandbox';
    if (!this.battle && raidsAllowed) {
      this.stepRaids(dt);
    }

    // 4. Base Combat & Unit Movement
    this.stepCombatAndMovement(dt);

    // 4b. Living World Props Respawn & Roaming Animals
    this.stepLivingWorld(dt);

    // 5. World Map Missions, Blockade & Vassal Loop
    this.stepWorldMissions(dt);

    // 6. Real-Time Battle Simulation
    if (this.battle) {
      this.stepBattle(dt);
    }

    // 7. Periodic local & 30s cloud auto-save
    this.saveTimer += dt;
    if (this.saveTimer >= 6) {
      this.saveTimer = 0;
      this.triggerSave(false);
    }
    this.cloudSaveTimer += dt;
    if (this.cloudSaveTimer >= 30) {
      this.cloudSaveTimer = 0;
      this.triggerSave(true);
    }
  }

  private stepWorldMissions(dt: number): void {
    const w = this.state.world;

    // Scout expedition clearing fog
    if (w.scoutMission) {
      const sm = w.scoutMission;
      sm.progress = Math.min(1, sm.progress + dt / sm.duration);
      const pos = sampleWorldPath(sm.path, sm.progress);
      sm.currentCol = pos.col;
      sm.currentRow = pos.row;
      revealFogAround(w.fog, sm.currentCol, sm.currentRow, 3.8);

      if (sm.progress >= 1) {
        const target = WORLD_NODES[sm.targetNodeId];
        revealFogAround(w.fog, target.col, target.row, 5.5);
        w.scoutMission = null;
        if (sm.targetNodeId === 'ironhold') {
          w.ironholdScouted = true;
          soundEngine.playComplete();
          this.showToast('Ironhold scouted! 3 weak points revealed — War Council open!');
        } else if (sm.targetNodeId === 'sunreach') {
          w.sunreachScouted = true;
          soundEngine.playComplete();
          this.showToast('Sunreach scouted! 3 weak points & ambush traps revealed!');
        } else {
          soundEngine.playComplete();
          this.showToast(`${target.name} scouted & charted!`);
        }
        this.onGameplayActivity?.('scouts');
        saveGameState(this.state);
      }
    }

    // Army march expedition
    if (w.armyMarch) {
      const am = w.armyMarch;
      am.progress = Math.min(1, am.progress + dt / am.duration);
      const pos = sampleWorldPath(am.path, am.progress);
      am.currentCol = pos.col;
      am.currentRow = pos.row;
      revealFogAround(w.fog, am.currentCol, am.currentRow, 3.4);

      if (am.progress >= 1) {
        const targetId = am.targetNodeId;
        const target = WORLD_NODES[targetId];
        revealFogAround(w.fog, target.col, target.row, 4.5);
        w.armyMarch = null;
        if (
          targetId === 'lair_goblin' ||
          targetId === 'lair_troll' ||
          targetId === 'lair_frost_wolves' ||
          targetId === 'lair_sand_wyrm' ||
          targetId === 'ironhold' ||
          targetId === 'sunreach'
        ) {
          this.launchBattle(targetId);
        }
      }
    }

    // Starve supply roads countdown
    if (w.starveRemaining > 0) {
      w.starveRemaining = Math.max(0, w.starveRemaining - dt);
      if (w.starveRemaining === 0 && !w.starveComplete) {
        w.starveComplete = true;
        soundEngine.playComplete();
        this.showToast('Supply roads cut! Enemy defenses -40%!');
        saveGameState(this.state);
      }
    }

    // Vassals: Tribute Chest generation, Loyalty drift, Monster Threats & Rebellion
    for (const vid of ['ironhold', 'sunreach'] as VassalId[]) {
      const v = w.vassals[vid];
      const cfg = VASSALS_CONFIG[vid];
      if (!v || !v.conquered || v.rebelled) continue;

      v.tributeTimer -= dt;
      if (v.tributeTimer <= 0) {
        v.tributeTimer = cfg.tributeInterval;
        v.pendingTribute.gold += cfg.tributeGold;
        v.pendingTribute.food += cfg.tributeFood;
        v.pendingTribute.stone += cfg.tributeStone;
        soundEngine.playTributeCollect();
        this.showToast(`${cfg.name} tribute ready — tap the Chest near your Castle!`);
      }

      const prevFloor = Math.floor(v.loyalty);
      v.loyalty = Math.max(0, v.loyalty - dt * 0.05);
      v.statusMessage = getVassalMoodMessage(cfg.name, v.loyalty, v.rebelled);
      if (prevFloor > 20 && Math.floor(v.loyalty) <= 20) {
        this.showToast(`${cfg.name} is restless! Send Gold or defend them soon!`);
      }
      if (v.loyalty <= 0) {
        v.rebelled = true;
        v.conquered = false;
        v.statusMessage = getVassalMoodMessage(cfg.name, 0, true);
        if (vid === 'ironhold') w.ironholdConquered = false;
        if (vid === 'sunreach') w.sunreachConquered = false;
        soundEngine.playVassalRebellion();
        this.showToast(`${cfg.name} has rebelled! Reconquer them from the World Map!`);
        saveGameState(this.state);
        continue;
      }

      if (!v.monsterThreat.active) {
        v.monsterThreat.nextThreatIn -= dt;
        if (v.monsterThreat.nextThreatIn <= 0) {
          v.monsterThreat.active = true;
          v.monsterThreat.enemyType = vid === 'ironhold' ? 'frost_wolf' : 'sand_wyrm';
          v.monsterThreat.timeRemaining = 120;
          soundEngine.playRaidHorn();
          this.showToast(`${cfg.name} is under monster attack! Open Vassals to defend!`);
        }
      } else {
        v.monsterThreat.timeRemaining -= dt;
        if (v.monsterThreat.timeRemaining <= 0) {
          v.monsterThreat.active = false;
          v.monsterThreat.nextThreatIn = 180;
          v.loyalty = Math.max(5, v.loyalty - 14);
          v.statusMessage = getVassalMoodMessage(cfg.name, v.loyalty, false);
          this.showToast(`${cfg.name} suffered monster raids (-14 Loyalty)`);
        }
      }
    }
  }

  private launchBattle(
    target:
      | 'lair_goblin'
      | 'lair_troll'
      | 'lair_frost_wolves'
      | 'lair_sand_wyrm'
      | 'ironhold'
      | 'sunreach'
      | 'defend_ironhold'
      | 'defend_sunreach'
      | 'eclipse_raid',
  ): void {
    if (target === 'ironhold' || target === 'sunreach') {
      const broken = applyTreatyBreakPenalty(this.state, target);
      if (broken.broken) {
        this.showToast(`Honor penalty: Treaty with ${broken.targetName} broken!`);
      }
    }
    const res = createBattleState(this.state, target);
    if (!res.ok || !res.battle) {
      this.showToast(res.error ?? 'Cannot start battle');
      this.emitHud();
      return;
    }
    this.battle = res.battle;
    this.battleStartElapsed = this.elapsed;
    this.battleDeployType = res.battle.reserveRoster[0]?.type ?? null;
    this.battleInteractionMode = 'deploy';
    this.showWarCouncil = false;
    this.selectedWorldNode = null;
    this.renderer.setViewMode('battle');
    soundEngine.playRaidHorn();
    if ((target === 'ironhold' || target === 'sunreach') && res.battle.strategy === 'sabotage') {
      this.renderer.addShake(0.5);
      if (target === 'ironhold') {
        this.showToast(
          res.battle.sabotageTarget === 'powder_store'
            ? 'Saboteurs detonated the Powder Store!'
            : 'Saboteurs burned the Outer Granary! Guards weakened!',
        );
      } else {
        this.showToast(
          res.battle.sabotageTarget === 'water_cistern'
            ? 'Saboteurs breached the Water Cistern! Defenders weaken in 60s!'
            : 'Saboteurs burned the East Armoury! Reinforcements halted!',
        );
      }
    } else if ((target === 'ironhold' || target === 'sunreach') && res.battle.strategy === 'bribe') {
      this.showToast('Main Gate bribed wide open!');
    } else if (target === 'sunreach' && res.battle.strategy === 'canyon_ambush') {
      this.showToast('Canyon Ambush! Enemy cavalry & canyon traps weakened!');
    }
    this.emitHud();
  }

  private stepBattle(rawDt: number): void {
    const battle = this.battle;
    if (!battle || battle.phase === 'victory' || battle.phase === 'defeat') return;

    let dt = rawDt;
    if (battle.phase === 'slowmo') {
      battle.slowmoTimer -= rawDt;
      dt = rawDt * 0.25;
      this.renderer.camDesiredTarget.set(0, 0, 0);
      this.renderer.camDesiredDistance = 26;
      if (battle.slowmoTimer <= 0) {
        battle.phase = 'victory';
        resolveBattleOutcome(this.state, battle);
        soundEngine.playVictory();
        this.triggerSave(true);
        this.onBattleFinished?.({
          target: battle.target,
          victory: true,
          durationSec: Math.max(1, Math.round(this.elapsed - this.battleStartElapsed)),
          isCreative: Boolean(this.state.creativeEnabled || this.state.worldConfig?.isCreative),
        });
        this.emitHud();
        return;
      }
    } else {
      battle.timeRemaining = Math.max(0, battle.timeRemaining - rawDt);
    }

    // Clear dying defenders
    for (let i = battle.defenders.length - 1; i >= 0; i--) {
      const d = battle.defenders[i];
      if (d.state === 'dying') {
        d.deathTimer += dt;
        if (d.deathTimer >= 0.45) {
          battle.defenders.splice(i, 1);
        }
      }
    }

    const activeDefenders = battle.defenders.filter((d) => d.state !== 'dying');
    const intactStructures = battle.structures.filter((s) => !s.destroyed);

    // Hero Shield Aura check helper (supports Warden, Sun-Paladin, etc.)
    const activeShieldHeroes = battle.heroes
      .filter((h) => !h.fallen && h.abilityActiveRemaining > 0 && getHeroDef(h.id)?.abilities[0].kind === 'shield')
      .map((h) => ({ hero: h, stats: getHeroComputedStats(h.id, h.level, this.state.research?.completed ?? []) }));
    const applyShieldWall = (x: number, z: number, dmg: number) => {
      for (const sh of activeShieldHeroes) {
        if (Math.hypot(x - sh.hero.x, z - sh.hero.z) <= HEROES[sh.hero.id].abilityRadius) {
          return Math.max(1, Math.round(dmg * (1 - sh.stats.shieldReduction)));
        }
      }
      return dmg;
    };

    // 0a. Sunreach Water Cistern 60s dehydration effect
    if (battle.cisternWeakTimer !== null && !battle.cisternWeakApplied) {
      battle.cisternWeakTimer -= dt;
      if (battle.cisternWeakTimer <= 0) {
        battle.cisternWeakApplied = true;
        for (const d of activeDefenders) {
          d.hp = Math.max(1, Math.round(d.hp * 0.65));
        }
        this.showToast('Water Cistern drained! Sunreach defenders weakened by 35%!');
        this.addFloatingText(0, 3.5, 0, 'Defenders Dehydrated!', '#6ecbff');
      }
    }

    // 0b. Sunreach Armoury reinforcements
    if (battle.target === 'sunreach' && battle.phase === 'fighting') {
      const armoury = battle.structures.find((s) => s.id === 'sun_armoury');
      if (armoury && !armoury.destroyed) {
        battle.armouryTimer -= dt;
        if (battle.armouryTimer <= 0) {
          battle.armouryTimer = 28;
          (['sunreach_guard', 'sunreach_cavalry'] as EnemyType[]).forEach((et, idx) => {
            const cfg = ENEMIES[et];
            battle.defenders.push({
              id: `be_reinf_${Date.now()}_${idx}`,
              type: et,
              hp: cfg.hp,
              maxHp: cfg.hp,
              x: armoury.x + (idx === 0 ? -1.4 : 1.4),
              z: armoury.z + 2.4,
              yaw: 0,
              attackCooldown: 0,
              state: 'marching',
              deathTimer: 0,
              stolenTotal: 0,
            });
          });
          this.addFloatingText(armoury.x, 3.0, armoury.z, 'Armoury Reinforcements!', '#ff9852');
        }
      }

      // 0c. Sunreach slow-attack Cavalry Counter-Raid against home base
      if (!battle.counterRaidTriggered && battle.timeRemaining <= 180 - SUNREACH_COUNTER_RAID_DELAY) {
        battle.counterRaidTriggered = true;
        battle.counterRaidWarningTimer = 18;
        soundEngine.playCavalryHorn();
        this.showToast('WARNING: Sunreach sent a Cavalry counter-raid toward your base!');
      } else if (battle.counterRaidWarningTimer > 0) {
        battle.counterRaidWarningTimer -= rawDt;
        if (battle.counterRaidWarningTimer <= 0) {
          const activeTowers = this.state.buildings.filter((b) => b.type === 'watch_tower' && b.status === 'active').length;
          const activeWalls = this.state.buildings.filter((b) => b.type === 'wall' && b.status === 'active').length;
          if (activeTowers * 2 + activeWalls * 0.25 >= 4) {
            const cap = getStorageCap(this.state);
            addResourceCapped(this.state.resources, 'gold', 65, cap);
            battle.counterRaidMessage = 'Your Watch Towers repelled Sunreach raiders (+65 Gold)!';
            soundEngine.playVictory();
          } else {
            const lossGold = Math.min(this.state.resources.gold, 80);
            const lossFood = Math.min(this.state.resources.food, 60);
            this.state.resources.gold -= lossGold;
            this.state.resources.food -= lossFood;
            battle.counterRaidMessage = `Sunreach Cavalry raided home (-${lossGold} Gold, -${lossFood} Food)!`;
            soundEngine.playRaidHorn();
          }
          this.showToast(battle.counterRaidMessage);
        }
      }
    }

    // 0d. Sunreach Ambush Traps (Spike Pits & Hidden Archers)
    for (const t of battle.traps) {
      if (t.triggered) continue;
      const hitUnit =
        battle.deployedUnits.find((u) => Math.hypot(u.x - t.x, u.z - t.z) <= (t.kind === 'spike_pit' ? 1.8 : 8.5)) ??
        battle.heroes.find((h) => !h.fallen && Math.hypot(h.x - t.x, h.z - t.z) <= (t.kind === 'spike_pit' ? 1.8 : 8.5));
      if (hitUnit) {
        t.triggered = true;
        t.revealed = true;
        if (t.kind === 'spike_pit') {
          this.renderer.spawnBurst(t.x, 0.4, t.z, 16, 0xd9a855, 3.0, 0.6, 0.2, 5);
          this.addFloatingText(t.x, 2.0, t.z, 'Spike Trap!', '#ff7654');
          for (let ui = battle.deployedUnits.length - 1; ui >= 0; ui--) {
            const u = battle.deployedUnits[ui];
            if (Math.hypot(u.x - t.x, u.z - t.z) <= 2.2) {
              u.hp -= applyShieldWall(u.x, u.z, 55);
              if (u.hp <= 0) battle.deployedUnits.splice(ui, 1);
            }
          }
          for (const h of battle.heroes) {
            if (!h.fallen && Math.hypot(h.x - t.x, h.z - t.z) <= 2.2) {
              h.hp -= applyShieldWall(h.x, h.z, 55);
              if (h.hp <= 0) {
                h.hp = 0;
                h.fallen = true;
              }
            }
          }
        } else {
          this.addFloatingText(t.x, 2.4, t.z, 'Hidden Archers Ambush!', '#ff914d');
          for (const ox of [-1.0, 1.0]) {
            const aCfg = ENEMIES.sunreach_archer;
            battle.defenders.push({
              id: `be_amb_${Date.now()}_${ox}`,
              type: 'sunreach_archer',
              hp: aCfg.hp,
              maxHp: aCfg.hp,
              x: t.x + ox,
              z: t.z,
              yaw: 0,
              attackCooldown: 0,
              state: 'marching',
              deathTimer: 0,
              stolenTotal: 0,
            });
          }
        }
      }
    }

    // 0e. Emberseer Burning Ground & Ignited Structure burn
    for (let bi = battle.burningZones.length - 1; bi >= 0; bi--) {
      const bz = battle.burningZones[bi];
      bz.remaining -= dt;
      for (const d of activeDefenders) {
        if (Math.hypot(d.x - bz.x, d.z - bz.z) <= bz.radius) {
          d.hp -= bz.dps * dt;
          if (d.hp <= 0) {
            d.hp = 0;
            d.state = 'dying';
            d.deathTimer = 0;
          }
        }
      }
      for (const s of intactStructures) {
        const edge = Math.hypot(s.x - bz.x, s.z - bz.z) - Math.max(s.w, s.d) * 0.4;
        if (edge <= bz.radius) {
          const woodMult = isBattleStructureWooden(s) ? 1.5 : 1.0;
          s.hp -= bz.dps * woodMult * dt;
          if (s.hp <= 0) this.damageBattleStructure(battle, s, 1);
        }
      }
      if (bz.remaining <= 0) {
        battle.burningZones.splice(bi, 1);
      }
    }

    for (const s of intactStructures) {
      if (s.ignitedTimer && s.ignitedTimer > 0) {
        s.ignitedTimer = Math.max(0, s.ignitedTimer - dt);
        const woodMult = isBattleStructureWooden(s) ? 1.5 : 1.0;
        s.hp -= 14 * woodMult * dt;
        if (s.hp <= 0) this.damageBattleStructure(battle, s, 1);
      }
    }

    // 1. Enemy Watch Towers shoot at nearest deployed unit or alive Hero
    for (const s of intactStructures) {
      if (s.kind !== 'tower' || !s.attackRange || !s.attackDamage) continue;
      s.timer = Math.max(0, (s.timer ?? 0) - dt);
      if (s.timer <= 0) {
        let bestTarget: { kind: 'unit'; ref: (typeof battle.deployedUnits)[number] } | { kind: 'hero'; ref: (typeof battle.heroes)[number] } | null = null;
        let bestD = s.attackRange;
        for (const u of battle.deployedUnits) {
          const dist = Math.hypot(u.x - s.x, u.z - s.z);
          if (dist <= bestD) {
            bestD = dist;
            bestTarget = { kind: 'unit', ref: u };
          }
        }
        for (const h of battle.heroes) {
          if (h.fallen) continue;
          const dist = Math.hypot(h.x - s.x, h.z - s.z);
          if (dist <= bestD) {
            bestD = dist;
            bestTarget = { kind: 'hero', ref: h };
          }
        }
        if (bestTarget) {
          s.timer = s.attackCooldown ?? 1.0;
          const targetObj = bestTarget.ref;
          this.renderer.spawnProjectile('arrow', s.x, 4.4, s.z, targetObj.x, 0.7, targetObj.z, 0.26);
          const rawArrowDmg =
            bestTarget.kind === 'unit'
              ? Math.round(s.attackDamage * getUnitCounterMultiplier('sunreach_archer', bestTarget.ref.type))
              : s.attackDamage;
          const dmg = applyShieldWall(targetObj.x, targetObj.z, rawArrowDmg);
          targetObj.hp -= dmg;
          this.addFloatingText(targetObj.x, 1.5, targetObj.z, `-${dmg}`, '#ff7866');
          soundEngine.playBattle(false);
          if (targetObj.hp <= 0) {
            targetObj.hp = 0;
            if (bestTarget.kind === 'unit') {
              const idx = battle.deployedUnits.indexOf(bestTarget.ref);
              if (idx >= 0) battle.deployedUnits.splice(idx, 1);
            } else {
              bestTarget.ref.fallen = true;
              this.showToast(`${HEROES[bestTarget.ref.id].name} fell — will rest 2 min in Hero Hall`);
            }
            this.renderer.spawnBurst(targetObj.x, 0.5, targetObj.z, 10, 0xcccccc, 2.2, 0.5, 0.18, 4);
          }
        }
      }
    }

    // 2. Deployed player troops auto-target nearest defender or structure
    const dmgMult = battle.strategy === 'night_raid' ? 0.82 : 1.0;
    const resSpeedMult = getResearchBonuses(this.state).unitSpeedMult * (this.state.weather?.floodActive ? 0.88 : 1);
    const siegeSpeedMult = (battle.strategy === 'siege' ? 0.85 : 1.0) * resSpeedMult;

    for (const u of battle.deployedUnits) {
      const cfg = UNITS[u.type];
      const baseAtk = u.isAlly ? 20 : getEffectiveUnitAttack(this.state, u.type);
      if (u.attackCooldown > 0) u.attackCooldown = Math.max(0, u.attackCooldown - dt);

      let nearDef: (typeof activeDefenders)[number] | null = null;
      let nearDefDist = Infinity;
      for (const d of activeDefenders) {
        if (u.type === 'archer' && d.burrowed) continue;
        const dist = Math.hypot(d.x - u.x, d.z - u.z);
        if (dist < nearDefDist) {
          nearDefDist = dist;
          nearDef = d;
        }
      }

      const isDefense = battle.target === 'defend_ironhold' || battle.target === 'defend_sunreach';
      let nearStr: (typeof intactStructures)[number] | null = null;
      let nearStrDist = Infinity;
      if (!isDefense) {
        for (const s of intactStructures) {
          const edgeDist = Math.max(0, Math.hypot(s.x - u.x, s.z - u.z) - Math.max(s.w, s.d) * 0.42);
          if (edgeDist < nearStrDist) {
            nearStrDist = edgeDist;
            nearStr = s;
          }
        }
      }

      const preferDef = nearDef && (u.type !== 'catapult' && (nearDefDist < 8.5 || !nearStr));
      if (preferDef && nearDef) {
        const dx = nearDef.x - u.x;
        const dz = nearDef.z - u.z;
        const dist = Math.hypot(dx, dz);
        u.yaw = Math.atan2(dx, dz);
        if (dist > cfg.range) {
          u.state = 'moving';
          const step = Math.min(dist - cfg.range * 0.85, cfg.speed * siegeSpeedMult * dt);
          u.x += (dx / dist) * step;
          u.z += (dz / dist) * step;
        } else {
          u.state = 'attacking';
          if (u.attackCooldown <= 0) {
            u.attackCooldown = cfg.cooldown;
            const counterMult = getUnitCounterMultiplier(u.type, nearDef.type);
            let chargeMult = 1.0;
            if (u.type === 'cavalry' && u.chargeReady) {
              chargeMult = 1.65;
              u.chargeReady = false;
              soundEngine.playCavalryHorn();
              this.renderer.spawnBurst(nearDef.x, 0.9, nearDef.z, 10, 0xffd24a, 3.0, 0.45, 0.22, 4);
            }
            const dmg = Math.round(baseAtk * dmgMult * counterMult * chargeMult);
            if (u.type === 'archer') {
              this.renderer.spawnProjectile('arrow', u.x, 0.9, u.z, nearDef.x, 0.7, nearDef.z, 0.24);
            } else {
              this.renderer.spawnBurst(nearDef.x, 0.7, nearDef.z, 5, 0xffd27a, 2.0, 0.35, 0.14, 4);
            }
            this.damageBattleDefender(battle, nearDef, dmg);
            soundEngine.playBattle(false);
          }
        }
      } else if (nearStr) {
        const dx = nearStr.x - u.x;
        const dz = nearStr.z - u.z;
        const dist = Math.hypot(dx, dz);
        const targetRadius = Math.max(nearStr.w, nearStr.d) * 0.42;
        u.yaw = Math.atan2(dx, dz);

        if (dist > targetRadius + cfg.range) {
          u.state = 'moving';
          const step = Math.min(dist - targetRadius - cfg.range * 0.8, cfg.speed * siegeSpeedMult * dt);
          u.x += (dx / dist) * step;
          u.z += (dz / dist) * step;
        } else {
          u.state = 'attacking';
          if (u.attackCooldown <= 0) {
            u.attackCooldown = cfg.cooldown;
            const siegeBonus = u.type === 'catapult' && battle.strategy === 'siege' ? 2.4 : 1.0;
            const fireBonus = u.type === 'saboteur' && isBattleStructureWooden(nearStr) ? 1.6 : 1.0;
            let chargeMult = 1.0;
            if (u.type === 'cavalry' && u.chargeReady) {
              chargeMult = 1.5;
              u.chargeReady = false;
              soundEngine.playCavalryHorn();
            }
            const dmg = Math.round(baseAtk * dmgMult * siegeBonus * fireBonus * chargeMult);
            if (u.type === 'catapult') {
              this.renderer.spawnProjectile('boulder', u.x, 1.3, u.z, nearStr.x, 0.6, nearStr.z, 0.55);
              this.damageBattleStructure(battle, nearStr, dmg);
              soundEngine.playBattle(true);
            } else if (u.type === 'archer') {
              this.renderer.spawnProjectile('arrow', u.x, 0.9, u.z, nearStr.x, 1.1, nearStr.z, 0.25);
              this.damageBattleStructure(battle, nearStr, dmg);
              soundEngine.playBattle(false);
            } else {
              this.renderer.spawnBurst(nearStr.x, 0.8, nearStr.z, 5, 0xffaa44, 2.0, 0.4, 0.18, 4);
              this.damageBattleStructure(battle, nearStr, dmg);
              soundEngine.playBattle(false);
            }
          }
        }
      } else {
        u.state = 'idle';
      }
    }

    // 2b. Battle Heroes movement, auto-combat & cooldowns
    const isDefense = battle.target === 'defend_ironhold' || battle.target === 'defend_sunreach';
    for (const h of battle.heroes) {
      if (h.fallen) continue;
      const cfg = HEROES[h.id];
      const stats = getHeroComputedStats(h.id, h.level, this.state.research?.completed ?? []);
      if (h.attackCooldown > 0) h.attackCooldown = Math.max(0, h.attackCooldown - dt);
      if (h.abilityCooldown > 0) h.abilityCooldown = Math.max(0, h.abilityCooldown - dt);
      if (h.abilityActiveRemaining > 0) h.abilityActiveRemaining = Math.max(0, h.abilityActiveRemaining - dt);

      if (h.moveTarget) {
        const dx = h.moveTarget.x - h.x;
        const dz = h.moveTarget.z - h.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.35) {
          h.moveTarget = null;
          h.state = 'idle';
        } else {
          h.state = 'moving';
          h.yaw = Math.atan2(dx, dz);
          const step = Math.min(dist, cfg.speed * dt);
          h.x += (dx / dist) * step;
          h.z += (dz / dist) * step;
          continue;
        }
      }

      const hDef = getHeroDef(h.id);
      const isRangedHero = cfg.range >= 4.0;
      const isFireHero =
        h.id === 'emberseer' ||
        hDef?.abilities[0].kind === 'fire' ||
        hDef?.abilities[0].kind === 'dragonfire';

      let nearDef: (typeof activeDefenders)[number] | null = null;
      let nearDefDist = Infinity;
      for (const d of activeDefenders) {
        if (isRangedHero && d.burrowed) continue;
        const dist = Math.hypot(d.x - h.x, d.z - h.z);
        if (dist < nearDefDist) {
          nearDefDist = dist;
          nearDef = d;
        }
      }

      let nearStr: (typeof intactStructures)[number] | null = null;
      let nearStrDist = Infinity;
      if (!isDefense) {
        for (const s of intactStructures) {
          const edgeDist = Math.max(0, Math.hypot(s.x - h.x, s.z - h.z) - Math.max(s.w, s.d) * 0.42);
          if (edgeDist < nearStrDist) {
            nearStrDist = edgeDist;
            nearStr = s;
          }
        }
      }

      if (nearDef && (nearDefDist <= 10 || !nearStr)) {
        const dx = nearDef.x - h.x;
        const dz = nearDef.z - h.z;
        const dist = Math.hypot(dx, dz);
        h.yaw = Math.atan2(dx, dz);
        if (dist > cfg.range) {
          h.state = 'moving';
          const step = Math.min(dist - cfg.range * 0.85, cfg.speed * dt);
          h.x += (dx / dist) * step;
          h.z += (dz / dist) * step;
        } else {
          h.state = 'attacking';
          if (h.attackCooldown <= 0) {
            h.attackCooldown = cfg.cooldown;
            if (isRangedHero) {
              this.renderer.spawnProjectile('arrow', h.x, 1.3, h.z, nearDef.x, 0.8, nearDef.z, 0.24);
              this.renderer.spawnBurst(nearDef.x, 0.8, nearDef.z, 6, isFireHero ? 0xff6b22 : 0x7eb8ff, 2.2, 0.4, 0.18, 3);
            } else {
              this.renderer.spawnBurst(nearDef.x, 0.8, nearDef.z, 6, 0x7eb8ff, 2.2, 0.35, 0.16, 4);
            }
            this.damageBattleDefender(battle, nearDef, stats.attack);
            soundEngine.playBattle(false);
          }
        }
      } else if (nearStr) {
        const dx = nearStr.x - h.x;
        const dz = nearStr.z - h.z;
        const dist = Math.hypot(dx, dz);
        const targetRadius = Math.max(nearStr.w, nearStr.d) * 0.42;
        h.yaw = Math.atan2(dx, dz);
        if (dist > targetRadius + cfg.range) {
          h.state = 'moving';
          const step = Math.min(dist - targetRadius - cfg.range * 0.8, cfg.speed * dt);
          h.x += (dx / dist) * step;
          h.z += (dz / dist) * step;
        } else {
          h.state = 'attacking';
          if (h.attackCooldown <= 0) {
            h.attackCooldown = cfg.cooldown;
            const woodMult = isFireHero && isBattleStructureWooden(nearStr) ? 1.5 : 1.0;
            if (isFireHero) {
              nearStr.ignitedTimer = Math.max(nearStr.ignitedTimer ?? 0, 2.5);
              this.renderer.spawnBurst(nearStr.x, 1.0, nearStr.z, 7, 0xff6b22, 2.2, 0.45, 0.2, 3);
            }
            this.damageBattleStructure(battle, nearStr, Math.round(stats.attack * woodMult));
            soundEngine.playBattle(false);
          }
        }
      } else {
        h.state = 'idle';
      }
    }

    // 3. Enemy Defenders intercept deployed player troops & Heroes
    for (const d of activeDefenders) {
      const cfg = ENEMIES[d.type];
      if (d.attackCooldown > 0) d.attackCooldown = Math.max(0, d.attackCooldown - dt);

      if (d.type === 'sand_wyrm') {
        d.burrowTimer = (d.burrowTimer ?? 2.5) - dt;
        if (d.burrowTimer <= 0) {
          d.burrowed = !d.burrowed;
          d.burrowTimer = d.burrowed ? 2.2 : 3.8;
          this.renderer.spawnBurst(d.x, 0.4, d.z, 12, 0xd4af68, 2.8, 0.6, 0.26, 4);
        }
      }

      let nearestTarget: { kind: 'unit'; ref: (typeof battle.deployedUnits)[number] } | { kind: 'hero'; ref: (typeof battle.heroes)[number] } | null = null;
      let bestDist = Infinity;
      for (const u of battle.deployedUnits) {
        const dist = Math.hypot(u.x - d.x, u.z - d.z);
        if (dist < bestDist) {
          bestDist = dist;
          nearestTarget = { kind: 'unit', ref: u };
        }
      }
      for (const h of battle.heroes) {
        if (h.fallen) continue;
        const dist = Math.hypot(h.x - d.x, h.z - d.z);
        if (dist < bestDist) {
          bestDist = dist;
          nearestTarget = { kind: 'hero', ref: h };
        }
      }

      if (!nearestTarget) {
        d.state = 'idle' as unknown as EnemyInstance['state'];
        continue;
      }
      const aggroRadius = battle.target === 'ironhold' ? 14.5 : battle.target === 'sunreach' ? 17.5 : 24;
      if (bestDist > aggroRadius) {
        d.state = 'idle' as unknown as EnemyInstance['state'];
        continue;
      }
      const tgt = nearestTarget.ref;
      const dx = tgt.x - d.x;
      const dz = tgt.z - d.z;
      d.yaw = Math.atan2(dx, dz);
      const spdMult = d.burrowed ? 1.45 : 1.0;
      if (bestDist > cfg.range || d.burrowed) {
        d.state = 'marching';
        const step = Math.min(Math.max(0, bestDist - cfg.range * 0.85), cfg.speed * spdMult * dt);
        d.x += (dx / Math.max(0.01, bestDist)) * step;
        d.z += (dz / Math.max(0.01, bestDist)) * step;
      } else {
        d.state = 'attacking';
        if (d.attackCooldown <= 0) {
          d.attackCooldown = cfg.cooldown;
          if (d.type === 'sunreach_archer') {
            this.renderer.spawnProjectile('arrow', d.x, 1.0, d.z, tgt.x, 0.8, tgt.z, 0.25);
          }
          const cMult = nearestTarget.kind === 'unit' ? getUnitCounterMultiplier(d.type, nearestTarget.ref.type) : 1.0;
          const finalDmg = applyShieldWall(tgt.x, tgt.z, Math.round(cfg.attack * cMult));
          tgt.hp -= finalDmg;
          this.addFloatingText(tgt.x, 1.5, tgt.z, `-${finalDmg}`, '#ff6b57');
          if (tgt.hp <= 0) {
            tgt.hp = 0;
            if (nearestTarget.kind === 'unit') {
              const idx = battle.deployedUnits.indexOf(nearestTarget.ref);
              if (idx >= 0) battle.deployedUnits.splice(idx, 1);
            } else {
              nearestTarget.ref.fallen = true;
              this.showToast(`${HEROES[nearestTarget.ref.id].name} fell — will rest 2 min in Hero Hall`);
            }
            this.renderer.spawnBurst(tgt.x, 0.6, tgt.z, 10, 0xcccccc, 2.2, 0.5, 0.18, 4);
          }
        }
      }
    }

    battle.destructionPercent = computeBattleDestruction(battle.structures);

    // 4. Win / Loss Checks (skip if already in slowmo finale)
    if (battle.phase === 'fighting') {
      const remainingDefenders = battle.defenders.filter((d) => d.state !== 'dying').length;
      const allStructuresDown = battle.structures.every((s) => s.destroyed);
      const isEmpire = battle.target === 'ironhold' || battle.target === 'sunreach';
      const won = isDefense
        ? remainingDefenders === 0
        : isEmpire
          ? battle.throneDestroyed || battle.destructionPercent >= 60
          : allStructuresDown || (battle.destructionPercent >= 60 && remainingDefenders === 0);

      if (won) {
        battle.phase = 'victory';
        resolveBattleOutcome(this.state, battle);
        soundEngine.playVictory();
        saveGameState(this.state);
        this.emitHud();
        return;
      }

      const anyAliveHero = battle.heroes.some((h) => !h.fallen);
      if (
        battle.timeRemaining <= 0 ||
        (battle.reserveRoster.length === 0 && battle.deployedUnits.length === 0 && !anyAliveHero)
      ) {
        battle.phase = 'defeat';
        resolveBattleOutcome(this.state, battle);
        saveGameState(this.state);
        this.emitHud();
      }
    }
  }

  private damageBattleDefender(battle: BattleState, d: EnemyInstance, amount: number): void {
    if (d.state === 'dying') return;
    d.hp -= amount;
    this.addFloatingText(d.x, 1.5, d.z, `-${amount}`, '#ffe08a');
    if (d.hp <= 0) {
      d.hp = 0;
      d.state = 'dying';
      d.deathTimer = 0;
      this.renderer.spawnBurst(d.x, 0.6, d.z, 14, 0xe86b42, 2.8, 0.55, 0.22, 5);
    }
  }

  private damageBattleStructure(battle: BattleState, s: BattleState['structures'][number], amount: number): void {
    if (s.destroyed) return;
    s.hp -= amount;
    if (s.hp <= 0) {
      s.hp = 0;
      s.destroyed = true;
      this.renderer.spawnBurst(s.x, 1.0, s.z, 24, 0xff7b29, 3.8, 0.95, 0.34, 5);
      this.renderer.spawnBurst(s.x, 0.8, s.z, 16, 0x544d4a, 3.0, 1.1, 0.36, 4);
      this.renderer.addShake(0.45);
      this.addFloatingText(s.x, 3.0, s.z, `${s.label} Destroyed!`, '#ffb95e');

      if (s.kind === 'powder_store') {
        this.renderer.spawnBurst(s.x, 2.0, s.z, 40, 0xff5a22, 6.5, 1.2, 0.45, 5);
        this.renderer.addShake(0.95);
        this.addFloatingText(s.x, 4.2, s.z, 'POWDER EXPLOSION!', '#ff6e42');
        for (const other of battle.structures) {
          if (other.id === s.id || other.destroyed) continue;
          if (Math.hypot(other.x - s.x, other.z - s.z) <= 13.5) {
            other.hp = Math.max(0, other.hp - 360);
            if (other.hp <= 0) other.destroyed = true;
          }
        }
      } else if (s.kind === 'granary') {
        this.addFloatingText(s.x, 3.6, s.z, 'Granary Burned — Guards Weakened!', '#ffd27a');
        for (const d of battle.defenders) {
          if (d.state !== 'dying') d.hp = Math.max(1, Math.round(d.hp * 0.7));
        }
      } else if (s.kind === 'water_cistern') {
        battle.cisternWeakTimer = SUNREACH_CISTERN_DELAY;
        this.showToast('Water Cistern destroyed! Sunreach defenders weaken in 60s!');
      } else if (s.kind === 'armoury') {
        this.showToast('East Wall Armoury destroyed! Sunreach reinforcements stopped!');
      } else if (s.kind === 'throne_hall' || s.kind === 'royal_palace') {
        battle.throneDestroyed = true;
        battle.destructionPercent = computeBattleDestruction(battle.structures);
        battle.phase = 'slowmo';
        battle.slowmoTimer = 1.65;
        this.renderer.addShake(0.9);
      }
    }
  }

  private stepRaids(dt: number): void {
    const raid = this.state.raid;
    if (raid.phase === 'idle') {
      raid.nextRaidIn -= dt;
      if (raid.nextRaidIn <= 0) {
        triggerRaidWarning(this.state);
        soundEngine.playRaidHorn();
        this.emitHud();
      }
    } else if (raid.phase === 'warning') {
      raid.warningRemaining -= dt;
      if (raid.warningRemaining <= 0) {
        spawnRaidWave(this.state);
        soundEngine.playRaidHorn();
        this.emitHud();
      }
    } else if (raid.phase === 'active') {
      for (let i = this.state.enemies.length - 1; i >= 0; i--) {
        const e = this.state.enemies[i];
        if (e.state === 'dying') {
          e.deathTimer += dt;
          if (e.deathTimer >= 0.45) {
            this.state.enemies.splice(i, 1);
          }
        }
      }

      if (this.state.enemies.length === 0) {
        const cap = getStorageCap(this.state);
        const bonusFood = 30 + raid.waveNumber * 12;
        const bonusGold = 25 + raid.waveNumber * 10;
        addResourceCapped(this.state.resources, 'food', bonusFood, cap);
        addResourceCapped(this.state.resources, 'gold', bonusGold, cap);
        raid.phase = 'idle';
        raid.nextRaidIn = nextRaidInterval();
        this.state.raidsSurvived += 1;
        soundEngine.playVictory();
        const th = getTownHall(this.state);
        const thPos = gridToWorldCenter(th.gx, th.gz, 3, getGridSize(this.state));
        this.addFloatingText(thPos.x, 3.6, thPos.z, `Raid Repelled! +${bonusFood} Food +${bonusGold} Gold`, '#f8d86d');
        this.showToast(`Raid Repelled! +${bonusFood} Food, +${bonusGold} Gold`);
        saveGameState(this.state);
      }
    }
  }

  private stepCombatAndMovement(dt: number): void {
    const activeEnemies = this.state.enemies.filter((e) => e.state !== 'dying');
    const camp = this.state.buildings.find((b) => b.type === 'army_camp' && b.status !== 'rubble');
    const th = getTownHall(this.state);
    const campAnchor = camp ?? th;
    const gSize = getGridSize(this.state);
    const campCenter = gridToWorldCenter(campAnchor.gx, campAnchor.gz, BUILDINGS[campAnchor.type].size, gSize);

    const resBonuses = getResearchBonuses(this.state);
    const valleySpeedMult = resBonuses.unitSpeedMult * (this.state.weather?.floodActive ? 0.88 : 1);

    for (const b of this.state.buildings) {
      if ((b.type === 'watch_tower' || b.type === 'fire_tower') && b.status === 'active') {
        const stats = BUILDINGS[b.type].towerStats!;
        const lvlIdx = Math.min(2, b.level - 1);
        const range = stats.range[lvlIdx];
        const dmg = Math.round(stats.damage[lvlIdx] * resBonuses.towerDamageMult);
        const cd = stats.cooldown[lvlIdx];
        if (b.attackCooldown <= 0 && activeEnemies.length > 0) {
          const pos = gridToWorldCenter(b.gx, b.gz, 1, gSize);
          let best: (typeof activeEnemies)[number] | null = null;
          let bestDist = range;
          for (const e of activeEnemies) {
            const d = Math.hypot(e.x - pos.x, e.z - pos.z);
            if (d <= bestDist) {
              bestDist = d;
              best = e;
            }
          }
          if (best) {
            b.attackCooldown = cd;
            this.renderer.spawnProjectile('arrow', pos.x, 3.2, pos.z, best.x, 0.7, best.z, 0.28);
            this.damageEnemy(best, dmg);
            soundEngine.playBattle(false);
          }
        }
      }
    }

    for (let i = 0; i < this.state.units.length; i++) {
      const u = this.state.units[i];
      const cfg = UNITS[u.type];
      if (u.attackCooldown > 0) u.attackCooldown = Math.max(0, u.attackCooldown - dt);

      if (activeEnemies.length > 0) {
        let target = activeEnemies.find((e) => e.id === u.targetEnemyId) ?? null;
        if (!target) {
          let bestD = Infinity;
          for (const e of activeEnemies) {
            const d = Math.hypot(e.x - u.x, e.z - u.z);
            if (d < bestD) {
              bestD = d;
              target = e;
            }
          }
          u.targetEnemyId = target ? target.id : null;
        }

        if (target) {
          const dx = target.x - u.x;
          const dz = target.z - u.z;
          const dist = Math.hypot(dx, dz);
          u.yaw = Math.atan2(dx, dz);

          if (dist > cfg.range) {
            u.state = 'moving';
            const step = Math.min(dist - cfg.range * 0.85, cfg.speed * valleySpeedMult * dt);
            u.x += (dx / dist) * step;
            u.z += (dz / dist) * step;
          } else {
            u.state = 'attacking';
            if (u.attackCooldown <= 0) {
              u.attackCooldown = cfg.cooldown;
              const unitAtk = getEffectiveUnitAttack(this.state, u.type);
              if (u.type === 'archer') {
                this.renderer.spawnProjectile('arrow', u.x, 0.9, u.z, target.x, 0.6, target.z, 0.25);
                this.damageEnemy(target, unitAtk);
                soundEngine.playBattle(false);
              } else if (u.type === 'catapult') {
                this.renderer.spawnProjectile('boulder', u.x, 1.2, u.z, target.x, 0.2, target.z, 0.55);
                const splash = cfg.splashRadius ?? 3;
                for (const other of activeEnemies) {
                  if (Math.hypot(other.x - target.x, other.z - target.z) <= splash) {
                    this.damageEnemy(other, unitAtk);
                  }
                }
                soundEngine.playBattle(true);
              } else {
                this.damageEnemy(target, unitAtk);
                this.renderer.spawnBurst(target.x, 0.7, target.z, 5, 0xffd27a, 2.0, 0.35, 0.14, 4);
                soundEngine.playBattle(false);
              }
            }
          }
        }
      } else {
        u.targetEnemyId = null;
        const slotAngle = (u.campSlot * 2.39996) % (Math.PI * 2);
        const radius = 2.0 + (u.campSlot % 4) * 0.75;
        const homeX = campCenter.x + Math.cos(slotAngle) * radius;
        const homeZ = campCenter.z + Math.sin(slotAngle) * radius;
        const dx = homeX - u.x;
        const dz = homeZ - u.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.25) {
          u.state = 'moving';
          u.yaw = Math.atan2(dx, dz);
          const step = Math.min(dist, cfg.speed * valleySpeedMult * dt);
          u.x += (dx / dist) * step;
          u.z += (dz / dist) * step;
        } else {
          u.state = 'idle';
          u.yaw = Math.atan2(campCenter.x - u.x, campCenter.z - u.z);
        }
        u.hp = Math.min(u.maxHp, u.hp + 2.5 * dt);
      }
    }

    for (const e of activeEnemies) {
      const cfg = ENEMIES[e.type];
      if (e.attackCooldown > 0) e.attackCooldown = Math.max(0, e.attackCooldown - dt);

      let nearestUnit: UnitInstance | null = null;
      let nearestUnitDist = 5.5;
      for (const u of this.state.units) {
        const d = Math.hypot(u.x - e.x, u.z - e.z);
        if (d < nearestUnitDist) {
          nearestUnitDist = d;
          nearestUnit = u;
        }
      }

      if (nearestUnit) {
        const dx = nearestUnit.x - e.x;
        const dz = nearestUnit.z - e.z;
        const dist = Math.hypot(dx, dz);
        e.yaw = Math.atan2(dx, dz);
        if (dist > cfg.range) {
          e.state = 'marching';
          const step = Math.min(dist - cfg.range * 0.85, cfg.speed * dt);
          e.x += (dx / dist) * step;
          e.z += (dz / dist) * step;
        } else {
          e.state = 'attacking';
          if (e.attackCooldown <= 0) {
            e.attackCooldown = cfg.cooldown;
            nearestUnit.hp -= cfg.attack;
            this.addFloatingText(nearestUnit.x, 1.5, nearestUnit.z, `-${cfg.attack}`, '#ff6b57');
            if (nearestUnit.hp <= 0) {
              const idx = this.state.units.indexOf(nearestUnit);
              if (idx >= 0) this.state.units.splice(idx, 1);
              this.renderer.spawnBurst(nearestUnit.x, 0.6, nearestUnit.z, 10, 0xcccccc, 2.2, 0.5, 0.18, 4);
            }
          }
        }
        continue;
      }

      let targetBuilding: BuildingInstance = th;
      let bestBDist = Infinity;
      for (const b of this.state.buildings) {
        if (b.status === 'rubble') continue;
        const c = gridToWorldCenter(b.gx, b.gz, BUILDINGS[b.type].size, gSize);
        const d = Math.hypot(c.x - e.x, c.z - e.z);
        if (d < bestBDist) {
          bestBDist = d;
          targetBuilding = b;
        }
      }

      const bCenter = gridToWorldCenter(targetBuilding.gx, targetBuilding.gz, BUILDINGS[targetBuilding.type].size, gSize);
      const bRadius = BUILDINGS[targetBuilding.type].size * 0.95;
      const dx = bCenter.x - e.x;
      const dz = bCenter.z - e.z;
      const dist = Math.hypot(dx, dz);
      e.yaw = Math.atan2(dx, dz);

      if (dist > bRadius + cfg.range) {
        e.state = 'marching';
        const step = Math.min(dist - bRadius, cfg.speed * dt);
        e.x += (dx / dist) * step;
        e.z += (dz / dist) * step;
      } else {
        e.state = 'attacking';
        if (e.attackCooldown <= 0) {
          e.attackCooldown = cfg.cooldown;
          if (targetBuilding.type === 'town_hall') {
            applyRaidResourceTheft(this.state, e);
            this.addFloatingText(bCenter.x, 2.8, bCenter.z, 'Raided!', '#ff8b57');
          } else {
            targetBuilding.hp -= cfg.attack;
            this.renderer.spawnBurst(bCenter.x, 0.8, bCenter.z, 5, 0xff7b29, 2.0, 0.4, 0.2, 4);
            if (targetBuilding.hp <= 0) {
              targetBuilding.hp = 0;
              targetBuilding.status = 'rubble';
              applyRaidResourceTheft(this.state, e);
              this.renderer.spawnBurst(bCenter.x, 0.8, bCenter.z, 18, 0x544d4a, 3.5, 0.9, 0.34, 5);
              this.renderer.addShake(0.3);
            }
          }
        }
      }
    }
  }

  private damageEnemy(enemy: GameState['enemies'][number], amount: number): void {
    if (enemy.state === 'dying') return;
    enemy.hp -= amount;
    this.addFloatingText(enemy.x, 1.4, enemy.z, `-${amount}`, '#ffe08a');
    if (enemy.hp <= 0) {
      enemy.hp = 0;
      enemy.state = 'dying';
      enemy.deathTimer = 0;
      const cfg = ENEMIES[enemy.type];
      const cap = getStorageCap(this.state);
      for (const k of ['food', 'wood', 'stone', 'gold'] as ResourceType[]) {
        const loot = cfg.loot[k];
        if (loot) addResourceCapped(this.state.resources, k, loot, cap);
      }
      this.renderer.spawnBurst(enemy.x, 0.5, enemy.z, 12, 0xe86b42, 2.8, 0.55, 0.2, 5);
    }
  }

  // ---- Public UI Actions ----

  private triggerSave(syncCloud: boolean): void {
    const thumb = this.screen === 'playing' && this.renderer.getViewMode() === 'base' ? this.renderer.captureThumbnail() : '';
    saveGameState(this.state, thumb || undefined);
    this.lastSavedAt = Date.now();
    this.onAutoSave?.(this.state, thumb, syncCloud);
  }

  public getRawState(): GameState {
    return this.state;
  }

  public captureThumbnail(): string {
    return this.renderer.captureThumbnail();
  }

  public startGame(): void {
    soundEngine.unlock();
    soundEngine.playClick();
    this.spectatingTarget = null;
    this.screen = 'playing';
    document.body.dataset.state = 'playing';
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.emitHud();
  }

  public returnToHub(): void {
    soundEngine.playClick();
    if (!this.spectatingTarget) {
      this.triggerSave(true);
    }
    this.spectatingTarget = null;
    this.battle = null;
    this.selectedBuildingId = null;
    this.placementMode = null;
    this.movingBuildingId = null;
    this.renderer.setViewMode('base');
    const biome = this.state.worldConfig?.terrainStyle ?? 'green_valley';
    this.renderer.applyTerrainBiome(biome, this.state.season);
    this.screen = 'title';
    document.body.dataset.state = 'title';
    this.emitHud();
  }

  public switchWorld(worldId: string): void {
    soundEngine.unlock();
    soundEngine.playClick();
    if (!this.spectatingTarget && this.screen === 'playing') {
      this.triggerSave(true);
    }
    const nextState = loadWorldStateById(worldId);
    this.loadExternalState(nextState, true);
  }

  public loadExternalState(nextState: GameState, enterGame = true): void {
    this.state = nextState;
    this.spectatingTarget = null;
    this.selectedBuildingId = null;
    this.placementMode = null;
    this.movingBuildingId = null;
    this.selectedWorldNode = null;
    this.showWarCouncil = false;
    this.battle = null;
    this.creativeBrush = 'none';
    this.creativePaused = false;
    this.creativeSpeed = 1;
    this.renderer.setViewMode('base');
    const biome = this.state.worldConfig?.terrainStyle ?? 'green_valley';
    this.renderer.applyTerrainBiome(biome, this.state.season);
    this.renderer.updatePlacementPreview(false, null, 0, 0, false, getGridSize(this.state));
    this.renderer.camDesiredTarget.set(0, 0, 0);
    saveGameState(this.state);
    if (enterGame) {
      this.screen = 'playing';
      document.body.dataset.state = 'playing';
    }
    this.emitHud();
  }

  private buildCharacterLoadoutFromState(): CharacterVisualLoadout {
    const eq = this.state.equippedCosmetics || { buildingSkin: null, banner: null, effect: null };
    return {
      outfitId: eq.outfit ?? null,
      headgearId: eq.headgear ?? null,
      capeId: eq.cape ?? null,
      glovesId: eq.gloves ?? null,
      bootsId: eq.boots ?? null,
      beltId: eq.belt ?? null,
      shouldersId: eq.shoulders ?? null,
      maskId: eq.mask ?? null,
      eyesId: eq.eyes ?? null,
      weaponId: eq.weapon ?? null,
      shieldId: eq.shield ?? null,
      mountId: eq.mount ?? null,
      vfxId: eq.effect ?? null,
    };
  }

  private syncEquippedCompanionVisual(): void {
    const cId = this.state.equippedCosmetics?.companion;
    let species: CompanionSpeciesId | null = null;
    if (cId) {
      if (cId.includes('eagle')) species = 'eagle';
      else if (cId.includes('fox')) species = 'fox';
      else if (cId.includes('dragon')) species = 'baby_dragon';
      else if (cId.includes('owl')) species = 'owl';
      else if (cId.includes('golem')) species = 'golem';
      else species = 'wolf_pup';
    }
    this.renderer.setEquippedCompanion(species);
  }

  private stepLivingWorld(dt: number): void {
    for (const p of this.interactiveProps) {
      if (p.cooldown > 0) p.cooldown = Math.max(0, p.cooldown - dt);
    }
    for (const a of this.roamingAnimals) {
      if (a.happyTimer > 0) a.happyTimer = Math.max(0, a.happyTimer - dt);
      if (a.pauseTimer > 0) {
        a.pauseTimer -= dt;
        if (a.pauseTimer <= 0) {
          const anchorX = a.species === 'sheep' ? 10 : a.species === 'chicken' ? -5.5 : 0;
          const anchorZ = a.species === 'sheep' ? -9 : a.species === 'chicken' ? -4.5 : 5;
          const ang = Math.sin(this.elapsed * 1.7 + a.phase * 3.1) * Math.PI * 2;
          const rad = 2 + (a.phase % 3) * 1.4;
          a.targetX = anchorX + Math.cos(ang) * rad;
          a.targetZ = anchorZ + Math.sin(ang) * rad;
        }
      } else {
        const dx = a.targetX - a.x;
        const dz = a.targetZ - a.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.2) {
          a.pauseTimer = 1.6 + (a.phase % 2);
        } else {
          const spd = (a.species === 'dog' ? 2.4 : 1.25) * dt;
          a.x += (dx / d) * Math.min(d, spd);
          a.z += (dz / d) * Math.min(d, spd);
          a.yaw = Math.atan2(dx, dz);
        }
      }
    }
  }

  private interactWithPropById(propId: string): void {
    const p = this.interactiveProps.find((item) => item.id === propId);
    if (!p) return;
    const cap = getStorageCap(this.state);
    this.rulerYaw = Math.atan2(p.x - this.rulerX, p.z - this.rulerZ);
    if (p.kind === 'campfire') {
      this.rulerEmote = { kind: 'sit', remaining: 12 };
      soundEngine.playActionSfx('emote');
      this.showToast('Warming up by the campfire');
      this.onLivingAction?.('sit_campfire');
    } else if (p.kind === 'torch') {
      p.lit = !p.lit;
      this.rulerActionAnim = { kind: 'light_torch', remaining: 0.75 };
      soundEngine.playActionSfx('torch');
      this.renderer.spawnBurst(p.x, 1.5, p.z, 10, 0xff8a30, 2.0, 0.5, 0.16, 1.5);
      this.showToast(p.lit ? `${p.label} lit!` : `${p.label} doused`);
      this.onLivingAction?.('light_torch');
    } else if (p.cooldown <= 0) {
      p.cooldown = 18;
      if (p.kind === 'crop') {
        this.rulerActionAnim = { kind: 'harvest', remaining: 0.75 };
        soundEngine.playActionSfx('harvest');
        addResourceCapped(this.state.resources, 'food', 14, cap);
        this.addFloatingText(p.x, 1.4, p.z, '+14 Food', '#9df29d');
        this.onLivingAction?.('harvest_crop');
      } else if (p.kind === 'tree') {
        this.rulerActionAnim = { kind: 'chop', remaining: 0.85 };
        soundEngine.playActionSfx('chop');
        addResourceCapped(this.state.resources, 'wood', 14, cap);
        this.renderer.spawnBurst(p.x, 1.0, p.z, 10, 0x8b6239, 2.2, 0.6, 0.18, 4);
        this.addFloatingText(p.x, 1.6, p.z, '+14 Wood', '#e2c185');
        this.onLivingAction?.('chop_tree');
      } else if (p.kind === 'rock') {
        this.rulerActionAnim = { kind: 'mine', remaining: 0.85 };
        soundEngine.playActionSfx('mine');
        addResourceCapped(this.state.resources, 'stone', 12, cap);
        addResourceCapped(this.state.resources, 'gold', 4, cap);
        this.renderer.spawnBurst(p.x, 0.8, p.z, 12, 0x6ce5ff, 2.4, 0.55, 0.16, 4);
        this.addFloatingText(p.x, 1.6, p.z, '+12 Stone +4 Gold', '#9ad7f5');
        this.onLivingAction?.('mine_rock');
      }
      saveGameState(this.state);
    }
    this.emitHud();
  }

  public triggerContextInteraction(): void {
    if (this.screen !== 'playing' || this.renderer.getViewMode() !== 'base') return;
    const candidate = findNearestWorldInteraction(
      this.rulerX,
      this.rulerZ,
      this.state.buildings,
      this.interactiveProps,
      this.roamingAnimals,
      getGridSize(this.state),
      Boolean(this.state.equippedCosmetics?.companion),
      Boolean(this.state.equippedCosmetics?.mount),
    );
    if (!candidate) return;

    if (candidate.kind === 'hammer_build' && candidate.targetId) {
      const b = this.state.buildings.find((item) => item.id === candidate.targetId);
      if (b) {
        this.rulerYaw = Math.atan2(candidate.x - this.rulerX, candidate.z - this.rulerZ);
        this.rulerActionAnim = { kind: 'hammer', remaining: 0.9 };
        soundEngine.playActionSfx('hammer');
        b.timerRemaining = Math.max(0.1, b.timerRemaining - 3.5);
        this.renderer.spawnBurst(candidate.x, 1.2, candidate.z, 10, 0xf7c948, 2.4, 0.5, 0.16, 3);
        this.addFloatingText(candidate.x, 2.2, candidate.z, 'Hammer Boost -3.5s!', '#ffe27a');
        this.onLivingAction?.('hammer_build');
      }
    } else if (candidate.kind === 'collect_resource' && candidate.targetId) {
      this.collectBuilding(candidate.targetId);
      this.onLivingAction?.('collect_resource');
    } else if (candidate.kind === 'pet_animal' && candidate.targetId) {
      const a = this.roamingAnimals.find((item) => item.id === candidate.targetId);
      if (a) {
        a.happyTimer = 2.2;
        this.rulerYaw = Math.atan2(a.x - this.rulerX, a.z - this.rulerZ);
        this.rulerActionAnim = { kind: 'pet', remaining: 0.8 };
        soundEngine.playActionSfx('pet');
        this.renderer.spawnBurst(a.x, 0.7, a.z, 8, 0xff8ab8, 1.8, 0.7, 0.16, 1.2);
        this.addFloatingText(a.x, 1.2, a.z, 'Happy!', '#ffb8d4');
        this.onLivingAction?.('pet_animal');
      }
    } else if (candidate.kind === 'pet_companion') {
      this.rulerActionAnim = { kind: 'pet', remaining: 0.8 };
      this.renderer.triggerCompanionHappy();
      soundEngine.playCompanionSound(this.state.equippedCosmetics?.companion || 'wolf_pup');
      this.renderer.spawnBurst(this.rulerX, 1.0, this.rulerZ, 10, 0xff94c2, 2.0, 0.7, 0.16, 1.0);
      this.showToast('Petted your companion!');
      this.onLivingAction?.('pet_companion');
    } else if (candidate.kind === 'mount_toggle') {
      this.toggleMount();
    } else if (candidate.targetId) {
      this.interactWithPropById(candidate.targetId);
    }
    this.emitHud();
  }

  public triggerJump(): void {
    if (this.rulerJumpY <= 0.01 && this.rulerJumpVel === 0) {
      this.rulerJumpVel = 5.4;
      soundEngine.playActionSfx('jump');
    }
  }

  public triggerEmote(emote: CharacterAnimState): void {
    this.rulerEmote = { kind: emote, remaining: emote === 'sit' ? 18 : 2.6 };
    soundEngine.playActionSfx('emote');
    this.emitHud();
  }

  public toggleCameraFollow(): void {
    soundEngine.playClick();
    this.cameraFollow = !this.cameraFollow;
    this.renderer.cameraFollowEnabled = this.cameraFollow;
    if (this.cameraFollow) {
      this.renderer.camDesiredTarget.set(this.rulerX, 0, this.rulerZ);
      this.showToast('Camera following your Ruler (WASD to walk)');
    } else {
      this.showToast('Free Camera enabled (WASD / drag to pan)');
    }
    this.emitHud();
  }

  public toggleMount(): void {
    if (!this.state.equippedCosmetics?.mount) {
      this.showToast('Equip a Mount from Companions & Mounts first!');
      return;
    }
    this.rulerMounted = !this.rulerMounted;
    soundEngine.playActionSfx('emote');
    this.renderer.spawnBurst(this.rulerX, 0.8, this.rulerZ, 14, 0xf2d179, 2.5, 0.6, 0.2, 2);
    this.showToast(this.rulerMounted ? 'Mounted!' : 'Dismounted');
    this.emitHud();
  }

  public setMobileMoveInput(x: number, z: number, sprint: boolean): void {
    this.mobileInput.x = x;
    this.mobileInput.z = z;
    this.mobileInput.sprint = sprint;
  }

  public setPhotoModeState(active: boolean, timeOverride: number | null = null): void {
    this.photoModeActive = active;
    this.photoTimeOverride = timeOverride;
    if (active) {
      this.cameraFollow = false;
    }
    this.emitHud();
  }

  public captureRendererSnapshot(filterCss = 'none', frameKind = 'none', sticker = ''): string {
    try {
      this.renderer.renderFrame();
      const src = this.renderer.renderer.domElement;
      const out = document.createElement('canvas');
      out.width = src.width || 1280;
      out.height = src.height || 720;
      const ctx = out.getContext('2d');
      if (!ctx) return '';
      if (filterCss !== 'none') ctx.filter = filterCss;
      ctx.drawImage(src, 0, 0, out.width, out.height);
      ctx.filter = 'none';

      if (frameKind === 'gold') {
        ctx.strokeStyle = '#e2a944';
        ctx.lineWidth = Math.max(12, out.width * 0.015);
        ctx.strokeRect(10, 10, out.width - 20, out.height - 20);
      } else if (frameKind === 'parchment') {
        ctx.strokeStyle = '#d8c39b';
        ctx.lineWidth = Math.max(18, out.width * 0.02);
        ctx.strokeRect(12, 12, out.width - 24, out.height - 24);
      }
      if (sticker) {
        ctx.font = `bold ${Math.round(out.height * 0.045)}px serif`;
        ctx.fillStyle = '#f7ebd4';
        ctx.shadowColor = 'rgba(0,0,0,0.8)';
        ctx.shadowBlur = 8;
        ctx.fillText(sticker, 34, out.height - 34);
      }
      return out.toDataURL('image/png');
    } catch {
      return '';
    }
  }

  public setEclipseAtmosphere(intensity: number): void {
    this.renderer.setEclipseAtmosphere(intensity);
    soundEngine.setEclipseTheme(intensity > 0.25);
  }

  public launchEclipseBattle(chapter: 1 | 2 | 3 | 4 = 1): void {
    if (this.screen === 'title') {
      this.startGame();
    }
    this.setEclipseAtmosphere(1);
    this.launchBattle('eclipse_raid');
    this.showToast(
      chapter === 4
        ? 'Battle Started: Strike the Eclipse Titan Vanguard!'
        : `Battle Started: Ember Eclipse Chapter ${chapter} Corrupted Patrol!`,
    );
  }

  public setRulerCharacter(cfg: CharacterConfig): void {
    this.renderer.setRulerCharacter(cfg, this.buildCharacterLoadoutFromState());
  }

  public setSharedRealmVisitors(
    actors: Array<{ uid: string; name: string; x: number; z: number; yaw: number; character: CharacterConfig }>,
    selfUid: string,
  ): void {
    this.renderer.syncSharedRealmVisitors(actors, selfUid);
  }

  public getRulerPosition(): { x: number; z: number; yaw: number } {
    return this.renderer.getRulerPosition();
  }

  public enterSpectatorMode(snap: SpectateSnapshot): void {
    this.spectatingTarget = snap;
    this.selectedBuildingId = null;
    this.placementMode = null;
    this.movingBuildingId = null;
    this.battle = null;
    this.renderer.setViewMode('base');
    this.renderer.applyTerrainBiome((snap.terrainStyle as WorldCreatorConfig['terrainStyle']) || 'green_valley', (snap.season as SeasonType) || 'spring');
    this.screen = 'playing';
    document.body.dataset.state = 'playing';
    this.showToast(`Viewing ${snap.ownerName}'s empire`);
    this.emitHud();
  }

  public updateSpectatorSnapshot(snap: SpectateSnapshot): void {
    if (!this.spectatingTarget || this.spectatingTarget.worldId !== snap.worldId) return;
    this.spectatingTarget = snap;
  }

  public exitSpectatorMode(): void {
    this.spectatingTarget = null;
    this.renderer.applyTerrainBiome(this.state.worldConfig?.terrainStyle ?? 'green_valley', this.state.season);
    this.returnToHub();
  }

  public setBalanceOverrides(overrides: Partial<typeof this.balanceOverrides>): void {
    this.balanceOverrides = { ...this.balanceOverrides, ...overrides };
  }

  public applyExtraBuilderBoost(untilMs: number): void {
    this.state.extraBuilderBoostUntil = untilMs;
    saveGameState(this.state);
    this.emitHud();
  }

  public setEquippedCosmetics(eq: NonNullable<GameState['equippedCosmetics']>): void {
    this.state.equippedCosmetics = { ...(this.state.equippedCosmetics || { buildingSkin: null, banner: null, effect: null }), ...eq };
    if (!this.state.equippedCosmetics.mount) this.rulerMounted = false;
    this.renderer.setRulerCosmeticLoadout(this.buildCharacterLoadoutFromState());
    this.syncEquippedCompanionVisual();
    saveGameState(this.state);
    this.emitHud();
  }

  // ---- Creative Mode Tools ----
  public setCreativeActive(enabled: boolean): void {
    this.state.creativeEnabled = enabled;
    if (enabled) {
      this.state.resources = { food: 99999, wood: 99999, stone: 99999, gold: 99999 };
      this.state.monsterCores = Math.max(this.state.monsterCores, 99);
      this.showToast('Creative Mode enabled on this world (RP disabled).');
    } else {
      this.creativeBrush = 'none';
      this.creativePaused = false;
      this.creativeSpeed = 1;
      this.creativeTimeOverride = 'auto';
      this.renderer.setCreativeWeather('clear');
    }
    this.triggerSave(true);
    this.emitHud();
  }

  public creativeGrantResources(): void {
    if (!this.state.creativeEnabled) return;
    this.state.resources = { food: 99999, wood: 99999, stone: 99999, gold: 99999 };
    this.state.monsterCores = 99;
    soundEngine.playCollect();
    this.showToast('Vault refilled to 99,999 resources & 99 Monster Cores');
    this.emitHud();
  }

  public creativeInstantFinishAll(): void {
    if (!this.state.creativeEnabled) return;
    for (const b of this.state.buildings) {
      if (b.status === 'constructing' || b.status === 'upgrading') {
        completeBuildingTimer(b, this.state);
      }
    }
    soundEngine.playComplete();
    this.showToast('All active builds & upgrades completed instantly!');
    this.triggerSave(true);
    this.emitHud();
  }

  public creativeSpawnUnit(type: UnitType): void {
    if (!this.state.creativeEnabled) return;
    spawnTrainedUnit(this.state, type);
    soundEngine.playComplete();
    this.showToast(`Spawned ${UNITS[type].name}`);
    this.emitHud();
  }

  public creativeSpawnMonsterRaid(): void {
    if (!this.state.creativeEnabled) return;
    spawnRaidWave(this.state);
    soundEngine.playRaidHorn();
    this.showToast('Spawned Monster Raid wave!');
    this.emitHud();
  }

  public creativeSetSpeed(speed: number): void {
    this.creativeSpeed = speed;
    this.emitHud();
  }

  public creativeTogglePause(): void {
    this.creativePaused = !this.creativePaused;
    this.emitHud();
  }

  public creativeSetTimeMode(mode: CreativeTimeOverride): void {
    this.creativeTimeOverride = mode;
    this.emitHud();
  }

  public creativeSetWeather(weather: CreativeWeather): void {
    this.creativeWeather = weather;
    this.renderer.setCreativeWeather(weather);
    this.emitHud();
  }

  public creativeSetBrush(brush: CreativeBrushMode): void {
    this.creativeBrush = brush;
    if (brush !== 'none') {
      this.placementMode = null;
      this.movingBuildingId = null;
      this.showToast(`Terrain Brush: ${brush.toUpperCase()} — click terrain to sculpt`);
    }
    this.emitHud();
  }

  public creativeTakeSnapshot(): void {
    this.creativeSnapshotJson = JSON.stringify(this.state);
    soundEngine.playComplete();
    this.showToast('Creative snapshot saved for quick restore!');
    this.emitHud();
  }

  public creativeRestoreSnapshot(): void {
    if (!this.creativeSnapshotJson) return;
    const restored = JSON.parse(this.creativeSnapshotJson) as GameState;
    this.loadExternalState(restored, true);
    this.showToast('Restored Creative snapshot!');
  }

  public setPaused(paused: boolean): void {
    this.screen = paused ? 'paused' : 'playing';
    document.body.dataset.state = this.screen;
    this.emitHud();
  }

  public toggleWorldView(): void {
    if (this.battle) return;
    soundEngine.playClick();
    this.placementMode = null;
    this.movingBuildingId = null;
    this.selectedBuildingId = null;
    this.selectedWorldNode = null;
    this.showWarCouncil = false;
    this.renderer.updatePlacementPreview(false, null, 0, 0, false);

    const nextView: ViewMode = this.renderer.getViewMode() === 'world' ? 'base' : 'world';
    this.renderer.setViewMode(nextView);
    this.emitHud();
  }

  public setViewMode(mode: 'base' | 'world'): void {
    if (this.battle) return;
    soundEngine.playClick();
    this.placementMode = null;
    this.movingBuildingId = null;
    this.selectedBuildingId = null;
    this.selectedWorldNode = null;
    this.showWarCouncil = false;
    this.renderer.updatePlacementPreview(false, null, 0, 0, false);
    this.renderer.setViewMode(mode);
    this.emitHud();
  }

  public selectWorldNode(nodeId: WorldNodeId | null): void {
    soundEngine.playClick();
    this.selectedWorldNode = nodeId;
    if (nodeId && this.renderer.getViewMode() === 'world') {
      const node = WORLD_NODES[nodeId];
      const pos = mapTileToWorld(node.col, node.row);
      this.renderer.camDesiredTarget.set(pos.x, 0, pos.z);
    }
    this.emitHud();
  }

  public scoutWorldNode(nodeId: WorldNodeId): void {
    const res = startScoutMission(this.state, nodeId);
    if (res.ok) {
      soundEngine.playClick();
      this.showToast(`Scout dispatched toward ${WORLD_NODES[nodeId].name}!`);
      saveGameState(this.state);
    } else if (res.error) {
      soundEngine.playClick();
      this.showToast(res.error);
    }
    this.emitHud();
  }

  public lootRuins(nodeId: WorldNodeId): void {
    const res = collectRuinsLoot(this.state, nodeId);
    if (res.ok) {
      soundEngine.playCollect();
      this.showToast(`Ruins looted: ${res.summary}`);
      saveGameState(this.state);
    } else {
      soundEngine.playClick();
    }
    this.emitHud();
  }

  public marchArmyToNode(nodeId: WorldNodeId, viaBypass = false): void {
    const res = startArmyMarch(this.state, nodeId, viaBypass);
    if (res.ok) {
      soundEngine.playRaidHorn();
      this.showWarCouncil = false;
      const targetName = WORLD_NODES[this.state.world.armyMarch!.targetNodeId].name;
      this.showToast(`Army marching toward ${targetName}!`);
      saveGameState(this.state);
    } else if (res.error) {
      soundEngine.playClick();
      this.showToast(res.error);
    }
    this.emitHud();
  }

  public openWarCouncil(target?: 'ironhold' | 'sunreach'): void {
    const resolved =
      target ??
      (this.state.world.sunreachScouted && !this.state.world.sunreachConquered ? 'sunreach' : 'ironhold');
    if (resolved === 'ironhold' && !this.state.world.ironholdScouted) {
      this.showToast('Scout Ironhold first to reveal its defenses!');
      return;
    }
    if (resolved === 'sunreach' && !this.state.world.sunreachScouted) {
      this.showToast('Scout Sunreach first to reveal its traps and weak points!');
      return;
    }
    soundEngine.playClick();
    this.activeWarCouncilTarget = resolved;
    if (resolved === 'sunreach' && (this.state.world.sabotageTarget === 'granary' || this.state.world.sabotageTarget === 'powder_store')) {
      this.state.world.sabotageTarget = 'water_cistern';
    } else if (resolved === 'ironhold' && (this.state.world.sabotageTarget === 'water_cistern' || this.state.world.sabotageTarget === 'armoury')) {
      this.state.world.sabotageTarget = 'powder_store';
    }
    this.showWarCouncil = true;
    this.emitHud();
  }

  public closeWarCouncil(): void {
    soundEngine.playClick();
    this.showWarCouncil = false;
    this.emitHud();
  }

  public selectStrategy(strategy: GameState['world']['selectedStrategy']): void {
    soundEngine.playClick();
    this.state.world.selectedStrategy = strategy;
    saveGameState(this.state);
    this.emitHud();
  }

  public setSabotageTarget(target: GameState['world']['sabotageTarget']): void {
    soundEngine.playClick();
    this.state.world.sabotageTarget = target;
    saveGameState(this.state);
    this.emitHud();
  }

  public beginStarveBlockade(): void {
    const res = startStarveBlockade(this.state);
    if (res.ok) {
      soundEngine.playClick();
      this.showWarCouncil = false;
      this.showToast('Supply roads cut! Blockade in progress...');
      saveGameState(this.state);
    } else if (res.error) {
      this.showToast(res.error);
    }
    this.emitHud();
  }

  public setBattleDeployType(type: UnitType): void {
    soundEngine.playClick();
    this.battleDeployType = type;
    this.battleInteractionMode = 'deploy';
    this.emitHud();
  }

  public selectBattleHero(heroId: HeroId): void {
    if (!this.battle || this.battle.phase !== 'fighting') return;
    const h = this.battle.heroes.find((item) => item.id === heroId && !item.fallen);
    if (!h) {
      this.showToast('Hero is currently resting');
      return;
    }
    soundEngine.playClick();
    this.battle.selectedHeroId = heroId;
    this.battleInteractionMode = 'hero';
    this.emitHud();
  }

  public selectDeployMode(): void {
    soundEngine.playClick();
    this.battleInteractionMode = 'deploy';
    this.emitHud();
  }

  public activateBattleHeroAbility(heroId: HeroId): void {
    if (!this.battle) return;
    const res = activateHeroAbility(this.battle, heroId);
    if (res.ok) {
      soundEngine.playHeroAbility(heroId);
      const hero = this.battle.heroes.find((h) => h.id === heroId);
      if (hero) {
        const abKind = getHeroDef(heroId)?.abilities[0].kind ?? (heroId === 'emberseer' ? 'fire' : 'shield');
        const label = HEROES[heroId].abilityName.toUpperCase() + '!';
        if (abKind === 'shield') {
          this.renderer.spawnBurst(hero.x, 1.2, hero.z, 26, 0x61b2ff, 4.2, 0.85, 0.25, 3);
          this.addFloatingText(hero.x, 2.8, hero.z, label, '#82ccff');
        } else if (abKind === 'heal') {
          this.renderer.spawnBurst(hero.x, 1.2, hero.z, 28, 0x6ee88a, 4.4, 0.9, 0.25, 3);
          this.addFloatingText(hero.x, 2.8, hero.z, label, '#9ff2b8');
        } else {
          const bz = this.battle.burningZones[this.battle.burningZones.length - 1];
          const tx = bz ? bz.x : hero.x;
          const tz = bz ? bz.z : hero.z - 3;
          const col = abKind === 'frost' ? 0x7adfff : abKind === 'stealth' ? 0xb366ff : 0xff621a;
          this.renderer.spawnBurst(tx, 1.1, tz, 36, col, 5.5, 1.0, 0.32, 4);
          this.renderer.addShake(0.65);
          this.addFloatingText(tx, 3.0, tz, label, '#ffd06b');
        }
      }
      this.emitHud();
    } else if (res.error) {
      soundEngine.playClick();
      this.showToast(res.error);
    }
  }

  public callAllianceStrike(): void {
    if (!this.battle) return;
    const res = triggerAllianceStrikeInBattle(this.state, this.battle);
    if (res.ok) {
      soundEngine.playVictory();
      this.renderer.spawnBurst(0, 1.4, 16, 28, 0x5ab0ff, 4.2, 0.9, 0.26, 4);
      this.addFloatingText(0, 3.2, 16, 'Ironhold Allies Arrived!', '#8ed0ff');
      this.showToast('Ironhold sent 4 Shieldmen to reinforce your assault!');
    } else if (res.error) {
      soundEngine.playClick();
      this.showToast(res.error);
    }
    this.emitHud();
  }

  public collectTributeChest(): void {
    const res = collectVassalTributeChest(this.state);
    if (res.ok) {
      soundEngine.playTributeCollect();
      const pos = this.renderer.getTributeChestWorldPos(this.state);
      this.renderer.spawnBurst(pos.x, 1.1, pos.z, 22, 0xf7cf4f, 3.6, 0.85, 0.24, 3);
      const parts: string[] = [];
      if (res.collected.gold > 0) parts.push(`+${res.collected.gold} Gold`);
      if (res.collected.food > 0) parts.push(`+${res.collected.food} Food`);
      if (res.collected.stone > 0) parts.push(`+${res.collected.stone} Stone`);
      if (res.collected.wood > 0) parts.push(`+${res.collected.wood} Wood`);
      this.addFloatingText(pos.x, 2.6, pos.z, parts.join(' '), '#ffe478');
      this.showToast(`Tribute Collected: ${parts.join(', ')}`);
      saveGameState(this.state);
    } else if (res.error) {
      soundEngine.playClick();
      this.showToast(res.error);
    }
    this.emitHud();
  }

  public sendVassalGiftAction(vassalId: VassalId): void {
    const res = sendVassalGift(this.state, vassalId);
    if (res.ok) {
      soundEngine.playComplete();
      this.showToast(`Sent Royal Gift to ${VASSALS_CONFIG[vassalId].name} (+${VASSALS_CONFIG[vassalId].giftLoyaltyGain} Loyalty)!`);
      saveGameState(this.state);
    } else if (res.error) {
      soundEngine.playClick();
      this.showToast(res.error);
    }
    this.emitHud();
  }

  public launchVassalDefense(vassalId: VassalId): void {
    const v = this.state.world.vassals[vassalId];
    if (!v || !v.conquered || v.rebelled || !v.monsterThreat.active) {
      this.showToast('No active monster attack on that vassal');
      return;
    }
    const target = vassalId === 'ironhold' ? 'defend_ironhold' : 'defend_sunreach';
    this.launchBattle(target);
  }

  public unlockOrUpgradeHeroAction(heroId: HeroId): void {
    const wasUnlocked = this.state.heroes[heroId].unlocked;
    const res = unlockOrUpgradeHero(this.state, heroId);
    if (res.ok) {
      soundEngine.playHeroAbility(heroId);
      const lvl = this.state.heroes[heroId].level;
      this.showToast(
        wasUnlocked
          ? `${HEROES[heroId].name} upgraded to Level ${lvl}!`
          : `${HEROES[heroId].name} summoned to your Kingdom!`,
      );
      saveGameState(this.state);
    } else if (res.error) {
      soundEngine.playClick();
      this.showToast(res.error);
    }
    this.emitHud();
  }

  public upgradeBlacksmithAction(techId: keyof BlacksmithLevels): void {
    const res = upgradeBlacksmithTech(this.state, techId);
    if (res.ok) {
      soundEngine.playComplete();
      this.showToast(`${BLACKSMITH_UPGRADES.find((t) => t.id === techId)?.name} forged to Tier ${this.state.blacksmith[techId]}!`);
      saveGameState(this.state);
    } else if (res.error) {
      soundEngine.playClick();
      this.showToast(res.error);
    }
    this.emitHud();
  }

  public tradeMarketAction(from: ResourceType, to: ResourceType, amountIn: number): void {
    const res = tradeMarketResource(this.state, from, to, amountIn);
    if (res.ok && res.received) {
      soundEngine.playCollect();
      this.showToast(`Traded ${res.received * 2} ${from} for +${res.received} ${to}`);
      saveGameState(this.state);
    } else if (res.error) {
      soundEngine.playClick();
      this.showToast(res.error);
    }
    this.emitHud();
  }

  public retreatBattle(): void {
    if (!this.battle || this.battle.phase !== 'fighting') return;
    soundEngine.playClick();
    this.battle.phase = 'defeat';
    resolveBattleOutcome(this.state, this.battle);
    this.triggerSave(true);
    this.onBattleFinished?.({
      target: this.battle.target,
      victory: false,
      durationSec: Math.max(1, Math.round(this.elapsed - this.battleStartElapsed)),
      isCreative: Boolean(this.state.creativeEnabled || this.state.worldConfig?.isCreative),
    });
    this.emitHud();
  }

  public finishBattleOverlay(): void {
    soundEngine.playClick();
    const wasDefense =
      this.battle?.target === 'defend_ironhold' || this.battle?.target === 'defend_sunreach';
    this.battle = null;
    this.battleDeployType = null;
    this.battleInteractionMode = 'deploy';
    this.renderer.setViewMode(wasDefense ? 'base' : 'world');
    this.emitHud();
  }

  public enterPlacementMode(type: BuildingType): void {
    soundEngine.playClick();
    this.movingBuildingId = null;
    this.selectedBuildingId = null;
    this.placementMode = this.placementMode === type ? null : type;
    const gSize = getGridSize(this.state);
    if (this.placementMode) {
      const th = getTownHall(this.state);
      const size = BUILDINGS[this.placementMode].size;
      const gx = THREE.MathUtils.clamp(th.gx + 4, 0, gSize - size);
      const gz = THREE.MathUtils.clamp(th.gz, 0, gSize - size);
      const check = canPlaceBuilding(this.state, this.placementMode, gx, gz);
      this.hoverTile = { gx, gz, valid: check.ok };
      this.renderer.updatePlacementPreview(true, this.placementMode, gx, gz, check.ok, gSize);
    } else {
      this.renderer.updatePlacementPreview(false, null, 0, 0, false, gSize);
    }
    this.emitHud();
  }

  public startMoveBuilding(buildingId: string): void {
    soundEngine.playClick();
    this.placementMode = null;
    this.movingBuildingId = buildingId;
    const b = this.state.buildings.find((item) => item.id === buildingId);
    if (b) {
      this.renderer.updatePlacementPreview(true, b.type, b.gx, b.gz, true, getGridSize(this.state));
    }
    this.emitHud();
  }

  public cancelPlacementOrMove(): void {
    soundEngine.playClick();
    this.placementMode = null;
    this.movingBuildingId = null;
    this.renderer.updatePlacementPreview(false, null, 0, 0, false, getGridSize(this.state));
    this.emitHud();
  }

  public selectBuilding(buildingId: string | null): void {
    soundEngine.playClick();
    this.selectedBuildingId = buildingId;
    this.emitHud();
  }

  public upgradeSelectedOrById(buildingId: string): void {
    const res = upgradeBuilding(this.state, buildingId);
    if (res.ok) {
      soundEngine.playBuild();
      saveGameState(this.state);
    } else if (res.error) {
      soundEngine.playClick();
      this.showToast(res.error);
    }
    this.emitHud();
  }

  public empowerSelectedWithCore(buildingId: string): void {
    const res = empowerBuildingWithCore(this.state, buildingId);
    if (res.ok) {
      soundEngine.playComplete();
      const b = this.state.buildings.find((item) => item.id === buildingId);
      if (b) {
        const c = gridToWorldCenter(b.gx, b.gz, BUILDINGS[b.type].size, getGridSize(this.state));
        this.renderer.spawnBurst(c.x, 1.4, c.z, 22, 0x3bd8c5, 3.8, 0.9, 0.25, 4);
      }
      this.showToast('Monster Core infused! +25% Max HP');
      saveGameState(this.state);
    } else if (res.error) {
      soundEngine.playClick();
      this.showToast(res.error);
    }
    this.emitHud();
  }

  public speedUpById(buildingId: string): void {
    const b = this.state.buildings.find((item) => item.id === buildingId);
    const wasExpanded = this.state.castleExpanded;
    if (b && speedUpBuilding(this.state, buildingId)) {
      const gSize = getGridSize(this.state);
      const c = gridToWorldCenter(b.gx, b.gz, BUILDINGS[b.type].size, gSize);
      const displayName = getBuildingDisplayName(b.type, b.level);
      if (!wasExpanded && this.state.castleExpanded) {
        soundEngine.playVictory();
        this.renderer.spawnBurst(c.x, 1.8, c.z, 36, 0xf7c948, 5.2, 1.2, 0.3, 4);
        this.showToast('Castle Complete! Kingdom title & 40×40 base unlocked!');
      } else {
        soundEngine.playComplete();
        this.renderer.spawnBurst(c.x, 1.2, c.z, 22, 0xf7c948, 3.8, 0.9, 0.25, 4);
      }
      this.addFloatingText(c.x, 2.5, c.z, `${displayName} Lv ${b.level}!`, '#f7d374');
      saveGameState(this.state);
    }
    this.emitHud();
  }

  public repairById(buildingId: string): void {
    if (repairRubbleBuilding(this.state, buildingId).ok) {
      soundEngine.playComplete();
      saveGameState(this.state);
    }
    this.emitHud();
  }

  public collectBuilding(buildingId: string): void {
    const b = this.state.buildings.find((item) => item.id === buildingId);
    if (!b) return;
    const res = collectFromBuilding(this.state, buildingId);
    if (res.collected > 0 && res.resource) {
      soundEngine.playCollect();
      const c = gridToWorldCenter(b.gx, b.gz, BUILDINGS[b.type].size, getGridSize(this.state));
      this.renderer.spawnBurst(c.x, 1.2, c.z, 10, 0xffe27a, 2.2, 0.65, 0.18, 2);
      const label = res.resource.charAt(0).toUpperCase() + res.resource.slice(1);
      this.addFloatingText(c.x, 2.4, c.z, `+${res.collected} ${label}`, '#9df29d');
      this.onGameplayActivity?.('collect');
      saveGameState(this.state);
    } else if (res.storageFull) {
      soundEngine.playClick();
      this.showToast('Storage Full! Build or upgrade a Storehouse.');
    }
    this.emitHud();
  }

  public trainUnit(unitType: UnitType): void {
    const res = queueUnitTraining(this.state, unitType);
    if (res.ok) {
      soundEngine.playClick();
      saveGameState(this.state);
    } else if (res.error) {
      soundEngine.playClick();
      this.showToast(res.error);
    }
    this.emitHud();
  }

  public setFormation(formation: FormationId): void {
    soundEngine.playClick();
    setArmyFormation(this.state, formation);
    saveGameState(this.state);
    this.emitHud();
  }

  public savePreset(name: string): void {
    soundEngine.playClick();
    saveArmyPreset(this.state, name);
    saveGameState(this.state);
    this.showToast(`Saved army preset "${name || 'Army'}"`);
    this.emitHud();
  }

  public removePreset(presetId: string): void {
    soundEngine.playClick();
    deleteArmyPreset(this.state, presetId);
    saveGameState(this.state);
    this.emitHud();
  }

  public upgradeFamily(family: UnitCategory8): void {
    const res = upgradeUnitFamily(this.state, family);
    if (res.ok) {
      soundEngine.playBuild();
      this.showToast(`${family.toUpperCase()} upgraded to Tier ${res.tier}!`);
      saveGameState(this.state);
    } else if (res.error) {
      soundEngine.playClick();
      this.showToast(res.error);
    }
    this.emitHud();
  }

  public cancelQueuedBuild(queueId: string): void {
    soundEngine.playClick();
    if (cancelQueuedBuilding(this.state, queueId)) {
      saveGameState(this.state);
      this.showToast('Cancelled queued construction');
    }
    this.emitHud();
  }

  public saveCastleDesign(design: GameState['castleDesign']): void {
    this.state.castleDesign = design;
    getHappinessBreakdown(this.state);
    saveGameState(this.state);
    this.showToast('Castle blueprint updated & happiness recalculated!');
    this.emitHud();
  }

  public getGameState(): GameState {
    return this.state;
  }

  public dismissTutorial(): void {
    soundEngine.playClick();
    this.state.tutorialDismissed = true;
    saveGameState(this.state);
    this.emitHud();
  }

  public replayTutorial(): void {
    soundEngine.playClick();
    this.state.tutorialDismissed = false;
    saveGameState(this.state);
    this.emitHud();
  }

  public setQuality(quality: GraphicsQuality): void {
    soundEngine.playClick();
    this.qualitySetting = quality;
    saveQualitySetting(quality);
    this.renderer.applyQuality(quality);
    this.emitHud();
  }

  public setBrightness(val: number): void {
    this.brightnessSetting = THREE.MathUtils.clamp(val, 0.75, 1.5);
    saveBrightnessSetting(this.brightnessSetting);
    this.renderer.setBrightness(this.brightnessSetting);
    this.emitHud();
  }

  public setClarityMode(enabled: boolean): void {
    soundEngine.playClick();
    this.clarityMode = enabled;
    saveClarityMode(enabled);
    this.renderer.setClarityMode(enabled);
    this.emitHud();
  }

  public panCameraTo(x: number, z: number): void {
    this.cameraFollow = false;
    this.renderer.cameraFollowEnabled = false;
    this.renderer.panCameraTo(x, z);
    this.emitHud();
  }

  public setSeason(season: SeasonType): void {
    soundEngine.playClick();
    this.state.season = season;
    this.renderer.applySeason(season);
    saveGameState(this.state);
    this.emitHud();
  }

  public toggleMute(): void {
    soundEngine.toggleMute();
    this.emitHud();
  }

  public resetGame(): void {
    soundEngine.playClick();
    this.state = resetSavedGame();
    this.selectedBuildingId = null;
    this.placementMode = null;
    this.movingBuildingId = null;
    this.selectedWorldNode = null;
    this.showWarCouncil = false;
    this.activeWarCouncilTarget = 'ironhold';
    this.battle = null;
    this.battleDeployType = null;
    this.battleInteractionMode = 'deploy';
    this.floatingEvents = [];
    this.renderer.setViewMode('base');
    this.renderer.applySeason(this.state.season);
    this.renderer.updatePlacementPreview(false, null, 0, 0, false, getGridSize(this.state));
    this.renderer.camDesiredTarget.set(0, 0, 0);
    this.showToast('Empire reset to Hamlet');
    this.emitHud();
  }

  public discoverCodexEntryAction(entryId: string): void {
    if (discoverCodexEntry(this.state, entryId)) {
      saveGameState(this.state);
      this.emitHud();
    }
  }

  public claimCodexTabAction(tabId: CodexTabId): boolean {
    const ok = claimCodexTabRewardLocal(this.state, tabId);
    if (ok) {
      soundEngine.playComplete();
      saveGameState(this.state);
      this.emitHud();
    }
    return ok;
  }

  public startResearchAction(techId: string): { ok: boolean; error?: string } {
    const res = startResearchTech(this.state, techId);
    if (res.ok) {
      soundEngine.playClick();
      const def = RESEARCH_TREE.find((t) => t.id === techId);
      this.showToast(`Started researching ${def?.name ?? techId}`);
      saveGameState(this.state);
      this.emitHud();
    } else if (res.error) {
      this.showToast(res.error);
    }
    return res;
  }

  public dispatchCaravanAction(routeId: TradeRouteId, escorted: boolean): { ok: boolean; error?: string } {
    const res = dispatchTradeCaravan(this.state, routeId, escorted);
    if (res.ok) {
      soundEngine.playClick();
      this.showToast(escorted ? 'Escorted caravan departed!' : 'Caravan departed along the trade road!');
      saveGameState(this.state);
      this.emitHud();
    } else if (res.error) {
      this.showToast(res.error);
    }
    return res;
  }

  public diplomacyAction(
    factionId: DiplomaticFactionId,
    action: 'gift' | 'peace' | 'trade_pact' | 'joint_attack',
  ): { ok: boolean; error?: string; message?: string } {
    const res = performDiplomacyAction(this.state, factionId, action);
    if (res.ok) {
      soundEngine.playComplete();
      if (res.message) this.showToast(res.message);
      saveGameState(this.state);
      this.emitHud();
    } else if (res.error) {
      this.showToast(res.error);
    }
    return res;
  }

  public startExpeditionAction(expeditionId: string): { ok: boolean; error?: string } {
    const res = startTimedExpedition(this.state, expeditionId);
    if (res.ok) {
      soundEngine.playRaidHorn();
      const def = EXPEDITIONS.find((e) => e.id === expeditionId);
      this.showToast(`Expedition dispatched: ${def?.name ?? expeditionId}!`);
      saveGameState(this.state);
      this.emitHud();
    } else if (res.error) {
      this.showToast(res.error);
    }
    return res;
  }

  public collectTreasureAction(): void {
    const res = collectTreasureSpot(this.state);
    if (res.ok) {
      soundEngine.playVictory();
      this.showToast(`Treasure Unearthed! +${res.gold} Gold & +${res.cores} Monster Core!`);
      saveGameState(this.state);
      this.emitHud();
    }
  }

  private emitHud(): void {
    syncCodexDiscoveriesFromState(this.state);
    const storageCap = getStorageCap(this.state);
    const thLevel = getTownHallLevel(this.state);
    const gSize = getGridSize(this.state);
    const viewMode = this.renderer.getViewMode();

    const counts = new Map<UnitType, number>();
    for (const u of this.state.units) {
      counts.set(u.type, (counts.get(u.type) ?? 0) + 1);
    }
    const unitSummary: Array<{ type: UnitType; count: number }> = (Object.keys(UNITS) as UnitType[])
      .map((t) => ({ type: t, count: counts.get(t) ?? 0 }))
      .filter((x) => x.count > 0);

    const producerOverlays: ProducerOverlay[] = [];
    const buildingLabels: BuildingLabelOverlay[] = [];
    let tributeChestOverlay: TributeChestOverlay | null = null;
    const pendingTribute = getPendingTributeTotal(this.state);
    const pendingTotal = pendingTribute.gold + pendingTribute.food + pendingTribute.stone + pendingTribute.wood;

    if (this.screen === 'playing' && viewMode === 'base') {
      const showLabels = !this.photoModeActive && this.renderer.camDistance <= 52;
      for (const b of this.state.buildings) {
        const cfg = BUILDINGS[b.type];
        const c = gridToWorldCenter(b.gx, b.gz, cfg.size, gSize);

        if (showLabels && b.type !== 'wall' && b.status !== 'rubble') {
          const distToCam = Math.hypot(c.x - this.renderer.camTarget.x, c.z - this.renderer.camTarget.z);
          if (distToCam <= 34) {
            const heightOffset = b.type === 'town_hall' ? 4.3 : b.type === 'watch_tower' || b.type === 'fire_tower' ? 4.0 : 2.9;
            const lProj = this.renderer.projectToScreen(c.x, heightOffset, c.z);
            if (lProj.visible && lProj.x > 60 && lProj.x < window.innerWidth - 60 && lProj.y > 55 && lProj.y < window.innerHeight - 85) {
              const isConstr = b.status === 'constructing' || b.status === 'upgrading';
              const pct = isConstr && b.timerTotal > 0 ? Math.min(99, Math.round((1 - b.timerRemaining / b.timerTotal) * 100)) : 100;
              buildingLabels.push({
                id: b.id,
                type: b.type,
                name: getBuildingDisplayName(b.type, b.level),
                level: b.level,
                screenX: lProj.x,
                screenY: lProj.y,
                isUnderConstruction: isConstr,
                progressPct: pct,
              });
            }
          }
        }

        if (!cfg.produces || !cfg.bufferCap || b.status !== 'active') continue;
        const bufCap = cfg.bufferCap[Math.min(2, b.level - 1)];
        const amount = Math.floor(b.storedResource);
        const isBufferFull = b.storedResource >= bufCap - 0.5;
        const isStorageFull = this.state.resources[cfg.produces] >= storageCap;
        if (amount >= 5 || isBufferFull) {
          const proj = this.renderer.projectToScreen(c.x, 2.5, c.z);
          if (proj.visible) {
            producerOverlays.push({
              id: b.id,
              screenX: proj.x,
              screenY: proj.y,
              resource: cfg.produces,
              amount,
              isBufferFull,
              isStorageFull,
            });
          }
        }
      }

      if (pendingTotal > 0) {
        const chestPos = this.renderer.getTributeChestWorldPos(this.state);
        const proj = this.renderer.projectToScreen(chestPos.x, 1.4, chestPos.z);
        if (proj.visible) {
          tributeChestOverlay = {
            screenX: proj.x,
            screenY: proj.y,
            gold: Math.floor(pendingTribute.gold),
            total: Math.floor(pendingTotal),
          };
        }
      }
    }

    const floatingTexts: FloatingScreenText[] = [];
    for (const fe of this.floatingEvents) {
      const p = this.renderer.projectToScreen(fe.x, fe.y + fe.age * 1.4, fe.z);
      if (p.visible) {
        floatingTexts.push({
          id: fe.id,
          screenX: p.x,
          screenY: p.y,
          text: fe.text,
          color: fe.color,
          opacity: Math.max(0, 1 - fe.age / fe.duration),
        });
      }
    }

    this.onHudUpdate({
      screen: this.screen,
      viewMode,
      hasSave: hasSavedGame(),
      worldId: this.state.worldId || 'world_default',
      worldConfig: this.state.worldConfig || DEFAULT_WORLD_CONFIG,
      playTimeSeconds: this.state.playTimeSeconds ?? 0,
      lastSavedAt: this.lastSavedAt,
      creativeEnabled: Boolean(this.state.creativeEnabled || this.state.worldConfig?.isCreative),
      creativeSpeed: this.creativeSpeed,
      creativePaused: this.creativePaused,
      creativeTimeOverride: this.creativeTimeOverride,
      creativeWeather: this.creativeWeather,
      creativeBrush: this.creativeBrush,
      creativeHasSnapshot: Boolean(this.creativeSnapshotJson),
      spectatingTarget: this.spectatingTarget,
      resources: { ...this.state.resources },
      monsterCores: this.state.monsterCores,
      season: this.state.season,
      storageCap,
      popUsed: getUsedPopulation(this.state),
      popCap: getPopulationCap(this.state),
      armyCount: getArmyCount(this.state),
      armyCap: getArmyCap(this.state),
      busyBuilders: getBusyBuilders(this.state),
      maxBuilders: getMaxBuilders(this.state),
      townHallLevel: thLevel,
      empireTitle: getEmpireTitle(thLevel),
      gridSize: gSize,
      castleExpanded: this.state.castleExpanded,
      timeOfDay: this.state.timeOfDay,
      objective: getCurrentObjective(this.state),
      tutorialDismissed: this.state.tutorialDismissed,
      buildings: this.state.buildings.map((b) => ({ ...b })),
      units: unitSummary,
      trainingQueue: this.state.trainingQueue.map((q) => ({ ...q })),
      heroes: Object.fromEntries(
        Object.keys(HEROES).map((id) => [
          id,
          { ...(this.state.heroes[id] ?? { unlocked: false, level: 1, restRemaining: 0 }) },
        ]),
      ) as Record<HeroId, HeroState>,
      blacksmith: { ...this.state.blacksmith },
      raid: { ...this.state.raid },
      raidsSurvived: this.state.raidsSurvived,
      selectedBuilding: this.state.buildings.find((b) => b.id === this.selectedBuildingId) ?? null,
      placementMode: this.placementMode,
      movingBuildingId: this.movingBuildingId,
      world: {
        ...this.state.world,
        fog: this.state.world.fog,
        lootedRuins: [...this.state.world.lootedRuins],
        clearedLairs: [...this.state.world.clearedLairs],
        scoutMission: this.state.world.scoutMission ? { ...this.state.world.scoutMission } : null,
        armyMarch: this.state.world.armyMarch ? { ...this.state.world.armyMarch } : null,
        vassals: {
          ironhold: {
            ...this.state.world.vassals.ironhold,
            pendingTribute: { ...this.state.world.vassals.ironhold.pendingTribute },
            monsterThreat: { ...this.state.world.vassals.ironhold.monsterThreat },
          },
          sunreach: {
            ...this.state.world.vassals.sunreach,
            pendingTribute: { ...this.state.world.vassals.sunreach.pendingTribute },
            monsterThreat: { ...this.state.world.vassals.sunreach.monsterThreat },
          },
        },
      },
      pendingTribute,
      tributeChestOverlay,
      selectedWorldNode: this.selectedWorldNode,
      showWarCouncil: this.showWarCouncil,
      activeWarCouncilTarget: this.activeWarCouncilTarget,
      battle: this.battle
        ? {
            ...this.battle,
            reserveRoster: [...this.battle.reserveRoster],
            deployedUnits: [...this.battle.deployedUnits],
            heroes: this.battle.heroes.map((h) => ({ ...h })),
            structures: [...this.battle.structures],
            defenders: [...this.battle.defenders],
            traps: [...this.battle.traps],
            burningZones: [...this.battle.burningZones],
          }
        : null,
      battleDeployType: this.battleDeployType,
      battleInteractionMode: this.battleInteractionMode,
      qualitySetting: this.qualitySetting,
      resolvedQuality: this.renderer.getResolvedQuality(),
      brightness: this.brightnessSetting,
      clarityMode: this.clarityMode,
      muted: soundEngine.isMuted(),
      producerOverlays,
      buildingLabels: buildingLabels.slice(0, 14),
      floatingTexts,
      rulerPos: { x: this.rulerX, z: this.rulerZ },
      camTarget: { x: this.renderer.camTarget.x, z: this.renderer.camTarget.z },
      toastMessage: this.toastMessage,
      cameraFollow: this.cameraFollow,
      rulerMounted: this.rulerMounted,
      hasEquippedMount: Boolean(this.state.equippedCosmetics?.mount),
      equippedCompanion: this.state.equippedCosmetics?.companion
        ? (this.state.equippedCosmetics.companion.includes('eagle')
            ? 'eagle'
            : this.state.equippedCosmetics.companion.includes('fox')
              ? 'fox'
              : this.state.equippedCosmetics.companion.includes('dragon')
                ? 'baby_dragon'
                : this.state.equippedCosmetics.companion.includes('owl')
                  ? 'owl'
                  : this.state.equippedCosmetics.companion.includes('golem')
                    ? 'golem'
                    : 'wolf_pup')
        : null,
      activeEmote: this.rulerEmote?.kind ?? null,
      nearestInteraction:
        this.screen === 'playing' && viewMode === 'base'
          ? findNearestWorldInteraction(
              this.rulerX,
              this.rulerZ,
              this.state.buildings,
              this.interactiveProps,
              this.roamingAnimals,
              gSize,
              Boolean(this.state.equippedCosmetics?.companion),
              Boolean(this.state.equippedCosmetics?.mount),
            )
          : null,
      photoModeActive: this.photoModeActive,
      photoTimeOverride: this.photoTimeOverride,
      discoveredCodex: [...(this.state.discoveredCodex ?? [])],
      claimedCodexTabs: [...(this.state.claimedCodexTabs ?? [])],
      libraryLevel: getLibraryLevel(this.state),
      research: this.state.research
        ? {
            completed: [...this.state.research.completed],
            active: this.state.research.active ? { ...this.state.research.active } : null,
          }
        : { completed: [], active: null },
      researchBonuses: getResearchBonuses(this.state),
      caravans: this.state.caravans
        ? {
            active: this.state.caravans.active.map((c) => ({ ...c })),
            log: this.state.caravans.log.map((l) => ({ ...l })),
          }
        : { active: [], log: [] },
      diplomacy: this.state.diplomacy
        ? {
            factions: {
              ironhold: { ...this.state.diplomacy.factions.ironhold },
              sunreach: { ...this.state.diplomacy.factions.sunreach },
              frostspire: { ...this.state.diplomacy.factions.frostspire },
            },
          }
        : {
            factions: {
              ironhold: { relation: 34, peaceUntilMs: 0, tradePactUntilMs: 0, lastGiftAtMs: 0, jointAttackUntilMs: 0 },
              sunreach: { relation: 40, peaceUntilMs: 0, tradePactUntilMs: 0, lastGiftAtMs: 0, jointAttackUntilMs: 0 },
              frostspire: { relation: 48, peaceUntilMs: 0, tradePactUntilMs: 0, lastGiftAtMs: 0, jointAttackUntilMs: 0 },
            },
          },
      weather: this.state.weather
        ? { ...this.state.weather, ignitedBuildingIds: [...this.state.weather.ignitedBuildingIds] }
        : {
            current: 'clear',
            remaining: WEATHER_EVENTS.clear.durationSec,
            next: 'bountiful_harvest',
            rotationIndex: 0,
            ignitedBuildingIds: [],
            droughtActive: false,
            floodActive: false,
          },
      expeditions: this.state.expeditions
        ? {
            active: this.state.expeditions.active ? { ...this.state.expeditions.active } : null,
            treasureSpot: this.state.expeditions.treasureSpot ? { ...this.state.expeditions.treasureSpot } : null,
            completedCount: this.state.expeditions.completedCount ?? 0,
          }
        : { active: null, treasureSpot: null, completedCount: 0 },
      happiness: getHappinessBreakdown(this.state),
      formation: this.state.formation ?? 'line',
      armyPresets: (this.state.armyPresets ?? []).map((p) => ({ ...p, counts: { ...p.counts } })),
      buildQueue: (this.state.buildQueue ?? []).map((q) => ({ ...q })),
      unitUpgrades: { ...(this.state.unitUpgrades ?? {}) },
      castleDesign: this.state.castleDesign,
      activePolicyId: this.state.activePolicyId,
      campaignChapter: this.state.campaignChapter ?? 1,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.cleanupListeners();
    this.renderer.dispose();
  }
}
