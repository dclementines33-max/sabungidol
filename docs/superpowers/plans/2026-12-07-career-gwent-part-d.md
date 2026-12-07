# Career Gwent part D (card v3 + deck builder) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (the user's standing choice: Native).

**Goal:** Card v3 on every Gwent card and the new deck builder from DeckD.html.
**Architecture:** `CardView` keeps its props, labels and `sd-card` class; its markup and CSS become the torn-poster card
with faction ink, row seals, skill stamps, sized by container queries. The deck builder splits into small files around a
pure filter/sort helper; the page saves every changed faction with the existing `saveDeck`.
**Tech Stack:** React 19, Tailwind 4 + plain CSS, vitest + Testing Library, Playwright.
**Spec:** `docs/superpowers/specs/2026-12-07-career-gwent-part-d-design.md`

## Global Constraints
- Faction inks: hybe #ffd83d · sm #ff5fa2 · jyp #3d8bff · yg #e4e9ee · idols #b07cff · neutral #87a4b5.
- Skill words: Aura, Full unit, Chemistry, Collab, Comeback, Savage. Card sizes: L ≥180, M 96–179, S 56–95, XS <56 px.
- No outlines/boxes; photo stays clear (light bottom band only). Files ≤300 lines. Breakpoint `lg`.
- Card accessible names stay as now (`<name>, strength N[, hero]`).

## Review Focus
1. A deck saved before part D with a card that is now gone → dropped on load (keep the existing `fits` filter).
2. Save all with one legal changed deck and one illegal changed deck → button off, the illegal faction's reasons shown.
3. Filters that match nothing → an empty collection says so (no blank area).
4. A card on tour opened in the flyout → "Take off tour", not "Put on tour".
5. Phone board widths (40/64 px forced by CSS) → XS/S look, no overflowing words (container queries, not `w`).

### Task 1: filter/sort helper
Files: create `apps/web/src/gwent/deckFilter.ts`, test `deckFilter.test.ts`.
Produces: `type DeckFilter = { row: Row | null; skill: Ability | "hero" | null; tier: string | null; sort: "strength" | "tier" | "group" | "name"; query: string }`;
`filterCards(cards: Card[], f: DeckFilter): Card[]`; `cardTier(card: Card): string` (S+/S/A/B/C from strength, same cut as `CardView`'s tab).
Tests: row filter keeps All-rounders in both rows; skill "hero" keeps heroes only; tier; query matches group; sort
strength desc then name; specials pass only when no row/skill/tier filter is set.

### Task 2: card v3
Files: modify `components/gwent/deckIcons.tsx` (add `abilityIcon(a: Ability)`, hero star), `CardView.tsx`, replace the
card block in `sabungDeck.css` with `cardV3.css` (imported by CardView). Tests: `cardView.test.tsx` add: faction class
`f-<faction>`, one seal per row, a skill stamp with the short word; keep the old label tests green; board/hand tests green.

### Task 3: deck builder
Files: rewrite `components/career/DeckBuilder.tsx`; create `DeckCollection.tsx`, `DeckSpine.tsx`, `DeckTour.tsx`,
`DeckFlyout.tsx`, `deckBuilder.css`. New prop: `onSave(decks: Record<string, Deck>)` (only the changed, all legal).
Tests (`deckBuilder.test.tsx`): click → flyout with Put on tour → card moves to On tour; double-click toggles; Save all off
while a changed deck is illegal and lists why; save passes both changed factions; empty filter result message.

### Task 4: page + verification
Modify `pages/career/deck.tsx`: save each changed faction (sequential `career({kind:"saveDeck"})`), one notice.
Run web unit tests, tsc, the Career e2e that opens the deck page; screenshot vs mockup at 1680×1016 and 375 px;
ui-consistency verifying (separate agent); final review; deploy.
