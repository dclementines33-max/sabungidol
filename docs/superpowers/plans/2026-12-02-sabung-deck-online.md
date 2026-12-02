# Sabung Deck Online Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A separate site where two friends play a Sabung Deck series online through a room link.

**Architecture:** New workspace app `apps/deck`: pure room rules (`src/server/`) driven by a Cloudflare Durable Object
per room that holds the `GameState` and sends each seat a redacted view over a WebSocket; a Vite + React client that
reuses the approved Gwent board from `apps/web` with an online session hook; photos baked from `seed/idols.json`.

**Tech Stack:** TypeScript, `@sabung/gwent` (engine), `@sabung/ui`, React 19, Vite 8 + Tailwind 4, Cloudflare Workers +
SQLite Durable Objects (wrangler 4), Vitest 5, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-02-sabung-deck-online-design.md`

## Global Constraints
- Sabung Idol's behaviour does not change; the only `apps/web` edit is the optional `useSession` prop (Task 5).
- Engine (`packages/gwent`) unchanged. The server is the only place that calls `apply` for real.
- Room code: 6 letters; link `/r/<CODE>`; seat A = host, B = guest, a third token = "Room full"; idle 24 h → deleted.
- Best of 3 / 4 / 5 / 7, default 3; `allowDraw = bestOf === 4`; deck = `buildAiDeck(pool, faction, "expert", \`${seed}|${seat}\`)` with the chosen leader.
- Photos only from `seed/idols.json`, matched by name + group; no match → placeholder.
- Files ≤ 300 lines, one job per file (project rule). No `xl:` classes (no such breakpoint).
- New screens (Home, Room, waiting states) are built only after the user approves their mockup (design-brief).
- Deploy only on the user's word.

## Review Focus
- Two tabs of the same browser on one room (same token) → both show the same seat and both get updates.
- The same action sent twice (double click, resend after reconnect) → the second is refused, state unchanged.
- Host refreshes during the faction pick → his pick and Best of are still there.
- A player opens the link after the series ended → sees the result and can start a rematch.
- A wrong or expired code → "Room not found", never a blank page.

---

### Task 1: Room rules (pure) + app scaffold

**Files:**
- Create: `apps/deck/package.json` (`@sabung/deck`; deps `@sabung/gwent`, `@sabung/engine`, `@sabung/ui`, react, react-dom; dev: vite, @vitejs/plugin-react, @tailwindcss/vite, tailwindcss, wrangler, @cloudflare/workers-types, vitest, @playwright/test; scripts test/typecheck/dev/build/deploy), `apps/deck/tsconfig.json` (copy apps/web's options)
- Create: `apps/deck/src/shared/pool.ts`, `apps/deck/src/shared/protocol.ts`, `apps/deck/src/server/room.ts`
- Test: `apps/deck/src/server/room.test.ts`

**Interfaces:**
- Produces:
  - `POOL: CardPool` = `buildCardPool(fixtureIdols)` (import `packages/gwent/src/cards/fixtureIdols.json` via relative path).
  - `type Seat = "A" | "B"`; `type Pick = { faction: Faction; leaderId: string }`
  - `type Room = { code: string; tokens: Partial<Record<Seat, string>>; names: Partial<Record<Seat, string>>; bestOf: BestOf; picks: Partial<Record<Seat, Pick>>; game: GameState | null; touched: number }`
  - `newRoom(code: string, now: number): Room`
  - `takeSeat(r: Room, token: string, name: string): { room: Room; seat: Seat } | "full"`
  - `setBestOf(r: Room, seat: Seat, bestOf: BestOf): Room | string` (host only, before the game)
  - `pickSide(r: Room, seat: Seat, pick: Pick, seed: string): Room | string` (starts the series when both picked)
  - `act(r: Room, seat: Seat, action: Action): Room | string` (`string` = refusal text)
  - `rematch(r: Room): Room` (clears picks and game, keeps seats/bestOf)
  - protocol: client→server `{ t: "hello"; token; name } | { t: "bestOf"; bestOf } | { t: "pick"; pick } | { t: "act"; action } | { t: "rematch" }`; server→client `{ t: "room"; seat; names; bestOf; picked: Seat[]; yourPick?: Pick; game: GameState | null } | { t: "error"; text }`

- [ ] **Step 1: Write the failing tests** (`room.test.ts`)
  - `takeSeat`: first token → A, second → B, third → `"full"`, first token again → A (rejoin keeps name).
  - `setBestOf`: B gets an error string; A sets 5; after the game starts → error.
  - `pickSide`: a leader of another faction → error; after A and B pick, `game` is set, `game.bestOf === r.bestOf`, `game.sides.A.leader.id === pickA.leaderId`, `game.sides.A.faction === pickA.faction`; Bo4 → `allowDraw` true.
  - `act`: an action whose `side` ≠ seat → error; an illegal play → error, room unchanged; a legal mulligan applied → `game.log.length` grows; the same mulligan sent again → error, state unchanged (Review Focus 2).
  - `rematch`: picks and game cleared, tokens and bestOf kept.
- [ ] **Step 2: Run** `pnpm --filter @sabung/deck test` → FAIL (module missing).
- [ ] **Step 3: Implement** pool, protocol, room. `act` = `problemOf(game, action)` then `apply`; return the message on refusal. Rooms are values (no mutation).
- [ ] **Step 4: Run** `pnpm install && pnpm --filter @sabung/deck test` → PASS; `pnpm --filter @sabung/deck typecheck` → clean.
- [ ] **Step 5: Commit** `feat(deck): room rules for online Sabung Deck`

### Task 2: What each seat may see

**Files:**
- Create: `apps/deck/src/server/viewFor.ts`; Test: `apps/deck/src/server/viewFor.test.ts`

**Interfaces:**
- Consumes: `Seat` (Task 1).
- Produces: `viewFor(s: GameState, seat: Seat): GameState`; `HIDDEN_PREFIX = "hidden:"`.

- [ ] **Step 1: Failing tests**
  - Rival hand and deck: same lengths, every card id starts with `hidden:`, kind `"unit"`, strength 0, `idolId ""`; own hand/deck untouched; boards, discards, leaders, field identical.
  - A log event with `cardId` of a card in the rival's hand/deck → `cardId` removed; other events unchanged.
  - Peek: after a `peek` event by `seat` with `detail.seen = [x, y]`, those two stay real in the rival hand (latest peek only).
  - `legalActions(viewFor(s, "A"), "A")` deep-equals `legalActions(s, "A")` on a seeded mid-game state (from `testGame` helpers).
- [ ] **Step 2: Run** → FAIL. **Step 3:** implement (pure, no mutation). **Step 4:** run → PASS.
- [ ] **Step 5: Commit** `feat(deck): per-seat view hides the rival hand and deck`

### Task 3: Worker + Room Durable Object

**Files:**
- Create: `apps/deck/wrangler.jsonc` (name `sabung-deck`; `main: src/worker/index.ts`; assets `dist`, SPA fallback, `run_worker_first: ["/api/*"]`; `durable_objects.bindings [{ name: "ROOMS", class_name: "RoomObject" }]`; `migrations [{ tag: "v1", new_sqlite_classes: ["RoomObject"] }]`)
- Create: `apps/deck/src/worker/index.ts`, `apps/deck/src/worker/RoomObject.ts`
- Test: `apps/deck/scripts/smoke.mjs` (Node 22 global `WebSocket`)

**Interfaces:**
- Consumes: Task 1 room functions + protocol, Task 2 `viewFor`.
- Produces: `POST /api/rooms` → `{ code }`; `GET /api/rooms/<CODE>/ws` (WebSocket) → protocol messages; unknown code → HTTP 404 `{ error: "Room not found" }`.

- [ ] **Step 1:** `index.ts`: code = 6 random letters from `ABCDEFGHJKLMNPQRSTUVWXYZ`; `idFromName(code)`; create calls the object's `init`. `RoomObject`: Hibernation WebSocket API (`ctx.acceptWebSocket`, attachment = `{ seat }`), room JSON in `ctx.storage`, on every change send `{ t: "room", … game: viewFor(game, seat) }` to each socket of that seat; `setAlarm(now + 24 h)` on each message, `alarm()` deletes storage. Seed = `crypto.randomUUID()`.
- [ ] **Step 2: Run** `pnpm --filter @sabung/deck exec wrangler dev --port 8790` in the background, then `node apps/deck/scripts/smoke.mjs http://localhost:8790` — it creates a room, opens two sockets (hello A/B), picks hybe/sm with the first leader of each faction from `POOL`, checks both receive `game` with the rival hand hidden, sends B's action as A → `error`, opens a third token → `error` "Room full", reconnects A's token → same seat. Expected: prints `smoke ok`.
- [ ] **Step 3: Commit** `feat(deck): worker and room durable object`

### Task 4: Card photos from the seed

**Files:**
- Create: `apps/deck/scripts/buildPhotos.mjs` (writes `apps/deck/public/photos/<idolId>.webp` + `apps/deck/src/client/photoIds.json`)
- Create: `apps/deck/src/client/idolSource.ts`; Test: `apps/deck/src/client/idolSource.test.ts`
- Modify: `apps/deck/package.json` (`"prebuild"` / `"predev"`: `node scripts/buildPhotos.mjs`); `.gitignore` `apps/deck/public/photos/`

**Interfaces:**
- Produces: `deckIdolSource: IdolSource` (`@sabung/ui`): `idol(id)` from the fixture (name, groupName, rating), `photo(id)` = `/photos/<id>.webp` when the id is in `photoIds.json`, else `undefined`.

- [ ] **Step 1: Failing test:** a matched idol (Jang Wonyoung) → `/photos/<id>.webp`; an unmatched fixture idol → `undefined`; unknown id → `idol()` undefined.
- [ ] **Step 2:** run → FAIL. **Step 3:** implement; the script decodes `photoUrl` base64 and prints `photos: 235 of 287`. **Step 4:** run script + test → PASS.
- [ ] **Step 5: Commit** `feat(deck): card photos baked from the seed`

### Task 5: Online session hook + injectable board session

**Files:**
- Modify: `apps/web/src/components/gwent/GwentStage.tsx` (StageProps `useSession?`), `apps/web/src/gwent/session.ts` (export `type GwentSession = ReturnType<typeof useGwentSession>`)
- Create: `apps/deck/src/client/useOnlineSession.ts`; Test: `apps/deck/src/client/useOnlineSession.test.ts`

**Interfaces:**
- Produces: `useOnlineSession(socket: RoomSocket, view: GameState, you: Side): GwentSession` (`thinking` = waiting for the friend); `type RoomSocket = { send(m: ClientMsg): void }`. GwentStage: `useSession?: (p: { start; you; level; onAction?; thinkMs? }) => GwentSession`, default `useGwentSession`.

- [ ] **Step 1: Failing test:** `act(a)` sends `{ t: "act", action: a }` and does not change state locally; a new `view` prop replaces the state and clears the selection; `yourMove` follows `actorOf(view, you)`; `legal` comes from `legalActions(view, you)`.
- [ ] **Step 2:** run → FAIL. **Step 3:** implement; GwentStage calls `(useSession ?? useGwentSession)(…)` once, unconditionally. **Step 4:** run deck tests + `pnpm --filter @sabung/web exec vitest run src/components/gwent` → PASS (Sabung Idol board tests unchanged).
- [ ] **Step 5: Commit** `feat(deck): online session hook; GwentStage takes a session`

### Task 6: Mockup — Home, Room, waiting states (STOP for the user's OK)
- [ ] `design-brief` → `frontend-design`: `design/mockups/sabung-deck/Online.html` at 1920×1080 (+ one 375 px column): Home (create room / join with code), Room (copy link, both players, faction + leader pick, Best of, ready), waiting for friend / friend left / room not found. Brief: anti-grid, no boxed frames, grunge, real names and photos.
- [ ] Screenshot once, fix collisions, show the user, wait for his yes. Nothing in Task 7 starts before it.

### Task 7: Client screens (after the mockup is approved)
- `ui-consistency:finding-patterns` → `implementing` → `verifying`. Files: `apps/deck/index.html`, `vite.config.ts` (react, tailwind, alias `@web` → `../web/src`, dev proxy `/api` → 8790 with ws), `src/main.tsx`, `src/styles.css` (tailwind + `@sabung/ui/theme.css` + `@source` ui and web gwent), `src/pages/Home.tsx`, `src/pages/RoomPage.tsx`, `src/client/roomSocket.ts` (connect, auto-reconnect, token in localStorage `deck-token-<CODE>`), `<meta name="robots" content="noindex">`. Board = `GwentStage` with `useSession` from Task 5, names from the room, `level` unused label, Leave → back to the room. Tests: per-page unit tests for the waiting states and "Room not found".

### Task 8: e2e + deploy config
- `apps/deck/playwright.config.ts` (webServer = `wrangler dev` on the built site), `apps/deck/e2e/online.e2e.ts`: two browser contexts — create, join, pick, redraw both, play until one game is won, reload B mid-game and continue, Review Focus 1 (second tab same token) and 4 (late open shows result + rematch). Run only this file.
- Deploy: `pnpm --filter @sabung/deck build && pnpm --filter @sabung/deck exec wrangler deploy` — only when the user says deploy.
