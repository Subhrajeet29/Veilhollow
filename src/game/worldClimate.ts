export type SeasonId = 'FROST_VEIL' | 'MIST_THAW' | 'EMBER_DRY' | 'ASH_FALL';

export type CelestialId =
  | 'CALM_NIGHT'
  | 'BLOOD_MOON'
  | 'ORANGE_MOON'
  | 'VIOLET_MOON'
  | 'PALE_MOON'
  | 'BRIGHT_SUN'
  | 'DARK_SUN';

export type WeatherId = 'CLEAR' | 'ROLLING_FOG' | 'STARLIGHT_SHOWER' | 'ASH_STORM' | 'SNOW_BLIZZARD';

export interface CelestialMeta {
  id: CelestialId;
  label: string;
  symbol: string;
  colorHex: string;
  playerEffect: string;
  mobEffect: string;
  zenithTint: [number, number, number];
  midTint: [number, number, number];
  fogTint: [number, number, number];
  moonTint: [number, number, number];
  fogMult: number;
  dreadPerSec: number;
  hydrationMult: number;
  enlightenmentMult: number;
  tempDelta: number;
}

export const SEASONS: Array<{ id: SeasonId; label: string; symbol: string; desc: string; tempBase: number }> = [
  { id: 'FROST_VEIL', label: 'Frost-Veil', symbol: '❄', desc: 'Lake edges freeze walkable; cold drains stamina unless cloaked.', tempBase: 28 },
  { id: 'MIST_THAW', label: 'Mist-Thaw', symbol: '≋', desc: 'Flooded ruins rise higher; dense cyan fog rolls across shores.', tempBase: 54 },
  { id: 'EMBER_DRY', label: 'Ember-Dry', symbol: '△', desc: 'Springs may dry briefly; sparks ignite pines more readily.', tempBase: 86 },
  { id: 'ASH_FALL', label: 'Ash-Fall', symbol: '◌', desc: 'Gray ash blankets trails; visibility drops in Eastern gales.', tempBase: 46 },
];

