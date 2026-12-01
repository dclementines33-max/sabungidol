// Special cards: stage incidents (W3 weather), Sound check (clear), Fanchant (horn), Dispatch (scorch), Stand-in (decoy).
// Every effect logs the card ids it touched (hit / gained / boosted / knockedOut / swapped) for Phase 3's photos.
import type { GameState, Row, Side, SpecialCard, SpecialKind, UnitCard } from "../types";
import { rowStrengths } from "../game/score";
import { log, ROWS, takeCard } from "../game/state";

export const INCIDENT_ROW: Partial<Record<SpecialKind, Row>> = { micFeedback: "vocal", smokeMachine: "dance", powerCut: "rap" };
const SIDES: Side[] = ["A", "B"];
const nonHeroesIn = (s: GameState, rows: Row[]) => rows.flatMap((row) => SIDES.flatMap((side) => s.sides[side].board[row].filter((c) => !c.hero).map((c) => c.id)));

// A unit Stand-in may swap: own, on the board, not a hero (Stand-ins are heroes while on the board).
export const swappable = (s: GameState, side: Side, id: string) => ROWS.some((row) => s.sides[side].board[row].some((c) => c.id === id && !c.hero));

export function playIncident(s: GameState, side: Side, card: SpecialCard) {
  const row = INCIDENT_ROW[card.special]!;
  if (!s.incidents.includes(row)) s.incidents = ROWS.filter((r) => r === row || s.incidents.includes(r));
  s.sides[side].field.push(card);
  log(s, { kind: "incident", side, cardId: card.id, detail: { row, hit: nonHeroesIn(s, [row]) } });
}

export function soundCheck(s: GameState, side: Side, cardId?: string) {
  log(s, { kind: "soundCheck", side, cardId, detail: { gained: nonHeroesIn(s, s.incidents) } });
  s.incidents = [];
}

export function playSpecial(s: GameState, side: Side, card: SpecialCard, row?: Row, targetId?: string): GameState {
  const sd = s.sides[side];
  switch (card.special) {
    case "micFeedback": case "smokeMachine": case "powerCut":
      playIncident(s, side, card);
      break;
    case "soundCheck":
      soundCheck(s, side, card.id);
      sd.discard.push(card);
      break;
    case "fanchant":
      sd.horns[row!] = true;
      sd.field.push(card);
      log(s, { kind: "fanchant", side, cardId: card.id, detail: { row, boosted: sd.board[row!].filter((c) => !c.hero).map((c) => c.id) } });
      break;
    case "dispatch": {
      const all = SIDES.flatMap((sideOf) => ROWS.flatMap((r) => {
        const str = rowStrengths(s, sideOf, r);
        return s.sides[sideOf].board[r].map((c, i) => ({ c, sideOf, r, v: str[i] })).filter((x) => !x.c.hero);
      }));
      const top = Math.max(...all.map((x) => x.v));
      const dead = all.filter((x) => x.v === top);
      for (const { c, sideOf, r } of dead) {
        s.sides[sideOf].board[r] = s.sides[sideOf].board[r].filter((o) => o !== c);
        s.sides[sideOf].discard.push(c);
      }
      sd.discard.push(card);
      log(s, { kind: "dispatch", side, cardId: card.id, detail: { knockedOut: dead.map((x) => x.c.id) } });
      break;
    }
    case "standIn": {
      const r = ROWS.find((x) => sd.board[x].some((c) => c.id === targetId))!;
      const swapped = takeCard(sd.board[r], targetId!);
      const standIn: UnitCard = { kind: "unit", id: card.id, idolId: "", name: "Stand-in", group: null, faction: "neutral", strength: 0, rows: [r], hero: true, abilities: [], standIn: true };
      sd.board[r].push(standIn);
      sd.hand.push(swapped);
      log(s, { kind: "standIn", side, cardId: card.id, detail: { swapped: swapped.id } });
      break;
    }
  }
  return s;
}

// Why a special cannot be played like this (null = fine).
export function specialProblem(s: GameState, side: Side, card: SpecialCard, row?: Row, targetId?: string): string | null {
  if (card.special === "fanchant") return !row ? "Pick a row: vocal or dance or rap" : s.sides[side].horns[row] ? "Only one Fanchant per row" : null;
  if (card.special === "standIn") return targetId && swappable(s, side, targetId) ? null : "Stand-in swaps one of your own non-hero units";
  return null;
}

// Every way to play a special: Fanchant per free row, Stand-in per unit it can swap, the rest once.
export function specialOptions(s: GameState, side: Side, card: SpecialCard): { row?: Row; targetId?: string }[] {
  if (card.special === "fanchant") return ROWS.map((row) => ({ row }));
  if (card.special === "standIn") return ROWS.flatMap((r) => s.sides[side].board[r].filter((c) => !c.hero).map((c) => ({ targetId: c.id })));
  return [{}];
}
