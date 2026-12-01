// Sabung Deck Phase 2 check (not in the menu): the Career world — switch worlds, start a career, the player's pending
// matches with Simulate and a test Gwent result, and a fingerprint of the Sabung Idol world (it must never change).
// Phase 3 replaces this with the real Career screens.
import { seriesTarget } from "@sabung/engine";
import { Button } from "@sabung/ui";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { StartCareerCheck } from "../../components/careerCheck/StartCareerCheck";
import { career } from "../../data/careerClient";
import { engine, onProgress } from "../../data/engineClient";
import { queryClient } from "../../data/queryClient";
import { MAIN_DATABASE } from "../../data/storageChoice";
import { currentWorld, switchWorld } from "../../data/world";

export const Route = createFileRoute("/dev/career")({ component: CareerCheck });

function CareerCheck() {
  const world = currentWorld();
  const { data: state } = useQuery({ queryKey: ["career-state"], queryFn: () => career({ kind: "state" }), enabled: world === "career" });
  return (
    <div className="space-y-8">
      <h1 className="font-display text-2xl">Career check</h1>
      <p data-testid="world">World: {world === "career" ? "Career" : "Sabung Idol"}</p>
      <Button onClick={() => switchWorld(world === "career" ? "sabung" : "career")}>Switch to {world === "career" ? "Sabung Idol" : "Career"}</Button>
      <Fingerprint />
      {world === "career" && state && (state.started ? <PlayerMatches playerId={state.player!.id} name={state.player!.name} league={state.player!.league} /> : <StartCareerCheck />)}
    </div>
  );
}

// SHA-256 of the Sabung Idol world's data, read without writing anything.
function Fingerprint() {
  const [hash, setHash] = useState("");
  const read = async () => {
    const w = engine(MAIN_DATABASE);
    const season = await w.currentSeason();
    const data = JSON.stringify([await w.listIdols(), await w.listGroups(), season, season ? await w.leagueRosters(season.id) : null, await w.matchCount(), await w.listEvents(10_000)]);
    setHash([...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(data)))].map((b) => b.toString(16).padStart(2, "0")).join(""));
  };
  return (
    <section className="space-y-2">
      <Button onClick={read}>Fingerprint the Sabung Idol world</Button>
      {hash && <p className="font-mono text-sm" data-testid="fingerprint">{hash}</p>}
    </section>
  );
}

function PlayerMatches({ playerId, name, league }: { playerId: string; name: string; league: string | null }) {
  const { data: pending = [] } = useQuery({ queryKey: ["career-pending"], queryFn: async () => (await engine().seasonOverview()).pending, retry: false });
  const mine = pending.filter((m) => m.idolA === playerId || m.idolB === playerId).slice(0, 5);
  const done = () => queryClient.invalidateQueries();
  const simulate = async (id: string) => { await engine().playSeason({ kind: "ids", ids: [id] }, onProgress(() => {})); await done(); };
  // A test result the player wins: the needed games, each 20–10 for her.
  const testGwent = async (id: string, playerIsA: boolean) => {
    const { bestOf } = await engine().matchPreview(id);
    const side = playerIsA ? "A" : "B";
    const rounds = Array.from({ length: seriesTarget(bestOf) }, () => ({ A: playerIsA ? 20 : 10, B: playerIsA ? 10 : 20, winner: side as "A" | "B" }));
    await career({ kind: "acceptGwent", matchId: id, rounds });
    await done();
  };
  return (
    <section className="space-y-3" aria-labelledby="player">
      <h2 id="player" className="font-display text-lg">Your idol: <span data-testid="player">{name}</span> · {league ?? "no league"}</h2>
      <p className="text-sm text-text-secondary">Pending matches of your idol (start the season on the Play page first).</p>
      <ul aria-label="Your pending matches" className="space-y-2">
        {mine.map((m) => (
          <li key={m.id} className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-sm">{m.id}</span>
            <Button onClick={() => simulate(m.id)}>Simulate</Button>
            <Button onClick={() => testGwent(m.id, m.idolA === playerId)}>Accept test Gwent result</Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
