// AI-vs-AI balance check (spec §6.6): every faction pairing, seats swapped every other series, plus the hand-size check.
import { AI_LEVELS, type AiLevel, type BestOf, type Faction, type GameState, type Side } from "../types";
import type { CardPool } from "../cards/pool";
import { aiAction } from "../ai/ai";
import { buildAiDeck, FACTIONS } from "../deck/aiDeck";
import { apply } from "../game/apply";
import { createSeries, HAND_SIZE } from "../game/series";
import { FACTION_NAMES } from "../data/sabungConfig";

export type Matchup = { pair: [Faction, Faction]; winsA: number; winsB: number; draws: number; outOfCards: number; ties: number; games: number };

// One AI-vs-AI series; outOfCards = some game started with a side holding no cards.
function playSeries(start: GameState, levelOf: (side: Side) => AiLevel): { end: GameState; outOfCards: boolean } {
  let s = start;
  let outOfCards = false;
  while (s.phase !== "over") {
    const side: Side = s.phase === "mulligan" ? (s.sides.A.mulliganDone ? "B" : "A") : s.turn;
    const round = s.round;
    s = apply(s, aiAction(s, side, levelOf(side)));
    if (s.round !== round && s.phase === "turn" && (!s.sides.A.hand.length || !s.sides.B.hand.length)) outOfCards = true;
  }
  return { end: s, outOfCards };
}

export function simulateMatchups(pool: CardPool, opts: { series: number; bestOf: BestOf; level: AiLevel; seed: string }): Matchup[] {
  const pairs = FACTIONS.flatMap((a, i) => FACTIONS.slice(i).map((b): [Faction, Faction] => [a, b]));
  return pairs.map((pair) => {
    const m: Matchup = { pair, winsA: 0, winsB: 0, draws: 0, outOfCards: 0, ties: 0, games: 0 };
    for (let k = 0; k < opts.series; k++) {
      const seed = `${opts.seed}|${pair.join("-")}|${k}`;
      const swap = k % 2 === 1; // pair[0] sits on side B every other series
      const side = (f: Faction, tag: Side) => {
        const d = buildAiDeck(pool, f, opts.level, `${seed}|${tag}`);
        return { faction: f, leader: d.leader, deck: d.cards.map((c) => ({ ...c, id: `${tag}:${c.id}` })) };
      };
      const start = createSeries({ seed, bestOf: opts.bestOf, allowDraw: opts.bestOf === 4, A: side(swap ? pair[1] : pair[0], "A"), B: side(swap ? pair[0] : pair[1], "B") });
      const { end, outOfCards } = playSeries(start, () => opts.level);
      if (end.result === "D") m.draws++;
      else if ((end.result === "A") !== swap) m.winsA++;
      else m.winsB++;
      if (outOfCards) m.outOfCards++;
      m.ties += end.log.filter((e) => e.kind === "tieSM" || e.kind === "tieFlip").length;
      m.games += end.games.length;
    }
    return m;
  });
}

// Part C ladder: each tier vs the tier below, each with its own tier deck; faction pair (k % 5, ⌊k/5⌋ % 5), seats swapped
// every other series. share = the upper tier's series won (draws ½) / series.
export function simulateLadder(pool: CardPool, opts: { series: number; seed: string }): { upper: AiLevel; lower: AiLevel; share: number }[] {
  return AI_LEVELS.slice(1).map((upper, i) => {
    const lower = AI_LEVELS[i];
    let won = 0;
    for (let k = 0; k < opts.series; k++) {
      const seed = `${opts.seed}|${upper}|${k}`;
      const upSide: Side = k % 2 ? "B" : "A";
      const side = (tag: Side) => {
        const f = FACTIONS[(tag === upSide ? k : Math.floor(k / 5)) % 5];
        const d = buildAiDeck(pool, f, tag === upSide ? upper : lower, `${seed}|${tag}`);
        return { faction: f, leader: d.leader, deck: d.cards.map((c) => ({ ...c, id: `${tag}:${c.id}` })) };
      };
      const { end } = playSeries(createSeries({ seed, bestOf: 5, allowDraw: false, A: side("A"), B: side("B") }), (x) => (x === upSide ? upper : lower));
      won += end.result === upSide ? 1 : end.result === "D" ? 0.5 : 0;
    }
    return { upper, lower, share: won / opts.series };
  });
}

const pct = (x: number, n: number) => `${((100 * x) / n).toFixed(1)}%`;

// Markdown: the 5×5 win-rate table (row faction's share of series won) + out-of-cards share per series length.
export function balanceReport(bo5: Matchup[], hands: { bestOf: BestOf; res: Matchup[] }[]): string {
  const n = bo5[0].winsA + bo5[0].winsB + bo5[0].draws;
  const rate = (row: Faction, col: Faction) => {
    const m = bo5.find((x) => x.pair[0] === row && x.pair[1] === col);
    if (m) return m.winsA / n;
    const r = bo5.find((x) => x.pair[0] === col && x.pair[1] === row)!;
    return r.winsB / n;
  };
  const overall = (f: Faction) => FACTIONS.filter((g) => g !== f).reduce((t, g) => t + rate(f, g), 0) / 4;
  const lines = [
    "# Sabung Deck — balance report (Phase 1 gate)",
    "",
    "Made by `BALANCE=1 pnpm --filter @sabung/gwent test balance`. Expert AI vs expert AI, each with its auto-built",
    "deck (faction + neutral, 22 strongest units, 6–10 seeded specials, seeded leader), roster = the 21 Nov backup;",
    "seats swap every other series. Cells = the ROW faction's share of series won.",
    "",
    `## Bo5, ${n.toLocaleString("en")} series per pairing`,
    "",
    `| vs | ${FACTIONS.map((f) => FACTION_NAMES[f]).join(" | ")} | overall |`,
    `|---|${FACTIONS.map(() => "---:").join("|")}|---:|`,
    ...FACTIONS.map((row) => `| **${FACTION_NAMES[row]}** | ${FACTIONS.map((col) => (row === col ? "—" : pct(rate(row, col), 1))).join(" | ")} | **${pct(overall(row), 1)}** |`),
    "",
    `Tied games (decided by SM or the flip): ${pct(bo5.reduce((t, m) => t + m.ties, 0), bo5.reduce((t, m) => t + m.games, 0))} of all games.`,
    "",
    "## Hand size check (a side starts a game with no cards left)",
    "",
    "| Series | Hand | Series played | Out of cards | Avg games |",
    "|---|---:|---:|---:|---:|",
    ...hands.map(({ bestOf, res }) => {
      const total = res.reduce((t, m) => t + m.winsA + m.winsB + m.draws, 0);
      const out = res.reduce((t, m) => t + m.outOfCards, 0);
      const games = res.reduce((t, m) => t + m.games, 0);
      return `| Bo${bestOf} | ${HAND_SIZE[bestOf]} | ${total.toLocaleString("en")} | ${pct(out, total)} | ${(games / total).toFixed(2)} |`;
    }),
    "",
  ];
  return lines.join("\n");
}
