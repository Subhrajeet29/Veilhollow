import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActiveRunRecord,
  DIFFICULTY_META,
  DifficultyMode,
  ProfileDatabase,
  createDefaultProfile,
  createEmptyRun,
  loadProfileDatabase,
  parseWorldSeedString,
  saveProfileDatabase,
} from './game/database';
import {
  ActiveBoxModal,
  DefeatCause,
  FishingPhase,
  GameMode,
  GameUiState,
  GraphicsQuality,
  INITIAL_FISHING_STATE,
  InteractType,
  SettingsState,
  createInitialGameState,
  getWardenThreatLevel,
  isGateUnlocked,
  loadSettings,
  saveSettings,
} from './game/gameState';
import {
  CAIRN_SITES,
  CAMPFIRES,
  FISH_TABLE,
  HUNTING_TOOLS,
  LORE_NOTES,
  MEDICINE_META,
  MedicineKind,
  RELICS,
  RESONANCE_BELLS,
  SHARDS,
  WATER_SPRINGS,
  WORLD_CONSTANTS,
  WORLD_HERBS,
  getCompletionPercent,
  sampleWalkableHeight,
} from './game/worldData';
import {
  AlchemyResult,
  ForgeRecipe,
  ITEMS_CATALOG,
} from './game/catalogs/items';
import { RitualDef } from './game/catalogs/rituals';
import {
  LEVELS_CATALOG,
  MAJOR_NPCS,
  MajorNpcDef,
  NpcDialogueChoice,
  PRISONERS_CATALOG,
} from './game/catalogs/worldContent';
import { composeEnding } from './game/catalogs/loomOfConsequences';
import { WorldClimateEngine } from './game/worldClimate';
import { MistWeaverDirector } from './game/mistWeaverDirector';
import { AmbientAudioEngine } from './game/ambientAudio';
import { HudSnapshot, VeilhollowEngine } from './engine/veilhollowEngine';
import { TitleOverlay } from './components/TitleOverlay';
import { GameHud } from './components/GameHud';
import {
  CaughtOverlay,
  CodexOverlay,
  LoreOverlay,
  PauseOverlay,
  RelicDiscoveryOverlay,
  VictoryOverlay,
} from './components/Overlays';
import { FishingOverlay, PackOverlay } from './components/ActivityOverlays';
import { WorldMapOverlay } from './components/WorldMapOverlay';
import {
  AlmanacOverlay,
  FluteOverlay,
  ForgeAlchemyOverlay,
  MiniBoxOverlay,
  NpcDialogueOverlay,
  RitualGrimoireOverlay,
} from './components/ExpansionOverlays';

function addInventory(inv: Record<string, number>, itemId: string, count = 1): Record<string, number> {
  const next = { ...inv };
  next[itemId] = Math.max(0, (next[itemId] ?? 0) + count);
  if (next[itemId] === 0) delete next[itemId];
  return next;
}

