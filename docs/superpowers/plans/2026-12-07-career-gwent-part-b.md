# Career Gwent part B — meta per faction Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** every faction plays its own way: one frozen card table decides each card's faction, rows and skill; AI decks
show the playstyles; the simulator proves the balance.

**Architecture:** a JSON card table in `packages/gwent/src/data/` (one line per card, keyed "Name|Group") replaces
the league-letter faction rule and the old skill recipe (`cards/abilities.ts`) inside `buildCardPool`. `buildAiDeck`
picks faction-first and keeps synergy sets whole. Career asks the gwent package for an idol's card faction. A balance
gate test (behind `BALANCE=1`) checks the numbers while the table is tuned.

**Tech Stack:** TypeScript, Vitest, pnpm monorepo (`@sabung/gwent`, `@sabung/web`).

**Spec:** `docs/superpowers/specs/2026-12-07-career-gwent-part-b-design.md`

## Global Constraints

- Only Gwent cards change; Sabung Idol league / tournament rosters are untouched.
- Faction membership is fixed = today's league letter (A idols, B hybe, C sm, D jyp, E yg; F and no league = neutral),
  except all tripleS cards → yg.
- Share per faction (non-hero cards): main skill ±40%, second skill ±22%, a skill from another faction ≤ 8%, plain 25–30%.
- Skills stay the six existing ones; perks, leaders, specials unchanged. Heroes keep `HEROES` / `HERO_ABILITIES`.
- Strength = `strengthOf(rating)`, plus an optional table override of at most ±2.
- Balance gate (Bo5, expert AI, the 10 cross pairs): each 40–60%; each faction overall 47–53%; mirrors 45–55%.
- UI text English; no file over 300 lines (the JSON table is data); work in worktree `../sabung-idol-career-b`
  (branch career-b from main). Release flow: deploy right after the last task is green; merge/push only after the user's OK.

## Review Focus

1. An idol in the user's data that is not in the table (new idol, renamed group, the career's custom idol) → a plain
   card in her league-letter faction, rows from her role; never a crash. Test in Task 1.
2. A saved Career deck holding a card that changed faction (tripleS) → the series starts on the auto deck. Test in Task 3.
3. A Chemistry group split over rows would lose its multiplier → every Chemistry group shares one row. Test in Task 1.
4. A tripleS opponent or player in Career plays YG, whatever her league letter. Test in Task 3.
5. A Full Unit card in an AI deck without its mates is dead weight → AI decks hold whole Full Unit sets. Test in Task 2.

---

### Task 1: The card table drives the pool

**Files:**
- Create: `packages/gwent/src/data/cardTable.json` (generated once by a scratch script from `cards/fixtureIdols.json`
  with the per-faction recipe of the spec, then hand-edited; the script is not committed)
- Create: `packages/gwent/src/cards/table.ts`
- Modify: `packages/gwent/src/cards/pool.ts`, `packages/gwent/src/index.ts` (export `factionOf`)
- Delete: `packages/gwent/src/cards/abilities.ts`
- Test: `packages/gwent/src/cards/pool.test.ts` (replace the old recipe tests 29–70), new `cards/table.test.ts`

**Interfaces:**
- Produces: `cardTable.json` = `{ [key: "name|group" lowercased]: [faction: CardFaction, rows: "v"|"d"|"r"|"vd"|"vr"|"dr", skill: Ability | "", strengthDelta?: number] }`
- Produces: `entryOf(name: string, group: string | null): Entry | null` and
  `factionOf(i: { name: string; group: string | null; league: string | null }): CardFaction` (table, else league letter)
  in `cards/table.ts`; `factionOf` exported from the package.

- [ ] **Step 1: Write the failing tests** (`table.test.ts`, on the real table + fixture):
  - `every tripleS card is yg` — `buildCardPool(fixture).units.filter(u => u.group === "tripleS")` all `faction === "yg"`, length 24.
  - `factions outside tripleS match the league letter` — for every fixture idol not tripleS: `factionOf(i) === factionOfLeague(i.league)`.
  - `shares per faction` — for each of the 5 factions, non-hero units: plain share in [0.25, 0.30]; borrowed share ≤ 0.08
    (main/second skills per faction: yg fullUnit/—, hybe chemistry/—, sm collab+comeback, jyp leaderAura (+ savage
    allowed as second), idols comeback/savage); main ≥ 0.35.
  - `chemistry groups share one row` — per faction+group, all chemistry cards have identical `rows`.
  - `strength overrides stay within ±2` — every entry's `strengthDelta` absent or in [-2, 2].
  - `idol not in the table → plain card in her league faction` — `buildCardPool([idol("Nobody", "Nogroup", "D2C", "Main Rapper")])`
    → one unit, `faction "sm"`, `rows ["rap"]`, `abilities []`.
  - `heroes unchanged` — keep the existing heroes test in `pool.test.ts`.
- [ ] **Step 2: Run** `pnpm --filter @sabung/gwent exec vitest run src/cards` — Expected: FAIL (`cards/table` missing).
- [ ] **Step 3: Generate `cardTable.json`** with a scratch script: per faction, signature rows (yg dance, hybe rap, sm vocal,
  jyp ~⅓ two-row, idols mixed), main/second skills to the shares, Chemistry by whole groups of 3–4 in one row, tripleS → yg
  with fullUnit; heroes listed with faction only (their rows/skills come from config). One entry per line.
