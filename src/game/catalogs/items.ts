export type ItemCategory =
  | 'WEAPON'
  | 'RANGED'
  | 'ARMOR'
  | 'BOOTS'
  | 'MASK'
  | 'LENS'
  | 'CONSUMABLE'
  | 'TACTICAL'
  | 'AMMO'
  | 'MATERIAL'
  | 'JUNK_CLUE'
  | 'TRINKET'
  | 'FLUTE';

export type ElementType = 'NONE' | 'EMBER' | 'WATER' | 'RESONANCE' | 'SHADOW' | 'FROST' | 'CHRONOS';

export interface ItemDef {
  id: string;
  name: string;
  category: ItemCategory;
  desc: string;
  inspectSecret?: string;
  weight: number;
  value: number;
  damage?: number;
  range?: number;
  element?: ElementType;
  perk?: string;
  disguiseFaction?: 'WARDEN' | 'ASHEN_CHOIR' | 'CLOCKWORK';
  fluteTier?: 1 | 2 | 3 | 4;
  spoilable?: boolean;
  heal?: number;
  food?: number;
  water?: number;
  dreadDelta?: number;
  cureAilments?: string[];
  wardSeconds?: number;
}

export const ITEMS_CATALOG: Record<string, ItemDef> = {
  // === MELEE WEAPONS ===
  wpn_flint_knife: { id: 'wpn_flint_knife', name: 'Flint Hunting Knife', category: 'WEAPON', desc: 'Crisp valley blade for hunting and quick slashes.', weight: 1, value: 10, damage: 18, range: 3.4, element: 'NONE', perk: '+25% meat bonus' },
  wpn_twin_daggers: { id: 'wpn_twin_daggers', name: 'Twin Shadow Daggers', category: 'WEAPON', desc: 'Whisper-quiet blades forged for stealth strikes.', weight: 1.5, value: 45, damage: 22, range: 3.2, element: 'SHADOW', perk: '2.5× backstab with lantern OFF' },
  wpn_bone_spear: { id: 'wpn_bone_spear', name: 'Hollow-Bone Spear', category: 'WEAPON', desc: 'Long melee thrust; can be thrown as a heavy javelin.', weight: 2.5, value: 55, damage: 30, range: 5.2, element: 'NONE', perk: 'Long reach · throwable' },
  wpn_resonance_hammer: { id: 'wpn_resonance_hammer', name: 'Resonance Hammer', category: 'WEAPON', desc: 'Heavy bell-iron maul that shatters stone armor.', weight: 6.5, value: 90, damage: 46, range: 3.8, element: 'RESONANCE', perk: 'Shockwave · rings nearby bells' },
  wpn_abyssal_scythe: { id: 'wpn_abyssal_scythe', name: 'Abyssal Scythe', category: 'WEAPON', desc: 'Sweeping brine-forged arc that drinks vitality.', weight: 4.5, value: 110, damage: 38, range: 4.6, element: 'WATER', perk: 'Steals HP & Hydration on hit' },
  wpn_silver_rapier: { id: 'wpn_silver_rapier', name: 'Silvered Rapier', category: 'WEAPON', desc: 'Elegant keeper blade that burns shadow wraiths.', weight: 2.0, value: 80, damage: 28, range: 4.1, element: 'EMBER', perk: '1.8× vs Choir & Mimics' },
  wpn_torch_club: { id: 'wpn_torch_club', name: 'Ember Torch-Club', category: 'WEAPON', desc: 'Blazing club that dries gear and wards beasts.', weight: 2.2, value: 25, damage: 20, range: 3.5, element: 'EMBER', perk: 'Ignites oil & melts ice' },
  wpn_solar_edge: { id: 'wpn_solar_edge', name: 'Solar-Edge Blade', category: 'WEAPON', desc: 'Born of Mirror-Pool under an Orange Moon.', weight: 3.0, value: 150, damage: 48, range: 4.0, element: 'EMBER', perk: 'Pierces Solar & Shadow armor' },
  wpn_buckler: { id: 'wpn_buckler', name: 'Ironwood Buckler', category: 'WEAPON', desc: 'Reinforced parrying shield.', weight: 2.8, value: 40, damage: 12, range: 2.8, element: 'RESONANCE', perk: 'Wider timed parry window' },

  // === RANGED & UTILITY ===
  rng_sling: { id: 'rng_sling', name: 'Leather Sling', category: 'RANGED', desc: 'Infinite pebbles to lure monsters or ring bells from afar.', weight: 0.5, value: 8, damage: 8, range: 28, element: 'RESONANCE', perk: 'Infinite noise lures' },
  rng_birch_bow: { id: 'rng_birch_bow', name: 'Birch Hunting Bow', category: 'RANGED', desc: 'Fires physical 3D arrows with arc and gravity.', weight: 2.0, value: 40, damage: 28, range: 46, element: 'NONE', perk: 'Aim weak-point crystals' },
  rng_obsidian_bow: { id: 'rng_obsidian_bow', name: 'Obsidian Hunting Bow', category: 'RANGED', desc: 'Dropped by the Pale Huntsman. Pierces shadows.', weight: 2.5, value: 120, damage: 44, range: 58, element: 'SHADOW', perk: 'Fast draw · high crit' },
  rng_bone_bow: { id: 'rng_bone_bow', name: 'Compound Bone Bow', category: 'RANGED', desc: 'Heavy ossuary bow firing elemental shots.', weight: 3.2, value: 105, damage: 40, range: 54, element: 'EMBER', perk: 'Supports Ember/Sonic/Tether' },
  rng_crossbow: { id: 'rng_crossbow', name: 'Clockwork Crossbow', category: 'RANGED', desc: 'Mechanical bolt launcher immune to wet bowstrings.', weight: 4.2, value: 115, damage: 42, range: 50, element: 'CHRONOS', perk: 'Never soaked by water' },
  tool_grappling_hook: { id: 'tool_grappling_hook', name: 'Rope-Dart Grapple', category: 'RANGED', desc: 'Pull loose loot or yank distant foes closer.', weight: 1.8, value: 75, damage: 16, range: 24, element: 'NONE', perk: 'Reels in loot & staggers' },
  tool_rod: { id: 'tool_rod', name: 'Ironwood Fishing Rod', category: 'TRINKET', desc: '2× catch yield and rare Golden Aurora Trout.', weight: 1.5, value: 30, perk: 'Enhanced Mirror Lake fishing' },
  tool_snare: { id: 'tool_snare', name: "Hunter's Snare Kit", category: 'TACTICAL', desc: 'Slows fleeing wildlife and traps stalkers.', weight: 1.2, value: 28, perk: 'Pins Warden for 8s' },
  tool_trowel: { id: 'tool_trowel', name: 'Iron Excavation Trowel', category: 'TRINKET', desc: 'Dig buried caches sniffed out by your Mist Fox.', weight: 1.5, value: 35, perk: 'Excavate buried treasure' },
  tool_pitons: { id: 'tool_pitons', name: 'Climbing Pitons', category: 'TRINKET', desc: 'Scale steep cliffs and launch aerial plunge strikes.', weight: 2.2, value: 42, perk: 'Cliff climbing + plunge attacks' },

  // === TIERED FLUTES (4 RARITY TIERS) ===
  flute_reed: { id: 'flute_reed', name: 'Common Reed Whistle', category: 'FLUTE', desc: 'Calls your pet, mimics birds, and distracts stags.', weight: 0.2, value: 15, fluteTier: 1, element: 'RESONANCE' },
  flute_bone: { id: 'flute_bone', name: 'Carved Bone-Flute', category: 'FLUTE', desc: '5-note melodies open Singing Stones & sleep Drowned Keepers (12s).', weight: 0.4, value: 65, fluteTier: 2, element: 'RESONANCE' },
  flute_starglass: { id: 'flute_starglass', name: 'Singing Star-Glass Flute', category: 'FLUTE', desc: '6-note chord shatters crystal boss armor & reveals invisible bridges (15s).', weight: 0.5, value: 140, fluteTier: 3, element: 'CHRONOS' },
  flute_choirpipe: { id: 'flute_choirpipe', name: 'Astral Choir-Pipe', category: 'FLUTE', desc: 'Forbidden horn. Forces 60s Blood/Violet Moon or frenzy-turns mobs (+40 Dread).', weight: 0.9, value: 240, fluteTier: 4, element: 'SHADOW' },

  // === LANTERN LENSES ===
  lens_amber: { id: 'lens_amber', name: 'Warm Amber Lens', category: 'LENS', desc: 'Balanced warm flame that calms Dread steadily.', weight: 0.2, value: 10, element: 'EMBER' },
  lens_spirit: { id: 'lens_spirit', name: 'Blue Spirit Flame', category: 'LENS', desc: 'Burns spectral barriers & exposes Mimics/weak points.', weight: 0.3, value: 75, element: 'WATER' },
  lens_truth: { id: 'lens_truth', name: 'Crimson Truth Flame', category: 'LENS', desc: 'Reveals invisible bridges & ghost footprints. Attracts stalkers faster.', weight: 0.4, value: 120, element: 'SHADOW' },
  lens_sunglass: { id: 'lens_sunglass', name: 'Sun-Glass Lens', category: 'LENS', desc: 'Harsh zenith beam. Burns shadow mobs & dries wet mist.', weight: 0.5, value: 150, element: 'EMBER' },

  // === ARMOR, BOOTS & MASKS (INCLUDES DISGUISES) ===
  arm_warden_cloak: { id: 'arm_warden_cloak', name: 'Warden-Hide Cloak', category: 'ARMOR', desc: 'Cuts enemy detection radius by 35%.', weight: 2.0, value: 85, perk: '-35% detection' },
  arm_choir_robe: { id: 'arm_choir_robe', name: 'Ashen Choir Robe', category: 'ARMOR', desc: 'Disguise: walk calmly past Ashen Choir wraiths.', weight: 1.8, value: 90, disguiseFaction: 'ASHEN_CHOIR', perk: 'Choir disguise' },
  arm_clockwork_plate: { id: 'arm_clockwork_plate', name: 'Clockwork Brass Plate', category: 'ARMOR', desc: 'High armor & stagger resist; heavy on fragile bridges!', weight: 7.5, value: 130, disguiseFaction: 'CLOCKWORK', perk: 'Automaton disguise · Heavy' },
  boot_piranha_greaves: { id: 'boot_piranha_greaves', name: 'Piranha-Scale Greaves', category: 'BOOTS', desc: 'Fast wading speed & shallow bite resistance.', weight: 1.6, value: 70, perk: '+40% water speed' },
  boot_ice_cleats: { id: 'boot_ice_cleats', name: 'Frost-Iron Cleats', category: 'BOOTS', desc: 'Prevents sliding on ice bridges and frozen lakes.', weight: 1.8, value: 50, perk: 'Ice traction' },
  boot_moss: { id: 'boot_moss', name: 'Silent Moss Boots', category: 'BOOTS', desc: 'Reduces acoustic footstep radius by 60%.', weight: 1.0, value: 65, perk: 'Quiet footsteps' },
  mask_warden: { id: 'mask_warden', name: 'Fractured Warden Mask', category: 'MASK', desc: 'Disguise: confuses valley stalkers until you strike.', weight: 1.2, value: 140, disguiseFaction: 'WARDEN', perk: 'Warden disguise' },
  mask_plague: { id: 'mask_plague', name: 'Herb-Stuffed Plague Mask', category: 'MASK', desc: 'Blocks Ash-Lung infection in Level 3 ash storms.', weight: 0.9, value: 60, perk: 'Ash-Lung immunity' },
  mask_diver: { id: 'mask_diver', name: "Diver's Glass Visor", category: 'MASK', desc: 'Clear vision underwater & slower Brine-Taint.', weight: 1.1, value: 65, perk: 'Mirror-Pool clarity' },

  // === CONSUMABLES, AMMO & TACTICAL ===
  item_poultice: { id: 'item_poultice', name: 'Moonleaf Poultice', category: 'CONSUMABLE', desc: 'Restores +45 HP.', weight: 0.2, value: 18, heal: 45 },
  item_tonic: { id: 'item_tonic', name: 'Amber Ward Tonic', category: 'CONSUMABLE', desc: '+30 HP, +35 Water, 15s Piranha Ward.', weight: 0.3, value: 26, heal: 30, water: 35, wardSeconds: 15 },
  item_salve: { id: 'item_salve', name: 'Glowspore Salve', category: 'CONSUMABLE', desc: '+55 HP, +20 Food, +20 Water. Cures Ash-Lung & Frostbite.', weight: 0.3, value: 42, heal: 55, food: 20, water: 20, cureAilments: ['ASH_LUNG', 'FROST_BITE'] },
  item_clear_tea: { id: 'item_clear_tea', name: 'Clear-Mind Tea', category: 'CONSUMABLE', desc: 'Calms magnetic compass flicker & -25 Dread.', weight: 0.2, value: 30, water: 20, dreadDelta: -25, cureAilments: ['COMPASS_MADNESS'] },
  item_raw_meat: { id: 'item_raw_meat', name: 'Raw Game / Fish', category: 'CONSUMABLE', desc: 'Cook at campfires. Spoils into Rotten Bait if kept too long.', weight: 0.5, value: 8, food: 16, spoilable: true },
  item_rotten_bait: { id: 'item_rotten_bait', name: 'Rotten Bait', category: 'TACTICAL', desc: 'Distracts piranhas, lures Mimics, feeds Carrion Beasts.', weight: 0.4, value: 4 },
  item_ash_flare: { id: 'item_ash_flare', name: 'Salt-Ash Flare', category: 'TACTICAL', desc: 'Creates a 12s burning light safe-zone that scorches monsters.', weight: 0.3, value: 24 },
  item_snare_trap: { id: 'item_snare_trap', name: 'Placed Snare Trap', category: 'TACTICAL', desc: 'Pins charging stags or halts the Hollow Warden for 8s.', weight: 0.8, value: 30 },
  item_lantern_oil: { id: 'item_lantern_oil', name: 'Lantern Oil Flask', category: 'TACTICAL', desc: 'Refills Lantern +60% fuel or lights dead trail lanterns.', weight: 0.4, value: 16 },
  item_whetstone: { id: 'item_whetstone', name: 'River Whetstone', category: 'TACTICAL', desc: 'Removes blade rust and restores crisp damage.', weight: 0.5, value: 14 },
  item_salt_chalk: { id: 'item_salt_chalk', name: 'Ritual Salt-Chalk', category: 'TACTICAL', desc: 'Draws protective circles for Rituals & Astral Projection.', weight: 0.3, value: 15 },
  item_flint: { id: 'item_flint', name: 'Dry Flint Striker', category: 'TACTICAL', desc: 'Relights a doused lantern immediately.', weight: 0.2, value: 10 },
  item_arrow_wood: { id: 'item_arrow_wood', name: 'Wood Arrow', category: 'AMMO', desc: 'Standard bow projectile.', weight: 0.05, value: 2 },
  item_arrow_ember: { id: 'item_arrow_ember', name: 'Ember Arrow', category: 'AMMO', desc: 'Melts shadow wraiths & ignites oil slicks.', weight: 0.06, value: 9, element: 'EMBER' },
  item_arrow_sonic: { id: 'item_arrow_sonic', name: 'Sonic Bell-Arrow', category: 'AMMO', desc: 'Rings distant bells & cracks crystal armor.', weight: 0.06, value: 12, element: 'RESONANCE' },
  item_arrow_tether: { id: 'item_arrow_tether', name: 'Tether Arrow', category: 'AMMO', desc: 'Briefly anchors agile bosses or pulls items.', weight: 0.08, value: 14 },

  // === MATERIALS & BOSS DROPS ===
  mat_echo_shard: { id: 'mat_echo_shard', name: 'Echo Shard', category: 'MATERIAL', desc: 'Harmonic crystal used in forging & rituals.', weight: 0.1, value: 22 },
  mat_ossuary_ash: { id: 'mat_ossuary_ash', name: 'Ossuary Ash', category: 'MATERIAL', desc: 'Pale ash from the Eastern Wing.', weight: 0.1, value: 12 },
  mat_moonleaf_ash: { id: 'mat_moonleaf_ash', name: 'Moonleaf Ashes', category: 'MATERIAL', desc: 'Key reagent for Silent Clarity ritual.', weight: 0.1, value: 45 },
  mat_fish_oil: { id: 'mat_fish_oil', name: 'Raw Fish Oil', category: 'MATERIAL', desc: 'Rendered lake oil for flares and lanterns.', weight: 0.2, value: 10 },
  mat_bitter_herb: { id: 'mat_bitter_herb', name: 'Bitter Valley Herb', category: 'MATERIAL', desc: 'Purges Brine-Vein infections.', weight: 0.1, value: 8 },
  mat_ember_root: { id: 'mat_ember_root', name: 'Ember-Root', category: 'MATERIAL', desc: 'Warm root grown near volcanic fissures.', weight: 0.15, value: 16 },
  mat_stag_sinew: { id: 'mat_stag_sinew', name: 'Elder Stag Sinew', category: 'MATERIAL', desc: 'Strong bowstring & splint fiber.', weight: 0.15, value: 18 },
  mat_piranha_fang: { id: 'mat_piranha_fang', name: 'Crimson Piranha Fang', category: 'MATERIAL', desc: 'Razor tooth for greaves & brine covenants.', weight: 0.1, value: 14 },
  mat_mimic_hinge: { id: 'mat_mimic_hinge', name: 'Mimic Iron Hinge', category: 'MATERIAL', desc: 'Spring-steel hinge from a slain Mimic.', weight: 0.4, value: 38 },
  mat_living_heart: { id: 'mat_living_heart', name: 'Living Heart-Crystal', category: 'MATERIAL', desc: 'Pulsing core required for Astral Projection.', weight: 0.3, value: 140 },
  mat_silver_tear: { id: 'mat_silver_tear', name: 'Silver Tear', category: 'MATERIAL', desc: 'Crystallized grief gifted by rescued keepers.', weight: 0.1, value: 90, inspectSecret: 'Warm to the touch. Required for Silent Clarity.' },
  mat_blood_crystal: { id: 'mat_blood_crystal', name: 'Blood-Eclipse Crystal', category: 'MATERIAL', desc: 'Only forms during a Blood-Aurora Eclipse.', weight: 0.2, value: 120 },
  mat_warden_antler: { id: 'mat_warden_antler', name: "Warden's Fractured Antler", category: 'MATERIAL', desc: 'Boss drop from The Hollow Warden.', weight: 1.2, value: 160, inspectSecret: 'Stamped with Vael serial rune #07 — the Warden was built, not born.' },
  mat_leviathan_pearl: { id: 'mat_leviathan_pearl', name: 'Abyssal Leviathan Pearl', category: 'MATERIAL', desc: 'Boss drop from The Abyssal Leviathan.', weight: 1.0, value: 180, inspectSecret: 'Inside the pearl you glimpse an inverted valley reflected upward.' },
  mat_rib_silk: { id: 'mat_rib_silk', name: 'Ashen Rib-Silk', category: 'MATERIAL', desc: 'Boss drop from The Bone-Weaver Matriarch.', weight: 0.6, value: 190, inspectSecret: 'Woven around keeper names long erased from the Codex.' },
  mat_mainspring: { id: 'mat_mainspring', name: "Horologist's Mainspring", category: 'MATERIAL', desc: 'Boss drop from The Fractured Horologist.', weight: 1.1, value: 210, inspectSecret: 'Ticks backward once every seven seconds.' },
  mat_owl_feather: { id: 'mat_owl_feather', name: 'Glimmer Owl Feather', category: 'MATERIAL', desc: 'Soft silver plume used to restore Star-Burned Eyes.', weight: 0.05, value: 55 },
  mat_frost_heart: { id: 'mat_frost_heart', name: 'Frost-Bat Heart', category: 'MATERIAL', desc: 'Crystalline cold organ for Rime-Grip Ascension.', weight: 0.2, value: 70 },
  mat_silver_thread: { id: 'mat_silver_thread', name: 'Silver Loom Thread', category: 'MATERIAL', desc: 'Mends torn spirits.', weight: 0.1, value: 65 },
  mat_doppel_ash: { id: 'mat_doppel_ash', name: 'Doppelgänger Ash', category: 'MATERIAL', desc: 'Left by banished mimic-wraiths.', weight: 0.1, value: 85 },

  // === "USELESS JUNK" WITH HUGE BUTTERFLY PAYOFFS ===
  junk_rusted_clapper: { id: 'junk_rusted_clapper', name: 'Rusted Bell Clapper', category: 'JUNK_CLUE', desc: 'Heavy bent iron rod from an ancient bell.', inspectSecret: 'Matches the cracked Sanctuary Bell needed during the Frozen Bell-Chord aftermath!', weight: 0.8, value: 3 },
  junk_chipped_marble: { id: 'junk_chipped_marble', name: 'Chipped Glass Marble', category: 'JUNK_CLUE', desc: 'A child’s cloudy keepsake.', inspectSecret: 'Etched inside: "Ring thrice in zero armor under the Black Sun."', weight: 0.05, value: 2 },
  junk_tarnished_coin: { id: 'junk_tarnished_coin', name: 'Dead Man’s Brass Coin', category: 'JUNK_CLUE', desc: 'Stamped with an eclipsed sundial.', inspectSecret: 'Bribes the Ossuary gatekeeper or unlocks the Rite of the Forgotten Name.', weight: 0.05, value: 5 },
  junk_dead_bell: { id: 'junk_dead_bell', name: 'Dead Man’s Cracked Bell', category: 'JUNK_CLUE', desc: 'Makes a dull, chilling thud.', inspectSecret: 'One of 3 pieces needed for the forbidden Level 5 Rift myth.', weight: 0.7, value: 6 },
  junk_torin_oil: { id: 'junk_torin_oil', name: "Torin's Marked Oil Flask", category: 'JUNK_CLUE', desc: 'Smells of sweet starlight dew.', inspectSecret: 'Confronts Lampwright Torin about feeding the Mirror Lake piranhas!', weight: 0.3, value: 4 },
  junk_tuning_fork: { id: 'junk_tuning_fork', name: 'Tarnished Tuning Fork', category: 'JUNK_CLUE', desc: 'Hums faintly when pointed north.', inspectSecret: 'Reveals the hidden frequency of the Clockwork Spire stones.', weight: 0.2, value: 12 },
  junk_wet_letter: { id: 'junk_wet_letter', name: 'Soggy Sealed Letter', category: 'JUNK_CLUE', desc: 'Ink smeared by lake brine.', inspectSecret: 'Signed by Sera: "The Fifth Alignment was sabotaged on purpose."', weight: 0.05, value: 3 },
  junk_broken_lens: { id: 'junk_broken_lens', name: 'Broken Observatory Lens', category: 'JUNK_CLUE', desc: 'A jagged shard of brass-rimmed crystal.', inspectSecret: 'Fixes a jammed Clockwork gear in Level 4.', weight: 0.4, value: 5 },
};

