export interface LevelDefinition {
  id: number;
  name: string;
  subtitle: string;
  bossName: string;
  bossId: string;
  miniBosses: string[];
  exits: Array<{ id: string; label: string; toLevel: number | 'ENDING'; x: number; z: number; reqDesc: string }>;
  waitingTrial: { title: string; rule: string; durationSec: number; fallbackLevel: number } | null;
  aftermathTitle: string;
  aftermathTriggerLevel: number;
  aftermathDesc: string;
  palette: {
    zenith: [number, number, number];
    mid: [number, number, number];
    fog: [number, number, number];
    moon: [number, number, number];
    fogDensity: number;
    desaturate: number;
    waterTint: [number, number, number];
  };
  heightMod: 'VALLEY' | 'SUNKEN' | 'OSSUARY' | 'CLOCKWORK' | 'HORIZON';
  subZones: string[];
}

export const LEVELS_CATALOG: LevelDefinition[] = [
  {
    id: 1,
    name: 'Veilhollow Valley',
    subtitle: 'The Twilight Basin',
    bossName: 'The Hollow Warden',
    bossId: 'boss_hollow_warden',
    miniBosses: ['The Pale Huntsman', 'The Pelt-Stalker'],
    exits: [
      { id: 'exit_dawn_gate', label: 'Astral Gate', toLevel: 2, x: 0, z: 0, reqDesc: 'Awaken 5 Relics or breach directly to Level 2' },
      { id: 'exit_ashen_descent', label: 'Ashen Descent', toLevel: 3, x: 69, z: 12, reqDesc: 'Unseal Ossuary Monolith (secret shortcut to Level 3)' },
      { id: 'exit_lake_boat', label: 'Lantern Skiff Boat', toLevel: 'ENDING', x: -2, z: 50, reqDesc: 'Repair skiff or flee early across Mirror Lake' },
    ],
    waitingTrial: null,
    aftermathTitle: 'The Frozen Bell-Chord',
    aftermathTriggerLevel: 4,
    aftermathDesc: 'Unkillable headless Warden-Husks patrol in freezing silence. Mist-Imps douse fires. Repair the Sanctuary Bell Clapper!',
    palette: {
      zenith: [0.015, 0.03, 0.07],
      mid: [0.04, 0.09, 0.15],
      fog: [0.055, 0.10, 0.15],
      moon: [0.56, 0.72, 0.88],
      fogDensity: 0.012,
      desaturate: 0.0,
      waterTint: [0.015, 0.055, 0.085],
    },
    heightMod: 'VALLEY',
    subZones: ['Flooded Cellar', 'Sanctuary Under-Crypt', 'Lantern Hermit Hollow'],
  },
  {
    id: 2,
    name: 'Sunken Causeway & Mirror Depths',
    subtitle: 'Flooded Cathedral Ruins',
    bossName: 'The Abyssal Leviathan',
    bossId: 'boss_abyssal_leviathan',
    miniBosses: ['The Bell-Keeper Shade', 'The Drowned Twin'],
    exits: [
      { id: 'exit_mirror_depths', label: 'Submerged Mirror Portal', toLevel: 3, x: -10, z: 42, reqDesc: 'Clear Mirror Depths or dive for Reflection Ending' },
      { id: 'exit_mirror_ending', label: 'Inverted Glass Basin', toLevel: 'ENDING', x: 18, z: -28, reqDesc: 'Step into the reflected valley (Ending)' },
      { id: 'exit_flood_return', label: 'Causeway Return', toLevel: 1, x: 0, z: 36, reqDesc: 'Return to Veilhollow Valley' },
    ],
    waitingTrial: {
      title: 'The Silent Bridge',
      rule: 'Hold still or walk slowly without sprinting while Drowned Keepers circle (20s)',
      durationSec: 20,
      fallbackLevel: 1,
    },
    aftermathTitle: 'The Brine Backflow',
    aftermathTriggerLevel: 3,
    aftermathDesc: 'Hyper-aggressive Razor Eels swarm rotting piers while Drowned Whispers mimic trapped NPCs.',
    palette: {
      zenith: [0.01, 0.05, 0.09],
      mid: [0.03, 0.14, 0.19],
      fog: [0.04, 0.16, 0.21],
      moon: [0.42, 0.88, 0.86],
      fogDensity: 0.0155,
      desaturate: 0.12,
      waterTint: [0.02, 0.12, 0.16],
    },
    heightMod: 'SUNKEN',
    subZones: ['Sunken Ship Hull', 'Diving Bell Vault', 'Fungal Cavern'],
  },
  {
    id: 3,
    name: 'Ashen Ossuary & Cinder Crypts',
    subtitle: 'Monochrome Bone-Yard',
    bossName: 'The Bone-Weaver Matriarch',
    bossId: 'boss_bone_weaver',
    miniBosses: ['The Ash-Hound Alpha', 'The Hoarder Mimic King'],
    exits: [
      { id: 'exit_ossuary_ascend', label: 'Sky-Spire Lift', toLevel: 4, x: 24, z: -32, reqDesc: 'Cross to Clockwork Observatory' },
      { id: 'exit_ashen_abyss', label: 'Ashen Abyss Throne', toLevel: 'ENDING', x: 0, z: -48, reqDesc: 'Claim the Crown of the Next Warden (Ending)' },
      { id: 'exit_ossuary_shortcut', label: 'Monolith Elevator', toLevel: 1, x: -34, z: 10, reqDesc: 'Cross-level shortcut to Level 1' },
    ],
    waitingTrial: {
      title: 'Hold the Flame',
      rule: 'Keep your lantern burning or stay within the brazier ring during Ash Siege (24s)',
      durationSec: 24,
      fallbackLevel: 2,
    },
    aftermathTitle: 'The Unburied Ash-Debt',
    aftermathTriggerLevel: 5,
    aftermathDesc: '4m Ash-Blizzards descend, Grudge Piles spawn bone-crawlers, and statues turn when your lantern flickers.',
    palette: {
      zenith: [0.06, 0.06, 0.07],
      mid: [0.14, 0.13, 0.14],
      fog: [0.22, 0.21, 0.22],
      moon: [0.92, 0.62, 0.42],
      fogDensity: 0.017,
      desaturate: 0.72,
      waterTint: [0.12, 0.05, 0.04],
    },
    heightMod: 'OSSUARY',
    subZones: ['Cinder Smithy Tunnel', 'Bone Cage Crypt', 'Volcanic Fissure'],
  },
  {
    id: 4,
    name: 'Clockwork Observatory & Frost Spires',
    subtitle: 'Shattered Sky-Ruin',
    bossName: 'The Fractured Horologist',
    bossId: 'boss_horologist',
    miniBosses: ['The Gear-Golem', 'The Fallen Rival'],
    exits: [
      { id: 'exit_horizon_bridge', label: 'Fifth Alignment Span', toLevel: 5, x: 0, z: -48, reqDesc: 'Cross to The Fractured Horizon' },
      { id: 'exit_clockwork_core', label: 'Orrery Core', toLevel: 'ENDING', x: 18, z: -18, reqDesc: 'Freeze the Broken Minute (Ending)' },
      { id: 'exit_frost_return', label: 'Sky-Spire Descent', toLevel: 3, x: -24, z: 22, reqDesc: 'Descend to Ashen Ossuary' },
    ],
    waitingTrial: {
      title: 'Blood-Aurora Bridge',
      rule: 'Reach the far span before the time-rift closes (28s)',
      durationSec: 28,
      fallbackLevel: 3,
    },
    aftermathTitle: 'The Unwound Hour',
    aftermathTriggerLevel: 5,
    aftermathDesc: 'Pendulums reverse erratically and magnetic anomalies scramble compasses.',
    palette: {
      zenith: [0.03, 0.04, 0.11],
      mid: [0.11, 0.15, 0.26],
      fog: [0.18, 0.22, 0.30],
      moon: [0.96, 0.84, 0.56],
      fogDensity: 0.0105,
      desaturate: 0.15,
      waterTint: [0.12, 0.20, 0.28],
    },
    heightMod: 'CLOCKWORK',
    subZones: ['Pendulum Vault', 'Frozen Ice Cavern', 'Brass Foundry'],
  },
  {
    id: 5,
    name: 'The Fractured Horizon',
    subtitle: 'Heart of the Fifth Alignment',
    bossName: 'The Fifth Alignment Incarnate',
    bossId: 'boss_fifth_alignment',
    miniBosses: ['Past-Self Avatar', 'Choir-Bound Sovereign'],
    exits: [
      { id: 'exit_dawn_horizon', label: 'Restore the Dawn', toLevel: 'ENDING', x: 0, z: -36, reqDesc: 'Final Verdict of the Loom of Consequences' },
      { id: 'exit_secret_rift', label: 'Sky Observatory Rift', toLevel: 'ENDING', x: 26, z: -12, reqDesc: 'Enter the Paradox / 6th Abyssal Realm' },
      { id: 'exit_root_merger', label: 'Elder Root Heart', toLevel: 'ENDING', x: -26, z: -12, reqDesc: 'Merge with the Valley Roots' },
    ],
    waitingTrial: {
      title: 'Shadow Siege of the Alignment',
      rule: 'Endure the shifting eclipse while keeping your nerve steady (22s)',
      durationSec: 22,
      fallbackLevel: 4,
    },
    aftermathTitle: 'Reality Seam',
    aftermathTriggerLevel: 5,
    aftermathDesc: 'Echoes of every previous choice converge around the colossal shattered sundial.',
    palette: {
      zenith: [0.12, 0.03, 0.09],
      mid: [0.30, 0.12, 0.16],
      fog: [0.24, 0.15, 0.18],
      moon: [1.0, 0.78, 0.42],
      fogDensity: 0.011,
      desaturate: 0.08,
      waterTint: [0.18, 0.06, 0.09],
    },
    heightMod: 'HORIZON',
    subZones: ['Shattered Sundial Core', 'Past-Self Echo Arena'],
  },
];

