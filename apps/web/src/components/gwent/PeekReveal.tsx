// Your "Look at 3 of the rival's cards" leader, shown (part A, mockup CareerA.html frame 3): the peeked cards big over a
// huge outlined PEEK, the rest of the rival hand as backs. Reopened from the "N seen" mark in the rival corner.
import type { GameState, Side } from "@sabung/gwent";
import { CardView } from "./CardView";
import { eyeIcon } from "./deckIcons";
import "./cardInfo.css";
import "./leaderPick.css";
import { useLayerEsc } from "./useLayerEsc";

const POSE = ["rotate(-7deg) translateY(30px)", "translateY(-10px)", "rotate(6deg) translateY(36px)"];

export function PeekReveal({ state, you, rival, ids, onClose, onInfo }: {
  state: GameState; you: Side; rival: string; ids: string[]; onClose: () => void; onInfo: (id: string) => void;
}) {
  const layer = useLayerEsc(onClose);
  const hand = state.sides[you === "A" ? "B" : "A"].hand;
  const cards = hand.filter((c) => ids.includes(c.id));
  const title = `${cards.length} of ${rival}'s ${hand.length} cards`;
  return (
    <div ref={layer} className="sd on-info pk" role="dialog" aria-modal="true" aria-label={title}>
      <div className="on-veil pk-veil" aria-hidden="true" />
      <div aria-hidden="true" className="pk-word">PEEK</div>
      <header className="lp-head"><span className="sd-kick" style={{ color: "var(--gold)" }}><span className="inline-flex items-center gap-1.5">{eyeIcon()} Your leader · {state.sides[you].leader.name}</span></span><h2 className="pk-title">{title}</h2></header>
      <ol className="pk-cards">{cards.map((c, i) => <li key={c.id} style={{ transform: POSE[i % 3] }}><CardView card={c} w={230} onClick={() => onInfo(c.id)} /></li>)}</ol>
      <div className="pk-hidden" aria-label={`${hand.length - cards.length} still hidden`}><span className="sd-kick" style={{ color: "var(--text2)" }}>Still hidden</span>{Array.from({ length: hand.length - cards.length }, (_, i) => <span key={i} className="pk-back">SD</span>)}</div>
      <div className="pk-bar"><button type="button" className="sd-btn" autoFocus onClick={onClose}><span>Got it</span></button><span className="sd-cap">These stay marked in {rival}'s corner until they are played.</span></div>
    </div>
  );
}
