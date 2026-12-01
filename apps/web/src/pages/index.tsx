// Home (PRD §8). The first season's draft: the onboarding welcome. Otherwise the cinematic Home: the #1 idol of all time
// (2026-11-15; the Unzure champion cover moved to Dashboard), the current season, On This Day, all-time numbers, a random
// fact, leaders and the last backup.
import { topNews } from "@sabung/engine";
import { useQuery } from "@tanstack/react-query";
import { Suspense, lazy } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { AllTimeTop } from "../components/home/AllTimeTop";
import { HomeFact } from "../components/home/HomeFact";
import { HomeLeaders } from "../components/home/HomeLeaders";
import { HomeNumbers } from "../components/home/HomeNumbers";
import { HomeSeason } from "../components/home/HomeSeason";
import { SectionBoundary } from "../components/SectionBoundary";
import { OnThisDay } from "../components/home/OnThisDay";
import { Welcome } from "../components/home/Welcome";
import { currentWorld } from "../data/world";
import { engine } from "../data/engineClient";
import { IDOLS_QUERY } from "../data/IdolDataProvider";
import { useCurrentSeason, useLeagueRosters } from "../data/seasonQuery";

export const Route = createFileRoute("/")({ component: Home });

// The Career world has its own home (spec §5): your idol and her matches (its own chunk: the main bundle stays as it was).
const CareerHome = lazy(() => import("../components/career/CareerHome").then((m) => ({ default: m.CareerHome })));
function Home() {
  if (currentWorld() !== "career") return <SabungHome />;
  return <Suspense fallback={<p className="text-text-secondary">Loading your career…</p>}><CareerHome /></Suspense>;
}

const on = typeof Worker !== "undefined";
const daysAgo = (iso: string) => Math.floor((Date.now() - Date.parse(iso)) / 86_400_000);

function SabungHome() {
  const season = useCurrentSeason();
  const rosters = useLeagueRosters(season?.id) ?? {};
  const first = season?.status === "draft" && season.number === 1;
  const { data: idols = [] } = useQuery({ queryKey: IDOLS_QUERY, queryFn: () => engine().listIdols(), enabled: on });
  const { data: o } = useQuery({ queryKey: ["overview"], queryFn: () => engine().overview(), staleTime: 0, enabled: on && !!season && !first });
  const { data: stories } = useQuery({ queryKey: ["season-story", season?.id], queryFn: () => engine().seasonStory(season!.id), staleTime: 0, enabled: on && season?.status === "live" });
  if (!season) return <p className="text-text-secondary">Loading season…</p>;
  if (first) {
    const placed = new Set(Object.values(rosters).flat());
    return <Welcome seasonName={season.name} idols={idols.length} leagues={Object.keys(rosters).length} reserves={idols.filter((i) => i.active && !placed.has(i.id)).length} />;
  }
  if (!o) return <p className="text-text-secondary">Loading season…</p>;
  return (
    <div className="space-y-10">
      {o.allTimeTop && <SectionBoundary name="All-time #1"><AllTimeTop row={o.allTimeTop} awards={o.allTimeTopAwards} /></SectionBoundary>}
      <SectionBoundary name="This season"><HomeSeason name={o.season.name} status={o.season.status} progress={o.progress} played={o.played}
        phase={o.competitions.find((c) => c.status === "running" || c.status === "next")?.name}
        news={topNews(stories ?? [], 4)} /></SectionBoundary>
      <SectionBoundary name="On This Day"><OnThisDay matches={o.onThisDay} /></SectionBoundary>
      <SectionBoundary name="All-time numbers"><HomeNumbers idols={o.totals.idols} groups={o.totals.groups} matches={o.matches} seasons={o.totals.seasonsDone} /></SectionBoundary>
      <SectionBoundary name="Random fact"><HomeFact facts={o.facts} /></SectionBoundary>
      <SectionBoundary name="The rulers"><HomeLeaders leaders={o.leaders} /></SectionBoundary>
      <p className="m-0 text-sm text-text-secondary">
        {o.lastBackup ? `Last backup ${daysAgo(o.lastBackup)} days ago.` : "No backup yet."}{" "}
        <Link to="/studio/settings" search={{ s: "backup" }} className="text-accent-bright underline underline-offset-4">Open Backup</Link>
      </p>
    </div>
  );
}
