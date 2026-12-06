# Career Gwent — part A: board QoL + bugs (PC)

Date 2026-12-07 · Status: waiting for the user's approval · Mockup `design/mockups/sabung-deck/CareerA.html` (new parts)
+ `OnlineUX.html` screens 2–3 (card info poster, discard/deck viewer; already approved, English here).

## Why
The user's "Update besar Career mode" doc (2026-12-07): the Career Gwent is confusing and missing information. It has
bugs, and the layout grows past the screen. The Deck Online copy already fixed most of this. Part A brings those fixes to
the Career board. It is the first of 8 parts (A QoL+bugs, B meta, C AI, D cards v2 + deck builder, E Unzure TCG name + guide,
F effects/audio, G calendar, H gacha).

## Goals
1. Port from `apps/deck/src/board` into the Career board (`apps/web/src/components/gwent` + `apps/web/src/gwent`), with the
   text in **English** and the session driven by the AI (`useGwentSession`):
   - card info for every card (hand, board, discard, deck, leader): `cardFacts.ts` (base vs now + why, skills, leader
     state) + `CardInfo.tsx` (poster ≥1024 px) + `cardInfo.css`; unplayable hand cards are `data-unplayable`, not disabled.
   - discard/deck viewer `PileViewer.tsx` (your discard, rival discard, your deck; the rival deck stays hidden);
     counters open it.
   - drag and drop from the hand onto a row/target (`dropActions.ts` + `usePointerDrag` from components/dnd).
   - both leaders always shown with their text and state (ready / used / always on / cancelled).
   - the Stand-in-shown-as-HERO fix (copy the deck fix).
2. New (mockup CareerA.html):
   - **The board always fits the screen** (1920×1080 and smaller PC sizes ≥1024 px): no page scroll. The left panel's
     series becomes one fixed line of game ticks (G1 31–28 · G2 · G3 live …), not a growing chip list. The play-by-play
     and the ways-to-play list scroll inside their panel. Find the real cause of "the scoreboard grows down" in the
     browser first (systematic debugging), then fix it.
   - **A crowded row stacks sideways**: cards overlap leftwards when they no longer fit the lane width (no wrapping onto
     the next row); hover/focus lifts one card; the row says "N IDOLS".
   - **Ways to play, best first**: the selected card's choices (All-rounder rows, Comeback/Stand-in targets, leader picks)
     are sorted by score gain, highest first. Each choice is one compact line: gain, what, the row/total change. The top
     one is marked BEST, and the main button is "Play best · +N". Ties keep the engine's order.
   - **Leader picks get their own screen**: `discard2draw1` = step 1 pick 2 from your hand, step 2 your whole deck,
     strongest first, take 1. `stealDiscard` / `recallDiscard` (and any other leader that picks a card) use the same screen,
     with one step. No more long side list.
   - **Peek works**: `peek3` already logs `{ kind: "peek", detail: { seen } }` but the Career UI never shows it. Show the 3
     cards on a full screen ("3 of Rio's 7 cards"). Afterwards the rival hand counter shows "3 seen", and the 3 stay
     openable from there until they are played.

## Non-goals
Phones/tablets below 1024 px (later), Indonesian text, anything online, Sabung Deck Online (`apps/deck` is not changed),
rules/meta/AI changes (parts B and C), card redesign and icons per skill (part D), sounds/particles (part F).

## Approaches
1. **Copy the new pieces from the Deck Online board into the Career board** — PICKED by the user. Fast. The pieces are
   small, same-named files. The two boards drift apart, which the user wants (Deck Online is out of scope).
2. One shared board package for both — rejected: every Career change would also change Deck Online.

## Constraints
- Design brief (bold, anti-grid, no boxed frames, grunge). Build exactly the approved mockup.
- Easy to break (from the deck work): the board breakpoint is 1024 px (`lg:` / `max-lg:`, not `md:`). Info/viewer layers
  are portaled to body. An effect must not return `scrollTo()`'s Promise. `main.tsx` imports styles first.
- Files ≤300 lines, one job per file. Test each change (unit for the files changed; the Career Gwent e2e only).

## Left to the builder
The exact sort key for leader-screen cards (current strength, then name). How peeked ids are read: the newest `peek` log
entry of your side, minus cards no longer in the rival hand. Which existing tests to update.
