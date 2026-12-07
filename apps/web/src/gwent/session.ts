// One Sabung Deck series on the board (spec §6.6, §7): your actions go through `act`, the AI answers after a think delay
// (0.8–1.6 s, seeded by the game, so the same game plays the same), and every applied action is reported to `onAction`
// (Career saves the live series there). `options` = the legal ways to play the selected card (rows, targets).
import { type Action, type AiLevel, aiAction, apply, type GameState, legalActions, type Side } from "@sabung/gwent";
import { matchRng } from "@sabung/engine";
import { useEffect, useMemo, useRef, useState } from "react";

const other = (s: Side): Side => (s === "A" ? "B" : "A");

// Who acts next: the redraw is one turn each (the AI redraws on its own), otherwise the side whose turn it is.
export function actorOf(s: GameState, you: Side): Side | null {
  if (s.phase === "over") return null;
  if (s.phase === "mulligan") return s.sides[other(you)].mulliganDone ? you : other(you);
  return s.turn;
}

export type GwentSession = ReturnType<typeof useGwentSession>;

export function useGwentSession({ start, you, level = "standard", thinkMs = [800, 1600], onAction }: {
  start: GameState; you: Side; level?: AiLevel; thinkMs?: [number, number]; onAction?: (s: GameState) => void;
}) {
  const [state, setState] = useState(start);
  const [selected, select] = useState<string | null>(null);
  const report = useRef(onAction);
  report.current = onAction;

  const actor = actorOf(state, you);
  const yourMove = actor === you;
  const legal = useMemo(() => (yourMove ? legalActions(state, you) : []), [state, you, yourMove]);
  const options = useMemo(() => legal.filter((a) => a.type === "play" && a.cardId === selected), [legal, selected]);

  const act = (action: Action) => {
    const next = apply(state, action);
    setState(next);
    select(null);
    report.current?.(next);
  };

  useEffect(() => {
    if (!actor || actor === you) return;
    const r = matchRng(state.seed, "think", state.log.length).next();
    const timer = setTimeout(() => {
      const next = apply(state, aiAction(state, actor, level));
      setState(next);
      report.current?.(next);
    }, thinkMs[0] + r * (thinkMs[1] - thinkMs[0]));
    return () => clearTimeout(timer);
  }, [state]); // eslint-disable-line react-hooks/exhaustive-deps

  return { state, yourMove, thinking: !!actor && !yourMove, legal, selected, select, options, act };
}
