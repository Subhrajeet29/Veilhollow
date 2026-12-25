export type RitualTier = 'BASIC' | 'HARD' | 'RARE' | 'MYSTIC' | 'FOLK_MYTH';

export type RitualCategory =
  | 'CAMPFIRE_SURVIVAL'
  | 'COMBAT_AWAKENING'
  | 'SCAR_HEAL'
  | 'SCAR_ASCEND'
  | 'TRAP_WAYSTONE_DIVINATION'
  | 'PET_NPC_VILLAGE'
  | 'OATH_BOSS_WEAKEN'
  | 'FOLK_MYTH';

export type PerformanceType =
  | 'RUNE_TRACE'
  | 'BELL_CADENCE'
  | 'SILENT_STILLNESS'
  | 'CIRCLE_DEFENSE';

export interface RitualDef {
  id: string;
  title: string;
  tier: RitualTier;
  category: RitualCategory;
  bookId: string;
  requiredItems: string[];
  requiredSituation: string | null;
  requiredCelestial: string | null;
  requiredLocation: string;
  performanceType: PerformanceType;
  durationSec: number;
  outcomeSummary: string;
  backfireSummary: string;
  effectKey: string;
  scarId?: string;
}

export interface BookDef {
  id: string;
  title: string;
  author: string;
  pagesTotal: number;
  locationLevel: number;
  summary: string;
}

export interface ScarDef {
  id: string;
  title: string;
  source: string;
  penaltySummary: string;
  quirkSummary: string;
  healRitualId: string;
  ascendRitualId: string;
  ascendedTitle: string;
  ascendedBonus: string;
  ascendedCurse: string;
}