export interface OathDef {
  id: string;
  name: string;
  patron: string;
  buff: string;
  curse: string;
  colorHex: string;
}

export const OATHS_CATALOG: OathDef[] = [
  { id: 'oath_dawn', name: 'Oath of Dawn', patron: 'Archivist Maren', buff: 'Heals slowly near fires & lit lanterns', curse: 'Weakened (+25% dmg taken) in darkness', colorHex: '#FFCA7A' },
  { id: 'oath_ash', name: 'Oath of Hollow Ash', patron: 'Ashen Ossuary', buff: 'Monsters ignore you 40% longer', curse: 'Food heals 35% less · monochrome tint', colorHex: '#A8B2BA' },
  { id: 'oath_mirror', name: 'Oath of the Deep Mirror', patron: 'Mirror-Pool', buff: 'Piranhas become allies · fast water speed', curse: 'Campfires & Ember drain HP', colorHex: '#56D5C8' },
  { id: 'oath_orrery', name: 'Oath of the Orrery', patron: 'Horologist Vael', buff: 'Echo Pulse slows time 3.5s', curse: 'Clockwork Warden hunts across loops', colorHex: '#94B8FF' },
  { id: 'oath_wild', name: 'Oath of the Wild Beast', patron: 'Elder Grove', buff: '+30% Bow & Hunting yield', curse: 'Shrines refuse to heal you', colorHex: '#9DE8A8' },
  { id: 'oath_lanternless', name: 'Oath of the Lanternless Wild', patron: 'No Allegiance', buff: '+20% Stamina & Crit with Lantern OFF', curse: 'Dread rises faster in gloom', colorHex: '#C28EFF' },
];

