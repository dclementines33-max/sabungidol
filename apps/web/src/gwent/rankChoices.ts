// The ways to play the selected card, best first (part A, mockup CareerA.html frame 1): each is applied to a copy and
// scored by how much it moves the gap your way (your gain plus the rival's loss). Sort is stable: ties keep the engine's order.
import { type Action, apply, type GameState, scoreOf, type Side } from "@sabung/gwent";

export type Ranked = { action: Action; gain: number; you: number; rival: number };

export function rankChoices(state: GameState, choices: Action[], you: Side): Ranked[] {
  const them: Side = you === "A" ? "B" : "A";
  const before = scoreOf(state);
  const gap = before[you].total - before[them].total;
  return choices
    .map((action) => {
      const after = scoreOf(apply(state, action));
      return { action, gain: after[you].total - after[them].total - gap, you: after[you].total, rival: after[them].total };
    })
    .sort((a, b) => b.gain - a.gain);
}

export const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");