export const CELESTIAL_META: Record<CelestialId, CelestialMeta> = {
  CALM_NIGHT: {
    id: 'CALM_NIGHT', label: 'Twilight Aurora', symbol: '☾', colorHex: '#56D5C8',
    playerEffect: 'Balanced sight and steady lantern burn',
    mobEffect: 'Normal patrol behavior',
    zenithTint: [0.015, 0.03, 0.07], midTint: [0.04, 0.09, 0.15], fogTint: [0.055, 0.10, 0.15], moonTint: [0.56, 0.72, 0.88],
    fogMult: 1.0, dreadPerSec: 0.0, hydrationMult: 1.0, enlightenmentMult: 1.0, tempDelta: 0,
  },
  BLOOD_MOON: {
    id: 'BLOOD_MOON', label: 'Blood Moon', symbol: '◉', colorHex: '#E0534A',
    playerEffect: '+30% melee crit/bleed · rapid Dread drain',
    mobEffect: 'Mobs frenzied (+speed) · boss Blood-Phase moves',
    zenithTint: [0.16, 0.02, 0.03], midTint: [0.34, 0.06, 0.07], fogTint: [0.24, 0.055, 0.06], moonTint: [1.0, 0.28, 0.22],
    fogMult: 1.18, dreadPerSec: 1.4, hydrationMult: 1.1, enlightenmentMult: 1.15, tempDelta: 4,
  },
  ORANGE_MOON: {
    id: 'ORANGE_MOON', label: 'Orange Harvest Moon', symbol: '◐', colorHex: '#FF9A44',
    playerEffect: '2× campfire heal · Ember weapons awakened · high thirst',
    mobEffect: 'Fire-weak mobs burn faster · Cinder-Wisps multiply',
    zenithTint: [0.12, 0.05, 0.02], midTint: [0.28, 0.13, 0.06], fogTint: [0.24, 0.12, 0.06], moonTint: [1.0, 0.62, 0.24],
    fogMult: 0.98, dreadPerSec: -0.2, hydrationMult: 1.55, enlightenmentMult: 1.0, tempDelta: 18,
  },
  VIOLET_MOON: {
    id: 'VIOLET_MOON', label: 'Violet Astral Moon', symbol: '◈', colorHex: '#B97EFF',
    playerEffect: 'Enlightenment surges (-50% mystic cost) · -40% physical armor',
    mobEffect: 'Wraiths phase through walls · secret rituals glow',
    zenithTint: [0.09, 0.02, 0.16], midTint: [0.20, 0.07, 0.30], fogTint: [0.14, 0.08, 0.22], moonTint: [0.78, 0.50, 1.0],
    fogMult: 1.06, dreadPerSec: 0.7, hydrationMult: 1.0, enlightenmentMult: 1.8, tempDelta: -4,
  },
  PALE_MOON: {
    id: 'PALE_MOON', label: 'Pale Frost Moon', symbol: '✧', colorHex: '#CBE8FF',
    playerEffect: 'Freezing edges · cold drains stamina unless cloaked',
    mobEffect: 'Piranhas sleep under ice · Frost-Hounds prowl',
    zenithTint: [0.04, 0.08, 0.13], midTint: [0.14, 0.22, 0.30], fogTint: [0.22, 0.28, 0.35], moonTint: [0.85, 0.94, 1.0],
    fogMult: 1.12, dreadPerSec: 0.25, hydrationMult: 0.85, enlightenmentMult: 1.1, tempDelta: -26,
  },
  BRIGHT_SUN: {
    id: 'BRIGHT_SUN', label: 'Bright Sun Zenith', symbol: '☼', colorHex: '#FFE285',
    playerEffect: 'Cures Dread & burns UI madness (45s unarmed) · 2× thirst',
    mobEffect: 'Shadow mobs retreat · Clockwork bosses gain Solar Armor',
    zenithTint: [0.22, 0.38, 0.56], midTint: [0.58, 0.62, 0.54], fogTint: [0.68, 0.64, 0.52], moonTint: [1.0, 0.94, 0.72],
    fogMult: 0.65, dreadPerSec: -2.2, hydrationMult: 2.0, enlightenmentMult: 0.9, tempDelta: 34,
  },
  DARK_SUN: {
    id: 'DARK_SUN', label: 'Dark Sun (Black Eclipse)', symbol: '●', colorHex: '#F4BA57',
    playerEffect: 'Lantern halved · Truth-Sight wakes · shadow tick',
    mobEffect: 'All bosses awaken · plain iron dulled unless blessed',
    zenithTint: [0.005, 0.005, 0.012], midTint: [0.025, 0.018, 0.012], fogTint: [0.02, 0.018, 0.022], moonTint: [0.96, 0.72, 0.30],
    fogMult: 1.55, dreadPerSec: 1.9, hydrationMult: 0.9, enlightenmentMult: 2.0, tempDelta: -14,
  },
};

export interface AlmanacForecast {
  windowLabel: string;
  exactKnown: boolean;
  rumorText: string;
  hourlySlots: Array<{ day: number; season: SeasonId; celestial: CelestialId; weather: WeatherId }>;
}

export class WorldClimateEngine {
  public dayCount = 1;
  public dayTimeFraction = 0.72; // 0..1 cycle
  public activeCelestial: CelestialId = 'CALM_NIGHT';
  public activeWeather: WeatherId = 'CLEAR';
  public forcedCelestialTimer = 0;
  public divinationExpiryDay: number | null = null;
  private weatherTimer = 0;

  public getSeason(): { id: SeasonId; label: string; symbol: string; desc: string; tempBase: number } {
    const idx = Math.floor(((this.dayCount - 1) % 24) / 6);
    return SEASONS[idx];
  }

  public getAmbientTemperature(): number {
    const season = this.getSeason();
    const cel = CELESTIAL_META[this.activeCelestial];
    return Math.max(0, Math.min(100, season.tempBase + cel.tempDelta));
  }

