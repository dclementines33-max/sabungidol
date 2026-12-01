# Sabung Deck (Gwent career) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Play Witcher 3 Gwent (re-skinned to Sabung Idol) for your own idol's matches inside a separate Career world of Sabung Idol.

**Architecture:** Three phases, each with a gate the user approves (CLAUDE.md: never start the next phase before its gate passes). Phase 1 (planned in full below) is a new pure package `packages/gwent`: cards from idol data, decks, the rules state machine, effects, factions, leaders, AI and a balance simulator — no UI, no I/O. Phase 2 is the Career world (second database, world switch, player idol, pending player matches, accept as `gwent`). Phase 3 is the UI (board, overlays, motion, deck builder, Career Home). Phases 2 and 3 get their own detailed plans after the Phase 1 gate, because their file-level decisions depend on Phase 1's final interfaces.

**Tech Stack:** TypeScript 7, pnpm workspace + Turborepo, Vitest 5, fast-check 4 (already in `@sabung/engine`), React 19 / TanStack Start / Tailwind v4 (Phase 3).

**Spec:** `docs/superpowers/specs/2026-12-01-gwent-career-design.md` (read it first; section numbers below refer to it).

## Global Constraints

- Gwent rules = Witcher 3 rules; the ONLY rule changes are spec §6.1 (1 match = 1 Gwent, round = game, hand 10/12/14/18 for Bo3/4/5/7, lightsticks, The Idols' ability in the deciding game, tied round: SM wins else 50:50 flip).
- Never touch the normal Sabung data, the engine golden snapshot (`packages/engine/src/season/runSeason.test.ts`) or the main bundle budget.
- Files ≤ 300 lines, one job each; minimal code; colours only from tokens; UI text English.
- Determinism: every random choice comes from `matchRng(seed, label, counter)` of `@sabung/engine`; same seed + same actions = same game.
- Hero strength ≥ 10; ability heroes exactly 10; Umji 0 (spy).
- Custom idols (the user's fake names) are never cards.
- Node on PATH first: `export PATH="/c/Program Files/nodejs:$(cygpath "$APPDATA")/npm:$PATH"`.

## Review Focus

1. A Full unit (Muster) card when the deck has no mates left — play just that card, no error, nothing pulled twice.
2. Dispatch (Scorch) with ties for strongest across both sides and heroes on board — every tied non-hero dies, heroes never.
3. Both hands empty with the series undecided — rounds go 0–0, each is a tie (SM wins / flip), the series still ends.
4. A Stand-in on a card whose ability fires on play (Collab, Comeback) — replaying it fires again (W3 trick), returning a Hero is refused.
5. Bo4 league reaching 2–2 ends as a draw; a Bo4 with `allowDraw: false` never happens (only leagues/group stages are Bo4) — `createSeries` throws for it.

Each line has its test in the owning task (Tasks 5, 6, 4, 6, 4).

---

## File map (Phase 1)

```
packages/gwent/
  package.json, tsconfig.json
  src/index.ts                 public exports
  src/types.ts                 every shared type below
  src/testCards.ts             test helpers: unit(), special(), leader(), deck()
  src/data/sabungConfig.ts     heroes, hero abilities, leaders, NOT_CARDS (names from the spec)
  src/cards/strength.ts        rating → strength
  src/cards/rows.ts            role → rows
  src/cards/abilities.ts       seeded ability assignment per faction
  src/cards/pool.ts            idols → unit cards + leaders + specials
  src/deck/validate.ts         deck rules with readable problems
  src/deck/aiDeck.ts           AI deck from a pool by level
  src/game/series.ts           createSeries, hand sizes, series end, tie rule
  src/game/score.ts            row and total scores after all effects
  src/game/apply.ts            apply(state, action) dispatcher + turn/pass/round flow
  src/game/legal.ts            legalActions(state, side)
  src/effects/units.ts         morale, chemistry, spy, medic, muster, savage, agile
  src/effects/specials.ts      incidents, sound check, fanchant, dispatch, stand-in
  src/effects/factions.ts      the 5 faction abilities
  src/effects/leaders.ts       the 18 leader abilities
  src/ai/level.ts              levelForRating
  src/ai/ai.ts                 aiAction(state, side, level)
  src/balance/simulate.ts      AI-vs-AI series runner + report
  (tests beside each file: *.test.ts)
```

## Shared types (`src/types.ts`, Task 1 creates them; every later task uses these names)

```ts
export type Side = "A" | "B";                       // re-export of @sabung/engine Side
export type Row = "vocal" | "dance" | "rap";
export type Faction = "idols" | "hybe" | "sm" | "jyp" | "yg";
export type CardFaction = Faction | "neutral";
export type Ability = "leaderAura" | "fullUnit" | "chemistry" | "collab" | "comeback" | "savage";
export type UnitCard = { kind: "unit"; id: string; idolId: string; name: string; group: string | null;
  faction: CardFaction; strength: number; rows: Row[]; hero: boolean; abilities: Ability[] };   // rows.length 2 = All-rounder
export type SpecialKind = "fanchant" | "dispatch" | "standIn" | "micFeedback" | "smokeMachine" | "powerCut" | "soundCheck";
export type SpecialCard = { kind: "special"; id: string; special: SpecialKind };
export type Card = UnitCard | SpecialCard;
export type LeaderAbility =
  | "playSmoke" | "soundCheck" | "doubleRap" | "scorchRap"            // hybe (Northern Realms)
  | "playPowerCut" | "peek3" | "cancelLeader" | "stealDiscard"         // sm (Nilfgaard)
  | "playMicFeedback" | "extraCard" | "doubleDance" | "scorchVocal"    // jyp (Scoia'tael)
  | "playAnyIncident" | "doubleVocal" | "discard2draw1" | "recallDiscard" // yg (Monsters)
  | "halfIncidents" | "reshuffleDiscards";                             // idols (Skellige)
export type LeaderCard = { kind: "leader"; id: string; idolId: string; name: string; faction: Faction; ability: LeaderAbility };
export type IdolIn = { id: string; name: string; group: string | null; rating: number; role: string | null; league: string | null };
export type BestOf = 3 | 4 | 5 | 7;
export type AiLevel = "easy" | "normal" | "hard" | "expert";
export type Action =
  | { type: "chooseStarter"; side: Side; starter: Side }
  | { type: "mulligan"; side: Side; cardIds: string[] }            // 0–2 ids
  | { type: "play"; side: Side; cardId: string; row?: Row; targetId?: string }
  | { type: "leader"; side: Side; row?: Row; targetId?: string; cardIds?: string[] }
  | { type: "pass"; side: Side };
export type GameEvent = { kind: string; side?: Side; cardId?: string; detail?: Record<string, unknown> }; // play-by-play + animations
export type SideState = { faction: Faction; leader: LeaderCard; leaderUsed: boolean; deck: Card[]; hand: Card[];
  discard: Card[]; board: Record<Row, UnitCard[]>; horns: Record<Row, boolean>; passed: boolean; mulliganDone: boolean };
export type GameState = { seed: string; bestOf: BestOf; allowDraw: boolean; rngCounter: number;
  phase: "chooseStarter" | "mulligan" | "turn" | "over"; turn: Side; round: number;
  incidents: Row[];  // JSON-serialisable: Phase 2 saves the live state
  sides: Record<Side, SideState>; games: Side[]; roundScores: { A: number; B: number }[]; idolsFired: Record<Side, boolean>;
  result: Side | "D" | null; log: GameEvent[] };
```

---

### Task 1: Package + card strength and rows

**Files:**
- Create: `packages/gwent/package.json` (copy `packages/engine/package.json`, name `@sabung/gwent`, deps `@sabung/engine` + `@sabung/shared` `workspace:*`, devDeps `fast-check`), `packages/gwent/tsconfig.json` (same as engine), `src/index.ts`, `src/types.ts`, `src/cards/strength.ts`, `src/cards/rows.ts`
- Test: `src/cards/strength.test.ts`, `src/cards/rows.test.ts`

**Interfaces:**
- Produces: `strengthOf(rating: number, hero: boolean): number`; `rowsOf(role: string | null): Row[]`

- [ ] **Step 1: Write the failing tests**

```ts
test("strength by tier", () => {
  expect([100, 96, 95, 90, 89, 87, 86, 83, 82, 79, 78, 75, 74, 70, 69, 65, 64, 60, 59, 55, 54, 48].map((r) => strengthOf(r, false)))
    .toEqual([15, 11, 10, 10, 9, 9, 8, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1]);
});
test("heroes are at least 10", () => { expect(strengthOf(85, true)).toBe(10); expect(strengthOf(98, true)).toBe(13); });
test("rows from role", () => {
  expect(rowsOf("Main Dancer, Lead Rapper, Vocalist")).toEqual(["dance"]);   // Main wins
  expect(rowsOf("Lead Vocalist, Dancer")).toEqual(["vocal"]);                // else the first
  expect(rowsOf("Main Rapper, Lead Vocalist")).toEqual(["rap"]);
  expect(rowsOf("Vocalist, Visual, Maknae")).toEqual(["vocal"]);
  expect(rowsOf("Visual, Center")).toEqual(["vocal", "dance"]);             // All-rounder
  expect(rowsOf("No official position")).toEqual(["vocal", "dance"]);
  expect(rowsOf(null)).toEqual(["vocal", "dance"]);
  expect(rowsOf("Guitarist")).toEqual(["rap"]);                              // band roles → Rap (Claude's call)
});
```

- [ ] **Step 2: Run and see them fail** — `pnpm install && pnpm --filter @sabung/gwent test` → FAIL (not defined).
- [ ] **Step 3: Implement.** Strength: S+ (≥96) `rating − 85` capped 15; S 10; A 8 (83–86) / 9 (87–89); B 6 (75–78) / 7 (79–82); C 4 (65–69) / 5 (70–74); D 2 (55–59) / 3 (60–64); F 1; hero → `max(10, …)`. Rows: split role on `", "`; vocal words Vocalist/Lead Vocalist/Sub-Vocalist/Main Vocalist; dance words Dancer/Lead Dancer/Main Dancer/Dance Captain/Performer; rap words Rapper/Lead Rapper/Sub-Rapper/Main Rapper; band words Guitarist/Drummer/Bassist/Keyboardist → rap; first `Main …` match wins, else the first matching word, else `["vocal","dance"]`. Use `tierOf` from `@sabung/shared` for the band.
- [ ] **Step 4: Add a data test** — `rows.data.test.ts` reads `seed/idols.json` + `import/new-idols-details.json` roles if present (skip when missing) and asserts every role maps without throwing and prints the vocal/dance/rap/all-rounder counts.
- [ ] **Step 5: Run** — `pnpm --filter @sabung/gwent test && pnpm --filter @sabung/gwent typecheck` → PASS.
- [ ] **Step 6: Commit** — `git add packages/gwent pnpm-lock.yaml && git commit -m "feat(gwent): package, card strength and rows"`

### Task 2: Card pool (factions, heroes, abilities, leaders, specials)

**Files:**
- Create: `src/data/sabungConfig.ts`, `src/cards/abilities.ts`, `src/cards/pool.ts`, `src/testCards.ts`
- Test: `src/cards/abilities.test.ts`, `src/cards/pool.test.ts`

**Interfaces:**
- Consumes: `strengthOf`, `rowsOf` (Task 1).
- Produces: `factionOfLeague(league: string | null): CardFaction` (letter 3 of `D1A`: A idols, B hybe, C sm, D jyp, E yg, F/null neutral); `buildCardPool(idols: IdolIn[]): { units: UnitCard[]; leaders: LeaderCard[]; specials: SpecialCard[] }`; `SPECIAL_COPIES = 3`; test helpers `unit(id, strength, rows?, opts?)`, `special(kind, id?)`, `leaderCard(ability, faction)`.

`sabungConfig.ts` holds, keyed by `"Name|Group"` (match case-insensitively): `HEROES` (spec §6.4, 24 names incl. Umji|VIVIZ and Chanelle Moon|FIFTY FIFTY), `HERO_ABILITIES` (Kim Chaewon|LE SSERAFIM leaderAura; Carmen|Hearts2Hearts comeback; Yeji|ITZY leaderAura; Ella Gross|MEOVV leaderAura + rows vocal/dance; Ahn Yujin|IVE fullUnit; Umji|VIVIZ collab with strength 0; Chanelle Moon|FIFTY FIFTY comeback), `LEADERS` (spec §6.5: 18 entries `{ key, ability }`), `NOT_CARDS` (Ian Augusta Maximilan, Danica Bellasovski, Serafina Stratovski, Carmen Clementine, Tamara Lynn).

- [ ] **Step 1: Write the failing tests**

```ts
test("custom idols are never cards", () => expect(buildCardPool([idol("Carmen Clementine", null, "D1C")]).units).toHaveLength(0));
test("faction from league letter", () => expect(["D1A","D2B","D1C","D2D","D1E","D1F",null].map(factionOfLeague))
  .toEqual(["idols","hybe","sm","jyp","yg","neutral","neutral"]));
test("heroes", () => { const p = buildCardPool(fixtureIdols); const h = p.units.filter((u) => u.hero);
  expect(h).toHaveLength(24); expect(find(p, "Umji").strength).toBe(0); expect(find(p, "Carmen").strength).toBe(10);
  expect(find(p, "Ella Gross").rows).toEqual(["vocal","dance"]); expect(h.filter((u) => !u.abilities.length).every((u) => u.strength >= 10)).toBe(true); });
test("leader aura for Leader role, not Co-/Sub-Leader", …);
test("per faction: 2 collab, 2 comeback, 1 savage among non-heroes, never on heroes", …);
test("group with ≥4 in a faction → fullUnit, 2–3 → chemistry, 1 → none", …);
test("one ability per non-hero; priority leaderAura > collab/comeback/savage > fullUnit/chemistry", …);
test("assignment is stable: same idols in a different order → same abilities", …);
test("18 leaders: 2 idols, 4 each agency; specials: 7 kinds × 3", …);
```

`fixtureIdols` = the real roster from the 21 Nov backup trimmed to name/group/rating/role/league (save as `src/cards/fixtureIdols.json`, ~287 rows, no photos) — Claude extracts it from `Downloads/sabung-base-2026-11-21.sabung` (`data/idols.ndjson`, `groups.ndjson`, `entries.ndjson`).

- [ ] **Step 2: Run → FAIL.**
- [ ] **Step 3: Implement** `abilities.ts` (`assignAbilities(units: UnitCard[], idols: IdolIn[]): void`): seeded order = sort by FNV hash of idol id (reuse `matchRng("sabung-deck", id).next()` as the sort key); collab = the 2 lowest-rated eligible per faction, comeback/savage = next by seeded order; neutral gets leaderAura/fullUnit/chemistry only. `pool.ts` builds units (skip NOT_CARDS), heroes from config, leaders from config (idolId of the matched idol), specials `SPECIAL_COPIES` × 7 kinds.
- [ ] **Step 4: Run → PASS** (+ typecheck).
- [ ] **Step 5: Commit** `feat(gwent): card pool from idol data`

### Task 3: Deck rules and AI decks

**Files:** Create `src/deck/validate.ts`, `src/deck/aiDeck.ts`, `src/ai/level.ts`; tests beside.

**Interfaces:**
- Produces: `validateDeck(cards: Card[], leader: LeaderCard | null, faction: Faction): { ok: boolean; problems: string[] }`; `levelForRating(rating: number): AiLevel` (< 75 easy, 75–84 normal, 85–91 hard, ≥ 92 expert); `buildAiDeck(pool: ReturnType<typeof buildCardPool>, faction: Faction, level: AiLevel, seed: string): { cards: Card[]; leader: LeaderCard }`; `pickRandomFaction(seed: string): Faction`.

- [ ] **Step 1: Failing tests** — problems text exactly: `"Pick a leader"`, `"Need at least 22 unit cards (you have 21)"`, `"At most 10 special cards (you have 11)"`, `"Karina belongs to SM, not HYBE"`, `"Only 3 copies of Fanchant allowed"`; neutral units count toward 22; AI deck is always valid for all 5 factions × 4 levels; expert deck total strength ≥ easy deck total strength; same seed → same deck; `levelForRating` boundaries 74/75/84/85/91/92.
- [ ] **Step 2: Run → FAIL.** **Step 3: Implement** (AI deck: 22–26 units, strongest first for hard/expert, seeded mix for easy/normal; 6–10 specials; leader = seeded pick of the faction's 4 (idols: 2)). **Step 4: Run → PASS.** **Step 5: Commit** `feat(gwent): deck rules and AI decks`

### Task 4: Series flow (no card effects yet)

**Files:** Create `src/game/series.ts`, `src/game/score.ts`, `src/game/apply.ts`, `src/game/legal.ts`; tests `series.test.ts`, `flow.test.ts`.

**Interfaces:**
- Consumes: `seriesState`, `Side`, `matchRng` from `@sabung/engine`.
- Produces: `HAND_SIZE: Record<BestOf, number> = {3:10, 4:12, 5:14, 7:18}`; `createSeries(setup: { seed: string; bestOf: BestOf; allowDraw: boolean; A: { faction: Faction; leader: LeaderCard; deck: Card[] }; B: same }): GameState`; `apply(state: GameState, action: Action): GameState` (pure: returns a new state, throws `GwentError` with a readable message on an illegal action); `legalActions(state: GameState, side: Side): Action[]`; `scoreOf(state: GameState): Record<Side, Record<Row | "total", number>>`; `class GwentError extends Error`.

- [ ] **Step 1: Failing tests**
  - hands dealt by `HAND_SIZE`; decks shuffled by seed (same seed → same hands).
  - phase `mulligan`: each side may redraw 0–2 cards once; a 3rd id or a second mulligan throws.
  - first starter = coin by seed (JYP choice comes in Task 7); a turn is play-one-card or pass; after a pass that side cannot play; the other side keeps playing alone; round ends when both passed.
  - round winner gets the game (`games` grows), starts the next round; boards go to discard; no draws between rounds.
  - **tie:** a tied round → if exactly one side is SM it wins, else `matchRng(seed,"tie",round)` flip; event `{kind:"tieFlip"}` logged. (Review Focus 3) both hands empty: series still ends — loop `pass,pass` and assert `result !== null` within `bestOf` rounds.
  - series end via `seriesState(bestOf, games)`; Bo4 2–2 with `allowDraw` → `result "D"`; (Review Focus 5) `createSeries({bestOf:4, allowDraw:false})` throws `"Bo4 is only played where a draw is allowed"`.
  - `scoreOf` sums unit strengths per row and total.
  - `legalActions` never contains an action `apply` rejects (fast-check: 200 random games playing random legal actions to the end).
- [ ] **Step 2: Run → FAIL.** **Step 3: Implement.** Keep `apply.ts` the dispatcher (≤ 300 lines); card-play effects are a hook `playUnit/playSpecial` that Tasks 5–6 fill. **Step 4: Run → PASS.** **Step 5: Commit** `feat(gwent): series flow`

### Task 5: Unit abilities and heroes

**Files:** Create `src/effects/units.ts`; modify `src/game/apply.ts` (play hook), `src/game/score.ts`; test `src/effects/units.test.ts`.

**Interfaces:** Produces `playUnit(state, side, card: UnitCard, row: Row, targetId?: string): GameState`; score pipeline order (W3): base → incident (non-hero → 1, or half with `halfIncidents`) → chemistry (× count of same-group chemistry cards in the row) → leader aura (+1 per other aura card in the row, not itself) → fanchant/double-row (× 2) — heroes skip every step.

- [ ] **Step 1: Failing tests** (one each): All-rounder needs `row` of vocal/dance and stays; Leader aura +1 to others only; Chemistry 3 same-group in a row → each ×3, still ×3 under fanchant then ×2; Collab goes to the rival's row and draws 2 for the owner (draws only if deck has cards); Comeback replays a non-hero unit from own discard (`targetId`), refuses a hero/special, does nothing on an empty discard; Full unit plays every same-group fullUnit card from the deck at once, each once (Review Focus 1: no mates left → just the card); Savage destroys the rival's strongest non-hero units in that row only if the row ≥ 10; heroes immune to all of the above.
- [ ] **Step 2: FAIL. Step 3: Implement. Step 4: PASS. Step 5: Commit** `feat(gwent): unit abilities and heroes`

### Task 6: Special cards

**Files:** Create `src/effects/specials.ts`; modify `src/game/apply.ts`; test `src/effects/specials.test.ts`.

**Interfaces:** Produces `playSpecial(state, side, card: SpecialCard, row?: Row, targetId?: string): GameState`.

- [ ] **Step 1: Failing tests:** Mic feedback/Smoke machine/Power cut set the matching row on BOTH sides (vocal/dance/rap) and go to the incident area; Sound check clears all and goes to discard; Fanchant needs a `row`, max one per row (a second throws), doubles non-hero units; Dispatch removes every non-hero unit with the highest current strength on the whole board, both sides, ties all die (Review Focus 2), heroes stay, nothing happens when only heroes are on board; Stand-in swaps a non-hero own unit back to hand and puts a 0-strength Stand-in on the board, refuses heroes (Review Focus 4: Stand-in a Collab card, replay it → draws 2 again); every played special lands in the right pile at round end. Every effect logs a `GameEvent` whose `detail` names the affected card ids (`hit`, `knockedOut`, `swapped`, `gained`) — Phase 3's special-card photos (spec §6.2) read them.
- [ ] **Step 2–5** as above. Commit `feat(gwent): special cards`

### Task 7: Faction abilities and leaders

**Files:** Create `src/effects/factions.ts`, `src/effects/leaders.ts`; modify `src/game/series.ts`, `src/game/apply.ts`; tests beside.

**Interfaces:** Produces `applyLeader(state, action: Extract<Action, {type:"leader"}>): GameState`; faction hooks `onRoundWon`, `onRoundEnd`, `onTie`, `onSeriesStart`, `onGameStart`.

- [ ] **Step 1: Failing tests:** HYBE draws 1 after each round it wins; SM wins tied rounds (SM vs SM → flip); JYP side gets phase `chooseStarter` before mulligan (both JYP → coin); YG keeps one random unit (seeded) on its board after each round; The Idols at the start of the deciding game (a game where either side is one win from the target) puts 2 random units from its discard on its board, once per series. One test per leader ability in spec §6.5 (18), each usable once per series (a second use throws), `cancelLeader` used first makes the rival's leader unusable, `halfIncidents` halves instead of setting 1, `extraCard` gives +1 card when the series starts (passive, `leaderUsed` true from the start).
- [ ] **Step 2–5.** Commit `feat(gwent): faction abilities and leaders`

### Task 8: AI player

**Files:** Create `src/ai/ai.ts`; test `src/ai/ai.test.ts`.

**Interfaces:** Produces `aiAction(state: GameState, side: Side, level: AiLevel): Action` (pure, seeded by state; never mutates).

- [ ] **Step 1: Failing tests:** always returns a member of `legalActions` (fast-check, 300 random states from random play); handles `chooseStarter` and `mulligan` (mulligans away its weakest cards on hard/expert); passes when it already leads and the rival has passed; passes early in a lost round when it is behind by more than its best playable swing (hard/expert) to save cards; uses its leader at most once; expert beats easy ≥ 70% of 200 Bo5 series with mirrored decks; same state → same action.
- [ ] **Step 2: FAIL. Step 3: Implement** — one-ply evaluation: for each legal action, `scoreOf` after it (+ card advantage weight by level); easy adds seeded noise and 20% random legal moves, normal 8%, hard 2%, expert 0%. **Step 4: PASS. Step 5: Commit** `feat(gwent): AI player`

### Task 9: Balance simulator — PHASE 1 GATE

**Files:** Create `src/balance/simulate.ts`, `src/balance/balance.test.ts` (runs only with `BALANCE=1`).

**Interfaces:** Produces `simulateMatchups(pool, opts: { series: number; bestOf: BestOf; level: AiLevel; seed: string }): { pair: [Faction, Faction]; winsA: number; winsB: number; draws: number }[]`.

- [ ] **Step 1:** Test (always on): `simulateMatchups(pool, { series: 10, … })` returns 15 pairs (5 mirrors + 10 cross) and every series ends.
- [ ] **Step 2:** Run with `BALANCE=1`: `BALANCE=1 pnpm --filter @sabung/gwent test balance` → prints a 5×5 win-rate table for 1,000 Bo5 series per pair at expert, both seats swapped half the time; and the hand-size check: share of series where a side ran out of cards before the end, per BoN.
- [ ] **Step 3: GATE** — all gwent tests green, typecheck green, `pnpm --filter @sabung/engine test` still green (golden snapshot untouched), table saved to `docs/superpowers/plans/2026-12-01-balance.md`. If any faction wins > 55% overall, or > 25% of Bo7 series run a side out of cards, report and propose a tuning (hero strength / hand size) to the user; do not tune silently.
- [ ] **Step 4: Commit** `feat(gwent): balance simulator + first report`; update `docs/PROGRESS.md` + the memory note; ask the user to approve the Phase 1 gate.

---

## Phase 2 — Career world (own plan after the Phase 1 gate)

Scope (spec §5, §9): world choice + database name (`data/storageChoice.ts`, `data/engineClient.ts`), Career start copy (idols, groups, ratings, current league rosters, settings, branding; photos read from the normal photo folder), player idol (existing / custom replaces the league's lowest-rated, stored id), cloud sync off in Career, `playSeason` keeps the player's matches pending, `acceptMatch` method `gwent`, saved live series + per-round scores, New career with typed confirmation. **Gate:** e2e — start a career (existing + custom idol), bulk play skips the player's match, accept a scripted Gwent result and a Simulate, every panel shows career data, the normal database checksum is unchanged, main bundle budget unchanged.

## Phase 3 — UI and motion (own plan after the Phase 2 gate)

Scope (spec §7, mockups 01–11, motion storyboard): FIRST the Gelanggang board + a **Practice match** panel (user, 2026-12-01: test a game without a season or a set match — pick both factions, leaders, AI level, Bo3/4/5/7; nothing saved), then hand, panels, effect previews, play-by-play, redraw, game won, series result, Before the match, deck builder, Career Home, phone layout, the six animations + series won, reduced motion; all lazy-loaded; faction names from spec §6.3 (not the mockup's old names). Runs `ui-consistency:finding-patterns` first. **Gate:** e2e plays a full Bo3 through the UI against the AI, screenshots desktop + 375 px, axe clean, user approval.
