import * as THREE from 'three';
import {
  AnimalMapDot,
  GraphicsQuality,
  InteractPrompt,
  InteractType,
  PlayerSnapshot,
} from '../game/gameState';
import {
  ANIMAL_SPAWNS,
  AnimalKind,
  AnimalSpawn,
  CAIRN_SITES,
  CAMPFIRES,
  CLOCKWORK_SWITCHES,
  COLLIDERS,
  HUNTING_TOOLS,
  ILLUSORY_WALLS,
  LORE_NOTES,
  MEDICINE_META,
  PIRANHA_SPAWNS,
  RELICS,
  RESONANCE_BELLS,
  SHARDS,
  ToolKind,
  WATER_SPRINGS,
  WORLD_CONSTANTS,
  WORLD_HERBS,
  bearingAngle,
  isNearWaterEdge,
  sampleHeight,
  sampleWalkableHeight,
} from '../game/worldData';
import {
  LEVELS_CATALOG,
  MAJOR_NPCS,
  PRISONERS_CATALOG,
} from '../game/catalogs/worldContent';
import { CELESTIAL_META, CelestialId } from '../game/worldClimate';
import { SpatialHashGrid } from './spatialGrid';
import {
  BEAM_FRAG,
  BEAM_VERT,
  PARTICLE_FRAG,
  PARTICLE_VERT,
  SKY_FRAG,
  SKY_VERT,
  SOLID_FRAG,
  SOLID_VERT,
  TERRAIN_FRAG,
  TERRAIN_VERT,
  WATER_FRAG,
  WATER_VERT,
} from './shaders';
import {
  buildBeamGeometry,
  buildCairnStackGeometry,
  buildFlameGeometry,
  buildGateRingGeometry,
  buildGearGeometry,
  buildHerbGeometry,
  buildHollowWardenGeometry,
  buildIllusoryWallGeometry,
  buildLockedMonolithGeometry,
  buildLoreSigilGeometry,
  buildParticlesGeometry,
  buildPiranhaGeometry,
  buildRabbitGeometry,
  buildRelicCrystalGeometry,
  buildShardGeometry,
  buildSkyGeometry,
  buildStagGeometry,
  buildStaticWorldGeometry,
  buildSwitchPlateGeometry,
  buildTerrainGeometry,
  buildToolGeometry,
  buildWaterGeometry,
} from './worldBuilder';

export interface HudSnapshot {
  player: PlayerSnapshot;
  interactPrompt: InteractPrompt | null;
  beaconCooldownFraction: number;
  zoneName: string;
  isSprinting: boolean;
  inWater: boolean;
  inShadow: boolean;
  piranhaAlert: boolean;
  piranhaThreatLevel: number;
  visibleAnimals: AnimalMapDot[];
  wardenActive: boolean;
  wardenX: number;
  wardenZ: number;
  wardenDistance: number;
  wardenStunned: boolean;
  threatArcAngle: number | null; // radians relative to player yaw
  lockedTargetName: string | null;
  astralActive: boolean;
  astralTimeLeft: number;
  bossHp: number;
  bossMaxHp: number;
  bossName: string | null;
  mistWashAlpha: number;
  levelId: number;
  enemyDots: Array<{ x: number; z: number; kind: string }>;
  npcDots: Array<{ x: number; z: number; name: string }>;
  boxDots: Array<{ x: number; z: number; kind: string }>;
  exitDots: Array<{ x: number; z: number; label: string }>;
}

export interface EngineCallbacks {
  onHudSnapshot: (snap: HudSnapshot) => void;
  onWardenAwakened: () => void;
  onWardenCatch: () => void;
  onPiranhaBite: (damage: number, inDeepWater: boolean) => void;
  onEnemyHitPlayer: (damage: number, sourceName: string, scarChance?: string) => void;
  onEnemyDefeated: (enemyKind: string, name: string, isBoss: boolean, isMiniBoss: boolean, x: number, z: number) => void;
  onSwitchActivated: (switchId: string, order: number, allSolved: boolean) => void;
  onIllusoryWallFaded: (wallId: string) => void;
  onFootstep: (inWater: boolean) => void;
  onImpSteal: () => void;
  onMimicAmbush: (boxId: string) => void;
  onAstralSnapBack: (timedOut: boolean) => void;
  onBellShot: (bellId: string) => void;
  onArrowHitAnimal: (animalId: string) => void;
  onLevelSwapReady: (targetLevel: number) => void;
  onParrySuccess: (enemyName: string) => void;
}

interface PiranhaAgent {
  homeX: number;
  homeZ: number;
  x: number;
  z: number;
  yaw: number;
  phase: number;
  scatterTimer: number;
  mesh: THREE.Mesh;
}

interface AnimalAgent {
  spawn: AnimalSpawn;
  x: number;
  z: number;
  yaw: number;
  wanderTimer: number;
  dirX: number;
  dirZ: number;
  alive: boolean;
  respawnTimer: number;
  phase: number;
  mesh: THREE.Mesh;
}

interface HorrorEnemyAgent {
  id: string;
  kind: 'ASHEN_CHOIR' | 'DROWNED_KEEPER' | 'MIST_IMP' | 'MIMIC_LANTERN' | 'MIMIC_CHEST';
  name: string;
  x: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  stunTimer: number;
  attackCooldown: number;
  levelId: number;
  mesh: THREE.Mesh;
  mat: THREE.ShaderMaterial;
  triggered: boolean;
}

interface MiniBoxEntity {
  id: string;
  kind: 'RUNE' | 'GAMBLE' | 'MIMIC';
  levelId: number;
  x: number;
  z: number;
  opened: boolean;
  mesh: THREE.Mesh;
  mat: THREE.ShaderMaterial;
}

interface ProjectileEntity {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  kind: 'ARROW_WOOD' | 'ARROW_EMBER' | 'ARROW_SONIC' | 'ARROW_TETHER' | 'PEBBLE';
  damage: number;
  age: number;
  mesh: THREE.Mesh;
}

interface PlacedLightEntity {
  id: string;
  kind: 'FLARE' | 'SNARE' | 'EMBER_SIGIL';
  x: number;
  y: number;
  z: number;
  life: number;
  color: THREE.Color;
  mesh: THREE.Mesh;
}

interface WispState {
  active: boolean;
  age: number;
  life: number;
  sx: number;
  sy: number;
  sz: number;
  tx: number;
  ty: number;
  tz: number;
  phase: number;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpAngle(a: number, b: number, t: number): number {
  const diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return a + diff * t;
}

const DEFAULT_EXTRA_LIGHT_POS = [
  new THREE.Vector3(0, -999, 0),
  new THREE.Vector3(0, -999, 0),
  new THREE.Vector3(0, -999, 0),
  new THREE.Vector3(0, -999, 0),
];
const DEFAULT_EXTRA_LIGHT_COL = [
  new THREE.Color(0, 0, 0),
  new THREE.Color(0, 0, 0),
  new THREE.Color(0, 0, 0),
  new THREE.Color(0, 0, 0),
];

function makeSolidMaterial(
  colorTint: [number, number, number] = [1, 1, 1],
  transparent = false,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: SOLID_VERT,
    fragmentShader: SOLID_FRAG,
    side: THREE.DoubleSide,
    transparent,
    depthWrite: !transparent,
    uniforms: {
      uTime: { value: 0 },
      uCamPos: { value: new THREE.Vector3() },
      uLanternPos: { value: new THREE.Vector3() },
      uLanternColor: { value: new THREE.Color(1.0, 0.72, 0.34) },
      uLanternIntensity: { value: 1.55 },
      uBeaconPos: { value: new THREE.Vector3() },
      uBeaconColor: { value: new THREE.Color(1, 0.78, 0.38) },
      uBeaconIntensity: { value: 0 },
      uExtraLightPos: { value: DEFAULT_EXTRA_LIGHT_POS.map((v) => v.clone()) },
      uExtraLightColor: { value: DEFAULT_EXTRA_LIGHT_COL.map((c) => c.clone()) },
      uMoonDir: { value: new THREE.Vector3(-0.32, 0.44, -0.84).normalize() },
      uMoonColor: { value: new THREE.Color(0.56, 0.72, 0.88) },
      uFogColor: { value: new THREE.Color(0.055, 0.10, 0.15) },
      uFogDensity: { value: 0.012 },
      uProgress: { value: 0 },
      uTintEmissive: { value: 0 },
      uColorTint: { value: new THREE.Color(colorTint[0], colorTint[1], colorTint[2]) },
      uDesaturate: { value: 0 },
      uOpacity: { value: 1 },
      uHallucination: { value: 0 },
    },
  });
}

function makeBeamMaterial(color: [number, number, number], alpha: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: BEAM_VERT,
    fragmentShader: BEAM_FRAG,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uAlpha: { value: alpha },
      uColorTint: { value: new THREE.Color(color[0], color[1], color[2]) },
    },
  });
}

function makeSimpleBoxGeo(sx: number, sy: number, sz: number, r: number, g: number, b: number, emissive = 0): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(sx, sy, sz);
  const count = geo.attributes.position.count;
  const cols = new Float32Array(count * 3);
  const exts = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    cols[i * 3] = r;
    cols[i * 3 + 1] = g;
    cols[i * 3 + 2] = b;
    exts[i] = emissive > 0 ? 1 + emissive : 0;
  }
  geo.setAttribute('aColor', new THREE.BufferAttribute(cols, 3));
  geo.setAttribute('aExtra', new THREE.BufferAttribute(exts, 1));
  return geo;
}

