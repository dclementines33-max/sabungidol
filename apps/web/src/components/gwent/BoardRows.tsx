// One side's three lanes on the Gelanggang, as in the mockup (Main.html .lane): row name + icon (and the incident or
// Fanchant on it), the Fanchant slot, the row score, the idols at their current strength. The AI's lanes read Rap → Vocal.
import { type GameState, type Row, rowStrengths, type Side, SPECIAL_NAMES, type SpecialCard } from "@sabung/gwent";
import type { CSSProperties } from "react";
import { ROW_NAMES } from "../../gwent/cardText";
import { CardView } from "./CardView";
import { rowIcon, slotIcon } from "./deckIcons";

const INCIDENT: Record<Row, string> = { vocal: SPECIAL_NAMES.micFeedback, dance: SPECIAL_NAMES.smokeMachine, rap: SPECIAL_NAMES.powerCut };

// The Fanchant card on a row: the one this side played there (from its play-by-play), else a stand-in for a leader's double.
function fanchantOn(state: GameState, side: Side, row: Row): SpecialCard {
  const e = [...state.log].reverse().find((x) => x.kind === "fanchant" && x.side === side && x.detail?.row === row);
  return state.sides[side].field.find((c) => c.id === e?.cardId) ?? { kind: "special", id: `horn-${side}-${row}`, special: "fanchant" };
}

export function BoardRows({ state, side, owner, mirrored, mine, onInfo, accepts }: {
  state: GameState; side: Side; owner: string; mirrored?: boolean; mine?: boolean; onInfo: (id: string) => void; accepts: ((target: string) => boolean) | null; // null = no drag
}) {
  const rows: Row[] = mirrored ? ["rap", "dance", "vocal"] : ["vocal", "dance", "rap"];
  return (
    <>
      {rows.map((row) => {
        const cards = state.sides[side].board[row];
        const str = rowStrengths(state, side, row);
        const total = str.reduce((a, b) => a + b, 0);
        const horn = state.sides[side].horns[row];
        const incident = state.incidents.includes(row);
        const strongest = [...cards].filter((c) => !c.standIn).sort((a, b) => b.strength - a.strength)[0]?.idolId ?? null;
        const colour = horn ? "var(--gold)" : incident ? "var(--hot)" : total === 0 ? "var(--muted)" : undefined;
        return (
          <section key={row} aria-label={`${owner}: ${ROW_NAMES[row]} row, ${total}`} data-drop={`${side}:${row}`} data-drop-label={`Drop here · ${ROW_NAMES[row]}`}
            className={`sd-lane ${incident ? "smoke gw-incident" : ""} ${horn ? "chant gw-horn" : ""} ${accepts ? (accepts(`${side}:${row}`) ? "drop" : "dim") : ""}`}
            style={{ "--side": mine ? "var(--hot)" : "var(--cool)" } as CSSProperties}>
            <span className="rowname" style={horn ? { color: "var(--gold)" } : undefined}>
              {rowIcon(row)}{ROW_NAMES[row]}{incident ? ` · ${INCIDENT[row]}` : ""}{horn ? " · fanchant ×2" : ""}{cards.length >= 6 ? ` · ${cards.length} idols` : ""}
            </span>
            {horn ? <CardView card={fanchantOn(state, side, row)} w={50} photo={strongest} onClick={fanchantOn(state, side, row).id.startsWith("horn-") ? undefined : () => onInfo(fanchantOn(state, side, row).id)} /> : <span className="slot" aria-hidden="true">{slotIcon()}</span>}
            <p aria-hidden="true" className="rs m-0" style={{ color: colour }}><span>{total}</span></p>
            <ol aria-label={`${ROW_NAMES[row]} idols`} className="cards" style={{ "--n": cards.length } as CSSProperties}>
              {cards.map((c, i) => <li key={c.id} className="gw-land" data-drop={`card:${c.id}`}><CardView card={c} strength={str[i]} w={66} onClick={() => onInfo(c.id)} /></li>)}
            </ol>
          </section>
        );
      })}
    </>
  );
}
