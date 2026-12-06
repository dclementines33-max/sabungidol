# Career Gwent part A (board QoL + bugs, PC) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The Career Gwent board gets the Deck Online fixes (card info, discard/deck viewer, drag & drop, leaders shown,
Stand-in HERO fix) in English. It also gets the new mockup parts: a board that fits the screen, crowded rows that stack,
choices sorted best first, a leader pick screen, and Peek that actually shows the cards.

**Architecture:** Copy files from `apps/deck/src/board/` into `apps/web/src/components/gwent/` (board pieces) and
`apps/web/src/gwent/` (pure helpers), translating every Indonesian string to English. Keep the Career's AI session
(`useGwentSession`, `level`, `onAction`, `thinkMs`). New logic is pure helpers with unit tests, then thin components.
`apps/deck` and `packages/gwent` are NOT changed.

**Tech Stack:** React 19 + Tailwind 4 + Vitest + Testing Library + Playwright (apps/web), `@sabung/gwent` engine.

**Spec:** `docs/superpowers/specs/2026-12-07-career-gwent-part-a-design.md` · mockup `design/mockups/sabung-deck/CareerA.html`
(+ `OnlineUX.html` screens 2–3 for the info poster / viewer).

## Global Constraints
- All text English (Career). No Indonesian strings in apps/web.
- PC only: build for ≥1024 px (`lg:` / `max-lg:`, never `md:` for board layout). Do not break the existing narrow layout,
  but do not improve it.
- Never edit `apps/deck/**` or `packages/gwent/**`.
- Files ≤300 lines, one job per file. Design brief: no outlined boxes; fills, gradients, single lines.
- An effect must not return `scrollTo()`'s Promise (block body). Info/viewer/pick layers are portaled to `document.body`.
- Unplayable hand cards use `data-unplayable` (not `disabled`) so they still open info; e2e selects `button:not([data-unplayable])`.
- Tests: `pnpm --filter @sabung/web test -- <files>`; e2e only `apps/web/e2e/careerGwent.e2e.ts` + `gwentPractice.e2e.ts`
  (in the background).

## Review Focus
1. A Stand-in on the board or in the discard never shows HERO (tag, label, info) — Task 1 test.
2. Opening info on a rival hand card is impossible except the peeked ones. The rival deck is never listed — Tasks 2, 8 tests.
3. A 1280×720 window: the whole board stays on screen with no page scroll, even after 5 games and a long play-by-play — Task 4 e2e.
4. Ways to play with equal gains keep the engine's order; a negative gain (e.g. Savage hitting your own idol) shows "−N",
   never "+−N" — Task 6 test.
5. Leader pick: Cancel or Back never spends the leader; step 2 lists the deck only after exactly 2 hand cards are picked — Task 7 test.

---

### Task 1: English card facts + Stand-in HERO fix

**Files:**
- Create: `apps/web/src/gwent/cardFacts.ts` (port `apps/deck/src/board/cardFacts.ts`, English)
- Create: `apps/web/src/gwent/cardFacts.test.ts` (port `apps/deck/src/board/cardFacts.test.ts`, English strings)
- Modify: `apps/web/src/components/gwent/CardView.tsx` (deck changes: `hero = unit.hero && !standIn`, `export tierOf`,
  `data-unplayable` + `aria-label` instead of `disabled`; English labels "strength", ", can't be played yet")
- Test: `apps/web/src/components/gwent/cardView.test.tsx` (port deck test)

**Interfaces:**
- Produces: `cardFacts(state, id, you)` and `leaderFacts(state, side)` with the same signatures/return shapes as the deck
  file. `leaderFacts(...).state` is one of `"Ready" | "Used" | "Always on" | "Cancelled"`. `tierOf(strength): string`.

- [ ] **Step 1:** Port both test files with English expectations; add `it("a Stand-in is never a hero")`: render a
  `CardView` of `{ kind:"unit", standIn:true, hero:true, ... }` → no element with text `HERO`, aria-label has no `hero`.
- [ ] **Step 2:** Run `pnpm --filter @sabung/web test -- cardFacts cardView` → FAIL (module missing / HERO shown).
- [ ] **Step 3:** Port `cardFacts.ts` (English) and the CardView changes. Update existing callers of `disabled` on CardView
  (HandFan) so tests that clicked disabled cards still pass.
- [ ] **Step 4:** Run the same tests + `board.test.tsx` → PASS.
- [ ] **Step 5:** Commit `feat(web): card facts in English, Stand-in no longer shown as HERO`.

### Task 2: Card info poster + discard/deck viewer + leaders always shown

