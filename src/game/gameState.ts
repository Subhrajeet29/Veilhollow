import {
  ActiveRunRecord,
  DifficultyMode,
  ProfileRecord,
  createDefaultProfile,
  createEmptyRun,
} from './database';
import { ComposedEnding } from './catalogs/loomOfConsequences';
import { MajorNpcDef } from './catalogs/worldContent';
import { CelestialId, WeatherId } from './worldClimate';
import {
  AnimalKind,
  EchoRelic,
  FishSpecies,
  LoreNote,
  RELICS,
  WORLD_CONSTANTS,
  sampleWalkableHeight,
} from './worldData';

export enum GameMode {
  TITLE = 'TITLE',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  CAUGHT = 'CAUGHT',
  VICTORY = 'VICTORY',
}

export enum DefeatCause {
  WARDEN = 'WARDEN',
  PIRANHAS = 'PIRANHAS',
  STARVATION = 'STARVATION',
  DEHYDRATION = 'DEHYDRATION',
  MONSTER = 'MONSTER',
  FREEZE = 'FREEZE',
  TRIAL_FALL = 'TRIAL_FALL',
}

export const DEFEAT_META: Record<DefeatCause, { title: string; description: string }> = {
  [DefeatCause.WARDEN]: {
    title: 'Claimed by the Mist',
    description: 'The Hollow Warden overtook your lantern light. Use Echo Pulse (F) to parry or stun it and sprint through the Dawn Gate.',
  },
  [DefeatCause.PIRANHAS]: {
    title: 'Devoured by Piranhas',
    description: 'A frenzy of lake piranhas dragged you beneath the dark ripples. Stick to piers, toss Rotten Bait, or pulse to scatter them.',
  },
  [DefeatCause.STARVATION]: {
    title: 'Consumed by Hunger',
    description: 'Exhaustion overtook you in the cold valley mist. Hunt Lantern Stags, fish at Mirror Lake, or cook at campfires.',
  },
  [DefeatCause.DEHYDRATION]: {
    title: 'Fallen to Thirst',
    description: 'Without water, your breath faded beneath the aurora. Drink from springs or lake shorelines (mind the Brine-Taint).',
  },
  [DefeatCause.MONSTER]: {
    title: 'Fallen in the Ruins',
    description: 'A valley horror broke your guard. Watch the threat arc, dodge-dash (C), and keep your lantern fuel lit.',
  },
  [DefeatCause.FREEZE]: {
    title: 'Taken by Frost-Veil',
    description: 'Bitter cold stilled your pulse. Stay near lit campfires, brew Ember tonics, or raise your Lantern flame.',
  },
  [DefeatCause.TRIAL_FALL]: {
    title: 'Cast Back by the Path',
    description: 'The Waiting-Path rejected your steps and forced you back into the mist below.',
  },
};

export enum InteractType {
  RELIC = 'RELIC',
  SHARD = 'SHARD',
  LORE = 'LORE',
  OSSUARY_MONOLITH = 'OSSUARY_MONOLITH',
  SANCTUARY_GATE = 'SANCTUARY_GATE',
  HUNT_ANIMAL = 'HUNT_ANIMAL',
  DRINK_WATER = 'DRINK_WATER',
  COLLECT_TOOL = 'COLLECT_TOOL',
  FORAGE_HERB = 'FORAGE_HERB',
  FISH = 'FISH',
  CAMPFIRE = 'CAMPFIRE',
  RING_BELL = 'RING_BELL',
  STACK_CAIRN = 'STACK_CAIRN',
  LEVEL_EXIT = 'LEVEL_EXIT',
  TALK_NPC = 'TALK_NPC',
  RESCUE_PRISONER = 'RESCUE_PRISONER',
  OPEN_BOX = 'OPEN_BOX',
}

export enum FishingPhase {
  IDLE = 'IDLE',
  WAITING_BITE = 'WAITING_BITE',
  BITE_WINDOW = 'BITE_WINDOW',
  CAUGHT = 'CAUGHT',
  MISSED = 'MISSED',
}

export interface FishingUiState {
  phase: FishingPhase;
  markerPos: number;
  sweetStart: number;
  sweetEnd: number;
  lastCatch: FishSpecies | null;
  usingRod: boolean;
}

export const INITIAL_FISHING_STATE: FishingUiState = {
  phase: FishingPhase.IDLE,
  markerPos: 0.5,
  sweetStart: 0.36,
  sweetEnd: 0.64,
  lastCatch: null,
  usingRod: false,
};

export interface InteractPrompt {
  type: InteractType;
  id: string;
  label: string;
  subtitle: string;
  isReady: boolean;
}

export enum GraphicsQuality {
  STANDARD = 'STANDARD',
  HIGH = 'HIGH',
}

