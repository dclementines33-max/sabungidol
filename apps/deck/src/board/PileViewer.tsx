// The discard / deck viewer (approved mockup OnlineUX.html frames 3 and 6): your discard, the rival's discard (public, as
// in W3) and your remaining deck (strongest first, not the draw order). The rival's hand and deck never show: they come
// blank from the server, and a hidden id is skipped anyway. A card opens its info.
import type { Card, GameState, Side } from "@sabung/gwent";
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { CardView } from "./CardView";
import { HIDDEN_PREFIX } from "../server/viewFor";
import "./cardInfo.css";

export type Pile = "mine" | "theirs" | "deck";
const power = (c: Card) => (c.kind === "unit" ? c.strength : -1);
const shown = (cards: Card[]) => cards.filter((c) => !c.id.startsWith(HIDDEN_PREFIX));

export function PileViewer({ state, you, rival, pile, onTab, onInfo, onClose }: {
  state: GameState; you: Side; rival: string; pile: Pile; onTab: (p: Pile) => void; onInfo: (id: string) => void; onClose: () => void;
}) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);
  const them: Side = you === "A" ? "B" : "A";
  const piles: Record<Pile, [string, Card[]]> = {
    mine: ["Buangan kamu", shown(state.sides[you].discard)],
    theirs: [`Buangan ${rival}`, shown(state.sides[them].discard)],
    deck: ["Sisa deck kamu", shown(state.sides[you].deck).sort((a, b) => power(b) - power(a))],
  };
  const cards = piles[pile][1];
  const wide = typeof matchMedia === "function" && matchMedia("(min-width: 1024px)").matches;
  return createPortal(
    <div className="sd on-info" role="dialog" aria-modal="true" aria-label={piles[pile][0]}>
      <button type="button" className="on-veil" aria-label="Tutup" onClick={onClose} />
      <div className="on-pile">
        <span className="sd-kick">Pencet kartu untuk info lengkap</span>
        <div className="on-tabs">
          {(Object.keys(piles) as Pile[]).map((p) => (
            <button key={p} type="button" aria-pressed={p === pile} onClick={() => onTab(p)}>{piles[p][0]}<small>{piles[p][1].length}</small></button>
          ))}
        </div>
        <ol aria-label={`${piles[pile][0]}: ${cards.length} kartu`} className="on-spread">
          {cards.map((c, i) => <li key={c.id} style={{ rotate: `${[-3, 2, -1, 3, -2, 1][i % 6]}deg` }}><CardView card={c} w={wide ? 150 : 78} onClick={() => onInfo(c.id)} /></li>)}
          {cards.length === 0 && <li className="sd-cap">Masih kosong.</li>}
        </ol>
        <button type="button" className="on-x" onClick={onClose}>Tutup ✕</button>
      </div>
    </div>,
    document.body,
  );
}