export const SCAR_CATALOG: ScarDef[] = [
  {
    id: 'scar_frostbitten_hand',
    title: 'Frostbitten Hand',
    source: 'Freezing in Level 4 or Pale Moon',
    penaltySummary: '-25% Bow draw speed, shaky aim',
    quirkSummary: '+10% Frost resistance',
    healRitualId: 'rit_scar_heal_frostbitten_hand',
    ascendRitualId: 'rit_scar_ascend_frostbitten_hand',
    ascendedTitle: 'Rime-Grip of the Spire',
    ascendedBonus: 'Melee/arrows inflict Frostbite & slow bosses',
    ascendedCurse: 'Fire burns you 2×',
  },
  {
    id: 'scar_torn_soul',
    title: 'Torn-Soul Scar',
    source: 'Astral Projection timer hits 0',
    penaltySummary: '-25 Max HP, faint UI whisper static',
    quirkSummary: 'Hear spirit footsteps 5m earlier',
    healRitualId: 'rit_scar_heal_torn_soul',
    ascendRitualId: 'rit_scar_ascend_torn_soul',
    ascendedTitle: 'Twin-Shadow Split',
    ascendedBonus: '36s Astral Projection + spirit stun pulse',
    ascendedCurse: 'Permanently locks -15 Max HP',
  },
  {
    id: 'scar_star_burned_eye',
    title: 'Star-Burned Eye',
    source: 'Staring into Dark Sun or Mimic flash',
    penaltySummary: 'Bright Sun glare, tunnel vision at noon',
    quirkSummary: 'Dim permanent night vision',
    healRitualId: 'rit_scar_heal_star_burned_eye',
    ascendRitualId: 'rit_scar_ascend_star_burned_eye',
    ascendedTitle: 'Third-Iris of the Fifth',
    ascendedBonus: 'Permanent passive Truth-Sight (invisible bridges/Mimics)',
    ascendedCurse: 'Bright Sun damages you steadily',
  },
  {
    id: 'scar_brine_vein',
    title: 'Brine-Vein Infection',
    source: 'Drinking Mirror Lake water repeatedly',
    penaltySummary: 'Piranhas smell you 2× farther, -50% fire heal',
    quirkSummary: 'Hold breath underwater longer',
    healRitualId: 'rit_scar_heal_brine_vein',
    ascendRitualId: 'rit_scar_ascend_brine_vein',
    ascendedTitle: 'Covenant of the Drowned',
    ascendedBonus: 'Piranhas become allies & fast wading',
    ascendedCurse: 'Dry heat / fire drains Hydration 2×',
  },
  {
    id: 'scar_shattered_rib',
    title: 'Shattered Rib',
    source: 'Heavy boss grab or bridge fall',
    penaltySummary: '-20% Max Stamina, loud wheeze breaks stealth',
    quirkSummary: 'Lowers fall damage panic',
    healRitualId: 'rit_scar_heal_shattered_rib',
    ascendRitualId: 'rit_scar_ascend_shattered_rib',
    ascendedTitle: 'Cage of Hollow Bone',
    ascendedBonus: '+35% Stagger Resist & Reflective Bone Thorns',
    ascendedCurse: '-10% Sprint speed',
  },
  {
    id: 'scar_ash_brand',
    title: 'Ashen Palm Brand',
    source: 'Backfired Ossuary ritual',
    penaltySummary: '-10% Healing from herbs',
    quirkSummary: 'Ash piles no longer blind you',
    healRitualId: 'rit_scar_heal_ash_brand',
    ascendRitualId: 'rit_scar_ascend_ash_brand',
    ascendedTitle: 'Cinder-Scribe Hand',
    ascendedBonus: 'Ember runes ignite enemies on parry',
    ascendedCurse: 'Water douses you 2× faster',
  },
  {
    id: 'scar_bell_tinnitus',
    title: 'Cracked-Bell Ear',
    source: 'Over-ringing Resonance Bells',
    penaltySummary: 'Soft ringing audio veil',
    quirkSummary: 'Bonus timing on Bell Cadence rituals',
    healRitualId: 'rit_scar_heal_bell_tinnitus',
    ascendRitualId: 'rit_scar_ascend_bell_tinnitus',
    ascendedTitle: 'Harmonic Tympanum',
    ascendedBonus: 'Sense unseen monsters through fog',
    ascendedCurse: 'Loud boss roars stun you longer',
  },
  {
    id: 'scar_clockwork_pulse',
    title: 'Gearsick Heart',
    source: 'Level 4 time-warp anomaly',
    penaltySummary: 'Irregular stamina regen',
    quirkSummary: 'Senses gear speed shifts early',
    healRitualId: 'rit_scar_heal_clockwork_pulse',
    ascendRitualId: 'rit_scar_ascend_clockwork_pulse',
    ascendedTitle: 'Escapement Heart',
    ascendedBonus: 'Chronos Seal lasts +3s',
    ascendedCurse: 'Bright Sun drains stamina faster',
  },
  {
    id: 'scar_mimic_bite',
    title: 'Iron-Latch Bite',
    source: 'Carelessly opening a Mimic Chest',
    penaltySummary: 'Slower item equip speed',
    quirkSummary: 'Detect breathing chests slightly closer',
    healRitualId: 'rit_scar_heal_mimic_bite',
    ascendRitualId: 'rit_scar_ascend_mimic_bite',
    ascendedTitle: 'Hoarder’s Clasp',
    ascendedBonus: '+30% rare loot chance from Mini-Boxes',
    ascendedCurse: 'Mist-Imps target you more often',
  },
  {
    id: 'scar_veil_graze',
    title: 'Veil-Touched Shoulder',
    source: 'Hollow Warden lunge graze',
    penaltySummary: '+15% Dread gain in darkness',
    quirkSummary: 'Lantern flame lasts 10% longer',
    healRitualId: 'rit_scar_heal_veil_graze',
    ascendRitualId: 'rit_scar_ascend_veil_graze',
    ascendedTitle: 'Mantle of Dusk',
    ascendedBonus: 'Warden loses track 2s faster with lantern OFF',
    ascendedCurse: 'Campfires heal 20% less',
  },
  {
    id: 'scar_mire_rot',
    title: 'Mire-Bog Rash',
    source: 'Standing in toxic swamp bogs',
    penaltySummary: 'Mild thirst spike every minute',
    quirkSummary: 'Poison clouds hurt less',
    healRitualId: 'rit_scar_heal_mire_rot',
    ascendRitualId: 'rit_scar_ascend_mire_rot',
    ascendedTitle: 'Spore-Veined Skin',
    ascendedBonus: 'Regenerate +1 HP/s near glowing mushrooms',
    ascendedCurse: 'Fire damage +25%',
  },
  {
    id: 'scar_lunar_mark',
    title: 'Blood-Moon Brand',
    source: 'Surviving a Blood-Aurora Eclipse ambush',
    penaltySummary: 'Enemies detect you 10% farther on Blood Moon',
    quirkSummary: '+15% melee crit under Blood Moon',
    healRitualId: 'rit_scar_heal_lunar_mark',
    ascendRitualId: 'rit_scar_ascend_lunar_mark',
    ascendedTitle: 'Crimson Covenant Mark',
    ascendedBonus: '+35% bleed & crit under any Moon',
    ascendedCurse: 'Bright Sun drains +1 HP/s',
  },
  {
    id: 'scar_imp_hex',
    title: 'Magpie Hex',
    source: 'Cursed Gamble Box misfire',
    penaltySummary: 'Occasional compass flicker',
    quirkSummary: 'Spot hidden junk items in fog',
    healRitualId: 'rit_scar_heal_imp_hex',
    ascendRitualId: 'rit_scar_ascend_imp_hex',
    ascendedTitle: 'Trickster’s Pact',
    ascendedBonus: 'Mist-Imps bring you free junk instead of stealing',
    ascendedCurse: '-10% Village barter rate',
  },
  {
    id: 'scar_deep_chill',
    title: 'Mirror-Chill Marrow',
    source: 'Failing a Mirror-Pool Waiting Path',
    penaltySummary: '-10% move speed in shallow water',
    quirkSummary: 'Reduces heatstroke in Ember-Dry',
    healRitualId: 'rit_scar_heal_deep_chill',
    ascendRitualId: 'rit_scar_ascend_deep_chill',
    ascendedTitle: 'Glass-Blood Vessel',
    ascendedBonus: 'Immune to drowning & slow effects',
    ascendedCurse: 'Blunt attacks hit +20% harder',
  },
  {
    id: 'scar_echo_fracture',
    title: 'Fractured Echo-Voice',
    source: 'Dying inside the Astral Sanctuary Gate',
    penaltySummary: 'Echo Pulse cooldown +0.8s',
    quirkSummary: 'Rare folk rumors reveal themselves automatically',
    healRitualId: 'rit_scar_heal_echo_fracture',
    ascendRitualId: 'rit_scar_ascend_echo_fracture',
    ascendedTitle: 'Choir-Bound Throat',
    ascendedBonus: 'Flute effects reach +50% radius',
    ascendedCurse: 'Silent Stillness trials are harder',
  },
];

