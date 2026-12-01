// Which idol's photo a special card shows (spec §6.2, visual only). In hand: an idol from your own cards (Dispatch: who it
// would hit right now). On stage: Fanchant = the row's strongest, Stand-in = who it swapped out, incident = who it hit
// hardest, Sound check = who gained most, Dispatch = who it knocked out.
import { type Card, type GameState, rowStrengths, type Side, type SpecialCard, type UnitCard } from "@sabung/gwent";

const ROWS = ["vocal", "dance", "rap"] as const;
const SIDES: Side[] = ["A", "B"];
const units = (cards: Card[]) => cards.filter((c): c is UnitCard => c.kind === "unit" && !c.standIn);
function find(s: GameState, id: string): UnitCard | undefined {
  for (const side of SIDES) {
    const sd = s.sides[side];
    const c = units([...sd.hand, ...sd.deck, ...sd.discard, ...ROWS.flatMap((r) => sd.board[r])]).find((u) => u.id === id);
    if (c) return c;
  }
}
const strongest = (cards: UnitCard[]) => [...cards].sort((a, b) => b.strength - a.strength)[0]?.idolId ?? null;

// The non-heroes Dispatch would knock out now (highest current strength on the whole board).
function dispatchTargets(s: GameState): UnitCard[] {
  const all = SIDES.flatMap((side) => ROWS.flatMap((r) => { const v = rowStrengths(s, side, r); return s.sides[side].board[r].map((c, i) => ({ c, v: v[i]! })); }))
    .filter((x) => !x.c.hero);
  const top = Math.max(...all.map((x) => x.v));
  return all.filter((x) => x.v === top).map((x) => x.c);
}

function fromOwnCards(s: GameState, side: Side, card: SpecialCard): string | null {
  const own = units([...s.sides[side].hand, ...s.sides[side].deck, ...ROWS.flatMap((r) => s.sides[side].board[r])]);
  if (!own.length) return null;
  let h = 0;
  for (const ch of card.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; // the same card keeps the same face
  return own[h % own.length]!.idolId;
}

export function specialPhoto(s: GameState, side: Side, card: SpecialCard, where: "hand" | "stage"): string | null {
  if (where === "hand") return card.special === "dispatch" ? (dispatchTargets(s)[0]?.idolId ?? fromOwnCards(s, side, card)) : fromOwnCards(s, side, card);
  const e = [...s.log].reverse().find((x) => x.cardId === card.id && x.kind !== "play");
  const d = e?.detail ?? {};
  const pick = (ids: unknown) => strongest(((ids as string[] | undefined) ?? []).map((id) => find(s, id)).filter((c): c is UnitCard => !!c));
  switch (card.special) {
    case "fanchant": return strongest(units(s.sides[side].board[d.row as (typeof ROWS)[number]] ?? [])) ?? fromOwnCards(s, side, card);
    case "standIn": return find(s, d.swapped as string)?.idolId ?? fromOwnCards(s, side, card);
    case "dispatch": return pick((d.knockedOut as string[] | undefined)?.slice(0, 1)) ?? fromOwnCards(s, side, card);
    case "soundCheck": return pick(d.gained) ?? fromOwnCards(s, side, card);
    default: return pick(d.hit) ?? fromOwnCards(s, side, card); // incidents
  }
}
