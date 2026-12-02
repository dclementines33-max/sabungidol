# Sabung Deck Online — UX update (2026-12-02)

## Why
The user and a friend play Sabung Deck Online (https://sabung-deck.sabung-api.workers.dev). It is playable, but the
friend gets confused: card and skill text is English and thin, used cards cannot be looked at again, the leader skill is
hidden, playing is tap-only, the phone layout overlaps, a Stand-in shows a HERO tag, and 52 of 287 cards have no photo.
Goal: two friends can play a whole series without asking "what does this card do / where did it go".

## Goals
1. All text on the Online site in Bahasa Indonesia: card / skill / leader / faction texts, the board (buttons, status,
   play-by-play), Room and Home. Game names stay as they are (Vocal, Dance, Rap, Hero, Fanchant, Dispatch, Stand-in,
   faction and idol names).
2. **Card info sheet**: tapping (or clicking) ANY card opens its full info: big photo, name, group, tier, base strength
   and strength now (with the reason it changed: incident, Fanchant, aura, chemistry), row(s) it can go to, Hero or not,
   every ability named and explained, for a special what it does and what it needs (a row, a target). Works for cards in
   your hand, on both sides of the stage, in both discards, in your remaining deck, the leaders, and incidents.
   A card in your hand that can be played also shows the Play choices + PREVIEW (as now).
3. **Discard + deck viewer**: "Buangan kamu", "Buangan lawan" (public in W3 rules) and "Sisa deck kamu" (contents only,
   sorted, not the draw order). Opened from the hand/deck/discard counters. Rival hand and deck stay hidden (viewFor).
4. **Leader always visible**: both leaders shown on the board with their skill text, "siap / sudah dipakai / selalu
   aktif"; tap = info sheet; your leader's Use button sits next to it.
5. **Drag and drop**: drag a card from your hand onto the stage. Units onto one of your rows (an all-rounder picks its row
   by where it is dropped; a Collab idol onto the rival's side), Fanchant onto your row, Stand-in onto one of your idols,
   incidents / Dispatch / Sound check anywhere on the stage. While dragging, legal places glow and the rest dim; a drop on
   an illegal place snaps back. A card that still needs a choice after the drop (Comeback target) opens the info sheet
   with those choices. Tap-to-play stays. Touch: hold then drag (same as the web app's usePointerDrag).
6. **Phone (375 px up)**: nothing overlaps or is cut off. The whole hand reachable (horizontal scroll), the info sheet is a
   solid bottom sheet over a dimmed board, Pass / Leader / Discard reachable with the thumb, scores and series visible.
7. **Online deck builder**: in the Room, before Lock in, each player can edit the deck of the faction they picked
   (add/remove faction + neutral cards, filter by row, search; rules checked live: 1 leader, ≥ 22 units, ≤ 10 specials).
   Saved per faction on that device (localStorage); starts from the auto deck; "Pakai deck otomatis" resets it.
8. **Bugs**: Stand-in shows HERO (it is `hero: true` in the engine so nothing touches it; the card view must not tag it);
   phone sheet transparent over the hand; phone hand cut off after 5 cards; plus whatever a played-through series at
   desktop and phone shows (each found bug: a failing test first, then the fix).
9. **Photos**: all 287 card idols from the user's Full backup (`.sabung`, 2026-11-26) instead of the seed (235/287).

## Non-goals
- Sabung Idol's own Gwent (web app) does not change (user, 2026-12-02: "hanya untuk sabung deck online dulu"). The Stand-in
  HERO bug stays there for now (follow-up).
- No new card design (card v2 "torn poster" stays parked), no gacha, no accounts, no deck sharing between devices.
- No rule changes to the game engine.

## Anti-goals
- Info that hides the board: the sheet must close with one tap / Esc and never cover the hand on desktop.
- Dragging that steals scrolling on phone (a quick swipe still scrolls).
- Leaking hidden info: the viewer never shows the rival's hand or deck.

## Approaches (user picked A, 2026-12-02)
- **A. Copy the board into `apps/deck`** (picked): the Online board becomes its own code (`apps/deck/src/board/`), free to
  change; Sabung Idol untouched. Cost: ~700 duplicated lines; later fixes are not shared.
- B. One board with an "online mode" switch: no duplication, but every change touches Sabung Idol and its tests, and the
  board fills with branches.

## Decided
- Copy: GwentStage, BoardRows, CardView, CornerPanel, HandFan, Overlays, PhoneStrip, PlayPanel, GwentDialog, deckIcons,
  gwent.css, sabungDeck.css, cardText, gwentText, preview, specialPhoto → `apps/deck/src/board/` (Indonesian text in
  the copy). The engine (`@sabung/gwent`), `IdolPhoto` and `usePointerDrag` are imported, not copied.
- Deck travels with the pick: `Pick = { faction, leaderId, cardIds? }`. The server checks it with `validateDeck` against
  POOL (trust boundary); invalid → error message, no lock; no cardIds → auto deck (as now).
- Photos: `scripts/buildPhotos.mjs <path-to.sabung>` reads idols/groups/photos from the backup zip, matches name + group,
  takes the largest size there (1024 → 256 → orig). Output stays gitignored; without the argument it falls back to the seed.

## Order of work
1. Bugs found by a play-through + Stand-in, photos (no new UI).
2. Copy the board; Indonesian text.
3. Info sheet, viewer, leader (mockup first).
4. Drag and drop. 5. Phone layout (same mockup). 6. Online deck builder (own mockup).
Deploy only on the user's word, ideally after 1–5 so the friend gets the board fixes soon.

## Left to the builder
- Exact Indonesian wording (short, everyday, "kamu"); file split to stay under 300 lines per file.
- Animation of the sheet / drag ghost (keep the board's existing motion).

## Tests
- Unit (vitest): Indonesian texts cover every Ability/Special/Leader/Faction; info sheet content per card kind;
  Stand-in shows no HERO; drop target → action mapping; deck pick validation on the server; viewer never shows hidden cards.
- e2e (two players): play a series by drag and drop at desktop and at 375 px; open a discard and the info sheet; lock in
  with an edited deck.
