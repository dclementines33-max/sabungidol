# Sabung Deck Phase 2 — Career world Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A separate Career world (its own database) that starts as a copy of the current Sabung setup, holds the
player's idol, leaves her matches pending for Gwent, and saves Gwent results — with every existing panel working on it.

**Architecture:** The app already reaches its database only through `engine()` (one Worker per database). Phase 2 makes
the database name come from the chosen world (`sabung-idol` or `sabung-career`, remembered per browser, switch =
reload). A career starts by reading the "base" backup tables from the normal database and importing them into the
empty career database (same ids, so photo files are read from the normal photo folder, never copied). Two new tables
hold the career row (player idol, decks, live series) and per-round Gwent scores. No game UI: a `/dev/career` check
page drives the gate; Phase 3 builds the real screens on these APIs.

**Tech Stack:** TypeScript 7, React 19 / TanStack Start, Drizzle + PGlite (OPFS), Comlink Worker, Vitest 5, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-01-gwent-career-design.md` (§5 career world, §9 what is saved). Phase 1
(`packages/gwent`) is done; its plan is `2026-12-01-sabung-deck.md`.

## Global Constraints

- Anti-goal: any change to the normal Sabung Idol data, stats or golden engine snapshot. The normal database is only READ.
- Never delete a database automatically; New career = wipe only after a typed confirmation (Danger Zone pattern, "DELETE ALL").
- One OPFS database per Worker; pages never import a value from `@sabung/db` (main bundle); main bundle must not grow.
- Cloud sync is OFF in the career world; local backup/restore works per world.
- Only the player idol's matches are Gwent; every other match is simulated by the normal rating engine (user, 2026-12-01).
- The user's custom idols are never cards. One career at a time.
- Files ≤ 300 lines, one job each; `apps/web/src/data/worker.ts` is at 300 lines — new Worker calls go through ONE
  dispatcher line (pattern: `arenaRead`). UI text English.
- Node on PATH first: `export PATH="/c/Program Files/nodejs:$(cygpath "$APPDATA")/npm:$PATH"`.

## Review Focus

1. Starting a career while the normal database is open in another tab — the start fails with the existing "open in
   another tab" message and the career database stays empty (no half career). Test: Task 4 (career refuses to start twice / on a non-empty db).
2. A photo deleted or replaced in the normal world after the career started — the career idol shows initials, nothing
   crashes, and the career integrity check does not offer to delete the normal world's photo folders. Test: Task 3.
3. Bulk "Play phase" when only the player's league matches are left — nothing is played, the call returns at once
   (no endless loop), and those matches stay pending. Test: Task 5.
4. A Bo4 league match the player draws 2–2 in Gwent — saved as a draw with 4 round scores. Test: Task 5.
5. A full backup made in the career world and restored into a fresh career database — the player idol, decks and Gwent
   round scores come back. Test: Task 2.

## Decided by the user (2026-12-01)

- An EXISTING idol who is in no league (inactive / reserve) picks a league and replaces its lowest-rated idol, exactly
  like a custom idol. Execution: Native (superpowers:executing-plans).
- A Practice match panel (free factions, leaders, AI level, Bo3/4/5/7, nothing saved, no season needed) is Phase 3's
  FIRST task, right after the board exists — not part of Phase 2 (it needs the board to be playable).

---

## File map

```
apps/web/src/data/storageChoice.ts   + CAREER_DATABASE = "sabung-career"
apps/web/src/data/world.ts           NEW  World, currentWorld(), currentDatabase(), switchWorld()
apps/web/src/data/engineClient.ts    default database = currentDatabase()
apps/web/src/data/startDefaultData.ts  career world: no default data, no Season 1, no cloud sync
apps/web/src/data/photoFiles.ts      photoHomes(database); readPhotoFile falls back to the normal folder
apps/web/src/data/backup/backupWorker.ts, integrityWorker.ts   read through photoHomes
apps/web/src/data/careerWorld.ts     NEW  careerSource, startCareer, careerState, acceptGwent, gamesFromRounds
apps/web/src/data/careerCall.ts      NEW  the Worker dispatcher: careerCall(db, database, call)
apps/web/src/data/seasonRunner.ts    playSeason skips the player's matches (except target "ids")
apps/web/src/data/singleMatch.ts     method "gwent"
apps/web/src/components/settings/DangerZone.tsx, data/startNotifications.ts   currentDatabase()
apps/web/src/pages/dev/career.tsx    NEW  check page (not in the menu)
apps/web/e2e/career.e2e.ts           NEW  the gate
packages/db/src/schema.ts            + career, gwent_rounds; migration 0006 (drizzle-kit)
packages/db/src/career.ts            NEW  career row + Gwent rounds reads/writes
packages/db/src/saveMatches.ts       method "gwent"
packages/db/src/backupRead.ts / backupWrite.ts   career + gwent_rounds in TABLE_ORDER (full backups)
```

---

### Task 1: World choice and database name

**Files:**
- Create: `apps/web/src/data/world.ts`, test `apps/web/src/data/world.test.ts`
- Modify: `storageChoice.ts` (+ `CAREER_DATABASE`), `engineClient.ts:14`, `startDefaultData.ts`, `startNotifications.ts:33`,
  `components/settings/DangerZone.tsx:31`, `worker.ts` (`cloudSync` refuses in the career database)

**Interfaces:**
- Produces: `type World = "sabung" | "career"`; `WORLD_KEY = "sabung-world"`; `currentWorld(storage = localStorage): World`
  (anything but `"career"` → `"sabung"`, a throwing storage → `"sabung"`); `currentDatabase(storage?) → MAIN_DATABASE | CAREER_DATABASE`;
  `switchWorld(world: World): void` (stores, then `location.reload()`).

- [ ] **Step 1: Failing tests** (`world.test.ts`, a fake `Storage`): empty → `"sabung"`/`"sabung-idol"`; `"career"` →
  `"career"`/`"sabung-career"`; `"junk"` → `"sabung"`; `getItem` throws → `"sabung"`.
- [ ] **Step 2:** `pnpm --filter @sabung/web test world` → FAIL (module missing).
- [ ] **Step 3: Implement** `world.ts`; `engine(database = currentDatabase())`; DangerZone `requestWipe(…, currentDatabase())`
  (in the career world "DELETE ALL" = New career); startNotifications `offerResetIfNeverOpened(currentDatabase())`;
  `startDefaultData()` in the career world calls only `remindBackup()` + `checkIntegrityOnStart()` (never
  `loadDefaultData`, `ensureFirstSeason`, `startCloudSync`); worker `cloudSync` returns `{ pulled: 0 }` when
  `DATABASE === CAREER_DATABASE`.
- [ ] **Step 4:** `pnpm --filter @sabung/web test && pnpm --filter @sabung/web typecheck` → PASS.
- [ ] **Step 5: Commit** `feat(career): world choice picks the database`

### Task 2: Career tables, Gwent method, backups

**Files:**
- Modify: `packages/db/src/schema.ts`, `saveMatches.ts:17` (`method` union + `"gwent"`), `backupRead.ts:13`, `backupWrite.ts`
  (the `TABLES` map); generate `packages/db/migrations/0006_*.sql` with `pnpm --filter @sabung/db db:generate`
- Create: `packages/db/src/career.ts`, test `packages/db/src/career.test.ts`; export from the db index

**Interfaces:**
- Schema: `career` (`id` integer pk = 1, `playerIdolId` text not null → idols.id, `custom` boolean not null default false,
  `decks` jsonb not null default `{}`, `live` jsonb null, `startedAt` timestamptz default now());
  `gwentRounds` / table `gwent_rounds` (`matchId` text pk → matches.id ON DELETE CASCADE, `seasonId` text not null,
  `rounds` jsonb not null = `{ A: number; B: number }[]` in match orientation, A = `matches.idolA`).
- Produces: `type CareerRow = { playerIdolId: string; custom: boolean; decks: Record<string, { leaderId: string; cardIds: string[] }>; live: { matchId: string; state: unknown } | null }`;
  `getCareer(db): Promise<CareerRow | null>`; `createCareer(db | tx, playerIdolId, custom)` (throws `"A career already exists"`);
  `saveDeck(db, faction: string, deck)`; `saveLiveSeries(db, live | null)`; `saveGwentRounds(db | tx, matchId, seasonId, rounds)`;
  `gwentRoundsOf(db, seasonId): Promise<Record<string, { A: number; B: number }[]>>`; `MatchMethod` includes `"gwent"`.
- Backups: `TABLE_ORDER` ends with `"career", "gwent_rounds"`; only the `full` section carries them (other sections unchanged).

- [ ] **Step 1: Failing tests** (`career.test.ts`, `openDb()` in memory): no row → `getCareer` null; create → row with
  `decks {}` and `live null`; second create throws `"A career already exists"`; `saveDeck("hybe", d)` keeps other
  factions' decks; `saveLiveSeries` then `saveLiveSeries(null)`; Gwent rounds saved and read per season; deleting the
  match (`deleteMatches`) removes its rounds (cascade). Review Focus 5: full backup of a db with a career + rounds →
  `importBackup(fresh, tables, "replace")` → same `getCareer` and `gwentRoundsOf`; an OLD full backup without the two
  tables still imports (existing `backup.test.ts` stays green).
- [ ] **Step 2:** `pnpm --filter @sabung/db test career` → FAIL.
- [ ] **Step 3: Implement**; migration generated, not hand-written; `pnpm --filter @sabung/db test` all green.
- [ ] **Step 4:** `pnpm --filter @sabung/db typecheck && pnpm --filter @sabung/web typecheck` → PASS.
- [ ] **Step 5: Commit** `feat(career): career and Gwent round tables`

### Task 3: Photos come from the normal folder

**Files:** Modify `apps/web/src/data/photoFiles.ts`, `backup/backupWorker.ts:14-25`, `integrityWorker.ts:5-40`;
test `apps/web/src/data/photoHomes.test.ts`.

**Interfaces:**
- Produces: `photoHomes(database: string): string[]` — `sabung-career` → `["sabung-career", "sabung-idol"]`, anything
  else → `[database]`. `readPhotoFile` tries each home in order (first folder that has the photo); new photos are
  always written to the own folder; `removePhotoFiles` touches the own folder only. `readPhotos` (backups) reads
  through the homes, so a career full backup holds the photos it uses. Integrity: a record is "missing" only when no
  home has its folder; "orphan folders" are looked for in the OWN folder only (never the normal world's).

- [ ] **Step 1: Failing test** for `photoHomes` (both cases). The OPFS parts are covered by the gate e2e (career idol
  photos render; Settings → Data in the career world lists no W-INT-005 / W-INT-006).
- [ ] **Step 2–4:** FAIL → implement → `pnpm --filter @sabung/web test && typecheck` PASS.
- [ ] **Step 5: Commit** `feat(career): career photos read from the normal photo folder`

### Task 4: Start a career

**Files:** Create `apps/web/src/data/careerWorld.ts`, `careerCall.ts`, test `careerWorld.test.ts`; modify `worker.ts`
(one line: `career: async (call: CareerCall) => careerCall(await open(), DATABASE, call, (b) => keepPhoto(db, b))`-style; keep the file ≤ 300 lines by
joining two short existing lines).

**Interfaces:**
- Consumes: `readBackupTables(db, "base", seasonId)`, `importBackup(db, tables, "replace", false)`, `addIdols`, `updateIdol`,
  `replaceInRoster(db, "S01", outId, inId)`, `leagueRosters`, `createCareer` (Task 2); the custom photo is stored by
  worker.ts's own `keepPhoto`, passed in as `storePhoto: (image: Blob) => Promise<{ id: string }>` (careerCall's 4th argument).
- Produces:
  - `type PlayerChoice = { kind: "existing"; idolId: string; league?: string } | { kind: "custom"; name: string; groupName: string | null; role: string; nationality: string | null; rating: number; league: string; photo?: Blob }`
  - `careerSource(db): Promise<BackupTables>` — the normal database's base tables of its CURRENT season.
  - `startCareer(db, tables, player, storePhoto): Promise<{ playerIdolId: string; replaced: string | null }>`
  - `careerState(db): Promise<{ started: boolean; player: { id: string; name: string; custom: boolean; league: string | null } | null; decks; live }>`
  - `type CareerCall = { kind: "source" } | { kind: "start"; tables: BackupTables; player: PlayerChoice } | { kind: "state" } | { kind: "saveDeck"; faction: string; deck } | { kind: "saveLive"; live } | { kind: "acceptGwent"; matchId: string; rounds: { A: number; B: number; winner: "A" | "B" }[] }`
- Rules: refuse with `"A career already exists — start a New career in Settings → Danger Zone"` when the db has any idol;
  the copied season gets a fresh seed (`ulid()`), not the normal world's; existing idol in a league keeps it (`league`
  ignored); existing idol in no league or custom idol: `league` required (one of the 12 D1/D2 codes), she replaces that
  league's lowest-rated idol (ties: the later name A–Z), who stays as a reserve; custom: rating integer 45–98, name
  required, refused duplicate name+group → readable error; her photo goes to the career folder.

- [ ] **Step 1: Failing tests** (two `openDb()`: "normal" with ~24 idols in 2 groups, a draft season with D1A/D1B rosters
  of 12 and branding; then `startCareer` on "career"): same idol/group/photo ids and ratings; S01 draft with the same
  rosters and config, seed ≠ normal seed; existing player keeps her league and nothing is replaced; custom player is
  in D1B and D1B's lowest-rated idol is out of every roster but still an active idol; rating 44 → error; starting twice
  → the "already exists" error (Review Focus 1); the normal db's tables are byte-identical (JSON) before/after.
- [ ] **Step 2–4:** FAIL → implement → `pnpm --filter @sabung/web test careerWorld` PASS + typecheck.
- [ ] **Step 5: Commit** `feat(career): start a career from the normal setup`

### Task 5: The player's matches wait for Gwent

**Files:** Modify `seasonRunner.ts:79-104` (`playSeason`), `singleMatch.ts:46` (`"gwent"`), `careerWorld.ts`
(`acceptGwent`, `gamesFromRounds`); tests `seasonRunner.test.ts`, `careerWorld.test.ts`.

**Interfaces:**
- Produces: `skipsPlayer(allowed: (m: MatchRef) => boolean, target: PlayTarget, playerId: string | null)` — a match with
  the player as idolA or idolB is allowed only when `target.kind === "ids"` (that is the Simulate button); used inside
  `playSeason` with `(await getCareer(db))?.playerIdolId ?? null` (the normal db has no career row → no change).
  `gamesFromRounds(rounds)`: each round's `winner` must match its scores (higher score wins; equal scores = either side,
  the tie rule already decided it) → `Side[]`, else throws `"Round n: the winner does not match the scores"`.
  `acceptGwent(db, matchId, rounds)`: refuses a match without the player (`"Only your idol's matches are played as Gwent"`),
  calls `acceptMatch(db, matchId, gamesFromRounds(rounds), "gwent")`, then `saveGwentRounds` (scores only) and
  `saveLiveSeries(db, null)`.

- [ ] **Step 1: Failing tests:** `skipsPlayer` — player match refused for `all`/`phase`/`round`/`comps`, allowed for
  `ids`; other matches untouched; `playerId null` = `allowed` unchanged. `gamesFromRounds` — `[{A:30,B:20,winner:"A"},{A:10,B:10,winner:"B"}]`
  → `["A","B"]`; a wrong winner throws. Review Focus 3: a synthetic live season (`syntheticSeasons` as in
  `careerWorker.test.ts`) with a career row → `playSeason({kind:"phase"})` returns with the player's league matches
  still pending and a second call adds 0 and returns. Review Focus 4: Bo4 rounds `A,B,A,B` → saved result `"D"`, 4 rounds stored.
- [ ] **Step 2–4:** FAIL → implement → `pnpm --filter @sabung/web test` PASS + typecheck.
- [ ] **Step 5: Commit** `feat(career): player matches stay pending, Gwent results saved`

### Task 6: Check page + PHASE 2 GATE

**Files:** Create `apps/web/src/pages/dev/career.tsx`, `apps/web/e2e/career.e2e.ts`.

`/dev/career` (plain controls, English, tokens only, not in the menu): current world + "Switch to Career / Sabung Idol"
(`switchWorld`); when no career: "Start with an existing idol" (SearchableIdolSelect over the NORMAL world's idols +
league picker when she has none) and "Start with a custom idol" (name, group, role, nationality, rating, league);
the call order is `engine(MAIN_DATABASE).career({kind:"source"})` → `engine(CAREER_DATABASE).career({kind:"start", …})`.
When a career exists: the player, her pending matches (from `seasonOverview().pending`), per match "Simulate"
(`playSeason({kind:"ids", ids:[id]})`) and "Accept test Gwent result" (fixed rounds the player wins, built for that
match's best-of, via `career({kind:"acceptGwent"})`).

- [ ] **Step 1: Write `career.e2e.ts`** (fresh profile; the normal world loads its default data first):
  1. Fingerprint the normal db = JSON of `listIdols`, `listGroups`, `currentSeason`, `leagueRosters`, `matchCount`, `listEvents(10000)`.
  2. Career with an EXISTING league idol → Play page "Play phase" → the player's league matches are the only pending ones.
  3. Simulate one → saved with method `sim`; accept a test Gwent result on another → method `gwent`, rounds stored.
  4. Panels on career data: League panel shows the career results; Idol Database lists the career idols; photos render (Review Focus 2).
  5. Settings → Danger Zone "DELETE ALL" in the career world (= New career) → reload → start with a CUSTOM idol in D2C →
     she is in the D2C roster, the replaced idol is a reserve; the normal world's Idol Database does not list her.
  6. Switch back to Sabung Idol → fingerprint equal to step 1. Axe clean on `/dev/career`.
- [ ] **Step 2:** `pnpm --filter @sabung/web e2e career` → FAIL first (page missing), then build the page → PASS.
- [ ] **Step 3: GATE** — `pnpm test` (all packages) green, `pnpm typecheck` green, `pnpm --filter @sabung/web e2e` green
  (known load flakes re-run alone), `pnpm --filter @sabung/engine test` unchanged, `pnpm --filter @sabung/web budget`
  main chunk not larger than before Task 1 (write both numbers in PROGRESS).
- [ ] **Step 4: Commit** `feat(career): check page + Phase 2 gate`; update `docs/PROGRESS.md` + the memory note; ask the
  user to approve the Phase 2 gate. Phase 3 (screens, deck builder, Gwent board, Before the match with
  Play/Simulate) gets its own plan; it builds the card pool from the career idols minus the custom player idol.
