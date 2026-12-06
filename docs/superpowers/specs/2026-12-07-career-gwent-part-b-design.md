# Career Gwent part B — a meta per faction (design)

Approved in chat 2026-12-07 ("Setuju, tulis spek"). Source: the user's doc "Update besar Career mode", section
"Perubahan pada meta game". Part A (board QoL) is live; parts C–H come later, one at a time.

## Why

Every faction plays the same today. `cards/abilities.ts` hands each faction the same recipe (2 Collab, 2 Comeback,
1 Savage, then Full Unit for any group of 4+ in the faction and Chemistry for 2–3), so the only real plan is Full Unit,
in every faction. The user wants several strategies: each faction its own playstyle, factions that counter each other
in theory (about 55:45, never a sure win; the draw and other variables still decide), and no faction overpowered.

## Goals

- Each faction has one main skill and a signature row; a few cards may carry another faction's skill, but rarely.
- Not every card has a skill: 25–30% of each faction is plain (user, 2026-12-07).
- tripleS sits in one faction (cards only) and can Full Unit.
- Chemistry can join 3 or 4 members of a group, not only 2.
- Rows (Vocal / Dance / Rap) are given for the meta, not from the idol's real role (Rap is rare in real roles:
  84 rap labels vs 94 dance and 179 vocal in the fixture).
- Balance proven by simulation (numbers below).

## Non-goals (this part)

- The league / tournament rosters of Sabung Idol: untouched. Only the Gwent cards change.
- Faction theme colours, card look (part C card v2), AI tiers (part C), rename / guide, audio, calendar, gacha.
- New skill types: the six skills (Leader Aura, Full Unit, Chemistry, Collab, Comeback, Savage), the faction perks,
  the leaders and the special cards stay as they are; only who carries which skill and row changes.

## The user's decisions

1. Today's faction rosters become the fixed Gwent card roster. A faction today = the league group letter in both
   divisions (D1A and D2A = The Idols; B HYBE, C SM, D JYP, E YG); group F and idols with no league = Neutral.
   The system never moves a card again; only a future update of the table does.
2. tripleS moves to one faction, cards only; Claude picks which by the meta (decision below: YG).
3. Skills may cross factions in small numbers; many cards stay without a skill.
4. Build approach A: one frozen card table in the gwent package (not code rules).

## Approaches considered

- **A · one frozen card table (picked by the user).** A data file lists every card: faction, rows, skill. Built once
  from a per-faction recipe, then tuned card by card; the simulator checks it. Matches "a final roster that never
  changes", and any single card can be changed later (gacha in part G needs that). Cost: a long data file.
- B · recipe rules in code (skill quotas, row weights per faction): little data, but tuning one card means bending
  the rules, and "fixed" would depend on the rules never changing.
- C · faction-wide rules on top of today's skills: least work, but Full Unit stays in every faction. Dropped.

## The factions (approved)

Each follows its The Witcher 3 faction, as the perks and leaders already do.

