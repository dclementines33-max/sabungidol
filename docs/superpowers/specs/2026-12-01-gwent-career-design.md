# Sabung Deck — Gwent career mode (design)

Status: draft for the user's approval (2026-12-01). Mockups: `design/mockups/sabung-deck/` (run
`node design/mockups/sabung-deck/server.mjs` → http://localhost:5192) and the Design canvas
https://claude.ai/artifact/QTLQ4yDKJK2km1yLDqaeHy. Rules source: the user's doc "Riset dan Prompt Produksi Gwent The
Witcher 3" (Gwent as played inside The Witcher 3, NOT the standalone GWENT game).

## 1. Intent

The user wants to *play* inside Sabung Idol, not only watch simulations. He plays as ONE idol through a full Sabung
Idol season (leagues, cups, brackets, awards). Every other match is simulated as usual; every match of HIS idol must be
won by playing Witcher 3 Gwent against an AI. The look is a FIFA-career-mode hub in the app's Fight Night style; the
game is themed to Sabung Idol (idol photos as cards, idol terms, a new arena). It is a fun app for him and friends.

## 2. Goals, non-goals, anti-goals

Goals
- A separate "Career" world with a full Sabung season and ALL the normal panels and statistics (Home/Dashboard,
  competition panels, Hall of Champions, All-time Records, Career Stats, H2H, Season Story, Wiki…), kept apart from the
  normal Sabung Idol data. CHANGED (user, 2026-12-02): the Career world leaves out the panels that do nothing for
  Sabung Deck or the career — Ranking, Tier List, Arenas, Hall of Shame, Input Data, Marble Race (menu and page;
  `NOT_IN_CAREER` in `components/shell/nav.ts`). The Sabung Idol world keeps every panel.
- His idol's matches are played as Gwent (or simulated with one button when he is tired).
- Gwent rules = Witcher 3 rules, re-skinned. The only deliberate rule changes are listed in §6.1.
- Attractive visuals and animation everywhere (mockups + motion storyboard are the bar).

Non-goals (now)
- Card gacha / credits (next update; for now every card is owned).
- Multiplayer, online play, leaderboards, money.
- Speeding up AI turns (user: AI plays at the same pace as the player).
- Gwent-specific record pages beyond what §9 stores.

Anti-goals (a failure even if it "works")
- Any change to the normal Sabung Idol data, stats or golden engine snapshot.
- Rules that drift from Witcher 3 Gwent beyond §6.1.
- The main bundle growing: the game is a lazy chunk like the Marble Race.

## 3. Constraints

- Project rules (CLAUDE.md): screens in `pages/`, pieces in `components/`, saving/loading in `data/`, one job per file,
  ≤ 300 lines per file, minimal code, test every change, ask instead of guessing.
- Colours/sizes only from `packages/ui/src/tokens.css` + `fightNight.css`; type scale stops at text-3xl. EXCEPTION (user,
  2026-12-02): the Sabung Deck screens are built exactly like their mockups (`design/mockups/sabung-deck/`): layout,
  colours, sizes, type and decoration copied as they are.
- UI text English; news headlines/kickers stay Indonesian.
- One OPFS database per Worker; never delete a database automatically; cloud is optional.
- Breakpoints sm 640 / md 1024 / lg 1440; must work at 375 px (phone mockup).

## 4. Approaches (user picked A)

- **A. Second database (picked).** The career world is its own database (e.g. `sabung-career`) in its own Worker.
  A world switch in the header swaps the database the app uses and reloads (~6 s, like a normal open). Every existing
  page and stat works on career data unchanged; normal data is never touched. Costs: a reload to switch; backups are
  per world.
- B. One database with a "world" tag on every row: instant switch, but every stats query and cache must filter by
  world — high risk to the normal stats. Rejected.
- C. A separate app (like UnzureGP): the user wants it inside Sabung Idol; every panel would be copied. Rejected.

## 5. The career world

- **Start a career** (one career at a time — builder may confirm): copies from the normal database the idols, groups,
  ratings, the CURRENT season's league rosters (12 leagues; The Idols is picked at season start as usual), season
  settings (BoN, tuning, competitions on/off) and league names/branding. Photos are read from the normal database's
  photo folder (no copy). The career starts at its own Season 1 (draft).
