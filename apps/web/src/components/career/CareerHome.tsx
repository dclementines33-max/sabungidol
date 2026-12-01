// Career Home (spec §5), built like the mockup (design/mockups/sabung-deck/Hub.html): `/` in the Career world — your idol's
// card, her next match on a stage with Play (Play / Simulate wait in its dialog), what is coming up, the series you left
// open, your decks and the way to a New career.
import { classifyMatch } from "@sabung/shared";
import { IdolPhoto, useIdolSource } from "@sabung/ui";
import { useQuery } from "@tanstack/react-query";
import { type CSSProperties, useState } from "react";
import { Link } from "@tanstack/react-router";
import { CAREER_STATE, career } from "../../data/careerClient";
import { engine } from "../../data/engineClient";
import { queryClient } from "../../data/queryClient";
import { useCurrentSeason } from "../../data/seasonQuery";
import { silhouette } from "../gwent/deckIcons";
import { PlayMatchDialog } from "../play/PlayMatchDialog";
import "../gwent/sabungDeck.css";

const ROW = "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 bg-[rgb(42_9_18/.45)] px-3.5 py-2.5";

export function CareerHome() {
  const source = useIdolSource();
  const [open, setOpen] = useState<string | null>(null);
  const season = useCurrentSeason();
  const { data: state } = useQuery({ queryKey: CAREER_STATE, queryFn: () => career({ kind: "state" }) }, queryClient);
  const { data: pending = [] } = useQuery({ queryKey: ["career-pending"], queryFn: async () => (await engine().seasonOverview()).pending, enabled: season?.status === "live", staleTime: 0 }, queryClient);
  if (!state) return <p className="text-text-secondary">Loading your career…</p>;
  if (!state.started || !state.player) {
    return (
      <section aria-labelledby="no-career" className="sd sd-stage flex flex-col items-start gap-3 p-8">
        <span className="sd-kick">Career</span>
        <h2 id="no-career" className="m-0 text-[clamp(32px,5vw,56px)] leading-[.95] font-black uppercase [font-stretch:120%]">Your own idol, your own season</h2>
        <p className="sd-cap m-0 text-[15px]">Play as one idol through a whole Sabung season. Her matches are yours to win at Sabung Deck.</p>
        <Link to="/career/start" className="sd-btn mt-2"><span>Start your career</span></Link>
      </section>
    );
  }
  const me = state.player;
  const mine = pending.filter((m) => m.idolA === me.id || m.idolB === me.id).slice(0, 5);
  const rival = (m: (typeof mine)[number]) => source.idol(m.idolA === me.id ? m.idolB : m.idolA);
  const next = mine[0];
  const idol = source.idol(me.id);
  return (
    <div className="sd grid gap-7 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] xl:grid-cols-[360px_minmax(0,1fr)_360px]">
      <section aria-labelledby="you" className="flex flex-col gap-4">
        <span className="sd-kick">My career</span>
        <span className="sd-card t-a self-center" style={{ "--w": "230px" } as CSSProperties}>
          <span className="art">{idol ? <IdolPhoto idolId={me.id} size={256} className="" /> : silhouette()}</span>
          <span className="plate"><span className="grp">{me.custom ? "Custom idol" : (idol?.groupName ?? "Soloist")}</span><h2 id="you" className="nm m-0">{me.name}</h2><span className="abl">{me.league ?? "No league"}</span></span>
        </span>
        <dl className="m-0 grid grid-cols-3 gap-2 text-center">
          <div className="sd-panel px-1 py-2.5"><dd className="sd-score m-0 text-2xl">{mine.length}</dd><dt className="sd-cap text-[10px]">waiting</dt></div>
          <div className="sd-panel px-1 py-2.5"><dd className="sd-score m-0 text-2xl">{idol?.rating ?? "–"}</dd><dt className="sd-cap text-[10px]">rating</dt></div>
          <div className="sd-panel px-1 py-2.5"><dd className="sd-score m-0 text-2xl">{season?.status === "live" ? "Live" : "Draft"}</dd><dt className="sd-cap text-[10px]">{season?.name ?? "season"}</dt></div>
        </dl>
        <Link to="/career/deck" className="sd-btn ghost small"><span>Your decks</span></Link>
      </section>
      <div className="flex min-w-0 flex-col gap-[18px]">
        {state.live && (
          <Link to="/play/$comp" params={{ comp: classifyMatch(state.live.matchId).comp }} className="sd-btn gold self-start">
            <span>Resume your series · {classifyMatch(state.live.matchId).comp}</span>
          </Link>
        )}
        {next && (
          <section aria-label="Next match" className="sd-stage relative grid min-h-[370px] grid-cols-2 overflow-hidden shadow-[0_0_0_1px_rgb(255_77_99/.2)]">
            <div className="relative flex flex-col justify-end gap-2 bg-[linear-gradient(90deg,rgb(125_0_24/.45),transparent)] p-[26px]">
              <span className="sd-kick">Next match · {next.round}</span>
              <span className="text-[clamp(28px,3vw,40px)] leading-[.95] font-black uppercase [font-stretch:120%]">You<br /><span className="sd-vs text-[30px]">vs</span> {rival(next)?.name ?? "?"}</span>
              <span className="sd-cap">{rival(next)?.groupName ?? "Solo"} · rating {rival(next)?.rating ?? "?"} · {next.comp}</span>
              <div className="mt-1 flex flex-wrap gap-2"><span className="sd-chip"><span>Gelanggang</span></span></div>
              <div className="mt-3.5 flex gap-2.5"><button type="button" className="sd-btn" onClick={() => setOpen(next.id)}><span>Play next match</span></button></div>
            </div>
            <span className="sd-portrait relative h-full w-full [clip-path:none] [&_img]:h-full [&_img]:object-cover">{rival(next) ? <IdolPhoto idolId={next.idolA === me.id ? next.idolB : next.idolA} size={256} className="" /> : silhouette()}</span>
          </section>
        )}
        <section aria-labelledby="next" className="flex flex-col gap-2.5">
          <h2 id="next" className="sd-h-sec text-xl">Coming up</h2>
          {mine.length === 0 && <p className="sd-cap m-0">No match of hers is waiting right now.</p>}
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
            {mine.map((m) => (
              <li key={m.id} className={ROW}>
                <Link to="/play/$comp" params={{ comp: m.comp }} className="grid min-w-0 grid-cols-[120px_minmax(0,1fr)] items-center gap-3 font-extrabold text-[var(--text)] hover:text-[var(--gold)]">
                  <span className="text-[11px] tracking-[.12em] text-[var(--text2)] uppercase">{m.round}</span>
                  <span className="truncate">vs {rival(m)?.name ?? "?"} <span className="sd-cap">· {rival(m)?.groupName ?? "Solo"} · {m.comp}</span></span>
                </Link>
                <button type="button" onClick={() => setOpen(m.id)} className="sd-btn small"><span>Play</span></button>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <aside aria-label="Career notes" className="flex flex-col gap-[18px] md:col-span-2 xl:col-span-1">
        <div className="sd-panel flex flex-col gap-2 px-[18px] py-4 shadow-[inset_3px_0_0_var(--hot)]">
          <span className="sd-kick">Your season</span>
          <span className="text-[19px] leading-[1.15] font-black uppercase">{season ? `${season.name} · ${season.status === "live" ? "live" : "draft"}` : "No season yet"}</span>
          <span className="sd-cap">{season?.status === "live" ? "Her matches wait for you: Play at Sabung Deck or Simulate." : "Start the season on the Play page."}</span>
        </div>
        <p className="sd-cap m-0">
          Want to start over? <Link to="/studio/settings" search={{ s: "danger" }} className="text-[var(--hot)] underline">New career in Settings › Danger Zone</Link> (typed confirmation).
        </p>
      </aside>
      <PlayMatchDialog matchId={open} onClose={() => setOpen(null)} />
    </div>
  );
}
