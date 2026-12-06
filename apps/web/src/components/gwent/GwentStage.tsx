// The Gelanggang on the whole screen (spec §7), built like the mockup (design/mockups/sabung-deck/Main.html; lazy-loaded
// with @sabung/gwent): corners and series on the left; the arena (the AI's lanes, the LED ribbon, your lanes) with your
// hand fanned under it; the incident, selected card and play-by-play on the right. It owns one series through the session
// store; `onAction` sees every applied action (Career saves the live series there).
import { type AiLevel, type Card, type GameState, scoreOf, type Side } from "@sabung/gwent";
import { type ReactNode, useMemo, useState } from "react";
import { type GwentSession, useGwentSession } from "../../gwent/session";
import { usePointerDrag } from "../dnd/usePointerDrag";
import { dropActions } from "../../gwent/dropActions";
import { BoardRows } from "./BoardRows";
import { CardInfo, type InfoTarget } from "./CardInfo";
import { LeaderPick, PICK_LEADERS } from "./LeaderPick";
import { PeekReveal } from "./PeekReveal";
import { peekIndex, peekSeen } from "../../gwent/peekSeen";
import { type Pile, PileViewer } from "./PileViewer";
import { CardView, cardName } from "./CardView";
import { CornerPanel, PassLeader } from "./CornerPanel";
import { HandFan } from "./HandFan";
import { Overlays } from "./Overlays";
import { PhoneStrip } from "./PhoneStrip";
import { PlayPanel } from "./PlayPanel";
import { LEADER_TEXT } from "../../gwent/cardText";
import "./gwent.css";
import "./sabungDeck.css";

export type StageProps = {
  start: GameState; you: Side; level?: AiLevel; names: { you: string; ai: string }; // no level = a human rival (online)
  faces?: { you?: string | null; ai?: string | null };
  onAction?: (s: GameState) => void; endActions?: () => ReactNode; onLeave: () => void;
  thinkMs?: [number, number];
  useSession?: (p: { start: GameState; you: Side; level?: AiLevel; onAction?: (s: GameState) => void; thinkMs?: [number, number] }) => GwentSession; // online play: the room drives the board
};

// The big word slammed over the board for a moment (motion storyboard).
const FLASH: Record<string, string> = { pass: "Pass", dispatch: "Exposed", savage: "Exposed", leaderScorch: "Exposed", tieFlip: "Spotlight" };
const LED_LABEL = "text-[11px] font-extrabold tracking-[.2em] text-[var(--text2)] uppercase";

