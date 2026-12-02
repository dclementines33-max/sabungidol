// What covers the board between plays (spec §7), built like the mockups (Mulligan, GameEnd, Result): JYP's choice of who
// starts, the redraw, every game won (GameWon) and the series result (SeriesResult) with the caller's actions.
import type { Action, Card, GameState, Side } from "@sabung/gwent";
import { type ReactNode, useState } from "react";
import { specialPhoto } from "./specialPhoto";
import { CardView, cardName } from "./CardView";
import { GameWon } from "./GameWon";
import { SeriesResult } from "./SeriesResult";

function Layer({ ghost, children }: { ghost?: string; children: ReactNode }) {
  return (
    <div className="sd sd-stage sd-layer">
      {ghost && <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden"><div className="sd-ghostword" style={{ top: "46%", fontSize: "clamp(120px,18vw,260px)", WebkitTextStrokeColor: "rgb(255 77 99 / .08)" }}>{ghost}</div></div>}
      {children}
    </div>
  );
}

export function Overlays({ state, you, names, faces, act, cardOf, endActions }: {
  state: GameState; you: Side; names: { you: string; ai: string }; faces: { you?: string | null; ai?: string | null };
  act: (a: Action) => void; cardOf: (id: string) => Card | undefined; endActions?: () => ReactNode;
}) {
  const [seen, setSeen] = useState(state.games.length);
  const [picked, setPicked] = useState<string[]>([]);
  const ai: Side = you === "A" ? "B" : "A";
  const nameOf = (id: string) => { const c = cardOf(id); return c ? cardName(c) : id; };

  if (state.phase === "chooseStarter" && state.turn === you) {
    return (
      <Layer>
        <section aria-live="polite" aria-label="Siapa yang mulai" className="relative flex min-h-full flex-col items-center justify-center gap-4 px-4 text-center">
          <span className="sd-kick">JYP · pilihan kamu</span>
          <h2 className="m-0 text-[clamp(36px,6vw,64px)] leading-[.95] font-black uppercase [font-stretch:125%]">Siapa yang mulai seri?</h2>
          <div className="mt-4 flex gap-3">
            <button type="button" className="sd-btn" onClick={() => act({ type: "chooseStarter", side: you, starter: you })}><span>Aku mulai</span></button>
            <button type="button" className="sd-btn ghost" onClick={() => act({ type: "chooseStarter", side: you, starter: ai })}><span>Lawan mulai</span></button>
          </div>
        </section>
      </Layer>
    );
  }
  if (state.phase === "mulligan" && !state.sides[you].mulliganDone) {
    const hand = state.sides[you].hand;
    const toggle = (id: string) => setPicked(picked.includes(id) ? picked.filter((x) => x !== id) : picked.length < 2 ? [...picked, id] : picked);
    return (
      <Layer ghost="REDRAW">
        <section aria-live="polite" aria-label="Tukar kartu awal" className="sd-mull relative flex flex-col items-center gap-[26px] px-4 pt-14 pb-12 md:px-20">
          <div className="flex flex-col items-center gap-2.5 text-center">
            <span className="sd-kick">Awal seri · Best of {state.bestOf}</span>
            <h2 className="m-0 text-[clamp(34px,5vw,64px)] leading-[.95] font-black tracking-[-.01em] uppercase [font-stretch:125%]">{hand.length} kartu untuk seluruh seri</h2>
            <p className="sd-cap m-0 max-w-[680px] text-[15px]">Pilih sampai 2 kartu untuk ditukar. Tiap game baru kamu cuma ambil 1 kartu lagi, jadi {hand.length} kartu ini harus cukup sampai seri selesai.</p>
          </div>
          <div className="grid grid-cols-3 gap-x-[26px] gap-y-[22px] md:grid-cols-6">
            {hand.map((c) => {
              const on = picked.includes(c.id);
              return (
                <div key={c.id} className="relative flex flex-col items-center gap-2">
                  <span className="block transition-[opacity,transform]" style={on ? { opacity: 0.45, transform: "translateY(10px) rotate(-3deg)" } : undefined}>
                    <CardView card={c} w={128} photo={c.kind === "special" ? specialPhoto(state, you, c, "hand") : undefined} selected={on} onClick={() => toggle(c.id)} />
                  </span>
                  {on && <span aria-hidden="true" className="sd-chip hot pointer-events-none absolute top-[40%]"><span>Tukar</span></span>}
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-7">
            <p className="m-0 flex items-baseline gap-2.5"><span className="sd-score text-[44px] text-[var(--hot)]">{picked.length}</span><span className="sd-score text-[22px] text-[var(--muted)]">/ 2</span><span className="sd-cap">dipilih untuk ditukar</span></p>
            <button type="button" className="sd-btn" disabled={!picked.length} onClick={() => act({ type: "mulligan", side: you, cardIds: picked })}><span>{`Tukar ${picked.length} & mulai`}</span></button>
            <button type="button" className="sd-btn ghost" onClick={() => act({ type: "mulligan", side: you, cardIds: [] })}><span>Simpan semua</span></button>
          </div>
          <p className="sd-cap m-0 flex items-center gap-2.5"><span className="sd-chip cool"><span>{names.ai}</span></span>{state.sides[ai].mulliganDone ? "sudah siap." : "sedang memilih kartu…"}</p>
        </section>
      </Layer>
    );
  }
  if (state.games.length > seen) {
    return (
      <Layer>
        <section aria-live="polite" aria-label={`Game ${state.games.length} selesai`} className="relative min-h-full">
          <GameWon state={state} you={you} names={names} cardName={nameOf} onNext={() => setSeen(state.games.length)} />
        </section>
      </Layer>
    );
  }
  if (state.phase === "over") {
    return (
      <Layer>
        <div className="sd-confetti" />
        <SeriesResult state={state} you={you} names={names} faces={faces} cardOf={cardOf} cardName={nameOf} endActions={endActions} />
      </Layer>
    );
  }
  return null;
}