**Files:**
- Create: `components/gwent/CardInfo.tsx`, `components/gwent/cardInfo.css`, `components/gwent/PileViewer.tsx` (ports, English)
- Create: `components/gwent/cardInfo.test.tsx`, `components/gwent/pileViewer.test.tsx` (ports)
- Modify: `components/gwent/CornerPanel.tsx` (deck's `LeaderLine` + openable counts "hand / deck / discard"; keep the
  AI level chip), `BoardRows.tsx` (`onInfo`), `HandFan.tsx` (`onInfo` for unplayable cards), `GwentStage.tsx` (info + pile
  state, render `CardInfo` / `PileViewer`)

**Interfaces:**
- Consumes: Task 1 `cardFacts`, `leaderFacts`.
- Produces: `type InfoTarget = { card: string } | { leader: Side }`, `type Pile = "mine" | "theirs" | "deck"`;
  `CornerPanel` props gain `onInfo(t: InfoTarget)`, `onPile(p: Pile)`; `BoardRows` gains `onInfo(id: string)`.

- [ ] **Step 1:** Port both tests (English). Add to `board.test.tsx`: clicking the rival discard counter opens a viewer
  titled `Rival discard`; there is no button for the rival deck.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Port the components; poster texts per OnlineUX screen 2 in English ("Why 9?", "Skill", "Row", "Hero?",
  "Close ✕ · Esc"); viewer tabs "Your discard", "Rival discard", "Your deck".
- [ ] **Step 4:** Run the gwent component tests → PASS.
- [ ] **Step 5:** Commit `feat(web): card info, discard/deck viewer and leader lines on the Career board`.

### Task 3: Drag and drop

**Files:**
- Create: `apps/web/src/gwent/dropActions.ts` + `dropActions.test.ts` (ports)
- Modify: `HandFan.tsx` (`drag`, `dragging` props), `BoardRows.tsx` (`data-drop`, `accepts`, English drop label
  `Drop here · Vocal`), `GwentStage.tsx` (`usePointerDrag` from `../dnd/usePointerDrag`, `data-drop="stage"` on the pit,
  the drag ghost)

**Interfaces:**
- Produces: `dropActions(state, legal, cardId, target, you): Action[]` (targets `"A:vocal"`, `"card:<id>"`, `"stage"`).

- [ ] **Step 1:** Port `dropActions.test.ts` → run → FAIL.
- [ ] **Step 2:** Port; wire like the deck `GwentStage` (one action → play it; several → select the card so the panel shows them).
- [ ] **Step 3:** Run tests → PASS. Commit `feat(web): drag cards from the hand onto the Career board`.

### Task 4: The board fits the screen + series as one line

**Files:**
- Modify: `components/gwent/sabungDeck.css` (`.sd-board` at ≥1024 px: `height: 100dvh; overflow: hidden`, panels
  `min-height: 0`, the play-by-play and the ways list `overflow-y: auto`), `CornerPanel.tsx` (replace the chip list with
  `<ol class="sd-games">`: one tick per game of `bestOf`, text `G1 31–28` / `G3 live` / `G4`; classes `w` (you) / `l` / `live`)
- Test: `board.test.tsx`, `apps/web/e2e/careerGwent.e2e.ts`

- [ ] **Step 1 (debug first):** Start the `web` preview at 1920×1080 and 1280×720, play into game 3 of a Bo5 practice,
  and find which element makes the page taller than the window (`document.scrollingElement.scrollHeight`). Write the cause
  in the commit message.
- [ ] **Step 2:** Test: Bo5 state with 2 games played → `getAllByRole("listitem", { name: /G\d/ })` has length 5, the third reads `G3 live`.
- [ ] **Step 3:** e2e: at viewport 1280×720 after the redraw, `scrollHeight <= innerHeight + 1`; same at 1920×1080.
- [ ] **Step 4:** Implement → unit + those e2e cases PASS. Commit `fix(web): the Career board fits the screen; series as one line`.

### Task 5: Crowded rows stack sideways

**Files:**
- Modify: `BoardRows.tsx` (the `ol.cards` gets `data-count`, a visible `N IDOLS` label when ≥6), `sabungDeck.css`
  (`.sd-lane .cards { flex-wrap: nowrap }`; `li + li { margin-left: calc(min(0px, (100cqw - var(--n) * 70px) / (var(--n) - 1))) }`
  with `container-type: inline-size` on `.cards` and `--n` = card count; hover/focus-within lifts `translateY(-16px) scale(1.12)`, `z-index: 3`)

