export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface ColliderCircle {
  x: number;
  z: number;
  radius: number;
}

export interface EchoRelic {
  id: string;
  title: string;
  siteName: string;
  x: number;
  z: number;
  colorHex: string;
  r: number;
  g: number;
  b: number;
  inscription: string;
  mysteryClue: string;
  codexHint: string;
}

export interface EchoShard {
  id: string;
  title: string;
  areaName: string;
  x: number;
  z: number;
  hint: string;
}

export interface LoreNote {
  id: string;
  title: string;
  locationName: string;
  x: number;
  z: number;
  author: string;
  entry: string;
  hiddenUntilSolved?: boolean;
}

export interface IllusoryWall {
  id: string;
  x: number;
  z: number;
  width: number;
  rotY: number;
  radius: number;
}

export interface FloorSwitch {
  id: string;
  order: number;
  x: number;
  z: number;
  label: string;
}

export interface LanternPoint {
  x: number;
  z: number;
  height: number;
}

export enum AnimalKind {
  STAG = 'STAG',
  RABBIT = 'RABBIT',
}

export interface AnimalSpawn {
  id: string;
  kind: AnimalKind;
  name: string;
  homeX: number;
  homeZ: number;
  hungerGain: number;
  healthGain: number;
}

export interface WaterSpring {
  id: string;
  name: string;
  x: number;
  z: number;
  hydrationGain: number;
  healthGain: number;
}

export enum ToolKind {
  KNIFE = 'KNIFE',
  BOW = 'BOW',
  ROD = 'ROD',
  SNARE = 'SNARE',
}

export interface HuntingTool {
  id: string;
  kind: ToolKind;
  title: string;
  areaName: string;
  x: number;
  z: number;
  perk: string;
  hint: string;
}

export enum MedicineKind {
  POULTICE = 'POULTICE',
  TONIC = 'TONIC',
  SALVE = 'SALVE',
}

export interface MedicineMeta {
  kind: MedicineKind;
  title: string;
  perk: string;
  heal: number;
  food: number;
  water: number;
  wardSeconds: number;
}

export const MEDICINE_META: Record<MedicineKind, MedicineMeta> = {
  [MedicineKind.POULTICE]: {
    kind: MedicineKind.POULTICE,
    title: 'Moonleaf Poultice',
    perk: '+45 HP healing',
    heal: 45,
    food: 0,
    water: 0,
    wardSeconds: 0,
  },
  [MedicineKind.TONIC]: {
    kind: MedicineKind.TONIC,
    title: 'Amber Ward Tonic',
    perk: '+30 HP · +35 Water · 15s Piranha Ward',
    heal: 30,
    food: 0,
    water: 35,
    wardSeconds: 15,
  },
  [MedicineKind.SALVE]: {
    kind: MedicineKind.SALVE,
    title: 'Glowspore Salve',
    perk: '+55 HP · +20 Food · +20 Water',
    heal: 55,
    food: 20,
    water: 20,
    wardSeconds: 0,
  },
};

export interface WorldHerb {
  id: string;
  medicine: MedicineKind;
  x: number;
  z: number;
}

export interface CampfireSite {
  id: string;
  name: string;
  x: number;
  z: number;
}

export interface BellSite {
  id: string;
  name: string;
  x: number;
  z: number;
}

export interface CairnSite {
  id: string;
  name: string;
  x: number;
  z: number;
}

export interface FishSpecies {
  id: string;
  name: string;
  hungerGain: number;
  healthGain: number;
  waterGain: number;
  rarityWeight: number;
}

export const WORLD_CONSTANTS = {
  WORLD_HALF_SIZE: 116,
  PLAYABLE_RADIUS: 96,
  WATER_LEVEL: 0.0,
  PLAYER_EYE_HEIGHT: 1.72,
  PLAYER_RADIUS: 0.55,
  SPAWN_X: 0,
  SPAWN_Z: 34,
  SPAWN_YAW: 0,
  SANCTUARY_X: 0,
  SANCTUARY_Z: 0,
  OSSUARY_X: 69,
  OSSUARY_Z: 12,
  OSSUARY_RADIUS: 20,
  OSSUARY_MONOLITH_REQ: 2,
  MIRROR_X: -10,
  MIRROR_Z: 75,
  MIRROR_RADIUS: 19,
  SPIRE_X: 4,
  SPIRE_Z: -73,
  SPIRE_RADIUS: 17,
  WARDEN_AWAKEN_RELICS: 4,
  WARDEN_ENRAGE_RELICS: 5,
} as const;