export class VeilhollowEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private callbacks: EngineCallbacks;
  private spatialGrid = new SpatialHashGrid(16);

  private isSoftwareGl = false;
  private disposed = false;
  private rafId: number | null = null;
  private timeoutId: number | null = null;
  private lastFrameMs = 0;

  // Shaders
  private skyMat: THREE.ShaderMaterial;
  private terrainMat: THREE.ShaderMaterial;
  private waterMat: THREE.ShaderMaterial;
  private particleMat: THREE.ShaderMaterial;
  private wispMat: THREE.ShaderMaterial;
  private solidMaterials: THREE.ShaderMaterial[] = [];

  // Core meshes
  private staticMesh: THREE.Mesh;
  private relicMeshes = new Map<string, { mesh: THREE.Mesh; mat: THREE.ShaderMaterial; beam: THREE.Mesh; beamMat: THREE.ShaderMaterial; baseY: number }>();
  private shardMeshes = new Map<string, { mesh: THREE.Mesh; mat: THREE.ShaderMaterial; baseY: number }>();
  private loreMeshes = new Map<string, { mesh: THREE.Mesh; mat: THREE.ShaderMaterial; baseY: number }>();
  private gateOuter: THREE.Mesh;
  private gateInner: THREE.Mesh;
  private gateCore: THREE.Mesh;
  private gateCoreMat: THREE.ShaderMaterial;
  private gateBeam: THREE.Mesh;
  private gateBeamMat: THREE.ShaderMaterial;
  private gearMeshes: THREE.Mesh[] = [];
  private switchMeshes = new Map<string, { mesh: THREE.Mesh; mat: THREE.ShaderMaterial }>();
  private ossuaryMonolith: THREE.Mesh;
  private ossuaryMonolithBaseY = 0;
  private illusoryMeshes = new Map<string, { mesh: THREE.Mesh; mat: THREE.ShaderMaterial }>();
  private wardenMesh: THREE.Mesh;
  private wardenMat: THREE.ShaderMaterial;
  private flameMeshes: THREE.Mesh[] = [];
  private herbMeshes = new Map<string, { mesh: THREE.Mesh; baseY: number }>();
  private toolMeshes = new Map<string, { mesh: THREE.Mesh; baseY: number }>();
  private cairnMeshes = new Map<string, THREE.Mesh>();

  // New unified entity collections
  private piranhas: PiranhaAgent[] = [];
  private animals: AnimalAgent[] = [];
  private horrorEnemies: HorrorEnemyAgent[] = [];
  private miniBoxes: MiniBoxEntity[] = [];
  private projectiles: ProjectileEntity[] = [];
  private placedLights: PlacedLightEntity[] = [];
  private npcMeshes = new Map<string, { mesh: THREE.Mesh; mat: THREE.ShaderMaterial; levelId: number; x: number; z: number }>();
  private prisonerMeshes = new Map<string, { mesh: THREE.Mesh; mat: THREE.ShaderMaterial; levelId: number; x: number; z: number; id: string }>();
  private exitPortalMeshes: Array<{ levelId: number; exitId: string; x: number; z: number; mesh: THREE.Mesh; beam: THREE.Mesh }> = [];
  private petMesh: THREE.Mesh;
  private petMat: THREE.ShaderMaterial;
  private petX = 2;
  private petZ = 34;
  private bodyMarkerMesh: THREE.Mesh;

  // Dynamic wisps
  private readonly wispCount = 42;
  private wisps: WispState[] = [];
  private wispPosArr: Float32Array;
  private wispColArr: Float32Array;
  private wispExtArr: Float32Array;
  private wispPosAttr: THREE.BufferAttribute;

  // Player & simulation state
  private playerX: number = WORLD_CONSTANTS.SPAWN_X;
  private playerY: number = sampleWalkableHeight(WORLD_CONSTANTS.SPAWN_X, WORLD_CONSTANTS.SPAWN_Z);
  private playerZ: number = WORLD_CONSTANTS.SPAWN_Z;
  private playerYaw: number = WORLD_CONSTANTS.SPAWN_YAW;
  private playerPitch = 0.04;
  private velY = 0;
  private isGrounded = true;
  private dodgeTimer = 0;
  private dodgeVx = 0;
  private dodgeVz = 0;
  private invulnTimer = 0;
  private hitStopTimer = 0;
  private timeSlowTimer = 0;
  private spiritSightTimer = 0;
  private lockedEnemyId: string | null = null;

  // Astral Projection state
  private astralActive = false;
  private astralTimer = 0;
  private astralMaxDuration = 18;
  private astralX = 0;
  private astralY = 0;
  private astralZ = 0;

  // Smooth Mist-Wash Level Transition
  private currentLevel = 1;
  private mistWashTarget = 0;
  private mistWashAlpha = 0;
  private pendingLevelSwap: number | null = null;

  // Controls & modes
  private moveX = 0;
  private moveZ = 0;
  private sprintHeld = false;
  private cinematicTitleMode = true;
  private simulationFrozen = false;
  private graphicsQuality: GraphicsQuality = GraphicsQuality.HIGH;

  // World progression mirror
  private collectedRelicIds = new Set<string>();
  private collectedShardIds = new Set<string>();
  private collectedLoreIds = new Set<string>();
  private fadedWallIds = new Set<string>();
  private activatedSwitchIds = new Set<string>();
  private collectedToolIds = new Set<string>();
  private collectedHerbIds = new Set<string>();
  private stackedCairnIds = new Set<string>();
  private openedBoxIds = new Set<string>();
  private rescuedPrisonerIds = new Set<string>();
  private ossuaryOpened = false;
  private clockworkSolved = false;
  private gateUnlocked = false;
  private wardActive = false;
  private lanternOn = true;
  private lanternLensId = 'lens_amber';
  private dread = 8;
  private celestialId: CelestialId = 'CALM_NIGHT';
  private directorFogSurge = 0;
  private activePetId: string | null = null;
  private disguiseFaction: string | null = null;

  // Animations & timers
  private elapsed = 0;
  private monolithSink = 0;
  private wallAlpha = new Map<string, number>();
  private ossuaryDesat = 0;
  private beaconTimer = 0;
  private beaconCooldown = 0;
  private beaconPos = new THREE.Vector3();
  private beaconColor = new THREE.Color(1, 0.78, 0.38);
  private bobTimer = 0;
  private footstepAccum = 0;
  private hurtShake = 0;
  private hudReportAccum = 0;
  private piranhaBiteCooldown = 0;
  private piranhaAlert = false;
  private piranhaThreatLevel = 0;
  private parryWindowTimer = 0;
  private threatArcAngle: number | null = null;

  // Warden / Level Boss state
  private wardenAwakened = false;
  private wardenX = -18;
  private wardenZ = -18;
  private wardenYaw = 0;
  private wardenStunTimer = 0;
  private wardenActive = false;
  private bossHp = 320;
  private bossMaxHp = 320;
  private bossAlive = true;

  private lastHudSnapshot: HudSnapshot | null = null;
  private contextLostHandler: (e: Event) => void;
  private contextRestoredHandler: () => void;

  // Scratch vectors/colors
  private readonly tmpCamPos = new THREE.Vector3();
  private readonly tmpLanternPos = new THREE.Vector3();
  private readonly tmpLanternColor = new THREE.Color(1, 0.72, 0.34);
  private readonly tmpMoonDir = new THREE.Vector3();
  private readonly tmpMoonColor = new THREE.Color();
  private readonly tmpFogColor = new THREE.Color();
  private readonly tmpZenithColor = new THREE.Color();
  private readonly tmpMidColor = new THREE.Color();
  private readonly tmpAuroraTint = new THREE.Color(0.10, 0.82, 0.66);
  private readonly tmpWaterTint = new THREE.Color(0.015, 0.055, 0.085);
  private readonly tmpExtraPos = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  private readonly tmpExtraCol = [new THREE.Color(), new THREE.Color(), new THREE.Color(), new THREE.Color()];
  private readonly rippleOrigin = new THREE.Vector2(0, 56);
  private rippleTime = -99;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    // Build spatial hash grid for static colliders (O(1) physics lookups)
    for (const c of COLLIDERS) this.spatialGrid.insert(c);

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    const gl = this.renderer.getContext();
    try {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const rendererStr = dbg
        ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))
        : String(gl.getParameter(gl.RENDERER));
      this.isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
    } catch {
      this.isSoftwareGl = false;
    }

    const dpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height);
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setClearColor(0x070e16, 1);
    container.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';

    this.contextLostHandler = (e: Event) => {
      e.preventDefault();
      this.stopLoop();
    };
    this.contextRestoredHandler = () => {
      if (!this.disposed) this.startLoop();
    };
    this.renderer.domElement.addEventListener('webglcontextlost', this.contextLostHandler);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.contextRestoredHandler);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(64, width / height, 0.2, 260);
    this.camera.rotation.order = 'YXZ';

    // Sky Dome
    this.skyMat = new THREE.ShaderMaterial({
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      side: THREE.DoubleSide,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uMoonDir: { value: new THREE.Vector3(-0.32, 0.44, -0.84).normalize() },
        uFogColor: { value: new THREE.Color(0.055, 0.10, 0.15) },
        uSkyZenith: { value: new THREE.Color(0.015, 0.03, 0.07) },
        uSkyMid: { value: new THREE.Color(0.04, 0.09, 0.15) },
        uAuroraTint: { value: new THREE.Color(0.10, 0.82, 0.66) },
        uEclipse: { value: 0 },
        uHighQuality: { value: 1 },
      },
    });
    const skyMesh = new THREE.Mesh(buildSkyGeometry(185), this.skyMat);
    skyMesh.frustumCulled = false;
    this.scene.add(skyMesh);

    // Terrain
    this.terrainMat = new THREE.ShaderMaterial({
      vertexShader: TERRAIN_VERT,
      fragmentShader: TERRAIN_FRAG,
      side: THREE.DoubleSide,
      uniforms: {
        uCamPos: { value: new THREE.Vector3() },
        uLanternPos: { value: new THREE.Vector3() },
        uLanternColor: { value: new THREE.Color(1, 0.72, 0.34) },
        uLanternIntensity: { value: 1.55 },
        uBeaconPos: { value: new THREE.Vector3() },
        uBeaconColor: { value: new THREE.Color(1, 0.78, 0.38) },
        uBeaconIntensity: { value: 0 },
        uExtraLightPos: { value: DEFAULT_EXTRA_LIGHT_POS.map((v) => v.clone()) },
        uExtraLightColor: { value: DEFAULT_EXTRA_LIGHT_COL.map((c) => c.clone()) },
        uMoonDir: { value: new THREE.Vector3(-0.32, 0.44, -0.84).normalize() },
        uMoonColor: { value: new THREE.Color(0.56, 0.72, 0.88) },
        uFogColor: { value: new THREE.Color(0.055, 0.10, 0.15) },
        uFogDensity: { value: 0.012 },
        uProgress: { value: 0 },
        uTime: { value: 0 },
        uHighQuality: { value: 1 },
        uDesaturate: { value: 0 },
        uFrost: { value: 0 },
        uHallucination: { value: 0 },
      },
    });
    this.scene.add(new THREE.Mesh(buildTerrainGeometry(72), this.terrainMat));

    // Static architecture & world geometry
    const staticMat = makeSolidMaterial([1, 1, 1]);
    this.solidMaterials.push(staticMat);
    this.staticMesh = new THREE.Mesh(buildStaticWorldGeometry(), staticMat);
    this.scene.add(this.staticMesh);

    // Astral Sanctuary Gate
    const gateOuterMat = makeSolidMaterial([1, 1, 1]);
    const gateInnerMat = makeSolidMaterial([1, 1, 1]);
    this.gateCoreMat = makeSolidMaterial([1, 0.9, 0.56]);
    this.solidMaterials.push(gateOuterMat, gateInnerMat, this.gateCoreMat);

    this.gateOuter = new THREE.Mesh(buildGateRingGeometry(2.55, 0.12, 0.36, 0.9, 0.86), gateOuterMat);
    this.gateOuter.position.set(0, 6.2, 0);
    this.scene.add(this.gateOuter);

    this.gateInner = new THREE.Mesh(buildGateRingGeometry(1.9, 0.1, 1.0, 0.78, 0.38), gateInnerMat);
    this.gateInner.position.set(0, 6.2, 0);
    this.scene.add(this.gateInner);

    this.gateCore = new THREE.Mesh(buildRelicCrystalGeometry(), this.gateCoreMat);
    this.gateCore.position.set(0, 6.2, 0);
    this.gateCore.scale.setScalar(1.35);
    this.gateCore.visible = false;
    this.scene.add(this.gateCore);

    this.gateBeamMat = makeBeamMaterial([1, 0.84, 0.44], 0.38);
    this.gateBeam = new THREE.Mesh(buildBeamGeometry(1.15, 58), this.gateBeamMat);
    this.gateBeam.position.set(0, 3.2, 0);
    this.gateBeam.visible = false;
    this.scene.add(this.gateBeam);

    // Relics + beams
    const relicGeo = buildRelicCrystalGeometry();
    const beamGeo = buildBeamGeometry(0.62, 46);
    for (const relic of RELICS) {
      const mat = makeSolidMaterial([relic.r, relic.g, relic.b]);
      this.solidMaterials.push(mat);
      const mesh = new THREE.Mesh(relicGeo, mat);
      const baseY = sampleWalkableHeight(relic.x, relic.z) + 1.85;
      mesh.position.set(relic.x, baseY, relic.z);
      this.scene.add(mesh);

      const beamMat = makeBeamMaterial([relic.r, relic.g, relic.b], 0.28);
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.set(relic.x, sampleWalkableHeight(relic.x, relic.z) + 0.8, relic.z);
      this.scene.add(beam);
      this.relicMeshes.set(relic.id, { mesh, mat, beam, beamMat, baseY });
    }

    // Echo Shards
    const shardGeo = buildShardGeometry();
    for (const shard of SHARDS) {
      const mat = makeSolidMaterial([0.6, 0.96, 1.0]);
      this.solidMaterials.push(mat);
      const mesh = new THREE.Mesh(shardGeo, mat);
      const baseY = sampleWalkableHeight(shard.x, shard.z) + (shard.id === 'shard_spire_crown' ? 2.6 : 1.35);
      mesh.position.set(shard.x, baseY, shard.z);
      this.scene.add(mesh);
      this.shardMeshes.set(shard.id, { mesh, mat, baseY });
    }

    // Lore sigils
    const loreGeo = buildLoreSigilGeometry();
    for (const note of LORE_NOTES) {
      const mat = makeSolidMaterial([0.56, 0.92, 0.88]);
      this.solidMaterials.push(mat);
      const mesh = new THREE.Mesh(loreGeo, mat);
      const baseY = sampleHeight(note.x, note.z) + 2.85;
      mesh.position.set(note.x, baseY, note.z);
      this.scene.add(mesh);
      this.loreMeshes.set(note.id, { mesh, mat, baseY });
    }

    // Clockwork Spire Gears
    const sX = WORLD_CONSTANTS.SPIRE_X;
    const sZ = WORLD_CONSTANTS.SPIRE_Z;
    const sY = 14.35;
    const gearSpecs: Array<{ geo: THREE.BufferGeometry; x: number; y: number; z: number; tint: [number, number, number] }> = [
      { geo: buildGearGeometry(4.2, 2.2, 12, 0.42, 0.68, 0.52, 0.24), x: sX, y: sY + 0.06, z: sZ, tint: [1, 0.92, 0.72] },
      { geo: buildGearGeometry(2.6, 1.3, 10, 0.36, 0.56, 0.68, 0.78), x: sX - 5.2, y: sY + 0.08, z: sZ - 4.4, tint: [0.82, 0.94, 1.0] },
      { geo: buildGearGeometry(2.3, 1.15, 9, 0.34, 0.82, 0.64, 0.3), x: sX + 5.2, y: sY + 0.08, z: sZ - 4.4, tint: [1, 0.88, 0.68] },
    ];
    for (const gs of gearSpecs) {
      const mat = makeSolidMaterial(gs.tint);
      this.solidMaterials.push(mat);
      const mesh = new THREE.Mesh(gs.geo, mat);
      mesh.position.set(gs.x, gs.y, gs.z);
      this.scene.add(mesh);
      this.gearMeshes.push(mesh);
    }

    // Clockwork Switches
    const switchGeo = buildSwitchPlateGeometry();
    for (const sw of CLOCKWORK_SWITCHES) {
      const mat = makeSolidMaterial([0.45, 0.52, 0.6]);
      this.solidMaterials.push(mat);
      const mesh = new THREE.Mesh(switchGeo, mat);
      mesh.position.set(sw.x, sY + 0.06, sw.z);
      this.scene.add(mesh);
      this.switchMeshes.set(sw.id, { mesh, mat });
    }

    // Ossuary Monolith
    this.ossuaryMonolithBaseY = sampleHeight(WORLD_CONSTANTS.OSSUARY_X, WORLD_CONSTANTS.OSSUARY_Z) + 0.1;
    const monoMat = makeSolidMaterial([0.85, 0.9, 0.96]);
    this.solidMaterials.push(monoMat);
    this.ossuaryMonolith = new THREE.Mesh(buildLockedMonolithGeometry(), monoMat);
    this.ossuaryMonolith.position.set(WORLD_CONSTANTS.OSSUARY_X, this.ossuaryMonolithBaseY, WORLD_CONSTANTS.OSSUARY_Z);
    this.scene.add(this.ossuaryMonolith);

    // Illusory Walls
    for (const wall of ILLUSORY_WALLS) {
      const mat = makeSolidMaterial([0.32, 0.92, 0.96], true);
      this.solidMaterials.push(mat);
      const mesh = new THREE.Mesh(buildIllusoryWallGeometry(wall.width, 5.8), mat);
      const wy = Math.max(sampleHeight(wall.x, wall.z), WORLD_CONSTANTS.WATER_LEVEL) + 0.15;
      mesh.position.set(wall.x, wy, wall.z);
      mesh.rotation.y = wall.rotY;
      this.scene.add(mesh);
      this.illusoryMeshes.set(wall.id, { mesh, mat });
      this.wallAlpha.set(wall.id, 1);
    }

    // Boss / Hollow Warden entity
    this.wardenMat = makeSolidMaterial([1, 1, 1]);
    this.solidMaterials.push(this.wardenMat);
    this.wardenMesh = new THREE.Mesh(buildHollowWardenGeometry(), this.wardenMat);
    this.wardenMesh.visible = false;
    this.scene.add(this.wardenMesh);

    // Piranhas
    const piranhaGeo = buildPiranhaGeometry();
    const piranhaMat = makeSolidMaterial([1, 1, 1]);
    this.solidMaterials.push(piranhaMat);
    PIRANHA_SPAWNS.forEach(([px, pz], idx) => {
      const mesh = new THREE.Mesh(piranhaGeo, piranhaMat);
      mesh.position.set(px, WORLD_CONSTANTS.WATER_LEVEL - 0.1, pz);
      this.scene.add(mesh);
      this.piranhas.push({ homeX: px, homeZ: pz, x: px, z: pz, yaw: idx * 0.7, phase: idx * 1.13, scatterTimer: 0, mesh });
    });

    // Wildlife
    const stagGeo = buildStagGeometry();
    const rabbitGeo = buildRabbitGeometry();
    const animalMat = makeSolidMaterial([1, 1, 1]);
    this.solidMaterials.push(animalMat);
    ANIMAL_SPAWNS.forEach((spawn, idx) => {
      const mesh = new THREE.Mesh(spawn.kind === AnimalKind.STAG ? stagGeo : rabbitGeo, animalMat);
      mesh.position.set(spawn.homeX, sampleWalkableHeight(spawn.homeX, spawn.homeZ), spawn.homeZ);
      this.scene.add(mesh);
      this.animals.push({
        spawn, x: spawn.homeX, z: spawn.homeZ, yaw: idx * 0.9,
        wanderTimer: 2 + (idx % 4), dirX: Math.cos(idx), dirZ: Math.sin(idx),
        alive: true, respawnTimer: 0, phase: idx * 0.85, mesh,
      });
    });

    // Spawn Horror Enemies (Ashen Choir, Drowned Keepers, Mist-Imps, Mimic Lanterns)
    this.spawnHorrorRoster();

    // Spawn Mini-Boxes (Rune, Gamble, breathing Mimic Chests)
    this.spawnMiniBoxes();

    // Spawn Major Spectral NPCs
    const npcGeo = makeSimpleBoxGeo(0.75, 2.0, 0.5, 0.65, 0.92, 0.96, 1.35);
    for (const npc of MAJOR_NPCS) {
      const mat = makeSolidMaterial([0.62, 0.92, 0.95], true);
      mat.uniforms.uOpacity.value = 0.78;
      this.solidMaterials.push(mat);
      const mesh = new THREE.Mesh(npcGeo, mat);
      mesh.position.set(npc.x, sampleWalkableHeight(npc.x, npc.z) + 1.0, npc.z);
      this.scene.add(mesh);
      this.npcMeshes.set(npc.id, { mesh, mat, levelId: npc.levelId, x: npc.x, z: npc.z });
    }

    // Spawn first 15 visible Prisoner Cages (3 per level) across all 5 levels
    const cageGeo = makeSimpleBoxGeo(1.1, 1.6, 1.1, 0.96, 0.76, 0.34, 0.9);
    PRISONERS_CATALOG.slice(0, 20).forEach((pr) => {
      const mat = makeSolidMaterial([1, 0.84, 0.44], true);
      mat.uniforms.uOpacity.value = 0.82;
      this.solidMaterials.push(mat);
      const mesh = new THREE.Mesh(cageGeo, mat);
      mesh.position.set(pr.x, sampleWalkableHeight(pr.x, pr.z) + 0.8, pr.z);
      this.scene.add(mesh);
      this.prisonerMeshes.set(pr.id, { mesh, mat, levelId: pr.levelId, x: pr.x, z: pr.z, id: pr.id });
    });

    // Spawn Level Exit Portals
    const portalBeamGeo = buildBeamGeometry(0.95, 34);
    for (const lvl of LEVELS_CATALOG) {
      for (const ex of lvl.exits) {
        const isEnding = ex.toLevel === 'ENDING';
        const tint: [number, number, number] = isEnding ? [1, 0.82, 0.36] : [0.34, 0.88, 0.96];
        const mat = makeSolidMaterial(tint);
        this.solidMaterials.push(mat);
        const mesh = new THREE.Mesh(buildGateRingGeometry(1.4, 0.1, tint[0], tint[1], tint[2]), mat);
        mesh.position.set(ex.x, sampleWalkableHeight(ex.x, ex.z) + 1.8, ex.z);
        this.scene.add(mesh);
        const beam = new THREE.Mesh(portalBeamGeo, makeBeamMaterial(tint, 0.22));
        beam.position.set(ex.x, sampleWalkableHeight(ex.x, ex.z), ex.z);
        this.scene.add(beam);
        this.exitPortalMeshes.push({ levelId: lvl.id, exitId: ex.id, x: ex.x, z: ex.z, mesh, beam });
      }
    }

    // Companion Pet Mesh
    this.petMat = makeSolidMaterial([1.0, 0.72, 0.42]);
    this.solidMaterials.push(this.petMat);
    this.petMesh = new THREE.Mesh(makeSimpleBoxGeo(0.55, 0.45, 0.78, 1.0, 0.85, 0.65, 1.15), this.petMat);
    this.petMesh.visible = false;
    this.scene.add(this.petMesh);

    // Real body marker shown during Astral Projection
    const bodyMat = makeSolidMaterial([0.36, 0.92, 0.88], true);
    bodyMat.uniforms.uOpacity.value = 0.68;
    this.solidMaterials.push(bodyMat);
    this.bodyMarkerMesh = new THREE.Mesh(makeSimpleBoxGeo(0.65, 1.4, 0.5, 0.36, 0.92, 0.88, 1.4), bodyMat);
    this.bodyMarkerMesh.visible = false;
    this.scene.add(this.bodyMarkerMesh);

    // Campfire Flames
    const flameGeo = buildFlameGeometry();
    const flameMat = makeSolidMaterial([1, 0.95, 0.85]);
    this.solidMaterials.push(flameMat);
    for (const fire of CAMPFIRES) {
      const mesh = new THREE.Mesh(flameGeo, flameMat);
      mesh.position.set(fire.x, sampleWalkableHeight(fire.x, fire.z) + 0.18, fire.z);
      this.scene.add(mesh);
      this.flameMeshes.push(mesh);
    }

    // Herbs
    const herbGeo = buildHerbGeometry();
    for (const herb of WORLD_HERBS) {
      const tint: [number, number, number] =
        herb.medicine === 'POULTICE' ? [0.45, 0.96, 0.72] : herb.medicine === 'TONIC' ? [1.0, 0.78, 0.34] : [0.56, 0.94, 1.0];
      const mat = makeSolidMaterial(tint);
      this.solidMaterials.push(mat);
      const mesh = new THREE.Mesh(herbGeo, mat);
      const baseY = sampleWalkableHeight(herb.x, herb.z) + 0.04;
      mesh.position.set(herb.x, baseY, herb.z);
      this.scene.add(mesh);
      this.herbMeshes.set(herb.id, { mesh, baseY });
    }

    // Hunting Tools
    for (const tool of HUNTING_TOOLS) {
      const mat = makeSolidMaterial([1, 0.95, 0.85]);
      this.solidMaterials.push(mat);
      const mesh = new THREE.Mesh(buildToolGeometry(tool.kind), mat);
      const baseY = sampleWalkableHeight(tool.x, tool.z) + 1.15;
      mesh.position.set(tool.x, baseY, tool.z);
      this.scene.add(mesh);
      this.toolMeshes.set(tool.id, { mesh, baseY });
    }

    // Cairns
    const cairnGeo = buildCairnStackGeometry();
    const cairnMat = makeSolidMaterial([1, 1, 1]);
    this.solidMaterials.push(cairnMat);
    for (const cairn of CAIRN_SITES) {
      const mesh = new THREE.Mesh(cairnGeo, cairnMat);
      mesh.position.set(cairn.x, sampleWalkableHeight(cairn.x, cairn.z), cairn.z);
      mesh.visible = false;
      this.scene.add(mesh);
      this.cairnMeshes.set(cairn.id, mesh);
    }

    // Water Surface
    this.waterMat = new THREE.ShaderMaterial({
      vertexShader: WATER_VERT,
      fragmentShader: WATER_FRAG,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uCamPos: { value: new THREE.Vector3() },
        uMoonDir: { value: new THREE.Vector3(-0.32, 0.44, -0.84).normalize() },
        uMoonColor: { value: new THREE.Color(0.56, 0.72, 0.88) },
        uFogColor: { value: new THREE.Color(0.055, 0.10, 0.15) },
        uWaterTint: { value: new THREE.Color(0.015, 0.055, 0.085) },
        uFogDensity: { value: 0.012 },
        uProgress: { value: 0 },
        uLanternPos: { value: new THREE.Vector3() },
        uLanternColor: { value: new THREE.Color(1, 0.72, 0.34) },
        uLanternIntensity: { value: 1.55 },
        uFrost: { value: 0 },
        uRippleOrigin: { value: new THREE.Vector2(0, 56) },
        uRippleTime: { value: -99 },
        uHighQuality: { value: 1 },
      },
    });
    this.scene.add(new THREE.Mesh(buildWaterGeometry(this.isSoftwareGl ? 32 : 48), this.waterMat));

    // Ambient Particles
    this.particleMat = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERT,
      fragmentShader: PARTICLE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uPointScale: { value: 26 * dpr } },
    });
    const ambientPoints = new THREE.Points(buildParticlesGeometry(), this.particleMat);
    ambientPoints.frustumCulled = false;
    this.scene.add(ambientPoints);

    // Dynamic Echo Guide Wisps
    this.wispPosArr = new Float32Array(this.wispCount * 3);
    this.wispColArr = new Float32Array(this.wispCount * 3);
    this.wispExtArr = new Float32Array(this.wispCount);
    for (let i = 0; i < this.wispCount; i++) {
      this.wisps.push({ active: false, age: 0, life: 1, sx: 0, sy: -50, sz: 0, tx: 0, ty: -50, tz: 0, phase: i * 0.7 });
      this.wispPosArr[i * 3 + 1] = -999;
      this.wispColArr[i * 3] = 1.0;
      this.wispColArr[i * 3 + 1] = 0.84;
      this.wispColArr[i * 3 + 2] = 0.42;
      this.wispExtArr[i] = i * 1.1;
    }
    const wispGeo = new THREE.BufferGeometry();
    this.wispPosAttr = new THREE.BufferAttribute(this.wispPosArr, 3);
    this.wispPosAttr.setUsage(THREE.DynamicDrawUsage);
    wispGeo.setAttribute('position', this.wispPosAttr);
    wispGeo.setAttribute('aColor', new THREE.BufferAttribute(this.wispColArr, 3));
    wispGeo.setAttribute('aExtra', new THREE.BufferAttribute(this.wispExtArr, 1));
    this.wispMat = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERT,
      fragmentShader: PARTICLE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uPointScale: { value: 42 * dpr } },
    });
    const wispPoints = new THREE.Points(wispGeo, this.wispMat);
    wispPoints.frustumCulled = false;
    this.scene.add(wispPoints);

    this.lastFrameMs = performance.now();
    this.startLoop();
  }

  private spawnHorrorRoster(): void {
    const specs: Array<{ id: string; kind: HorrorEnemyAgent['kind']; name: string; x: number; z: number; hp: number; levelId: number; col: [number, number, number] }> = [
      { id: 'enemy_choir_1', kind: 'ASHEN_CHOIR', name: 'Ashen Choir Wraith', x: 54, z: 6, hp: 70, levelId: 1, col: [0.85, 0.88, 0.92] },
      { id: 'enemy_choir_2', kind: 'ASHEN_CHOIR', name: 'Ashen Choir Wraith', x: 16, z: -12, hp: 75, levelId: 3, col: [0.85, 0.88, 0.92] },
      { id: 'enemy_drowned_1', kind: 'DROWNED_KEEPER', name: 'Drowned Keeper', x: -12, z: 54, hp: 85, levelId: 1, col: [0.24, 0.82, 0.86] },
      { id: 'enemy_drowned_2', kind: 'DROWNED_KEEPER', name: 'Drowned Keeper', x: 10, z: 26, hp: 90, levelId: 2, col: [0.24, 0.82, 0.86] },
      { id: 'enemy_imp_1', kind: 'MIST_IMP', name: 'Thieving Mist-Imp', x: -18, z: 22, hp: 35, levelId: 1, col: [0.76, 0.42, 0.96] },
      { id: 'enemy_mimic_lantern_1', kind: 'MIMIC_LANTERN', name: 'Mimic Lantern', x: 18, z: 18, hp: 50, levelId: 1, col: [0.46, 0.56, 1.0] },
    ];
    for (const s of specs) {
      const mat = makeSolidMaterial(s.col);
      this.solidMaterials.push(mat);
      const geo =
        s.kind === 'MIST_IMP'
          ? makeSimpleBoxGeo(0.55, 0.9, 0.55, s.col[0], s.col[1], s.col[2], 1.2)
          : s.kind === 'MIMIC_LANTERN'
            ? makeSimpleBoxGeo(0.42, 0.85, 0.42, s.col[0], s.col[1], s.col[2], 1.9)
            : makeSimpleBoxGeo(0.85, 2.3, 0.65, s.col[0], s.col[1], s.col[2], 0.9);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(s.x, sampleWalkableHeight(s.x, s.z) + 1.0, s.z);
      this.scene.add(mesh);
      this.horrorEnemies.push({
        id: s.id, kind: s.kind, name: s.name, x: s.x, z: s.z, yaw: 0,
        hp: s.hp, maxHp: s.hp, alive: true, stunTimer: 0, attackCooldown: 0,
        levelId: s.levelId, mesh, mat, triggered: false,
      });
    }
  }

  private spawnMiniBoxes(): void {
    const specs: Array<{ id: string; kind: MiniBoxEntity['kind']; levelId: number; x: number; z: number }> = [
      { id: 'box_rune_1', kind: 'RUNE', levelId: 1, x: -12, z: 28 },
      { id: 'box_gamble_1', kind: 'GAMBLE', levelId: 1, x: 14, z: 14 },
      { id: 'box_mimic_1', kind: 'MIMIC', levelId: 1, x: -24, z: -2 },
      { id: 'box_rune_2', kind: 'RUNE', levelId: 1, x: 26, z: -18 },
      { id: 'box_gamble_2', kind: 'GAMBLE', levelId: 2, x: -6, z: 18 },
      { id: 'box_mimic_2', kind: 'MIMIC', levelId: 3, x: 12, z: 8 },
    ];
    for (const b of specs) {
      const col: [number, number, number] =
        b.kind === 'RUNE' ? [0.96, 0.78, 0.36] : b.kind === 'GAMBLE' ? [0.76, 0.44, 0.96] : [0.88, 0.56, 0.32];
      const mat = makeSolidMaterial(col);
      this.solidMaterials.push(mat);
      const mesh = new THREE.Mesh(makeSimpleBoxGeo(0.95, 0.65, 0.72, col[0], col[1], col[2], 0.6), mat);
      mesh.position.set(b.x, sampleWalkableHeight(b.x, b.z) + 0.35, b.z);
      this.scene.add(mesh);
      this.miniBoxes.push({ id: b.id, kind: b.kind, levelId: b.levelId, x: b.x, z: b.z, opened: false, mesh, mat });
    }
  }

  private startLoop(): void {
    const tick = (nowMs: number) => {
      if (this.disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - this.lastFrameMs) / 1000));
      this.lastFrameMs = nowMs;
      this.stepSimulation(dt);
      this.renderScene();
      if (this.isSoftwareGl) {
        this.afterDraw(() => {
          this.timeoutId = window.setTimeout(() => tick(performance.now()), 80);
        });
      } else {
        this.rafId = window.requestAnimationFrame(tick);
      }
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        if (sync) {
          const status = gl.clientWaitSync(sync, 0, 0);
          if (status === gl.ALREADY_SIGNALED || status === gl.CONDITION_SATISFIED || status === gl.WAIT_FAILED) {
            gl.deleteSync(sync);
            cb();
            return;
          }
          this.timeoutId = window.setTimeout(poll, 10);
        } else cb();
      };
      this.timeoutId = window.setTimeout(poll, 10);
    } else cb();
  }

  private stopLoop(): void {
    if (this.rafId !== null) { window.cancelAnimationFrame(this.rafId); this.rafId = null; }
    if (this.timeoutId !== null) { window.clearTimeout(this.timeoutId); this.timeoutId = null; }
  }

  public resize(): void {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    const dpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height);
    this.particleMat.uniforms.uPointScale.value = 26 * dpr;
    this.wispMat.uniforms.uPointScale.value = 42 * dpr;
  }

  public dispose(): void {
    this.disposed = true;
    this.stopLoop();
    this.renderer.domElement.removeEventListener('webglcontextlost', this.contextLostHandler);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.contextRestoredHandler);
    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh || (obj as THREE.Points).isPoints) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        const mat = mesh.material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else mat?.dispose();
      }
    });
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }

  // === Control & Combat API ===
  public setMoveInput(mx: number, mz: number): void { this.moveX = mx; this.moveZ = mz; }
  public setSprint(held: boolean): void { this.sprintHeld = held; }
  public addLookDelta(dxRad: number, dyRad: number): void {
    if (this.cinematicTitleMode || this.simulationFrozen) return;
    this.playerYaw += dxRad;
    this.playerPitch = clamp(this.playerPitch + dyRad, -1.18, 1.18);
  }
  public jump(): void {
    if (this.cinematicTitleMode || this.simulationFrozen || this.astralActive) return;
    if (this.isGrounded) { this.velY = 5.9; this.isGrounded = false; }
  }
  public dodgeDash(): void {
    if (this.cinematicTitleMode || this.simulationFrozen || this.astralActive || this.dodgeTimer > 0) return;
    const mag = Math.hypot(this.moveX, this.moveZ);
    const nx = mag > 0.1 ? this.moveX / mag : 0;
    const nz = mag > 0.1 ? this.moveZ / mag : 1;
    const fwdX = -Math.sin(this.playerYaw), fwdZ = -Math.cos(this.playerYaw);
    const rightX = Math.cos(this.playerYaw), rightZ = -Math.sin(this.playerYaw);
    this.dodgeVx = (rightX * nx + fwdX * nz) * 19.5;
    this.dodgeVz = (rightZ * nx + fwdZ * nz) * 19.5;
    this.dodgeTimer = 0.24;
    this.invulnTimer = 0.34;
  }
  public veilStep(): void {
    const fwdX = -Math.sin(this.playerYaw), fwdZ = -Math.cos(this.playerYaw);
    const tx = clamp(this.playerX + fwdX * 8.5, -88, 88);
    const tz = clamp(this.playerZ + fwdZ * 8.5, -88, 88);
    this.playerX = tx; this.playerZ = tz;
    this.playerY = sampleWalkableHeight(tx, tz);
    this.invulnTimer = 0.42;
  }
  public activateChronosSeal(duration = 4.0): void { this.timeSlowTimer = duration; }
  public activateSpiritSight(duration = 8.0): void { this.spiritSightTimer = duration; }
  public placeTacticalObject(kind: 'FLARE' | 'SNARE' | 'EMBER_SIGIL'): void {
    const x = this.playerX - Math.sin(this.playerYaw) * 2.2;
    const z = this.playerZ - Math.cos(this.playerYaw) * 2.2;
    const y = sampleWalkableHeight(x, z) + 0.3;
    const col = kind === 'FLARE' ? new THREE.Color(1, 0.72, 0.28) : kind === 'EMBER_SIGIL' ? new THREE.Color(1, 0.34, 0.16) : new THREE.Color(0.65, 0.85, 0.9);
    const mat = makeSolidMaterial([col.r, col.g, col.b]);
    this.solidMaterials.push(mat);
    const mesh = new THREE.Mesh(makeSimpleBoxGeo(0.5, 0.28, 0.5, col.r, col.g, col.b, 1.8), mat);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.placedLights.push({ id: `tac_${Date.now()}`, kind, x, y, z, life: kind === 'FLARE' ? 12 : 16, color: col, mesh });
  }
  public toggleLockOn(): string | null {
    if (this.lockedEnemyId) { this.lockedEnemyId = null; return null; }
    let bestId: string | null = null;
    let bestDist = 28;
    if (this.wardenActive && this.bossAlive) {
      const d = Math.hypot(this.wardenX - this.playerX, this.wardenZ - this.playerZ);
      if (d < bestDist) { bestDist = d; bestId = 'BOSS'; }
    }
    for (const e of this.horrorEnemies) {
      if (!e.alive || e.levelId !== this.currentLevel) continue;
      const d = Math.hypot(e.x - this.playerX, e.z - this.playerZ);
      if (d < bestDist) { bestDist = d; bestId = e.id; }
    }
    this.lockedEnemyId = bestId;
    return bestId;
  }
  public performMeleeAttack(damage: number, range = 4.0): { hit: boolean; targetName: string | null; parried: boolean } {
    this.parryWindowTimer = 0.28;
    let hit = false;
    let targetName: string | null = null;
    const fwdX = -Math.sin(this.playerYaw), fwdZ = -Math.cos(this.playerYaw);

    // Check Boss / Warden
    if (this.wardenActive && this.bossAlive) {
      const d = Math.hypot(this.wardenX - this.playerX, this.wardenZ - this.playerZ);
      if (d <= range + 1.4) {
        hit = true;
        targetName = LEVELS_CATALOG[this.currentLevel - 1]?.bossName ?? 'Hollow Warden';
        this.bossHp = Math.max(0, this.bossHp - damage);
        this.hitStopTimer = 0.035;
        this.hurtShake = 0.22;
        if (this.bossHp <= 0) {
          this.bossAlive = false;
          this.wardenActive = false;
          this.callbacks.onEnemyDefeated('BOSS', targetName, true, false, this.wardenX, this.wardenZ);
        } else {
          this.wardenX += fwdX * 1.4;
          this.wardenZ += fwdZ * 1.4;
        }
      }
    }

    // Check Horror Enemies
    for (const e of this.horrorEnemies) {
      if (!e.alive || e.levelId !== this.currentLevel) continue;
      const d = Math.hypot(e.x - this.playerX, e.z - this.playerZ);
      if (d <= range + 0.9) {
        hit = true;
        targetName = e.name;
        e.hp -= damage;
        e.stunTimer = 0.55;
        this.hitStopTimer = 0.03;
        if (e.hp <= 0) {
          e.alive = false;
          e.mesh.visible = false;
          this.callbacks.onEnemyDefeated(e.kind, e.name, false, false, e.x, e.z);
        }
      }
    }

    // Check Animals
    for (const a of this.animals) {
      if (!a.alive) continue;
      const d = Math.hypot(a.x - this.playerX, a.z - this.playerZ);
      if (d <= range + 0.8) {
        hit = true;
        targetName = a.spawn.name;
        this.callbacks.onArrowHitAnimal(a.spawn.id);
        break;
      }
    }

    return { hit, targetName, parried: false };
  }
  public fireProjectile(kind: ProjectileEntity['kind'], damage: number): void {
    const speed = kind === 'PEBBLE' ? 24 : 36;
    const fwdX = -Math.sin(this.playerYaw) * Math.cos(this.playerPitch);
    const fwdY = Math.sin(this.playerPitch);
    const fwdZ = -Math.cos(this.playerYaw) * Math.cos(this.playerPitch);
    const col: [number, number, number] =
      kind === 'ARROW_EMBER' ? [1, 0.52, 0.16] : kind === 'ARROW_SONIC' ? [0.42, 0.92, 1.0] : kind === 'ARROW_TETHER' ? [0.85, 0.96, 0.45] : [0.95, 0.88, 0.65];
    const mat = makeSolidMaterial(col);
    this.solidMaterials.push(mat);
    const mesh = new THREE.Mesh(makeSimpleBoxGeo(0.08, 0.08, kind === 'PEBBLE' ? 0.14 : 0.72, col[0], col[1], col[2], 1.7), mat);
    mesh.position.set(this.playerX + fwdX * 0.8, this.playerY + WORLD_CONSTANTS.PLAYER_EYE_HEIGHT + fwdY * 0.5, this.playerZ + fwdZ * 0.8);
    mesh.rotation.set(this.playerPitch, this.playerYaw, 0);
    this.scene.add(mesh);
    this.projectiles.push({
      x: mesh.position.x, y: mesh.position.y, z: mesh.position.z,
      vx: fwdX * speed, vy: fwdY * speed + (kind === 'PEBBLE' ? 2.4 : 1.1), vz: fwdZ * speed,
      kind, damage, age: 0, mesh,
    });
  }
  public toggleAstralProjection(maxSec = 18): boolean {
    if (this.astralActive) {
      this.endAstralProjection(false);
      return false;
    }
    this.astralActive = true;
    this.astralMaxDuration = maxSec;
    this.astralTimer = maxSec;
    this.astralX = this.playerX;
    this.astralY = this.playerY + WORLD_CONSTANTS.PLAYER_EYE_HEIGHT;
    this.astralZ = this.playerZ;
    this.bodyMarkerMesh.visible = true;
    this.bodyMarkerMesh.position.set(this.playerX, this.playerY + 0.7, this.playerZ);
    return true;
  }
  private endAstralProjection(timedOut: boolean): void {
    this.astralActive = false;
    this.astralTimer = 0;
    this.bodyMarkerMesh.visible = false;
    this.callbacks.onAstralSnapBack(timedOut);
  }
  public startMistTransitionToLevel(levelId: number): void {
    if (this.pendingLevelSwap !== null) return;
    this.pendingLevelSwap = levelId;
    this.mistWashTarget = 1;
  }

  public setCinematicTitleMode(enabled: boolean): void { this.cinematicTitleMode = enabled; }
  public setSimulationFrozen(frozen: boolean): void { this.simulationFrozen = frozen; }
  public setGraphicsQuality(quality: GraphicsQuality): void { this.graphicsQuality = quality; }
  public setAtmosphereState(opts: {
    lanternOn: boolean;
    lanternLensId: string;
    dread: number;
    celestialId: CelestialId;
    directorFogSurge: number;
    activePetId: string | null;
    disguiseFaction: string | null;
  }): void {
    this.lanternOn = opts.lanternOn;
    this.lanternLensId = opts.lanternLensId;
    this.dread = opts.dread;
    this.celestialId = opts.celestialId;
    this.directorFogSurge = opts.directorFogSurge;
    this.activePetId = opts.activePetId;
    this.disguiseFaction = opts.disguiseFaction;
  }

  public syncWorldState(state: {
    currentLevel: number;
    relicIds: string[];
    shardIds: string[];
    loreIds: string[];
    fadedWallIds: string[];
    switchIds: string[];
    toolIds: string[];
    herbIds: string[];
    cairnIds: string[];
    openedBoxIds: string[];
    rescuedPrisonerIds: string[];
    ossuaryOpened: boolean;
    clockworkSolved: boolean;
    gateUnlocked: boolean;
    wardActive: boolean;
  }): void {
    this.currentLevel = state.currentLevel;
    this.collectedRelicIds = new Set(state.relicIds);
    this.collectedShardIds = new Set(state.shardIds);
    this.collectedLoreIds = new Set(state.loreIds);
    this.fadedWallIds = new Set(state.fadedWallIds);
    this.activatedSwitchIds = new Set(state.switchIds);
    this.collectedToolIds = new Set(state.toolIds);
    this.collectedHerbIds = new Set(state.herbIds);
    this.stackedCairnIds = new Set(state.cairnIds);
    this.openedBoxIds = new Set(state.openedBoxIds);
    this.rescuedPrisonerIds = new Set(state.rescuedPrisonerIds);
    this.ossuaryOpened = state.ossuaryOpened;
    this.clockworkSolved = state.clockworkSolved;
    this.gateUnlocked = state.gateUnlocked;
    this.wardActive = state.wardActive;

    for (const id of this.fadedWallIds) this.wallAlpha.set(id, 0);
    if (this.currentLevel >= 2 && this.bossAlive && !this.wardenActive) {
      this.wardenActive = true;
      this.bossMaxHp = 280 + this.currentLevel * 85;
      this.bossHp = this.bossMaxHp;
      this.placeWardenAwayFromPlayer(26);
    } else if (state.relicIds.length >= WORLD_CONSTANTS.WARDEN_AWAKEN_RELICS && !this.wardenAwakened && this.bossAlive) {
      this.wardenAwakened = true;
      this.wardenActive = true;
      this.placeWardenAwayFromPlayer(28);
      this.callbacks.onWardenAwakened();
    }
  }

  public teleportTo(x: number, z: number, yaw = 0): void {
    this.playerX = x;
    this.playerZ = z;
    this.playerY = sampleWalkableHeight(x, z);
    this.playerYaw = yaw;
    this.playerPitch = 0.04;
    this.velY = 0;
    this.isGrounded = true;
    this.hurtShake = 0;
    this.petX = x + 1.8;
    this.petZ = z + 1.2;
  }

  public getPlayerSnapshot(): PlayerSnapshot {
    return { x: this.playerX, y: this.playerY, z: this.playerZ, yaw: this.playerYaw, pitch: this.playerPitch };
  }
  public getLastHudSnapshot(): HudSnapshot | null { return this.lastHudSnapshot; }
  public resetWardenAwayFromPlayer(fullReset = false): void {
    if (fullReset) {
      this.wardenAwakened = false;
      this.wardenActive = false;
      this.wardenStunTimer = 0;
      this.bossAlive = true;
      this.bossHp = 320;
      this.bossMaxHp = 320;
      return;
    }
    if (this.wardenAwakened) {
      this.wardenStunTimer = 3.5;
      this.placeWardenAwayFromPlayer(30);
    }
  }
  private placeWardenAwayFromPlayer(minDist: number): void {
    const len = Math.max(1, Math.hypot(this.playerX, this.playerZ));
    this.wardenX = clamp(-(this.playerX / len) * Math.max(minDist, 32), -58, 58);
    this.wardenZ = clamp(-(this.playerZ / len) * Math.max(minDist, 32), -58, 58);
  }
  public resetWildlife(): void {
    this.animals.forEach((a) => { a.x = a.spawn.homeX; a.z = a.spawn.homeZ; a.alive = true; a.respawnTimer = 0; });
    this.piranhas.forEach((p) => { p.x = p.homeX; p.z = p.homeZ; p.scatterTimer = 0; });
  }
  public harvestAnimal(animalId: string): AnimalSpawn | null {
    const agent = this.animals.find((a) => a.spawn.id === animalId && a.alive);
    if (!agent) return null;
    agent.alive = false;
    agent.respawnTimer = 38;
    return agent.spawn;
  }
  public repelWardenFromBell(bellX: number, bellZ: number): boolean {
    if (!this.wardenActive) return false;
    const dx = this.wardenX - bellX, dz = this.wardenZ - bellZ;
    const dist = Math.max(0.5, Math.hypot(dx, dz));
    if (dist < 42) {
      this.wardenStunTimer = 6.0;
      this.wardenX = clamp(this.wardenX + (dx / dist) * 16, -65, 65);
      this.wardenZ = clamp(this.wardenZ + (dz / dist) * 16, -65, 65);
      return true;
    }
    return false;
  }
  public triggerEchoPulse(): { success: boolean; stunnedWarden: boolean; scatteredPiranhas: number; fadedWalls: number; parried: boolean } {
    if (this.beaconCooldown > 0.05) {
      return { success: false, stunnedWarden: false, scatteredPiranhas: 0, fadedWalls: 0, parried: false };
    }
    this.beaconCooldown = 3.0;
    this.beaconTimer = 3.2;
    this.parryWindowTimer = 0.45;
    this.beaconPos.set(this.playerX, this.playerY + 1.4, this.playerZ);

    let targetX = 0, targetZ = 0, bestDist = Infinity;
    for (const relic of RELICS) {
      if (this.collectedRelicIds.has(relic.id)) continue;
      const d = Math.hypot(relic.x - this.playerX, relic.z - this.playerZ);
      if (d < bestDist) {
        bestDist = d; targetX = relic.x; targetZ = relic.z;
        this.beaconColor.setRGB(relic.r, relic.g, relic.b);
      }
    }
    if (bestDist === Infinity) this.beaconColor.setRGB(1, 0.84, 0.44);
    const targetY = sampleWalkableHeight(targetX, targetZ) + 2.2;

    for (let i = 0; i < this.wispCount; i++) {
      const w = this.wisps[i];
      const frac = i / this.wispCount, ang = frac * Math.PI * 2;
      w.active = true; w.age = -frac * 0.45; w.life = 2.6 + (i % 5) * 0.14;
      w.sx = this.playerX + Math.cos(ang) * 0.6; w.sy = this.playerY + 1.35 + (i % 3) * 0.25; w.sz = this.playerZ + Math.sin(ang) * 0.6;
      w.tx = targetX + Math.cos(ang * 2) * 1.4; w.ty = targetY + (i % 4) * 0.4; w.tz = targetZ + Math.sin(ang * 2) * 1.4;
    }

    let fadedWalls = 0;
    for (const wall of ILLUSORY_WALLS) {
      if (this.fadedWallIds.has(wall.id)) continue;
      if (Math.hypot(wall.x - this.playerX, wall.z - this.playerZ) <= 13.5) {
        this.fadedWallIds.add(wall.id); fadedWalls++;
        this.callbacks.onIllusoryWallFaded(wall.id);
      }
    }

    let stunnedWarden = false;
    let parried = false;
    if (this.wardenActive) {
      const dx = this.wardenX - this.playerX, dz = this.wardenZ - this.playerZ;
      const d = Math.hypot(dx, dz);
      if (d <= 16.5) {
        stunnedWarden = true;
        if (d <= 5.5) { parried = true; this.bossHp = Math.max(0, this.bossHp - 42); this.callbacks.onParrySuccess('Hollow Warden'); }
        this.wardenStunTimer = 4.6;
        const n = Math.max(0.5, d);
        this.wardenX = clamp(this.wardenX + (dx / n) * 10.5, -65, 65);
        this.wardenZ = clamp(this.wardenZ + (dz / n) * 10.5, -65, 65);
      }
    }

    let scatteredPiranhas = 0;
    for (const p of this.piranhas) {
      if (Math.hypot(p.x - this.playerX, p.z - this.playerZ) <= 14) { p.scatterTimer = 4.5; scatteredPiranhas++; }
    }
    for (const e of this.horrorEnemies) {
      if (!e.alive || e.levelId !== this.currentLevel) continue;
      if (Math.hypot(e.x - this.playerX, e.z - this.playerZ) <= 12) { e.stunTimer = 3.8; }
    }

    return { success: true, stunnedWarden, scatteredPiranhas, fadedWalls, parried };
  }
  public triggerHurtShake(intensity = 0.55): void { this.hurtShake = Math.max(this.hurtShake, intensity); }

  private stepSimulation(rawDt: number): void {
    const dt = this.hitStopTimer > 0 ? (this.hitStopTimer -= rawDt, rawDt * 0.12) : rawDt;
    const worldDt = this.timeSlowTimer > 0 ? (this.timeSlowTimer = Math.max(0, this.timeSlowTimer - dt), dt * 0.35) : dt;
    this.elapsed += dt;
    if (this.beaconCooldown > 0) this.beaconCooldown = Math.max(0, this.beaconCooldown - dt);
    if (this.beaconTimer > 0) this.beaconTimer = Math.max(0, this.beaconTimer - dt);
    if (this.hurtShake > 0) this.hurtShake = Math.max(0, this.hurtShake - dt * 1.9);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.parryWindowTimer > 0) this.parryWindowTimer = Math.max(0, this.parryWindowTimer - dt);
    if (this.spiritSightTimer > 0) this.spiritSightTimer = Math.max(0, this.spiritSightTimer - dt);

    // Smooth Mist-Wash level transition
    this.mistWashAlpha = lerp(this.mistWashAlpha, this.mistWashTarget, Math.min(1, dt * 3.2));
    if (this.pendingLevelSwap !== null && this.mistWashAlpha >= 0.92) {
      const target = this.pendingLevelSwap;
      this.pendingLevelSwap = null;
      this.callbacks.onLevelSwapReady(target);
      this.mistWashTarget = 0;
    }

    if (this.cinematicTitleMode) {
      const a = this.elapsed * 0.14;
      const cx = Math.sin(a) * 26;
      const cz = 18 + Math.cos(a) * 16;
      this.camera.position.set(cx, Math.max(sampleHeight(cx, cz) + 8.5, 11.5), cz);
      this.camera.lookAt(0, 5.2, -2);
    } else {
      if (!this.simulationFrozen) {
        if (this.astralActive) {
          this.stepAstralProjection(dt);
        } else {
          this.stepPlayerPhysics(dt);
          this.checkClockworkSwitches();
          this.stepHollowWardenAI(worldDt);
          this.stepHorrorEnemiesAI(worldDt);
          this.stepPiranhasAI(worldDt);
          this.stepAnimalsAI(worldDt);
          this.stepProjectiles(worldDt);
          this.stepPlacedLights(worldDt);
        }
      }

      if (this.astralActive) {
        this.camera.position.set(this.astralX, this.astralY, this.astralZ);
      } else {
        const bobOffset = Math.sin(this.bobTimer) * (this.sprintHeld ? 0.085 : 0.05) * (Math.hypot(this.moveX, this.moveZ) > 0.1 && this.isGrounded ? 1 : 0);
        const shakeX = (Math.random() - 0.5) * 0.25 * this.hurtShake;
        const shakeY = (Math.random() - 0.5) * 0.2 * this.hurtShake;
        this.camera.position.set(this.playerX + shakeX, this.playerY + WORLD_CONSTANTS.PLAYER_EYE_HEIGHT + bobOffset + shakeY, this.playerZ);
      }
      // Soft lock-on camera assist
      if (this.lockedEnemyId && !this.astralActive) {
        let tx = this.wardenX, tz = this.wardenZ;
        if (this.lockedEnemyId !== 'BOSS') {
          const e = this.horrorEnemies.find((en) => en.id === this.lockedEnemyId && en.alive);
          if (e) { tx = e.x; tz = e.z; } else this.lockedEnemyId = null;
        }
        if (this.lockedEnemyId) {
          const desiredYaw = bearingAngle(this.playerX, this.playerZ, tx, tz);
          this.playerYaw = lerpAngle(this.playerYaw, desiredYaw, Math.min(1, dt * 6));
        }
      }
      this.camera.rotation.y = this.playerYaw;
      this.camera.rotation.x = this.playerPitch;
      this.camera.rotation.z = 0;
    }

    // Companion pet follow
    this.petMesh.visible = this.activePetId !== null;
    if (this.activePetId) {
      const targetX = this.playerX + Math.cos(this.playerYaw) * 1.9;
      const targetZ = this.playerZ - Math.sin(this.playerYaw) * 1.9;
      this.petX = lerp(this.petX, targetX, Math.min(1, dt * 3.5));
      this.petZ = lerp(this.petZ, targetZ, Math.min(1, dt * 3.5));
      const py = this.activePetId === 'pet_owl' ? sampleWalkableHeight(this.petX, this.petZ) + 2.8 : sampleWalkableHeight(this.petX, this.petZ) + 0.28;
      this.petMesh.position.set(this.petX, py + Math.sin(this.elapsed * 4) * 0.08, this.petZ);
      this.petMesh.rotation.y = this.playerYaw;
    }

    // Monolith & Ossuary desat
    this.monolithSink = lerp(this.monolithSink, this.ossuaryOpened ? 7.8 : 0, Math.min(1, dt * 1.6));
    this.ossuaryMonolith.position.y = this.ossuaryMonolithBaseY - this.monolithSink;
    const ossDist = Math.hypot(this.playerX - WORLD_CONSTANTS.OSSUARY_X, this.playerZ - WORLD_CONSTANTS.OSSUARY_Z);
    const targetDesat = this.currentLevel === 3 ? 0.68 : (!this.cinematicTitleMode && ossDist < 22 ? clamp(1 - (ossDist - 12) / 10, 0, 0.85) : 0);
    this.ossuaryDesat = lerp(this.ossuaryDesat, targetDesat, Math.min(1, dt * 2.2));

    // Wisps
    let dirtyWisp = false;
    for (let i = 0; i < this.wispCount; i++) {
      const w = this.wisps[i];
      if (!w.active) continue;
      w.age += dt;
      if (w.age >= w.life) { w.active = false; this.wispPosArr[i * 3 + 1] = -999; dirtyWisp = true; continue; }
      if (w.age < 0) continue;
      const t = clamp(w.age / w.life, 0, 1);
      const ease = 1 - Math.pow(1 - t, 2.2);
      this.wispPosArr[i * 3] = lerp(w.sx, w.tx, ease) + Math.cos(this.elapsed * 3 + w.phase) * 0.45 * (1 - t);
      this.wispPosArr[i * 3 + 1] = lerp(w.sy, w.ty, ease) + Math.sin(t * Math.PI) * 5.2;
      this.wispPosArr[i * 3 + 2] = lerp(w.sz, w.tz, ease) + Math.sin(this.elapsed * 2.5 + w.phase) * 0.45 * (1 - t);
      dirtyWisp = true;
    }
    if (dirtyWisp) this.wispPosAttr.needsUpdate = true;

    this.updateDynamicMeshes(dt);

    // Emit HUD snapshot ~20Hz
    this.hudReportAccum += dt;
    if (!this.cinematicTitleMode && this.hudReportAccum >= 0.05) {
      this.hudReportAccum = 0;
      const inWater = this.isPlayerInWater();
      const lvl = LEVELS_CATALOG[this.currentLevel - 1];
      const snap: HudSnapshot = {
        player: this.getPlayerSnapshot(),
        interactPrompt: this.findNearestInteractable(),
        beaconCooldownFraction: clamp(this.beaconCooldown / 3.0, 0, 1),
        zoneName: this.resolveZoneName(),
        isSprinting: this.sprintHeld && Math.hypot(this.moveX, this.moveZ) > 0.1,
        inWater,
        inShadow: !this.lanternOn && Math.hypot(this.playerX, this.playerZ) > 12,
        piranhaAlert: this.piranhaAlert,
        piranhaThreatLevel: this.piranhaThreatLevel,
        visibleAnimals: this.animals.filter((a) => a.alive).map((a) => ({ x: a.x, z: a.z, kind: a.spawn.kind })),
        wardenActive: this.wardenActive && this.bossAlive,
        wardenX: this.wardenX,
        wardenZ: this.wardenZ,
        wardenDistance: this.wardenActive ? Math.hypot(this.wardenX - this.playerX, this.wardenZ - this.playerZ) : 999,
        wardenStunned: this.wardenStunTimer > 0,
        threatArcAngle: this.threatArcAngle,
        lockedTargetName: this.lockedEnemyId === 'BOSS' ? (lvl?.bossName ?? 'Boss') : (this.horrorEnemies.find((e) => e.id === this.lockedEnemyId)?.name ?? null),
        astralActive: this.astralActive,
        astralTimeLeft: this.astralTimer,
        bossHp: this.bossHp,
        bossMaxHp: this.bossMaxHp,
        bossName: this.wardenActive && this.bossAlive ? (lvl?.bossName ?? 'The Hollow Warden') : null,
        mistWashAlpha: this.mistWashAlpha,
        levelId: this.currentLevel,
        enemyDots: this.horrorEnemies.filter((e) => e.alive && e.levelId === this.currentLevel).map((e) => ({ x: e.x, z: e.z, kind: e.kind })),
        npcDots: MAJOR_NPCS.filter((n) => n.levelId === this.currentLevel).map((n) => ({ x: n.x, z: n.z, name: n.name })),
        boxDots: this.miniBoxes.filter((b) => !b.opened && b.levelId === this.currentLevel).map((b) => ({ x: b.x, z: b.z, kind: b.kind })),
        exitDots: (lvl?.exits ?? []).map((ex) => ({ x: ex.x, z: ex.z, label: ex.label })),
      };
      this.lastHudSnapshot = snap;
      this.callbacks.onHudSnapshot(snap);
    }
  }

  private stepAstralProjection(dt: number): void {
    this.astralTimer -= dt;
    if (this.astralTimer <= 0) {
      this.endAstralProjection(true);
      return;
    }
    const speed = 11.5;
    const fwdX = -Math.sin(this.playerYaw), fwdZ = -Math.cos(this.playerYaw);
    const rightX = Math.cos(this.playerYaw), rightZ = -Math.sin(this.playerYaw);
    const nx = this.astralX + (rightX * this.moveX + fwdX * this.moveZ) * speed * dt;
    const nz = this.astralZ + (rightZ * this.moveX + fwdZ * this.moveZ) * speed * dt;
    if (Math.hypot(nx - this.playerX, nz - this.playerZ) <= 25) {
      this.astralX = nx;
      this.astralZ = nz;
      this.astralY = Math.max(sampleWalkableHeight(nx, nz) + 1.8, this.astralY);
    } else {
      this.endAstralProjection(true);
    }
  }

  private stepPlayerPhysics(dt: number): void {
    let candX = this.playerX;
    let candZ = this.playerZ;
    const inWater = this.isPlayerInWater();

    if (this.dodgeTimer > 0) {
      this.dodgeTimer = Math.max(0, this.dodgeTimer - dt);
      candX += this.dodgeVx * dt;
      candZ += this.dodgeVz * dt;
    } else {
      const mag = Math.hypot(this.moveX, this.moveZ);
      const nx = mag > 1 ? this.moveX / mag : this.moveX;
      const nz = mag > 1 ? this.moveZ / mag : this.moveZ;
      const speed = (this.sprintHeld ? 10.2 : 6.4) * (inWater ? 0.68 : 1.0);
      const fwdX = -Math.sin(this.playerYaw), fwdZ = -Math.cos(this.playerYaw);
      const rightX = Math.cos(this.playerYaw), rightZ = -Math.sin(this.playerYaw);
      candX += (rightX * nx + fwdX * nz) * speed * dt;
      candZ += (rightZ * nx + fwdZ * nz) * speed * dt;
      if (mag > 0.1 && this.isGrounded) {
        this.bobTimer += dt * (this.sprintHeld ? 12.5 : 8.5);
        this.footstepAccum += dt * (this.sprintHeld ? 1.55 : 1.0);
        if (this.footstepAccum >= 0.48) {
          this.footstepAccum = 0;
          if (inWater) {
            this.rippleOrigin.set(this.playerX, this.playerZ);
            this.rippleTime = this.elapsed;
          }
          this.callbacks.onFootstep(inWater);
        }
      }
    }

    const r = Math.hypot(candX, candZ);
    if (r > WORLD_CONSTANTS.PLAYABLE_RADIUS) {
      candX = (candX / r) * WORLD_CONSTANTS.PLAYABLE_RADIUS;
      candZ = (candZ / r) * WORLD_CONSTANTS.PLAYABLE_RADIUS;
    }
    if (sampleWalkableHeight(candX, candZ) < WORLD_CONSTANTS.WATER_LEVEL - 1.55) {
      candX = this.playerX; candZ = this.playerZ;
    }

    // O(1) Spatial Hash Grid collider check
    const pr = WORLD_CONSTANTS.PLAYER_RADIUS;
    for (const c of this.spatialGrid.query(candX, candZ, pr + 2.5)) {
      const dx = candX - c.x, dz = candZ - c.z;
      const minD = c.radius + pr;
      const dSq = dx * dx + dz * dz;
      if (dSq < minD * minD && dSq > 0.0001) {
        const d = Math.sqrt(dSq);
        candX = c.x + (dx / d) * minD;
        candZ = c.z + (dz / d) * minD;
      }
    }

    for (const wall of ILLUSORY_WALLS) {
      if (this.fadedWallIds.has(wall.id) || this.currentLevel !== 1) continue;
      const dx = candX - wall.x, dz = candZ - wall.z;
      const minD = wall.radius * 0.65 + pr;
      const d = Math.hypot(dx, dz);
      if (d < minD && d > 0.001) { candX = wall.x + (dx / d) * minD; candZ = wall.z + (dz / d) * minD; }
    }

    if (!this.ossuaryOpened && this.currentLevel === 1) {
      const dx = candX - WORLD_CONSTANTS.OSSUARY_X, dz = candZ - WORLD_CONSTANTS.OSSUARY_Z;
      const minD = 2.6 + pr;
      const d = Math.hypot(dx, dz);
      if (d < minD && d > 0.001) { candX = WORLD_CONSTANTS.OSSUARY_X + (dx / d) * minD; candZ = WORLD_CONSTANTS.OSSUARY_Z + (dz / d) * minD; }
    }

    this.playerX = candX; this.playerZ = candZ;
    const groundY = sampleWalkableHeight(this.playerX, this.playerZ);
    this.velY -= 14.5 * dt;
    this.playerY += this.velY * dt;
    if (this.playerY <= groundY) { this.playerY = groundY; this.velY = 0; this.isGrounded = true; }
  }

  private stepHorrorEnemiesAI(dt: number): void {
    this.threatArcAngle = null;
    let closestThreatDist = 18;
    const fwdX = -Math.sin(this.playerYaw), fwdZ = -Math.cos(this.playerYaw);

    for (const e of this.horrorEnemies) {
      if (!e.alive || e.levelId !== this.currentLevel) { e.mesh.visible = false; continue; }
      e.mesh.visible = true;
      if (e.attackCooldown > 0) e.attackCooldown = Math.max(0, e.attackCooldown - dt);
      if (e.stunTimer > 0) { e.stunTimer = Math.max(0, e.stunTimer - dt); continue; }

      const dx = this.playerX - e.x, dz = this.playerZ - e.z;
      const d = Math.hypot(dx, dz);
      if (d < closestThreatDist) {
        closestThreatDist = d;
        this.threatArcAngle = bearingAngle(this.playerX, this.playerZ, e.x, e.z) - this.playerYaw;
      }

      if (e.kind === 'ASHEN_CHOIR') {
        if (this.disguiseFaction === 'ASHEN_CHOIR') continue;
        // Weeping-Angel rule: freeze when illuminated by lantern ON & looked at!
        const toEx = (e.x - this.playerX) / Math.max(0.1, d);
        const toEz = (e.z - this.playerZ) / Math.max(0.1, d);
        const dot = fwdX * toEx + fwdZ * toEz;
        const watched = this.lanternOn && dot > 0.55 && d < 22;
        if (watched) continue;
        if (d < 24) {
          e.x += (dx / Math.max(0.1, d)) * 4.4 * dt;
          e.z += (dz / Math.max(0.1, d)) * 4.4 * dt;
          e.yaw = Math.atan2(dx, dz);
        }
      } else if (e.kind === 'DROWNED_KEEPER') {
        const active = this.dread > 38 || this.celestialId === 'BLOOD_MOON' || this.currentLevel === 2;
        if (!active) { e.mesh.visible = false; continue; }
        if (d < 22) {
          e.x += (dx / Math.max(0.1, d)) * 3.1 * dt;
          e.z += (dz / Math.max(0.1, d)) * 3.1 * dt;
          e.yaw = Math.atan2(dx, dz);
        }
      } else if (e.kind === 'MIST_IMP') {
        if (d < 14) {
          e.x += (dx / Math.max(0.1, d)) * 4.8 * dt;
          e.z += (dz / Math.max(0.1, d)) * 4.8 * dt;
          e.yaw = Math.atan2(dx, dz);
          if (d < 2.2 && e.attackCooldown <= 0) {
            e.attackCooldown = 14;
            this.callbacks.onImpSteal();
            e.x -= (dx / Math.max(0.1, d)) * 12;
            e.z -= (dz / Math.max(0.1, d)) * 12;
          }
        }
        continue;
      } else if (e.kind === 'MIMIC_LANTERN') {
        if (d < 4.5 && !e.triggered) {
          e.triggered = true;
          this.callbacks.onEnemyHitPlayer(16, 'Mimic Lantern Ambush', 'scar_star_burned_eye');
          this.triggerHurtShake(0.65);
        }
        continue;
      }

      if (d < 2.1 && e.attackCooldown <= 0 && this.invulnTimer <= 0) {
        if (this.parryWindowTimer > 0) {
          e.stunTimer = 3.5;
          e.attackCooldown = 2.0;
          this.callbacks.onParrySuccess(e.name);
        } else {
          e.attackCooldown = 1.65;
          this.triggerHurtShake(0.5);
          this.callbacks.onEnemyHitPlayer(12, e.name, e.kind === 'ASHEN_CHOIR' ? 'scar_ash_brand' : undefined);
        }
      }
    }
  }

  private stepProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.age += dt;
      p.vy -= 12.0 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      p.mesh.position.set(p.x, p.y, p.z);

      let remove = p.age > 3.0 || p.y < sampleHeight(p.x, p.z) - 0.5;

      // Hit Boss
      if (!remove && this.wardenActive && this.bossAlive && Math.hypot(p.x - this.wardenX, p.z - this.wardenZ) < 2.4 && Math.abs(p.y - (sampleWalkableHeight(this.wardenX, this.wardenZ) + 2.0)) < 2.8) {
        this.bossHp = Math.max(0, this.bossHp - p.damage);
        if (p.kind === 'ARROW_SONIC') this.wardenStunTimer = 3.5;
        remove = true;
        if (this.bossHp <= 0) {
          this.bossAlive = false;
          this.wardenActive = false;
          this.callbacks.onEnemyDefeated('BOSS', LEVELS_CATALOG[this.currentLevel - 1]?.bossName ?? 'Hollow Warden', true, false, this.wardenX, this.wardenZ);
        }
      }
      // Hit horror enemies
      if (!remove) {
        for (const e of this.horrorEnemies) {
          if (!e.alive || e.levelId !== this.currentLevel) continue;
          if (Math.hypot(p.x - e.x, p.z - e.z) < 1.6) {
            e.hp -= p.kind === 'ARROW_EMBER' ? p.damage * 1.6 : p.damage;
            e.stunTimer = p.kind === 'ARROW_TETHER' ? 4.0 : 0.8;
            remove = true;
            if (e.hp <= 0) {
              e.alive = false; e.mesh.visible = false;
              this.callbacks.onEnemyDefeated(e.kind, e.name, false, false, e.x, e.z);
            }
            break;
          }
        }
      }
      // Hit wildlife
      if (!remove) {
        for (const a of this.animals) {
          if (!a.alive) continue;
          if (Math.hypot(p.x - a.x, p.z - a.z) < 1.6) {
            this.callbacks.onArrowHitAnimal(a.spawn.id);
            remove = true;
            break;
          }
        }
      }
      // Ring distant bells with Sonic arrow or Pebble!
      if (!remove) {
        for (const b of RESONANCE_BELLS) {
          if (Math.hypot(p.x - b.x, p.z - b.z) < 1.9) {
            this.callbacks.onBellShot(b.id);
            remove = true;
            break;
          }
        }
      }

      if (remove) {
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        this.projectiles.splice(i, 1);
      }
    }
  }

  private stepPlacedLights(dt: number): void {
    for (let i = this.placedLights.length - 1; i >= 0; i--) {
      const pl = this.placedLights[i];
      pl.life -= dt;
      if (pl.kind === 'SNARE' && this.wardenActive && Math.hypot(this.wardenX - pl.x, this.wardenZ - pl.z) < 2.8) {
        this.wardenStunTimer = 8.0;
        pl.life = 0;
      }
      if ((pl.kind === 'FLARE' || pl.kind === 'EMBER_SIGIL') && this.wardenActive && Math.hypot(this.wardenX - pl.x, this.wardenZ - pl.z) < 6.0) {
        this.bossHp = Math.max(0, this.bossHp - 18 * dt);
      }
      if (pl.life <= 0) {
        this.scene.remove(pl.mesh);
        pl.mesh.geometry.dispose();
        this.placedLights.splice(i, 1);
      }
    }
  }

  private isPlayerInWater(): boolean {
    const onPier = Math.abs(this.playerX) <= 2.7 && this.playerZ >= 41.5 && this.playerZ <= 52.5;
    if (onPier) return false;
    return sampleHeight(this.playerX, this.playerZ) < WORLD_CONSTANTS.WATER_LEVEL + 0.08;
  }

  private checkClockworkSwitches(): void {
    if (this.clockworkSolved || this.currentLevel !== 1) return;
    const expectedOrder = this.activatedSwitchIds.size + 1;
    for (const sw of CLOCKWORK_SWITCHES) {
      if (this.activatedSwitchIds.has(sw.id) || sw.order !== expectedOrder) continue;
      if (Math.hypot(this.playerX - sw.x, this.playerZ - sw.z) <= 2.1 && this.playerY >= 13.5) {
        this.activatedSwitchIds.add(sw.id);
        const solved = this.activatedSwitchIds.size >= CLOCKWORK_SWITCHES.length;
        if (solved) this.clockworkSolved = true;
        this.callbacks.onSwitchActivated(sw.id, sw.order, solved);
      }
    }
  }

  private stepHollowWardenAI(dt: number): void {
    if (!this.wardenActive || !this.bossAlive) return;
    if (this.disguiseFaction === 'WARDEN') return;
    if (this.wardenStunTimer > 0) { this.wardenStunTimer = Math.max(0, this.wardenStunTimer - dt); return; }
    const dx = this.playerX - this.wardenX, dz = this.playerZ - this.wardenZ;
    const dist = Math.hypot(dx, dz);
    // Lantern ON attracts Warden farther; Lantern OFF narrows sight range!
    if (!this.lanternOn && dist > 14 && this.celestialId !== 'BLOOD_MOON') return;
    if (dist < 22) this.threatArcAngle = bearingAngle(this.playerX, this.playerZ, this.wardenX, this.wardenZ) - this.playerYaw;
    const enraged = this.collectedRelicIds.size >= WORLD_CONSTANTS.WARDEN_ENRAGE_RELICS || this.celestialId === 'BLOOD_MOON';
    const speed = enraged ? (dist < 30 ? 5.2 : 4.2) : 2.95;
    if (dist > 0.2) {
      this.wardenX += (dx / dist) * speed * dt;
      this.wardenZ += (dz / dist) * speed * dt;
      this.wardenYaw = Math.atan2(dx, dz);
    }
    if (dist < 2.25 && this.invulnTimer <= 0) {
      if (this.parryWindowTimer > 0) {
        this.wardenStunTimer = 4.2;
        this.bossHp = Math.max(0, this.bossHp - 38);
        this.callbacks.onParrySuccess('Hollow Warden');
      } else {
        this.triggerHurtShake(0.8);
        this.callbacks.onWardenCatch();
      }
    }
  }

  private stepPiranhasAI(dt: number): void {
    if (this.piranhaBiteCooldown > 0) this.piranhaBiteCooldown = Math.max(0, this.piranhaBiteCooldown - dt);
    const onPier = Math.abs(this.playerX) <= 2.7 && this.playerZ >= 41.5 && this.playerZ <= 52.5;
    const inWater = !onPier && sampleHeight(this.playerX, this.playerZ) < WORLD_CONSTANTS.WATER_LEVEL + 0.08;
    const nearShore = !onPier && !inWater && isNearWaterEdge(this.playerX, this.playerZ, 2.2);
    const sleepUnderIce = this.celestialId === 'PALE_MOON';

    let closest = Infinity;
    for (const p of this.piranhas) {
      if (sleepUnderIce) continue;
      if (p.scatterTimer > 0) {
        p.scatterTimer = Math.max(0, p.scatterTimer - dt);
        const fx = p.x - this.playerX, fz = p.z - this.playerZ;
        const fn = Math.max(0.5, Math.hypot(fx, fz));
        const tx = p.x + (fx / fn) * 7.2 * dt, tz = p.z + (fz / fn) * 7.2 * dt;
        if (sampleHeight(tx, tz) < WORLD_CONSTANTS.WATER_LEVEL - 0.15) { p.x = tx; p.z = tz; p.yaw = Math.atan2(fx, fz); }
        continue;
      }
      const d = Math.hypot(this.playerX - p.x, this.playerZ - p.z);
      const chaseRange = inWater ? 32 : nearShore ? 18 : 0;
      if (chaseRange > 0 && d < chaseRange) {
        closest = Math.min(closest, d);
        const speed = (inWater ? 6.3 : 4.9) * (this.celestialId === 'BLOOD_MOON' ? 1.25 : 1.0);
        const dx = this.playerX - p.x, dz = this.playerZ - p.z, dn = Math.max(0.2, d);
        const tx = p.x + (dx / dn) * speed * dt, tz = p.z + (dz / dn) * speed * dt;
        if (sampleHeight(tx, tz) < WORLD_CONSTANTS.WATER_LEVEL + 0.06) { p.x = tx; p.z = tz; p.yaw = Math.atan2(dx, dz); }
        if ((inWater || nearShore) && d < 2.25 && this.piranhaBiteCooldown <= 0 && this.invulnTimer <= 0) {
          this.piranhaBiteCooldown = 0.68;
          const rawDmg = inWater ? 14 : 9;
          const dmg = this.wardActive ? Math.ceil(rawDmg * 0.5) : rawDmg;
          this.triggerHurtShake(0.45);
          this.callbacks.onPiranhaBite(dmg, inWater);
        }
      } else {
        const orbitA = this.elapsed * 0.8 + p.phase;
        const tx = p.homeX + Math.cos(orbitA) * 3.8, tz = p.homeZ + Math.sin(orbitA) * 3.8;
        const dx = tx - p.x, dz = tz - p.z, dn = Math.max(0.2, Math.hypot(dx, dz));
        const nx = p.x + (dx / dn) * 1.9 * dt, nz = p.z + (dz / dn) * 1.9 * dt;
        if (sampleHeight(nx, nz) < WORLD_CONSTANTS.WATER_LEVEL - 0.1) { p.x = nx; p.z = nz; p.yaw = Math.atan2(dx, dz); }
      }
    }
    this.piranhaAlert = !sleepUnderIce && (inWater || nearShore) && closest < 16;
    this.piranhaThreatLevel = this.piranhaAlert ? clamp(1 - closest / 16, 0, 1) : 0;
  }

  private stepAnimalsAI(dt: number): void {
    const fleeMult = this.collectedToolIds.has('tool_snare') ? 0.65 : 1.0;
    for (const a of this.animals) {
      if (!a.alive) { a.respawnTimer -= dt; if (a.respawnTimer <= 0) { a.alive = true; a.x = a.spawn.homeX; a.z = a.spawn.homeZ; } continue; }
      const dx = a.x - this.playerX, dz = a.z - this.playerZ, d = Math.hypot(dx, dz);
      const fleeRadius = this.sprintHeld ? 13.5 : 9.5;
      if (d < fleeRadius) {
        const fn = Math.max(0.2, d);
        const speed = (a.spawn.kind === AnimalKind.STAG ? 6.0 : 5.2) * fleeMult;
        const tx = a.x + (dx / fn) * speed * dt, tz = a.z + (dz / fn) * speed * dt;
        if (sampleHeight(tx, tz) > WORLD_CONSTANTS.WATER_LEVEL + 0.35 && Math.hypot(tx, tz) < 88) {
          a.x = tx; a.z = tz; a.yaw = lerpAngle(a.yaw, Math.atan2(dx, dz), Math.min(1, dt * 8));
        }
      } else {
        a.wanderTimer -= dt;
        if (a.wanderTimer <= 0) {
          a.wanderTimer = 2.6 + Math.random() * 3.5;
          const backDx = a.spawn.homeX - a.x, backDz = a.spawn.homeZ - a.z;
          const baseAng = Math.hypot(backDx, backDz) > 12 ? Math.atan2(backDz, backDx) : Math.random() * Math.PI * 2;
          const ang = baseAng + (Math.random() - 0.5) * 1.1;
          a.dirX = Math.cos(ang); a.dirZ = Math.sin(ang);
        }
        const tx = a.x + a.dirX * 1.25 * dt, tz = a.z + a.dirZ * 1.25 * dt;
        if (sampleHeight(tx, tz) > WORLD_CONSTANTS.WATER_LEVEL + 0.35 && Math.hypot(tx, tz) < 88) {
          a.x = tx; a.z = tz; a.yaw = lerpAngle(a.yaw, Math.atan2(a.dirX, a.dirZ), Math.min(1, dt * 3.5));
        }
      }
    }
  }

  private updateDynamicMeshes(dt: number): void {
    this.gateOuter.rotation.z = this.elapsed * (this.gateUnlocked ? 0.55 : 0.16);
    this.gateInner.rotation.y = -this.elapsed * (this.gateUnlocked ? 0.9 : 0.25);
    this.gateCore.visible = this.gateUnlocked;
    this.gateBeam.visible = this.gateUnlocked;
    if (this.gateUnlocked) {
      this.gateCore.rotation.y = this.elapsed * 1.4;
      this.gateCore.position.y = 6.2 + Math.sin(this.elapsed * 2.1) * 0.24;
    }

    for (const relic of RELICS) {
      const entry = this.relicMeshes.get(relic.id);
      if (!entry) continue;
      const hidden = this.collectedRelicIds.has(relic.id) || this.currentLevel !== 1;
      entry.mesh.visible = !hidden; entry.beam.visible = !hidden;
      if (!hidden) { entry.mesh.rotation.y = this.elapsed * 0.85; entry.mesh.position.y = entry.baseY + Math.sin(this.elapsed * 2 + relic.x) * 0.28; }
    }
    for (const shard of SHARDS) {
      const entry = this.shardMeshes.get(shard.id);
      if (!entry) continue;
      const locked = (shard.id === 'shard_ossuary_vault' && !this.ossuaryOpened) || (shard.id === 'shard_spire_crown' && !this.clockworkSolved);
      const hidden = this.collectedShardIds.has(shard.id) || locked || this.currentLevel !== 1;
      entry.mesh.visible = !hidden;
      if (!hidden) { entry.mesh.rotation.y = -this.elapsed * 1.3; entry.mesh.position.y = entry.baseY + Math.sin(this.elapsed * 2.6 + shard.z) * 0.2; }
    }
    for (const note of LORE_NOTES) {
      const entry = this.loreMeshes.get(note.id);
      if (!entry) continue;
      const hidden = this.collectedLoreIds.has(note.id) || (note.hiddenUntilSolved && !this.clockworkSolved) || this.currentLevel !== 1;
      entry.mesh.visible = !hidden;
      if (!hidden) { entry.mesh.rotation.y = this.elapsed * 1.1; entry.mesh.position.y = entry.baseY + Math.sin(this.elapsed * 2.2 + note.x) * 0.14; }
    }

    const gearSpeed = this.timeSlowTimer > 0 ? 0.05 : this.clockworkSolved ? 1.1 : 0.14;
    if (this.gearMeshes[0]) this.gearMeshes[0].rotation.y = this.elapsed * gearSpeed;
    if (this.gearMeshes[1]) this.gearMeshes[1].rotation.y = -this.elapsed * gearSpeed * 1.5;
    if (this.gearMeshes[2]) this.gearMeshes[2].rotation.y = this.elapsed * gearSpeed * 1.7;

    for (const sw of CLOCKWORK_SWITCHES) {
      const entry = this.switchMeshes.get(sw.id);
      if (!entry) continue;
      const lit = this.activatedSwitchIds.has(sw.id);
      entry.mat.uniforms.uColorTint.value.setRGB(lit ? 1 : 0.36, lit ? 0.84 : 0.56, lit ? 0.34 : 0.62);
      entry.mat.uniforms.uTintEmissive.value = lit ? 1.15 : 0.15;
    }

    for (const wall of ILLUSORY_WALLS) {
      const entry = this.illusoryMeshes.get(wall.id);
      if (!entry) continue;
      const target = this.fadedWallIds.has(wall.id) || this.currentLevel !== 1 ? 0 : 0.72;
      const cur = this.wallAlpha.get(wall.id) ?? 0.72;
      const next = lerp(cur, target, Math.min(1, dt * 2.8));
      this.wallAlpha.set(wall.id, next);
      entry.mesh.visible = next > 0.02;
      entry.mat.uniforms.uOpacity.value = next;
    }

    this.wardenMesh.visible = this.wardenActive && this.bossAlive;
    if (this.wardenMesh.visible) {
      this.wardenMesh.position.set(this.wardenX, sampleWalkableHeight(this.wardenX, this.wardenZ) + Math.sin(this.elapsed * 2.8) * 0.22, this.wardenZ);
      this.wardenMesh.rotation.y = this.wardenYaw;
      this.wardenMat.uniforms.uColorTint.value.setRGB(this.wardenStunTimer > 0 ? 0.45 : 1, this.wardenStunTimer > 0 ? 0.88 : 1, 1);
      this.wardenMat.uniforms.uTintEmissive.value = this.wardenStunTimer > 0 ? 0.9 : 0;
    }

    for (const p of this.piranhas) {
      p.mesh.position.set(p.x, WORLD_CONSTANTS.WATER_LEVEL - 0.12 + Math.sin(this.elapsed * 5 + p.phase) * 0.08, p.z);
      p.mesh.rotation.y = p.yaw + Math.sin(this.elapsed * 10 + p.phase) * 0.16;
    }
    for (const a of this.animals) {
      a.mesh.visible = a.alive;
      if (!a.alive) continue;
      const hop = a.spawn.kind === AnimalKind.RABBIT ? Math.abs(Math.sin(this.elapsed * 4.5 + a.phase)) * 0.18 : 0;
      a.mesh.position.set(a.x, sampleWalkableHeight(a.x, a.z) + hop, a.z);
      a.mesh.rotation.y = a.yaw;
    }
    for (const e of this.horrorEnemies) {
      if (!e.alive || e.levelId !== this.currentLevel) continue;
      e.mesh.position.set(e.x, sampleWalkableHeight(e.x, e.z) + 1.0 + Math.sin(this.elapsed * 3.2) * 0.12, e.z);
      e.mesh.rotation.y = e.yaw;
      if (this.spiritSightTimer > 0) e.mat.uniforms.uTintEmissive.value = 1.6;
      else e.mat.uniforms.uTintEmissive.value = e.stunTimer > 0 ? 0.9 : 0;
    }
    for (const b of this.miniBoxes) {
      b.mesh.visible = !b.opened && !this.openedBoxIds.has(b.id) && b.levelId === this.currentLevel;
      if (b.mesh.visible && b.kind === 'MIMIC') {
        // Subtle breathing lid animation reveals Mimic chests to observant players!
        b.mesh.scale.set(1, 1 + Math.sin(this.elapsed * 3.8) * 0.07, 1);
      }
      if (b.mesh.visible && this.spiritSightTimer > 0) {
        b.mat.uniforms.uTintEmissive.value = 1.4;
      } else {
        b.mat.uniforms.uTintEmissive.value = 0;
      }
    }
    for (const npc of this.npcMeshes.values()) {
      npc.mesh.visible = npc.levelId === this.currentLevel;
      if (npc.mesh.visible) npc.mesh.position.y = sampleWalkableHeight(npc.x, npc.z) + 1.0 + Math.sin(this.elapsed * 1.9 + npc.x) * 0.12;
    }
    for (const pr of this.prisonerMeshes.values()) {
      pr.mesh.visible = pr.levelId === this.currentLevel && !this.rescuedPrisonerIds.has(pr.id);
      if (pr.mesh.visible) pr.mesh.rotation.y = this.elapsed * 0.45;
    }
    for (const ex of this.exitPortalMeshes) {
      const vis = ex.levelId === this.currentLevel;
      ex.mesh.visible = vis; ex.beam.visible = vis;
      if (vis) ex.mesh.rotation.z = this.elapsed * 0.5;
    }
    this.flameMeshes.forEach((fm, idx) => { fm.scale.set(1, 0.88 + 0.16 * Math.sin(this.elapsed * 8.5 + idx * 1.9), 1); fm.rotation.y = this.elapsed * 0.6 + idx; });
    for (const herb of WORLD_HERBS) {
      const entry = this.herbMeshes.get(herb.id);
      if (!entry) continue;
      entry.mesh.visible = !this.collectedHerbIds.has(herb.id) && this.currentLevel === 1;
      if (entry.mesh.visible) entry.mesh.rotation.y = this.elapsed * 0.9;
    }
    for (const tool of HUNTING_TOOLS) {
      const entry = this.toolMeshes.get(tool.id);
      if (!entry) continue;
      entry.mesh.visible = !this.collectedToolIds.has(tool.id) && this.currentLevel === 1;
      if (entry.mesh.visible) { entry.mesh.rotation.y = this.elapsed * 1.25; entry.mesh.position.y = entry.baseY + Math.sin(this.elapsed * 2.4 + tool.x) * 0.14; }
    }
    for (const cairn of CAIRN_SITES) {
      const mesh = this.cairnMeshes.get(cairn.id);
      if (mesh) mesh.visible = this.stackedCairnIds.has(cairn.id) && this.currentLevel === 1;
    }
  }

  private renderScene(): void {
    const progress = clamp(this.collectedRelicIds.size / RELICS.length, 0, 1);
    const highQ = this.graphicsQuality === GraphicsQuality.HIGH ? 1 : 0;
    const lvl = LEVELS_CATALOG[this.currentLevel - 1] ?? LEVELS_CATALOG[0];
    const cel = CELESTIAL_META[this.celestialId];
    const hall = clamp((this.dread - 60) / 40, 0, 1);

    this.tmpCamPos.copy(this.camera.position);
    this.tmpLanternPos.set(this.playerX, this.playerY + 1.45, this.playerZ);

    // Lens color & intensity
    if (this.lanternLensId === 'lens_spirit') this.tmpLanternColor.setRGB(0.28, 0.86, 1.0);
    else if (this.lanternLensId === 'lens_truth') this.tmpLanternColor.setRGB(1.0, 0.24, 0.34);
    else if (this.lanternLensId === 'lens_sunglass') this.tmpLanternColor.setRGB(1.0, 0.95, 0.65);
    else this.tmpLanternColor.setRGB(1.0, 0.72, 0.34);

    const baseFlicker = this.lanternOn ? (1.48 + 0.12 * Math.sin(this.elapsed * 5.2) + 0.06 * Math.sin(this.elapsed * 11.7)) : 0.0;
    const lanternIntensity = this.celestialId === 'DARK_SUN' ? baseFlicker * 0.5 : baseFlicker;
    const beaconInt = this.beaconTimer > 0 ? clamp(this.beaconTimer / 0.85, 0, 1) * 2.8 : 0;

    // Blend level palette + celestial mood
    this.tmpMoonDir.set(-0.32 + progress * 0.45, 0.44 - progress * 0.06, -0.84).normalize();
    this.tmpMoonColor.setRGB(
      lerp(lvl.palette.moon[0], cel.moonTint[0], 0.55),
      lerp(lvl.palette.moon[1], cel.moonTint[1], 0.55),
      lerp(lvl.palette.moon[2], cel.moonTint[2], 0.55),
    );
    this.tmpFogColor.setRGB(
      lerp(lvl.palette.fog[0], cel.fogTint[0], 0.58),
      lerp(lvl.palette.fog[1], cel.fogTint[1], 0.58),
      lerp(lvl.palette.fog[2], cel.fogTint[2], 0.58),
    );
    this.tmpZenithColor.setRGB(
      lerp(lvl.palette.zenith[0], cel.zenithTint[0], 0.58),
      lerp(lvl.palette.zenith[1], cel.zenithTint[1], 0.58),
      lerp(lvl.palette.zenith[2], cel.zenithTint[2], 0.58),
    );
    this.tmpMidColor.setRGB(
      lerp(lvl.palette.mid[0], cel.midTint[0], 0.58),
      lerp(lvl.palette.mid[1], cel.midTint[1], 0.58),
      lerp(lvl.palette.mid[2], cel.midTint[2], 0.58),
    );
    if (this.celestialId === 'BLOOD_MOON') this.tmpAuroraTint.setRGB(0.96, 0.20, 0.24);
    else if (this.celestialId === 'VIOLET_MOON') this.tmpAuroraTint.setRGB(0.68, 0.28, 1.0);
    else if (this.celestialId === 'ORANGE_MOON') this.tmpAuroraTint.setRGB(1.0, 0.56, 0.18);
    else this.tmpAuroraTint.setRGB(0.10, 0.82, 0.66);
    this.tmpWaterTint.setRGB(lvl.palette.waterTint[0], lvl.palette.waterTint[1], lvl.palette.waterTint[2]);

    const frostLevel = this.celestialId === 'PALE_MOON' || this.currentLevel === 4 ? 0.72 : 0.0;
    const baseFog = lvl.palette.fogDensity * cel.fogMult;
    const fogDensity = clamp(baseFog + this.directorFogSurge * 0.012 + hall * 0.018 + this.mistWashAlpha * 0.06, 0.006, 0.095);

    // Extra dynamic lights (up to 4: placed flares/sigils + campfires)
    for (let i = 0; i < 4; i++) {
      const pl = this.placedLights[i];
      if (pl) {
        this.tmpExtraPos[i].set(pl.x, pl.y + 0.4, pl.z);
        this.tmpExtraCol[i].copy(pl.color).multiplyScalar(1.4);
      } else {
        const fire = CAMPFIRES[i];
        if (fire) {
          this.tmpExtraPos[i].set(fire.x, sampleWalkableHeight(fire.x, fire.z) + 0.9, fire.z);
          this.tmpExtraCol[i].setRGB(1.0, 0.52, 0.18);
        } else {
          this.tmpExtraPos[i].set(0, -999, 0);
          this.tmpExtraCol[i].setRGB(0, 0, 0);
        }
      }
    }

    // Update sky
    this.skyMat.uniforms.uTime.value = this.elapsed;
    this.skyMat.uniforms.uProgress.value = progress;
    this.skyMat.uniforms.uMoonDir.value.copy(this.tmpMoonDir);
    this.skyMat.uniforms.uFogColor.value.copy(this.tmpFogColor);
    this.skyMat.uniforms.uSkyZenith.value.copy(this.tmpZenithColor);
    this.skyMat.uniforms.uSkyMid.value.copy(this.tmpMidColor);
    this.skyMat.uniforms.uAuroraTint.value.copy(this.tmpAuroraTint);
    this.skyMat.uniforms.uEclipse.value = this.celestialId === 'DARK_SUN' ? 1 : 0;
    this.skyMat.uniforms.uHighQuality.value = highQ;

    // Update terrain
    this.terrainMat.uniforms.uCamPos.value.copy(this.tmpCamPos);
    this.terrainMat.uniforms.uLanternPos.value.copy(this.tmpLanternPos);
    this.terrainMat.uniforms.uLanternColor.value.copy(this.tmpLanternColor);
    this.terrainMat.uniforms.uLanternIntensity.value = lanternIntensity;
    this.terrainMat.uniforms.uBeaconPos.value.copy(this.beaconPos);
    this.terrainMat.uniforms.uBeaconColor.value.copy(this.beaconColor);
    this.terrainMat.uniforms.uBeaconIntensity.value = beaconInt;
    for (let i = 0; i < 4; i++) {
      this.terrainMat.uniforms.uExtraLightPos.value[i].copy(this.tmpExtraPos[i]);
      this.terrainMat.uniforms.uExtraLightColor.value[i].copy(this.tmpExtraCol[i]);
    }
    this.terrainMat.uniforms.uMoonDir.value.copy(this.tmpMoonDir);
    this.terrainMat.uniforms.uMoonColor.value.copy(this.tmpMoonColor);
    this.terrainMat.uniforms.uFogColor.value.copy(this.tmpFogColor);
    this.terrainMat.uniforms.uFogDensity.value = fogDensity;
    this.terrainMat.uniforms.uProgress.value = progress;
    this.terrainMat.uniforms.uTime.value = this.elapsed;
    this.terrainMat.uniforms.uHighQuality.value = highQ;
    this.terrainMat.uniforms.uDesaturate.value = Math.max(this.ossuaryDesat, lvl.palette.desaturate);
    this.terrainMat.uniforms.uFrost.value = frostLevel;
    this.terrainMat.uniforms.uHallucination.value = hall;

    // Update solids
    for (const mat of this.solidMaterials) {
      mat.uniforms.uTime.value = this.elapsed;
      mat.uniforms.uCamPos.value.copy(this.tmpCamPos);
      mat.uniforms.uLanternPos.value.copy(this.tmpLanternPos);
      mat.uniforms.uLanternColor.value.copy(this.tmpLanternColor);
      mat.uniforms.uLanternIntensity.value = lanternIntensity;
      mat.uniforms.uBeaconPos.value.copy(this.beaconPos);
      mat.uniforms.uBeaconColor.value.copy(this.beaconColor);
      mat.uniforms.uBeaconIntensity.value = beaconInt;
      for (let i = 0; i < 4; i++) {
        mat.uniforms.uExtraLightPos.value[i].copy(this.tmpExtraPos[i]);
        mat.uniforms.uExtraLightColor.value[i].copy(this.tmpExtraCol[i]);
      }
      mat.uniforms.uMoonDir.value.copy(this.tmpMoonDir);
      mat.uniforms.uMoonColor.value.copy(this.tmpMoonColor);
      mat.uniforms.uFogColor.value.copy(this.tmpFogColor);
      mat.uniforms.uFogDensity.value = fogDensity;
      mat.uniforms.uProgress.value = progress;
      mat.uniforms.uDesaturate.value = Math.max(this.ossuaryDesat, lvl.palette.desaturate);
      mat.uniforms.uHallucination.value = hall;
    }

    // Update water & particles
    this.waterMat.uniforms.uTime.value = this.elapsed;
    this.waterMat.uniforms.uCamPos.value.copy(this.tmpCamPos);
    this.waterMat.uniforms.uMoonDir.value.copy(this.tmpMoonDir);
    this.waterMat.uniforms.uMoonColor.value.copy(this.tmpMoonColor);
    this.waterMat.uniforms.uFogColor.value.copy(this.tmpFogColor);
    this.waterMat.uniforms.uWaterTint.value.copy(this.tmpWaterTint);
    this.waterMat.uniforms.uFogDensity.value = fogDensity;
    this.waterMat.uniforms.uProgress.value = progress;
    this.waterMat.uniforms.uLanternPos.value.copy(this.tmpLanternPos);
    this.waterMat.uniforms.uLanternColor.value.copy(this.tmpLanternColor);
    this.waterMat.uniforms.uLanternIntensity.value = lanternIntensity;
    this.waterMat.uniforms.uFrost.value = frostLevel;
    this.waterMat.uniforms.uRippleOrigin.value.copy(this.rippleOrigin);
    this.waterMat.uniforms.uRippleTime.value = this.rippleTime;
    this.waterMat.uniforms.uHighQuality.value = highQ;

    this.particleMat.uniforms.uTime.value = this.elapsed;
    this.wispMat.uniforms.uTime.value = this.elapsed;
    this.gateBeamMat.uniforms.uTime.value = this.elapsed;
    for (const entry of this.relicMeshes.values()) entry.beamMat.uniforms.uTime.value = this.elapsed;

    // Subtle FOV warp under high Dread
    const targetFov = 64 + hall * Math.sin(this.elapsed * 2.4) * 4.5 + (this.sprintHeld ? 3.5 : 0);
    if (Math.abs(this.camera.fov - targetFov) > 0.15) {
      this.camera.fov = lerp(this.camera.fov, targetFov, 0.15);
      this.camera.updateProjectionMatrix();
    }

    this.renderer.render(this.scene, this.camera);
  }

  private findNearestInteractable(): InteractPrompt | null {
    if (this.astralActive) return null;
    const px = this.playerX, pz = this.playerZ;
    const lvl = LEVELS_CATALOG[this.currentLevel - 1];

    // Check Level Exits / Portals (highest priority on Levels 2–5 or boat)
    if (lvl) {
      for (const ex of lvl.exits) {
        if (Math.hypot(ex.x - px, ex.z - pz) <= 4.2) {
          if (ex.id === 'exit_dawn_gate' && this.currentLevel === 1) {
            return {
              type: InteractType.SANCTUARY_GATE,
              id: ex.id,
              label: this.gateUnlocked ? 'Cross Astral Gate' : 'Astral Gate (Enter L2)',
              subtitle: this.gateUnlocked ? 'Complete or Ascend to Level 2' : 'Step into Sunken Causeway',
              isReady: true,
            };
          }
          return {
            type: InteractType.LEVEL_EXIT,
            id: ex.id,
            label: ex.toLevel === 'ENDING' ? `Trigger: ${ex.label}` : `Enter ${ex.label}`,
            subtitle: ex.reqDesc,
            isReady: true,
          };
        }
      }
    }

    // Spectral NPCs
    for (const npc of MAJOR_NPCS) {
      if (npc.levelId !== this.currentLevel) continue;
      if (Math.hypot(npc.x - px, npc.z - pz) <= 4.0) {
        return { type: InteractType.TALK_NPC, id: npc.id, label: `Speak: ${npc.name}`, subtitle: npc.role, isReady: true };
      }
    }

    // Trapped Prisoners
    for (const pr of this.prisonerMeshes.values()) {
      if (pr.levelId !== this.currentLevel || this.rescuedPrisonerIds.has(pr.id)) continue;
      if (Math.hypot(pr.x - px, pr.z - pz) <= 3.6) {
        const meta = PRISONERS_CATALOG.find((p) => p.id === pr.id);
        return { type: InteractType.RESCUE_PRISONER, id: pr.id, label: `Rescue ${meta?.name ?? 'Prisoner'}`, subtitle: meta?.trapKind.replace('_', ' ') ?? 'Cage', isReady: true };
      }
    }

    // Mini-Boxes (Rune, Gamble, Mimic!)
    for (const b of this.miniBoxes) {
      if (b.opened || this.openedBoxIds.has(b.id) || b.levelId !== this.currentLevel) continue;
      if (Math.hypot(b.x - px, b.z - pz) <= 3.2) {
        return {
          type: InteractType.OPEN_BOX,
          id: b.id,
          label: b.kind === 'RUNE' ? 'Solve Rune Box' : b.kind === 'GAMBLE' ? 'Risk Gamble Box' : 'Inspect Chest',
          subtitle: b.kind === 'MIMIC' && this.lanternLensId === 'lens_spirit' ? '⚠ Mimic Aura Detected!' : 'Interactive Mystery Box',
          isReady: true,
        };
      }
    }

    if (this.currentLevel === 1) {
      for (const relic of RELICS) {
        if (this.collectedRelicIds.has(relic.id)) continue;
        if (Math.hypot(relic.x - px, relic.z - pz) <= 4.5) {
          return { type: InteractType.RELIC, id: relic.id, label: 'Awaken Relic', subtitle: relic.title, isReady: true };
        }
      }
      for (const shard of SHARDS) {
        if (this.collectedShardIds.has(shard.id)) continue;
        if (shard.id === 'shard_ossuary_vault' && !this.ossuaryOpened) continue;
        if (shard.id === 'shard_spire_crown' && !this.clockworkSolved) continue;
        if (Math.hypot(shard.x - px, shard.z - pz) <= 3.6) {
          return { type: InteractType.SHARD, id: shard.id, label: 'Claim Echo Shard', subtitle: shard.title, isReady: true };
        }
      }
      if (!this.ossuaryOpened && Math.hypot(WORLD_CONSTANTS.OSSUARY_X - px, WORLD_CONSTANTS.OSSUARY_Z - pz) <= 5.8) {
        const ready = this.collectedRelicIds.size >= WORLD_CONSTANTS.OSSUARY_MONOLITH_REQ;
        return { type: InteractType.OSSUARY_MONOLITH, id: 'ossuary_monolith', label: ready ? 'Unseal Monolith' : 'Locked Monolith', subtitle: `${this.collectedRelicIds.size}/${WORLD_CONSTANTS.OSSUARY_MONOLITH_REQ} Relics Required`, isReady: ready };
      }
      for (const note of LORE_NOTES) {
        if (this.collectedLoreIds.has(note.id) || (note.hiddenUntilSolved && !this.clockworkSolved)) continue;
        if (Math.hypot(note.x - px, note.z - pz) <= 3.6) {
          return { type: InteractType.LORE, id: note.id, label: 'Read Inscription', subtitle: note.title, isReady: true };
        }
      }
      for (const tool of HUNTING_TOOLS) {
        if (this.collectedToolIds.has(tool.id)) continue;
        if (Math.hypot(tool.x - px, tool.z - pz) <= 3.6) {
          return { type: InteractType.COLLECT_TOOL, id: tool.id, label: `Claim ${tool.title}`, subtitle: tool.perk, isReady: true };
        }
      }
      for (const herb of WORLD_HERBS) {
        if (this.collectedHerbIds.has(herb.id)) continue;
        if (Math.hypot(herb.x - px, herb.z - pz) <= 3.3) {
          const meta = MEDICINE_META[herb.medicine];
          return { type: InteractType.FORAGE_HERB, id: herb.id, label: `Forage ${meta.title}`, subtitle: meta.perk, isReady: true };
        }
      }
      for (const fire of CAMPFIRES) {
        if (Math.hypot(fire.x - px, fire.z - pz) <= 3.6) {
          return { type: InteractType.CAMPFIRE, id: fire.id, label: 'Rest / Forge / Alchemy', subtitle: `${fire.name} · Advances Sky Phase`, isReady: true };
        }
      }
      for (const bell of RESONANCE_BELLS) {
        if (Math.hypot(bell.x - px, bell.z - pz) <= 3.6) {
          return { type: InteractType.RING_BELL, id: bell.id, label: 'Ring Bell', subtitle: `${bell.name} · Repel Warden`, isReady: true };
        }
      }
      for (const cairn of CAIRN_SITES) {
        if (this.stackedCairnIds.has(cairn.id)) continue;
        if (Math.hypot(cairn.x - px, cairn.z - pz) <= 3.4) {
          return { type: InteractType.STACK_CAIRN, id: cairn.id, label: 'Stack Stones', subtitle: cairn.name, isReady: true };
        }
      }
    }

    // Hunting wildlife
    const hasBow = this.collectedToolIds.has('tool_bow');
    const hasKnife = this.collectedToolIds.has('tool_knife');
    let bestAnimal: AnimalAgent | null = null;
    let bestAnimalDist = Infinity;
    for (const a of this.animals) {
      if (!a.alive) continue;
      const reach = hasBow ? 11.5 : hasKnife ? 5.9 : 4.4;
      const d = Math.hypot(a.x - px, a.z - pz);
      if (d <= reach && d < bestAnimalDist) { bestAnimalDist = d; bestAnimal = a; }
    }
    if (bestAnimal) {
      return { type: InteractType.HUNT_ANIMAL, id: bestAnimal.spawn.id, label: hasBow ? 'Loose Arrow' : `Hunt ${bestAnimal.spawn.name}`, subtitle: `+${bestAnimal.spawn.hungerGain} Food · +${bestAnimal.spawn.healthGain} HP`, isReady: true };
    }

    if (Math.abs(px) <= 2.7 && pz >= 45.2 && pz <= 52.5 && this.playerY >= 0.9 && this.currentLevel === 1) {
      return { type: InteractType.FISH, id: 'pier_fish', label: this.collectedToolIds.has('tool_rod') ? 'Cast Ironwood Rod' : 'Fish Handline', subtitle: 'Mirror Lake Pier', isReady: true };
    }

    for (const sp of WATER_SPRINGS) {
      if (Math.hypot(sp.x - px, sp.z - pz) <= 3.5) {
        return { type: InteractType.DRINK_WATER, id: sp.id, label: 'Drink Pure Water', subtitle: `${sp.name} · Purges UI Madness`, isReady: true };
      }
    }

    if (!(Math.abs(px) <= 2.7 && pz >= 41.5 && pz <= 52.5) && isNearWaterEdge(px, pz, 2.4)) {
      return { type: InteractType.DRINK_WATER, id: 'lake_edge', label: 'Drink Lake Water', subtitle: 'Warning: Risk of Brine-Taint', isReady: true };
    }

    return null;
  }

  private resolveZoneName(): string {
    const lvl = LEVELS_CATALOG[this.currentLevel - 1];
    if (this.currentLevel > 1) return lvl?.name ?? `Level ${this.currentLevel}`;
    const px = this.playerX, pz = this.playerZ;
    if (Math.hypot(px - WORLD_CONSTANTS.OSSUARY_X, pz - WORLD_CONSTANTS.OSSUARY_Z) < 21) return 'Ashen Ossuary';
    if (Math.hypot(px - WORLD_CONSTANTS.MIRROR_X, pz - WORLD_CONSTANTS.MIRROR_Z) < 18) return 'Mirror-Pool Sanctum';
    if (Math.hypot(px - WORLD_CONSTANTS.SPIRE_X, pz - WORLD_CONSTANTS.SPIRE_Z) < 18) return 'Clockwork Spire';
    if (Math.hypot(px, pz) < 13) return 'Astral Sanctuary';
    for (const relic of RELICS) if (Math.hypot(px - relic.x, pz - relic.z) < 16) return relic.siteName;
    if (pz > 30 && Math.abs(px) < 18) return 'Lantern Overlook';
    if (pz > 35) return 'Mirror Lake Shore';
    if (pz < -26 && px > 14) return 'Eastern Bluff';
    if (px < -18 && pz < -12) return 'Silver Pine Woods';
    return 'Veilhollow Valley';
  }
}

export { bearingAngle, ToolKind };
