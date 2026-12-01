// The board's left panel (mockup Main): the AI's corner, the series score with a lightstick per game needed, your corner
// with Pass and your Leader. Counts are hand / deck / discard.
import { seriesTarget } from "@sabung/engine";
import { type Action, FACTION_NAMES, type GameState, type Side } from "@sabung/gwent";
import { Button } from "@sabung/ui";
import { FACTION_TEXT, LEADER_TEXT } from "../../gwent/cardText";

function Corner({ state, side, name, tag, thinking }: { state: GameState; side: Side; name: string; tag: string; thinking?: boolean }) {
  const sd = state.sides[side];
  const counts = [["hand", sd.hand.length], ["deck", sd.deck.length], ["discard", sd.discard.length]] as const;
  return (
    <section aria-label={`${tag}: ${name}`} className="space-y-1">
      <p className="kicker m-0">{tag}</p>
      <p className={`m-0 font-display text-xl uppercase max-md:text-base ${thinking ? "gw-think" : ""}`}>{name}</p>
      <p className="m-0 text-sm max-md:hidden"><span className="tag">{FACTION_NAMES[sd.faction]}</span> <span className="text-text-secondary">{FACTION_TEXT[sd.faction]}</span></p>
      <p className="m-0 text-sm text-text-secondary max-md:hidden">Leader {sd.leader.name}: {LEADER_TEXT[sd.leader.ability]}{sd.leaderUsed ? " (used)" : ""}</p>
      <dl className="m-0 flex flex-wrap gap-x-4 gap-y-1 max-md:gap-x-2">
        {counts.map(([k, v]) => <div key={k}><dt className="text-xs text-text-secondary uppercase">{k}</dt><dd className="score m-0 text-xl">{v}</dd></div>)}
      </dl>
    </section>
  );
}

export function CornerPanel({ state, you, names, legal, thinking, onAct, onLeader }: {
  state: GameState; you: Side; names: { you: string; ai: string }; legal: Action[]; thinking: boolean; onAct: (a: Action) => void; onLeader: () => void;
}) {
  const ai: Side = you === "A" ? "B" : "A";
  const wins = (s: Side) => state.games.filter((g) => g === s).length;
  const lights = (s: Side) => Array.from({ length: seriesTarget(state.bestOf) }, (_, i) => i < wins(s));
  const pass = legal.find((a) => a.type === "pass");
  const leaderReady = legal.some((a) => a.type === "leader");
  return (
    <aside aria-label="Corners and series" className="flex flex-col gap-6 p-4 max-md:grid max-md:grid-cols-3 max-md:gap-2 max-md:p-2 max-md:[&>*]:min-w-0">
      <Corner state={state} side={ai} name={names.ai} tag="Blue corner · AI" thinking={thinking} />
      <section aria-label={`Series: you ${wins(you)}, ${names.ai} ${wins(ai)}`} className="space-y-2">
        <p className="kicker m-0">Series · Best of {state.bestOf}</p>
        <p aria-hidden="true" className="score m-0 text-3xl whitespace-nowrap max-md:text-xl">{wins(you)} – {wins(ai)}</p>
        {([you, ai] as const).map((s) => (
          <p key={s} aria-hidden="true" className="m-0 flex gap-1">
            {lights(s).map((lit, i) => <span key={i} className={`h-5 w-1.5 -skew-x-12 ${lit ? (s === you ? "bg-accent-bright" : "bg-cool") : "bg-stage-hi"}`} />)}
          </p>
        ))}
        <ol aria-label="Games" className="m-0 list-none space-y-0.5 p-0 text-sm">
          {state.roundScores.map((r, i) => (
            <li key={i}>G{i + 1} · {state.games[i] === you ? "You" : names.ai} {Math.max(r.A, r.B)}–{Math.min(r.A, r.B)}</li>
          ))}
        </ol>
      </section>
      <Corner state={state} side={you} name={names.you} tag="Red corner · You" />
      <PassLeader pass={pass} leaderReady={leaderReady} onAct={onAct} onLeader={onLeader} className="flex flex-wrap gap-2 max-md:hidden" />
    </aside>
  );
}

// Pass and Leader: in the left panel from md up, in the bar under the hand on a phone (only one shows at a time).
export function PassLeader({ pass, leaderReady, onAct, onLeader, className }: { pass?: Action; leaderReady: boolean; onAct: (a: Action) => void; onLeader: () => void; className: string }) {
  return (
      <div className={className}>
        <Button variant="primary" disabled={!pass} onClick={() => pass && onAct(pass)}>Pass</Button>
        <Button disabled={!leaderReady} onClick={onLeader}>Use leader</Button>
      </div>
  );
}
