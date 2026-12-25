export interface DirectorAction {
  type: 'NONE' | 'WIND_CUTOFF' | 'DECOY_FOOTSTEP' | 'FOG_SURGE' | 'DISTANT_BELL' | 'RELIEF_AURORA' | 'WHISPER';
  pan: number; // -1 left .. +1 right
  caption: string;
}

/**
 * The Mist-Weaver "Director AI" — dynamically paces suspense, scares,
 * silence before ambushes, and post-boss aurora relief windows.
 */
export class MistWeaverDirector {
  private timeSinceLastScare = 0;
  private reliefTimer = 0;
  private checkAccum = 0;
  public fogSurgeFactor = 0;
  public windMutedFactor = 0;

  public notifyBossVictory(): void {
    this.reliefTimer = 32;
    this.timeSinceLastScare = 0;
    this.fogSurgeFactor = -0.35;
    this.windMutedFactor = 0;
  }

  public notifyScare(): void {
    this.timeSinceLastScare = 0;
  }

  public step(
    dt: number,
    dread: number,
    wardenActive: boolean,
    inActiveCombat: boolean,
  ): DirectorAction {
    this.timeSinceLastScare += dt;
    this.fogSurgeFactor = Math.max(-0.4, Math.min(1.0, this.fogSurgeFactor * Math.max(0, 1 - dt * 0.16)));
    this.windMutedFactor = Math.max(0, this.windMutedFactor - dt * 0.22);

    if (this.reliefTimer > 0) {
      this.reliefTimer = Math.max(0, this.reliefTimer - dt);
      return { type: 'NONE', pan: 0, caption: '' };
    }

    this.checkAccum += dt;
    if (this.checkAccum < 6.5) return { type: 'NONE', pan: 0, caption: '' };
    this.checkAccum = 0;

    const tension = Math.min(1, dread / 100 + (wardenActive ? 0.35 : 0) + (inActiveCombat ? 0.2 : 0));
    const hungerForScare = this.timeSinceLastScare > 28;
    const roll = Math.random();

    if (hungerForScare || (tension > 0.45 && roll < 0.35)) {
      this.timeSinceLastScare = 0;
      const pan = Math.random() > 0.5 ? 0.72 : -0.72;
      const pick = Math.floor(Math.random() * 5);
      if (pick === 0) {
        this.windMutedFactor = 1.0;
        return { type: 'WIND_CUTOFF', pan: 0, caption: '[Silence: The wind dies abruptly]' };
      }
      if (pick === 1) {
        return {
          type: 'DECOY_FOOTSTEP',
          pan,
          caption: pan < 0 ? '[Left: Wet Footsteps]' : '[Right: Wet Footsteps]',
        };
      }
      if (pick === 2) {
        this.fogSurgeFactor = 0.65;
        return { type: 'FOG_SURGE', pan: 0, caption: '[Mist thickens around your lantern]' };
      }
      if (pick === 3) {
        return {
          type: 'DISTANT_BELL',
          pan,
          caption: pan < 0 ? '[Left: Distant Bell Toll]' : '[Right: Distant Bell Toll]',
        };
      }
      return {
        type: 'WHISPER',
        pan,
        caption: pan < 0 ? '[Behind Left: Faint Whisper]' : '[Behind Right: Faint Whisper]',
      };
    }

    return { type: 'NONE', pan: 0, caption: '' };
  }
}
