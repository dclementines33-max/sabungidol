// The 18 leader abilities (spec §6.5), each once per series. Passive ones (extraCard, halfIncidents, cancelLeader)
// are handled in factions.ts / score.ts and are never played. An ability that would do nothing is not offered.
import { matchRng, shuffle } from "@sabung/engine";
import type { Action, Card, GameState, Row, Side, SpecialKind } from "../types";
import { log, other, rand, takeCard } from "../game/state";
import { INCIDENT_ROW, playIncident, soundCheck } from "./specials";
import { scorchRow } from "./units";

type LeaderAction = Extract<Action, { type: "leader" }>;
const FROM_DECK: Partial<Record<string, SpecialKind>> = { playSmoke: "smokeMachine", playPowerCut: "powerCut", playMicFeedback: "micFeedback" };
const DOUBLE: Partial<Record<string, Row>> = { doubleRap: "rap", doubleDance: "dance", doubleVocal: "vocal" };
const SCORCH: Partial<Record<string, Row>> = { scorchRap: "rap", scorchVocal: "vocal" };
const isWeather = (c: Card) => c.kind === "special" && (c.special in INCIDENT_ROW || c.special === "soundCheck");
const notHero = (c: Card) => c.kind === "special" || !c.hero;

export function applyLeader(s: GameState, a: LeaderAction): GameState {
  const sd = s.sides[a.side];
  const rival = s.sides[other(a.side)];
  const ability = sd.leader.ability;
  sd.leaderUsed = true;
  log(s, { kind: "leaderUsed", side: a.side, detail: { ability } });
  if (FROM_DECK[ability] || ability === "playAnyIncident") {
    const id = a.targetId ?? sd.deck.find((c) => c.kind === "special" && c.special === FROM_DECK[ability])!.id;
    const card = takeCard(sd.deck, id);
    if (card.kind === "special" && card.special === "soundCheck") {
      soundCheck(s, a.side, card.id);
      sd.discard.push(card);
    } else if (card.kind === "special") playIncident(s, a.side, card);
  } else if (ability === "soundCheck") soundCheck(s, a.side);
  else if (DOUBLE[ability]) sd.horns[DOUBLE[ability]!] = true;
  else if (SCORCH[ability]) scorchRow(s, other(a.side), SCORCH[ability]!, "leaderScorch");
  else if (ability === "peek3") {
    const seen = shuffle(rival.hand, matchRng(s.seed, "peek", s.rngCounter)).slice(0, 3).map((c) => c.id);
    log(s, { kind: "peek", side: a.side, detail: { seen } });
  } else if (ability === "stealDiscard") sd.hand.push(takeCard(rival.discard, a.targetId!));
  else if (ability === "recallDiscard") sd.hand.push(takeCard(sd.discard, a.targetId!));
  else if (ability === "discard2draw1") {
    for (const id of a.cardIds!) sd.discard.push(takeCard(sd.hand, id));
    sd.hand.push(takeCard(sd.deck, a.targetId!));
  } else if (ability === "reshuffleDiscards") {
    for (const side of ["A", "B"] as Side[]) {
      const x = s.sides[side];
      for (const c of x.discard) x.deck.splice(Math.floor(rand(s) * (x.deck.length + 1)), 0, c);
      x.discard = [];
    }
  }
  return s;
}

// Every useful way to use the leader now (targets listed per card; discard2draw1 always drops the 2 weakest hand cards).
export function leaderOptions(s: GameState, side: Side): LeaderAction[] {
  const sd = s.sides[side];
  const rival = s.sides[other(side)];
  const ability = sd.leader.ability;
  const one: LeaderAction = { type: "leader", side };
  const each = (cards: Card[]) => cards.map((c): LeaderAction => ({ ...one, targetId: c.id }));
  if (FROM_DECK[ability]) return sd.deck.some((c) => c.kind === "special" && c.special === FROM_DECK[ability]) ? [one] : [];
  if (ability === "playAnyIncident") return each(sd.deck.filter(isWeather));
  if (ability === "soundCheck") return s.incidents.length ? [one] : [];
  if (DOUBLE[ability]) return sd.horns[DOUBLE[ability]!] ? [] : [one];
  if (SCORCH[ability]) return rival.board[SCORCH[ability]!].some((c) => !c.hero) ? [one] : [];
  if (ability === "peek3") return rival.hand.length ? [one] : [];
  if (ability === "stealDiscard") return each(rival.discard.filter(notHero));
  if (ability === "recallDiscard") return each(sd.discard.filter(notHero));
  if (ability === "reshuffleDiscards") return sd.discard.length + rival.discard.length ? [one] : [];
  if (ability === "discard2draw1" && sd.hand.length >= 2) {
    const worth = (c: Card) => (c.kind === "unit" ? c.strength : 5);
    const drop = [...sd.hand].sort((x, y) => worth(x) - worth(y)).slice(0, 2).map((c) => c.id);
    return sd.deck.map((c) => ({ ...one, cardIds: drop, targetId: c.id }));
  }
  return [];
}

export function leaderProblem(s: GameState, a: LeaderAction): string | null {
  const sd = s.sides[a.side];
  if (sd.leaderUsed) return "Leader already used";
  const ability = sd.leader.ability;
  if (ability === "discard2draw1") {
    const ok = a.cardIds?.length === 2 && new Set(a.cardIds).size === 2 && a.cardIds.every((id) => sd.hand.some((c) => c.id === id)) && sd.deck.some((c) => c.id === a.targetId);
    return ok ? null : "Discard 2 cards from your hand and pick 1 from your deck";
  }
  return leaderOptions(s, a.side).some((o) => o.targetId === a.targetId) ? null : "Your leader cannot do that now";
}
