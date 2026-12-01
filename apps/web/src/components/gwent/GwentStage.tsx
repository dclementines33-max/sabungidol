// The Gelanggang on the whole screen (spec §7, mockup Main; lazy-loaded with @sabung/gwent): the AI's rows on top, the
// centre bar, your rows, your hand; the corners on the left, the selected card and play-by-play on the right. It owns one
// series through the session store; `onAction` sees every applied action (Career saves the live series there).
import { type AiLevel, type Card, type GameState, scoreOf, type Side } from "@sabung/gwent";
import { type ReactNode, useMemo, useState } from "react";
import { useGwentSession } from "../../gwent/session";
import { BoardRows } from "./BoardRows";
import { cardName } from "./CardView";
import { CornerPanel } from "./CornerPanel";
import { HandFan } from "./HandFan";
import { Overlays } from "./Overlays";
import { PlayPanel } from "./PlayPanel";

export type StageProps = {
  start: GameState; you: Side; level: AiLevel; names: { you: string; ai: string };
  onAction?: (s: GameState) => void; endActions?: () => ReactNode; onLeave: () => void;
  thinkMs?: [number, number];
};

const STAGE_BTN = "-skew-x-12 cursor-pointer bg-stage-hi/95 px-3 py-2 text-xs font-extrabold tracking-[0.1em] uppercase hover:text-text-primary focus-visible:outline-2 focus-visible:outline-accent-bright [&>span]:inline-block [&>span]:skew-x-12";

export default function GwentStage({ start, you, level, names, onAction, endActions, onLeave, thinkMs }: StageProps) {
  const session = useGwentSession({ start, you, level, onAction, thinkMs });
  const { state, legal, selected, select, options, act, yourMove, thinking } = session;
  const [leaderOpen, setLeaderOpen] = useState(false);
  const ai: Side = you === "A" ? "B" : "A";
  const cards = useMemo(() => {
    const all = new Map<string, Card>();
    for (const sd of [state.sides.A, state.sides.B]) for (const c of [...sd.deck, ...sd.hand, ...sd.discard, ...sd.field, ...sd.board.vocal, ...sd.board.dance, ...sd.board.rap]) all.set(c.id, c);
    return all;
  }, [state]);
  const names_ = (id: string) => { const c = cards.get(id); return c ? cardName(c) : id; };
  const score = scoreOf(state);
  const card = selected ? cards.get(selected) : undefined;
  const choices = leaderOpen ? legal.filter((a) => a.type === "leader") : options;
  const doAct = (a: Parameters<typeof act>[0]) => { setLeaderOpen(false); act(a); };

  return (
    <div className="fixed inset-0 z-50 grid overflow-auto bg-bg-base text-text-primary md:grid-cols-[16rem_1fr_18rem]">
      <CornerPanel state={state} you={you} names={names} legal={legal} onAct={doAct} onLeader={() => { select(null); setLeaderOpen(true); }} />
      <section aria-label="Gelanggang" className="flex min-w-0 flex-col">
        <BoardRows state={state} side={ai} owner={names.ai} mirrored />
        <div className="flex items-center justify-between gap-4 bg-accent/20 px-4 py-2">
          <p className="m-0 flex items-baseline gap-2"><span className="score text-3xl">{score[ai].total}</span><span className="kicker no-slash">{names.ai}</span></p>
          <p className="kicker m-0 no-slash">Gelanggang · Game {state.games.length + 1} of up to {state.bestOf}</p>
          <p role="status" className="chip m-0 bg-brand-gold text-on-fill"><span>{state.phase === "over" ? "Series over" : yourMove ? "Your turn" : thinking ? `${names.ai} is thinking…` : ""}</span></p>
          <p className="m-0 flex items-baseline gap-2"><span className="kicker no-slash">You</span><span className="score text-3xl text-accent-bright">{score[you].total}</span></p>
        </div>
        <BoardRows state={state} side={you} owner="You" />
        <HandFan state={state} you={you} selected={selected} onSelect={(id) => { setLeaderOpen(false); select(id); }}
          canPlay={(id) => legal.some((a) => a.type === "play" && a.cardId === id)} />
        <div className="flex justify-end px-2 pb-2"><button type="button" className={STAGE_BTN} onClick={onLeave}><span>Leave</span></button></div>
      </section>
      <PlayPanel state={state} you={you} rival={names.ai} card={card} choices={choices} names={names_} onAct={doAct} onCancel={() => { select(null); setLeaderOpen(false); }} />
      <Overlays state={state} you={you} names={names} act={doAct} cardOf={(id) => cards.get(id)} endActions={endActions} />
    </div>
  );
}
