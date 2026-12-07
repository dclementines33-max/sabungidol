# Career Gwent part C — 6 AI tiers + fair AI — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the 4 AI levels with the user's 6 named tiers (picked by the opponent's rating tier), make the AI play only on public information, give every tier every skill, and make lower tiers weaker through seeded mistakes and weaker decks.

**Architecture:** One AI (`packages/gwent/src/ai/`): today's one-ply look-ahead + a public estimate of the rival + skill bonuses on each candidate play; a per-tier profile of mistake chances decides how often it blunders, slips, mistimes or forgets a skill. Deck quality per tier in `deck/aiDeck.ts`. UI only swaps names (and a 6-bar meter).

**Tech Stack:** TypeScript, pnpm monorepo, vitest (+ fast-check), React (apps/web), Playwright e2e.

**Spec:** `docs/superpowers/specs/2026-12-07-career-gwent-part-c-design.md`

## Global Constraints

- Tier ids and UI names (exact): `jelata` "Jelata" (F, D) · `standard` "Standard" (C) · `fineShyt` "Fine shyt" (B) · `biniable` "Biniable" (A) · `majestic` "Majestic asf" (S) · `dewi` "Dewi Pertiwi" (S+). Tier from `tierOf` in `packages/shared/src/tier.ts`.
- Fair play: no AI code reads `rival.hand` or `rival.deck` contents (sizes are fine). The AI does not use SM "peek3" results either (my call: simpler, still fair).
- Every tier runs the same skills; only the profile (mistake chances, card worth) and the deck differ. `dewi` has all mistake chances = 0.
- Dewi deck = today's `expert` recipe exactly (strongest-first, 22 units); Jelata deck = today's `easy` recipe.
- Same state → same action (all randomness via `matchRng(s.seed, …)`).
- Files ≤ 300 lines; Career + Practice only (apps/deck: rename `"expert"` → `"dewi"` only); UI text English.
- Difficulty test = the ladder only (user): each tier beats the tier below in ≥ 60% of Bo5 series. No Dewi cap, no quick Dewi-vs-Jelata test.
- Run only tests that touch the change; long runs (`BALANCE=1`) in the background.

## Review Focus

1. Bo4 (draws allowed) and Bo3/Bo7: mistake and pass logic must stay legal and end every series → the always-legal property test covers bestOf 3 and 4 (Task 3).
2. A Stand-in in hand while the only Collab on the AI's board is a hero, or no Collab at all → no steal attempt beyond `legalActions` (Task 4 test "no steal without a non-hero rival Collab").
3. Rival hand empty (estimate must give 0, AI passes when ahead) → Task 2 test.
4. Peek leader used by the AI (SM `peek3`): the fairness test must still hold → fairness property includes SM sides (Task 2).
5. Old-name leftovers in the web app (a stray `"expert"` → TS error or a blank label) → Task 6 runs `pnpm --filter web typecheck` and greps for old ids.

---

### Task 1: Rename the levels to the 6 tiers (behaviour kept)

**Files:**
- Modify: `packages/gwent/src/types.ts:26` (`AiLevel`), add `AI_LEVELS`, `AI_NAMES` next to it
- Modify: `packages/gwent/src/ai/level.ts`, `packages/gwent/src/ai/ai.ts` (tables keyed by new ids), `packages/gwent/src/deck/aiDeck.ts:11`
- Modify: `packages/gwent/src/ai/ai.test.ts`, `packages/gwent/src/deck/deck.test.ts`, `packages/gwent/src/balance/balance.test.ts`
- Modify: `apps/deck/src/pages/DeckLine.tsx:8`, `apps/deck/src/server/room.ts:47` (`"expert"` → `"dewi"`)
- Modify: `apps/web/src/gwent/careerSeries.ts:34`, `apps/web/src/components/career/DeckBuilder.tsx:32`, `apps/web/src/components/gwent/PracticeSetup.tsx:43` (player side `"expert"` → `"dewi"`), `apps/web/src/gwent/careerSeries.test.ts:27,32`

**Interfaces:**
- Produces: `type AiLevel = "jelata" | "standard" | "fineShyt" | "biniable" | "majestic" | "dewi"`; `AI_LEVELS: readonly AiLevel[]` (easiest → hardest); `AI_NAMES: Record<AiLevel, string>` (UI names above); `levelForRating(rating: number): AiLevel` via `tierOf`.

- [ ] **Step 1: Write the failing test** (replace "levelForRating boundaries" in `deck.test.ts`)

