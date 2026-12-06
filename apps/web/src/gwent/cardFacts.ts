// What the card info sheet says about one card or leader: where it is, its printed strength and its strength now, why
// they differ (in the engine's order: incident, chemistry, aura, Fanchant — game/score.ts rowStrengths), and its skills.
import { type Card, type GameState, type Row, rowStrengths, type Side, SPECIAL_NAMES, type SpecialKind } from "@sabung/gwent";
import { ABILITY_TEXT, LEADER_PASSIVE, LEADER_TEXT, ROW_NAMES, SPECIAL_TEXT } from "./cardText";

export type Where = "hand" | "board" | "discard" | "deck" | "stage";
export type CardFacts = { card: Card; where: Where; owner: Side; base: number | null; now: number | null; why: string[]; skills: string[]; rows: Row[]; hero: boolean };

const ROWS: Row[] = ["vocal", "dance", "rap"];
const INCIDENT: Record<Row, SpecialKind> = { vocal: "micFeedback", dance: "smokeMachine", rap: "powerCut" };
const other = (s: Side): Side => (s === "A" ? "B" : "A");

function skillsOf(card: Card): string[] {
  if (card.kind === "special") return [SPECIAL_TEXT[card.special]];
  if (card.standIn) return ["Stand-in: strength 0 and immune to effects; goes back to the discard as a Stand-in card when the game ends"];
  return [card.hero ? "Hero: immune to every effect (incidents, Fanchant, Dispatch, aura)" : "", ...card.abilities.map((a) => ABILITY_TEXT[a]),
    card.rows.length > 1 ? "All-rounder: can be played in Vocal or Dance" : ""].filter(Boolean);
}

function whyOnBoard(s: GameState, side: Side, row: Row, i: number): string[] {
  const cards = s.sides[side].board[row];
  const c = cards[i]!;
  if (c.hero) return [];
  const why: string[] = [];
  if (s.incidents.includes(row)) {
    const half = s.sides[side].leader.ability === "halfIncidents" && s.sides[other(side)].leader.ability !== "cancelLeader";
    why.push(`${SPECIAL_NAMES[INCIDENT[row]]} on the ${ROW_NAMES[row]} row: ${half ? "her strength is halved (leader skill)" : "every non-Hero idol drops to 1"}. A Sound check clears it.`);
  }
  const mates = c.group && c.abilities.includes("chemistry") ? cards.filter((o) => o.group === c.group && o.abilities.includes("chemistry")).length : 1;
  if (mates > 1) why.push(`Chemistry ×${mates}: ${mates} ${c.group} idols in this row`);
  const auras = cards.filter((o) => o !== c && o.abilities.includes("leaderAura")).length;
  if (auras) why.push(`+${auras} aura from ${cards.filter((o) => o !== c && o.abilities.includes("leaderAura")).map((o) => o.name).join(", ")}`);
  if (s.sides[side].horns[row]) why.push("Fanchant ×2: this row is doubled");
  return why;
}

export function cardFacts(s: GameState, cardId: string, you: Side): CardFacts {
  for (const owner of [you, other(you)]) {
    const sd = s.sides[owner];
    for (const row of ROWS) {
      const i = sd.board[row].findIndex((c) => c.id === cardId);
      if (i < 0) continue;
      const card = sd.board[row][i]!;
      return { card, where: "board", owner, base: card.strength, now: rowStrengths(s, owner, row)[i]!, why: whyOnBoard(s, owner, row, i), skills: skillsOf(card), rows: [row], hero: card.hero && !card.standIn };
    }
    const zones: [Where, Card[]][] = [["hand", sd.hand], ["discard", sd.discard], ["deck", sd.deck], ["stage", sd.field]];
    for (const [where, cards] of zones) {
      const card = cards.find((c) => c.id === cardId);
      if (!card) continue;
      const unit = card.kind === "unit" ? card : null;
      return { card, where, owner, base: unit?.strength ?? null, now: unit?.strength ?? null, why: [], skills: skillsOf(card), rows: unit?.rows ?? [], hero: !!unit?.hero && !unit.standIn };
    }
  }
  throw new Error(`no card ${cardId}`);
}

export function leaderFacts(s: GameState, side: Side) {
  const sd = s.sides[side];
  const cancelled = sd.leader.ability !== "cancelLeader" && s.sides[other(side)].leader.ability === "cancelLeader";
  const state = cancelled ? "Cancelled" : LEADER_PASSIVE.has(sd.leader.ability) ? "Always on" : sd.leaderUsed ? "Used" : "Ready";
  return { leader: sd.leader, text: LEADER_TEXT[sd.leader.ability], state };
}
