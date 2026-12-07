// Deck builder spine (part D): the leader card (click to pick another), the deck in numbers against the rules, strength
// per row, and what still stops the deck from being saved.
import type { LeaderCard, Row, UnitCard } from "@sabung/gwent";
import { IdolPhoto } from "@sabung/ui";
import { type CSSProperties, useState } from "react";
import { LEADER_TEXT, ROW_NAMES } from "../../gwent/cardText";
import { rowIcon } from "../gwent/deckIcons";

const ROWS: Row[] = ["vocal", "dance", "rap"];
const leaderFace = (l: LeaderCard, w: number) => (
  <span className="sd-card leader" style={{ "--w": `${w}px` } as CSSProperties} aria-hidden="true">
    <span className="herotag">LEADER</span><span className="art">{l.idolId && <IdolPhoto idolId={l.idolId} size={w >= 180 ? 1024 : 256} className="" />}</span>
  </span>
);

export function DeckSpine({ leader, leaders, setLeader, units, specials, problems }: {
  leader: LeaderCard | null; leaders: LeaderCard[]; setLeader: (id: string) => void; units: UnitCard[]; specials: number; problems: string[];
}) {
  const [picking, setPicking] = useState(!leader);
  const sum = (r: Row) => units.filter((u) => u.rows[0] === r).reduce((t, u) => t + u.strength, 0);
  const peak = Math.max(1, ...ROWS.map(sum));
  return (
    <section className="db-spine" aria-label="Leader and rules">
      {leader && !picking && (
        <button type="button" className="db-leader" onClick={() => setPicking(true)} aria-label={`Leader: ${leader.name}. Change leader`}>
          <span className="sd-cap">Leader · tap to change</span>
          {leaderFace(leader, 190)}
          <b>{leader.name}</b><span className="sd-cap">{LEADER_TEXT[leader.ability]}.</span>
        </button>
      )}
      {picking && (
        <div role="group" aria-label="Pick a leader" className="db-leaders">
          {leaders.map((l) => (
            <button key={l.id} type="button" aria-pressed={l.id === leader?.id} onClick={() => { setLeader(l.id); setPicking(false); }}>
              {leaderFace(l, 64)}<span><b>{l.name}</b>{LEADER_TEXT[l.ability]}</span>
            </button>
          ))}
        </div>
      )}
      <dl className="db-stats">
        <div className={units.length >= 22 ? "ok" : "bad"}><dt>idols · min 22</dt><dd>{units.length}</dd></div>
        <div className={specials <= 10 ? "ok" : "bad"}><dt>specials · max 10</dt><dd>{specials}</dd></div>
        <div><dt>strength</dt><dd>{units.reduce((t, u) => t + u.strength, 0)}</dd></div>
        <div><dt>heroes</dt><dd>{units.filter((u) => u.hero).length}</dd></div>
      </dl>
      <div className="db-bars" aria-label="Strength by row">
        {ROWS.map((r) => <div key={r} title={ROW_NAMES[r]}>{rowIcon(r)}<i style={{ width: `${(sum(r) / peak) * 100}%` }} /><b>{sum(r)}</b></div>)}
      </div>
      <ul aria-label="Deck problems" className="db-problems">
        {problems.length ? problems.map((p) => <li key={p}>{p}</li>) : <li className="ok">Ready to save</li>}
      </ul>
    </section>
  );
}
