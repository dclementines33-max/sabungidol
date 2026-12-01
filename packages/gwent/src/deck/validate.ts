// Deck rules (spec §6.2): 1 Leader, ≥ 22 unit cards (neutral count), ≤ 10 specials, one faction + neutral.
import type { Card, Faction, LeaderCard, UnitCard } from "../types";
import { SPECIAL_COPIES, SPECIAL_KINDS } from "../cards/pool";
import { FACTION_NAMES, SPECIAL_NAMES } from "../data/sabungConfig";

export function validateDeck(cards: Card[], leader: LeaderCard | null, faction: Faction): { ok: boolean; problems: string[] } {
  const problems: string[] = [];
  const wrongFaction = (name: string, f: string) => `${name} belongs to ${FACTION_NAMES[f as Faction]}, not ${FACTION_NAMES[faction]}`;
  if (!leader) problems.push("Pick a leader");
  else if (leader.faction !== faction) problems.push(wrongFaction(leader.name, leader.faction));
  const units = cards.filter((c): c is UnitCard => c.kind === "unit");
  const specials = cards.length - units.length;
  if (units.length < 22) problems.push(`Need at least 22 unit cards (you have ${units.length})`);
  if (specials > 10) problems.push(`At most 10 special cards (you have ${specials})`);
  for (const u of units) if (u.faction !== faction && u.faction !== "neutral") problems.push(wrongFaction(u.name, u.faction));
  for (const kind of SPECIAL_KINDS) {
    if (cards.filter((c) => c.kind === "special" && c.special === kind).length > SPECIAL_COPIES)
      problems.push(`Only ${SPECIAL_COPIES} copies of ${SPECIAL_NAMES[kind]} allowed`);
  }
  return { ok: problems.length === 0, problems };
}
