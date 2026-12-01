// The 5 faction abilities (spec §6.3) and the passive leaders, hooked into series start and round end.
// SM's tie rule lives in game/round.ts with the tie flip.
import { seriesTarget } from "@sabung/engine";
import type { GameState, Side, UnitCard } from "../types";
import { boardUnits, draw, log, other, rand } from "../game/state";

const SIDES: Side[] = ["A", "B"];
const PASSIVE = ["extraCard", "halfIncidents", "cancelLeader"];

// Passive leaders count as used from the start; Karina cancels the rival's; Haewon draws 1; JYP picks the starter.
export function onSeriesStart(s: GameState) {
  for (const side of SIDES) if (PASSIVE.includes(s.sides[side].leader.ability)) s.sides[side].leaderUsed = true;
  for (const side of SIDES) {
    const rival = s.sides[other(side)];
    if (s.sides[side].leader.ability === "cancelLeader") {
      rival.leaderUsed = true;
      log(s, { kind: "cancelLeader", side });
    } else if (s.sides[side].leader.ability === "extraCard" && rival.leader.ability !== "cancelLeader") draw(s, side, 1);
  }
  const jyp = SIDES.filter((side) => s.sides[side].faction === "jyp");
  if (jyp.length === 1) {
    s.phase = "chooseStarter";
    s.turn = jyp[0];
  }
}

// HYBE (Northern Realms): draw 1 card after each game it wins.
export function onRoundWon(s: GameState, winner: Side) {
  if (s.sides[winner].faction === "hybe" && s.sides[winner].deck.length) log(s, { kind: "hybeDraw", side: winner, cardId: draw(s, winner, 1)[0].id });
}

// YG (Monsters): one random unit stays on the board after a game, at most 2 times per series (W3 has 2 round ends; user 2026-12-01).
export function keptUnit(s: GameState, side: Side): UnitCard | null {
  const units = boardUnits(s.sides[side]).filter((c) => !c.standIn);
  const used = s.log.filter((e) => e.kind === "ygKeep" && e.side === side).length;
  if (s.sides[side].faction !== "yg" || !units.length || used >= 2) return null;
  const keep = units[Math.floor(rand(s) * units.length)];
  log(s, { kind: "ygKeep", side, cardId: keep.id });
  return keep;
}

// The Idols (Skellige): at the start of the deciding game, 2 random non-hero units return from discard to the board, once.
export function onGameStart(s: GameState) {
  const target = seriesTarget(s.bestOf);
  if (!SIDES.some((side) => s.games.filter((g) => g === side).length === target - 1)) return;
  for (const side of SIDES) {
    const sd = s.sides[side];
    if (sd.faction !== "idols" || s.idolsFired[side]) continue;
    s.idolsFired[side] = true;
    const back: UnitCard[] = [];
    for (let i = 0; i < 2; i++) {
      const pool = sd.discard.filter((c): c is UnitCard => c.kind === "unit" && !c.hero);
      if (!pool.length) break;
      const pick = pool[Math.floor(rand(s) * pool.length)];
      sd.discard = sd.discard.filter((c) => c !== pick);
      sd.board[pick.rows[0]].push(pick);
      back.push(pick);
    }
    log(s, { kind: "idolsReturn", side, detail: { revived: back.map((c) => c.id) } });
  }
}