export interface PetDef {
  id: string;
  name: string;
  levelFound: number;
  tameCost: string;
  perk: string;
  colorHex: string;
}

export const PETS_CATALOG: PetDef[] = [
  { id: 'pet_fox', name: 'Mist Fox', levelFound: 1, tameCost: '1 Raw Meat/Fish', perk: 'Sniffs buried Mini-Boxes & growls at Mimics/ambushes', colorHex: '#F4A261' },
  { id: 'pet_owl', name: 'Glimmer Owl', levelFound: 1, tameCost: '2 Echo Shards', perk: 'Shines overhead spotlight when lantern is OFF & marks weak spots', colorHex: '#A8DADC' },
  { id: 'pet_otter', name: 'River Otter', levelFound: 2, tameCost: '1 Crimson Piranha Fang', perk: 'Scares small piranhas & fetches sunken Echo Shards', colorHex: '#56D5C8' },
  { id: 'pet_beetle', name: 'Clockwork Beetle', levelFound: 4, tameCost: '1 Broken Lens', perk: 'Auto-picks Rune Lockboxes safely', colorHex: '#FFD88A' },
];

export interface NpcDialogueChoice {
  label: string;
  action: 'TRUST' | 'QUEST' | 'CONFRONT' | 'STEAL' | 'BANISH';
  response: string;
  grantItemId?: string;
  unlockClueId?: string;
  oathOfferId?: string;
}

