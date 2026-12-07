// Deck builder "On tour" (part D): the deck by row (an idol under her first row) plus the specials, cards overlapping like
// on the board. Click = card info; double-click or drag = take off tour.
import type { Card, Row } from "@sabung/gwent";
import { ROW_NAMES } from "../../gwent/cardText";
import { CardView } from "../gwent/CardView";
import { rowIcon, specialIcon } from "../gwent/deckIcons";

const ROWS: Row[] = ["vocal", "dance", "rap"];

export function DeckTour({ cards, open, onOpen, onMove, bind }: {
  cards: Card[]; open: string | null; onOpen: (id: string) => void; onMove: (id: string) => void; bind: (id: string) => object;
}) {
  let index = 0;
  const strip = (list: Card[]) => (
    <div className="db-strip">
      {list.map((c) => (
        <span key={c.id} data-drag-index={index++} onDoubleClick={() => onMove(c.id)} {...bind(c.id)}>
          <CardView card={c} w={72} selected={open === c.id} onClick={() => onOpen(c.id)} />
        </span>
      ))}
    </div>
  );
  const units = cards.flatMap((c) => (c.kind === "unit" ? [c] : [])).sort((a, b) => b.strength - a.strength);
  const specials = cards.filter((c) => c.kind === "special");
  return (
    <section className="db-tour" aria-label="On tour area">
      <h2 className="db-ttl">On tour</h2>
      <div role="group" aria-label="On tour" data-drop="tour" data-tour className="db-tour-rows">
        {ROWS.map((r) => {
          const list = units.filter((u) => u.rows[0] === r);
          return (
            <div key={r}>
              <h3>{rowIcon(r)}{ROW_NAMES[r]} · {list.length}<em>{list.reduce((t, u) => t + u.strength, 0)}</em></h3>
              {strip(list)}
            </div>
          );
        })}
        <div>
          <h3>{specialIcon("fanchant")}Specials · {specials.length}<em>max 10</em></h3>
          {strip(specials)}
        </div>
      </div>
    </section>
  );
}
