// A leader that picks cards gets its own screen (part A, mockup CareerA.html frame 2): Discard 2 · take 1 in two steps
// (2 cards from your hand, then 1 from your whole deck, strongest first); a leader that takes one card (from a discard,
// an incident from the deck) in one step. Nothing is spent until Take; right click opens a card's info.
import type { Action, Card, GameState, Side } from "@sabung/gwent";

type LeaderAction = Extract<Action, { type: "leader" }>;
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { LEADER_TEXT } from "../../gwent/cardText";
import { CardView, cardName } from "./CardView";
import { leaderIcon } from "./deckIcons";
import "./cardInfo.css";
import "./leaderPick.css";

export const PICK_LEADERS = new Set(["discard2draw1", "stealDiscard", "recallDiscard", "playAnyIncident"]);
const power = (c: Card) => (c.kind === "unit" ? c.strength : -1);
const strongest = (a: Card, b: Card) => power(b) - power(a) || cardName(a).localeCompare(cardName(b));
const TILT = [-2, 1.5, -1, 2, -1.5, 1];

export function LeaderPick({ state, you, legal, onAct, onCancel, onInfo }: {
  state: GameState; you: Side; legal: Action[]; onAct: (a: Action) => void; onCancel: () => void; onInfo: (id: string) => void;
}) {
  const sd = state.sides[you];
  const two = sd.leader.ability === "discard2draw1";
  const [drop, setDrop] = useState<string[]>([]);
  const [step, setStep] = useState(two ? 1 : 2);
  const [target, setTarget] = useState<string | null>(null);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onCancel(); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onCancel]);

  const all = new Map([...sd.deck, ...sd.hand, ...sd.discard, ...state.sides[you === "A" ? "B" : "A"].discard].map((c) => [c.id, c]));
  const targets = two ? [...sd.deck].sort(strongest)
    : legal.filter((a): a is LeaderAction => a.type === "leader" && !!a.targetId).map((a) => all.get(a.targetId!)!).sort(strongest);
  const shown = step === 1 ? sd.hand : targets;
  const toggle = (id: string) => setDrop(drop.includes(id) ? drop.filter((x) => x !== id) : drop.length < 2 ? [...drop, id] : drop);
  const take = () => onAct(two ? { type: "leader", side: you, cardIds: drop, targetId: target! } : { type: "leader", side: you, targetId: target! });
  const pickName = target ? cardName(all.get(target)!) : "";

  return createPortal(
    <div className="sd on-info lp" role="dialog" aria-modal="true" aria-label={`Leader: ${sd.leader.name}`}>
      <div className="on-veil" aria-hidden="true" />
      <div className="on-dots lp-dots" />
      <header className="lp-head">
        <span className="sd-kick" style={{ color: "var(--gold)" }}><span className="inline-flex items-center gap-1.5">{leaderIcon()} Leader · {sd.leader.name} · once per series</span></span>
        {two ? (
          <h2 className="lp-steps"><span className={step === 1 ? "on" : "done"}><small>1</small>Discard 2</span><span className={step === 2 ? "on" : ""}><small>2</small>Take 1</span></h2>
        ) : <h2 className="lp-steps"><span className="on">{LEADER_TEXT[sd.leader.ability]}</span></h2>}
        <p className="sd-cap m-0">{step === 1 ? "Pick the 2 cards to send to your discard." : two ? "Your whole deck, strongest first. Tap the card to take." : "Tap the card to take."} Right click a card for its full info.</p>
      </header>
      {two && step === 2 && (
        <div className="lp-out"><span className="sd-kick" style={{ color: "var(--text2)" }}>Going out</span>{drop.map((id) => <CardView key={id} card={all.get(id)!} w={104} />)}</div>
      )}
      <ol aria-label={step === 1 ? "Your hand" : two ? "Your deck" : "Cards you can take"} className="lp-spread">
        {shown.map((c, i) => {
          const on = step === 1 ? drop.includes(c.id) : target === c.id;
          return (
            <li key={c.id} className={on ? "on" : ""} style={{ rotate: `${TILT[i % 6]}deg` }} onContextMenu={(e) => { e.preventDefault(); onInfo(c.id); }}>
              <CardView card={c} w={150} selected={on} onClick={() => (step === 1 ? toggle(c.id) : setTarget(c.id))} />
            </li>
          );
        })}
      </ol>
      <div className="lp-bar">
        {step === 1 ? (
          <button type="button" className="sd-btn" disabled={drop.length !== 2} onClick={() => setStep(2)}><span>Next · take 1</span></button>
        ) : (
          <button type="button" className="sd-btn" disabled={!target} onClick={take}><span>{target ? `Take ${pickName}${two ? " · discard 2" : ""}` : "Pick a card"}</span></button>
        )}
        {two && step === 2 && <button type="button" className="sd-btn ghost" onClick={() => { setStep(1); setTarget(null); }}><span>Back to step 1</span></button>}
        <button type="button" className="sd-btn ghost" onClick={onCancel}><span>Cancel</span></button>
      </div>
      <div aria-hidden="true" className="lp-ghost">LEADER</div>
    </div>,
    document.body,
  );
}
