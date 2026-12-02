// Career Home (spec §5), built like the mockup (design/mockups/sabung-deck/Hub.html): `/` in the Career world — your idol's
// card with her league place, W-D-L, games won and form, her next match on a stage (Play opens Before the match, Simulate
// uses the normal engine), what is coming up, her league table and the season's top story about her.
import { topNews } from "@sabung/engine";
import { HAND_SIZE, levelForRating, rowsOf } from "@sabung/gwent";
import { classifyMatch, readSeasonConfig, seasonBestOf } from "@sabung/shared";
import { IdolPhoto, useIdolSource } from "@sabung/ui";
import { useQuery } from "@tanstack/react-query";
import { type CSSProperties, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useBranding } from "../../data/branding";
import { CAREER_STATE, career } from "../../data/careerClient";
import { engine } from "../../data/engineClient";
import { IDOLS_QUERY } from "../../data/IdolDataProvider";
import { queryClient } from "../../data/queryClient";
import { SEASON_QUERY, useCurrentSeason } from "../../data/seasonQuery";
import { simulateMatch } from "../../data/simulateMatch";
import { rowIcon, silhouette } from "../gwent/deckIcons";
import { KICKER, headline } from "../story/storyText";
import { PlayMatchDialog } from "../play/PlayMatchDialog";
import "../gwent/sabungDeck.css";

const AI = { easy: "Easy", normal: "Normal", hard: "Hard", expert: "Expert" };
const FORM = { W: "hot", D: "", L: "cool" };
const nth = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;
const lock = (
  <svg className="sd-ic text-[26px] text-[var(--gold)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a4 4 0 0 1 8 0v2M12 12v3" />
  </svg>
);

