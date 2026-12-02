// Smoke test of a running room server (Task 3): `node scripts/smoke.mjs http://localhost:8790`. Prints "smoke ok".
import assert from "node:assert/strict";

const base = process.argv[2] ?? "http://localhost:8790";
const ws = base.replace(/^http/, "ws");

function open(code, token, name) {
  const sock = new WebSocket(`${ws}/api/rooms/${code}/ws`);
  const inbox = [];
  const waiters = [];
  sock.addEventListener("message", (e) => { const m = JSON.parse(e.data); const w = waiters.findIndex((x) => x.test(m)); if (w >= 0) waiters.splice(w, 1)[0].resolve(m); else inbox.push(m); });
  const next = (test = () => true) => new Promise((resolve, reject) => {
    const i = inbox.findIndex(test);
    if (i >= 0) return resolve(inbox.splice(i, 1)[0]);
    waiters.push({ test, resolve });
    setTimeout(() => reject(new Error(`timeout waiting in ${name}`)), 5000);
  });
  const ready = new Promise((r) => sock.addEventListener("open", r));
  return { send: async (m) => { await ready; sock.send(JSON.stringify(m)); }, next, close: () => sock.close(), hello: async () => { await ready; sock.send(JSON.stringify({ t: "hello", token, name })); } };
}

assert.equal((await fetch(`${base}/api/rooms/ZZZZZZ/ws`)).status, 404, "unknown room → 404");
const { code } = await (await fetch(`${base}/api/rooms`, { method: "POST" })).json();
assert.match(code, /^[A-Z]{6}$/);

const a = open(code, "tok-a", "Dani");
await a.hello();
assert.equal((await a.next((m) => m.t === "room")).seat, "A");
const b = open(code, "tok-b", "Rio");
await b.hello();
assert.equal((await b.next((m) => m.t === "room")).seat, "B");

const c = open(code, "tok-c", "Eve");
await c.hello();
assert.equal((await c.next()).text, "Room penuh");
c.close();

const leaders = await (await fetch(`${base}/api/leaders`)).json();
await a.send({ t: "pick", pick: { faction: "hybe", leaderId: leaders.hybe[0] } });
await b.send({ t: "pick", pick: { faction: "sm", leaderId: leaders.sm[0] } });
const seen = await a.next((m) => m.t === "room" && m.game);
await b.next((m) => m.t === "room" && m.game);
assert.ok(seen.game.sides.B.hand.every((card) => card.id.startsWith("hidden:")), "rival hand hidden");
assert.ok(seen.game.sides.A.hand.every((card) => !card.id.startsWith("hidden:")), "own hand visible");

await a.send({ t: "act", action: { type: "pass", side: "B" } });
assert.equal((await a.next((m) => m.t === "error")).text, "Bukan kartu kamu");

const again = open(code, "tok-a", "");
await again.hello();
const back = await again.next((m) => m.t === "room");
assert.equal(back.seat, "A");
assert.ok(back.game, "rejoin sees the series");

for (const s of [a, b, again]) s.close();
console.log("smoke ok");
process.exit(0);
