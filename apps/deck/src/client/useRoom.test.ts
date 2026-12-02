// @vitest-environment jsdom
// The room connection turns the server's "room full" / "not found" errors into those screens (the texts are shared with
// the server, so a translation cannot split them again).
import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ROOM_FULL, ROOM_NOT_FOUND } from "../shared/protocol";
import { useRoom } from "./useRoom";

class FakeSocket { static last: FakeSocket; onopen?: () => void; onmessage?: (e: { data: string }) => void; onclose?: () => void; readyState = 1; send() {} close() {} constructor() { FakeSocket.last = this; } }
afterEach(() => vi.unstubAllGlobals());

it.each([[ROOM_FULL, "full"], [ROOM_NOT_FOUND, "notFound"]])("server error %s shows the %s screen", async (text, status) => {
  vi.stubGlobal("fetch", vi.fn(async () => ({ status: 200 })));
  vi.stubGlobal("WebSocket", FakeSocket);
  const { result } = renderHook(() => useRoom("ABCDEF"));
  await act(async () => {});
  act(() => FakeSocket.last.onmessage!({ data: JSON.stringify({ t: "error", text }) }));
  expect(result.current.conn.status).toBe(status);
});
