// The Series result screen, built like the mockup (design/mockups/sabung-deck/Result.html): the winner's portrait, name
// and final score with the caller's actions on the left; game by game, the star card and the series in numbers on the right.
import type { Card, GameState, Side, UnitCard } from "@sabung/gwent";
import { IdolPhoto } from "@sabung/ui";
import type { ReactNode } from "react";
import { keyMoments } from "../../gwent/gameLog";
import { CardView } from "./CardView";
import { silhouette } from "./deckIcons";

export function SeriesResult({ state, you, names, faces, cardOf, cardName, endActions }: {
  state: GameState; you: Side; names: { you: string; ai: string }; faces: { you?: string | null; ai?: string | null };
  cardOf: (id: string) => Card | undefined; cardName: (id: string) => string; endActions?: () => ReactNode;
}) {
  const ai: Side = you === "A" ? "B" : "A";
  const who = (s?: string) => (s === you ? "You" : names.ai);
  const wins = (s: Side) => state.games.filter((g) => g === s).length;
  const mine = state.log.filter((e) => e.kind === "play" && e.side === you);
  const best = mine.map((e) => cardOf(e.cardId!)).filter((c): c is UnitCard => c?.kind === "unit").sort((a, b) => b.strength - a.strength)[0];
  const title = state.result === "D" ? "A draw" : state.result === you ? "You win the series" : `${names.ai} wins the series`;
  const winner = state.result === ai ? ai : you;
  const face = winner === you ? faces.you : faces.ai;
  const points = (s: Side) => state.roundScores.reduce((t, r) => t + r[s], 0);
  const knocks = state.log.filter((e) => e.side === you && ["dispatch", "savage", "leaderScorch"].includes(e.kind)).reduce((t, e) => t + ((e.detail?.knockedOut as unknown[] | undefined)?.length ?? 0), 0);
  const last = state.roundScores.length - 1;
  return (
    <section aria-live="polite" aria-label="Series result" className={`relative grid gap-12 px-4 py-12 md:grid-cols-[560px_minmax(0,1fr)] md:px-20 md:py-[70px] ${state.result === you ? "gw-burst" : ""}`}>
      <div className="flex flex-col gap-[18px]">
        <span className="sd-kick" style={{ color: "var(--gold)" }}>Full time · Best of {state.bestOf}</span>
        <div className="flex items-end gap-[26px]">
          <span className="relative shrink-0">
            <span className="sd-portrait h-[300px] w-[230px] max-md:h-[200px] max-md:w-[150px]" style={{ clipPath: "polygon(10% 0, 100% 0, 90% 100%, 0 100%)", boxShadow: "inset 0 0 0 3px var(--gold)" }}>
              {face ? <IdolPhoto idolId={face} size={256} className="" /> : silhouette()}
            </span>
            <span className="sd-chip gold absolute bottom-4 left-5"><span>{state.result === "D" ? "Draw" : "Winner"}</span></span>
          </span>
          <div className="flex flex-col gap-1.5 pb-1.5">
            <h2 className="m-0 font-[family-name:var(--display)] text-[clamp(30px,4vw,46px)] leading-[.95] font-black uppercase [font-stretch:120%]">{title}</h2>
            <span className="sd-cap">{state.result === "D" ? `level with ${names.ai}` : winner === you ? `beat ${names.ai}` : `${names.ai} beat ${names.you}`}</span>
          </div>
        </div>
        <p className="sd-score m-0 text-[clamp(72px,9vw,120px)] text-[var(--gold)] [text-shadow:0_0_50px_rgb(240_199_94/.5)]">{`${wins(you)} – ${wins(ai)}`}</p>
        <div className="flex flex-wrap gap-2.5">{endActions?.()}</div>
      </div>
      <div className="flex min-w-0 flex-col gap-[22px]">
        <h3 className="sd-h-sec text-[26px]">Game by game</h3>
        <ol aria-label="Game by game" className="m-0 grid list-none grid-cols-2 gap-2.5 p-0 md:grid-cols-4">
          {state.roundScores.map((r, i) => {
            const w = state.games[i]!;
            const tone = w !== you ? "var(--cool)" : i === last ? "var(--gold)" : "var(--hot)";
            return (
              <li key={i} className="sd-panel flex flex-col gap-1.5 p-3.5" style={{ boxShadow: `inset 0 3px 0 ${tone}` }}>
                <span className="sd-kick" style={{ color: tone }}>Game {i + 1} · {who(w)}</span>{" "}
                <span className="sd-score text-[26px]">{Math.max(r.A, r.B)}–{Math.min(r.A, r.B)}</span>
                <span className="sd-cap text-[11px]">{keyMoments(state, i + 1, cardName, who, 1)[0] ?? ""}</span>
              </li>
            );
          })}
        </ol>
        <div className="grid items-center gap-6 md:grid-cols-[200px_1fr]">
          {best && <div className="flex flex-col items-start gap-2"><span className="sd-kick" style={{ color: "var(--gold)" }}>Your best card</span><CardView card={best} w={190} /></div>}
          <div className="flex flex-col gap-3.5">
            <h3 className="sd-h-sec text-[22px]">The series in numbers</h3>
            <dl className="m-0 grid grid-cols-2 gap-x-[26px] gap-y-3">
              <div><dd className="sd-score m-0 text-3xl">{mine.length}</dd><dt className="sd-cap">cards you played</dt></div>
              <div><dd className="sd-score m-0 text-3xl">{points(you)}</dd><dt className="sd-cap">points over {state.games.length} games ({names.ai} {points(ai)})</dt></div>
              <div><dd className="sd-score m-0 text-3xl text-[var(--gold)]">{Math.max(0, ...state.roundScores.map((r) => r[you]))}</dd><dt className="sd-cap">your best game</dt></div>
              <div><dd className="sd-score m-0 text-3xl">{knocks}</dd><dt className="sd-cap">knock-outs by you</dt></div>
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