- [ ] **Step 4: Implement** `cards/table.ts` and switch `buildCardPool` to it (faction, rows, abilities, strength + delta;
  fallback `factionOfLeague` + `rowsOf` + no skill); delete `abilities.ts` and its tests.
- [ ] **Step 5: Run** `pnpm --filter @sabung/gwent exec vitest run src` — Expected: PASS (fix `units.test.ts` / others only
  where they assumed the old recipe).
- [ ] **Step 6: Commit** `feat(gwent): frozen card table decides faction, rows and skill (part B)`.

### Task 2: AI decks show the playstyle

**Files:**
- Modify: `packages/gwent/src/deck/aiDeck.ts`
- Test: `packages/gwent/src/deck/deck.test.ts`

**Interfaces:**
- Consumes: the table-driven pool from Task 1.
- Produces: `buildAiDeck(pool, faction, level, seed)` (same signature): ≥ 16 of 22+ units from `faction`; whole Full Unit sets
  (every fullUnit card of a group present once any is); Chemistry groups taken whole; Neutral fills; hard/expert prefer
  strength inside those rules, easy/normal stay a seeded mix.

- [ ] **Step 1: Failing tests:** for each faction × ["easy","expert"]: own-faction units ≥ 16; `validateDeck(...).ok`;
  for each group with a fullUnit card in the deck, every fullUnit card of that group in the pool for this faction is in the
  deck; same seed → same deck.
- [ ] **Step 2: Run** `pnpm --filter @sabung/gwent exec vitest run src/deck` — Expected: FAIL (own-faction count / sets).
- [ ] **Step 3: Implement** set-first picking in `buildAiDeck`.
- [ ] **Step 4: Run** `pnpm --filter @sabung/gwent exec vitest run src` — Expected: PASS.
- [ ] **Step 5: Commit** `feat(gwent): AI decks keep faction synergy sets (part B)`.

### Task 3: Career uses the card faction

**Files:**
- Modify: `apps/web/src/gwent/careerSeries.ts` (opponent faction), `apps/web/src/components/career/BeforeMatch.tsx` (your default faction)
- Test: `apps/web/src/gwent/careerSeries.test.ts`

**Interfaces:**
- Consumes: `factionOf({ name, group, league })` from `@sabung/gwent`.

- [ ] **Step 1: Failing tests:** a tripleS opponent rostered in a D1A league → `aiFaction === "yg"`; a saved deck holding a
  tripleS card under faction "idols" → the series starts with the auto deck (deck validates, no tripleS card).
- [ ] **Step 2: Run** `pnpm --filter @sabung/web exec vitest run src/gwent/careerSeries` — Expected: FAIL on the tripleS opponent.
- [ ] **Step 3: Implement:** opponent faction = `factionOf(opponent idol + league)` (neutral → random as today); BeforeMatch's
  default = `factionOf(player idol + league)` (neutral → hybe as today).
- [ ] **Step 4: Run** `pnpm --filter @sabung/web exec vitest run src/gwent src/components/career` and
  `pnpm --filter @sabung/web exec tsc --noEmit -p .` — Expected: PASS, no errors.
- [ ] **Step 5: Commit** `feat(career): your and the rival's faction follow the card table (part B)`.

### Task 4: Balance to the gate

**Files:**
- Modify: `packages/gwent/src/balance/balance.test.ts` (gate test), `packages/gwent/src/data/cardTable.json` (tuning)
- Create: `docs/superpowers/plans/2026-12-07-part-b-balance.md` (the report the gate writes)

- [ ] **Step 1: Write the gate test** (skipped unless `BALANCE=1`): `simulateMatchups(pool, { series: 400, bestOf: 5, level: "expert", seed: "partB" })`;
  assert cross pairs' A-win share in [0.40, 0.60], each faction's overall in [0.47, 0.53], mirrors in [0.45, 0.55]; write
  `balanceReport` to the report file; log the counter-wheel leans (HYBE>JYP>YG>SM>Idols>HYBE).
- [ ] **Step 2: Run** `BALANCE=1 pnpm --filter @sabung/gwent exec vitest run src/balance` (background) — Expected: FAIL first or PASS;
  record the numbers.
- [ ] **Step 3: Tune** `cardTable.json` (skills/rows first, then strength deltas ±2, then shares within the constraints),
  re-running Task 1's tests and the gate after each change, until the gate passes twice with two seeds.
- [ ] **Step 4: Run** `pnpm --filter @sabung/gwent test` and `pnpm --filter @sabung/web exec vitest run src` — Expected: PASS.
- [ ] **Step 5: Commit** `feat(gwent): part B balance — gate passes (report in plans/2026-12-07-part-b-balance.md)`.
- [ ] **Step 6: Deploy** (release flow): `pnpm --filter @sabung/web build` then `pnpm --filter @sabung/api exec wrangler deploy`
  from the worktree; check the live GwentStage chunk; tell the user what to try (Practice: YG vs SM, HYBE Chemistry row).
