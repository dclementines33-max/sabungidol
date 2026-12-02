// One room (Durable Object): keeps the Room value in storage, takes messages from its WebSockets, and sends each seat
// its own view after every change. Idle 24 h → deleted (alarm).
import { DurableObject } from "cloudflare:workers";
import { type ClientMsg, ROOM_FULL, ROOM_NOT_FOUND, type Seat, type ServerMsg } from "../shared/protocol";
import { act, newRoom, pickSide, rematch, type Room, setBestOf, takeSeat } from "../server/room";
import { viewFor } from "../server/viewFor";

const DAY = 24 * 60 * 60 * 1000;
type Tag = { seat?: Seat };

export class RoomObject extends DurableObject {
  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname === "/init") {
      await this.save(newRoom(url.searchParams.get("code") ?? "", Date.now()));
      return new Response("ok");
    }
    if (!(await this.load())) return Response.json({ error: "Room not found" }, { status: 404 });
    if (req.headers.get("Upgrade") !== "websocket") return Response.json({ ok: true }); // the page checks the room exists first
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server!);
    server!.serializeAttachment({} satisfies Tag);
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    const room = await this.load();
    if (!room) return this.send(ws, { t: "error", text: ROOM_NOT_FOUND });
    let msg: ClientMsg;
    try { msg = JSON.parse(String(raw)); } catch { return this.send(ws, { t: "error", text: "Pesan tidak valid" }); }
    const seat = (ws.deserializeAttachment() as Tag).seat;
    let next: Room | string;
    if (msg.t === "hello") {
      const got = takeSeat(room, String(msg.token ?? ""), String(msg.name ?? "").slice(0, 24));
      if (got === "full") return this.send(ws, { t: "error", text: ROOM_FULL });
      ws.serializeAttachment({ seat: got.seat } satisfies Tag);
      next = got.room;
    } else if (!seat) return this.send(ws, { t: "error", text: "Sapa dulu" });
    else if (msg.t === "bestOf") next = setBestOf(room, seat, msg.bestOf);
    else if (msg.t === "pick") next = pickSide(room, seat, msg.pick, crypto.randomUUID());
    else if (msg.t === "act") { try { next = act(room, seat, msg.action); } catch { next = "Langkah tidak valid"; } } // a malformed action must not break the room
    else if (msg.t === "rematch") next = room.game?.phase === "over" ? rematch(room) : "Seri belum selesai";
    else next = "Pesan tidak dikenal";
    if (typeof next === "string") return this.send(ws, { t: "error", text: next });
    await this.save(next);
    this.broadcast(next);
  }

  async webSocketClose(ws: WebSocket) {
    try { ws.serializeAttachment({} satisfies Tag); } catch { /* already gone */ } // a closed socket no longer counts as online
    const room = await this.load();
    if (room) this.broadcast(room);
  }

  async alarm() { await this.ctx.storage.deleteAll(); }

  private load = () => this.ctx.storage.get<Room>("room");
  private async save(r: Room) {
    await this.ctx.storage.put("room", { ...r, touched: Date.now() });
    await this.ctx.storage.setAlarm(Date.now() + DAY);
  }
  private send(ws: WebSocket, m: ServerMsg) { ws.send(JSON.stringify(m)); }
  private broadcast(r: Room) {
    const sockets = this.ctx.getWebSockets();
    const online = [...new Set(sockets.map((ws) => (ws.deserializeAttachment() as Tag).seat).filter((s): s is Seat => !!s))].sort();
    for (const ws of sockets) {
      const seat = (ws.deserializeAttachment() as Tag).seat;
      if (!seat) continue;
      this.send(ws, { t: "room", seat, names: r.names, bestOf: r.bestOf, picked: (["A", "B"] as const).filter((s) => r.picks[s]), online, yourPick: r.picks[seat], game: r.game && viewFor(r.game, seat) });
    }
  }
}
