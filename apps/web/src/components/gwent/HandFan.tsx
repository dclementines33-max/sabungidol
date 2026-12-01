// Your hand under the board: pick a card to see what it does (it rises, pressed); pick it again to put it back.
import type { GameState, Side } from "@sabung/gwent";
import { specialPhoto } from "../../gwent/specialPhoto";
import { CardView } from "./CardView";

export function HandFan({ state, you, selected, onSelect, canPlay }: {
  state: GameState; you: Side; selected: string | null; onSelect: (id: string | null) => void; canPlay: (id: string) => boolean;
}) {
  const hand = state.sides[you].hand;
  return (
    <div role="group" tabIndex={0} aria-label={`Your hand, ${hand.length} cards`} className="flex gap-1 overflow-x-auto px-2 pt-4 pb-2 focus-visible:outline-2 focus-visible:outline-accent-bright">
      {hand.length === 0 && <p className="m-0 text-sm text-text-secondary">No cards left in your hand.</p>}
      {hand.map((c) => (
        <CardView key={c.id} card={c} photo={c.kind === "special" ? specialPhoto(state, you, c, "hand") : undefined} selected={selected === c.id}
          disabled={!canPlay(c.id)} onClick={() => onSelect(selected === c.id ? null : c.id)} />
      ))}
    </div>
  );
}
