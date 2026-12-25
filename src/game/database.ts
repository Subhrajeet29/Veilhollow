export enum DifficultyMode {
  TRAVELER = 'TRAVELER',
  WARDENS_PREY = 'WARDENS_PREY',
  ECLIPSE_NIGHTMARE = 'ECLIPSE_NIGHTMARE',
}

export const DIFFICULTY_META: Record<
  DifficultyMode,
  { label: string; subtitle: string; vitalsMult: number; dmgMult: number; dreadMult: number; fogMult: number; hideEnemyRadar: boolean }
> = {
  [DifficultyMode.TRAVELER]: {
    label: 'Traveler',
    subtitle: 'Balanced survival · Forgiving parry · Anchor checkpoints',
    vitalsMult: 1.0,
    dmgMult: 0.85,
    dreadMult: 0.85,
    fogMult: 0.92,
    hideEnemyRadar: false,
  },
  [DifficultyMode.WARDENS_PREY]: {
    label: "Warden's Prey",
    subtitle: 'Faster drain · Smarter light/sound AI · Stricter trials',
    vitalsMult: 1.38,
    dmgMult: 1.25,
    dreadMult: 1.3,
    fogMult: 1.18,
    hideEnemyRadar: false,
  },
  [DifficultyMode.ECLIPSE_NIGHTMARE]: {
    label: 'Eclipse Nightmare',
    subtitle: 'Brutal foes · Mimic beacons · Fall-back level loss · No enemy radar',
    vitalsMult: 1.72,
    dmgMult: 1.75,
    dreadMult: 1.65,
    fogMult: 1.38,
    hideEnemyRadar: true,
  },
};

export interface ProfileRecord {
  id: string;
  name: string;
  rune: string;
  difficulty: DifficultyMode;
  ironLantern: boolean;
  sealed: boolean;
  loopsCompleted: number;
  totalPlaytimeSec: number;
  createdAt: number;
}

export interface WorldCausalityLog {
  brineTaint: number;
  lakeWaterDrunk: number;
  campfiresLeftLit: number;
  burnedBridgeIds: string[];
  wildlifeKilled: number;
  wildlifeSpared: number;
  bellsRungTotal: number;
  bellCracked: boolean;
  gravesDesecrated: number;
  itemsRotten: number;
  junkItemsFound: string[];
  bossesSlain: string[];
  miniBossesSlain: string[];
  aftermathTriggered: string[];
  aftermathResolved: string[];
  lanternsLit: string[];
  lanternsExtinguished: string[];
  npcsBefriended: string[];
  npcsBetrayed: string[];
  npcsSlain: string[];
  rivalState: 'UNKNOWN' | 'ALLY' | 'RIVAL' | 'SLAIN';
  petSacrificed: boolean;
  pastSelfDefeated: boolean;
  ritualsPerformed: string[];
  ritualsBackfired: string[];
  floodgateOpened: boolean;
  ossuaryElevatorOpened: boolean;
  truthFlameForged: boolean;
  eclipseTriggered: number;
  boatRepaired: boolean;
  divinationsUsed: number;
  waystonesActivated: string[];
  secretNameRiteDone: boolean;
  doppelgangersExorcised: number;
  shadowTwinsDefeated: number;
  sunZenithExposureSec: number;
  zeroKillsRun: boolean;
  zeroArmorUsed: boolean;
}

