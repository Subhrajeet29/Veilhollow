import React, { useEffect, useRef, useState } from 'react';
import { MapPin, Navigation, X } from 'lucide-react';
import { GameUiState } from '../game/gameState';
import { LEVELS_CATALOG } from '../game/catalogs/worldContent';
import {
  CAIRN_SITES,
  CAMPFIRES,
  HUNTING_TOOLS,
  LORE_NOTES,
  PATH_SEGMENTS,
  RELICS,
  RESONANCE_BELLS,
  SHARDS,
  WATER_SPRINGS,
  WORLD_CONSTANTS,
  WORLD_HERBS,
  sampleHeight,
} from '../game/worldData';

interface WorldMapOverlayProps {
  state: GameUiState;
  onAddPin: (x: number, z: number, color: string, label: string) => void;
  onClearPins: () => void;
  onWaystoneTravel: (targetLevel: number) => void;
  onClose: () => void;
}

const PIN_COLORS = ['#F4BA57', '#56D5C8', '#E07A74', '#B97EFF'];

export const WorldMapOverlay: React.FC<WorldMapOverlayProps> = ({
  state,
  onAddPin,
  onClearPins,
  onWaystoneTravel,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pinColor, setPinColor] = useState(PIN_COLORS[0]);
  const levelMeta = LEVELS_CATALOG.find((l) => l.id === state.levelId) ?? LEVELS_CATALOG[0];

  const half = 98;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const toX = (wx: number) => ((wx + half) / (half * 2)) * w;
    const toY = (wz: number) => ((wz + half) / (half * 2)) * h;

    ctx.clearRect(0, 0, w, h);

    const res = 76;
    const cellW = w / res;
    const cellH = h / res;
    for (let iz = 0; iz < res; iz++) {
      const wz = -half + ((iz + 0.5) / res) * half * 2;
      for (let ix = 0; ix < res; ix++) {
        const wx = -half + ((ix + 0.5) / res) * half * 2;
        const elev = sampleHeight(wx, wz);
        if (Math.hypot(wx, wz) > WORLD_CONSTANTS.PLAYABLE_RADIUS + 4) ctx.fillStyle = '#050B12';
        else if (elev < WORLD_CONSTANTS.WATER_LEVEL) ctx.fillStyle = elev < -1.0 ? '#0E2E3E' : '#164256';
        else if (elev < 3.5) ctx.fillStyle = '#122624';
        else if (elev < 8.5) ctx.fillStyle = '#18322E';
        else if (elev < 14) ctx.fillStyle = '#253940';
        else ctx.fillStyle = '#364A52';
        ctx.fillRect(ix * cellW, iz * cellH, cellW + 0.8, cellH + 0.8);
      }
    }

    ctx.strokeStyle = 'rgba(124, 199, 192, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(toX(0), toY(0), (WORLD_CONSTANTS.PLAYABLE_RADIUS / (half * 2)) * w, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(244, 186, 87, 0.34)';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    for (const seg of PATH_SEGMENTS) {
      ctx.beginPath();
      ctx.moveTo(toX(seg[0][0]), toY(seg[0][1]));
      ctx.lineTo(toX(seg[1][0]), toY(seg[1][1]));
      ctx.stroke();
    }

    ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(226, 235, 242, 0.6)';
    const labels: Array<[number, number, string]> = [
      [0, -13, 'SANCTUARY'],
      [WORLD_CONSTANTS.OSSUARY_X, WORLD_CONSTANTS.OSSUARY_Z + 17, 'OSSUARY'],
      [WORLD_CONSTANTS.MIRROR_X, WORLD_CONSTANTS.MIRROR_Z + 15, 'MIRROR-POOL'],
      [WORLD_CONSTANTS.SPIRE_X, WORLD_CONSTANTS.SPIRE_Z - 14, 'CLOCKWORK SPIRE'],
      [-33, -44, 'ELDER GROVE'],
      [4, -55, 'WATCHTOWER'],
      [0, 56, 'MIRROR LAKE'],
    ];
    for (const [lx, lz, text] of labels) ctx.fillText(text, toX(lx), toY(lz));

    const dot = (wx: number, wz: number, color: string, rad: number, stroke?: string) => {
      ctx.beginPath();
      ctx.arc(toX(wx), toY(wz), rad, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    };

    for (const sp of WATER_SPRINGS) dot(sp.x, sp.z, '#38C8E8', 3.5);
    for (const cf of CAMPFIRES) dot(cf.x, cf.z, '#FF8C42', 4, '#070E16');
    for (const b of RESONANCE_BELLS) dot(b.x, b.z, '#FFD88A', 3.5, '#070E16');
    for (const c of CAIRN_SITES) {
      if (!state.stackedCairnIds.includes(c.id)) dot(c.x, c.z, '#96ABB8', 2.8);
    }
    for (const hb of WORLD_HERBS) {
      if (!state.collectedHerbIds.includes(hb.id)) dot(hb.x, hb.z, '#7AE8A8', 3);
    }
    for (const t of HUNTING_TOOLS) {
      if (!state.collectedToolIds.includes(t.id)) dot(t.x, t.z, '#FFCA7A', 4.2, '#070E16');
    }
    for (const a of state.visibleAnimals) dot(a.x, a.z, '#D6B89A', 2.5);
    for (const npc of state.npcDots) dot(npc.x, npc.z, '#B97EFF', 4.5, '#070E16');
    for (const bx of state.boxDots) dot(bx.x, bx.z, '#F4BA57', 3.2, '#070E16');
    for (const ex of state.exitDots) dot(ex.x, ex.z, '#FFCA7A', 6, '#FFFFFF');
    for (const n of LORE_NOTES) {
      if (!state.discoveredLoreIds.includes(n.id) && (!n.hiddenUntilSolved || state.clockworkSolved)) {
        dot(n.x, n.z, '#9BE7DF', 3);
      }
    }
    for (const s of SHARDS) {
      if (!state.discoveredShardIds.includes(s.id)) dot(s.x, s.z, '#56D5C8', 3.8, '#070E16');
    }
    for (const r of RELICS) {
      const done = state.discoveredRelicIds.includes(r.id);
      dot(r.x, r.z, done ? 'rgba(150,171,184,0.4)' : r.colorHex, done ? 4 : 6.2, '#070E16');
    }

    // Hide enemy radar in Eclipse Nightmare
    if (state.activeProfile.difficulty !== 'ECLIPSE_NIGHTMARE') {
      for (const e of state.enemyDots) dot(e.x, e.z, '#E07A74', 4.2, '#070E16');
      if (state.wardenActive) dot(state.wardenX, state.wardenZ, state.wardenStunned ? '#56D5C8' : '#E07A74', 6, '#FFFFFF');
    }

    // Custom player map pins
    for (const pin of state.run.mapPins.filter((p) => p.levelId === state.levelId)) {
      const px = toX(pin.x);
      const py = toY(pin.z);
      ctx.fillStyle = pin.color;
      ctx.strokeStyle = '#070E16';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(px, py - 9);
      ctx.lineTo(px + 6, py);
      ctx.lineTo(px, py + 5);
      ctx.lineTo(px - 6, py);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Player marker
    const px = toX(state.player.x);
    const py = toY(state.player.z);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-state.player.yaw);
    ctx.fillStyle = 'rgba(244, 186, 87, 0.25)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 26, -Math.PI / 2 - 0.48, -Math.PI / 2 + 0.48);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#F4BA57';
    ctx.strokeStyle = '#070E16';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(5.5, 6);
    ctx.lineTo(0, 3);
    ctx.lineTo(-5.5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }, [state]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    const wx = Math.round(nx * (half * 2) - half);
    const wz = Math.round(ny * (half * 2) - half);
    onAddPin(wx, wz, pinColor, `Pin (${wx}, ${wz})`);
  };

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#070E16]/85 p-4">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#7CC7C0]/30 bg-[#0D1B28] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#7CC7C0]/20 px-6 py-4">
          <div>
            <div className="text-[10px] font-medium tracking-[0.24em] text-[#56D5C8] uppercase">
              Level {state.levelId} · {levelMeta.name}
            </div>
            <h2 className="font-display text-xl font-semibold text-[#E2EBF2]">Cartography &amp; Waystones</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#7CC7C0]/30 text-[#E2EBF2]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="veil-scrollbar flex flex-col items-center overflow-y-auto p-4 sm:p-5">
          <div className="mb-2 flex w-full max-w-[460px] flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-1.5 text-[#96ABB8]">
              <MapPin className="h-3.5 w-3.5 text-[#F4BA57]" />
              Click map to drop pin:
              {PIN_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setPinColor(c)}
                  className={`h-4 w-4 rounded-full border-2 ${pinColor === c ? 'border-white' : 'border-transparent'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            {state.run.mapPins.length > 0 && (
              <button type="button" onClick={onClearPins} className="text-[10px] text-[#E07A74] uppercase">
                Clear Pins
              </button>
            )}
          </div>

          <div className="w-full max-w-[460px] overflow-hidden rounded-2xl border border-[#7CC7C0]/25 bg-[#050B12]">
            <canvas
              ref={canvasRef}
              width={520}
              height={520}
              onClick={handleCanvasClick}
              className="block h-auto w-full cursor-crosshair"
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10px] text-[#96ABB8]">
            <LegendItem color="#F4BA57" label="You / Relics / Boxes" />
            <LegendItem color="#56D5C8" label="Shards" />
            <LegendItem color="#B97EFF" label="NPCs" />
            <LegendItem color="#FFCA7A" label="Exits / Tools" />
            <LegendItem color="#FF8C42" label="Campfires" />
            {state.activeProfile.difficulty !== 'ECLIPSE_NIGHTMARE' && <LegendItem color="#E07A74" label="Threats" />}
          </div>

          {/* Waystone Fast-Travel */}
          <div className="mt-4 w-full max-w-[460px] rounded-2xl border border-[#7CC7C0]/20 bg-[#132433] p-3">
            <div className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold tracking-wider text-[#56D5C8] uppercase">
              <Navigation className="h-3.5 w-3.5" />
              Realm Waystone Shift (Mist-Wash Transition)
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {LEVELS_CATALOG.map((lvl) => (
                <button
                  key={lvl.id}
                  type="button"
                  disabled={lvl.id === state.levelId}
                  onClick={() => {
                    onWaystoneTravel(lvl.id);
                    onClose();
                  }}
                  className={`rounded-xl py-1.5 text-[10px] font-semibold uppercase ${
                    lvl.id === state.levelId
                      ? 'bg-[#F4BA57] text-[#070E16]'
                      : 'border border-[#7CC7C0]/25 bg-[#0D1B28] text-[#E2EBF2] hover:border-[#F4BA57]'
                  }`}
                >
                  L{lvl.id}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const LegendItem: React.FC<{ color: string; label: string }> = ({ color, label }) => (
  <div className="flex items-center gap-1.5">
    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
    <span>{label}</span>
  </div>
);
