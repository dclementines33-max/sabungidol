// The board's left panel, as in the mockup (Main.html LEFT PANEL): your friend's corner (portrait, name, faction, leader card,
// faction line, hand/deck/discard), the series (a lightstick per game needed, lit when won; a chip per game), your corner,
// Pass and your Leader.
import { seriesTarget } from "@sabung/engine";
import { type Action, FACTION_NAMES, type GameState, type Side } from "@sabung/gwent";
import { IdolPhoto } from "@sabung/ui";
import type { CSSProperties } from "react";
import { FACTION_TEXT, LEADER_TEXT } from "./cardText";
import { leaderIcon, silhouette } from "./deckIcons";

function Corner({ state, side, name, face, mine, thinking }: {
  state: GameState; side: Side; name: string; face?: string | null; mine?: boolean; thinking?: boolean;
}) {
  const sd = state.sides[side];
  const tone = mine ? "var(--hot)" : "var(--cool)";
  return (
    <section aria-label={`${mine ? "Merah · Kamu" : "Biru · Lawan"}: ${name}`} className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <span className="sd-portrait" style={{ boxShadow: `inset 0 0 0 2px ${tone}` }}>{face ? <IdolPhoto idolId={face} size={256} className="" /> : silhouette()}</span>
        <div className="flex min-w-0 flex-col gap-1">
          <span className="sd-kick" style={{ color: tone }}>{mine ? "Merah · Kamu" : "Biru · Lawan"}</span>
          <span className={`sd-name ${thinking ? "gw-think" : ""}`}>{name}</span>
          <span className={`sd-chip ${mine ? "hot" : "cool"} self-start`}><span>{FACTION_NAMES[sd.faction]}</span></span>
        </div>
      </div>
      <div className="flex items-center gap-2.5 max-md:hidden">
        <span className="sd-card leader" style={{ "--w": "46px" } as CSSProperties} aria-hidden="true"><span className="art">{sd.leader.idolId && <IdolPhoto idolId={sd.leader.idolId} size={256} className="" />}</span></span>
        <div className="flex flex-col gap-0.5">
          <span className="text-[10px] font-extrabold tracking-[.16em] text-[var(--text2)] uppercase">Faksi · {FACTION_NAMES[sd.faction]}</span>
          <span className="sd-cap text-[11px]">{FACTION_TEXT[sd.faction]}. Leader {sd.leader.name}: {LEADER_TEXT[sd.leader.ability]}{sd.leaderUsed ? " · sudah dipakai" : ""}.</span>
        </div>
      </div>
      <dl className="m-0 grid grid-cols-3 gap-1.5">
        {([["tangan", sd.hand.length], ["deck", sd.deck.length], ["buangan", sd.discard.length]] as const).map(([k, v]) => (
          <div key={k} className="sd-panel sd-count"><dd className="sd-score m-0 text-xl">{v}</dd><dt className="sd-cap text-[10px]">{k}</dt></div>
        ))}
      </dl>
    </section>
  );
}

export function CornerPanel({ state, you, names, faces, legal, thinking, onAct, onLeader }: {
  state: GameState; you: Side; names: { you: string; ai: string }; faces?: { you?: string | null; ai?: string | null };
  legal: Action[]; thinking: boolean; onAct: (a: Action) => void; onLeader: () => void;
}) {
  const ai: Side = you === "A" ? "B" : "A";
  const wins = (s: Side) => state.games.filter((g) => g === s).length;
  const pips = (s: Side, cool: boolean) => Array.from({ length: seriesTarget(state.bestOf) }, (_, i) => <span key={i} className={`sd-pip ${i < wins(s) ? `on ${cool ? "cool" : ""}` : ""}`} />);
  return (
    <aside aria-label="Pemain dan seri" className="sd-left sd-panel">
      <Corner state={state} side={ai} name={names.ai} face={faces?.ai} thinking={thinking} />
      <section aria-label={`Seri: kamu ${wins(you)}, ${names.ai} ${wins(ai)}`} className="sd-rule flex flex-1 flex-col justify-center gap-3.5 border-b border-[rgb(185_211_226/.08)] py-4">
        <span className="sd-kick">Seri · Best of {state.bestOf}</span>
        <div aria-hidden="true" className="flex items-center justify-between">
          <div className="flex gap-1.5">{pips(ai, true)}</div>
          <span className="sd-score text-3xl whitespace-nowrap">{wins(ai)}<span className="sd-vs px-2 text-lg">–</span>{wins(you)}</span>
          <div className="flex gap-1.5">{pips(you, false)}</div>
        </div>
        <span className="sd-cap max-md:hidden">Lightstick nyala = menang satu game. Yang duluan menang {seriesTarget(state.bestOf)} game, juara{state.allowDraw ? "; 2–2 berarti imbang" : ""}.</span>
        <ol aria-label="Game" className="m-0 flex list-none flex-wrap gap-1.5 p-0">
          {state.roundScores.map((r, i) => (
            <li key={i} className={`sd-chip ${state.games[i] === you ? "hot" : ""}`}><span>G{i + 1} · {state.games[i] === you ? "Kamu" : names.ai} {Math.max(r.A, r.B)}–{Math.min(r.A, r.B)}</span></li>
          ))}
          {state.phase !== "over" && <li className="sd-chip gold"><span>G{state.games.length + 1} · live</span></li>}
        </ol>
      </section>
      <Corner state={state} side={you} name={names.you} face={faces?.you} mine />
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
      <button type="button" className="sd-btn ghost w-[52px] p-0" aria-label="Pakai leader" title={leaderText} disabled={!leaderReady} onClick={onLeader}><span className="text-xl">{leaderIcon()}</span></button>
    </div>
  );
}
