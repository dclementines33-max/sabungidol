// Deck builder (spec §6.2, §7), built like the mockup (design/mockups/sabung-deck/Deck.html): a tab per faction, the
// faction's and neutral cards to add or take out (filter by row, search), and on the right the leader, the deck rules
// checked live (1 leader, ≥ 22 units, ≤ 10 specials, faction + neutral), strength by row and the cards in the deck.
// A faction without a saved deck starts from the auto deck. Save stays off until the deck is legal.
import { buildAiDeck, type CardPool, FACTION_NAMES, FACTIONS, type Faction, type Row, validateDeck } from "@sabung/gwent";
import { useMemo, useState } from "react";
import { FACTION_TEXT, LEADER_TEXT, ROW_NAMES } from "../../gwent/cardText";
import { CardView, cardName } from "../gwent/CardView";
import "../gwent/sabungDeck.css";

type Deck = { leaderId: string; cardIds: string[] }; // as saved in the career row
const ROWS = ["vocal", "dance", "rap"] as const;
const FIELD = "h-[38px] border-0 bg-[var(--surface)] px-3.5 text-[13px] text-[var(--text)] shadow-[inset_0_-2px_0_var(--steel)]";

function Rule({ label, value, ok, fill }: { label: string; value: string; ok: boolean; fill: number }) {
  return (
    <div>
      <div className="flex justify-between text-[13px]"><span>{label}</span><b style={{ color: ok ? "var(--cool)" : "var(--hot)" }}>{value} {ok ? "✓" : "✗"}</b></div>
      <div className="sd-bar mt-[5px]"><i style={{ width: `${Math.min(100, fill * 100)}%` }} /></div>
    </div>
  );
}

