// The board's left panel (Main.html LEFT PANEL + OnlineUX.html frame 1, part A): each corner with portrait, name, AI level
// or faction, the leader line (card, skill, ready / used / always on; a tap opens its info) and hand / deck / discard (your
// deck and both discards open the viewer); the series between them; Pass and your Leader.
import { seriesTarget } from "@sabung/engine";
import { type Action, AI_NAMES, type AiLevel, FACTION_NAMES, type GameState, type Side } from "@sabung/gwent";
import { IdolPhoto } from "@sabung/ui";
import type { CSSProperties } from "react";
import { leaderFacts } from "../../gwent/cardFacts";
import { FACTION_TEXT, LEADER_TEXT } from "../../gwent/cardText";
import type { InfoTarget } from "./CardInfo";
import type { Pile } from "./PileViewer";
import { eyeIcon, leaderIcon, silhouette } from "./deckIcons";

const STATE_TONE: Record<string, string> = { Ready: "var(--gold)", "Always on": "var(--cool)" };

export function LeaderLine({ state, side, onInfo }: { state: GameState; side: Side; onInfo: (t: InfoTarget) => void }) {
  const l = leaderFacts(state, side);
  return (
    <button type="button" className="sd-leaderline" onClick={() => onInfo({ leader: side })}>
      <span className="sd-card leader" style={{ "--w": "52px" } as CSSProperties} aria-hidden="true"><span className="art">{l.leader.idolId && <IdolPhoto idolId={l.leader.idolId} size={256} className="" />}</span></span>
      <span className="flex min-w-0 flex-col gap-0.5 text-left">
        <span className="text-[10px] font-extrabold tracking-[.16em] text-[var(--text2)] uppercase">Leader · {l.leader.name}</span>{" "}
        <span className="text-[12px] leading-snug text-[var(--text)]">{l.text}</span>{" "}
        <span className="text-[10px] font-extrabold tracking-[.16em] uppercase" style={{ color: STATE_TONE[l.state] ?? "var(--muted)" }}>{l.state}</span>
      </span>
    </button>
  );
}

function Corner({ state, side, name, face, mine, level, thinking, onInfo, onPile, seen = 0, onSeen }: {
  state: GameState; side: Side; name: string; face?: string | null; mine?: boolean; level?: AiLevel; thinking?: boolean; onInfo: (t: InfoTarget) => void; onPile: (p: Pile) => void;
  seen?: number; onSeen?: () => void;
}) {
  const sd = state.sides[side];
  const tone = mine ? "var(--hot)" : "var(--cool)";
  return (
    <section aria-label={`${mine ? "Red corner · You" : `Blue corner${level ? " · AI" : ""}`}: ${name}`} className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <span className="sd-portrait" style={{ boxShadow: `inset 0 0 0 2px ${tone}` }}>{face ? <IdolPhoto idolId={face} size={256} className="" /> : silhouette()}</span>
        <div className="flex min-w-0 flex-col gap-1">
          <span className="sd-kick" style={{ color: tone }}>{mine ? "Red corner · You" : `Blue corner${level ? " · AI" : ""}`}</span>
          <span className={`sd-name ${thinking ? "gw-think" : ""}`}>{name}</span>
          {level ? <span className="sd-chip cool self-start"><span>AI level · {AI_NAMES[level]}</span></span> : <span className="sd-chip hot self-start"><span>{FACTION_NAMES[sd.faction]}</span></span>}
        </div>
      </div>
      <LeaderLine state={state} side={side} onInfo={onInfo} />
      <span className="sd-cap text-[11px] max-md:hidden">Faction {FACTION_NAMES[sd.faction]}: {FACTION_TEXT[sd.faction]}.</span>
      <div className="sd-counts">
        {seen ? <button type="button" onClick={onSeen}><b className="sd-score">{sd.hand.length}</b><span className="inline-flex items-center gap-1">hand · <span className="text-[var(--gold)]">{eyeIcon()} {seen} seen</span></span></button> : <span><b className="sd-score">{sd.hand.length}</b> hand</span>}
        {mine ? <button type="button" onClick={() => onPile("deck")}><b className="sd-score">{sd.deck.length}</b> deck</button> : <span><b className="sd-score">{sd.deck.length}</b> deck</span>}
        <button type="button" onClick={() => onPile(mine ? "mine" : "theirs")}><b className="sd-score">{sd.discard.length}</b> discard</button>
      </div>
    </section>
  );
}