```ts
test("levelForRating follows the idol tier", () => {
  expect([54, 55, 64, 65, 74, 75, 82, 83, 89, 90, 95, 96].map(levelForRating)).toEqual(
    ["jelata", "jelata", "jelata", "standard", "standard", "fineShyt", "fineShyt", "biniable", "biniable", "majestic", "majestic", "dewi"]);
  expect(AI_NAMES.dewi).toBe("Dewi Pertiwi");
  expect(AI_NAMES.majestic).toBe("Majestic asf");
});
```

- [ ] **Step 2: Run it, expect FAIL** — `pnpm --filter @sabung/gwent exec vitest run src/deck` → fails (old ids).
- [ ] **Step 3: Implement.** Until Task 3 replaces the tables, keep behaviour by mapping: jelata=old easy, standard & fineShyt=old normal, biniable & majestic=old hard, dewi=old expert (MISTAKES/CARD_WORTH/`smart`, and `strong` in aiDeck = biniable|majestic|dewi). Update every test's level strings the same way (`LEVELS` = `AI_LEVELS`; "expert" → "dewi", "easy" → "jelata", "normal" → "standard", "hard" → "biniable"). careerSeries.test: rating 93 → `"majestic"`, rating 70 → `"standard"`.
- [ ] **Step 4: Run, expect PASS** — `pnpm --filter @sabung/gwent test` (unit only, no BALANCE) and `pnpm --filter web exec vitest run src/gwent/careerSeries.test.ts`.
- [ ] **Step 5: Commit** — `refactor(gwent): 6 AI tiers by idol tier (behaviour kept)`.

(apps/web typecheck fails on the UI label maps until Task 6; vitest does not type-check.)

### Task 2: Fair AI — public estimate replaces the "Full information" block

**Files:**
- Create: `packages/gwent/src/ai/estimate.ts`
- Modify: `packages/gwent/src/ai/ai.ts` (the `else if (smart(level))` block)
- Test: `packages/gwent/src/ai/fair.test.ts`

**Interfaces:**
- Produces: `estimateRival(s: GameState, side: Side): { best: number; all: number }` — the rival's likely best single swing and its total over its hand, from public info only: strengths of the rival's units seen this series (its board + discard; default mean 6 when none seen), its hand size, its faction and leader (`leaderUsed`). `best = 0` and `all = 0` when the rival's hand is empty. Formula is the implementer's (e.g. best ≈ seen mean + 3, all ≈ hand size × seen mean).

- [ ] **Step 1: Write the failing tests**

```ts
test("fair: swapping the rival's hidden cards (same counts) never changes the AI's move", () => {
  fc.assert(fc.property(fc.integer(), fc.nat(4), fc.nat(4), fc.nat(60), fc.constantFrom(...AI_LEVELS), (n, fa, fb, steps, level) => {
    let s = randomState(n, fa, fb, steps); // random play from a series, as in ai.test.ts
    if (s.phase !== "turn") return;
    const me = s.turn, them = other(me);
    const swapped = withHidden(s, them, otherCards(pool, s, them)); // same hand/deck sizes, different cards
    expect(aiAction(swapped, me, level)).toEqual(aiAction(s, me, level));
  }), { numRuns: 300 });
});
test("estimateRival is 0 when the rival holds no cards", () => {
  const s = spot({}, { hand: [] });
  expect(estimateRival(s, "A")).toEqual({ best: 0, all: 0 });
});
```

`randomState`, `withHidden`, `otherCards` are small helpers in the test file (move `series`/`actor` from `ai.test.ts` into a shared `ai/testSeries.ts` if both files need them). Factions in the property include `sm` (peek leader).

- [ ] **Step 2: Run, expect FAIL** — `pnpm --filter @sabung/gwent exec vitest run src/ai` → the fairness property finds a counter-example (biniable/dewi read the rival hand).
- [ ] **Step 3: Implement** `estimateRival`; in `aiAction` replace `rivalBest`/`rivalAll` with it and delete the `asRival`/`rivalSwings` lines. Keep the rest of the block.
- [ ] **Step 4: Run, expect PASS** — `vitest run src/ai` (fair.test + ai.test). The old "expert beats easy ≥ 55%" test may now fail: delete it here (the ladder in Task 5 replaces it, user decision).
- [ ] **Step 5: Commit** — `feat(gwent): AI plays on public information only`.

### Task 3: Tier profiles and the four mistake kinds

