// One side's three rows on the Gelanggang (spec §6: Vocal / Dance / Rap): row name, stage incident, the row score, the
// Fanchant slot and the idols with their current strength. The rival's rows read Rap → Vocal (top of the board).
import { type GameState, type Row, rowStrengths, type Side, SPECIAL_NAMES } from "@sabung/gwent";
import { ROW_NAMES } from "../../gwent/cardText";
import { CardView } from "./CardView";

const INCIDENT: Record<Row, string> = { vocal: SPECIAL_NAMES.micFeedback, dance: SPECIAL_NAMES.smokeMachine, rap: SPECIAL_NAMES.powerCut };

export function BoardRows({ state, side, owner, mirrored }: { state: GameState; side: Side; owner: string; mirrored?: boolean }) {
  const rows: Row[] = mirrored ? ["rap", "dance", "vocal"] : ["vocal", "dance", "rap"];
  return (
    <div className="space-y-1">
      {rows.map((row) => {
        const cards = state.sides[side].board[row];
        const str = rowStrengths(state, side, row);
        const total = str.reduce((a, b) => a + b, 0);
        const horn = state.sides[side].horns[row];
        const incident = state.incidents.includes(row);
        return (
          <section key={row} aria-label={`${owner}: ${ROW_NAMES[row]} row, ${total}`} className={`flex min-h-24 items-center gap-3 px-2 py-1 max-md:min-h-20 max-md:gap-2 ${incident ? "gw-incident bg-danger/10" : "bg-stage/60"} ${horn ? "gw-horn" : ""}`}>
            <p aria-hidden="true" className="score m-0 w-10 shrink-0 text-center text-2xl">{total}</p>
            <div className="w-24 shrink-0 max-md:w-20">
              <p className="kicker m-0">{ROW_NAMES[row]}</p>
              {incident && <p className="m-0 text-xs text-danger">{INCIDENT[row]}</p>}
              {horn && <p className="chip m-0 mt-1 bg-brand-gold text-on-fill"><span>Fanchant ×2</span></p>}
            </div>
            <ol aria-label={`${ROW_NAMES[row]} idols`} className="m-0 flex list-none flex-wrap gap-1 p-0">
              {cards.map((c, i) => <li key={c.id} className="gw-land"><CardView card={c} strength={str[i]} size="sm" /></li>)}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