export function CornerPanel({ state, you, names, faces, level, legal, thinking, onAct, onLeader, onInfo, onPile, seen, onSeen }: {
  state: GameState; you: Side; names: { you: string; ai: string }; faces?: { you?: string | null; ai?: string | null }; level?: AiLevel;
  legal: Action[]; thinking: boolean; onAct: (a: Action) => void; onLeader: () => void; onInfo: (t: InfoTarget) => void; onPile: (p: Pile) => void; seen: number; onSeen: () => void;
}) {
  const ai: Side = you === "A" ? "B" : "A";
  const wins = (s: Side) => state.games.filter((g) => g === s).length;
  const pips = (s: Side, cool: boolean) => Array.from({ length: seriesTarget(state.bestOf) }, (_, i) => <span key={i} className={`sd-pip ${i < wins(s) ? `on ${cool ? "cool" : ""}` : ""}`} />);
  return (
    <aside aria-label="Corners and series" className="sd-left sd-panel">
      <Corner state={state} side={ai} name={names.ai} face={faces?.ai} level={level} thinking={thinking} onInfo={onInfo} onPile={onPile} seen={seen} onSeen={onSeen} />
      <section aria-label={`Series: you ${wins(you)}, ${names.ai} ${wins(ai)}`} className="sd-rule flex flex-1 flex-col justify-center gap-3.5 border-b border-[rgb(185_211_226/.08)] py-4">
        <span className="sd-kick">Series · Best of {state.bestOf}</span>
        <div aria-hidden="true" className="flex items-center justify-between">
          <div className="flex gap-1.5">{pips(ai, true)}</div>
          <span className="sd-score text-3xl whitespace-nowrap">{wins(ai)}<span className="sd-vs px-2 text-lg">–</span>{wins(you)}</span>
          <div className="flex gap-1.5">{pips(you, false)}</div>
        </div>
        <span className="sd-cap max-md:hidden">A lit lightstick = a game won. First to {seriesTarget(state.bestOf)} wins{state.allowDraw ? "; 2–2 is a draw (league)" : ""}.</span>
        <ol aria-label="Games" className="sd-games" style={{ "--cols": Math.min(state.bestOf, 4) } as CSSProperties}>
          {Array.from({ length: state.bestOf }, (_, i) => {
            const r = state.roundScores[i];
            const live = !r && i === state.games.length && state.phase !== "over";
            const tone = r ? (state.games[i] === you ? "w" : "l") : live ? "live" : "";
            const sub = r ? ` ${Math.max(r.A, r.B)}–${Math.min(r.A, r.B)}` : live ? " live" : "";
            return <li key={i} className={tone}>G{i + 1}{sub && <small>{sub}</small>}</li>;
          })}
        </ol>
      </section>
      <Corner state={state} side={you} name={names.you} face={faces?.you} mine onInfo={onInfo} onPile={onPile} />
      <PassLeader pass={legal.find((a) => a.type === "pass")} leaderReady={legal.some((a) => a.type === "leader")} leaderText={LEADER_TEXT[state.sides[you].leader.ability]} onAct={onAct} onLeader={onLeader} className="flex gap-2.5 max-md:hidden" />
    </aside>
  );
}

// Pass and Leader: in the left panel on a wide screen, in the strip under the hand on a narrow one (one shows at a time).
export function PassLeader({ pass, leaderReady, leaderText, onAct, onLeader, className }: {
  pass?: Action; leaderReady: boolean; leaderText: string; onAct: (a: Action) => void; onLeader: () => void; className: string;
}) {
  return (
    <div className={className}>
      <button type="button" className="sd-btn ghost flex-1" disabled={!pass} onClick={() => pass && onAct(pass)}><span>Pass</span></button>
      <button type="button" className="sd-btn ghost w-[52px] p-0" aria-label="Use leader" title={leaderText} disabled={!leaderReady} onClick={onLeader}><span className="text-xl">{leaderIcon()}</span></button>
    </div>
  );
}