export interface MajorNpcDef {
  id: string;
  name: string;
  role: string;
  levelId: number;
  x: number;
  z: number;
  greeting: string;
  choices: NpcDialogueChoice[];
}

export const MAJOR_NPCS: MajorNpcDef[] = [
  {
    id: 'npc_maren',
    name: 'Archivist Maren',
    role: 'Spectral Keeper',
    levelId: 1,
    x: 4.5,
    z: 9.0,
    greeting: '“The Fifth Alignment broke us into loops. Will you restore the dawn, or merely watch the glass crack again?”',
    choices: [
      { label: 'Swear Oath of Dawn', action: 'TRUST', response: '“Keep warm by amber light. Take my ledger—it holds Silent Clarity.”', grantItemId: 'mat_silver_tear', unlockClueId: 'clue_maren_ledger', oathOfferId: 'oath_dawn' },
      { label: 'Ask about the Warden', action: 'QUEST', response: '“Check the serial rune on the Warden’s antler… Vael never told us what he forged.”', unlockClueId: 'clue_warden_origin' },
      { label: 'Banish her echo', action: 'BANISH', response: '“You silence the memory, not the crime.”', unlockClueId: 'clue_maren_banished' },
    ],
  },
  {
    id: 'npc_torin',
    name: 'Lampwright Torin',
    role: 'Shore Keeper',
    levelId: 1,
    x: -4.2,
    z: 40.5,
    greeting: '“Warm your hands. Stay off the deep water unless your oil burns true.”',
    choices: [
      { label: 'Accept Lantern Oil', action: 'TRUST', response: '“Take a flask. Light the dead trail lanterns to push the mist back.”', grantItemId: 'item_lantern_oil', unlockClueId: 'clue_dead_lanterns' },
      { label: 'Confront about Mirror Lake', action: 'CONFRONT', response: '“...I poured Starlight Dew in the water so the piranhas would guard the sunken door! Forgive me.”', unlockClueId: 'clue_torin_secret', grantItemId: 'junk_torin_oil' },
    ],
  },
  {
    id: 'npc_ash_smith',
    name: 'The Ash-Smith',
    role: 'Masked Forger',
    levelId: 1,
    x: 9.5,
    z: 2.2,
    greeting: '“Bring me antler, fang, silk, or mainspring. Iron remembers what its bearer killed.”',
    choices: [
      { label: 'Ask about Truth-Flame', action: 'QUEST', response: '“Find a Blood-Eclipse Crystal and Ossuary Ash. With them I forge the Crimson Lens.”', unlockClueId: 'clue_truth_flame' },
      { label: 'Take spare Whetstone', action: 'TRUST', response: '“Keep your edge dry when wading through Mirror Lake.”', grantItemId: 'item_whetstone' },
    ],
  },
  {
    id: 'npc_cartographer',
    name: 'Blind Cartographer',
    role: 'Map Trader',
    levelId: 1,
    x: -9.8,
    z: 18.0,
    greeting: '“I draw Veilhollow by ear. Tell me which endings you have already walked—the Veil hardens them.”',
    choices: [
      { label: 'Share rumors', action: 'QUEST', response: '“A dead man’s coin, a chipped marble, and a cracked bell under the Black Sun… folk call it madness.”', unlockClueId: 'clue_folk_myth', grantItemId: 'junk_chipped_marble' },
      { label: 'Steal tattered page', action: 'STEAL', response: '“My ears heard your fingers! Still… you’ll need that salt-chalk.”', grantItemId: 'item_salt_chalk' },
    ],
  },
  {
    id: 'npc_vael',
    name: 'Horologist Vael',
    role: 'Clockwork Architect',
    levelId: 4,
    x: 4.0,
    z: -12.0,
    greeting: '“Tick… tock… every loop drifts a minute closer to silence.”',
    choices: [
      { label: 'Swear Oath of the Orrery', action: 'TRUST', response: '“Time bows briefly to your pulse.”', oathOfferId: 'oath_orrery', unlockClueId: 'clue_vael_blueprint' },
      { label: 'Confront about Warden', action: 'CONFRONT', response: '“Yes, I built the Warden’s mask to keep cowards out of the sky!”', grantItemId: 'junk_broken_lens', unlockClueId: 'clue_warden_betrayal' },
    ],
  },
  {
    id: 'npc_sera',
    name: 'Botanist Sera',
    role: 'Spore Keeper',
    levelId: 2,
    x: -14.0,
    z: 10.0,
    greeting: '“The spores sing louder when the lake rises.”',
    choices: [
      { label: 'Trade for Moonleaf Ashes', action: 'TRUST', response: '“Save these ashes for when the UI itself begins lying to you.”', grantItemId: 'mat_moonleaf_ash', unlockClueId: 'clue_sera_lab' },
    ],
  },
  {
    id: 'npc_orin',
    name: 'Warden Orin',
    role: 'Watchtower Ghost',
    levelId: 3,
    x: 6.0,
    z: -16.0,
    greeting: '“Hold the flame steady. When four relics wake, he hunts.”',
    choices: [
      { label: 'Ask for combat wisdom', action: 'QUEST', response: '“Parry with Echo Pulse right as he lunges, or ring the Resonance Bells.”', grantItemId: 'mat_ossuary_ash', unlockClueId: 'clue_orin_warning' },
    ],
  },
  {
    id: 'npc_rival',
    name: 'The Rival Traveler',
    role: 'Second Lantern',
    levelId: 1,
    x: 24.0,
    z: -10.0,
    greeting: '“Another lantern in the fog? Share rations and we might survive the Eclipse together.”',
    choices: [
      { label: 'Cooperate (Share herbs)', action: 'TRUST', response: '“Good. Watch the lake shore—take these Ember Arrows.”', grantItemId: 'item_arrow_ember', unlockClueId: 'clue_rival_ally' },
      { label: 'Challenge to duel', action: 'CONFRONT', response: '“Then only one lantern leaves this valley.”', grantItemId: 'junk_tarnished_coin', unlockClueId: 'clue_rival_feud' },
    ],
  },
];

