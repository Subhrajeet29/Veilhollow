import React, { useState } from 'react';
import {
  Backpack,
  CheckCircle2,
  Fish,
  Flame,
  Package,
  Shield,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { FishingPhase, FishingUiState, GameUiState } from '../game/gameState';
import { HUNTING_TOOLS, MEDICINE_META, MedicineKind } from '../game/worldData';
import {
  ITEMS_CATALOG,
  MYSTIC_POWERS,
  SPELL_ELEMENTS,
  SPELL_SHAPES,
  SPELL_TRIGGERS,
} from '../game/catalogs/items';
import { PETS_CATALOG } from '../game/catalogs/worldContent';

interface FishingOverlayProps {
  fishing: FishingUiState;
  onCast: () => void;
  onHook: () => void;
  onClose: () => void;
}

export const FishingOverlay: React.FC<FishingOverlayProps> = ({ fishing, onCast, onHook, onClose }) => (
  <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#070E16]/75 p-6">
    <div className="w-full max-w-sm rounded-3xl border border-[#56D5C8]/40 bg-[#0D1B28] p-6 text-center shadow-2xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-[#56D5C8]">
          <Fish className="h-4 w-4" />
          <span className="text-[11px] font-medium tracking-[0.22em] uppercase">
            {fishing.usingRod ? 'Ironwood Rod' : 'Handline Fishing'}
          </span>
        </div>
        <button type="button" onClick={onClose} className="rounded-full p-1 text-[#96ABB8] hover:text-[#E2EBF2]">
          <X className="h-4 w-4" />
        </button>
      </div>
      <h3 className="font-display mt-3 text-xl font-semibold text-[#E2EBF2]">Mirror Lake Pier</h3>

      {fishing.phase === FishingPhase.IDLE && (
        <>
          <p className="mt-2 text-xs text-[#96ABB8]">
            {fishing.usingRod
              ? 'Fast bites, wider sweet spot, 2× provisions & higher Golden Aurora Trout odds.'
              : 'Find the Ironwood Fishing Rod on the pier for 2× catch yield and rare trout.'}
          </p>
          <button
            type="button"
            onClick={onCast}
            className="mt-5 w-full rounded-full bg-[#56D5C8] py-3 text-xs font-semibold tracking-[0.14em] text-[#070E16] uppercase"
          >
            Cast Line
          </button>
        </>
      )}

      {fishing.phase === FishingPhase.WAITING_BITE && (
        <div className="py-8">
          <div className="anim-bobber mx-auto h-10 w-10 rounded-full border-2 border-[#56D5C8] bg-[#10373A]" />
          <p className="mt-4 text-xs tracking-wider text-[#9BE7DF] uppercase">Watching the bobber…</p>
        </div>
      )}

      {fishing.phase === FishingPhase.BITE_WINDOW && (
        <div className="mt-5">
          <div className="text-xs font-semibold tracking-[0.18em] text-[#F4BA57] uppercase">Strike Now!</div>
          <div className="relative mt-3 h-7 w-full overflow-hidden rounded-full border border-[#7CC7C0]/35 bg-[#070E16]">
            <div
              className="absolute top-0 bottom-0 bg-[#56D5C8]/40"
              style={{ left: `${fishing.sweetStart * 100}%`, width: `${(fishing.sweetEnd - fishing.sweetStart) * 100}%` }}
            />
            <div
              className="absolute top-0 bottom-0 w-2 -translate-x-1/2 rounded-full bg-[#F4BA57]"
              style={{ left: `${fishing.markerPos * 100}%` }}
            />
          </div>
          <button
            type="button"
            onClick={onHook}
            className="mt-5 w-full rounded-full bg-[#F4BA57] py-3 text-xs font-semibold text-[#070E16] uppercase"
          >
            Reel In!
          </button>
        </div>
      )}

      {fishing.phase === FishingPhase.CAUGHT && fishing.lastCatch && (
        <div className="mt-4">
          <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-[#10373A]">
            <Sparkles className="h-5 w-5 text-[#F4BA57]" />
          </div>
          <div className="font-display text-lg font-semibold text-[#FFD88A]">{fishing.lastCatch.name}</div>
          <p className="mt-1 text-xs text-[#9BE7DF]">
            +{fishing.lastCatch.hungerGain * (fishing.usingRod ? 2 : 1)} Food · +
            {fishing.lastCatch.healthGain * (fishing.usingRod ? 2 : 1)} HP · +
            {fishing.lastCatch.waterGain * (fishing.usingRod ? 2 : 1)} Water
          </p>
          <div className="mt-5 flex gap-2">
            <button type="button" onClick={onCast} className="flex-1 rounded-full bg-[#56D5C8] py-2.5 text-xs font-semibold text-[#070E16] uppercase">
              Cast Again
            </button>
            <button type="button" onClick={onClose} className="rounded-full border border-[#7CC7C0]/30 px-4 py-2.5 text-xs text-[#E2EBF2] uppercase">
              Leave
            </button>
          </div>
        </div>
      )}

      {fishing.phase === FishingPhase.MISSED && (
        <div className="mt-4">
          <p className="text-sm text-[#E07A74]">The catch slipped beneath the ripples.</p>
          <div className="mt-5 flex gap-2">
            <button type="button" onClick={onCast} className="flex-1 rounded-full bg-[#F4BA57] py-2.5 text-xs font-semibold text-[#070E16] uppercase">
              Try Again
            </button>
            <button type="button" onClick={onClose} className="rounded-full border border-[#7CC7C0]/30 px-4 py-2.5 text-xs text-[#E2EBF2] uppercase">
              Leave
            </button>
          </div>
        </div>
      )}
    </div>
  </div>
);

interface PackOverlayProps {
  state: GameUiState;
  onUseMedicine: (kind: MedicineKind) => void;
  onEatRaw: () => void;
  onEquipItem: (itemId: string) => void;
  onInspectItem: (itemId: string) => void;
  onTransferToStash: (itemId: string, toStash: boolean) => void;
  onSetMysticSlot: (slotIndex: 0 | 1, powerId: string) => void;
  onSetWovenSpell: (shape: string, element: string, trigger: string) => void;
  onTogglePet: (petId: string) => void;
  onClose: () => void;
}

export const PackOverlay: React.FC<PackOverlayProps> = ({
  state,
  onUseMedicine,
  onEatRaw,
  onEquipItem,
  onInspectItem,
  onTransferToStash,
  onSetMysticSlot,
  onSetWovenSpell,
  onTogglePet,
  onClose,
}) => {
  const [tab, setTab] = useState<'pack' | 'loadout' | 'stash' | 'pets'>('pack');
  const [inspectedId, setInspectedId] = useState<string | null>(null);
  const run = state.run;

  const medRows: Array<{ kind: MedicineKind; count: number }> = [
    { kind: MedicineKind.POULTICE, count: state.poulticeCount },
    { kind: MedicineKind.TONIC, count: state.tonicCount },
    { kind: MedicineKind.SALVE, count: state.salveCount },
  ];

  const invEntries = Object.entries(run.inventory).filter(([, c]) => c > 0);
  const stashEntries = Object.entries(run.stash).filter(([, c]) => c > 0);

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#070E16]/82 p-4">
      <div className="flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#7CC7C0]/30 bg-[#0D1B28] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#7CC7C0]/20 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Backpack className="h-5 w-5 text-[#F4BA57]" />
            <div>
              <h2 className="font-display text-lg font-semibold text-[#E2EBF2]">Field Pack &amp; Loadout</h2>
              <div className="text-[10px] tracking-[0.2em] text-[#96ABB8] uppercase">
                Tools · Disguises · Lenses · Spell Weaver · Stash
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#7CC7C0]/25 text-[#E2EBF2]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 border-b border-[#7CC7C0]/20 px-5 py-3">
          {([
            ['pack', 'Pack & Items'],
            ['loadout', 'Gear & Spells'],
            ['stash', 'Stash Vault'],
            ['pets', 'Companions'],
          ] as const).map(([k, l]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`rounded-full px-3.5 py-1 text-[11px] font-medium uppercase ${
                tab === k ? 'bg-[#F4BA57] text-[#070E16]' : 'border border-[#7CC7C0]/25 bg-[#132433] text-[#96ABB8]'
              }`}
            >
              {l}
            </button>
          ))}
        </div>

        <div className="veil-scrollbar flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {tab === 'pack' && (
            <>
              <div className="space-y-2">
                {medRows.map(({ kind, count }) => {
                  const meta = MEDICINE_META[kind];
                  return (
                    <div key={kind} className="flex items-center justify-between gap-3 rounded-2xl border border-[#7CC7C0]/20 bg-[#132433] p-3">
                      <div>
                        <div className="font-medium text-[#E2EBF2]">
                          {meta.title} <span className="font-mono-tabular text-[#FFD88A]">×{count}</span>
                        </div>
                        <div className="text-[#96ABB8]">{meta.perk}</div>
                      </div>
                      <button
                        type="button"
                        disabled={count <= 0}
                        onClick={() => onUseMedicine(kind)}
                        className={`rounded-full px-4 py-1 text-[11px] font-semibold uppercase ${
                          count > 0 ? 'bg-[#56D5C8] text-[#070E16]' : 'bg-[#1B3144] text-[#96ABB8]/60'
                        }`}
                      >
                        Use
                      </button>
                    </div>
                  );
                })}
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#F4BA57]/25 bg-[#132433] p-3">
                  <div>
                    <div className="flex items-center gap-1.5 font-medium text-[#E2EBF2]">
                      <Flame className="h-3.5 w-3.5 text-[#FF8C42]" />
                      Raw Game &amp; Fish <span className="font-mono-tabular text-[#FFD88A]">×{state.rawFoodCount}</span>
                    </div>
                    <div className="text-[#96ABB8]">Cook at campfires or eat raw (+16 Food)</div>
                  </div>
                  <button
                    type="button"
                    disabled={state.rawFoodCount <= 0}
                    onClick={onEatRaw}
                    className={`rounded-full px-4 py-1 text-[11px] font-semibold uppercase ${
                      state.rawFoodCount > 0 ? 'bg-[#F4BA57] text-[#070E16]' : 'bg-[#1B3144] text-[#96ABB8]/60'
                    }`}
                  >
                    Eat
                  </button>
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center gap-1.5 text-[10px] tracking-[0.2em] text-[#56D5C8] uppercase">
                  <Package className="h-3.5 w-3.5" />
                  Satchel ({invEntries.length})
                </div>
                <div className="space-y-1.5">
                  {invEntries.map(([id, count]) => {
                    const def = ITEMS_CATALOG[id];
                    if (!def) return null;
                    const equippable = ['WEAPON', 'RANGED', 'ARMOR', 'BOOTS', 'MASK', 'LENS'].includes(def.category);
                    return (
                      <div key={id} className="rounded-xl border border-[#7CC7C0]/15 bg-[#132433]/85 p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="font-medium text-[#E2EBF2]">{def.name}</span>
                            <span className="font-mono-tabular ml-2 text-[#FFD88A]">×{count}</span>
                            <span className="ml-2 text-[9px] text-[#56D5C8] uppercase">{def.category}</span>
                          </div>
                          <div className="flex gap-1.5">
                            {def.inspectSecret && (
                              <button
                                type="button"
                                onClick={() => {
                                  setInspectedId(id);
                                  onInspectItem(id);
                                }}
                                className="rounded-full border border-[#B97EFF]/45 px-2.5 py-0.5 text-[10px] text-[#D4B0FF]"
                              >
                                Inspect
                              </button>
                            )}
                            {equippable && (
                              <button
                                type="button"
                                onClick={() => onEquipItem(id)}
                                className="rounded-full border border-[#F4BA57]/45 px-2.5 py-0.5 text-[10px] text-[#FFD88A]"
                              >
                                Equip
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onTransferToStash(id, true)}
                              className="rounded-full border border-[#7CC7C0]/30 px-2.5 py-0.5 text-[10px] text-[#96ABB8]"
                            >
                              Stash
                            </button>
                          </div>
                        </div>
                        <div className="mt-1 text-[11px] text-[#96ABB8]">{def.desc}</div>
                        {inspectedId === id && def.inspectSecret && (
                          <div className="mt-1.5 rounded-lg bg-[#1B1028] px-2.5 py-1.5 text-[11px] text-[#D4B0FF] italic">
                            Hidden Clue: {def.inspectSecret}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center gap-1.5 text-[10px] tracking-[0.2em] text-[#F4BA57] uppercase">
                  <Wrench className="h-3.5 w-3.5" />
                  Classic Tools ({state.collectedToolIds.length}/{HUNTING_TOOLS.length})
                </div>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {HUNTING_TOOLS.map((tool) => {
                    const owned = state.collectedToolIds.includes(tool.id);
                    return (
                      <div key={tool.id} className={`rounded-xl border p-2.5 ${owned ? 'border-[#F4BA57]/40 bg-[#1B3144]/75' : 'border-[#7CC7C0]/15 bg-[#132433]/60 opacity-75'}`}>
                        <div className="flex items-center gap-1.5 font-medium text-[#E2EBF2]">
                          {owned && <CheckCircle2 className="h-3.5 w-3.5 text-[#F4BA57]" />}
                          {tool.title}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#9BE7DF]">{owned ? tool.perk : tool.hint}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {tab === 'loadout' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2 rounded-2xl border border-[#7CC7C0]/20 bg-[#132433] p-4">
                <div><span className="text-[#96ABB8]">Weapon:</span> <span className="text-[#FFD88A]">{ITEMS_CATALOG[run.equippedWeaponId]?.name ?? run.equippedWeaponId}</span></div>
                <div><span className="text-[#96ABB8]">Ranged:</span> <span className="text-[#FFD88A]">{ITEMS_CATALOG[run.equippedRangedId]?.name ?? run.equippedRangedId}</span></div>
                <div><span className="text-[#96ABB8]">Lantern Lens:</span> <span className="text-[#56D5C8]">{ITEMS_CATALOG[run.lanternLensId]?.name ?? run.lanternLensId}</span></div>
                <div><span className="text-[#96ABB8]">Disguise / Mask:</span> <span className="text-[#D4B0FF]">{run.equippedMaskId ? ITEMS_CATALOG[run.equippedMaskId]?.name : 'None'}</span></div>
              </div>

              <div className="rounded-2xl border border-[#56D5C8]/30 bg-[#132433] p-4">
                <div className="mb-2 flex items-center gap-1.5 font-semibold text-[#56D5C8] uppercase">
                  <Shield className="h-3.5 w-3.5" />
                  2-Slot Mystic Powers
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {[0, 1].map((slot) => (
                    <select
                      key={slot}
                      value={run.equippedMysticSlots[slot]}
                      onChange={(e) => onSetMysticSlot(slot as 0 | 1, e.target.value)}
                      className="rounded-xl border border-[#7CC7C0]/30 bg-[#0D1B28] px-3 py-2 text-[#E2EBF2]"
                    >
                      {MYSTIC_POWERS.map((p) => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-[#B97EFF]/35 bg-[#132433] p-4">
                <div className="mb-2 font-semibold text-[#D4B0FF] uppercase">3-Slot Spell Weaver</div>
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={run.wovenSpell?.shape ?? 'RING'}
                    onChange={(e) => onSetWovenSpell(e.target.value, run.wovenSpell?.element ?? 'RESONANCE', run.wovenSpell?.trigger ?? 'ON_PARRY')}
                    className="rounded-xl border border-[#7CC7C0]/30 bg-[#0D1B28] px-2 py-2 text-[#E2EBF2]"
                  >
                    {SPELL_SHAPES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <select
                    value={run.wovenSpell?.element ?? 'RESONANCE'}
                    onChange={(e) => onSetWovenSpell(run.wovenSpell?.shape ?? 'RING', e.target.value, run.wovenSpell?.trigger ?? 'ON_PARRY')}
                    className="rounded-xl border border-[#7CC7C0]/30 bg-[#0D1B28] px-2 py-2 text-[#E2EBF2]"
                  >
                    {SPELL_ELEMENTS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <select
                    value={run.wovenSpell?.trigger ?? 'ON_PARRY'}
                    onChange={(e) => onSetWovenSpell(run.wovenSpell?.shape ?? 'RING', run.wovenSpell?.element ?? 'RESONANCE', e.target.value)}
                    className="rounded-xl border border-[#7CC7C0]/30 bg-[#0D1B28] px-2 py-2 text-[#E2EBF2]"
                  >
                    {SPELL_TRIGGERS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
            </div>
          )}

          {tab === 'stash' && (
            <div className="space-y-2">
              <p className="text-[#96ABB8]">Items placed in your Sanctuary Stash stay safe from Mist-Imps and spoiling rot.</p>
              {stashEntries.length === 0 ? (
                <div className="rounded-2xl border border-[#7CC7C0]/15 bg-[#132433]/70 p-6 text-center text-[#96ABB8]">
                  Your Sanctuary Stash is empty. Move items from Pack to keep them safe.
                </div>
              ) : (
                stashEntries.map(([id, count]) => (
                  <div key={id} className="flex items-center justify-between rounded-xl border border-[#7CC7C0]/20 bg-[#132433] p-3">
                    <span className="text-[#E2EBF2]">
                      {ITEMS_CATALOG[id]?.name ?? id} <span className="font-mono-tabular text-[#FFD88A]">×{count}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onTransferToStash(id, false)}
                      className="rounded-full bg-[#56D5C8] px-3 py-1 text-[10px] font-semibold text-[#070E16] uppercase"
                    >
                      Take
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'pets' && (
            <div className="space-y-2.5">
              {PETS_CATALOG.map((pet) => {
                const active = run.activePetId === pet.id;
                return (
                  <div key={pet.id} className={`rounded-2xl border p-3.5 ${active ? 'border-[#F4BA57] bg-[#1B3144]' : 'border-[#7CC7C0]/20 bg-[#132433]'}`}>
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-display text-sm font-semibold" style={{ color: pet.colorHex }}>{pet.name}</div>
                        <div className="text-[11px] text-[#96ABB8]">Level {pet.levelFound} · {pet.perk}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onTogglePet(pet.id)}
                        className={`rounded-full px-3.5 py-1 text-[10px] font-semibold uppercase ${
                          active ? 'bg-[#F4BA57] text-[#070E16]' : 'border border-[#7CC7C0]/30 text-[#E2EBF2]'
                        }`}
                      >
                        {active ? 'Dismiss' : 'Summon'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