export function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<VeilhollowEngine | null>(null);
  const audioRef = useRef<AmbientAudioEngine | null>(null);
  const climateRef = useRef(new WorldClimateEngine());
  const directorRef = useRef(new MistWeaverDirector());
  const bannerTimerRef = useRef<number | null>(null);
  const captionTimerRef = useRef<number | null>(null);
  const fishingWaitRef = useRef<number | null>(null);
  const fishingOscRef = useRef<number | null>(null);
  const fishingDirRef = useRef(1);
  const fishingBiteElapsedRef = useRef(0);
  const keysRef = useRef(new Set<string>());
  const lookDragRef = useRef<{ active: boolean; pointerId: number | null; lastX: number; lastY: number }>({
    active: false,
    pointerId: null,
    lastX: 0,
    lastY: 0,
  });
  const persistTickRef = useRef(0);
  const spoilTickRef = useRef(0);

  const [db, setDb] = useState<ProfileDatabase>(() => loadProfileDatabase());
  const dbRef = useRef(db);
  dbRef.current = db;

  const [state, setState] = useState<GameUiState>(() => {
    const initialDb = loadProfileDatabase();
    const profile = initialDb.profiles.find((p) => p.id === initialDb.activeProfileId) ?? initialDb.profiles[0];
    const run = initialDb.runs[profile.id] ?? createEmptyRun(profile.id);
    climateRef.current.dayCount = run.dayCount || 1;
    climateRef.current.dayTimeFraction = run.dayTimeFraction || 0.72;
    climateRef.current.activeCelestial = (run.activeCelestial as any) || 'CALM_NIGHT';
    climateRef.current.divinationExpiryDay = run.divinationExpiryDay;
    const settings = loadSettings();
    return createInitialGameState(settings, run.hasProgress, profile, run);
  });

  const stateRef = useRef(state);
  stateRef.current = state;

  const showBanner = useCallback((text: string, durationMs = 3400) => {
    if (bannerTimerRef.current !== null) window.clearTimeout(bannerTimerRef.current);
    setState((prev) => ({ ...prev, statusBanner: text }));
    bannerTimerRef.current = window.setTimeout(() => {
      setState((prev) => (prev.statusBanner === text ? { ...prev, statusBanner: null } : prev));
    }, durationMs);
  }, []);

  const showCaption = useCallback((text: string, durationMs = 3200) => {
    if (!text) return;
    if (captionTimerRef.current !== null) window.clearTimeout(captionTimerRef.current);
    setState((prev) => ({ ...prev, audioCaption: text }));
    captionTimerRef.current = window.setTimeout(() => {
      setState((prev) => (prev.audioCaption === text ? { ...prev, audioCaption: null } : prev));
    }, durationMs);
  }, []);

  const stopFishingTimers = useCallback(() => {
    if (fishingWaitRef.current !== null) {
      window.clearTimeout(fishingWaitRef.current);
      fishingWaitRef.current = null;
    }
    if (fishingOscRef.current !== null) {
      window.clearInterval(fishingOscRef.current);
      fishingOscRef.current = null;
    }
  }, []);

  const persistNow = useCallback((next: GameUiState, nextDbOverride?: ProfileDatabase) => {
    const p = engineRef.current?.getPlayerSnapshot() ?? next.player;
    const climate = climateRef.current;
    const syncedRun: ActiveRunRecord = {
      ...next.run,
      currentLevel: next.levelId,
      playerX: p.x,
      playerZ: p.z,
      playerYaw: p.yaw,
      elapsedSeconds: next.elapsedSeconds,
      health: next.health,
      hunger: next.hunger,
      hydration: next.hydration,
      stamina: next.stamina,
      dread: next.dread,
      temperature: next.temperature,
      lanternOn: next.lanternOn,
      lanternFuel: next.lanternFuel,
      relicIds: next.discoveredRelicIds,
      shardIds: next.discoveredShardIds,
      loreIds: next.discoveredLoreIds,
      fadedWallIds: next.fadedWallIds,
      switchIds: next.activatedSwitchIds,
      toolIds: next.collectedToolIds,
      herbIds: next.collectedHerbIds,
      cairnIds: next.stackedCairnIds,
      ossuaryOpened: next.ossuaryOpened,
      clockworkSolved: next.clockworkSolved,
      completed: next.gameCompleted,
      animalsHunted: next.animalsHunted,
      fishCaught: next.fishCaught,
      bellsRung: next.bellsRungCount,
      dayCount: climate.dayCount,
      dayTimeFraction: climate.dayTimeFraction,
      activeCelestial: climate.activeCelestial,
      divinationExpiryDay: climate.divinationExpiryDay,
      inventory: {
        ...next.run.inventory,
        item_poultice: next.poulticeCount,
        item_tonic: next.tonicCount,
        item_salve: next.salveCount,
        item_raw_meat: next.rawFoodCount,
      },
      hasProgress: true,
    };

    const baseDb = nextDbOverride ?? dbRef.current;
    const updatedDb: ProfileDatabase = {
      ...baseDb,
      runs: { ...baseDb.runs, [next.activeProfile.id]: syncedRun },
      profiles: baseDb.profiles.map((pr) =>
        pr.id === next.activeProfile.id ? { ...next.activeProfile, totalPlaytimeSec: syncedRun.elapsedSeconds } : pr,
      ),
    };
    dbRef.current = updatedDb;
    setDb(updatedDb);
    saveProfileDatabase(updatedDb);
  }, []);

  const isModalOpen = useCallback((s: GameUiState) => {
    return (
      s.activeRelicOverlay !== null ||
      s.activeLoreOverlay !== null ||
      s.activeNpc !== null ||
      s.activeBox !== null ||
      s.activeOverlay !== 'NONE' ||
      s.showCodex ||
      s.showPack ||
      s.showMap ||
      s.fishing.phase !== FishingPhase.IDLE
    );
  }, []);

  const triggerEnding = useCallback(
    (exitId: string) => {
      const s = stateRef.current;
      const ending = composeEnding(s.run, dbRef.current, exitId);
      audioRef.current?.playVictorySwell();

      const existing = dbRef.current.endingsRegistry[ending.endingHash];
      const nextRegistry = {
        ...dbRef.current.endingsRegistry,
        [ending.endingHash]: {
          endingHash: ending.endingHash,
          endingId: ending.endingId,
          title: ending.title,
          oathId: s.run.oathBroken ? 'oathbreaker' : (s.run.activeOathId ?? 'none'),
          exitId,
          timesCompleted: (existing?.timesCompleted ?? 0) + 1,
          firstUnlockedAt: existing?.firstUnlockedAt ?? Date.now(),
          defiedAgainBadge: (existing?.timesCompleted ?? 0) >= 1,
        },
      };
      const nextHistory = [
        ...dbRef.current.loopHistory,
        {
          id: `loop_${Date.now()}`,
          profileId: s.activeProfile.id,
          loopNumber: s.run.loopNumber,
          endingHash: ending.endingHash,
          endingId: ending.endingId,
          endingTitle: ending.title,
          oathId: s.run.oathBroken ? 'oathbreaker' : (s.run.activeOathId ?? 'none'),
          exitId,
          difficulty: s.activeProfile.difficulty,
          weaponUsed: s.run.equippedWeaponId,
          levelsCleared: [s.levelId],
          bossesSlain: [...s.run.causality.bossesSlain],
          timestamp: Date.now(),
        },
      ];
      const updatedDb: ProfileDatabase = {
        ...dbRef.current,
        endingsRegistry: nextRegistry,
        loopHistory: nextHistory,
      };
      setState((prev) => {
        const next: GameUiState = {
          ...prev,
          mode: GameMode.VICTORY,
          gameCompleted: true,
          composedEnding: ending,
          activeProfile: { ...prev.activeProfile, loopsCompleted: prev.activeProfile.loopsCompleted + 1 },
        };
        persistNow(next, updatedDb);
        return next;
      });
    },
    [persistNow],
  );

  const handleDefeat = useCallback(
    (cause: DefeatCause) => {
      stopFishingTimers();
      audioRef.current?.playHorrorSting();
      setState((prev) => {
        if (prev.mode !== GameMode.PLAYING) return prev;
        let nextDb = dbRef.current;
        let nextProfile = prev.activeProfile;
        if (prev.activeProfile.ironLantern) {
          nextProfile = { ...prev.activeProfile, sealed: true };
          nextDb = {
            ...nextDb,
            profiles: nextDb.profiles.map((p) => (p.id === prev.activeProfile.id ? nextProfile : p)),
            heirlooms: [
              ...nextDb.heirlooms,
              {
                id: `heir_${Date.now()}`,
                fromProfileName: prev.activeProfile.name,
                levelId: prev.levelId,
                x: Math.round(prev.player.x),
                z: Math.round(prev.player.z),
                weaponId: prev.run.equippedWeaponId,
                note: `Fallen to ${cause} on Loop ${prev.run.loopNumber}.`,
                timestamp: Date.now(),
              },
            ],
          };
        }
        const next: GameUiState = {
          ...prev,
          activeProfile: nextProfile,
          mode: GameMode.CAUGHT,
          defeatCause: cause,
          health: 0,
          hurtFlash: 1,
          fishing: { ...INITIAL_FISHING_STATE },
        };
        persistNow(next, nextDb);
        return next;
      });
    },
    [persistNow, stopFishingTimers],
  );

  // Initialize Three.js engine & audio engine
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const audio = new AmbientAudioEngine();
    audio.setMuted(!stateRef.current.settings.audioEnabled);
    audioRef.current = audio;

    const engine = new VeilhollowEngine(mount, {
      onHudSnapshot: (snap: HudSnapshot) => {
        setState((prev) => {
          if (prev.mode !== GameMode.PLAYING) return prev;
          return {
            ...prev,
            player: snap.player,
            interactPrompt: snap.interactPrompt,
            beaconCooldownFraction: snap.beaconCooldownFraction,
            zoneName: snap.zoneName,
            isSprinting: snap.isSprinting,
            inWater: snap.inWater,
            inShadow: snap.inShadow,
            piranhaAlert: snap.piranhaAlert,
            piranhaThreatLevel: snap.piranhaThreatLevel,
            visibleAnimals: snap.visibleAnimals,
            enemyDots: snap.enemyDots,
            npcDots: snap.npcDots,
            boxDots: snap.boxDots,
            exitDots: snap.exitDots,
            wardenActive: snap.wardenActive,
            wardenX: snap.wardenX,
            wardenZ: snap.wardenZ,
            wardenDistance: snap.wardenDistance,
            wardenStunned: snap.wardenStunned,
            threatArcAngle: snap.threatArcAngle,
            lockedTargetName: snap.lockedTargetName,
            astralActive: snap.astralActive,
            astralTimeLeft: snap.astralTimeLeft,
            bossHp: snap.bossHp,
            bossMaxHp: snap.bossMaxHp,
            bossName: snap.bossName,
            mistWashAlpha: snap.mistWashAlpha,
          };
        });
      },
      onWardenAwakened: () => {
        audioRef.current?.playHorrorSting();
        showBanner('The Hollow Warden has awakened! Use Echo Pulse (F) or Bells to parry/repel it.', 4600);
      },
      onWardenCatch: () => handleDefeat(DefeatCause.WARDEN),
      onPiranhaBite: (damage, inDeepWater) => {
        audioRef.current?.playPiranhaBite();
        const dmgMult = DIFFICULTY_META[stateRef.current.activeProfile.difficulty].dmgMult;
        const scaled = damage * dmgMult;
        setState((prev) => {
          if (prev.mode !== GameMode.PLAYING) return prev;
          const nextHp = Math.max(0, prev.health - scaled);
          if (nextHp <= 0) {
            window.setTimeout(() => handleDefeat(DefeatCause.PIRANHAS), 0);
          }
          return { ...prev, health: nextHp, hurtFlash: inDeepWater ? 0.9 : 0.65 };
        });
      },
      onEnemyHitPlayer: (damage, sourceName, scarChance) => {
        audioRef.current?.playHorrorSting();
        const dmgMult = DIFFICULTY_META[stateRef.current.activeProfile.difficulty].dmgMult;
        const scaled = Math.round(damage * dmgMult);
        setState((prev) => {
          if (prev.mode !== GameMode.PLAYING) return prev;
          const nextHp = Math.max(0, prev.health - scaled);
          const nextScars =
            scarChance && !prev.run.scars.includes(scarChance) && Math.random() < 0.3
              ? [...prev.run.scars, scarChance]
              : prev.run.scars;
          if (nextHp <= 0) {
            window.setTimeout(() => handleDefeat(DefeatCause.MONSTER), 0);
          }
          return {
            ...prev,
            health: nextHp,
            dread: Math.min(100, prev.dread + 6),
            hurtFlash: 0.85,
            run: { ...prev.run, scars: nextScars },
          };
        });
        showBanner(`${sourceName} struck you (-${scaled} HP)!`, 1800);
      },
      onEnemyDefeated: (enemyKind, name, isBoss, isMiniBoss) => {
        audioRef.current?.playShardChime();
        if (isBoss) directorRef.current.notifyBossVictory();
        setState((prev) => {
          const dropId = isBoss ? 'mat_warden_antler' : enemyKind === 'MIMIC_CHEST' ? 'mat_mimic_hinge' : 'mat_ossuary_ash';
          const nextCausality = {
            ...prev.run.causality,
            zeroKillsRun: false,
            bossesSlain: isBoss ? Array.from(new Set([...prev.run.causality.bossesSlain, name])) : prev.run.causality.bossesSlain,
            miniBossesSlain: isMiniBoss ? Array.from(new Set([...prev.run.causality.miniBossesSlain, name])) : prev.run.causality.miniBossesSlain,
          };
          const next: GameUiState = {
            ...prev,
            run: {
              ...prev.run,
              enlightenment: prev.run.enlightenment + (isBoss ? 20 : 4),
              inventory: addInventory(prev.run.inventory, dropId, 1),
              causality: nextCausality,
            },
          };
          persistNow(next);
          return next;
        });
        showBanner(isBoss ? `Vanquished ${name}! Aurora Relief Window opens.` : `Defeated ${name}!`, isBoss ? 4400 : 2200);
      },
      onSwitchActivated: (switchId, order, allSolved) => {
        audioRef.current?.playSwitchTone(order);
        if (allSolved) audioRef.current?.playStoneGrind(2.2);
        setState((prev) => {
          if (prev.activatedSwitchIds.includes(switchId)) return prev;
          const next: GameUiState = {
            ...prev,
            activatedSwitchIds: [...prev.activatedSwitchIds, switchId],
            clockworkSolved: prev.clockworkSolved || allSolved,
          };
          persistNow(next);
          return next;
        });
        showBanner(allSolved ? 'Clockwork Spire aligned! Hidden stele & shard unlocked.' : `Observatory Plate ${order}/3 harmonized.`);
      },
      onIllusoryWallFaded: (wallId) => {
        setState((prev) => {
          if (prev.fadedWallIds.includes(wallId)) return prev;
          const next = { ...prev, fadedWallIds: [...prev.fadedWallIds, wallId] };
          persistNow(next);
          return next;
        });
      },
      onFootstep: (inWater) => {
        if (inWater) audioRef.current?.playWaterSplash();
        else audioRef.current?.playFootstep();
      },
      onImpSteal: () => {
        audioRef.current?.playMimicScream();
        showBanner('A Mist-Imp snatched a shiny trinket! Strike it to recover!', 2800);
      },
      onMimicAmbush: (boxId) => {
        audioRef.current?.playMimicScream();
        setState((prev) => ({
          ...prev,
          dread: Math.min(100, prev.dread + 14),
          activeBox: { id: boxId, kind: 'MIMIC', levelId: prev.levelId, title: 'Breathing Chest Mimic' },
        }));
      },
      onAstralSnapBack: (timedOut) => {
        if (timedOut) {
          audioRef.current?.playHorrorSting();
          setState((prev) => ({
            ...prev,
            health: Math.max(5, prev.health - 35),
            dread: Math.min(100, prev.dread + 20),
            run: {
              ...prev.run,
              scars: prev.run.scars.includes('scar_torn_soul') ? prev.run.scars : [...prev.run.scars, 'scar_torn_soul'],
            },
          }));
          showBanner('Tether snapped! -35 HP & Torn-Soul Scar inflicted!', 4000);
        } else {
          showBanner('Returned to your mortal body.', 1800);
        }
      },
      onBellShot: (bellId) => {
        audioRef.current?.playBellResonance();
        const bell = RESONANCE_BELLS.find((b) => b.id === bellId);
        if (bell) engineRef.current?.repelWardenFromBell(bell.x, bell.z);
        showBanner('Your arrow rang a distant Resonance Bell!', 2200);
      },
      onArrowHitAnimal: () => {
        audioRef.current?.playArrowHit();
        setState((prev) => ({ ...prev, rawFoodCount: prev.rawFoodCount + 1, animalsHunted: prev.animalsHunted + 1 }));
        showBanner('Arrow struck game! (+1 Raw Meat)', 2200);
      },
      onLevelSwapReady: (targetLevel) => {
        audioRef.current?.playLevelTransition();
        const lvl = LEVELS_CATALOG.find((l) => l.id === targetLevel) ?? LEVELS_CATALOG[0];
        setState((prev) => {
          const triggerAftermath = prev.levelId !== targetLevel && prev.run.causality.bossesSlain.length > 0;
          const nextTrial = lvl.waitingTrial
            ? {
                title: lvl.waitingTrial.title,
                rule: lvl.waitingTrial.rule,
                timeLeft: lvl.waitingTrial.durationSec,
                totalSec: lvl.waitingTrial.durationSec,
                fallbackLevel: lvl.waitingTrial.fallbackLevel,
              }
            : null;
          const next: GameUiState = {
            ...prev,
            levelId: targetLevel,
            waitingTrial: nextTrial,
            run: {
              ...prev.run,
              currentLevel: targetLevel,
              causality: triggerAftermath
                ? {
                    ...prev.run.causality,
                    aftermathTriggered: Array.from(new Set([...prev.run.causality.aftermathTriggered, `aftermath_l${prev.levelId}`])),
                  }
                : prev.run.causality,
            },
          };
          persistNow(next);
          return next;
        });
        showBanner(`Entered Level ${targetLevel}: ${lvl.name} — ${lvl.subtitle}`, 4200);
      },
      onParrySuccess: (enemyName) => {
        audioRef.current?.playParryClang();
        showBanner(`PERFECT PARRY on ${enemyName}!`, 2200);
      },
    });

    engine.setGraphicsQuality(stateRef.current.settings.graphicsQuality);
    engine.teleportTo(stateRef.current.player.x, stateRef.current.player.z, stateRef.current.player.yaw);
    engine.setCinematicTitleMode(true);
    engineRef.current = engine;

    const ro = new ResizeObserver(() => engine.resize());
    ro.observe(mount);
    return () => {
      ro.disconnect();
      stopFishingTimers();
      if (bannerTimerRef.current !== null) window.clearTimeout(bannerTimerRef.current);
      if (captionTimerRef.current !== null) window.clearTimeout(captionTimerRef.current);
      engine.dispose();
      engineRef.current = null;
      audio.stop();
      audioRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Push world state & atmosphere into engine and audio
  useEffect(() => {
    const engine = engineRef.current;
    if (engine) {
      engine.setCinematicTitleMode(state.mode === GameMode.TITLE);
      engine.setSimulationFrozen(state.mode !== GameMode.PLAYING || isModalOpen(state));
      engine.setGraphicsQuality(state.settings.graphicsQuality);
      const maskDef = state.run.equippedMaskId ? ITEMS_CATALOG[state.run.equippedMaskId] : null;
      const armorDef = state.run.equippedArmorId ? ITEMS_CATALOG[state.run.equippedArmorId] : null;
      engine.setAtmosphereState({
        lanternOn: state.lanternOn && state.lanternFuel > 0,
        lanternLensId: state.run.lanternLensId,
        dread: state.dread,
        celestialId: state.celestialId,
        directorFogSurge: directorRef.current.fogSurgeFactor,
        activePetId: state.run.activePetId,
        disguiseFaction: maskDef?.disguiseFaction ?? armorDef?.disguiseFaction ?? null,
      });
      engine.syncWorldState({
        currentLevel: state.levelId,
        relicIds: state.discoveredRelicIds,
        shardIds: state.discoveredShardIds,
        loreIds: state.discoveredLoreIds,
        fadedWallIds: state.fadedWallIds,
        switchIds: state.activatedSwitchIds,
        toolIds: state.collectedToolIds,
        herbIds: state.collectedHerbIds,
        cairnIds: state.stackedCairnIds,
        openedBoxIds: state.run.openedBoxIds,
        rescuedPrisonerIds: state.run.rescuedPrisonerIds,
        ossuaryOpened: state.ossuaryOpened,
        clockworkSolved: state.clockworkSolved,
        gateUnlocked: state.gateUnlocked,
        wardActive: state.piranhaWardSeconds > 0,
      });
    }
    const audio = audioRef.current;
    if (audio) {
      audio.setMuted(!state.settings.audioEnabled);
      audio.setProgress(state.discoveredRelicIds.length / RELICS.length);
      audio.setHorrorThreat(Math.max(getWardenThreatLevel(state), state.piranhaThreatLevel * 0.6));
      audio.setWindCut(directorRef.current.windMutedFactor);
    }
  }, [state, isModalOpen]);

  // Core simulation tick (250ms): Survival, Climate, Director AI, Dread, Strict 3-Cure UI, Spoilage, Trials
  useEffect(() => {
    const id = window.setInterval(() => {
      const s = stateRef.current;
      if (s.mode !== GameMode.PLAYING || isModalOpen(s)) return;
      const dt = 0.25;
      const diff = DIFFICULTY_META[s.activeProfile.difficulty];

      const climRes = climateRef.current.step(dt, s.run.worldSeed);
      const season = climateRef.current.getSeason();
      const ambTemp = climateRef.current.getAmbientTemperature();
      const dirAct = directorRef.current.step(dt, s.dread, s.wardenActive, s.bossMaxHp > 0);
      if (dirAct.type === 'DECOY_FOOTSTEP') {
        audioRef.current?.playSpatialFootstep(dirAct.pan);
        showCaption(dirAct.caption);
      } else if (dirAct.type === 'WHISPER') {
        audioRef.current?.playSpatialWhisper(dirAct.pan);
        showCaption(dirAct.caption);
      } else if (dirAct.type === 'DISTANT_BELL') {
        audioRef.current?.playBellResonance(dirAct.pan);
        showCaption(dirAct.caption);
      } else if (dirAct.type === 'WIND_CUTOFF' || dirAct.type === 'FOG_SURGE') {
        showCaption(dirAct.caption);
      }

      if (climRes.celestialChanged) {
        showBanner(`The sky shifts — ${climRes.newCelestial.replace('_', ' ')} rises.`, 4000);
      }

      // Food spoilage every 30s if raw meat sits in pack
      spoilTickRef.current += dt;
      const shouldSpoil = spoilTickRef.current >= 45;
      if (shouldSpoil) spoilTickRef.current = 0;

      setState((prev) => {
        if (prev.mode !== GameMode.PLAYING || isModalOpen(prev)) return prev;
        const sprintMult = prev.isSprinting ? 1.5 : 1.0;
        const nextHunger = Math.max(0, prev.hunger - 0.52 * sprintMult * diff.vitalsMult * dt);
        const nextHydration = Math.max(0, prev.hydration - 0.66 * sprintMult * diff.vitalsMult * dt);
        const nextStamina = prev.isSprinting
          ? Math.max(0, prev.stamina - 16 * dt)
          : Math.min(100, prev.stamina + 18 * dt);

        // Lantern burn & Dread
        const nextFuel = prev.lanternOn ? Math.max(0, prev.lanternFuel - 0.55 * dt) : prev.lanternFuel;
        const lightLit = prev.lanternOn && nextFuel > 0;
        const nextDread = Math.max(
          0,
          Math.min(100, prev.dread + (lightLit ? -0.35 : 0.85 * diff.dreadMult) * dt),
        );

        // Temperature & Wetness
        const nextTemp = prev.temperature + (ambTemp + (lightLit ? 12 : -8) - prev.temperature) * 0.08 * dt;
        const nextWet = prev.inWater ? Math.min(100, prev.run.wetness + 12 * dt) : Math.max(0, prev.run.wetness - 3 * dt);
        const nextRust = nextWet > 35 ? Math.min(100, prev.run.bladeRust + 0.6 * dt) : prev.run.bladeRust;

        let nextHp = prev.health;
        if (nextHunger <= 0) nextHp -= 3.2 * dt;
        if (nextHydration <= 0) nextHp -= 3.6 * dt;
        if (nextTemp < 14) nextHp -= 2.2 * dt;
        if (nextHunger > 65 && nextHydration > 65 && !prev.piranhaAlert && nextHp < 100) {
          nextHp = Math.min(100, nextHp + 1.4 * dt);
        }

        // Strict 3-Cure Unreliable UI Rule:
        // Cure #3 = 45s in BRIGHT_SUN zenith
        let nextSunCure = prev.sunZenithCureProgress;
        let nextUnreliable = prev.unreliableActive || nextDread >= 75;
        let nextAilments = prev.run.ailments;
        if (nextUnreliable && climateRef.current.activeCelestial === 'BRIGHT_SUN') {
          nextSunCure += dt;
          if (nextSunCure >= 45) {
            nextUnreliable = false;
            nextSunCure = 0;
            nextAilments = nextAilments.filter((a) => a !== 'COMPASS_MADNESS');
          }
        } else {
          nextSunCure = Math.max(0, nextSunCure - dt * 0.5);
        }

        // Waiting-Path Trial Timer + Fall-Back Penalty
        let nextTrial = prev.waitingTrial;
        if (nextTrial) {
          const left = nextTrial.timeLeft - dt;
          if (left <= 0) {
            audioRef.current?.playFallbackReject();
            engineRef.current?.startMistTransitionToLevel(nextTrial.fallbackLevel);
            nextTrial = null;
          } else {
            nextTrial = { ...nextTrial, timeLeft: left };
          }
        }

        // Spoilage -> Rotten Bait
        let nextRaw = prev.rawFoodCount;
        let nextInv = prev.run.inventory;
        let nextRotten = prev.run.causality.itemsRotten;
        if (shouldSpoil && nextRaw > 2) {
          nextRaw -= 1;
          nextInv = addInventory(nextInv, 'item_rotten_bait', 1);
          nextRotten += 1;
        }

        const next: GameUiState = {
          ...prev,
          hunger: nextHunger,
          hydration: nextHydration,
          stamina: nextStamina,
          dread: nextDread,
          temperature: nextTemp,
          lanternFuel: nextFuel,
          lanternOn: nextFuel > 0 ? prev.lanternOn : false,
          health: Math.max(0, nextHp),
          rawFoodCount: nextRaw,
          unreliableActive: nextUnreliable,
          sunZenithCureProgress: nextSunCure,
          waitingTrial: nextTrial,
          piranhaWardSeconds: Math.max(0, prev.piranhaWardSeconds - dt),
          hurtFlash: Math.max(0, prev.hurtFlash - 0.14),
          elapsedSeconds: prev.elapsedSeconds + dt,
          dayCount: climateRef.current.dayCount,
          seasonLabel: season.label,
          seasonSymbol: season.symbol,
          celestialId: climateRef.current.activeCelestial,
          weatherId: climateRef.current.activeWeather,
          run: {
            ...prev.run,
            wetness: nextWet,
            bladeRust: nextRust,
            ailments: nextAilments,
            inventory: nextInv,
            causality: { ...prev.run.causality, itemsRotten: nextRotten },
          },
        };

        if (nextHp <= 0) {
          window.setTimeout(() => handleDefeat(nextTemp < 14 ? DefeatCause.FREEZE : nextHunger <= 0 ? DefeatCause.STARVATION : DefeatCause.DEHYDRATION), 0);
        }

        persistTickRef.current++;
        if (persistTickRef.current >= 28) {
          persistTickRef.current = 0;
          persistNow(next);
        }
        return next;
      });
    }, 250);
    return () => window.clearInterval(id);
  }, [handleDefeat, isModalOpen, persistNow, showBanner, showCaption]);

  // === Profile & Game Start ===
  const startNewGame = useCallback(
    (seedOverride?: string) => {
      audioRef.current?.start();
      stopFishingTimers();
      const profile = stateRef.current.activeProfile;
      const prevRun = dbRef.current.runs[profile.id];
      const nextLoop = (prevRun?.completed ? (prevRun.loopNumber ?? 1) + 1 : 1);
      const seed = parseWorldSeedString(seedOverride || prevRun?.worldSeed || 'VEIL-0418');
      const freshRun = createEmptyRun(profile.id, seed, nextLoop);
      const unsealedProfile = { ...profile, sealed: false };
      climateRef.current.dayCount = 1;
      climateRef.current.activeCelestial = 'CALM_NIGHT';
      const fresh = createInitialGameState(stateRef.current.settings, false, unsealedProfile, freshRun);
      fresh.mode = GameMode.PLAYING;
      engineRef.current?.resetWardenAwayFromPlayer(true);
      engineRef.current?.resetWildlife();
      engineRef.current?.teleportTo(WORLD_CONSTANTS.SPAWN_X, WORLD_CONSTANTS.SPAWN_Z, WORLD_CONSTANTS.SPAWN_YAW);
      setState(fresh);
      persistNow(fresh);
      showBanner(`Loop ${nextLoop} begins under seed ${seed}. Follow the warm lanterns!`, 4200);
    },
    [persistNow, showBanner, stopFishingTimers],
  );

  const continueGame = useCallback(() => {
    audioRef.current?.start();
    setState((prev) => ({ ...prev, mode: GameMode.PLAYING }));
  }, []);

  const selectProfile = useCallback((profileId: string) => {
    const profile = dbRef.current.profiles.find((p) => p.id === profileId);
    if (!profile) return;
    const run = dbRef.current.runs[profileId] ?? createEmptyRun(profileId);
    const updatedDb = { ...dbRef.current, activeProfileId: profileId };
    dbRef.current = updatedDb;
    setDb(updatedDb);
    saveProfileDatabase(updatedDb);
    setState(createInitialGameState(stateRef.current.settings, run.hasProgress, profile, run));
    engineRef.current?.teleportTo(run.playerX || WORLD_CONSTANTS.SPAWN_X, run.playerZ || WORLD_CONSTANTS.SPAWN_Z, run.playerYaw || WORLD_CONSTANTS.SPAWN_YAW);
  }, []);

  const createProfile = useCallback(
    (name: string, difficulty: DifficultyMode, ironLantern: boolean, seed: string) => {
      const profile = createDefaultProfile(name, difficulty, ironLantern);
      const run = createEmptyRun(profile.id, parseWorldSeedString(seed), 1);
      const updatedDb: ProfileDatabase = {
        ...dbRef.current,
        activeProfileId: profile.id,
        profiles: [...dbRef.current.profiles, profile],
        runs: { ...dbRef.current.runs, [profile.id]: run },
      };
      dbRef.current = updatedDb;
      setDb(updatedDb);
      saveProfileDatabase(updatedDb);
      setState(createInitialGameState(stateRef.current.settings, false, profile, run));
    },
    [],
  );

  // === Combat, Lantern, Stealth, Astral, Flute Actions ===
  const triggerBeacon = useCallback(() => {
    if (stateRef.current.mode !== GameMode.PLAYING || isModalOpen(stateRef.current)) return;
    const res = engineRef.current?.triggerEchoPulse();
    if (!res?.success) return;
    audioRef.current?.playBeaconPulse();
    if (res.parried) {
      audioRef.current?.playParryClang();
      showBanner('Echo Pulse PARRIED the incoming strike!', 2400);
    } else if (res.stunnedWarden) {
      showBanner('Echo Pulse stunned the Hollow Warden!', 2600);
    } else if (res.fadedWalls > 0) {
      showBanner('The illusion shatters before your light!', 3200);
    } else if (res.scatteredPiranhas > 0) {
      showBanner(`Scattered ${res.scatteredPiranhas} piranhas!`, 2200);
    }
  }, [isModalOpen, showBanner]);

  const toggleLantern = useCallback(() => {
    setState((prev) => {
      if (!prev.lanternOn && prev.lanternFuel <= 0) {
        if ((prev.run.inventory.item_lantern_oil ?? 0) > 0) {
          audioRef.current?.playLanternToggle(true);
          return {
            ...prev,
            lanternOn: true,
            lanternFuel: 60,
            run: { ...prev.run, inventory: addInventory(prev.run.inventory, 'item_lantern_oil', -1) },
          };
        }
        showBanner('Out of Lantern Oil! Craft or forage more oil.', 2400);
        return prev;
      }
      audioRef.current?.playLanternToggle(!prev.lanternOn);
      return { ...prev, lanternOn: !prev.lanternOn };
    });
  }, [showBanner]);

  const performAttack = useCallback(() => {
    const s = stateRef.current;
    if (s.mode !== GameMode.PLAYING || isModalOpen(s)) return;
    const wpn = ITEMS_CATALOG[s.run.equippedWeaponId];
    const rustPenalty = s.run.bladeRust > 50 ? 0.72 : 1.0;
    const dmg = Math.round((wpn?.damage ?? 18) * rustPenalty);
    audioRef.current?.playSlash();
    const res = engineRef.current?.performMeleeAttack(dmg, wpn?.range ?? 4.0);
    if (res?.hit) {
      showBanner(res.parried ? `PARRY! Struck ${res.targetName}` : `Hit ${res.targetName} (${dmg})`, 1400);
    }
  }, [isModalOpen, showBanner]);

  const performShoot = useCallback(() => {
    const s = stateRef.current;
    if (s.mode !== GameMode.PLAYING || isModalOpen(s)) return;
    audioRef.current?.playBowRelease();
    const hasEmber = (s.run.inventory.item_arrow_ember ?? 0) > 0;
    const hasWood = (s.run.inventory.item_arrow_wood ?? 0) > 0;
    const kind = hasEmber ? 'ARROW_EMBER' : hasWood ? 'ARROW_WOOD' : 'PEBBLE';
    const dmg = kind === 'ARROW_EMBER' ? 42 : kind === 'ARROW_WOOD' ? 28 : 8;
    engineRef.current?.fireProjectile(kind, dmg);
    if (kind !== 'PEBBLE') {
      const invId = kind === 'ARROW_EMBER' ? 'item_arrow_ember' : 'item_arrow_wood';
      setState((prev) => ({ ...prev, run: { ...prev.run, inventory: addInventory(prev.run.inventory, invId, -1) } }));
    }
  }, [isModalOpen]);

  const performDodge = useCallback(() => {
    const s = stateRef.current;
    if (s.mode !== GameMode.PLAYING || isModalOpen(s) || s.stamina < 16) return;
    audioRef.current?.playDodge();
    engineRef.current?.dodgeDash();
    setState((prev) => ({ ...prev, stamina: Math.max(0, prev.stamina - 18) }));
  }, [isModalOpen]);

  const toggleAstral = useCallback(() => {
    const s = stateRef.current;
    if (s.mode !== GameMode.PLAYING || isModalOpen(s)) return;
    const unlocked = s.run.causality.ritualsPerformed.includes('rit_severed_shadow');
    if (!unlocked && !s.astralActive) {
      showBanner('Perform "Rite of the Severed Shadow" in the Grimoire (O) to unlock Astral Projection!', 3600);
      return;
    }
    const maxSec = s.run.ascendedScars.includes('scar_torn_soul') ? 36 : 18;
    engineRef.current?.toggleAstralProjection(maxSec);
  }, [isModalOpen, showBanner]);

  const placeFlare = useCallback(() => {
    const s = stateRef.current;
    if (s.mode !== GameMode.PLAYING || isModalOpen(s)) return;
    if ((s.run.inventory.item_ash_flare ?? 0) > 0) {
      engineRef.current?.placeTacticalObject('FLARE');
      setState((prev) => ({ ...prev, run: { ...prev.run, inventory: addInventory(prev.run.inventory, 'item_ash_flare', -1) } }));
      showBanner('Lit a Salt-Ash Flare safe-zone (12s)!', 2200);
    } else {
      engineRef.current?.placeTacticalObject('EMBER_SIGIL');
      showBanner('Placed an Ember Sigil trap!', 2000);
    }
  }, [isModalOpen, showBanner]);

  // === Fishing ===
  const startFishingCast = useCallback(() => {
    stopFishingTimers();
    const usingRod = stateRef.current.collectedToolIds.includes('tool_rod');
    audioRef.current?.playCastLine();
    setState((prev) => ({
      ...prev,
      fishing: { ...INITIAL_FISHING_STATE, phase: FishingPhase.WAITING_BITE, usingRod },
    }));
    const waitMs = usingRod ? 1050 + Math.random() * 650 : 1650 + Math.random() * 900;
    fishingWaitRef.current = window.setTimeout(() => {
      audioRef.current?.playFishBite();
      const halfSweet = usingRod ? 0.2 : 0.14;
      const center = 0.28 + Math.random() * 0.44;
      fishingDirRef.current = 1;
      fishingBiteElapsedRef.current = 0;
      setState((prev) => ({
        ...prev,
        fishing: { ...prev.fishing, phase: FishingPhase.BITE_WINDOW, markerPos: 0.08, sweetStart: center - halfSweet, sweetEnd: center + halfSweet },
      }));
      fishingOscRef.current = window.setInterval(() => {
        fishingBiteElapsedRef.current += 24;
        if (fishingBiteElapsedRef.current >= 6000) {
          stopFishingTimers();
          setState((prev) => ({ ...prev, fishing: { ...prev.fishing, phase: FishingPhase.MISSED } }));
          return;
        }
        const step = usingRod ? 0.022 : 0.032;
        setState((prev) => {
          let nextPos = prev.fishing.markerPos + fishingDirRef.current * step;
          if (nextPos >= 0.98) { nextPos = 0.98; fishingDirRef.current = -1; }
          else if (nextPos <= 0.02) { nextPos = 0.02; fishingDirRef.current = 1; }
          return { ...prev, fishing: { ...prev.fishing, markerPos: nextPos } };
        });
      }, 24);
    }, waitMs);
  }, [stopFishingTimers]);

  const hookFish = useCallback(() => {
    const f = stateRef.current.fishing;
    if (f.phase !== FishingPhase.BITE_WINDOW) return;
    stopFishingTimers();
    if (f.markerPos < f.sweetStart || f.markerPos > f.sweetEnd) {
      setState((prev) => ({ ...prev, fishing: { ...prev.fishing, phase: FishingPhase.MISSED } }));
      return;
    }
    audioRef.current?.playCatchFish();
    const troutChance = f.usingRod ? 0.32 : 0.16;
    const roll = Math.random();
    const caught = roll < troutChance ? FISH_TABLE[2] : roll < troutChance + 0.36 ? FISH_TABLE[1] : FISH_TABLE[0];
    const mult = f.usingRod ? 2 : 1;
    setState((prev) => {
      const next: GameUiState = {
        ...prev,
        hunger: Math.min(100, prev.hunger + caught.hungerGain * mult),
        health: Math.min(100, prev.health + caught.healthGain * mult),
        hydration: Math.min(100, prev.hydration + caught.waterGain * mult),
        fishCaught: prev.fishCaught + mult,
        rawFoodCount: prev.rawFoodCount + mult,
        run: { ...prev.run, inventory: addInventory(prev.run.inventory, 'mat_fish_oil', 1) },
        fishing: { ...prev.fishing, phase: FishingPhase.CAUGHT, lastCatch: caught },
      };
      persistNow(next);
      return next;
    });
  }, [persistNow, stopFishingTimers]);

  // === Interact Handler (Classic + Expansion Types) ===
  const handleInteract = useCallback(() => {
    const s = stateRef.current;
    if (s.mode !== GameMode.PLAYING || isModalOpen(s)) return;
    const prompt = s.interactPrompt;
    if (!prompt || !prompt.isReady) return;

    switch (prompt.type) {
      case InteractType.RELIC: {
        const relic = RELICS.find((r) => r.id === prompt.id);
        if (!relic || s.discoveredRelicIds.includes(relic.id)) return;
        audioRef.current?.playRelicChime();
        setState((prev) => {
          const nextRelics = [...prev.discoveredRelicIds, relic.id];
          const next: GameUiState = { ...prev, discoveredRelicIds: nextRelics, gateUnlocked: isGateUnlocked(nextRelics.length), activeRelicOverlay: relic };
          persistNow(next);
          return next;
        });
        break;
      }
      case InteractType.SHARD: {
        const shard = SHARDS.find((sh) => sh.id === prompt.id);
        if (!shard || s.discoveredShardIds.includes(shard.id)) return;
        audioRef.current?.playShardChime();
        setState((prev) => {
          const next: GameUiState = {
            ...prev,
            discoveredShardIds: [...prev.discoveredShardIds, shard.id],
            run: { ...prev.run, inventory: addInventory(prev.run.inventory, 'mat_echo_shard', 1) },
          };
          persistNow(next);
          return next;
        });
        showBanner(`Claimed ${shard.title} (+1 Echo Shard)`);
        break;
      }
      case InteractType.LORE: {
        const note = LORE_NOTES.find((n) => n.id === prompt.id);
        if (!note) return;
        audioRef.current?.playLoreTone();
        setState((prev) => {
          const nextLore = prev.discoveredLoreIds.includes(note.id) ? prev.discoveredLoreIds : [...prev.discoveredLoreIds, note.id];
          const next = { ...prev, discoveredLoreIds: nextLore, activeLoreOverlay: note };
          persistNow(next);
          return next;
        });
        break;
      }
      case InteractType.OSSUARY_MONOLITH: {
        audioRef.current?.playStoneGrind(2.2);
        setState((prev) => {
          const next: GameUiState = { ...prev, ossuaryOpened: true, run: { ...prev.run, causality: { ...prev.run.causality, ossuaryElevatorOpened: true } } };
          persistNow(next);
          return next;
        });
        showBanner('The Ashen Monolith sinks away — Ossuary Heart Shard & Ashen Descent open!', 4200);
        break;
      }
      case InteractType.SANCTUARY_GATE: {
        if (!s.gateUnlocked) return;
        triggerEnding('exit_dawn_gate');
        break;
      }
      case InteractType.LEVEL_EXIT: {
        const lvl = LEVELS_CATALOG.find((l) => l.id === s.levelId) ?? LEVELS_CATALOG[0];
        const ex = lvl.exits.find((e) => e.id === prompt.id);
        if (!ex) return;
        if (ex.toLevel === 'ENDING') {
          triggerEnding(ex.id);
        } else {
          engineRef.current?.startMistTransitionToLevel(ex.toLevel);
        }
        break;
      }
      case InteractType.TALK_NPC: {
        const npc = MAJOR_NPCS.find((n) => n.id === prompt.id);
        if (!npc) return;
        audioRef.current?.playLoreTone();
        setState((prev) => ({ ...prev, activeNpc: npc }));
        break;
      }
      case InteractType.RESCUE_PRISONER: {
        const pr = PRISONERS_CATALOG.find((p) => p.id === prompt.id);
        if (!pr || s.run.rescuedPrisonerIds.includes(pr.id)) return;
        audioRef.current?.playRelicChime();
        setState((prev) => {
          const next: GameUiState = {
            ...prev,
            run: {
              ...prev.run,
              rescuedPrisonerIds: [...prev.run.rescuedPrisonerIds, pr.id],
              enlightenment: prev.run.enlightenment + pr.enlightenmentGain,
              inventory: addInventory(prev.run.inventory, pr.rewardItemId, 1),
            },
          };
          persistNow(next);
          return next;
        });
        showBanner(
          pr.isDoppelganger
            ? `Wait—${pr.name}'s shadow stood backwards! (Doppelgänger spotted)`
            : `Rescued ${pr.name} (${pr.role})! Received ${ITEMS_CATALOG[pr.rewardItemId]?.name ?? pr.rewardItemId}.`,
          4000,
        );
        break;
      }
      case InteractType.OPEN_BOX: {
        const kind: ActiveBoxModal['kind'] = prompt.label.toLowerCase().includes('gamble')
          ? 'GAMBLE'
          : prompt.label.toLowerCase().includes('mimic')
            ? 'MIMIC'
            : 'RUNE';
        setState((prev) => ({
          ...prev,
          activeBox: { id: prompt.id, kind, levelId: prev.levelId, title: prompt.label },
        }));
        break;
      }
      case InteractType.COLLECT_TOOL: {
        const tool = HUNTING_TOOLS.find((t) => t.id === prompt.id);
        if (!tool || s.collectedToolIds.includes(tool.id)) return;
        audioRef.current?.playToolFound();
        setState((prev) => {
          const next = { ...prev, collectedToolIds: [...prev.collectedToolIds, tool.id] };
          persistNow(next);
          return next;
        });
        showBanner(`Found ${tool.title} · ${tool.perk}`, 3800);
        break;
      }
      case InteractType.FORAGE_HERB: {
        const herb = WORLD_HERBS.find((h) => h.id === prompt.id);
        if (!herb || s.collectedHerbIds.includes(herb.id)) return;
        audioRef.current?.playShardChime();
        setState((prev) => {
          const next: GameUiState = {
            ...prev,
            collectedHerbIds: [...prev.collectedHerbIds, herb.id],
            poulticeCount: prev.poulticeCount + (herb.medicine === MedicineKind.POULTICE ? 1 : 0),
            tonicCount: prev.tonicCount + (herb.medicine === MedicineKind.TONIC ? 1 : 0),
            salveCount: prev.salveCount + (herb.medicine === MedicineKind.SALVE ? 1 : 0),
            run: { ...prev.run, inventory: addInventory(prev.run.inventory, 'mat_bitter_herb', 1) },
          };
          persistNow(next);
          return next;
        });
        showBanner(`Foraged ${MEDICINE_META[herb.medicine].title} (+1 Bitter Herb)`);
        break;
      }
      case InteractType.CAMPFIRE: {
        audioRef.current?.playCampfireCook();
        setState((prev) => {
          const cooked = prev.rawFoodCount;
          const next: GameUiState = {
            ...prev,
            rawFoodCount: 0,
            health: Math.min(100, prev.health + (cooked > 0 ? 45 : 26)),
            hunger: Math.min(100, prev.hunger + (cooked > 0 ? 55 : 20)),
            hydration: Math.min(100, prev.hydration + 16),
            dread: Math.max(0, prev.dread - 12),
            activeOverlay: 'FORGE',
            run: { ...prev.run, causality: { ...prev.run.causality, campfiresLeftLit: prev.run.causality.campfiresLeftLit + 1 } },
          };
          persistNow(next);
          return next;
        });
        break;
      }
      case InteractType.RING_BELL: {
        const bell = RESONANCE_BELLS.find((b) => b.id === prompt.id);
        audioRef.current?.playBellResonance();
        const repelled = bell ? engineRef.current?.repelWardenFromBell(bell.x, bell.z) : false;
        setState((prev) => {
          const total = prev.bellsRungCount + 1;
          const cracked = total >= 5 || prev.run.causality.bellCracked;
          const next: GameUiState = {
            ...prev,
            bellsRungCount: total,
            run: {
              ...prev.run,
              inventory: cracked && !prev.run.causality.bellCracked ? addInventory(prev.run.inventory, 'junk_cracked_bell', 1) : prev.run.inventory,
              causality: { ...prev.run.causality, bellsRungTotal: total, bellCracked: cracked },
            },
          };
          persistNow(next);
          return next;
        });
        showBanner(repelled ? 'Resonance chime drove the Hollow Warden back!' : 'The bell echoes across Veilhollow.');
        break;
      }
      case InteractType.STACK_CAIRN: {
        const cairn = CAIRN_SITES.find((c) => c.id === prompt.id);
        if (!cairn || s.stackedCairnIds.includes(cairn.id)) return;
        audioRef.current?.playStoneGrind(0.9);
        setState((prev) => {
          const next: GameUiState = {
            ...prev,
            stackedCairnIds: [...prev.stackedCairnIds, cairn.id],
            health: Math.min(100, prev.health + 15),
            poulticeCount: prev.poulticeCount + 1,
          };
          persistNow(next);
          return next;
        });
        showBanner(`Stacked ${cairn.name} · +1 Moonleaf Poultice`);
        break;
      }
      case InteractType.HUNT_ANIMAL: {
        const animal = engineRef.current?.harvestAnimal(prompt.id);
        if (!animal) return;
        audioRef.current?.playHuntStrike();
        const bonus = s.collectedToolIds.includes('tool_knife') ? 1.25 : 1.0;
        setState((prev) => {
          const next: GameUiState = {
            ...prev,
            hunger: Math.min(100, prev.hunger + Math.round(animal.hungerGain * bonus)),
            health: Math.min(100, prev.health + Math.round(animal.healthGain * bonus)),
            animalsHunted: prev.animalsHunted + 1,
            rawFoodCount: prev.rawFoodCount + 1,
            run: {
              ...prev.run,
              inventory: addInventory(prev.run.inventory, 'mat_stag_sinew', 1),
              causality: { ...prev.run.causality, wildlifeKilled: prev.run.causality.wildlifeKilled + 1, zeroKillsRun: false },
            },
          };
          persistNow(next);
          return next;
        });
        showBanner(`Harvested ${animal.name} (+1 Raw Meat, +1 Sinew)`);
        break;
      }
      case InteractType.FISH:
        startFishingCast();
        break;
      case InteractType.DRINK_WATER: {
        audioRef.current?.playDrinkWater();
        const sp = WATER_SPRINGS.find((w) => w.id === prompt.id);
        setState((prev) => {
          // Strict 3-Cure #1: Pure Spring cures Unreliable UI!
          const cured = Boolean(sp);
          const next: GameUiState = {
            ...prev,
            hydration: Math.min(100, prev.hydration + (sp ? sp.hydrationGain : 32)),
            health: Math.min(100, prev.health + (sp ? sp.healthGain : 4)),
            dread: cured ? Math.max(0, prev.dread - 35) : prev.dread,
            unreliableActive: cured ? false : prev.unreliableActive,
            run: {
              ...prev.run,
              causality: {
                ...prev.run.causality,
                lakeWaterDrunk: prev.run.causality.lakeWaterDrunk + (sp ? 0 : 1),
                brineTaint: prev.run.causality.brineTaint + (sp ? 0 : 1),
              },
            },
          };
          persistNow(next);
          return next;
        });
        showBanner(
          sp ? `Drank pure water from ${sp.name} — Mind cleared!` : 'Drank cool Mirror Lake water (mind Brine-Taint).',
        );
        break;
      }
    }
  }, [isModalOpen, persistNow, showBanner, startFishingCast, triggerEnding]);

  const useMedicine = useCallback((kind: MedicineKind) => {
    const meta = MEDICINE_META[kind];
    setState((prev) => {
      if (kind === MedicineKind.POULTICE && prev.poulticeCount <= 0) return prev;
      if (kind === MedicineKind.TONIC && prev.tonicCount <= 0) return prev;
      if (kind === MedicineKind.SALVE && prev.salveCount <= 0) return prev;
      audioRef.current?.playHealChime();
      const next: GameUiState = {
        ...prev,
        poulticeCount: prev.poulticeCount - (kind === MedicineKind.POULTICE ? 1 : 0),
        tonicCount: prev.tonicCount - (kind === MedicineKind.TONIC ? 1 : 0),
        salveCount: prev.salveCount - (kind === MedicineKind.SALVE ? 1 : 0),
        health: Math.min(100, prev.health + meta.heal),
        hunger: Math.min(100, prev.hunger + meta.food),
        hydration: Math.min(100, prev.hydration + meta.water),
        piranhaWardSeconds: prev.piranhaWardSeconds + meta.wardSeconds,
      };
      persistNow(next);
      return next;
    });
    showBanner(`Used ${meta.title} (Note: normal tonics do NOT cure Fractured UI).`);
  }, [persistNow, showBanner]);

  const eatRawFood = useCallback(() => {
    setState((prev) => {
      if (prev.rawFoodCount <= 0) return prev;
      audioRef.current?.playDrinkWater();
      const next = { ...prev, rawFoodCount: prev.rawFoodCount - 1, hunger: Math.min(100, prev.hunger + 16) };
      persistNow(next);
      return next;
    });
  }, [persistNow]);

  const respawnAfterDefeat = useCallback(() => {
    engineRef.current?.teleportTo(WORLD_CONSTANTS.SPAWN_X, WORLD_CONSTANTS.SPAWN_Z, WORLD_CONSTANTS.SPAWN_YAW);
    engineRef.current?.resetWardenAwayFromPlayer(false);
    setState((prev) => ({
      ...prev,
      mode: GameMode.PLAYING,
      health: 100,
      hunger: 85,
      hydration: 85,
      dread: 15,
      hurtFlash: 0,
      piranhaAlert: false,
      piranhaThreatLevel: 0,
      waitingTrial: null,
    }));
    showBanner('Returned to Lantern Overlook.');
  }, [showBanner]);

  const updateSettings = useCallback((patch: Partial<SettingsState>) => {
    setState((prev) => {
      const nextSettings = { ...prev.settings, ...patch };
      saveSettings(nextSettings);
      return { ...prev, settings: nextSettings };
    });
  }, []);

  // Keyboard bindings
  useEffect(() => {
    const syncMoveFromKeys = () => {
      const k = keysRef.current;
      let mx = 0;
      let mz = 0;
      if (k.has('KeyW') || k.has('ArrowUp')) mz += 1;
      if (k.has('KeyS') || k.has('ArrowDown')) mz -= 1;
      if (k.has('KeyD') || k.has('ArrowRight')) mx += 1;
      if (k.has('KeyA') || k.has('ArrowLeft')) mx -= 1;
      engineRef.current?.setMoveInput(mx, mz);
      engineRef.current?.setSprint(k.has('ShiftLeft') || k.has('ShiftRight'));
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const s = stateRef.current;
      if (e.code === 'Space' && s.fishing.phase === FishingPhase.BITE_WINDOW) {
        e.preventDefault();
        hookFish();
        return;
      }
      if (e.code === 'Escape') {
        if (s.activeRelicOverlay) setState((p) => ({ ...p, activeRelicOverlay: null }));
        else if (s.activeLoreOverlay) setState((p) => ({ ...p, activeLoreOverlay: null }));
        else if (s.activeNpc) setState((p) => ({ ...p, activeNpc: null }));
        else if (s.activeBox) setState((p) => ({ ...p, activeBox: null }));
        else if (s.activeOverlay !== 'NONE') setState((p) => ({ ...p, activeOverlay: 'NONE' }));
        else if (s.showCodex) setState((p) => ({ ...p, showCodex: false }));
        else if (s.showPack) setState((p) => ({ ...p, showPack: false }));
        else if (s.showMap) setState((p) => ({ ...p, showMap: false }));
        else if (s.fishing.phase !== FishingPhase.IDLE) {
          stopFishingTimers();
          setState((p) => ({ ...p, fishing: { ...INITIAL_FISHING_STATE } }));
        } else if (s.mode === GameMode.PLAYING) setState((p) => ({ ...p, mode: GameMode.PAUSED }));
        else if (s.mode === GameMode.PAUSED) setState((p) => ({ ...p, mode: GameMode.PLAYING }));
        return;
      }
      if (s.mode !== GameMode.PLAYING) return;

      if (e.code === 'KeyE') { handleInteract(); return; }
      if (e.code === 'KeyF' || e.code === 'KeyQ') { triggerBeacon(); return; }
      if (e.code === 'KeyL') { toggleLantern(); return; }
      if (e.code === 'KeyR') { performAttack(); return; }
      if (e.code === 'KeyG') { performShoot(); return; }
      if (e.code === 'KeyC') { performDodge(); return; }
      if (e.code === 'KeyT') {
        const locked = engineRef.current?.toggleLockOn();
        showBanner(locked ? `Locked onto ${locked}` : 'Lock-On released', 1200);
        return;
      }
      if (e.code === 'KeyV') { toggleAstral(); return; }
      if (e.code === 'KeyK') {
        setState((p) => ({ ...p, activeOverlay: p.activeOverlay === 'FLUTE' ? 'NONE' : 'FLUTE' }));
        return;
      }
      if (e.code === 'KeyO') {
        setState((p) => ({ ...p, activeOverlay: p.activeOverlay === 'RITUALS' ? 'NONE' : 'RITUALS' }));
        return;
      }
      if (e.code === 'KeyJ' || e.code === 'Tab') {
        e.preventDefault();
        setState((p) => ({ ...p, showCodex: !p.showCodex, showPack: false, showMap: false }));
        return;
      }
      if (e.code === 'KeyI' || e.code === 'KeyB') {
        setState((p) => ({ ...p, showPack: !p.showPack, showCodex: false, showMap: false }));
        return;
      }
      if (e.code === 'KeyM') {
        setState((p) => ({ ...p, showMap: !p.showMap, showCodex: false, showPack: false }));
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        engineRef.current?.jump();
        return;
      }
      keysRef.current.add(e.code);
      syncMoveFromKeys();
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
      syncMoveFromKeys();
    };
    const onBlur = () => {
      keysRef.current.clear();
      engineRef.current?.setMoveInput(0, 0);
      engineRef.current?.setSprint(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [handleInteract, hookFish, performAttack, performDodge, performShoot, showBanner, stopFishingTimers, toggleAstral, toggleLantern, triggerBeacon]);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (state.mode !== GameMode.PLAYING || isModalOpen(state)) return;
    audioRef.current?.start();
    lookDragRef.current = { active: true, pointerId: e.pointerId, lastX: e.clientX, lastY: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = lookDragRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.lastX;
    const dy = e.clientY - drag.lastY;
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
    const sens = 0.0042 * stateRef.current.settings.lookSensitivity;
    engineRef.current?.addLookDelta(-dx * sens, -dy * sens);
  };
  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookDragRef.current.pointerId === e.pointerId) {
      lookDragRef.current.active = false;
      lookDragRef.current.pointerId = null;
    }
  };

  const completionPercent = getCompletionPercent({
    relicsCollected: state.discoveredRelicIds.length,
    shardsCollected: state.discoveredShardIds.length,
    loreCollected: state.discoveredLoreIds.length,
    ossuaryOpened: state.ossuaryOpened,
    clockworkSolved: state.clockworkSolved,
  });

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#070E16]">
      <div
        ref={mountRef}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handleCanvasPointerMove}
        onPointerUp={handleCanvasPointerUp}
        onPointerCancel={handleCanvasPointerUp}
        className="absolute inset-0 cursor-grab active:cursor-grabbing"
      />

      {state.mode === GameMode.TITLE && (
        <TitleOverlay
          db={db}
          activeProfile={state.activeProfile}
          hasSavedProgress={state.hasSavedProgress}
          discoveredRelicCount={state.discoveredRelicIds.length}
          discoveredShardCount={state.discoveredShardIds.length}
          completionPercent={completionPercent}
          settings={state.settings}
          onStartNew={startNewGame}
          onContinue={continueGame}
          onSelectProfile={selectProfile}
          onCreateProfile={createProfile}
          onToggleAudio={() => {
            audioRef.current?.start();
            updateSettings({ audioEnabled: !state.settings.audioEnabled });
          }}
          onToggleQuality={() =>
            updateSettings({
              graphicsQuality:
                state.settings.graphicsQuality === GraphicsQuality.HIGH ? GraphicsQuality.STANDARD : GraphicsQuality.HIGH,
            })
          }
        />
      )}

      {state.mode === GameMode.PLAYING && !isModalOpen(state) && (
        <GameHud
          state={state}
          onInteract={handleInteract}
          onTriggerBeacon={triggerBeacon}
          onToggleLantern={toggleLantern}
          onAttack={performAttack}
          onShoot={performShoot}
          onDodge={performDodge}
          onLockOn={() => {
            const name = engineRef.current?.toggleLockOn();
            showBanner(name ? `Locked onto ${name}` : 'Lock-On released', 1200);
          }}
          onToggleAstral={toggleAstral}
          onOpenFlute={() => setState((p) => ({ ...p, activeOverlay: 'FLUTE' }))}
          onOpenRituals={() => setState((p) => ({ ...p, activeOverlay: 'RITUALS' }))}
          onOpenForge={() => setState((p) => ({ ...p, activeOverlay: 'FORGE' }))}
          onOpenAlmanac={() => setState((p) => ({ ...p, activeOverlay: 'ALMANAC' }))}
          onPlaceFlare={placeFlare}
          onJump={() => engineRef.current?.jump()}
          onSprintChange={(held) => engineRef.current?.setSprint(held)}
          onMoveInput={(mx, mz) => engineRef.current?.setMoveInput(mx, mz)}
          onOpenCodex={() => setState((p) => ({ ...p, showCodex: true }))}
          onOpenPack={() => setState((p) => ({ ...p, showPack: true }))}
          onOpenMap={() => setState((p) => ({ ...p, showMap: true }))}
          onPause={() => setState((p) => ({ ...p, mode: GameMode.PAUSED }))}
          onUsePoultice={() => useMedicine(MedicineKind.POULTICE)}
        />
      )}

      {state.activeRelicOverlay && (
        <RelicDiscoveryOverlay
          relic={state.activeRelicOverlay}
          collectedCount={state.discoveredRelicIds.length}
          onDismiss={() => setState((p) => ({ ...p, activeRelicOverlay: null }))}
        />
      )}

      {state.activeLoreOverlay && (
        <LoreOverlay note={state.activeLoreOverlay} onDismiss={() => setState((p) => ({ ...p, activeLoreOverlay: null }))} />
      )}

      {state.showCodex && <CodexOverlay state={state} db={db} onClose={() => setState((p) => ({ ...p, showCodex: false }))} />}

      {state.showPack && (
        <PackOverlay
          state={state}
          onUseMedicine={useMedicine}
          onEatRaw={eatRawFood}
          onEquipItem={(itemId) => {
            const def = ITEMS_CATALOG[itemId];
            if (!def) return;
            setState((prev) => {
              const run = { ...prev.run };
              if (def.category === 'WEAPON') run.equippedWeaponId = itemId;
              else if (def.category === 'RANGED') run.equippedRangedId = itemId;
              else if (def.category === 'ARMOR') { run.equippedArmorId = itemId; run.causality = { ...run.causality, zeroArmorUsed: false }; }
              else if (def.category === 'BOOTS') run.equippedBootsId = itemId;
              else if (def.category === 'MASK') run.equippedMaskId = itemId;
              else if (def.category === 'LENS') run.lanternLensId = itemId;
              const next = { ...prev, run };
              persistNow(next);
              return next;
            });
            showBanner(`Equipped ${def.name}`);
          }}
          onInspectItem={(itemId) => {
            const def = ITEMS_CATALOG[itemId];
            if (def?.inspectSecret) showBanner(`Clue recorded: ${def.inspectSecret}`, 3600);
          }}
          onTransferToStash={(itemId, toStash) => {
            setState((prev) => {
              const inv = addInventory(prev.run.inventory, itemId, toStash ? -1 : 1);
              const stash = addInventory(prev.run.stash, itemId, toStash ? 1 : -1);
              const next = { ...prev, run: { ...prev.run, inventory: inv, stash } };
              persistNow(next);
              return next;
            });
          }}
          onSetMysticSlot={(slotIndex, powerId) => {
            setState((prev) => {
              const slots: [string, string] = [...prev.run.equippedMysticSlots];
              slots[slotIndex] = powerId;
              const next = { ...prev, run: { ...prev.run, equippedMysticSlots: slots } };
              persistNow(next);
              return next;
            });
          }}
          onSetWovenSpell={(shape, element, trigger) => {
            setState((prev) => {
              const next = { ...prev, run: { ...prev.run, wovenSpell: { shape, element, trigger } } };
              persistNow(next);
              return next;
            });
          }}
          onTogglePet={(petId) => {
            setState((prev) => {
              const nextPet = prev.run.activePetId === petId ? null : petId;
              const next = { ...prev, run: { ...prev.run, activePetId: nextPet } };
              persistNow(next);
              return next;
            });
          }}
          onClose={() => setState((p) => ({ ...p, showPack: false }))}
        />
      )}

      {state.showMap && (
        <WorldMapOverlay
          state={state}
          onAddPin={(x, z, color, label) => {
            setState((prev) => {
              const pin = { id: `pin_${Date.now()}`, levelId: prev.levelId, x, z, label, color };
              const next = { ...prev, run: { ...prev.run, mapPins: [...prev.run.mapPins, pin] } };
              persistNow(next);
              return next;
            });
          }}
          onClearPins={() => {
            setState((prev) => {
              const next = { ...prev, run: { ...prev.run, mapPins: [] } };
              persistNow(next);
              return next;
            });
          }}
          onWaystoneTravel={(targetLevel) => engineRef.current?.startMistTransitionToLevel(targetLevel)}
          onClose={() => setState((p) => ({ ...p, showMap: false }))}
        />
      )}

      {state.activeOverlay === 'FORGE' && (
        <ForgeAlchemyOverlay
          run={state.run}
          onCraft={(recipe: ForgeRecipe) => {
            setState((prev) => {
              let inv = { ...prev.run.inventory };
              for (const [k, req] of Object.entries(recipe.ingredients)) inv = addInventory(inv, k, -req);
              inv = addInventory(inv, recipe.outputId, recipe.outputCount);
              const next = {
                ...prev,
                run: {
                  ...prev.run,
                  inventory: inv,
                  causality: recipe.outputId === 'lens_truth' ? { ...prev.run.causality, truthFlameForged: true } : prev.run.causality,
                },
              };
              persistNow(next);
              return next;
            });
            audioRef.current?.playToolFound();
            showBanner(`Forged ${recipe.label}!`);
          }}
          onBrew={(ing, res: AlchemyResult) => {
            setState((prev) => {
              let inv = { ...prev.run.inventory };
              for (const k of ing) if ((inv[k] ?? 0) > 0) inv = addInventory(inv, k, -1);
              if (res.grantItemId) inv = addInventory(inv, res.grantItemId, 1);
              const next: GameUiState = {
                ...prev,
                health: Math.max(5, Math.min(100, prev.health + res.heal)),
                hunger: Math.max(0, Math.min(100, prev.hunger + res.food)),
                hydration: Math.max(0, Math.min(100, prev.hydration + res.water)),
                dread: Math.max(0, Math.min(100, prev.dread + res.dreadDelta)),
                piranhaWardSeconds: prev.piranhaWardSeconds + res.wardSeconds,
                run: {
                  ...prev.run,
                  inventory: inv,
                  alchemyLog: [...prev.run.alchemyLog, { ingredients: ing, resultName: res.name, effectSummary: res.effectSummary, volatile: res.volatile }],
                },
              };
              persistNow(next);
              return next;
            });
          }}
          onCampRest={() => {
            const cel = climateRef.current.advancePhaseFromRest(state.run.worldSeed);
            setState((prev) => ({
              ...prev,
              dayCount: climateRef.current.dayCount,
              celestialId: cel,
              dread: Math.max(0, prev.dread - 18),
              health: Math.min(100, prev.health + 25),
            }));
            showBanner(`Rested by the fire. Sky shifted to ${cel.replace('_', ' ')}.`);
          }}
          onDryAndSharpen={() => {
            setState((prev) => ({ ...prev, run: { ...prev.run, wetness: 0, bladeRust: 0 } }));
            showBanner('Gear dried & blade edge restored.');
          }}
          onClose={() => setState((p) => ({ ...p, activeOverlay: 'NONE' }))}
        />
      )}

      {state.activeOverlay === 'RITUALS' && (
        <RitualGrimoireOverlay
          run={state.run}
          celestialId={state.celestialId}
          onPerformSuccess={(ritual: RitualDef) => {
            audioRef.current?.playRelicChime();
            setState((prev) => {
              const performed = Array.from(new Set([...prev.run.causality.ritualsPerformed, ritual.id]));
              let scars = prev.run.scars;
              let ascended = prev.run.ascendedScars;
              if (ritual.category === 'SCAR_HEAL' && ritual.scarId) scars = scars.filter((s) => s !== ritual.scarId);
              if (ritual.category === 'SCAR_ASCEND' && ritual.scarId) ascended = Array.from(new Set([...ascended, ritual.scarId]));
              // Strict 3-Cure #2: Silent Clarity cures Unreliable UI!
              const curedUi = ritual.id === 'rit_silent_clarity';
              const next: GameUiState = {
                ...prev,
                dread: curedUi ? 10 : Math.max(0, prev.dread - 10),
                unreliableActive: curedUi ? false : prev.unreliableActive,
                run: {
                  ...prev.run,
                  scars,
                  ascendedScars: ascended,
                  enlightenment: prev.run.enlightenment + 8,
                  causality: {
                    ...prev.run.causality,
                    ritualsPerformed: performed,
                    secretNameRiteDone: ritual.id === 'rit_forgotten_name' ? true : prev.run.causality.secretNameRiteDone,
                  },
                },
              };
              persistNow(next);
              return next;
            });
            showBanner(`Performed ${ritual.title}! ${ritual.outcomeSummary}`, 4200);
          }}
          onPerformFail={(ritual, reason) => {
            audioRef.current?.playHorrorSting();
            setState((prev) => {
              const next: GameUiState = {
                ...prev,
                dread: Math.min(100, prev.dread + 16),
                health: Math.max(8, prev.health - 12),
                run: {
                  ...prev.run,
                  failedRituals: [
                    ...prev.run.failedRituals,
                    { ritualId: ritual.id, title: ritual.title, reason, backfire: ritual.backfireSummary, day: prev.dayCount },
                  ],
                  causality: { ...prev.run.causality, ritualsBackfired: [...prev.run.causality.ritualsBackfired, ritual.id] },
                },
              };
              persistNow(next);
              return next;
            });
            showBanner(`Ritual Backfired! ${ritual.backfireSummary}`, 4000);
          }}
          onClose={() => setState((p) => ({ ...p, activeOverlay: 'NONE' }))}
        />
      )}

      {state.activeOverlay === 'FLUTE' && (
        <FluteOverlay
          run={state.run}
          onPlayNote={(freq, tier) => audioRef.current?.playFluteNote(freq, tier)}
          onTriggerChord={(chord) => {
            if (chord === 'CALL_PET') showBanner('Melody echoed — companion drew near!');
            else if (chord === 'LULLABY') { engineRef.current?.activateChronosSeal(5); showBanner('Lullaby slowed nearby threats!'); }
            else if (chord === 'SOVEREIGN') { engineRef.current?.activateSpiritSight(12); showBanner('Sovereign Note revealed hidden paths (12s)!'); }
            else if (chord === 'ECLIPSE') {
              climateRef.current.forceCelestial('BLOOD_MOON', 60);
              setState((prev) => ({ ...prev, celestialId: 'BLOOD_MOON', dread: Math.min(100, prev.dread + 40) }));
              showBanner('Eclipse Chord tore the sky into Blood Moon! (+40 Dread)', 4200);
            }
          }}
          onClose={() => setState((p) => ({ ...p, activeOverlay: 'NONE' }))}
        />
      )}

      {state.activeOverlay === 'ALMANAC' && (
        <AlmanacOverlay
          run={state.run}
          forecast={climateRef.current.getAlmanac(state.run.worldSeed)}
          celestialId={state.celestialId}
          onActivateDivination={() => {
            climateRef.current.activateDivination();
            setState((prev) => ({
              ...prev,
              dread: Math.min(100, prev.dread + 15),
              run: { ...prev.run, causality: { ...prev.run.causality, divinationsUsed: prev.run.causality.divinationsUsed + 1 } },
            }));
            showBanner('Divination cast: exact 3-day sky forecast revealed! (+15 Dread)');
          }}
          onClose={() => setState((p) => ({ ...p, activeOverlay: 'NONE' }))}
        />
      )}

      {state.activeNpc && (
        <NpcDialogueOverlay
          npc={state.activeNpc}
          onChoice={(npc: MajorNpcDef, choice: NpcDialogueChoice) => {
            setState((prev) => {
              let inv = prev.run.inventory;
              if (choice.grantItemId) inv = addInventory(inv, choice.grantItemId, 1);
              const clues = choice.unlockClueId
                ? Array.from(new Set([...prev.run.discoveredClueIds, choice.unlockClueId]))
                : prev.run.discoveredClueIds;
              const next: GameUiState = {
                ...prev,
                run: {
                  ...prev.run,
                  inventory: inv,
                  discoveredClueIds: clues,
                  activeOathId: choice.oathOfferId ?? prev.run.activeOathId,
                  causality: {
                    ...prev.run.causality,
                    npcsBefriended: choice.action === 'TRUST' ? Array.from(new Set([...prev.run.causality.npcsBefriended, npc.id])) : prev.run.causality.npcsBefriended,
                    npcsBetrayed: choice.action === 'BANISH' || choice.action === 'STEAL' ? Array.from(new Set([...prev.run.causality.npcsBetrayed, npc.id])) : prev.run.causality.npcsBetrayed,
                  },
                },
              };
              persistNow(next);
              return next;
            });
          }}
          onClose={() => setState((p) => ({ ...p, activeNpc: null }))}
        />
      )}

      {state.activeBox && (
        <MiniBoxOverlay
          box={state.activeBox}
          onSolve={(box) => {
            audioRef.current?.playToolFound();
            setState((prev) => {
              const next: GameUiState = {
                ...prev,
                activeBox: null,
                run: {
                  ...prev.run,
                  openedBoxIds: Array.from(new Set([...prev.run.openedBoxIds, box.id])),
                  inventory: addInventory(prev.run.inventory, 'mat_echo_shard', 2),
                },
              };
              persistNow(next);
              return next;
            });
            showBanner('Rune Lockbox opened! (+2 Echo Shards)');
          }}
          onGamble={(box) => {
            const lucky = Math.random() > 0.35;
            setState((prev) => {
              const next: GameUiState = {
                ...prev,
                activeBox: null,
                dread: lucky ? prev.dread : Math.min(100, prev.dread + 22),
                health: lucky ? prev.health : Math.max(10, prev.health - 18),
                run: {
                  ...prev.run,
                  openedBoxIds: Array.from(new Set([...prev.run.openedBoxIds, box.id])),
                  inventory: lucky ? addInventory(prev.run.inventory, 'mat_blood_crystal', 1) : prev.run.inventory,
                },
              };
              persistNow(next);
              return next;
            });
            showBanner(lucky ? 'Fortune smiled! Found Blood-Eclipse Crystal!' : 'Cursed needle trap! -18 HP & +22 Dread!');
          }}
          onClose={() => setState((p) => ({ ...p, activeBox: null }))}
        />
      )}

      {state.fishing.phase !== FishingPhase.IDLE && (
        <FishingOverlay
          fishing={state.fishing}
          onCast={startFishingCast}
          onHook={hookFish}
          onClose={() => {
            stopFishingTimers();
            setState((p) => ({ ...p, fishing: { ...INITIAL_FISHING_STATE } }));
          }}
        />
      )}

      {state.mode === GameMode.PAUSED && (
        <PauseOverlay
          state={state}
          settings={state.settings}
          onResume={() => setState((p) => ({ ...p, mode: GameMode.PLAYING }))}
          onRestart={() => startNewGame()}
          onTitle={() => setState((p) => ({ ...p, mode: GameMode.TITLE, hasSavedProgress: true }))}
          onToggleAudio={() => {
            audioRef.current?.start();
            updateSettings({ audioEnabled: !state.settings.audioEnabled });
          }}
          onToggleQuality={() =>
            updateSettings({
              graphicsQuality:
                state.settings.graphicsQuality === GraphicsQuality.HIGH ? GraphicsQuality.STANDARD : GraphicsQuality.HIGH,
            })
          }
          onUpdateSettings={updateSettings}
          onSensitivityChange={(val) => updateSettings({ lookSensitivity: val })}
        />
      )}

      {state.mode === GameMode.CAUGHT && (
        <CaughtOverlay
          cause={state.defeatCause}
          ironLantern={state.activeProfile.ironLantern}
          onRespawn={respawnAfterDefeat}
          onRestart={() => (state.activeProfile.ironLantern ? setState((p) => ({ ...p, mode: GameMode.TITLE })) : startNewGame())}
        />
      )}

      {state.mode === GameMode.VICTORY && (
        <VictoryOverlay
          state={state}
          onKeepExploring={() => setState((p) => ({ ...p, mode: GameMode.PLAYING }))}
          onPlayAgain={() => startNewGame()}
        />
      )}
    </div>
  );
}

export default App;
