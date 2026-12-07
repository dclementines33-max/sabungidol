// The AI's deck: its faction first (synergy sets whole) + neutral; hard/expert prefer the strongest, easy/normal a seeded mix.
import { matchRng, shuffle } from "@sabung/engine";
import type { AiLevel, Card, Faction, LeaderCard, UnitCard } from "../types";
import type { CardPool } from "../cards/pool";

export const FACTIONS: Faction[] = ["idols", "hybe", "sm", "jyp", "yg"];

// Seed keys from the old 4 levels, so the same seed still deals the same decks (part B gate, online auto decks).
const SEED_KEY: Record<AiLevel, string> = { jelata: "easy", standard: "normal", fineShyt: "normal", biniable: "hard", majestic: "hard", dewi: "expert" };

export function buildAiDeck(pool: CardPool, faction: Faction, level: AiLevel, seed: string): { cards: Card[]; leader: LeaderCard } {
  const rng = matchRng(seed, `aiDeck|${faction}|${SEED_KEY[level]}`);
  const pick = (n: number) => Math.floor(rng.next() * n);
  const strong = level === "biniable" || level === "majestic" || level === "dewi";
  const target = strong ? 22 : 22 + pick(5);
  const byStrength = (cards: UnitCard[]) => (strong ? [...cards].sort((a, b) => b.strength - a.strength) : cards);
  // Part B: synergy sets first and whole (a Full Unit group, a Chemistry group; at most 16 cards), then own singles to 16, then own leftovers + Neutral fill.
  const own = shuffle(pool.units.filter((u) => u.faction === faction), rng);
  const setOf = (u: UnitCard) => (u.group && (u.abilities.includes("fullUnit") || u.abilities.includes("chemistry")) ? `${u.abilities[0]}|${u.group}` : null);
  const sets = [...new Set(own.map(setOf).filter((k): k is string => !!k))].map((k) => own.filter((u) => setOf(u) === k));
  const units: UnitCard[] = [];
  for (const set of sets) if (!units.length || units.length + set.length <= 16) units.push(...set); // ≤ 16 in sets: room for the second skill
  const take = (from: UnitCard[], until: () => boolean) => { for (const u of byStrength(from)) { if (until()) break; if (!units.includes(u)) units.push(u); } };
  take(own.filter((u) => !setOf(u)), () => units.length >= target || units.length >= 16);
  take(shuffle([...own.filter((u) => !setOf(u)), ...pool.units.filter((u) => u.faction === "neutral")], rng), () => units.length >= target);
  const specials = shuffle(pool.specials, rng).slice(0, 6 + pick(5));
  const leaders = pool.leaders.filter((l) => l.faction === faction);
  return { cards: [...units, ...specials], leader: leaders[pick(leaders.length)] };
}

// West Nation / no-league opponents play a random faction per match (spec §6.6).
export const pickRandomFaction = (seed: string): Faction => FACTIONS[Math.floor(matchRng(seed, "faction").next() * FACTIONS.length)];
