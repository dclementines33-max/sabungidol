// @vitest-environment jsdom
import { IdolSourceProvider } from "@sabung/ui";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { deckIdolSource } from "../client/idolSource";
import type { RoomConn } from "../client/useRoom";
import { newRoom, pickSide, type Room, takeSeat } from "../server/room";
import { viewFor } from "../server/viewFor";
import { POOL } from "../shared/pool";
import type { ServerMsg } from "../shared/protocol";
import { RoomView } from "./RoomView";

type RoomMsg = Extract<ServerMsg, { t: "room" }>;
const room = (o: Partial<RoomMsg> = {}): RoomMsg => ({ t: "room", seat: "A", names: { A: "Dani" }, bestOf: 3, picked: [], online: ["A"], game: null, ...o });
const show = (conn: RoomConn, send = vi.fn()) => {
  render(<IdolSourceProvider source={deckIdolSource}><RoomView code="KXRMTA" conn={conn} send={send} /></IdolSourceProvider>);
  return send;
};
afterEach(cleanup);

describe("RoomView", () => {
  it("says the room is not found and offers a new one", () => {
    show({ status: "notFound" });
    expect(screen.getByRole("heading", { name: /room not found/i })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Make a new room" }).getAttribute("href")).toBe("/");
  });

  it("tells the host to wait for the friend and offers the link", () => {
    show({ status: "open", room: room() });
    expect(screen.getByText(/waiting for your friend/i)).toBeTruthy();
    expect(screen.getAllByRole("button", { name: "Copy link" }).length).toBeGreaterThan(0);
  });

  it("locks in the picked faction and leader", () => {
    const send = show({ status: "open", room: room({ names: { A: "Dani", B: "Rio" }, online: ["A", "B"] }) });
    fireEvent.click(screen.getByRole("button", { name: "SM" }));
    const leader = POOL.leaders.filter((l) => l.faction === "sm")[1]!;
    fireEvent.click(screen.getByRole("button", { name: new RegExp(leader.name) }));
    fireEvent.click(screen.getByRole("button", { name: "Lock in" }));
    expect(send).toHaveBeenCalledWith({ t: "pick", pick: { faction: "sm", leaderId: leader.id } });
  });

  it("lets only the host change Best of", () => {
    const send = show({ status: "open", room: room({ seat: "B", names: { A: "Dani", B: "Rio" }, online: ["A", "B"] }) });
    const five = screen.getByRole("button", { name: "Best of 5" }) as HTMLButtonElement;
    expect(five.disabled).toBe(true);
    cleanup();
    const host = show({ status: "open", room: room({ names: { A: "Dani", B: "Rio" } }) });
    fireEvent.click(screen.getByRole("button", { name: "Best of 5" }));
    expect(host).toHaveBeenCalledWith({ t: "bestOf", bestOf: 5 });
  });

  it("opens the board once the series has started, and says when the friend dropped out", () => {
    let r = (takeSeat(newRoom("KXRMTA", 0), "a", "Dani") as { room: Room }).room;
    r = (takeSeat(r, "b", "Rio") as { room: Room }).room;
    const lead = (f: string) => POOL.leaders.find((l) => l.faction === f)!.id;
    r = pickSide(pickSide(r, "A", { faction: "hybe", leaderId: lead("hybe") }, "rv") as Room, "B", { faction: "sm", leaderId: lead("sm") }, "rv") as Room;
    const game = viewFor(r.game!, "A");
    show({ status: "open", room: room({ names: { A: "Dani", B: "Rio" }, picked: ["A", "B"], online: ["A"], game }) });
    expect(screen.getByRole("region", { name: "Gelanggang" })).toBeTruthy();
    expect(screen.getByText(/rio dropped out/i)).toBeTruthy();
  });
});
