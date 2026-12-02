# Sabung Deck Online UX update — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (user rule: no subagents) to implement this
> plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Two friends can play Sabung Deck Online without confusion: Indonesian text, full card info, discard/deck viewer,
visible leaders, drag and drop, a phone layout that fits, all card photos, then an online deck builder.

**Architecture:** The Online board becomes its own copy in `apps/deck/src/board/` (Sabung Idol's board stays untouched).
New pure helpers (`cardFacts`, `dropActions`) carry the logic and get unit tests; components only render them. The engine
(`@sabung/gwent`), `IdolPhoto` (`@sabung/ui`) and `usePointerDrag` (`@web/components/dnd/usePointerDrag`) are imported.

**Tech Stack:** React 19, Tailwind 4 + `online.css`/copied `sabungDeck.css`, Vitest, Playwright, Cloudflare Worker +
Durable Object, fflate (build script).

**Spec:** `docs/superpowers/specs/2026-12-02-deck-online-ux-design.md` · Mockup (approved 2026-12-02):
`design/mockups/sabung-deck/OnlineUX.html`

## Global Constraints
- Nothing under `apps/web/` changes (imports from it are fine).
- All visible text and aria labels on the Online site in Bahasa Indonesia ("kamu"); game names stay (Vocal, Dance, Rap,
  Hero, Fanchant, Dispatch, Stand-in, Smoke machine, Mic feedback, Power cut, Sound check, faction and idol names).
- No file over 300 lines; one job per file; no outlines/boxed frames (design brief).
- Rival hand and deck never shown (they arrive blank from `viewFor`).
- `main.tsx` imports `styles.css` first (layer order).
- Run only the tests that touch a task; e2e once per task that changes a flow.

## Review Focus
- Long names on the poster ("Jang Wonyoung", "Kim Yooyeon"): scale the headline down, never cut a name → test in Task 5.
- A drag released outside any lane, or on a lane that does not accept the card: snaps back, nothing sent → Task 8 test.
- A Stand-in on the board opened in the info sheet: no "Hero" wording, says "Stand-in, 0, kembali ke tangan di akhir game"
  → Task 3 test.
- Hidden rival cards ("hidden:" ids) never reach the viewer or info sheet → Task 6 test.
- Phone 375 px: last hand card reachable, sheet never under the bottom bar → Task 9 e2e.

---

### Task 1: All card photos from the Full backup

**Files:** Modify `apps/deck/scripts/buildPhotos.mjs`, `apps/deck/package.json` (devDependency `fflate` ^0.8.3, already in
the workspace).

- [ ] Source = `process.argv[2] ?? process.env.SABUNG_BACKUP`. With a source: `unzipSync(buf, { filter })` keeping only
  `data/idols.ndjson`, `data/groups.ndjson`, `data/photos.ndjson` and the `photos/<photoId>/<size>` files of matched idols;
  match card idols by `name|groupName`; per photo take the first size present of `1024`, `256` (both app-made WebP —
  assert the `RIFF…WEBP` magic), else `orig` only when `sizes.orig.type === "image/webp"`, else keep the seed photo;
  write `public/photos/<cardId>.webp` and a marker `public/photos/.backup`.
  Without a source and with the marker present: print "photos: kept (from backup)" and exit. Otherwise the seed path as now.
- [ ] Run `node apps/deck/scripts/buildPhotos.mjs "C:\Users\danim\Downloads\2026-11-26T13-28-08-594Z start new season.sabung"`
  → `photos: 287 of 287`. Then `pnpm --filter @sabung/deck test` → green (prebuild keeps the backup photos).
- [ ] Check `deckIdolSource.photo` / `IdolPhoto` still resolve (one card in the dev server or the e2e screenshot).

### Task 2: Copy the board into apps/deck

**Files:** Create `apps/deck/src/board/` with copies of apps/web `components/gwent/{GwentStage,BoardRows,CardView,
CornerPanel,HandFan,Overlays,PhoneStrip,PlayPanel,GwentDialog,deckIcons}.tsx`, `{gwent,sabungDeck}.css`,
`gwent/{cardText,gwentText,preview,specialPhoto}.ts`, plus `board/session.ts` (only `actorOf` and the `GwentSession`
type). Modify `pages/RoomView.tsx`, `pages/Setup.tsx`, `client/useOnlineSession.ts`, `main.tsx` to import from
`../board/…`. Copy `board.test.tsx` + `overlays.test.tsx` into `apps/deck/src/board/`.

- [ ] Copy verbatim, fix import paths only. Then remove what only the AI board needs: `level`, `thinkMs`, the
  `useGwentSession` default (`useSession` becomes required), "AI" corner words.
- [ ] `grep -rn "@web/components/gwent\|@web/gwent" apps/deck/src` → no hits.
- [ ] `pnpm --filter @sabung/deck test` and `pnpm --filter @sabung/deck exec playwright test` → green.

### Task 3: Stand-in bug + play-through bug hunt

**Files:** Modify `apps/deck/src/board/CardView.tsx`; Test `apps/deck/src/board/board.test.tsx`.

- [ ] Failing test `stand-in on the board has no HERO tag`: render `CardView` with
  `{ kind:"unit", standIn:true, hero:true, strength:0, … }` → no element with text `HERO`, aria-label has no "hero".
- [ ] Fix: hero styling/tag/label only when `unit.hero && !unit.standIn`.
- [ ] Play two series with a scripted two-player run (desktop 1600×900 and 375×812, scratch script like the e2e `move`):
  read every play-by-play line and screenshot each phase once. Each bug found: a failing unit test first
  (superpowers:systematic-debugging), then the fix. Write the list of findings into the PROGRESS.md block.

### Task 4: Bahasa Indonesia

**Files:** Modify `board/cardText.ts`, `board/gwentText.ts`, every board component's strings, `pages/{Home,Setup,
RoomView,CopyLink}.tsx`, `main.tsx` (name step), `e2e/online.e2e.ts` + unit tests' label queries.

**Interfaces — Produces:** `LEADER_PASSIVE: ReadonlySet<LeaderAbility>` = `cancelLeader`, `extraCard`, `halfIncidents`
(in `cardText.ts`; used by Task 7).

- [ ] Texts per mockup wording, e.g. `leaderAura: "Aura leader: +1 untuk semua idol lain di row-nya"`, hero:
  "Hero: kebal semua efek (incident, Fanchant, Dispatch)". Buttons: Pass, Leader, Mainkan, Batal, Tutup, Buat room,
  Masuk room, Lock in, Rematch, Keluar. Status: "Giliran kamu", "<nama> sedang mikir…", "Seri selesai".
- [ ] `pnpm --filter @sabung/deck test` + e2e → green with the Indonesian labels.

### Task 5: Card info (poster on desktop, bottom sheet on phone)

**Files:** Create `board/cardFacts.ts` (+ `cardFacts.test.ts`), `board/CardInfo.tsx`; Modify `CardView.tsx` (board,
leader, incident, viewer cards become buttons that open info), `PlayPanel.tsx` (the selected-card section shows the same
facts list), `GwentStage.tsx` (state `info: string | null`), `sabungDeck.css` / `online.css` (`.on-poster`, `.on-sheet`).

**Interfaces — Produces:**
`cardFacts(state: GameState, cardId: string, you: Side): { card: Card; where: "hand"|"board"|"discard"|"deck"|"leader"|"incident"; owner: Side; base: number|null; now: number|null; why: string[]; skills: string[]; rows: Row[]; hero: boolean }`
and `leaderFacts(state, side, you)` with the same shape (`where:"leader"`, `skills=[LEADER_TEXT]`, plus state text).

- [ ] Failing tests: Winter (Dance, 9) under Smoke machine → `now 1`, `why` names "Smoke machine"; idol in a Fanchant row →
  `why` has "Fanchant ×2"; idol next to a leaderAura idol → "+1 aura"; chemistry pair → "Chemistry"; hero under incident →
  `now = base`, `why` empty, `hero true`; Stand-in → `skills` says it returns to the hand, `hero false`; a `hidden:` id → throws.
  `now` = `rowStrengths(state, owner, row)[index]` for board cards, `strength` elsewhere.
- [ ] `CardInfo`: desktop ≥ 1024 px = poster over the right side (mockup frame 2: big photo `IdolPhoto size={1024}`, name
  headline with `font-size: clamp(56px, 900px / (letters), 104px)`, chips group/tier/row, big strength "Asli → sekarang",
  `<dl>` Kenapa / Skill / Row / Hero?); phone = bottom sheet (mockup 5). Closes on ✕, Esc, veil click.
  Hand cards on desktop keep the right panel (facts + PREVIEW + Play choices), so the poster never covers the hand.
- [ ] Test: render CardInfo for "Kim Yooyeon" → headline fully present; Esc closes.
- [ ] Tests + e2e green.

### Task 6: Discard and deck viewer

**Files:** Create `board/PileViewer.tsx`; Modify `CornerPanel.tsx` (hand/deck/discard counters → buttons; deck/discard
open the viewer), `GwentStage.tsx` (state `pile: "mine"|"theirs"|"deck"|null`).

- [ ] Failing test: viewer tabs = "Buangan kamu", "Buangan <rival>", "Sisa deck kamu"; the deck tab lists your deck sorted
  by strength desc; no tab for the rival deck; a state whose rival discard holds a `hidden:` id (shouldn't happen) skips it.
- [ ] Mockup frame 3 (desktop overlay over the arena, tilted cards 160 px) / frame 6 (phone sheet, 4 columns). A card →
  Task 5 info.
- [ ] Tests green.

### Task 7: Leaders always visible

**Files:** Modify `CornerPanel.tsx` (leader line per corner: card 58 px, name, LEADER_TEXT, state "▲ Siap dipakai" /
"Sudah dipakai" / "● Selalu aktif" via `LEADER_PASSIVE`, tap → info), `PhoneStrip.tsx` (rival leader line), phone
bottom line for yours; Leader button labelled "Leader" with the crown.

- [ ] Failing test: passive leader shows "Selalu aktif", used leader "Sudah dipakai", else "Siap dipakai"; visible at
  375 px (not `max-md:hidden`).
- [ ] Tests green.

### Task 8: Drag and drop

**Files:** Create `board/dropActions.ts` (+ test); Modify `HandFan.tsx` (`bind(card.id)` from `usePointerDrag`),
`BoardRows.tsx` (`data-drop="<side>:<row>"` on lanes, `data-drop="card:<id>"` on idols), `GwentStage.tsx`
(`data-drop="stage"` on the pit, drag ghost, lane `drop`/`dim` classes).

**Interfaces — Produces:** `dropActions(state: GameState, legal: Action[], cardId: string, target: string, you: Side): Action[]`.

- [ ] Failing tests: unit on `you:vocal` → its vocal play action; all-rounder on `you:dance` → the dance one; collab on
  `<rival>:<row>` → its play action (and not on your lane); Fanchant on `you:rap` → `row:"rap"`; Stand-in on
  `card:<your idol>` → `targetId`; incident / Dispatch / Sound check on `stage` or any lane → its single action;
  Comeback → all its actions (more than one = open choices); a target that accepts nothing → `[]`.
- [ ] Drop: 1 action → `act`; >1 → `select(cardId)` and show choices; 0 → nothing. While dragging, lanes where
  `dropActions(...).length > 0` get `drop`, the others `dim` (mockup frame 1). Tap still selects.
- [ ] e2e: one move by drag (`page.mouse` down on a hand card, move to the lane, up) → the card is on that lane.

### Task 9: Phone layout

**Files:** Modify `sabungDeck.css`/`online.css` (`max-md`), `GwentStage.tsx`, `HandFan.tsx`, `PlayPanel.tsx`.

- [ ] Per mockup frame 4: top strip (rival photo, name, faction, leader line, pips, series score, counters), lanes 74 px
  with 38 px cards, LED 40 px, hand = horizontal scroll (no fan rotation, `overflow-x:auto`, snap), bottom bar
  Pass / Leader / Buangan (64 px). Sheets solid (`background` opaque) above a veil, `bottom: 0`, `max-height: 85vh`.
- [ ] e2e project at 375×812 (`isMobile`): play a series by tap; assert the last hand card can be scrolled into view and
  is clickable; when a card is selected, the sheet's box does not overlap the bottom bar's box.

### Task 10: Online deck builder — mockup first

- [ ] Mockup `design/mockups/sabung-deck/OnlineDeck.html` (desktop + 375) of the Room with "Atur deck" → the user's
  approval before any code.
- [ ] After approval: `Pick = { faction, leaderId, cardIds?: string[] }`; server `room.ts` builds the deck from
  `cardIds` when given and checks it with `validateDeck` against `POOL` (invalid → `{t:"error", text:"Deck tidak sah: …"}`,
  no lock); client `board/../pages/DeckEditor.tsx` (copy + adapt Career `DeckBuilder`), saved in localStorage
  `deck-<faction>`; "Pakai deck otomatis" resets. Tests: room test for a valid and an invalid deck; e2e lock in with an
  edited deck.

### Finish
- [ ] PROGRESS.md block + memory note updated; commit on `main` when the user agrees; deploy only on his word
  (`pnpm --filter @sabung/deck build && pnpm --filter @sabung/deck exec wrangler deploy`).