export function createEmptyCausalityLog(): WorldCausalityLog {
  return {
    brineTaint: 0,
    lakeWaterDrunk: 0,
    campfiresLeftLit: 0,
    burnedBridgeIds: [],
    wildlifeKilled: 0,
    wildlifeSpared: 0,
    bellsRungTotal: 0,
    bellCracked: false,
    gravesDesecrated: 0,
    itemsRotten: 0,
    junkItemsFound: [],
    bossesSlain: [],
    miniBossesSlain: [],
    aftermathTriggered: [],
    aftermathResolved: [],
    lanternsLit: [],
    lanternsExtinguished: [],
    npcsBefriended: [],
    npcsBetrayed: [],
    npcsSlain: [],
    rivalState: 'UNKNOWN',
    petSacrificed: false,
    pastSelfDefeated: false,
    ritualsPerformed: [],
    ritualsBackfired: [],
    floodgateOpened: false,
    ossuaryElevatorOpened: false,
    truthFlameForged: false,
    eclipseTriggered: 0,
    boatRepaired: false,
    divinationsUsed: 0,
    waystonesActivated: [],
    secretNameRiteDone: false,
    doppelgangersExorcised: 0,
    shadowTwinsDefeated: 0,
    sunZenithExposureSec: 0,
    zeroKillsRun: true,
    zeroArmorUsed: true,
  };
}

export interface MapPin {
  id: string;
  levelId: number;
  x: number;
  z: number;
  label: string;
  color: string;
}

export interface FailedRitualEntry {
  ritualId: string;
  title: string;
  reason: string;
  backfire: string;
  day: number;
}

export interface AlchemyLogEntry {
  ingredients: [string, string, string];
  resultName: string;
  effectSummary: string;
  volatile: boolean;
}

export interface LoopHistoryRecord {
  id: string;
  profileId: string;
  loopNumber: number;
  endingHash: string;
  endingId: string;
  endingTitle: string;
  oathId: string;
  exitId: string;
  difficulty: DifficultyMode;
  weaponUsed: string;
  levelsCleared: number[];
  bossesSlain: string[];
  timestamp: number;
}

export interface EndingRegistryRecord {
  endingHash: string;
  endingId: string;
  title: string;
  oathId: string;
  exitId: string;
  timesCompleted: number;
  firstUnlockedAt: number;
  defiedAgainBadge: boolean;
}

export interface HeirloomRecord {
  id: string;
  fromProfileName: string;
  levelId: number;
  x: number;
  z: number;
  weaponId: string;
  note: string;
  timestamp: number;
}

export interface GhostBottleRecord {
  id: string;
  seed: string;
  levelId: number;
  x: number;
  z: number;
  message: string;
  kind: 'DEATH' | 'VICTORY' | 'WARNING';
  timestamp: number;
}

export interface ActiveRunRecord {
  profileId: string;
  worldSeed: string;
  loopNumber: number;
  currentLevel: number;
  subZoneId: string | null;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  elapsedSeconds: number;
  health: number;
  maxHealth: number;
  hunger: number;
  hydration: number;
  stamina: number;
  maxStamina: number;
  dread: number;
  temperature: number;
  wetness: number;
  bladeRust: number;
  lanternOn: boolean;
  lanternFuel: number;
  lanternLensId: string;
  enlightenment: number;
  ailments: string[];
  scars: string[];
  ascendedScars: string[];
  activeOathId: string | null;
  oathBroken: boolean;
  equippedWeaponId: string;
  equippedRangedId: string;
  equippedArmorId: string | null;
  equippedBootsId: string | null;
  equippedMaskId: string | null;
  equippedMysticSlots: [string, string];
  wovenSpell: { shape: string; element: string; trigger: string } | null;
  activePetId: string | null;
  tamedPetIds: string[];
  inventory: Record<string, number>;
  stash: Record<string, number>;
  relicIds: string[];
  shardIds: string[];
  loreIds: string[];
  fadedWallIds: string[];
  switchIds: string[];
  toolIds: string[];
  herbIds: string[];
  cairnIds: string[];
  openedBoxIds: string[];
  unlockedBookIds: string[];
  bookPageFragments: Record<string, number[]>;
  rescuedPrisonerIds: string[];
  bestiarySeenIds: string[];
  discoveredClueIds: string[];
  activeBountyIds: string[];
  completedBountyIds: string[];
  failedRituals: FailedRitualEntry[];
  alchemyLog: AlchemyLogEntry[];
  mapPins: MapPin[];
  ossuaryOpened: boolean;
  clockworkSolved: boolean;
  unlockedShortcuts: string[];
  completed: boolean;
  dayCount: number;
  dayTimeFraction: number;
  seasonIndex: number;
  activeCelestial: string;
  divinationExpiryDay: number | null;
  animalsHunted: number;
  fishCaught: number;
  bellsRung: number;
  hasProgress: boolean;
  causality: WorldCausalityLog;
}