export const RELICS: EchoRelic[] = [
  {
    id: 'echo_pier',
    title: 'Echo of Stillwater',
    siteName: 'Lantern Pier',
    x: -2,
    z: 48,
    colorHex: '#F4BA57',
    r: 0.96, g: 0.73, b: 0.34,
    inscription: '“We hung our last lantern above the mirror lake so the sky might remember its way home.”',
    mysteryClue: 'First spark of the observatory keepers, left behind when the waters froze in silence.',
    codexHint: 'Walk south from where you began, onto the wooden pier extending into Mirror Lake.',
  },
  {
    id: 'echo_arch',
    title: 'Echo of the Flooded Arch',
    siteName: 'Sunken Archway',
    x: -41,
    z: 11,
    colorHex: '#56D5C8',
    r: 0.34, g: 0.84, b: 0.78,
    inscription: '“Between twin arches the bell ceased swinging mid-stroke, and the mist forgot how to lift.”',
    mysteryClue: 'The western archway once framed the solstice moon before the valley sank beneath the veil.',
    codexHint: 'Follow the lantern-lit West Causeway until twin stone arches rise above the wet meadow.',
  },
  {
    id: 'echo_monoliths',
    title: 'Echo of Seven Voices',
    siteName: 'Whispering Monoliths',
    x: 40,
    z: 6,
    colorHex: '#7BE8D2',
    r: 0.48, g: 0.91, b: 0.82,
    inscription: '“Seven stones tuned to starlight—when one hums out of chord, hours spill into years.”',
    mysteryClue: 'These tilted obsidian slabs still vibrate faintly beneath your palm as twilight thickens.',
    codexHint: 'Head east from the Central Sanctuary into the ring of tilted black monoliths.',
  },
  {
    id: 'echo_watchtower',
    title: 'Echo of the High Ember',
    siteName: 'North Ridge Watchtower',
    x: 4,
    z: -46,
    colorHex: '#FFB266',
    r: 1.0, g: 0.70, b: 0.40,
    inscription: '“From the highest parapet I saw our own shadows arrive from tomorrow, holding unlit lanterns.”',
    mysteryClue: 'The watchman sealed the ember inside glass to keep the northern rift from spreading.',
    codexHint: 'Climb north past the Sanctuary along the switchback toward the ruined watchtower spire.',
  },
  {
    id: 'echo_grove',
    title: 'Echo of the Elder Root',
    siteName: 'Elder Grove Shrine',
    x: -33,
    z: -35,
    colorHex: '#9DE8A8',
    r: 0.61, g: 0.91, b: 0.66,
    inscription: '“The roots drank the shattered starlight and kept the valley dreaming until a traveler returned.”',
    mysteryClue: 'Moss and gold spores shelter the final key beneath the ancient pines.',
    codexHint: 'Take the northwest forest trail beneath silver pines into a ring of ancient trunks.',
  },
];

export const SHARDS: EchoShard[] = [
  { id: 'shard_sanctuary', title: 'Shard of First Dawn', areaName: 'Astral Sanctuary', x: -5.4, z: 6.4, hint: 'Tucked beside the western brazier on the central dais.' },
  { id: 'shard_causeway', title: 'Shard of Wet Stone', areaName: 'West Causeway', x: -28, z: 16.5, hint: 'Half-hidden along the marshy edge south of the West Causeway.' },
  { id: 'shard_grove_edge', title: 'Shard of Mosslight', areaName: 'Elder Grove', x: -44, z: -29, hint: 'Resting under silver pines west of the Elder Shrine.' },
  { id: 'shard_bluff', title: 'Shard of the East Bluff', areaName: 'Eastern Bluff', x: 38, z: -24, hint: 'Along the high scenic path connecting the Monoliths to the ridge.' },
  { id: 'shard_ossuary_gate', title: 'Ashen Entry Shard', areaName: 'Ashen Ossuary', x: 57, z: 12, hint: 'Found amidst pale falling ash at the Ossuary colonnade.' },
  { id: 'shard_ossuary_vault', title: 'Ossuary Heart Shard', areaName: 'Ashen Ossuary', x: 69, z: 12, hint: 'Sealed inside the Locked Monolith — awaken 2 Echo Relics to unseal it.' },
  { id: 'shard_mirror_shore', title: 'Bioluminescent Shard', areaName: 'Mirror-Pool Sanctum', x: -2, z: 69, hint: 'Beside glowing cyan mushrooms overlooking the Mirror-Pool.' },
  { id: 'shard_mirror_secret', title: 'Sunken Veil Shard', areaName: 'Mirror-Pool Sanctum', x: -10, z: 83.5, hint: 'Behind the illusory walls — shatter them with your Echo Pulse.' },
  { id: 'shard_spire_step', title: 'Astrolabe Shard', areaName: 'Clockwork Spire', x: -7, z: -64, hint: 'Near the ascending observatory steps before the rotating gears.' },
  { id: 'shard_spire_crown', title: 'Zenith Gear Shard', areaName: 'Clockwork Spire', x: 4, z: -73, hint: 'Awakens above the central clockwork gear once all 3 floor switches align.' },
];

