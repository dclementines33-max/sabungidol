// Career Home (spec §5, mockup Hub): `/` in the Career world — your idol, the series you left open, her next matches
// (each opens from its competition panel, where Play / Simulate waits), and the way to a New career.
import { classifyMatch } from "@sabung/shared";
import { IdolPhoto, useIdolSource } from "@sabung/ui";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { CAREER_STATE, career } from "../../data/careerClient";
import { engine } from "../../data/engineClient";
import { queryClient } from "../../data/queryClient";
import { useCurrentSeason } from "../../data/seasonQuery";
import { PlayMatchDialog } from "../play/PlayMatchDialog";

export function CareerHome() {
  const source = useIdolSource();
  const [open, setOpen] = useState<string | null>(null);
  const season = useCurrentSeason();
  const { data: state } = useQuery({ queryKey: CAREER_STATE, queryFn: () => career({ kind: "state" }) }, queryClient);
  const { data: pending = [] } = useQuery({ queryKey: ["career-pending"], queryFn: async () => (await engine().seasonOverview()).pending, enabled: season?.status === "live", staleTime: 0 }, queryClient);
  if (!state) return <p className="text-text-secondary">Loading your career…</p>;
  if (!state.started || !state.player) {
    return (
      <section aria-labelledby="no-career" className="space-y-3">
        <p className="tag m-0">Career</p>
        <h2 id="no-career" className="m-0 text-hero">Your own idol, your own season</h2>
        <p className="m-0 text-text-secondary">Play as one idol through a whole Sabung season. Her matches are yours to win at Sabung Deck.</p>
        <Link to="/career/start" className="chip bg-accent py-2 text-on-accent"><span>Start your career</span></Link>
      </section>
    );
  }
  const me = state.player;
  const mine = pending.filter((m) => m.idolA === me.id || m.idolB === me.id).slice(0, 5);
  return (
    <div className="space-y-10">
      <section aria-labelledby="you" className="flex flex-wrap items-end gap-6">
        <IdolPhoto idolId={me.id} size={256} className="w-40 rounded-card" />
        <div className="space-y-2">
          <p className="kicker m-0">{me.custom ? "Custom idol" : "Your idol"} · {me.league ?? "no league"}</p>
          <h2 id="you" className="m-0 text-hero">{me.name}</h2>
          <p className="m-0 text-text-secondary">{season ? `${season.name} · ${season.status === "live" ? "live" : "draft — start it on the Play page"}` : ""}</p>
        </div>
      </section>
      {state.live && (
        <Link to="/play/$comp" params={{ comp: classifyMatch(state.live.matchId).comp }} className="chip bg-brand-gold py-2 text-on-fill">
          <span>Resume your series · {classifyMatch(state.live.matchId).comp}</span>
        </Link>
      )}
      <section aria-labelledby="next" className="space-y-3">
        <h2 id="next" className="section-title m-0">Coming up</h2>
        {mine.length === 0 && <p className="m-0 text-text-secondary">No match of hers is waiting right now.</p>}
        <ul className="m-0 list-none space-y-2 p-0">
          {mine.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={() => setOpen(m.id)} className="chip cursor-pointer bg-accent py-1 text-on-accent focus-visible:outline-2 focus-visible:outline-accent-bright"><span>Play</span></button>
              <Link to="/play/$comp" params={{ comp: m.comp }} className="hover:text-accent-bright">
                {m.comp} · {m.round} · vs {source.idol(m.idolA === me.id ? m.idolB : m.idolA)?.name ?? "?"}
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <PlayMatchDialog matchId={open} onClose={() => setOpen(null)} />
      <Link to="/career/deck" className="chip bg-stage-hi py-2 text-text-primary"><span>Your decks</span></Link>
      <p className="m-0 text-sm text-text-secondary">
        Want to start over? <Link to="/studio/settings" search={{ s: "danger" }} className="underline">New career in Settings › Danger Zone</Link> (typed confirmation).
      </p>
    </div>
  );
}
