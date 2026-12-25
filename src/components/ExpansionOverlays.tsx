import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  CheckCircle2,
  Compass,
  Flame,
  FlaskConical,
  GitBranch,
  Lock,
  Music,
  Shield,
  Skull,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import {
  ActiveRunRecord,
  ProfileDatabase,
} from '../game/database';
import {
  AlchemyResult,
  FORGE_RECIPES,
  ForgeRecipe,
  ITEMS_CATALOG,
  brewAlchemy,
} from '../game/catalogs/items';
import {
  BOOKS_CATALOG,
  RITUALS_CATALOG,
  RitualCategory,
  RitualDef,
  RitualTier,
  SCAR_CATALOG,
} from '../game/catalogs/rituals';
import {
  BESTIARY_CATALOG,
  BOUNTIES_CATALOG,
  MajorNpcDef,
  NpcDialogueChoice,
  OATHS_CATALOG,
  THREAD_BOARD_CLUES,
} from '../game/catalogs/worldContent';
import {
  AlmanacForecast,
  CELESTIAL_META,
  CelestialId,
  SEASONS,
} from '../game/worldClimate';
import { ActiveBoxModal } from '../game/gameState';

/* =========================================================================
 * 1. ASTRAL FORGE & DYNAMIC 3-INGREDIENT ALCHEMY OVERLAY
 * ========================================================================= */
