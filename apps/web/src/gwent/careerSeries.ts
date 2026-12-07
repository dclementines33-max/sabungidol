// The Sabung Deck series a career match is played as (spec §6.6): the AI plays her league's faction (West Nation / no
// league: a seeded random one) at the level her rating gives, with an auto deck; you play the faction you pick with your
// saved deck when it is legal, else an auto deck at full strength. Same match → same deal (seeded by season + match).
import { type AiLevel, buildAiDeck, buildCardPool, type Card, createSeries, type Faction, factionOf, type GameState, type LeaderCard, levelForRating, pickRandomFaction, validateDeck } from "@sabung/gwent";
import { idolsForCards } from "../data/gwentPool";

type IdolLike = { id: string; name: string; groupName: string | null; rating: number; role: string | null };
type CareerLike = { playerIdolId: string; custom: boolean; decks: Record<string, { leaderId: string; cardIds: string[] }> };

// A faction whose leader idols are missing from this world's data still gets a (harmless) leader.
const noLeader = (faction: Faction): LeaderCard => ({ kind: "leader", id: `leader-none-${faction}`, idolId: "", name: "No leader", faction, ability: "peek3" });
// Both decks may hold the same neutral idol or special: each side's card ids get their own prefix (as the balance runs do).
const tag = (cards: Card[], side: string) => cards.map((c) => ({ ...c, id: `${side}:${c.id}` }));

export function careerSeries({ idols, rosters, career, match, seasonSeed, playerFaction }: {
  idols: IdolLike[]; rosters: Record<string, string[]>; career: CareerLike; seasonSeed: string;
  match: { id: string; idolA: string; idolB: string; bestOf: 3 | 4 | 5 | 7 }; playerFaction: Faction;
}): { start: GameState; you: "A"; level: AiLevel; aiName: string; aiFaction: Faction } {
  const pool = buildCardPool(idolsForCards(idols, rosters, career.custom ? [career.playerIdolId] : []));
  const seed = `${seasonSeed}|gwent|${match.id}`;
  const opponentId = match.idolA === career.playerIdolId ? match.idolB : match.idolA;
  const opponent = idols.find((i) => i.id === opponentId);
  const league = Object.entries(rosters).find(([, ids]) => ids.includes(opponentId))?.[0] ?? null;
  const own = factionOf({ name: opponent?.name ?? "", group: opponent?.groupName ?? null, league });
  const aiFaction = own === "neutral" ? pickRandomFaction(seed) : own;
  const level = levelForRating(opponent?.rating ?? 75);
  const ai = buildAiDeck(pool, aiFaction, level, `${seed}|ai`);

  const saved = career.decks[playerFaction];
  const byId = new Map<string, Card>([...pool.units, ...pool.specials].map((c) => [c.id, c]));
  const cards = (saved?.cardIds ?? []).map((id) => byId.get(id)).filter((c): c is Card => !!c);
  const leader = pool.leaders.find((l) => l.id === saved?.leaderId);
  const legal = saved && leader && cards.length === saved.cardIds.length && validateDeck(cards, leader, playerFaction).ok;
  const mine = legal ? { cards, leader } : buildAiDeck(pool, playerFaction, "expert", `${seed}|you`);

  const start = createSeries({
    seed, bestOf: match.bestOf, allowDraw: match.bestOf === 4,
    A: { faction: playerFaction, leader: mine.leader ?? noLeader(playerFaction), deck: tag(mine.cards, "a") },
    B: { faction: aiFaction, leader: ai.leader ?? noLeader(aiFaction), deck: tag(ai.cards, "b") },
  });
  return { start, you: "A", level, aiName: opponent?.name ?? "The AI", aiFaction };
}
