// What one seat may see of the series (W3 rules): the rival's hand and deck become blank cards (same count), except the
// ones the viewer saw with their latest peek; log events lose card ids that point into those hidden cards.
import type { Card, GameEvent, GameState } from "@sabung/gwent";
import type { Seat } from "../shared/protocol";

export const HIDDEN_PREFIX = "hidden:";

const blank = (id: string): Card => ({ kind: "unit", id, idolId: "", name: "", group: null, faction: "neutral", strength: 0, rows: ["vocal"], hero: false, abilities: [] });

export function viewFor(s: GameState, seat: Seat): GameState {
  const rival: Seat = seat === "A" ? "B" : "A";
  const peek = s.log.filter((e) => e.kind === "peek" && e.side === seat).at(-1);
  const seen = new Set((peek?.detail?.seen as string[] | undefined) ?? []);
  const { hand, deck } = s.sides[rival];
  const secret = new Set([...hand, ...deck].map((c) => c.id).filter((id) => !seen.has(id)));
  const hide = (cards: Card[], zone: string) => cards.map((c, i) => (secret.has(c.id) ? blank(`${HIDDEN_PREFIX}${rival}:${zone}:${i}`) : c));
  const scrub = (e: GameEvent): GameEvent => {
    const { cardId, detail, ...rest } = e;
    const out: GameEvent = { ...rest };
    if (cardId && !secret.has(cardId)) out.cardId = cardId;
    if (detail) out.detail = Object.fromEntries(Object.entries(detail).map(([k, v]) => [k, Array.isArray(v) ? v.filter((x) => !secret.has(x)) : v]));
    return out;
  };
  return {
    ...s,
    sides: { ...s.sides, [rival]: { ...s.sides[rival], hand: hide(hand, "hand"), deck: hide(deck, "deck") } },
    log: s.log.map(scrub),
  };
}
