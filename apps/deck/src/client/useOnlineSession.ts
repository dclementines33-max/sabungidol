// The board's session (same shape as apps/web useGwentSession) for an online room: the server's view is the state, a
// move is sent, never applied here. Unlike vs the AI, both players redraw at the same time.
import { type Action, type GameState, legalActions, type Side } from "@sabung/gwent";
import { useEffect, useMemo, useState } from "react";
import type { GwentSession } from "@web/gwent/session";
import { actorOf } from "@web/gwent/session";
import type { ClientMsg } from "../shared/protocol";

export type RoomSocket = { send(m: ClientMsg): void };

export function useOnlineSession(socket: RoomSocket, view: GameState, you: Side): GwentSession {
  const [selected, select] = useState<string | null>(null);
  useEffect(() => select(null), [view]);
  const yourMove = view.phase === "mulligan" ? !view.sides[you].mulliganDone : actorOf(view, you) === you;
  const legal = useMemo(() => (yourMove ? legalActions(view, you) : []), [view, you, yourMove]);
  const options = useMemo(() => legal.filter((a) => a.type === "play" && a.cardId === selected), [legal, selected]);
  const act = (action: Action) => { socket.send({ t: "act", action }); select(null); };
  return { state: view, yourMove, thinking: view.phase !== "over" && !yourMove, legal, selected, select, options, act };
}
