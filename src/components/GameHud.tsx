import React, { useEffect, useRef } from 'react';
import {
  AlertTriangle,
  Backpack,
  BookOpen,
  Calendar,
  Compass,
  Crosshair,
  Droplets,
  Eye,
  Fish,
  Flame,
  Heart,
  Lamp,
  Map as MapIcon,
  Music,
  Pause,
  Radio,
  ShieldAlert,
  Sparkles,
  Sword,
  Thermometer,
  Utensils,
  Wind,
  Zap,
} from 'lucide-react';
import { GameUiState, InteractType, getWardenThreatLevel } from '../game/gameState';
import { CELESTIAL_META } from '../game/worldClimate';
import {
  CAIRN_SITES,
  CAMPFIRES,
  HUNTING_TOOLS,
  LORE_NOTES,
  RELICS,
  RESONANCE_BELLS,
  SHARDS,
  WORLD_CONSTANTS,
  WORLD_HERBS,
  bearingAngle,
  sampleHeight,
} from '../game/worldData';

interface GameHudProps {
  state: GameUiState;
  onInteract: () => void;
  onTriggerBeacon: () => void;
  onToggleLantern: () => void;
  onAttack: () => void;
  onShoot: () => void;
  onDodge: () => void;
  onLockOn: () => void;
  onToggleAstral: () => void;
  onOpenFlute: () => void;
  onOpenRituals: () => void;
  onOpenForge: () => void;
  onOpenAlmanac: () => void;
  onPlaceFlare: () => void;
  onJump: () => void;
  onSprintChange: (held: boolean) => void;
  onMoveInput: (mx: number, mz: number) => void;
  onOpenCodex: () => void;
  onOpenPack: () => void;
  onOpenMap: () => void;
  onPause: () => void;
  onUsePoultice: () => void;
}

const COMPASS_LABELS = [
  { deg: 0, label: 'N' },
  { deg: 90, label: 'E' },
  { deg: 180, label: 'S' },
  { deg: 270, label: 'W' },
];

