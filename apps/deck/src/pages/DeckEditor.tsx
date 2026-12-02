// The deck editor (approved mockup design/mockups/sabung-deck/OnlineDeck.html, frames 2–4): the rules and strength per
// row on the left, the collection (faction / neutral / specials, row and hero filters, search) in the middle — a tap puts
// a card in or takes it out —, the deck as a setlist on the right. A phone shows Koleksi and Deck as two tabs. Save stays
// off until the deck is legal; "Pakai deck otomatis" forgets this faction's saved deck.
import { type Card, FACTION_NAMES, type Faction, type Row, SPECIAL_KINDS, SPECIAL_NAMES, type SpecialKind } from "@sabung/gwent";
import { type CSSProperties, useEffect, useState } from "react";
import { cardHelp, CardView } from "../board/CardView";
import { rowIcon } from "../board/deckIcons";
import { addSpecial, deckSummary, toggleUnit } from "../client/deckRules";
import { POOL } from "../shared/pool";
import { DeckSetlist } from "./DeckSetlist";
import "./deck.css";

type Tab = "faction" | "neutral" | "special";
type Filter = "all" | Row | "hero";
const ROWS: Row[] = ["vocal", "dance", "rap"];
const FILTERS: [Filter, string][] = [["all", "Semua"], ["vocal", "Vocal"], ["dance", "Dance"], ["rap", "Rap"], ["hero", "Hero"]];
const special = (k: SpecialKind): Card => ({ kind: "special", id: `${k}-1`, special: k });