export function CareerHome() {
  const source = useIdolSource();
  const { label } = useBranding();
  const [open, setOpen] = useState<string | null>(null);
  const season = useCurrentSeason();
  const live = season?.status === "live";
  const { data: state } = useQuery({ queryKey: CAREER_STATE, queryFn: () => career({ kind: "state" }) }, queryClient);
  const { data: pending = [] } = useQuery({ queryKey: ["career-pending"], queryFn: async () => (await engine().seasonOverview()).pending, enabled: live, staleTime: 0 }, queryClient);
  const league = state?.player?.league ?? null;
  const { data: view } = useQuery({ queryKey: [...SEASON_QUERY, "league", league, season?.status], queryFn: () => engine().leagueView(league!), enabled: live && !!league }, queryClient);
  const { data: idols } = useQuery({ queryKey: IDOLS_QUERY, queryFn: () => engine().listIdols() }, queryClient);
  const { data: stories = [] } = useQuery({ queryKey: ["season-story", season?.id], queryFn: () => engine().seasonStory(season!.id), staleTime: 0, enabled: live }, queryClient);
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
  const config = readSeasonConfig(season?.config);
  const mine = pending.filter((m) => m.idolA === me.id || m.idolB === me.id).slice(0, 5);
  const rivalId = (m: (typeof mine)[number]) => (m.idolA === me.id ? m.idolB : m.idolA);
  const rival = (m: (typeof mine)[number]) => source.idol(rivalId(m));
  const ai = (m: (typeof mine)[number]) => AI[levelForRating(rival(m)?.rating ?? 0)];
  const bo = (m: (typeof mine)[number]) => seasonBestOf(config, m.comp, m.stage, m.round);
  const next = mine[0];
  const idol = source.idol(me.id);
  const role = idols?.find((i) => i.id === me.id)?.role ?? null;
  const row = view?.standings.find((r) => r.idolId === me.id);
  const games = row ? row.gamesWon + row.gamesLost : 0;
  const table = view?.standings ?? [];
  const from = Math.max(0, Math.min((row?.rank ?? 1) - 5, table.length - 8));
  const story = topNews(stories.filter((s) => Object.values(s).includes(me.id)), 1)[0] ?? topNews(stories, 1)[0];
  const name = (id: string) => source.idol(id)?.name ?? id;
  return (
    <div className="sd grid gap-7 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] min-[1680px]:grid-cols-[360px_minmax(0,1fr)_360px]">
      <section aria-labelledby="you" className="flex flex-col gap-4">
        <span className="sd-kick">My career</span>
        <span className="sd-card t-a self-center" style={{ "--w": "230px" } as CSSProperties}>
          <span className="art">{idol ? <IdolPhoto idolId={me.id} size={256} className="" /> : silhouette()}</span>
          {idol && <span className="pw">{idol.rating}</span>}
          <span className="ric">{rowIcon(rowsOf(role)[0]!)}</span>
          <span className="plate"><span className="grp">{me.custom ? "Custom · " : ""}{idol?.groupName ?? "Soloist"}</span><h2 id="you" className="nm m-0">{me.name}</h2><span className="abl">{role?.split(", ")[0] ?? "All-rounder"}</span></span>
        </span>
        <dl className="m-0 grid grid-cols-3 gap-2 text-center">
          <div className="sd-panel px-1 py-2.5"><dd className="sd-score m-0 text-[24px] whitespace-nowrap">{row ? nth(row.rank) : "–"}</dd><dt className="sd-cap text-[10px]">{league ? label(league) : "No league"}</dt></div>
          <div className="sd-panel px-1 py-2.5"><dd className="sd-score m-0 text-[24px] whitespace-nowrap">{row ? `${row.wins}-${row.draws}-${row.losses}` : "–"}</dd><dt className="sd-cap text-[10px]">W-D-L</dt></div>
          <div className="sd-panel px-1 py-2.5"><dd className="sd-score m-0 text-[24px] whitespace-nowrap">{games ? `${Math.round((row!.gamesWon / games) * 100)}%` : "–"}</dd><dt className="sd-cap text-[10px]">games won</dt></div>
        </dl>
        {!!view?.form[me.id]?.length && (
          <div role="group" className="flex items-center gap-1.5" aria-label={`Form: ${view.form[me.id]!.join(" ")}`}>
            <span className="sd-cap mr-1.5" aria-hidden="true">Form</span>
            {view.form[me.id]!.map((f, i) => <span key={i} className={`sd-chip ${FORM[f]}`} aria-hidden="true"><span>{f}</span></span>)}
          </div>
        )}
        <Link to="/career/deck" className="sd-btn ghost small self-start"><span>Your decks</span></Link>
        <div className="sd-panel mt-auto flex items-center gap-3 px-4 py-3.5 opacity-60">
          {lock}
          <div><div className="text-[13px] font-extrabold">Card gacha</div><div className="sd-cap text-[11px]">Credits from wins · next update</div></div>
        </div>
      </section>
      <div className="flex min-w-0 flex-col gap-[18px]">
        {state.live && (
          <Link to="/play/$comp" params={{ comp: classifyMatch(state.live.matchId).comp }} className="sd-btn gold self-start">
            <span>Resume your series · {classifyMatch(state.live.matchId).comp}</span>
          </Link>
        )}
        {next && (
          <section aria-label="Next match" className="sd-stage relative grid min-h-[370px] grid-cols-2 overflow-hidden shadow-[0_0_0_1px_rgb(255_77_99/.2)]">
            <div className="relative z-[1] flex flex-col justify-end gap-2 bg-[linear-gradient(90deg,rgb(125_0_24/.45),transparent)] p-[26px]">
              <span className="sd-kick">Next match · {next.round}</span>
              <span className="text-[clamp(28px,3vw,40px)] leading-[.95] font-black uppercase [font-stretch:120%]">You<br /><span className="sd-vs text-[30px]">vs</span> {rival(next)?.name ?? "?"}</span>
              <span className="sd-cap">{rival(next)?.groupName ?? "Solo"} · rating {rival(next)?.rating ?? "?"} · {label(next.comp)}</span>
              <div className="mt-1 flex flex-wrap gap-2">
                <span className="sd-chip cool"><span>AI level · {ai(next)}</span></span>
                <span className="sd-chip"><span>Bo{bo(next)} · {HAND_SIZE[bo(next)]} cards</span></span>
                <span className="sd-chip"><span>Gelanggang</span></span>
              </div>
              <div className="mt-3.5 flex flex-wrap gap-2.5">
                <button type="button" className="sd-btn" onClick={() => setOpen(next.id)}><span>Play next match</span></button>
                <button type="button" className="sd-btn ghost" onClick={() => void simulateMatch(next.id)}><span>Simulate</span></button>
              </div>
            </div>
            <span className="sd-portrait relative h-full w-full bg-transparent [clip-path:none] [&_img]:h-full [&_img]:object-cover [&_img]:[mask:linear-gradient(90deg,transparent,#000_35%)]">{rival(next) ? <IdolPhoto idolId={rivalId(next)} size={256} className="" /> : silhouette()}</span>
          </section>
        )}
        <section aria-labelledby="next" className="flex flex-col gap-2.5">
          <h2 id="next" className="sd-h-sec text-xl">Coming up</h2>
          {mine.length === 0 && <p className="sd-cap m-0">No match of hers is waiting right now.</p>}
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
            {mine.map((m) => (
              <li key={m.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 bg-[rgb(42_9_18/.45)] px-3.5 py-2.5 md:grid-cols-[120px_minmax(0,1fr)_90px_110px_auto]">
                <span className="hidden text-[11px] font-extrabold tracking-[.12em] text-[var(--text2)] uppercase md:block">{m.round}</span>
                <span className="min-w-0 truncate font-extrabold">vs {rival(m)?.name ?? "?"} <span className="sd-cap">· {rival(m)?.groupName ?? "Solo"}<span className="md:hidden"> · {m.round}</span></span></span>
                <span className="sd-chip hidden justify-self-start md:inline-block"><span>Bo{bo(m)}</span></span>
                <span className="sd-cap hidden text-right md:block">AI {ai(m)}</span>
                <button type="button" onClick={() => setOpen(m.id)} className="sd-btn small"><span>Play</span></button>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <aside aria-label="League and news" className="flex flex-col gap-[18px] md:col-span-2 min-[1680px]:col-span-1">
        {table.length > 0 && (
          <section aria-labelledby="league">
            <h2 id="league" className="sd-h-sec mb-2 text-xl">{label(league!)}</h2>
            <table className="sd-table">
              <thead><tr><th scope="col">#</th><th scope="col">Idol</th><th scope="col">P</th><th scope="col" className="text-center">Pts</th></tr></thead>
              <tbody>
                {table.slice(from, from + 8).map((r) => (
                  <tr key={r.idolId} className={r.idolId === me.id ? "me" : ""}>
                    <td className="rk">{r.rank}</td><td>{name(r.idolId)}</td><td>{r.played}</td><td className="pts">{r.points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}
        {story && (
          <Link to="/story" className="sd-panel flex flex-col gap-2 px-[18px] py-4 text-[var(--text)] no-underline shadow-[inset_3px_0_0_var(--hot)] hover:text-[var(--gold)]">
            <span className="sd-kick" lang="id">{KICKER[story.kind]}</span>
            <span lang="id" className="text-[19px] leading-[1.15] font-black uppercase">{headline(story, name, label)}</span>
            <span className="sd-cap">More in Season Story</span>
          </Link>
        )}
        {!live && <p className="sd-cap m-0">{season ? `${season.name} has not started: start it on the Play page.` : "No season yet."}</p>}
      </aside>
      <PlayMatchDialog matchId={open} onClose={() => setOpen(null)} />
    </div>
  );
}
