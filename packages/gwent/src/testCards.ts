// Test helpers: small hand-made cards and decks.
import type { Faction, LeaderAbility, LeaderCard, Row, SpecialCard, SpecialKind, UnitCard } from "./types";

let n = 0;
export const unit = (id: string, strength: number, rows: Row[] = ["vocal"], opts: Partial<UnitCard> = {}): UnitCard => ({
  kind: "unit", id, idolId: id, name: id, group: null, faction: "neutral", strength, rows, hero: false, abilities: [], ...opts,
});
export const special = (kind: SpecialKind, id = `${kind}-t${++n}`): SpecialCard => ({ kind: "special", id, special: kind });
export const leaderCard = (ability: LeaderAbility, faction: Faction): LeaderCard =>
  ({ kind: "leader", id: `leader-${ability}`, idolId: `idol-${ability}`, name: ability, faction, ability });
// n plain units named `${prefix}1…`, strengths cycling 1–9.
export const deck = (count: number, prefix = "u"): UnitCard[] => Array.from({ length: count }, (_, i) => unit(`${prefix}${i + 1}`, (i % 9) + 1));
