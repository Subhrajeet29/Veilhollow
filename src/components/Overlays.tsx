import React, { useState } from 'react';
import {
  CheckCircle2,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ProfileDatabase, exportWorldSeedString } from '../game/database';
import {
  DEFEAT_META,
  DefeatCause,
  GameUiState,
  GraphicsQuality,
  SettingsState,
} from '../game/gameState';
import {
  EchoRelic,
  LORE_NOTES,
  LoreNote,
  RELICS,
  SHARDS,
  getCompletionPercent,
} from '../game/worldData';
import {
  BestiaryPanel,
  TapestryOfFatesPanel,
  ThreadBoardPanel,
} from './ExpansionOverlays';

function formatElapsed(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

export const RelicDiscoveryOverlay: React.FC<{
  relic: EchoRelic;
  collectedCount: number;
  onDismiss: () => void;
}> = ({ relic, collectedCount, onDismiss }) => (
  <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#070E16]/78 p-6">
    <div className="w-full max-w-md rounded-3xl border border-[#F4BA57]/45 bg-[#0D1B28] p-7 text-center shadow-2xl">
      <div
        className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border"
        style={{ borderColor: relic.colorHex, backgroundColor: 'rgba(62,45,18,0.4)' }}
      >
        <Sparkles className="h-7 w-7" style={{ color: relic.colorHex }} />
      </div>
      <div className="text-[11px] font-medium tracking-[0.26em] text-[#56D5C8] uppercase">
        Relic Awakened · {collectedCount}/{RELICS.length}
      </div>
      <h2 className="font-display mt-2 text-2xl font-semibold tracking-wide text-[#E2EBF2]">
        {relic.title}
      </h2>
      <div className="mt-1 text-xs tracking-wider text-[#96ABB8] uppercase">{relic.siteName}</div>
      <p className="mt-5 border-y border-[#7CC7C0]/20 py-4 text-sm leading-relaxed text-[#FFD88A] italic">
        {relic.inscription}
      </p>
      <p className="mt-4 text-xs leading-relaxed text-[#96ABB8]">{relic.mysteryClue}</p>
      <button
        type="button"
        onClick={onDismiss}
        className="mt-6 w-full rounded-full bg-[#F4BA57] py-3 text-xs font-semibold tracking-[0.14em] text-[#070E16] uppercase transition hover:bg-[#FFD88A]"
      >
        Continue Journey
      </button>
    </div>
  </div>
);

export const LoreOverlay: React.FC<{ note: LoreNote; onDismiss: () => void }> = ({
  note,
  onDismiss,
}) => (
  <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#070E16]/76 p-6">
    <div className="w-full max-w-md rounded-3xl border border-[#7CC7C0]/35 bg-[#0D1B28] p-7 shadow-2xl">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[10px] font-medium tracking-[0.24em] text-[#56D5C8] uppercase">
            {note.locationName}
          </div>
          <h2 className="font-display mt-1 text-xl font-semibold text-[#E2EBF2]">{note.title}</h2>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-full p-1.5 text-[#96ABB8] hover:bg-[#1B3144] hover:text-[#E2EBF2]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <p className="mt-5 text-sm leading-7 text-[#E2EBF2]/92">{note.entry}</p>
      <div className="mt-5 text-right text-xs text-[#F4BA57] italic">— {note.author}</div>
      <button
        type="button"
        onClick={onDismiss}
        className="mt-6 w-full rounded-full border border-[#7CC7C0]/40 bg-[#132433] py-2.5 text-xs font-semibold tracking-[0.12em] text-[#E2EBF2] uppercase transition hover:border-[#F4BA57]/60 hover:text-[#FFD88A]"
      >
        Record in Codex
      </button>
    </div>
  </div>
);

export const CodexOverlay: React.FC<{
  state: GameUiState;
  db: ProfileDatabase;
  onClose: () => void;
}> = ({ state, db, onClose }) => {
  const [tab, setTab] = useState<'relics' | 'shards' | 'lore' | 'threads' | 'bestiary' | 'tapestry'>('relics');
  const [imgFailed, setImgFailed] = useState(false);

  const pct = getCompletionPercent({
    relicsCollected: state.discoveredRelicIds.length,
    shardsCollected: state.discoveredShardIds.length,
    loreCollected: state.discoveredLoreIds.length,
    ossuaryOpened: state.ossuaryOpened,
    clockworkSolved: state.clockworkSolved,
  });

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#070E16]/82 p-4 sm:p-6">
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-[#7CC7C0]/30 bg-[#0D1B28] shadow-2xl">
        <div
          className="relative h-28 shrink-0 overflow-hidden"
          style={{ background: 'linear-gradient(135deg, #102436 0%, #163945 52%, #2E2414 100%)' }}
        >
          {!imgFailed && (
            <img
              src="/images/journal_header.jpg"
              alt="Veilhollow Field Codex"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover opacity-65"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D1B28] via-[#0D1B28]/40 to-transparent" />
          <div className="absolute right-5 bottom-3 left-5 flex items-end justify-between">
            <div>
              <div className="text-[10px] font-medium tracking-[0.26em] text-[#56D5C8] uppercase">
                Field Journal · {pct}% Restored · {state.run.rescuedPrisonerIds.length}/100 Rescued
              </div>
              <h2 className="font-display text-2xl font-semibold text-[#E2EBF2]">Explorer&apos;s Codex</h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#7CC7C0]/30 bg-[#070E16]/75 text-[#E2EBF2] hover:border-[#F4BA57]/60"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 border-b border-[#7CC7C0]/20 px-5 py-3">
          {([
            ['relics', `Relics (${state.discoveredRelicIds.length}/${RELICS.length})`],
            ['shards', `Shards (${state.discoveredShardIds.length}/${SHARDS.length})`],
            ['lore', `Lore (${state.discoveredLoreIds.length}/${LORE_NOTES.length})`],
            ['threads', 'Thread Board'],
            ['bestiary', 'Bestiary'],
            ['tapestry', 'Tapestry of Fates'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`rounded-full px-3 py-1 text-[11px] font-medium tracking-wider uppercase transition ${
                tab === key
                  ? 'bg-[#F4BA57] text-[#070E16]'
                  : 'border border-[#7CC7C0]/25 bg-[#132433] text-[#96ABB8] hover:text-[#E2EBF2]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="veil-scrollbar flex-1 space-y-2.5 overflow-y-auto p-5">
          {tab === 'relics' &&
            RELICS.map((r) => {
              const found = state.discoveredRelicIds.includes(r.id);
              return (
                <div key={r.id} className="rounded-2xl border border-[#7CC7C0]/20 bg-[#132433]/85 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {found ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: r.colorHex }} />
                      ) : (
                        <Lock className="h-4 w-4 shrink-0 text-[#96ABB8]" />
                      )}
                      <span className="font-display text-sm font-semibold text-[#E2EBF2]">{r.title}</span>
                    </div>
                    <span className="text-[10px] tracking-wider text-[#96ABB8] uppercase">{r.siteName}</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#96ABB8]">
                    {found ? r.inscription : r.codexHint}
                  </p>
                </div>
              );
            })}

          {tab === 'shards' &&
            SHARDS.map((s) => {
              const found = state.discoveredShardIds.includes(s.id);
              return (
                <div key={s.id} className="flex items-start justify-between gap-3 rounded-2xl border border-[#7CC7C0]/20 bg-[#132433]/85 p-3.5">
                  <div>
                    <div className="flex items-center gap-2">
                      {found ? <CheckCircle2 className="h-4 w-4 text-[#56D5C8]" /> : <Lock className="h-4 w-4 text-[#96ABB8]" />}
                      <span className="text-sm font-medium text-[#E2EBF2]">{s.title}</span>
                    </div>
                    <p className="mt-1 text-xs text-[#96ABB8]">{found ? 'Claimed and harmonized.' : s.hint}</p>
                  </div>
                  <span className="shrink-0 text-[10px] tracking-wider text-[#56D5C8] uppercase">{s.areaName}</span>
                </div>
              );
            })}

          {tab === 'lore' &&
            LORE_NOTES.map((n) => {
              const found = state.discoveredLoreIds.includes(n.id);
              return (
                <div key={n.id} className="rounded-2xl border border-[#7CC7C0]/20 bg-[#132433]/85 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-semibold text-[#E2EBF2]">
                      {found ? n.title : 'Undiscovered Stele'}
                    </span>
                    <span className="text-[10px] tracking-wider text-[#9BE7DF] uppercase">{n.locationName}</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#96ABB8]">
                    {found ? `${n.entry} — ${n.author}` : 'Seek this glowing inscription stele in the mist.'}
                  </p>
                </div>
              );
            })}

          {tab === 'threads' && <ThreadBoardPanel run={state.run} />}
          {tab === 'bestiary' && <BestiaryPanel run={state.run} />}
          {tab === 'tapestry' && <TapestryOfFatesPanel db={db} />}
        </div>
      </div>
    </div>
  );
};

export const CaughtOverlay: React.FC<{
  cause: DefeatCause;
  ironLantern: boolean;
  onRespawn: () => void;
  onRestart: () => void;
}> = ({ cause, ironLantern, onRespawn, onRestart }) => {
  const meta = DEFEAT_META[cause];
  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#180709]/84 p-6">
      <div className="w-full max-w-md rounded-3xl border border-[#E07A74]/45 bg-[#0D1B28] p-7 text-center shadow-2xl">
        <div className="text-[11px] font-medium tracking-[0.26em] text-[#E07A74] uppercase">
          {ironLantern ? 'Iron Lantern Shattered — Profile Sealed' : 'Lantern Extinguished'}
        </div>
        <h2 className="font-display mt-2 text-2xl font-semibold text-[#E2EBF2]">{meta.title}</h2>
        <p className="mt-4 text-sm leading-relaxed text-[#96ABB8]">{meta.description}</p>
        {ironLantern && (
          <p className="mt-3 rounded-xl border border-[#F4BA57]/35 bg-[#3E2D12]/55 p-2.5 text-xs text-[#FFD88A]">
            Your weapon has been stored in the Heirloom Vault for future profiles to discover.
          </p>
        )}
        <div className="mt-6 flex flex-col gap-2.5">
          {!ironLantern && (
            <button
              type="button"
              onClick={onRespawn}
              className="w-full rounded-full bg-[#F4BA57] py-3 text-xs font-semibold tracking-[0.14em] text-[#070E16] uppercase hover:bg-[#FFD88A]"
            >
              Return to Lantern Overlook
            </button>
          )}
          <button
            type="button"
            onClick={onRestart}
            className="w-full rounded-full border border-[#7CC7C0]/30 bg-[#132433] py-2.5 text-xs font-medium tracking-[0.12em] text-[#E2EBF2] uppercase hover:border-[#F4BA57]/60"
          >
            {ironLantern ? 'Return to Title' : 'Restart Journey'}
          </button>
        </div>
      </div>
    </div>
  );
};

export const PauseOverlay: React.FC<{
  state: GameUiState;
  settings: SettingsState;
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
  onToggleAudio: () => void;
  onToggleQuality: () => void;
  onUpdateSettings: (patch: Partial<SettingsState>) => void;
  onSensitivityChange: (val: number) => void;
}> = ({
  state,
  settings,
  onResume,
  onRestart,
  onTitle,
  onToggleAudio,
  onToggleQuality,
  onUpdateSettings,
  onSensitivityChange,
}) => {
  const seedStr = exportWorldSeedString(state.run.worldSeed, state.levelId);
  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#070E16]/80 p-6">
      <div className="w-full max-w-sm rounded-3xl border border-[#7CC7C0]/30 bg-[#0D1B28] p-6 shadow-2xl">
        <div className="flex items-center gap-2 text-[#56D5C8]">
          <Pause className="h-4 w-4" />
          <span className="text-[11px] font-medium tracking-[0.24em] uppercase">Paused</span>
        </div>
        <h2 className="font-display mt-1 text-2xl font-semibold text-[#E2EBF2]">Veilhollow</h2>
        <div className="font-mono-tabular mt-1 text-xs text-[#96ABB8]">
          L{state.levelId} · {state.zoneName} · {formatElapsed(state.elapsedSeconds)}
        </div>

        <div className="mt-4 space-y-2.5 rounded-2xl border border-[#7CC7C0]/20 bg-[#132433]/80 p-4 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-[#E2EBF2]">Ambient Audio</span>
            <button
              type="button"
              onClick={onToggleAudio}
              className="flex items-center gap-1.5 rounded-full border border-[#7CC7C0]/30 bg-[#0D1B28] px-3 py-1 text-[11px] text-[#E2EBF2]"
            >
              {settings.audioEnabled ? <Volume2 className="h-3.5 w-3.5 text-[#F4BA57]" /> : <VolumeX className="h-3.5 w-3.5 text-[#96ABB8]" />}
              {settings.audioEnabled ? 'On' : 'Muted'}
            </button>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#E2EBF2]">Mist Quality</span>
            <button
              type="button"
              onClick={onToggleQuality}
              className="rounded-full border border-[#7CC7C0]/30 bg-[#0D1B28] px-3 py-1 text-[11px] text-[#9BE7DF]"
            >
              {settings.graphicsQuality === GraphicsQuality.HIGH ? 'High' : 'Standard'}
            </button>
          </div>
          <ToggleRow label="Audio Captions (Spatial Scares)" checked={settings.audioCaptions} onChange={(v) => onUpdateSettings({ audioCaptions: v })} />
          <ToggleRow label="Whisper Guidance (Hints)" checked={settings.whisperGuidance} onChange={(v) => onUpdateSettings({ whisperGuidance: v })} />
          <ToggleRow label="Flip HUD (One-Handed Left)" checked={settings.flipHudLeft} onChange={(v) => onUpdateSettings({ flipHudLeft: v })} />
          <div className="flex items-center justify-between">
            <span className="text-[#E2EBF2]">FPS Cap</span>
            <button
              type="button"
              onClick={() => onUpdateSettings({ fpsCap: settings.fpsCap === 60 ? 30 : 60 })}
              className="font-mono-tabular rounded-full border border-[#7CC7C0]/30 bg-[#0D1B28] px-3 py-1 text-[11px] text-[#FFD88A]"
            >
              {settings.fpsCap} FPS
            </button>
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[#E2EBF2]">Look Sensitivity</span>
              <span className="font-mono-tabular text-[#96ABB8]">{settings.lookSensitivity.toFixed(1)}×</span>
            </div>
            <input
              type="range"
              min={0.4}
              max={2.0}
              step={0.1}
              value={settings.lookSensitivity}
              onChange={(e) => onSensitivityChange(parseFloat(e.target.value))}
              className="w-full accent-[#F4BA57]"
            />
          </div>
          <div className="border-t border-[#7CC7C0]/15 pt-2 text-[10px] text-[#96ABB8]">
            World Seed: <span className="font-mono-tabular text-[#FFD88A]">{seedStr}</span>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2">
          <button
            type="button"
            onClick={onResume}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#F4BA57] py-3 text-xs font-semibold tracking-[0.14em] text-[#070E16] uppercase hover:bg-[#FFD88A]"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            Resume
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onRestart}
              className="flex items-center justify-center gap-1.5 rounded-full border border-[#7CC7C0]/30 bg-[#132433] py-2.5 text-xs font-medium text-[#E2EBF2]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restart
            </button>
            <button
              type="button"
              onClick={onTitle}
              className="rounded-full border border-[#7CC7C0]/30 bg-[#132433] py-2.5 text-xs font-medium text-[#96ABB8]"
            >
              Title
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const ToggleRow: React.FC<{ label: string; checked: boolean; onChange: (v: boolean) => void }> = ({
  label,
  checked,
  onChange,
}) => (
  <label className="flex items-center justify-between gap-2 text-[#E2EBF2]">
    <span>{label}</span>
    <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="accent-[#F4BA57]" />
  </label>
);

export const VictoryOverlay: React.FC<{
  state: GameUiState;
  onKeepExploring: () => void;
  onPlayAgain: () => void;
}> = ({ state, onKeepExploring, onPlayAgain }) => {
  const ending = state.composedEnding;
  const pct = getCompletionPercent({
    relicsCollected: state.discoveredRelicIds.length,
    shardsCollected: state.discoveredShardIds.length,
    loreCollected: state.discoveredLoreIds.length,
    ossuaryOpened: state.ossuaryOpened,
    clockworkSolved: state.clockworkSolved,
  });

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#070E16]/86 p-5">
      <div className="veil-scrollbar max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#FFCA7A]/55 bg-[#0D1B28] p-7 text-center shadow-2xl">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-[#FFCA7A] bg-[#3E2D12]/60">
          <Sparkles className="h-6 w-6 text-[#FFCA7A]" />
        </div>
        <div className="font-mono-tabular text-[11px] font-medium tracking-[0.26em] text-[#56D5C8] uppercase">
          {ending ? `FATE #${ending.endingHash} · ${ending.subtitle}` : 'Dawn Restored'}
        </div>
        <h2 className="font-display mt-2 text-3xl font-semibold text-[#E2EBF2]">
          {ending?.title ?? 'The Veil Lifts'}
        </h2>

        {ending?.fortifiedWarning && (
          <div className="mt-3 rounded-xl border border-[#E07A74]/45 bg-[#2A1014]/75 px-3 py-1.5 text-xs text-[#FFD6D3]">
            Adaptive Loop Memory: You walked this exit before — the Veil has fortified this path!
          </div>
        )}

        <div className="mt-4 space-y-2.5 border-y border-[#7CC7C0]/20 py-4 text-left text-xs leading-relaxed text-[#E2EBF2]/92">
          {(ending?.paragraphs ?? [
            'All five echoes resonate through the Astral Gate. Morning light breaks across Veilhollow once more.',
          ]).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>

        <div className="font-mono-tabular mt-5 grid grid-cols-3 gap-2 rounded-2xl border border-[#7CC7C0]/20 bg-[#132433] p-3 text-center">
          <div>
            <div className="text-base font-semibold text-[#F4BA57]">{formatElapsed(state.elapsedSeconds)}</div>
            <div className="text-[10px] tracking-wider text-[#96ABB8] uppercase">Time</div>
          </div>
          <div>
            <div className="text-base font-semibold text-[#56D5C8]">
              {state.discoveredShardIds.length}/{SHARDS.length}
            </div>
            <div className="text-[10px] tracking-wider text-[#96ABB8] uppercase">Shards</div>
          </div>
          <div>
            <div className="text-base font-semibold text-[#FFCA7A]">{pct}%</div>
            <div className="text-[10px] tracking-wider text-[#96ABB8] uppercase">Complete</div>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onKeepExploring}
            className="w-full rounded-full border border-[#7CC7C0]/35 bg-[#132433] py-2.5 text-xs font-semibold tracking-[0.12em] text-[#E2EBF2] uppercase"
          >
            Continue Exploring
          </button>
          <button
            type="button"
            onClick={onPlayAgain}
            className="w-full rounded-full bg-[#F4BA57] py-3 text-xs font-semibold tracking-[0.14em] text-[#070E16] uppercase hover:bg-[#FFD88A]"
          >
            Wake Again (Loop {state.run.loopNumber + 1})
          </button>
        </div>
      </div>
    </div>
  );
};
