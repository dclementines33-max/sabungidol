// The Worker: create a room, open a room's WebSocket, list leaders per faction; everything else is the built site.
import { FACTIONS } from "@sabung/gwent";
import { POOL } from "../shared/pool";
export { RoomObject } from "./RoomObject";

type Env = { ROOMS: DurableObjectNamespace; ASSETS: Fetcher };
const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => LETTERS[n % LETTERS.length]).join("");
const room = (env: Env, code: string) => env.ROOMS.get(env.ROOMS.idFromName(code));

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname === "/api/rooms" && req.method === "POST") {
      const code = newCode();
      await room(env, code).fetch(`https://room/init?code=${code}`, { method: "POST" });
      return Response.json({ code });
    }
    const ws = url.pathname.match(/^\/api\/rooms\/([A-Z]{6})\/ws$/);
    if (ws) return room(env, ws[1]!).fetch(req);
    if (url.pathname === "/api/leaders") return Response.json(Object.fromEntries(FACTIONS.map((f) => [f, POOL.leaders.filter((l) => l.faction === f).map((l) => l.id)])));
    if (url.pathname.startsWith("/api/")) return Response.json({ error: "Not found" }, { status: 404 });
    return env.ASSETS.fetch(req);
  },
};