export default function GwentStage({ start, you, level, names, faces, onAction, endActions, onLeave, thinkMs, useSession = useGwentSession }: StageProps) {
  const session = useSession({ start, you, level, onAction, thinkMs });
  const { state, legal, selected, select, options, act, yourMove, thinking } = session;
  const [leaderOpen, setLeaderOpen] = useState(false);
  const [info, setInfo] = useState<InfoTarget | null>(null);
  const [pile, setPile] = useState<Pile | null>(null);
  const [picking, setPicking] = useState(false);
  const peekAt = peekIndex(state, you);
  const [peekShown, setPeekShown] = useState(() => peekIndex(start, you)); // a resumed series does not replay it
  const seen = peekSeen(state, you);
  const openInfo = (id: string) => setInfo({ card: id });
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
  const flash = FLASH[state.log.at(-1)?.kind ?? ""];
  const openLeader = () => { select(null); if (PICK_LEADERS.has(state.sides[you].leader.ability)) setPicking(true); else setLeaderOpen(true); };
  const pass = legal.find((a) => a.type === "pass");
  const { drag, bind } = usePointerDrag((id, target) => {
    const acts = dropActions(state, legal, id, target, you);
    if (acts.length === 1) doAct(acts[0]!);
    else if (acts.length > 1) { setLeaderOpen(false); select(id); }
  });
  const accepts = drag ? (target: string) => dropActions(state, legal, drag.id, target, you).length > 0 : null;
  const dragged = drag ? cards.get(drag.id) : undefined;
  const face = { you: faces?.you ?? state.sides[you].leader.idolId, ai: faces?.ai ?? state.sides[ai].leader.idolId };

  return (
    <div className="sd sd-board sd-grain gw-stage">
      <CornerPanel state={state} you={you} names={names} faces={face} level={level} legal={legal} thinking={thinking} onAct={doAct} onLeader={openLeader} onInfo={setInfo} onPile={setPile} seen={seen.length} onSeen={() => setPeekShown(-1)} />
      <section aria-label="Gelanggang" className="sd-arena flex min-w-0 flex-col overflow-clip">
        <div className="sd-crowd" style={{ top: 0, ["--dir" as string]: "180deg" }} />
        <div className="sd-ghostword" aria-hidden="true">GELANGGANG</div>
        <PhoneStrip state={state} side={ai} name={names.ai} face={face.ai} level={level} />
        <div className="sd-pit-wrap">
          <div className="sd-pit flex flex-col px-3.5 py-2" data-drop="stage">
            <BoardRows state={state} side={ai} owner={names.ai} mirrored onInfo={openInfo} accepts={accepts} />
            <div className="sd-led">
              <p className="m-0 flex items-baseline gap-3"><span className="sd-score text-[38px]" style={{ color: "var(--cool)" }}>{score[ai].total}</span><span className={`${LED_LABEL} led-name`}>{names.ai}</span></p>
              <div className="flex flex-col items-center gap-1">
                <span className="led-game font-[family-name:var(--display)] text-[11px] font-extrabold tracking-[.4em] text-[var(--hot)] [font-stretch:125%]">GELANGGANG · GAME {state.games.length + 1} OF {state.bestOf}</span>
                <p role="status" className="sd-chip gold m-0"><span>{state.phase === "over" ? "Series over" : yourMove ? "Your turn" : thinking ? `${names.ai} is thinking…` : "…"}</span></p>
              </div>
              <p className="m-0 flex items-baseline gap-3"><span className={`${LED_LABEL} led-name`}>You</span><span className="sd-score text-[38px]" style={{ color: "var(--hot)", textShadow: "0 0 18px rgb(255 77 99 / .6)" }}>{score[you].total}</span></p>
            </div>
            <BoardRows state={state} side={you} owner="You" mine onInfo={openInfo} accepts={accepts} />
          </div>
        </div>
        <div className="sd-dock">
        <p className="m-0 flex items-center justify-between md:hidden"><span className="sd-kick text-[9px]">Your hand · {state.sides[you].hand.length}</span><span className="sd-cap text-[10px]">Tap a card to see it</span></p>
        <HandFan state={state} you={you} selected={selected} onSelect={(id) => { setLeaderOpen(false); select(id); }} onInfo={openInfo}
          canPlay={(id) => legal.some((a) => a.type === "play" && a.cardId === id)} drag={bind} dragging={drag?.id ?? null} />
        <PassLeader pass={pass} leaderReady={legal.some((a) => a.type === "leader")} leaderText={LEADER_TEXT[state.sides[you].leader.ability]} onAct={doAct} onLeader={openLeader} className="flex gap-2 md:hidden" />
        </div>
        <div className="relative flex justify-end px-3 pb-3 md:absolute md:right-0 md:bottom-0 md:z-10"><button type="button" className="sd-btn ghost small" onClick={onLeave}><span>Leave</span></button></div>
      </section>
      <PlayPanel state={state} you={you} rival={names.ai} card={card} choices={choices} names={names_} onAct={doAct} onCancel={() => { select(null); setLeaderOpen(false); }} />
      {flash && <p key={state.log.length} aria-hidden="true" className="gw-flash pointer-events-none fixed inset-0 z-20 m-0 grid place-items-center font-[family-name:var(--display)] text-[clamp(64px,12vw,180px)] font-black text-[var(--hot)] uppercase [font-stretch:125%]">{flash}</p>}
      {drag && dragged && <div aria-hidden="true" className="sd-dragghost" style={{ left: drag.x, top: drag.y }}><CardView card={dragged} w={120} rowMark /></div>}
      {picking && yourMove && <LeaderPick state={state} you={you} legal={legal} onAct={(a) => { setPicking(false); doAct(a); }} onCancel={() => setPicking(false)} onInfo={openInfo} />}
      {peekAt >= 0 && peekShown !== peekAt && seen.length > 0 && <PeekReveal state={state} you={you} rival={names.ai} ids={seen} onClose={() => setPeekShown(peekAt)} onInfo={openInfo} />}
      {pile && <PileViewer state={state} you={you} rival={names.ai} pile={pile} onTab={setPile} onInfo={openInfo} onClose={() => setPile(null)} />}
      {info && ("leader" in info || cards.has(info.card)) && <CardInfo state={state} you={you} rival={names.ai} target={info} onClose={() => setInfo(null)} />}
      <Overlays state={state} you={you} names={names} faces={face} act={doAct} cardOf={(id) => cards.get(id)} endActions={endActions} />
    </div>
  );
}
