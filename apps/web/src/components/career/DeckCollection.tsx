// Deck builder collection (part D): the faction + neutral cards not on tour, washed out, with icon filters (row, skill,
// tier), sort and search. Click = card info; double-click or drag = put on tour.
import { type Ability, type Card, type Row } from "@sabung/gwent";
import type { ReactNode } from "react";
import { ABILITY_SHORT, ROW_NAMES } from "../../gwent/cardText";
import { type DeckFilter, type DeckSort, filterCards } from "../../gwent/deckFilter";
import { CardView } from "../gwent/CardView";
import { abilityIcon, rowIcon } from "../gwent/deckIcons";

const ROWS: Row[] = ["vocal", "dance", "rap"];
const SKILLS: (Ability | "hero")[] = ["leaderAura", "fullUnit", "chemistry", "collab", "comeback", "savage", "hero"];
const TIERS = ["S+", "S", "A", "B", "C"];
const SORTS: [DeckSort, string][] = [["strength", "Strength"], ["group", "Group"], ["name", "Name"]];
export const NO_FILTER: DeckFilter = { row: null, skill: null, tier: null, sort: "strength", query: "" };

function Toggle({ on, label, onClick, children }: { on: boolean; label: string; onClick: () => void; children: ReactNode }) {
  return <button type="button" aria-pressed={on} aria-label={label} title={label} onClick={onClick} className={`db-tg ${on ? "on" : ""}`}>{children}</button>;
}

export function DeckCollection({ cards, filter, setFilter, open, onOpen, onMove, bind }: {
  cards: Card[]; filter: DeckFilter; setFilter: (f: DeckFilter) => void; open: string | null;
  onOpen: (id: string) => void; onMove: (id: string) => void; bind: (id: string) => object;
}) {
  const shown = filterCards(cards, filter);
  const flip = <K extends "row" | "skill" | "tier">(k: K, v: DeckFilter[K]) => setFilter({ ...filter, [k]: filter[k] === v ? null : v });
  return (
    <section className="db-coll" aria-label="Collection area">
      <p className="db-count"><b>Collection · {shown.length}</b> not on tour</p>
      <div className="db-filters">
        <div className="db-grp" role="group" aria-label="Row"><span aria-hidden="true">Row</span>{ROWS.map((r) => <Toggle key={r} on={filter.row === r} label={`${ROW_NAMES[r]} row`} onClick={() => flip("row", r)}>{rowIcon(r)}</Toggle>)}</div>
        <div className="db-grp" role="group" aria-label="Skill"><span aria-hidden="true">Skill</span>{SKILLS.map((s) => <Toggle key={s} on={filter.skill === s} label={s === "hero" ? "Hero" : ABILITY_SHORT[s]} onClick={() => flip("skill", s)}>{abilityIcon(s)}</Toggle>)}</div>
        <div className="db-grp" role="group" aria-label="Tier"><span aria-hidden="true">Tier</span>{TIERS.map((t) => <Toggle key={t} on={filter.tier === t} label={`Tier ${t}`} onClick={() => flip("tier", t)}><b>{t}</b></Toggle>)}</div>
        <div className="db-grp db-sort" role="group" aria-label="Sort"><span>Sort</span>{SORTS.map(([s, l]) => <button key={s} type="button" aria-pressed={filter.sort === s} onClick={() => setFilter({ ...filter, sort: s })}>{l}</button>)}</div>
        <input type="search" aria-label="Search cards" placeholder="Search idol or group" value={filter.query} onChange={(e) => setFilter({ ...filter, query: e.target.value })} className="db-search" />
      </div>
      <div role="group" aria-label="Collection" data-drop="collection" className="db-grid">
        {shown.map((c, i) => (
          <span key={c.id} data-drag-index={i} onDoubleClick={() => onMove(c.id)} {...bind(c.id)} className={open === c.id ? "on" : ""}>
            <CardView card={c} w={112} selected={open === c.id} onClick={() => onOpen(c.id)} />
          </span>
        ))}
        {!shown.length && <p className="db-empty">No card fits these filters. <button type="button" onClick={() => setFilter(NO_FILTER)}>Clear filters</button></p>}
      </div>
    </section>
  );
}
