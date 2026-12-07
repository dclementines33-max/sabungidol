// Deck builder filters and sort (part D): by row, skill (or hero), tier, a search on name or group; specials only pass when
// no idol filter is set, and always sort after the idols.
import { type Ability, type Card, type Row, SPECIAL_NAMES } from "@sabung/gwent";

export type DeckSort = "strength" | "group" | "name";
export type DeckFilter = { row: Row | null; skill: Ability | "hero" | null; tier: string | null; sort: DeckSort; query: string };

// the same cut as the card's strength tab (CardView)
export const cardTier = (c: Card) => {
  const s = c.kind === "unit" ? c.strength : 0;
  return s >= 11 ? "S+" : s >= 10 ? "S" : s >= 8 ? "A" : s >= 6 ? "B" : "C";
};
const name = (c: Card) => (c.kind === "unit" ? c.name : SPECIAL_NAMES[c.special]);

export function filterCards(cards: Card[], f: DeckFilter): Card[] {
  const q = f.query.trim().toLowerCase();
  const idolFilter = f.row || f.skill || f.tier;
  const keep = cards.filter((c) => {
    if (q && !`${name(c)} ${c.kind === "unit" ? c.group ?? "" : ""}`.toLowerCase().includes(q)) return false;
    if (c.kind === "special") return !idolFilter;
    if (f.row && !c.rows.includes(f.row)) return false;
    if (f.skill && !(f.skill === "hero" ? c.hero : c.abilities.includes(f.skill))) return false;
    return !f.tier || cardTier(c) === f.tier;
  });
  const str = (c: Card) => (c.kind === "unit" ? c.strength : -1);
  const grp = (c: Card) => (c.kind === "unit" && c.group ? c.group.toLowerCase() : "￿");
  const by: Record<DeckSort, (a: Card, b: Card) => number> = {
    strength: (a, b) => str(b) - str(a), name: () => 0,
    group: (a, b) => grp(a).localeCompare(grp(b)),
  };
  return keep.sort((a, b) => Number(a.kind === "special") - Number(b.kind === "special") || by[f.sort](a, b) || name(a).localeCompare(name(b)));
}