export const LORE_NOTES: LoreNote[] = [
  {
    id: 'lore_gate',
    title: 'The Broken Sundial',
    locationName: 'Central Sanctuary',
    x: 7.2, z: 11.2,
    author: 'Archivist Maren',
    entry: "We built Veilhollow's Astral Gate to gather the light of passing comets. On the night of the Fifth Alignment, the mirror fractured and trapped the valley in eternal dusk.",
  },
  {
    id: 'lore_pier',
    title: "Keeper's Log I",
    locationName: 'Southern Shore',
    x: 8.5, z: 36,
    author: 'Lampwright Torin',
    entry: 'Every lantern along the paths burns oil distilled from mist-dew. Follow the warm flame between stones—the fog grows kind where amber gathers.',
  },
  {
    id: 'lore_west_path',
    title: 'Submerged Road',
    locationName: 'West Causeway',
    x: -23, z: 8,
    author: 'Surveyor Kael',
    entry: 'Half the old flagstones now rest under dark water. Yet at twilight you can still hear footsteps echoing across the western arches long after everyone has gone inside.',
  },
  {
    id: 'lore_east_field',
    title: 'Harmonic Survey',
    locationName: 'Monolith Clearing',
    x: 26, z: 9,
    author: 'Sister Lira',
    entry: "Beyond the obsidian stones lies the Ashen Ossuary, where our elders buried the valley's silent memories. Only two awakened Echoes can part its central seal.",
  },
  {
    id: 'lore_north_climb',
    title: "Watchman's Warning",
    locationName: 'Ridge Switchback',
    x: 12, z: -26,
    author: 'Warden Orin',
    entry: 'The air thins as you climb beyond the watchtower to the Clockwork Spire. Beware: when four Echoes stir, the Hollow Warden rises from the ash to guard the Dawn Gate.',
  },
  {
    id: 'lore_grove_edge',
    title: 'Rootbound Memory',
    locationName: 'Northwest Pines',
    x: -19, z: -22,
    author: 'Botanist Sera',
    entry: 'Deep south beneath the cliffs lies the Mirror-Pool Sanctum. Its keepers wove false walls of mist and stone—only an Echo Pulse can part the illusion.',
  },
  {
    id: 'lore_east_ruin',
    title: 'The Last Promise',
    locationName: 'Eastern Bluff',
    x: 34, z: -29,
    author: 'Archivist Maren',
    entry: 'If you are reading this, the five echoes still remember the dawn. Awaken them, repel the Warden with your Beacon light, and step through the gate when gold breaks the sky.',
  },
  {
    id: 'lore_clockwork_secret',
    title: "The Orrery's Last Tick",
    locationName: 'Clockwork Spire',
    x: 4, z: -79.8,
    author: 'Horologist Vael',
    entry: 'The three gears turned together only once every century. By stepping upon the Sun, Moon, and Star plates in turn, you have wound the observatory back toward morning.',
    hiddenUntilSolved: true,
  },
];

export const ILLUSORY_WALLS: IllusoryWall[] = [
  { id: 'wall_mirror_center', x: -10, z: 79.2, width: 5.6, rotY: 0, radius: 3.2 },
  { id: 'wall_mirror_left', x: -14.8, z: 77.6, width: 4.4, rotY: 0.52, radius: 2.7 },
  { id: 'wall_mirror_right', x: -5.2, z: 77.6, width: 4.4, rotY: -0.52, radius: 2.7 },
];

export const CLOCKWORK_SWITCHES: FloorSwitch[] = [
  { id: 'switch_sun', order: 1, x: WORLD_CONSTANTS.SPIRE_X - 6.8, z: WORLD_CONSTANTS.SPIRE_Z + 2.5, label: 'I · Sun Plate' },
  { id: 'switch_moon', order: 2, x: WORLD_CONSTANTS.SPIRE_X + 6.8, z: WORLD_CONSTANTS.SPIRE_Z + 2.5, label: 'II · Moon Plate' },
  { id: 'switch_star', order: 3, x: WORLD_CONSTANTS.SPIRE_X, z: WORLD_CONSTANTS.SPIRE_Z - 7.8, label: 'III · Star Plate' },
];