| Faction | Playstyle | Main skill | Second | Signature row | Perk (unchanged) | Weak to |
| --- | --- | --- | --- | --- | --- | --- |
| YG (Monsters) | swarm | Full Unit (tripleS, BABYMONSTER) — many cards, low strength each | — | Dance | one unit stays after a game | Dance incidents, Savage |
| HYBE (Northern Realms) | one thick row | Chemistry for 3–4 members of a group (LE SSERAFIM, NewJeans, ILLIT, FROMIS 9) | — | Rap (leader Hanni doubles Rap) | draw 1 after each game won | one incident or Savage on Rap |
| SM (Nilfgaard) | control | Collab (spy) + Comeback | — | Vocal | wins ties | a swarm that fills the stage first |
| JYP (Scoia'tael) | flexible | All-rounders (two rows) | Leader Aura; a few Savage vs swarms | spread | chooses who starts | HYBE's thick row (smaller numbers) |
| The Idols (Skellige) | late comeback | Comeback | Savage | mixed | 2 units return in the deciding game | SM (steals the discard) |
| Neutral | filler | mostly plain; heroes as now | — | — | — | — |

Counter wheel (theory, about 55:45): HYBE > JYP > YG > SM > The Idols > HYBE.

Share inside a faction (user 2026-12-07: our pool is bigger than W3's, so fewer plain cards): main skill ±40%,
second skill ±22%, a skill from another faction ≤8%, plain 25–30%. Heroes keep their fixed skills and strength (`HEROES`, `HERO_ABILITIES`).

tripleS → YG (cards only): the 24-member group is the natural swarm. YG grows from 40 to about 61 cards in the
fixture (The Idols 40 → 34, HYBE 40 → 36, Neutral 87 → 76); roster size is not a balance risk (a deck uses a part).

## Balance gate

The existing simulator (`packages/gwent/src/balance/simulate.ts`, AI vs AI, same level both sides, AI-built decks)
plays every faction pair, both seats, several hundred games each:

- every matchup between 40% and 60%;
- every faction's overall win rate between 47% and 53%;
- the counter wheel leans the intended way (each "A > B" above 50%) — a lean, not a target.

The current AI is used as-is (the smarter AI is part C); a later AI may shift the numbers, which part C re-checks.

## How it fits the code

- The table lives in `packages/gwent/src/data/` keyed by "Name|Group" (like `sabungConfig.ts`), one entry per card:
  faction, rows, skill (or none). `buildCardPool` takes faction, rows and skill from it; strength still comes from the
  rating (`strengthOf`), heroes from `HEROES` / `HERO_ABILITIES` as now.
- An idol not in the table (a new idol, the career's custom idol) becomes a plain card in her league-letter faction (call 8),
  as a fallback. The table is generated once from the current roster, then edited by hand.
- The player's own faction in Career (`careerSeries.ts`, `BeforeMatch.tsx`, today `factionOfLeague`) follows her card's
  faction in the table; the league-letter rule stays only as the fallback for an idol not in the table.
- `assignAbilities` (the old recipe) and the league → faction rule stop deciding cards.
- Saved series in progress keep their own cards (cards live inside the saved state), so nothing breaks mid-series.

## Calls Claude made after the builder check (the user can overrule)

1. **AI decks are in scope.** `buildAiDeck` today takes the 22 strongest of faction + Neutral, which would hide every
   playstyle. It now builds from the faction first (at least 16 of 22 units from the own faction) and keeps synergy
   sets whole (all Full Unit mates of a group, Chemistry groups of 3–4); Neutral fills the rest. The balance gate runs
   on these decks, so the AI opponents in Career show the meta too.
2. **Levers for balance:** skill and row assignment first, then a per-card strength override in the table (at most ±2
   from the rating value), then the share percentages (plain stays 25–30%). Faction membership is fixed (only tripleS moves).
3. **The gate counts the 10 cross pairs at Bo5**; mirrors only check seat bias (between 45% and 55%).
4. **Rows:** every faction card gets a meta row. The signature row holds at least half of YG / HYBE / SM cards;
   JYP has about a third All-rounders (two rows); The Idols are mixed. HYBE gets enough Rap cards for Hanni's leader.
5. **Leader Aura** is JYP's second skill; role "Leader" no longer grants it. Elsewhere it counts as a borrowed skill (≤8%).
6. **Chemistry too strong:** first fewer Chemistry cards per group (never more than 4), a cap only if that fails.
7. **Saved Career decks:** today's rule stays — a saved deck that no longer validates (e.g. a tripleS card now in YG)
   is replaced by the auto deck for that series, so nothing breaks; the player rebuilds in the deck builder.
8. **Source of the table:** the seed/fixture roster. An idol not in the table keeps today's league-letter faction as
   a plain card (so an idol the user added still lands in her faction), with rows from her role.

## Left to the builder

- Which exact cards get which skill and row inside the shares above, and the order of tuning, guided by the simulator.
- Where the roster snapshot comes from: the repo fixture (287 idols) unless the user's own data differs — check and
  say which was used.
- How many simulated games per pair, as long as the numbers are stable between two runs.
- Whether Chemistry needs a cap (×4 for four members is strong) — settle by the simulator, and say what was chosen.