- **The player's idol**: an existing idol (she keeps her league; one in no league picks a league and replaces its
  lowest-rated idol — user, 2026-12-01) OR a custom idol made in a form (name, group or
  soloist, position, nationality, rating 45–98, photo) — the user picks a league and she replaces that league's
  lowest-rated idol, who becomes a reserve (career world only). The player idol id is stored in the career database.
- **New career** = wipe the career database only after a typed confirmation (Danger Zone pattern, never automatic).
- **Cloud sync is OFF in the career world** (it would push copied/custom idols to the cloud). Local backup/restore
  works as in the normal world, per world.
- **World switch**: header control "Sabung Idol | Career"; in the career world `/` shows the Career Home (mockup 05);
  every other route is the normal page on career data. The chosen world is remembered per browser.

### 5.1 Playing the season

- Bulk play (matchday, phase, whole season) simulates everything EXCEPT the player idol's matches, which stay
  *pending* (the replay model already supports pending: leagues continue, a cup track stops at its pending match).
- A pending player match is opened from its row like any match: **Play** (Gwent) or **Simulate** (the normal engine
  roll for that match). Saved method: `gwent` or `sim`.
- Before the match (mockup 07): opponent, AI level, deck choice, series rules, Play / Simulate.
- Result saved through the existing `acceptMatch` path: games = one A/B per Gwent round (§6.1).
- The player idol is a normal idol in every other way: she can be picked for The Idols, qualifies for cups, gets
  awards, and her rating progresses at season close by the normal rules.

## 6. Gwent rules (Witcher 3), re-skinned

Board: three rows per side — Close = **Vocal**, Ranged = **Dance**, Siege = **Rap**. Arena: **Gelanggang** (new,
CSS/SVG only, mockup 01). Turn = play one card or pass; pass locks you out of the round; round ends when both passed;
round score = sum of final strengths after all effects. Mulligan: redraw up to 2 cards once, before the first round.
No automatic draws between rounds (changed for Sabung Deck: see §6.1.6). Round winner starts the next round; the series' first round: coin toss (JYP chooses).

### 6.1 The only rule changes (series format, user-approved)

1. One Sabung match = ONE Gwent match; each Gwent round = one game of the series. The series ends when a side reaches
   the needed wins (Bo3 → 2, Bo4 → 3, Bo5 → 3, Bo7 → 4); a league Bo4 may end 2–2 (draw), as today.
2. Starting hand by series length: Bo3 10, Bo4 12, Bo5 14, Bo7 18 (tune after AI tests).
3. Lightsticks (lit = games won) replace the 2 life gems.
4. The Idols' (Skellige) faction ability fires at the start of the deciding game (the game that can end the series).
5. **Tied round (user-approved):** W3 takes a life from both; a Sabung game needs a winner. SM (Nilfgaard) wins its
   ties; otherwise the tied game is decided 50:50 by the app's Spotlight flip (the same draw the match dialog uses), with
   its own animation. This also settles both hands running empty (0–0 rounds are ties).
6. **Balance changes after the Phase 1 report (user, 2026-12-01):** at the start of every game after the first, both
   sides draw 1 card; YG's (Monsters) kept unit happens at most 2 times per series (as in W3's 3 rounds). Reason: long
   series ended in empty 0–0 games that YG and SM always won (`docs/superpowers/plans/2026-12-01-balance.md`).

### 6.2 Cards

Every idol in the career world is a unit card **except the user's custom idols** (never cards).
- **Strength** from rating tier: S+ 11–15 · S 10 · A 8–9 · B 6–7 · C 4–5 · D 2–3 · F 1 (within a tier, higher rating →
  higher number). **Heroes**: strength from the same table but **at least 10**; immune to every effect (W3).
- **Row** from the idol's `role`: vocal roles → Vocal; dancer roles → Dance; rapper roles → Rap; roles naming more than
  one → the "Main" one, else the first; Center/Visual/Maknae/Leader-only/no position → **All-rounder** (Agile:
  Vocal or Dance). Builder: write the role → row table once and unit-test it on all 282 idols.