- [ ] **Step 1:** Test: a row with 9 idols renders `9 IDOLS` and every card is still a button reachable by role.
- [ ] **Step 2:** Implement; check in the browser that 12 cards in one row stay on one line inside the lane at 1280 px.
- [ ] **Step 3:** Commit `feat(web): crowded rows stack sideways`.

### Task 6: Ways to play, best first

**Files:**
- Create: `apps/web/src/gwent/rankChoices.ts` + `rankChoices.test.ts`
- Modify: `components/gwent/PlayPanel.tsx` (compact list per mockup: gain, what, `you 128 → 146`; top marked `BEST`;
  main button `Play best · +N`; the list scrolls inside the panel)

**Interfaces:**
- Produces: `rankChoices(state: GameState, choices: Action[], you: Side): { action: Action; gain: number; you: number; rival: number }[]`
  where `gain = (after.you − after.rival) − (before.you − before.rival)` using `apply` + `scoreOf`, sorted by `gain` desc,
  stable for ties; `you`/`rival` = totals after.
- Produces: `signed(n: number): string` → `"+18"`, `"0"`, `"−4"` (true minus sign).

- [ ] **Step 1:** Tests: three Comeback targets of strength 4/16/10 → order 16, 10, 4; two equal gains keep input order;
  `signed(-4) === "−4"`, `signed(0) === "0"`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement → PASS.
- [ ] **Step 4:** Wire PlayPanel; PlayPanel test: first list item contains `BEST`, the button reads `Play best · +`.
- [ ] **Step 5:** Commit `feat(web): ways to play sorted best first`.

### Task 7: Leader pick screen

**Files:**
- Create: `components/gwent/LeaderPick.tsx` (portaled full-screen layer, mockup screen 2) + `leaderPick.test.tsx`
- Modify: `GwentStage.tsx` (Leader button: abilities `discard2draw1`, `stealDiscard`, `recallDiscard`, `playAnyIncident`
  open `LeaderPick`; others keep the PlayPanel button)

**Interfaces:**
- Consumes: `rankChoices` (sort targets), `CardView`, `CardInfo` (press-and-hold / right click opens info).
- Produces: `LeaderPick({ state, you, legal, onAct, onCancel })`. For `discard2draw1`: step 1 picks exactly 2 hand cards,
  step 2 shows `state.sides[you].deck` sorted by strength desc, then name. It builds
  `{ type:"leader", side: you, cardIds: [a,b], targetId }` (the engine accepts any 2 hand cards). Other abilities: one step
  over the `targetId`s of `legal` leader actions.

- [ ] **Step 1:** Tests: step 2 not shown until 2 picked; picking a 3rd hand card is ignored; Take calls `onAct` with the
  2 picked ids + target; Cancel and Back never call `onAct`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement per mockup (steps "1 Discard 2 / 2 Take 1", "Going out" column,
  tilted spread, bar "Take Xinyu · discard 2 / Back to step 1 / Cancel"). **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat(web): leader picks on their own screen`.

### Task 8: Peek shows the cards

**Files:**
- Create: `apps/web/src/gwent/peekSeen.ts` + `peekSeen.test.ts`; `components/gwent/PeekReveal.tsx` (mockup screen 3) + test
- Modify: `GwentStage.tsx` (show `PeekReveal` once after your `peek` entry; "Got it" closes), `CornerPanel.tsx` (rival
  hand count gets `👁 N seen` as an eye icon from deckIcons + text, a button opening a viewer of those cards)

**Interfaces:**
- Produces: `peekSeen(state: GameState, you: Side): string[]` = ids from your newest `peek` log entry's `detail.seen` that
  are still in the rival hand.

- [ ] **Step 1:** Tests: no peek → `[]`; after peek → 3 ids; after the rival plays one → 2 ids; PeekReveal renders 3 cards
  and `3 of <rival>'s 7 cards`.
- [ ] **Step 2:** FAIL → implement → PASS. **Step 3:** Commit `fix(web): Peek shows the 3 rival cards`.

### Task 9: Verify + docs

- [ ] **Step 1:** `pnpm --filter @sabung/web test` (gwent folders) + `pnpm --filter @sabung/web typecheck` → green.
- [ ] **Step 2:** e2e in the background: `pnpm --filter @sabung/web exec playwright test careerGwent gwentPractice` → green
  (update selectors to `button:not([data-unplayable])` where they click hand cards).
- [ ] **Step 3:** One screenshot of the board at 1920×1080 vs mockup screen 1; fix visible differences.
- [ ] **Step 4:** Update `docs/PROGRESS.md` (HANDOVER + map), memory note, then ask the user before committing docs/deploying.