export interface MysticPowerDef {
  id: string;
  name: string;
  desc: string;
  cooldownSec: number;
  enlightenmentReq: number;
  colorHex: string;
}

export const MYSTIC_POWERS: MysticPowerDef[] = [
  { id: 'mystic_echo_pulse', name: 'Echo Pulse', desc: 'Stagger stalkers, launch guide wisps, shatter illusions & parry strikes.', cooldownSec: 3.0, enlightenmentReq: 0, colorHex: '#F4BA57' },
  { id: 'mystic_veil_step', name: 'Veil Step', desc: 'Phase-blink shadow dash forward with brief invulnerability frames.', cooldownSec: 3.6, enlightenmentReq: 0, colorHex: '#56D5C8' },
  { id: 'mystic_chronos_seal', name: 'Chronos Seal', desc: 'Freeze moving gears, slow projectiles & pause Waiting-Path timers for 4s.', cooldownSec: 8.0, enlightenmentReq: 15, colorHex: '#A7C7FF' },
  { id: 'mystic_tide_call', name: 'Tide Call', desc: 'Unleash a rushing spectral wave + phantom piranha surge.', cooldownSec: 6.5, enlightenmentReq: 10, colorHex: '#38C8E8' },
  { id: 'mystic_ember_sigil', name: 'Ember Sigil', desc: 'Place a burning ground rune trap that lures and scorches pursuers.', cooldownSec: 7.0, enlightenmentReq: 10, colorHex: '#FF8C42' },
  { id: 'mystic_spirit_sight', name: 'Spirit Sight', desc: 'Reveal hidden boxes, Mimics, secret doors & silhouettes through fog (8s).', cooldownSec: 10.0, enlightenmentReq: 20, colorHex: '#C28EFF' },
];

