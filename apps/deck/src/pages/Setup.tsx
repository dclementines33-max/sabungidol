// The Room before the series (mockup Online.html, sheet 2): the code and link, Best of (host only), your faction and
// leader, Lock in; your friend across the diagonal. The deck itself is built for you from the faction's idols.
import { type BestOf, FACTION_NAMES, FACTIONS, type Faction } from "@sabung/gwent";
import { IdolPhoto } from "@sabung/ui";
import { type CSSProperties, useState } from "react";
import { FACTION_TEXT, LEADER_PASSIVE, LEADER_TEXT } from "../board/cardText";
import { deckIdolSource } from "../client/idolSource";
import { POOL } from "../shared/pool";
import type { ClientMsg, Seat, ServerMsg } from "../shared/protocol";
import { clearDeck, loadDeck, saveDeck } from "../client/savedDecks";
import { CopyLink } from "./CopyLink";
import { DeckEditor } from "./DeckEditor";
import { autoDeck, DeckLine } from "./DeckLine";

const BEST_OF: BestOf[] = [3, 4, 5, 7];
const FRIEND_PHOTO = POOL.leaders.find((l) => !/Karina|Wonyoung/.test(l.name) && deckIdolSource.photo(l.idolId, 1024))?.idolId; // a leader not on Home, with a seed photo
const initials = (name: string) => name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
const leadersOf = (f: Faction) => POOL.leaders.filter((l) => l.faction === f);

export function Setup({ code, room, send }: { code: string; room: Extract<ServerMsg, { t: "room" }>; send: (m: ClientMsg) => void }) {
  const { seat, names, bestOf, picked, online, yourPick } = room;
  const friend: Seat = seat === "A" ? "B" : "A";
  const locked = picked.includes(seat);
  const [faction, setFaction] = useState<Faction>(yourPick?.faction ?? "idols");
  const [leaderId, setLeaderId] = useState(yourPick?.leaderId ?? leadersOf("idols")[0]!.id);
  const leaders = leadersOf(faction);
  const leader = leaders.find((l) => l.id === leaderId) ?? leaders[0]!;
  const [deck, setDeck] = useState(() => loadDeck(yourPick?.faction ?? "idols"));
  const [editing, setEditing] = useState(false);
  const pickFaction = (f: Faction) => { setFaction(f); setLeaderId(leadersOf(f)[0]!.id); setDeck(loadDeck(f)); };
  const friendName = names[friend];
  const status = !friendName ? "Menunggu temanmu" : !online.includes(friend) ? `${friendName} terputus` : picked.includes(friend) ? `${friendName} sudah lock in` : "Sedang memilih faksi";

  if (editing) return (
    <DeckEditor faction={faction} initial={deck ?? autoDeck(faction)}
      onSave={(ids) => { saveDeck(faction, ids); setDeck(ids); setEditing(false); }}
      onAuto={() => { clearDeck(faction); setDeck(null); setEditing(false); }} onClose={() => setEditing(false)} />
  );

  return (
    <main className="sd on">
      <div className="on-grit" />
      <span className="on-roomcode" aria-hidden="true">{code}</span>
      <div className="on-room">
        <div className="on-share">
          <span className="sd-kick">Room {code}</span>
          <p className="on-say">Kirim link ini ke temanmu. Room tetap terbuka 24 jam.</p>
          <span className="on-url">{location.host}/r/{code}</span>
          <CopyLink />
        </div>
        <div className="on-bestof flex flex-col gap-2.5">
          <span className="sd-kick">Best of</span>
          <div className="on-bo" role="group" aria-label="Best of">
            {BEST_OF.map((n) => <button key={n} type="button" aria-label={`Best of ${n}`} aria-pressed={bestOf === n} disabled={seat !== "A"} onClick={() => send({ t: "bestOf", bestOf: n })}>{n}</button>)}
          </div>
          <span className="sd-cap max-w-[300px] text-[13px]">{seat === "A" ? "Kamu yang mengatur, sebagai tuan rumah." : `${names.A ?? "Tuan rumah"} yang mengatur.`} Best of 4 bisa berakhir 2–2.</span>
        </div>
        <section className="on-you flex flex-col gap-6" aria-label="Kamu">
          <div><span className="sd-kick">Kamu</span><h1 className="on-huge mt-2" style={{ fontSize: "clamp(56px, 6vw, 110px)" }}>{names[seat]}</h1></div>
          <div className="on-fac" role="group" aria-label="Faksi kamu">
            {FACTIONS.map((f) => <button key={f} type="button" aria-pressed={faction === f} disabled={locked} onClick={() => pickFaction(f)}>{FACTION_NAMES[f]}</button>)}
          </div>
          <span className="sd-cap text-[13px]">{FACTION_TEXT[faction]}.</span>
          <span className="sd-kick">Leader · {FACTION_NAMES[faction]}</span>
          <div className="on-leaders" role="group" aria-label="Leader kamu">
            {leaders.map((l) => (
              <button key={l.id} type="button" aria-pressed={l.id === leader.id} disabled={locked} aria-label={`${l.name}: ${LEADER_TEXT[l.ability]}`} onClick={() => setLeaderId(l.id)}>
                <span className="sd-card leader" style={{ "--w": l.id === leader.id ? "140px" : "118px" } as CSSProperties}>
                  <span className="art">{deckIdolSource.photo(l.idolId, 256) ? <IdolPhoto idolId={l.idolId} size={256} className="" /> : <span className="on-initials">{initials(l.name)}</span>}</span>
                  <span className="plate"><span className="nm">{l.name}</span></span>
                </span>
              </button>
            ))}
          </div>
          <p className="on-say"><b>{leader.name}</b> · {LEADER_TEXT[leader.ability]}{LEADER_PASSIVE.has(leader.ability) ? " (selalu aktif)" : " (sekali per seri)"}.</p>
          <DeckLine faction={faction} deck={deck} locked={locked} onEdit={() => setEditing(true)} />
          <button type="button" className="sd-btn on-big self-start" disabled={locked} onClick={() => send({ t: "pick", pick: { faction, leaderId: leader.id, ...(deck ? { cardIds: deck } : {}) } })}>
            <span>{locked ? "Sudah lock in" : "Lock in"}</span>
          </button>
          {room && locked && <span className="sd-cap text-[13px]">Faksi dan leader {friendName ?? "temanmu"} kelihatan begitu kalian berdua lock in. Seri langsung dimulai.</span>}
        </section>
        <section className="on-friend" aria-label="Temanmu">
          {FRIEND_PHOTO && <div className="on-duo blue" aria-hidden="true"><IdolPhoto idolId={FRIEND_PHOTO} size={1024} className="" /></div>}
          <div className="relative"><span className="sd-kick">Temanmu</span><h2 className="on-huge mt-2" style={{ fontSize: "clamp(56px, 6vw, 110px)" }}>{friendName ?? "…"}</h2></div>
          <p className="on-status relative" role="status"><span className="on-pulse" />{status}</p>
          {!friendName && <div className="relative flex flex-col gap-3"><p className="on-say">Belum ada yang membuka link-nya. Kirim lagi kalau hilang.</p><CopyLink /></div>}
        </section>
      </div>
    </main>
  );
}
