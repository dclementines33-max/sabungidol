# Sabung Idol â€” progress and code map

**Read this first in every new session.** It says where the project stands, where every part of the
code lives and why things are the way they are, so nobody has to read the code file by file. Open a
file only when the task touches it. Keep this file current: update it at the end of every step.

- Spec: `PRD_1.md` (phases in Â§15). UI references: `design/refs/` + `design/NOTES.md`.
- Running log and user decisions: memory note `C:\Users\danim\Documents\Second Brain\Memory\Claude.md`.
- The user writes Indonesian; answer in Indonesian. Plan a phase, wait for approval, then build step by
  step; the user said "run several steps in a row, efficiently" â€” stop only for real decisions.

## ▶ HANDOVER (2026-12-07, Career Gwent part D) — MERGED to main (3fc7ccf), PUSHED, DEPLOYED (version a2c4c952). NEXT: part E (new terms/names) or the follow-ups below
Collab per faction (the user): own cards The Idols 2, HYBE 2, SM 5, JYP 2, YG 1 + neutral Umji (any faction) — pinned in `cards/table.test.ts`; Solar, Soobin, Bome, U became Collab (from second skills, plain share kept 25–30%); Collab is out of the borrowed ≤8% cap. Gates part B + C pass. Follow-ups: Practice uses the career decks, hero power above 10, hand fan clips outer cards, empty-collection message when every card is on tour.
Spec `docs/superpowers/specs/2026-12-07-career-gwent-part-d-design.md`, plan `docs/superpowers/plans/2026-12-07-career-gwent-part-d.md`.
Card v3: `components/gwent/CardView.tsx` + `cardV3.css` (torn poster, faction ink `--ink` from `.f-<faction>`, row seals,
skill stamps via `deckIcons.abilityIcon` + `cardText.ABILITY_SHORT`, sizes by CSS container query, so board widths 40/64px
still pick XS/S). Old card CSS removed from sabungDeck.css. Deck builder v2: `career/DeckBuilder.tsx` (state, save) +
DeckCollection (filters via `gwent/deckFilter.ts`), DeckFlyout (card info dialog), DeckSpine (leader, numbers, problems),
DeckTour, `deckBuilder.css`. Easy to break: `.db` must NOT set `--ink` (it beat `.f-<faction>`, all factions went grey);
"changed" is computed (draft vs last saved/auto deck), never stored, so an edit made during a save stays marked; a move
closes the flyout (a double-click fires two clicks first). Pre-existing, not fixed: the hand fan clips its outer cards.
Part D = cards v2 + deck builder (docx "Update besar Career mode"). Mockups in this worktree, untracked like the old ones: `design/mockups/sabung-deck/CardsD.html` (card v3 = Cards2 torn poster + faction ink HYBE #ffd83d · SM #ff5fa2 · JYP #3d8bff · YG #e4e9ee · The Idols #b07cff, row seals, skill stamps icon+word, sizes L/M/S/XS) and `DeckD.html` (1680×1016: faction as headline, collection washed out with icon filters, info flyout with Put on tour, leader + numbers spine, On tour by row, Save all decks once). Real pool data + photos copied from apps/deck/dist/photos (`deckD.data.js`). launch.json "mockups" :5192. Out of D (Claude's call): hero power above 10 (rules + gates), gacha versions (part H), new terms/names (part E).

## ▶ HANDOVER (2026-12-07, Career Gwent part C) — MERGED to main (49829e9), PUSHED, DEPLOYED (version 0dd6206a). NEXT: part D (card redesign + skill icons)
Worktree `.claude/worktrees/career-c-fa65df` (branch `claude/career-c-fa65df` from main 78855d2, last d11652b). Spec
`docs/superpowers/specs/2026-12-07-career-gwent-part-c-design.md`, plan `docs/superpowers/plans/2026-12-07-career-gwent-part-c.md`.
Part C = 6 AI tiers by the opponent idol's tier (`AI_LEVELS`/`AI_NAMES` in gwent `types.ts`; `levelForRating` via `tierOf`):
Jelata (F,D) · Standard (C) · Fine shyt (B) · Biniable (A) · Majestic asf (S) · Dewi Pertiwi (S+); same in Practice (default Standard).
Fair AI: never reads the rival's hand/deck (`ai/estimate.ts` from seen units + hand size; `ai/fair.test.ts` property). Every tier
has every skill (`ai/skills.ts`: steal a rival Collab with Stand-in, early Collab, hold Savage/Dispatch for ≥8, memory of the
rival's Dispatch, faction need: HYBE first win wanted/denied, Idols decider); lower tiers err more (`ai/profile.ts`: blunder,
slip, timing, forget, mulligan, cardWorth). Decks: `STRONG` share per tier in `deck/aiDeck.ts` (Dewi = old expert deck,
Jelata = old easy; `SEED_KEY` keeps old rng keys). Gates (packages/gwent): ladder `BALANCE=1 npx vitest run src/balance -t "part C"`
(1000 series; each tier ≥60% vs the one below; seeds partC + seed2 pass — the user's only difficulty test) and part B gate
`-t "part B"` now 1600 series (800 too noisy) — passes at Dewi after the user-approved table retune: YG 0-delta → +1 and
plain YG → +2, HYBE 0-delta Chemistry → −1. Easy to break: profile chances must fall tier by tier and stay < 1 for forget and
mulligan (tests); `apply()` look-ahead only on the AI's own actions. Deferred minors: Idols need rule aims at a game whose
revive already fired; skillBonus re-applies each candidate; Bo7 not in AI property tests; SEED_KEY comment; LEVELS alias.

## ▶ HANDOVER (2026-12-07, Career Gwent part B) — MERGED to main (8c6c7e8), PUSHED, DEPLOYED (version cc7f7a8c)
Last fix: DeckBuilder drops saved cards that are gone or moved faction on load (old decks held tripleS in JYP/The Idols →
"X belongs to YG"). NEXT: part C (AI; ai.test expert-vs-easy back to ≥70%).
Worktree `../sabung-idol-career-b` (branch career-b from df8c779, last d816afe; final review done, 3 Important fixed). Spec `docs/superpowers/specs/2026-12-07-career-gwent-part-b-design.md`,
plan `docs/superpowers/plans/2026-12-07-career-gwent-part-b.md`. Rulings: Ahn Yujin hero = Comeback (IVE has no Full Unit set);
strength overrides sm +0.8 hybe -0.8 yg +0.5 jyp +1.4 idols +1.0; SM Collab = 1/3 of its main; Savage rows per faction.
Part B = one frozen Gwent card table `packages/gwent/src/data/cardTable.json` (282 idols, key lowercase "name|group" →
[faction, rows, skill, strength delta]); read via `cards/table.ts` (`entryOf`, `factionOf`). tripleS = YG (cards only). Idol not in
the table → league-letter faction, plain card, rows from role. `cards/abilities.ts` (old recipe) deleted. AI decks faction-first
(`deck/aiDeck.ts`: synergy sets whole, ≤16 set cards, own singles to 16, then own leftovers + Neutral). Balance gate: `BALANCE=1 npx vitest run src/balance -t "part B"`
in packages/gwent (800 series default; seeds partB + seed2 pass; 400 was too noisy). Table generator is a scratch script
(not committed) — retune by editing the JSON or rewriting a generator. Easy to break: strength deltas stay within ±2 (test);
every Chemistry group shares one row (test); ai.test "expert beats easy" lowered to 55% — part C must bring it back to ≥70%.

## ▶ HANDOVER (2026-12-07, Career Gwent part A) — MERGED to main (7091053) + DEPLOYED (version 2dad373b)
Worktree `../sabung-idol-career-a` (branch career-a, from main 2fd31c8). Spec `docs/superpowers/specs/2026-12-07-career-gwent-part-a-design.md`,
plan `docs/superpowers/plans/2026-12-07-career-gwent-part-a.md`, mockup `design/mockups/sabung-deck/CareerA.html` (approved, uncommitted).
User scope (2026-12-07): ignore Deck Online; Career mode only; PC only (no mobile now); parts B–H of the doc
"Update besar Career mode" come later, one at a time (brainstorm → mockup → approval each).
Part A = Deck Online's QoL copied into the Career board (English): card info poster + pile viewer (`CardInfo`, `PileViewer`,
`gwent/cardFacts.ts`), leader line + counts + series ticks in `CornerPanel`, drag to play (`gwent/dropActions.ts`), the board
fits 100dvh (lanes shrink, crowded rows stack), ranked "Ways to play it" (`gwent/rankChoices.ts`), leader pick screen
(`LeaderPick`, discard2draw1 in 2 steps), Peek reveal + "N seen" mark (`PeekReveal`, `gwent/peekSeen.ts`), Stand-in no longer HERO.
Easy to break: apps/web breakpoints are md = 1024 / lg = 1440 (not apps/deck's) — the PC board uses `md:`. Board layers
must render INSIDE GwentStage (inside Radix Dialog.Content): a portal to document.body is aria-hidden and unclickable
there. Esc: `useLayerEsc` closes only the top `.sd.on-info`; GwentDialog ignores Esc while a layer is open. Tailwind
utilities beat `@layer components` rules in sabungDeck.css (use !important in the short-window media query).
Local e2e: `apps/web/playwright.fast.config.ts` (dev server only, NOT committed); e2e boardFit + boardLayers cover layout.
Not pushed to GitHub yet. Deferred minors: Stand-in "Solo" chip; aria-pressed on info-only cards; incident drop-lane labels;
preview hyphen-minus; rankChoices every render; layers stay open over result screens. NEXT: part B (meta rework per faction).

## ▶ HANDOVER (2026-12-02, polish session → the user's next session)

Production = **0b747811**; everything committed on main (last docs commit after 58b5411); only the user's own
CLAUDE.md, .claude/launch.json, AGENTS.md and design/mockups/ stay uncommitted (leave them). FIRST read the skills
table in `~/.claude/CLAUDE.md` (mandatory skills + token habits) and the `design-brief` skill before any UI work.
Done this session: Career world hides 6 panels; Career Home + Before the match redesigned from the approved
mockups Hub2.html / PreMatch2.html; Sabung Idol cards outside Gwent (IdolCardFace); auto-sim of the rest of the round
after her match; header chip "Career ·". NEXT (Claude's suggestion, user to pick):
1. Redesign the other Career/Gwent screens per the brief (their old mockups are box grids): PickIdol (Start your
   career), Deck builder, Series result + game-won screen → mockup v2 first, approval, then build.
2. Card gacha + credits (spec §2 "next update"): brainstorm rules (credits per win, pull price, rarity) → mockup → build.
3. Small: Series result league points + move chips (data not shown yet); header title truncates at 1280 px ("NEW CAR");
   dead `xl:` padding in gwent/GameWon.tsx; check Career Home + Before the match at 375 px by eye.

## ▶ HANDOVER (2026-12-03, deck-online session) — all saved
One-page map for Deck Online: Obsidian `Second Brain/SabungDeck/SabungDeck Online.md` (read it before any Deck Online task).
Everything is committed on `main` (= branch `deck-ux`, worktree ../sabung-idol-deck-ux, same commit); live = 39dfe60f.
Pushed to GitHub 2026-12-03 (origin/main = 26bfff5). Mockups stay uncommitted in
`design/mockups/sabung-deck/` (OnlineUX.html, OnlineDeck.html — both approved). Plan ledger done and removed.
Open small items: Esc closes both the viewer and an info sheet opened from it; rerun buildPhotos with the backup path if
the card list changes; `scripts/smoke.mjs` is flaky against production only (use a browser check). Sabung Idol's own
Gwent still shows a Stand-in as HERO (fixed only in the online copy).

## ▶ DECK ONLINE UX UPDATE (2026-12-02) — MERGED to main + DEPLOYED (version c372ab9a); worktree ../sabung-idol-deck-ux (branch deck-ux)
User asked (Deck Online only, Sabung Idol untouched): Indonesian text, see discards again, drag & drop, every card tappable
for full info, leader info in play, fix Stand-in shown as HERO + other bugs, phone layout, per-faction deck before play,
photos from his Full backup. Spec `docs/superpowers/specs/2026-12-02-deck-online-ux-design.md` + mockup
`design/mockups/sabung-deck/OnlineUX.html` APPROVED; plan `docs/superpowers/plans/2026-12-02-deck-online-ux.md`.
DONE Tasks 1–9 (13 commits 07aad52..HEAD on deck-ux; unit 61/61, e2e 3/3 incl. a 375 px series): the board is now
apps/deck's own copy in `apps/deck/src/board/` (GwentStage, CardView, … + session.ts / testSession.ts; no AI) — edit THAT,
not apps/web. New: `cardFacts.ts` (base vs now + why, skills; leaderFacts ready/used/always on/cancelled),
`CardInfo.tsx` (poster ≥1024 px, bottom sheet below; portaled to body — `.sd` is position:relative), `PileViewer.tsx`
(your discard, rival discard, your deck), `dropActions.ts` (+ usePointerDrag from @web; lanes `data-drop="A:vocal"`,
idols `card:<id>`, pit `stage`), `PhoneStrip.tsx` (rival strip + your line on phones), `cardInfo.css`. Photos:
`node apps/deck/scripts/buildPhotos.mjs "<path>.sabung"` once (287/287, 44 with 1024 px; fflate); later builds keep
them (marker public/photos/.backup). EASY TO BREAK: board breakpoint is 1024 px (use lg:hidden / max-lg:, not md:);
unplayable hand cards are `data-unplayable` (not disabled) so they still open info — e2e selects
`button:not([data-unplayable])`. Bugs fixed: Stand-in HERO tag; phone sheet see-through (--panel undefined); Pass/Leader
missing 768–1023 px; info layer behind the board. Task 10 DONE + DEPLOYED 39dfe60f (mockup `design/mockups/sabung-deck/OnlineDeck.html` approved; live check: deck saved, room-full screen, series starts with the built deck): Room deck line
(`pages/DeckLine.tsx`, Atur deck) → `pages/DeckEditor.tsx` + `DeckSetlist.tsx` + `deck.css`; rules `client/deckRules.ts`,
saved per faction `client/savedDecks.ts` (localStorage `deck-<faction>`); `Pick.cardIds` checked on the server
(`room.ts` deckOf: known ids, no duplicates, validateDeck; else "Deck tidak sah"). Colour helpers are `on-ok/on-bad/on-gold`
(a global `.gold` once recoloured the gold buttons). EASY TO BREAK: an effect must not return scrollTo()'s Promise (new Chrome) —
use a block body; server error texts the page reacts to are shared constants `ROOM_FULL` / `ROOM_NOT_FOUND` in protocol.ts. Live check 2026-12-02: real browsers 3/3 (both lock in at once, a move goes through). NOTE: `scripts/smoke.mjs` (Node WebSocket) is flaky against PRODUCTION only — a message sent right after another socket closes is sometimes held until the next one (5/5 ok on local wrangler dev); check prod with a browser script instead. Photos are baked in BOTH checkouts (main + worktree).

## ▶ SABUNG DECK ONLINE (2026-12-02) — LIVE https://sabung-deck.sabung-api.workers.dev (version 3329021b, main f7651df)
User: Gwent on its own site, 2 players online via a link; data built in (repo photos `seed/idols.json`, 235/287 cards
matched by name+group, rest placeholder); deck = faction + leader, cards auto (`buildAiDeck`); server holds the game
(Durable Object per room, `viewFor` hides the rival hand). Doc: `docs/superpowers/specs/2026-12-02-sabung-deck-online-design.md`
APPROVED; plan `docs/superpowers/plans/2026-12-02-sabung-deck-online.md`, branch `deck-online` (ledger in
`.superpowers/sdd/2026-12-02-sabung-deck-online/progress.md`). Tasks 1–5 DONE: `apps/deck` (@sabung/deck) = room rules
(server/room.ts), viewFor (hides rival hand/deck + leaky log ids), Worker + RoomObject Durable Object (wrangler.jsonc,
`node scripts/smoke.mjs http://localhost:8790` after `wrangler dev --port 8790`), photos baked by scripts/buildPhotos.mjs
(235/287, gitignored output), useOnlineSession (redraw is simultaneous online). GwentStage got an optional `useSession`
prop. Mockup `design/mockups/sabung-deck/Online.html` APPROVED → Tasks 7–8 DONE (branch deck-online, 8 commits
3eb3027..f7651df, merged to main + DEPLOYED 2026-12-02; live e2e 2/2 + smoke ok): Home (`pages/Home.tsx`), name step for a link opener (main.tsx), Room setup
(`pages/Setup.tsx`), states + board (`pages/RoomView.tsx`, GwentStage with useOnlineSession), `online.css` (`on-` prefix).
Server sends `online` seats ("<friend> dropped out" banner). Web board: StageProps.level optional (no "AI" words for a
human rival). e2e `apps/deck/e2e/online.e2e.ts` (two contexts, whole series, reload mid-game, rematch; `pnpm --filter
@sabung/deck exec playwright test`, ~40 s). Run locally: `pnpm --filter @sabung/deck build` then `wrangler dev --port 8790`
in apps/deck → http://localhost:8790. Deploy (user's word): `pnpm --filter @sabung/deck build && pnpm --filter
@sabung/deck exec wrangler deploy` → sabung-deck.<account>.workers.dev. EASY TO BREAK: main.tsx must import styles.css
FIRST (layer order; else Tailwind base beats the `components` layer). Card v2 parked.

## ▶ CARD V2 MOCKUP (2026-12-02) — waiting for the user's OK
User: other Career screens are fine for now; before the gacha, redesign the Gwent card + card versions for the gacha.
Mockups (not committed, :5192): `design/mockups/sabung-deck/Cards2.html` (game kinds: idol by tier, hero, leader, specials,
incidents, 64/40 px sizes) + `Rarity.html` (5 gacha versions Stage/Encore/Era/Signed/Black Label, draft pull rates);
shared `cards2.css` (`.gc`, "torn poster": no frame, cut corner, torn tier tab, halftone/scratches). Claude's proposal:
versions are cosmetic only (same strength). USER (2026-12-02): mockup "aman so far"; NO automatic photo sync into the
career world (the career copies photo records only at start). He adds gallery photos in the normal world first, then says
go; Claude may use them freely for the gacha (for mockups: ask for a Full backup .sabung, OPFS is unreachable from here).
Next after his go: gacha brainstorm (credits, price, rates, duplicates) → build.

## ▶ SABUNG DECK PHASE 3 DONE — GATE APPROVED (2026-12-02, user: "permainan gwent sudah oke").

DONE (2026-12-02, polish session; DEPLOYED aa6922e3, commits 3c77f43 9179709 8e3fc49 baccd4e + 3-column fix): (1) the Career world hides 6 panels the user agreed have nothing to do
with Sabung Deck / the career — Ranking, Tier List, Arenas, Hall of Shame, Input Data, Marble Race: `NOT_IN_CAREER` +
`spacesIn(world)` in `components/shell/nav.ts` (rail, bottom bar, Ctrl+K), and AppShell shows "Not in the Career world"
on their URLs; spec §2 updated. `data/useWorld.ts` = the world after hydration (WorldSwitch uses it too). (2) Career Home
now matches Hub.html: card with rating + row icon + role, league place / W-D-L / games won from `leagueView(league)`,
form chips (last 5 league results), AI level + Bo/cards chips, Simulate on the stage (`data/simulateMatch.ts`, shared
with Before the match), Coming up with Bo + AI columns (Play kept: it opens Before the match), league table (8 rows
around her, `tr.me`), top story about her from `seasonStory` (else the season's top story), card gacha teaser. The user
said ONLY Career Home bothered him (Sabung Idol screens are fine). Header season chip says "Career · Season 1 · live" in the Career world (no matchday: would need a query in the shell).
USER PICKED auto (2026-12-02): after her match is saved (Gwent or Simulate) `data/playRestOfRound.ts` plays the rest of
that round — a league matchday in every league (target comps + round), a cup round in that cup; her own matches stay
for her (skipsPlayer). If the Play page already played ahead, it adds nothing (no toast).
USER (2026-12-02): Career Home + Before the match looked like "pasted layout, no design" — he wants the design brief
(design/NOTES.md, `penjelasan untuk perubahan keseluru.txt`: bold, experimental, ANTI-GRID, editorial / Swiss punk / spatial,
no boxes, grunge textures) on EVERY screen, also ones with a mockup (the old Hub/PreMatch mockups were a box grid). New
mockups for his approval: design/mockups/sabung-deck/Hub2.html (1680×1016 content area) + PreMatch2.html (1920×1080),
served by launch.json "mockups" (:5192). APPROVED + BUILT + DEPLOYED 5098802b (commit 8689646): Hub2 → CareerHome.tsx +
career/careerHub.css (`ch-`, stacked below 1600 px, the mockup from 1600 px; huge words fit via `--len` + container
units); PreMatch2 → BeforeMatch.tsx + career/careerPreMatch.css (`pm-`, phone first, poster from 1024 px, vertical
names). Photos load at size 1024. The design order is now in the global skill `design-brief` (~/.claude/skills),
`~/.claude/CLAUDE.md`, the project CLAUDE.md and design/NOTES.md: read rules → mockup → approval → build.
RULE (user, 2026-12-02): idol cards outside the Gwent game (and the future gacha) use the Sabung Idol card
(`IdolCard` from @sabung/ui, `.tcg-card`), never the Gwent `sd-card`. Done on Career Home (f1b295c) and PickIdol (58b5411):
`IdolCardFace` (packages/ui IdolCard.tsx) = the card without the idol source, for idols not in this world's database
(PickIdol reads the Sabung Idol world). DEPLOYED 0b747811. Gwent cards stay in the game, deck builder, Before-the-match leader.
RULE (user, 2026-12-02): use the installed skills on every task (table in `~/.claude/CLAUDE.md`: ponytail for code,
design-brief → brainstorming → frontend-design → ui-consistency for UI, systematic-debugging for bugs, TDD for new logic,
verification-before-completion before done) and save tokens (only the tests that touch the change, few screenshots).
RULE: there is NO xl: breakpoint (tokens.css: sm 640 / md 1024 / lg 1440 only) — xl: classes do nothing (one left in
gwent/GameWon.tsx, padding only). Career Home goes 3 columns at min-[1680px] (menu open needs it).
NEXT: card gacha / credits (spec §2 "next update").

### Mockup polish (done)
DEPLOYED to production 3d77c317 (user said deploy; gate not yet approved). Deploy = web build, then `pnpm --filter @sabung/api exec wrangler deploy` (auto mode blocks it: the user switches the permission mode).

NEW RULE (user 2026-12-02, in CLAUDE.md + design/NOTES.md): a screen that has its own mockup is built EXACTLY like it
(layout, colours, sizes, type, decoration) — the mockups were made from the theme tokens. How: `components/gwent/
sabungDeck.css` = sd.css ported with an `sd-` prefix, variables on `.sd`, wrapped in `@layer components` (so Tailwind
utilities on the same element still win — unlayered CSS would beat them). `deckIcons.tsx` = the mockup line icons and
effect colours. Screens: board = Main (GwentStage: CornerPanel left, arena with crowd/ghostword/pit/LED, HandFan,
PlayPanel right), phone = Phone (PhoneStrip, compact lanes, `.sd-dock` sticky hand + Pass; all in the one @media),
Redraw = Mulligan, GameWon.tsx = GameEnd (row by row comes from the `gameWon` log detail `rows`, added in
packages/gwent round.ts — data only), SeriesResult.tsx = Result, BeforeMatch = PreMatch (full-screen Radix dialog),
CareerHome = Hub, PickIdol = PickIdol, DeckBuilder = Deck. Practice panel has no mockup → app look. Key moments per
game: `gwent/gameLog.ts`. Not built (no data yet): Result points and league-move chips (Hub table/form/news: built, see DONE above). Easy to break: `.sd-portrait > span/div` fills the portrait (put chips beside it, not inside).

## Phase 3 build (before the polish)

Plan `docs/superpowers/plans/2026-12-02-sabung-deck-phase3.md` Tasks 1–9 done (commits 0f7e8b3..), gate run: all unit
tests + typecheck green, full e2e 60/3 skipped/1 flaky (wiki Season Progression axe — pre-existing IdolTelemetry.tsx:60
scroll box without tabIndex, random idol). Main bundle 207.5 KB (Phase 2: 206.1). USER NOTICED (2026-12-02): the screens
do NOT look like the mockups yet (structure matches, visuals much plainer) → a visual polish pass per screen, mockup
beside screenshot, values through tokens — proposed, waiting for his go.
Where things are: `apps/web/src/gwent/` (session store, careerSeries, preview, gwentText, specialPhoto, matchRounds,
cardText) · `components/gwent/` (GwentDialog lazy holder, GwentStage, BoardRows, CardView, HandFan, CornerPanel,
PlayPanel, Overlays, PracticeSetup, gwent.css motion) · `components/career/` (WorldSwitch in the header, CareerHome,
PickIdol, BeforeMatch, DeckBuilder) · pages `/studio/deck` (Practice), `/career/start`, `/career/deck`; `/` = CareerHome in
the Career world; `PlayMatchDialog` opens BeforeMatch for the player's match. `components/Choice.tsx` (moved, user).
e2e: gwentPractice (Bo3 through the board, phone + reduced motion), careerGwent (start, play, reload → Resume, result
saved, Simulate, decks, phone), career (Phase 2 gate). Easy to break: card ids are per side (a:/b:); the header's world
switch reads localStorage only after hydration (prerendered shell); a finished career series saves itself.

## ▶ SABUNG DECK PHASE 3 PLAN (2026-12-02)

Plan: `docs/superpowers/plans/2026-12-02-sabung-deck-phase3.md` (10 tasks:
helpers, session, board, overlays, PRACTICE MATCH (first playable, Studio → Sabung Deck), motion + phone, career home +
world switch + start, Before the match → Gwent → accept, deck builder, gate). UI checklist (ui-consistency) inside the
plan: reference = the Marble Race (whole-screen Radix dialog, lazy stage). Open question: move `Choice` to a shared spot.

## ▶ SABUNG DECK PHASE 2 DONE — GATE APPROVED (2026-12-02)

Plan `docs/superpowers/plans/2026-12-01-sabung-deck-phase2.md` Tasks 1–6 done, commits f53d783..9d92d26 on main.
Gate: `pnpm test` all green (web 155, db 65, gwent 78 + 1 skip, engine 193 unchanged, ui 184, shared 38, api 4),
`pnpm typecheck` 7/7, full e2e 59 passed / 3 skipped / 0 failed (incl. `apps/web/e2e/career.e2e.ts`), main bundle
206.1 KB vs 205.6 KB before Phase 2 (+0.5 KB: world switch + the dev route; already over the 180 budget before).
Check page (not in the menu): `/dev/career` — switch worlds, start a career, Simulate / test Gwent result, fingerprint.
NEXT: the user approves the gate → write the Phase 3 plan (FIRST the board + a Practice match panel, user 2026-12-01).

Career world map:
- `data/world.ts` (World, `currentWorld`, `currentDatabase`, `switchWorld` = localStorage "sabung-world" + reload);
  `storageChoice.ts` `CAREER_DATABASE = "sabung-career"`; `engine()` defaults to the current world's database.
- Career start = `careerSource` (normal Worker: "base" backup tables of its current season) → `startCareer` (career
  Worker: import with a fresh seed, player idol, `createCareer`); `data/careerWorld.ts`, dispatcher `data/careerCall.ts`
  (worker.ts has ONE line `career(call)`), typed page handle `data/careerClient.ts` `career(call, database?)`.
- db: `career` row (player idol, custom flag, decks per faction, live series) + `gwent_rounds` (per-round scores,
  match orientation, cascade on match delete), migration 0006; both only in FULL backups; Replace of a full backup
  clears every table, even ones an older file lacks.
- `seasonRunner.skipsPlayer`: bulk play never plays the player's matches; target "ids" (Simulate) may. Normal world has
  no career row → unchanged. `acceptGwent(matchId, rounds)` = method "gwent" + rounds + live cleared.
- Photos: `photoFiles.photoHomes` — the career reads its own folder, then `sabung-idol-photos` (never copied); backups
  and the integrity check read through it; orphans only in the own folder.
- In the career world: no default data, no Season 1 of its own, no cloud sync; Danger Zone "DELETE ALL" = New career.
Easy to break: a reload in the FIRST seconds of creating a database (fresh install or a new career database) breaks
PGlite's OPFS pool — the app offers "Restart database…". Tests must wait for the "<db>.ready" OPFS mark with
`expect.poll(page.evaluate(...))` — `waitForFunction` with an async predicate resolves at once (Promise is truthy).

## ▶ SABUNG DECK PHASE 1 DONE — GATE APPROVED (2026-12-01). Phase 2 plan approved + built (see above)

Phase 2 plan: `docs/superpowers/plans/2026-12-01-sabung-deck-phase2.md` (6 tasks: world → database name, career +
gwent_rounds tables, photos read from the normal folder, start a career from the "base" backup tables, player matches
pending + acceptGwent, /dev/career + gate e2e). Open question to the user: an existing idol in no league — default = she
picks a league and replaces its lowest-rated idol. Not started.


Plan `docs/superpowers/plans/2026-12-01-sabung-deck.md` Tasks 1–9 done, commits 0f1fa64..808777b on main (one per
task; spec + plan committed with Task 1). Gate: `pnpm --filter @sabung/gwent test` 77 pass + 1 skipped (BALANCE),
typecheck clean, `pnpm --filter @sabung/engine test` 193 pass (engine untouched). Balance report:
`docs/superpowers/plans/2026-12-01-balance.md` (re-run: `BALANCE=1 pnpm --filter @sabung/gwent test balance`, ~2 min).
USER PICKED (2026-12-01) the balance fix: each new game both draw 1 + YG keeps at most 2× per series (spec §6.1.6;
round.ts "gameDraw", factions.ts keptUnit). Re-run: HYBE 60.7%, YG 56.6% still > 55%, The Idols 35.8%; ties 7.3%, out
of cards 0%. USER ACCEPTED this balance as is (2026-12-01): no more tuning; Phase 1 gate approved. USER CONFIRMED: in the career world only the player's own matches are Gwent; every other match uses
the normal rating engine (spec §5.1). Phases 2–3 not started.

Code map `packages/gwent/src` (pure, no I/O; every random choice = `matchRng`; cards are never mutated — `cloneState`
copies the containers and shares card objects):
- `types.ts` all shared types (+ `UnitCard.standIn`, `SideState.field` = played Fanchants/incidents until round end).
- `data/sabungConfig.ts` heroes, hero abilities, 18 leaders (with faction), NOT_CARDS, faction/special display names.
- `cards/` strength (tier table), rows (role words), abilities (seeded per faction), pool (`buildCardPool`,
  `factionOfLeague`); `fixtureIdols.json` = 287 idols from the 21 Nov backup (name/group/rating/role/league only).
- `deck/` validate (readable problems), aiDeck (`buildAiDeck`, `pickRandomFaction`, `FACTIONS`).
- `game/` series (`createSeries`, `HAND_SIZE`), apply (dispatcher, turns), legal (`problemOf` = the ONE place that says
  what is allowed; `legalActions` = candidates filtered by it), round (round end, tie rule incl. SM), score (W3 order),
  state (clone/rand/draw helpers), testGame (test helpers + `randomGame`).
- `effects/` units (Collab/Full unit/Comeback/Savage + `scorchRow`), specials, factions (series start, HYBE draw,
  YG keep, The Idols deciding game), leaders (`applyLeader`, `leaderOptions`, `leaderProblem`).
- `ai/` level (`levelForRating`), ai (`aiAction`; hard/expert read the rival hand for pass decisions).
- `balance/simulate.ts` (`simulateMatchups`, `balanceReport`).
Easy to break: Karina's cancelLeader is PASSIVE (W3 White Flame); a leader action that would do nothing is not legal;
a Stand-in on the board = 0-strength hero-flagged unit; Comeback without a target revives the strongest.

## ▶ GWENT CAREER (brainstorm, 2026-12-01)

User wants Witcher 3 Gwent (rules: `Riset dan Prompt Produksi Gwent The Witcher 3.docx` in Downloads, not in git) playable
inside Sabung Idol, re-themed (terms, photos, assets) with a FIFA-career-mode style hub. Brainstorm only, NO code. First
idea sent: idols = unit cards (strength from rating, S+ = Hero), rows from the idol `role` field (Vocal / Dance / Rap; 242
idols: vocal-ish ~180, dance ~95, rap ~85), Leader role = Morale Boost, Muster = same girl group, weather = stage incidents,
board = the 15 arenas. Open question 1: career world separate (own save) or tied to the real Sabung season.
USER DECISIONS (2026-12-01): NO producer/agency gimmick in the career — agencies only as Gwent factions. The user plays
as ONE idol (an existing one or a custom/fake one), shown in database, brackets etc. A whole separate Sabung world (own
seasons + ALL stats identical to the normal ones, own category); everything simulates as usual except the user's idol's
matches = Gwent vs AI, difficulty from the opponent idol's rating. User owns ALL cards for now; later: credits per win +
a gacha panel. Hero and Leader cards: user names them (Claude says how many). Combos (Tight Bond etc.) by simple sensible
rules (e.g. same group), never from career stats. Next open: how one Sabung match maps to Gwent (1 match = 1 Gwent?).
User wants each series game decided by Gwent. Offered (2026-12-01): A each game = a full 3-round Gwent (~120–170 Gwent
per season, hours of play) or B the series = ONE long Gwent, each game = one round, hand size by BoN (Bo3 10, Bo4 12,
Bo5 14, Bo7 18; no draw between rounds) — Claude's pick. "Heavy" = play time, not storage.
USER PICKED B (2026-12-01). Also: a "Simulate this match" button for the user's own matches = yes; AI turns at NORMAL
speed (no speed-up); every animation/visual must be attractive; the board is a NEW arena made for this theme (NOT a
marble-race arena); mockups of every screen first, before any code.
MOCKUPS DONE (2026-12-01): Design canvas https://claude.ai/artifact/QTLQ4yDKJK2km1yLDqaeHy (11 artboards: board,
redraw, game end, series result, career home, pick/create idol, before the match, deck builder, cards & terms, motion
storyboard, phone). Proposed names (user to confirm): game "Sabung Deck", arena "Gelanggang", rows Vocal/Dance/Rap,
Fanchant (Horn), Dispatch (Scorch), Stand-in (Decoy), incidents Mic feedback/Smoke machine/Power cut/Sound check,
abilities Leader aura/Full unit/Chemistry/Collab feature/Comeback/All-rounder/Savage, lightstick = game won, 5 factions
Crimson House/Ice Monarchy/Neon Syndicate/Street Pit/Gold Dynasty, strength by tier (S+ hero 11–15 … F 1).
Local copy (user could not see the canvas): `design/mockups/sabung-deck/` (static HTML + 12 gallery photos, NOT committed;
launch.json "mockups" → http://localhost:5192, index.html shows all 11). Made from the canvas files by a scratchpad
script (sc-for/sc-if/{{holes}} expanded) — after changing the canvas, regenerate or edit both.
USER (2026-12-01): ALL special cards (incl. Dispatch and incidents) use an IDOL PHOTO — Claude's warning that a real
face on the scandal card reads like a real scandal was heard; user chose photos anyway. Mockup style: photo washed in the
effect colour + effect icon badge top-left. USER PICKED DYNAMIC photos (2026-12-01). Rule in the mockups (Claude's call, user may change): in hand = an idol from
your deck (Dispatch = live preview of who it would hit); on stage Fanchant = the row's strongest idol, Stand-in = the
idol it swapped out, incident = the idol it hit hardest, Sound check = the idol who gained most, Dispatch = the idol it
knocked out. FIXED: Collab feature (Spy) and Comeback (Medic) are IDOL cards with an ability, not specials (as in W3).
True specials: Fanchant, Dispatch, Stand-in, 4 incidents.
User OK'd option B as is (2026-12-01): the only W3 deviations are the series format (up to 7 rounds, hand 12/14/18,
first-to-N wins, Bo4 2–2 draw, Skellige ability in the deciding game); every card/ability rule stays W3. CORRECTION:
W3's 22-unit minimum counts neutral cards too, so a faction does NOT need 22 own idols (Cards board text is wrong).
Data: 282 idols in 47 groups (tripleS 24, WJSN 10, TWICE 9, fromis_9 9, A2O LITE 9, Hearts2Hearts 8 …, 6 soloists).
Next open: groups → factions (A: 5 big agencies, rest neutral; B: every group placed in a faction).
USER IDEA (2026-12-01): factions from HIS league split. Read from Downloads/sabung-base-2026-11-21.sabung (base backup;
live data is only in his browser): D1A East Nation League (IVE, KiiiKiii, tripleS…), D1B Hybe.Co, D1C SM Entertainment,
D1D JYP Entertainment, D1E YG Entertainment, D1F West Nation League; D2X is paired with D1X (promotion stays in the
pair, so a letter = a stable faction, 40 idols each). 47 idols in no league (inactive + 5 custom: Ian Augusta Maximilan,
Danica Bellasovski, Serafina Stratovski, Carmen Clementine, Tamara Lynn). Offered: 5 factions = HYBE, SM, JYP, YG +
East&West Nation merged (Skellige), non-league idols neutral (Claude's pick) vs 4 agencies only + both Nations neutral.
USER DECIDED FACTIONS (2026-12-01): 5 factions = THE IDOLS (East Nation, D1A+D2A), HYBE (B), SM (C), JYP (D), YG (E).
NEUTRAL = West Nation (D1F+D2F) + every idol in no league. The user's custom idols are NOT cards at all (not playable as
cards; a custom idol is only the player's own idol). Ability mapping proposed (not confirmed): SM = Northern Realms,
HYBE = Nilfgaard, JYP = Scoia'tael, YG = Monsters, The Idols = Skellige. Mockups still show the old invented faction
names (Crimson House …) — update them in one batch later. Hero/leader counts: verify W3's real numbers before the
user names cards (earlier 24/15 was Claude's guess).
USER (2026-12-01): HYBE = Northern Realms (so SM takes Nilfgaard; JYP Scoia'tael, YG Monsters, The Idols Skellige).
Player idol: a CUSTOM idol → user picks the league, she replaces the lowest-rated idol there (career world only; that
idol becomes a reserve); an EXISTING idol → stays in her own league.
W3 CARD COUNTS (fextralife, 2026-12-01; gamerguides/game8 blocked): heroes 4 per base faction (NR, Nilf, Scoia,
Monsters), Skellige 3 + Neutral 5 (those two from an unverified summary) = 24. Leaders 4 per base faction + Skellige 2
= 18 (some guides say 5 per base faction with an expansion — unconfirmed). So the user names: heroes 4 HYBE, 4 SM, 4 JYP,
4 YG, 3 The Idols, 5 neutral; leaders 4 HYBE, 4 SM, 4 JYP, 4 YG, 2 The Idols. Leader abilities = W3's, re-skinned
(Frost=Mic feedback/Vocal, Fog=Smoke machine/Dance, Rain=Power cut/Rap, Horn=Fanchant, Clear=Sound check). Claude's
call: a hero's strength follows her rating tier but is at least 10.
USER NAMED CARDS (2026-12-01; matched to the 21 Nov backup). Hero strength min 10 (user); W3 also has a 0-strength hero
SPY (which hero: open). HEROES — The Idols: Liz, Jang Wonyoung, Ahn Yujin (IVE) · HYBE: Kim Chaewon (LE SSERAFIM),
Iroha, Pham Hanni, Haerin · SM: Carmen, Ian (Hearts2Hearts, NOT the custom idols), Winter, Karina · JYP: Kim Jiwoo,
Kyujin, Yeji, Ryujin · YG: Ella Gross, Gawon, Sasha, Kim Yuna · Neutral: Umji (VIVIZ), Chanelle Moon (FIFTY FIFTY) +
Danielle (HYBE), Juun (SM), Haewon (JYP) — USER: these 3 STAY in their factions (HYBE 5, SM 5, JYP 5, YG 4, The Idols
3 heroes); NEUTRAL heroes = 2: Umji = hero SPY (strength 0), Chanelle Moon = hero with a free skill (Claude proposes
Medic/Comeback like Yennefer). Balance answer: mild edge for HYBE/SM/JYP, W3 itself is uneven; check with AI-vs-AI
series per faction pair during the build. Default leader abilities = list order per faction (user may swap).
USER RULE: the AI plays the faction of the opponent idol's league (her Gwent faction). USER (2026-12-01): a West
Nation / no-league opponent gets a RANDOM faction per match (neutral is not a playable faction, it has no leaders); the
player picks any faction freely; APPROACH A = a second database for the career world (world switch reloads); the career
world must have every panel (Hall of Champions, Records, etc.) — A gives them for free.
DESIGN DOC written: `docs/superpowers/specs/2026-12-01-gwent-career-design.md` (not committed). Tied-round rule
APPROVED. LEADERS RE-PICKED by the user (doc §6.5 is current; old list above is void): The Idols Liz, Wonyoung · HYBE
Kim Chaewon, Danielle, Pham Hanni, Lee Chaeyoung · SM Seulgi, Juun, Karina, Irene · JYP Yeji, Haewon, Jihyo, Sullyoon
· YG Gawon, Jennie, Asa, Ella Gross; leader idols keep their own cards. HERO ABILITIES = W3 pattern, one per faction,
ability heroes fixed at 10 (doc §6.4): Kim Chaewon + Carmen (user), Yeji, Ella Gross, Ahn Yujin (Claude). Next: user
approves the doc → superpowers:writing-plans.
DOC APPROVED (2026-12-01). PLAN written: `docs/superpowers/plans/2026-12-01-sabung-deck.md` (Phase 1 = new package
packages/gwent, 9 tasks, gate = balance report; Phases 2–3 get their own plans after each gate). Not committed.
Waiting for: user review of the plan + execution method.
LEADERS (abilities per leader not assigned yet) — The Idols: Heejin, Gaeul · HYBE: Solar, Moka, Kazuha, Nagyung ·
SM: Irene, Seulgi, Wendy, Giselle · JYP: Jihyo, Sana, Chaeryoung, Mina · YG: Chuu, Asa, Jennie, Natty.
Still open: groups → factions (agencies), where the player idol starts (league, who she replaces), hero (24) and leader
(15) names from the user, leader powers.

## ▶ KIT (2026-11-18, kit session)

The next project is **UnzureGP**: a marble race of 20 idols inspired by F1, F1 Manager and MotoGP. Results and stats
are saved per season, and each girl group may have at most 2 idols per season (the rest are inactive). Some data comes
from Sabung Idol, and it has its own theme. To reuse code, there is the user skill `idol-app-kit`
(`C:\Users\danim\.claude\skills\idol-app-kit`). It maps which files to copy from the local tag **`kit-v1`** (= 81569e9,
not pushed). Don't move or delete that tag without updating the kit map. If a Sabung change is worth reusing, tag it
`kit-v2` and update the map. Graphify is connected, but no repository is enabled yet (the user does that at
app.graphify.com).

## ▶ HANDOVER (2026-11-18, router-5 → the user's next session)

Production = **524d335d** (Marble Race in the app, below). Everything committed (HEAD 8c063ca); nothing in flight; only
the user's own CLAUDE.md change is uncommitted (leave it). The user is opening a NEW session to discuss the **next big
project**. Earlier hint from the user: the frozen v1 marble prototype (`prototypes/marble-race`, tag
`marble-race-prototype-v1`) is their base for a future big project (they once mentioned ~24 F1-like tracks, reusable
for another project). Ask what the project is before planning. User decided 2026-11-18: competition-panel match rows
do NOT need the arena name (fine as is).

## ▶ RESUME HERE (saved 2026-11-18, router-5 — Marble Race IN THE APP)

**Built (commits cb31bc4, 2a03377, 392a736, 1dae90c), DEPLOYED to production 524d335d (user said "deploy"). Full e2e 56 pass / 3 skip / 2 load flakes (firstOpen second
tab, worker < 10 s; both pass alone).** The user asked: marble race in the app, arenas on
every match, a Marble Race panel, arena stats everywhere. Decisions: old/archived matches stay WITHOUT arena (no
backfill); LED = automatic (competition name, both idols, competition logo) + the user's own pictures.
- **Data:** `matches.arenas text[]` (migration 0005; null = before arenas). `packages/shared/src/arenas.ts`: ARENAS (15
  ids, default names, tagline, glow), `isGrandFinal(comp, round)` (F, GF, any DSG), `drawArenas(pool, grandFinal, games)`.
  Every save gets arenas: `acceptMatch(id, games, method, arenas)` (method "marble" new) and `playSeason(target, onProgress,
  arenaPool())` (bulk: one draw per match). `saveMatches` takes `arenas?` per match. Backups carry the column as is.
- **Arena settings** = `apps/web/src/data/arenaSettings.ts` (zustand persist "sabung-arenas", THIS BROWSER ONLY like tier
  lists): names (renames), off (not in the draw, ≥1 stays on), led (≤8 JPEG data URLs 640×320), setup (camera, speed,
  quality, rating edge). `useArenaName()` / `arenaLabel()` = shown name; stats store ids only.
- **3D race:** `apps/web/src/marble/` = the prototype's JS ported (three 0.170 + @dimforge/rapier3d-compat 0.14 from npm,
  lazy chunk MarbleStage) + `controller.js` (+ .d.ts) instead of main.js: createRace({canvas, tags, quality, onUpdate}) →
  start/skipGame/skipMatch/setSpeed/setCamera/follow(k)/dispose; snapshots drive the React overlay. `stage.js` LED: text
  screens (SABUNG IDOL + led.title + arena) alternate with photo screens (≤3). `marble/colors.ts` = marble colours (no 3D).
  React: `components/marble/` MarbleStage (canvas per start — sharing one canvas lost the WebGL context under StrictMode),
  RaceHud (scoreboard, clickable standing = follow a marble, game chips, intro, lights, banner), RaceResult, RaceDialog
  (Radix full-screen, nests over the match dialog), MarbleMatch (the mode inside MatchModal). MatchModal (ui) got a
  `marble` render prop + method "marble"; MatchHeader `theme.arena`. PlayMatchDialog draws arenas once per open.
- **Panel** Studio → Marble Race `/studio/marble` (pages/studio/marble.tsx): TestRace (2–20 idols, Bo/races, arena or
  draw, grand final), ArenaList (rename, in the draw, test here), LedPhotos, RaceDefaults. Menu icon `Marble` (ui icons/nav).
- **Stats:** engine `stats/arenaStats.ts` (tested): appearances (grand final = per game W/L on its arena), idolArenaRecords,
  arenaUsage, arenaHonours (most used, ruler, globetrotter, specialist ≥5), arenaNews (arena-fortress ≥4 W unbeaten,
  arena-curse 85+ rated ≥3 L no W; top 3 each) → AnyStory/newsScore/storyText. db `listArenaMatches`. Worker
  `data/arenaWorker.ts` ONE entry `arenaRead(kind, args[])` (overview | idol | pair), typed by `components/arenas/useArenaRead`.
  UI: Wiki → Arenas `/wiki/arenas` (honours, usage bars + ruler, best per arena, all time / season), Career Stats tab
  "Arenas", Idol Profile tab "Arenas" (favourite/nightmare + table), H2H "Where they met", MatchLog shows arenas.
- Not done: arena awards are NOT in the rating-bonus season awards (separate honours); MatchRow in competition panels
  doesn't show the arena (no match id there); bundle budget was already over (202.7 KB vs 180, three/Rapier are lazy).
- e2e `marble.e2e.ts` (race in the dialog + follow + accept, bulk matchday, Arenas page axe + 375 px, profile tab; panel
  rename/off/test GP/reload). Screens: test-results/marble-race.png, marble-result.png, marble-panel.png, arenas-page.png.
- RULE: the app's type scale stops at text-3xl (64 px); use text-section/headline/hero, never text-4xl+.

## ▶ RESUME HERE (saved 2026-11-18, router-4 — marble match round 3)

**Marble Match round 3 (commit 8588898), still separate:** USER RULE for the app later: a match uses ONE arena drawn by
the system for all its games; only a grand final changes arena every game. Small lucky boost pads; per-game random
bumpers/pads/obstacle rhythm, per-marble physics variation, slipstream → far more lead changes and spread. Arenas
renamed into the Sabung Idol world with LED screens, lightsticks, spotlights (`src/stage.js`). README has the numbers.

## ▶ RESUME HERE (saved 2026-11-18, router-4 — marble match round 2)

**Marble Match round 2 (commit 0b1fd7a), still separate:** top scoreboard; 2–20 marbles (2 = Bo-N series for the app, 3+ =
Grand Prix with F1 points); 15 arenas (7 new: Neon Overdrive, Crystal Corkscrew, Magma Core, Factory 9, Sky Bridges,
Dragon Slalom, Abyss Trench) with catch-up boost pads (top speed 13 + up to 6 m/s for those behind); new kit pieces in
`src/kit/extras.js` (boost, glass pipe, tumble drum) + wrecking ball. All 15 run with 20 marbles; details and lessons in
`prototypes/marble-match/README.md`. Waiting for the user's feedback.

## ▶ RESUME HERE (saved 2026-11-18, router-4 — marble match preview)

**Marble Match preview (commit 3896070), still SEPARATE from the app:** `prototypes/marble-match/` (:5191, launch.json
"marble-match"). 8 arenas (Seoul + Busan sprint, Tokyo pachinko/funnel, Frostbite gauntlet, Jeju spiral, Arena of
Kings sumo, Split Decision fork, Hanok Cascade), 1 run = 1 game, Bo3/4/5/7 with the app's series rules, a random
different arena per game, Skip game / Skip match; result = games ["A","B",…] for acceptMatch. README there: file map,
per-arena favourite win rates, physics lessons. v1 prototype frozen: `prototypes/marble-race` + git tag
`marble-race-prototype-v1` (user: base for a future big project — do not change it).
**Next (user decides):** feedback on the preview, then integration as a mode in the app's match dialog (lazy-loaded,
three + Rapier as npm deps, result only, nothing saved).

## ▶ RESUME HERE (saved 2026-11-18, router-4 — marble race prototype)

**3D marble race prototype (commit 8b22f9d), SEPARATE from the app:** `prototypes/marble-race/` (not a workspace
package, no install: three 0.170 + Rapier 0.14 from jsDelivr; `node prototypes/marble-race/server.mjs` → :5190, or
launch.json "marble"). 1 track (Seoul Neon Circuit), 3 laps, each lap = one game, both marbles regroup at the lift.
README there has the file map, the physics findings and the calibration (95 v 84 → 64% of laps, 95 v 70 → 86%).
User plan: later 24 tracks (F1-like, reusable for another project), used only in the match dialog as one more way to
decide a single match (next to Spotlight Picker / Manual), result only, nothing saved, no replay. Waiting for the
user's feedback on the prototype before more tracks or any app integration.

## ▶ RESUME HERE (saved 2026-11-18, router-4)

**Built 2026-11-18 (commit 6b54d56), user picked from the idea lists. Full e2e 56 pass / 3 skip. Deployed to production 3070203c (user said "deploy").**
- **Official rivalries + Grudge Match:** engine `stats/rivalry.ts` (tested): rivalryOf / officialRivalries from the career pairs: Eternal Rivalry (10+ meetings, close ≥0.7), Blood Feud (6+, ≥0.55), Rising Rivalry (4+, ≥0.6), Nemesis (5+, one-sided ≤0.4); fixed name per pair (hash → 18 names), heat; sorted by tier then heat. `headToHead()` now also returns `rivalries`. Web: `components/rivalry/` (useRivalries hook = query ["rivalries"], RivalryCard poster, OfficialRivalries section in Head to Head with the hottest as a big poster); H2H shows an "Official rivalry" GrudgeBanner for the picked pair; PlayMatchDialog passes `theme.grudge` → MatchHeader shows the burning GrudgeBanner and a gold pulsing VS (ui `GrudgeBanner.tsx`, tested in MatchModal.test); MatchRow marks a grudge pair with a gold VS + "Grudge match · name" line.
- **Richer girl group page** `/wiki/group/$id`: GroupHero (stage, logo, tags = titles rank + Sabung Index rank, scoreboard strip), member cards, Member power (RankBoard of members' Sabung Index), GroupTrophyTimeline (titles per season, golden era), GroupAwards (award shelf + MAMA seasons), GroupRivals (favourite victim, bogey group, most frequent opponents, civil war) from Worker `groupMatchups(groupId)` (data/groupMatchups.ts, tested). Group names/logos come from the idol rows too (the ["groups"] cache can be stale).
- **Hall of Shame** `/wiki/shame` (menu after All-time Records, new Skull icon): Worker `hallOfShame(minMatches)` (data/hallOfShame.ts, tested; read in data/shameWorker.ts): most losses, longest losing streak, worst win rate, always the bridesmaid, silver collector, paper tiger, still waiting, biggest fall, upset magnet, cursed matchup, group-stage regular — top 5 each as "wanted" posters (components/shame/ShameCard.tsx).
- `data/worker.ts` is at 300 lines: new Worker reads go in their own file + one line each, or merge.
- e2e: `rivalry.e2e.ts` (one played season: rivalries + pair banner, group page, shame; axe; 375 px).

## ▶ RESUME HERE (saved 2026-11-17, router-4)

**Built this session (commits df95ac8, 953604b, 2f39190). Full e2e 50 pass / 3 skip (Season Progression flaked once; simulator axe at line 31 failed 1 of 3 runs alone, timing). Deployed to production 3fca2fb6 (user said "deploy").**
- **Home:** the all-time #1 shows its award count; The rulers has "Most awards" (awardCounts in data/homeFacts.ts, MAMA left out; overview.allTimeTopAwards).
- **Icons (task 3 done):** own kit in `packages/ui/src/icons` (import from `@sabung/ui/icons`; draw.tsx = factory + pieces Ink/Line/Hot/Spark/Eye/Cut/star/cog; nav/actions/status.tsx). lucide-react and the Y2K chrome (ChromeIconDefs, svg.lucide rule) are GONE. Style rules in tokens.css `svg.si`: forward lean, ink mass at 22%, one spark cut out of the background (red; .icon-tone turns it gold), the spark pops on hover/active. Names match the old lucide ones; the type is `Icon`. Sheet at /dev/icons (not in the menu). New: Ranks, Tiers, ArrowUp/Down, Pencil, Trash, RotateCcw, Shuffle, Grip, Sparkles.
- **Ranking** `/wiki/ranking` (pages/wiki/ranking.tsx, components/ranking/): Sabung Index (sabungIndex.ts, tested: titles × prestige × 12; 4/2/1 per runner-up/third/final; awards 16 MVI/IOTS else 8; win rate up to 40, full at 60 matches; 0.6 per rating point over 50; feats; a group = best 4 members + 20 per MAMA) → RankPodium (top 3) + RankBoard (4–10, IndexBar = where the points come from). Tab My Top 10 (MyTop10.tsx): fill from the index, drag or arrows, a podium of the user's top 3.
- **Tier List** `/wiki/tiers` (pages/wiki/tiers.tsx, components/tierList/): presets (Classic S+–F, Stan scale, S–D, Blank), several lists per kind, rename/recolour/move/delete/add tiers, Fill by rating (tiers named like the rating tiers), pool with search + group filter (beside the board from md, sticky at the bottom on phones). tierOps.ts is pure + tested.
- Shared: `components/KindSwitch.tsx` (Idols / Girl groups), `components/dnd/usePointerDrag.ts` (pointer DnD: mouse after 4 px, finger after a 0.22 s hold; data-drop / data-drop-axis / data-drag-index; a click without a drag still selects), `components/ranking/useEntries.ts` (idols or groups as entries; groups come from the idol rows).
- **Saved where:** My Top 10 and tier lists live in this browser (`data/userLists.ts`, zustand persist key "sabung-user-lists", rehydrated after mount). NOT in backups or cloud sync (shortcut comment there).
- RULE: Tailwind breakpoints here are sm 640 / **md 1024 / lg 1440** (tokens.css): `lg:` means a big desktop, not 1024.
- Found, not fixed: the `["groups"]` query (listGroups) can stay empty on a fresh install (cached before the default idols load); Girl Group Stats logos/All groups may show nothing until a reload.
- e2e: `ranking.e2e.ts` (podium, groups, My Top 10 drag + reload, tier drag, tap-to-place, axe, 375 px) and the rewritten `icons.e2e.ts`.

## ▶ RESUME HERE (saved 2026-11-17, router-3)

**Production = e54fe94c** (deployed 2026-11-17 by router-3, full e2e 51 pass / 3 skip): design round 2 "Fight Night" (338fc79…5ffe358, fcdfdf7). Nothing in flight.

**For the next router session (the user starts it themself):**
- ~~Next = task 3~~ (done by router-4, see above): replace EVERY icon in the app with experimental, surreal, unique icons that fit the Sabung Idol / Fight Night theme, nothing template-like. They replace the Y2K chrome icons (8e0aeec). Heavy + design → Opus (opus-extra `local_8a390b00…`, already on high effort and knows the Fight Night system). Also give it the trophy gold that sits on an icon.
- **User rules:**
  - When a task is done, verify it (git log + tests + full e2e), deploy, then tell the user. No asking.
  - Design or heavy work goes to Opus, never Sonnet. Token cost is OK for design.
  - Reply briefly, in Indonesian.
- **Worker reports may NOT reach the router automatically.** After sending a task, check `git log` and the shared notes (`side-session-notes/local_cf80d055…/`: bughunt.md, design-pass.md, design-r2.md) whenever the user asks, and don't wait for a report.
- **Possible follow-ups:**
  - Simulator page is ~7,700 px long: shortening it is a structure change and needs the user's call.
  - Not restyled in depth: Input Data forms, Engine Lab chart, Rating Manager controls, Command palette, wheel picker.
  - Known load flakes in full parallel e2e (they pass alone): wiki Career Stats, earlyInput, cupPanels. Rerun the one test before calling it a failure.
- Workers: Opus `local_8a390b00-7bed-4ad1-aba4-3ff61d999e97` (opus-extra, use this one), Opus `local_8f32ea43…` (stopped by the user earlier), Sonnet `local_704a78b5-c197-4e98-a1bc-9170e57410b4`.

Before that, **production = 2ce73987** (deployed 2026-11-17, full e2e 52 pass / 1 skip; wiki Career Stats can time out under load, passes on rerun). It adds the bug hunt (484d020…4e570f7), backup clamp + API empty part (3529c2d, 6339d8a), broadcast hold per story (9416d79), and the design pass on the display scale (11aa62a…660e947). Next: the user may want a bolder design pass; then task 3, new icons everywhere.

Before that, 0370e680 contained:
- D1 title news for every margin, plus revenge, domination, de-revenge and heated-rivalry news (0d2a63b).
- Simulate popups are full-screen and opaque. A league plays as the timeline plus live standings on one clock; a cup plays as a news page (6a4deba).
- `--font-gothic` is now Bungee, and the blackletter font is removed. All-time Records has two tabs, Records and Awards; Awards uses the Hall of Champions style (b7bee98).
- Career Stats has award columns in Combined and a new Awards tab, with MAMA left out (0ef2b34; e2e in 3dac18f).

Still open with the user:
- The message that stopped at "ada bug," was never explained.
- The 12 record ideas: none picked yet.

User approved both: backup import clamps idol rating 1–100 and name ≤ 60 chars; API rejects empty part string with 400.


`apps/web/e2e/zzshots.e2e.ts` is untracked: a worker's screenshot helper that was never committed.

## ▶ RESUME HERE (saved 2026-11-17, Opus design round 2 "Fight Night")

**DESIGN ROUND 2 (not deployed):** 338fc79 system, 382367c competition, a69aa3d home, 2b32b9f wiki, 39de86e studio, 867369c phone, 5ffe358 polish. RULES: the shared design elements live in `packages/ui/src/fightNight.css` (imported by theme.css after tokens.css): `.stage` (spotlit arena surface for covers/popups/leaders/champions), `.score` (Bungee scoreboard numerals for every score/points/rank/stat), `.chip` (skewed label), `.board` (standings table: `td.rank`, `td.pts`, `tr.is-top`), `.winner`, `.vs`; tokens `--color-winner` (gold = winner/leader/champion/#1), `--color-stage`, `--color-stage-hi`. `.panel` = fight-card surface (also `.studio-section`); `.tag` skewed; every `.kicker` gets a slash (`.no-slash` to drop it); `.section-title` = slab + headline font on any element. Button and Tabs are skewed (label wrapped in a counter-skewed span — the accessible name is unchanged). Modal = stage; full popups show "Sabung Idol · On air". Match dialog + H2H = red corner / blue corner split stage. League Overview = `competition/LeagueOverview.tsx` (leader spotlight + chasing pack). `<main>` has min-w-0 + overflow-x: clip (without min-w-0 any wide table widened the whole phone page). Never outlined boxes (Inactive Manager columns were the last). Screenshots (on request only, SHOTS=1): `SHOTS=1 SHOT=after pnpm --filter @sabung/web exec playwright test designR2.e2e.ts` → test-results/r2-{before,after}-<state>-<page>-{1280,375}.png + overflow log (design.e2e.ts = the round-1 page-group shots, same switch). Note: `side-session-notes/local_cf80d055-9fbf-4c54-904c-c2bf6b3af1be/design-r2.md`.

## ▶ RESUME HERE (saved 2026-11-17, Opus design pass)

**DESIGN PASS (task 2, not deployed):** 9416d79 broadcast fix (same-matchday stories each hold), then one commit per page group: 11aa62a home, a2d1e3d competition, 1146f9c archive, 33fcb8d idols, 05822ff records, 660e947 settings. RULE: headline sizes come from the display scale in tokens.css (`text-section` < `text-headline` < `text-hero`, `text-ornament`/`-xl` for giant decorative words/numbers) — never a hand-written `text-[clamp(...)]` (0 left); a section headline without a kicker = `.section-title` (crimson rule, no box); a page starts with `PageHeader` or a hero. Phone check: `SHOT=after GROUP=<group> pnpm --filter @sabung/web exec playwright test design.e2e.ts` saves `test-results/design-*` and logs what overflows at 375 px. Playwright outputDir is `test-results/.runs` (screenshots in test-results/ now survive runs). Audit + table: `side-session-notes/local_cf80d055-9fbf-4c54-904c-c2bf6b3af1be/design-pass.md`. Icons untouched (task 3).

## ▶ RESUME HERE (saved 2026-11-17, Opus bug hunt)

**BUG HUNT + FIXES (from 28c15ea, not deployed):** 484d020 engine (award bonus shown = real gain under the 100 cap), 78341ef panels (shared Tabs falls back when the active tab disappears + nowrap at 375 px; Season Recap survives a missing photo file; archive picker falls back when its season is gone), f4c099d wiki (group logo upload error E-GROUP-001; H2H refuses same idol both sides), 8f94cee career (Awards CSV quotes names), 4e570f7 backup (broken manifest = "not a backup"; branding logo error E-BRAND-001). Home/dashboard: nothing new. Report + open questions: `side-session-notes/local_cf80d055-9fbf-4c54-904c-c2bf6b3af1be/bughunt.md`.

## ▶ RESUME HERE (saved 2026-11-17, Sonnet light session)

**NEWS KINDS (Commit 0d2a63b):** D1 title-race now fires for ALL margin ranges (added "comfortable" 3–9 pts to titleNews; was silently null). New kinds in seasonNews: `revenge` (league leg-2 comeback), `domination` (league sweep), `de-revenge` (bracket: lost first, wins later), `heated-rivalry` (top-tier idols ≥90 rating meeting across ≥2 top-tier comps prestige ≥0.8, ≥3 meetings). newsScore + storyText updated for all four. 9 new tests in seasonNews.test.ts, comfortable test in titleNews.test.ts. 186 tests pass, web typecheck clean.

## ▶ RESUME HERE (saved 2026-11-17, end of previous Sonnet light session)

**SWISS SCORES (Commit 8662422):** `SwissMatch.score?` → `UnzurePanel` + `ArchiveBrackets` → `SwissPlayInBracket` per-side display.
**IDOL CARD REDESIGN (Commit 653f243):** flag emoji, age, full-width tier-colour bar at photo bottom. `nationality?` + `birthday?` in `IdolInfo` + `IdolDataProvider`.
**GROUP LOGO ON IDOL CARD (Commit TBD):** `groups.logoId` → `listIdols()` select → `IdolRow.groupLogoId` → `IdolInfo.groupLogoId` → `IdolCard` renders via `useGalleryPhoto`. Guard in `IdolDataProvider.galleryPhoto` prevents `requestPhoto("")` for null ids.
**LIVE-SEASON BUG HUNT (no commit):** Season 1 (5,583 matches) fully simulated. All panels tested. New bugs:
- **BUG-06 MEDIUM:** Home shows "0 SEASONS DONE" when Season 1 is 100% complete (counts only archived seasons).
- **BUG-07 LOW:** Unzure Cup stage tabs wrap to 2 rows at 375 px; needs `overflow-x: auto`.
Full report: `side-session-notes/local_ef6a9f50-c87f-4a91-a0fc-422ab93ee0a3/bug-hunt.md`.

## â–¶ RESUME HERE (saved 2026-11-14, end of session)

Production = version 01ce8996 (Update 3 V1â€“V6 + import fixes), deployed at the user's request; latest code is committed.
The user tests on another device. Nothing is half-built in the code.

**FIXES 2026-11-16 (router): brackets drawn in feeder order (engine bracketDisplayOrder, used by bracketSkeleton â†’ every cup panel, Unzure KO, playoffs, archive; engine pairing unchanged; bracketDisplay.test). Settings soft lock: readSeasonConfig never throws (repairs each field), clampTuning/TUNING_LIMITS shared, Engine Tuning clamps on save, db updateSeason repairs config on write; SectionBoundary (E-PANEL-002) around Settings sections, Dashboard cards/blocks and Home blocks.**

**WHEEL (2026-11-15, router): the wheel is back and Simulate is gone from the match dialog (presets + Manual stay; bulk season buttons stay). WheelPicker.tsx = stage (spotlight, lit/grey portraits, gallery flash, match point/decider call + longer spin, crowd meter, series chance, split-flap score, UPSET stamp, gold burst for finals); WheelDisc.tsx = the wheel; wheelMath.ts = landing (50:50), seriesChance, tension, spinMs, crowd, isUpset (tested). Stored method "sim" untouched. LiveMatchVisualizer and worker simulateMatch removed.**

**SPOTLIGHT PICKER (2026-11-15, router): WheelPicker.tsx is now a spotlight duel (two framed portraits, a beam swings between them and stops on the winner; sweep() schedules the flips, unit-tested). Same draw: one random number per game, < 0.5 = A. Mode label "Spotlight Picker"; stored method stays "wheel". Screenshot e2e: test-results/spotlight-picker.png. Also: competition panels "Playingâ€¦" (was Memainkan).**

**PREVIEW 2026-11-16: version 0bc2edce-73ac-4da1-a5ea-ab24c6437c53 (alias test) = main with cloud sync, timeline revamp, career news, gallery add photos, photo lazy load. NOT deployed to production (production = 01ce8996).**

**RATING MANAGER REBUILT (2026-11-15, router): calm rows (RatingList + RatingRow): checkbox, photo, name + group Â· league, slider (commits on release), number field, tier chip, "was N" when changed. Order: Draft â†’ Ratings â†’ Presets â†’ Engine Lab. No W-D-L, no step/quick buttons, no career query.**

**TIERS (2026-11-15, router): S+ â‰¥96, S â‰¥90, A â‰¥83, B â‰¥75, C â‰¥65, D â‰¥55, F below â€” one table `TIERS` in packages/shared/src/tier.ts (tierOf, TierStrip, Idol Database filter all read it). Colours tier-splusâ€¦tier-f in tokens.css: gold, coral, crimson, ice, steel, muted, navy (light text only on F).**

**ENGLISH UI (2026-11-15, router task 1): every UI text is English (semi-formal sports voice); news headlines + kickers stay Indonesian (StoryCard, lang="id"). Numbers/dates en-GB (5,583). Competitions "Division 1/2", settings view ?s=leagues (was liga), confirm words DELETE / DELETE ALL. /dev/* check pages left Indonesian. Scanner scripts were in the session scratchpad (not kept).**
**DESIGN PASS (2026-11-15, router task 2):** Engine Tuning unboxed (same numbered chapter as every Settings section), podium caption = small kicker (Season Honours stays the one headline), /story ordered by newsScore (lead = biggest story), Rating Manager: selection + bulk edit grouped under "Bulk edit Â· n selected", leftover labels (W/D/L, P column, Compare, Value). Settings e2e saves settings-season.png + settings-leagues.png in apps/web/test-results (git-ignored).

**HEAVY QUEUE (router "Redesign dan UI polish kompetisi", 2026-11-15) â€” BUILT, committed 9f97a04 (by the router), no preview yet.**
- Home: top = all-time #1 (`home/AllTimeTop.tsx`) = Career Stats "Semua" by titles via the shared engine `careerOrder(sort)`
  (CareerTable uses it too; `homeFacts.allTimeTop`, overview `.allTimeTop`). `home/HomeSeason.tsx` (was HomeActions) = season
  block + "Berita penting". Backgrounds = design/assets photos, stored SIDEWAYS (no EXIF) â†’ rotated â†’ `public/home/porch.webp`,
  `sky.webp`. Unzure champion cover moved to `dashboard/ChampionCover.tsx` (was home/HomeHero), top of Dashboard.
- News: engine `stats/seasonNews.ts` (rivalry â‰¥3 meetings, multi-title, title-milestone 5/10/15â€¦, slump = rating â‰¥85 losing 4+,
  unbeaten = no loss in a finished D1/D2 league) added by storyWorker; `stats/newsScore.ts` newsScore 0â€“100 (our numbers; titles
  by PRESTIGE) + topNews(n, one per kind) â†’ Home shows 4. /story order unchanged.
- Settings: `/studio/settings?s=season|leagues|branding|backup|data|danger`, side nav (strip on phones), one view at a time;
  Home "Buka Backup" + Welcome restore link open ?s=backup. e2e tests go to the view they need.

**UPDATE 4 â€” BUILT 2026-11-14, on preview 96975b81 (test alias), NOT deployed, NOT committed.** User list + decisions:
- Tebak Juara removed (FinalPredictions, predictionsWorker, dashboard card, e2e part). Old PREDICTION log rows stay hidden.
- MatchModal gallery: 3 RANDOM photos per idol (supersedes "all"); `PhotoLightbox` (packages/ui) = fixed 70vh frame,
  â€¹ â€º on the left/right middle (position never moves with the photo's shape), arrow keys, wraps. `GalleryThumb` shared.
- Idol Profile: tab "Galeri (n)" = all photos (components/idolProfile/ProfileGallery.tsx).
- Records: `rankLabel` = plain number ("3", ties show the same number); "#3 bersama" gone.
- League Overview (D1/D2 and The Idols): rank numbers over the top-5 cards removed.
- Rating Manager restyled (RatingCard = framed portrait, tier edge, gothic rating, oldâ†’new, tier slider; steps
  âˆ’5 âˆ’3 âˆ’1 +1 +3 +5; RatingActions = two editorial columns Preset / Dari hasil season). Theme text scale ends at
  text-3xl: text-4xl/5xl are NO-OPS (still used, pre-existing, in WallOfFame, TournamentMap, HomeLeaders, MatchHeader VS, WheelPicker).
- The Idols "Sync rating" (SyncTheIdols.tsx; db theIdols.ts theIdolsChanges/replaceTheIdols; Worker theIdolsChanges/
  syncTheIdols): re-pick the 20 by current rating, confirm shows in/out; ONLY before The Idols' first match (user).
- BACKUP FIXED (db backupSetup.ts + backupWrite importShape; test backupSections.test.ts covers every section Ã— mode Ã—
  fresh/played device): "Data dasar" is exported as Season 1 draft (league rosters only, no IDL, no opener);
  Replace = all seasons wiped, Season 1 draft + backup idols/ratings; Merge = add missing idols, rosters only into a
  draft without matches; while that setup is open (`setupOpen`), Merge also takes the backup's ratings for existing
  idols (2026-11-16 fix: a new device's default idols kept their 70s). Idols Replace = update by name+group, never delete. Roster = into the current draft season,
  refused (conflict message) when it is running. Season Replace = delete that season, re-insert with mapped idol ids.
  Merge of Season/Full drops an unplayed draft numbered â‰¤ the backup's seasons (a new device's Season 1).
  Before: base restored "Season 6 live" on a new device; idols/roster/season Replace failed (FK / foreign idol ids).
- Settings â†’ Danger Zone "Reset statistikâ€¦" (type RESET; snapshot first; db resetStatistics.ts): everything played +
  rating history + archived seasons go; idols keep CURRENT ratings (user), groups, photos, galleries, settings, branding,
  league rosters stay as Season 1 draft.

**LIGHT QUEUE (2026-11-15, router, NOT committed):** tokens.css `--color-border` now 40% alpha (+ studio-section rule 35%);
CompetitionCover compact (max-w-3xl, smaller name/logo/photo, 2-col stats); LeaguePanel stat "Rating rata-rata"
(competition/averageRating.ts + test; also The Idols); RatingCards: shared `Select` + new Group filter. e2e not run
(web build broken by the other session's Home work: HomeActions missing).

**GALLERY FEATURE â€” BUILT 2026-11-14, on preview 9a9a9686 (test alias), NOT deployed, NOT committed.** Main photo stays
fixed; the MatchModal shows ALL gallery photos of each idol (user: "semua, bisa scroll"), in a NEW random order every
time it opens (user), left/right on â‰¥lg (modal widens to max-w-6xl, strips 8rem, sticky, scroll down), stacked under
the header on phones (horizontal scroll). Click = lightbox (shared Modal, â€¹ â€º buttons + arrow keys, wraps).
Photos live in the app (OPFS), never fetched live. Code: db `idols.gallery` jsonb string[] (migration 0003),
`gallery.ts setGallery` (replaces, returns removed ids), `unusedPhotoIds` keeps gallery ids, `forgetPhotos` removes them
from galleries, backup Merge gives an existing idol without a gallery the backup's one; Worker `setGallery(idolId, blobs)`
(+ deleteIdol drops gallery photos); ui `MatchGallery.tsx` + `idolSource` (`gallery`, optional `galleryPhoto`,
`useGalleryPhoto`); web `IdolDataProvider` feeds them, Studio â†’ Input Data `GalleryImport.tsx` = "Pilih folder galeriâ€¦"
(webkitdirectory; subfolder "Name GROUP" matched by `matchName` from matchPhotos.ts; preview, replace per idol).
Tests: db gallery.test, ui MatchGallery.test, web groupByFolder.test. Stored per photo: orig + 1024/256/64 WebP (orig kept).
NEXT: user imports import/gallery on the preview (or after deploy) and checks; then "deploy". Bundle was already
188.8 KB before this (budget 180) â€” pre-existing, measured with the change stashed.
- Collecting now: one folder per idol in import/gallery/<Name GROUP>/ (282 folders; "/" and ":" in names â†’ "-"; README
  inside). The user also drops his own photos there. Files are 01.jpg, 02.jpg â€¦ (â‰¤1200 px JPEG).
- First 25 to fill (user list): Ahn Yujin, Danielle, Gawon, Ella Gross, Ian, Karina, Kim Chaewon (LE SSERAFIM, assumed),
  Kim Jiwoo, Kim Minji, Kyujin, Liz, Pham Hanni, Rei, Ryujin, Sullyoon, Winter, Jang Wonyoung, Yeji, Carmen, Haerin,
  Iroha, Haewon (user typed "Haewnon"), Umji, Juun, Sasha. ALL 25 DONE (249 photos, 38 MB): 7 from own IG, the rest
  from Pinterest search (Kim Chaewon 9, all others 10). Review sheet: import/gallery-sheet.jpg. Small ones (<600 px):
  Hanni 01. Identity less sure (Pinterest mixes members): Ian, Kim Jiwoo â€” user to check.
- RULE (user, 2026-11-14): CHECK FOR A PERSONAL IG BEFORE USING PINTEREST â€” search Instagram itself, never assume.
  Real = blue tick + millions of followers + followed by members/group (paid ticks with 40â€“160K and odd spelling are
  fans). Group-IG photos (concept photos etc.) are allowed too. Checked: personal IG = Yeji @yezyizhere, Ryujin
  @iamfinethankyouandryu, Ella @ellagross, Gawon @gawon, Umji @ummmmm_j.i (re-done from own IG, topped up to 10 with
  the largest old Pinterest picks; old Pinterest sets in import/old-gallery/). No personal IG: NewJeans 4, NMIXX 4,
  Hearts2Hearts 3, Iroha, Sasha. Group IGs are mostly reels/group shots and captions rarely name the member, so only
  Haewon got 2 labelled (#HAEWON) group-IG photos (11â€“12). The tagging collector (localStorage.__igtag, __tag) reads the
  caption too early â€” fix (wait for the caption to change) before relying on it.
- ALL IDOLS pass (2026-11-14, user: "fan IG accounts are fine, do every idol"): import/gallery now has 240 of 282 idols
  filled, 2,316 photos, 351 MB (mostly 10 each, Pinterest search "<name> <group>", picks by eye from the numbered grid).
  42 STILL EMPTY (list in import/empty-galleries.txt): Pinterest has nothing or mixes members â€” A2O LITE (9), QWER (4,
  the word "qwer" returns 0 pins), Loossemble (5), HEART OF WOMAN Ji Hyun/Liri/Liuyin, BILLIE Moon Sua/Siyoon/Suhyeon,
  tripleS Kwak Yeonji/Lee Jiwoo/Mayu/Nien/Xinyu, MÎ›DEIN MiU/Serina, RESCENE Minami/Zena, and Handong, Jiana, Nana,
  Pharita, Seunghee, Yeoreum, Yewon, Yihyun, Yoon Seeun, Yuha. Next for them: fan IG accounts (search IG by name).
  Identity was judged from small thumbnails: some sets may hold a wrong member (flagged: Beni, Dami, Gahyeon, Haseul 4,
  Kim Lip 5, Luda 5, Jieun 6, Jurin 5, Mia Hinano 2). The app stores orig + 3 sizes, so importing all may need ~1 GB of
  browser storage (estimate, not measured).
- FAN-IG pass (2026-11-14): +12 idols (QWER 4, A2O LITE Ayune/Himeki/Merci/Oa/Rada/Vora/Xili, Gowon) â†’ 252/282 filled,
  2,423 photos. 30 STILL EMPTY (import/empty-galleries.txt). Stopped: this session's context had become very costly;
  the user agreed to continue in a NEW session. Recipe that works (Claude in Chrome, user logged in to IG):
  1. https://www.instagram.com/explore/search/keyword/?q=<name>%20<group> ; read post links + caption from each grid
     link's img.alt; keep posts whose caption names this member and no other member (avoids wrong people).
  2. Navigate to each /p/<id>/ (6â€“7 posts); collect <img> with naturalWidth â‰¥ 1000 AND on-screen in the post area
     (rect.top < 900, width > 250) â€” without that filter the "more posts" thumbnails below leak in; click
     button[aria-label="Next"] up to 6Ã— for carousels; keep the list in localStorage (window vars die on navigation).
  3. Numbered overlay grid â†’ one screenshot (scale 0.6) â†’ pick by eye â†’ fetch + <a download> "<Name GROUP> NN.jpg".
  4. `node import/ig-tools/gallery.mjs` moves + resizes into import/gallery.
  IG pages' CSP sometimes blocks new Function(), so inline the code. "Young" (A2O LITE) is too generic to search.
  CHEAP MODE (user 2026-11-14): Tampermonkey userscript `import/ig-tools/sabung-ig.user.js` (the user installs it in
  Chrome). Per idol: `__ig.start("hina","qwer",["chodan","magenta","siyeon"])` (other members' names exclude posts) â†’
  it searches, visits up to 7 posts by itself and shows the grid (tab title "IG n ready"; `__ig.status()`) â†’ one
  screenshot at scale 0.4 â†’ `await __ig.save("Hina QWER",[..6 picks..])` â†’ `node import/ig-tools/gallery.mjs`.
  Target now 6 photos per idol; gallery.mjs resizes to â‰¤800 px, quality 82 (earlier photos stay â‰¤1200 px).
- Pinterest: the user allowed Automatic downloads for pinterest.com (2026-11-14). The collector text is kept in
  pinterest.com localStorage.__pinjs â†’ on a search page run `new Function(localStorage.__pinjs)(); await __pin(2)`,
  screenshot (pins 0â€“5 are ads/featured boards, the grid shows from 6), `await __dlMany([..], "Name GROUP", from=1)`.
- How (IG): inject the collector (window.__collect â†’ sessionStorage.__all), screenshot the numbered grid, pick, then
  reload and fetch the picks from sessionStorage with a 10 s timeout (fetching straight after the overlay froze the tab),
  save as "<Name GROUP> NN.jpg"; then `node import/ig-tools/gallery.mjs` moves + resizes them into import/gallery.
  Pinterest: window.__pin(2) collects i.pinimg.com pins (originals, fallback 736x); gallery.mjs also unpacks
  "pack <Name GROUP>.json" (name â†’ base64) if a page packs a set into one download.

**Older task: better default photos via the user's own Chrome (Pinterest, or any site).**
- 2026-11-14 progress: Claude in Chrome works (user logged in to IG). IVE 6/6 DONE from each member's own IG
  (for_everyoung10, _yujin_an, fallingin__fall, reinyourheart, liz.yeyo, eeseooes) â†’ import/ive-photos/ (old picks in
  import/old-photos/ive/), sheet import/ive-sheet.jpg. Next: tripleS / TUIDE / A2O LITE (40) â€” most have no personal IG.
- How: in the IG tab inject a small script (open the first ~6 posts in the modal, collect every <img> â‰¥1000 px wide,
  show a numbered grid overlay, screenshot, pick), save the pick with a blob <a download>. Chrome saves into
  Documents\SKRIPSII\sitasi dump (its last folder); move from there, resize with a sharp script (â‰¤1200 px, optional top
  crop). The user allowed Automatic downloads for instagram.com. Image URLs can't be read out (blocked) â€” not needed.
  Both scripts are saved in import/ig-tools/ (git-ignored): ig.js = paste its text into javascript_tool on a profile page,
  then `__collect(6,4)` â†’ `__wait()` â†’ screenshot â†’ `__dl(n, "Name GROUP.jpg")`; if the grid is empty, the page had not
  loaded yet â€” run `__collect` again. finish.mjs = `node finish.mjs <rawDir> <outDir> <sheet.jpg> [crops.json]`.
- The user asked: the photos found so far are "kurang menarik"; search Pinterest / Instagram / X, pick the most popular
  and best-looking ones (good for "adu visual"). Rule: never kprofiles; face fully visible, no glasses, masks, hands or
  props over it; this is the default base photo only.
- Scope first: 6 IVE + the 40 new idols (tripleS 24, TUIDE 7, A2O LITE 9). Later the 242 default idols.
- Blocked on: Claude in Chrome was not connected. The user must install the extension
  (https://chromewebstore.google.com/detail/fcoeoabgfenejglbffodgkkbkcdhcgfn), sign in with the same account, and log in
  to Pinterest in that Chrome. Then: tabs_context_mcp â†’ new tab â†’ search pins per idol â†’ choose by saves + looks.
- Tried and failed: the in-app browser pane renders Pinterest blank (React hydration error); calling Pinterest's internal
  /resource/ API was denied by the auto-mode classifier â€” do not try that again. Instagram login page did load in the
  pane (fallback). X/Instagram/Pinterest all need the user's login; the user types passwords, never Claude.
- Tools: tools/photos (README) builds numbered contact sheets and saves picks as "Name GROUP.jpg" (JPEG â‰¤ 1200 px).

**Files waiting in import/ (git-ignored, only on this PC) â€” the user imports them in Studio â†’ Input Data:**
- new-idols-paste.txt â†’ "Tambah idol â†’ Paste" (40 new idols; rating empty = 75).
- idol-details.json (242 default idols: birthday, nationality, role) and new-idols-details.json (40 new) â†’
  "Perbarui data idol". (Or put a details file into "Tambah idol â†’ File": duplicates offer "Perbarui lahir & negara".)
- ive-photos/ (6) + new-photos/{tripleS,TUIDE,A2O LITE}/ (40) â†’ Photo Import; current picks are Commons / K-pop Wiki
  concept photos, all checked by eye, 46/46 sure filename matches â€” the user wants better ones (task above).
- The user once put idol-details.json into "Tambah idol" by mistake (all refused as duplicates); explained, fixed with
  the update button. The user only needs birthday + nationality for the 242 (role came along in the same file).

## Status (2026-11-14)

| Phase | State |
| --- | --- |
| Fase 0 Engine & data core | done, gate passed |
| Fase 1 Design system & shell | done, gate passed |
| Fase 2 Studio | done, gate passed (240 idols + photos in 30.5 s; backup â†’ restore elsewhere = identical checksums) |
| Fase 3 Play | done, gate passed, approved 2026-11-13 |
| Fase 4 Wiki | done, gate passed, approved 2026-11-13 |
| Fase 5 Backend | done, gate passed, approved 2026-11-13 â€” all PRD Â§15 phases done |
| Fase 6 + Redesign + Update 2 | done, deployed |
| Update 3 (V1â€“V6) | done, deployed 2026-11-14 (01ce8996); open: better default photos (see RESUME HERE) |

### Fase 3 plan (approved) â€” gate: 3 seasons in a row, no integrity errors, no duplicate matches

1. âœ… `960aaa3` Engine replay + Settings in the engine
2. âœ… `6692f2d` Season lifecycle (start, play in chunks, pause) + integrity check
3. âœ… `c3ac2cf` Sabung Idol simulator page (`/play`) â€” The Idols roster fixed at season start
4. âœ… `d9e74b9` League panels (`/play/d1`, `/play/d2`, `/play/the-idols`)
5. âœ… `2c162d5` Cup panels (Unzure road, Inkigayo, Nugu, B-Side, Daesang, Music Bank)
6. âœ… MatchModal live: league fixture "Main", cup bracket and Unzure knockout clicks open
   `components/play/PlayMatchDialog` â†’ MatchModal (Simulate = the engine's own games for that match /
   Manual = click the winner of each game in order / Wheel) â†’ "Accept Result" â†’ Worker `acceptMatch`
   checks the games end the series exactly, saves with its method; the replay reuses it. Only open
   (pending) matches; editing an already played result is not built (`playSeason` stale clean-up is ready).
7. âœ… Season close (user 2026-11-13: cup points by round out, ties share the average; draws = half a win;
   progression OPTIONAL, not required before a new season): engine season/seasonClose.ts (PRESTIGE, seasonPoints,
   promotionPlan, seasonProgression from the ratings stored in the matches = rerun gives the same), db ratings.ts
   applyRatings (1 tx + rating_history) + archiveSeason, web data/seasonClose.ts, components/play/SeasonClose.
   Was: Season close: archive guard (Blocker naming unfinished competitions), Rating Progression PRD Â§6.2â€“6.3
   (preview â†’ save into rating_history), promotion/relegation (D1 18â€“20 â†” D2 1â€“3, preview), "Start New
   Season" (new draft season N+1), auto-snapshot before.
8. âœ… Rating Manager + Engine Lab (`/studio/ratings`): draft (nothing saved before Save Now), steps for
   Revert, Discard, diff old â†’ new, confirm on all three; `components/ratingManager/` ratingPresets (Seed,
   Realistic Variety Î¼72 Ïƒ9 in rating order, Reset 75), RatingTable (scope, search, select, Set/Add bulk),
   RatingActions, EngineLab (per game + per BoN odds, 100/1,000 sims, score histogram); Worker
   `data/ratingSources.ts` lastSeasonProgression (Â§6.4) + careerSync Replace/Blend (Â§6.5, 0.85^age, â†’ 45â€“98);
   saves through db applyRatings source "manager".
   FIX found by its e2e: saving ratings reseeded finished cups in the replay â†’ `seasonInput` now gives an
   idol who already played this season the rating stored with those matches (ratings fixed within a season).
9. âœ… Carry-overs: early clicks/Ctrl+K are queued by an inline script and replayed after hydration
   (`components/shell/earlyInput.ts`, `<html data-hydrated>`; e2e earlyInput holds the JS back to prove it;
   the e2e retry loops are gone); slow IndexedDB storage â†’ pinned warning W-STORAGE-002 at start-up
   (startNotifications; Playwright Chromium always has OPFS, so not e2e'd). Measured (Lighthouse,
   prod build): mobile slow-4G perf 95â€“98, LCP 2.5â€“2.7 s; PRD's own mid-4G profile LCP 1.7â€“1.9 s (< 2.0, now
   checked by scripts/lighthouse.mjs 'mid4g'); CLS 0.083 on / and /wiki/career = the late 'penyimpanan permanen'
   warning (< 0.1 'good', PRD sets no CLS target). Safari: storageChoice sends Safari/WebKit to IndexedDB
   (PGlite opfs-ahp needs more sync handles than Safari allows; first query failed). Playwright WebKit on
   Windows can't run the app (its OPFS has no file operations â†’ photos fail), so no WebKit project: test
   real Safari on a Mac/iPhone. React hydration mismatch only on /dev/worker in WebKit (check page).
10. âœ… GATE e2e `fase3Gate`: 3 seasons in a row through the app (start, whole season, save progression,
   Start New Season), each exactly 5,590 matches, integrity clean â€” 31.8 s. Full e2e 34/34.

### Fase 4 plan (APPROVED 2026-11-13; Podium 100, +4 proposed badges, Dashboard fixed order) â€” gate: "Rebuild Stats" = cache, identical, on 20 synthetic seasons

User rule (2026-11-13): anything complicated or hard to integrate (esp. cross-browser) â†’ skip it and say so.
1. âœ… Stats foundation (engine season/placements.ts seasonPlacements â€” also feeds seasonPoints; stats/careerStats.ts
   foldSeason/careerRows; season/synthetic.ts syntheticSeasons; db stats.ts replacePlacements/readCache/writeCache;
   web data/careerWorker.ts updateCareerCache/careerStats/rebuildStats; Settings â†’ Data "Rebuild Stats").
   GATE TEST careerWorker.test.ts: 20 synthetic seasons, cache = rebuild, placements identical (35 s). Placements
   are written when a whole season is finished (not per competition); the live season is added on read.
   Was: Stats foundation: `placements` written per finished competition (Â§7.2, reuses seasonClose bracket places),
   career stats Â§7.1 per idol Ã— competition + Combined into `stats_cache`, "Rebuild Stats" in Settings â†’ Data,
   a headless 20-season synthetic generator (promotion + progression) for tests; the GATE test built here first.
2. âœ… Records engine: engine stats/records.ts (RECORD_CATEGORIES, rankRecords competition ranking, allTimeRecords
   minMatches + include scope, rankLabel), stats/matchRecords.ts (pairs = H2H per pair, top-100 upsets), fold got
   reverseSweeps/finals/invincibleSeasons/bestLeagueSeasonPoints; cache {seasons, state, records}; careerStats returns
   {rows, pairs, upsets}. Not tracked: "first season reached" tie step, season-range scope.
   Was: Records engine Â§7.3 (pure): competition ranking 1, 2, T3, T3, 5; fixed global rank; min matches 50; scope
   filters; deterministic tie-breaks; all categories.
3. âœ… Achievements: engine stats/achievements.ts seasonAchievements (title runs, Invincible, Grand Slam, Dual
   Crown, Idol of The Season by Â§6.2 score, milestones once, Rookie, Trainee to Star, Giant Killer = careerLine
   giantKills); names in shared/badges.ts BADGES; db replaceAchievements/listAchievements; folded per finished
   season in careerWorker (cache has achievements state); /play close section shows "Badge baru season ini"
   (no popup); no evidence match id stored. Gate test also checks badges = rebuild.
   Was: Achievements Â§7.4: badges computed when a competition finishes, stored with proof match, celebration popup.
4. âœ… Idol Profile `/wiki/idols/$id` (components/idolProfile/*; shared wiki pieces in components/wiki: MatchLog = paged
   list via Worker matchPage (db matchQuery.ts queryMatches cursor on id + countMatchesWhere), IdolLink, careerColumns,
   compLabel; Worker data/wikiWorker.ts: wikiStats = careerStats memoised on (match count, season statuses),
   idolProfile, rivalsOf). Wiki queries use staleTime 0 (app default is âˆž). Not built: edit / change photo / toggle
   active buttons (Input Data + Inactive Manager do that), form, group logo. E2E wiki.e2e.ts plays one season once.
5. âœ… Career Stats `/wiki/career` (components/careerStats: CareerTable = Worker careerTable(comp) + VirtualTable, sticky
   photo+name, sort select, CSV via careerCsv; ColumnPicker; scope = Status/Group/Liga reusing idolDatabase
   filterIdols + exported Select). Not built: season-range scope (cache keeps career totals only), click-to-sort headers.
6. âœ… Head to Head `/wiki/h2h?a=&b=` (components/h2h: H2HCompare, TopRivalries; Worker headToHead + seasonList). Streak
   shown = each idol's career best win streak (no pair-only streak). Match log filters: competition, season.
7. âœ… Hall of Champions `/wiki/champions` (components/champions: WallOfFame = IdolCards with NÃ— most titles first,
   ChampionList; Worker champions = placements rank 1 + rank 2 + FN match score). Tabs skip Swiss/LCQ (no titles).
8. âœ… All-time Records `/wiki/records` (components/records/RecordCard top 10 + "Lihat semua"; Worker records(minMatches)
   = allTimeRecords + upsets + H2H meetings ranked by rankRecords). Name search hides rows, rank stays; min matches
   select. Not built: scope filters on this page (Career Stats has them).
9. âœ… Match Database `/wiki/matches` (reuses components/wiki/MatchLog; filters season, competition, stage, idol, result â€”
   Menang/Kalah only with an idol â€”, order by id = season/competition/stage, Reset Filters). "Newest" = id order, not
   play time.
10. âœ… Season Archive `/wiki/seasons` (Worker data/archiveWorker.ts replays the season: titles â†’ SeasonHonours, 13 final
   tables â†’ competition/LeagueStandings without form/trend, cup top 4 from placements, promotionPlan, db
   listSeasonRatingChanges). Not built: Swiss grid, Unzure groups and cup BRACKETS in the archive (the panels only read
   the current season; reworking them per season = big), season story inside the archive (own page).
11. âœ… Season Story `/story` (engine stats/seasonStory.ts: first titles (hidden in the first season), top-5 upsets, reverse
   sweeps, top-3 streaks, Idol of the Month per MD 1â€“10/11â€“20/21â€“30/31â€“38 by league wins; components/story/StoryCard
   templates; links â†’ the pair's H2H) + Girl Group Stats `/wiki/groups` (components/groups/groupStats; click a group â†’
   member grid). Not built: "records broken" and "dramatic promotion" stories, group logo / own group route.
12. âœ… Dashboard `/dashboard` (fixed card grid: components/dashboard DashboardCard, CompetitionProgress, RatingHistogram;
   reuses groupStats) + Home cinematic `/` (components/home HomeHero = last Unzure champion, HomeActions = continue %,
   next match, latest story card; OnThisDay = same matchday LG round in earlier seasons, biggest upsets first; On Fire =
   current win streak â‰¥ 5; last backup line). Worker data/overviewWorker.ts; db MatchFilter got `round`. Welcome stays
   only for Season 1 draft. Not built: "records just broken" card, form table (On Fire instead), carousel animation.
13. âœ… GATE PASSED 2026-11-13: careerWorker.test.ts â€” 20 synthetic seasons, cache = Rebuild Stats (rows, placements,
   badges identical), and every wiki read timed on that data (Node + in-memory PGlite, ms): career 44, profile 123,
   H2H 27, champions 175, records 465, match page 12 / 5, archive 277, story 364, home/dashboard 225 (asserted < 3 s).
   Browser on OPFS will be slower; not measured in a real browser with 20 seasons.

### Fase 5 plan (started 2026-11-13; user: email + password login only, Supabase + Cloudflare accounts exist) â€” gate: a cloud backup from device A restored on device B; the app works 100% offline without login

1. âœ… `46e5328` PWA: `public/manifest.webmanifest` + `icon.svg`, Workbox `scripts/serviceWorker.mjs` after `vite build`
   (precaches all 84 files / 20.7 MB incl. PGlite WASM; every route â†’ `index.html`), registered in `__root.tsx` only in
   the production build. e2e `offline.e2e.ts` (own preview server on 5181): open once online, then offline a deep link
   loads and the database answers. No skipWaiting (shortcut: new version after all tabs close). Icon is SVG only (no PNG
   apple-touch-icon yet).
2. âœ… `20d48f3` `apps/api` Cloudflare Worker: Better Auth (email + password) + Drizzle on Supabase Postgres (postgres.js,
   pooler port 6543, one client per request), tables user/session/account/verification/cloud_backup, RLS on with no
   policies (0001_rls.sql), .sabung files in the private Supabase Storage bucket `backups` (service key, server only).
   Routes `/api/auth/*`, `/api/backups` GET/POST(?name=â€¦sabung, â‰¤ 90 MB), `/api/backups/:id` GET/DELETE, each filtered on
   the session user. Test `app.test.ts` on PGlite: 2 users, 401, wrong name 400, download = same bytes, other user 404,
   delete, RLS on all 5 tables. The SPA shell is now `index.html` (vite.config `prerender.outputPath: "/index"`) so
   Cloudflare's single-page-application fallback works. `wrangler deploy --dry-run`: 422 KB gzip.
3. âœ… `a6545e4` Settings â†’ Backup â†’ Cloud (`components/settings/CloudBackup.tsx`, `data/cloudApi.ts`): login / sign up,
   "Backup ke cloud" (full .sabung), list, "Pulihkanâ€¦" opens the usual ImportDialog with the downloaded file (new
   `file` prop: no picker), "Hapus" with ConfirmDialog. Offline/no API: "Cloud tidak bisa dihubungi", nothing else
   breaks. Dev: vite proxies `/api` â†’ `wrangler dev` on 8787.
4. âœ… `be24d0a` Supabase project `sabung-idol` (ref `wulhgztfikmtzlfiuxpf`, region ap-south-1 Mumbai, free plan). Pooler
   host is `aws-1-ap-south-1.pooler.supabase.com:6543`, user `postgres.wulhgztfikmtzlfiuxpf`. `pnpm --filter @sabung/api setup`
   applied both migrations (5 tables, RLS on) and created the private bucket `backups`; anonymous REST â†’ 401.
   `apps/api/.dev.vars` holds DB_HOST/DB_USER/DB_PASSWORD (helpers, user-friendly) + SUPABASE_DB_URL (built from them,
   password URL-encoded) + SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY (legacy JWT) + BETTER_AUTH_SECRET.
5. âœ… Deployed: **https://sabung-idol.sabung-api.workers.dev** (`pnpm --filter @sabung/web build` then
   `pnpm --filter @sabung/api exec wrangler deploy`). Secrets: `npx.cmd wrangler secret bulk .dev.vars` in apps/api (run by
   the user; the auto-mode check refuses Claude moving keys). Free plan: sign-up was NOT blocked by the CPU limit.
6. âœ… GATE PASSED 2026-11-13: `cloud.e2e.ts` (device A sign up â†’ "Backup ke cloud" â†’ device B log in â†’ "Pulihkanâ€¦" â†’
   Replace â†’ identical table checksums â†’ delete) on wrangler dev (1.2 min) AND on the deployed URL (4.3 min);
   `offline.e2e.ts` on the preview build AND on the deployed URL (`OFFLINE_URL=â€¦`). Each run leaves one
   `gate-<time>@example.com` user in Supabase (backup deleted, user not).

Deferred on purpose: Home cinematic, Rebuild Stats, achievements, stats pages â†’ Fase 4 (PRD Â§15).

### Fase 6 plan (APPROVED 2026-11-13, post-PRD updates) â€” each step: tests, preview upload, user says "deploy"

User decisions: Daesang + Music Bank = OPENER of season N+1 with season N's champions (Season 1 has none);
Perennial Podium = 100 (already in code). NOT wanted: seeded seasons, undo matchday, Safari/browser-specific
work, any speed fix that makes the app or database heavier (so no memfs2opfs = whole db in memory).
A big layout/theme redesign of almost every page comes AFTER this plan, from user references.
1. âœ… Branding per D1 league: Settings rows D1Aâ€“D1F + the other cups (no D1/D2 rows); `components/play/competitionLinks` brandOf/labelOf (D2X = D1X logo/colour, "{name} Â· Divisi 2"), `data/branding.ts` useBranding = every screen that names a competition, `components/CompetitionLogo`; league tabs + heading show logo/name; createDraftSeason copies the last season's branding.
2. âœ… Roster cards (logo/name/colour) + `components/settings/rosterProblems` = every problem of the 12 leagues in ONE list outside the popup (size, twice, in two leagues, inactive). LeagueRosterModal got `title`/`logo` props.
3. âœ… `components/competition/MatchRow` (an open match IS the button, name "Main A vs B") + `MatchList` (rounds) in league fixtures and under every Swiss group, LCQ group and Unzure group table; brackets were already clickable.
4. âœ… MatchModal: preset scores (every valid BoN score), Manual = set the score directly (+/âˆ’), more content
   (big photos, rating + win chance, H2H, last-5 form, season record). Direct scores: games alternate, winner
   takes the last game (no fake reverse sweep).
5. âœ… Wheel picker: physical wheel, 12â€“16 alternating segments, ticking pointer, ease-out; Spin all = one spin per
   game with a pause (Bo3 â‰¤ 3, Bo5 â‰¤ 5â€¦).
6. âœ… (with step 3) Every match playable one by one: IDL LG/UB/LB/FN, SWS, LCQ, UZC groups + KO, INK, NUG, B-Side, DSG, MBK.
7. âœ… Daesang + Music Bank = opener: engine `season/gala.ts` openerPairs (at Start New Season â†’ `config.opener`, zod `Opener`) + playOpener before the league phase (pending opener never holds up the leagues; done needs it). Season 1: status "none" (not a close blocker). Season 1 = 5,583 matches, later 5,590. "Sampai fase berikutnya" plays the opener first.
8. âœ… Small bugs: Engine Tuning table scrolls, notices show names (`withNames` in usePlaySeason), clash notice in Indonesian. NOT done: floating the storage warning (it covered buttons; CLS 0.083 is already "good").
9. (partly âœ… 2026-11-14: profile edit buttons = idolProfile/ProfileEdit (updateIdol, replacePhoto; rating stays in Rating Manager);
   archive brackets/Swiss/groups = archive/ArchiveBrackets via cupView(comps, seasonId); stories points-record + late-promotion =
   engine stats/seasonDrama (+test), storyWorker best from db leagueTotals. Then âœ…: photo focal point (db setPhotoFocal, listIdols focalX/Y,
   IdolPhoto objectPosition, idolProfile/PhotoFocal), group page /wiki/group/$id + logo (db setGroupLogo, listGroups logoId).
   Still open: Career Stats season range (cache keeps career totals only).) Skipped features: archive brackets/Swiss/groups, Career Stats season range, group logo + group page, edit
   buttons on profile, "records broken" + "dramatic promotion" stories, photo focal point.
10. (partly âœ…: Trophy cabinet = idolProfile/TrophyCabinet; Rivalry label = h2h/rivalryLabel (+test) in H2H and profile Rivals.
    Then âœ…: Season Recap = archive/recapCard drawRecap (canvas 1080Ã—1350) + RecapButton on Season Archive; final predictions =
    data/predictionsWorker (event_log code PREDICTION, latest pick per match; hidden from notices) + play/FinalPredictions on cup
    panels + Dashboard accuracy.) PRD Â§16: Season Recap card 1080Ã—1350, Rivalry label, light theme, final predictions, retirement & debut,
    transfer window (propose rules first) + Trophy cabinet on the idol profile.
11. âœ… (2026-11-14) Measured: engine replay of a full season 15â€“25 ms; db listSeasonMatches ~145 ms (the biggest cost, 2Ã— per
    panel, 12Ã— on Season Progression). Fix: data/seasonMatches = cached read keyed by db seasonMatchStamp (count + latest
    played_at), max 2 seasons kept; every reader uses it except playSeason (extends its own copy). Bundle: 23 MB = PGlite wasm 9 MB +
    data 6 MB (needed) + default idols.json 4 MB (kept: offline first install); app JS 360 KB + worker 810 KB â€” left as is.
    Swiss / LCQ through-out âœ… (engine foldSeason, own line only; career cache key career-v2). Season range DROPPED by the user.
    Lighter + faster without growing the app or the db: measure first (bundle, start-up, page reads), fix the biggest.
User 2026-11-13 (later): retirement & debut and transfer window DROPPED. Final predictions stay.

### Redesign plan (APPROVED 2026-11-13) â€” brief: design/NOTES.md "penjelasanâ€¦" row
R1 âœ… Foundation: strong sans (proposal: Archivo variable = body + wide/condensed headlines from one file; a
   blackletter accent only for ornamental numbers), no outlines/boxes (fills, glow, single lines), freer use of the
   palette on dark, inline-SVG grain/halftone/torn edges + gothic ornaments, shared components restyled.
   Built: theme.css = Archivo variable (wdth) + UnifrakturMaguntia (`font-gothic`, ornaments only) + Geist Mono; tokens.css base =
   crimson/navy glows on black, fixed SVG grain overlay, h1/h2/.font-display wide 800 caps; components = `.tag` `.kicker`
   `.outline-text` `.corner-marks` `.torn` `.panel`. Button = fills (no outline), caps. Modal = top crimson line + shadow.
   IdolCard = frameless, torn photo, blackletter rating + tier chip, group-colour glow. Script removed every boxed
   outline (58 files): fields = underline on a fill, cards = `.panel`, chips = fills. Only text sizes xsâ€¦3xl exist.
R2 âœ… Home, Sabung Idol, competition panels: `components/competition/CompetitionCover` (tag, issue line, huge name + giant
   outline word, stats with colour lines, leader/champion torn photo) on every league and cup panel + Unzure; league Overview =
   top-5 IdolCards with blackletter ranks. HomeHero = cover with giant UNZURE outline, vertical label, Issue NÂº tag; Home
   progress number huge; On Fire = torn photo strip. /play header with giant blackletter season number; timeline phases 01â€“03
   with lines, no panels.
R3 Wiki pages. R4 Studio pages. Then steps 9â€“11 in the new style (light theme dropped: the brief keeps it dark).

### Update 2 plan (APPROVED 2026-11-13) â€” refs: design/NOTES.md "Update 2"; replaces R3, R4 stays after
U1 âœ… Sim controls: PlayTarget `comps` takes an optional `round` ("R1" = every group's "A-R1"â€¦; data/seasonRunner `allows` + test).
   /play "Main matchday N semua liga"; Unzure "Main Swiss R1" (all groups) / "Main sampai akhir {fase}" / juara; B-Side
   "Ronde X di semua cup" + "Semua cup sampai selesai". League panels already had matchday / end of league.
U2 âœ… data/bracketSkeleton (engine templates â†’ every slot from the start, id "" = blank, cells sorted in template order;
   a match is OPEN when it has no score: group draws have no winner). TournamentBracketTree = photos, score per side,
   connectors, round names. SwissPlayInBracket = 5 rounds Ã— record buckets with blanks + clickable open (prop open[round]).
   components/competition GroupStage (group tabs, table beside schedule), GroupTable with photos, GalaStage (DSG/MBK),
   Nugu rounds with more than 8 matches = MatchList, bracket from R16.
U3 âœ… data/homeFacts (leaders + facts, pure + test) via overview (leaders, facts, totals; next/reigning/onFire removed).
   Home = HomeNumbers / HomeFact / HomeLeaders. Dashboard = header, dashboard/D1Board (6 D1 tabs, LineRace title race +
   zone table), dashboard/TournamentMap (static order + formats), loose CSS columns of DashboardCard (no box).
U4 âœ… /wiki/progression: progression/RaceGrid (6 races), Bump (positions), progress bars, TitleShare. charts/LineRace +
   charts/titleRace (pointsByMatchday + test) are shared.
U5 âœ… Groups: groupStats(+byComp, record) + GroupEntry list; worker titlesByComp. Career: careerColumns columnsFor(comp)
   (no titles for SWS/LCQ; UZC group exit/advance), ColumnPicker per tab, Podium. Profile: ProfileHero dossier with picker,
   CareerScope; /wiki/profile = top-rated idol. H2H: tale of the tape (games, last 5 from headToHead). Champions: per
   season, many-champion comps grouped; champions() returns third. NOT done: Swiss/LCQ "lolos/gugur" career counts
   (no placements for SWS/LCQ; would change the engine stats + golden snapshots).
U6 âœ… components/PageHeader on Studio + remaining wiki pages + Story. R4 âœ… (2026-11-14): tokens.css .studio-flow/.studio-section
   (numbered chapter: crimson rule, blackletter 01â€¦, big h2) = settings SECTION + Input Data + Rating Manager sections. Nav: Idol Profile, Season Progression.

Production (2026-11-14): version 01ce8996 = Update 3 V1â€“V6 + import fixes.

### Update 3 plan (APPROVED 2026-11-14) â€” doc "Beberapa update dan perubahan 2.docx" (12 pictures, not in git)
V1 âœ… engine season/types pendingBatch: a round (bracket), a Swiss round of all groups, and EVERY group matchday are played or
   listed pending together (was: the first pending match stopped the track, so panels showed 1 match at a time). SeasonResult
   .entrants = each bracket cup's seeds â†’ bracketSkeleton fills seeded slots early. WheelPicker spin has its own timer (the
   "Spin all" pause clean-up cancelled it: stuck after one spin). Bracket: final/GF in its own column at the right (big,
   gold), 3RD under it; double-elim round names (Ronde 1, Final upper, Lower ronde N, Final lower). CupPanel champions above
   the play buttons; IdolCard glow smaller. The Idols playoff = "Playoff" tab of LeaguePanel; D1/D2 "Simulate semua liga".
V2 âœ… MatchHeader theme {accent token, kicker, grandFinal} (PlayMatchDialog ACCENT map; leagues/B-Side use league branding colour):
   tilted big photos, faded blackletter competition word, gothic VS, gold + trophies for F/GF/Daesang. LiveMatchVisualizer:
   tug-of-war per game, "Game N berlangsung" (never the total), Match point, winner line. WheelPicker: rim bulbs blink,
   gold pointer/hub, spin winner photo lights up, big score. e2e cupPanels checks no spoiler + Spin all to the end.
V3 âœ… tokens.css .photo-frame (crimsonâ†’gold passe-partout) replaces .torn everywhere; tier colours S gold, A red, B violet,
   C teal, D navy; WallOfFame count = gold blackletter number above the card; engine rankLabel "#3 bersama" (was T3);
   StoryCard = newspaper (lead story big, coloured rule per kind, framed photo, no crimson blocks); /wiki/progression
   chapter 03 = Bump codes={["IDL"]} (Bump takes codes); engine seasonScores + seasonTop â†’ honours podium = season top 3
   (seasonOverview / archive .seasonTop, uzcThird gone); components/TierStrip (Rating Manager + Idol Database);
   ratingManager/RatingList + RatingRow (rows since 2026-11-15) (slider commits on release, number field, Â±5, quick values, record, titles).
V4 âœ… /wiki/groups = Tabs "Peringkat" (GroupEntry now shows the group logo) + "Semua grup" (groups/AllGroups: every group,
   logo, members, link; form "Tambah grup" with optional logo â†’ db addGroup (+test) / worker addGroup). /wiki/group/$id
   works for a group without members. H2H TopRivalries: the whole row is one link. Backup section "base" (shared
   SECTION_LABELS, db SECTION_TABLES): groups, photos, idols, + the current season's seasons/competitions/entries, no
   matches (+test). Replace with it on a database that has matches fails and rolls back (FKs, same as the Idol section).
V5 âœ… (golden snapshot updated twice: intended engine changes)
   - Re-roll: SeasonInput.salt {matchId: n} â†’ matchRng(seed, id, salt). data/singleMatch simulateMatch(id, salt) (worker);
     PlayMatchDialog simulate = a random salt per press; MatchModal simulate is async + "Simulate ulang". matchPreview
     no longer carries games. Bulk "Main â€¦" buttons stay on the season seed.
   - Momentum (series.ts): the side behind gets +3% per game behind (max 6%). PRD Â§5.10 check now on games with nobody
     behind (still 64%); more Bo5 go to 5 games.
   - Upset cups (matchPlayer): NUG / BS* use scale Ã—1.4, sigma Ã—1.5, and fatigue âˆ’0.75 per big-cup match this season
     (SWS, LCQ, UZC, INK, IDL playoff â€” not the IDL league), at most âˆ’6. Measured over 10 seasons: a 10+ favourite lost
     20.0% â†’ 26.8% (upsetCups.test). Form already counted every competition (last 5, Â±3/âˆ’2).
   - Progression (seasonClose): PRESTIGE UZC/SWS/LCQ 1, IDL .9, D1 .8, INK .7, NUG .6, BS .5, DSG .4, MBK .35, D2 .25
     ("Crown Cup" = Inkigayo). Gain = performance (Â±6) + titles 3 Ã— prestige (â‰¤ 5) + giant kills 0.5 (â‰¤ 2) Â± 2 promotion,
     SUPERSEDED 2026-11-15: season delta = sum of expectation parts (season/expectation.ts: per competition group, value vs a rating fit; record; giants; Â±1 move), gains Ã— gainFactor (55â†’2.5, 65â†’2, 72â†’1.4, 80â†’1, 86â†’0.5, 90â†’0.3, 95â†’0.12, 100â†’0.04), losses in full with the part past âˆ’2 Ã— up to 1.5 for 80+, floor âˆ’12. Locked by progressionShape.test + expectation.test. The >92 regression is gone. Reason string says
     the factor. seasonScores/seasonTop unchanged in shape.
V6 âœ… part 1 (user: web data OVERWRITES; new idols: user sends a list; photos: test with IVE first)
   - idols.role (migration 0002_idol_role, nullable text; shared idolInputSchema role optional, max 80). updateIdol only
     sets role when given. Profile: edit form field + shown in the hero facts.
   - db updateIdolDetails(rows, dryRun) (+test): match name + group (case-insensitive), overwrite birthday / nationality
     / role that the row gives; returns { updated, unknown }. Worker updateIdolDetails. Input Data section
     inputData/IdolDetailsImport (JSON file â†’ preview â†’ Terapkan), e2e idolDetails.
   - seed/idol-details.json: all 242 default idols (birthday, ISO nationality, kprofiles position; 23 without official
     position have no role), applied by loadDefaultData on a fresh install (+ seedData test). Same file is
     import/idol-details.json for the user's existing database. Sources: kprofiles.com member profiles (2026-11-14),
     Jini's birthday checked on Wikipedia (2004-04-16).
   - import/ (git-ignored): ive-photos/ (6 kprofiles photos named as in the database, for Photo Import),
     ive-details.json, idol-details.json.

## Architecture in one picture

```
page (React, apps/web/src/pages) â”€â”€Comlinkâ”€â”€â–¶ Worker (apps/web/src/data/worker.ts)
   â”‚ TanStack Query (IDOLS_QUERY, SEASON_QUERY)          â”œâ”€ @sabung/db   (Drizzle + PGlite on OPFS)
   â”‚ IdolDataProvider feeds @sabung/ui components       â”œâ”€ @sabung/engine (pure season simulation)
   â”” engine() from data/engineClient.ts                 â””â”€ OPFS files: photos, snapshots, marker files
```

- Monorepo: pnpm workspaces + Turborepo. `apps/web` (TanStack Start SPA, routes in `src/pages`),
  `packages/ui` (design system + Storybook), `packages/engine`, `packages/db`, `packages/shared`.
- **One OPFS database per Worker**; `engine(name)` makes the Worker, which reads its database name from
  `self.name`. Main database name: `sabung-idol` (`MAIN_DATABASE`).
- Every database call goes through `worker.ts` (the API object; ~180 lines). Pages never touch PGlite.
- Packages are `sideEffects: false`; never import a value from `@sabung/db` into a page (it would pull
  PGlite into the main bundle) â€” type imports are fine; shared constants live in `@sabung/shared`.

## Where things live

### packages/shared (pure, used everywhere)
- `competitions.ts` codes (D1Aâ€“F, D2Aâ€“F, IDL, SWS, LCQ, UZC, INK, NUG, BSAâ€“F, DSG, MBK) Â· `stages.ts` Â·
  `matchId.ts` (`buildMatchId`, `classifyMatch` â€” ids are deterministic: `S01-D1A-LG-MD01-M01`).
- `bestOf.ts` PRD default BoN Â· `seasonConfig.ts` Settings model: competitions on/off + dependencies,
  BoN per stage, Engine Tuning (+ `TUNING_PRESETS`), `seasonBestOf`, `competitionKeyOf`.
- `idolSchema.ts` (Zod), `idolRules.ts` (duplicate rules), `idolBatch.ts` (paste/CSV/JSON â†’ preview),
  `tier.ts`, `backupSections.ts`, `ulid.ts`.

### packages/engine (pure, no I/O)
- `series.ts`/`probability.ts`/`form.ts`/`rng.ts` one match; `standings.ts` tables + tie-breaks;
  `roundRobin`, `swiss*`, `groupDraw`, `knockout*`, `doubleElimination`, `nuguPlan`, `bracket.ts`.
- `season/runSeason.ts` the whole season: league phase â†’ interleaved cups â†’ Gala Night.
  **Replay model (Fase 3):** input `saved` results are reused (same pairing), a match not saved is only
  played if `input.target(match)` allows it, otherwise it is *pending*. League matches can be pending
  and the league goes on (fixtures don't depend on results); a cup stops at its first pending match
  (throws `PENDING`, caught per track in `interleave.ts`) while other cups continue; the gala waits.
  Result: `matches, titles, pending (what can be played next), stale (saved but no longer happening),
  draws (Swiss/LCQ groups, Unzure pots and groups), done`.
- `season/matchPlayer.ts` replay logic; `leaguePhase.ts` (`pickTheIdols`; uses `input.theIdols` if
  given); `unzurePath.ts`, `cups.ts` (B-Side reports each cup separately), `gala.ts`, `splitLeagues.ts`
  (Data Maker: top 120 â†’ D1, next 120 â†’ D2, snake over 6, seeds spread, rest reserves).
- Golden test (`runSeason.test.ts`) must never change unless the engine is meant to change.

### packages/db (Drizzle + PGlite)
- `schema.ts` tables: groups, idols (unique lower(name)+group), photos, seasons (config jsonb),
  competitions (branding per season), entries (rosters: comp + stage LG; The Idols = comp `IDL`,
  stored at season start), matches (append-only, games bitmask), placements, rating_history,
  achievements, stats_cache, event_log. Migrations bundled (`migrations.ts`).
- `idols.ts` add/update/active/delete (+ `deleteBlocker`: matches or a roster), `groups.ts`, `photos.ts`
  (`forgetPhotos`), `seasons.ts` (draft season, rosters, `replaceInRoster`, `updateSeason`,
  `setLeagueRosters` draft-only, branding, `resetSeason`), `seasonPlay.ts` (`listSeasonMatches`,
  `deleteMatches`, `startSeason` with problems + The Idols), `saveMatches.ts`, `leagueTable.ts`,
  `integrity.ts`, `backupRead.ts`/`backupWrite.ts` (Merge by name+group, Replace, preview = rolled-back
  import), `eventLog.ts` (`lastEventAt`).

### apps/api (Cloudflare Worker: cloud backup API + serves the built web app)
- `src/index.ts` Worker entry (`/api/*` â†’ `app.ts`, else static assets) Â· `app.ts` routes Â· `auth.ts` Better Auth Â·
  `backups.ts` list/upload/download/delete per user Â· `files.ts` Supabase Storage (+ in-memory for tests) Â· `schema.ts`
  Â· `db.ts` the Db type Â· `migrations/` (drizzle-kit, `pnpm db:generate`) Â· `scripts/setupSupabase.mjs` Â·
  `wrangler.jsonc` (assets = `../web/dist/client`, worker first only on `/api/*`). Secrets: `.dev.vars` (git-ignored).

### apps/web/src/data (saving and loading; Worker side and its clients)
- `worker.ts` the Worker API Â· `engineClient.ts` `engine()` Â· `seasonRunner.ts` **season play**:
  `playSeason(target)` (targets: all / phase / stage / round / ids / comps; chunks of 1,000, pause,
  one transaction per round, stale removed), `seasonOverview`, `leagueView`, `cupView`, `seasonInput` Â· `singleMatch.ts` `matchPreview(id)` /
  `acceptMatch(id, games, method)` (one match through the MatchModal).
- `loadDefaultData.ts`/`seedData.ts` default idols from `seed/idols.json` (marker I-SEED-001) Â·
  `firstSeason.ts` Season 1 draft Â· `startDefaultData.ts` start-up chain (+ backup reminder, integrity).
- `photoFiles.ts`/`photoSizes.ts`/`photoCache.ts` photos in OPFS `<db>-photos/<id>/` (64/256/1024, never
  enlarged) Â· `backup/sabungFile.ts` (.sabung ZIP format) Â· `backup/backupWorker.ts` (export/import,
  snapshots in `<db>-snapshots`, 3 kept) Â· `integrityWorker.ts` Â· `databaseReset.ts`/`resetOffer.ts`.
- Simulation Timeline (revamp 2026-11-16): engine `stats/simHighlights.ts` (types, tracks, whole-season mode, points per round), `leagueTimeline.ts` (leaders, zones, upsets, rivalries, top-6 miss, finale) and `cupTimeline.ts` (Swiss/LCQ/groups/knockout); rivals = db `mostMetPairs` (H2H top 10). UI `components/play/SimTimeline.tsx` + `TimelineFinale.tsx` + `timelineText.ts` (labels, timeline-only headlines; news kinds via storyText). Timeline-only story kinds are NOT in AnyStory (so storyText/newsScore stay untouched).
- Simulation popup rework (2026-11-17, user): `Modal full` (packages/ui) = whole screen on an opaque bg-bg-base backdrop, z-40 (over header z-20 / bottom bar z-30; toasts z-50 stay on top) so the page behind never spoils results; SimTimeline uses it for every bulk play. League tracks (any LG point) = `play/LeagueTrack.tsx`: the timeline + "Live" standings (progression TimingTower + tower(leagueView)) on one clock `play/broadcast.ts` (DAY_MS 700 per matchday, STORY_MS 2600 on a matchday with a story, playoff points + finale after; starts at the first matchday with a story — shortcut, the timeline does not carry the play`s first matchday); cards ahead of the clock show only their label until reached or the track is touched; Next / Skip to the end; reduced motion = no auto. Cup tracks = `play/TrackNews.tsx`: rounds in order as news-card grids (first story = large lead), finale last. Whole-season review unchanged. e2e: simulator (opaque, 20 live rows, clock moves, axe; test-results/broadcast-league*.png), cupPanels (Unzure news page, no timeline, axe; news-unzure.png).
- Flags + card follow-up (2026-11-17): nationality is a flag image, never emoji/letters: `packages/ui/src/components/Flag.tsx` (`Flag`, `countryName` via Intl.DisplayNames; alt = English country name; `decorative` = alt "" next to written names) + self-made SVGs in `apps/web/public/flags/<code>.svg` for the 13 codes the data uses (AU CN HK ID IT JP KR PH SE TH TW US VN; a new code needs a file + the FLAGS set, until then it shows its letters). Used on the card, the profile hero (flag + country name) and the nationality filter (country names). Card text one step smaller (rating xl, tier sm, name base, group 9px). S+ frame richer than S: 4px prismatic, double inner rule, violet/gold glow. Group logo: the card shows it (unit test), but no default group has one and a logo can only be set when adding a NEW group (AllGroups) — existing groups can't get one yet.
- Idol card (premium redesign 2026-11-17, replaces 653f243/ecd4824): `packages/ui/src/components/IdolCard.tsx` + `.tcg-card` in tokens.css. Full-art 5:7 card; `data-tier` picks the frame: S+ prismatic conic foil + holo (rainbow layer + sweeping sheen), S gold foil + sheen, A crimson metal, B silver, C/D steel, F matte navy. Sheen = one ::after per card, `mix-blend-mode: screen` (color-dodge gave a purple cast), moves only on hover, never with reduced motion. FUT-style column top-left: rating (font-display text-2xl black), solid tier badge (TIER_FILL, text-lg), flag; group logo top-right; dark plate: group, NAME (2 lines max), age + titles. No text-4xl in this scale (stops at 3xl). Flag emoji show as letters on Windows Chromium (no flag font there). Screenshots: wiki.e2e saves test-results/idol-card-grid.png, idol-card-grid-phone.png, idol-card-top-tier.png; axe runs on the grid.
- Replays (2026-11-17): Season Progression charts replay on demand, never during a simulation: `components/progression/useReplay.ts` (latest matchday until Play; Play from the end restarts at 1; 450 ms a matchday; scrubbing pauses) + `ReplayControls.tsx` (Play/Pause, Replay, matchday slider). `LineRace` gained `upTo` (points drawn; scales stay the full season). Title race (six together), standings movement and The Idols movement each have controls. Chapter 05 Timing tower: `TowerReplay.tsx` (league picker D1 + The Idols) → `TimingTower.tsx` (`tower(view, day)`: rank, ▲/▼ moved since the matchday before, points, gap; Leader / Level / −n; rows slide by translateY, none with reduced motion). Telemetry is now chapter 06.
- Telemetry (2026-11-17): engine `stats/seasonTelemetry.ts` (+test): per idol with ≥ 10 games, actual = share of games won, expected = mean game-win chance from both ratings (gameWinProbability, season tuning scale) weighted by games; delta = actual − expected (game level, so Bo-N length doesn't flatter favourites). Worker `data/telemetryWorker.ts` (current season replay); UI `components/progression/Telemetry.tsx` = Season Progression chapter 05: scatter rating × delta (cool above, accent below; top 5 each way named, labels pushed apart and dropped when > 20px off), dot hover titles, Over-/Under-performers lists as the text view. UPGRADE (2026-11-17, task 4): hovering a dot draws her name · rating · delta in the chart at once (native <title> was too slow/missed); clicking a dot, a name in the lists, or the "Open an idol`s telemetry" search opens `progression/IdolTelemetry.tsx` (Modal): chart of games won vs expected per season (all competitions), then per season a table per competition: games, won %, expected %, result, achievement 0–100 vs expected (clamped 0–100). Worker `data/idolTelemetryWorker.ts` (replays every non-draft season; `seasonTelemetry(..., minGames)`; engine `placeExpectations` = the fitted place rows, now used by `expectationParts` too).
- Morale (2026-11-17): engine `morale.ts` (+test). Per idol, from 0 each season: after every match morale × 0.85 + win +1 / loss −1, upset (gap ≥ 8) ±2 more, a sweep ±1 more, a final (F/GF/FN) +3 won / −2 lost; clamped ±10. Effect = morale/10 × 2 rating points (cap ±2, on top of form −2…+3; best vs worst morale moves one game < 6 percentage points, tested). Applied in `season/matchPlayer.ts` next to form, so results changed (golden snapshot moved, own commit). Not stored: recomputed from results (`moraleTrack`). Shown: match dialog facts (Form, Morale going in; `data/singleMatch.ts`) and idol profile Overview "This season · right now" (`data/idolMood.ts`).
- Board targets (2026-11-17): engine `season/boardTargets.ts` (+test). Every D1/D2 idol gets a target from her pre-season (first-match) rating rank in her league: D1 #1 title, #2–4 top 4, #5–10 top half, rest avoid relegation (finish ≤ n−3); D2 #1 title, #2–3 promotion, #4–10 top half, rest off the bottom 5 (≤ n−5). Graded once the league is complete: exceeded (reached the next tighter target), met, missed (within the next looser one), failed. `closePreview` returns `targets`; Season Verdict shows the grade counts and each row target · finish · grade. Not shown before the season yet (targets are derived, nothing stored).
- Season awards (rework 2026-11-17): engine `stats/seasonAwards.ts` (+test) — every match/title weighted by its tournament tier = `PRESTIGE` (`season/expectation.ts`, the rating model's table; Unzure/Swiss/LCQ 1, IDL 0.9, D1 0.8, INK 0.7, NUG 0.6, B-Side 0.5, DSG 0.4, MBK 0.35, D2 0.25). Award = `{ key, id, value, top }` (top = 10 nominees, winner first; MAMA ids are GROUP ids). `seasonEndAwards(matches, titles, leagues, plan, { groups, badges })` in `season/seasonClose.ts`; Worker `data/awardsWorker.ts`; `awardExtra(idols, badges)` in `data/seasonClose.ts`. UI `components/play/SeasonAwards.tsx` (MVI + Idol of the Season side by side, then a grid; each: how-line, `SeasonStatLine` (shared with HonoursIdol), "Top 10 nominees" button) + `awardText.ts` (name, what, how, value). Order: MVI, Idol of the Season, MAMA, Golden Disk, Chart Topper, Encore, Daebak, Unbreakable, Trend Setter, Glow Up, Hallyu Wave (Hit Maker removed). RULES (t = tier): MIN_MATCHES 20 for MVI, Daebak, Unbreakable, Trend Setter. MVI = (100 × Σt·win + 10 × Σt·game diff) / matches (tie: wins). IOTS = season score (`seasonScores`, = Honours podium #1). MAMA = sum of the group's best 3 members' season scores. Golden Disk = Σt of titles (tie: title count, badges, wins). Chart Topper = Σt of matchdays at #1 of IDL/D1 leagues (tie: wins). Encore = Σt·wins (tie: fewer losses). Daebak = lowest Σt·losses / Σt·matches, shown % (tie: more weighted matches, wins). Unbreakable = lowest Σt·games conceded / Σt·matches. Trend Setter (redefined, was mean − std dev) = Σt of the competitions she won more matches than she lost in (≥ 3 played) (tie: count, wins). Glow Up = season-end rating gain before award bonus (tie: wins). Hallyu Wave = Σt·matches. Last tie: id. AWARD BONUS (rating, at season end, in `seasonProgression`, row.award, reason "awards +n"): MVI +2, IOTS +2, every other winner +1, MAMA +1 to each of the group's 3 counted members; capped +3 per idol (MAX_AWARD_BONUS), rating ≤ 100. Golden snapshot unchanged (bonus is after the season). careerWorker now takes `seasonScores` directly (no award work there).
- Award history (2026-11-17): career cache key `career-v4` (+ `awards`: season number → winners `{ key, id, value }`, MAMA id = group id; computed when a finished season is folded, with `seasonEndAwards` + `data/awardExtra.ts`). `wikiWorker.awardHistory` (worker `awardHistory`, query key ["award-history"]). Shown: All-time Records "Awards" section first (`components/records/AwardRecords.tsx`, one RecordCard per award: winner, seasons, n×; replaces the old podium-based "Idol of the Season" card, `idolOfSeason` removed) then "Career records"; Idol Profile Overview "Award cabinet" (`idolProfile/AwardCabinet.tsx`, idolProfile returns `awards`); Girl Group Stats list + group page "MAMA n×" with seasons (`groups/useMama.ts`, GroupEntry `mama` prop).
- Readable decorative font + awards hall (2026-11-17, user): `--font-gothic` (class font-gothic, 31 places) is now Bungee (@fontsource/bungee, OFL; caps-only street-sign display) instead of the UnifrakturMaguntia blackletter (package removed). All-time Records = two tabs in one panel: Records (search, min matches, cards) and Awards = `records/AwardRecords.tsx` `AwardHall`: a tab per award like a Hall of Champions tab — name/what/how, WallOfFame (title "Most wins", unit "wins"; new optional props) + ChampionList (new optional `detail` line = the award number); MAMA = groups by season with logo. e2e wiki records test covers both tabs + axe; screenshots test-results/records-awards.png, font-before*/font-after*/font-before-after*.png.
- Compact + expand (2026-11-17, task 5): shared `components/ShowMore.tsx` (children(open) + one toggle button, "Show less" when open; unit test). Used on: Season Progression "Titles by girl group" (top 5), Season Honours "Every champion" (first 6 cards; play page + archive), Girl Group Stats rankings (top 10), Dashboard Season map (names + best-of only; entrants, formats and the qualification line on "Show formats and entrants"). Checked and left: Home, Records (cards already top 10), awards (nominees already folded), Hall of Champions, H2H, competition panels.
- Y2K icons (task 6, 2026-11-17, user picked A "Chrome line"): BUILT with no new dependency. One shared place instead of editing 34 files: `packages/ui/src/components/ChromeIconDefs.tsx` (gradient `#y2k-chrome`, user-space so straight lines get it; mounted once in AppShell) + `svg.lucide` rule in tokens.css @layer base (stroke url(#y2k-chrome) with fallback `--chrome-mid`, stroke-width 2.25, static 2px ice glow — not animated, so nothing to switch off for reduced motion; utilities on an icon still win). Tokens `--chrome-hi/mid/lo/rim/glow` (the app is dark-only; a light theme would redefine these). `.icon-tone` keeps a meaning colour: notice levels warning/blocker/error (`notice.ts` LEVEL), trophy cabinet gold/accent, award cabinet, grand-final trophy, roster "also in" warning. New icons get chrome automatically. aria labels untouched. e2e `icons.e2e.ts`: before (rule removed via CSSOM) / after screenshots in apps/web/test-results (icons-before.png, icons-after.png, icons-after-phone.png), every non-tone icon has a url() stroke, axe clean.
- Whole-season timeline (2026-11-17): `components/play/SeasonReview.tsx` replaces the track for a whole-season play: 3 headlines (one per competition, by newsScore), a Champions grid (each with one line: a story not already a headline, else the summary), promoted/relegated, 6 key moments (news kinds only, no timeline-only kinds). `Finale.news` = `TitleNews[]` per competition {stories (top 3: title news + unbeaten), summary}; every finale shows stories or, with none, the `title-summary` (league points + margin / final score; score 0, never in Season Story).
- Title news (2026-11-16): engine `stats/titleNews.ts`, per title (any format, field ≥ 4 idols; Daesang/Music Bank skipped): `underdog-champion` (champion ≥ 5 below the favourite = highest first-match rating, with ≥ 3 idols rated above; score grows with gap, idols above, prestige: 90 vs 78 past 6 = breaking), `favourite-flop` (clear favourite who did not win; league rank or exit stage/round), `title-race` (league: level = tiebreak 85, narrow ≤ 2, runaway ≥ 10), `final-thriller` (knockout final won by one game, loser ≥ 1). In Season Story via storyWorker; the timeline `Finale.news` = the top title story of each competition decided in that play (whole-season view: all, by score), shown with kicker + headline in TimelineFinale.
- Golden snapshot (engine season/runSeason.test.ts): any change to who meets whom moves it. Update it only in its own commit naming the cause; 885d1a5 followed 4b76608 (Idols playoff LB1: seeds 9/10 vs upper losers).
- Story/highlights (2026-11-16): engine `stats/seasonMoments.ts` (big match, shock exit, clinched, champion), `simHighlights.ts` (one bulk play, from before/after replays; returned by `playSeason`), `careerNews.ts` (rivalry renewed, farewell), `newsScore` BREAKING=80. Web: `data/storyContext.ts` (earlier seasons), `components/story/storyText.ts` (all headlines), `components/play/SimTimeline.tsx` + `timelineStore.ts` and `GrandFinalCelebration.tsx` + `celebrationStore.ts` (UZC round F accepted in PlayMatchDialog); both rendered once in AppShell.
- Season Honours (2026-11-16): `data/honoursWorker.ts` `podiumOf` (one replay: record/games/best run via `podiumDetail.seasonRecord`, titles, places from `seasonPlacements` — NOT the saved placements, which only exist once the career cache folds the season); news = the shared ["season-story", id] query. UI: `PodiumDetail.tsx` (podium spread + Unzure champion) and `HonoursIdol.tsx` (one idol). Per-season #1 = `seasonArchive(id).seasonTop[0]`. e2e waits must skip infinite animations (breaking-news dot). Unzure champion block = `HonoursIdol wide` (2026-11-17): full width, stats in 6 columns (`SeasonStatLine wide`), places left-aligned, news in 2 columns; from lg the photo sits left of the rest (simulator.e2e checks width > 900, saves test-results/honours-unzure.png).
- Full storage (2026-11-16): `data/storageFull.ts` (isStorageFull, W-STORAGE-003); `notify()` maps any error whose context says the disk is full to one pinned warning (not logged). Photo writes are all-or-nothing (`storePhotoFiles` cleans its folder; worker `keepPhoto`). Dashboard `components/dashboard/StorageTile.tsx` (used of quota, bar, warning > 80%).
- Cloud photos without big originals (2026-11-16, user): `data/backup/cloudPhotos.ts` (`cloudFile` = the 1024 copy, or orig when it is the biggest; `withoutOriginals` for cloud backups: drops orig file + sizes entry). `exportBackup(..., cloud=true)` only from cloudUpload; local downloads stay complete. Sync uploads `cloudFile` under the original's hash (API no longer checks bytes vs hash).
- Cloud backup in parts (2026-11-16): Supabase free rejects objects > 50 MB, so the app uploads 20 MB parts (`PUT /api/backups/upload/<uuid>/<n>`, 3 tries each) then `POST /api/backups/upload/<uuid>?name&parts&size`; the backup id is `<uuid>.<parts>` (no migration), download streams the parts joined, delete removes them; old single-file backups still work. The upload runs in `data/cloudUpload.ts` (survives leaving Settings).
- Cloud sync (2026-11-16, user decisions): photos + idol/group info (and league logos) between a user's devices; NOT stats, matches, seasons; ratings and rosters only as a starting value (new idol / fresh device); deletes and gallery removals never sync. Local: `updatedAt` ($onUpdate) + frozen `syncKey` (lower(name)|lower(group)) on groups/idols, `hash` (SHA-256 of the original) on photos — migration 0004. DB logic `packages/db/src/sync.ts` (localChanges, applyRemote: newer wins, cloud wins on a device's first link, photo never cleared; rosterRows/applyFirstRosters). API `apps/api/src/sync.ts` (sync_record per user+kind+key with seq for pulls, gallery add-only; sync_file + Storage `sync/<user>/<sha256>` in the backups bucket) — migration 0002. Worker `data/cloudSync.ts` (pull, then push; state in stats_cache "cloud-sync"); started in `startDefaultData` after Season 1 exists (now, online, tab shown, every 60 s). e2e `sync.e2e.ts` runs the real API in memory (`apps/api/src/memoryCloud.ts`). Deploy: `pnpm --filter @sabung/api setup` → `pnpm --filter @sabung/api exec wrangler deploy` → web build/deploy.
- `notices.ts` notifications (Zustand; `notify`, `{log:false}`, `{oncePerDay}`) Â· `seasonQuery.ts`
  (`useCurrentSeason`, `useLeagueRosters` = the 12 leagues, without IDL).

### apps/web/src/pages and components (screens and their pieces)
- `/` Home welcome while draft (`components/home`) Â· `/play` simulator (`components/play`) Â·
  `/play/$comp` panels (`components/competition`: LeaguePanel, CupPanel, UnzurePanel, Tabs, â€¦).
- `/wiki/idols` Idol Database (`components/idolDatabase`) Â· `/studio/input` Input Data
  (`components/inputData`) Â· `/studio/inactive` (`components/inactiveManager`) Â· `/studio/settings`
  (`components/settings` in 6 views via ?s=: Season, Branding, Roster, DataMaker, EngineTuning, Data + IntegrityList,
  Backup, DangerZone) Â· shell in `components/shell` Â· `/dev/*` check pages (not in the menu).
- packages/ui: IdolCard (trading card), IdolPhoto, RatingBadge (`TIER_FILL`), VirtualTable,
  PhotoDropZone, ColorSwatchPicker, Button (danger = outlined), Modal, ConfirmDialog (typeToConfirm),
  ImportDialog, LeagueRosterModal, SearchableIdolSelect, MatchModal, WheelPicker, brackets, notices.
  LeagueRosterModal paste has two buttons: "Tambahkan dari teks" (append) and "Ganti roster dengan teks" (drop the old roster, keep only the pasted names; nothing saved until Apply).

## Rules and decisions that are easy to break

- **Never delete a database automatically.** An automatic clean-up wiped a real database once (reverted
  in `3f02beb`). Deleting needs the user: `<db>.ready` is written after every successful open; a reset is
  only offered when it is missing and needs "DELETE" (was HAPUS); the Worker deletes before opening only with a
  `<db>.reset` request (and still no `.ready`) or a `<db>.wipe` request (Danger Zone, "DELETE ALL", was HAPUS SEMUA).
- Database lock waits up to 5 s (a reload is not "another tab"). A reload in the first seconds of a
  fresh install can break PGlite's OPFS pool â†’ the confirmed reset is the way out (e2e `firstOpen`).
- Colours only through tokens (`packages/ui/src/tokens.css`), named by role: `accent` (crimson fill,
  text `on-accent`), `accent-bright` (text/focus), `cool`, `muted`, `danger`, `tier-sâ€¦d`. Crimson and navy
  are fills only. Contrast is tested (`tokens.test.ts`).
- Settings sections save only their own config fields over the latest saved config.
- Cloud is optional: no screen may need `/api`; every cloudApi call can fail offline. Secrets live only in
  `apps/api/.dev.vars` / `wrangler secret`, never in the web app or git. RLS stays on with no policies.
- Don't shrink PGlite's opfs-ahp spare pool (maintainedPoolSize): a new database then hangs in its first migration
  (0000_init needs 57 new files; tried and reverted 2026-11-13).
- Editing `apps/web/vite.config.ts` restarts every running vite dev server; the long-running 5173 one came back
  answering "Cannot GET" (2026-11-13) and needs a manual restart.
- Empty rating in input = 75 (yellow). Deleting an idol in a roster is refused (offer deactivate).
- The Idols roster is fixed at season start (else rating changes would rewrite the season); likewise an
  idol's rating is fixed within a season once played (`seasonInput` reads it from the saved matches).
- Engine Tuning preset numbers are ours (PRD gives none): Realistic 40/Ïƒ4, Chaotic 60/Ïƒ8, Dominant 28/Ïƒ2.
- Photos are prepared with tools/photos (K-pop Wiki concept photos / Wikimedia Commons, numbered contact sheets, every pick
  checked by eye). Files are named "Name GROUP.jpg" so Photo Import matches them for sure.
- Default photo rule (user 2026-11-14): never from kprofiles; the face must be fully visible and clean â€” no glasses, masks,
  hands or props over the face (concept shots are out). This is for the default base photo only; comeback photos later.
- Update 3 engine rules (user): Nugu/B-Side upset cups (fatigue + flatter scale), in-series momentum, MatchModal re-roll,
  new progression and prestige order â€” PRD Â§5.10 and Â§6.1â€“6.3 numbers are superseded where they differ (see V5).
- Project rules (CLAUDE.md): screens in `pages/`, pieces in `components/`, saving/loading in `data/`,
  one job per file, â‰¤ 300 lines, minimal code, ask instead of guessing, test every change, report real
  results. Ponytail mode is on (full). Don't commit `design/refs/*` pictures unless asked.

## How to run and test (Windows, Git Bash)

- Put Node on the path first: `export PATH="/c/Program Files/nodejs:$(cygpath "$APPDATA")/npm:$PATH"`.
- Dev app: `pnpm --filter @sabung/web dev` â†’ http://localhost:5173 (use real Chrome/Edge; the in-app
  browser pane's storage is not persistent and lost all data once).
- Typecheck all: `pnpm -r exec tsc --noEmit`. Unit tests: `pnpm --filter @sabung/<pkg> test`
  (shared, engine, db, ui, web). Don't pass `--testTimeout` (already in the scripts).
- E2E (Playwright, own server on port 5180): `pnpm --filter @sabung/web e2e [name]`; expect timeout is
  15 s because every fresh profile opens its own database under parallel load. Screenshots for a human
  look go to `apps/web/test-results/` (git-ignored). Bundle: `pnpm --filter @sabung/web budget` (148 KB
  of 180 KB). Lighthouse: `pnpm --filter @sabung/web lighthouse`.
- `pnpm --filter @sabung/web budget` now builds first (before 2026-11-13 it measured whatever dist/ held, so the
  148.3 KB reported in Fase 3 steps 6â€“10 was a stale build; real: 154.2 KB at Fase 4 step 3).
- Cloud API: `pnpm --filter @sabung/api test` (PGlite) Â· `pnpm --filter @sabung/api dev` (wrangler, :8787, serves
  `apps/web/dist/client` â€” build web first) Â· `pnpm --filter @sabung/api setup` (Supabase migrations + bucket).
  Offline e2e builds the app and serves it on 5181; cloud gate e2e needs `CLOUD_URL`.
- DEPLOY FLOW (user 2026-11-13): after EVERY change, build and upload a PREVIEW (never straight to production):
  `pnpm --filter @sabung/web build && pnpm --filter @sabung/api exec wrangler versions upload --preview-alias test --message "â€¦"`
  â†’ https://test-sabung-idol.sabung-api.workers.dev. The user tests, says "deploy", then
  `pnpm --filter @sabung/api exec wrangler versions deploy <version-id>@100% -y`. Login/cloud backup may not work on the
  preview host (Better Auth knows the main URL only). Tell the user: close ALL tabs of the site to get the new version (PWA).
- Deploy: `pnpm --filter @sabung/web build && pnpm --filter @sabung/api exec wrangler deploy`. Gate e2e online:
  `CLOUD_URL=https://sabung-idol.sabung-api.workers.dev pnpm --filter @sabung/web e2e cloud.e2e.ts` and
  `OFFLINE_URL=â€¦ e2e offline.e2e.ts`. In the user's PowerShell `npx` is blocked (execution policy): use `npx.cmd`.
- e2e: every bulk play can open the Simulation highlights popup, which covers the page (role queries and clicks fail). After a bulk-play wait call `closeHighlights(page)` (e2e/highlights.ts); pass `true` when the play crowns a champion (popup certain). Note `pnpm e2e gate.e2e.ts` also runs fase3Gate (name filter).
- Shell pitfalls: no Python on this machine; sed eats `\d` (use the Edit tool for regex text); a heredoc
  with tricky quoting can fail silently â€” check the file was written; never edit package.json while
  pnpm is running.

## Open items
- FASE 4 GATE PASSED 2026-11-13 â€” waiting for approval before Fase 5. MatchModal is taller than a 720 px screen (title/Accept need a scroll).
- E2E flake under load: a full e2e run 1 of 3 on 2026-11-13 had 6 fails waiting for "Season 1 Â· Draft" on
  fresh profiles. (Fixed: db tests have `--hookTimeout=30000`; opening two PGlite dbs takes ~10 s.)
- Real Safari (Mac/iPhone) untested: IndexedDB database + OPFS photo files. CLS 0.083 from the late
  storage warning could be removed by reserving its space (optional).
- `design/refs/overall vibe layout & ui.mp4` not reviewed.
- A one-off E-DB-001 on an existing database after rapid reloads (unreproduced; a reload fixes it).
- Reload with 2 seasons (10,530 matches, Playwright Chromium, dev server): the database is ready after ~6.6 s on EVERY page (season chip); the Fase 4 pages themselves then take ~0.1â€“0.8 s. CAUSE (measured): PGlite `opfs-ahp` opens one sync access handle per file on every open (1,043 Postgres files, mostly the empty system catalog, + 100 spare pool files) at ~5 ms each = ~5.5 s; lock 14 ms, migrations ~30 ms. It does not grow with matches (an empty database also takes 5.2 s). Option: PGlite `memfs2opfs` reopens in 1.2 s but keeps the whole database in memory (58 MB at 2 seasons) and needs the stored data converted. Tried a smaller pool (maintainedPoolSize 50): REVERTED. A new database refills its pool only to that size before the first migration, and 0000_init needs 57 new files: opfs-ahp then hangs with no error (worker e2e). A safe size (~70+) would save only ~0.15 s. Left as is; memfs2opfs is the only real fix (whole database in memory + data conversion), not done.
- Gallery fill (cheap mode, 2026-11-14): Handong Dreamcatcher 5 photos done; Hyeju Loossemble skipped (grid mixed faces). Remaining 29 in import/empty-galleries.txt untouched. Note: `__ig` is only visible ~3 s after page load; `start()` navigates, so poll with short waits (<30 s) instead of one long await.
- Also skipped 2026-11-14: Kim Hyunjin Loossemble (search returned a male group), Vivi Loossemble (only 3 uncertain selfies). Generic names need the user's fan-account handles.
- 2026-11-14: Pharita BABYMONSTER 6 photos (stage shots, medium confidence); Yuha skipped (mixed). Grid can contain leftovers from the previous idol's collection - check.
- 2026-11-14 Pinterest (cleaner than IG): Yuha, Zena, Yihyun 6 each (medium confidence, user should eyeball). Skipped as mixed/duo: Yewon, Yoon Seeun (duo shots), Moon Sua, Minami. Not tried: Yeojin, Siyoon, Nana, Jiana.
- 2026-11-14 Pinterest pass: ALL listed idols got 6 photos (single-person picks, hair-colour matching, confidence medium/low; user checks by eye). Only Young A2O LITE still empty (no Pinterest results). Weakest identity: Ji Hyun, Hyeju, MiU, Yihyun, Mayu, Jiana.

## Two-session workflow (user 2026-11-14)
- Router + light work = a Sonnet session. Heavy work = an Opus (medium effort) session the USER starts by hand
  (a Sonnet session cannot start a stronger model). User gives an update description to the router; router splits it.
- Light (Sonnet): copy/text changes, styling tweaks, renames, small UI wiring, data fill/import, docs, running scripts/tests.
- User 2026-11-17: never give Sonnet design work or anything heavy; all design/UI look work goes to Opus.
- Heavy (Opus): new features/logic across files, simulation/rating maths, data model or save-format changes, hard bugs,
  anything where a wrong guess is costly or needs critical thinking.
- Router writes each heavy task as a brief (goal, files, done = what) and sends it with SendMessage to the Opus session id.
- Sessions (confirmed by user 2026-11-14): "Sonnet lighter task" = local_bae9947b-6cf5-4542-8513-c8a152412a20 (Sonnet, effort low);
  "Opus Hard Task" = local_ccbd1d15-6161-4700-8127-82730a97a786 (Opus, effort medium). If an id is not found, run list_sessions and match by title.

- Sessions renewed 2026-11-16: router = "Router Sabung Idol" local_ef6a9f50-c87f-4a91-a0fc-422ab93ee0a3 (Opus medium, user chats here, Indonesian). Token rules: workers run related tests only (full e2e only before deploy) and send short reports.