export const SPELL_SHAPES = ['RING', 'ARROW', 'CONE', 'NOVA'] as const;
export const SPELL_ELEMENTS = ['EMBER', 'FROST', 'RESONANCE', 'SHADOW', 'CHRONOS'] as const;
export const SPELL_TRIGGERS = ['ON_CAST', 'ON_PARRY', 'DELAYED', 'ON_LOW_HP'] as const;

export interface ForgeRecipe {
  id: string;
  outputId: string;
  outputCount: number;
  label: string;
  category: 'WEAPON' | 'GEAR' | 'TACTICAL' | 'AMMO' | 'FLUTE' | 'LENS';
  ingredients: Record<string, number>;
  requiresTruthFlag?: boolean;
}

export const FORGE_RECIPES: ForgeRecipe[] = [
  { id: 'rec_oil', outputId: 'item_lantern_oil', outputCount: 2, label: 'Lantern Oil ×2', category: 'TACTICAL', ingredients: { mat_fish_oil: 1, mat_bitter_herb: 1 } },
  { id: 'rec_flare', outputId: 'item_ash_flare', outputCount: 2, label: 'Salt-Ash Flare ×2', category: 'TACTICAL', ingredients: { mat_ossuary_ash: 1, mat_fish_oil: 1 } },
  { id: 'rec_snare', outputId: 'item_snare_trap', outputCount: 1, label: 'Snare Trap', category: 'TACTICAL', ingredients: { mat_stag_sinew: 1, mat_bitter_herb: 1 } },
  { id: 'rec_tea', outputId: 'item_clear_tea', outputCount: 2, label: 'Clear-Mind Tea ×2', category: 'TACTICAL', ingredients: { mat_bitter_herb: 2 } },
  { id: 'rec_ember_arrows', outputId: 'item_arrow_ember', outputCount: 6, label: 'Ember Arrows ×6', category: 'AMMO', ingredients: { item_arrow_wood: 6, mat_ember_root: 1 } },
  { id: 'rec_sonic_arrows', outputId: 'item_arrow_sonic', outputCount: 5, label: 'Sonic Bell-Arrows ×5', category: 'AMMO', ingredients: { item_arrow_wood: 5, mat_echo_shard: 1 } },
  { id: 'rec_tether_arrows', outputId: 'item_arrow_tether', outputCount: 4, label: 'Tether Arrows ×4', category: 'AMMO', ingredients: { item_arrow_wood: 4, mat_stag_sinew: 1 } },
  { id: 'rec_reed_whistle', outputId: 'flute_reed', outputCount: 1, label: 'Common Reed Whistle', category: 'FLUTE', ingredients: { mat_bitter_herb: 2, mat_stag_sinew: 1 } },
  { id: 'rec_twin_daggers', outputId: 'wpn_twin_daggers', outputCount: 1, label: 'Twin Shadow Daggers', category: 'WEAPON', ingredients: { mat_echo_shard: 2, mat_piranha_fang: 2 } },
  { id: 'rec_bone_spear', outputId: 'wpn_bone_spear', outputCount: 1, label: 'Hollow-Bone Spear', category: 'WEAPON', ingredients: { mat_warden_antler: 1, mat_stag_sinew: 2 } },
  { id: 'rec_res_hammer', outputId: 'wpn_resonance_hammer', outputCount: 1, label: 'Resonance Hammer', category: 'WEAPON', ingredients: { mat_echo_shard: 3, mat_mainspring: 1 } },
  { id: 'rec_abyss_scythe', outputId: 'wpn_abyssal_scythe', outputCount: 1, label: 'Abyssal Scythe', category: 'WEAPON', ingredients: { mat_leviathan_pearl: 1, mat_piranha_fang: 3 } },
  { id: 'rec_silver_rapier', outputId: 'wpn_silver_rapier', outputCount: 1, label: 'Silvered Rapier', category: 'WEAPON', ingredients: { mat_silver_thread: 1, mat_echo_shard: 2 } },
  { id: 'rec_bone_bow', outputId: 'rng_bone_bow', outputCount: 1, label: 'Compound Bone Bow', category: 'WEAPON', ingredients: { mat_rib_silk: 1, mat_stag_sinew: 2 } },
  { id: 'rec_warden_cloak', outputId: 'arm_warden_cloak', outputCount: 1, label: 'Warden-Hide Cloak', category: 'GEAR', ingredients: { mat_warden_antler: 1, mat_ossuary_ash: 2 } },
  { id: 'rec_piranha_greaves', outputId: 'boot_piranha_greaves', outputCount: 1, label: 'Piranha-Scale Greaves', category: 'GEAR', ingredients: { mat_piranha_fang: 4, mat_fish_oil: 1 } },
  { id: 'rec_plague_mask', outputId: 'mask_plague', outputCount: 1, label: 'Plague Mask', category: 'GEAR', ingredients: { mat_bitter_herb: 3, mat_ossuary_ash: 2 } },
  { id: 'rec_lens_spirit', outputId: 'lens_spirit', outputCount: 1, label: 'Blue Spirit Flame Lens', category: 'LENS', ingredients: { mat_echo_shard: 2, mat_fish_oil: 2 } },
  { id: 'rec_lens_truth', outputId: 'lens_truth', outputCount: 1, label: 'Crimson Truth Flame Lens', category: 'LENS', ingredients: { mat_ossuary_ash: 3, mat_blood_crystal: 1 }, requiresTruthFlag: true },
  { id: 'rec_lens_sunglass', outputId: 'lens_sunglass', outputCount: 1, label: 'Sun-Glass Lens', category: 'LENS', ingredients: { mat_ember_root: 3, mat_echo_shard: 2, mat_silver_tear: 1 } },
];