export interface ThreadClueDef {
  id: string;
  title: string;
  category: 'PERSON' | 'RELIC' | 'SECRET' | 'BOSS';
  summary: string;
  linksTo: string[];
}

export const THREAD_BOARD_CLUES: ThreadClueDef[] = [
  { id: 'clue_torin_secret', title: "Torin's Lake Dew", category: 'SECRET', summary: 'Torin fed Mirror Lake piranhas Starlight Dew to guard a sunken vault.', linksTo: ['clue_sera_lab', 'clue_maren_ledger'] },
  { id: 'clue_sera_lab', title: "Sera's Lab Note", category: 'SECRET', summary: 'Confirms Mirror Lake’s brine mutations come from sabotaged oil.', linksTo: ['clue_torin_secret', 'clue_folk_myth'] },
  { id: 'clue_warden_origin', title: 'Serial Rune #07', category: 'BOSS', summary: 'The Hollow Warden’s antler carries a clockwork maker’s mark.', linksTo: ['clue_vael_blueprint', 'clue_warden_betrayal'] },
  { id: 'clue_vael_blueprint', title: "Vael's Blueprint", category: 'PERSON', summary: 'Horologist Vael built the Warden to seal the Fifth Alignment.', linksTo: ['clue_warden_origin', 'clue_warden_betrayal'] },
  { id: 'clue_warden_betrayal', title: 'The Sabotaged Gate', category: 'SECRET', summary: 'Reveals the final confrontation as a betrayal choice, not just a monster.', linksTo: ['clue_vael_blueprint', 'clue_folk_myth'] },
  { id: 'clue_maren_ledger', title: 'Silent Clarity Rite', category: 'RELIC', summary: 'Only Springs, Silent Clarity, or Bright Sun Zenith cure Unreliable UI.', linksTo: ['clue_truth_flame'] },
  { id: 'clue_truth_flame', title: 'Crimson Truth Flame', category: 'RELIC', summary: 'Reveals invisible bridges & Mimics across all 5 levels.', linksTo: ['clue_maren_ledger', 'clue_dead_lanterns'] },
  { id: 'clue_dead_lanterns', title: 'Corridor of Light', category: 'PERSON', summary: 'Relighting dead lanterns carves safe paths monsters avoid.', linksTo: ['clue_orin_warning'] },
  { id: 'clue_orin_warning', title: 'Parry & Bell Counter', category: 'BOSS', summary: 'Echo Pulse parries & bells stun stalking Wardens.', linksTo: ['clue_rival_ally'] },
  { id: 'clue_rival_ally', title: 'The Second Lantern', category: 'PERSON', summary: 'Another traveler shares the loop—ally or rival.', linksTo: ['clue_folk_myth'] },
  { id: 'clue_folk_myth', title: 'Rite of Forgotten Name', category: 'SECRET', summary: 'Marble + Coin + Cracked Bell, Zero Armor, Dark Sun in L5.', linksTo: ['clue_warden_betrayal', 'clue_sera_lab'] },
];

