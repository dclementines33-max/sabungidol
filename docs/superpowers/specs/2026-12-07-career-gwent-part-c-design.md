# Career Gwent part C — difficulty tiers + a fair, smarter AI (design)

Status: written 2026-12-07, waiting for the user's approval. Source: the user's doc "Update besar Career mode" (difficulty
section) and the brainstorm in session career-c. Parts A and B are merged (main 8c6c7e8).

## Why
In Career the opponent's strength should follow her rating: a low-rated idol is an easy match, an S+ idol a real fight.
Today the AI has 4 levels with plain names, it is not very clever (it misses Stand-in tricks and fires Savage too early), and
hard/expert cheat by looking at the player's hand. The user wants 6 named tiers, an AI that understands the game, and
matches that stay fair and always winnable.

## Goals
- 6 AI tiers named by the user, picked from the opponent idol's rating tier (`tierOf` in `packages/shared/src/tier.ts`):

  | AI tier (UI name) | id | Idol tier |
  | --- | --- | --- |
  | Jelata | `jelata` | F, D |
  | Standard | `standard` | C |
  | Fine shyt | `fineShyt` | B |
  | Biniable | `biniable` | A |
  | Majestic asf | `majestic` | S |
  | Dewi Pertiwi | `dewi` | S+ |

- **Every tier has every skill** (user, 2026-12-07). Lower tiers make more mistakes and get weaker decks; the top tier makes
  none and has the strongest deck.
- **Fair play** (user: "main fair"): no tier reads the rival's hand or deck order. The AI uses public information only — cards
  on the board and in both discards, the rival's faction and leader, hand and deck sizes, the frozen card table (public) —
  and may remember everything it has seen (plan call: it does not use SM "peek3" results — simpler, still fair).
- Practice gets the same 6 tiers (my proposal, not corrected by the user).
- Every AI move stays instant (a one-ply look-ahead plus rules; no search).

## Non-goals / anti-goals
- No Monte Carlo or deep search; no per-faction scripts (rejected: slow / 5× the code).
- No change to the online Sabung Deck beyond what keeps it compiling (it calls `buildAiDeck(…, "expert")`).
- Anti-goal: a low tier that plays obviously absurd moves most turns.
- Anti-goal: any AI decision that changes when only the rival's hidden cards change.

## Approaches considered
1. **One smart AI, mistakes per tier (picked by the user).** All skills always on; a per-tier table of mistake chances
   and deck quality makes lower tiers weaker. One code path, instant, easy to test (seeded, deterministic).
2. Skills unlocked tier by tier (my first proposal). Similar cost, but more branches to test and low tiers feel scripted.
3. Monte Carlo for top tiers (sample the rival's hand from unseen cards, simulate). Strongest, but seconds per move in the
   browser, hard to test, the balance gate would take hours. Rejected.
4. Per-faction playbooks. Feels expert but 5× the code and breaks whenever the card table changes. Rejected.

## Design

### Skills (all tiers; what the AI does at 0% mistakes)
Built on today's one-ply look-ahead in `packages/gwent/src/ai/ai.ts` (apply each legal action, read the score swing and card
edge). Added or reworked:
1. **Public estimate of the rival** replaces the "Full information" block. The rival's possible answer is estimated from
   the rival's units seen so far this series (board + discard; a default when none), its hand size, faction and leader
   (plan call: no card-pool lookup, so `aiAction` keeps its signature). Used for "pass now / they need 2+ cards" and "concede, keep cards".