- **Abilities** (W3 unit abilities, renamed). One per card. Assigned by simple fixed rules, never from career stats,
  seeded so they never change between seasons:
  - Leader aura (Morale boost +1 to others in the row): idols whose role includes Leader.
  - Full unit (Muster: playing one pulls same-group mates from the deck): members of a group with ≥ 4 idols in the
    same faction.
  - Chemistry (Tight bond: same group, same row → each × count): members of a group with 2–3 idols in a faction.
  - Collab feature (Spy: goes to the rival's side, draw 2): 2 per faction, low ratings.
  - Comeback (Medic: replay a unit from your discard): 2 per faction.
  - Savage (Scorch unit: if the rival's row in her lane totals ≥ 10, destroy its strongest): 1 per faction.
  - Priority when several fit: Leader aura > Spy/Medic/Savage > Full unit/Chemistry > none.
  - Heroes get no ability from these rules; only the ones listed in §6.4.
  - A leader idol (§6.5) is still a unit card too; the Leader card is a separate card with her photo.
- **Specials** (max 10 per deck; builder: copies per special as in W3, assumed 3 each): Fanchant (Commander's Horn ×2,
  one per row), Dispatch (Scorch: destroy the strongest non-hero units on the whole board), Stand-in (Decoy).
  **Stage incidents** (weather, both sides): Mic feedback (Vocal → 1), Smoke machine (Dance → 1), Power cut (Rap → 1),
  Sound check (clear).
- **Special card photos follow the effect** (visual only): in hand = an idol from your deck (Dispatch: who it would
  hit right now); on stage Fanchant = the row's strongest idol, Stand-in = the idol it swapped out, incident = the idol
  it hit hardest, Sound check = the idol who gained most, Dispatch = the idol it knocked out.
- Deck: 1 Leader, ≥ 22 unit cards (neutral count), ≤ 10 specials, one faction + neutral. Clear reasons when illegal.

### 6.3 Factions (from the user's league split — leagues D1X + D2X with the same letter)

| Faction | Leagues | W3 ability (renamed) |
|---|---|---|
| The Idols | East Nation (A) | Skellige — deciding game: 2 random units return from discard to the board |
| HYBE | Hybe.Co (B) | Northern Realms — draw 1 card each time you win a game |
| SM | SM Entertainment (C) | Nilfgaard — wins tied games |
| JYP | JYP Entertainment (D) | Scoia'tael — chooses who starts the series |
| YG | YG Entertainment (E) | Monsters — one random unit stays on the board after a game (at most 2× per series) |
| Neutral (not playable) | West Nation (F) + every idol in no league | — |

A faction is fixed at career start (promotion stays inside a letter pair, so it never changes anyway).

### 6.4 Heroes (user-named)

- The Idols: Liz, Jang Wonyoung, Ahn Yujin (IVE)
- HYBE: Kim Chaewon (LE SSERAFIM), Iroha, Pham Hanni, Haerin, Danielle
- SM: Carmen, Ian (Hearts2Hearts), Winter, Karina, Juun
- JYP: Kim Jiwoo, Kyujin, Yeji, Ryujin, Haewon
- YG: Ella Gross, Gawon, Sasha, Kim Yuna
- Neutral: Umji (VIVIZ) = Hero **spy, strength 0**; Chanelle Moon (FIFTY FIFTY) = Hero with Comeback (Medic)
- Every hero is immune to all effects (W3). As in W3 most heroes have no extra ability; one per faction does (user
  picked Kim Chaewon and Carmen, Claude the rest), and like W3 an ability hero is weaker: **fixed strength 10**.
  - HYBE: Kim Chaewon — Leader aura (she leads LE SSERAFIM; W3 Isengrim)
  - SM: Carmen — Comeback (W3 Menno Coehoorn)
  - JYP: Yeji — Leader aura (ITZY's leader; W3 Isengrim)
  - YG: Ella Gross — All-rounder + Leader aura (W3 Kayran)
  - The Idols: Ahn Yujin — Full unit, pulls IVE mates (W3 Cerys)
  - Neutral: Umji — spy, strength 0 (W3 Avallac'h); Chanelle Moon — Comeback, strength 10 (W3 Yennefer)

### 6.5 Leaders (user-named; ability = W3 leader ability, default order — the user may swap)

| Faction | Leader → ability |
|---|---|
| HYBE | Kim Chaewon (LE SSERAFIM): play Smoke machine from deck · Danielle: Sound check · Pham Hanni: double your Rap row · Lee Chaeyoung (fromis_9): destroy the rival's strongest Rap units if that row ≥ 10 |
| SM | Seulgi: play Power cut from deck · Juun: look at 3 random rival hand cards · Karina: cancel the rival Leader · Irene: draw a card from the rival's discard |
| JYP | Yeji: play Mic feedback from deck · Haewon: draw 1 extra card at the start · Jihyo: double your Dance row · Sullyoon: destroy the rival's strongest Vocal units if that row ≥ 10 |
| YG | Gawon: play any incident from deck · Jennie: double your Vocal row · Asa: discard 2, draw 1 of your choice · Ella Gross: return a card from your discard to your hand |
| The Idols | Liz: incidents halve strength instead of setting 1 (King Bran) · Wonyoung: shuffle both discards back into the decks (Crach an Craite) |

A leader is used once per match (= series). The Leader card is not in the deck; the same idol keeps her own unit or
hero card (user, 2026-12-01: he re-picked the leaders knowing this).

### 6.6 AI

- AI faction = the opponent idol's faction; West Nation / no-league opponents get a random faction per match.
- AI level from the opponent's rating (proposal: < 75 Easy, 75–84 Normal, 85–91 Hard, ≥ 92 Expert). Level changes
  deck strength (auto-built from its faction + neutral) and decision quality (when to pass, holding cards for later
  games, leader timing, mistakes).
- Same pace and animations as the player (thinking 0.8–1.6 s with the spotlight pulse).
- Balance check (build step): AI vs AI, ≥ 1,000 series per faction pair; report win rates; any faction > 55% gets its
  heroes/leaders tuned and the user is shown the numbers.

## 7. Screens (mockups 01–11)

Career Home (05), Pick or create your idol (06), Before the match (07), Deck builder (08: tab per faction, saved deck
per faction), Redraw (02), Board (01, right panel: incident, selected card with effect preview, play-by-play), Game
won (03, why it was won, cards left), Series result (04), Cards & terms (09, reference/help), phone board (11).
Mockup faction names (Crimson House…) are outdated: use §6.3 names. Motion (10): play-card arc + gold ring, Fanchant
wave, Dispatch flash + EXPOSED stamp, incident smoke/feedback, AI think + PASS slam, game won LED strobe + lightstick,
series won gold burst (reuse the Grand Final celebration). Reduced motion: short fades only.

### 7.1 Practice match (user, 2026-12-01)

A panel to test the game without a season or a set match: pick your faction + leader, the AI's faction + leader, AI
level and Bo3/4/5/7, then play on the normal board. Nothing is saved. Built first in Phase 3, right after the board.

## 8. Code layout

- `packages/gwent` (new, pure, no I/O, seeded RNG like the engine): card model, rules/state machine (setup → mulligan
  → turns → round end → next round → series end), effect resolution (deterministic order, no loops), AI, deck
  validation, ability/strength/row assignment from idol data, balance simulator. Unit-tested against every W3 rule
  in the user's doc (§G acceptance list).
- `apps/web/src/components/gwent/*` board, cards, hand, panels, overlays, animations — loaded lazily (own chunk).
- `apps/web/src/pages/career/*` Career Home, pick idol, deck builder.
- `apps/web/src/data/*` world choice + database name, career start/copy, player idol, saved series state, accept.
- `data/storageChoice` / `engineClient`: the app's database name comes from the chosen world.

## 9. What is saved (career database)

- Match results as today (method `gwent`/`sim`), so every existing stat works.
- Per Gwent match: per-round scores and who won each round (for Match details and Series result).
- The live series state after every action, so a reload or closed tab resumes mid-series (one row; cleared on accept).
- Player idol id, decks per faction.

## 10. Testing and done

- Engine: every acceptance item of the user's doc §G (legal/illegal decks, mulligan once ≤ 2, pass locks, scoring with
  heroes/weather/horn/morale/tight bond/scorch, faction abilities, card moves after spy/medic/muster/decoy/scorch),
  plus the §6.1 series rules and the tie rule.
- e2e: start a career (existing + custom idol), bulk play skips the player's match, play a short series through test
  hooks, Simulate a match, Career panels show career data, the normal database checksum is unchanged, 375 px, axe.
- Bundle budget unchanged for the main chunk.

## 11. Left to the builder

Exact AI heuristics, animation timings within the storyboard, special-card copy counts (W3 values), the role → row
table, file split, test hooks.

## 12. Calls Claude made (user to check while reading)

One career at a time · career Home replaces `/` in the career world · cloud sync off in the career world · AI level
thresholds · hand sizes 10/12/14/18 · ability assignment rules and counts · strength table · copies of specials ·
hero abilities for Yeji, Ella Gross, Ahn Yujin and the ability each hero gets · ability heroes fixed at 10 · the player idol plays every
competition by the normal rules. Note: the faction "The Idols" shares its name with The Idols competition (IDL).