export const BOOKS_CATALOG: BookDef[] = (() => {
  const core: BookDef[] = [
    { id: 'book_camp_basics', title: "Keeper's Field Primer", author: 'Lampwright Torin', pagesTotal: 1, locationLevel: 1, summary: 'Everyday campfire rites for drying bowstrings, boiling lake water, and honing rusted steel.' },
    { id: 'book_unbound_breath', title: 'Grimoire of the Unbound Breath', author: 'Unknown Keeper', pagesTotal: 2, locationLevel: 2, summary: 'Split between Level 2’s flooded vault and Level 3’s Ossuary. Teaches the Rite of the Severed Shadow.' },
    { id: 'book_maren_ledger', title: "Maren's Private Ledger", author: 'Archivist Maren', pagesTotal: 1, locationLevel: 1, summary: 'Contains the Rite of Silent Clarity to purge Unreliable UI madness.' },
    { id: 'book_vael_almanac', title: "Vael's Broken Almanac", author: 'Horologist Vael', pagesTotal: 2, locationLevel: 4, summary: 'Teaches Orrery Blood-Scrying to reveal exact moon & weather shifts for 3 days.' },
    { id: 'book_scar_mending', title: 'Treatise of Flesh & Ash', author: 'Botanist Sera', pagesTotal: 2, locationLevel: 2, summary: 'Records cleansing poultices and forbidden scar-ascension mutations.' },
    { id: 'book_flute_scores', title: 'Scores of the Singing Stones', author: 'Sister Lira', pagesTotal: 2, locationLevel: 3, summary: 'Harmonic notations for the Bone-Flute, Star-Glass Flute, and Astral Choir-Pipe.' },
  ];
  const titles = [
    'Ash-Lantern Catechism', 'Songs of the Drowned Pier', 'Codex of Seven Chimes', 'On Salt & Silence',
    'The Broken Sundial Manual', 'Piranha-Oil Distillation', 'Letters from the Elder Root', 'Warden-Mask Forging',
    'Cinder-Crypt Warnings', 'Chronos Escapement Notes', 'The Third-Iris Apocrypha', 'Mist-Fox Husbandry',
    'Frost-Veil Survival Almanac', 'Ember-Dry Warnings', 'Rites of the Bone-Weaver', 'Brine-Blood Remedies',
    'Mirror-Pool Reflections', 'The Blind Cartographer’s Key', 'Bounty Ledgers of Orin', 'Mimic-Tooth Anatomy',
    'The Pale Huntsman’s Log', 'Ironwood Carpentry', 'Waystone Resonance Tables', 'Oath of Dawn Verses',
    'Oath of Hollow Ash', 'Oath of the Deep Mirror', 'Oath of the Orrery', 'The Lanternless Creed',
    'Bell-Ringer’s Manual', 'Swamp-Bog Herbalism', 'The Fifth Alignment Draft', 'Night-Hunt Contracts',
    'Sunken Cathedral Blueprints', 'Cairn-Stacking Traditions', 'Doppelgänger Spotter’s Guide', 'Alchemy of Volatile Dew',
    'Shadows of Tomorrow', 'Forgotten Names Vol. I', 'Forgotten Names Vol. II',
  ];
  titles.forEach((t, i) => {
    core.push({
      id: `book_folio_${i + 1}`,
      title: t,
      author: ['Maren', 'Torin', 'Vael', 'Sera', 'Orin', 'Lira', 'Kael'][i % 7],
      pagesTotal: i % 4 === 0 ? 2 : 1,
      locationLevel: (i % 5) + 1,
      summary: `Field folio uncovered in Level ${(i % 5) + 1} preserving Veilhollow ritual lore.`,
    });
  });
  return core;
})();