  public step(dt: number, worldSeed: string): { celestialChanged: boolean; newCelestial: CelestialId } {
    const prevCel = this.activeCelestial;

    if (this.forcedCelestialTimer > 0) {
      this.forcedCelestialTimer = Math.max(0, this.forcedCelestialTimer - dt);
      if (this.forcedCelestialTimer === 0) {
        this.activeCelestial = this.computeScheduledCelestial(this.dayCount, worldSeed);
      }
    } else {
      // Full in-game day takes ~240 real seconds for engaging shifts
      this.dayTimeFraction += dt / 240;
      if (this.dayTimeFraction >= 1.0) {
        this.dayTimeFraction -= 1.0;
        this.dayCount += 1;
        this.activeCelestial = this.computeScheduledCelestial(this.dayCount, worldSeed);
      }
    }

    // Rotate weather every ~45 seconds
    this.weatherTimer += dt;
    if (this.weatherTimer >= 45) {
      this.weatherTimer = 0;
      const season = this.getSeason().id;
      const r = (Math.sin(this.dayCount * 17.3 + this.dayTimeFraction * 99) + 1) * 0.5;
      if (season === 'FROST_VEIL' && r > 0.55) this.activeWeather = 'SNOW_BLIZZARD';
      else if (season === 'ASH_FALL' && r > 0.52) this.activeWeather = 'ASH_STORM';
      else if (r > 0.78) this.activeWeather = 'STARLIGHT_SHOWER';
      else if (r > 0.45) this.activeWeather = 'ROLLING_FOG';
      else this.activeWeather = 'CLEAR';
    }

    return { celestialChanged: prevCel !== this.activeCelestial, newCelestial: this.activeCelestial };
  }

  public advancePhaseFromRest(worldSeed: string): CelestialId {
    this.dayTimeFraction += 0.36;
    if (this.dayTimeFraction >= 1.0) {
      this.dayTimeFraction -= 1.0;
      this.dayCount += 1;
    }
    if (this.dayTimeFraction > 0.25 && this.dayTimeFraction < 0.55) {
      this.activeCelestial = 'BRIGHT_SUN';
    } else {
      this.activeCelestial = this.computeScheduledCelestial(this.dayCount, worldSeed);
    }
    return this.activeCelestial;
  }

  public forceCelestial(celestial: CelestialId, durationSec = 60): void {
    this.activeCelestial = celestial;
    this.forcedCelestialTimer = durationSec;
  }

  public activateDivination(): void {
    this.divinationExpiryDay = this.dayCount + 3;
  }

  public computeScheduledCelestial(day: number, worldSeed: string): CelestialId {
    let seedHash = 0;
    for (let i = 0; i < worldSeed.length; i++) seedHash = (seedHash * 31 + worldSeed.charCodeAt(i)) | 0;
    const mod = Math.abs(seedHash + day * 7) % 10;
    if (day % 6 === 0) return 'DARK_SUN';
    if (mod === 1 || mod === 6) return 'BLOOD_MOON';
    if (mod === 2) return 'ORANGE_MOON';
    if (mod === 3 || mod === 8) return 'VIOLET_MOON';
    if (mod === 4) return 'PALE_MOON';
    if (mod === 5) return 'BRIGHT_SUN';
    return 'CALM_NIGHT';
  }

  public getAlmanac(worldSeed: string): AlmanacForecast {
    const exactKnown = this.divinationExpiryDay !== null && this.dayCount <= this.divinationExpiryDay;
    const season = this.getSeason();
    const nextSlots: AlmanacForecast['hourlySlots'] = [];
    for (let offset = 0; offset < 3; offset++) {
      const d = this.dayCount + offset;
      const s = SEASONS[Math.floor(((d - 1) % 24) / 6)].id;
      const c = this.computeScheduledCelestial(d, worldSeed);
      const w: WeatherId = s === 'FROST_VEIL' ? 'SNOW_BLIZZARD' : s === 'ASH_FALL' ? 'ASH_STORM' : offset === 1 ? 'ROLLING_FOG' : 'CLEAR';
      nextSlots.push({ day: d, season: s, celestial: c, weather: w });
    }
    const rumorText = exactKnown
      ? `Divination active until Day ${this.divinationExpiryDay}. Exact moon shifts unveiled.`
      : `Days ${this.dayCount}–${this.dayCount + 3} (${season.label}): High chance of ${CELESTIAL_META[nextSlots[1].celestial].label} or ${CELESTIAL_META[nextSlots[2].celestial].label}. Dark Sun rumored near Day ${Math.ceil(this.dayCount / 6) * 6}.`;
    return {
      windowLabel: `Day ${this.dayCount} · ${season.label}`,
      exactKnown,
      rumorText,
      hourlySlots: exactKnown ? nextSlots : [],
    };
  }
}
