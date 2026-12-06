// Your hand under the arena, fanned as in the mockup (Main.html: each card a few degrees further round and lower toward the
// ends; the picked card lifts and glows). Pick a card to see what it does; pick it again to put it back.
import type { GameState, Side } from "@sabung/gwent";
import type { usePointerDrag } from "../dnd/usePointerDrag";
import { specialPhoto } from "../../gwent/specialPhoto";
import { CardView } from "./CardView";

export function HandFan({ state, you, selected, onSelect, onInfo, canPlay, drag, dragging }: {
  state: GameState; you: Side; selected: string | null; onSelect: (id: string | null) => void; onInfo: (id: string) => void; canPlay: (id: string) => boolean;
  drag: ReturnType<typeof usePointerDrag>["bind"]; dragging: string | null;
}) {
  const hand = state.sides[you].hand;
  const mid = (hand.length - 1) / 2;
  return (
    <div role="group" tabIndex={0} aria-label={`Your hand, ${hand.length} cards`} className="sd-hand focus-visible:outline-2 focus-visible:outline-accent-bright">
      {hand.length === 0 && <p className="sd-cap m-0">No cards left in your hand.</p>}
      {hand.map((c, i) => {
        const off = i - mid;
        const picked = selected === c.id;
        return (
          <span key={c.id} className="contents">
            <span className="block" {...(canPlay(c.id) ? drag(c.id) : {})} style={{ opacity: dragging === c.id ? 0.3 : 1, transform: picked ? `rotate(${off}deg) translateY(-40px)` : `rotate(${off * 3}deg) translateY(${off * off * 2}px)`, transition: "transform .18s", marginRight: i < hand.length - 1 ? -14 : 0 }}>
              <CardView card={c} rowMark photo={c.kind === "special" ? specialPhoto(state, you, c, "hand") : undefined}
                selected={picked} disabled={!canPlay(c.id)} onClick={() => (canPlay(c.id) ? onSelect(picked ? null : c.id) : onInfo(c.id))} />
            </span>
          </span>
        );
      })}
    </div>
  );
}