export interface AlchemyResult {
  name: string;
  effectSummary: string;
  volatile: boolean;
  heal: number;
  food: number;
  water: number;
  dreadDelta: number;
  wardSeconds: number;
  cureAll?: boolean;
  grantItemId?: string;
}

export function brewAlchemy(ing1: string, ing2: string, ing3: string): AlchemyResult {
  const list = [ing1, ing2, ing3].sort();
  const key = list.join('+');
  const has = (id: string) => list.includes(id);

  if (has('mat_bitter_herb') && has('mat_fish_oil') && has('mat_ossuary_ash')) {
    return { name: 'Glow-Veil Tonic', effectSummary: '+40 HP · 30s Piranha Ward · cures Frostbite', volatile: false, heal: 40, food: 0, water: 25, dreadDelta: -15, wardSeconds: 30 };
  }
  if (has('mat_ember_root') && has('mat_fish_oil') && has('mat_ossuary_ash')) {
    return { name: 'Volatile Cinder Flask', effectSummary: 'Explodes! -15 HP, crafts 2 Salt-Ash Flares', volatile: true, heal: -15, food: 0, water: 0, dreadDelta: 10, wardSeconds: 0, grantItemId: 'item_ash_flare' };
  }
  if (has('mat_moonleaf_ash') && has('mat_silver_tear')) {
    return { name: 'Draught of Pale Lucidity', effectSummary: '-60 Dread · +50 HP · purges ailments', volatile: false, heal: 50, food: 10, water: 30, dreadDelta: -60, wardSeconds: 10, cureAll: true };
  }
  if (has('item_rotten_bait') && has('mat_piranha_fang')) {
    return { name: 'Brine-Madness Decoction', effectSummary: 'Hallucinogenic surge! +35 Dread, grants Blood-Crystal residue', volatile: true, heal: -8, food: 0, water: -10, dreadDelta: 35, wardSeconds: 0, grantItemId: 'mat_blood_crystal' };
  }
  if (has('mat_echo_shard') && has('mat_ember_root')) {
    return { name: 'Amber-Resonance Philter', effectSummary: '+35 HP · +35 Food · -25 Dread', volatile: false, heal: 35, food: 35, water: 25, dreadDelta: -25, wardSeconds: 0 };
  }
  // Deterministic fallback hash for any 3-ingredient combo
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) | 0;
  const pick = Math.abs(hash) % 4;
  if (pick === 0) return { name: 'Experimental Mist Broth', effectSummary: '+22 HP · +18 Water', volatile: false, heal: 22, food: 10, water: 18, dreadDelta: -8, wardSeconds: 0 };
  if (pick === 1) return { name: 'Ash-Bitter Tonic', effectSummary: '+12 HP · +15 Dread (strange visions)', volatile: true, heal: 12, food: 0, water: 10, dreadDelta: 15, wardSeconds: 0 };
  if (pick === 2) return { name: 'Luminous Dew Draft', effectSummary: '+30 Water · -18 Dread', volatile: false, heal: 15, food: 0, water: 30, dreadDelta: -18, wardSeconds: 0 };
  return { name: 'Sizzling Hearth Slurry', effectSummary: 'Minor pop! -6 HP · +25 Food', volatile: true, heal: -6, food: 25, water: 0, dreadDelta: 5, wardSeconds: 0 };
}
