// Sabung Deck: the current world's idols as card-pool input (league = the roster she is in). The career's custom player
// idol is passed in `exclude` — a custom idol is never a card (spec §6.2); NOT_CARDS covers the normal world's ones.
import type { IdolIn } from "@sabung/gwent";

type IdolLike = { id: string; name: string; groupName: string | null; rating: number; role: string | null };

export function idolsForCards(idols: IdolLike[], rosters: Record<string, string[]>, exclude: string[]): IdolIn[] {
  const league = new Map(Object.entries(rosters).flatMap(([comp, ids]) => ids.map((id) => [id, comp] as const)));
  return idols.filter((i) => !exclude.includes(i.id))
    .map((i) => ({ id: i.id, name: i.name, group: i.groupName, rating: i.rating, role: i.role, league: league.get(i.id) ?? null }));
}