**Files:**
- Create: `packages/gwent/src/ai/profile.ts`
- Modify: `packages/gwent/src/ai/ai.ts` (drop `MISTAKES`, `CARD_WORTH`, `smart`; every tier runs the smart path)
- Test: `packages/gwent/src/ai/ai.test.ts`

**Interfaces:**
- Produces: `type Profile = { blunder: number; slip: number; timing: number; forget: number; mulligan: number; cardWorth: number }`; `PROFILES: Record<AiLevel, Profile>`. Starting values (tune in Task 5):

  | tier | blunder | slip | timing | forget | mulligan | cardWorth |
  | --- | --- | --- | --- | --- | --- | --- |
  | jelata | 0.08 | 0.12 | 0.15 | 0.4 | 0.6 | 2 |
  | standard | 0.04 | 0.08 | 0.1 | 0.25 | 0.4 | 3 |
  | fineShyt | 0.02 | 0.05 | 0.06 | 0.15 | 0.25 | 4 |
  | biniable | 0.01 | 0.03 | 0.03 | 0.08 | 0.1 | 5 |
  | majestic | 0 | 0.01 | 0.01 | 0.03 | 0.05 | 6 |
  | dewi | 0 | 0 | 0 | 0 | 0 | 6 |

- Meaning, per AI move, each rolled with the move's `rng`: **blunder** → a random legal action; **timing** → skip this turn's pass/concede rules (go straight to choosing a play); **slip** → pick the 2nd (or 3rd if present) best play by value instead of the best; **forget** → `skillBonus` returns 0 this turn (Task 4); **mulligan** → keep the whole hand instead of redrawing the 2 weakest. `cardWorth` replaces `CARD_WORTH`. Easy's "dump the biggest swing" branch goes away.

- [ ] **Step 1: Write the failing tests**

```ts
test("profiles: dewi makes no mistakes; every chance falls (or holds) as the tier rises", () => {
  expect(Object.values(PROFILES.dewi).slice(0, 5)).toEqual([0, 0, 0, 0, 0]);
  for (const k of ["blunder", "slip", "timing", "forget", "mulligan"] as const)
    for (let i = 1; i < AI_LEVELS.length; i++) expect(PROFILES[AI_LEVELS[i]][k]).toBeLessThanOrEqual(PROFILES[AI_LEVELS[i - 1]][k]);
});
test("jelata plays a different move than dewi in 10–50% of 300 random states", () => { /* count aiAction(s, side, "jelata") !== aiAction(s, side, "dewi") over randomState(...) */ });
```

Update existing tests: "always returns a legal action" draws bestOf from `fc.constantFrom(3, 4, 5)` and level from `AI_LEVELS`; the mulligan test expects `dewi` → `["u3", "mic"]` and checks `jelata` returns a valid 0- or 2-card mulligan; the pass/concede tests run at `dewi` (and "all levels" only where it says so today — at `dewi` and `majestic`).

- [ ] **Step 2: Run, expect FAIL** — `vitest run src/ai` (no `profile.ts`).
- [ ] **Step 3: Implement** `profile.ts` and wire it into `aiAction` as above.
- [ ] **Step 4: Run, expect PASS** — `vitest run src/ai`.
- [ ] **Step 5: Commit** — `feat(gwent): one AI for every tier, seeded mistakes per tier`.

### Task 4: Skills — Collab steal, Collab timing, Savage/Dispatch timing, faction meta, memory

**Files:**
- Create: `packages/gwent/src/ai/skills.ts`
- Modify: `packages/gwent/src/ai/ai.ts` (value of a play += `skillBonus`; pass rules read `factionNeed`)
- Test: `packages/gwent/src/ai/skills.test.ts`

