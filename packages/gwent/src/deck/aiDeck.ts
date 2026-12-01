// The AI's deck: its faction + neutral; hard/expert take the strongest cards, easy/normal a seeded mix.
import { matchRng, shuffle } from "@sabung/engine";
import type { AiLevel, Card, Faction, LeaderCard } from "../types";
import type { CardPool } from "../cards/pool";

export const FACTIONS: Faction[] = ["idols", "hybe", "sm", "jyp", "yg"];

export function buildAiDeck(pool: CardPool, faction: Faction, level: AiLevel, seed: string): { cards: Card[]; leader: LeaderCard } {
  const rng = matchRng(seed, `aiDeck|${faction}|${level}`);
  const pick = (n: number) => Math.floor(rng.next() * n);
  const mine = shuffle(pool.units.filter((u) => u.faction === faction || u.faction === "neutral"), rng);
  const strong = level === "hard" || level === "expert";
  const units = strong ? mine.sort((a, b) => b.strength - a.strength).slice(0, 22) : mine.slice(0, 22 + pick(5));
  const specials = shuffle(pool.specials, rng).slice(0, 6 + pick(5));
  const leaders = pool.leaders.filter((l) => l.faction === faction);
  return { cards: [...units, ...specials], leader: leaders[pick(leaders.length)] };
}

// West Nation / no-league opponents play a random faction per match (spec §6.6).
export const pickRandomFaction = (seed: string): Faction => FACTIONS[Math.floor(matchRng(seed, "faction").next() * FACTIONS.length)];
