import { ActiveRunRecord, ProfileDatabase } from '../database';
import { OATHS_CATALOG } from './worldContent';

export interface ComposedEnding {
  endingHash: string;
  endingId: string;
  title: string;
  subtitle: string;
  paragraphs: string[];
  dioramaPreset: 'DAWN' | 'PALE_ASH' | 'MIRROR' | 'ECLIPSE' | 'ABYSS' | 'BOAT';
  isSecretTwist: boolean;
  fortifiedWarning: boolean;
}

function hashString(input: string): string {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return (h % 9999).toString().padStart(4, '0');
}

export interface ExitSummary {
  id: string;
  name: string;
}

export const EXIT_LABELS: Record<string, string> = {
  exit_dawn_gate: 'Astral Gate',
  exit_lake_boat: 'Lantern Skiff Boat',
  exit_mirror_ending: 'Inverted Mirror Depths',
  exit_ashen_abyss: 'Ashen Abyss Throne',
  exit_clockwork_core: 'Clockwork Orrery Core',
  exit_dawn_horizon: 'Fractured Horizon Dawn',
  exit_secret_rift: 'Secret 6th Abyssal Rift',
  exit_root_merger: 'Elder Root Heart',
};

/**
 * The Loom of Consequences — 6-Axis Combinatorial Ending Composer
 * Axis 1: Exit / Climax Location (8+)
 * Axis 2: Sworn Oath / Oathbreaker State (7+)
 * Axis 3: World Ecosystem & Butterfly Flags
 * Axis 4: NPC & Rival Fate Matrix
 * Axis 5: Companion & Scar / Corruption State
 * Axis 6: Loop History & Paradox Overrides
 */