export interface SettingsState {
  audioEnabled: boolean;
  lookSensitivity: number;
  graphicsQuality: GraphicsQuality;
  audioCaptions: boolean;
  whisperGuidance: boolean;
  flipHudLeft: boolean;
  fpsCap: 30 | 60;
}

export interface PlayerSnapshot {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
}

export interface AnimalMapDot {
  x: number;
  z: number;
  kind: AnimalKind;
}

export interface ActiveBoxModal {
  id: string;
  kind: 'RUNE' | 'GAMBLE' | 'MIMIC';
  levelId: number;
  title: string;
}

export interface WaitingTrialState {
  title: string;
  rule: string;
  timeLeft: number;
  totalSec: number;
  fallbackLevel: number;
}

export type ExpansionOverlayMode = 'NONE' | 'FORGE' | 'RITUALS' | 'FLUTE' | 'ALMANAC';

export interface GameUiState {
  mode: GameMode;
  hasSavedProgress: boolean;
  activeProfile: ProfileRecord;
  run: ActiveRunRecord;
  discoveredRelicIds: string[];
  discoveredShardIds: string[];
  discoveredLoreIds: string[];
  fadedWallIds: string[];
  activatedSwitchIds: string[];
  ossuaryOpened: boolean;
  clockworkSolved: boolean;
  activeRelicOverlay: EchoRelic | null;
  activeLoreOverlay: LoreNote | null;
  activeNpc: MajorNpcDef | null;
  activeBox: ActiveBoxModal | null;
  activeOverlay: ExpansionOverlayMode;
  showCodex: boolean;
  showPack: boolean;
  showMap: boolean;
  interactPrompt: InteractPrompt | null;
  player: PlayerSnapshot;
  isSprinting: boolean;
  beaconCooldownFraction: number;
  elapsedSeconds: number;
  gateUnlocked: boolean;
  gameCompleted: boolean;
  zoneName: string;
  levelId: number;
  statusBanner: string | null;
  audioCaption: string | null;
  health: number;
  hunger: number;
  hydration: number;
  stamina: number;
  dread: number;
  temperature: number;
  lanternOn: boolean;
  lanternFuel: number;
  inWater: boolean;
  inShadow: boolean;
  piranhaAlert: boolean;
  piranhaThreatLevel: number;
  piranhaWardSeconds: number;
  hurtFlash: number;
  unreliableActive: boolean;
  sunZenithCureProgress: number;
  animalsHunted: number;
  fishCaught: number;
  visibleAnimals: AnimalMapDot[];
  enemyDots: Array<{ x: number; z: number; kind: string }>;
  npcDots: Array<{ x: number; z: number; name: string }>;
  boxDots: Array<{ x: number; z: number; kind: string }>;
  exitDots: Array<{ x: number; z: number; label: string }>;
  defeatCause: DefeatCause;
  collectedToolIds: string[];
  collectedHerbIds: string[];
  stackedCairnIds: string[];
  poulticeCount: number;
  tonicCount: number;
  salveCount: number;
  rawFoodCount: number;
  bellsRungCount: number;
  fishing: FishingUiState;
  wardenActive: boolean;
  wardenX: number;
  wardenZ: number;
  wardenDistance: number;
  wardenStunned: boolean;
  threatArcAngle: number | null;
  lockedTargetName: string | null;
  astralActive: boolean;
  astralTimeLeft: number;
  bossHp: number;
  bossMaxHp: number;
  bossName: string | null;
  mistWashAlpha: number;
  waitingTrial: WaitingTrialState | null;
  dayCount: number;
  seasonLabel: string;
  seasonSymbol: string;
  celestialId: CelestialId;
  weatherId: WeatherId;
  composedEnding: ComposedEnding | null;
  settings: SettingsState;
}

