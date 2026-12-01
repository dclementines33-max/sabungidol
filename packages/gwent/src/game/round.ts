// Round end: who won the game, the tie rule (spec §6.1.5), boards to discard, series end or next round.
import { matchRng, seriesState } from "@sabung/engine";
import type { GameState, Side } from "../types";
import { keptUnit, onGameStart, onRoundWon } from "../effects/factions";
import { scoreOf } from "./score";
import { draw, log, ROWS } from "./state";

function tieWinner(s: GameState): Side {
  const sm = (["A", "B"] as Side[]).filter((side) => s.sides[side].faction === "sm");
  if (sm.length === 1) {
    log(s, { kind: "tieSM", side: sm[0] });
    return sm[0];
  }
  const winner: Side = matchRng(s.seed, "tie", s.round).next() < 0.5 ? "A" : "B";
  log(s, { kind: "tieFlip", side: winner });
  return winner;
}

function clearBoards(s: GameState) {
  for (const side of ["A", "B"] as Side[]) {
    const sd = s.sides[side];
    const keep = keptUnit(s, side);
    for (const row of ROWS) {
      for (const c of sd.board[row].filter((x) => x !== keep)) sd.discard.push(c.standIn ? { kind: "special", id: c.id, special: "standIn" } : c);
      sd.board[row] = sd.board[row].filter((x) => x === keep);
      sd.horns[row] = false;
    }
    sd.discard.push(...sd.field);
    sd.field = [];
  }
  s.incidents = [];
}

export function endRound(s: GameState) {
  const { A, B } = scoreOf(s);
  s.roundScores.push({ A: A.total, B: B.total });
  const winner: Side = A.total === B.total ? tieWinner(s) : A.total > B.total ? "A" : "B";
  s.games.push(winner);
  log(s, { kind: "gameWon", side: winner, detail: { A: A.total, B: B.total, rows: { A, B } } }); // rows: for the Game won screen
  onRoundWon(s, winner);
  clearBoards(s);
  const { result } = seriesState(s.bestOf, s.games);
  if (result) {
    s.result = result;
    s.phase = "over";
    log(s, { kind: "seriesOver", detail: { result } });
    return;
  }
  s.round++;
  s.sides.A.passed = s.sides.B.passed = false;
  s.turn = winner;
  // Rule change (user, 2026-12-01): each new game both sides draw 1, so long series do not end in empty 0–0 games.
  for (const side of ["A", "B"] as Side[]) log(s, { kind: "gameDraw", side, detail: { gained: draw(s, side, 1).map((c) => c.id) } });
  onGameStart(s);
}
