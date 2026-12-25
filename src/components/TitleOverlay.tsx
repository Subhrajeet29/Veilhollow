import React, { useState } from 'react';
import {
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  DIFFICULTY_META,
  DifficultyMode,
  ProfileDatabase,
  ProfileRecord,
} from '../game/database';
import { GraphicsQuality, SettingsState } from '../game/gameState';

interface TitleOverlayProps {
  db: ProfileDatabase;
  activeProfile: ProfileRecord;
  hasSavedProgress: boolean;
  discoveredRelicCount: number;
  discoveredShardCount: number;
  completionPercent: number;
  settings: SettingsState;
  onStartNew: (worldSeed?: string) => void;
  onContinue: () => void;
  onSelectProfile: (profileId: string) => void;
  onCreateProfile: (name: string, difficulty: DifficultyMode, ironLantern: boolean, seed: string) => void;
  onToggleAudio: () => void;
  onToggleQuality: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  db,
  activeProfile,
  hasSavedProgress,
  discoveredRelicCount,
  discoveredShardCount,
  completionPercent,
  settings,
  onStartNew,
  onContinue,
  onSelectProfile,
  onCreateProfile,
  onToggleAudio,
  onToggleQuality,
}) => {
  const [showProfiles, setShowProfiles] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDiff, setNewDiff] = useState<DifficultyMode>(DifficultyMode.TRAVELER);
  const [newIron, setNewIron] = useState(false);
  const [newSeed, setNewSeed] = useState('VEIL-0418');

  const diffMeta = DIFFICULTY_META[activeProfile.difficulty];
  const uniqueEndings = Object.keys(db.endingsRegistry).length;

  return (
    <div className="pointer-events-auto fixed inset-0 z-20 flex flex-col items-center justify-between px-6 py-8 md:py-12">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 44%, rgba(7,14,22,0.18) 0%, rgba(7,14,22,0.62) 68%, rgba(7,14,22,0.88) 100%)',
        }}
      />

      {/* Top quick toggles */}
      <div className="relative z-10 flex w-full max-w-5xl items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setShowProfiles(true)}
          className="flex items-center gap-2 rounded-full border border-[#F4BA57]/35 bg-[#0D1B28]/88 px-3.5 py-1.5 text-xs font-medium text-[#E2EBF2] transition hover:border-[#F4BA57]/70"
        >
          <span className="text-[#F4BA57]">{activeProfile.rune}</span>
          <span>{activeProfile.name}</span>
          <span className="text-[10px] tracking-wider text-[#56D5C8] uppercase">
            {diffMeta.label}
          </span>
          {activeProfile.ironLantern && (
            <Shield className="h-3.5 w-3.5 text-[#E07A74]" aria-label="Iron Lantern" />
          )}
          <Users className="h-3.5 w-3.5 text-[#96ABB8]" />
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleQuality}
            className="flex items-center gap-1.5 rounded-full border border-[#7CC7C0]/30 bg-[#0D1B28]/85 px-3.5 py-1.5 text-xs font-medium tracking-wider text-[#E2EBF2] uppercase transition hover:border-[#F4BA57]/60 hover:text-[#FFD88A]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#56D5C8]" />
            {settings.graphicsQuality === GraphicsQuality.HIGH ? 'High Mist' : 'Standard'}
          </button>
          <button
            type="button"
            onClick={onToggleAudio}
            aria-label={settings.audioEnabled ? 'Mute audio' : 'Unmute audio'}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#7CC7C0]/30 bg-[#0D1B28]/85 text-[#E2EBF2] transition hover:border-[#F4BA57]/60 hover:text-[#FFD88A]"
          >
            {settings.audioEnabled ? (
              <Volume2 className="h-4 w-4 text-[#F4BA57]" />
            ) : (
              <VolumeX className="h-4 w-4 text-[#96ABB8]" />
            )}
          </button>
        </div>
      </div>

      {/* Center title lockup */}
      <div className="relative z-10 flex max-w-2xl flex-col items-center text-center">
        <div className="mb-3 flex items-center gap-2.5 text-[11px] font-medium tracking-[0.34em] text-[#56D5C8] uppercase">
          <span className="h-px w-8 bg-[#56D5C8]/45" />
          Sanctuary of Echoes
          <span className="h-px w-8 bg-[#56D5C8]/45" />
        </div>

        <h1
          className="font-display text-5xl font-semibold tracking-[0.14em] text-[#E2EBF2] sm:text-6xl md:text-7xl"
          style={{
            textShadow: '0 4px 28px rgba(7,14,22,0.85), 0 0 42px rgba(244,186,87,0.22)',
          }}
        >
          VEILHOLLOW
        </h1>

        <p className="mt-4 max-w-md text-sm leading-relaxed text-[#96ABB8] sm:text-[15px]">
          Five connected realms, 200 rituals, shifting moons, and the Loom of Consequences. Every choice lingers across loops.
        </p>

        {/* Actions */}
        <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
          {hasSavedProgress && !activeProfile.sealed ? (
            <>
              <button
                type="button"
                onClick={onContinue}
                className="flex min-w-[210px] items-center justify-center gap-2.5 rounded-full border border-[#FFD88A]/70 bg-[#F4BA57] px-7 py-3 text-sm font-semibold tracking-[0.12em] text-[#070E16] uppercase shadow-lg transition hover:bg-[#FFD88A]"
              >
                <Play className="h-4 w-4 fill-current" />
                Continue
              </button>
              <button
                type="button"
                onClick={() => onStartNew(newSeed)}
                className="flex min-w-[180px] items-center justify-center gap-2 rounded-full border border-[#7CC7C0]/40 bg-[#0D1B28]/88 px-6 py-3 text-sm font-medium tracking-[0.1em] text-[#E2EBF2] uppercase transition hover:border-[#F4BA57]/60 hover:text-[#FFD88A]"
              >
                <RotateCcw className="h-4 w-4" />
                New Loop
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onStartNew(newSeed)}
              className="flex min-w-[230px] items-center justify-center gap-2.5 rounded-full border border-[#FFD88A]/70 bg-[#F4BA57] px-8 py-3.5 text-sm font-semibold tracking-[0.14em] text-[#070E16] uppercase shadow-lg transition hover:bg-[#FFD88A]"
            >
              <Play className="h-4 w-4 fill-current" />
              {activeProfile.sealed ? 'Begin Heirloom Loop' : 'Enter the Mist'}
            </button>
          )}
        </div>

        <div className="font-mono-tabular mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] tracking-wider text-[#96ABB8]">
          <span>{discoveredRelicCount}/5 Relics</span>
          <span className="text-[#7CC7C0]/40">·</span>
          <span>{discoveredShardCount}/10 Shards</span>
          <span className="text-[#7CC7C0]/40">·</span>
          <span className="text-[#56D5C8]">{completionPercent}% Restored</span>
          <span className="text-[#7CC7C0]/40">·</span>
          <span className="text-[#FFD88A]">
            {db.loopHistory.length} Loops · {uniqueEndings} Fates
          </span>
        </div>
      </div>

      {/* Bottom controls whisper */}
      <div className="relative z-10 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[10px] tracking-[0.12em] text-[#96ABB8]/85 uppercase">
        <span>WASD Move</span>
        <span>·</span>
        <span>E Interact</span>
        <span>·</span>
        <span>F Pulse/Parry</span>
        <span>·</span>
        <span>L Lantern</span>
        <span>·</span>
        <span>R Attack</span>
        <span>·</span>
        <span>G Shoot</span>
        <span>·</span>
        <span>C Dodge</span>
        <span>·</span>
        <span>V Astral</span>
        <span>·</span>
        <span>K Flute</span>
        <span>·</span>
        <span>O Grimoire</span>
      </div>

      {/* Multi-Profile / Difficulty / Iron Lantern / Seed Modal */}
      {showProfiles && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#070E16]/86 p-4">
          <div className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-[#7CC7C0]/35 bg-[#0D1B28] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#7CC7C0]/20 px-6 py-4">
              <div>
                <div className="text-[10px] tracking-[0.22em] text-[#56D5C8] uppercase">
                  Multi-Profile Archive
                </div>
                <h2 className="font-display text-xl font-semibold text-[#E2EBF2]">
                  Lantern Bearers
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowProfiles(false)}
                className="rounded-full p-1 text-[#96ABB8] hover:text-[#E2EBF2]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="veil-scrollbar flex-1 space-y-4 overflow-y-auto p-5">
              <div className="space-y-2">
                {db.profiles.map((p) => {
                  const active = p.id === activeProfile.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        onSelectProfile(p.id);
                        setShowProfiles(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-2xl border p-3.5 text-left transition ${
                        active
                          ? 'border-[#F4BA57] bg-[#1B3144]'
                          : 'border-[#7CC7C0]/20 bg-[#132433] hover:border-[#56D5C8]/60'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2 text-sm font-semibold text-[#E2EBF2]">
                          <span className="text-[#F4BA57]">{p.rune}</span>
                          {p.name}
                          {p.sealed && (
                            <span className="rounded bg-[#2A1014] px-1.5 py-0.5 text-[9px] text-[#E07A74] uppercase">
                              Sealed
                            </span>
                          )}
                          {p.ironLantern && (
                            <span className="rounded bg-[#3E2D12] px-1.5 py-0.5 text-[9px] text-[#FFD88A] uppercase">
                              Iron Lantern
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#96ABB8]">
                          {DIFFICULTY_META[p.difficulty].label} · {p.loopsCompleted} loops
                        </div>
                      </div>
                      {active && <span className="text-[10px] font-semibold text-[#56D5C8] uppercase">Active</span>}
                    </button>
                  );
                })}
              </div>

              {/* Create new profile */}
              <div className="rounded-2xl border border-[#7CC7C0]/25 bg-[#132433] p-4">
                <div className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-wider text-[#F4BA57] uppercase">
                  <UserPlus className="h-4 w-4" />
                  Create New Profile
                </div>
                <div className="space-y-2.5 text-xs">
                  <input
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Bearer name (e.g. Lyra)"
                    className="w-full rounded-xl border border-[#7CC7C0]/25 bg-[#0D1B28] px-3 py-2 text-[#E2EBF2] outline-none focus:border-[#F4BA57]"
                  />
                  <div className="grid grid-cols-3 gap-1.5">
                    {([DifficultyMode.TRAVELER, DifficultyMode.WARDENS_PREY, DifficultyMode.ECLIPSE_NIGHTMARE]).map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setNewDiff(d)}
                        className={`rounded-xl border px-2 py-2 text-[10px] font-semibold uppercase ${
                          newDiff === d
                            ? 'border-[#F4BA57] bg-[#F4BA57] text-[#070E16]'
                            : 'border-[#7CC7C0]/25 bg-[#0D1B28] text-[#96ABB8]'
                        }`}
                      >
                        {DIFFICULTY_META[d].label}
                      </button>
                    ))}
                  </div>
                  <div className="text-[11px] text-[#96ABB8]">{DIFFICULTY_META[newDiff].subtitle}</div>
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-[#E2EBF2]">
                      <input
                        type="checkbox"
                        checked={newIron}
                        onChange={(e) => setNewIron(e.target.checked)}
                        className="accent-[#E07A74]"
                      />
                      Iron Lantern (Permadeath + Heirloom Vault)
                    </label>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[#96ABB8]">World Seed:</span>
                    <input
                      value={newSeed}
                      onChange={(e) => setNewSeed(e.target.value)}
                      className="font-mono-tabular flex-1 rounded-lg border border-[#7CC7C0]/25 bg-[#0D1B28] px-2.5 py-1 text-[#FFD88A]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onCreateProfile(newName.trim() || 'New Bearer', newDiff, newIron, newSeed.trim() || 'VEIL-0418');
                      setNewName('');
                      setShowProfiles(false);
                    }}
                    className="w-full rounded-full bg-[#56D5C8] py-2.5 text-xs font-semibold tracking-wider text-[#070E16] uppercase hover:bg-[#9BE7DF]"
                  >
                    Create &amp; Select
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
