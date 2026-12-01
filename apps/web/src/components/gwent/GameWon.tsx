// The Game won screen, built like the mockup (design/mockups/sabung-deck/GameEnd.html): who took the game and the score,
// the tie rule's verdict (spec §6.1.5), the series lightsticks, then row by row, the game's key moments and what is left
// for the next game.
import { seriesTarget } from "@sabung/engine";
import type { GameState, Row, Side } from "@sabung/gwent";
import type { CSSProperties } from "react";
import { ROW_NAMES } from "../../gwent/cardText";
import { keyMoments } from "../../gwent/gameLog";

const PIP: CSSProperties = { height: 44, width: 14 };
const ROWS: Row[] = ["vocal", "dance", "rap"];
type RowScores = Record<Side, Record<Row, number>>;

export function GameWon({ state, you, names, cardName, onNext }: {
  state: GameState; you: Side; names: { you: string; ai: string }; cardName: (id: string) => string; onNext: () => void;
}) {
  const ai: Side = you === "A" ? "B" : "A";
  const who = (s?: string) => (s === you ? "You" : names.ai);
  const wins = (s: Side) => state.games.filter((g) => g === s).length;
  const n = state.games.length;
  const w = state.games[n - 1]!;
  const r = state.roundScores[n - 1]!;
  const end = state.log.map((e) => e.kind).lastIndexOf("gameWon");
  const tie = state.log[end - 1];
  const why = tie?.kind === "tieSM" ? "Tied game: SM wins its ties" : tie?.kind === "tieFlip" ? `Tied game: the spotlight picks ${who(w)}` : null;
  const rows = state.log[end]?.detail?.rows as RowScores | undefined;
  const pips = (s: Side, cool?: boolean) => Array.from({ length: seriesTarget(state.bestOf) }, (_, i) => <span key={i} className={`sd-pip ${i < wins(s) ? `on ${cool ? "cool" : ""}` : ""}`} style={PIP} />);
  const over = state.phase === "over";
  return (
    <>
      <div className="sd-rays" />
      <div className="sd-crowd" style={{ top: 0, height: 90 }} />
      <div className="relative flex flex-col items-center gap-1.5 pt-12 text-center">
        <span className="sd-kick">Game {n} · Best of {state.bestOf} · Gelanggang</span>
        <h2 className="sd-big gw-strobe m-0">{w === you ? "You take it" : "They take it"}</h2>
        <p className="m-0 mt-2 flex items-center gap-6"><span className="sd-score text-[clamp(44px,6vw,72px)] text-[var(--hot)]">{r[you]}</span><span className="sd-vs text-[34px]">VS</span><span className="sd-score text-[clamp(44px,6vw,72px)] text-[var(--cool)]">{r[ai]}</span></p>
        {why && <p className="m-0 text-sm font-extrabold tracking-[.12em] text-[var(--gold)] uppercase">{why}</p>}
      </div>
      <div className="relative mt-8 flex items-center justify-center gap-10">
        <div className="flex flex-col items-center gap-2.5"><div aria-hidden="true" className="flex gap-2">{pips(you)}</div><span className="text-[11px] font-extrabold tracking-[.2em]">YOU · {wins(you)}</span></div>
        <div className="flex flex-col items-center"><span className="sd-kick" style={{ color: "var(--text2)" }}>Series</span><span className="sd-score text-[54px]">{wins(you)}–{wins(ai)}</span></div>
        <div className="flex flex-col items-center gap-2.5"><div aria-hidden="true" className="flex gap-2">{pips(ai, true)}</div><span className="text-[11px] font-extrabold tracking-[.2em] uppercase">{names.ai} · {wins(ai)}</span></div>
      </div>
      <div className="relative mx-auto mt-10 grid w-full max-w-[1200px] grid-cols-1 gap-8 px-4 pb-14 md:grid-cols-3 md:px-[120px] xl:px-0">
        <section aria-label="Row by row" className="sd-panel flex flex-col gap-3 px-[22px] py-5">
          <h3 className="sd-h-sec text-xl">Row by row</h3>
          {rows && (
            <table className="sd-table">
              <thead><tr><th>Row</th><th className="text-center">You</th><th className="text-center">{names.ai}</th></tr></thead>
              <tbody>{ROWS.map((row) => <tr key={row}><td>{ROW_NAMES[row]}</td><td className="pts">{rows[you][row]}</td><td className="rk">{rows[ai][row]}</td></tr>)}</tbody>
            </table>
          )}
        </section>
        <section aria-label="Key moments" className="sd-panel flex flex-col gap-3 px-[22px] py-5">
          <h3 className="sd-h-sec text-xl">{w === you ? "Why it went your way" : "Why it went their way"}</h3>
          <ul className="m-0 flex list-none flex-col gap-2.5 p-0 text-sm leading-[1.35]">
            {keyMoments(state, n, cardName, who).map((l, i) => <li key={i}>{l}</li>)}
          </ul>
        </section>
        <section aria-label={over ? "Series over" : `Going into game ${n + 1}`} className="sd-panel flex flex-col gap-3 px-[22px] py-5">
          <h3 className="sd-h-sec text-xl">{over ? "Series over" : `Going into game ${n + 1}`}</h3>
          <div className="flex items-baseline justify-between">
            <span className="sd-cap">Cards in hand</span>
            <span><span className="sd-score text-[26px] text-[var(--hot)]">{state.sides[you].hand.length}</span><span className="sd-cap"> you · </span><span className="sd-score text-[26px] text-[var(--cool)]">{state.sides[ai].hand.length}</span><span className="sd-cap"> {names.ai}</span></span>
          </div>
          <p className="sd-cap m-0">{over ? "That was the last game." : `${who(state.turn)} ${state.turn === you ? "start" : "starts"} game ${n + 1}. Each side draws 1 card.`}</p>
          <button type="button" className="sd-btn mt-auto" onClick={onNext}><span>{over ? "See the result" : "Next game"}</span></button>
        </section>
      </div>
    </>
  );
}
