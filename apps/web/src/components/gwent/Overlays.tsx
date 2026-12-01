// What covers the board between plays (spec §7, mockups Mulligan / GameEnd / Result): JYP's choice of who starts, the
// redraw, every game won (with the tie rule's verdict, spec §6.1.5), and the series result with the caller's actions.
import type { Action, Card, GameState, Side } from "@sabung/gwent";
import { Button } from "@sabung/ui";
import { type ReactNode, useState } from "react";
import { specialPhoto } from "../../gwent/specialPhoto";
import { CardView } from "./CardView";

function Layer({ label, burst, children }: { label: string; burst?: boolean; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-10 grid place-items-center overflow-auto bg-bg-base/90 p-4">
      <section aria-live="polite" aria-label={label} className={`stage w-full max-w-3xl rounded-card p-6 text-center ${burst ? "gw-burst" : ""}`}>{children}</section>
    </div>
  );
}

export function Overlays({ state, you, names, act, cardOf, endActions }: {
  state: GameState; you: Side; names: { you: string; ai: string }; act: (a: Action) => void; cardOf: (id: string) => Card | undefined; endActions?: () => ReactNode;
}) {
  const [seen, setSeen] = useState(state.games.length);
  const [picked, setPicked] = useState<string[]>([]);
  const ai: Side = you === "A" ? "B" : "A";
  const who = (s: Side) => (s === you ? "You" : names.ai);
  const wins = (s: Side) => state.games.filter((g) => g === s).length;

  if (state.phase === "chooseStarter" && state.turn === you) {
    return (
      <Layer label="Who starts">
        <p className="kicker m-0">JYP · your choice</p>
        <h2 className="m-0 mt-2 font-gothic text-headline">Who starts the series?</h2>
        <div className="mt-5 flex justify-center gap-3">
          <Button variant="primary" onClick={() => act({ type: "chooseStarter", side: you, starter: you })}>You start</Button>
          <Button onClick={() => act({ type: "chooseStarter", side: you, starter: ai })}>They start</Button>
        </div>
      </Layer>
    );
  }
  if (state.phase === "mulligan" && !state.sides[you].mulliganDone) {
    const toggle = (id: string) => setPicked(picked.includes(id) ? picked.filter((x) => x !== id) : picked.length < 2 ? [...picked, id] : picked);
    return (
      <Layer label="Redraw">
        <p className="kicker m-0">Before game 1 · Best of {state.bestOf}</p>
        <h2 className="m-0 mt-2 font-gothic text-headline">Your {state.sides[you].hand.length} for the whole series</h2>
        <p className="m-0 mt-2 text-sm text-text-secondary">Pick up to 2 cards to send back and draw again. No cards are drawn between games.</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {state.sides[you].hand.map((c) => <CardView key={c.id} card={c} photo={c.kind === "special" ? specialPhoto(state, you, c, "hand") : undefined} selected={picked.includes(c.id)} onClick={() => toggle(c.id)} />)}
        </div>
        <div className="mt-5 flex justify-center gap-3">
          <Button variant="primary" disabled={!picked.length} onClick={() => act({ type: "mulligan", side: you, cardIds: picked })}>{`Redraw ${picked.length} & start`}</Button>
          <Button onClick={() => act({ type: "mulligan", side: you, cardIds: [] })}>Keep all</Button>
        </div>
      </Layer>
    );
  }
  if (state.games.length > seen) {
    const n = state.games.length;
    const w = state.games[n - 1]!;
    const r = state.roundScores[n - 1]!;
    const won = state.log.map((e) => e.kind).lastIndexOf("gameWon");
    const tie = state.log[won - 1];
    const why = tie?.kind === "tieSM" ? "Tied game: SM wins its ties" : tie?.kind === "tieFlip" ? `Tied game: the spotlight picks ${who(w)}` : null;
    return (
      <Layer label={`Game ${n} won`}>
        <p className="kicker m-0">Game {n} · Gelanggang</p>
        <h2 className="gw-strobe m-0 mt-2 font-gothic text-headline uppercase">{w === you ? "You take it" : "They take it"}</h2>
        <p className="score m-0 my-2 text-hero">{Math.max(r.A, r.B)} vs {Math.min(r.A, r.B)}</p>
        {why && <p className="m-0 text-accent-bright">{why}</p>}
        <p className="m-0 mt-2 text-text-secondary">Series {wins(you)}–{wins(ai)}{state.phase !== "over" ? ` · Game ${n + 1}: ${who(state.turn)} ${state.turn === you ? "start" : "starts"}` : ""}</p>
        <div className="mt-5 flex justify-center"><Button variant="primary" onClick={() => setSeen(n)}>{state.phase === "over" ? "See the result" : "Next game"}</Button></div>
      </Layer>
    );
  }
  if (state.phase === "over") {
    const best = state.log.filter((e) => e.kind === "play" && e.side === you).map((e) => cardOf(e.cardId!)).filter((c): c is Card => c?.kind === "unit")
      .sort((a, b) => (b.kind === "unit" ? b.strength : 0) - (a.kind === "unit" ? a.strength : 0))[0];
    const title = state.result === "D" ? "A draw" : state.result === you ? "You win the series" : `${names.ai} wins the series`;
    return (
      <Layer label="Series result" burst={state.result === you}>
        <p className="kicker m-0">Full time · Best of {state.bestOf}</p>
        <h2 className="m-0 mt-2 font-gothic text-headline">{title}</h2>
        <p className="score m-0 my-2 text-hero">{wins(you)} – {wins(ai)}</p>
        <ol aria-label="Game by game" className="m-0 list-none space-y-1 p-0 text-sm">
          {state.roundScores.map((r, i) => <li key={i}>Game {i + 1} · {who(state.games[i]!)} {Math.max(r.A, r.B)}–{Math.min(r.A, r.B)}</li>)}
        </ol>
        {best && <div className="mt-4 flex flex-col items-center gap-1"><p className="kicker m-0">Your best card</p><CardView card={best} /></div>}
        <div className="mt-5 flex flex-wrap justify-center gap-3">{endActions?.()}</div>
      </Layer>
    );
  }
  return null;
}