export const ForgeAlchemyOverlay: React.FC<{
  run: ActiveRunRecord;
  onCraft: (recipe: ForgeRecipe) => void;
  onBrew: (ing: [string, string, string], result: AlchemyResult) => void;
  onCampRest: () => void;
  onDryAndSharpen: () => void;
  onClose: () => void;
}> = ({ run, onCraft, onBrew, onCampRest, onDryAndSharpen, onClose }) => {
  const [tab, setTab] = useState<'forge' | 'alchemy' | 'camp'>('forge');
  const [slots, setSlots] = useState<[string, string, string]>([
    'mat_bitter_herb',
    'mat_fish_oil',
    'mat_ossuary_ash',
  ]);
  const [lastResult, setLastResult] = useState<AlchemyResult | null>(null);

  const ownedIngredients = useMemo(() => {
    const keys = Object.keys(run.inventory).filter((k) => (run.inventory[k] ?? 0) > 0);
    return keys.length >= 1 ? keys : ['mat_bitter_herb', 'mat_fish_oil', 'mat_ossuary_ash'];
  }, [run.inventory]);

  const canAfford = (r: ForgeRecipe) => {
    if (r.requiresTruthFlag && !run.causality.truthFlameForged && (run.inventory.mat_blood_crystal ?? 0) < 1) {
      return false;
    }
    return Object.entries(r.ingredients).every(([id, count]) => (run.inventory[id] ?? 0) >= count);
  };

  const handleBrew = () => {
    const res = brewAlchemy(slots[0], slots[1], slots[2]);
    setLastResult(res);
    onBrew(slots, res);
  };

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#070E16]/82 p-4">
      <div className="flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#F4BA57]/35 bg-[#0D1B28] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#7CC7C0]/20 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Flame className="h-5 w-5 text-[#FF8C42]" />
            <div>
              <h2 className="font-display text-lg font-semibold text-[#E2EBF2]">Astral Forge &amp; Hearth</h2>
              <div className="text-[10px] tracking-[0.2em] text-[#96ABB8] uppercase">
                Crafting · 3-Ingredient Alchemy · Campfire Rest
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#7CC7C0]/25 text-[#E2EBF2] hover:border-[#F4BA57]/60"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex gap-2 border-b border-[#7CC7C0]/20 px-5 py-3">
          {([
            ['forge', 'Forge', Wrench],
            ['alchemy', 'Alchemy', FlaskConical],
            ['camp', 'Hearth', Flame],
          ] as const).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium tracking-wider uppercase transition ${
                tab === key
                  ? 'bg-[#F4BA57] text-[#070E16]'
                  : 'border border-[#7CC7C0]/25 bg-[#132433] text-[#96ABB8] hover:text-[#E2EBF2]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        <div className="veil-scrollbar flex-1 space-y-2.5 overflow-y-auto p-5">
          {tab === 'forge' &&
            FORGE_RECIPES.map((r) => {
              const affordable = canAfford(r);
              return (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#7CC7C0]/20 bg-[#132433] p-3.5"
                >
                  <div className="min-w-[180px] flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-[#E2EBF2]">{r.label}</span>
                      <span className="text-[10px] tracking-wider text-[#56D5C8] uppercase">{r.category}</span>
                    </div>
                    <div className="mt-1 flex flex-wrap gap-2 text-[11px] text-[#96ABB8]">
                      {Object.entries(r.ingredients).map(([id, req]) => {
                        const have = run.inventory[id] ?? 0;
                        return (
                          <span key={id} className={have >= req ? 'text-[#9BE7DF]' : 'text-[#E07A74]'}>
                            {ITEMS_CATALOG[id]?.name ?? id}: {have}/{req}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!affordable}
                    onClick={() => onCraft(r)}
                    className={`rounded-full px-4 py-1.5 text-xs font-semibold uppercase transition ${
                      affordable
                        ? 'bg-[#F4BA57] text-[#070E16] hover:bg-[#FFD88A]'
                        : 'bg-[#1B3144] text-[#96ABB8]/60'
                    }`}
                  >
                    Forge
                  </button>
                </div>
              );
            })}

          {tab === 'alchemy' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#56D5C8]/30 bg-[#132433] p-4">
                <div className="text-xs font-semibold tracking-wider text-[#56D5C8] uppercase">
                  Three-Ingredient Cauldron
                </div>
                <p className="mt-1 text-xs text-[#96ABB8]">
                  Combine any three items from your pack. Certain combinations yield rare lucidity tonics—or explosive brew mishaps.
                </p>
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {[0, 1, 2].map((idx) => (
                    <select
                      key={idx}
                      value={slots[idx]}
                      onChange={(e) => {
                        const next: [string, string, string] = [...slots];
                        next[idx] = e.target.value;
                        setSlots(next);
                      }}
                      className="rounded-xl border border-[#7CC7C0]/30 bg-[#0D1B28] px-3 py-2 text-xs text-[#E2EBF2]"
                    >
                      {ownedIngredients.map((id) => (
                        <option key={id} value={id}>
                          {ITEMS_CATALOG[id]?.name ?? id} (×{run.inventory[id] ?? 0})
                        </option>
                      ))}
                    </select>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleBrew}
                  className="mt-4 w-full rounded-full bg-[#56D5C8] py-2.5 text-xs font-semibold tracking-[0.14em] text-[#070E16] uppercase hover:bg-[#9BE7DF]"
                >
                  Brew Decoction
                </button>
                {lastResult && (
                  <div
                    className={`mt-3 rounded-xl border p-3 text-xs ${
                      lastResult.volatile
                        ? 'border-[#E07A74]/50 bg-[#2A1014]/80 text-[#FFD6D3]'
                        : 'border-[#56D5C8]/40 bg-[#0D2830]/80 text-[#9BE7DF]'
                    }`}
                  >
                    <div className="font-semibold">{lastResult.name}</div>
                    <div className="mt-0.5 text-[#E2EBF2]/85">{lastResult.effectSummary}</div>
                  </div>
                )}
              </div>

              {run.alchemyLog.length > 0 && (
                <div>
                  <div className="mb-2 text-[11px] font-medium tracking-[0.18em] text-[#96ABB8] uppercase">
                    Discovered Brews ({run.alchemyLog.length})
                  </div>
                  <div className="space-y-1.5">
                    {run.alchemyLog.slice(-6).reverse().map((entry, i) => (
                      <div key={i} className="rounded-xl border border-[#7CC7C0]/15 bg-[#132433]/70 px-3 py-2 text-xs">
                        <span className={entry.volatile ? 'text-[#E07A74]' : 'text-[#FFD88A]'}>{entry.resultName}</span>
                        <span className="ml-2 text-[#96ABB8]">{entry.effectSummary}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'camp' && (
            <div className="space-y-3">
              <div className="rounded-2xl border border-[#F4BA57]/30 bg-[#132433] p-4">
                <h3 className="font-display text-base font-semibold text-[#E2EBF2]">Campfire Maintenance</h3>
                <p className="mt-1 text-xs text-[#96ABB8]">
                  Resting advances the sky phase &amp; season toward the next moon event. Wetness: {Math.round(run.wetness)}% · Blade Rust: {Math.round(run.bladeRust)}%.
                </p>
                <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={onDryAndSharpen}
                    className="rounded-full border border-[#7CC7C0]/35 bg-[#0D1B28] py-2.5 text-xs font-semibold text-[#9BE7DF] uppercase hover:border-[#F4BA57]/60"
                  >
                    Dry Gear &amp; Sharpen Blade
                  </button>
                  <button
                    type="button"
                    onClick={onCampRest}
                    className="rounded-full bg-[#F4BA57] py-2.5 text-xs font-semibold text-[#070E16] uppercase hover:bg-[#FFD88A]"
                  >
                    Rest &amp; Advance Sky Phase
                  </button>
                </div>
              </div>
              <div className="rounded-2xl border border-[#7CC7C0]/20 bg-[#132433]/75 p-4 text-xs text-[#96ABB8]">
                <div className="font-medium text-[#FFD88A]">Active Oaths</div>
                <p className="mt-1">
                  {run.activeOathId
                    ? `${OATHS_CATALOG.find((o) => o.id === run.activeOathId)?.name ?? run.activeOathId}${run.oathBroken ? ' (BROKEN)' : ''}`
                    : 'Unbound Traveler — Speak to Archivist Maren or Horologist Vael to swear an Oath.'}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* =========================================================================
 * 2. RITUAL GRIMOIRE (200 RITUALS + 45 BOOKS + 4 LIVE MINI-GAMES)
 * ========================================================================= */
export const RitualGrimoireOverlay: React.FC<{
  run: ActiveRunRecord;
  celestialId: CelestialId;
  onPerformSuccess: (ritual: RitualDef) => void;
  onPerformFail: (ritual: RitualDef, reason: string) => void;
  onClose: () => void;
}> = ({ run, celestialId, onPerformSuccess, onPerformFail, onClose }) => {
  const [tab, setTab] = useState<'rituals' | 'books' | 'failed'>('rituals');
  const [tierFilter, setTierFilter] = useState<RitualTier | 'ALL'>('ALL');
  const [catFilter, setCatFilter] = useState<RitualCategory | 'ALL'>('ALL');
  const [query, setQuery] = useState('');
  const [activeRitual, setActiveRitual] = useState<RitualDef | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return RITUALS_CATALOG.filter((r) => {
      if (tierFilter !== 'ALL' && r.tier !== tierFilter) return false;
      if (catFilter !== 'ALL' && r.category !== catFilter) return false;
      if (q && !r.title.toLowerCase().includes(q) && !r.outcomeSummary.toLowerCase().includes(q)) return false;
      return true;
    }).slice(0, 60);
  }, [tierFilter, catFilter, query]);

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#070E16]/84 p-4">
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-[#B97EFF]/35 bg-[#0D1B28] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#7CC7C0]/20 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-[#B97EFF]" />
            <div>
              <h2 className="font-display text-lg font-semibold text-[#E2EBF2]">Grimoire of 200 Rituals</h2>
              <div className="text-[10px] tracking-[0.2em] text-[#96ABB8] uppercase">
                {run.causality.ritualsPerformed.length}/200 Performed · {run.unlockedBookIds.length}/{BOOKS_CATALOG.length} Books
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#7CC7C0]/25 text-[#E2EBF2] hover:border-[#F4BA57]/60"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {activeRitual ? (
          <RitualPerformanceGame
            ritual={activeRitual}
            onSuccess={() => {
              onPerformSuccess(activeRitual);
              setActiveRitual(null);
            }}
            onFail={(reason) => {
              onPerformFail(activeRitual, reason);
              setActiveRitual(null);
            }}
            onCancel={() => setActiveRitual(null)}
          />
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#7CC7C0]/20 px-5 py-3">
              <div className="flex gap-1.5">
                {(['rituals', 'books', 'failed'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTab(t)}
                    className={`rounded-full px-3.5 py-1 text-[11px] font-medium tracking-wider uppercase ${
                      tab === t
                        ? 'bg-[#B97EFF] text-[#070E16]'
                        : 'border border-[#7CC7C0]/25 bg-[#132433] text-[#96ABB8]'
                    }`}
                  >
                    {t === 'rituals' ? `Rituals (${RITUALS_CATALOG.length})` : t === 'books' ? `Books (${BOOKS_CATALOG.length})` : `Backfires (${run.failedRituals.length})`}
                  </button>
                ))}
              </div>
              {tab === 'rituals' && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search rites..."
                    className="w-32 rounded-full border border-[#7CC7C0]/25 bg-[#132433] px-3 py-1 text-xs text-[#E2EBF2] outline-none focus:border-[#B97EFF]"
                  />
                  <select
                    value={tierFilter}
                    onChange={(e) => setTierFilter(e.target.value as RitualTier | 'ALL')}
                    className="rounded-full border border-[#7CC7C0]/25 bg-[#132433] px-2.5 py-1 text-[11px] text-[#E2EBF2]"
                  >
                    <option value="ALL">All Tiers</option>
                    <option value="BASIC">Basic</option>
                    <option value="HARD">Hard</option>
                    <option value="RARE">Rare</option>
                    <option value="MYSTIC">Mystic</option>
                    <option value="FOLK_MYTH">Folk Myth</option>
                  </select>
                  <select
                    value={catFilter}
                    onChange={(e) => setCatFilter(e.target.value as RitualCategory | 'ALL')}
                    className="rounded-full border border-[#7CC7C0]/25 bg-[#132433] px-2.5 py-1 text-[11px] text-[#E2EBF2]"
                  >
                    <option value="ALL">All Categories</option>
                    <option value="CAMPFIRE_SURVIVAL">Campfire</option>
                    <option value="COMBAT_AWAKENING">Combat</option>
                    <option value="SCAR_HEAL">Scar Heal</option>
                    <option value="SCAR_ASCEND">Scar Ascend</option>
                    <option value="TRAP_WAYSTONE_DIVINATION">Waystone/Div</option>
                    <option value="PET_NPC_VILLAGE">Pet/NPC</option>
                    <option value="OATH_BOSS_WEAKEN">Oath/Boss</option>
                    <option value="FOLK_MYTH">Folk Myth</option>
                  </select>
                </div>
              )}
            </div>

            <div className="veil-scrollbar flex-1 space-y-2 overflow-y-auto p-5">
              {tab === 'rituals' &&
                filtered.map((r) => {
                  const done = run.causality.ritualsPerformed.includes(r.id);
                  const celestialMatch = !r.requiredCelestial || r.requiredCelestial === celestialId;
                  return (
                    <div
                      key={r.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#7CC7C0]/20 bg-[#132433] p-3.5"
                    >
                      <div className="min-w-[200px] flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {done && <CheckCircle2 className="h-3.5 w-3.5 text-[#56D5C8]" />}
                          <span className="font-display text-sm font-semibold text-[#E2EBF2]">{r.title}</span>
                          <span className="rounded bg-[#0D1B28] px-1.5 py-0.5 text-[9px] tracking-wider text-[#B97EFF] uppercase">
                            {r.tier}
                          </span>
                          <span className="text-[10px] text-[#96ABB8]">{r.performanceType.replace('_', ' ')}</span>
                        </div>
                        <div className="mt-1 text-xs text-[#9BE7DF]">{r.outcomeSummary}</div>
                        <div className="mt-0.5 text-[11px] text-[#96ABB8]">
                          Sky: {r.requiredCelestial ?? 'Any'} · Site: {r.requiredLocation}
                          {!celestialMatch && <span className="ml-2 text-[#E07A74]">(Wrong sky phase)</span>}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveRitual(r)}
                        className="rounded-full bg-[#B97EFF] px-4 py-1.5 text-xs font-semibold text-[#070E16] uppercase hover:bg-[#D4B0FF]"
                      >
                        {done ? 'Recite' : 'Perform'}
                      </button>
                    </div>
                  );
                })}

              {tab === 'books' &&
                BOOKS_CATALOG.map((b) => {
                  const unlocked = run.unlockedBookIds.includes(b.id);
                  return (
                    <div key={b.id} className="rounded-2xl border border-[#7CC7C0]/20 bg-[#132433] p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {unlocked ? <BookOpen className="h-4 w-4 text-[#F4BA57]" /> : <Lock className="h-4 w-4 text-[#96ABB8]" />}
                          <span className="font-display text-sm font-semibold text-[#E2EBF2]">{b.title}</span>
                        </div>
                        <span className="text-[10px] tracking-wider text-[#56D5C8] uppercase">Level {b.locationLevel}</span>
                      </div>
                      <p className="mt-1 text-xs text-[#96ABB8]">
                        {b.summary} — <span className="italic">{b.author}</span>
                      </p>
                    </div>
                  );
                })}

              {tab === 'failed' &&
                (run.failedRituals.length === 0 ? (
                  <div className="py-12 text-center text-xs text-[#96ABB8]">
                    No ritual backfires recorded yet.
                  </div>
                ) : (
                  run.failedRituals.map((f, i) => (
                    <div key={i} className="rounded-2xl border border-[#E07A74]/35 bg-[#2A1014]/65 p-3.5 text-xs">
                      <div className="font-semibold text-[#FFD6D3]">{f.title} · Day {f.day}</div>
                      <div className="mt-0.5 text-[#E07A74]">{f.reason}</div>
                      <div className="mt-1 text-[#96ABB8]">{f.backfire}</div>
                    </div>
                  ))
                ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

/* Interactive 4-mode Ritual Performance Mini-Game */
const RitualPerformanceGame: React.FC<{
  ritual: RitualDef;
  onSuccess: () => void;
  onFail: (reason: string) => void;
  onCancel: () => void;
}> = ({ ritual, onSuccess, onFail, onCancel }) => {
  const [nodes, setNodes] = useState<number[]>([0, 1, 2, 3, 4]);
  const [tapped, setTapped] = useState<number[]>([]);
  const [beatPos, setBeatPos] = useState(0);
  const [hits, setHits] = useState(0);
  const [stillSec, setStillSec] = useState(0);
  const [wispHp, setWispHp] = useState(3);
  const lastMoveRef = useRef(Date.now());

  useEffect(() => {
    setNodes([2, 0, 4, 1, 3]);
    setTapped([]);
    setHits(0);
    setStillSec(0);
    setWispHp(3);
  }, [ritual.id]);

  // Bell cadence oscillator
  useEffect(() => {
    if (ritual.performanceType !== 'BELL_CADENCE') return;
    let frame = 0;
    const start = performance.now();
    const tick = () => {
      const t = (performance.now() - start) / 1000;
      setBeatPos(0.5 + 0.45 * Math.sin(t * 2.8));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [ritual.performanceType]);

  // Silent stillness timer
  useEffect(() => {
    if (ritual.performanceType !== 'SILENT_STILLNESS') return;
    const id = window.setInterval(() => {
      const idle = (Date.now() - lastMoveRef.current) / 1000;
      if (idle >= 0.4) {
        setStillSec((prev) => {
          if (prev + 0.2 >= 4.0) {
            window.clearInterval(id);
            onSuccess();
          }
          return prev + 0.2;
        });
      }
    }, 200);
    return () => window.clearInterval(id);
  }, [ritual.performanceType, onSuccess]);

  const handleRuneClick = (idx: number) => {
    const expected = nodes[tapped.length];
    if (idx === expected) {
      const next = [...tapped, idx];
      setTapped(next);
      if (next.length >= nodes.length) onSuccess();
    } else {
      onFail('Incorrect rune order broke the salt circle.');
    }
  };

  const handleBellStrike = () => {
    if (beatPos >= 0.32 && beatPos <= 0.68) {
      const next = hits + 1;
      setHits(next);
      if (next >= 3) onSuccess();
    } else {
      onFail('Off-beat bell chime cracked the resonance.');
    }
  };

  const handleWispBanish = () => {
    const next = wispHp - 1;
    setWispHp(next);
    if (next <= 0) onSuccess();
  };

  return (
    <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
      <div className="text-[10px] tracking-[0.26em] text-[#B97EFF] uppercase">{ritual.performanceType.replace('_', ' ')}</div>
      <h3 className="font-display mt-1 text-2xl font-semibold text-[#E2EBF2]">{ritual.title}</h3>
      <p className="mt-2 max-w-md text-xs text-[#96ABB8]">{ritual.outcomeSummary}</p>

      {ritual.performanceType === 'RUNE_TRACE' && (
        <div className="mt-6">
          <div className="mb-3 text-xs text-[#FFD88A]">
            Tap runes in sequence: {nodes.map((n) => n + 1).join(' → ')}
          </div>
          <div className="flex items-center justify-center gap-3">
            {[0, 1, 2, 3, 4].map((i) => {
              const done = tapped.includes(i);
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleRuneClick(i)}
                  className={`flex h-12 w-12 items-center justify-center rounded-full border-2 font-mono-tabular text-sm font-bold transition ${
                    done
                      ? 'border-[#56D5C8] bg-[#56D5C8] text-[#070E16]'
                      : 'border-[#B97EFF]/60 bg-[#132433] text-[#E2EBF2] hover:border-[#F4BA57]'
                  }`}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {ritual.performanceType === 'BELL_CADENCE' && (
        <div className="mt-6 w-full max-w-sm">
          <div className="relative h-8 w-full overflow-hidden rounded-full border border-[#7CC7C0]/35 bg-[#070E16]">
            <div className="absolute top-0 bottom-0 left-[32%] w-[36%] bg-[#B97EFF]/35" />
            <div
              className="absolute top-0 bottom-0 w-2.5 -translate-x-1/2 rounded-full bg-[#F4BA57]"
              style={{ left: `${beatPos * 100}%` }}
            />
          </div>
          <button
            type="button"
            onClick={handleBellStrike}
            className="mt-4 w-full rounded-full bg-[#F4BA57] py-2.5 text-xs font-semibold text-[#070E16] uppercase"
          >
            Chime Bell ({hits}/3)
          </button>
        </div>
      )}

      {ritual.performanceType === 'SILENT_STILLNESS' && (
        <div
          className="mt-6 w-full max-w-sm rounded-2xl border border-[#56D5C8]/35 bg-[#132433] p-6"
          onPointerMove={() => {
            lastMoveRef.current = Date.now();
            setStillSec(0);
          }}
        >
          <div className="text-xs text-[#9BE7DF]">Hold completely still for 4 seconds…</div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#070E16]">
            <div
              className="h-full bg-[#56D5C8] transition-all"
              style={{ width: `${Math.min(100, (stillSec / 4) * 100)}%` }}
            />
          </div>
          <div className="font-mono-tabular mt-2 text-xs text-[#FFD88A]">{stillSec.toFixed(1)}s / 4.0s</div>
        </div>
      )}

      {ritual.performanceType === 'CIRCLE_DEFENSE' && (
        <div className="mt-6">
          <div className="mb-3 text-xs text-[#FFD88A]">Banish {wispHp} encroaching wisps before the circle breaks!</div>
          <button
            type="button"
            onClick={handleWispBanish}
            className="rounded-full border-2 border-[#E07A74] bg-[#2A1014] px-8 py-4 text-sm font-semibold text-[#FFD6D3] uppercase hover:bg-[#471A20]"
          >
            Banish Wisp ({wispHp} left)
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={onCancel}
        className="mt-6 rounded-full border border-[#7CC7C0]/30 px-5 py-1.5 text-xs text-[#96ABB8] uppercase hover:text-[#E2EBF2]"
      >
        Abort Rite
      </button>
    </div>
  );
};

/* =========================================================================
 * 3. PLAYABLE TIERED FLUTE SYNTHESIZER (TIERS 1–4)
 * ========================================================================= */
const FLUTE_NOTES = [
  { label: 'D4', key: '1', freq: 293.66 },
  { label: 'F4', key: '2', freq: 349.23 },
  { label: 'G4', key: '3', freq: 392.0 },
  { label: 'A4', key: '4', freq: 440.0 },
  { label: 'C5', key: '5', freq: 523.25 },
  { label: 'D5', key: '6', freq: 587.33 },
];

export const FluteOverlay: React.FC<{
  run: ActiveRunRecord;
  onPlayNote: (freq: number, tier: number) => void;
  onTriggerChord: (chord: 'CALL_PET' | 'LULLABY' | 'SOVEREIGN' | 'ECLIPSE') => void;
  onClose: () => void;
}> = ({ run, onPlayNote, onTriggerChord, onClose }) => {
  const tier =
    (run.inventory.flute_choirpipe ?? 0) > 0
      ? 4
      : (run.inventory.flute_starglass ?? 0) > 0
        ? 3
        : (run.inventory.flute_bone ?? 0) > 0
          ? 2
          : 1;
  const tierLabel = ['Common Reed Whistle', 'Carved Bone-Flute', 'Singing Star-Glass Flute', 'Astral Choir-Pipe'][tier - 1];
  const [seq, setSeq] = useState<string[]>([]);

  const press = (note: (typeof FLUTE_NOTES)[number]) => {
    onPlayNote(note.freq, tier);
    const next = [...seq.slice(-5), note.label];
    setSeq(next);
    if (next.slice(-3).join('-') === 'D4-G4-A4') onTriggerChord('CALL_PET');
    if (tier >= 2 && next.slice(-4).join('-') === 'A4-G4-F4-D4') onTriggerChord('LULLABY');
    if (tier >= 3 && next.slice(-4).join('-') === 'D4-A4-C5-D5') onTriggerChord('SOVEREIGN');
    if (tier >= 4 && next.slice(-3).join('-') === 'D5-F4-D4') onTriggerChord('ECLIPSE');
  };

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#070E16]/80 p-5">
      <div className="w-full max-w-md rounded-3xl border border-[#56D5C8]/40 bg-[#0D1B28] p-6 text-center shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[#56D5C8]">
            <Music className="h-4 w-4" />
            <span className="text-[10px] font-medium tracking-[0.22em] uppercase">Tier {tier} Flute</span>
          </div>
          <button type="button" onClick={onClose} className="rounded-full p-1 text-[#96ABB8] hover:text-[#E2EBF2]">
            <X className="h-4 w-4" />
          </button>
        </div>
        <h3 className="font-display mt-2 text-xl font-semibold text-[#E2EBF2]">{tierLabel}</h3>
        <div className="font-mono-tabular mt-2 min-h-[20px] text-xs text-[#FFD88A]">
          {seq.length > 0 ? seq.join(' · ') : 'Play notes or select a melody below'}
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6">
          {FLUTE_NOTES.map((n) => (
            <button
              key={n.label}
              type="button"
              onClick={() => press(n)}
              className="rounded-2xl border border-[#56D5C8]/40 bg-[#132433] py-4 text-sm font-semibold text-[#E2EBF2] hover:border-[#F4BA57] hover:bg-[#1B3144]"
            >
              {n.label}
            </button>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
          <button
            type="button"
            onClick={() => onTriggerChord('CALL_PET')}
            className="rounded-full border border-[#7CC7C0]/30 bg-[#132433] py-2 text-[#9BE7DF] hover:border-[#F4BA57]"
          >
            Call Pet (D-G-A)
          </button>
          <button
            type="button"
            onClick={() => onTriggerChord('LULLABY')}
            className="rounded-full border border-[#7CC7C0]/30 bg-[#132433] py-2 text-[#9BE7DF] hover:border-[#F4BA57]"
          >
            Sleep Lullaby
          </button>
          <button
            type="button"
            onClick={() => onTriggerChord('SOVEREIGN')}
            className="rounded-full border border-[#A7C7FF]/35 bg-[#132433] py-2 text-[#A7C7FF] hover:border-[#F4BA57]"
          >
            Sovereign Note
          </button>
          <button
            type="button"
            onClick={() => onTriggerChord('ECLIPSE')}
            className="rounded-full border border-[#E07A74]/40 bg-[#2A1014] py-2 text-[#FFD6D3] hover:border-[#F4BA57]"
          >
            Eclipse Chord
          </button>
        </div>
      </div>
    </div>
  );
};

/* =========================================================================
 * 4. SPECTRAL NPC DIALOGUE OVERLAY
 * ========================================================================= */
export const NpcDialogueOverlay: React.FC<{
  npc: MajorNpcDef;
  onChoice: (npc: MajorNpcDef, choice: NpcDialogueChoice) => void;
  onClose: () => void;
}> = ({ npc, onChoice, onClose }) => {
  const [reply, setReply] = useState<string | null>(null);

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#070E16]/78 p-5">
      <div className="w-full max-w-md rounded-3xl border border-[#F4BA57]/40 bg-[#0D1B28] p-6 shadow-2xl">
        <div className="flex items-start justify-between">
          <div>
            <div className="text-[10px] tracking-[0.24em] text-[#56D5C8] uppercase">{npc.role}</div>
            <h3 className="font-display mt-1 text-2xl font-semibold text-[#E2EBF2]">{npc.name}</h3>
          </div>
          <button type="button" onClick={onClose} className="rounded-full p-1 text-[#96ABB8] hover:text-[#E2EBF2]">
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-4 border-y border-[#7CC7C0]/20 py-4 text-sm leading-relaxed text-[#FFD88A] italic">
          {reply ?? npc.greeting}
        </p>
        <div className="mt-4 space-y-2">
          {npc.choices.map((c, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setReply(c.response);
                onChoice(npc, c);
              }}
              className="flex w-full items-center justify-between rounded-2xl border border-[#7CC7C0]/25 bg-[#132433] px-4 py-2.5 text-left text-xs font-medium text-[#E2EBF2] hover:border-[#F4BA57]/60"
            >
              <span>{c.label}</span>
              <span className="text-[9px] tracking-wider text-[#56D5C8] uppercase">{c.action}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full rounded-full border border-[#7CC7C0]/30 py-2 text-xs text-[#96ABB8] uppercase hover:text-[#E2EBF2]"
        >
          Step Away
        </button>
      </div>
    </div>
  );
};

/* =========================================================================
 * 5. MINI-BOX PUZZLE (RUNE LOCKBOX / GAMBLE BOX / MIMIC AMBUSH)
 * ========================================================================= */
export const MiniBoxOverlay: React.FC<{
  box: ActiveBoxModal;
  onSolve: (box: ActiveBoxModal) => void;
  onGamble: (box: ActiveBoxModal) => void;
  onClose: () => void;
}> = ({ box, onSolve, onGamble, onClose }) => {
  const [rings, setRings] = useState([1, 2, 0]);
  const target = [0, 0, 0];

  const turn = (idx: number) => {
    const next = [...rings];
    next[idx] = (next[idx] + 1) % 4;
    setRings(next);
    if (next[0] === target[0] && next[1] === target[1] && next[2] === target[2]) {
      onSolve(box);
    }
  };

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#070E16]/80 p-5">
      <div className="w-full max-w-sm rounded-3xl border border-[#F4BA57]/45 bg-[#0D1B28] p-6 text-center shadow-2xl">
        <div className="text-[10px] tracking-[0.24em] text-[#F4BA57] uppercase">{box.kind} Box</div>
        <h3 className="font-display mt-1 text-xl font-semibold text-[#E2EBF2]">{box.title}</h3>

        {box.kind === 'RUNE' && (
          <>
            <p className="mt-2 text-xs text-[#96ABB8]">Align all three brass rings to ✦ (0) to unseal the cache.</p>
            <div className="mt-5 flex justify-center gap-3">
              {rings.map((val, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => turn(i)}
                  className={`flex h-16 w-16 flex-col items-center justify-center rounded-2xl border-2 text-xl font-bold transition ${
                    val === 0
                      ? 'border-[#56D5C8] bg-[#10373A] text-[#FFD88A]'
                      : 'border-[#7CC7C0]/30 bg-[#132433] text-[#E2EBF2]'
                  }`}
                >
                  {['✦', '◈', '☾', '◌'][val]}
                  <span className="text-[9px] text-[#96ABB8]">{val}</span>
                </button>
              ))}
            </div>
          </>
        )}

        {box.kind === 'GAMBLE' && (
          <>
            <p className="mt-3 text-xs text-[#96ABB8]">
              A cursed relic chest hums warmly. Open it for rare Blood Crystals—or risk Dread and a sharp trap.
            </p>
            <button
              type="button"
              onClick={() => onGamble(box)}
              className="mt-5 w-full rounded-full bg-[#F4BA57] py-3 text-xs font-semibold text-[#070E16] uppercase"
            >
              Break the Seal
            </button>
          </>
        )}

        {box.kind === 'MIMIC' && (
          <>
            <AlertTriangle className="mx-auto mt-3 h-10 w-10 text-[#E07A74]" />
            <p className="mt-2 text-xs text-[#FFD6D3]">The lid breathes! It snapped awake as a Mimic Chest!</p>
            <button
              type="button"
              onClick={onClose}
              className="mt-5 w-full rounded-full bg-[#E07A74] py-2.5 text-xs font-semibold text-[#070E16] uppercase"
            >
              Draw Blade!
            </button>
          </>
        )}

        {box.kind !== 'MIMIC' && (
          <button
            type="button"
            onClick={onClose}
            className="mt-4 w-full rounded-full border border-[#7CC7C0]/30 py-2 text-xs text-[#96ABB8] uppercase"
          >
            Leave Closed
          </button>
        )}
      </div>
    </div>
  );
};

/* =========================================================================
 * 6. ALMANAC, DIVINATION, BOUNTIES & BODY SCARS OVERLAY
 * ========================================================================= */
export const AlmanacOverlay: React.FC<{
  run: ActiveRunRecord;
  forecast: AlmanacForecast;
  celestialId: CelestialId;
  onActivateDivination: () => void;
  onClose: () => void;
}> = ({ run, forecast, celestialId, onActivateDivination, onClose }) => {
  const [tab, setTab] = useState<'sky' | 'scars' | 'bounties'>('sky');
  const cel = CELESTIAL_META[celestialId];
  const season = SEASONS[Math.floor(((run.dayCount - 1) % 24) / 6)];

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#070E16]/82 p-4">
      <div className="flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#7CC7C0]/30 bg-[#0D1B28] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#7CC7C0]/20 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Calendar className="h-5 w-5 text-[#F4BA57]" />
            <div>
              <h2 className="font-display text-lg font-semibold text-[#E2EBF2]">Astral Almanac &amp; Scars</h2>
              <div className="text-[10px] tracking-[0.2em] text-[#96ABB8] uppercase">
                Day {run.dayCount} · {season.symbol} {season.label} · {cel.symbol} {cel.label}
              </div>
            </div>
          </div>
          <button type="button" onClick={onClose} className="rounded-full p-1 text-[#96ABB8] hover:text-[#E2EBF2]">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex gap-2 border-b border-[#7CC7C0]/20 px-5 py-3">
          {([
            ['sky', 'Sky Almanac'],
            ['scars', `Scars (${run.scars.length})`],
            ['bounties', 'Bounties'],
          ] as const).map(([k, l]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`rounded-full px-4 py-1 text-xs font-medium uppercase ${
                tab === k ? 'bg-[#F4BA57] text-[#070E16]' : 'border border-[#7CC7C0]/25 bg-[#132433] text-[#96ABB8]'
              }`}
            >
              {l}
            </button>
          ))}
        </div>

        <div className="veil-scrollbar flex-1 space-y-3 overflow-y-auto p-5">
          {tab === 'sky' && (
            <>
              <div className="rounded-2xl border border-[#F4BA57]/35 bg-[#132433] p-4">
                <div className="text-xs font-semibold uppercase" style={{ color: cel.colorHex }}>
                  {cel.symbol} {cel.label}
                </div>
                <div className="mt-1 text-xs text-[#E2EBF2]">{cel.playerEffect}</div>
                <div className="mt-0.5 text-xs text-[#96ABB8]">{cel.mobEffect}</div>
              </div>

              <div className="rounded-2xl border border-[#7CC7C0]/25 bg-[#132433] p-4">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-semibold text-[#56D5C8] uppercase">{forecast.windowLabel}</div>
                  {!forecast.exactKnown && (
                    <button
                      type="button"
                      onClick={onActivateDivination}
                      className="rounded-full bg-[#B97EFF] px-3 py-1 text-[10px] font-semibold text-[#070E16] uppercase"
                    >
                      Cast Divination (+15 Dread)
                    </button>
                  )}
                </div>
                <p className="mt-2 text-xs text-[#96ABB8] italic">{forecast.rumorText}</p>
                {forecast.exactKnown && (
                  <div className="mt-3 space-y-1.5">
                    {forecast.hourlySlots.map((s) => (
                      <div key={s.day} className="flex justify-between rounded-xl bg-[#0D1B28] px-3 py-2 text-xs">
                        <span className="font-mono-tabular text-[#FFD88A]">Day {s.day}</span>
                        <span className="text-[#E2EBF2]">{CELESTIAL_META[s.celestial].label}</span>
                        <span className="text-[#56D5C8]">{s.weather}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {tab === 'scars' && (
            <>
              <p className="text-xs text-[#96ABB8]">
                Each scar can be purified in the Ritual Grimoire—or inverted through an Ascension Rite into a blessed curse.
              </p>
              {SCAR_CATALOG.map((s) => {
                const has = run.scars.includes(s.id);
                const asc = run.ascendedScars.includes(s.id);
                return (
                  <div
                    key={s.id}
                    className={`rounded-2xl border p-3.5 text-xs ${
                      asc
                        ? 'border-[#F4BA57]/55 bg-[#2A2010]'
                        : has
                          ? 'border-[#E07A74]/45 bg-[#2A1014]/75'
                          : 'border-[#7CC7C0]/15 bg-[#132433]/60 opacity-75'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-sm font-semibold text-[#E2EBF2]">
                        {asc ? s.ascendedTitle : s.title}
                      </span>
                      <span className="text-[10px] tracking-wider uppercase text-[#56D5C8]">
                        {asc ? 'Ascended' : has ? 'Active' : 'Dormant'}
                      </span>
                    </div>
                    <div className="mt-1 text-[#E07A74]">{asc ? s.ascendedCurse : s.penaltySummary}</div>
                    <div className="mt-0.5 text-[#9BE7DF]">{asc ? s.ascendedBonus : s.quirkSummary}</div>
                  </div>
                );
              })}
            </>
          )}

          {tab === 'bounties' &&
            BOUNTIES_CATALOG.map((b) => {
              const done = run.completedBountyIds.includes(b.id);
              return (
                <div key={b.id} className="rounded-2xl border border-[#7CC7C0]/20 bg-[#132433] p-3.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-semibold text-[#E2EBF2]">{b.title}</span>
                    <span className="text-[10px] text-[#F4BA57] uppercase">{done ? 'Completed' : 'Active'}</span>
                  </div>
                  <div className="mt-1 text-[#96ABB8]">{b.condition}</div>
                  <div className="mt-1 text-[#56D5C8]">Reward: {ITEMS_CATALOG[b.rewardItemId]?.name ?? b.rewardItemId} · +{b.rewardEnlightenment} Enlightenment</div>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
};

/* =========================================================================
 * 7. CODEX EXTRA TABS: THREAD BOARD, BESTIARY, TAPESTRY OF FATES
 * ========================================================================= */
export const ThreadBoardPanel: React.FC<{ run: ActiveRunRecord }> = ({ run }) => {
  const positions = useMemo(
    () =>
      THREAD_BOARD_CLUES.map((_, i) => ({
        x: 60 + ((i % 4) * 145) + (i % 2 === 0 ? 0 : 18),
        y: 52 + Math.floor(i / 4) * 86,
      })),
    [],
  );

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-2xl border border-[#7CC7C0]/25 bg-[#070E16]">
        <svg viewBox="0 0 600 280" className="h-auto w-full">
          {THREAD_BOARD_CLUES.map((node, i) =>
            node.linksTo.map((targetId) => {
              const j = THREAD_BOARD_CLUES.findIndex((t) => t.id === targetId);
              if (j <= i) return null;
              const unlocked =
                run.discoveredClueIds.includes(node.id) && run.discoveredClueIds.includes(targetId);
              return (
                <line
                  key={`${node.id}-${targetId}`}
                  x1={positions[i].x}
                  y1={positions[i].y}
                  x2={positions[j].x}
                  y2={positions[j].y}
                  stroke={unlocked ? '#F4BA57' : 'rgba(124,199,192,0.22)'}
                  strokeWidth={unlocked ? 2 : 1}
                  strokeDasharray={unlocked ? undefined : '4 4'}
                />
              );
            }),
          )}
          {THREAD_BOARD_CLUES.map((node, i) => {
            const found = run.discoveredClueIds.includes(node.id);
            return (
              <g key={node.id} transform={`translate(${positions[i].x},${positions[i].y})`}>
                <circle
                  r={12}
                  fill={found ? '#F4BA57' : '#132433'}
                  stroke={found ? '#FFD88A' : '#56D5C8'}
                  strokeWidth={1.5}
                />
                <text
                  y={24}
                  textAnchor="middle"
                  fill={found ? '#E2EBF2' : '#96ABB8'}
                  fontSize="9"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                >
                  {found ? node.title : '???'}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <div className="space-y-1.5">
        {THREAD_BOARD_CLUES.map((c) => {
          const found = run.discoveredClueIds.includes(c.id);
          return (
            <div key={c.id} className="flex items-start gap-2 rounded-xl border border-[#7CC7C0]/15 bg-[#132433]/80 p-3 text-xs">
              <GitBranch className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${found ? 'text-[#F4BA57]' : 'text-[#96ABB8]'}`} />
              <div>
                <div className="font-semibold text-[#E2EBF2]">{found ? c.title : 'Hidden Thread'}</div>
                <div className="text-[#96ABB8]">{found ? c.summary : 'Talk to NPCs, inspect relics, or solve mysteries to pin this thread.'}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const BestiaryPanel: React.FC<{ run: ActiveRunRecord }> = ({ run }) => (
  <div className="space-y-2">
    {BESTIARY_CATALOG.map((b) => {
      const seen = run.bestiarySeenIds.includes(b.id) || b.levelId <= run.currentLevel;
      return (
        <div key={b.id} className="rounded-2xl border border-[#7CC7C0]/20 bg-[#132433]/85 p-3.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {b.tier === 'BOSS' ? <Skull className="h-4 w-4 text-[#E07A74]" /> : <Shield className="h-4 w-4 text-[#56D5C8]" />}
              <span className="font-display text-sm font-semibold text-[#E2EBF2]">{seen ? b.name : 'Unknown Entity'}</span>
            </div>
            <span className="text-[10px] tracking-wider text-[#F4BA57] uppercase">
              L{b.levelId} · {b.tier}
            </span>
          </div>
          {seen && (
            <div className="mt-1.5 space-y-0.5 text-[#96ABB8]">
              <div><span className="text-[#9BE7DF]">Weakness:</span> {b.weakness}</div>
              <div><span className="text-[#B97EFF]">Moon Mutation:</span> {b.moonMutation}</div>
              <div><span className="text-[#FFD88A]">Drop:</span> {b.drop}</div>
            </div>
          )}
        </div>
      );
    })}
  </div>
);

export const TapestryOfFatesPanel: React.FC<{ db: ProfileDatabase }> = ({ db }) => {
  const endings = Object.values(db.endingsRegistry);
  return (
    <div className="space-y-3 text-xs">
      <div className="grid grid-cols-3 gap-2 rounded-2xl border border-[#F4BA57]/30 bg-[#132433] p-4 text-center">
        <div>
          <div className="font-mono-tabular text-lg font-semibold text-[#F4BA57]">{db.loopHistory.length}</div>
          <div className="text-[10px] text-[#96ABB8] uppercase">Loops</div>
        </div>
        <div>
          <div className="font-mono-tabular text-lg font-semibold text-[#56D5C8]">{endings.length}</div>
          <div className="text-[10px] text-[#96ABB8] uppercase">Unique Fates</div>
        </div>
        <div>
          <div className="font-mono-tabular text-lg font-semibold text-[#FFCA7A]">{db.heirlooms.length}</div>
          <div className="text-[10px] text-[#96ABB8] uppercase">Heirlooms</div>
        </div>
      </div>

      {endings.length === 0 ? (
        <div className="rounded-2xl border border-[#7CC7C0]/15 bg-[#132433]/70 p-6 text-center text-[#96ABB8]">
          Reach any valley exit to weave your first thread into the Tapestry of Fates.
        </div>
      ) : (
        endings.map((e) => (
          <div key={e.endingHash} className="rounded-2xl border border-[#F4BA57]/30 bg-[#132433] p-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-[#F4BA57]" />
                <span className="font-display text-sm font-semibold text-[#E2EBF2]">{e.title}</span>
              </div>
              <span className="font-mono-tabular text-[10px] text-[#56D5C8]">FATE #{e.endingHash}</span>
            </div>
            <div className="mt-1 text-[#96ABB8]">
              Cleared {e.timesCompleted}× · Exit: {e.exitId} · Oath: {e.oathId}
              {e.defiedAgainBadge && <span className="ml-2 text-[#FFD88A]">★ Defied Again</span>}
            </div>
          </div>
        ))
      )}

      {db.heirlooms.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-[10px] tracking-[0.2em] text-[#E07A74] uppercase">Iron Lantern Heirloom Vault</div>
          {db.heirlooms.slice(-4).map((h) => (
            <div key={h.id} className="flex items-center justify-between rounded-xl border border-[#E07A74]/30 bg-[#2A1014]/65 px-3 py-2">
              <span className="text-[#FFD6D3]">{h.fromProfileName} · {ITEMS_CATALOG[h.weaponId]?.name ?? h.weaponId}</span>
              <Compass className="h-3.5 w-3.5 text-[#F4BA57]" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