export type TrapKind = 'BONE_CAGE' | 'RIDDLE_DOOR' | 'DIVING_BELL' | 'CELLAR' | 'ICE_CAVE';

export interface PrisonerDef {
  id: string;
  name: string;
  role: string;
  levelId: number;
  trapKind: TrapKind;
  x: number;
  z: number;
  isDoppelganger: boolean;
  rewardItemId: string;
  enlightenmentGain: number;
  rumor: string;
}

/** 100 Trapped NPC Rescues ("Prisoners of the Veil"): 25 named + 75 seeded */
export const PRISONERS_CATALOG: PrisonerDef[] = (() => {
  const handCrafted = [
    ['Sera-Lynn', 'Herbalist Apprentice'], ['Alden', 'Bell-Ringer'], ['Toma', 'Skiff Builder'],
    ['Mirel', 'Starlight Scribe'], ['Corin', 'Watchtower Scout'], ['Edda', 'Lantern Maker'],
    ['Bran', 'Moss Weaver'], ['Nera', 'Dive-Bell Diver'], ['Perrin', 'Apprentice Smith'],
    ['Sylva', 'Spore Gatherer'], ['Oskar', 'Bridge Wright'], ['Lina', 'Flute Carver'],
    ['Dorian', 'Clockwork Tuner'], ['Faye', 'Chalk Drawer'], ['Garrick', 'Stag Tracker'],
    ['Iris', 'Mirror Polisher'], ['Hector', 'Ash Sweeper'], ['Vesper', 'Omen Reader'],
    ['Kira', 'Bowyer'], ['Rowan', 'Camp Cook'], ['Thane', 'Cairn Keeper'],
    ['Yara', 'Pearl Diver'], ['Zane', 'Ruin Mapper'], ['Lumen', 'Oil Renderer'], ['Orla', 'Lore Runner'],
  ];
  const traps: TrapKind[] = ['BONE_CAGE', 'RIDDLE_DOOR', 'DIVING_BELL', 'CELLAR', 'ICE_CAVE'];
  const rewards = ['mat_echo_shard', 'item_poultice', 'mat_silver_tear', 'junk_tuning_fork', 'junk_dead_bell', 'item_lantern_oil', 'mat_ember_root', 'mat_moonleaf_ash'];
  const out: PrisonerDef[] = [];
  for (let i = 0; i < 100; i++) {
    const levelId = (i % 5) + 1;
    const ang = (i * 2.39996) % (Math.PI * 2);
    const rad = 14 + ((i * 7) % 52);
    const isMajor = i < handCrafted.length;
    out.push({
      id: `prisoner_${i + 1}`,
      name: isMajor ? handCrafted[i][0] : `Villager #${i + 1}`,
      role: isMajor ? handCrafted[i][1] : ['Scout', 'Weaver', 'Mason', 'Fisher', 'Apprentice'][i % 5],
      levelId,
      trapKind: traps[i % traps.length],
      x: Math.round(Math.cos(ang) * rad),
      z: Math.round(Math.sin(ang) * rad),
      isDoppelganger: i % 19 === 18,
      rewardItemId: rewards[i % rewards.length],
      enlightenmentGain: isMajor ? 5 : 2,
      rumor: isMajor
        ? `“My companion vanished deeper inside Level ${Math.min(5, levelId + 1)} carrying a strange chime…”`
        : '“Never ignore a cracked bell or a breathing chest.”',
    });
  }
  return out;
})();