export const LANTERNS: LanternPoint[] = [
  { x: 3.4, z: 31, height: 2.5 },
  { x: -3.2, z: 24, height: 2.5 },
  { x: 3.0, z: 16, height: 2.5 },
  { x: -4.6, z: 43, height: 2.4 },
  { x: 0.2, z: 46.2, height: 2.6 },
  { x: -5.5, z: 58, height: 2.4 },
  { x: -9.5, z: 65, height: 2.4 },
  { x: 7.2, z: 5.2, height: 2.3 },
  { x: -7.2, z: 5.2, height: 2.3 },
  { x: 7.2, z: -5.2, height: 2.3 },
  { x: -7.2, z: -5.2, height: 2.3 },
  { x: -15, z: 3.5, height: 2.5 },
  { x: -26, z: 9.5, height: 2.5 },
  { x: -36, z: 12.5, height: 2.6 },
  { x: 15, z: 2.8, height: 2.5 },
  { x: 27, z: 5.5, height: 2.5 },
  { x: 35, z: 4.0, height: 2.6 },
  { x: 51, z: 9.5, height: 2.6 },
  { x: 61, z: 10.5, height: 2.6 },
  { x: -3.5, z: -15, height: 2.5 },
  { x: 4.5, z: -27, height: 2.5 },
  { x: 1.5, z: -38, height: 2.6 },
  { x: 6.2, z: -56, height: 2.7 },
  { x: 1.8, z: -64, height: 2.7 },
  { x: -14, z: -14, height: 2.5 },
  { x: -24, z: -24, height: 2.5 },
  { x: -30, z: -31, height: 2.6 },
];

export const PATH_SEGMENTS: Array<[[number, number], [number, number]]> = [
  [[0, 52], [0, 33]],
  [[0, 33], [0, 10]],
  [[-2, 51], [-10, 70]],
  [[-9, 1], [-23, 6]],
  [[-23, 6], [-40, 11]],
  [[9, 1], [24, 4]],
  [[24, 4], [40, 6]],
  [[40, 6], [56, 10]],
  [[56, 10], [69, 12]],
  [[0, -9], [2, -26]],
  [[2, -26], [4, -45]],
  [[4, -45], [4, -72]],
  [[-7, -7], [-20, -20]],
  [[-20, -20], [-33, -35]],
  [[40, 6], [34, -29]],
  [[34, -29], [4, -45]],
];

export const WATER_SPRINGS: WaterSpring[] = [
  { id: 'spring_sanctuary', name: 'Sanctuary Dew Basin', x: 5.6, z: 6.2, hydrationGain: 48, healthGain: 10 },
  { id: 'spring_grove', name: 'Elder Grove Spring', x: -29.2, z: -31.2, hydrationGain: 55, healthGain: 14 },
  { id: 'spring_mirror', name: 'Mirror-Pool Pure Spring', x: WORLD_CONSTANTS.MIRROR_X, z: WORLD_CONSTANTS.MIRROR_Z + 1.8, hydrationGain: 60, healthGain: 16 },
];

export const HUNTING_TOOLS: HuntingTool[] = [
  {
    id: 'tool_knife',
    kind: ToolKind.KNIFE,
    title: 'Flint Hunting Knife',
    areaName: 'Lantern Overlook',
    x: -5.6, z: 29.2,
    perk: '+1.5m hunt reach · +25% meat bonus',
    hint: 'Left of the lantern trail just north of where you awakened.',
  },
  {
    id: 'tool_rod',
    kind: ToolKind.ROD,
    title: 'Ironwood Fishing Rod',
    areaName: 'Lantern Pier',
    x: 1.6, z: 44.6,
    perk: 'Faster bites · Rare Aurora Trout · 2× yield',
    hint: 'Resting beside the wooden pilings on the southern Lantern Pier.',
  },
  {
    id: 'tool_bow',
    kind: ToolKind.BOW,
    title: 'Birch Hunting Bow',
    areaName: 'Silver Pine Woods',
    x: -24.5, z: -15.5,
    perk: 'Long-range hunting (11.5m reach!)',
    hint: 'Along the northwest forest path toward the Elder Grove.',
  },
  {
    id: 'tool_snare',
    kind: ToolKind.SNARE,
    title: "Hunter's Snare Kit",
    areaName: 'Monolith Clearing',
    x: 32.0, z: 2.0,
    perk: 'Slows fleeing wildlife by 35%',
    hint: 'Beside the eastern stones overlooking the Whispering Monoliths.',
  },
];

