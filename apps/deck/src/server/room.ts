// One online room as a value (no I/O): seats, Best of, the two picks and the series. Every change returns a new room,
// or a string saying why it was refused. The Durable Object (worker/RoomObject.ts) stores and broadcasts it.
import { type Action, apply, type BestOf, buildAiDeck, type Card, createSeries, type Faction, type GameState, type LeaderCard, problemOf, validateDeck } from "@sabung/gwent";
import { POOL } from "../shared/pool";
import type { Pick, Seat } from "../shared/protocol";

export type Room = {
  code: string; tokens: Partial<Record<Seat, string>>; names: Partial<Record<Seat, string>>;
  bestOf: BestOf; picks: Partial<Record<Seat, Pick>>; game: GameState | null; touched: number;
};

export const newRoom = (code: string, now: number): Room => ({ code, tokens: {}, names: {}, bestOf: 3, picks: {}, game: null, touched: now });

export function takeSeat(r: Room, token: string, name: string): { room: Room; seat: Seat } | "full" {
  const own = (["A", "B"] as const).find((s) => r.tokens[s] === token);
  if (own) return { room: name ? { ...r, names: { ...r.names, [own]: name } } : r, seat: own };
  const free = (["A", "B"] as const).find((s) => !r.tokens[s]);
  if (!free) return "full";
  return { room: { ...r, tokens: { ...r.tokens, [free]: token }, names: { ...r.names, [free]: name || (free === "A" ? "Tuan rumah" : "Tamu") } }, seat: free };
}

export function setBestOf(r: Room, seat: Seat, bestOf: BestOf): Room | string {
  if (seat !== "A") return "Hanya tuan rumah yang mengatur Best of";
  if (![3, 4, 5, 7].includes(bestOf)) return "Best of 3, 4, 5 atau 7";
  if (r.game) return "Seri sudah dimulai";
  return { ...r, bestOf };
}

// A deck a player built (ids from the network, so checked here): known cards, no card twice, and the deck rules.
const BY_ID = new Map<string, Card>([...POOL.units, ...POOL.specials].map((c) => [c.id, c]));
function deckOf(ids: unknown, faction: Faction, leader: LeaderCard | null): Card[] | string {
  const bad = "Deck tidak sah — atur lagi di Atur deck";
  if (!Array.isArray(ids) || ids.length > 80 || !ids.every((id) => typeof id === "string" && BY_ID.has(id)) || new Set(ids).size !== ids.length) return bad;
  const cards = ids.map((id) => BY_ID.get(id)!);
  return !leader || validateDeck(cards, leader, faction).ok ? cards : bad;
}

export function pickSide(r: Room, seat: Seat, pick: Pick, seed: string): Room | string {
  if (r.game) return "Seri sudah dimulai";
  const leader = POOL.leaders.find((l) => l.id === pick.leaderId);
  if (!leader || leader.faction !== pick.faction) return "Pilih leader dari faksi itu";
  const chosen = pick.cardIds === undefined ? null : deckOf(pick.cardIds, pick.faction, leader);
  if (typeof chosen === "string") return chosen;
  const room = { ...r, picks: { ...r.picks, [seat]: pick } };
  const { A, B } = room.picks;
  if (!A || !B) return room;
  const side = (s: Seat, p: Pick) => ({ faction: p.faction, deck: p.cardIds ? (deckOf(p.cardIds, p.faction, null) as Card[]) : buildAiDeck(POOL, p.faction, "expert", `${seed}|${s}`).cards, leader: POOL.leaders.find((l) => l.id === p.leaderId)! });
  return { ...room, game: createSeries({ seed, bestOf: r.bestOf, allowDraw: r.bestOf === 4, A: side("A", A), B: side("B", B) }) };
}

export function act(r: Room, seat: Seat, action: Action): Room | string {
  if (!r.game) return "Seri belum dimulai";
  if (action.side !== seat) return "Bukan kartu kamu";
  const problem = problemOf(r.game, action);
  return problem ?? { ...r, game: apply(r.game, action) };
}

export const rematch = (r: Room): Room => ({ ...r, picks: {}, game: null });
