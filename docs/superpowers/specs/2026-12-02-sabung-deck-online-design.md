# Sabung Deck Online — design (2026-12-02)

## Intent
The user wants to play Sabung Deck (the Gwent game) against a friend, each on their own device, by sharing a link.
It lives on its own website, separate from Sabung Idol, and ships with its own data (cards + photos) so the friend
needs nothing. Sabung Idol itself does not change.

## Decided with the user
- Own site + own deploy, Gwent only (no career, leagues, gacha).
- Two players online via a link (room). Not hot-seat, not peer-to-peer.
- Photos = the ones already in the repo (`seed/idols.json`, one 229×256 WebP per idol, 242 idols). Cards without a
  photo there get a placeholder (group colour + initials) and still play.
- Deck = pick a faction (+ leader); the cards are built automatically (`buildAiDeck`, the rule the AI uses). No deck builder in v1.
- The server holds the game (approach A below).

## Goals / non-goals / anti-goals
- Goals: create a room, send the link, both pick a faction, play a full series with the existing board and rules,
  survive a refresh or a dropped connection, see the result.
- Non-goals (v1): deck builder, playing vs the AI on this site, accounts, matchmaking, ranking, chat, spectators,
  turn timers, the card gacha, card v2 (see "Card look").
- Anti-goals: the friend can see your hand; the two players see different games; a refresh ends the game;
  any change to Sabung Idol's behaviour.

## Approaches (user picked A)
- **A. Server holds the game (picked).** One Cloudflare Durable Object per room keeps the `GameState`, checks every
  move with the engine (`problemOf` / `apply`), and sends each player a view with the rival's hand and deck hidden.
  Fair, refresh-proof. Most work of the three, still medium.
- B. Relay only: both browsers run the engine from the same moves. Smaller server, but the rival's browser holds your
  hand (visible in DevTools) and two site versions can diverge.
- C. Peer-to-peer (WebRTC): no server of our own, but fails on some networks and needs a third-party broker.

## How it works
**Room.** `POST /api/rooms` → a 6-letter code; the link is `/r/<CODE>`. The first visitor is side A (host), the second
side B; a third gets "Room full". Each browser keeps a random seat token per room (localStorage) so a refresh takes
the same seat back. A room is deleted after 24 h without activity (Durable Object alarm).

**Setup.** Host picks Best of 3 / 4 / 5 / 7 (default 3; hand sizes from `HAND_SIZE`). Each player picks a faction and a
leader; the deck is `buildAiDeck(pool, faction, "expert", seed|side)` with the chosen leader. When both are ready the
server makes a random seed and calls `createSeries`.

**Play.** Client → server: `{ action }` over a WebSocket. The server rejects anything `problemOf` refuses, else
`apply`s it, saves the state (Durable Object storage) and sends each side `viewFor(state, side)`. Client never runs
`apply` for real; it may preview locally for animation only.

**Hidden information.** `viewFor` replaces the rival's hand and deck cards with blank placeholders (same count) and
drops card ids from log events that point into hidden zones. Everything on the board, discard piles and leaders stays
visible (as in W3).

**Board UI.** Reuse the existing board (`apps/web/src/components/gwent/*`, approved mockups). A new hook
`useOnlineSession` returns the same shape as `useGwentSession` (state, yourMove, waiting instead of thinking, legal,
select, options, act), so `GwentStage` and friends need no or minimal changes. Extra states: waiting for the friend
to join / pick / reconnect, "friend left", rematch.

**Photos.** A build script reads `seed/idols.json`, matches its idols to the card pool by name + group (235 of 287
match today), and writes `photos/<cardIdolId>.webp` into the site's static files (~1.5 MB). An `IdolSourceProvider`
(already in `@sabung/ui`) serves those URLs; unmatched idols return no photo → placeholder.

**Hosting.** New Cloudflare Worker `sabung-deck` (own URL), serving the built site as static assets plus `/api/*` and
the WebSocket, with a SQLite Durable Object class `Room` (Workers free plan). `noindex` so search engines skip it.
Deploy only on the user's word.

**Code layout.** `apps/deck/` = the new Vite + React site and its Worker. It imports the engine (`@sabung/gwent`) and
`@sabung/ui` like `apps/web`, and the board components from `apps/web/src/components/gwent` through a path alias —
nothing is moved, so Sabung Idol is untouched. If the alias proves messy, moving the board into a shared package is a
separate, later step.

## Screens (design order applies: mockup → user's OK → build)
New screens need a mockup per the design brief before they are built: **Home** (create room / join with a code),
**Room** (link to copy, both players, faction + leader pick, Best of, ready), **waiting / reconnect / friend left**
states. The board, redraw, game-won and series-result screens reuse the approved Gwent screens.

## Card look
v1 uses the current, approved game card (`sd-card`). Card v2 ("torn poster", `design/mockups/sabung-deck/Cards2.html`)
is not approved yet; when it is, it replaces the card on both sites in one go.

## Tests
- Unit: `viewFor` hides the rival's hand/deck and leaky log ids; room seat logic (host, guest, full, rejoin by token);
  the server refuses an illegal or out-of-turn action.
- e2e: two browser contexts on one room: create, join, pick, play a short Bo3 through the board, refresh one side
  mid-game and continue, see the result.

## Left to the builder
Exact message shapes, the 6-letter alphabet, how the waiting states look inside the approved board, rematch flow
(same room, new seed), error copy.