export function DeckEditor({ faction, initial, onSave, onAuto, onClose }: {
  faction: Faction; initial: string[]; onSave: (ids: string[]) => void; onAuto: () => void; onClose: () => void;
}) {
  const [ids, setIds] = useState(initial);
  const [tab, setTab] = useState<Tab>("faction");
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [last, setLast] = useState<Card | null>(null);
  const [phoneTab, setPhoneTab] = useState<"coll" | "deck">("coll");
  const sum = deckSummary(ids);
  useEffect(() => { window.scrollTo(0, 0); }, []); // block body: new Chrome returns a Promise, which React would call as cleanup
  const q = query.trim().toLowerCase();
  const units = POOL.units.filter((u) => (tab === "faction" ? u.faction === faction : u.faction === "neutral"))
    .filter((u) => (filter === "all" ? true : filter === "hero" ? u.hero : u.rows.includes(filter)))
    .filter((u) => !q || `${u.name} ${u.group ?? ""}`.toLowerCase().includes(q))
    .sort((a, b) => b.strength - a.strength);
  const count = (k: SpecialKind) => ids.filter((id) => id.startsWith(`${k}-`)).length;
  const tabs: [Tab, string, number][] = [["faction", FACTION_NAMES[faction], POOL.units.filter((u) => u.faction === faction).length], ["neutral", "Netral", POOL.units.filter((u) => u.faction === "neutral").length], ["special", "Spesial", SPECIAL_KINDS.length]];

  return (
    <main className="sd on on-deck" data-phone-tab={phoneTab}>
      <div className="on-grit" />
      <span className="on-deck-ghost" aria-hidden="true">{FACTION_NAMES[faction]}</span>
      <section className="on-deck-rules" aria-label="Aturan deck">
        <button type="button" className="on-back" onClick={onClose}>‹ Kembali ke room</button>
        <span className="sd-kick">Atur deck · {FACTION_NAMES[faction]}</span>
        <h1 className="on-huge on-deck-title">Deck<br />kamu</h1>
        <div className="on-meters">
          <p className="on-meter"><b className={`sd-score ${sum.units >= 22 ? "on-ok" : "on-bad"}`}>{sum.units}</b><small><span className="on-long">idol · minimal 22 {sum.units >= 22 ? "✓" : "✗"}</span><span className="on-short">/22 idol</span></small></p>
          <p className="on-meter"><b className={`sd-score ${sum.specials <= 10 ? "on-ok" : "on-bad"}`}>{sum.specials}</b><small><span className="on-long">spesial · maksimal 10 {sum.specials <= 10 ? "✓" : "✗"}<br />maks 3 per jenis</span><span className="on-short">/10 spesial</span></small></p>
          <p className="on-meter"><b className="sd-score on-gold">{sum.total}</b><small><span className="on-long">kekuatan total<br />{sum.heroes} hero</span><span className="on-short">kekuatan</span></small></p>
        </div>
        <div className="on-rowbars">{ROWS.map((r) => <p key={r} className="on-rowbar"><span>{rowIcon(r)} {r}</span><i style={{ width: `${sum.total ? Math.round((sum.rows[r] / sum.total) * 100) : 0}%` }} /><b className="sd-score">{sum.rows[r]}</b></p>)}</div>
        {sum.problems.map((p) => <p key={p} role="alert" className="on-say on-problem">{p}</p>)}
        <div className="on-deck-actions">
          <button type="button" className="sd-btn" disabled={!sum.ok} onClick={() => onSave(ids)}><span>Simpan deck</span></button>
          <button type="button" className="sd-btn ghost" onClick={onAuto}><span>Pakai deck otomatis</span></button>
        </div>
        <span className="sd-cap on-deck-note">Tersimpan per faksi di perangkat ini. Kembali ke room tanpa simpan = deck lama tetap.</span>
      </section>

      <div className="on-phone-tabs on-tabs" role="group" aria-label="Tampilan">
        <button type="button" aria-pressed={phoneTab === "coll"} onClick={() => setPhoneTab("coll")}>Koleksi</button>
        <button type="button" aria-pressed={phoneTab === "deck"} onClick={() => setPhoneTab("deck")}>Deck<small>{ids.length}</small></button>
      </div>

      <section className="on-deck-coll" aria-label="Koleksi">
        <div className="on-tabs" role="group" aria-label="Kartu">
          {tabs.map(([t, label, n]) => <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)}>{label}<small>{n}</small></button>)}
        </div>
        {tab !== "special" && (
          <div className="on-deck-filters">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter">
              {FILTERS.map(([f, label]) => <button key={f} type="button" className={`sd-chip ${filter === f ? "gold" : ""}`} aria-pressed={filter === f} onClick={() => setFilter(f)}><span>{label}</span></button>)}
            </div>
            <input className="on-input on-search" placeholder="Cari idol atau grup…" aria-label="Cari idol atau grup" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
        )}
        <ul className="on-coll" aria-label={`${tabs.find(([t]) => t === tab)![1]}: kartu`}>
          {tab === "special"
            ? SPECIAL_KINDS.map((k) => (
              <li key={k} className={`on-slot ${count(k) ? "in" : "out"}`}>
                <CardView card={special(k)} w={112} onClick={() => { setIds(addSpecial(ids, k)); setLast(special(k)); }} />
                <span className="on-mark" aria-hidden="true"><span>{count(k)}/3</span></span>
              </li>))
            : units.map((u, i) => (
              <li key={u.id} className={`on-slot ${ids.includes(u.id) ? "in" : "out"}`} style={{ "--tilt": `${[-2, 1, -1, 2, 0, -2, 1][i % 7]}deg`, "--drop": `${(i % 5) * 5 - 10}px` } as CSSProperties}>
                <CardView card={u} w={112} rowMark onClick={() => { setIds(toggleUnit(ids, u.id)); setLast(u); }} />
                <span className="on-mark" aria-hidden="true"><span>{ids.includes(u.id) ? "✓" : "+"}</span></span>
              </li>))}
          {tab !== "special" && units.length === 0 && <li className="sd-cap">Tidak ada idol yang cocok.</li>}
        </ul>
        <p className="sd-cap on-last" aria-live="polite">{last ? <><b>{last.kind === "unit" ? last.name : SPECIAL_NAMES[last.special]}</b> · {cardHelp(last) || "Tanpa skill khusus"}</> : "Pencet kartu = masuk / keluar deck. Spesial: pencet = tambah satu, buang dengan − di deck."}</p>
      </section>

      <DeckSetlist ids={ids} onRemove={(id) => setIds(ids.filter((x) => x !== id))} />

      <div className="on-deck-bar">
        <button type="button" className="sd-btn" disabled={!sum.ok} onClick={() => onSave(ids)}><span>Simpan deck</span></button>
        <button type="button" className="sd-btn ghost" onClick={onAuto}><span>Otomatis</span></button>
      </div>
    </main>
  );
}
