// Idols → the card pool: one unit card per idol (heroes from config), the 18 leaders and the special cards.
import type { CardFaction, IdolIn, LeaderCard, SpecialCard, SpecialKind, UnitCard } from "../types";
import { HERO_ABILITIES, HEROES, keyOf, LEADERS, NOT_CARDS } from "../data/sabungConfig";
import { entryOf, rowsOfCode } from "./table";
import { rowsOf } from "./rows";
import { strengthOf } from "./strength";

export const SPECIAL_COPIES = 3;
export const SPECIAL_KINDS: SpecialKind[] = ["fanchant", "dispatch", "standIn", "micFeedback", "smokeMachine", "powerCut", "soundCheck"];
export type CardPool = { units: UnitCard[]; leaders: LeaderCard[]; specials: SpecialCard[] };

const LETTER: Record<string, CardFaction> = { A: "idols", B: "hybe", C: "sm", D: "jyp", E: "yg" };
export const factionOfLeague = (league: string | null): CardFaction => LETTER[league?.[2] ?? ""] ?? "neutral";

export function buildCardPool(idols: IdolIn[]): CardPool {
  const notCards = new Set(NOT_CARDS.map((n) => n.toLowerCase()));
  const real = idols.filter((i) => !notCards.has(i.name.toLowerCase()));
  const heroes = new Set(HEROES.map((h) => h.toLowerCase()));
  const heroAbility = new Map(Object.entries(HERO_ABILITIES).map(([k, v]) => [k.toLowerCase(), v]));

  const units = real.map((i): UnitCard => {
    const k = keyOf(i.name, i.group);
    const hero = heroes.has(k);
    const fixed = heroAbility.get(k);
    const e = entryOf(i.name, i.group);
    return {
      kind: "unit", id: i.id, idolId: i.id, name: i.name, group: i.group, faction: e?.[0] ?? factionOfLeague(i.league),
      strength: fixed?.strength ?? strengthOf(i.rating, hero) + (e?.[3] ?? 0),
      rows: fixed?.rows ?? (e ? rowsOfCode(e[1]) : rowsOf(i.role)), hero, abilities: fixed?.abilities ?? (e?.[2] && !hero ? [e[2]] : []),
    };
  });

  const byKey = new Map(real.map((i) => [keyOf(i.name, i.group), i]));
  const leaders = LEADERS.flatMap(({ key, faction, ability }): LeaderCard[] => {
    const i = byKey.get(key.toLowerCase());
    return i ? [{ kind: "leader", id: `leader-${i.id}`, idolId: i.id, name: i.name, faction, ability }] : [];
  });
  const specials = SPECIAL_KINDS.flatMap((special) =>
    Array.from({ length: SPECIAL_COPIES }, (_, n): SpecialCard => ({ kind: "special", id: `${special}-${n + 1}`, special })));
  return { units, leaders, specials };
}