**Interfaces:**
- Consumes: `Profile.forget` (Task 3), `estimateRival` (Task 2).
- Produces: `type Play = { a: Action; swing: number; cards: number }` (exported from `ai.ts`, today's inline type); `skillBonus(s: GameState, side: Side, p: Play): number`; `factionNeed(s: GameState, side: Side): number` — how much winning the current game is worth beyond 1 (≥ 0), used to bias pass/concede.

Rules (values are starting points; the tests pin the direction, not the number):
1. **Steal:** `p.a` is a Stand-in whose `targetId` is a non-hero unit with `collab` on the AI's own board (a rival spy) → +12.
2. **Collab timing:** own Collab play → +4 when it is one of the AI's first 2 plays this game; −6 when `lead` after it puts the rival ahead and the rival has passed.
3. **Savage / Dispatch:** strength knocked out from the rival (read from the look-ahead state) < 8 and the play does not win the game → −8; ≥ 12 → +3.
4. **Faction meta (`factionNeed`):** AI is HYBE and has won no game yet → +1 (a win draws a card); rival is The Idols and the next game is the decider → +1 for winning now; AI is YG → Savage/Dispatch threat on its kept unit is ignored (no extra rule needed beyond 3). SM tie rule stays in `winsTies`.
5. **Memory:** rival's Dispatch already in its discard/field this series → no penalty for stacking a row; otherwise playing onto the AI's strongest row when that row already ≥ 15 and the rival could still hold Dispatch → −2.

- [ ] **Step 1: Write the failing tests** (spot states built like `spot()` in `ai.test.ts`, level `dewi`)

```ts
test("steals the rival's Collab with a Stand-in", () => { /* A board: rival collab unit "spy" (non-hero); A hand: standIn + units → expect play standIn targetId "spy" */ });
test("no steal without a non-hero rival Collab", () => { /* same but the collab unit is hero → action is not a standIn on it */ });
test("holds Savage on a thin row, fires it on a fat one", () => { /* rival row 3 → not the savage card; rival row 7+7 → the savage card */ });
test("plays its own Collab early in a game", () => { /* round start, hand with a collab and units, rival not passed → collab */ });
test("skills switch off when forget fires", () => { /* skillBonus via a profile with forget 1 → 0 */ });
```

- [ ] **Step 2: Run, expect FAIL** — `vitest run src/ai/skills.test.ts`.
- [ ] **Step 3: Implement** `skills.ts` and add `skillBonus` to the play value in `aiAction` (skipped when the forget roll fires); feed `factionNeed` into the concede rule (concede less when it is > 0).
- [ ] **Step 4: Run, expect PASS** — `vitest run src/ai` (skills + fair + ai tests).
- [ ] **Step 5: Commit** — `feat(gwent): AI skills — Collab steal and timing, Savage/Dispatch timing, faction meta`.

### Task 5: Deck quality per tier, the ladder gate, tuning, part B gate

**Files:**
- Modify: `packages/gwent/src/deck/aiDeck.ts`, `packages/gwent/src/deck/deck.test.ts`
- Modify: `packages/gwent/src/balance/simulate.ts` (add `simulateLadder`), `packages/gwent/src/balance/balance.test.ts`
- Modify: `packages/gwent/src/ai/profile.ts` (tuned numbers)
- Output: `docs/superpowers/plans/2026-12-07-part-c-ladder.md` (written by the gate, like part B's report)

**Interfaces:**
- Produces: `simulateLadder(pool: CardPool, opts: { series: number; seed: string }): { upper: AiLevel; lower: AiLevel; share: number }[]` — for each neighbour pair (standard>jelata … dewi>majestic): `series` Bo5 series, each side with its own tier deck, faction pair `(k % 5, ⌊k/5⌋ % 5)`, seats swapped every other series; `share` = upper's series won (draws ½) / series.
- aiDeck: `STRONG: Record<AiLevel, number>` = share of the non-set fill taken strongest-first `{ jelata: 0, standard: 0.2, fineShyt: 0.4, biniable: 0.6, majestic: 0.8, dewi: 1 }`; extra deck size `pick(1 + round(4 × (1 − STRONG)))` (dewi 22 exactly, jelata 22–26). Dewi must produce the same deck as old `expert` for the same seed (the rng key `aiDeck|${faction}|${level}` changes with the id — keep the key string `"expert"` for dewi and `"easy"` for jelata so seeds and the part B gate stay put).

- [ ] **Step 1: Write the failing tests**

```ts
// deck.test.ts — "all 5 factions × 6 tiers valid; dewi ≥ fineShyt ≥ jelata in total strength; seeded"
// balance.test.ts
test.skipIf(!process.env.BALANCE)("part C ladder: each tier beats the one below in ≥ 60% of Bo5 series", () => {
  const series = Number(process.env.BALANCE_SERIES ?? 400);
  const res = simulateLadder(pool, { series, seed: process.env.BALANCE_SEED ?? "partC" });
  // write the report to docs/superpowers/plans/2026-12-07-part-c-ladder.md, then:
  for (const r of res) expect({ step: `${r.upper}>${r.lower}`, ok: r.share >= 0.6 }).toEqual({ step: `${r.upper}>${r.lower}`, ok: true });
}, 3_600_000);
// plus a fast always-on check: simulateLadder(pool, { series: 4, seed: "t" }) has 5 steps and shares in [0, 1]
```

- [ ] **Step 2: Run, expect FAIL** — `vitest run src/deck src/balance` (no `simulateLadder`, deck test on 6 tiers).
- [ ] **Step 3: Implement** `STRONG` in `aiDeck.ts` and `simulateLadder` in `simulate.ts`.
- [ ] **Step 4: Run the fast tests, expect PASS** — `pnpm --filter @sabung/gwent test`.
- [ ] **Step 5: Run the ladder in the background** — `BALANCE=1 pnpm --filter @sabung/gwent exec vitest run src/balance -t "part C"`; if a step is < 60%, widen the gap in `PROFILES` (more mistakes below / fewer above) or `STRONG`, re-run; then confirm with `BALANCE_SEED=seed2`. Expected: 5/5 steps ≥ 60% on both seeds.
- [ ] **Step 6: Re-run the part B gate at dewi in the background** — `BALANCE=1 pnpm --filter @sabung/gwent exec vitest run src/balance -t "part B"` (switch its `level: "expert"` to `"dewi"`), seeds partB and seed2. Expected: all cross pairs 40–60%, factions 47–53%. If it fails, the AI change shifted faction balance: retune the AI (not the card table) first, and tell the user.
- [ ] **Step 7: Commit** — `feat(gwent): deck quality per tier + part C ladder gate` (include both reports).

### Task 6: UI — tier names in Career and Practice

Before any edit: invoke `design-brief`, then `ui-consistency:adjusting` → `ui-consistency:implementing` → `ui-consistency:verifying` (names-only change to existing screens; the brief decides whether a mockup is needed).

**Files:**
- Modify: `apps/web/src/components/career/CareerHome.tsx:23,56,92` (`AI` map → `AI_NAMES`; copy: "The AI plays her at **Dewi Pertiwi**: fewer mistakes and a stronger deck as her tier climbs.")
- Modify: `apps/web/src/components/career/BeforeMatch.tsx:30,70,95,117` (`LEVELS` → `AI_LEVELS`, 6 bars, label `AI ${AI_NAMES[level]}`; copy "a higher tier means fewer mistakes and a stronger deck")
- Modify: `apps/web/src/components/gwent/CornerPanel.tsx:43`, `apps/web/src/components/gwent/PhoneStrip.tsx` (show `AI_NAMES[level]`)
- Modify: `apps/web/src/components/gwent/PracticeSetup.tsx:14,30` (6 options labelled by `AI_NAMES`, default `"standard"`)
- Test: `apps/web/e2e/careerGwent.e2e.ts`, `apps/web/e2e/gwentPractice.e2e.ts` (update any old level text)

- [ ] **Step 1: Update the e2e expectations** to the new names (e.g. Practice shows the 6 tier names; Career before-match shows "AI <tier name>").
- [ ] **Step 2: Run them, expect FAIL** — `pnpm --filter web exec playwright test e2e/careerGwent.e2e.ts e2e/gwentPractice.e2e.ts -c playwright.fast.config.ts` (local config, see PROGRESS part A).
- [ ] **Step 3: Implement** the label changes.
- [ ] **Step 4: Verify** — `pnpm --filter web typecheck` clean; `grep -rn '"expert"\|"easy"\|"normal"\|"hard"' apps/web/src apps/deck/src packages/gwent/src` shows no AI-level leftovers; the two e2e files pass; `ui-consistency:verifying` report clean.
- [ ] **Step 5: Commit** — `feat(career): 6 AI tier names in Career and Practice`.

### Task 7: Final review, deploy, notes

- [ ] **Step 1:** `ponytail:ponytail-review` of the branch; fix Important findings (re-run touched tests).
- [ ] **Step 2:** `superpowers:verification-before-completion`: gwent unit suite, web unit tests for touched files, the two e2e files, typecheck — all green with output shown.
- [ ] **Step 3:** Deploy right away (release flow, same command as part B in PROGRESS), check the live chunk carries "Dewi Pertiwi".
- [ ] **Step 4:** Add the part C HANDOVER block to `docs/PROGRESS.md` and a log line to the memory note; commit. Wait for the user's "oke" → merge to main, push, Graphify `remember`, Obsidian `SabungDeck/SabungDeck Online.md`.