export const WORLD_HERBS: WorldHerb[] = [
  { id: 'herb_spawn_poultice', medicine: MedicineKind.POULTICE, x: 4.6, z: 30.8 },
  { id: 'herb_sanctuary_tonic', medicine: MedicineKind.TONIC, x: -6.2, z: 10.6 },
  { id: 'herb_west_poultice', medicine: MedicineKind.POULTICE, x: -18.5, z: 11.2 },
  { id: 'herb_arch_tonic', medicine: MedicineKind.TONIC, x: -35.5, z: 9.0 },
  { id: 'herb_east_poultice', medicine: MedicineKind.POULTICE, x: 21.0, z: 1.5 },
  { id: 'herb_ossuary_salve', medicine: MedicineKind.SALVE, x: 58.0, z: 15.5 },
  { id: 'herb_north_poultice', medicine: MedicineKind.POULTICE, x: 7.5, z: -22.0 },
  { id: 'herb_grove_salve', medicine: MedicineKind.SALVE, x: -36.5, z: -31.0 },
  { id: 'herb_mirror_salve', medicine: MedicineKind.SALVE, x: -13.2, z: 71.5 },
  { id: 'herb_bluff_tonic', medicine: MedicineKind.TONIC, x: 28.0, z: -21.0 },
];

export const CAMPFIRES: CampfireSite[] = [
  { id: 'fire_overlook', name: 'Overlook Campfire', x: -3.8, z: 36.2 },
  { id: 'fire_grove', name: 'Elder Grove Camp', x: -25.8, z: -31.8 },
  { id: 'fire_bluff', name: 'Eastern Bluff Camp', x: 30.8, z: -23.5 },
];

export const RESONANCE_BELLS: BellSite[] = [
  { id: 'bell_sanctuary', name: 'Sanctuary Wind Bell', x: -6.5, z: -6.5 },
  { id: 'bell_arch', name: 'Sunken Arch Bell', x: -38.0, z: 15.2 },
  { id: 'bell_tower', name: 'Watchtower Signal Bell', x: 7.8, z: -43.5 },
];

export const CAIRN_SITES: CairnSite[] = [
  { id: 'cairn_west', name: 'West Ridge Cairn', x: -29.0, z: -3.5 },
  { id: 'cairn_east', name: 'Ossuary Approach Cairn', x: 51.5, z: 4.5 },
  { id: 'cairn_north', name: 'Observatory Cairn', x: -5.2, z: -61.5 },
];

export const FISH_TABLE: FishSpecies[] = [
  { id: 'fish_perch', name: 'Silver Lake Perch', hungerGain: 28, healthGain: 14, waterGain: 8, rarityWeight: 50 },
  { id: 'fish_piranha', name: 'Crimson Piranha Fillet', hungerGain: 34, healthGain: 18, waterGain: 6, rarityWeight: 32 },
  { id: 'fish_trout', name: 'Golden Aurora Trout', hungerGain: 48, healthGain: 30, waterGain: 22, rarityWeight: 18 },
];

function hash2D(ix: number, iz: number): number {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function valueNoise(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2D(ix, iz);
  const b = hash2D(ix + 1, iz);
  const c = hash2D(ix, iz + 1);
  const d = hash2D(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm(x: number, z: number): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < 3; i++) {
    sum += amp * (valueNoise(x * freq, z * freq) * 2 - 1);
    freq *= 2.05;
    amp *= 0.48;
  }
  return sum;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function gaussian(dx: number, dz: number, radius: number): number {
  return Math.exp(-(dx * dx + dz * dz) / (radius * radius));
}

export function distanceToSegment(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const abx = bx - ax;
  const abz = bz - az;
  const lenSq = abx * abx + abz * abz;
  if (lenSq < 0.0001) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (pz - az) * abz) / lenSq));
  return Math.hypot(px - (ax + abx * t), pz - (az + abz * t));
}

export function distanceToPath(x: number, z: number): number {
  let minDist = 999;
  for (const seg of PATH_SEGMENTS) {
    const d = distanceToSegment(x, z, seg[0][0], seg[0][1], seg[1][0], seg[1][1]);
    if (d < minDist) minDist = d;
  }
  return minDist;
}