function makeRitualsCatalog(): RitualDef[] {
  const list: RitualDef[] = [];

  // === KEY DOCUMENTED CORE UTILITY RITUALS ===
  list.push(
    {
      id: 'rit_severed_shadow',
      title: 'Rite of the Severed Shadow',
      tier: 'RARE',
      category: 'TRAP_WAYSTONE_DIVINATION',
      bookId: 'book_unbound_breath',
      requiredItems: ['mat_living_heart', 'item_salt_chalk'],
      requiredSituation: 'UNARMED_IN_CIRCLE',
      requiredCelestial: 'VIOLET_MOON_OR_DARK_SUN',
      requiredLocation: 'ANY_FLAT_STONE',
      performanceType: 'RUNE_TRACE',
      durationSec: 15,
      outcomeSummary: 'Permanently unlocks Astral Projection (Spirit Detach, 18s tether / 25m range).',
      backfireSummary: 'Incomplete pages spawn a hostile Shadow-Twin immediately.',
      effectKey: 'UNLOCK_ASTRAL_PROJECTION',
    },
    {
      id: 'rit_silent_clarity',
      title: 'Rite of Silent Clarity',
      tier: 'RARE',
      category: 'CAMPFIRE_SURVIVAL',
      bookId: 'book_maren_ledger',
      requiredItems: ['mat_moonleaf_ash', 'mat_silver_tear'],
      requiredSituation: 'ZERO_ENEMIES_25M',
      requiredCelestial: 'CALM_NIGHT',
      requiredLocation: 'UNLIT_CAMPFIRE',
      performanceType: 'SILENT_STILLNESS',
      durationSec: 20,
      outcomeSummary: 'Cures Unreliable UI madness & hallucinations and resets Dread to 15%.',
      backfireSummary: 'Interruptions tint the screen violet for 1 day.',
      effectKey: 'CURE_UNRELIABLE_UI',
    },
    {
      id: 'rit_false_eclipse',
      title: 'Chant of the False Eclipse',
      tier: 'MYSTIC',
      category: 'FOLK_MYTH',
      bookId: 'book_flute_scores',
      requiredItems: ['flute_choirpipe', 'mat_blood_crystal'],
      requiredSituation: 'HIGH_DREAD_100',
      requiredCelestial: 'ANY_NIGHT',
      requiredLocation: 'CLOCKWORK_SPIRE',
      performanceType: 'BELL_CADENCE',
      durationSec: 14,
      outcomeSummary: 'Empowers Choir-Pipe to force a 60s Blood/Violet Moon and command mobs.',
      backfireSummary: 'Cracks flute durability and summons 2 mini-bosses.',
      effectKey: 'EMPOWER_CHOIR_PIPE',
    },
    {
      id: 'rit_orrery_scrying',
      title: 'Orrery Blood-Scrying',
      tier: 'HARD',
      category: 'TRAP_WAYSTONE_DIVINATION',
      bookId: 'book_vael_almanac',
      requiredItems: ['mat_echo_shard'],
      requiredSituation: 'SACRIFICE_35_HP',
      requiredCelestial: null,
      requiredLocation: 'SANCTUARY_OR_SPIRE',
      performanceType: 'SILENT_STILLNESS',
      durationSec: 10,
      outcomeSummary: 'Reveals exact hourly Weather & Moon forecasts for the next 3 in-game days.',
      backfireSummary: 'Spikes Dread by +30 and triggers a shadow ambush.',
      effectKey: 'DIVINATION_3_DAYS',
    },
    {
      id: 'rit_forgotten_name',
      title: 'Rite of the Forgotten Name',
      tier: 'FOLK_MYTH',
      category: 'FOLK_MYTH',
      bookId: 'RUMOR_ONLY',
      requiredItems: ['junk_chipped_marble', 'junk_tarnished_coin', 'junk_dead_bell'],
      requiredSituation: 'ZERO_ARMOR_LANTERN_OFF',
      requiredCelestial: 'DARK_SUN',
      requiredLocation: 'LEVEL_5_RIFT',
      performanceType: 'SILENT_STILLNESS',
      durationSec: 12,
      outcomeSummary: 'Cracks open the Secret 6th Abyssal Realm & Paradox Ending branch.',
      backfireSummary: 'Lethal backlash under any sun except the Black Eclipse.',
      effectKey: 'UNLOCK_SECRET_REALM_6',
    },
  );

  // === 30 SCAR HEALING & ASCENSION RITUALS (15 Scars × 2 opposing rites) ===
  SCAR_CATALOG.forEach((scar) => {
    list.push({
      id: scar.healRitualId,
      title: `Cleanse: ${scar.title}`,
      tier: 'HARD',
      category: 'SCAR_HEAL',
      bookId: 'book_scar_mending',
      requiredItems: ['item_poultice', 'mat_bitter_herb'],
      requiredSituation: `HAS_${scar.id.toUpperCase()}`,
      requiredCelestial: null,
      requiredLocation: 'CAMPFIRE_OR_SPRING',
      performanceType: 'RUNE_TRACE',
      durationSec: 12,
      outcomeSummary: `Purifies ${scar.title} and restores normal function.`,
      backfireSummary: 'Adds +15 Dread if interrupted.',
      effectKey: `HEAL_SCAR:${scar.id}`,
      scarId: scar.id,
    });
    list.push({
      id: scar.ascendRitualId,
      title: `Ascend: ${scar.ascendedTitle}`,
      tier: 'MYSTIC',
      category: 'SCAR_ASCEND',
      bookId: 'book_scar_mending',
      requiredItems: ['mat_echo_shard', 'mat_ossuary_ash'],
      requiredSituation: `HAS_${scar.id.toUpperCase()}`,
      requiredCelestial: 'VIOLET_MOON_OR_DARK_SUN',
      requiredLocation: 'REALM_ALTAR',
      performanceType: 'CIRCLE_DEFENSE',
      durationSec: 18,
      outcomeSummary: `Transcends ${scar.title} → ${scar.ascendedTitle}: ${scar.ascendedBonus} (${scar.ascendedCurse}).`,
      backfireSummary: 'Worsens scar penalty and triggers +25 Dread.',
      effectKey: `ASCEND_SCAR:${scar.id}`,
      scarId: scar.id,
    });
  });

  // === 35 CAMPFIRE & SURVIVAL RITES (Basic) ===
  const survivalNames = [
    'Dry Bowstring Chant', 'Ember Blade Honing', 'Salt-Ring Sleep Ward', 'Boil Pure Spring Broth',
    'Smoked Venison Preserve', 'Pine-Sap Scent Mask', 'Kindle Dead Lantern Wick', 'Ash-Soap Hand Wash',
    'Warmth of Stolen Coals', 'Render Clear Fish Oil', 'Braided Sinew Repair', 'Moss-Boot Re-Tread',
    'River-Sand Rust Scrub', 'Dew-Catching Canopy', 'Bitter Tea Steep', 'Cold-Breath Steady',
    'Smoke Signal Spiral', 'Tallow Candle Pour', 'Charcoal Filter Cup', 'Hearth Ash Circle',
    'Dry Flint Re-Spark', 'Pine-Needle Poultice', 'Salted Roe Cure', 'Hollow Log Stash Seal',
    'Lantern Glass Polish', 'Quiet Hearth Whisper', 'Frost-Thaw Boot Warm', 'Ember-Bed Insulation',
    'Night-Watch Spark Line', 'Rotten Bait Distill', 'Creek-Clay Seal', 'Quick Splint Wrap',
    'Feather Fletch Reset', 'Iron-Scrap Patch', 'Twilight Calm Breath',
  ];
  survivalNames.forEach((name, i) => {
    list.push({
      id: `rit_surv_${i + 1}`,
      title: name,
      tier: 'BASIC',
      category: 'CAMPFIRE_SURVIVAL',
      bookId: i < 8 ? 'book_camp_basics' : `book_folio_${(i % 39) + 1}`,
      requiredItems: i % 2 === 0 ? ['mat_bitter_herb'] : ['item_lantern_oil'],
      requiredSituation: null,
      requiredCelestial: null,
      requiredLocation: 'ANY_CAMPFIRE',
      performanceType: i % 3 === 0 ? 'RUNE_TRACE' : 'SILENT_STILLNESS',
      durationSec: 6 + (i % 6),
      outcomeSummary: 'Restores vitals/gear condition, dries wetness, or removes rust.',
      backfireSummary: 'Consumes extra oil and raises +6 Dread.',
      effectKey: 'SURVIVAL_BUFF',
    });
  });

  // === 35 COMBAT & WEAPON-AWAKENING RITES ===
  const combatNames = [
    'Spinning Ash-Cleave', 'Plunge Shockwave', 'Triple Eclipse Volley', 'Moon-Parry Counter',
    'Ember Edge Infusion', 'Rime-Tipped Quiver', 'Resonance Guard Break', 'Shadow-Step Riposte',
    'Ironwood Shield Temper', 'Obsidian Draw Surge', 'Sovereign Spear Hurl', 'Abyssal Siphon Arc',
    'Twin-Fang Flurry', 'Bell-Iron Slam', 'Silvered Wraith Bane', 'Blood-Moon Frenzy Edge',
    'Solar Armor Pierce', 'Sonic Stagger Pulse', 'Quick-Draw Reflex', 'Anchor-Tether Yank',
    'Brine-Conductive Strike', 'Silent Backstab Vow', 'Flame-Trail Sweep', 'Frost-Snap Shot',
    'Chronos Delay Bolt', 'Lantern Flare Flash', 'Mimic-Cracker Strike', 'Choir-Silencer Thrust',
    'Bone-Shatter Drop', 'Zero-Weight Dodge', 'Stag-Hunter Draw', 'Piranha-Bane Slash',
    'Echo-Blade Charge', 'Gale-Cut Advance', 'Ash-Blossom Riposte',
  ];
  combatNames.forEach((name, i) => {
    list.push({
      id: `rit_combat_${i + 1}`,
      title: name,
      tier: i % 3 === 0 ? 'RARE' : i % 2 === 0 ? 'HARD' : 'BASIC',
      category: 'COMBAT_AWAKENING',
      bookId: `book_folio_${((i + 5) % 39) + 1}`,
      requiredItems: i % 3 === 0 ? ['mat_echo_shard'] : ['mat_ossuary_ash'],
      requiredSituation: null,
      requiredCelestial: i % 5 === 0 ? 'ORANGE_MOON' : null,
      requiredLocation: 'ASTRAL_FORGE',
      performanceType: i % 2 === 0 ? 'RUNE_TRACE' : 'CIRCLE_DEFENSE',
      durationSec: 10 + (i % 8),
      outcomeSummary: `Unlocks / enhances combat art: ${name} (+5 Enlightenment).`,
      backfireSummary: 'Inflicts -10 HP recoil.',
      effectKey: 'COMBAT_MASTERY',
    });
  });

  // === 28 TRAP, WAYSTONE & DIVINATION RITES ===
  for (let i = 0; i < 28; i++) {
    list.push({
      id: `rit_way_${i + 1}`,
      title: [
        'Awaken Sanctuary Waystone', 'Awaken Mirror-Pool Waystone', 'Awaken Ossuary Waystone',
        'Awaken Spire Waystone', 'Awaken Horizon Waystone', 'Soul-Snare Perimeter',
        'Repair Sanctuary Bell Clapper', 'Seal Brine Backflow Valve', 'Rewrite Ash-Debt Sigil',
        'Read Fog-Drift Omen', 'Trace Hidden Bridge Line', 'Mark Mimic Nest Aura',
        'Bind Chalk Safe-Circle', 'Measure Eclipse Shadow', 'Listen to Water Currents',
        'Test Iron-Gate Cipher', 'Chart Sub-Cave Vent', 'Predict Gale Direction',
        'Reveal Buried Cache Pulse', 'Anchor Falling Stone', 'Quiet Bridge Groan',
        'Ward Unlit Brazier', 'Locate Missing Prisoner', 'Sense Doppelgänger Heart',
        'Track Wounded Alpha', 'Calibrate Sundial Gnomon', 'Seal Cursed Well', 'Map Floating Gear Cycle',
      ][i],
      tier: i < 5 ? 'RARE' : 'HARD',
      category: 'TRAP_WAYSTONE_DIVINATION',
      bookId: `book_folio_${((i + 11) % 39) + 1}`,
      requiredItems: ['item_salt_chalk'],
      requiredSituation: null,
      requiredCelestial: i === 13 ? 'VIOLET_MOON' : null,
      requiredLocation: i < 5 ? 'WAYSTONE' : 'ANY_SHRINE',
      performanceType: i % 2 === 0 ? 'BELL_CADENCE' : 'RUNE_TRACE',
      durationSec: 9 + (i % 6),
      outcomeSummary: 'Unlocks safe traversal, Waystones, aftermath repairs, or hidden markers.',
      backfireSummary: 'Alert nearby enemies and spike +12 Dread.',
      effectKey: i < 5 ? `WAYSTONE_LEVEL_${i + 1}` : 'DIVINATION_PULSE',
    });
  }

  // === 25 PET, NPC & VILLAGE BLESSING RITES ===
  for (let i = 0; i < 25; i++) {
    list.push({
      id: `rit_bond_${i + 1}`,
      title: [
        'Bond of the Mist Fox', 'Perch of the Glimmer Owl', 'Tide-Call of the River Otter',
        'Wind the Clockwork Beetle', 'Exorcise Doppelgänger Whisper', 'Lift Village Ash-Blizzard',
        'Bless Sanctuary Hearth', 'Calm Panicking Stag Herd', 'Open Singing Stone Arch',
        'Summon Spirit Stag Guide', 'Heal Wounded Keeper', 'Honor Fallen Lantern',
        'Reclaim Stolen Imp Keepsake', 'Feed the Ferryman’s Coin', 'Awaken Ash-Smith Bellows',
        'Restore Blind Cartographer Map', 'Peace With the Rival', 'Cleanse Sunken Diving Bell',
        'Ring Village Gathering Chime', 'Share Bread With Prisoners', 'Silence Crying Grave',
        'Bind Pet Shadow Shield', 'Call Owl Overhead Flare', 'Otter Deep-Dive Charm', 'Fox Box-Sniff Trance',
      ][i],
      tier: i < 4 ? 'RARE' : 'BASIC',
      category: 'PET_NPC_VILLAGE',
      bookId: `book_folio_${((i + 17) % 39) + 1}`,
      requiredItems: ['mat_bitter_herb'],
      requiredSituation: null,
      requiredCelestial: null,
      requiredLocation: 'SAFE_HAVEN_OR_SHRINE',
      performanceType: i % 2 === 0 ? 'BELL_CADENCE' : 'SILENT_STILLNESS',
      durationSec: 8 + (i % 7),
      outcomeSummary: 'Strengthens companions, villagers, and trust branches (+6 Enlightenment).',
      backfireSummary: 'Spooks nearby wildlife.',
      effectKey: 'PET_NPC_BLESSING',
    });
  }

  // === 24 OATH, COMPANION & BOSS-WEAKENING RITES ===
  for (let i = 0; i < 24; i++) {
    list.push({
      id: `rit_boss_${i + 1}`,
      title: [
        'Strip Solar Boss Armor', 'Silence Bone-Weaver Summons', 'Crack Warden Antler Seal',
        'Anchor Leviathan Tentacle', 'Jam Horologist Second-Hand', 'Bind Past-Self Echo',
        'Swear Oath of Dawn', 'Swear Oath of Hollow Ash', 'Swear Oath of Deep Mirror',
        'Swear Oath of the Orrery', 'Swear Wild Beast Vow', 'Renounce All Lanterns',
        'Break Oath Cleanly', 'Summon Echoed Warden Rematch', 'Summon Echoed Leviathan Rematch',
        'Summon Echoed Bone-Weaver', 'Summon Echoed Horologist', 'Ward Against Blood Frenzy',
        'Nullify Choir Phase-Shift', 'Drown Cinder-Wisp Pack', 'Freeze Lava Fissure Edge',
        'Quell Deafening Choir', 'Banish Pelt-Stalker Pack', 'Seal Fifth Alignment Rift',
      ][i],
      tier: i % 2 === 0 ? 'MYSTIC' : 'RARE',
      category: 'OATH_BOSS_WEAKEN',
      bookId: `book_folio_${((i + 23) % 39) + 1}`,
      requiredItems: ['mat_echo_shard'],
      requiredSituation: null,
      requiredCelestial: i % 4 === 0 ? 'VIOLET_MOON' : null,
      requiredLocation: 'BOSS_ALTAR',
      performanceType: 'CIRCLE_DEFENSE',
      durationSec: 15,
      outcomeSummary: 'Weakens major bosses, unlocks Echo Rematches, or binds Oaths.',
      backfireSummary: 'Enrages the nearest boss entity.',
      effectKey: 'BOSS_WEAKEN_OR_OATH',
    });
  }

  // === 18 ADDITIONAL FORBIDDEN FOLK-TALE RITUALS (18 + Forgotten Name + False Eclipse = 20) ===
  const folkNames = [
    'Bell of the Unsung Hour', 'Mirror-Walk Backward', 'The Naked Watchman’s Stare',
    'Coin Under the Wet Tongue', 'Three Lanterns Extinguished', 'Dance of the Ash-Child',
    'Bury the Unlit Wick', 'Feed the Lake Its Name', 'Count Seven Tilted Shadows',
    'Reverse the Clockwork Heart', 'Sing to the Empty Boat', 'Wear the Mask Without Eyes',
    'Step Inside the Locked Gate', 'Call Tomorrow’s Shadow', 'Trade Bread With the Warden',
    'Break Every Valley Chime', 'Kneel Beneath the Red Aurora', 'Wake the Fifth Dreamer',
  ];
  folkNames.forEach((name, i) => {
    list.push({
      id: `rit_folk_${i + 1}`,
      title: name,
      tier: 'FOLK_MYTH',
      category: 'FOLK_MYTH',
      bookId: 'RUMOR_ONLY',
      requiredItems: i % 2 === 0 ? ['junk_tarnished_coin'] : ['junk_chipped_marble'],
      requiredSituation: 'RUMOR_TRIGGERED',
      requiredCelestial: i % 2 === 0 ? 'DARK_SUN' : 'VIOLET_MOON',
      requiredLocation: `LEVEL_${(i % 5) + 1}_SECRET`,
      performanceType: 'SILENT_STILLNESS',
      durationSec: 12,
      outcomeSummary: 'Unlocks hidden Twist Cards inside the Loom of Consequences & +12 Enlightenment.',
      backfireSummary: 'Inflicts random Scar & +35 Dread.',
      effectKey: `FOLK_FLAG_${i + 1}`,
    });
  });

  return list;
}

export const RITUALS_CATALOG: RitualDef[] = makeRitualsCatalog();
