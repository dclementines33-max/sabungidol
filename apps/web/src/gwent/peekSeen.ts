// Which rival cards your "Look at 3 of the rival's cards" leader showed (part A): the ids in your newest peek entry that
// are still in the rival hand (a played or discarded one is no longer a secret worth marking).
import type { GameState, Side } from "@sabung/gwent";

export function peekIndex(state: GameState, you: Side): number {
  for (let i = state.log.length - 1; i >= 0; i--) if (state.log[i]!.kind === "peek" && state.log[i]!.side === you) return i;
  return -1;
}

export function peekSeen(state: GameState, you: Side): string[] {
  const hand = new Set(state.sides[you === "A" ? "B" : "A"].hand.map((c) => c.id));
  return ((state.log[peekIndex(state, you)]?.detail?.seen as string[] | undefined) ?? []).filter((id) => hand.has(id));
}