export function sampleHeight(x: number, z: number): number {
  const r = Math.hypot(x, z);

  let h = 2.0 + fbm(x * 0.03 + 1.7, z * 0.03 - 2.3) * 3.6;
  h += valueNoise(x * 0.08 - 4.1, z * 0.08 + 3.2) * 1.1;

  const rim = smoothstep(76, 114, r);
  const ridgeNoise = 0.65 + 0.55 * valueNoise(x * 0.052 + 9, z * 0.052 - 7);
  h += rim * rim * 30 * ridgeNoise;

  const southLake = gaussian(x + 2, z - 55, 18.5);
  const eastCove = gaussian(x - 24, z - 36, 15);
  const westCove = gaussian(x + 31, z - 28, 13);
  h -= southLake * 5.0 + eastCove * 3.6 + westCove * 3.0;

  const spawnRise = gaussian(x - WORLD_CONSTANTS.SPAWN_X, z - WORLD_CONSTANTS.SPAWN_Z, 12);
  h = h * (1 - spawnRise * 0.72) + 2.6 * (spawnRise * 0.72);

  const sanctuaryBlend = 1 - smoothstep(8.2, 18.5, r);
  h = h * (1 - sanctuaryBlend) + 3.1 * sanctuaryBlend;

  const northRidge = gaussian(x - 4, z + 46, 19);
  h += northRidge * 8.2;
  const towerFlat = 1 - smoothstep(6, 11.5, Math.hypot(x - 4, z + 46));
  h = h * (1 - towerFlat) + 10.2 * towerFlat;

  const spireDist = Math.hypot(x - WORLD_CONSTANTS.SPIRE_X, z - WORLD_CONSTANTS.SPIRE_Z);
  h += gaussian(x - WORLD_CONSTANTS.SPIRE_X, z - WORLD_CONSTANTS.SPIRE_Z, 22) * 10.8;
  const spireFlat = 1 - smoothstep(10.5, 16.5, spireDist);
  h = h * (1 - spireFlat) + 14.2 * spireFlat;

  const archDist = Math.hypot(x + 41, z - 11);
  const archFlat = 1 - smoothstep(7, 13, archDist);
  h = h * (1 - archFlat) + 2.35 * archFlat;

  const monoDist = Math.hypot(x - 40, z - 6);
  const monoFlat = 1 - smoothstep(8.5, 15, monoDist);
  h = h * (1 - monoFlat) + 4.4 * monoFlat;

  const ossDist = Math.hypot(x - WORLD_CONSTANTS.OSSUARY_X, z - WORLD_CONSTANTS.OSSUARY_Z);
  const ossFlat = 1 - smoothstep(12.5, 20, ossDist);
  h = h * (1 - ossFlat) + 3.85 * ossFlat;

  const mirDist = Math.hypot(x - WORLD_CONSTANTS.MIRROR_X, z - WORLD_CONSTANTS.MIRROR_Z);
  const mirFlat = 1 - smoothstep(11.5, 18.5, mirDist);
  h = h * (1 - mirFlat) + 0.35 * mirFlat;
  if (z > 84 && Math.abs(x - WORLD_CONSTANTS.MIRROR_X) < 22) {
    const backWall = smoothstep(84, 98, z) * (1 - smoothstep(12, 22, Math.abs(x - WORLD_CONSTANTS.MIRROR_X)));
    h += backWall * 11.5;
  }

  const groveDist = Math.hypot(x + 33, z + 35);
  const groveFlat = 1 - smoothstep(7.5, 14, groveDist);
  h = h * (1 - groveFlat) + 4.9 * groveFlat;

  if (Math.abs(x) < 6 && z >= 33 && z <= 46) {
    const pierApproach = 1 - smoothstep(2.5, 6, Math.abs(x));
    const ramp = smoothstep(46, 35, z);
    const targetH = 0.9 + ramp * 1.7;
    h = Math.max(h, h * (1 - pierApproach * 0.6) + targetH * (pierApproach * 0.6));
  }

  const bridgeD = distanceToSegment(x, z, -2, 51, -10, 67);
  if (bridgeD < 3.6) {
    const bBlend = 1 - smoothstep(1.8, 3.6, bridgeD);
    h = Math.max(h, h * (1 - bBlend) + 0.68 * bBlend);
  }

  return h;
}

export function sampleWalkableHeight(x: number, z: number): number {
  if (Math.abs(x) <= 2.7 && z >= 41.5 && z <= 52.5) {
    return Math.max(sampleHeight(x, z), 1.08);
  }
  const r = Math.hypot(x, z);
  if (r <= 8.4) {
    return r <= 6.2 ? 3.45 : 3.28;
  }
  if (Math.hypot(x - WORLD_CONSTANTS.MIRROR_X, z - WORLD_CONSTANTS.MIRROR_Z) < 12.2) {
    return Math.max(sampleHeight(x, z), 0.35);
  }
  if (Math.hypot(x - WORLD_CONSTANTS.SPIRE_X, z - WORLD_CONSTANTS.SPIRE_Z) < 11.2) {
    return 14.35;
  }
  return sampleHeight(x, z);
}

export function bearingAngle(ax: number, az: number, bx: number, bz: number): number {
  return Math.atan2(-(bx - ax), -(bz - az));
}

export function isNearWaterEdge(x: number, z: number, probeRadius = 2.6): boolean {
  if (sampleHeight(x, z) <= WORLD_CONSTANTS.WATER_LEVEL + 0.38) return true;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8;
    if (sampleHeight(x + Math.cos(a) * probeRadius, z + Math.sin(a) * probeRadius) < WORLD_CONSTANTS.WATER_LEVEL - 0.04) {
      return true;
    }
  }
  return false;
}

