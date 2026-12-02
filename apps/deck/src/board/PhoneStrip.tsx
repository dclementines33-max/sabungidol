// The phone board's strips (below 1024 px, where the left panel is hidden; approved mockup OnlineUX.html frame 4): the
// rival on top (portrait, name, faction, lightsticks and series score, their leader line, hand and discard) and your line
// above the hand (your leader, deck and discard).
import { seriesTarget } from "@sabung/engine";
import { FACTION_NAMES, type GameState, type Side } from "@sabung/gwent";
import { IdolPhoto } from "@sabung/ui";
import type { InfoTarget } from "./CardInfo";
import { LeaderLine } from "./CornerPanel";
import { silhouette } from "./deckIcons";
import type { Pile } from "./PileViewer";

type Props = { state: GameState; side: Side; onInfo: (t: InfoTarget) => void; onPile: (p: Pile) => void };

export function PhoneStrip({ state, side, name, face, onInfo, onPile }: Props & { name: string; face?: string | null }) {
  const won = (s: Side) => state.games.filter((g) => g === s).length;
  const you: Side = side === "A" ? "B" : "A";
  return (
    <div className="relative flex flex-col gap-2 px-3 pt-2.5 pb-1.5 lg:hidden">
      <div className="flex items-center gap-2.5">
        <span className="sd-portrait h-11 w-9 shrink-0" style={{ clipPath: "polygon(12% 0, 100% 0, 88% 100%, 0 100%)", boxShadow: "inset 0 0 0 2px var(--cool)" }}>{face ? <IdolPhoto idolId={face} size={256} className="" /> : silhouette()}</span>
        <div className="flex min-w-0 flex-col gap-0.5"><b className="truncate text-[14px] uppercase">{name}</b><span className="sd-chip cool self-start"><span>{FACTION_NAMES[state.sides[side].faction]}</span></span></div>
        <div aria-hidden="true" className="ml-auto flex items-center gap-2">
          <div className="flex gap-1">{Array.from({ length: seriesTarget(state.bestOf) }, (_, i) => <span key={i} className={`sd-pip ${i < won(side) ? "on cool" : ""}`} style={{ height: 20, width: 7 }} />)}</div>
          <span className="sd-score text-[18px]">{won(side)}–{won(you)}</span>
        </div>
      </div>
      <div className="flex items-end justify-between gap-3">
        <LeaderLine state={state} side={side} onInfo={onInfo} small />
        <div className="sd-counts shrink-0 gap-3.5"><span><b className="sd-score">{state.sides[side].hand.length}</b>tangan</span><button type="button" onClick={() => onPile("theirs")}><b className="sd-score">{state.sides[side].discard.length}</b>buangan</button></div>
      </div>
    </div>
  );
}

export function PhoneMine({ state, side, onInfo, onPile }: Props) {
  return (
    <div className="flex items-end justify-between gap-3 lg:hidden">
      <LeaderLine state={state} side={side} onInfo={onInfo} small />
      <div className="sd-counts shrink-0 gap-3.5"><button type="button" onClick={() => onPile("deck")}><b className="sd-score">{state.sides[side].deck.length}</b>deck</button><button type="button" onClick={() => onPile("mine")}><b className="sd-score">{state.sides[side].discard.length}</b>buangan</button></div>
    </div>
  );
}
