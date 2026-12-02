// The Gelanggang on the whole screen (copied from Sabung Idol's board 2026-12-02, built like Main.html): corners and
// series on the left; the arena (your friend's lanes, the LED ribbon, your lanes) with your hand fanned under it; the
// incident, selected card and play-by-play on the right. The room drives it through `useSession`.
import { type Card, type GameState, scoreOf, type Side } from "@sabung/gwent";
import { type ReactNode, useMemo, useState } from "react";
import type { GwentSession } from "./session";
import { usePointerDrag } from "@web/components/dnd/usePointerDrag";
import { BoardRows } from "./BoardRows";
import { dropActions } from "./dropActions";
import { CardInfo, type InfoTarget } from "./CardInfo";
import { type Pile, PileViewer } from "./PileViewer";
import { CardView, cardName } from "./CardView";
import { CornerPanel, PassLeader } from "./CornerPanel";
import { HandFan } from "./HandFan";
import { Overlays } from "./Overlays";
import { PhoneMine, PhoneStrip } from "./PhoneStrip";
import { PlayPanel } from "./PlayPanel";
import { LEADER_TEXT } from "./cardText";
import "./gwent.css";
import "./sabungDeck.css";

export type StageProps = {
  start: GameState; you: Side; names: { you: string; ai: string };
  faces?: { you?: string | null; ai?: string | null };
  endActions?: () => ReactNode; onLeave: () => void;
  useSession: (p: { start: GameState; you: Side }) => GwentSession;
};

// The big word slammed over the board for a moment (motion storyboard).
const FLASH: Record<string, string> = { pass: "Pass", dispatch: "Tersingkir", savage: "Tersingkir", leaderScorch: "Tersingkir", tieFlip: "Spotlight" };
const LED_LABEL = "text-[11px] font-extrabold tracking-[.2em] text-[var(--text2)] uppercase";

export default function GwentStage({ start, you, names, faces, endActions, onLeave, useSession }: StageProps) {
  const session = useSession({ start, you });
  const { state, legal, selected, select, options, act, yourMove, thinking } = session;
  const [leaderOpen, setLeaderOpen] = useState(false);
  const [info, setInfo] = useState<InfoTarget | null>(null);
  const openInfo = (id: string) => setInfo({ card: id });
  const [pile, setPile] = useState<Pile | null>(null);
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
  const openLeader = () => { select(null); setLeaderOpen(true); };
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
      <CornerPanel state={state} you={you} names={names} faces={face} legal={legal} thinking={thinking} onAct={doAct} onLeader={openLeader} onInfo={setInfo} onPile={setPile} />
      <section aria-label="Gelanggang" className="sd-arena flex min-w-0 flex-col overflow-clip">
        <div className="sd-crowd" style={{ top: 0, ["--dir" as string]: "180deg" }} />
        <div className="sd-ghostword" aria-hidden="true">GELANGGANG</div>
        <PhoneStrip state={state} side={ai} name={names.ai} face={face.ai} onInfo={setInfo} onPile={setPile} />
        <div className="sd-pit-wrap">
          <div className="sd-pit flex flex-col px-3.5 py-2" data-drop="stage">
            <BoardRows state={state} side={ai} owner={names.ai} mirrored onInfo={openInfo} accepts={accepts} />
            <div className="sd-led">
              <p className="m-0 flex items-baseline gap-3"><span className="sd-score text-[38px]" style={{ color: "var(--cool)" }}>{score[ai].total}</span><span className={`${LED_LABEL} led-name`}>{names.ai}</span></p>
              <div className="flex flex-col items-center gap-1">
                <span className="led-game font-[family-name:var(--display)] text-[11px] font-extrabold tracking-[.4em] text-[var(--hot)] [font-stretch:125%]">GELANGGANG · GAME {state.games.length + 1} DARI {state.bestOf}</span>
                <p role="status" className="sd-chip gold m-0"><span>{state.phase === "over" ? "Seri selesai" : yourMove ? "Giliran kamu" : thinking ? `${names.ai} sedang mikir…` : "…"}</span></p>
              </div>
              <p className="m-0 flex items-baseline gap-3"><span className={`${LED_LABEL} led-name`}>Kamu</span><span className="sd-score text-[38px]" style={{ color: "var(--hot)", textShadow: "0 0 18px rgb(255 77 99 / .6)" }}>{score[you].total}</span></p>
            </div>
            <BoardRows state={state} side={you} owner="Kamu" mine onInfo={openInfo} accepts={accepts} />
          </div>
        </div>
        <div className="sd-dock">
        <PhoneMine state={state} side={you} onInfo={setInfo} onPile={setPile} />
        <p className="m-0 flex items-center justify-between lg:hidden"><span className="sd-kick text-[9px] whitespace-nowrap">Tangan · {state.sides[you].hand.length}</span><span className="sd-cap text-[10px] whitespace-nowrap">pencet = info · tahan & tarik = main · geser →</span></p>
        <HandFan state={state} you={you} selected={selected} onInfo={openInfo} onSelect={(id) => { setLeaderOpen(false); select(id); }}
          canPlay={(id) => legal.some((a) => a.type === "play" && a.cardId === id)} drag={bind} dragging={drag?.id ?? null} />
        <PassLeader pass={pass} leaderReady={legal.some((a) => a.type === "leader")} leaderText={LEADER_TEXT[state.sides[you].leader.ability]} onAct={doAct} onLeader={openLeader} className="flex gap-2 lg:hidden" />
        </div>
        <div className="relative flex justify-end px-3 pb-3"><button type="button" className="sd-btn ghost small" onClick={onLeave}><span>Keluar</span></button></div>
      </section>
      <PlayPanel state={state} you={you} rival={names.ai} card={card} choices={choices} names={names_} onInfo={openInfo} onAct={doAct} onCancel={() => { select(null); setLeaderOpen(false); }} />
      {flash && <p key={state.log.length} aria-hidden="true" className="gw-flash pointer-events-none fixed inset-0 z-20 m-0 grid place-items-center font-[family-name:var(--display)] text-[clamp(64px,12vw,180px)] font-black text-[var(--hot)] uppercase [font-stretch:125%]">{flash}</p>}
      {drag && dragged && <div aria-hidden="true" className="sd-dragghost" style={{ left: drag.x, top: drag.y }}><CardView card={dragged} w={120} rowMark /></div>}
      {pile && <PileViewer state={state} you={you} rival={names.ai} pile={pile} onTab={setPile} onInfo={openInfo} onClose={() => setPile(null)} />}
      {info && ("leader" in info || cards.has(info.card)) && <CardInfo state={state} you={you} rival={names.ai} target={info} onClose={() => setInfo(null)} />}
      <Overlays state={state} you={you} names={names} faces={face} act={doAct} cardOf={(id) => cards.get(id)} endActions={endActions} />
    </div>
  );
}
