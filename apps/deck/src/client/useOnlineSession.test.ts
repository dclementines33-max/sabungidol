// @vitest-environment jsdom
import { type Action, apply, type GameState, legalActions } from "@sabung/gwent";
import { act as run, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { newGame, noMulligan } from "../../../../packages/gwent/src/game/testGame";
import type { ClientMsg } from "../shared/protocol";
import { useOnlineSession } from "./useOnlineSession";

const socket = () => { const sent: ClientMsg[] = []; return { sent, send: (m: ClientMsg) => { sent.push(m); } }; };

describe("useOnlineSession", () => {
  it("sends a move instead of playing it locally", () => {
    const s = noMulligan(newGame({ seed: "on" }));
    const sock = socket();
    const { result } = renderHook(() => useOnlineSession(sock, s, s.turn));
    const move = result.current.legal[0] as Action;
    run(() => result.current.act(move));
    expect(sock.sent).toEqual([{ t: "act", action: move }]);
    expect(result.current.state).toBe(s);
  });

  it("follows the server's view and clears the selection when it changes", () => {
    const s = noMulligan(newGame({ seed: "on" }));
    const sock = socket();
    const { result, rerender } = renderHook(({ view }) => useOnlineSession(sock, view, s.turn), { initialProps: { view: s } });
    run(() => result.current.select(s.sides[s.turn].hand[0]!.id));
    expect(result.current.selected).not.toBeNull();
    const next = apply(s, { type: "pass", side: s.turn });
    rerender({ view: next });
    expect(result.current.state).toBe(next);
    expect(result.current.selected).toBeNull();
    expect(result.current.yourMove).toBe(false);
    expect(result.current.thinking).toBe(true);
  });

  it("lets both players redraw at the same time", () => {
    let s: GameState = newGame({ seed: "on" });
    if (s.phase === "chooseStarter") s = apply(s, legalActions(s, s.turn)[0]!);
    expect(s.phase).toBe("mulligan");
    for (const you of ["A", "B"] as const) {
      const { result } = renderHook(() => useOnlineSession(socket(), s, you));
      expect(result.current.yourMove).toBe(true);
      expect(result.current.legal).toEqual(legalActions(s, you));
    }
  });
});