export interface BestiaryEntryDef {
  id: string;
  name: string;
  tier: 'PREY' | 'HOSTILE' | 'MINIBOSS' | 'BOSS';
  levelId: number;
  weakness: string;
  moonMutation: string;
  drop: string;
}

export const BESTIARY_CATALOG: BestiaryEntryDef[] = [
  { id: 'mob_stag', name: 'Lantern Stag', tier: 'PREY', levelId: 1, weakness: 'Snare / Bow', moonMutation: 'Spirit antlers glow on Violet Moon', drop: 'Raw Meat / Sinew' },
  { id: 'mob_rabbit', name: 'Mist Rabbit', tier: 'PREY', levelId: 1, weakness: 'Quick strike / Sling', moonMutation: 'Flees faster in Fog', drop: 'Raw Meat' },
  { id: 'mob_piranha', name: 'Lake Piranha', tier: 'HOSTILE', levelId: 1, weakness: 'Echo Pulse / Rotten Bait', moonMutation: 'Blood Moon leap frenzy', drop: 'Piranha Fang / Fish Oil' },
  { id: 'mob_ashen_choir', name: 'Ashen Choir Wraith', tier: 'HOSTILE', levelId: 3, weakness: 'Lantern light freezes them', moonMutation: 'Violet Moon wall-phase', drop: 'Ossuary Ash' },
  { id: 'mob_drowned_keeper', name: 'Drowned Keeper', tier: 'HOSTILE', levelId: 2, weakness: 'Bone-Flute lull / Ember', moonMutation: 'Emerge at high Dread', drop: 'Silver Thread' },
  { id: 'mob_mimic_lantern', name: 'Mimic Lantern', tier: 'HOSTILE', levelId: 1, weakness: 'Blue Spirit Flame exposes', moonMutation: 'Spawns in groups on Nightmare', drop: 'Lantern Oil' },
  { id: 'mob_mist_imp', name: 'Thieving Mist-Imp', tier: 'HOSTILE', levelId: 1, weakness: 'Sling pebble / Arrow', moonMutation: 'Steals shiny loot!', drop: 'Stolen Junk / Shard' },
  { id: 'mob_mimic_chest', name: 'Mimic Chest', tier: 'HOSTILE', levelId: 2, weakness: 'Pulse before opening!', moonMutation: 'Breathing lid animation', drop: 'Mimic Iron Hinge' },
  { id: 'mob_bone_hound', name: 'Bone-Hound', tier: 'HOSTILE', levelId: 3, weakness: 'Fire / Resonance', moonMutation: 'Hunts Mist-Imps in turf wars', drop: 'Ossuary Ash' },
  { id: 'mob_frost_bat', name: 'Frost-Bat', tier: 'HOSTILE', levelId: 4, weakness: 'Ember Arrows', moonMutation: 'Swarms during Pale Moon', drop: 'Frost-Bat Heart' },
  { id: 'mob_automaton', name: 'Clockwork Automaton', tier: 'HOSTILE', levelId: 4, weakness: 'Resonance Hammer / Chronos', moonMutation: 'Solar Armor in Bright Sun', drop: 'Echo Shard' },
  { id: 'mini_pale_huntsman', name: 'The Pale Huntsman', tier: 'MINIBOSS', levelId: 1, weakness: 'Dodge shadow spears + parry', moonMutation: 'Invisible on Dark Sun', drop: 'Obsidian Hunting Bow' },
  { id: 'mini_pelt_stalker', name: 'The Pelt-Stalker', tier: 'MINIBOSS', levelId: 3, weakness: 'Ember Sigil', moonMutation: 'Spawns if you over-hunt wildlife', drop: 'Elder Stag Sinew' },
  { id: 'mini_bell_shade', name: 'Bell-Keeper Shade', tier: 'MINIBOSS', levelId: 2, weakness: 'Ring bells first to stagger', moonMutation: 'Summons piranha leaps', drop: 'Carved Bone-Flute' },
  { id: 'mini_gear_golem', name: 'The Gear-Golem', tier: 'MINIBOSS', levelId: 4, weakness: 'Lure onto spinning gear teeth', moonMutation: 'Accelerated under Chronos', drop: 'Mainspring Fragment' },
  { id: 'boss_hollow_warden', name: 'The Hollow Warden', tier: 'BOSS', levelId: 1, weakness: 'Echo Pulse parry & Bells', moonMutation: 'Rises at 4 relics; Blood-Phase lunge', drop: "Warden's Fractured Antler" },
  { id: 'boss_abyssal_leviathan', name: 'The Abyssal Leviathan', tier: 'BOSS', levelId: 2, weakness: 'Dorsal crystal bow shots', moonMutation: 'Illusory decoys shatter with Pulse', drop: 'Abyssal Leviathan Pearl' },
  { id: 'boss_bone_weaver', name: 'The Bone-Weaver Matriarch', tier: 'BOSS', levelId: 3, weakness: 'Lure charge into Ossuary pillars', moonMutation: 'Revives desecrated graves', drop: 'Ashen Rib-Silk' },
  { id: 'boss_horologist', name: 'The Fractured Horologist', tier: 'BOSS', levelId: 4, weakness: 'Chronos Seal & gear timing', moonMutation: 'Speeds/reverses arena gears', drop: "Horologist's Mainspring" },
  { id: 'boss_fifth_alignment', name: 'The Fifth Alignment Incarnate', tier: 'BOSS', levelId: 5, weakness: 'All 5 Elements + Truth Sight', moonMutation: 'Eclipse shifts mid-fight', drop: 'Heart of Dawn' },
  { id: 'boss_past_self', name: 'Your Past-Self Avatar', tier: 'BOSS', levelId: 5, weakness: 'Outplay your prior loop weapon', moonMutation: 'Wears previous loop Oath aura', drop: 'Living Heart-Crystal' },
];

export interface BountyDef {
  id: string;
  title: string;
  condition: string;
  rewardItemId: string;
  rewardEnlightenment: number;
}

export const BOUNTIES_CATALOG: BountyDef[] = [
  { id: 'bounty_stag_scout', title: 'Lantern Provision Run', condition: 'Hunt 2 Lantern Stags or catch 2 fish', rewardItemId: 'item_arrow_ember', rewardEnlightenment: 8 },
  { id: 'bounty_ash_hound', title: 'Night Hunt: Pale Shadow', condition: 'Repel or stun the Hollow Warden twice with Pulse/Bells', rewardItemId: 'mat_blood_crystal', rewardEnlightenment: 14 },
  { id: 'bounty_mimic_buster', title: 'Box Hunter', condition: 'Open 3 Mini-Boxes or defeat a Mimic', rewardItemId: 'mat_mimic_hinge', rewardEnlightenment: 12 },
  { id: 'bounty_warden_break', title: 'Shatter the Mask', condition: 'Slay The Hollow Warden before Bright Sun', rewardItemId: 'mat_living_heart', rewardEnlightenment: 25 },
];