function makeRng(seedStart: number) {
  let s = seedStart >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function isClearForTree(x: number, z: number): boolean {
  const r = Math.hypot(x, z);
  if (r < 17 || r > 89) return false;
  if (sampleHeight(x, z) < WORLD_CONSTANTS.WATER_LEVEL + 1.0) return false;
  if (distanceToPath(x, z) < 4.5) return false;
  if (Math.abs(x) < 9.5 && z >= 12 && z <= 50) return false;
  if (Math.hypot(x - WORLD_CONSTANTS.OSSUARY_X, z - WORLD_CONSTANTS.OSSUARY_Z) < 21) return false;
  if (Math.hypot(x - WORLD_CONSTANTS.MIRROR_X, z - WORLD_CONSTANTS.MIRROR_Z) < 19) return false;
  if (Math.hypot(x - WORLD_CONSTANTS.SPIRE_X, z - WORLD_CONSTANTS.SPIRE_Z) < 18) return false;

  for (const relic of RELICS) {
    const clearR = relic.id === 'echo_monoliths' ? 14 : 11.5;
    if (Math.hypot(x - relic.x, z - relic.z) < clearR) return false;
  }
  for (const note of LORE_NOTES) {
    if (Math.hypot(x - note.x, z - note.z) < 4.2) return false;
  }
  return true;
}

export const TREE_POSITIONS: Array<[number, number, number]> = (() => {
  const list: Array<[number, number, number]> = [];
  const next = makeRng(42197);
  let attempts = 0;
  while (list.length < 130 && attempts < 1700) {
    attempts++;
    const angle = next() * Math.PI * 2;
    const dist = 17 + Math.sqrt(next()) * 72;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    if (!isClearForTree(x, z)) continue;
    let overlaps = false;
    for (const ex of list) {
      if (Math.hypot(x - ex[0], z - ex[1]) < 4.5) {
        overlaps = true;
        break;
      }
    }
    if (!overlaps) list.push([x, z, 0.85 + next() * 0.65]);
  }
  return list;
})();

export const ROCK_POSITIONS: Array<[number, number, number]> = (() => {
  const list: Array<[number, number, number]> = [];
  const next = makeRng(91823);
  let attempts = 0;
  while (list.length < 68 && attempts < 1100) {
    attempts++;
    const angle = next() * Math.PI * 2;
    const dist = 15 + Math.sqrt(next()) * 73;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    if (distanceToPath(x, z) < 3.8) continue;
    if (Math.abs(x) < 7.5 && z >= 15 && z <= 50) continue;
    if (sampleHeight(x, z) < WORLD_CONSTANTS.WATER_LEVEL - 0.35) continue;
    if (Math.hypot(x - WORLD_CONSTANTS.OSSUARY_X, z - WORLD_CONSTANTS.OSSUARY_Z) < 17) continue;
    if (Math.hypot(x - WORLD_CONSTANTS.MIRROR_X, z - WORLD_CONSTANTS.MIRROR_Z) < 16) continue;
    if (Math.hypot(x - WORLD_CONSTANTS.SPIRE_X, z - WORLD_CONSTANTS.SPIRE_Z) < 15) continue;
    let clear = true;
    for (const relic of RELICS) {
      if (Math.hypot(x - relic.x, z - relic.z) < 8.5) {
        clear = false;
        break;
      }
    }
    if (!clear) continue;
    list.push([x, z, 0.65 + next() * 1.15]);
  }
  return list;
})();

export const COLLIDERS: ColliderCircle[] = (() => {
  const list: ColliderCircle[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8 + Math.PI / 8;
    list.push({ x: Math.cos(a) * 7.8, z: Math.sin(a) * 7.8, radius: 0.72 });
  }
  list.push({ x: -2.85, z: 0, radius: 0.85 });
  list.push({ x: 2.85, z: 0, radius: 0.85 });

  list.push({ x: -41 - 3.6, z: 11, radius: 0.85 });
  list.push({ x: -41 + 3.6, z: 11, radius: 0.85 });
  list.push({ x: -41 - 3.6, z: 16.5, radius: 0.75 });
  list.push({ x: -41 + 3.6, z: 16.5, radius: 0.75 });

  for (let i = 0; i < 7; i++) {
    const a = (i * Math.PI * 2) / 7;
    list.push({ x: 40 + Math.cos(a) * 6.8, z: 6 + Math.sin(a) * 6.8, radius: 0.9 });
  }

  list.push({ x: 4 - 3.2, z: -46 + 3.0, radius: 0.95 });
  list.push({ x: 4 + 3.2, z: -46 + 3.0, radius: 0.95 });
  list.push({ x: 4 - 3.2, z: -46 - 3.0, radius: 1.15 });
  list.push({ x: 4 + 3.2, z: -46 - 3.0, radius: 1.15 });
  list.push({ x: 4, z: -46 - 3.8, radius: 1.25 });

  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI * 2) / 10;
    if (Math.cos(a) < -0.78 && Math.abs(Math.sin(a)) < 0.45) continue;
    list.push({ x: WORLD_CONSTANTS.OSSUARY_X + Math.cos(a) * 12.2, z: WORLD_CONSTANTS.OSSUARY_Z + Math.sin(a) * 12.2, radius: 0.95 });
  }

  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8;
    if (Math.sin(a) < -0.65) continue;
    list.push({ x: WORLD_CONSTANTS.MIRROR_X + Math.cos(a) * 11.4, z: WORLD_CONSTANTS.MIRROR_Z + Math.sin(a) * 11.4, radius: 1.05 });
  }

  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6 + Math.PI / 6;
    if (Math.sin(a) > 0.72) continue;
    list.push({ x: WORLD_CONSTANTS.SPIRE_X + Math.cos(a) * 10.6, z: WORLD_CONSTANTS.SPIRE_Z + Math.sin(a) * 10.6, radius: 0.9 });
  }

  for (const t of TREE_POSITIONS) {
    list.push({ x: t[0], z: t[1], radius: 0.55 * Math.max(t[2], 0.8) });
  }
  for (const r of ROCK_POSITIONS) {
    if (r[2] > 0.9) {
      list.push({ x: r[0], z: r[1], radius: 0.95 * r[2] });
    }
  }
  return list;
})();

