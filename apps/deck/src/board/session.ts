// The board's session shape (what GwentStage reads and calls) and who acts next. The room drives it online
// (client/useOnlineSession); tests drive it locally (testSession).
import type { Action, GameState, Side } from "@sabung/gwent";

export type GwentSession = {
  state: GameState; yourMove: boolean; thinking: boolean; legal: Action[]; options: Action[];
  selected: string | null; select: (id: string | null) => void; act: (a: Action) => void;
};

const other = (s: Side): Side => (s === "A" ? "B" : "A");

// Who acts next: the redraw is one turn each, otherwise the side whose turn it is.
export function actorOf(s: GameState, you: Side): Side | null {
  if (s.phase === "over") return null;
  if (s.phase === "mulligan") return s.sides[other(you)].mulliganDone ? you : other(you);
  return s.turn;
}
