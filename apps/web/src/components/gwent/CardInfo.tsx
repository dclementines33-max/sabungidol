// The card info (approved mockup OnlineUX.html frames 2 and 5): any card or leader, opened by a tap. Wide screens get a
// poster over the right of the board (big photo, the name as a headline, strength now vs printed, why, skills, row,
// hero); a narrow screen gets the same as a solid bottom sheet. Closes on Close, Esc or the veil.
import { FACTION_NAMES, type GameState, type Side } from "@sabung/gwent";
import { IdolPhoto } from "@sabung/ui";
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { cardFacts, leaderFacts, type Where } from "../../gwent/cardFacts";
import { ROW_NAMES } from "../../gwent/cardText";
import { cardName, tierOf } from "./CardView";
import { rowIcon } from "./deckIcons";
import { specialPhoto } from "../../gwent/specialPhoto";
import "./cardInfo.css";

export type InfoTarget = { card: string } | { leader: Side };
const WHERE: Record<Where, string> = { hand: "In the hand", board: "On stage", discard: "In the discard", deck: "In the deck", stage: "On the stage" };

export function CardInfo({ state, you, rival, target, onClose }: { state: GameState; you: Side; rival: string; target: InfoTarget; onClose: () => void }) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);
  const whose = (side: Side) => (side === you ? "yours" : rival);

  let name: string, kick: string, photo: string | null, chips: string[], rows: string | null = null, big: number | null = null;
  let facts: [string, string][];
  if ("leader" in target) {
    const l = leaderFacts(state, target.leader);
    name = l.leader.name; kick = `Leader · ${target.leader === you ? "You" : rival}`; photo = l.leader.idolId; chips = [FACTION_NAMES[l.leader.faction]];
    facts = [["Skill", l.text], ["Status", l.state]];
  } else {
    const f = cardFacts(state, target.card, you);
    const unit = f.card.kind === "unit" ? f.card : null;
    name = unit?.standIn ? "Stand-in" : cardName(f.card);
    kick = `${WHERE[f.where]} · ${whose(f.owner)}`;
    photo = unit ? (unit.standIn ? null : unit.idolId) : specialPhoto(state, f.owner, f.card as never, f.where === "hand" ? "hand" : "stage");
    chips = unit ? [unit.group ?? "Solo", unit.standIn ? "Stand-in" : `Tier ${tierOf(f.base ?? 0)}`] : ["Special card"];
    rows = f.rows.length ? f.rows.map((r) => ROW_NAMES[r]).join(" or ") : null;
    big = f.now;
    facts = [
      ...(f.base !== null && f.now !== f.base ? [["Strength", `Printed ${f.base} → now ${f.now}`] as [string, string]] : []),
      ...f.why.map((w, i) => [i === 0 ? "Why?" : "", w] as [string, string]),
      ...f.skills.map((s, i) => [i === 0 ? "Skill" : "", s] as [string, string]),
      ...(rows ? [["Row", f.where === "board" ? rows : `Can go in ${rows}`] as [string, string]] : []),
      ...(unit && !unit.standIn ? [["Hero?", f.hero ? "Yes — immune to every effect" : "No — incidents, Fanchant, Dispatch and aura touch her"] as [string, string]] : []),
    ];
  }
  // the longest word must fit the text column whole (a cap letter is ~.78em wide in Archivo at 125%): words never break
  const longest = Math.max(4, ...name.split(/ +/).map((w) => w.length));
  const size = `min(104px, calc(var(--on-col) / ${(longest * 0.78).toFixed(2)}))`;

  return createPortal(
    <div className="sd on-info" role="dialog" aria-modal="true" aria-label={`Info: ${name}`}>
      <button type="button" className="on-veil" aria-label="Close" onClick={onClose} />
      <div className="on-poster">
        <div className="on-poster-photo" aria-hidden="true">{photo && <IdolPhoto idolId={photo} size={1024} className="" />}</div>
        <div className="on-dots on-poster-dots" />
        <button type="button" className="on-x" onClick={onClose}>Close ✕ · Esc</button>
        <div className="on-poster-body">
          <span className="sd-kick">{kick}</span>
          <h2 className="on-poster-name" style={{ fontSize: size }}>{name}</h2>
          <div className="flex flex-wrap gap-2">
            {chips.map((c) => <span key={c} className="sd-chip"><span>{c}</span></span>)}
            {"card" in target && rows && <span className="sd-chip cool"><span className="flex items-center gap-1">{rowIcon(cardFacts(state, target.card, you).rows[0]!)} {rows}</span></span>}
          </div>
          {big !== null && <p className="on-poster-pw">{big}<small>strength</small></p>}
          <dl className="on-facts">{facts.map(([k, v], i) => <div key={i}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        </div>
      </div>
    </div>,
    document.body, // out of the board's stacking (.sd is position: relative)
  );
}