export function composeEnding(
  run: ActiveRunRecord,
  db: ProfileDatabase,
  exitId: string,
): ComposedEnding {
  const oathId = run.oathBroken ? 'oathbreaker' : (run.activeOathId ?? 'none');
  const oathName = run.oathBroken
    ? 'Oathbreaker'
    : OATHS_CATALOG.find((o) => o.id === run.activeOathId)?.name ?? 'Unbound Traveler';
  const exitName = EXIT_LABELS[exitId] ?? 'Unknown Horizon';
  const c = run.causality;

  // Priority Twist Overrides first
  let endingId = `${exitId}__${oathId}`;
  let title = `The ${oathName}'s Exit`;
  let subtitle = `${exitName} · Loop ${run.loopNumber}`;
  let dioramaPreset: ComposedEnding['dioramaPreset'] = 'DAWN';
  let isSecretTwist = false;

  if (c.secretNameRiteDone || exitId === 'exit_secret_rift') {
    endingId = 'secret_abyssal_paradox';
    title = 'The Sixth Name Outside the Sky';
    subtitle = 'Paradox Ending · Forgotten Myth Confirmed';
    dioramaPreset = 'ABYSS';
    isSecretTwist = true;
  } else if (exitId === 'exit_dawn_gate' && oathId === 'oath_dawn' && run.shardIds.length >= 10) {
    endingId = 'true_morning';
    title = 'The True Morning';
    subtitle = 'Perfect Alignment · Veil Lifted';
    dioramaPreset = 'DAWN';
  } else if (exitId === 'exit_dawn_gate' && oathId === 'oath_ash') {
    endingId = 'pale_dawn';
    title = 'The Pale Dawn';
    subtitle = 'Ash Carried Into Morning';
    dioramaPreset = 'PALE_ASH';
  } else if ((exitId === 'exit_dawn_gate' || exitId === 'exit_dawn_horizon') && c.zeroKillsRun && run.toolIds.length === 0) {
    endingId = 'gentle_shepherd';
    title = 'The Gentle Shepherd';
    subtitle = 'Pacifist Path · Zero Blood Shed';
    dioramaPreset = 'DAWN';
    isSecretTwist = true;
  } else if (exitId === 'exit_ashen_abyss') {
    endingId = 'crown_next_warden';
    title = 'Crown of the Next Warden';
    subtitle = 'You Take the Mask for Future Loops';
    dioramaPreset = 'PALE_ASH';
  } else if (exitId === 'exit_clockwork_core') {
    endingId = 'broken_minute';
    title = 'The Broken Minute';
    subtitle = 'Eternal Twilight Frozen in Brass';
    dioramaPreset = 'ECLIPSE';
  } else if (exitId === 'exit_mirror_ending' || (c.brineTaint >= 3 && run.dread >= 60)) {
    endingId = 'reflected_stranger';
    title = 'The Reflected Stranger';
    subtitle = 'Your Mirror-Self Walks Out Instead';
    dioramaPreset = 'MIRROR';
    isSecretTwist = c.brineTaint >= 3;
  } else if (exitId === 'exit_lake_boat') {
    endingId = run.relicIds.length < 4 ? 'coward_of_mist' : 'distant_shore';
    title = run.relicIds.length < 4 ? 'Coward of the Mist' : 'Rowing Beyond the Veil';
    subtitle = run.relicIds.length < 4 ? 'The Valley Remains Abandoned' : 'Escaped With Broken Memories';
    dioramaPreset = 'BOAT';
  } else if (exitId === 'exit_root_merger') {
    endingId = 'root_dreamer';
    title = 'The Living Root';
    subtitle = 'Bound to the Elder Grove Dream';
    dioramaPreset = 'DAWN';
  }

  // Combinatorial signature hash from all 6 axes
  const sigInput = [
    exitId,
    oathId,
    `B${c.brineTaint > 0 ? 1 : 0}`,
    `G${c.gravesDesecrated > 0 ? 1 : 0}`,
    `R${c.rivalState}`,
    `P${run.activePetId ?? 'NONE'}`,
    `S${run.scars.length}_${run.ascendedScars.length}`,
    `L${run.loopNumber}`,
    `E${c.bellsRungTotal > 4 ? 1 : 0}`,
    `N${run.rescuedPrisonerIds.length > 0 ? 1 : 0}`,
  ].join('|');
  const code = hashString(sigInput);
  const endingHash = `FATE #${code}`;

  // Flavor prefix from butterfly state
  const modifiers: string[] = [];
  if (c.brineTaint > 0) modifiers.push('Brine-Tainted');
  if (c.bellCracked) modifiers.push('Three-Bell');
  if (run.oathBroken) modifiers.push('Oathbreaking');
  if (run.ascendedScars.length > 0) modifiers.push('Ascended');
  if (c.gravesDesecrated >= 5) modifiers.push('Grave-Marked');
  if (modifiers.length > 0 && !isSecretTwist) {
    title = `${modifiers[0]} ${title.replace(/^The /, '')}`;
  }

  const fortifiedWarning = Object.values(db.endingsRegistry).some(
    (e) => e.endingId === endingId && e.timesCompleted > 0,
  );

  // Build 4-to-5 stitched epilogue paragraphs tracing actual run causality
  const paragraphs: string[] = [];
  paragraphs.push(
    `At the threshold of ${exitName}, you stepped forward under the mark of ${oathName} during Loop ${run.loopNumber}. The sky above remembered ${run.relicIds.length} awakened relics, ${run.shardIds.length} harmonic shards, and ${run.discoveredClueIds.length} connected mystery threads.`,
  );

  if (c.brineTaint > 0) {
    paragraphs.push(
      `Because you drank directly from the tainted shallows of Mirror Lake (${c.lakeWaterDrunk} times), a thin sheen of dark brine followed you to the ending threshold. Your reflection hesitated a fraction of a second longer than you did.`,
    );
  } else if (c.campfiresLeftLit > 1) {
    paragraphs.push(
      `Across the valley, embers from unextinguished campfires drifted into dry pines, painting the horizon orange as you departed.`,
    );
  } else {
    paragraphs.push(
      `You moved carefully through the fog—preserving springs, lighting ${c.lanternsLit.length} trail lanterns, and leaving ${run.rescuedPrisonerIds.length} freed keepers behind in the safe havens.`,
    );
  }

  if (c.bossesSlain.length > 0) {
    paragraphs.push(
      `The fall of ${c.bossesSlain.length} guardian boss(es) carved a quiet vacuum across the realms. Even as the climax sealed behind you, distant echoes stirred in the emptied arenas.`,
    );
  } else if (c.zeroKillsRun) {
    paragraphs.push(
      `Not a single stag, rabbit, or keeper fell by your blade. In the mist, gentle hooves followed your tracks out toward the dawn.`,
    );
  }

  if (run.ascendedScars.length > 0 || run.scars.length > 0) {
    paragraphs.push(
      `Your body carries ${run.scars.length} scar(s) and ${run.ascendedScars.length} ascended mutation(s)—permanent proof that surviving Veilhollow changes more than memory.`,
    );
  }

  if (fortifiedWarning) {
    paragraphs.push(
      `Yet the Veil recognized this exact ending. In future loops, the guardians of ${exitName} will fortify their defenses against your old tools (${run.equippedWeaponId.replace('wpn_', '')}).`,
    );
  } else {
    paragraphs.push(
      `The Tapestry of Fates weaves a brand-new thread: ${endingHash}. Wake again to test another Oath, rescue more prisoners, or uncover what hides inside Loop ${run.loopNumber + 1}.`,
    );
  }

  return {
    endingHash,
    endingId,
    title,
    subtitle,
    paragraphs,
    dioramaPreset,
    isSecretTwist,
    fortifiedWarning,
  };
}
