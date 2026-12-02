// The deck editor's rules (same as the server's validateDeck: ≥ 22 idols, ≤ 10 specials, ≤ 3 copies per special —
// copies are the ids "<kind>-1..3") with the summary the editor shows, and the two edits it makes.
import type { Card, Row, SpecialKind, UnitCard } from "@sabung/gwent";
import { POOL } from "../shared/pool";

const BY_ID = new Map<string, Card>([...POOL.units, ...POOL.specials].map((c) => [c.id, c]));
export const cardOf = (id: string) => BY_ID.get(id);

export function deckSummary(ids: string[]) {
  const cards = ids.map((id) => BY_ID.get(id)).filter((c): c is Card => !!c);
  const units = cards.filter((c): c is UnitCard => c.kind === "unit");
  const rows: Record<Row, number> = { vocal: 0, dance: 0, rap: 0 };
  for (const u of units) rows[u.rows[0]!] += u.strength;
  const specials = cards.length - units.length;
  const problems = [
    units.length < 22 ? `Butuh 22 idol — kamu baru punya ${units.length}.` : "",
    specials > 10 ? `Maksimal 10 spesial — kamu punya ${specials}.` : "",
  ].filter(Boolean);
  return { units: units.length, specials, heroes: units.filter((u) => u.hero).length, total: rows.vocal + rows.dance + rows.rap, rows, problems, ok: !problems.length };
}

export const toggleUnit = (ids: string[], id: string) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);

export function addSpecial(ids: string[], kind: SpecialKind): string[] {
  const free = [1, 2, 3].map((n) => `${kind}-${n}`).find((id) => !ids.includes(id));
  return free ? [...ids, free] : ids;
}
