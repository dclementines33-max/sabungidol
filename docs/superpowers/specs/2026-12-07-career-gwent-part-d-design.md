# Career Gwent — part D: card v3 + deck builder

Date 2026-12-07 · Status: mockups APPROVED by the user ("Oke, bangun", after "gradient terlalu berlebihan" was fixed)
Mockups (worktree, untracked like the older ones): `design/mockups/sabung-deck/CardsD.html`, `DeckD.html`, `cardsD.css`.

## Why
The docx "Update besar Career mode": cards must say more with fewer words (row icon, skill icon, short skill name), each
faction gets its agency colour, small cards show only the number, and the deck builder must be easier to sort, filter and
fill: one card per idol, its full info on click, the cards you take apart from the ones you leave, save once for all.

## Goals
1. **Card v3 everywhere a Gwent card shows** (`CardView`, so hand, board, piles, deck builder, peek, results):
   - torn-poster card from Cards2 (no frame, cut corner, full-bleed photo, halftone/scratches);
   - strength on a torn tab in the tier colour (tier still from strength, as now); hero = prism tab;
   - **faction ink** (HYBE #ffd83d, SM #ff5fa2, JYP #3d8bff, YG #e4e9ee, The Idols #b07cff, Neutral #87a4b5): row seals,
     skill discs, group text, torn foot strip, a thin band under the name. The photo stays clear (user: less gradient);
   - **row seals** (one per row; two = All-rounder) and **skill stamps** (icon + one word: Aura, Full unit, Chemistry,
     Collab, Comeback, Savage);
   - **sizes by width** (container queries, so the board's CSS width overrides still work): L ≥ 180 px every word;
     M 96–179 name + icons; S 56–95 no words (strength, seals, skill dots); XS < 56 strength + ink;
   - specials/incidents keep their effect colour + glyph; Stand-in, leader, changed strength (gold up / red down) and the
     accessible labels stay as now.
2. **Deck builder** (`/career/deck`, DeckD.html):
   - the picked faction as a huge word in its ink; the other four as outline words; a dot on a faction with unsaved
     changes;
   - **Collection** = faction + neutral cards not on tour, washed out; filters by row, skill (6 + hero), tier (by
     strength, as the card tab); sort Strength / Group / Name (tier comes from strength, so no tier sort); search idol or group; a count;
   - **click a card** = info flyout (big card, rows, skills in words, "Put on tour" / "Take off tour", how many of her
     group are on tour); **double-click or drag** moves it between Collection and On tour;
   - spine: the leader card (click → pick from the faction's leaders), idols / specials against the rules, total
     strength, heroes, strength per row;
   - **On tour** grouped by row (+ specials), cards overlapping like the board;
   - **one "Save all decks"**: saves every changed faction; off while any changed deck breaks a rule (the reasons show).
   - Phones/tablets < 1024 px: the same parts stacked in one column.

## Non-goals
Hero strength above 10 (a rules change; needs the balance gates), gacha versions (part H), new names/terms (part E),
Practice layout + sharing decks with Practice (its own mockup next: the decks live in the career world's database and
Practice runs in the normal world), board layout changes, Sabung Deck Online (`apps/deck`).

## Approaches
1. **Restyle `CardView` in place, keep the `sd-card` class** — PICKED (Claude's call): every screen gets card v3 at once,
   the board's width rules keep working, tests keep their labels. Sizes by container query, not by the `w` prop.
2. A second card component for the deck builder only — rejected: two card looks in one game.

## Constraints
Design brief (no outlines/boxes, bold, grunge). Files ≤ 300 lines, one job each. `lg` (1024 px) is the board breakpoint.
Errors via `notify` with a code. Drag via `components/dnd/usePointerDrag`. Save keeps `saveDeck(faction, deck)` (no DB
change): the page saves the changed factions one by one.

## Left to the builder
Exact icon paths; the filter/sort helper's shape; how the leader picker shows (a strip of the faction's leaders).