2. **Pass / all-in by series position** (keeps today's rules): pass when ahead and the rival likely needs 2+ cards; concede a
   lost game to save cards unless losing it loses the series; play the cheapest card that wins when the rival has passed.
3. **Steal the rival's Collab:** a Collab the rival played sits on the AI's board; with a Stand-in in hand the AI swaps it
   back (`swappable` already allows it) and replays it later as its own spy.
4. **Collab timing:** play own Collab early in a game (card draw is worth most then), not when its points decide the game for
   the rival.
5. **Savage / Dispatch timing:** hold them until they knock out enough strength (a threshold, or when it wins the game);
   never when they hurt the AI more than the rival (the look-ahead swing already sees this).
6. **Faction meta, both sides:** SM wins ties (already there); HYBE draws on a game win (worth fighting for game 1); YG keeps
   one unit after a game (fine to commit a big unit late); The Idols revive 2 units in the deciding game (expect them when
   playing against Idols; less fear of losing units when playing as Idols). The same facts are used to read the rival.
7. **Memory:** counts what the rival has already used (e.g. its Dispatch is gone → safer to stack a row).
8. Mulligan of the 2 weakest cards and a sparing leader (already there) stay.

### Mistakes per tier
Each move rolls seeded dice (`matchRng`, so the same state always gives the same move). Four kinds, each with its own chance:
- **Blunder** — a random legal move (rare; mostly Jelata).
- **Slip** — the 2nd or 3rd best move instead of the best.
- **Timing** — the pass/all-in rule is skipped this turn (passes too early or keeps spending in a lost game).
- **Forget** — a skill rule (3–7) is skipped this turn.

Starting numbers (overall chance of some mistake per move; to be tuned by simulation): Jelata ~25%, Standard ~15%,
Fine shyt ~9%, Biniable ~5%, Majestic asf ~2%, Dewi Pertiwi 0%. Mulligan: a mistake chance also applies (low tiers sometimes keep a weak hand).

### Deck quality per tier (`deck/aiDeck.ts`)
Faction-first recipe from part B stays. What changes per tier is how much of the non-set fill is taken strongest-first versus
a seeded mix, the deck size (smaller = more consistent) and the specials count. **Dewi = today's expert recipe exactly**
(strongest, 22 units), so the online app's auto deck and the part B balance results do not move; Jelata = today's easy
recipe (mixed, 22–26 units). Tiers in between step evenly. Existing test "a stronger level's deck total ≥ a weaker one's"
extends to the 6 tiers.

### Code touch points
- `packages/gwent/src/types.ts`: `AiLevel` becomes the 6 ids; export a name map (`AI_NAMES`, like `FACTION_NAMES`).
- `packages/gwent/src/ai/level.ts`: `levelForRating` maps through `tierOf` (gwent already depends on `@sabung/shared`).
- `packages/gwent/src/ai/ai.ts`: skills + mistakes; split into small files if it passes 300 lines (e.g. `ai/estimate.ts`,
  `ai/mistakes.ts`).
- `deck/aiDeck.ts`, `balance/simulate.ts`, tests: new ids.
- `apps/deck`: `"expert"` → `"dewi"` (2 lines, same deck).
- `apps/web`: `careerSeries.ts`, `DeckBuilder.tsx` (auto deck `"dewi"`), UI labels below.
- AI levels are not saved anywhere (checked `apps/web/src/data`), so renaming the ids needs no data migration.

### UI (names only; follows `design-brief` → `ui-consistency:adjusting` → implementing → verifying)
- Career home: "AI Jelata" etc. in the next match card and the fixture list; copy changes from "sharper passing" to fewer
  mistakes and a stronger deck as the tier climbs.
- Before-match screen: the level meter grows from 4 to 6 bars, label "AI Dewi Pertiwi".
- Board corner chip "AI level · Majestic asf" (and the phone strip, which reads the same name).
- Practice setup: the level choice lists the 6 tiers, default Standard.
UI text stays English; the tier names stay exactly as the user wrote them.

## Gates (done = all pass)
1. **Fairness test (unit):** over many random states, replacing the rival's hand and deck with other cards of the same count
   never changes the AI's move (the AI does not use peek results, so no exception).
2. **Skill unit tests at Dewi (0% mistakes):** steals a rival Collab with Stand-in; holds Savage/Dispatch on a thin row and
   fires on a fat one; plays Collab early; existing pass tests still pass.
3. **Tier ladder (`BALANCE=1`) — the only difficulty test (user, 2026-12-07):** each tier beats the tier below in ≥ ~60% of
   simulated Bo5 series (each with its own tier deck, factions rotated, seats swapped). No win-rate cap on Dewi and no quick
   Dewi-vs-Jelata test (user: only he plays the AI, so the ladder is enough). The old `ai.test.ts` "expert beats easy ≥ 55%"
   test is removed; the ladder replaces it.
4. **Part B faction gate still passes** at Dewi: all 10 cross pairs 40–60%, factions 47–53%, 800 series, seeds partB + seed2.
5. Unit tests for the touched files and the e2e flows that show the level (Career before-match, Practice) pass.
6. Deployed (release flow), then the user's "oke".

## Left to the builder
- The exact formula of the public estimate and the Savage/Dispatch threshold (judged by the skill tests and the ladder).
- Final mistake numbers per tier and per kind (tuned until gates 3–4 pass).
- Deck-quality steps between Jelata and Dewi.
- File split inside `packages/gwent/src/ai/` to stay under 300 lines.

## Decisions log
- User: 6 tiers by idol tier, names as above; fair play (no peeking); all skills on every tier, lower tiers err more.
- User (2026-12-07): the ladder (≥ ~60% per step) is the only difficulty test; no Dewi cap, no quick test.
- My calls (user may correct): Practice gets the 6 tiers;
  Dewi deck = today's expert deck; Practice default Standard; peek results are not used by the AI.
