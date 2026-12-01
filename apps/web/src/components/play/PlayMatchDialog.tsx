// Click a match → MatchModal (PRD §9). The accepted result is saved with its method and the season views refresh.
// 2026-11-18: the match is drawn its arena(s) when the dialog opens (shown in the header, raced on in Marble Race mode,
// and saved with the result whatever decided it).
import { RIVALRY_TIER, rivalryOf } from "@sabung/engine";
import { type AcceptedResult, MatchModal } from "@sabung/ui";
import { drawArenas, isGrandFinal } from "@sabung/shared";
import { useQuery } from "@tanstack/react-query";
import { Suspense, lazy, useMemo } from "react";
import { CAREER_STATE, career } from "../../data/careerClient";
import { currentWorld } from "../../data/world";
import { arenaPool, useArenaName } from "../../data/arenaSettings";
import { engine } from "../../data/engineClient";
import { notify } from "../../data/notices";
import { queryClient } from "../../data/queryClient";
import { SEASON_QUERY } from "../../data/seasonQuery";
import { useBranding } from "../../data/branding";
import { MarbleMatch } from "../marble/MarbleMatch";
import { useCelebration } from "./celebrationStore";

// Career world (spec §5.1): the player's own match opens Before the match (Play as Sabung Deck, or Simulate) — its own chunk.
const BeforeMatch = lazy(() => import("../career/BeforeMatch").then((m) => ({ default: m.BeforeMatch })));

// Each competition's own colour on the match stage (Update 3); a league or B-Side cup uses its league's branding colour.
const ACCENT: Record<string, string> = { UZC: "brand-violet", SWS: "brand-indigo", LCQ: "brand-indigo", IDL: "brand-gold", INK: "brand-rose", NUG: "brand-lime", DSG: "brand-gold", MBK: "brand-orchid", D2: "brand-sky", BS: "brand-teal" };

export function PlayMatchDialog({ matchId, onClose }: { matchId: string | null; onClose: () => void }) {
  const { label, brand } = useBranding();
  const { data: match } = useQuery({ queryKey: ["match-preview", matchId], queryFn: () => engine().matchPreview(matchId!), enabled: !!matchId, staleTime: 0, gcTime: 0 });
  const { data: h2h } = useQuery({ queryKey: ["match-h2h", match?.idolA, match?.idolB], queryFn: () => engine().headToHead(match!.idolA, match!.idolB), enabled: !!match, staleTime: 0 });
  const arenaName = useArenaName();
  const inCareer = currentWorld() === "career";
  const { data: careerState } = useQuery({ queryKey: CAREER_STATE, queryFn: () => career({ kind: "state" }), enabled: inCareer });
  const arenas = useMemo(() => (match ? drawArenas(arenaPool(), isGrandFinal(match.comp, match.round), match.bestOf) : []), [match?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!matchId || !match || match.id !== matchId || !arenas.length) return null;
  const player = careerState?.player?.id;
  if (inCareer && player && (match.idolA === player || match.idolB === player)) return <Suspense fallback={null}><BeforeMatch match={match} onClose={onClose} /></Suspense>;
  const grandFinal = isGrandFinal(match.comp, match.round);
  const logoId = brand(/^BS/.test(match.comp) ? `D1${match.comp[2]}` : match.comp).logoId;
  const line = (l: { wins: number; draws: number; losses: number; titles: number } | null | undefined) => l ? [`${l.wins}-${l.draws}-${l.losses}`, String(l.titles)] : ["–", "–"];
  const [careerA, titlesA] = line(h2h?.lineA);
  const [careerB, titlesB] = line(h2h?.lineB);
  const facts = [
    { label: `This season · ${label(match.comp)}`, a: match.record.comp[0]!, b: match.record.comp[1]! },
    { label: "This season · all", a: match.record.all[0]!, b: match.record.all[1]! },
    { label: "Form", a: match.form[0]!, b: match.form[1]! },
    { label: "Morale", a: match.morale[0]!, b: match.morale[1]! },
    { label: "Career W-D-L", a: careerA!, b: careerB! },
    { label: "Titles", a: titlesA!, b: titlesB! },
  ];

  const p = h2h?.pair; // official rivals meeting again = a Grudge Match (2026-11-18)
  const rivalry = p ? rivalryOf(match.idolA, match.idolB, { meetings: p.meetings, winsA: p.wins, winsB: p.losses, draws: p.draws }) : null;

  const accept = async ({ method, games }: AcceptedResult) => {
    try {
      const r = await engine().acceptMatch(match.id, games, method, arenas);
      notify({ level: "success", message: `Result saved: ${r.scoreA}–${r.scoreB}` });
      if (match.comp === "UZC" && match.round === "F") { // the Unzure Cup grand final: celebrate its champion
        const a = r.result === "A";
        useCelebration.getState().show({ champion: a ? match.idolA : match.idolB, runnerUp: a ? match.idolB : match.idolA, score: a ? `${r.scoreA}–${r.scoreB}` : `${r.scoreB}–${r.scoreA}` });
      }
    } catch (error) {
      notify({ level: "error", code: "E-PLAY-002", message: "The match result wasn't saved.", context: error instanceof Error ? error.message : String(error) });
    } finally {
      await queryClient.invalidateQueries({ queryKey: SEASON_QUERY });
    }
  };

  return (
    <MatchModal
      key={match.id}
      open
      onOpenChange={(open) => { if (!open) onClose(); }}
      title={`${label(match.comp)} · ${match.round} · Match ${match.slot}`}
      idolA={match.idolA}
      idolB={match.idolB}
      bestOf={match.bestOf}
      h2h={h2h?.pair ? { winsA: h2h.pair.wins, draws: h2h.pair.draws, winsB: h2h.pair.losses } : undefined}
      facts={facts}
      theme={{
        accent: (/^D[12]|^BS/.test(match.comp) ? brand(match.comp.startsWith("BS") ? `D1${match.comp[2]}` : match.comp).color : undefined)
          ?? ACCENT[match.comp] ?? ACCENT[match.comp.slice(0, 2)],
        kicker: label(match.comp),
        grandFinal,
        arena: grandFinal ? `${arenas.length} arenas · ${arenaName(arenas[0]!)} first` : arenaName(arenas[0]!),
        grudge: rivalry ? { name: rivalry.name, tier: RIVALRY_TIER[rivalry.tier], record: `${p!.wins}–${p!.draws}–${p!.losses} in ${p!.meetings} meetings` } : undefined,
      }}
      onAccept={accept}
      marble={(done) => <MarbleMatch idolA={match.idolA} idolB={match.idolB} bestOf={match.bestOf} arenas={arenas} title={label(match.comp)} logoId={logoId} onGames={done} />}
    />
  );
}
