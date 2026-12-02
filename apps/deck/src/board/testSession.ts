// Tests only: the board driven locally, your moves applied here, the rival never moves (a room would send its moves).
import { type Action, apply, type GameState, legalActions, type Side } from "@sabung/gwent";
import { useMemo, useState } from "react";
import { actorOf, type GwentSession } from "./session";

export function useLocalSession({ start, you }: { start: GameState; you: Side }): GwentSession {
  const [state, setState] = useState(start);
  const [selected, select] = useState<string | null>(null);
  const yourMove = actorOf(state, you) === you;
  const legal = useMemo(() => (yourMove ? legalActions(state, you) : []), [state, you, yourMove]);
  const options = legal.filter((a) => a.type === "play" && a.cardId === selected);
  const act = (a: Action) => { setState(apply(state, a)); select(null); };
  return { state, yourMove, thinking: !yourMove && state.phase !== "over", legal, options, selected, select, act };
}