export function DeckBuilder({ pool, saved, onSave }: { pool: CardPool; saved: Record<string, Deck>; onSave: (faction: Faction, deck: Deck) => void }) {
  const [faction, setFaction] = useState<Faction>(FACTIONS.find((f) => saved[f]) ?? "hybe");
  const byId = useMemo(() => new Map([...pool.units, ...pool.specials].map((c) => [c.id, c])), [pool]);
  // A saved card that is gone or moved faction (part B: tripleS → YG) is dropped on load, as the online deck does.
  const fits = (f: string) => (id: string) => { const c = byId.get(id); return !!c && (c.kind === "special" || c.faction === f || c.faction === "neutral"); };
  const [drafts, setDrafts] = useState<Record<string, Deck>>(() => Object.fromEntries(Object.entries(saved).map(([f, d]) => [f, { ...d, cardIds: d.cardIds.filter(fits(f)) }])));
  const [row, setRow] = useState<"all" | Row>("all");
  const [query, setQuery] = useState("");
  const auto = (f: Faction): Deck => { const d = buildAiDeck(pool, f, "expert", "deck-builder"); return { leaderId: d.leader?.id ?? "", cardIds: d.cards.map((c) => c.id) }; };
  const draft = drafts[faction] ?? auto(faction);
  const set = (d: Deck) => setDrafts({ ...drafts, [faction]: d });
  const inDeck = new Set(draft.cardIds);
  const cards = draft.cardIds.flatMap((id) => byId.get(id) ?? []);
  const leaders = pool.leaders.filter((l) => l.faction === faction);
  const leader = leaders.find((l) => l.id === draft.leaderId) ?? null;
  const { problems } = validateDeck(cards, leader, faction);
  const units = cards.flatMap((c) => (c.kind === "unit" ? [c] : []));
  const q = query.trim().toLowerCase();
  const available = [...pool.units.filter((u) => (u.faction === faction || u.faction === "neutral") && (row === "all" || u.rows.includes(row))), ...pool.specials]
    .filter((c) => !q || `${cardName(c)} ${c.kind === "unit" ? c.group ?? "" : ""}`.toLowerCase().includes(q));
  const toggle = (id: string) => set({ ...draft, cardIds: inDeck.has(id) ? draft.cardIds.filter((x) => x !== id) : [...draft.cardIds, id] });
  const rowSum = (r: Row) => units.filter((u) => u.rows[0] === r).reduce((t, u) => t + u.strength, 0);
  const top = Math.max(1, ...ROWS.map(rowSum));

  return (
    <div className="sd grid lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="sd-stage flex min-w-0 flex-col gap-5 px-4 py-8 md:px-11 md:py-9">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="flex flex-col gap-1.5"><span className="sd-kick">Career · Deck</span><h2 className="m-0 text-[clamp(32px,4vw,52px)] leading-[.95] font-black uppercase [font-stretch:125%]">Deck builder</h2></div>
          <span className="sd-cap">All cards unlocked · gacha comes later</span>
        </div>
        <div role="group" aria-label="Faction" className="flex flex-wrap gap-2">
          {FACTIONS.map((f) => <button key={f} type="button" aria-pressed={faction === f} onClick={() => setFaction(f)} className={`sd-btn small px-[18px] text-xs ${faction === f ? "" : "ghost"}`}><span>{FACTION_NAMES[f]}</span></button>)}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Row" className="flex flex-wrap gap-2">
            {(["all", ...ROWS] as const).map((r) => <button key={r} type="button" aria-pressed={row === r} onClick={() => setRow(r)} className={`sd-chip cursor-pointer border-0 ${row === r ? "hot" : ""}`}><span>{r === "all" ? "All" : ROW_NAMES[r]}</span></button>)}
          </div>
          <input aria-label="Search cards" placeholder="Search idol or group" value={query} onChange={(e) => setQuery(e.target.value)} className={`${FIELD} ml-auto w-[240px] max-w-full`} />
        </div>
        <div role="group" aria-label="Cards you can add" className="grid grid-cols-[repeat(auto-fill,minmax(124px,1fr))] justify-items-center gap-4">
          {available.map((c) => (
            <div key={c.id} className={`flex flex-col items-center gap-1.5 ${inDeck.has(c.id) ? "" : "[&_.art]:brightness-[.45]"}`}>{/* dim the photo only: text keeps its contrast */}
              <CardView card={c} w={124} selected={inDeck.has(c.id)} onClick={() => toggle(c.id)} />
              <span aria-hidden="true" className="text-[10px] font-extrabold tracking-[.16em]" style={{ color: inDeck.has(c.id) ? "var(--hot)" : "var(--text2)" }}>{inDeck.has(c.id) ? "IN DECK" : "ADD"}</span>
            </div>
          ))}
        </div>
      </div>
      <section aria-label="Your deck" className="sd-panel flex flex-col gap-[18px] px-[26px] py-8 shadow-[-1px_0_0_rgb(255_77_99/.2)]">
        <h3 className="sd-h-sec text-2xl">{FACTION_NAMES[faction]}</h3>
        <span className="sd-cap -mt-2">{FACTION_TEXT[faction]}.</span>
        <label className="flex flex-col gap-1 text-[10px] font-extrabold tracking-[.18em] text-[var(--gold)] uppercase">Leader
          <select value={draft.leaderId} onChange={(e) => set({ ...draft, leaderId: e.target.value })} className={FIELD}>
            <option value="">Pick a leader…</option>
            {leaders.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </label>
        {leader && <span className="sd-cap -mt-2 text-[11px]">{LEADER_TEXT[leader.ability]}.</span>}
        <div className="flex flex-col gap-3">
          <Rule label="Idol cards" value={`${units.length} · min 22`} ok={units.length >= 22} fill={units.length / 22} />
          <Rule label="Special cards" value={`${cards.length - units.length} · max 10`} ok={cards.length - units.length <= 10} fill={(cards.length - units.length) / 10} />
          <Rule label="Leader" value={leader ? "1" : "0"} ok={!!leader} fill={leader ? 1 : 0} />
        </div>
        <div className="flex flex-col gap-2">
          <span className="sd-kick" style={{ color: "var(--text2)" }}>Strength by row</span>
          <div className="grid grid-cols-[60px_1fr_40px] items-center gap-2 text-[13px]">
            {ROWS.map((r) => [<span key={`${r}n`}>{ROW_NAMES[r]}</span>, <div key={`${r}b`} className="sd-bar"><i style={{ width: `${(rowSum(r) / top) * 100}%` }} /></div>, <b key={`${r}s`} className="sd-score">{rowSum(r)}</b>])}
          </div>
        </div>
        <ul aria-label="Deck problems" className="m-0 flex list-none flex-col gap-1 p-0 text-sm">
          {problems.length ? problems.map((p) => <li key={p} className="text-[var(--hot)]">{p}</li>) : <li className="text-[var(--cool)]">Ready to save</li>}
        </ul>
        <div className="flex min-h-0 flex-col gap-1.5">
          <span className="sd-kick" style={{ color: "var(--text2)" }}>In the deck · {cards.length}</span>
          <ol className="m-0 flex max-h-[280px] list-none flex-col gap-1.5 overflow-auto p-0" tabIndex={0} aria-label="In the deck">
            {[...units].sort((a, b) => b.strength - a.strength).map((u) => (
              <li key={u.id} className="grid grid-cols-[36px_1fr_70px] items-center gap-2.5 bg-[rgb(42_9_18/.45)] px-2.5 py-1.5 text-[13px]">
                <span className="sd-score" style={{ color: u.hero ? "var(--gold)" : "var(--cool)" }}>{u.strength}</span><b className="truncate uppercase">{u.name}</b><span className="sd-cap truncate text-[11px]">{ROW_NAMES[u.rows[0]!]}</span>
              </li>
            ))}
          </ol>
        </div>
        <button type="button" className="sd-btn mt-auto" disabled={problems.length > 0} onClick={() => onSave(faction, draft)}><span>Save deck</span></button>
      </section>
    </div>
  );
}
