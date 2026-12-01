// Spec §6.2: one ability per non-hero, from fixed rules, seeded so it never changes between seasons.
import { matchRng } from "@sabung/engine";
import type { IdolIn, UnitCard } from "../types";

const FACTIONS = ["idols", "hybe", "sm", "jyp", "yg"] as const;

export function assignAbilities(units: UnitCard[], idols: IdolIn[]): void {
  const idol = new Map(idols.map((i) => [i.id, i]));
  const key = new Map(units.map((u) => [u, matchRng("sabung-deck", u.idolId).next()]));
  const seeded = (a: UnitCard, b: UnitCard) => key.get(a)! - key.get(b)! || (a.id < b.id ? -1 : 1);
  const free = units.filter((u) => !u.hero).sort(seeded);

  for (const u of free) if ((idol.get(u.idolId)?.role ?? "").split(", ").includes("Leader")) u.abilities = ["leaderAura"];

  for (const f of FACTIONS) {
    const open = free.filter((u) => u.faction === f && !u.abilities.length);
    const collab = [...open].sort((a, b) => idol.get(a.idolId)!.rating - idol.get(b.idolId)!.rating).slice(0, 2); // stable: ties keep seeded order
    const rest = open.filter((u) => !collab.includes(u));
    collab.forEach((u) => (u.abilities = ["collab"]));
    rest.slice(0, 2).forEach((u) => (u.abilities = ["comeback"]));
    rest.slice(2, 3).forEach((u) => (u.abilities = ["savage"]));
  }

  const size = new Map<string, number>();
  const groupKey = (u: UnitCard) => `${u.faction}|${u.group}`;
  for (const u of units) if (u.group) size.set(groupKey(u), (size.get(groupKey(u)) ?? 0) + 1);
  for (const u of free) {
    const n = u.group && !u.abilities.length ? size.get(groupKey(u))! : 0;
    if (n >= 4) u.abilities = ["fullUnit"];
    else if (n >= 2) u.abilities = ["chemistry"];
  }
}
