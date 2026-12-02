// The board's right panel, as in the mockup (Main.html RIGHT PANEL): stage incidents (card + what it does), the selected
// card with a PREVIEW of what it would do (applied to a copy) and its Play choices, the leader's choices, and the
// play-by-play, newest first. A card with one way to play shows Play; one with several (an All-rounder's row, a Comeback or
// Stand-in target, a leader's pick) shows one button per way — nothing is spent until one is clicked; Cancel puts it back.
import { type Action, type Card, type GameState, type Row, type Side, SPECIAL_NAMES, type SpecialCard, type SpecialKind } from "@sabung/gwent";
import { ROW_NAMES, SPECIAL_TEXT } from "./cardText";
import { eventLine } from "./gwentText";
import { previewOf } from "./preview";
import { specialPhoto } from "./specialPhoto";
import { CardView, cardHelp, cardName } from "./CardView";

const INCIDENT: Record<Row, SpecialKind> = { vocal: "micFeedback", dance: "smokeMachine", rap: "powerCut" };

function choiceLabel(a: Action, card: Card | undefined, names: (id: string) => string): string {
  if (a.type === "leader") {
    if (a.cardIds?.length) return `Buang ${a.cardIds.map(names).join(", ")} · ambil ${names(a.targetId!)}`;
    return a.targetId ? `Ambil ${names(a.targetId)}` : "Pakai skill leader";
  }
  if (a.type !== "play") return "Mainkan";
  const verb = card?.kind === "special" && card.special === "standIn" ? "Tukar" : "Bawa kembali";
  const parts = [a.row && card?.kind === "unit" && card.rows.length > 1 ? `Row ${ROW_NAMES[a.row]}` : "", a.row && card?.kind === "special" ? `Row ${ROW_NAMES[a.row]}` : "", a.targetId ? `${verb} ${names(a.targetId)}` : ""];
  return parts.filter(Boolean).join(" · ") || "Mainkan";
}

// The incident card on the stage for a row (whichever side played it), else a stand-in card for its picture.
function incidentCard(state: GameState, row: Row): { card: SpecialCard; side: Side } {
  for (const side of ["A", "B"] as Side[]) {
    const c = state.sides[side].field.find((x): x is SpecialCard => x.kind === "special" && x.special === INCIDENT[row]);
    if (c) return { card: c, side };
  }
  return { card: { kind: "special", id: `incident-${row}`, special: INCIDENT[row] }, side: "A" };
}

export function PlayPanel({ state, you, rival, card, choices, names, onInfo, onAct, onCancel }: {
  state: GameState; you: Side; rival: string; card?: Card; choices: Action[]; names: (id: string) => string; onInfo: (id: string) => void; onAct: (a: Action) => void; onCancel: () => void;
}) {
  const who = (side?: string) => (side === you ? "Kamu" : rival);
  const lines = state.log.map((e) => eventLine(e, names, who)).filter((l): l is string => !!l).reverse().slice(0, 14);
  const leader = choices[0]?.type === "leader";
  const actor = (l: string) => (l.startsWith("Kamu") ? ["Kamu", "var(--hot)"] : l.startsWith(rival) ? [rival, "var(--cool)"] : null);
  return (
    <aside aria-label="Kartu pilihan dan jalannya game" className="sd-right sd-panel">
      <section aria-label="Insiden panggung" className="flex flex-col gap-2.5 max-md:hidden">
        <span className="sd-kick" style={{ color: "var(--cool)" }}>Insiden panggung · dua sisi</span>
        {state.incidents.length === 0 && <span className="sd-cap text-[11px]">Tidak ada di panggung.</span>}
        {state.incidents.map((row) => {
          const { card: c, side } = incidentCard(state, row);
          return (
            <div key={row} className="flex items-center gap-2.5">
              <CardView card={c} w={54} photo={specialPhoto(state, side, c, "stage")} onClick={c.id.startsWith("incident-") ? undefined : () => onInfo(c.id)} />
              <div><div className="text-sm font-black uppercase">{SPECIAL_NAMES[c.special]}</div><div className="sd-cap text-[11px]">{SPECIAL_TEXT[c.special]}</div></div>
            </div>
          );
        })}
      </section>
      {(card || leader) && (
        <section aria-label={leader ? "Leader kamu" : "Kartu pilihan"} className="sd-rule flex flex-col gap-2.5 pt-3.5 max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-30 max-md:max-h-[70vh] max-md:overflow-auto max-md:bg-[var(--panel)] max-md:p-4">
          <span className="sd-kick">{leader ? "Leader kamu" : "Kartu pilihan"}</span>
          <div className="flex gap-3">
            {card && <CardView card={card} w={84} photo={card.kind === "special" ? specialPhoto(state, you, card, "hand") : undefined} />}
            <div className="flex flex-col gap-1">
              <span className="text-lg leading-none font-black uppercase">{leader ? state.sides[you].leader.name : card && cardName(card)}</span>
              <span className="sd-cap text-[11px]">{card ? cardHelp(card) : "Langkah leader kamu, sekali per seri."}</span>
              {card && <button type="button" className="sd-btn ghost small self-start" onClick={() => onInfo(card.id)}><span>Info lengkap</span></button>}
            </div>
          </div>
          <ul aria-label="Cara memainkan" className="m-0 flex list-none flex-col gap-2 p-0">
            {choices.map((a, i) => (
              <li key={i} className="flex flex-col gap-2">
                <div className="sd-preview"><div className="text-[10px] font-extrabold tracking-[.16em] text-[var(--hot)]">PREVIEW</div><div className="text-[13px] leading-snug">{previewOf(state, a, you, names, rival)}</div></div>
                <button type="button" className="sd-btn small" onClick={() => onAct(a)}><span>{choices.length === 1 && !leader ? "Mainkan" : choiceLabel(a, card, names)}</span></button>
              </li>
            ))}
          </ul>
          <button type="button" className="sd-btn ghost small" onClick={onCancel}><span>Batal</span></button>
        </section>
      )}
      <section aria-label="Jalannya game" className="sd-rule flex min-h-0 flex-1 flex-col gap-2 pt-3.5 max-md:hidden">
        <span className="sd-kick" style={{ color: "var(--text2)" }}>Jalannya game</span>
        <ol className="m-0 flex list-none flex-col gap-[7px] p-0 text-xs leading-[1.35]">
          {lines.map((l, i) => {
            const a = actor(l);
            return <li key={i}>{a ? <><span className="font-extrabold uppercase" style={{ color: a[1] }}>{a[0]}</span>{l.slice(a[0]!.length)}</> : l}</li>;
          })}
          {lines.length === 0 && <li className="text-[var(--muted)]">Belum ada yang main.</li>}
        </ol>
      </section>
    </aside>
  );
}
