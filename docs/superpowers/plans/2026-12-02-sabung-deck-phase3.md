# Sabung Deck Phase 3 — Board, Practice match and Career screens Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Every task that changes what the user sees runs ui-consistency:implementing against the checklist below, then ui-consistency:verifying.

**Goal:** Play Sabung Deck in the browser: the Gelanggang board, a Practice match panel to test the game without a season
(built first, user 2026-12-01), then the Career screens that play the player's own pending matches as Gwent.

**Architecture:** The game runs on the main thread from `@sabung/gwent` (pure, fast) inside a lazy chunk: a whole-screen
Radix dialog (the `RaceDialog` pattern) lazy-loads `GwentStage`, which owns one series through a small session store
(`useGwentSession`: state, selection, AI turns with a think delay). Nothing in the main bundle imports `@sabung/gwent`.
Practice lives in Studio like the Marble Race panel; Career hooks into the existing match dialog for the player's
matches and uses the Phase 2 `career(call)` API (start, live save, accept).

**Tech Stack:** React 19, TanStack Start/Query, Tailwind v4 tokens, Radix Dialog, Vitest + Testing Library, Playwright + axe.

**Spec:** `docs/superpowers/specs/2026-12-01-gwent-career-design.md` (§6 rules, §6.2 special-card photos, §7 screens + 7.1
Practice, §9 saved). Mockups: `design/mockups/sabung-deck/` (Main, Mulligan, GameEnd, Result, PreMatch, Deck, Hub,
PickIdol, Cards, Motion, Phone; `node design/mockups/sabung-deck/server.mjs` → :5192). Faction names from spec §6.3, NOT
the mockups' old names. Phases 1–2 are done (`packages/gwent`, Career world).

## Global Constraints

- UI text English; colours/sizes only from `packages/ui/src/tokens.css` (+ `fightNight.css`); type scale stops at
  `text-3xl` plus the theme's `text-section/headline/hero/ornament`; no outlined boxes (design brief: fills and lines only).
- The game is a lazy chunk: the main bundle must not grow beyond Phase 2's 206.1 KB gzip (`pnpm --filter @sabung/web budget`).
- Works at 375 px (mockup Phone) and at sm 640 / md 1024 / lg 1440. Reduced motion: short fades only.
- AI plays at the player's pace: think 0.8–1.6 s per action (spec §6.6). Same seed + same actions = same game.
- Files ≤ 300 lines, one job each; screens in `pages/`, pieces in `components/gwent/`, saving/loading in `data/`.
- Never change the normal world's data; Career writes only through `career(call)` and `playSeason`.
- Node on PATH first: `export PATH="/c/Program Files/nodejs:$(cygpath "$APPDATA")/npm:$PATH"`.

## Review Focus

1. Closing the tab mid-series in Career → reopening offers Resume with the same hands and board (live state saved
   after every action). Test: Task 8.
2. A card that needs a choice (All-rounder row, Comeback target, Stand-in target, leader targets) — the player can
   cancel the choice without spending the card; Play stays disabled until the choice is made. Test: Task 3.
3. The player's hand empty while the AI keeps playing — only Pass/leader remain, the AI finishes the round alone, no
   stuck "your turn". Test: Task 3.
4. A tied game — the Spotlight flip shows who won it and why (SM or flip) before the next game starts. Test: Task 4.
5. Phone width 375 px — board, hand and both panels reachable without horizontal page scroll. Test: Task 6.

## UI checklist (ui-consistency:finding-patterns, read 2026-12-02)

Board + Practice against **game screen** (a whole-screen interactive play surface opened from a panel) — from the Marble
Race (`pages/studio/marble.tsx`, `components/marble/*`), reference chosen (level 7: the only other game, added
2026-11-18); family = 2 whole-screen dialogs (`RaceDialog`, `GrandFinalCelebration`) of 2 candidates in `apps/web/src`.

- [ ] whole-screen holder — Radix `Dialog.Root/Portal/Content className="fixed inset-0 z-50"`, `Dialog.Title` sr-only,
      `aria-describedby={undefined}` — 2 of 2 (search `Dialog.Content[^>]*fixed inset-0`)