export function createInitialGameState(
  settings: SettingsState,
  hasSavedProgress = false,
  profile?: ProfileRecord,
  run?: ActiveRunRecord,
): GameUiState {
  const activeProfile = profile ?? createDefaultProfile('Wanderer', DifficultyMode.TRAVELER, false);
  const activeRun = run ?? createEmptyRun(activeProfile.id);

  return {
    mode: GameMode.TITLE,
    hasSavedProgress,
    activeProfile,
    run: activeRun,
    discoveredRelicIds: [...activeRun.relicIds],
    discoveredShardIds: [...activeRun.shardIds],
    discoveredLoreIds: [...activeRun.loreIds],
    fadedWallIds: [...activeRun.fadedWallIds],
    activatedSwitchIds: [...activeRun.switchIds],
    ossuaryOpened: activeRun.ossuaryOpened,
    clockworkSolved: activeRun.clockworkSolved,
    activeRelicOverlay: null,
    activeLoreOverlay: null,
    activeNpc: null,
    activeBox: null,
    activeOverlay: 'NONE',
    showCodex: false,
    showPack: false,
    showMap: false,
    interactPrompt: null,
    player: {
      x: activeRun.playerX || WORLD_CONSTANTS.SPAWN_X,
      y: sampleWalkableHeight(activeRun.playerX || WORLD_CONSTANTS.SPAWN_X, activeRun.playerZ || WORLD_CONSTANTS.SPAWN_Z),
      z: activeRun.playerZ || WORLD_CONSTANTS.SPAWN_Z,
      yaw: activeRun.playerYaw || WORLD_CONSTANTS.SPAWN_YAW,
      pitch: 0.04,
    },
    isSprinting: false,
    beaconCooldownFraction: 0,
    elapsedSeconds: activeRun.elapsedSeconds,
    gateUnlocked: isGateUnlocked(activeRun.relicIds.length),
    gameCompleted: activeRun.completed,
    zoneName: 'Lantern Overlook',
    levelId: activeRun.currentLevel || 1,
    statusBanner: null,
    audioCaption: null,
    health: activeRun.health,
    hunger: activeRun.hunger,
    hydration: activeRun.hydration,
    stamina: activeRun.stamina,
    dread: activeRun.dread,
    temperature: activeRun.temperature,
    lanternOn: activeRun.lanternOn,
    lanternFuel: activeRun.lanternFuel,
    inWater: false,
    inShadow: false,
    piranhaAlert: false,
    piranhaThreatLevel: 0,
    piranhaWardSeconds: 0,
    hurtFlash: 0,
    unreliableActive: activeRun.dread >= 75 || activeRun.ailments.includes('COMPASS_MADNESS'),
    sunZenithCureProgress: 0,
    animalsHunted: activeRun.animalsHunted,
    fishCaught: activeRun.fishCaught,
    visibleAnimals: [],
    enemyDots: [],
    npcDots: [],
    boxDots: [],
    exitDots: [],
    defeatCause: DefeatCause.WARDEN,
    collectedToolIds: [...activeRun.toolIds],
    collectedHerbIds: [...activeRun.herbIds],
    stackedCairnIds: [...activeRun.cairnIds],
    poulticeCount: activeRun.inventory.item_poultice ?? 1,
    tonicCount: activeRun.inventory.item_tonic ?? 0,
    salveCount: activeRun.inventory.item_salve ?? 0,
    rawFoodCount: activeRun.inventory.item_raw_meat ?? 0,
    bellsRungCount: activeRun.bellsRung,
    fishing: { ...INITIAL_FISHING_STATE },
    wardenActive: false,
    wardenX: -18,
    wardenZ: -18,
    wardenDistance: 999,
    wardenStunned: false,
    threatArcAngle: null,
    lockedTargetName: null,
    astralActive: false,
    astralTimeLeft: 0,
    bossHp: 0,
    bossMaxHp: 0,
    bossName: null,
    mistWashAlpha: 0,
    waitingTrial: null,
    dayCount: activeRun.dayCount,
    seasonLabel: 'Mist-Thaw',
    seasonSymbol: '≋',
    celestialId: (activeRun.activeCelestial as CelestialId) || 'CALM_NIGHT',
    weatherId: 'CLEAR',
    composedEnding: null,
    settings,
  };
}

const SETTINGS_KEY = 'veilhollow_settings_v3';

export function loadSettings(): SettingsState {
  const defaults: SettingsState = {
    audioEnabled: true,
    lookSensitivity: 1.0,
    graphicsQuality: GraphicsQuality.HIGH,
    audioCaptions: true,
    whisperGuidance: false,
    flipHudLeft: false,
    fpsCap: 60,
  };
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return defaults;
    const p = JSON.parse(raw) as Partial<SettingsState>;
    return {
      audioEnabled: typeof p.audioEnabled === 'boolean' ? p.audioEnabled : true,
      lookSensitivity: typeof p.lookSensitivity === 'number' ? Math.max(0.4, Math.min(2.0, p.lookSensitivity)) : 1.0,
      graphicsQuality: p.graphicsQuality === GraphicsQuality.STANDARD ? GraphicsQuality.STANDARD : GraphicsQuality.HIGH,
      audioCaptions: typeof p.audioCaptions === 'boolean' ? p.audioCaptions : true,
      whisperGuidance: typeof p.whisperGuidance === 'boolean' ? p.whisperGuidance : false,
      flipHudLeft: typeof p.flipHudLeft === 'boolean' ? p.flipHudLeft : false,
      fpsCap: p.fpsCap === 30 ? 30 : 60,
    };
  } catch {
    return defaults;
  }
}

export function saveSettings(settings: SettingsState): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function getWardenThreatLevel(state: GameUiState): number {
  if (!state.wardenActive || state.wardenStunned) return 0;
  return Math.max(0, Math.min(1, 1 - state.wardenDistance / 28));
}

export function isGateUnlocked(relicCount: number): boolean {
  return relicCount >= RELICS.length;
}
