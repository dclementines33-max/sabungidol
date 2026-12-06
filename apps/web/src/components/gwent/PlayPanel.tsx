// The board's right panel, as in the mockup (Main.html RIGHT PANEL): stage incidents (card + what it does), the selected
// card with a PREVIEW of what it would do (applied to a copy) and its Play choices, the leader's choices, and the
// play-by-play, newest first. A card with one way to play shows Play; one with several (an All-rounder's row, a Comeback or
// Stand-in target, a leader's pick) shows one button per way — nothing is spent until one is clicked; Cancel puts it back.
import { type Action, type Card, type GameState, type Row, type Side, SPECIAL_NAMES, type SpecialCard, type SpecialKind } from "@sabung/gwent";
import { ROW_NAMES, SPECIAL_TEXT } from "../../gwent/cardText";
import { eventLine } from "../../gwent/gwentText";
import { previewOf } from "../../gwent/preview";
import { rankChoices, signed } from "../../gwent/rankChoices";
import { specialPhoto } from "../../gwent/specialPhoto";
import { CardView, cardHelp, cardName } from "./CardView";

const INCIDENT: Record<Row, SpecialKind> = { vocal: "micFeedback", dance: "smokeMachine", rap: "powerCut" };

function choiceLabel(a: Action, card: Card | undefined, names: (id: string) => string): string {
  if (a.type === "leader") {
    if (a.cardIds?.length) return `Discard ${a.cardIds.map(names).join(", ")} · take ${names(a.targetId!)}`;
    return a.targetId ? `Take ${names(a.targetId)}` : "Use the leader";
  }
  if (a.type !== "play") return "Play";
  const verb = card?.kind === "special" && card.special === "standIn" ? "Swap" : "Bring back";
  const parts = [a.row && card?.kind === "unit" && card.rows.length > 1 ? `${ROW_NAMES[a.row]} row` : "", a.row && card?.kind === "special" ? `${ROW_NAMES[a.row]} row` : "", a.targetId ? `${verb} ${names(a.targetId)}` : ""];
  return parts.filter(Boolean).join(" · ") || "Play";
}

// The incident card on the stage for a row (whichever side played it), else a stand-in card for its picture.
function incidentCard(state: GameState, row: Row): { card: SpecialCard; side: Side } {
  for (const side of ["A", "B"] as Side[]) {
    const c = state.sides[side].field.find((x): x is SpecialCard => x.kind === "special" && x.special === INCIDENT[row]);
    if (c) return { card: c, side };
  }
  return { card: { kind: "special", id: `incident-${row}`, special: INCIDENT[row] }, side: "A" };
}

export function PlayPanel({ state, you, rival, card, choices, names, onAct, onCancel }: {
  state: GameState; you: Side; rival: string; card?: Card; choices: Action[]; names: (id: string) => string; onAct: (a: Action) => void; onCancel: () => void;
}) {
  const who = (side?: string) => (side === you ? "You" : rival);
  const lines = state.log.map((e) => eventLine(e, names, who)).filter((l): l is string => !!l).reverse().slice(0, 14);
  const leader = choices[0]?.type === "leader";
  const ranked = rankChoices(state, choices, you);
  const actor = (l: string) => (l.startsWith("You") ? ["You", "var(--hot)"] : l.startsWith(rival) ? [rival, "var(--cool)"] : null);
  return (
    <aside aria-label="Selected card and play-by-play" className="sd-right sd-panel">
      <section aria-label="Stage incidents" className="flex flex-col gap-2.5 max-md:hidden">
        <span className="sd-kick" style={{ color: "var(--cool)" }}>Stage incident · both sides</span>
        {state.incidents.length === 0 && <span className="sd-cap text-[11px]">None on the stage.</span>}
        {state.incidents.map((row) => {
          const { card: c, side } = incidentCard(state, row);
          return (
            <div key={row} className="flex items-center gap-2.5">
              <CardView card={c} w={54} photo={specialPhoto(state, side, c, "stage")} />
              <div><div className="text-sm font-black uppercase">{SPECIAL_NAMES[c.special]}</div><div className="sd-cap text-[11px]">{SPECIAL_TEXT[c.special]}</div></div>
            </div>
          );
        })}
      </section>
      {(card || leader) && (
        <section aria-label={leader ? "Your leader" : "Selected card"} className="sd-rule flex flex-col gap-2.5 pt-3.5 md:min-h-0 md:shrink max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-30 max-md:max-h-[70vh] max-md:overflow-auto max-md:bg-[var(--panel)] max-md:p-4">
          <span className="sd-kick">{leader ? "Your leader" : "Selected card"}{ranked.length > 1 ? " · best first" : ""}</span>
          <div className="flex gap-3">
            {card && <CardView card={card} w={84} photo={card.kind === "special" ? specialPhoto(state, you, card, "hand") : undefined} />}
            <div className="flex flex-col gap-1">
              <span className="text-lg leading-none font-black uppercase">{leader ? state.sides[you].leader.name : card && cardName(card)}</span>
              <span className="sd-cap text-[11px]">{card ? cardHelp(card) : "Your leader's one-time move."}</span>
            </div>
          </div>
          <ul aria-label="Ways to play it" className="sd-ways">
            {ranked.map((r, i) => {
              const best = i === 0 && ranked.length > 1;
              const body = <><span className="gain">{signed(r.gain)}</span><span className="what">{best && <span className="tag">Best</span>}<b>{choiceLabel(r.action, card, names)}</b><i>{previewOf(state, r.action, you, names, rival)}</i></span></>;
              return <li key={i} className={best ? "best" : ""}>{ranked.length > 1 ? <button type="button" aria-label={choiceLabel(r.action, card, names)} onClick={() => onAct(r.action)}>{body}</button> : <div>{body}</div>}</li>;
            })}
          </ul>
          <div className="flex gap-2">
            <button type="button" className="sd-btn small flex-1" onClick={() => onAct(ranked[0]!.action)}><span>{ranked.length > 1 ? `Play best · ${signed(ranked[0]!.gain)}` : leader ? choiceLabel(ranked[0]!.action, card, names) : "Play"}</span></button>
            <button type="button" className="sd-btn ghost small" onClick={onCancel}><span>Cancel</span></button>
          </div>
        </section>
      )}
      <section aria-label="Play by play" className="sd-rule flex min-h-0 flex-1 flex-col gap-2 pt-3.5 max-md:hidden">
        <span className="sd-kick" style={{ color: "var(--text2)" }}>Play by play</span>
        <ol className="m-0 flex min-h-0 list-none flex-col gap-[7px] overflow-y-auto p-0 text-xs leading-[1.35]">
          {lines.map((l, i) => {
            const a = actor(l);
            return <li key={i}>{a ? <><span className="font-extrabold uppercase" style={{ color: a[1] }}>{a[0]}</span>{l.slice(a[0]!.length)}</> : l}</li>;
          })}
          {lines.length === 0 && <li className="text-[var(--muted)]">Nothing played yet.</li>}
        </ol>
      </section>
    </aside>
  );
}
