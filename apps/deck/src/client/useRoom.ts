// The live connection to one room: checks the room exists, opens its WebSocket, says hello with this browser's seat
// token (kept per room in localStorage, so a reload takes the same seat), and reconnects after a drop.
import { useCallback, useEffect, useRef, useState } from "react";
import { type ClientMsg, type ServerMsg, ROOM_FULL, ROOM_NOT_FOUND } from "../shared/protocol";

export type RoomConn = {
  status: "connecting" | "open" | "notFound" | "full";
  room?: Extract<ServerMsg, { t: "room" }>;
  error?: string;
};

const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode: a reload gets a new seat */ } };

export function tokenFor(code: string): string {
  const key = `deck-token-${code}`;
  const t = read(key) ?? crypto.randomUUID();
  write(key, t);
  return t;
}
export const savedName = () => read("deck-name") ?? "";
export const saveName = (n: string) => write("deck-name", n);

export function useRoom(code: string): { conn: RoomConn; send: (m: ClientMsg) => void } {
  const [conn, setConn] = useState<RoomConn>({ status: "connecting" });
  const sock = useRef<WebSocket | null>(null);

  useEffect(() => {
    let stop = false;
    let retry: ReturnType<typeof setTimeout>;
    const open = async () => {
      const probe = await fetch(`/api/rooms/${code}/ws`).catch(() => null);
      if (stop) return;
      if (probe?.status === 404) return setConn({ status: "notFound" });
      const ws = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/api/rooms/${code}/ws`);
      sock.current = ws;
      ws.onopen = () => ws.send(JSON.stringify({ t: "hello", token: tokenFor(code), name: savedName() } satisfies ClientMsg));
      ws.onmessage = (e) => {
        const m = JSON.parse(e.data) as ServerMsg;
        if (m.t === "room") setConn({ status: "open", room: m });
        else if (m.text === ROOM_FULL) { stop = true; setConn({ status: "full" }); }
        else if (m.text === ROOM_NOT_FOUND) { stop = true; setConn({ status: "notFound" }); }
        else setConn((c) => ({ ...c, error: m.text }));
      };
      ws.onclose = () => { if (!stop) { setConn((c) => (c.status === "open" ? { ...c, status: "connecting" } : c)); retry = setTimeout(open, 1500); } };
    };
    open();
    return () => { stop = true; clearTimeout(retry); sock.current?.close(); };
  }, [code]);

  const send = useCallback((m: ClientMsg) => {
    setConn((c) => ({ ...c, error: undefined }));
    if (sock.current?.readyState === WebSocket.OPEN) sock.current.send(JSON.stringify(m));
  }, []);
  return { conn, send };
}