export const PIRANHA_SPAWNS: Array<[number, number]> = (() => {
  const list: Array<[number, number]> = [];
  const basins: Array<[number, number, number]> = [
    [-2, 54, 18],
    [23, 36, 15],
    [-30, 28, 14],
  ];
  const rnd = makeRng(55109);
  let attempts = 0;
  while (list.length < 18 && attempts < 1400) {
    attempts++;
    const basin = basins[attempts % basins.length];
    const a = rnd() * Math.PI * 2;
    const d = 2.0 + Math.sqrt(rnd()) * basin[2];
    const px = basin[0] + Math.cos(a) * d;
    const pz = basin[1] + Math.sin(a) * d;
    if (sampleHeight(px, pz) < WORLD_CONSTANTS.WATER_LEVEL - 0.35) {
      list.push([px, pz]);
    }
  }
  return list;
})();

export const ANIMAL_SPAWNS: AnimalSpawn[] = (() => {
  const seeds: Array<[number, number, AnimalKind]> = [
    [-14, 24, AnimalKind.RABBIT],
    [14, 22, AnimalKind.STAG],
    [-19, 14, AnimalKind.STAG],
    [18, -14, AnimalKind.STAG],
    [-12, -18, AnimalKind.RABBIT],
    [-27, -22, AnimalKind.STAG],
    [29, -18, AnimalKind.RABBIT],
    [10, -34, AnimalKind.RABBIT],
    [-38, 2, AnimalKind.RABBIT],
    [49, 16, AnimalKind.STAG],
    [-16, 36, AnimalKind.RABBIT],
    [24, -34, AnimalKind.STAG],
  ];
  const out: AnimalSpawn[] = [];
  seeds.forEach(([ax, az, kind], idx) => {
    let px = ax;
    let pz = az;
    if (sampleHeight(px, pz) < WORLD_CONSTANTS.WATER_LEVEL + 0.5) {
      const len = Math.max(1, Math.hypot(px, pz));
      px -= (px / len) * 6;
      pz -= (pz / len) * 6;
    }
    if (sampleHeight(px, pz) < WORLD_CONSTANTS.WATER_LEVEL + 0.3) return;
    if (kind === AnimalKind.STAG) {
      out.push({ id: `animal_stag_${idx}`, kind, name: 'Lantern Stag', homeX: px, homeZ: pz, hungerGain: 36, healthGain: 18 });
    } else {
      out.push({ id: `animal_rabbit_${idx}`, kind, name: 'Mist Rabbit', homeX: px, homeZ: pz, hungerGain: 22, healthGain: 10 });
    }
  });
  return out;
})();

export function getCompletionPercent(state: {
  relicsCollected: number;
  shardsCollected: number;
  loreCollected: number;
  ossuaryOpened: boolean;
  clockworkSolved: boolean;
}): number {
  const total = RELICS.length + SHARDS.length + LORE_NOTES.length + 2;
  let earned = state.relicsCollected + state.shardsCollected + state.loreCollected;
  if (state.ossuaryOpened) earned += 1;
  if (state.clockworkSolved) earned += 1;
  return Math.max(0, Math.min(100, Math.floor((earned / total) * 100)));
}