export const GameHud: React.FC<GameHudProps> = ({
  state,
  onInteract,
  onTriggerBeacon,
  onToggleLantern,
  onAttack,
  onShoot,
  onDodge,
  onLockOn,
  onToggleAstral,
  onOpenFlute,
  onOpenRituals,
  onOpenForge,
  onOpenAlmanac,
  onPlaceFlare,
  onJump,
  onSprintChange,
  onMoveInput,
  onOpenCodex,
  onOpenPack,
  onOpenMap,
  onPause,
  onUsePoultice,
}) => {
  const radarRef = useRef<HTMLCanvasElement | null>(null);
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const joyKnobRef = useRef<HTMLDivElement | null>(null);
  const joyPointerId = useRef<number | null>(null);

  const threat = getWardenThreatLevel(state);
  const piranhaDanger = state.piranhaThreatLevel;
  const unreliable = state.unreliableActive;
  const jitterX = unreliable ? Math.sin(state.elapsedSeconds * 19.3) * 2.5 : 0;
  const jitterY = unreliable ? Math.cos(state.elapsedSeconds * 23.7) * 1.6 : 0;
  const headingDeg = (((-state.player.yaw * 180) / Math.PI) % 360 + 360 + (unreliable ? Math.sin(state.elapsedSeconds * 2.9) * 35 : 0)) % 360;
  const cel = CELESTIAL_META[state.celestialId] ?? CELESTIAL_META.CALM_NIGHT;

  // Draw live minimap radar
  useEffect(() => {
    const canvas = radarRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = canvas.width;
    const r = size / 2;
    const scale = r / 48;

    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.beginPath();
    ctx.arc(r, r, r - 1, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = 'rgba(7, 14, 22, 0.9)';
    ctx.fillRect(0, 0, size, size);

    const px = state.player.x;
    const pz = state.player.z;
    const step = 4;
    for (let sx = -44; sx <= 44; sx += step) {
      for (let sz = -44; sz <= 44; sz += step) {
        const h = sampleHeight(px + sx, pz + sz);
        const mx = r + sx * scale;
        const my = r + sz * scale;
        if (h < WORLD_CONSTANTS.WATER_LEVEL) {
          ctx.fillStyle = 'rgba(28, 92, 118, 0.42)';
          ctx.fillRect(mx - 2, my - 2, step * scale + 0.6, step * scale + 0.6);
        } else if (h > 9) {
          ctx.fillStyle = 'rgba(130, 155, 175, 0.16)';
          ctx.fillRect(mx - 2, my - 2, step * scale + 0.6, step * scale + 0.6);
        }
      }
    }

    ctx.strokeStyle = 'rgba(124, 199, 192, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(r, r, r * 0.45, 0, Math.PI * 2);
    ctx.stroke();

    const plot = (wx: number, wz: number, color: string, rad: number) => {
      const dx = (wx - px) * scale;
      const dz = (wz - pz) * scale;
      const dist = Math.hypot(dx, dz);
      const maxR = r - 6;
      const cx = dist > maxR ? r + (dx / dist) * maxR : r + dx;
      const cy = dist > maxR ? r + (dz / dist) * maxR : r + dz;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
    };

    for (const h of WORLD_HERBS) {
      if (!state.collectedHerbIds.includes(h.id) && Math.hypot(h.x - px, h.z - pz) < 42) plot(h.x, h.z, '#7AE8A8', 2);
    }
    for (const f of CAMPFIRES) {
      if (Math.hypot(f.x - px, f.z - pz) < 48) plot(f.x, f.z, '#FF8C42', 2.4);
    }
    for (const b of RESONANCE_BELLS) {
      if (Math.hypot(b.x - px, b.z - pz) < 48) plot(b.x, b.z, '#FFD88A', 2.2);
    }
    for (const c of CAIRN_SITES) {
      if (!state.stackedCairnIds.includes(c.id) && Math.hypot(c.x - px, c.z - pz) < 48) plot(c.x, c.z, '#96ABB8', 1.8);
    }
    for (const t of HUNTING_TOOLS) {
      if (!state.collectedToolIds.includes(t.id)) plot(t.x, t.z, '#FFCA7A', 2.8);
    }
    for (const a of state.visibleAnimals) {
      if (Math.hypot(a.x - px, a.z - pz) < 44) plot(a.x, a.z, '#D6B89A', 1.9);
    }
    for (const npc of state.npcDots) plot(npc.x, npc.z, '#B97EFF', 2.5);
    for (const ex of state.exitDots) plot(ex.x, ex.z, '#FFCA7A', 3.4);
    for (const n of LORE_NOTES) {
      if (!state.discoveredLoreIds.includes(n.id) && (!n.hiddenUntilSolved || state.clockworkSolved) && Math.hypot(n.x - px, n.z - pz) < 46) {
        plot(n.x, n.z, '#9BE7DF', 2.1);
      }
    }
    for (const s of SHARDS) {
      if (!state.discoveredShardIds.includes(s.id) && Math.hypot(s.x - px, s.z - pz) < 48) plot(s.x, s.z, '#56D5C8', 2.3);
    }
    for (const rel of RELICS) {
      if (!state.discoveredRelicIds.includes(rel.id)) plot(rel.x, rel.z, rel.colorHex, 3.6);
    }
    plot(0, 0, state.gateUnlocked ? '#FFCA7A' : 'rgba(226,235,242,0.5)', state.gateUnlocked ? 3.8 : 2.6);

    if (state.activeProfile.difficulty !== 'ECLIPSE_NIGHTMARE') {
      for (const e of state.enemyDots) plot(e.x, e.z, '#E07A74', 2.8);
      if (state.wardenActive) plot(state.wardenX, state.wardenZ, state.wardenStunned ? '#56D5C8' : '#E07A74', 4.0);
    }

    ctx.save();
    ctx.translate(r, r);
    ctx.rotate(-state.player.yaw);
    ctx.fillStyle = 'rgba(244, 186, 87, 0.16)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 22, -Math.PI / 2 - 0.45, -Math.PI / 2 + 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#F4BA57';
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4.2, 4.5);
    ctx.lineTo(0, 2.2);
    ctx.lineTo(-4.2, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.restore();
  }, [
    state.player.x,
    state.player.z,
    state.player.yaw,
    state.discoveredRelicIds,
    state.discoveredShardIds,
    state.discoveredLoreIds,
    state.collectedToolIds,
    state.collectedHerbIds,
    state.stackedCairnIds,
    state.visibleAnimals,
    state.enemyDots,
    state.npcDots,
    state.exitDots,
    state.wardenActive,
    state.wardenX,
    state.wardenZ,
    state.wardenStunned,
    state.gateUnlocked,
    state.clockworkSolved,
    state.activeProfile.difficulty,
  ]);

  const relicMarkers = RELICS.filter((r) => !state.discoveredRelicIds.includes(r.id)).map((r) => {
    const b = bearingAngle(state.player.x, state.player.z, r.x, r.z);
    const diffRad = ((b - state.player.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    return { id: r.id, color: r.colorHex, degOffset: (-diffRad * 180) / Math.PI };
  });

  const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    joyPointerId.current = e.pointerId;
    updateJoyFromPoint(e.clientX, e.clientY);
  };
  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    updateJoyFromPoint(e.clientX, e.clientY);
  };
  const handleJoyUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    joyPointerId.current = null;
    if (joyKnobRef.current) joyKnobRef.current.style.transform = 'translate(0px, 0px)';
    onMoveInput(0, 0);
  };
  const updateJoyFromPoint = (cx: number, cy: number) => {
    const base = joyBaseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const ox = cx - (rect.left + rect.width / 2);
    const oy = cy - (rect.top + rect.height / 2);
    const maxR = rect.width * 0.36;
    const dist = Math.hypot(ox, oy);
    const clamped = Math.min(dist, maxR);
    const nx = dist > 0.1 ? (ox / dist) * (clamped / maxR) : 0;
    const ny = dist > 0.1 ? (oy / dist) * (clamped / maxR) : 0;
    if (joyKnobRef.current) joyKnobRef.current.style.transform = `translate(${nx * maxR}px, ${ny * maxR}px)`;
    onMoveInput(nx, -ny);
  };

  const quickPackCount = state.poulticeCount + state.tonicCount + state.salveCount;
  const beaconReady = state.beaconCooldownFraction <= 0.01;
  const prompt = state.interactPrompt;
  const flip = state.settings.flipHudLeft;

  const displayHealth = unreliable && Math.sin(state.elapsedSeconds * 5) > 0.85 ? 100 - state.health : state.health;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      {/* Smooth Mist-Wash level transition veil */}
      {state.mistWashAlpha > 0.01 && (
        <div
          className="pointer-events-none absolute inset-0 z-40"
          style={{ backgroundColor: `rgba(12, 22, 32, ${Math.min(1, state.mistWashAlpha)})` }}
        />
      )}

      {/* Water tint */}
      {state.inWater && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: 'radial-gradient(ellipse at center, transparent 52%, rgba(28, 128, 148, 0.32) 100%)' }}
        />
      )}

      {/* Astral projection violet edge */}
      {state.astralActive && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: 'radial-gradient(ellipse at center, transparent 48%, rgba(145, 76, 232, 0.36) 100%)' }}
        />
      )}

      {/* Crimson threat vignette */}
      {(threat > 0.05 || piranhaDanger > 0.05 || state.hurtFlash > 0.02) && (
        <div
          className="anim-vignette pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(ellipse at center, transparent 42%, rgba(196, 48, 42, ${Math.min(
              0.68,
              Math.max(threat * 0.56, piranhaDanger * 0.5, state.hurtFlash * 0.65),
            )}) 100%)`,
          }}
        />
      )}

      {/* Off-screen threat arc shimmer */}
      {state.threatArcAngle !== null && (
        <div
          className="pointer-events-none absolute top-1/2 left-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2"
          style={{ transform: `translate(-50%, -50%) rotate(${(-state.threatArcAngle * 180) / Math.PI}deg)` }}
        >
          <div className="mx-auto h-2 w-12 rounded-full bg-[#E07A74]/85 shadow-[0_0_16px_#E07A74]" />
        </div>
      )}

      {/* Reticle */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
        <div
          className={`h-1.5 w-1.5 rounded-full transition-transform ${
            prompt?.isReady ? 'scale-150 bg-[#F4BA57] shadow-[0_0_8px_#F4BA57]' : 'bg-[#E2EBF2]/55'
          }`}
        />
        {state.lockedTargetName && (
          <div className="mt-2 whitespace-nowrap text-center text-[10px] font-semibold tracking-wider text-[#FFD88A] uppercase">
            ◎ {state.lockedTargetName}
          </div>
        )}
      </div>

      {/* TOP BAR */}
      <div className="flex items-start justify-between gap-2 p-3 sm:p-4">
        <div
          className="pointer-events-auto flex flex-col gap-1.5"
          style={{ transform: unreliable ? `translate(${jitterX}px, ${jitterY}px)` : undefined }}
        >
          <div className="flex items-center gap-3 rounded-2xl border border-[#7CC7C0]/25 bg-[#0D1B28]/86 px-3.5 py-2 shadow-lg">
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-[#F4BA57]" />
              <span className="font-mono-tabular text-sm font-semibold text-[#E2EBF2]">
                {state.discoveredRelicIds.length}/{RELICS.length}
              </span>
            </div>
            <span className="h-3.5 w-px bg-[#7CC7C0]/25" />
            <div className="flex items-center gap-1.5">
              <div className="h-2.5 w-2.5 rotate-45 bg-[#56D5C8]" />
              <span className="font-mono-tabular text-sm font-semibold text-[#9BE7DF]">
                {state.discoveredShardIds.length}/{SHARDS.length}
              </span>
            </div>
            <span className="h-3.5 w-px bg-[#7CC7C0]/25" />
            <button
              type="button"
              onClick={onOpenAlmanac}
              className="flex items-center gap-1 text-xs font-semibold"
              style={{ color: cel.colorHex }}
              title="Open Almanac & Sky Calendar"
            >
              <span>{cel.symbol}</span>
              <span className="hidden text-[10px] uppercase sm:inline">D{state.dayCount}</span>
            </button>
          </div>
          <div className="flex items-center gap-2 px-1 text-[10px] font-medium tracking-[0.14em] text-[#96ABB8] uppercase">
            <span>L{state.levelId} · {state.zoneName}</span>
            {state.inShadow && <span className="text-[#B97EFF]">● Hidden</span>}
          </div>
        </div>

        {/* Compass ribbon */}
        <div className="hidden max-w-sm flex-1 flex-col items-center sm:flex">
          <div className="relative h-8 w-full overflow-hidden rounded-full border border-[#7CC7C0]/22 bg-[#0D1B28]/82">
            {COMPASS_LABELS.map((c) => {
              const diff = ((c.deg - headingDeg + 540) % 360) - 180;
              if (Math.abs(diff) > 85) return null;
              return (
                <div
                  key={c.label}
                  className="font-mono-tabular absolute top-1/2 -translate-x-1/2 -translate-y-1/2 text-[11px] font-semibold text-[#E2EBF2]/80"
                  style={{ left: `${50 + (diff / 85) * 46}%` }}
                >
                  {c.label}
                </div>
              );
            })}
            {relicMarkers.map((m) => {
              if (Math.abs(m.degOffset) > 85) return null;
              return (
                <div
                  key={m.id}
                  className="absolute top-1.5 h-2 w-2 -translate-x-1/2 rotate-45"
                  style={{ left: `${50 + (m.degOffset / 85) * 46}%`, backgroundColor: m.color }}
                />
              );
            })}
            <div className="absolute bottom-0 left-1/2 h-2 w-0.5 -translate-x-1/2 bg-[#F4BA57]" />
          </div>
        </div>

        {/* Top-right tools */}
        <div className="pointer-events-auto flex items-start gap-2">
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            <HudIconBtn onClick={onOpenForge} title="Forge & Alchemy" icon={<Flame className="h-4 w-4 text-[#FF8C42]" />} />
            <HudIconBtn onClick={onOpenRituals} title="Ritual Grimoire (O)" icon={<Sparkles className="h-4 w-4 text-[#B97EFF]" />} />
            <HudIconBtn onClick={onOpenFlute} title="Flute (K)" icon={<Music className="h-4 w-4 text-[#9BE7DF]" />} />
            <HudIconBtn onClick={onOpenAlmanac} title="Almanac & Scars" icon={<Calendar className="h-4 w-4 text-[#FFCA7A]" />} />
            <HudIconBtn onClick={onOpenCodex} title="Codex (J)" icon={<BookOpen className="h-4 w-4 text-[#56D5C8]" />} />
            <button
              type="button"
              onClick={onOpenPack}
              title="Field Pack (I)"
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#7CC7C0]/25 bg-[#0D1B28]/86 text-[#E2EBF2] hover:border-[#F4BA57]/60"
            >
              <Backpack className="h-4 w-4 text-[#F4BA57]" />
              {quickPackCount > 0 && (
                <span className="font-mono-tabular absolute -right-1 -bottom-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#F4BA57] px-1 text-[9px] font-bold text-[#070E16]">
                  {quickPackCount}
                </span>
              )}
            </button>
            <HudIconBtn onClick={onOpenMap} title="World Map (M)" icon={<MapIcon className="h-4 w-4 text-[#9BE7DF]" />} />
            <HudIconBtn onClick={onPause} title="Pause (Esc)" icon={<Pause className="h-4 w-4" />} />
          </div>
          <button
            type="button"
            onClick={onOpenMap}
            aria-label="Open world map"
            className="hidden overflow-hidden rounded-full border border-[#7CC7C0]/35 bg-[#070E16]/85 shadow-lg hover:border-[#F4BA57]/60 md:block"
          >
            <canvas ref={radarRef} width={92} height={92} className="block h-[92px] w-[92px]" />
          </button>
        </div>
      </div>

      {/* CENTER BANNERS, BOSS BAR, TRIALS, AUDIO CAPTIONS */}
      <div className="absolute top-16 left-1/2 flex w-full max-w-md -translate-x-1/2 flex-col items-center gap-1.5 px-4">
        {state.bossName && state.bossMaxHp > 0 && (
          <div className="w-full rounded-2xl border border-[#E07A74]/55 bg-[#1B0B0F]/92 px-4 py-2">
            <div className="mb-1 flex justify-between text-[10px] font-semibold tracking-wider text-[#FFD6D3] uppercase">
              <span>{state.bossName}</span>
              <span className="font-mono-tabular">{Math.ceil(state.bossHp)}/{state.bossMaxHp}</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#2A1014]">
              <div
                className="h-full bg-[#E07A74] transition-all"
                style={{ width: `${Math.max(0, Math.min(100, (state.bossHp / state.bossMaxHp) * 100))}%` }}
              />
            </div>
          </div>
        )}

        {state.waitingTrial && (
          <div className="w-full rounded-2xl border border-[#B97EFF]/60 bg-[#1B1028]/92 px-4 py-2 text-center">
            <div className="text-[10px] font-semibold tracking-wider text-[#D4B0FF] uppercase">
              Waiting-Path Trial: {state.waitingTrial.title} · {Math.ceil(state.waitingTrial.timeLeft)}s
            </div>
            <div className="text-[11px] text-[#E2EBF2]/90">{state.waitingTrial.rule}</div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#070E16]">
              <div
                className="h-full bg-[#B97EFF]"
                style={{ width: `${Math.max(0, (state.waitingTrial.timeLeft / state.waitingTrial.totalSec) * 100)}%` }}
              />
            </div>
          </div>
        )}

        {state.astralActive && (
          <div className="rounded-full border border-[#B97EFF]/60 bg-[#1B1028]/92 px-4 py-1 text-xs font-semibold text-[#D4B0FF] uppercase">
            Astral Tether · {state.astralTimeLeft.toFixed(1)}s (V to return)
          </div>
        )}

        {unreliable && (
          <div className="rounded-full border border-[#E07A74]/55 bg-[#2A1014]/92 px-3.5 py-1 text-[10px] font-semibold tracking-wider text-[#FFD6D3] uppercase">
            Mind Fractured — Seek Spring, Silent Clarity, or Bright Sun (45s)
          </div>
        )}

        {state.wardenActive && (
          <div className="flex items-center gap-2 rounded-full border border-[#E07A74]/55 bg-[#2A1014]/90 px-4 py-1 text-[11px] font-medium tracking-wider text-[#FFD6D3] uppercase">
            <ShieldAlert className="h-3.5 w-3.5 text-[#E07A74]" />
            {state.wardenStunned ? `Warden Stunned · ${Math.round(state.wardenDistance)}m` : `Hollow Warden · ${Math.round(state.wardenDistance)}m`}
          </div>
        )}

        {state.piranhaAlert && (
          <div className="flex items-center gap-2 rounded-full border border-[#E07A74]/55 bg-[#2A1014]/90 px-3.5 py-1 text-[11px] font-medium text-[#FFD6D3] uppercase">
            <AlertTriangle className="h-3.5 w-3.5 text-[#E07A74]" />
            Piranha Frenzy
          </div>
        )}

        {state.piranhaWardSeconds > 0 && (
          <div className="font-mono-tabular flex items-center gap-1.5 rounded-full border border-[#F4BA57]/50 bg-[#3E2D12]/90 px-3 py-0.5 text-[10px] text-[#FFD88A]">
            <Compass className="h-3 w-3" />
            Ward · {Math.ceil(state.piranhaWardSeconds)}s
          </div>
        )}

        {state.statusBanner && (
          <div className="rounded-2xl border border-[#F4BA57]/40 bg-[#0D1B28]/92 px-4 py-1.5 text-center text-xs font-medium text-[#FFD88A] shadow-lg">
            {state.statusBanner}
          </div>
        )}

        {state.settings.audioCaptions && state.audioCaption && (
          <div className="rounded-full border border-[#56D5C8]/35 bg-[#070E16]/88 px-3.5 py-1 text-[11px] text-[#9BE7DF] italic">
            {state.audioCaption}
          </div>
        )}
      </div>

      {/* BOTTOM CONTROLS */}
      <div className={`fixed right-0 bottom-0 left-0 flex items-end justify-between p-3 sm:p-5 ${flip ? 'flex-row-reverse' : ''}`}>
        {/* Vitals + Joystick */}
        <div className={`flex flex-col gap-2.5 ${flip ? 'items-end' : 'items-start'}`}>
          <div className="pointer-events-auto flex flex-col gap-1 rounded-2xl border border-[#7CC7C0]/25 bg-[#0D1B28]/88 p-2.5 shadow-lg">
            <VitalBar icon={<Heart className="h-3 w-3 text-[#E07A74]" />} value={displayHealth} color="#E07A74" />
            <VitalBar icon={<Utensils className="h-3 w-3 text-[#F4BA57]" />} value={state.hunger} color="#F4BA57" />
            <VitalBar icon={<Droplets className="h-3 w-3 text-[#56D5C8]" />} value={state.hydration} color="#56D5C8" />
            <VitalBar icon={<Zap className="h-3 w-3 text-[#7AE8A8]" />} value={state.stamina} color="#7AE8A8" />
            <VitalBar icon={<Eye className="h-3 w-3 text-[#B97EFF]" />} value={state.dread} color="#B97EFF" />
            <div className="mt-0.5 flex items-center justify-between gap-2 text-[10px] text-[#96ABB8]">
              <span className="flex items-center gap-1">
                <Thermometer className="h-3 w-3 text-[#FFCA7A]" />
                {Math.round(state.temperature)}°
              </span>
              <span className="flex items-center gap-1">
                <Lamp className={`h-3 w-3 ${state.lanternOn ? 'text-[#F4BA57]' : 'text-[#96ABB8]'}`} />
                {Math.round(state.lanternFuel)}%
              </span>
            </div>
            {state.poulticeCount > 0 && state.health < 75 && (
              <button
                type="button"
                onClick={onUsePoultice}
                className="mt-0.5 rounded-lg border border-[#7AE8A8]/40 bg-[#10373A]/90 px-2 py-0.5 text-[10px] font-medium text-[#9BE7DF] uppercase"
              >
                Poultice ({state.poulticeCount})
              </button>
            )}
          </div>

          <div
            ref={joyBaseRef}
            onPointerDown={handleJoyDown}
            onPointerMove={handleJoyMove}
            onPointerUp={handleJoyUp}
            onPointerCancel={handleJoyUp}
            className="pointer-events-auto relative flex h-20 w-20 items-center justify-center rounded-full border border-[#7CC7C0]/30 bg-[#0D1B28]/60 sm:h-24 sm:w-24"
          >
            <div ref={joyKnobRef} className="h-9 w-9 rounded-full border border-[#F4BA57]/60 bg-[#F4BA57]/35 shadow-md" />
          </div>
        </div>

        {/* Center Interact Prompt */}
        <div className="pointer-events-auto flex flex-col items-center gap-2 pb-1">
          {prompt && (
            <button
              type="button"
              onClick={onInteract}
              disabled={!prompt.isReady}
              className={`flex items-center gap-3 rounded-2xl border px-4 py-2.5 shadow-xl transition ${
                prompt.isReady
                  ? 'border-[#FFD88A]/70 bg-[#0D1B28]/92 text-[#E2EBF2] hover:bg-[#1B3144]'
                  : 'border-[#96ABB8]/30 bg-[#0D1B28]/80 text-[#96ABB8]'
              }`}
            >
              <InteractGlyph type={prompt.type} />
              <div className="text-left">
                <div className="text-xs font-semibold tracking-[0.08em] text-[#FFD88A] uppercase">
                  {unreliable && Math.sin(state.elapsedSeconds * 11) > 0.7 ? 'DO NOT LOOK' : prompt.label}
                </div>
                <div className="text-[11px] text-[#96ABB8]">{prompt.subtitle}</div>
              </div>
              <span className="font-mono-tabular ml-1 rounded-md border border-[#7CC7C0]/35 bg-[#132433] px-1.5 py-0.5 text-[10px] font-semibold text-[#9BE7DF]">
                E
              </span>
            </button>
          )}
        </div>

        {/* Bottom-right Action Cluster (Combat, Lantern, Stealth, Astral, Pulse) */}
        <div className={`pointer-events-auto flex flex-col gap-2 ${flip ? 'items-start' : 'items-end'}`}>
          <div className="flex flex-wrap justify-end gap-1.5">
            <ActionChip onClick={onToggleLantern} active={state.lanternOn} label="Lamp" keyHint="L" icon={<Lamp className="h-3.5 w-3.5" />} />
            <ActionChip onClick={onToggleAstral} active={state.astralActive} label="Astral" keyHint="V" icon={<Eye className="h-3.5 w-3.5" />} />
            <ActionChip onClick={onLockOn} active={Boolean(state.lockedTargetName)} label="Lock" keyHint="T" icon={<Crosshair className="h-3.5 w-3.5" />} />
            <ActionChip onClick={onPlaceFlare} active={false} label="Flare" keyHint="" icon={<Flame className="h-3.5 w-3.5" />} />
          </div>
          <div className="flex items-center gap-1.5">
            <ActionChip onClick={onAttack} active={false} label="Slash" keyHint="R" icon={<Sword className="h-3.5 w-3.5" />} />
            <ActionChip onClick={onShoot} active={false} label="Shoot" keyHint="G" icon={<Crosshair className="h-3.5 w-3.5" />} />
            <ActionChip onClick={onDodge} active={false} label="Dodge" keyHint="C" icon={<Wind className="h-3.5 w-3.5" />} />
            <button
              type="button"
              onPointerDown={() => onSprintChange(true)}
              onPointerUp={() => onSprintChange(false)}
              onPointerLeave={() => onSprintChange(false)}
              className={`flex h-11 w-11 flex-col items-center justify-center rounded-2xl border text-[9px] font-semibold uppercase ${
                state.isSprinting ? 'border-[#FFD88A] bg-[#F4BA57] text-[#070E16]' : 'border-[#7CC7C0]/30 bg-[#0D1B28]/86 text-[#E2EBF2]'
              }`}
            >
              <Zap className="h-3.5 w-3.5" />
              Run
            </button>
            <button
              type="button"
              onClick={onJump}
              className="flex h-11 w-11 flex-col items-center justify-center rounded-2xl border border-[#7CC7C0]/30 bg-[#0D1B28]/86 text-[9px] font-semibold text-[#E2EBF2] uppercase"
            >
              <span className="text-xs leading-none">↑</span>
              Jump
            </button>
          </div>
          <button
            type="button"
            onClick={onTriggerBeacon}
            disabled={!beaconReady}
            className={`relative flex h-14 w-14 flex-col items-center justify-center overflow-hidden rounded-full border-2 text-[9px] font-semibold tracking-wider uppercase shadow-lg transition ${
              beaconReady
                ? 'border-[#F4BA57] bg-[#3E2D12]/90 text-[#FFD88A] hover:bg-[#523B18]'
                : 'border-[#7CC7C0]/25 bg-[#0D1B28]/80 text-[#96ABB8]'
            }`}
          >
            {!beaconReady && (
              <div
                className="absolute right-0 bottom-0 left-0 bg-[#56D5C8]/20"
                style={{ height: `${Math.round(state.beaconCooldownFraction * 100)}%` }}
              />
            )}
            <Radio className="relative z-10 h-4 w-4" />
            <span className="relative z-10">Pulse</span>
          </button>
        </div>
      </div>
    </div>
  );
};

const HudIconBtn: React.FC<{ onClick: () => void; title: string; icon: React.ReactNode }> = ({ onClick, title, icon }) => (
  <button
    type="button"
    onClick={onClick}
    title={title}
    className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#7CC7C0]/25 bg-[#0D1B28]/86 text-[#E2EBF2] transition hover:border-[#F4BA57]/60"
  >
    {icon}
  </button>
);

const ActionChip: React.FC<{
  onClick: () => void;
  active: boolean;
  label: string;
  keyHint: string;
  icon: React.ReactNode;
}> = ({ onClick, active, label, keyHint, icon }) => (
  <button
    type="button"
    onClick={onClick}
    title={keyHint ? `${label} (${keyHint})` : label}
    className={`flex h-11 min-w-[44px] flex-col items-center justify-center rounded-2xl border px-1.5 text-[8px] font-semibold uppercase transition ${
      active
        ? 'border-[#F4BA57] bg-[#F4BA57]/25 text-[#FFD88A]'
        : 'border-[#7CC7C0]/30 bg-[#0D1B28]/86 text-[#E2EBF2] hover:border-[#F4BA57]/60'
    }`}
  >
    {icon}
    <span>{label}</span>
  </button>
);

const VitalBar: React.FC<{ icon: React.ReactNode; value: number; color: string }> = ({ icon, value, color }) => (
  <div className="flex items-center gap-2">
    {icon}
    <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#1B3144] sm:w-24">
      <div
        className="h-full rounded-full transition-all duration-200"
        style={{ width: `${Math.max(0, Math.min(100, value))}%`, backgroundColor: color }}
      />
    </div>
    <span className="font-mono-tabular w-6 text-right text-[9px] text-[#96ABB8]">{Math.round(value)}</span>
  </div>
);

const InteractGlyph: React.FC<{ type: InteractType }> = ({ type }) => {
  switch (type) {
    case InteractType.FISH:
      return <Fish className="h-5 w-5 text-[#56D5C8]" />;
    case InteractType.CAMPFIRE:
      return <Flame className="h-5 w-5 text-[#FF8C42]" />;
    case InteractType.DRINK_WATER:
      return <Droplets className="h-5 w-5 text-[#56D5C8]" />;
    default:
      return <Sparkles className="h-5 w-5 text-[#F4BA57]" />;
  }
};