export interface ProfileDatabase {
  version: number;
  activeProfileId: string;
  profiles: ProfileRecord[];
  runs: Record<string, ActiveRunRecord>;
  loopHistory: LoopHistoryRecord[];
  endingsRegistry: Record<string, EndingRegistryRecord>;
  heirlooms: HeirloomRecord[];
  ghostBottles: GhostBottleRecord[];
}

const DB_KEY = 'veilhollow_db_v3';
const IDB_NAME = 'veilhollow_idb_v3';
const IDB_STORE = 'state';

export function createDefaultProfile(name = 'Lantern Bearer', difficulty = DifficultyMode.TRAVELER, ironLantern = false): ProfileRecord {
  const runes = ['✦', '◈', '☾', '⟁', '✺', '☥'];
  return {
    id: `prof_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
    name,
    rune: runes[Math.floor(Math.random() * runes.length)],
    difficulty,
    ironLantern,
    sealed: false,
    loopsCompleted: 0,
    totalPlaytimeSec: 0,
    createdAt: Date.now(),
  };
}

export function createEmptyRun(profileId: string, worldSeed = 'VEIL-0418', loopNumber = 1): ActiveRunRecord {
  return {
    profileId,
    worldSeed,
    loopNumber,
    currentLevel: 1,
    subZoneId: null,
    playerX: 0,
    playerZ: 34,
    playerYaw: 0,
    elapsedSeconds: 0,
    health: 100,
    maxHealth: 100,
    hunger: 100,
    hydration: 100,
    stamina: 100,
    maxStamina: 100,
    dread: 8,
    temperature: 68,
    wetness: 0,
    bladeRust: 0,
    lanternOn: true,
    lanternFuel: 100,
    lanternLensId: 'lens_amber',
    enlightenment: 0,
    ailments: [],
    scars: [],
    ascendedScars: [],
    activeOathId: null,
    oathBroken: false,
    equippedWeaponId: 'wpn_flint_knife',
    equippedRangedId: 'rng_sling',
    equippedArmorId: null,
    equippedBootsId: null,
    equippedMaskId: null,
    equippedMysticSlots: ['mystic_echo_pulse', 'mystic_veil_step'],
    wovenSpell: { shape: 'RING', element: 'RESONANCE', trigger: 'ON_PARRY' },
    activePetId: null,
    tamedPetIds: [],
    inventory: {
      item_poultice: 1,
      item_lantern_oil: 2,
      item_salt_chalk: 2,
      item_arrow_wood: 12,
      item_flint: 2,
    },
    stash: {},
    relicIds: [],
    shardIds: [],
    loreIds: [],
    fadedWallIds: [],
    switchIds: [],
    toolIds: [],
    herbIds: [],
    cairnIds: [],
    openedBoxIds: [],
    unlockedBookIds: ['book_camp_basics'],
    bookPageFragments: { book_unbound_breath: [] },
    rescuedPrisonerIds: [],
    bestiarySeenIds: [],
    discoveredClueIds: [],
    activeBountyIds: ['bounty_stag_scout', 'bounty_ash_hound'],
    completedBountyIds: [],
    failedRituals: [],
    alchemyLog: [],
    mapPins: [],
    ossuaryOpened: false,
    clockworkSolved: false,
    unlockedShortcuts: [],
    completed: false,
    dayCount: 1,
    dayTimeFraction: 0.72,
    seasonIndex: 1,
    activeCelestial: 'CALM_NIGHT',
    divinationExpiryDay: null,
    animalsHunted: 0,
    fishCaught: 0,
    bellsRung: 0,
    hasProgress: false,
    causality: createEmptyCausalityLog(),
  };
}

function defaultDatabase(): ProfileDatabase {
  const p = createDefaultProfile('Wanderer', DifficultyMode.TRAVELER, false);
  return {
    version: 3,
    activeProfileId: p.id,
    profiles: [p],
    runs: { [p.id]: createEmptyRun(p.id) },
    loopHistory: [],
    endingsRegistry: {},
    heirlooms: [],
    ghostBottles: [
      {
        id: 'bottle_seed_1',
        seed: 'VEIL-0418',
        levelId: 1,
        x: 6,
        z: 27,
        message: 'Do not drink straight from Mirror Lake unless you want your reflection to remember you.',
        kind: 'WARNING',
        timestamp: Date.now() - 86400000,
      },
    ],
  };
}

function openIdb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function mirrorToIdb(db: ProfileDatabase): Promise<void> {
  const idb = await openIdb();
  if (!idb) return;
  try {
    const tx = idb.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(db, 'root');
  } catch {
    // ignore quota errors
  }
}

export function loadProfileDatabase(): ProfileDatabase {
  try {
    const raw = window.localStorage.getItem(DB_KEY);
    if (!raw) {
      const fresh = defaultDatabase();
      saveProfileDatabase(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw) as Partial<ProfileDatabase>;
    if (!parsed.profiles || parsed.profiles.length === 0) {
      return defaultDatabase();
    }
    const activeId = parsed.activeProfileId && parsed.profiles.some((p) => p.id === parsed.activeProfileId)
      ? parsed.activeProfileId
      : parsed.profiles[0].id;
    return {
      version: 3,
      activeProfileId: activeId,
      profiles: parsed.profiles,
      runs: parsed.runs ?? {},
      loopHistory: Array.isArray(parsed.loopHistory) ? parsed.loopHistory : [],
      endingsRegistry: parsed.endingsRegistry ?? {},
      heirlooms: Array.isArray(parsed.heirlooms) ? parsed.heirlooms : [],
      ghostBottles: Array.isArray(parsed.ghostBottles) ? parsed.ghostBottles : [],
    };
  } catch {
    return defaultDatabase();
  }
}

export function saveProfileDatabase(db: ProfileDatabase): void {
  try {
    window.localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    // ignore storage limits
  }
  void mirrorToIdb(db);
}

/** Adaptive Loop Memory helpers */
export function isRouteFortified(db: ProfileDatabase, exitId: string, oathId: string | null): boolean {
  const key = `${exitId}__${oathId ?? 'NONE'}`;
  return Object.values(db.endingsRegistry).some(
    (e) => `${e.exitId}__${e.oathId}` === key && e.timesCompleted > 0,
  );
}

export function getRouteFortificationLevel(db: ProfileDatabase, exitId: string, oathId: string | null): number {
  let maxCount = 0;
  for (const e of Object.values(db.endingsRegistry)) {
    if (e.exitId === exitId) {
      maxCount += e.timesCompleted;
      if (oathId && e.oathId === oathId) maxCount += e.timesCompleted;
    }
  }
  return maxCount;
}

export function getLatestPastSelf(db: ProfileDatabase, profileId: string): LoopHistoryRecord | null {
  const matching = db.loopHistory.filter((h) => h.profileId === profileId);
  return matching.length > 0 ? matching[matching.length - 1] : null;
}

export function exportWorldSeedString(seed: string, levelId: number): string {
  return `${seed}-L${levelId}`;
}

export function parseWorldSeedString(raw: string): string {
  const clean = raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  const parts = clean.split('-L');
  return parts[0] || 'VEIL-0418';
}