- [ ] game stage — `lazy(() => import("./GwentStage"))` inside `Suspense` with a "Loading…" `score` line — the reference
      (RaceDialog), level 3/7
- [ ] stage controls — buttons as native `<button type="button">`, toggles with `aria-pressed`, grouped `role="group"
      aria-label` — the reference (MarbleStage BTN)
- [ ] practice panel — a Studio page: `PageHeader tag/title/note` + `<section className="studio-section"
      aria-labelledby>` with an `h2.font-display` — the reference (`studio/marble.tsx`); menu item in `shell/nav.ts`
      Studio space beside "Marble Race"
- [ ] option rows — the `Choice` chips (`components/marble/Choice.tsx`), moved to `components/Choice.tsx` because a second
      area now uses it (extraction: shared piece in the page's own app, level 4) — ASK the user before moving (see below)
- [ ] idol pickers — `SearchableIdolSelect` + `IdolPhoto` from `@sabung/ui` — the shared pieces (TestRace)
- [ ] labels and numbers — the shared classes `kicker`, `tag`, `score`, `chip` (86 files use them) — level 4
- [ ] primary action — `Button variant="primary"` from `@sabung/ui` (132 files import `@sabung/ui`); stage buttons use
      the stage BTN style of the reference
- [ ] card art — the idol photo through `IdolPhoto`/`useIdolSource().photo(id, 256)`; specials use an idol photo per
      spec §6.2 (dynamic), washed in the effect colour + effect icon badge (mockup Cards)
- [ ] errors — `notify()` (`data/notices.ts`) for failures; never a new message box — the shared helper
- [ ] colour, spacing, type through the theme (`--color-*` roles + `tier-*` for strength badges, `--radius-card`,
      `text-*` steps, `--ease-spring`, `animate-rise/fade-in`); motion off under `prefers-reduced-motion`
- [ ] not copied from the Marble Race: its 3D canvas, speed/camera controls, F1 points and marble colours; and nothing of
      the mockups' `sd.css` literals (matched to tokens instead)

Open question for the user (asked once, before Task 5): move `Choice` to `components/Choice.tsx` (shared) — or copy it
into `components/gwent/`. Default until answered: import it from `components/marble/Choice.tsx` as is (no move).

---

## File map

```
apps/web/src/data/gwentPool.ts          idols + rosters → IdolIn[] for buildCardPool (custom player idol excluded)
apps/web/src/gwent/session.ts           useGwentSession: state, selection, choices, AI turns (think delay), onAction
apps/web/src/gwent/gwentText.ts         GameEvent → English play-by-play line
apps/web/src/gwent/specialPhoto.ts      which idol photo a special card shows (spec §6.2)
apps/web/src/gwent/matchRounds.ts       GameState → RoundResult[] in match orientation
apps/web/src/components/gwent/
  GwentDialog.tsx      whole-screen holder (lazy GwentStage)
  GwentStage.tsx       default export: board layout + overlays, owns the session
  CardView.tsx         one card (photo, strength badge, ability icon, hero tag, special wash)
  BoardRows.tsx        a side's 3 rows: row score, Fanchant slot, incident, cards
  HandFan.tsx          the player's hand
  CornerPanel.tsx      left: AI corner, series score + lightsticks, your corner, Pass, Leader
  PlayPanel.tsx        right: stage incident, selected card + effect preview + Play/Cancel, play-by-play
  ChoiceLayer.tsx      row / target / leader-target pickers
  Overlays.tsx         ChooseStarter, Redraw, GameWon (+ tie flip), SeriesResult
  gwent.css            the six animations + series won (reduced motion: fades)
apps/web/src/pages/studio/deck.tsx      Sabung Deck panel: Practice match (+ link to the deck builder in Career)
apps/web/src/components/gwent/PracticeSetup.tsx
apps/web/src/components/career/{WorldSwitch,CareerHome,PickIdol,BeforeMatch,DeckBuilder}.tsx
apps/web/src/pages/index.tsx            career world → CareerHome
apps/web/src/pages/career/deck.tsx, apps/web/src/pages/career/start.tsx
apps/web/src/components/play/PlayMatchDialog.tsx   player's match in the career world → BeforeMatch
apps/web/e2e/gwentPractice.e2e.ts, apps/web/e2e/careerGwent.e2e.ts
```

---

### Task 1: Game data helpers (pure)

**Files:** Create `data/gwentPool.ts`, `gwent/gwentText.ts`, `gwent/specialPhoto.ts`, `gwent/matchRounds.ts`; tests beside.

**Interfaces:**
- `idolsForCards(idols: { id; name; groupName; rating; role }[], rosters: Record<string, string[]>, exclude: string[]): IdolIn[]`
  (league = the roster code she is in, else null).
- `eventLine(e: GameEvent, names: (cardId: string) => string, you: Side): string | null` (null = not shown).
- `specialPhoto(state: GameState, side: Side, card: SpecialCard, where: "hand" | "stage"): string | null` (idol id).
- `roundsForMatch(state: GameState, playerSide: Side, playerIsMatchA: boolean): RoundResult[]` (scores + winner per game,
  flipped when the player is the match's idolB).

- [ ] **Step 1: Failing tests:** custom player excluded and league from rosters; `eventLine` for play, pass, collab
  (gained 2), dispatch (knocked out names), tieSM/tieFlip, gameWon ("You take game 2, 41–35"), leaderUsed;
  `specialPhoto` per §6.2 (hand: an idol from your deck, Dispatch = who it would hit now; stage Fanchant = row's
  strongest, Stand-in = swapped idol, incident = hit hardest, Sound check = gained most, Dispatch = knocked out);
  `roundsForMatch` both orientations incl. a tied game.
- [ ] **Step 2–4:** FAIL → implement → `pnpm --filter @sabung/web test` PASS + typecheck.
- [ ] **Step 5: Commit** `feat(deck-ui): game data helpers`

### Task 2: Session store

**Files:** Create `gwent/session.ts`, test `gwent/session.test.ts`.

**Interfaces:** `useGwentSession({ start: GameState; you: Side; level: AiLevel; thinkMs?: [number, number]; onAction?: (s: GameState) => void })`
→ `{ state, selected, choice, select(cardId|null), choose(row|targetId), play(), pass(), useLeader(args), legal }`.
AI actions come from `aiAction` after a seeded delay in `thinkMs` (default [800, 1600]; tests pass [0, 0]); the AI also
answers chooseStarter/mulligan for its side; `onAction` runs after EVERY applied action (Career saves the live state).

- [ ] **Step 1: Failing tests** (`renderHook`, fake timers): a full Bo3 between the hook's "you" (always first legal
  action) and the AI ends with `state.result`; the AI never acts on your turn; your empty hand → only pass/leader legal
  and the AI finishes the round (Review Focus 3); `onAction` called once per action; same start + same actions = same end.
- [ ] **Step 2–4.** **Step 5: Commit** `feat(deck-ui): game session`

### Task 3: Board, hand, panels, choices

**Files:** Create `CardView`, `BoardRows`, `HandFan`, `CornerPanel`, `PlayPanel`, `ChoiceLayer`, `GwentStage` (layout
only + session wiring); tests `components/gwent/board.test.tsx` (Testing Library).

Layout (mockup Main): left `CornerPanel` (AI corner: leader photo, faction + ability line, hand/deck/discard counts; series
score `A–B` with lightsticks per game; your corner + counts; Pass; Leader button with its ability text), centre the AI's
rows Rap→Dance→Vocal, a centre bar (totals, "Gelanggang · Game n of N", whose turn), your rows Vocal→Dance→Rap, the
hand fan under; right `PlayPanel` (stage incident, selected card big + "Preview" line from applying the action to a
copy: score change and who it hits, Play/Cancel, play-by-play newest first). Clicking a hand card selects it; Play
applies; a card needing a choice opens `ChoiceLayer` (row buttons for an All-rounder; click a highlighted board card
for Stand-in/Comeback; a list for leader targets).

- [ ] **Step 1: Failing tests:** renders both sides' rows with row and total scores from `scoreOf`; heroes show HERO and
  no change badge; selecting a Dispatch shows the preview naming the knocked-out idols; an All-rounder shows Vocal/Dance
  and Play stays disabled until one is picked, Cancel keeps the card in hand (Review Focus 2); Pass disabled when not
  your turn; Leader disabled once used or cancelled; every control is a button with a name (axe in Task 7).
- [ ] **Step 2–4.** **Step 5: Commit** `feat(deck-ui): the Gelanggang board`

### Task 4: Overlays

**Files:** Create `Overlays.tsx`; extend `board.test.tsx`.

- JYP chooseStarter ("You start" / "They start"); Redraw (mockup Mulligan: your hand, pick up to 2, "Redraw n & start" /
  "Keep all"); Game won (mockup GameEnd: YOU TAKE IT / THEY TAKE IT, game score, series score, row by row, why — from the
  game's events, "going into game n" with who starts); Tie: the Spotlight flip ("SM wins its ties" or "The spotlight
  picks …") before Game won (Review Focus 4); Series result (mockup Result: final series score, game-by-game scores, MVP
  card = the player's card with the most strength played, actions passed in by the caller).
- [ ] **Step 1: Failing tests** for each overlay's text and actions (Redraw sends the 0–2 chosen ids; a tie shows the
  flip line naming SM or the spotlight).
- [ ] **Step 2–4.** **Step 5: Commit** `feat(deck-ui): redraw, game won, tie flip, series result`

### Task 5: Practice match (first playable) + whole-screen holder

**Files:** Create `GwentDialog.tsx`, `PracticeSetup.tsx`, `pages/studio/deck.tsx`; modify `components/shell/nav.ts`
(Studio: "Sabung Deck" → `/studio/deck`, after "Marble Race"); e2e `apps/web/e2e/gwentPractice.e2e.ts`.

Practice (spec §7.1): your faction + leader, AI faction + leader (or random), AI level (Easy/Normal/Hard/Expert), Bo3/4/5/7,
decks = auto (`buildAiDeck`; yours at Expert strength), "Start practice". Cards come from the current world's idols
(`idolsForCards` + `buildCardPool`); the seed is new each start; nothing is saved. Series result actions: "Play again",
"Close".

- [ ] **Step 1: Write the e2e:** open `/studio/deck`, Bo3, AI Easy, start; redraw "Keep all"; then loop: on your turn
  play the first hand card (picking the first row/target offered) or Pass when the AI leads after it passed; until the
  series result shows; Close. Screenshot `test-results/gwent-board.png` mid-game; axe clean on the panel and the board.
- [ ] **Step 2:** FAIL → build → PASS. `pnpm --filter @sabung/web budget` main chunk ≤ 206.1 KB.
- [ ] **Step 3: Commit** `feat(deck-ui): practice match`. Tell the user the Practice match is playable on the dev server
  (`pnpm --filter @sabung/web dev` → Studio → Sabung Deck) — no stop, carry on.

### Task 6: Motion + phone layout

**Files:** `gwent.css`, small changes in the board components; extend the practice e2e at 375 × 812.

Motion storyboard (mockup Motion): play-card arc + gold ring; Fanchant wave on the row; Dispatch flash + EXPOSED stamp;
incident smoke / mic feedback over the row; AI think = spotlight pulse on its corner + PASS slam; game won LED strobe +
lightstick lights; series won gold burst (reuse `GrandFinalCelebration`'s pieces where they fit). Reduced motion: fades
only (the existing `prefers-reduced-motion` blocks in tokens.css are the pattern). Phone (mockup Phone): panels become a
top strip (scores, turn) and a bottom sheet (selected card + log); rows stack; hand scrolls sideways inside its own strip.

- [ ] **Step 1:** e2e at 375 px: no horizontal page scroll (`scrollWidth <= innerWidth`), the hand and Pass reachable,
  screenshot `test-results/gwent-board-phone.png` (Review Focus 5); a unit test that `matchMedia(reduce)` swaps the
  animation classes for fades.
- [ ] **Step 2–4.** **Step 5: Commit** `feat(deck-ui): motion and phone board`

### Task 7: Career entry — world switch, Career Home, pick or create your idol

**Files:** Create `components/career/WorldSwitch.tsx` (header control "Sabung Idol | Career", `switchWorld`),
`CareerHome.tsx` (mockup Hub: your idol, league + place, next pending match with Play, Resume when a live series exists,
decks, New career → Settings › Danger Zone), `PickIdol.tsx` + `pages/career/start.tsx` (mockup PickIdol: existing idol
search or the custom form, league picker; the Phase 2 rules); modify `pages/index.tsx` (career world → CareerHome, or
`/career/start` when no career), `components/shell/Header.tsx` (WorldSwitch). Remove `/dev/career`'s start form (keep the
page's fingerprint for tests).

- [ ] **Step 1: Failing tests:** WorldSwitch shows the current world pressed and switching calls `switchWorld`;
  CareerHome with no career sends to start; with a live series shows Resume first.
- [ ] **Step 2–4.** **Step 5: Commit** `feat(deck-ui): career home and start`

### Task 8: Before the match → Gwent → accepted result

**Files:** Create `BeforeMatch.tsx`; modify `PlayMatchDialog.tsx` (career world + a match of the player → BeforeMatch
instead of MatchModal); `GwentDialog` gets `onAction` (save live: `career({kind:"saveLive", live:{matchId, state}})`) and
`onFinish` (`career({kind:"acceptGwent", matchId, rounds: roundsForMatch(...)})`); test + e2e `careerGwent.e2e.ts`.

BeforeMatch (mockup PreMatch): you vs opponent (photos), your deck (faction picker: any faction; saved deck or auto),
AI opponent (faction from her league; West Nation / no league → `pickRandomFaction(seed)`; level `levelForRating`),
series rules (Bo, hand size, tie rule), Play / Simulate (Simulate = `playSeason({kind:"ids"})`). Seed =
`${season.seed}|gwent|${matchId}` (same match → same deal). A saved live series for this match → "Resume" replaces Play.

- [ ] **Step 1: Write the e2e:** start a career (existing idol) via the UI, start the season, Play phase, open her first
  pending match → Before the match → Play (AI Easy forced by a test hook `?ai=easy` honoured only in dev builds) →
  play a few actions → reload → Resume shows the same board (Review Focus 1) → finish → the match shows its result
  with method gwent in the league panel. Then Simulate another pending match.
- [ ] **Step 2–4.** **Step 5: Commit** `feat(deck-ui): play your matches as Gwent`

### Task 9: Deck builder

**Files:** Create `DeckBuilder.tsx`, `pages/career/deck.tsx` (mockup Deck: a tab per faction, the faction's + neutral
cards with filters (row, ability, hero), your deck list with counts (units ≥ 22, specials ≤ 10), leader pick,
`validateDeck` problems shown live, Save → `career({kind:"saveDeck"})`); BeforeMatch uses the saved deck.

- [ ] **Step 1: Failing tests:** adding the 22nd unit clears "Need at least 22 unit cards"; an 11th special is refused
  with the problem text; Save disabled while problems exist; the saved deck loads back per faction.
- [ ] **Step 2–4.** **Step 5: Commit** `feat(deck-ui): deck builder`

### Task 10: PHASE 3 GATE

- [ ] `pnpm test`, `pnpm typecheck` green; full `pnpm --filter @sabung/web e2e` green (known load flakes re-run alone);
  engine golden snapshot untouched; main chunk ≤ 206.1 KB; screenshots desktop + 375 px of board, redraw, game won,
  series result, Before the match, Career Home, deck builder; axe clean on each; ui-consistency:verifying against the
  checklist above.
- [ ] Commit `docs: Sabung Deck Phase 3 gate`; update `docs/PROGRESS.md` + the memory note; ask the user to approve.
